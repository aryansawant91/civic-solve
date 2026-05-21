from django.urls import path
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from django.db.models import Count
from core.models import Complaint, Department
from serializers.complaint_serializer import (
    ComplaintSerializer,
    ComplaintCreateSerializer,
    ComplaintStatusUpdateSerializer
)
from utils.auth_utils import IsAuthority, IsAuthorityOrAdmin
from core.models import Complaint, Department, Upvote


# ─── Auto-assign department based on category ───────
CATEGORY_DEPT_MAP = {
    'pothole':     'pwd',
    'road_damage': 'pwd',
    'water_leak':  'water',
    'sewage':      'sanitation',
    'garbage':     'sanitation',
    'streetlight': 'electricity',
    'electricity': 'electricity',
    'other':       'other',
}

def auto_assign_department(complaint):
    dept_type = CATEGORY_DEPT_MAP.get(complaint.category, 'other')
    dept = Department.objects.filter(dept_type=dept_type).first()
    if dept:
        complaint.department = dept
        complaint.save()


# ─── Submit Complaint ────────────────────────────────
@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def submit_complaint(request):
    serializer = ComplaintCreateSerializer(
        data=request.data,
        context={'request': request}
    )
    if serializer.is_valid():
        complaint = serializer.save()
        auto_assign_department(complaint)
        return Response(
            ComplaintSerializer(complaint).data,
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─── My Complaints (Citizen) ─────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_complaints(request):
    complaints = Complaint.objects.filter(
        citizen=request.user
    ).select_related('department')
    serializer = ComplaintSerializer(complaints, many=True)
    return Response(serializer.data)


# ─── All Complaints (Authority/Admin) ────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def all_complaints(request):
    user = request.user

    if user.role == 'citizen':
        return Response(
            {'error': 'Not authorized'},
            status=status.HTTP_403_FORBIDDEN
        )

    complaints = Complaint.objects.all().select_related('citizen', 'department')

    if user.role == 'authority' and user.department:
        complaints = complaints.filter(department=user.department)

    status_filter   = request.query_params.get('status')
    priority_filter = request.query_params.get('priority')
    category_filter = request.query_params.get('category')

    if status_filter:
        complaints = complaints.filter(status=status_filter)
    if priority_filter:
        complaints = complaints.filter(priority=priority_filter)
    if category_filter:
        complaints = complaints.filter(category=category_filter)

    serializer = ComplaintSerializer(complaints, many=True)
    return Response(serializer.data)


# ─── Complaint Detail ────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def complaint_detail(request, pk):
    try:
        complaint = Complaint.objects.select_related(
            'citizen', 'department'
        ).get(pk=pk)
    except Complaint.DoesNotExist:
        return Response(
            {'error': 'Complaint not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.user.role == 'citizen' and complaint.citizen != request.user:
        return Response(
            {'error': 'Not authorized'},
            status=status.HTTP_403_FORBIDDEN
        )

    return Response(ComplaintSerializer(complaint).data)


# ─── Update Status (Authority/Admin) ─────────────────
@api_view(['PATCH', 'POST'])
@permission_classes([IsAuthenticated])
def update_status(request, pk):
    if request.user.role == 'citizen':
        return Response(
            {'error': 'Not authorized'},
            status=status.HTTP_403_FORBIDDEN
        )
    try:
        complaint = Complaint.objects.get(pk=pk)
    except Complaint.DoesNotExist:
        return Response(
            {'error': 'Complaint not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    new_status = request.data.get('status')
    valid = ['pending', 'assigned', 'in_progress', 'resolved', 'closed']
    if new_status not in valid:
        return Response(
            {'error': f'Status must be one of {valid}'},
            status=status.HTTP_400_BAD_REQUEST
        )

    complaint.status = new_status
    if new_status == 'resolved':
        complaint.resolved_at = timezone.now()
    complaint.save()
    return Response(ComplaintSerializer(complaint).data)


# ─── Delete Complaint (Admin only) ───────────────────
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_complaint(request, pk):
    if request.user.role != 'admin':
        return Response(
            {'error': 'Not authorized'},
            status=status.HTTP_403_FORBIDDEN
        )
    try:
        complaint = Complaint.objects.get(pk=pk)
        complaint.delete()
        return Response({'message': 'Complaint deleted'})
    except Complaint.DoesNotExist:
        return Response(
            {'error': 'Complaint not found'},
            status=status.HTTP_404_NOT_FOUND
        )


# ─── Upvote Complaint ────────────────────────────────
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_upvote(request, pk):
    try:
        complaint = Complaint.objects.get(pk=pk)
    except Complaint.DoesNotExist:
        return Response({'error': 'Complaint not found'}, status=status.HTTP_404_NOT_FOUND)

    upvote, created = Upvote.objects.get_or_create(
        complaint=complaint,
        citizen=request.user
    )

    if not created:
        upvote.delete()
        return Response({
            'upvoted': False,
            'count': complaint.upvotes.count(),
            'message': 'Upvote removed'
        })

    return Response({
        'upvoted': True,
        'count': complaint.upvotes.count(),
        'message': 'Upvote added'
    })


# ─── Upvote Status ───────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def upvote_status(request, pk):
    try:
        complaint = Complaint.objects.get(pk=pk)
    except Complaint.DoesNotExist:
        return Response({'error': 'Complaint not found'}, status=status.HTTP_404_NOT_FOUND)

    upvoted = Upvote.objects.filter(
        complaint=complaint,
        citizen=request.user
    ).exists()

    return Response({
        'upvoted': upvoted,
        'count': complaint.upvotes.count()
    })


# ─── Community Feed ──────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def community_feed(request):
    import math

    complaints = Complaint.objects.exclude(
        status='closed'
    ).select_related('citizen', 'department').order_by('-created_at')

    lat = request.query_params.get('lat')
    lng = request.query_params.get('lng')
    radius_km = float(request.query_params.get('radius', 10))

    if lat and lng:
        lat, lng = float(lat), float(lng)

        def haversine(lat1, lon1, lat2, lon2):
            R = 6371
            dlat = math.radians(lat2 - lat1)
            dlon = math.radians(lon2 - lon1)
            a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
            return R * 2 * math.asin(math.sqrt(a))

        nearby = []
        for c in complaints:
            if c.latitude and c.longitude:
                dist = haversine(lat, lng, float(c.latitude), float(c.longitude))
                if dist <= radius_km:
                    c._distance_km = round(dist, 1)
                    nearby.append(c)
            else:
                c._distance_km = None
                nearby.append(c)
        complaints = nearby

    sort_by = request.query_params.get('sort', 'upvotes')
    if sort_by == 'upvotes':
        complaints = sorted(complaints, key=lambda c: c.upvotes.count(), reverse=True)
    elif sort_by == 'recent':
        complaints = sorted(complaints, key=lambda c: c.created_at, reverse=True)

    category = request.query_params.get('category')
    if category:
        complaints = [c for c in complaints if c.category == category]

    user = request.user
    result = []
    for c in complaints:
        upvote_count = c.upvotes.count()
        user_upvoted = c.upvotes.filter(citizen=user).exists() if user.is_authenticated else False
        data = ComplaintSerializer(c).data
        data['upvote_count'] = upvote_count
        data['user_upvoted'] = user_upvoted
        data['distance_km']  = getattr(c, '_distance_km', None)
        result.append(data)

    return Response(result)


# ─── Public Stats (No Auth Required) ─────────────────
@api_view(['GET'])
@permission_classes([AllowAny])
def public_stats(request):
    total       = Complaint.objects.count()
    resolved    = Complaint.objects.filter(status='resolved').count()
    pending     = Complaint.objects.filter(status='pending').count()
    in_progress = Complaint.objects.filter(status='in_progress').count()

    by_category = (
        Complaint.objects
        .values('category')
        .annotate(count=Count('id'))
        .order_by('-count')
    )

    by_department = (
        Complaint.objects
        .exclude(department=None)
        .values('department__name')
        .annotate(count=Count('id'))
        .order_by('-count')
    )

    recent = Complaint.objects.select_related('department').order_by('-created_at')[:10]
    recent_data = []
    for c in recent:
        recent_data.append({
            'id':           c.id,
            'title':        c.title,
            'category':     c.category,
            'status':       c.status,
            'address':      c.address,
            'latitude':     str(c.latitude) if c.latitude else None,
            'longitude':    str(c.longitude) if c.longitude else None,
            'created_at':   c.created_at,
            'upvote_count': c.upvotes.count(),
            'department':   c.department.name if c.department else None,
        })

    return Response({
        'total':         total,
        'resolved':      resolved,
        'pending':       pending,
        'in_progress':   in_progress,
        'resolve_rate':  round((resolved / total * 100), 1) if total else 0,
        'by_category':   list(by_category),
        'by_department': list(by_department),
        'recent':        recent_data,
    })


# ─── URL Patterns ────────────────────────────────────
urlpatterns = [
    path('',                         submit_complaint,  name='submit-or-list'),
    path('mine/',                    my_complaints,     name='my-complaints'),
    path('all/',                     all_complaints,    name='all-complaints'),
    path('<uuid:pk>/',               complaint_detail,  name='complaint-detail'),
    path('<uuid:pk>/status/',        update_status,     name='update-status'),
    path('<uuid:pk>/delete/',        delete_complaint,  name='delete-complaint'),
    path('<uuid:pk>/upvote/',        toggle_upvote,     name='toggle-upvote'),
    path('<uuid:pk>/upvote/status/', upvote_status,     name='upvote-status'),
    path('feed/',                    community_feed,    name='community-feed'),
    path('public/stats/',            public_stats,      name='public-stats'),
]