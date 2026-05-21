from django.db import models
from django.conf import settings


class Badge(models.Model):
    BADGE_CHOICES = [
        ('first_step',        '🌱 First Step'),
        ('on_fire',           '🔥 On Fire'),
        ('voice_of_city',     '📣 Voice of the City'),
        ('top_contributor',   '🏆 Top Contributor'),
        ('consistent_citizen','📅 Consistent Citizen'),
    ]

    code        = models.CharField(max_length=50, unique=True, choices=BADGE_CHOICES)
    name        = models.CharField(max_length=100)
    description = models.CharField(max_length=255)
    icon        = models.CharField(max_length=10)   # emoji stored directly
    bonus_points = models.IntegerField(default=0)   # one-time bonus on first award

    def __str__(self):
        return self.name


class UserBadge(models.Model):
    user       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='badges')
    badge      = models.ForeignKey(Badge, on_delete=models.CASCADE)
    awarded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'badge')   # each badge awarded once per user
        ordering = ['-awarded_at']

    def __str__(self):
        return f"{self.user.email} — {self.badge.name}"