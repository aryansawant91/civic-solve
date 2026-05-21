from django.db import models
import uuid

class AIAnalysis(models.Model):
    id                = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    complaint         = models.OneToOneField('core.Complaint', on_delete=models.CASCADE, related_name='ai_analysis')
    detected_category = models.CharField(max_length=50, blank=True)
    cv_confidence     = models.FloatField(null=True, blank=True)
    nlp_urgency       = models.FloatField(null=True, blank=True)
    priority_score    = models.FloatField(null=True, blank=True)
    is_duplicate      = models.BooleanField(default=False)
    model_version     = models.CharField(max_length=20, default='v1.0')
    raw_cv_result     = models.JSONField(null=True, blank=True)
    raw_nlp_result    = models.JSONField(null=True, blank=True)
    processed_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'

    def __str__(self):
        return f"AI Analysis for {self.complaint.title}"