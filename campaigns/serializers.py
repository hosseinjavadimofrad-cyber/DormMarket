from datetime import timedelta
import re
from typing import Any, Optional
from urllib.parse import urlparse
from PIL import Image, UnidentifiedImageError
from django.db.models import Avg, Count
from django.utils import timezone
from rest_framework import serializers
from .models import Campaign, Participation, EscrowDispute, Comment, Notification, Bookmark, LeaderRating, ProductRequest

MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024  # 3MB
ALLOWED_IMAGE_FORMATS = {'JPEG', 'PNG', 'WEBP'}


def _is_admin(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


class ParticipationSerializer(serializers.ModelSerializer):
    total_cost = serializers.IntegerField(read_only=True)
    user_name = serializers.SerializerMethodField()
    user_phone = serializers.SerializerMethodField()
    user_dorm = serializers.ReadOnlyField(source='user.dormitory_name')
    user_room = serializers.SerializerMethodField()
    campaign_name = serializers.ReadOnlyField(source='campaign.product_name')
    campaign_status = serializers.ReadOnlyField(source='campaign.status')
    campaign_status_display = serializers.CharField(source='campaign.get_status_display', read_only=True)
    campaign_deadline = serializers.DateTimeField(source='campaign.deadline', read_only=True)
    campaign_leader_id = serializers.IntegerField(source='campaign.leader_id', read_only=True)
    campaign_leader_name = serializers.SerializerMethodField()
    has_rated = serializers.SerializerMethodField()
    pickup_code = serializers.SerializerMethodField()
    has_open_dispute = serializers.SerializerMethodField()
    dispute_status = serializers.SerializerMethodField()

    reserved_shares = serializers.IntegerField(
        min_value=1,
        error_messages={
            'required': 'وارد کردن تعداد سهم الزامی است.',
            'invalid': 'تعداد سهم فقط باید شامل عدد صحیح باشد.',
            'min_value': 'تعداد سهم باید حداقل ۱ عدد باشد.',
        },
    )

    class Meta:
        model = Participation
        fields = '__all__'
        read_only_fields = [
            'user',
            'campaign',
            'pickup_code',
            'pickup_verified_at',
            'is_received',
            'received_at',
            'is_refunded',
            'joined_at',
        ]

    def _can_view_pickup_code(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        # کد تحویل فقط برای خود خریدار سهم و مدیر سامانه نمایش داده می‌شود (نه سرگروه و نه سایر اعضا)
        return obj.user_id == user.id or _is_admin(user)

    def get_pickup_code(self, obj) -> Optional[str]:
        if not self._can_view_pickup_code(obj):
            return None
        return obj.pickup_code or None

    def get_has_open_dispute(self, obj) -> bool:
        open_dispute_pids = self.context.get('open_dispute_participation_ids')
        if open_dispute_pids is not None:
            return obj.id in open_dispute_pids
        return obj.disputes.filter(status='OPEN').exists()

    def get_dispute_status(self, obj) -> Optional[str]:
        disputes = list(obj.disputes.all()) if hasattr(obj, '_prefetched_objects_cache') and 'disputes' in obj._prefetched_objects_cache else list(obj.disputes.order_by('-created_at')[:1])
        if not disputes:
            return None
        disputes.sort(key=lambda d: d.created_at, reverse=True)
        return disputes[0].status

    def _can_view_contact_details(self, obj):
        if 'can_view_contacts' in self.context:
            return bool(self.context['can_view_contacts'])

        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        if _is_admin(user) or obj.user_id == user.id or obj.campaign.leader_id == user.id:
            return True
        return Participation.objects.filter(
            campaign_id=obj.campaign_id, user_id=user.id, is_refunded=False
        ).exists()

    def get_user_name(self, obj) -> str:
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full or 'دانشجو'

    def get_user_phone(self, obj) -> Optional[str]:
        return obj.user.phone_number if self._can_view_contact_details(obj) else None

    def get_user_room(self, obj) -> Optional[str]:
        return obj.user.room_number if self._can_view_contact_details(obj) else None

    def get_campaign_leader_name(self, obj) -> str:
        leader = obj.campaign.leader
        full = f"{leader.first_name} {leader.last_name}".strip()
        return full or 'سرگروه'

    def get_has_rated(self, obj) -> bool:
        rated_campaign_ids = self.context.get('rated_campaign_ids')
        if rated_campaign_ids is not None:
            return obj.campaign_id in rated_campaign_ids
        return LeaderRating.objects.filter(campaign_id=obj.campaign_id, rater_id=obj.user_id).exists()


class CampaignSerializer(serializers.ModelSerializer):
    leader_name = serializers.SerializerMethodField()
    leader_phone = serializers.SerializerMethodField()
    leader_dorm = serializers.ReadOnlyField(source='leader.dormitory_name')
    leader_room = serializers.SerializerMethodField()
    leader_rating_avg = serializers.SerializerMethodField()
    leader_rating_count = serializers.SerializerMethodField()
    participants = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()
    user_has_rated = serializers.SerializerMethodField()
    my_participation = serializers.SerializerMethodField()
    open_disputes_count = serializers.SerializerMethodField()
    received_count = serializers.SerializerMethodField()
    active_participants_count = serializers.SerializerMethodField()
    verified_reviews = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    unit_price = serializers.IntegerField(read_only=True)
    remaining_capacity = serializers.SerializerMethodField()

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
    product_image = serializers.ImageField(
        required=False,
        allow_null=True,
        error_messages={
            'invalid_image': 'فایل انتخاب‌شده یک تصویر معتبر نیست.',
            'invalid': 'فایل تصویر نامعتبر است.',
        },
    )
    deadline = serializers.DateTimeField(
        required=False,
        allow_null=True,
        error_messages={
            'invalid': 'فرمت تاریخ مهلت زمانی معتبر نیست.',
        },
    )
    total_capacity = serializers.IntegerField(
        min_value=2,
        max_value=1000,
        error_messages={
            'required': 'وارد کردن ظرفیت کل باکس الزامی است.',
            'invalid': 'ظرفیت کل فقط باید شامل عدد صحیح باشد.',
            'min_value': 'ظرفیت کل باکس باید حداقل ۲ عدد باشد.',
            'max_value': 'ظرفیت کل باکس نمی‌تواند بیشتر از ۱,۰۰۰ عدد باشد.',
        },
    )
    gross_price = serializers.IntegerField(
        min_value=5000,
        max_value=500_000_000,
        error_messages={
            'required': 'وارد کردن قیمت کل باکس الزامی است.',
            'invalid': 'قیمت کل فقط باید شامل عدد صحیح باشد.',
            'min_value': 'قیمت کل باکس باید حداقل ۵,۰۰۰ تومان باشد.',
            'max_value': 'قیمت کل باکس نمی‌تواند بیشتر از ۵۰۰,۰۰۰,۰۰۰ تومان باشد.',
        },
    )

    class Meta:
        model = Campaign
        fields = '__all__'
        read_only_fields = ['leader', 'status', 'is_settled', 'settled_at', 'settled_amount', 'created_at']

    def validate_product_name(self, value):
        cleaned = re.sub(r'\s+', ' ', value.strip())
        if len(cleaned) < 2:
            raise serializers.ValidationError('نام محصول باید حداقل ۲ کاراکتر باشد.')
        letter_count = sum(
            1
            for ch in cleaned
            if ('a' <= ch.lower() <= 'z') or (('\u0600' <= ch <= '\u06FF') and ch.isalpha())
        )
        if letter_count < 2:
            raise serializers.ValidationError('نام محصول باید شامل حروف معتبر باشد و نمی‌تواند فقط عدد یا علامت باشد.')
        return cleaned

    def _validate_http_url(self, value, label):
        if not value:
            return value
        cleaned = value.strip()
        parsed = urlparse(cleaned)
        if parsed.scheme not in ('http', 'https') or not parsed.hostname or (
            '.' not in parsed.hostname and parsed.hostname not in ('localhost', '127.0.0.1')
        ):
            raise serializers.ValidationError(f'{label} معتبر نیست؛ باید با http:// یا https:// و دامنه صحیح وارد شود.')
        return cleaned

    def validate_product_link(self, value):
        return self._validate_http_url(value, 'لینک کالا')

    def validate_product_image_link(self, value):
        return self._validate_http_url(value, 'لینک تصویر کالا')

    def validate_product_image(self, value):
        if not value:
            return value
        if value.size > MAX_IMAGE_SIZE_BYTES:
            raise serializers.ValidationError('حجم تصویر نباید بیشتر از ۳ مگابایت باشد.')
        try:
            img = Image.open(value)
            img.verify()
            if img.format not in ALLOWED_IMAGE_FORMATS:
                raise serializers.ValidationError('فرمت تصویر باید JPG، PNG یا WEBP باشد.')
        except serializers.ValidationError:
            raise
        except (UnidentifiedImageError, OSError, ValueError):
            raise serializers.ValidationError('فایل انتخاب‌شده یک تصویر معتبر نیست.')
        finally:
            if hasattr(value, 'seek'):
                value.seek(0)
        return value

    def validate_deadline(self, value):
        if value is not None and self.instance is None:
            if value <= timezone.now() + timedelta(minutes=5):
                raise serializers.ValidationError('مهلت زمانی باکس باید حداقل ۵ دقیقه بعد از زمان فعلی باشد.')
        return value

    def _get_active_participations(self, obj):
        return [p for p in obj.participation_set.all() if not p.is_refunded]

    def _can_view_contact_details(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        if _is_admin(user) or obj.leader_id == user.id:
            return True
        return any(p.user_id == user.id for p in self._get_active_participations(obj))

    def _get_leader_rating_stats(self, obj):
        ratings_map = self.context.get('leader_ratings_map')
        if ratings_map is not None:
            return ratings_map.get(obj.leader_id, (None, 0))
        agg = LeaderRating.objects.filter(leader_id=obj.leader_id).aggregate(avg=Avg('score'), count=Count('id'))
        return (round(agg['avg'], 1) if agg['avg'] is not None else None, agg['count'] or 0)

    def get_leader_rating_avg(self, obj) -> Optional[float]:
        return self._get_leader_rating_stats(obj)[0]

    def get_leader_rating_count(self, obj) -> int:
        return self._get_leader_rating_stats(obj)[1]

    def get_is_member(self, obj) -> bool:
        return self._can_view_contact_details(obj)

    def get_is_bookmarked(self, obj) -> bool:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        bookmarked_ids = self.context.get('bookmarked_ids')
        if bookmarked_ids is not None:
            return obj.id in bookmarked_ids
        return Bookmark.objects.filter(user_id=user.id, campaign_id=obj.id).exists()

    def get_user_has_rated(self, obj) -> bool:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        rated_ids = self.context.get('rated_campaign_ids')
        if rated_ids is not None:
            return obj.id in rated_ids
        return LeaderRating.objects.filter(campaign_id=obj.id, rater_id=user.id).exists()

    def get_my_participation(self, obj) -> Optional[dict[str, Any]]:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return None
        for p in self._get_active_participations(obj):
            if p.user_id == user.id:
                return {
                    'id': p.id,
                    'reserved_shares': p.reserved_shares,
                    'total_cost': p.total_cost,
                    'pickup_code': p.pickup_code or None,
                    'pickup_verified_at': p.pickup_verified_at,
                    'is_received': p.is_received,
                    'received_at': p.received_at,
                    'has_open_dispute': p.disputes.filter(status='OPEN').exists(),
                }
        return None

    def get_open_disputes_count(self, obj) -> int:
        if hasattr(obj, 'open_disputes_num'):
            return obj.open_disputes_num or 0
        return obj.disputes.filter(status='OPEN').count()

    def get_remaining_capacity(self, obj) -> int:
        if hasattr(obj, 'reserved_shares_sum'):
            return max(0, obj.total_capacity - (obj.reserved_shares_sum or 0))
        return obj.remaining_capacity

    def get_received_count(self, obj) -> int:
        if hasattr(obj, 'received_num'):
            return obj.received_num or 0
        return sum(1 for p in self._get_active_participations(obj) if p.is_received)

    def get_active_participants_count(self, obj) -> int:
        if hasattr(obj, 'active_participants_num'):
            return obj.active_participants_num or 0
        return len(self._get_active_participations(obj))

    def get_image_url(self, obj) -> Optional[str]:
        if obj.product_image:
            try:
                url = obj.product_image.url
            except ValueError:
                url = None
            if url:
                # بازگرداندن مسیر نسبی /media/... تا از طریق پراکسی روی هر دامنه یا IP شبکه بدون خطا نمایش داده شود
                return url
        return obj.product_image_link or None

    def get_leader_name(self, obj) -> str:
        full = f"{obj.leader.first_name} {obj.leader.last_name}".strip()
        return full or 'سرگروه'

    def get_leader_phone(self, obj) -> Optional[str]:
        return obj.leader.phone_number if self._can_view_contact_details(obj) else None

    def get_leader_room(self, obj) -> Optional[str]:
        return obj.leader.room_number if self._can_view_contact_details(obj) else None

    def get_participants(self, obj) -> list[dict[str, Any]]:
        participations = self._get_active_participations(obj)
        ctx = {**self.context, 'can_view_contacts': self._can_view_contact_details(obj)}
        return ParticipationSerializer(participations, many=True, context=ctx).data

    def get_verified_reviews(self, obj) -> list[dict[str, Any]]:
        reviews = list(obj.ratings.all())
        return LeaderRatingSerializer(reviews, many=True).data


class LeaderRatingSerializer(serializers.ModelSerializer):
    rater_name = serializers.SerializerMethodField()
    rater_dorm = serializers.ReadOnlyField(source='rater.dormitory_name')
    campaign_id = serializers.IntegerField(read_only=True)
    campaign_name = serializers.ReadOnlyField(source='campaign.product_name')
    leader_name = serializers.SerializerMethodField()
    is_verified_buyer = serializers.SerializerMethodField()
    score = serializers.IntegerField(
        min_value=1,
        max_value=5,
        error_messages={
            'required': 'انتخاب امتیاز بین ۱ تا ۵ الزامی است.',
            'invalid': 'امتیاز باید یک عدد صحیح بین ۱ تا ۵ باشد.',
            'min_value': 'حداقل امتیاز ۱ ستاره است.',
            'max_value': 'حداکثر امتیاز ۵ ستاره است.',
        },
    )
    comment = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=300,
        error_messages={
            'max_length': 'نظر کوتاه نباید بیشتر از ۳۰۰ کاراکتر باشد.',
        },
    )

    class Meta:
        model = LeaderRating
        fields = [
            'id',
            'score',
            'comment',
            'rater_name',
            'rater_dorm',
            'campaign_id',
            'campaign_name',
            'leader_name',
            'is_verified_buyer',
            'created_at',
        ]

    def validate_comment(self, value):
        cleaned = re.sub(r'\s+', ' ', (value or '').strip())
        if not cleaned:
            return ''
        letter_count = sum(
            1
            for ch in cleaned
            if ('a' <= ch.lower() <= 'z') or (('\u0600' <= ch <= '\u06FF') and ch.isalpha())
        )
        if letter_count < 2:
            raise serializers.ValidationError('متن نظر باید شامل حروف فارسی یا انگلیسی باشد و نمی‌تواند فقط عدد یا علامت باشد.')
        return cleaned

    def get_rater_name(self, obj) -> str:
        full = f"{obj.rater.first_name} {obj.rater.last_name}".strip()
        return full or 'خریدار'

    def get_leader_name(self, obj) -> str:
        full = f"{obj.leader.first_name} {obj.leader.last_name}".strip()
        return full or 'سرگروه'

    def get_is_verified_buyer(self, obj) -> bool:
        return True


class CommentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    is_leader = serializers.SerializerMethodField()
    channel = serializers.ChoiceField(
        choices=Comment.CHANNEL_CHOICES,
        default='DELIVERY_COORD',
        required=False,
    )
    text = serializers.CharField(
        error_messages={
            'required': 'متن پیام الزامی است.',
            'blank': 'متن پیام نمی‌تواند خالی باشد.',
        }
    )

    class Meta:
        model = Comment
        fields = ['id', 'user_name', 'channel', 'text', 'created_at', 'is_leader']

    def to_internal_value(self, data):
        mutable = data.copy() if hasattr(data, 'copy') else dict(data)
        if 'text' not in mutable and 'body' in mutable:
            mutable['text'] = mutable['body']
        return super().to_internal_value(mutable)

    def validate_text(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('متن پیام نمی‌تواند خالی باشد.')
        return cleaned

    def get_user_name(self, obj) -> str:
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or 'کاربر'

    def get_is_leader(self, obj) -> bool:
        return obj.user_id == obj.campaign.leader_id


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'is_read', 'created_at']


class EscrowDisputeSerializer(serializers.ModelSerializer):
    campaign_name = serializers.ReadOnlyField(source='campaign.product_name')
    campaign_status = serializers.ReadOnlyField(source='campaign.status')
    leader_name = serializers.SerializerMethodField()
    leader_phone = serializers.SerializerMethodField()
    opened_by_name = serializers.SerializerMethodField()
    opened_by_phone = serializers.SerializerMethodField()
    resolved_by_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    reserved_shares = serializers.IntegerField(source='participation.reserved_shares', read_only=True)
    disputed_amount = serializers.SerializerMethodField()

    class Meta:
        model = EscrowDispute
        fields = [
            'id',
            'campaign',
            'campaign_name',
            'campaign_status',
            'participation',
            'opened_by',
            'opened_by_name',
            'opened_by_phone',
            'leader_name',
            'leader_phone',
            'reserved_shares',
            'disputed_amount',
            'reason',
            'status',
            'status_display',
            'admin_note',
            'resolved_by',
            'resolved_by_name',
            'created_at',
            'resolved_at',
        ]
        read_only_fields = [
            'campaign',
            'participation',
            'opened_by',
            'status',
            'admin_note',
            'resolved_by',
            'created_at',
            'resolved_at',
        ]

    def _is_admin_req(self):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        return _is_admin(user)

    def get_leader_name(self, obj) -> str:
        leader = obj.campaign.leader
        return f"{leader.first_name} {leader.last_name}".strip() or 'سرگروه'

    def get_leader_phone(self, obj) -> Optional[str]:
        return obj.campaign.leader.phone_number if self._is_admin_req() else None

    def get_opened_by_name(self, obj) -> str:
        return f"{obj.opened_by.first_name} {obj.opened_by.last_name}".strip() or 'دانشجو'

    def get_opened_by_phone(self, obj) -> Optional[str]:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if self._is_admin_req() or (user and user.id == obj.opened_by_id):
            return obj.opened_by.phone_number
        return None

    def get_resolved_by_name(self, obj) -> Optional[str]:
        if not obj.resolved_by:
            return None
        return f"{obj.resolved_by.first_name} {obj.resolved_by.last_name}".strip() or 'مدیر سامانه'

    def get_disputed_amount(self, obj) -> int:
        return int(obj.participation.total_cost)


class ProductRequestSerializer(serializers.ModelSerializer):
    votes_count = serializers.SerializerMethodField()
    has_voted = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    title = serializers.CharField(
        max_length=255,
        error_messages={
            'required': 'وارد کردن عنوان کالای پیشنهادی الزامی است.',
            'blank': 'عنوان کالا نمی‌تواند خالی باشد.',
        },
    )
    dormitory = serializers.CharField(
        max_length=100,
        error_messages={
            'required': 'وارد کردن نام خوابگاه الزامی است.',
            'blank': 'نام خوابگاه نمی‌تواند خالی باشد.',
        },
    )

    class Meta:
        model = ProductRequest
        fields = [
            'id',
            'title',
            'category',
            'category_display',
            'dormitory',
            'estimated_unit_price',
            'description',
            'created_by',
            'created_by_name',
            'votes_count',
            'has_voted',
            'status',
            'status_display',
            'created_at',
        ]
        read_only_fields = ['created_by', 'status', 'created_at']

    def get_votes_count(self, obj) -> int:
        if hasattr(obj, 'votes_num'):
            return obj.votes_num or 0
        return obj.voters.count()

    def get_has_voted(self, obj) -> bool:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        voted_ids = self.context.get('voted_request_ids')
        if voted_ids is not None:
            return obj.id in voted_ids
        return obj.voters.filter(pk=user.id).exists()

    def get_created_by_name(self, obj) -> str:
        return f"{obj.created_by.first_name} {obj.created_by.last_name}".strip() or 'دانشجو'