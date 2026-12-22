import csv
from io import StringIO

from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.http import HttpResponse
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import PaymentTransaction, Student, WalletTransaction
from accounts.views import IsPlatformAdmin
from campaigns.models import Campaign, Participation
from dorm_market.audit import log_audit_event


class LedgerAuditMetricsSerializer(serializers.Serializer):
    total_user_wallet_balance = serializers.IntegerField()
    total_escrow_locked = serializers.IntegerField()
    total_settled_payouts = serializers.IntegerField()
    total_paid_topups = serializers.IntegerField()
    total_wallet_credits = serializers.IntegerField()
    total_wallet_debits = serializers.IntegerField()
    active_campaigns_count = serializers.IntegerField()
    escrow_campaigns_count = serializers.IntegerField()


class LedgerAuditChecksSerializer(serializers.Serializer):
    negative_wallet_users_count = serializers.IntegerField()
    overbooked_campaigns_count = serializers.IntegerField()
    unsettled_delivered_count = serializers.IntegerField()
    duplicate_payout_campaigns_count = serializers.IntegerField()


class LedgerAuditResponseSerializer(serializers.Serializer):
    healthy = serializers.BooleanField()
    checked_at = serializers.DateTimeField()
    metrics = LedgerAuditMetricsSerializer()
    checks = LedgerAuditChecksSerializer()
    anomalies = serializers.ListField(child=serializers.CharField())


@extend_schema(
    tags=['Admin & Exports'],
    summary='خروجی اکسل فارسی (CSV) دفتر کل تراکنش‌ها',
    parameters=[
        OpenApiParameter('type', str, description='فیلتر نوع تراکنش (topup, reserve, refund, payout)'),
        OpenApiParameter('direction', str, description='فیلتر جهت تراکنش (credit, debit)'),
    ],
    responses={(200, 'text/csv'): OpenApiTypes.BINARY},
)
class AdminExportTransactionsCSVView(APIView):
    """خروجی استاندارد CSV دفتر کل تراکنش‌ها سازگار با اکسل فارسی (UTF-8 BOM)."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        queryset = WalletTransaction.objects.select_related('user').order_by('-created_at', '-id')
        tx_type = request.query_params.get('type')
        direction = request.query_params.get('direction')
        if tx_type in {'topup', 'reserve', 'refund', 'payout'}:
            queryset = queryset.filter(transaction_type=tx_type)
        if direction in {'credit', 'debit'}:
            queryset = queryset.filter(direction=direction)

        buffer = StringIO()
        buffer.write('\ufeff')  # UTF-8 BOM برای خوانایی کامل حروف فارسی در Microsoft Excel
        writer = csv.writer(buffer)
        writer.writerow([
            'شناسه',
            'کد پیگیری',
            'کاربر',
            'شماره موبایل',
            'نوع تراکنش',
            'جهت',
            'مبلغ (تومان)',
            'مانده پس از تراکنش (تومان)',
            'شناسه باکس',
            'تاریخ ثبت',
            'شرح',
        ])

        for tx in queryset:
            full_name = f'{tx.user.first_name} {tx.user.last_name}'.strip() or 'دانشجو'
            writer.writerow([
                tx.id,
                tx.reference_code or '-',
                full_name,
                tx.user.phone_number,
                tx.get_transaction_type_display(),
                tx.get_direction_display(),
                tx.amount,
                tx.balance_after,
                tx.campaign_id or '-',
                timezone.localtime(tx.created_at).strftime('%Y-%m-%d %H:%M:%S'),
                tx.description,
            ])

        log_audit_event(
            'ADMIN_EXPORT_TRANSACTIONS_CSV',
            user_id=request.user.id,
            phone=request.user.phone_number,
            detail=f'rows={queryset.count()}',
        )

        filename = f'dormmarket_transactions_{timezone.localdate().isoformat()}.csv'
        response = HttpResponse(buffer.getvalue(), content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


@extend_schema(
    tags=['Admin & Exports'],
    summary='خروجی اکسل فارسی (CSV) گزارش باکس‌های خرید گروهی',
    parameters=[
        OpenApiParameter('status', str, description='فیلتر وضعیت باکس'),
        OpenApiParameter('category', str, description='فیلتر دسته‌بندی باکس'),
    ],
    responses={(200, 'text/csv'): OpenApiTypes.BINARY},
)
class AdminExportCampaignsCSVView(APIView):
    """خروجی استاندارد CSV گزارش کامل باکس‌های خرید گروهی (UTF-8 BOM)."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        queryset = (
            Campaign.objects.select_related('leader')
            .annotate(
                reserved_shares_sum=Coalesce(
                    Sum('participation__reserved_shares', filter=Q(participation__is_refunded=False)),
                    0,
                )
            )
            .order_by('-created_at', '-id')
        )
        status_param = request.query_params.get('status')
        category_param = request.query_params.get('category')
        if status_param in {'open', 'completed', 'ready_for_pickup', 'delivered', 'expired'}:
            queryset = queryset.filter(status=status_param)
        if category_param in {'food', 'cleaning', 'stationery', 'other'}:
            queryset = queryset.filter(category=category_param)

        buffer = StringIO()
        buffer.write('\ufeff')
        writer = csv.writer(buffer)
        writer.writerow([
            'شناسه',
            'عنوان باکس',
            'دسته‌بندی',
            'سرگروه',
            'خوابگاه',
            'قیمت سهم (تومان)',
            'قیمت کل (تومان)',
            'ظرفیت کل',
            'سهم رزروشده',
            'وضعیت',
            'مبلغ تسویه‌شده (تومان)',
            'تاریخ ایجاد',
        ])

        for camp in queryset:
            leader_name = f'{camp.leader.first_name} {camp.leader.last_name}'.strip() or 'سرگروه'
            writer.writerow([
                camp.id,
                camp.product_name,
                camp.get_category_display(),
                leader_name,
                camp.leader.dormitory_name or '-',
                camp.unit_price,
                camp.gross_price,
                camp.total_capacity,
                int(camp.reserved_shares_sum or 0),
                camp.get_status_display(),
                camp.settled_amount,
                timezone.localtime(camp.created_at).strftime('%Y-%m-%d %H:%M:%S'),
            ])

        log_audit_event(
            'ADMIN_EXPORT_CAMPAIGNS_CSV',
            user_id=request.user.id,
            phone=request.user.phone_number,
            detail=f'rows={queryset.count()}',
        )

        filename = f'dormmarket_campaigns_{timezone.localdate().isoformat()}.csv'
        response = HttpResponse(buffer.getvalue(), content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


@extend_schema(
    tags=['Admin & Exports'],
    summary='ممیزی سلامت مالی و ترازنامه امانی (Escrow Reconciliation)',
    responses={200: LedgerAuditResponseSerializer},
)
class AdminLedgerAuditView(APIView):
    """
    ممیزی سلامت مالی و ترازنامه امانی (Escrow Reconciliation):
    بررسی جامع نبود موجودی منفی، نبود فروش مازاد بر ظرفیت، نبود تسویه تکراری یا ناقص.
    """

    permission_classes = [IsPlatformAdmin]
    serializer_class = LedgerAuditResponseSerializer

    def get(self, request):
        total_user_wallet_balance = int(
            Student.objects.aggregate(total=Coalesce(Sum('wallet_balance'), 0))['total'] or 0
        )
        negative_wallet_users_count = Student.objects.filter(wallet_balance__lt=0).count()

        escrow_campaigns = list(
            Campaign.objects.filter(
                status__in=['open', 'completed', 'ready_for_pickup'],
                is_settled=False,
            )
            .annotate(
                reserved_shares_sum=Coalesce(
                    Sum('participation__reserved_shares', filter=Q(participation__is_refunded=False)),
                    0,
                )
            )
        )
        total_escrow_locked = sum(
            int(c.reserved_shares_sum or 0) * int(c.unit_price)
            for c in escrow_campaigns
        )
        escrow_campaigns_count = sum(1 for c in escrow_campaigns if (c.reserved_shares_sum or 0) > 0)

        all_campaigns_capacity = Campaign.objects.annotate(
            reserved_shares_sum=Coalesce(
                Sum('participation__reserved_shares', filter=Q(participation__is_refunded=False)),
                0,
            )
        )
        overbooked_campaigns_count = sum(
            1 for c in all_campaigns_capacity if int(c.reserved_shares_sum or 0) > int(c.total_capacity)
        )

        unsettled_delivered_count = Campaign.objects.filter(
            status='delivered',
            is_settled=False,
        ).count()

        duplicate_payout_campaigns_count = (
            WalletTransaction.objects.filter(
                transaction_type='payout',
                campaign_id__isnull=False,
            )
            .values('campaign_id')
            .annotate(cnt=Count('id'))
            .filter(cnt__gt=1)
            .count()
        )

        total_settled_payouts = int(
            Campaign.objects.filter(is_settled=True).aggregate(
                total=Coalesce(Sum('settled_amount'), 0)
            )['total']
            or 0
        )
        total_paid_topups = int(
            PaymentTransaction.objects.filter(is_paid=True).aggregate(
                total=Coalesce(Sum('amount'), 0)
            )['total']
            or 0
        )
        tx_agg = WalletTransaction.objects.aggregate(
            credits=Coalesce(Sum('amount', filter=Q(direction='credit')), 0),
            debits=Coalesce(Sum('amount', filter=Q(direction='debit')), 0),
        )
        active_campaigns_count = Campaign.objects.filter(status='open').count()

        anomalies = []
        if negative_wallet_users_count > 0:
            anomalies.append(f'{negative_wallet_users_count} کاربر دارای موجودی منفی شناسایی شد.')
        if overbooked_campaigns_count > 0:
            anomalies.append(f'{overbooked_campaigns_count} باکس دارای رزرو بیش از ظرفیت مجاز است.')
        if unsettled_delivered_count > 0:
            anomalies.append(f'{unsettled_delivered_count} باکس تحویل‌شده هنوز تسویه نشده است.')
        if duplicate_payout_campaigns_count > 0:
            anomalies.append(f'{duplicate_payout_campaigns_count} باکس دارای تسویه تکراری در دفتر کل است.')

        healthy = len(anomalies) == 0
        log_audit_event(
            'ADMIN_LEDGER_AUDIT',
            user_id=request.user.id,
            phone=request.user.phone_number,
            detail=f'healthy={healthy} locked={total_escrow_locked} wallets={total_user_wallet_balance}',
        )

        return Response({
            'healthy': healthy,
            'checked_at': timezone.now().isoformat(),
            'metrics': {
                'total_user_wallet_balance': total_user_wallet_balance,
                'total_escrow_locked': total_escrow_locked,
                'total_settled_payouts': total_settled_payouts,
                'total_paid_topups': total_paid_topups,
                'total_wallet_credits': int(tx_agg['credits'] or 0),
                'total_wallet_debits': int(tx_agg['debits'] or 0),
                'active_campaigns_count': active_campaigns_count,
                'escrow_campaigns_count': escrow_campaigns_count,
            },
            'checks': {
                'negative_wallet_users_count': negative_wallet_users_count,
                'overbooked_campaigns_count': overbooked_campaigns_count,
                'unsettled_delivered_count': unsettled_delivered_count,
                'duplicate_payout_campaigns_count': duplicate_payout_campaigns_count,
            },
            'anomalies': anomalies,
        })
