from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

# ۱. ساخت مدیر اختصاصی برای ایجاد کاربر با شماره موبایل
class CustomUserManager(BaseUserManager):
    def create_user(self, phone_number, password=None, **extra_fields):
        if not phone_number:
            raise ValueError('شماره موبایل نباید خالی باشد')
        user = self.model(phone_number=phone_number, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, phone_number, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(phone_number, password, **extra_fields)

# ۲. جدول دانشجو (مثل قبل)
class Student(AbstractUser):
    username = None 
    phone_number = models.CharField(max_length=11, unique=True, verbose_name="شماره موبایل")
    dormitory_name = models.CharField(max_length=100, verbose_name="نام خوابگاه")
    room_number = models.CharField(max_length=10, verbose_name="شماره اتاق")
    wallet_balance = models.PositiveIntegerField(default=0, verbose_name="موجودی کیف پول (تومان)")

    USERNAME_FIELD = 'phone_number'
    REQUIRED_FIELDS = ['first_name', 'last_name', 'dormitory_name', 'room_number']

    # ۳. اتصال مدیر اختصاصی به جدول دانشجو
    objects = CustomUserManager()

    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.dormitory_name} (اتاق {self.room_number})"
        # ۴. مدل تراکنش‌های مالی (برای درگاه پرداخت)
class PaymentTransaction(models.Model):
    user = models.ForeignKey(Student, on_delete=models.CASCADE, verbose_name="دانشجو")
    amount = models.PositiveIntegerField(verbose_name="مبلغ (تومان)")
    authority = models.CharField(max_length=100, unique=True, null=True, blank=True, verbose_name="کد اتوریتی زرین‌پال")
    is_paid = models.BooleanField(default=False, verbose_name="وضعیت پرداخت")
    ref_id = models.CharField(max_length=100, null=True, blank=True, verbose_name="کد پیگیری")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.phone_number} - {self.amount}T - {'Paid' if self.is_paid else 'Pending'}"


class WalletTransaction(models.Model):
    TYPE_CHOICES = [
        ('topup', 'شارژ از درگاه زرین‌پال'),
        ('reserve', 'رزرو سهم در باکس'),
        ('refund', 'بازگشت وجه'),
        ('payout', 'تسویه با سرگروه'),
    ]
    DIRECTION_CHOICES = [
        ('credit', 'واریز'),
        ('debit', 'برداشت'),
    ]

    user = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='wallet_transactions',
        verbose_name='دانشجو',
    )
    transaction_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        verbose_name='نوع تراکنش',
    )
    direction = models.CharField(
        max_length=10,
        choices=DIRECTION_CHOICES,
        verbose_name='جهت تراکنش',
    )
    amount = models.PositiveIntegerField(verbose_name='مبلغ (تومان)')
    balance_after = models.PositiveIntegerField(default=0, verbose_name='موجودی پس از تراکنش')
    description = models.CharField(max_length=255, verbose_name='شرح تراکنش')
    reference_code = models.CharField(max_length=100, null=True, blank=True, verbose_name='کد پیگیری / مرجع')
    campaign_id = models.PositiveIntegerField(null=True, blank=True, verbose_name='شناسه باکس')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاریخ ثبت')

    class Meta:
        ordering = ['-created_at', '-id']
        verbose_name = 'تراکنش کیف پول'
        verbose_name_plural = 'تراکنش‌های کیف پول'

    def __str__(self):
        sign = '+' if self.direction == 'credit' else '-'
        return f"{self.user.phone_number} | {sign}{self.amount}T | {self.get_transaction_type_display()}"