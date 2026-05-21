from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Department, Complaint, EscalationLog, Feedback, AIAnalysis, Upvote
from .points_model import PointTransaction, UserPoints
from .badge_model import Badge, UserBadge
@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display   = ('email', 'full_name', 'role', 'is_active')
    list_filter    = ('role', 'is_active')
    search_fields  = ('email', 'full_name')
    ordering       = ('email',)
    fieldsets      = (
        (None,           {'fields': ('email', 'password')}),
        ('Personal',     {'fields': ('full_name', 'phone', 'role', 'department')}),
        ('Permissions',  {'fields': ('is_active', 'is_staff', 'is_superuser')}),
    )
    add_fieldsets  = (
        (None, {
            'classes': ('wide',),
            'fields':  ('email', 'full_name', 'password1', 'password2', 'role'),
        }),
    )
    filter_horizontal = ('groups', 'user_permissions')

@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display  = ('name', 'dept_type', 'email', 'sla_hours_p1')
    search_fields = ('name',)

@admin.register(Complaint)
class ComplaintAdmin(admin.ModelAdmin):
    list_display  = ('title', 'citizen', 'category', 'status', 'priority', 'created_at')
    list_filter   = ('status', 'priority', 'category')
    search_fields = ('title', 'description')

@admin.register(EscalationLog)
class EscalationAdmin(admin.ModelAdmin):
    list_display  = ('complaint', 'trigger_type', 'escalated_at')
    list_filter   = ('trigger_type',)

@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display  = ('complaint', 'citizen', 'rating', 'created_at')
    list_filter   = ('rating',)

@admin.register(AIAnalysis)
class AIAnalysisAdmin(admin.ModelAdmin):
    list_display  = ('complaint', 'detected_category', 'cv_confidence', 'is_duplicate')

from core.models import Upvote

@admin.register(Upvote)
class UpvoteAdmin(admin.ModelAdmin):
    list_display = ('citizen', 'complaint', 'created_at')   

admin.site.register(PointTransaction)
admin.site.register(UserPoints)
admin.site.register(Badge)
admin.site.register(UserBadge)     