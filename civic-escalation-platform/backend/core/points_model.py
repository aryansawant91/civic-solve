from django.db import models
from django.conf import settings


class PointTransaction(models.Model):
    REASON_CHOICES = [
        ('complaint_submitted',  'Complaint Submitted'),
        ('complaint_resolved',   'Complaint Resolved'),
        ('upvote_given',         'Upvote Given'),
        ('upvote_received',      'Upvote Received'),
        ('streak_bonus',         'Streak Bonus'),
        ('badge_bonus',          'Badge Bonus'),
    ]

    user      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='point_transactions')
    points    = models.IntegerField()                         # can be negative if needed later
    reason    = models.CharField(max_length=50, choices=REASON_CHOICES)
    note      = models.CharField(max_length=255, blank=True) # e.g. "Complaint #abc resolved"
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} | {self.points:+} | {self.reason}"


class UserPoints(models.Model):
    """
    Denormalized total — always derived from PointTransaction but cached here
    so leaderboard queries are a single fast SELECT instead of a heavy SUM.
    Updated atomically by points_engine using F() expressions.
    """
    user         = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='points_summary')
    total_points = models.IntegerField(default=0)
    current_streak_weeks = models.IntegerField(default=0)
    last_activity_week   = models.DateField(null=True, blank=True)  # ISO week tracking
    rank         = models.IntegerField(null=True, blank=True)       # recomputed periodically

    class Meta:
        ordering = ['-total_points']

    def __str__(self):
        return f"{self.user.email} — {self.total_points} pts"