from rest_framework import serializers
from core.models import Complaint, Department

class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Department
        fields = ('id', 'name', 'dept_type', 'email')


class ComplaintSerializer(serializers.ModelSerializer):
    citizen_name    = serializers.CharField(source='citizen.full_name', read_only=True)
    citizen_email   = serializers.CharField(source='citizen.email', read_only=True)
    department_info = DepartmentSerializer(source='department', read_only=True)
    upvote_count    = serializers.SerializerMethodField()

    class Meta:
        model  = Complaint
        fields = (
            'id', 'title', 'description', 'category',
            'status', 'priority', 'image', 'latitude',
            'longitude', 'address', 'ai_category',
            'ai_confidence', 'ai_processed', 'created_at',
            'updated_at', 'resolved_at', 'citizen_name',
            'citizen_email', 'department_info', 'upvote_count'
        )
        read_only_fields = (
            'id', 'status', 'priority', 'ai_category',
            'ai_confidence', 'ai_processed', 'created_at',
            'updated_at', 'resolved_at', 'citizen_name',
            'citizen_email', 'department_info', 'upvote_count'
        )

    def get_upvote_count(self, obj):
        return obj.upvotes.count()


class ComplaintCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Complaint
        fields = (
            'title', 'description', 'category',
            'image', 'latitude', 'longitude', 'address'
        )

    def create(self, validated_data):
        citizen = self.context['request'].user
        complaint = Complaint.objects.create(citizen=citizen, **validated_data)
        return complaint


class ComplaintStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Complaint
        fields = ('status',)

    def validate_status(self, value):
        valid = ['pending', 'assigned', 'in_progress', 'resolved', 'closed']
        if value not in valid:
            raise serializers.ValidationError(f"Status must be one of {valid}")
        return value