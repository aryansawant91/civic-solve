from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .complaint_model import Complaint
from .upvote_model import Upvote
from utils.points_engine import award, check_streak, check_badges, recompute_ranks


@receiver(post_save, sender=Complaint)
def on_complaint_saved(sender, instance, created, **kwargs):
    if created:
        # New complaint submitted
        award(instance.citizen, 'complaint_submitted',
              note=f'Complaint: {instance.title[:60]}')
        check_streak(instance.citizen)
        check_badges(instance.citizen)

    else:
        # Check if status just became resolved
        if instance.status == 'resolved':
            # Avoid double-awarding — check if a 'complaint_resolved' transaction exists
            from core.points_model import PointTransaction
            already = PointTransaction.objects.filter(
                user=instance.citizen,
                reason='complaint_resolved',
                note__icontains=str(instance.id)
            ).exists()

            if not already:
                award(instance.citizen, 'complaint_resolved',
                      note=f'Resolved: {instance.title[:60]} ({instance.id})')
                check_badges(instance.citizen)
                recompute_ranks()


@receiver(post_save, sender=Upvote)
def on_upvote_created(sender, instance, created, **kwargs):
    if created:
        # Voter gets 1 point
        award(instance.citizen, 'upvote_given',
              note=f'Upvoted complaint {instance.complaint.id}')

        # Complaint owner gets 2 points
        complaint_owner = instance.complaint.citizen
        if complaint_owner != instance.citizen:  # can't upvote yourself
            award(complaint_owner, 'upvote_received',
                  note=f'Received upvote on: {instance.complaint.title[:60]}')
            check_badges(complaint_owner)


@receiver(post_delete, sender=Upvote)
def on_upvote_removed(sender, instance, **kwargs):
    # Reverse the points when upvote is toggled off
    from utils.points_engine import _record_transaction, _update_total
    _record_transaction(instance.citizen, -1, 'upvote_given',
                        note=f'Removed upvote on {instance.complaint.id}')
    _update_total(instance.citizen, -1)

    complaint_owner = instance.complaint.citizen
    if complaint_owner != instance.citizen:
        _record_transaction(complaint_owner, -2, 'upvote_received',
                            note=f'Upvote removed on: {instance.complaint.title[:60]}')
        _update_total(complaint_owner, -2)