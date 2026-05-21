from django.db import models
import uuid

class Department(models.Model):
    DEPT_TYPES = [
        ('pwd',         'Public Works Department'),
        ('electricity', 'Electricity Board'),
        ('sanitation',  'Sanitation Department'),
        ('water',       'Water Supply Department'),
        ('traffic',     'Traffic Department'),
        ('other',       'Other'),
    ]
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name         = models.CharField(max_length=200)
    dept_type    = models.CharField(max_length=50, choices=DEPT_TYPES)
    email        = models.EmailField()
    phone        = models.CharField(max_length=15, blank=True)
    whatsapp     = models.CharField(max_length=15, blank=True)
    sla_hours_p1 = models.IntegerField(default=4)
    sla_hours_p2 = models.IntegerField(default=24)
    sla_hours_p3 = models.IntegerField(default=72)
    sla_hours_p4 = models.IntegerField(default=168)
    created_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'

    def __str__(self):
        return self.name