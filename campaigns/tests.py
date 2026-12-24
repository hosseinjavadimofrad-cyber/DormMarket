from datetime import timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import Student, WalletTransaction
from campaigns.models import Campaign, LeaderRating, Participation
from campaigns.services import settle_campaign_to_leader


class CampaignsEscrowPrivacyAndAdminAuditTests(APITestCase):
    """مجموعه تست‌های جامع موتور امانی (Escrow)، حریم خصوصی، امتیازدهی و ممیزی ادمین."""

    def setUp(self):
        self.leader = Student.objects.create_user(
            phone_number='09121112233',
            password='LeaderPass1234',
            first_name='سارا',
            last_name='رضایی',
            dormitory_name='صدف',
            room_number='312',
            wallet_balance=500_000,
        )
        self.buyer1 = Student.objects.create_user(
            phone_number='09122223344',
            password='BuyerPass1234',
            first_name='امیر',
            last_name='محمدی',
            dormitory_name='فرهیختگان',
            room_number='204',
            wallet_balance=600_000,
        )
        self.buyer2 = Student.objects.create_user(
            phone_number='09123334455',
            password='BuyerPass1234',
            first_name='نگین',
            last_name='احمدی',
            dormitory_name='گلستان',
            room_number='405',
            wallet_balance=600_000,
        )
        self.outsider = Student.objects.create_user(
            phone_number='09124445566',
            password='BuyerPass1234',
            first_name='مهدی',
            last_name='شریفی',
            dormitory_name='شهید بهشتی',
            room_number='215',
            wallet_balance=20_000,
        )
        self.admin = Student.objects.create_superuser(
            phone_number='09129998877',
            password='AdminPass1234',
            first_name='مدیر',
            last_name='پلتفرم',
            dormitory_name='مدیریت',
            room_number='101',
            wallet_balance=2_000_000,
        )

    def _create_sample_campaign(self, capacity=4, gross_price=200_000, hours=24):
        return Campaign.objects.create(
            leader=self.leader,
            product_name='پک نودل الیت خوابگاهی',
            category='food',
            total_capacity=capacity,
            gross_price=gross_price,
            status='open',
            deadline=timezone.now() + timedelta(hours=hours),
        )

    def test_01_create_campaign_and_unit_price_calculation(self):
        self.client.force_authenticate(user=self.leader)
        payload = {
            'product_name': 'کارتن کافی‌میکس کلاسیک',
            'category': 'food',
            'total_capacity': 10,
            'gross_price': 650_000,
            'deadline': (timezone.now() + timedelta(hours=48)).isoformat(),
        }
        res = self.client.post('/api/campaigns/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['unit_price'], 65_000)
        self.assertEqual(res.data['remaining_capacity'], 10)
        self.assertEqual(res.data['status'], 'open')

    def test_02_reserve_shares_deducts_wallet_and_records_ledger(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)  # unit=50,000
        self.client.force_authenticate(user=self.buyer1)

        res = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertFalse(res.data['is_top_up'])
        self.assertEqual(res.data['reserved_shares'], 2)

        self.buyer1.refresh_from_db()
        self.assertEqual(self.buyer1.wallet_balance, 500_000)

        tx = WalletTransaction.objects.get(user=self.buyer1, transaction_type='reserve')
        self.assertEqual(tx.amount, 100_000)
        self.assertEqual(tx.balance_after, 500_000)
        self.assertEqual(tx.campaign_id, camp.id)

    def test_03_repeat_reservation_tops_up_same_participation_without_duplicate(self):
        camp = self._create_sample_campaign(capacity=5, gross_price=250_000)  # unit=50,000
        self.client.force_authenticate(user=self.buyer1)

        res1 = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)

        res2 = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 1}, format='json')
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertTrue(res2.data['is_top_up'])
        self.assertEqual(res2.data['added_shares'], 1)
        self.assertEqual(res2.data['added_cost'], 50_000)
        self.assertEqual(res2.data['reserved_shares'], 3)

        # دقیقاً یک رکورد مشارکت فعال بدون رکورد تکراری
        parts = Participation.objects.filter(user=self.buyer1, campaign=camp, is_refunded=False)
        self.assertEqual(parts.count(), 1)
        self.assertEqual(parts.first().reserved_shares, 3)

        # مجموعاً ۳ سهم (۱۵۰,۰۰۰ تومان) کسر شده است
        self.buyer1.refresh_from_db()
        self.assertEqual(self.buyer1.wallet_balance, 450_000)

    def test_04_reserve_fails_atomically_on_insufficient_balance(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)  # unit=50,000
        self.client.force_authenticate(user=self.outsider)  # wallet=20,000

        res = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 1}, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(res.data['shortage'], 30_000)

        self.outsider.refresh_from_db()
        self.assertEqual(self.outsider.wallet_balance, 20_000)
        self.assertEqual(Participation.objects.filter(campaign=camp).count(), 0)
        self.assertEqual(WalletTransaction.objects.filter(user=self.outsider).count(), 0)

    def test_05_prevent_overbooking_and_expired_or_completed_reservations(self):
        camp = self._create_sample_campaign(capacity=3, gross_price=150_000)  # unit=50,000
        self.client.force_authenticate(user=self.buyer1)

        over_res = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 4}, format='json')
        self.assertEqual(over_res.status_code, status.HTTP_400_BAD_REQUEST)

        # تکمیل کل ظرفیت
        fill_res = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 3}, format='json')
        self.assertEqual(fill_res.status_code, status.HTTP_201_CREATED)
        camp.refresh_from_db()
        self.assertEqual(camp.status, 'completed')

        # تلاش نفر دوم پس از تکمیل ظرفیت باید رد شود
        self.client.force_authenticate(user=self.buyer2)
        after_full = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 1}, format='json')
        self.assertEqual(after_full.status_code, status.HTTP_400_BAD_REQUEST)

        # باکس منقضی‌شده باید خودکار expire شود و رزرو را رد کند
        expired_camp = Campaign.objects.create(
            leader=self.leader,
            product_name='باکس منقضی تست',
            category='other',
            total_capacity=4,
            gross_price=200_000,
            status='open',
            deadline=timezone.now() - timedelta(hours=2),
        )
        exp_res = self.client.post(f'/api/campaigns/{expired_camp.id}/participate/', {'reserved_shares': 1}, format='json')
        self.assertEqual(exp_res.status_code, status.HTTP_400_BAD_REQUEST)
        expired_camp.refresh_from_db()
        self.assertEqual(expired_camp.status, 'expired')

    def test_06_cancel_participation_refunds_full_topped_up_amount(self):
        camp = self._create_sample_campaign(capacity=5, gross_price=250_000)  # unit=50,000
        self.client.force_authenticate(user=self.buyer1)

        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')
        res_topup = self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 1}, format='json')
        part_id = res_topup.data['id']

        self.buyer1.refresh_from_db()
        self.assertEqual(self.buyer1.wallet_balance, 450_000)

        cancel_res = self.client.delete(f'/api/campaigns/participations/{part_id}/')
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_res.data['refunded_shares'], 3)
        self.assertEqual(cancel_res.data['refunded_amount'], 150_000)

        self.buyer1.refresh_from_db()
        self.assertEqual(self.buyer1.wallet_balance, 600_000)
        self.assertEqual(camp.remaining_capacity, 5)

    def test_07_contact_privacy_hidden_for_outsiders_visible_for_members(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)

        # کاربر غیرعضو نباید شماره موبایل و شماره اتاق سرگروه را ببیند
        self.client.force_authenticate(user=self.outsider)
        outsider_res = self.client.get(f'/api/campaigns/{camp.id}/')
        self.assertEqual(outsider_res.status_code, status.HTTP_200_OK)
        self.assertIsNone(outsider_res.data['leader_phone'])
        self.assertIsNone(outsider_res.data['leader_room'])
        self.assertEqual(outsider_res.data['leader_dorm'], 'صدف')

        # کاربر غیرعضو به چت خصوصی باکس دسترسی ندارد
        chat_denied = self.client.get(f'/api/campaigns/{camp.id}/comments/')
        self.assertEqual(chat_denied.status_code, status.HTTP_403_FORBIDDEN)

        # پس از رزرو سهم، عضو تاییدشده شماره موبایل و اتاق سرگروه و چت را می‌بیند
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 1}, format='json')
        member_res = self.client.get(f'/api/campaigns/{camp.id}/')
        self.assertEqual(member_res.data['leader_phone'], self.leader.phone_number)
        self.assertEqual(member_res.data['leader_room'], self.leader.room_number)

        chat_ok = self.client.get(f'/api/campaigns/{camp.id}/comments/')
        self.assertEqual(chat_ok.status_code, status.HTTP_200_OK)

    def test_08_full_escrow_lifecycle_and_settlement_idempotency(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)  # unit=50,000

        # خریدار ۱ و خریدار ۲ ظرفیت را تکمیل می‌کنند
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')
        self.client.force_authenticate(user=self.buyer2)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')

        camp.refresh_from_db()
        self.assertEqual(camp.status, 'completed')

        # پس از تکمیل ظرفیت، لغو رزرو باید مسدود شود
        p1 = Participation.objects.get(campaign=camp, user=self.buyer1)
        self.client.force_authenticate(user=self.buyer1)
        cancel_blocked = self.client.delete(f'/api/campaigns/participations/{p1.id}/')
        self.assertEqual(cancel_blocked.status_code, status.HTTP_400_BAD_REQUEST)

        # سرگروه اعلام «آماده تحویل» می‌کند
        self.client.force_authenticate(user=self.leader)
        ready_res = self.client.post(f'/api/campaigns/{camp.id}/mark-ready/')
        self.assertEqual(ready_res.status_code, status.HTTP_200_OK)
        camp.refresh_from_db()
        self.assertEqual(camp.status, 'ready_for_pickup')

        # تایید خریدار ۱ -> هنوز تسویه نمی‌شود چون خریدار ۲ تایید نکرده
        self.client.force_authenticate(user=self.buyer1)
        c1 = self.client.post(f'/api/campaigns/{camp.id}/confirm-delivery/')
        self.assertEqual(c1.status_code, status.HTTP_200_OK)
        self.assertFalse(c1.data['settled'])

        # تایید خریدار ۲ -> تسویه امانی خودکار و واریز ۲۰۰,۰۰۰ تومان به سرگروه
        self.client.force_authenticate(user=self.buyer2)
        c2 = self.client.post(f'/api/campaigns/{camp.id}/confirm-delivery/')
        self.assertEqual(c2.status_code, status.HTTP_200_OK)
        self.assertTrue(c2.data['settled'])

        camp.refresh_from_db()
        self.leader.refresh_from_db()
        self.assertEqual(camp.status, 'delivered')
        self.assertTrue(camp.is_settled)
        self.assertEqual(camp.settled_amount, 200_000)
        self.assertEqual(self.leader.wallet_balance, 700_000)

        # محافظ ضدتسویه تکراری (Idempotency)
        _, second_settled = settle_campaign_to_leader(camp.id)
        self.assertFalse(second_settled)
        self.leader.refresh_from_db()
        self.assertEqual(self.leader.wallet_balance, 700_000)
        self.assertEqual(
            WalletTransaction.objects.filter(transaction_type='payout', campaign_id=camp.id).count(),
            1,
        )

    def test_09_rating_allowed_only_for_verified_buyer_after_delivery(self):
        camp = self._create_sample_campaign(capacity=2, gross_price=100_000)
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')

        # پیش از تحویل، امتیازدهی مجاز نیست
        early_rate = self.client.post(
            f'/api/campaigns/{camp.id}/rate/',
            {'score': 5, 'comment': 'زودهنگام'},
            format='json',
        )
        self.assertEqual(early_rate.status_code, status.HTTP_400_BAD_REQUEST)

        # تکمیل چرخه تحویل
        self.client.force_authenticate(user=self.leader)
        self.client.post(f'/api/campaigns/{camp.id}/mark-ready/')
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/confirm-delivery/')

        # کاربر غیرعضو اجازه امتیازدهی ندارد
        self.client.force_authenticate(user=self.outsider)
        outsider_rate = self.client.post(
            f'/api/campaigns/{camp.id}/rate/',
            {'score': 1, 'comment': 'تست غیرمجاز'},
            format='json',
        )
        self.assertEqual(outsider_rate.status_code, status.HTTP_403_FORBIDDEN)

        # خریدار تاییدشده با موفقیت امتیاز ثبت می‌کند و امتیاز تکراری رد می‌شود
        self.client.force_authenticate(user=self.buyer1)
        ok_rate = self.client.post(
            f'/api/campaigns/{camp.id}/rate/',
            {'score': 5, 'comment': 'تحویل دقیق و سر وقت بود'},
            format='json',
        )
        self.assertEqual(ok_rate.status_code, status.HTTP_201_CREATED)
        self.assertEqual(LeaderRating.objects.filter(campaign=camp).count(), 1)

        dup_rate = self.client.post(
            f'/api/campaigns/{camp.id}/rate/',
            {'score': 4, 'comment': 'تکراری'},
            format='json',
        )
        self.assertEqual(dup_rate.status_code, status.HTTP_400_BAD_REQUEST)

    def test_10_admin_csv_exports_utf8_bom_and_ledger_reconciliation_audit(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)  # unit=50,000
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')

        self.client.force_authenticate(user=self.admin)

        # تست خروجی CSV تراکنش‌ها با UTF-8 BOM
        tx_csv = self.client.get('/api/admin/export/transactions/')
        self.assertEqual(tx_csv.status_code, status.HTTP_200_OK)
        self.assertIn('text/csv', tx_csv['Content-Type'])
        tx_text = tx_csv.content.decode('utf-8')
        self.assertTrue(tx_text.startswith('\ufeff'))
        self.assertIn('کد پیگیری', tx_text)
        self.assertIn(self.buyer1.phone_number, tx_text)

        # تست خروجی CSV باکس‌ها با UTF-8 BOM
        camp_csv = self.client.get('/api/admin/export/campaigns/')
        self.assertEqual(camp_csv.status_code, status.HTTP_200_OK)
        camp_text = camp_csv.content.decode('utf-8')
        self.assertTrue(camp_text.startswith('\ufeff'))
        self.assertIn('عنوان باکس', camp_text)
        self.assertIn('پک نودل الیت خوابگاهی', camp_text)

        # تست ممیزی سلامت مالی و ترازنامه امانی
        audit_res = self.client.get('/api/admin/ledger-audit/')
        self.assertEqual(audit_res.status_code, status.HTTP_200_OK)
        self.assertTrue(audit_res.data['healthy'])
        self.assertEqual(audit_res.data['anomalies'], [])
        self.assertEqual(audit_res.data['metrics']['total_escrow_locked'], 100_000)
        self.assertEqual(audit_res.data['checks']['negative_wallet_users_count'], 0)
        self.assertEqual(audit_res.data['checks']['overbooked_campaigns_count'], 0)
        self.assertEqual(audit_res.data['checks']['duplicate_payout_campaigns_count'], 0)

    def test_11_leader_delete_open_campaign_refunds_all_members(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)  # unit=50,000
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')
        self.buyer1.refresh_from_db()
        self.assertEqual(self.buyer1.wallet_balance, 500_000)

        self.client.force_authenticate(user=self.leader)
        del_res = self.client.delete(f'/api/campaigns/{camp.id}/')
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)

        self.buyer1.refresh_from_db()
        self.assertEqual(self.buyer1.wallet_balance, 600_000)
        self.assertFalse(Campaign.objects.filter(pk=camp.id).exists())

    def test_12_admin_emergency_finalize_delivery_settles_leader(self):
        camp = self._create_sample_campaign(capacity=2, gross_price=120_000)
        self.client.force_authenticate(user=self.buyer1)
        self.client.post(f'/api/campaigns/{camp.id}/participate/', {'reserved_shares': 2}, format='json')

        self.client.force_authenticate(user=self.leader)
        self.client.post(f'/api/campaigns/{camp.id}/mark-ready/')

        # تایید اضطراری توسط ادمین
        self.client.force_authenticate(user=self.admin)
        fin_res = self.client.post(
            f'/api/campaigns/{camp.id}/confirm-delivery/',
            {'admin_finalize': True},
            format='json',
        )
        self.assertEqual(fin_res.status_code, status.HTTP_200_OK)
        self.assertTrue(fin_res.data['settled'])

        self.leader.refresh_from_db()
        self.assertEqual(self.leader.wallet_balance, 620_000)

    def test_13_guest_can_browse_campaigns_without_contact_leak(self):
        camp = self._create_sample_campaign(capacity=4, gross_price=200_000)
        Participation.objects.create(user=self.buyer1, campaign=camp, reserved_shares=1)

        # کاربر مهمان (بدون توکن JWT) می‌تواند ویترین و جزئیات را بدون افشای شماره تماس/اتاق ببیند
        self.client.force_authenticate(user=None)
        list_res = self.client.get('/api/campaigns/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 1)
        item = list_res.data[0]
        self.assertIsNone(item['leader_phone'])
        self.assertIsNone(item['leader_room'])
        self.assertEqual(item['leader_dorm'], 'صدف')
        self.assertIsNone(item['participants'][0]['user_phone'])
        self.assertIsNone(item['participants'][0]['user_room'])

        detail_res = self.client.get(f'/api/campaigns/{camp.id}/')
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertIsNone(detail_res.data['leader_phone'])

        # اما ساخت باکس یا رزرو سهم برای مهمان همچنان 401 برمی‌گرداند
        create_res = self.client.post(
            '/api/campaigns/',
            {'product_name': 'تست مهمان', 'category': 'food', 'total_capacity': 4, 'gross_price': 100_000},
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_14_spa_root_and_market_serve_built_index_html(self):
        from pathlib import Path
        from django.conf import settings

        index_path = Path(getattr(settings, 'FRONTEND_DIST_DIR', settings.BASE_DIR / 'frontend' / 'dist')) / 'index.html'
        if not index_path.is_file():
            self.skipTest('frontend/dist/index.html is not built yet')

        self.client.force_authenticate(user=None)
        for route in ('/', '/market', '/guide', '/login', '/admin'):
            res = self.client.get(route)
            self.assertEqual(res.status_code, status.HTTP_200_OK, msg=f'Failed on SPA route {route}')
            self.assertIn('text/html', res['Content-Type'])
            body = b''.join(res.streaming_content).decode('utf-8') if res.streaming else res.content.decode('utf-8')
            self.assertIn('DormMarket', body)


class EscrowDisputesSocialAndToolsTests(APITestCase):
    """تست‌های خودکار کد تحویل ۶ رقمی، حل اختلاف امانی، کانال‌های گفتگو، امتیازدهی واقعی، Wishlist و صرفه‌جویی ماهانه."""

    def setUp(self):
        self.leader = Student.objects.create_user(
            phone_number='09120011001',
            password='LeaderPass1234',
            first_name='علی',
            last_name='رضایی',
            dormitory_name='فرهیختگان',
            room_number='201',
            wallet_balance=300_000,
        )
        self.buyer = Student.objects.create_user(
            phone_number='09120022002',
            password='BuyerPass1234',
            first_name='مریم',
            last_name='کاظمی',
            dormitory_name='صدف',
            room_number='305',
            wallet_balance=500_000,
        )
        self.outsider = Student.objects.create_user(
            phone_number='09120033003',
            password='OutsiderPass1234',
            first_name='رضا',
            last_name='موسوی',
            dormitory_name='گلستان',
            room_number='112',
            wallet_balance=200_000,
        )
        self.admin = Student.objects.create_superuser(
            phone_number='09120099009',
            password='AdminPass1234',
            first_name='مدیر',
            last_name='سیستم',
            dormitory_name='مدیریت',
            room_number='100',
            wallet_balance=1_000_000,
        )
        self.campaign = Campaign.objects.create(
            leader=self.leader,
            product_name='کارتن قهوه فوری خوابگاهی',
            category='food',
            total_capacity=2,
            gross_price=200_000,
            status='open',
            deadline=timezone.now() + timedelta(hours=24),
        )

    def _fill_campaign_by_buyer(self):
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            f'/api/campaigns/{self.campaign.id}/participate/',
            {'reserved_shares': 2},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        return Participation.objects.get(pk=res.data['id'])

    def test_pickup_code_privacy_and_leader_verification(self):
        part = self._fill_campaign_by_buyer()
        self.assertEqual(len(part.pickup_code), 6)
        self.assertTrue(part.pickup_code.isdigit())

        # خریدار کد تحویل ۶ رقمی خودش را می‌بیند
        self.client.force_authenticate(user=self.buyer)
        buyer_detail = self.client.get(f'/api/campaigns/{self.campaign.id}/')
        self.assertEqual(buyer_detail.data['my_participation']['pickup_code'], part.pickup_code)

        # سرگروه نباید کد تحویل خریدار را در خروجی API ببیند
        self.client.force_authenticate(user=self.leader)
        leader_detail = self.client.get(f'/api/campaigns/{self.campaign.id}/')
        for p in leader_detail.data['participants']:
            self.assertIsNone(p['pickup_code'])

        # کد اشتباه رد می‌شود
        wrong = self.client.post(
            f'/api/campaigns/{self.campaign.id}/verify-pickup/',
            {'pickup_code': '000000' if part.pickup_code != '000000' else '111111'},
            format='json',
        )
        self.assertEqual(wrong.status_code, status.HTTP_400_BAD_REQUEST)

        # کد صحیح تحویل را تایید کرده و چون تنها سهم باکس است، تسویه نهایی انجام می‌شود
        ok = self.client.post(
            f'/api/campaigns/{self.campaign.id}/verify-pickup/',
            {'pickup_code': part.pickup_code},
            format='json',
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertTrue(ok.data['settled'])
        part.refresh_from_db()
        self.assertTrue(part.is_received)
        self.assertIsNotNone(part.pickup_verified_at)
        self.leader.refresh_from_db()
        self.assertEqual(self.leader.wallet_balance, 500_000)

    def test_escrow_dispute_blocks_settlement_and_admin_refund(self):
        part = self._fill_campaign_by_buyer()
        self.client.force_authenticate(user=self.leader)
        self.client.post(f'/api/campaigns/{self.campaign.id}/mark-ready/')

        # خریدار گزارش اختلاف مالی باز ثبت می‌کند
        self.client.force_authenticate(user=self.buyer)
        d_res = self.client.post(
            f'/api/participations/{part.id}/dispute/',
            {'reason': 'کالا در زمان مقرر تحویل داده نشده است.'},
            format='json',
        )
        self.assertEqual(d_res.status_code, status.HTTP_201_CREATED)
        dispute_id = d_res.data['id']

        # تسویه اضطراری مدیر به دلیل اختلاف باز مسدود می‌شود
        self.client.force_authenticate(user=self.admin)
        blocked = self.client.post(
            f'/api/campaigns/{self.campaign.id}/confirm-delivery/',
            {'admin_finalize': True},
            format='json',
        )
        self.assertEqual(blocked.status_code, status.HTTP_400_BAD_REQUEST)

        # مدیر حکم بازگشت وجه به خریدار صادر می‌کند
        resolve = self.client.post(
            f'/api/admin/disputes/{dispute_id}/resolve/',
            {'decision': 'refund_buyer', 'admin_note': 'عدم ارائه رسید تحویل'},
            format='json',
        )
        self.assertEqual(resolve.status_code, status.HTTP_200_OK)
        self.buyer.refresh_from_db()
        self.assertEqual(self.buyer.wallet_balance, 500_000)
        self.assertTrue(
            WalletTransaction.objects.filter(
                user=self.buyer, transaction_type='refund', reference_code=f'DISP-{dispute_id}'
            ).exists()
        )

    def test_escrow_dispute_release_leader_auto_settles(self):
        part = self._fill_campaign_by_buyer()
        self.client.force_authenticate(user=self.leader)
        self.client.post(f'/api/campaigns/{self.campaign.id}/mark-ready/')

        self.client.force_authenticate(user=self.buyer)
        d_res = self.client.post(
            f'/api/participations/{part.id}/dispute/',
            {'reason': 'ادعای اختلاف در تعداد بسته تحویلی.'},
            format='json',
        )
        dispute_id = d_res.data['id']

        self.client.force_authenticate(user=self.admin)
        resolve = self.client.post(
            f'/api/admin/disputes/{dispute_id}/resolve/',
            {'decision': 'release_leader', 'admin_note': 'تحویل با شواهد تایید شد'},
            format='json',
        )
        self.assertEqual(resolve.status_code, status.HTTP_200_OK)
        self.assertTrue(resolve.data['campaign_settled'])
        self.leader.refresh_from_db()
        self.assertEqual(self.leader.wallet_balance, 500_000)

    def test_public_qa_and_member_only_delivery_channel_privacy(self):
        self._fill_campaign_by_buyer()

        # خریدار در کانال عمومی و هماهنگی تحویل پیام می‌فرستد
        self.client.force_authenticate(user=self.buyer)
        self.assertEqual(
            self.client.post(
                f'/api/campaigns/{self.campaign.id}/comments/',
                {'channel': 'PUBLIC_QA', 'text': 'آیا تاریخ مصرف جدید است؟'},
                format='json',
            ).status_code,
            status.HTTP_201_CREATED,
        )
        self.assertEqual(
            self.client.post(
                f'/api/campaigns/{self.campaign.id}/comments/',
                {'channel': 'DELIVERY_COORD', 'text': 'ساعت ۱۸ لابی خوابگاه'},
                format='json',
            ).status_code,
            status.HTTP_201_CREATED,
        )

        # کاربر مهمان می‌تواند PUBLIC_QA را ببیند
        self.client.force_authenticate(user=None)
        guest_qa = self.client.get(f'/api/campaigns/{self.campaign.id}/comments/?channel=PUBLIC_QA')
        self.assertEqual(guest_qa.status_code, status.HTTP_200_OK)
        self.assertEqual(len(guest_qa.data), 1)

        # کاربر مهمان نباید DELIVERY_COORD را ببیند
        guest_priv = self.client.get(f'/api/campaigns/{self.campaign.id}/comments/?channel=DELIVERY_COORD')
        self.assertEqual(guest_priv.status_code, status.HTTP_401_UNAUTHORIZED)

        # کاربر لاگین‌شده غیرعضو باید خطای 403 بگیرد
        self.client.force_authenticate(user=self.outsider)
        outsider_priv = self.client.get(f'/api/campaigns/{self.campaign.id}/comments/?channel=DELIVERY_COORD')
        self.assertEqual(outsider_priv.status_code, status.HTTP_403_FORBIDDEN)

    def test_real_leader_review_wishlist_vote_and_savings_analytics(self):
        part = self._fill_campaign_by_buyer()
        self.client.force_authenticate(user=self.leader)
        self.client.post(f'/api/campaigns/{self.campaign.id}/mark-ready/')
        self.client.post(
            f'/api/campaigns/{self.campaign.id}/verify-pickup/',
            {'pickup_code': part.pickup_code},
            format='json',
        )

        # ثبت امتیاز واقعی از مسیر جدید مشارکت
        self.client.force_authenticate(user=self.buyer)
        rev_res = self.client.post(
            f'/api/participations/{part.id}/review/',
            {'rating': 5, 'comment': 'سرگروه بسیار منظم و خوش‌قول'},
            format='json',
        )
        self.assertEqual(rev_res.status_code, status.HTTP_201_CREATED)

        # مشاهده عمومی نظرات سرگروه
        self.client.force_authenticate(user=None)
        pub_rev = self.client.get(f'/api/leaders/{self.leader.id}/reviews/')
        self.assertEqual(pub_rev.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_rev.data['rating_avg'], 5.0)
        self.assertEqual(pub_rev.data['rating_count'], 1)

        # ثبت پیشنهاد کالا و رای‌گیری Toggle
        self.client.force_authenticate(user=self.buyer)
        w_res = self.client.post(
            '/api/wishlist/',
            {'title': 'بسته ۱۰ عددی نودل تند', 'category': 'food', 'dormitory': 'صدف'},
            format='json',
        )
        self.assertEqual(w_res.status_code, status.HTTP_201_CREATED)
        w_id = w_res.data['id']
        self.assertEqual(w_res.data['votes_count'], 1)

        self.client.force_authenticate(user=self.outsider)
        v_add = self.client.post(f'/api/wishlist/{w_id}/vote/')
        self.assertEqual(v_add.data['votes_count'], 2)
        self.assertTrue(v_add.data['has_voted'])

        v_rem = self.client.post(f'/api/wishlist/{w_id}/vote/')
        self.assertEqual(v_rem.data['votes_count'], 1)
        self.assertFalse(v_rem.data['has_voted'])

        # گزارش صرفه‌جویی ماهانه کاربر
        self.client.force_authenticate(user=self.buyer)
        s_res = self.client.get('/api/wallet/savings-analytics/')
        self.assertEqual(s_res.status_code, status.HTTP_200_OK)
        self.assertEqual(s_res.data['total_participations'], 1)
        self.assertGreater(s_res.data['total_term_savings'], 0)
        self.assertEqual(len(s_res.data['monthly_series']), 6)
