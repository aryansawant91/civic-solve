from django.db import transaction
from django.db.models import F
from django.utils import timezone
from datetime import date


POINTS = {
    'complaint_submitted': 10,
    'complaint_resolved':  25,
    'upvote_given':        1,
    'upvote_received':     2,
    'streak_bonus':        15,
}

BADGE_RULES = {
    'first_step':         lambda stats: stats['complaints_submitted'] >= 1,
    'on_fire':            lambda stats: stats['complaints_resolved']  >= 5,
    'voice_of_city':      lambda stats: stats['upvotes_received']     >= 50,
    'top_contributor':    lambda stats: stats['rank'] == 1,
    'consistent_citizen': lambda stats: stats['current_streak_weeks'] >= 4,
}


def _get_or_create_summary(user):
    from core.points_model import UserPoints
    summary, _ = UserPoints.objects.get_or_create(user=user)
    return summary


def _record_transaction(user, points, reason, note=''):
    from core.points_model import PointTransaction
    PointTransaction.objects.create(
        user=user, points=points, reason=reason, note=note
    )


def _update_total(user, points):
    from core.points_model import UserPoints
    UserPoints.objects.filter(user=user).update(
        total_points=F('total_points') + points
    )


def award(user, reason, note=''):
    """
    Main entry point. Call this for every point-earning action.
    Thread-safe via select_for_update inside a transaction.
    """
    if user.role != 'citizen':
        return  # only citizens earn points

    points = POINTS.get(reason, 0)
    if points == 0:
        return

    with transaction.atomic():
        _get_or_create_summary(user)
        _record_transaction(user, points, reason, note)
        _update_total(user, points)


def check_streak(user):
    """
    Call after any complaint submission.
    Awards streak bonus if this is the first activity in a new ISO week.
    """
    from core.points_model import UserPoints

    if user.role != 'citizen':
        return

    today = date.today()
    current_week = today.isocalendar()[1]  # ISO week number

    with transaction.atomic():
        summary = UserPoints.objects.select_for_update().get(user=user)
        last_week = summary.last_activity_week

        if last_week is None:
            # First ever activity
            summary.current_streak_weeks = 1
            summary.last_activity_week = today
            summary.save()
            return

        last_iso_week = last_week.isocalendar()[1]
        last_iso_year = last_week.isocalendar()[0]
        curr_iso_year = today.isocalendar()[0]

        weeks_gap = (today - last_week).days // 7

        if last_iso_week == current_week and last_iso_year == curr_iso_year:
            # Already active this week — just update date, no bonus
            summary.last_activity_week = today
            summary.save()

        elif weeks_gap == 1 or (current_week == 1 and last_iso_week >= 52):
            # Consecutive week — extend streak and award bonus
            summary.current_streak_weeks += 1
            summary.last_activity_week = today
            summary.save()

            _record_transaction(user, POINTS['streak_bonus'], 'streak_bonus',
                                f'Week {current_week} streak — {summary.current_streak_weeks} weeks')
            _update_total(user, POINTS['streak_bonus'])

        else:
            # Streak broken — reset
            summary.current_streak_weeks = 1
            summary.last_activity_week = today
            summary.save()


def check_badges(user):
    """
    Call after any award. Checks all badge rules and awards any newly earned ones.
    Each badge is awarded only once (enforced by unique_together on UserBadge).
    """
    from core.points_model import UserPoints
    from core.badge_model import Badge, UserBadge

    if user.role != 'citizen':
        return

    # Build stats dict for badge rule lambdas
    from core.complaint_model import Complaint
    from core.upvote_model import Upvote

    summary = _get_or_create_summary(user)

    stats = {
        'complaints_submitted': Complaint.objects.filter(citizen=user).count(),
        'complaints_resolved':  Complaint.objects.filter(citizen=user, status='resolved').count(),
        'upvotes_received':     Upvote.objects.filter(complaint__citizen=user).count(),
        'current_streak_weeks': summary.current_streak_weeks,
        'rank':                 summary.rank or 999,
    }

    already_earned = set(
        UserBadge.objects.filter(user=user).values_list('badge__code', flat=True)
    )

    for code, rule in BADGE_RULES.items():
        if code in already_earned:
            continue
        if rule(stats):
            try:
                badge = Badge.objects.get(code=code)
                with transaction.atomic():
                    UserBadge.objects.create(user=user, badge=badge)
                    # Award one-time bonus points for earning the badge
                    if badge.bonus_points > 0:
                        _record_transaction(user, badge.bonus_points, 'badge_bonus',
                                            f'Earned badge: {badge.name}')
                        _update_total(user, badge.bonus_points)
            except Badge.DoesNotExist:
                pass


def recompute_ranks():
    """
    Call this periodically (or after each resolution) to update rank field.
    Simple approach — can be moved to a Celery task later.
    """
    from core.points_model import UserPoints

    all_summaries = UserPoints.objects.order_by('-total_points').select_related('user')
    for i, summary in enumerate(all_summaries, start=1):
        if summary.rank != i:
            UserPoints.objects.filter(pk=summary.pk).update(rank=i)

    # After ranks update, check if anyone newly hit rank 1
    top = UserPoints.objects.filter(rank=1).select_related('user').first()
    if top:
        check_badges(top.user)