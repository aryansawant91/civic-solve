from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from routes.leaderboard_routes import public_leaderboard, full_leaderboard, my_stats

def cors_preflight(request, **kwargs):
    response = HttpResponse()
    response['Access-Control-Allow-Origin'] = '*'
    response['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    response['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, Accept'
    response['Access-Control-Max-Age'] = '86400'
    return response

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/',        include('routes.auth_routes')),
    path('api/complaints/',  include('routes.complaint_routes')),
    path('api/departments/', include('routes.department_routes')),
    path('api/escalations/', include('routes.escalation_routes')),
    path('api/analytics/',   include('routes.analytics_routes')),
    path('api/feedback/',    include('routes.feedback_routes')),

    # Leaderboard routes — fixed (no 'api/' prefix here, already under /api/)
    path('api/leaderboard/public/', public_leaderboard),
    path('api/leaderboard/',        full_leaderboard),
    path('api/leaderboard/me/',     my_stats),

] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)