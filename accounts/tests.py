from unittest.mock import MagicMock, patch

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import PaymentTransaction, Student, WalletTransaction


class AccountsAuthSecurityAndHealthTests(APITestCase):
    """مجموعه تست‌های خودکار احراز هویت، امنیت، کیف پول، سلامت سرویس و اسکیما OpenAPI."""

    def setUp(self):
        self.student = Student.objects.create_user(
            phone_number='09121001001',
            password='SafePass1234',
            first_name='علی',
            last_name='حسینی',
            dormitory_name='فرهیختگان',
            room_number='201',
            wallet_balance=200_000,
        )
        self.admin = Student.objects.create_superuser(
            phone_number='09129009009',
            password='AdminPass1234',
            first_name='مدیر',
            last_name='سامانه',
            dormitory_name='مدیریت',
            room_number='101',
            wallet_balance=1_000_000,
        )

    def test_01_register_student_success(self):
        payload = {
            'phone_number': '09123334455',
            'first_name': 'سارا',
            'last_name': 'کریمی',
            'dormitory_name': 'صدف',
            'room_number': '305',
            'password': 'StrongPassword99',
            'password_confirm': 'StrongPassword99',
        }
        res = self.client.post('/api/accounts/register/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)
        self.assertEqual(res.data['user']['phone_number'], '09123334455')
        self.assertTrue(Student.objects.filter(phone_number='09123334455').exists())

    def test_02_register_rejects_duplicate_and_invalid_phone(self):
        dup_payload = {
            'phone_number': self.student.phone_number,
            'first_name': 'تست',
            'last_name': 'تکراری',
            'dormitory_name': 'گلستان',
            'room_number': '102',
            'password': 'StrongPassword99',
            'password_confirm': 'StrongPassword99',
        }
        res_dup = self.client.post('/api/accounts/register/', dup_payload, format='json')
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone_number', res_dup.data)

        bad_payload = {**dup_payload, 'phone_number': '12345abc'}
        res_bad = self.client.post('/api/accounts/register/', bad_payload, format='json')
        self.assertEqual(res_bad.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone_number', res_bad.data)

    def test_03_login_jwt_and_profile_update(self):
        login_res = self.client.post(
            '/api/token/',
            {'phone_number': self.student.phone_number, 'password': 'SafePass1234'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        me_res = self.client.get('/api/accounts/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['phone_number'], self.student.phone_number)

        patch_res = self.client.patch(
            '/api/accounts/me/',
            {'dormitory_name': 'کوی دانشگاه', 'room_number': '410', 'wallet_balance': 99_999_999},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertEqual(self.student.dormitory_name, 'کوی دانشگاه')
        self.assertEqual(self.student.room_number, '410')
        # موجودی کیف پول read_only است و از طریق ویرایش پروفایل قابل دستکاری نیست
        self.assertEqual(self.student.wallet_balance, 200_000)

    def test_04_regular_user_forbidden_on_admin_endpoints(self):
        self.client.force_authenticate(user=self.student)
        admin_urls = [
            '/api/accounts/admin/users/',
            '/api/accounts/admin/transactions/',
            '/api/campaigns/admin-stats/',
            '/api/campaigns/admin/campaigns/',
            '/api/admin/export/transactions/',
            '/api/admin/export/campaigns/',
            '/api/admin/ledger-audit/',
        ]
        for url in admin_urls:
            res = self.client.get(url)
            self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN, msg=f'Expected 403 on {url}')

    @override_settings(DEBUG=True)
    def test_05_wallet_topup_ledger_and_balance_after(self):
        self.client.force_authenticate(user=self.student)
        res = self.client.post('/api/accounts/wallet/simulate-local/', {'amount': 350_000}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['wallet_balance'], 550_000)

        self.student.refresh_from_db()
        self.assertEqual(self.student.wallet_balance, 550_000)

        tx = WalletTransaction.objects.filter(user=self.student, transaction_type='topup').first()
        self.assertIsNotNone(tx)
        self.assertEqual(tx.direction, 'credit')
        self.assertEqual(tx.amount, 350_000)
        self.assertEqual(tx.balance_after, 550_000)

        list_res = self.client.get('/api/accounts/wallet/transactions/?type=topup')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 1)
        self.assertEqual(list_res.data[0]['balance_after'], 550_000)

    def test_06_admin_cannot_deactivate_self(self):
        self.client.force_authenticate(user=self.admin)
        res = self.client.post(f'/api/accounts/admin/users/{self.admin.id}/toggle-active/')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_07_health_endpoint_and_security_timing_headers(self):
        res = self.client.get('/api/health/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['status'], 'ok')
        self.assertEqual(res.data['version'], '2.0.0')
        self.assertEqual(res.data['database']['status'], 'connected')
        self.assertIn('journal_mode', res.data['database'])
        self.assertIsInstance(res.data['db_latency_ms'], (int, float))
        self.assertIn('X-Response-Time-ms', res)
        self.assertEqual(res['X-Content-Type-Options'], 'nosniff')
        self.assertEqual(res['X-Frame-Options'], 'DENY')
        self.assertEqual(res['Referrer-Policy'], 'same-origin')

    @override_settings(DEBUG=False)
    def test_08_openapi_schema_and_docs_restricted_in_production(self):
        # در حالت Production (DEBUG=False)، کاربر ناشناس و دانشجوی عادی اجازه دسترسی به مستندات API ندارند
        for endpoint in ('/api/schema/', '/api/docs/', '/api/redoc/'):
            anon_res = self.client.get(endpoint)
            self.assertIn(anon_res.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

        self.client.force_authenticate(user=self.student)
        for endpoint in ('/api/schema/', '/api/docs/', '/api/redoc/'):
            student_res = self.client.get(endpoint)
            self.assertEqual(student_res.status_code, status.HTTP_403_FORBIDDEN)

        # ادمین در حالت Production همچنان به مستندات API دسترسی دارد
        self.client.force_authenticate(user=self.admin)
        schema_res = self.client.get('/api/schema/')
        self.assertEqual(schema_res.status_code, status.HTTP_200_OK)
        body = schema_res.content.decode('utf-8')
        self.assertIn('DormMarket API', body)
        self.assertIn('/api/health/', body)

        docs_res = self.client.get('/api/docs/')
        self.assertEqual(docs_res.status_code, status.HTTP_200_OK)

        redoc_res = self.client.get('/api/redoc/')
        self.assertEqual(redoc_res.status_code, status.HTTP_200_OK)

    @override_settings(DEBUG=False, ZARINPAL_ALLOW_LOCAL_FALLBACK=True)
    def test_09_local_wallet_fallback_works_in_production_demo_mode(self):
        self.client.force_authenticate(user=self.student)
        res = self.client.post('/api/accounts/wallet/simulate-local/', {'amount': 100_000}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['wallet_balance'], 300_000)

    def test_10_admin_requires_real_credentials_and_is_staff_privilege(self):
        # تلاش برای تزریق is_staff یا is_superuser در ثبت‌نام نباید سطح دسترسی ایجاد کند
        reg_res = self.client.post(
            '/api/accounts/register/',
            {
                'phone_number': '09127778899',
                'first_name': 'کاربر',
                'last_name': 'معمولی',
                'dormitory_name': 'صدف',
                'room_number': '210',
                'password': 'StrongPassword99',
                'password_confirm': 'StrongPassword99',
                'is_staff': True,
                'is_superuser': True,
            },
            format='json',
        )
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        created_user = Student.objects.get(phone_number='09127778899')
        self.assertFalse(created_user.is_staff)
        self.assertFalse(created_user.is_superuser)

        # ورود مدیر با رمز اشتباه رد می‌شود (هیچ مسیر ورود بدون رمز عبور وجود ندارد)
        bad_login = self.client.post(
            '/api/token/',
            {'phone_number': self.admin.phone_number, 'password': 'WrongPassword123'},
            format='json',
        )
        self.assertEqual(bad_login.status_code, status.HTTP_401_UNAUTHORIZED)

        # حتی اگر کاربری is_superuser=True اما is_staff=False باشد، APIهای مدیریت برای is_staff=True محفوظ است
        non_staff = Student.objects.create_user(
            phone_number='09126665544',
            password='SafePass1234',
            first_name='تست',
            last_name='غیرمدیر',
            dormitory_name='گلستان',
            room_number='110',
            is_staff=False,
            is_superuser=True,
        )
        self.client.force_authenticate(user=non_staff)
        self.assertEqual(
            self.client.get('/api/campaigns/admin-stats/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # ورود واقعی مدیر با شماره موبایل و رمز عبور صحیح موفق و مجاز به پنل مدیریت است
        self.client.force_authenticate(user=None)
        ok_login = self.client.post(
            '/api/token/',
            {'phone_number': self.admin.phone_number, 'password': 'AdminPass1234'},
            format='json',
        )
        self.assertEqual(ok_login.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {ok_login.data['access']}")
        self.assertEqual(
            self.client.get('/api/campaigns/admin-stats/').status_code,
            status.HTTP_200_OK,
        )

    @override_settings(ALLOWED_HOSTS=['hw.sandalitebi.ir', 'testserver', 'localhost', '127.0.0.1'], FRONTEND_URL='', PAYMENT_CALLBACK_BASE_URL='')
    @patch('accounts.views.requests.post')
    def test_11_wallet_topup_dynamic_https_callback_and_no_double_credit(self, mock_post):
        self.client.force_authenticate(user=self.student)

        req_resp = MagicMock()
        req_resp.json.return_value = {
            'data': {'code': 100, 'authority': 'A00000000000000000000000000000123456'}
        }
        mock_post.return_value = req_resp

        topup_res = self.client.post(
            '/api/accounts/wallet/request/',
            {'amount': 150_000},
            format='json',
            HTTP_HOST='hw.sandalitebi.ir',
            HTTP_X_FORWARDED_PROTO='https',
        )
        self.assertEqual(topup_res.status_code, status.HTTP_200_OK)
        self.assertIn('payment_url', topup_res.data)
        self.assertNotIn('dormmarket.local', topup_res.data['payment_url'])
        self.assertNotIn('localhost', topup_res.data['payment_url'])

        sent_payload = mock_post.call_args.kwargs['json']
        callback_url = sent_payload['callback_url']
        self.assertTrue(callback_url.startswith('https://hw.sandalitebi.ir/api/accounts/wallet/verify/?payment_id='))
        self.assertNotIn('dormmarket.local', callback_url)
        self.assertNotIn('localhost', callback_url)

        payment = PaymentTransaction.objects.get(authority='A00000000000000000000000000000123456')

        verify_resp = MagicMock()
        verify_resp.json.return_value = {'data': {'code': 100, 'ref_id': 987654321}}
        mock_post.return_value = verify_resp

        verify_url = f"/api/accounts/wallet/verify/?payment_id={payment.id}&Authority={payment.authority}&Status=OK"
        res_verify = self.client.get(
            verify_url,
            HTTP_HOST='hw.sandalitebi.ir',
            HTTP_X_FORWARDED_PROTO='https',
        )
        self.assertEqual(res_verify.status_code, status.HTTP_302_FOUND)
        self.assertEqual(res_verify['Location'], '/?payment=success&ref_id=987654321')
        self.assertNotIn('dormmarket.local', res_verify['Location'])

        self.student.refresh_from_db()
        self.assertEqual(self.student.wallet_balance, 350_000)
        self.assertTrue(
            WalletTransaction.objects.filter(
                user=self.student,
                transaction_type='topup',
                direction='credit',
                amount=150_000,
                reference_code='987654321',
            ).exists()
        )

        # رفرش مجدد لینک کالبک نباید باعث شارژ تکراری شود
        res_repeat = self.client.get(
            verify_url,
            HTTP_HOST='hw.sandalitebi.ir',
            HTTP_X_FORWARDED_PROTO='https',
        )
        self.assertEqual(res_repeat.status_code, status.HTTP_302_FOUND)
        self.assertEqual(res_repeat['Location'], '/?payment=already_paid')
        self.student.refresh_from_db()
        self.assertEqual(self.student.wallet_balance, 350_000)

    def test_12_security_headers_and_idor_protection(self):
        # ۱. بررسی هدرهای امنیتی استاندارد روی پاسخ API
        health_res = self.client.get('/api/health/')
        self.assertEqual(health_res.status_code, status.HTTP_200_OK)
        self.assertEqual(health_res['X-Content-Type-Options'], 'nosniff')
        self.assertEqual(health_res['X-Frame-Options'], 'DENY')
        self.assertEqual(health_res['Referrer-Policy'], 'same-origin')

        # ۲. رد دسترسی غیرمجاز روی اندپوینت‌های حساس کیف پول و پروفایل
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get('/api/accounts/me/').status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get('/api/accounts/wallet/transactions/').status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(
            self.client.post('/api/accounts/wallet/request/', {'amount': 50_000}, format='json').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        # ۳. جلوگیری از Mass-Assignment در پروفایل (تلاش برای دستکاری موجودی یا سطح دسترسی ادمین)
        self.client.force_authenticate(user=self.student)
        patch_res = self.client.patch(
            '/api/accounts/me/',
            {
                'first_name': 'علیرضا',
                'wallet_balance': 99_999_999,
                'is_staff': True,
                'is_superuser': True,
            },
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertEqual(self.student.wallet_balance, 200_000)
        self.assertFalse(self.student.is_staff)
        self.assertFalse(self.student.is_superuser)

        # ۴. جداسازی کامل تراکنش‌های کیف پول بین کاربران (جلوگیری از IDOR)
        WalletTransaction.objects.create(
            user=self.student,
            transaction_type='topup',
            direction='credit',
            amount=50_000,
            balance_after=250_000,
            description='تراکنش خصوصی کاربر اول',
            reference_code='PRIV-USER-A',
        )
        other_user = Student.objects.create_user(
            phone_number='09128887766',
            password='OtherUser123',
            first_name='مهدی',
            last_name='احمدی',
            dormitory_name='فرهیختگان',
            room_number='305',
        )
        self.client.force_authenticate(user=other_user)
        tx_res = self.client.get('/api/accounts/wallet/transactions/')
        self.assertEqual(tx_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(tx_res.data), 0)

    def test_12_admin_users_directory_security_and_fields(self):
        # ۱. کاربر ناشناس -> 401
        self.client.force_authenticate(user=None)
        anon_res = self.client.get('/api/accounts/admin/users/')
        self.assertEqual(anon_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # ۲. دانشجوی عادی -> 403 Forbidden
        self.client.force_authenticate(user=self.student)
        student_res = self.client.get('/api/accounts/admin/users/')
        self.assertEqual(student_res.status_code, status.HTTP_403_FORBIDDEN)

        # ۳. ادمین -> 200 OK با فیلدهای امن و بدون فیلد حساس password
        self.client.force_authenticate(user=self.admin)
        admin_res = self.client.get('/api/accounts/admin/users/')
        self.assertEqual(admin_res.status_code, status.HTTP_200_OK)
        self.assertIn('results', admin_res.data)
        self.assertIn('summary', admin_res.data)
        self.assertGreaterEqual(len(admin_res.data['results']), 2)
        for row in admin_res.data['results']:
            self.assertNotIn('password', row)
            self.assertIn('full_name', row)
            self.assertIn('dorm_name', row)
            self.assertIn('wallet_balance', row)
            self.assertIn('created_campaigns_count', row)
            self.assertIn('participations_count', row)

        # ۴. پشتیبانی از فیلتر q و dorm
        q_res = self.client.get(f'/api/accounts/admin/users/?q={self.student.phone_number}')
        self.assertEqual(q_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(q_res.data['results']), 1)
        self.assertEqual(q_res.data['results'][0]['phone_number'], self.student.phone_number)
