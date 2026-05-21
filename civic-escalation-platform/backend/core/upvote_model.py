from django.db import models
from django.conf import settings
import uuid

class Upvote(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    complaint  = models.ForeignKey('core.Complaint', on_delete=models.CASCADE, related_name='upvotes')
    citizen    = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='upvotes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'
        unique_together = ('complaint', 'citizen')  # one upvote per user per complaint

    def __str__(self):
        return f"{self.citizen.full_name} → {self.complaint.title}"