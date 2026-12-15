from rest_framework import serializers
from .models import Campaign, Participation, Comment, Notification

class ParticipationSerializer(serializers.ModelSerializer):
    total_cost = serializers.ReadOnlyField()
    user_name = serializers.SerializerMethodField()
    user_phone = serializers.ReadOnlyField(source='user.phone_number')
    user_dorm = serializers.ReadOnlyField(source='user.dormitory_name')
    user_room = serializers.ReadOnlyField(source='user.room_number')
    campaign_name = serializers.ReadOnlyField(source='campaign.product_name')
    campaign_status = serializers.ReadOnlyField(source='campaign.status')

    class Meta:
        model = Participation
        fields = '__all__'
        read_only_fields = ['user', 'campaign', 'joined_at']

    def get_user_name(self, obj):
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full or obj.user.phone_number

class CampaignSerializer(serializers.ModelSerializer):
    leader_name = serializers.SerializerMethodField()
    leader_phone = serializers.ReadOnlyField(source='leader.phone_number')
    leader_dorm = serializers.ReadOnlyField(source='leader.dormitory_name')
    leader_room = serializers.ReadOnlyField(source='leader.room_number')
    participants = serializers.SerializerMethodField()
    unit_price = serializers.ReadOnlyField()
    remaining_capacity = serializers.ReadOnlyField()

    class Meta:
        model = Campaign
        fields = '__all__'
        read_only_fields = ['leader', 'status', 'created_at']

    def get_leader_name(self, obj):
        full = f"{obj.leader.first_name} {obj.leader.last_name}".strip()
        return full or obj.leader.phone_number

    def get_participants(self, obj):
        participations = Participation.objects.filter(campaign=obj).select_related('user')
        return ParticipationSerializer(participations, many=True).data

class CommentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    is_leader = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ['id', 'user_name', 'text', 'created_at', 'is_leader']

    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.phone_number
        
    def get_is_leader(self, obj):
        return obj.user == obj.campaign.leader

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'is_read', 'created_at']