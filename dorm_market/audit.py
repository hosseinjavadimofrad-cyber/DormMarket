import logging


audit_logger = logging.getLogger('dormmarket.audit')


def log_audit_event(
    action: str,
    *,
    user_id=None,
    phone: str = '',
    amount=None,
    campaign_id=None,
    reference: str = '',
    detail: str = '',
) -> None:
    """ثبت ساختاریافته رویدادهای مالی و امانی در logs/dormmarket_audit.log."""
    parts = [f'action={action}']
    if user_id is not None:
        parts.append(f'user_id={user_id}')
    if phone:
        parts.append(f'phone={phone}')
    if campaign_id is not None:
        parts.append(f'campaign_id={campaign_id}')
    if amount is not None:
        parts.append(f'amount={int(amount)}')
    if reference:
        parts.append(f'ref={reference}')
    if detail:
        parts.append(f'detail="{detail}"')
    audit_logger.info(' | '.join(parts))
