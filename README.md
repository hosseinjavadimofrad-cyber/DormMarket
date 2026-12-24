<div dir="rtl">

# DormMarket — سامانه خرید عمده گروهی خوابگاه با پرداخت امانی

پروژه کارشناسی مهندسی فناوری اطلاعات (نسخه ۲.۰)  
وب‌اپلیکیشن تمام‌مقیاس مبتنی بر **Django 6.1 + Django REST Framework + React 19 (PWA)** برای سازمان‌دهی خرید عمده گروهی میان دانشجویان خوابگاهی با چرخه پرداخت امانی (Escrow).

---

## معرفی سامانه

دانشجویان خوابگاهی برای تهیه اقلام مصرفی روزمره (مواد غذایی، نوشیدنی، شوینده، لوازم‌التحریر و ملزومات اتاق) معمولاً هزینه خرید تک‌فروشی و ارسال را به‌تنهایی پرداخت می‌کنند، در حالی که جمع‌آوری دستی وجه بین چند نفر با بی‌نظمی و ریسک مالی همراه است.

**DormMarket** این فرآیند را به سه مرحله شفاف تبدیل می‌کند:
1. **انتخاب یا ساخت باکس:** یک دانشجو به‌عنوان سرگروه، باکس خرید عمده را ایجاد می‌کند (با لینک مرجع از دیجی‌کالا، باسلام، ترب یا اسنپ‌مارکت و محاسبه خودکار قیمت هر سهم).
2. **رزرو سهم با ضمانت امانی:** هم‌خوابگاهی‌ها سهم خود را از کیف پول داخلی رزرو می‌کنند (با امکان افزایش سهم در همان باکس) و وجه تا زمان تحویل نزد سامانه قفل می‌ماند.
3. **تایید تحویل و تسویه:** پس از تکمیل ظرفیت و اعلام «آماده تحویل» توسط سرگروه، با تایید دریافت کالا توسط خریداران، کل مبلغ به‌صورت اتمیک (`transaction.atomic` + `select_for_update`) به کیف پول سرگروه واریز می‌شود. در صورت انقضا یا لغو پیش از تکمیل، وجه اعضا خودکار بازمی‌گردد.

---

## معماری فنی و تکنولوژی‌ها

دیاگرام‌های معماری سیستم، ماشین حالت امانی، دیاگرام توالی ضد Race Condition و ERD پایگاه‌داده در [ARCHITECTURE.md](ARCHITECTURE.md) مستند شده‌اند.

| لایه | ابزار / فناوری | کاربرد در سامانه |
| :--- | :--- | :--- |
| **بک‌اند** | Django 6.1 + Django REST Framework 3.18 | پیاده‌سازی REST API، منطق امانی، Throttling، خروجی CSV و اعتبارسنجی |
| **احراز هویت** | SimpleJWT (`djangorestframework-simplejwt`) | احراز هویت Stateless با Access/Refresh Token و جداسازی نشست هر تب |
| **پایگاه داده** | SQLite 3 (`journal_mode=WAL`, `busy_timeout=30s`) | هم‌زمانی پایدار چند کاربره و تراکنش‌های اتمیک |
| **مشاهده‌پذیری و امنیت** | Health API + Security/Timing Middleware + `RotatingFileHandler` | هدر `X-Response-Time-ms`، هدرهای امنیتی HTTP، لاگ مالی در `logs/dormmarket_audit.log` |
| **مستندات API** | OpenAPI 3 (`drf-spectacular`) + Postman | Swagger UI (`/api/docs/`)، ReDoc (`/api/redoc/`) و `DormMarket.postman_collection.json` |
| **درگاه پرداخت** | Zarinpal Sandbox API v4 + شبیه‌ساز محلی | تایید غیرمسدودکننده بیرون از تراکنش + fallback محلی قابل کنترل با متغیر محیطی |
| **استقرار تک‌سروره** | Gunicorn + WhiteNoise + SPA Fallback | سرو هم‌زمان فرانت‌اند بیلدشده، API، مدیا و Swagger روی یک دامنه واحد |
| **فرانت‌اند و PWA** | React 19 + Vite 8 + Tailwind CSS 4 + Framer Motion | رابط کاربری RTL، فونت‌های آفلاین Estedad/Vazirmatn FD، `ErrorBoundary` و `manifest.json` |

---

## امکانات کلیدی

- **ویترین مهمان (Guest-First):** مشاهده مستقیم باکس‌ها، تصاویر، فیلترها و جزئیات در `/` و `/market` بدون اجبار به ورود، همراه با مخفی ماندن شماره تماس و اتاق در نمای عمومی.
- **چرخه امانی (Escrow) و دفتر کل مالی:** ثبت تمام تراکنش‌ها (`topup`، `reserve`، `refund`، `payout`) با رسید دیجیتال قابل چاپ و محافظ ضدتسویه تکراری.
- **پنل مدیریت ۴-تبه:** نمودار ۷ روزه گردش مالی و نمودار دسته‌بندی‌ها، مدیریت باکس‌ها و کاربران، **ممیزی سلامت مالی (`/api/admin/ledger-audit/`)** و **خروجی اکسل فارسی (`CSV` با `UTF-8 BOM`)**.
- **رزرو مجدد (افزایش سهم) و مقایسه قیمت:** افزایش سهم در همان باکس بدون رکورد تکراری، مقایسه کنارهم تا ۳ باکس و نمایش درصد تخفیف نسبت به فروشگاه‌های مرجع.
- **تشخیص خودکار تصویر، QR قابل چاپ و راهنمای داخلی:** تطبیق نام کالا با تصاویر آفلاین، پوستر QR برای هر باکس و پنجره «پشتیبانی و راهنما» با جستجوی زنده کالاها.

---

## اجرای محلی (Development)

### پیش‌نیازها
- Python 3.11+ (نصب‌شده در مسیر سراسری سیستم)
- Node.js 20+ و `npm`

### مراحل اجرا
```powershell
# ۱) نصب وابستگی‌های بک‌اند
pip install -r requirements.txt

# ۲) اعمال مایگریشن‌ها و ایجاد داده‌های نمونه
python manage.py migrate
python manage.py seed_demo

# ۳) اجرای سرور بک‌اند
python manage.py runserver 0.0.0.0:8000
```

در یک ترمینال جداگانه برای محیط توسعه فرانت‌اند:
```powershell
cd frontend
npm install
npm run dev
```

اسکریپت‌های آماده ویندوز در ریشه پروژه:
- `setup_dormmarket_domain.bat`: تنظیم دامنه محلی `dormmarket.local` و فایروال ویندوز.
- `start_dormmarket.bat`: اجرای هم‌زمان Django و Vite.
- `mobile_public_link.bat`: ایجاد تونل HTTPS برای تست روی گوشی.

---

## استقرار روی هاست و دامنه (Production — تک‌سروره)

پروژه با **WhiteNoise**، **Gunicorn** و مسیریابی SPA پیکربندی شده است؛ بنابراین با یک هاست پایتون (مانند لیارا، چابکان یا VPS) کل فرانت‌اند، بک‌اند، تصاویر و Swagger روی یک دامنه واحد اجرا می‌شوند.

### ۱. ساخت خروجی فرانت‌اند و جمع‌آوری فایل‌های استاتیک
```bash
npm --prefix frontend install
npm --prefix frontend run build
python manage.py collectstatic --noinput
python manage.py migrate
python manage.py seed_demo
```

### ۲. تنظیم متغیرهای محیطی (`.env` یا پنل هاست)
بر اساس `.env.example` متغیرهای زیر را تنظیم کنید:
- `SECRET_KEY`: کلید تصادفی و امن
- `DEBUG=False`
- `ALLOWED_HOSTS=yourdomain.ir,www.yourdomain.ir`
- `CORS_ALLOWED_ORIGINS=https://yourdomain.ir,https://www.yourdomain.ir`
- `CSRF_TRUSTED_ORIGINS=https://yourdomain.ir,https://www.yourdomain.ir`
- `FRONTEND_URL=https://yourdomain.ir`
- `ZARINPAL_SANDBOX=True`
- `ZARINPAL_ALLOW_LOCAL_FALLBACK=True` (برای عملکرد بدون خطا در محیط ارزیابی)

### ۳. اجرای سرور تولیدی
```bash
gunicorn dorm_market.wsgi:application --bind 0.0.0.0:8000 --workers 2 --threads 4 --timeout 60
```
فایل‌های آماده `Procfile` و `liara.json` نیز در ریشه پروژه قرار دارند. پنل ادمین داخلی جنگو روی `/django-admin/` قرار داده شده است تا مسیر `/admin` اختصاصی پنل مدیریت React باشد.

---

## حساب‌های آزمایشی آماده بررسی

در صفحه ورود (`/login`) دکمه‌های ورود مستقیم با هر دو نقش دانشجو و مدیر قرار داده شده‌اند:

| نقش | شماره موبایل | رمز عبور | نام | خوابگاه / اتاق | موجودی اولیه |
| :--- | :--- | :--- | :--- | :--- | :--- |
| مدیر سامانه | `09120000000` | `Admin1234` | مدیر سامانه DormMarket | مدیریت خوابگاه‌ها (101) | ۵,۰۰۰,۰۰۰ تومان |
| دانشجو (سرگروه) | `09121111111` | `Demo1234` | علی محمدی | فرهیختگان (204) | ۱,۸۰۰,۰۰۰ تومان |
| دانشجو (سرگروه برتر) | `09122222222` | `Demo1234` | سارا رضایی | صدف (312) | ۱,۳۵۰,۰۰۰ تومان |
| دانشجو | `09123333333` | `Demo1234` | امیرحسین کریمی | کوی دانشگاه (118) | ۹۲۰,۰۰۰ تومان |
| دانشجو | `09124444444` | `Demo1234` | نگین احمدی | گلستان (405) | ۱,۱۵۰,۰۰۰ تومان |
| دانشجو | `09125555555` | `Demo1234` | مهدی شریفی | شهید بهشتی (215) | ۴۸۰,۰۰۰ تومان |

---

## تست‌های خودکار و راستی‌آزمایی

```powershell
python manage.py test -v 2
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py spectacular --validate --fail-on-warn --file NUL
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## مستندات API و مسیرهای اصلی

- **Swagger UI:** `/api/docs/`
- **ReDoc:** `/api/redoc/`
- **OpenAPI Schema:** `/api/schema/`
- **سلامت سرویس:** `/api/health/`
- **کالکشن Postman:** [`DormMarket.postman_collection.json`](DormMarket.postman_collection.json)
- **مستند معماری:** [`ARCHITECTURE.md`](ARCHITECTURE.md)

| متد | مسیر | دسترسی | شرح |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health/` | عمومی | وضعیت سرور، SQLite WAL و تاخیر دیتابیس |
| `POST` | `/api/accounts/register/` | عمومی | ثبت‌نام دانشجو و دریافت JWT |
| `POST` | `/api/token/` | عمومی | ورود با شماره موبایل و رمز عبور |
| `GET/PATCH` | `/api/accounts/me/` | کاربر | مشاهده و ویرایش پروفایل |
| `POST` | `/api/accounts/wallet/request/` | کاربر | درخواست شارژ کیف پول از زرین‌پال |
| `POST` | `/api/accounts/wallet/simulate-local/` | کاربر | شارژ آزمایشی محلی (در صورت فعال بودن fallback) |
| `GET` | `/api/accounts/wallet/transactions/` | کاربر | دفتر کل تراکنش‌های کاربر |
| `GET/POST` | `/api/campaigns/` | مهمان (GET) / کاربر (POST) | لیست عمومی باکس‌ها (بدون افشای تماس) و ایجاد باکس |
| `GET/DELETE` | `/api/campaigns/<id>/` | مهمان (GET) / سرگروه یا مدیر (DELETE) | جزئیات باکس و حذف با بازگشت اتمیک وجه |
| `POST` | `/api/campaigns/<id>/participate/` | کاربر | رزرو سهم یا افزایش سهم اتمیک |
| `DELETE` | `/api/campaigns/participations/<id>/` | خریدار | لغو مشارکت در وضعیت `open` و بازگشت وجه |
| `POST` | `/api/campaigns/<id>/mark-ready/` | سرگروه | تغییر وضعیت به آماده تحویل |
| `POST` | `/api/campaigns/<id>/confirm-delivery/` | خریدار / مدیر | تایید تحویل و تسویه امانی با سرگروه |
| `GET` | `/api/campaigns/admin-stats/` | مدیر | آمار کلان و سری زمانی ۷ روزه |
| `GET` | `/api/admin/ledger-audit/` | مدیر | ممیزی سلامت مالی و ترازنامه امانی |
| `GET` | `/api/admin/export/transactions/` | مدیر | خروجی CSV دفتر کل تراکنش‌ها (UTF-8 BOM) |
| `GET` | `/api/admin/export/campaigns/` | مدیر | خروجی CSV گزارش باکس‌ها (UTF-8 BOM) |
| `POST` | `/api/campaigns/<id>/verify-pickup/` | سرگروه / مدیر | تایید تحویل حضوری سهم با کد ۶ رقمی اختصاصی خریدار |
| `POST` | `/api/participations/<id>/dispute/` | خریدار | ثبت گزارش اختلاف مالی امانی و قفل تسویه |
| `GET` | `/api/disputes/` | کاربر / مدیر | فهرست اختلاف‌های مالی (کاربر: موارد خودش، مدیر: همه) |
| `POST` | `/api/admin/disputes/<id>/resolve/` | مدیر | صدور حکم نهایی اختلاف (`refund_buyer` / `release_leader`) |
| `GET/POST` | `/api/campaigns/<id>/comments/?channel=` | مهمان/کاربر | کانال `PUBLIC_QA` (عمومی) و `DELIVERY_COORD` (مخصوص اعضا) |
| `POST` | `/api/participations/<id>/review/` | خریدار | ثبت امتیاز و نظر واقعی برای سرگروه پس از تحویل |
| `GET` | `/api/leaders/<id>/reviews/` | عمومی | میانگین امتیاز و فهرست نظرات تاییدشده یک سرگروه |
| `GET` | `/api/wallet/savings-analytics/` | کاربر | گزارش صرفه‌جویی ماهانه، ترمی و سری ۶ ماهه |
| `GET/POST` | `/api/wishlist/` | مهمان (GET) / کاربر (POST) | فهرست و ثبت پیشنهاد کالای خوابگاهی |
| `POST` | `/api/wishlist/<id>/vote/` | کاربر | ثبت یا برداشتن رای (Toggle) برای پیشنهاد کالا |

---

## اجرا با Docker و پایپ‌لاین CI

پروژه دارای `Dockerfile` چندمرحله‌ای (`node:20-alpine` برای بیلد فرانت‌اند و `python:3.11-slim` برای اجرای Django + Gunicorn)، فایل `docker-compose.yml` با Volume دائمی و پایپ‌لاین خودکار GitHub Actions در مسیر `.github/workflows/ci.yml` است.

```bash
docker compose up --build
```

در هر `push` و `pull_request` روی شاخه‌های `main` و `master`، دو Job موازی اجرا می‌شوند:
- `backend-check`: اجرای `check`، `makemigrations --check --dry-run`، اعتبارسنجی OpenAPI و تست‌های خودکار.
- `frontend-check`: اجرای `npm ci`، `npm run lint` و `npm run build`.

</div>
