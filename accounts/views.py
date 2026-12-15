import requests
from django.db import transaction
from django.http import HttpResponseRedirect
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .models import Student, PaymentTransaction, WalletTransaction
from .serializers import RegisterSerializer, StudentProfileSerializer, WalletTransactionSerializer

# تنظیمات درگاه آزمایشی زرین‌پال
MERCHANT = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'  # در حالت سندباکس اهمیتی ندارد
ZP_API_REQUEST = "https://sandbox.zarinpal.com/pg/v4/payment/request.json"
ZP_API_VERIFY = "https://sandbox.zarinpal.com/pg/v4/payment/verify.json"
ZP_API_STARTPAY = "https://sandbox.zarinpal.com/pg/StartPay/{authority}"

MIN_TOPUP_AMOUNT = 10_000
MAX_TOPUP_AMOUNT = 50_000_000


class RegisterView(generics.CreateAPIView):
    queryset = Student.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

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


class WalletTopUpRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        raw_amount = request.data.get('amount', 0)
        if isinstance(raw_amount, bool):
            return Response({'detail': 'مبلغ نامعتبر است.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            amount = int(raw_amount)
        except (ValueError, TypeError):
            return Response({'detail': 'مبلغ نامعتبر است.'}, status=status.HTTP_400_BAD_REQUEST)

        if amount < MIN_TOPUP_AMOUNT:
            return Response({'detail': 'حداقل مبلغ شارژ ۱۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)

        if amount > MAX_TOPUP_AMOUNT:
            return Response({'detail': 'حداکثر مبلغ شارژ در هر تراکنش ۵۰,۰۰۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)

        # ثبت اولیه تراکنش در دیتابیس
        payment_record = PaymentTransaction.objects.create(user=request.user, amount=amount)

        req_data = {
            "merchant_id": MERCHANT,
            "amount": amount * 10,  # زرین‌پال مبالغ را به ریال می‌گیرد
            "callback_url": f"http://127.0.0.1:8000/api/accounts/wallet/verify/?payment_id={payment_record.id}",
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
            return Response({'detail': 'خطا در ارتباط با درگاه بانکی.'}, status=status.HTTP_400_BAD_REQUEST)
        except (requests.RequestException, ValueError):
            payment_record.delete()
            return Response({'detail': 'خطای شبکه در اتصال به درگاه پرداخت.'}, status=status.HTTP_502_BAD_GATEWAY)


class WalletTopUpVerifyView(APIView):
    permission_classes = [permissions.AllowAny]  # چون کاربر از سمت بانک برمی‌گردد

    def get(self, request):
        payment_id_raw = request.GET.get('payment_id')
        authority = (request.GET.get('Authority') or '').strip()
        payment_status = request.GET.get('Status')

        frontend_redirect_url = "http://localhost:5173/?payment="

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

        return HttpResponseRedirect(f"{frontend_redirect_url}success&ref_id={locked_payment.ref_id or ref_id}")


class WalletTransactionListView(generics.ListAPIView):
    serializer_class = WalletTransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = WalletTransaction.objects.filter(user=self.request.user)
        tx_type = self.request.query_params.get('type')
        if tx_type in {'topup', 'reserve', 'refund', 'payout'}:
            queryset = queryset.filter(transaction_type=tx_type)
        return queryset[:100]