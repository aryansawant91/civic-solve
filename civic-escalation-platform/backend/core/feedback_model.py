from django.db import models
from django.conf import settings
import uuid

class Feedback(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    complaint  = models.OneToOneField('core.Complaint', on_delete=models.CASCADE, related_name='feedback')
    citizen    = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    rating     = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    comment    = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'

    def __str__(self):
        return f"Feedback for {self.complaint.title} — {self.rating}★"