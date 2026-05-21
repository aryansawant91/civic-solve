from django.db import models
from django.conf import settings
import uuid

class Complaint(models.Model):
    STATUS_CHOICES = [
        ('pending',     'Pending'),
        ('assigned',    'Assigned'),
        ('in_progress', 'In Progress'),
        ('resolved',    'Resolved'),
        ('closed',      'Closed'),
    ]
    CATEGORY_CHOICES = [
        ('pothole',     'Pothole'),
        ('water_leak',  'Water Leak'),
        ('streetlight', 'Broken Streetlight'),
        ('garbage',     'Garbage Overflow'),
        ('sewage',      'Sewage Issue'),
        ('electricity', 'Electricity Issue'),
        ('road_damage', 'Road Damage'),
        ('other',       'Other'),
    ]
    PRIORITY_CHOICES = [
        (1, 'P1 - Critical'),
        (2, 'P2 - High'),
        (3, 'P3 - Medium'),
        (4, 'P4 - Low'),
    ]
    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    citizen       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='complaints')
    department    = models.ForeignKey('core.Department', null=True, blank=True, on_delete=models.SET_NULL, related_name='complaints')
    title         = models.CharField(max_length=200)
    description   = models.TextField()
    category      = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    status        = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    priority      = models.IntegerField(choices=PRIORITY_CHOICES, default=3)
    image         = models.ImageField(upload_to='complaints/', null=True, blank=True)
    latitude      = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude     = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    address       = models.TextField(blank=True)
    ai_category   = models.CharField(max_length=50, blank=True)
    ai_confidence = models.FloatField(null=True, blank=True)
    ai_processed  = models.BooleanField(default=False)
    duplicate_of  = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='duplicates')
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)
    resolved_at   = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = 'core'
        ordering  = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.status}"