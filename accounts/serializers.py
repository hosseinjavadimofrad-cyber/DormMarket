import re
from typing import Optional
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg, Count
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from .models import Student, WalletTransaction


PERSIAN_DIGITS = str.maketrans('0123456789', '۰۱۲۳۴۵۶۷۸۹')
DIGIT_NORMALIZER = str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789')


def normalize_digits(value):
    return str(value or '').translate(DIGIT_NORMALIZER).strip()


def validate_human_text_field(value, field_label):
    cleaned = re.sub(r'\s+', ' ', str(value or '').strip())
    if len(cleaned) < 2:
        raise serializers.ValidationError(f'{field_label} باید حداقل ۲ حرف باشد.')
    for ch in cleaned:
        is_latin = 'a' <= ch.lower() <= 'z'
        is_persian_letter = ('\u0600' <= ch <= '\u06FF') and (ch.isalpha() or ('\u064B' <= ch <= '\u0655'))
        is_space = ch in (' ', '\u200c')
        if not (is_latin or is_persian_letter or is_space):
            if ch.isdigit():
                raise serializers.ValidationError(f'{field_label} فقط باید شامل حروف باشد؛ وارد کردن عدد مجاز نیست.')
            raise serializers.ValidationError(f'{field_label} فقط باید شامل حروف فارسی یا انگلیسی و فاصله باشد.')
    return cleaned


def validate_room_number_field(value):
    cleaned = normalize_digits(value)
    if not cleaned:
        raise serializers.ValidationError('شماره اتاق نمی‌تواند خالی باشد.')
    if not cleaned.isdigit():
        raise serializers.ValidationError('شماره اتاق فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).')
    if int(cleaned) <= 0 or len(cleaned) > 6:
        raise serializers.ValidationError('شماره اتاق باید یک عدد معتبر بین ۱ تا ۹۹۹۹۹۹ باشد.')
    return cleaned


def translate_password_error(err):
    code = getattr(err, 'code', None)
    params = getattr(err, 'params', None) or {}

    if code == 'password_too_short':
        min_len = str(params.get('min_length', 8)).translate(PERSIAN_DIGITS)
        return f'رمز عبور کوتاه است و باید حداقل {min_len} کاراکتر باشد.'
    if code == 'password_too_similar':
        return 'رمز عبور نباید به اطلاعات شخصی شما (نام، نام خانوادگی یا شماره موبایل) شباهت زیادی داشته باشد.'
    if code == 'password_too_common':
        return 'این رمز عبور بیش از حد ساده و رایج است؛ لطفاً رمز امن‌تری انتخاب کنید.'
    if code == 'password_entirely_numeric':
        return 'رمز عبور نمی‌تواند تماماً از اعداد تشکیل شده باشد؛ از حروف نیز استفاده کنید.'
    return 'رمز عبور انتخابی به اندازه کافی ایمن نیست؛ لطفاً ترکیبی از حروف و اعداد انتخاب کنید.'


class StudentProfileSerializer(serializers.ModelSerializer):
    rating_avg = serializers.SerializerMethodField()
    rating_count = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            'id', 'phone_number', 'first_name', 'last_name',
            'dormitory_name', 'room_number', 'wallet_balance',
            'is_staff', 'is_superuser', 'rating_avg', 'rating_count',
        ]
        read_only_fields = [
            'id', 'phone_number', 'wallet_balance',
            'is_staff', 'is_superuser', 'rating_avg', 'rating_count',
        ]
        extra_kwargs = {
            'first_name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن نام الزامی است.', 'blank': 'نام نمی‌تواند خالی باشد.'},
            },
            'last_name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن نام خانوادگی الزامی است.', 'blank': 'نام خانوادگی نمی‌تواند خالی باشد.'},
            },
            'dormitory_name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن نام خوابگاه الزامی است.', 'blank': 'نام خوابگاه نمی‌تواند خالی باشد.'},
            },
            'room_number': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن شماره اتاق الزامی است.', 'blank': 'شماره اتاق نمی‌تواند خالی باشد.'},
            },
        }

    def _get_rating_stats(self, obj):
        if not hasattr(obj, '_cached_rating_stats'):
            agg = obj.received_ratings.aggregate(avg=Avg('score'), count=Count('id'))
            obj._cached_rating_stats = (
                round(agg['avg'], 1) if agg['avg'] is not None else None,
                agg['count'] or 0,
            )
        return obj._cached_rating_stats

    def get_rating_avg(self, obj) -> Optional[float]:
        return self._get_rating_stats(obj)[0]

    def get_rating_count(self, obj) -> int:
        return self._get_rating_stats(obj)[1]

    def validate_first_name(self, value):
        return validate_human_text_field(value, 'نام')

    def validate_last_name(self, value):
        return validate_human_text_field(value, 'نام خانوادگی')

    def validate_dormitory_name(self, value):
        return validate_human_text_field(value, 'نام خوابگاه')

    def validate_room_number(self, value):
        return validate_room_number_field(value)


class WalletTransactionSerializer(serializers.ModelSerializer):
    transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)

    class Meta:
        model = WalletTransaction
        fields = [
            'id', 'transaction_type', 'transaction_type_display',
            'direction', 'amount', 'balance_after',
            'description', 'reference_code', 'campaign_id', 'created_at',
        ]


class AdminStudentSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    dorm_name = serializers.ReadOnlyField(source='dormitory_name')
    created_campaigns_count = serializers.SerializerMethodField()
    participations_count = serializers.SerializerMethodField()
    rating_avg = serializers.SerializerMethodField()
    rating_count = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            'id', 'phone_number', 'first_name', 'last_name', 'full_name',
            'dormitory_name', 'dorm_name', 'room_number', 'wallet_balance',
            'is_active', 'is_staff', 'is_superuser', 'date_joined',
            'created_campaigns_count', 'participations_count',
            'rating_avg', 'rating_count',
        ]

    def get_full_name(self, obj) -> str:
        name = f"{obj.first_name or ''} {obj.last_name or ''}".strip()
        return name or 'دانشجو'

    def get_created_campaigns_count(self, obj) -> int:
        if hasattr(obj, 'created_campaigns_count'):
            return obj.created_campaigns_count or 0
        return obj.campaign_set.count()

    def get_participations_count(self, obj) -> int:
        if hasattr(obj, 'participations_count'):
            return obj.participations_count or 0
        return obj.participation_set.filter(is_refunded=False).count()

    def get_rating_avg(self, obj) -> Optional[float]:
        if hasattr(obj, 'rating_avg_val'):
            return round(obj.rating_avg_val, 1) if obj.rating_avg_val is not None else None
        agg = obj.received_ratings.aggregate(avg=Avg('score'))
        return round(agg['avg'], 1) if agg['avg'] is not None else None

    def get_rating_count(self, obj) -> int:
        if hasattr(obj, 'rating_count_val'):
            return obj.rating_count_val or 0
        return obj.received_ratings.count()


class AdminWalletTransactionSerializer(WalletTransactionSerializer):
    user_name = serializers.SerializerMethodField()
    user_phone = serializers.ReadOnlyField(source='user.phone_number')
    user_dorm = serializers.ReadOnlyField(source='user.dormitory_name')

    class Meta(WalletTransactionSerializer.Meta):
        fields = WalletTransactionSerializer.Meta.fields + [
            'user_name', 'user_phone', 'user_dorm',
        ]

    def get_user_name(self, obj) -> str:
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full or 'دانشجو'


class RegisterSerializer(serializers.ModelSerializer):
    phone_number = serializers.CharField(
        max_length=11,
        validators=[
            UniqueValidator(
                queryset=Student.objects.all(),
                message='این شماره موبایل قبلاً در سیستم ثبت شده است.',
            )
        ],
        error_messages={
            'required': 'وارد کردن شماره موبایل الزامی است.',
            'blank': 'شماره موبایل نمی‌تواند خالی باشد.',
            'max_length': 'شماره موبایل باید دقیقاً ۱۱ رقم باشد.',
        },
    )
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={'input_type': 'password'},
        label='رمز عبور',
        error_messages={
            'required': 'وارد کردن رمز عبور الزامی است.',
            'blank': 'رمز عبور نمی‌تواند خالی باشد.',
            'min_length': 'رمز عبور باید حداقل ۸ کاراکتر باشد.',
        },
    )
    password_confirm = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'},
        label='تکرار رمز عبور',
        error_messages={
            'required': 'تکرار رمز عبور الزامی است.',
            'blank': 'تکرار رمز عبور نمی‌تواند خالی باشد.',
        },
    )

    class Meta:
        model = Student
        fields = [
            'phone_number', 'first_name', 'last_name',
            'dormitory_name', 'room_number', 'password', 'password_confirm',
        ]
        extra_kwargs = {
            'first_name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن نام الزامی است.', 'blank': 'نام نمی‌تواند خالی باشد.'},
            },
            'last_name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن نام خانوادگی الزامی است.', 'blank': 'نام خانوادگی نمی‌تواند خالی باشد.'},
            },
            'dormitory_name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن نام خوابگاه الزامی است.', 'blank': 'نام خوابگاه نمی‌تواند خالی باشد.'},
            },
            'room_number': {
                'required': True,
                'allow_blank': False,
                'error_messages': {'required': 'وارد کردن شماره اتاق الزامی است.', 'blank': 'شماره اتاق نمی‌تواند خالی باشد.'},
            },
        }

    def validate_phone_number(self, value):
        cleaned = normalize_digits(value)
        if not cleaned.isdigit():
            raise serializers.ValidationError('شماره موبایل فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).')
        if len(cleaned) != 11 or not cleaned.startswith('09'):
            raise serializers.ValidationError('شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.')
        return cleaned

    def validate_first_name(self, value):
        return validate_human_text_field(value, 'نام')

    def validate_last_name(self, value):
        return validate_human_text_field(value, 'نام خانوادگی')

    def validate_dormitory_name(self, value):
        return validate_human_text_field(value, 'نام خوابگاه')

    def validate_room_number(self, value):
        return validate_room_number_field(value)

    def validate(self, attrs):
        password = attrs.get('password')
        password_confirm = attrs.get('password_confirm')

        if password != password_confirm:
            raise serializers.ValidationError({'password_confirm': 'رمز عبور و تکرار آن یکسان نیستند.'})

        temp_user = Student(
            phone_number=attrs.get('phone_number', ''),
            first_name=attrs.get('first_name', ''),
            last_name=attrs.get('last_name', ''),
            dormitory_name=attrs.get('dormitory_name', ''),
            room_number=attrs.get('room_number', ''),
        )
        try:
            validate_password(password, user=temp_user)
        except DjangoValidationError as exc:
            persian_errors = []
            for err in exc.error_list:
                msg = translate_password_error(err)
                if msg not in persian_errors:
                    persian_errors.append(msg)
            raise serializers.ValidationError({'password': persian_errors})

        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        return Student.objects.create_user(password=password, **validated_data)