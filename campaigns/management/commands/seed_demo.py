from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import PaymentTransaction, Student, WalletTransaction
from campaigns.models import (
    Bookmark,
    Campaign,
    Comment,
    EscrowDispute,
    LeaderRating,
    Notification,
    Participation,
    ProductRequest,
)


DEMO_USERS = [
    {
        'key': 'admin',
        'phone_number': '09120000000',
        'password': 'Admin1234',
        'first_name': 'مدیر سامانه',
        'last_name': 'DormMarket',
        'dormitory_name': 'مدیریت خوابگاه‌ها',
        'room_number': '101',
        'is_staff': True,
        'is_superuser': True,
        'target_balance': 5_000_000,
    },
    {
        'key': 'ali',
        'phone_number': '09121111111',
        'password': 'Demo1234',
        'first_name': 'علی',
        'last_name': 'محمدی',
        'dormitory_name': 'فرهیختگان',
        'room_number': '204',
        'is_staff': False,
        'is_superuser': False,
        'target_balance': 1_800_000,
    },
    {
        'key': 'sara',
        'phone_number': '09122222222',
        'password': 'Demo1234',
        'first_name': 'سارا',
        'last_name': 'رضایی',
        'dormitory_name': 'صدف',
        'room_number': '312',
        'is_staff': False,
        'is_superuser': False,
        'target_balance': 1_350_000,
    },
    {
        'key': 'amir',
        'phone_number': '09123333333',
        'password': 'Demo1234',
        'first_name': 'امیرحسین',
        'last_name': 'کریمی',
        'dormitory_name': 'کوی دانشگاه',
        'room_number': '118',
        'is_staff': False,
        'is_superuser': False,
        'target_balance': 920_000,
    },
    {
        'key': 'negin',
        'phone_number': '09124444444',
        'password': 'Demo1234',
        'first_name': 'نگین',
        'last_name': 'احمدی',
        'dormitory_name': 'گلستان',
        'room_number': '405',
        'is_staff': False,
        'is_superuser': False,
        'target_balance': 1_150_000,
    },
    {
        'key': 'mahdi',
        'phone_number': '09125555555',
        'password': 'Demo1234',
        'first_name': 'مهدی',
        'last_name': 'شریفی',
        'dormitory_name': 'شهید بهشتی',
        'room_number': '215',
        'is_staff': False,
        'is_superuser': False,
        'target_balance': 480_000,
    },
]

DEMO_CAMPAIGNS = [
    {
        'code': 'noodles',
        'leader': 'ali',
        'product_name': 'پک ۳۰ عددی نودل الیت (طعم مرغ و سبزیجات)',
        'category': 'food',
        'product_link': 'https://www.digikala.com/search/?q=noodle-elite#dm_retail=59000',
        'total_capacity': 20,
        'unit_price': 38_000,
        'status': 'open',
        'deadline_hours': 18,
        'created_days_ago': 3,
        'participations': [
            ('sara', 5, 3, False, False),
            ('amir', 5, 2, False, False),
            ('negin', 4, 1, False, False),
            ('mahdi', 4, 0, False, False),
        ],
        'comments': [
            ('sara', 'سلام علی جان، تاریخ انقضای این پک نودل تا کی هست؟', 2),
            ('ali', 'سلام سارا، تازه از عمده‌فروشی استعلام گرفتم، انقضاش تا پاییز سال آینده‌ست.', 2),
            ('amir', 'عالیه! فقط ۲ سهم دیگه مونده تکمیل شه، بچه‌های اتاق هم احتمالاً برمی‌دارن.', 1),
            ('ali', 'بله به محض تکمیل ظرفیت خریداری می‌کنم و ساعت ۸ شب جلوی نگهبانی فرهیختگان تحویل میدم.', 0),
        ],
    },
    {
        'code': 'coffeemix',
        'leader': 'sara',
        'product_name': 'کارتن ۲۴ عددی کافی‌میکس گلد و نسکافه کلاسیک',
        'category': 'food',
        'product_link': 'https://basalam.com/s?q=nescafe-coffeemix#dm_retail=92000',
        'total_capacity': 12,
        'unit_price': 65_000,
        'status': 'open',
        'deadline_hours': 30,
        'created_days_ago': 4,
        'participations': [
            ('ali', 3, 3, False, False),
            ('negin', 3, 2, False, False),
            ('mahdi', 3, 1, False, False),
        ],
        'comments': [
            ('ali', 'برای شب‌های فرجه و امتحان واقعاً به‌صرفه‌ست! ۳ سهم رزرو کردم.', 3),
            ('sara', 'ممنون علی، هر سهمش شامل ۲ بسته کامل میشه و تقریباً ۳۰ درصد زیر قیمت بوفه‌ست.', 2),
            ('negin', 'سارا جان تحویلش توی لابی خوابگاه صدف انجام میشه یا نگهبانی؟', 1),
            ('sara', 'لابی صدف تحویل میدم، برای بقیه خوابگاه‌ها هم سر در دانشگاه هماهنگ می‌کنیم.', 0),
        ],
    },
    {
        'code': 'tuna',
        'leader': 'amir',
        'product_name': 'بسته ۱۲ عددی کنسرو تن ماهی در روغن گیاهی',
        'category': 'food',
        'product_link': 'https://snapp.market/search?query=tuna-can#dm_retail=195000',
        'total_capacity': 10,
        'unit_price': 145_000,
        'status': 'open',
        'deadline_hours': 44,
        'created_days_ago': 3,
        'participations': [
            ('sara', 2, 2, False, False),
            ('negin', 2, 1, False, False),
            ('mahdi', 2, 1, False, False),
        ],
        'comments': [
            ('mahdi', 'سلام امیرحسین، برند تن ماهی تحفه هست یا شیلتون؟', 1),
            ('amir', 'سلام مهدی، برند تحفه ۱۸۰ گرمی در روغن گیاهی هست؛ قیمت تکیش الان حدود ۱۹۵ تومنه.', 1),
        ],
    },
    {
        'code': 'detergent',
        'leader': 'ali',
        'product_name': 'پک ۶ تایی مایع ظرفشویی پریل و مایع لباسشویی پرسیل',
        'category': 'cleaning',
        'product_link': 'https://www.digikala.com/search/?q=pril-persil#dm_retail=135000',
        'total_capacity': 10,
        'unit_price': 95_000,
        'status': 'open',
        'deadline_hours': 52,
        'created_days_ago': 2,
        'participations': [
            ('sara', 2, 1, False, False),
            ('mahdi', 3, 1, False, False),
        ],
        'comments': [
            ('sara', 'خیلی خوب شد این باکس رو گذاشتید، هر دو تاش برای اتاق لازم بود.', 1),
            ('ali', 'حتماً! تا فردا پس‌فردا ظرفیتش پر میشه و سریع سفارش می‌دیم.', 0),
        ],
    },
    {
        'code': 'tissue',
        'leader': 'negin',
        'product_name': 'کارتن ۲۰ عددی دستمال کاغذی ۲۰۰ برگ کلینکس',
        'category': 'cleaning',
        'product_link': 'https://torob.com/search/?query=tissue-box#dm_retail=60000',
        'total_capacity': 10,
        'unit_price': 42_000,
        'status': 'open',
        'deadline_hours': 22,
        'created_days_ago': 2,
        'participations': [
            ('ali', 3, 1, False, False),
            ('amir', 3, 1, False, False),
            ('mahdi', 2, 0, False, False),
        ],
        'comments': [
            ('amir', '۸۰ درصدش پر شده! هر سهمش دوتا جعبه ۲۰۰ برگ میشه درسته؟', 1),
            ('negin', 'بله دقیقاً، ۲ جعبه کامل و بسیار باکیفیت. فقط ۲ سهم دیگه مونده.', 0),
        ],
    },
    {
        'code': 'snacks',
        'leader': 'mahdi',
        'product_name': 'پک اقتصادی چیپس، پفک و بیسکویت ساقه‌طلایی (شب امتحان)',
        'category': 'food',
        'product_link': 'https://snapp.market/search?query=chips-biscuit#dm_retail=68000',
        'total_capacity': 10,
        'unit_price': 48_000,
        'status': 'open',
        'deadline_hours': 66,
        'created_days_ago': 1,
        'participations': [
            ('sara', 2, 1, False, False),
            ('negin', 2, 0, False, False),
        ],
        'comments': [
            ('negin', 'پک مناسبی برای شب‌های امتحان خوابگاه است.', 0),
            ('mahdi', 'کاملاً! طعم چیپس‌ها رو ترکیبی (نمکی و سرکه‌ای) می‌گیریم.', 0),
        ],
    },
    {
        'code': 'personal_care',
        'leader': 'sara',
        'product_name': 'بسته ۸ عددی شامپو و خمیردندان بهداشتی',
        'category': 'cleaning',
        'product_link': 'https://www.digikala.com/search/?q=shampoo-toothpaste#dm_retail=108000',
        'total_capacity': 8,
        'unit_price': 78_000,
        'status': 'open',
        'deadline_hours': 72,
        'created_days_ago': 1,
        'participations': [
            ('amir', 2, 0, False, False),
            ('mahdi', 1, 0, False, False),
        ],
        'comments': [
            ('amir', 'سلام سارا، شامپوها برای موی معمولی‌ان؟', 0),
            ('sara', 'بله، شامپو روزانه و خمیردندان سفیدکننده سیگنال هست.', 0),
        ],
    },
    {
        'code': 'stationery',
        'leader': 'amir',
        'product_name': 'بسته ۱۰ عددی دفتر ۱۰۰ برگ و پک خودکار آبی',
        'category': 'stationery',
        'product_link': 'https://basalam.com/s?q=notebook-pen#dm_retail=120000',
        'total_capacity': 10,
        'unit_price': 85_000,
        'status': 'open',
        'deadline_hours': 38,
        'created_days_ago': 2,
        'participations': [
            ('ali', 2, 1, False, False),
            ('negin', 3, 0, False, False),
            ('mahdi', 2, 0, False, False),
        ],
        'comments': [
            ('ali', 'دفترها سیمی هستن و کاغذشون ۷۰ گرمه؟', 1),
            ('amir', 'بله سیمی جلد طلقی با کاغذ سفید ۷۰ گرم + ۲ خودکار بیک برای هر سهم.', 0),
        ],
    },
    {
        'code': 'power_strip',
        'leader': 'negin',
        'product_name': 'پک ۵ عددی سه‌راهی محافظ برق ۶ خانه استاندارد',
        'category': 'other',
        'product_link': 'https://torob.com/search/?query=power-strip#dm_retail=275000',
        'total_capacity': 5,
        'unit_price': 195_000,
        'status': 'open',
        'deadline_hours': 96,
        'created_days_ago': 1,
        'participations': [
            ('ali', 1, 0, False, False),
            ('amir', 1, 0, False, False),
            ('mahdi', 1, 0, False, False),
        ],
        'comments': [
            ('ali', 'برای محافظت از لپ‌تاپ توی خوابگاه واقعاً واجبه، طول سیمش چقدره؟', 0),
            ('negin', 'سیم ۱.۸ متری مسی با کلید مجزا و گارانتی ۲۴ ماهه شرکتی.', 0),
        ],
    },
    {
        'code': 'drinks_escrow',
        'leader': 'ali',
        'product_name': 'بسته ۲۴ عددی آبمیوه ساندیس و شیرکاکائو',
        'category': 'food',
        'product_link': 'https://snapp.market/search?query=juice-milk-pack#dm_retail=74000',
        'total_capacity': 8,
        'unit_price': 52_000,
        'status': 'completed',
        'deadline_hours': 12,
        'created_days_ago': 3,
        'participations': [
            ('sara', 3, 2, False, False),
            ('amir', 3, 2, False, False),
            ('negin', 2, 1, False, False),
        ],
        'comments': [
            ('sara', 'ظرفیت کامل شد! علی جان کی خرید رو انجام میدی؟', 1),
            ('ali', 'امروز بعدازظهر می‌رم خرید می‌کنم و دکمه «آماده تحویل» رو می‌زنم تا اعلانش براتون بیاد.', 0),
        ],
    },
    {
        'code': 'flask_delivered',
        'leader': 'sara',
        'product_name': 'بسته ۶ عددی فلاسک و ماگ دوجداره استیل',
        'category': 'other',
        'product_link': 'https://www.digikala.com/search/?q=thermos-mug#dm_retail=260000',
        'total_capacity': 6,
        'unit_price': 180_000,
        'status': 'delivered',
        'deadline_hours': -24,
        'created_days_ago': 6,
        'settled_days_ago': 2,
        'participations': [
            ('ali', 2, 5, True, False),
            ('amir', 2, 5, True, False),
            ('negin', 2, 4, True, False),
        ],
        'comments': [
            ('sara', 'بچه‌ها ماگ‌ها و فلاسک‌ها رسید، ساعت ۱۹ لابی خوابگاه صدف منتظرتونم.', 3),
            ('ali', 'تحویل گرفتم، کیفیت بدنه استیلش عالیه و تا ۶ ساعت آب رو داغ نگه می‌داره!', 2),
            ('negin', 'منم تحویل گرفتم و تایید زدم، ممنون از پیگیری دقیق و سریع سارا جان.', 2),
        ],
        'ratings': [
            ('ali', 5, 'بسیار خوش‌قول و منظم! کالا دقیقاً مطابق عکس و با قیمت خیلی مناسب‌تر از بازار تحویل داده شد.', 2),
            ('amir', 5, 'تحویل سریع و بسته‌بندی تمیز. تجربه فوق‌العاده‌ای از خرید گروهی امانی بود.', 2),
            ('negin', 4, 'کیفیت ماگ‌ها عالی بود و پاسخ‌گویی سرگروه در چت خیلی سریع بود. پیشنهاد می‌کنم.', 1),
        ],
    },
    {
        'code': 'oil_expired',
        'leader': 'mahdi',
        'product_name': 'کارتن ۱۲ عددی روغن سرخ‌کردنی و ماکارونی',
        'category': 'food',
        'product_link': 'https://basalam.com/s?q=cooking-oil-pasta#dm_retail=165000',
        'total_capacity': 12,
        'unit_price': 120_000,
        'status': 'expired',
        'deadline_hours': -72,
        'created_days_ago': 6,
        'refund_days_ago': 3,
        'participations': [
            ('sara', 2, 5, False, True),
            ('negin', 2, 5, False, True),
        ],
        'comments': [
            ('mahdi', 'بچه‌ها متاسفانه تا پایان مهلت ظرفیت کامل نشد؛ مبلغ همه دوستان خودکار برگشت به کیف پول.', 3),
        ],
    },
]


class Command(BaseCommand):
    help = (
        'ایجاد داده‌های دمو فارسی و واقع‌گرایانه برای جلسه دفاع DormMarket '
        '(Idempotent — بدون ایجاد رکورد تکراری؛ برای بازسازی کامل از --reset استفاده کنید).'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='پاک‌سازی کامل داده‌های دمو قبلی و ساخت مجدد از ابتدا (بدون حذف اکانت‌های شخصی غیردمو).',
        )

    def handle(self, *args, **options):
        reset_mode = options['reset']
        now = timezone.now()
        demo_phones = [u['phone_number'] for u in DEMO_USERS]
        demo_titles = [c['product_name'] for c in DEMO_CAMPAIGNS]

        with transaction.atomic():
            if reset_mode:
                self._reset_demo_data(demo_phones, demo_titles)

            users_by_key, created_users = self._ensure_demo_users()

            # بررسی حالت Idempotent: اگر تمام ۱۲ باکس دمو از قبل وجود دارند، از ساخت تکراری جلوگیری کن
            existing_demo_campaigns = {
                c.product_name: c
                for c in Campaign.objects.filter(
                    leader__phone_number__in=demo_phones,
                    product_name__in=demo_titles,
                )
            }
            is_fresh_seed = len(existing_demo_campaigns) == 0

            campaigns_by_code = {}
            created_campaigns = 0
            created_participations = 0
            created_comments = 0
            created_ratings = 0

            # ثبت رویدادهای مالی هر کاربر برای محاسبه دقیق و منظم balance_after
            ledger_events = {u['key']: [] for u in DEMO_USERS}

            for spec in DEMO_CAMPAIGNS:
                leader = users_by_key[spec['leader']]
                gross_price = spec['total_capacity'] * spec['unit_price']
                created_dt = now - timedelta(days=spec['created_days_ago'], hours=3)
                deadline_dt = now + timedelta(hours=spec['deadline_hours'])

                camp = existing_demo_campaigns.get(spec['product_name'])
                camp_was_created = False
                if camp is None:
                    settled_dt = (
                        now - timedelta(days=spec['settled_days_ago'], hours=1)
                        if spec.get('settled_days_ago') is not None
                        else None
                    )
                    camp = Campaign.objects.create(
                        leader=leader,
                        product_name=spec['product_name'],
                        category=spec['category'],
                        product_link=spec['product_link'],
                        total_capacity=spec['total_capacity'],
                        gross_price=gross_price,
                        status=spec['status'],
                        deadline=deadline_dt,
                        is_settled=(spec['status'] == 'delivered'),
                        settled_at=settled_dt,
                        settled_amount=gross_price if spec['status'] == 'delivered' else 0,
                    )
                    Campaign.objects.filter(pk=camp.pk).update(created_at=created_dt)
                    camp_was_created = True
                    created_campaigns += 1

                campaigns_by_code[spec['code']] = camp

                if not camp_was_created:
                    continue

                # مشارکت‌ها
                for user_key, shares, days_ago, is_received, is_refunded in spec['participations']:
                    buyer = users_by_key[user_key]
                    joined_dt = now - timedelta(days=days_ago, hours=2)
                    received_dt = (
                        now - timedelta(days=spec.get('settled_days_ago', 1), hours=2)
                        if is_received
                        else None
                    )
                    part = Participation.objects.create(
                        user=buyer,
                        campaign=camp,
                        reserved_shares=shares,
                        is_received=is_received,
                        received_at=received_dt,
                        is_refunded=is_refunded,
                    )
                    Participation.objects.filter(pk=part.pk).update(joined_at=joined_dt)
                    created_participations += 1

                    cost = shares * spec['unit_price']
                    ledger_events[user_key].append({
                        'dt': joined_dt,
                        'type': 'reserve',
                        'direction': 'debit',
                        'amount': cost,
                        'description': f'رزرو {shares} سهم در باکس «{camp.product_name}»',
                        'reference_code': f'RSV-{camp.id}-{part.id}',
                        'campaign_id': camp.id,
                    })

                    if is_refunded:
                        refund_dt = now - timedelta(days=spec.get('refund_days_ago', 2), hours=1)
                        ledger_events[user_key].append({
                            'dt': refund_dt,
                            'type': 'refund',
                            'direction': 'credit',
                            'amount': cost,
                            'description': f'بازگشت خودکار وجه بابت انقضای باکس «{camp.product_name}»',
                            'reference_code': f'RFD-{camp.id}-{part.id}',
                            'campaign_id': camp.id,
                        })

                # تسویه امانی با سرگروه برای باکس‌های delivered
                if spec['status'] == 'delivered':
                    settled_dt = now - timedelta(days=spec.get('settled_days_ago', 2), hours=1)
                    ledger_events[spec['leader']].append({
                        'dt': settled_dt,
                        'type': 'payout',
                        'direction': 'credit',
                        'amount': gross_price,
                        'description': f'تسویه نهایی امانی باکس «{camp.product_name}»',
                        'reference_code': f'PAY-{camp.id}',
                        'campaign_id': camp.id,
                    })

                # پیام‌های گفت‌وگو در چت اعضای باکس
                for idx, (author_key, text, days_ago) in enumerate(spec.get('comments', [])):
                    comment_dt = now - timedelta(days=days_ago, hours=max(0, 5 - idx))
                    cmt = Comment.objects.create(
                        campaign=camp,
                        user=users_by_key[author_key],
                        text=text,
                    )
                    Comment.objects.filter(pk=cmt.pk).update(created_at=comment_dt)
                    created_comments += 1

                # امتیازها و نظرات خریداران تاییدشده
                for rater_key, score, comment_text, days_ago in spec.get('ratings', []):
                    rater = users_by_key[rater_key]
                    rating, r_created = LeaderRating.objects.get_or_create(
                        campaign=camp,
                        rater=rater,
                        defaults={
                            'leader': leader,
                            'score': score,
                            'comment': comment_text,
                        },
                    )
                    if r_created:
                        rating_dt = now - timedelta(days=days_ago, hours=1)
                        LeaderRating.objects.filter(pk=rating.pk).update(created_at=rating_dt)
                        created_ratings += 1

            # ثبت تراکنش‌های شارژ و دفتر کل کیف پول فقط زمانی که دیتای دمو تازه ساخته شده باشد
            created_payments = 0
            created_wallet_txs = 0
            if is_fresh_seed or created_campaigns > 0:
                created_payments, created_wallet_txs = self._build_financial_ledger(
                    users_by_key=users_by_key,
                    ledger_events=ledger_events,
                    now=now,
                )

            # بوکمارک‌های نمونه (Idempotent با get_or_create)
            bookmark_pairs = [
                ('ali', 'coffeemix'),
                ('ali', 'power_strip'),
                ('sara', 'noodles'),
                ('sara', 'stationery'),
                ('amir', 'noodles'),
                ('amir', 'tissue'),
                ('negin', 'noodles'),
                ('mahdi', 'drinks_escrow'),
            ]
            created_bookmarks = 0
            for u_key, c_code in bookmark_pairs:
                camp = campaigns_by_code.get(c_code)
                if not camp:
                    continue
                _, b_created = Bookmark.objects.get_or_create(
                    user=users_by_key[u_key],
                    campaign=camp,
                )
                if b_created:
                    created_bookmarks += 1

            # اعلان‌های نمونه (خوانده‌شده و خوانده‌نشده)
            created_notifications = 0
            if is_fresh_seed:
                created_notifications = self._seed_notifications(users_by_key, now)

            # داده‌های تکمیلی (کدهای تحویل ۶ رقمی، پرسش‌وپاسخ عمومی، اختلاف امانی و لیست پیشنهاد کالا)
            self._seed_extended_demo_data(users_by_key, campaigns_by_code, now)

        self._print_summary(
            reset_mode=reset_mode,
            is_fresh_seed=is_fresh_seed,
            stats={
                'created_users': created_users,
                'created_campaigns': created_campaigns,
                'created_participations': created_participations,
                'created_payments': created_payments,
                'created_wallet_txs': created_wallet_txs,
                'created_comments': created_comments,
                'created_ratings': created_ratings,
                'created_bookmarks': created_bookmarks,
                'created_notifications': created_notifications,
                'total_users': Student.objects.count(),
                'total_campaigns': Campaign.objects.count(),
                'total_participations': Participation.objects.count(),
                'total_wallet_txs': WalletTransaction.objects.count(),
                'total_comments': Comment.objects.count(),
                'total_ratings': LeaderRating.objects.count(),
                'total_bookmarks': Bookmark.objects.count(),
                'total_notifications': Notification.objects.count(),
            },
        )

    def _reset_demo_data(self, demo_phones, demo_titles):
        demo_users_qs = Student.objects.filter(phone_number__in=demo_phones)
        demo_campaigns_qs = Campaign.objects.filter(
            product_name__in=demo_titles
        ) | Campaign.objects.filter(leader__in=demo_users_qs)

        LeaderRating.objects.filter(campaign__in=demo_campaigns_qs).delete()
        LeaderRating.objects.filter(rater__in=demo_users_qs).delete()
        Bookmark.objects.filter(campaign__in=demo_campaigns_qs).delete()
        Bookmark.objects.filter(user__in=demo_users_qs).delete()
        Comment.objects.filter(campaign__in=demo_campaigns_qs).delete()
        Comment.objects.filter(user__in=demo_users_qs).delete()
        Participation.objects.filter(campaign__in=demo_campaigns_qs).delete()
        Participation.objects.filter(user__in=demo_users_qs).delete()
        Notification.objects.filter(user__in=demo_users_qs).delete()
        WalletTransaction.objects.filter(user__in=demo_users_qs).delete()
        PaymentTransaction.objects.filter(user__in=demo_users_qs).delete()
        demo_campaigns_qs.delete()
        demo_users_qs.delete()

    def _ensure_demo_users(self):
        users_by_key = {}
        created_count = 0
        for spec in DEMO_USERS:
            user = Student.objects.filter(phone_number=spec['phone_number']).first()
            if user is None:
                user = Student.objects.create_user(
                    phone_number=spec['phone_number'],
                    password=spec['password'],
                    first_name=spec['first_name'],
                    last_name=spec['last_name'],
                    dormitory_name=spec['dormitory_name'],
                    room_number=spec['room_number'],
                    is_staff=spec['is_staff'],
                    is_superuser=spec['is_superuser'],
                    is_active=True,
                    wallet_balance=spec['target_balance'],
                )
                created_count += 1
            else:
                updated_fields = []
                for field in ('first_name', 'last_name', 'dormitory_name', 'room_number', 'is_staff', 'is_superuser'):
                    if getattr(user, field) != spec[field]:
                        setattr(user, field, spec[field])
                        updated_fields.append(field)
                if not user.is_active:
                    user.is_active = True
                    updated_fields.append('is_active')
                if updated_fields:
                    user.save(update_fields=updated_fields)
            users_by_key[spec['key']] = user
        return users_by_key, created_count

    def _build_financial_ledger(self, users_by_key, ledger_events, now):
        """
        ساخت دفتر کل مالی کاملاً سازگار با نمودار ۷ روزه پنل مدیریت:
        - شارژهای زرین‌پال در روزهای -۶ تا ۰ طوری محاسبه می‌شوند که مانده لحظه‌ای هر کاربر هرگز منفی نشود
          و در پایان دقیقاً برابر target_balance شود.
        """
        topup_day_schedules = {
            'admin': [(-6, 0.35), (-3, 0.30), (0, 0.35)],
            'ali': [(-6, 0.45), (-3, 0.25), (-1, 0.30)],
            'sara': [(-6, 0.55), (-4, 0.25), (0, 0.20)],
            'amir': [(-6, 0.50), (-3, 0.25), (-1, 0.25)],
            'negin': [(-6, 0.50), (-4, 0.25), (0, 0.25)],
            'mahdi': [(-6, 0.55), (-3, 0.25), (-1, 0.20)],
        }

        created_payments = 0
        created_wallet_txs = 0
        auth_seq = 1

        for spec in DEMO_USERS:
            key = spec['key']
            user = users_by_key[key]

            # جلوگیری از تکرار تراکنش‌ها اگر این کاربر قبلاً تراکنش دمو داشته باشد
            if WalletTransaction.objects.filter(user=user, reference_code__startswith='DM').exists():
                continue

            events = list(ledger_events.get(key, []))
            total_debits = sum(e['amount'] for e in events if e['direction'] == 'debit')
            total_non_topup_credits = sum(e['amount'] for e in events if e['direction'] == 'credit')
            required_topup = max(0, spec['target_balance'] + total_debits - total_non_topup_credits)

            # تقسیم مبلغ شارژ به ۲ تا ۳ واریز زرین‌پال در بازه ۷ روز اخیر (با تضمین عدم منفی شدن موجودی)
            schedule = topup_day_schedules.get(key, [(-6, 1.0)])
            allocated = 0
            for idx, (day_offset, weight) in enumerate(schedule):
                if idx == len(schedule) - 1:
                    chunk = required_topup - allocated
                else:
                    # گرد کردن به ۱۰ هزار تومان برای طبیعی‌تر شدن رسیدهای بانکی
                    chunk = int(round((required_topup * weight) / 10_000) * 10_000)
                    allocated += chunk

                if chunk <= 0:
                    continue

                topup_dt = now + timedelta(days=day_offset, hours=-6 + idx)
                authority = f'DEMO_ZP_AUTH_{user.phone_number[-4:]}_{auth_seq:03d}'
                ref_id = f'DM{904200 + auth_seq * 137}'
                auth_seq += 1

                pay, p_created = PaymentTransaction.objects.get_or_create(
                    authority=authority,
                    defaults={
                        'user': user,
                        'amount': chunk,
                        'is_paid': True,
                        'ref_id': ref_id,
                    },
                )
                if p_created:
                    PaymentTransaction.objects.filter(pk=pay.pk).update(created_at=topup_dt)
                    created_payments += 1

                events.append({
                    'dt': topup_dt,
                    'type': 'topup',
                    'direction': 'credit',
                    'amount': chunk,
                    'description': 'شارژ کیف پول از طریق درگاه زرین‌پال',
                    'reference_code': ref_id,
                    'campaign_id': None,
                })

            # مرتب‌سازی زمانی دقیق (در زمان‌های هم‌روز، واریز پیش از برداشت)
            events.sort(key=lambda item: (item['dt'], 0 if item['direction'] == 'credit' else 1))

            running_balance = 0
            for ev in events:
                if ev['direction'] == 'credit':
                    running_balance += ev['amount']
                else:
                    running_balance = max(0, running_balance - ev['amount'])

                tx = WalletTransaction.objects.create(
                    user=user,
                    transaction_type=ev['type'],
                    direction=ev['direction'],
                    amount=ev['amount'],
                    balance_after=running_balance,
                    description=ev['description'],
                    reference_code=ev['reference_code'],
                    campaign_id=ev['campaign_id'],
                )
                WalletTransaction.objects.filter(pk=tx.pk).update(created_at=ev['dt'])
                created_wallet_txs += 1

            user.wallet_balance = running_balance
            user.save(update_fields=['wallet_balance'])

        return created_payments, created_wallet_txs

    def _seed_notifications(self, users_by_key, now):
        items = [
            (
                'ali',
                'تکمیل ظرفیت باکس',
                'ظرفیت باکس «بسته ۲۴ عددی آبمیوه ساندیس و شیرکاکائو» تکمیل شد. پس از خرید کالا، وضعیت را به «آماده تحویل» تغییر دهید.',
                False,
                0,
            ),
            (
                'ali',
                'باکس نودل الیت در آستانه تکمیل',
                '۹۰٪ ظرفیت باکس «پک ۳۰ عددی نودل الیت» پر شده و تنها ۲ سهم باقی مانده است.',
                False,
                1,
            ),
            (
                'ali',
                'شارژ کیف پول موفق',
                'کیف پول شما از طریق درگاه زرین‌پال شارژ شد و رسید رسمی در دفتر کل ثبت گردید.',
                True,
                3,
            ),
            (
                'sara',
                'تسویه امانی انجام شد',
                'مبلغ ۱,۰۸۰,۰۰۰ تومان بابت تسویه نهایی باکس «بسته ۶ عددی فلاسک و ماگ دوجداره استیل» به کیف پول شما واریز شد.',
                False,
                2,
            ),
            (
                'sara',
                'ثبت امتیاز خریداران',
                'اعضای باکس فلاسک و ماگ استیل پس از تحویل کالا برای شما امتیاز ۴.۷ از ۵ ثبت کردند.',
                False,
                1,
            ),
            (
                'sara',
                'بازگشت خودکار وجه',
                'مبلغ ۲۴۰,۰۰۰ تومان بابت انقضای باکس «روغن سرخ‌کردنی و ماکارونی» به‌صورت خودکار به کیف پول شما بازگشت.',
                True,
                3,
            ),
            (
                'amir',
                'پیام جدید در چت باکس',
                'مهدی شریفی در گفت‌وگوی باکس «کنسرو تن ماهی در روغن گیاهی» پیامی ارسال کرد.',
                False,
                1,
            ),
            (
                'negin',
                'پیشرفت باکس دستمال کاغذی',
                '۸۰٪ ظرفیت باکس «دستمال کاغذی ۲۰۰ برگ کلینکس» تکمیل شد؛ تنها ۲ سهم باقی مانده است.',
                False,
                0,
            ),
            (
                'mahdi',
                'انقضای مهلت باکس و بازگشت وجه',
                'مهلت باکس «روغن سرخ‌کردنی و ماکارونی» پایان یافت و مبالغ تمام اعضا به‌صورت خودکار بازگشت داده شد.',
                True,
                3,
            ),
            (
                'admin',
                'گزارش روزانه سامانه مدیریت',
                '۱۲ باکس فعال و تکمیل‌شده با گردش مالی امانی در داشبورد مدیریت آماده بررسی هستند.',
                False,
                0,
            ),
        ]

        created = 0
        for u_key, title, message, is_read, days_ago in items:
            notif = Notification.objects.create(
                user=users_by_key[u_key],
                title=title,
                message=message,
                is_read=is_read,
            )
            Notification.objects.filter(pk=notif.pk).update(
                created_at=now - timedelta(days=days_ago, hours=1)
            )
            created += 1
        return created

    def _print_summary(self, reset_mode, is_fresh_seed, stats):
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS('=' * 74))
        mode_text = 'RESET + SEED' if reset_mode else ('INITIAL SEED' if is_fresh_seed else 'IDEMPOTENT CHECK (NO DUPLICATES)')
        self.stdout.write(self.style.SUCCESS(f'  DormMarket Demo Seeder Completed  [{mode_text}]'))
        self.stdout.write(self.style.SUCCESS('=' * 74))
        self.stdout.write('')
        self.stdout.write('  Demo Accounts Ready for Thesis Defense:')
        self.stdout.write('  ' + '-' * 70)
        self.stdout.write(f"  {'Role':<10} | {'Phone':<13} | {'Password':<11} | {'Name / Dorm':<28}")
        self.stdout.write('  ' + '-' * 70)
        for spec in DEMO_USERS:
            role = 'Admin' if spec['is_superuser'] else 'Student'
            label = f"{spec['first_name']} {spec['last_name']} ({spec['dormitory_name']})"
            self.stdout.write(f"  {role:<10} | {spec['phone_number']:<13} | {spec['password']:<11} | {label}")
        self.stdout.write('  ' + '-' * 70)
        self.stdout.write('')
        self.stdout.write('  Database Summary (Created Now / Total in DB):')
        self.stdout.write(f"    - Users (Student)      : +{stats['created_users']} / {stats['total_users']}")
        self.stdout.write(f"    - Campaigns (Boxes)    : +{stats['created_campaigns']} / {stats['total_campaigns']}")
        self.stdout.write(f"    - Participations       : +{stats['created_participations']} / {stats['total_participations']}")
        self.stdout.write(f"    - Wallet Transactions  : +{stats['created_wallet_txs']} / {stats['total_wallet_txs']} (Zarinpal Topups: +{stats['created_payments']})")
        self.stdout.write(f"    - Box Chat Comments    : +{stats['created_comments']} / {stats['total_comments']}")
        self.stdout.write(f"    - Verified Ratings     : +{stats['created_ratings']} / {stats['total_ratings']}")
        self.stdout.write(f"    - Bookmarks            : +{stats['created_bookmarks']} / {stats['total_bookmarks']}")
        self.stdout.write(f"    - Notifications        : +{stats['created_notifications']} / {stats['total_notifications']}")
        self.stdout.write(f"    - Escrow Disputes      : {EscrowDispute.objects.count()} (Open: {EscrowDispute.objects.filter(status='OPEN').count()})")
        self.stdout.write(f"    - Product Requests     : {ProductRequest.objects.count()}")
        self.stdout.write(self.style.SUCCESS('=' * 74))
        self.stdout.write('')

    def _seed_extended_demo_data(self, users_by_key, campaigns_by_code, now):
        # ۱. اطمینان از وجود کد تحویل ۶ رقمی برای همه مشارکت‌های موجود
        for p in Participation.objects.filter(pickup_code=''):
            p.save()

        # ۲. پرسش‌وپاسخ عمومی (PUBLIC_QA) نمونه برای باکس‌های باز
        qa_samples = [
            ('notebook_pack', 'sara', 'آیا تحویل در لابی خوابگاه صدف هم انجام می‌شود؟'),
            ('notebook_pack', 'amir', 'بله، پس از تکمیل ظرفیت با همه اعضا در کانال هماهنگی زمان تحویل را تنظیم می‌کنیم.'),
            ('power_strip', 'mahdi', 'گارانتی محافظ برق معتبر است و فاکتور فروشگاه ارائه می‌شود؟'),
            ('power_strip', 'negin', 'بله، فاکتور رسمی خرید و گارانتی ۲۴ ماهه شرکتی همراه کالا است.'),
        ]
        for c_code, u_key, text in qa_samples:
            camp = campaigns_by_code.get(c_code)
            user = users_by_key.get(u_key)
            if camp and user:
                Comment.objects.get_or_create(
                    campaign=camp,
                    user=user,
                    channel='PUBLIC_QA',
                    text=text,
                )

        # ۳. دو نمونه اختلاف مالی امانی (یکی باز برای تست حکم مدیر و یکی حل‌شده)
        drinks_camp = campaigns_by_code.get('drinks_escrow')
        if drinks_camp and not EscrowDispute.objects.filter(campaign=drinks_camp, status='OPEN').exists():
            buyer_part = Participation.objects.filter(
                campaign=drinks_camp, user=users_by_key['sara'], is_refunded=False
            ).first()
            if buyer_part:
                EscrowDispute.objects.create(
                    campaign=drinks_camp,
                    participation=buyer_part,
                    opened_by=users_by_key['sara'],
                    reason='دو روز از تکمیل ظرفیت گذشته و هنوز زمان دقیق تحویل آبمیوه‌ها اعلام نشده است. لطفاً موضوع پیگیری شود.',
                    status='OPEN',
                )

        oil_camp = campaigns_by_code.get('oil_expired')
        if oil_camp and not EscrowDispute.objects.filter(campaign=oil_camp).exists():
            old_part = Participation.objects.filter(campaign=oil_camp).first()
            if old_part:
                d = EscrowDispute.objects.create(
                    campaign=oil_camp,
                    participation=old_part,
                    opened_by=old_part.user,
                    reason='تاخیر در ارسال و عدم تکمیل ظرفیت در مهلت مقرر.',
                    status='REFUNDED_BUYER',
                    admin_note='با توجه به پایان مهلت و عدم خرید کالا، مبلغ کامل به کیف پول خریدار بازگردانده شد.',
                    resolved_by=users_by_key['admin'],
                    resolved_at=now - timedelta(days=1),
                )
                EscrowDispute.objects.filter(pk=d.pk).update(created_at=now - timedelta(days=2))

        # ۴. پنج پیشنهاد کالای محبوب خوابگاهی (Wishlist) با رای‌های اولیه
        wishlist_specs = [
            {
                'title': 'کارتن ۱۰ عددی نودل تند و سبزیجات آماده',
                'category': 'food',
                'dormitory': 'فرهیختگان',
                'estimated_unit_price': 48000,
                'description': 'مناسب شام سریع شب‌های امتحان، خرید مستقیم به صورت کارتن عمده.',
                'creator': 'ali',
                'voters': ['ali', 'sara', 'amir', 'negin', 'mahdi'],
            },
            {
                'title': 'گالن ۴ لیتری مایع ظرفشویی و دستشویی اقتصادی',
                'category': 'cleaning',
                'dormitory': 'کوی دانشگاه',
                'estimated_unit_price': 65000,
                'description': 'تقسیم بین ۴ تا ۶ اتاق با صرفه‌جویی حدود ۳۵ درصد نسبت به بطری کوچک.',
                'creator': 'sara',
                'voters': ['sara', 'ali', 'negin', 'mahdi'],
            },
            {
                'title': 'بسته ۵۰ عددی قهوه فوری ۳ در ۱ کلاسیک',
                'category': 'food',
                'dormitory': 'شهید بهشتی',
                'estimated_unit_price': 92000,
                'description': 'پیشنهاد برای ایام امتحانات، ترجیحاً برند معتبر و تاریخ مصرف جدید.',
                'creator': 'amir',
                'voters': ['amir', 'ali', 'sara'],
            },
            {
                'title': 'بسته ۶ رول دستمال حوله‌ای آشپزخانه دو لایه',
                'category': 'cleaning',
                'dormitory': 'صدف',
                'estimated_unit_price': 74000,
                'description': 'کیفیت جذب بالا و قیمت خیلی بهتر در خرید عمده ۶ یا ۱۲ رول.',
                'creator': 'negin',
                'voters': ['negin', 'sara', 'mahdi'],
            },
            {
                'title': 'پک ۵۰۰ برگی کاغذ A4 ۷۰ گرم مخصوص پرینت جزوه',
                'category': 'stationery',
                'dormitory': 'گلستان',
                'estimated_unit_price': 115000,
                'description': 'تقسیم بین دانشجویان هم‌رشته برای پرینت پروژه‌ها و جزوه‌های پایان ترم.',
                'creator': 'mahdi',
                'voters': ['mahdi', 'amir'],
            },
        ]
        for spec in wishlist_specs:
            item, created = ProductRequest.objects.get_or_create(
                title=spec['title'],
                dormitory=spec['dormitory'],
                defaults={
                    'category': spec['category'],
                    'estimated_unit_price': spec['estimated_unit_price'],
                    'description': spec['description'],
                    'created_by': users_by_key[spec['creator']],
                    'status': 'OPEN',
                },
            )
            if created:
                item.voters.add(*[users_by_key[k] for k in spec['voters'] if k in users_by_key])
