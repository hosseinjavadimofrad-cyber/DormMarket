from django.core.management.base import BaseCommand
from campaigns.services import expire_overdue_campaigns


class Command(BaseCommand):
    help = 'منقضی کردن باکس‌های باز با مهلت به‌پایان‌رسیده و بازگشت خودکار وجه اعضا'

    def handle(self, *args, **options):
        count = expire_overdue_campaigns()
        self.stdout.write(self.style.SUCCESS(f'{count} باکس منقضی شد و وجوه اعضا به کیف پولشان بازگشت.'))
