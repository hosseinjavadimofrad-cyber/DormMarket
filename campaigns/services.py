from django.db import transaction
from django.utils import timezone
from accounts.models import Student, WalletTransaction
from dorm_market.audit import log_audit_event
from .models import Campaign, Participation, EscrowDispute, Notification


class OpenDisputeError(ValueError):
    """زمانی رخ می‌دهد که اختلاف مالی باز روی باکس وجود دارد و تسویه مسدود است."""
    pass


@transaction.atomic
def settle_campaign_to_leader(campaign_id):
    """
    تسویه نهایی و اتمیک کل مبلغ جمع‌آوری‌شده باکس به کیف پول سرگروه.
    دارای محافظ ضدتسویه تکراری (is_settled + select_for_update) و قفل اختلاف مالی باز.
    """
    campaign = Campaign.objects.select_for_update().select_related('leader').get(pk=campaign_id)
    if campaign.is_settled:
        return campaign, False

    if EscrowDispute.objects.filter(campaign=campaign, status='OPEN').exists():
        raise OpenDisputeError(
            'به دلیل وجود اختلاف مالی باز در این باکس، تسویه حساب با سرگروه تا زمان صدور حکم مدیریت مسدود است.'
        )

    active_participations = list(
        Participation.objects.select_for_update()
        .filter(campaign=campaign, is_refunded=False)
        .select_related('user')
    )
    total_pool = sum(int(p.total_cost) for p in active_participations)
    now = timezone.now()

    leader = Student.objects.select_for_update().get(pk=campaign.leader_id)
    if total_pool > 0:
        leader.wallet_balance += total_pool
        leader.save(update_fields=['wallet_balance'])

        WalletTransaction.objects.create(
            user=leader,
            transaction_type='payout',
            direction='credit',
            amount=total_pool,
            balance_after=leader.wallet_balance,
            description=f'تسویه نهایی بابت تحویل باکس «{campaign.product_name}»',
            reference_code=f'CAMP-{campaign.id}',
            campaign_id=campaign.id,
        )

    campaign.status = 'delivered'
    campaign.is_settled = True
    campaign.settled_at = now
    campaign.settled_amount = total_pool
    campaign.save(update_fields=['status', 'is_settled', 'settled_at', 'settled_amount'])

    log_audit_event(
        'ESCROW_SETTLEMENT_PAYOUT',
        user_id=leader.id,
        phone=leader.phone_number,
        campaign_id=campaign.id,
        amount=total_pool,
        reference=f'CAMP-{campaign.id}',
        detail=f'leader_balance_after={leader.wallet_balance}',
    )

    Notification.objects.create(
        user=leader,
        title='تسویه نهایی انجام شد 💰',
        message=f'تحویل باکس «{campaign.product_name}» تکمیل شد و مبلغ {total_pool:,} تومان به کیف پول شما واریز گردید.',
    )

    for p in active_participations:
        if p.user_id != campaign.leader_id:
            Notification.objects.create(
                user=p.user,
                title='تحویل نهایی شد — ثبت امتیاز ⭐',
                message=f'باکس «{campaign.product_name}» تحویل و تسویه شد. اکنون می‌توانید به سرگروه امتیاز دهید.',
            )

    return campaign, True


@transaction.atomic
def expire_campaign_by_id(campaign_id):
    """
    بررسی و انقضای امن یک کمپین در صورت گذشتن مهلت زمانی (deadline) و بازگشت اتمیک وجه اعضا.
    """
    campaign = Campaign.objects.select_for_update().filter(pk=campaign_id).first()
    if not campaign:
        return None, False

    now = timezone.now()
    if campaign.status != 'open' or not campaign.deadline or campaign.deadline > now:
        return campaign, False

    active_participations = list(
        Participation.objects.select_for_update()
        .filter(campaign=campaign, is_refunded=False)
        .select_related('user')
    )

    for p in active_participations:
        refund_amount = int(p.total_cost)
        user = Student.objects.select_for_update().get(pk=p.user_id)
        if refund_amount > 0:
            user.wallet_balance += refund_amount
            user.save(update_fields=['wallet_balance'])

            WalletTransaction.objects.create(
                user=user,
                transaction_type='refund',
                direction='credit',
                amount=refund_amount,
                balance_after=user.wallet_balance,
                description=f'بازگشت وجه بابت انقضای مهلت باکس «{campaign.product_name}»',
                reference_code=f'EXP-{campaign.id}',
                campaign_id=campaign.id,
            )

        p.is_refunded = True
        p.save(update_fields=['is_refunded'])

        Notification.objects.create(
            user=user,
            title='انقضای مهلت باکس و بازگشت وجه ⏳',
            message=f'مهلت باکس «{campaign.product_name}» به پایان رسید و مبلغ {refund_amount:,} تومان به کیف پول شما برگشت.',
        )

    campaign.status = 'expired'
    campaign.save(update_fields=['status'])

    log_audit_event(
        'ESCROW_CAMPAIGN_EXPIRED',
        user_id=campaign.leader_id,
        campaign_id=campaign.id,
        reference=f'EXP-{campaign.id}',
        detail=f'refunded_members={len(active_participations)}',
    )

    Notification.objects.create(
        user=campaign.leader,
        title='پایان مهلت باکس ⏳',
        message=f'مهلت تکمیل ظرفیت باکس «{campaign.product_name}» به پایان رسید و وضعیت آن به منقضی تغییر یافت.',
    )

    return campaign, True


def expire_overdue_campaigns():
    """
    پیدا کردن و منقضی‌سازی ایمن تمامی کمپین‌های باز که مهلت آن‌ها گذشته است.
    """
    overdue_ids = list(
        Campaign.objects.filter(
            status='open',
            deadline__isnull=False,
            deadline__lte=timezone.now(),
        ).values_list('id', flat=True)
    )
    expired_count = 0
    for cid in overdue_ids:
        _, did_expire = expire_campaign_by_id(cid)
        if did_expire:
            expired_count += 1
    return expired_count
