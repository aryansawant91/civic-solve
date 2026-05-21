from django.db import models
from django.conf import settings
import uuid

class EscalationLog(models.Model):
    TRIGGER_CHOICES = [
        ('sla_breach', 'SLA Breach'),
        ('manual',     'Manual'),
        ('auto',       'Auto'),
    ]
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    complaint    = models.ForeignKey('core.Complaint', on_delete=models.CASCADE, related_name='escalations')
    escalated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    from_dept    = models.ForeignKey('core.Department', null=True, blank=True, on_delete=models.SET_NULL, related_name='escalated_from')
    to_dept      = models.ForeignKey('core.Department', null=True, blank=True, on_delete=models.SET_NULL, related_name='escalated_to')
    reason       = models.TextField()
    trigger_type = models.CharField(max_length=20, choices=TRIGGER_CHOICES, default='auto')
    escalated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'
        ordering  = ['-escalated_at']

    def __str__(self):
        return f"Escalation: {self.complaint.title} at {self.escalated_at}"