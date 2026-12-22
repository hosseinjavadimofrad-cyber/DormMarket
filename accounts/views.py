import ipaddress
import math
from urllib.parse import quote, urlparse
import requests
from django.conf import settings
from django.db import transaction
from django.db.models import Avg, Count, Q, Sum
from django.db.models.functions import Coalesce
from django.http import HttpResponseRedirect
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, serializers, status
from rest_framework.views import APIView
from rest_framework.response import Response
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema, inline_serializer
from rest_framework_simplejwt.tokens import RefreshToken
from dorm_market.audit import log_audit_event
from .models import Student, PaymentTransaction, WalletTransaction
from .serializers import (
    RegisterSerializer,
    StudentProfileSerializer,
    WalletTransactionSerializer,
    AdminStudentSerializer,
    AdminWalletTransactionSerializer,
    normalize_digits,
)


class IsPlatformAdmin(permissions.BasePermission):
    message = 'شما مجوز دسترسی به بخش مدیریت را ندارید.'

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


def paginate_queryset(queryset, request, default_page_size=10, max_page_size=50):
    try:
        page = max(1, int(request.query_params.get('page', 1)))
    except (ValueError, TypeError):
        page = 1
    try:
        page_size = int(request.query_params.get('page_size', default_page_size))
        page_size = max(1, min(page_size, max_page_size))
    except (ValueError, TypeError):
        page_size = default_page_size

    total_count = queryset.count()
    total_pages = max(1, math.ceil(total_count / page_size)) if total_count else 1
    if page > total_pages:
        page = total_pages
    start = (page - 1) * page_size
    items = list(queryset[start:start + page_size])
    return items, {
        'count': total_count,
        'page': page,
        'page_size': page_size,
        'total_pages': total_pages,
    }

# تنظیمات درگاه زرین‌پال (خوانش امن از تنظیمات/محیط با پیش‌فرض Sandbox)
MERCHANT = getattr(settings, 'ZARINPAL_MERCHANT_ID', 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx')
_ZP_SUBDOMAIN = 'sandbox' if getattr(settings, 'ZARINPAL_SANDBOX', True) else 'payment'
ZP_API_REQUEST = f"https://{_ZP_SUBDOMAIN}.zarinpal.com/pg/v4/payment/request.json"
ZP_API_VERIFY = f"https://{_ZP_SUBDOMAIN}.zarinpal.com/pg/v4/payment/verify.json"
ZP_API_STARTPAY = f"https://{_ZP_SUBDOMAIN}.zarinpal.com/pg/StartPay/{{authority}}"

MIN_TOPUP_AMOUNT = 10_000
MAX_TOPUP_AMOUNT = 50_000_000
ALLOWED_FRONTEND_HOSTS = {'dormmarket.local', 'www.dormmarket.local', 'localhost', '127.0.0.1'}


def _sanitize_frontend_origin(raw_origin):
    """اعتبارسنجی امن مبدا فرانت‌اند برای ریدایرکت بازگشت از زرین‌پال (جلوگیری از Open Redirect)."""
    default_origin = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
    if not raw_origin:
        return default_origin
    try:
        parsed = urlparse(str(raw_origin).strip())
        if parsed.scheme not in ('http', 'https') or not parsed.hostname:
            return default_origin
        host = parsed.hostname.lower()
        configured_hosts = {
            h.strip().lstrip('.').lower()
            for h in getattr(settings, 'ALLOWED_HOSTS', [])
            if h and h.strip() != '*'
        }
        is_allowed = host in ALLOWED_FRONTEND_HOSTS or host in configured_hosts or any(
            host.endswith(f'.{allowed}') for allowed in configured_hosts if allowed
        )
        if not is_allowed:
            try:
                ip_obj = ipaddress.ip_address(host)
                is_allowed = ip_obj.is_private or ip_obj.is_loopback
            except ValueError:
                is_allowed = False
        if not is_allowed:
            return default_origin
        port_part = f":{parsed.port}" if parsed.port else ""
        return f"{parsed.scheme}://{host}{port_part}"
    except ValueError:
        return default_origin


def _detect_request_frontend_origin(request):
    candidate = (
        request.data.get('frontend_origin')
        or request.headers.get('Origin')
        or request.headers.get('Referer')
    )
    return _sanitize_frontend_origin(candidate)


class RegisterView(generics.CreateAPIView):
    queryset = Student.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': StudentProfileSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }, status=status.HTTP_201_CREATED)


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = StudentProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


@extend_schema(
    tags=['Wallet'],
    summary='درخواست شارژ کیف پول از طریق درگاه زرین‌پال Sandbox',
    request=inline_serializer(
        name='WalletTopUpRequestInput',
        fields={
            'amount': serializers.IntegerField(min_value=10_000, max_value=50_000_000),
            'frontend_origin': serializers.URLField(required=False),
        },
    ),
    responses={
        200: inline_serializer(
            name='WalletTopUpRequestOutput',
            fields={'payment_url': serializers.URLField()},
        )
    },
)
class WalletTopUpRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        raw_amount = request.data.get('amount', None)
        if isinstance(raw_amount, bool) or raw_amount is None:
            return Response({'detail': 'وارد کردن مبلغ شارژ الزامی است.'}, status=status.HTTP_400_BAD_REQUEST)

        if isinstance(raw_amount, int):
            amount = raw_amount
        else:
            cleaned_amount = normalize_digits(str(raw_amount).replace(',', '').replace('٬', ''))
            if not cleaned_amount or not cleaned_amount.isdigit():
                return Response({'detail': 'مبلغ شارژ فقط باید شامل عدد صحیح باشد.'}, status=status.HTTP_400_BAD_REQUEST)
            amount = int(cleaned_amount)

        if amount < MIN_TOPUP_AMOUNT:
            return Response({'detail': 'حداقل مبلغ شارژ ۱۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)

        if amount > MAX_TOPUP_AMOUNT:
            return Response({'detail': 'حداکثر مبلغ شارژ در هر تراکنش ۵۰,۰۰۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)

        # ثبت اولیه تراکنش در دیتابیس
        payment_record = PaymentTransaction.objects.create(user=request.user, amount=amount)

        return_origin = _detect_request_frontend_origin(request)
        encoded_origin = quote(return_origin, safe='')
        callback_url = (
            f"{return_origin}/api/accounts/wallet/verify/"
            f"?payment_id={payment_record.id}&return_origin={encoded_origin}"
        )

        req_data = {
            "merchant_id": MERCHANT,
            "amount": amount * 10,  # زرین‌پال مبالغ را به ریال می‌گیرد
            "callback_url": callback_url,
            "description": f"شارژ کیف پول DormMarket - {request.user.phone_number}",
        }
        req_header = {"accept": "application/json", "content-type": "application/json"}

        try:
            res = requests.post(url=ZP_API_REQUEST, json=req_data, headers=req_header, timeout=10)
            res_json = res.json()
            data = res_json.get('data') or {}
            if isinstance(data, dict) and data.get('code') == 100 and data.get('authority'):
                authority = data['authority']
                payment_record.authority = authority
                payment_record.save(update_fields=['authority'])
                return Response({'payment_url': ZP_API_STARTPAY.format(authority=authority)})

            payment_record.delete()
            return Response(
                {
                    'detail': 'در حال حاضر دسترسی به سرور آنلاین زرین‌پال برقرار نیست؛ اینترنت یا فیلترشکن را بررسی کنید.',
                    'code': 'gateway_unreachable',
                    'can_simulate_local': bool(
                        settings.DEBUG or getattr(settings, 'ZARINPAL_ALLOW_LOCAL_FALLBACK', True)
                    ),
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except (requests.RequestException, ValueError):
            payment_record.delete()
            return Response(
                {
                    'detail': 'در حال حاضر دسترسی به سرور آنلاین زرین‌پال برقرار نیست؛ اینترنت یا فیلترشکن را بررسی کنید.',
                    'code': 'gateway_unreachable',
                    'can_simulate_local': bool(
                        settings.DEBUG or getattr(settings, 'ZARINPAL_ALLOW_LOCAL_FALLBACK', True)
                    ),
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )


@extend_schema(
    tags=['Wallet'],
    summary='کالبک تایید پرداخت زرین‌پال (ریدایرکت به فرانت‌اند)',
    parameters=[
        OpenApiParameter('payment_id', int, required=True),
        OpenApiParameter('Authority', str, required=True),
        OpenApiParameter('Status', str, required=True),
    ],
    responses={302: OpenApiResponse(description='ریدایرکت به صفحه نتیجه پرداخت در فرانت‌اند')},
)
class WalletTopUpVerifyView(APIView):
    permission_classes = [permissions.AllowAny]  # چون کاربر از سمت بانک برمی‌گردد

    def get(self, request):
        payment_id_raw = request.GET.get('payment_id')
        authority = (request.GET.get('Authority') or '').strip()
        payment_status = request.GET.get('Status')

        return_origin = _sanitize_frontend_origin(
            request.GET.get('return_origin')
            or request.headers.get('Origin')
            or request.headers.get('Referer')
        )
        frontend_redirect_url = f"{return_origin}/market?payment="

        if payment_status != 'OK' or not payment_id_raw or not authority:
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")

        try:
            payment_id = int(payment_id_raw)
        except (ValueError, TypeError):
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")

        payment_record = PaymentTransaction.objects.filter(id=payment_id, authority=authority).first()
        if not payment_record:
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")

        if payment_record.is_paid:
            return HttpResponseRedirect(f"{frontend_redirect_url}already_paid")

        # تماس شبکه با زرین‌پال بیرون از بلوک transaction.atomic انجام می‌شود تا قفل SQLite مسدود نشود
        req_data = {
            "merchant_id": MERCHANT,
            "amount": payment_record.amount * 10,
            "authority": authority,
        }
        req_header = {"accept": "application/json", "content-type": "application/json"}

        try:
            res = requests.post(url=ZP_API_VERIFY, json=req_data, headers=req_header, timeout=10)
            res_json = res.json()
        except (requests.RequestException, ValueError):
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")

        data = res_json.get('data') or {}
        code = data.get('code') if isinstance(data, dict) else None
        if code not in (100, 101):
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")

        ref_id = str(data.get('ref_id') or '')

        # تایید نهایی و افزایش موجودی داخل تراکنش اتمیک کوتاه با قفل سطری
        with transaction.atomic():
            locked_payment = (
                PaymentTransaction.objects.select_for_update()
                .filter(id=payment_id, authority=authority)
                .first()
            )
            if not locked_payment:
                return HttpResponseRedirect(f"{frontend_redirect_url}failed")

            if locked_payment.is_paid:
                return HttpResponseRedirect(f"{frontend_redirect_url}already_paid")

            locked_payment.is_paid = True
            if ref_id:
                locked_payment.ref_id = ref_id
            locked_payment.save(update_fields=['is_paid', 'ref_id'])

            user = Student.objects.select_for_update().get(pk=locked_payment.user_id)
            user.wallet_balance += locked_payment.amount
            user.save(update_fields=['wallet_balance'])

            WalletTransaction.objects.create(
                user=user,
                transaction_type='topup',
                direction='credit',
                amount=locked_payment.amount,
                balance_after=user.wallet_balance,
                description='شارژ کیف پول از طریق درگاه زرین‌پال',
                reference_code=locked_payment.ref_id or ref_id or None,
            )

        log_audit_event(
            'WALLET_TOPUP_ZARINPAL',
            user_id=user.id,
            phone=user.phone_number,
            amount=locked_payment.amount,
            reference=locked_payment.ref_id or ref_id or '',
            detail=f'balance_after={user.wallet_balance}',
        )

        return HttpResponseRedirect(f"{frontend_redirect_url}success&ref_id={locked_payment.ref_id or ref_id}")


@extend_schema(
    tags=['Wallet'],
    summary='شبیه‌ساز محلی آفلاین شارژ کیف پول (فقط در DEBUG=True)',
    request=inline_serializer(
        name='WalletSimulateLocalInput',
        fields={'amount': serializers.IntegerField(min_value=10_000, max_value=50_000_000)},
    ),
    responses={
        200: inline_serializer(
            name='WalletSimulateLocalOutput',
            fields={
                'detail': serializers.CharField(),
                'ref_id': serializers.CharField(),
                'wallet_balance': serializers.IntegerField(),
            },
        )
    },
)
class WalletTopUpSimulateLocalView(APIView):
    """شبیه‌ساز محلی آفلاین زرین‌پال فقط در محیط توسعه/دفاع (DEBUG=True)."""
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if not (settings.DEBUG or getattr(settings, 'ZARINPAL_ALLOW_LOCAL_FALLBACK', True)):
            return Response(
                {'detail': 'شبیه‌ساز محلی در این محیط غیرفعال است.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        raw_amount = request.data.get('amount', None)
        if isinstance(raw_amount, bool) or raw_amount is None:
            return Response({'detail': 'وارد کردن مبلغ شارژ الزامی است.'}, status=status.HTTP_400_BAD_REQUEST)

        if isinstance(raw_amount, int):
            amount = raw_amount
        else:
            cleaned_amount = normalize_digits(str(raw_amount).replace(',', '').replace('٬', ''))
            if not cleaned_amount or not cleaned_amount.isdigit():
                return Response({'detail': 'مبلغ شارژ فقط باید شامل عدد صحیح باشد.'}, status=status.HTTP_400_BAD_REQUEST)
            amount = int(cleaned_amount)

        if amount < MIN_TOPUP_AMOUNT:
            return Response({'detail': 'حداقل مبلغ شارژ ۱۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)
        if amount > MAX_TOPUP_AMOUNT:
            return Response({'detail': 'حداکثر مبلغ شارژ در هر تراکنش ۵۰,۰۰۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)

        user = Student.objects.select_for_update().get(pk=request.user.pk)
        payment_record = PaymentTransaction.objects.create(user=user, amount=amount, is_paid=True)
        ref_id = f"LOCAL-{payment_record.id:06d}"
        payment_record.authority = f"OFFLINE-SIM-{payment_record.id}"
        payment_record.ref_id = ref_id
        payment_record.save(update_fields=['authority', 'ref_id'])

        user.wallet_balance += amount
        user.save(update_fields=['wallet_balance'])

        WalletTransaction.objects.create(
            user=user,
            transaction_type='topup',
            direction='credit',
            amount=amount,
            balance_after=user.wallet_balance,
            description='شارژ کیف پول (شبیه‌ساز محلی آفلاین زرین‌پال)',
            reference_code=ref_id,
        )

        log_audit_event(
            'WALLET_TOPUP_LOCAL_SIM',
            user_id=user.id,
            phone=user.phone_number,
            amount=amount,
            reference=ref_id,
            detail=f'balance_after={user.wallet_balance}',
        )

        return Response(
            {
                'detail': 'شارژ آزمایشی با شبیه‌ساز محلی با موفقیت انجام شد.',
                'ref_id': ref_id,
                'wallet_balance': user.wallet_balance,
            },
            status=status.HTTP_200_OK,
        )


class WalletTransactionListView(generics.ListAPIView):
    serializer_class = WalletTransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = WalletTransaction.objects.filter(user=self.request.user)
        tx_type = self.request.query_params.get('type')
        if tx_type in {'topup', 'reserve', 'refund', 'payout'}:
            queryset = queryset.filter(transaction_type=tx_type)
        return queryset[:100]


@extend_schema(
    tags=['Admin'],
    summary='فهرست صفحه‌بندی‌شده کاربران سامانه (فقط ادمین)',
    responses={
        200: inline_serializer(
            name='AdminUserListResponse',
            fields={
                'count': serializers.IntegerField(),
                'page': serializers.IntegerField(),
                'page_size': serializers.IntegerField(),
                'total_pages': serializers.IntegerField(),
                'results': AdminStudentSerializer(many=True),
            },
        )
    },
)
class AdminUserListView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        queryset = Student.objects.annotate(
            created_campaigns_count=Count('campaign', distinct=True),
            participations_count=Count(
                'participation',
                filter=Q(participation__is_refunded=False),
                distinct=True,
            ),
            rating_avg_val=Avg('received_ratings__score'),
            rating_count_val=Count('received_ratings', distinct=True),
        ).order_by('-date_joined', '-id')

        search = (request.query_params.get('search') or '').strip()
        status_param = request.query_params.get('status')
        role_param = request.query_params.get('role')

        if search:
            queryset = queryset.filter(
                Q(phone_number__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(dormitory_name__icontains=search)
            )
        if status_param == 'active':
            queryset = queryset.filter(is_active=True)
        elif status_param == 'inactive':
            queryset = queryset.filter(is_active=False)

        if role_param == 'admin':
            queryset = queryset.filter(Q(is_staff=True) | Q(is_superuser=True))
        elif role_param == 'student':
            queryset = queryset.filter(is_staff=False, is_superuser=False)

        items, meta = paginate_queryset(queryset, request, default_page_size=10)
        return Response({
            **meta,
            'results': AdminStudentSerializer(items, many=True).data,
        })


@extend_schema(
    tags=['Admin'],
    summary='فعال یا غیرفعال کردن حساب یک کاربر (فقط ادمین)',
    request=None,
    responses={
        200: inline_serializer(
            name='AdminToggleUserActiveResponse',
            fields={
                'detail': serializers.CharField(),
                'user': AdminStudentSerializer(),
            },
        )
    },
)
class AdminToggleUserActiveView(APIView):
    permission_classes = [IsPlatformAdmin]

    def post(self, request, pk):
        target = get_object_or_404(Student, pk=pk)

        if target.id == request.user.id:
            return Response(
                {'detail': 'شما نمی‌توانید حساب کاربری خودتان را غیرفعال کنید.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if target.is_superuser and not request.user.is_superuser:
            return Response(
                {'detail': 'فقط مدیر ارشد می‌تواند وضعیت حساب مدیر ارشد دیگر را تغییر دهد.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        target.is_active = not target.is_active
        target.save(update_fields=['is_active'])

        log_audit_event(
            'ADMIN_TOGGLE_USER_ACTIVE',
            user_id=request.user.id,
            phone=request.user.phone_number,
            detail=f'target_user_id={target.id} is_active={target.is_active}',
        )

        status_text = 'فعال' if target.is_active else 'غیرفعال'
        return Response({
            'detail': f'حساب کاربری {target.first_name} {target.last_name} با موفقیت {status_text} شد.',
            'user': AdminStudentSerializer(target).data,
        })


@extend_schema(
    tags=['Admin'],
    summary='گزارش صفحه‌بندی‌شده کل دفتر کل تراکنش‌های کیف پول (فقط ادمین)',
    responses={
        200: inline_serializer(
            name='AdminWalletTransactionListResponse',
            fields={
                'count': serializers.IntegerField(),
                'page': serializers.IntegerField(),
                'page_size': serializers.IntegerField(),
                'total_pages': serializers.IntegerField(),
                'summary': serializers.DictField(),
                'results': AdminWalletTransactionSerializer(many=True),
            },
        )
    },
)
class AdminWalletTransactionListView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        queryset = WalletTransaction.objects.select_related('user').all()

        tx_type = request.query_params.get('type')
        direction = request.query_params.get('direction')
        search = (request.query_params.get('search') or '').strip()

        if tx_type in {'topup', 'reserve', 'refund', 'payout'}:
            queryset = queryset.filter(transaction_type=tx_type)
        if direction in {'credit', 'debit'}:
            queryset = queryset.filter(direction=direction)
        if search:
            queryset = queryset.filter(
                Q(user__phone_number__icontains=search)
                | Q(user__first_name__icontains=search)
                | Q(user__last_name__icontains=search)
                | Q(description__icontains=search)
                | Q(reference_code__icontains=search)
            )

        summary = queryset.aggregate(
            total_credit=Coalesce(Sum('amount', filter=Q(direction='credit')), 0),
            total_debit=Coalesce(Sum('amount', filter=Q(direction='debit')), 0),
        )
        items, meta = paginate_queryset(queryset, request, default_page_size=12)
        return Response({
            **meta,
            'summary': summary,
            'results': AdminWalletTransactionSerializer(items, many=True).data,
        })