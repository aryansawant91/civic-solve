from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.contrib.auth import get_user_model
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny

from core.points_model import UserPoints, PointTransaction
from core.badge_model import UserBadge

User = get_user_model()


def _serialize_entry(summary, rank):
    user = summary.user
    badges = UserBadge.objects.filter(user=user).select_related('badge')
    return {
        'rank':         rank,
        'full_name':    user.full_name,
        'total_points': summary.total_points,
        'badges':       [{'icon': ub.badge.icon, 'name': ub.badge.name} for ub in badges],
        'badge_count':  badges.count(),
        'streak_weeks': summary.current_streak_weeks,
    }


# ─── Public endpoint (no auth) ───────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def public_leaderboard(request):
    """Top 10 citizens — visible without login."""
    top = (
        UserPoints.objects
        .filter(user__role='citizen', total_points__gt=0)
        .select_related('user')
        .order_by('-total_points')[:10]
    )

    data = [_serialize_entry(s, i + 1) for i, s in enumerate(top)]
    return JsonResponse({'leaderboard': data, 'count': len(data)})


# ─── Private endpoints (auth required) ───────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def full_leaderboard(request):
    """Full leaderboard + current user's rank."""
    all_summaries = (
        UserPoints.objects
        .filter(user__role='citizen', total_points__gt=0)
        .select_related('user')
        .order_by('-total_points')
    )

    leaderboard = [_serialize_entry(s, i + 1) for i, s in enumerate(all_summaries)]

    # Find current user's position
    my_rank = None
    my_entry = None
    for entry in leaderboard:
        if entry['full_name'] == request.user.full_name:
            my_rank = entry['rank']
            my_entry = entry
            break

    return JsonResponse({
        'leaderboard': leaderboard,
        'my_rank':     my_rank,
        'my_entry':    my_entry,
        'count':       len(leaderboard),
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_stats(request):
    """Current user's full stats — points, badges, transaction history."""
    user = request.user

    try:
        summary = UserPoints.objects.get(user=user)
    except UserPoints.DoesNotExist:
        summary = None

    badges = UserBadge.objects.filter(user=user).select_related('badge')
    transactions = PointTransaction.objects.filter(user=user)[:20]

    return JsonResponse({
        'total_points':   summary.total_points if summary else 0,
        'rank':           summary.rank if summary else None,
        'streak_weeks':   summary.current_streak_weeks if summary else 0,
        'badges': [
            {
                'icon':        ub.badge.icon,
                'name':        ub.badge.name,
                'description': ub.badge.description,
                'awarded_at':  ub.awarded_at.isoformat(),
            }
            for ub in badges
        ],
        'recent_transactions': [
            {
                'points':     t.points,
                'reason':     t.reason,
                'note':       t.note,
                'created_at': t.created_at.isoformat(),
            }
            for t in transactions
        ],
    })