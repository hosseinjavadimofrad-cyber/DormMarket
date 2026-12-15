from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg, Count
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from .models import Student, WalletTransaction


PERSIAN_DIGITS = str.maketrans('0123456789', '۰۱۲۳۴۵۶۷۸۹')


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

    def get_rating_avg(self, obj):
        return self._get_rating_stats(obj)[0]

    def get_rating_count(self, obj):
        return self._get_rating_stats(obj)[1]


class WalletTransactionSerializer(serializers.ModelSerializer):
    transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)

    class Meta:
        model = WalletTransaction
        fields = [
            'id', 'transaction_type', 'transaction_type_display',
            'direction', 'amount', 'balance_after',
            'description', 'reference_code', 'campaign_id', 'created_at',
        ]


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
        cleaned = value.strip()
        if not cleaned.isdigit() or len(cleaned) != 11 or not cleaned.startswith('09'):
            raise serializers.ValidationError('شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.')
        return cleaned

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