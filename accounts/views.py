import requests
import json
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.http import HttpResponseRedirect
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .models import Student, PaymentTransaction
from .serializers import RegisterSerializer, StudentProfileSerializer

# تنظیمات درگاه آزمایشی زرین‌پال
MERCHANT = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx' # در حالت سندباکس اهمیتی ندارد
ZP_API_REQUEST = "https://sandbox.zarinpal.com/pg/v4/payment/request.json"
ZP_API_VERIFY = "https://sandbox.zarinpal.com/pg/v4/payment/verify.json"
ZP_API_STARTPAY = "https://sandbox.zarinpal.com/pg/StartPay/{authority}"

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
    def get_object(self): return self.request.user


class WalletTopUpRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            amount = int(request.data.get('amount', 0))
        except (ValueError, TypeError):
            return Response({'detail': 'مبلغ نامعتبر است.'}, status=status.HTTP_400_BAD_REQUEST)

        if amount < 10000:
            return Response({'detail': 'حداقل مبلغ شارژ ۱۰,۰۰۰ تومان است.'}, status=status.HTTP_400_BAD_REQUEST)

        # ثبت اولیه تراکنش در دیتابیس
        payment_record = PaymentTransaction.objects.create(user=request.user, amount=amount)

        req_data = {
            "merchant_id": MERCHANT,
            "amount": amount * 10, # زرین‌پال مبالغ را به ریال می‌گیرد
            "callback_url": f"http://127.0.0.1:8000/api/accounts/wallet/verify/?payment_id={payment_record.id}",
            "description": f"شارژ کیف پول DormMarket - {request.user.phone_number}",
        }
        req_header = {"accept": "application/json", "content-type": "application/json"}
        
        try:
            res = requests.post(url=ZP_API_REQUEST, data=json.dumps(req_data), headers=req_header, timeout=10)
            res_json = res.json()
            if res_json.get('data') and res_json['data'].get('code') == 100:
                authority = res_json['data']['authority']
                payment_record.authority = authority
                payment_record.save()
                return Response({'payment_url': ZP_API_STARTPAY.format(authority=authority)})
            else:
                return Response({'detail': 'خطا در ارتباط با درگاه بانکی.'}, status=status.HTTP_400_BAD_REQUEST)
        except:
            return Response({'detail': 'خطای شبکه در اتصال به درگاه.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class WalletTopUpVerifyView(APIView):
    permission_classes = [permissions.AllowAny] # چون کاربر از سمت بانک برمی‌گردد

    @transaction.atomic
    def get(self, request):
        payment_id = request.GET.get('payment_id')
        authority = request.GET.get('Authority')
        payment_status = request.GET.get('Status')

        frontend_redirect_url = "http://localhost:5173/?payment="

        if payment_status != 'OK':
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")

        payment_record = get_object_or_404(PaymentTransaction.objects.select_for_update(), id=payment_id, authority=authority)

        if payment_record.is_paid:
            return HttpResponseRedirect(f"{frontend_redirect_url}already_paid")

        req_data = {
            "merchant_id": MERCHANT,
            "amount": payment_record.amount * 10,
            "authority": authority
        }
        req_header = {"accept": "application/json", "content-type": "application/json"}
        
        try:
            res = requests.post(url=ZP_API_VERIFY, data=json.dumps(req_data), headers=req_header, timeout=10)
            res_json = res.json()
            if res_json.get('data') and res_json['data'].get('code') == 100:
                # تایید نهایی پرداخت
                payment_record.is_paid = True
                payment_record.ref_id = res_json['data']['ref_id']
                payment_record.save()

                # اضافه کردن پول به کیف پول کاربر
                user = Student.objects.select_for_update().get(pk=payment_record.user_id)
                user.wallet_balance += payment_record.amount
                user.save(update_fields=['wallet_balance'])

                return HttpResponseRedirect(f"{frontend_redirect_url}success&ref_id={payment_record.ref_id}")
            else:
                return HttpResponseRedirect(f"{frontend_redirect_url}failed")
        except:
            return HttpResponseRedirect(f"{frontend_redirect_url}failed")