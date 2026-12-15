from rest_framework import serializers
from .models import Campaign, Participation, Comment, Notification


def _is_admin(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


class ParticipationSerializer(serializers.ModelSerializer):
    total_cost = serializers.ReadOnlyField()
    user_name = serializers.SerializerMethodField()
    user_phone = serializers.SerializerMethodField()
    user_dorm = serializers.ReadOnlyField(source='user.dormitory_name')
    user_room = serializers.SerializerMethodField()
    campaign_name = serializers.ReadOnlyField(source='campaign.product_name')
    campaign_status = serializers.ReadOnlyField(source='campaign.status')

    reserved_shares = serializers.IntegerField(
        min_value=1,
        error_messages={
            'required': 'وارد کردن تعداد سهم الزامی است.',
            'invalid': 'تعداد سهم باید یک عدد صحیح باشد.',
            'min_value': 'تعداد سهم باید حداقل ۱ عدد باشد.',
        },
    )

    class Meta:
        model = Participation
        fields = '__all__'
        read_only_fields = ['user', 'campaign', 'joined_at']

    def _can_view_contact_details(self, obj):
        if 'can_view_contacts' in self.context:
            return bool(self.context['can_view_contacts'])

        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        if _is_admin(user) or obj.user_id == user.id or obj.campaign.leader_id == user.id:
            return True
        return Participation.objects.filter(campaign_id=obj.campaign_id, user_id=user.id).exists()

    def get_user_name(self, obj):
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full or 'دانشجو'

    def get_user_phone(self, obj):
        return obj.user.phone_number if self._can_view_contact_details(obj) else None

    def get_user_room(self, obj):
        return obj.user.room_number if self._can_view_contact_details(obj) else None


class CampaignSerializer(serializers.ModelSerializer):
    leader_name = serializers.SerializerMethodField()
    leader_phone = serializers.SerializerMethodField()
    leader_dorm = serializers.ReadOnlyField(source='leader.dormitory_name')
    leader_room = serializers.SerializerMethodField()
    participants = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()
    unit_price = serializers.ReadOnlyField()
    remaining_capacity = serializers.ReadOnlyField()

    product_name = serializers.CharField(
        max_length=255,
        error_messages={
            'required': 'وارد کردن نام محصول الزامی است.',
            'blank': 'نام محصول نمی‌تواند خالی باشد.',
            'max_length': 'نام محصول نباید بیشتر از ۲۵۵ کاراکتر باشد.',
        },
    )
    category = serializers.ChoiceField(
        choices=Campaign.CATEGORY_CHOICES,
        default='other',
        error_messages={
            'invalid_choice': 'دسته‌بندی انتخاب‌شده معتبر نیست.',
        },
    )
    product_link = serializers.URLField(
        required=False,
        allow_blank=True,
        allow_null=True,
        error_messages={
            'invalid': 'لینک کالا معتبر نیست؛ باید با http:// یا https:// شروع شود.',
        },
    )
    product_image_link = serializers.URLField(
        required=False,
        allow_blank=True,
        allow_null=True,
        error_messages={
            'invalid': 'لینک تصویر کالا معتبر نیست؛ باید با http:// یا https:// شروع شود.',
        },
    )
    total_capacity = serializers.IntegerField(
        min_value=2,
        max_value=1000,
        error_messages={
            'required': 'وارد کردن ظرفیت کل باکس الزامی است.',
            'invalid': 'ظرفیت کل باید یک عدد صحیح باشد.',
            'min_value': 'ظرفیت کل باکس باید حداقل ۲ عدد باشد.',
            'max_value': 'ظرفیت کل باکس نمی‌تواند بیشتر از ۱,۰۰۰ عدد باشد.',
        },
    )
    gross_price = serializers.IntegerField(
        min_value=5000,
        max_value=500_000_000,
        error_messages={
            'required': 'وارد کردن قیمت کل باکس الزامی است.',
            'invalid': 'قیمت کل باید یک عدد صحیح باشد.',
            'min_value': 'قیمت کل باکس باید حداقل ۵,۰۰۰ تومان باشد.',
            'max_value': 'قیمت کل باکس نمی‌تواند بیشتر از ۵۰۰,۰۰۰,۰۰۰ تومان باشد.',
        },
    )

    class Meta:
        model = Campaign
        fields = '__all__'
        read_only_fields = ['leader', 'status', 'created_at']

    def validate_product_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('نام محصول باید حداقل ۲ کاراکتر باشد.')
        return cleaned

    def _get_participations(self, obj):
        return list(obj.participation_set.all())

    def _can_view_contact_details(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        if _is_admin(user) or obj.leader_id == user.id:
            return True
        return any(p.user_id == user.id for p in self._get_participations(obj))

    def get_is_member(self, obj):
        return self._can_view_contact_details(obj)

    def get_leader_name(self, obj):
        full = f"{obj.leader.first_name} {obj.leader.last_name}".strip()
        return full or 'سرگروه'

    def get_leader_phone(self, obj):
        return obj.leader.phone_number if self._can_view_contact_details(obj) else None

    def get_leader_room(self, obj):
        return obj.leader.room_number if self._can_view_contact_details(obj) else None

    def get_participants(self, obj):
        participations = self._get_participations(obj)
        ctx = {**self.context, 'can_view_contacts': self._can_view_contact_details(obj)}
        return ParticipationSerializer(participations, many=True, context=ctx).data


class CommentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    is_leader = serializers.SerializerMethodField()
    text = serializers.CharField(
        error_messages={
            'required': 'متن پیام الزامی است.',
            'blank': 'متن پیام نمی‌تواند خالی باشد.',
        }
    )

    class Meta:
        model = Comment
        fields = ['id', 'user_name', 'text', 'created_at', 'is_leader']

    def validate_text(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('متن پیام نمی‌تواند خالی باشد.')
        return cleaned

    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or 'کاربر'

    def get_is_leader(self, obj):
        return obj.user_id == obj.campaign.leader_id


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'is_read', 'created_at']