from django.contrib import admin
from .models import Student, PaymentTransaction, WalletTransaction


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ('phone_number', 'first_name', 'last_name', 'dormitory_name', 'room_number', 'wallet_balance', 'is_staff', 'is_superuser')
    list_filter = ('is_staff', 'is_superuser', 'dormitory_name')
    search_fields = ('phone_number', 'first_name', 'last_name', 'dormitory_name')


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'amount', 'is_paid', 'ref_id', 'authority', 'created_at')
    list_filter = ('is_paid', 'created_at')
    search_fields = ('user__phone_number', 'authority', 'ref_id')
    readonly_fields = ('created_at',)


@admin.register(WalletTransaction)
class WalletTransactionAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'transaction_type', 'direction', 'amount', 'balance_after', 'reference_code', 'created_at')
    list_filter = ('transaction_type', 'direction', 'created_at')
    search_fields = ('user__phone_number', 'description', 'reference_code')
    readonly_fields = ('created_at',)