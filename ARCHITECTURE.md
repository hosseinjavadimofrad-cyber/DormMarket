<div dir="rtl">

# مستند معماری سامانه DormMarket (`ARCHITECTURE.md`)

این سند معماری فنی، جریان داده‌ها، ماشین حالت چرخه امانی (Escrow)، مدل موجودیت-رابطه (ERD) و تصمیمات کلیدی مهندسی سامانه **DormMarket v2.0** را تشریح می‌کند.

---

## ۱. دیاگرام معماری کل سیستم (System Architecture)

```mermaid
flowchart LR
    subgraph Client["لایه کاربر (Browser / Mobile PWA)"]
        UI["React 19 + Tailwind 4 + Framer Motion"]
        EB["ErrorBoundary + Offline Fonts"]
        SS["sessionStorage (Multi-Tab JWT Isolation)"]
    end

    subgraph DevProxy["لایه پراکسی / شبکه"]
        VITE["Vite Reverse Proxy (/api و /media)"]
    end

    subgraph Backend["لایه بک‌اند (Django 6.1 + DRF)"]
        MW["ResponseTimingAndSecurityMiddleware (X-Response-Time-ms + Security Headers)"]
        THR["DRF Rate Limiting / Throttling"]
        AUTH["SimpleJWT Stateless Auth"]
        API["Accounts & Campaigns REST API"]
        ESCROW["Escrow Engine (transaction.atomic + select_for_update)"]
        AUDIT["Structured Audit Logger (RotatingFileHandler)"]
        DOCS["drf-spectacular (OpenAPI 3 / Swagger / ReDoc)"]
        HEALTH["Health & Ledger Reconciliation (/api/health, /api/admin/ledger-audit)"]
    end

    subgraph Data["لایه ذخیره‌سازی و سرویس بیرونی"]
        DB[("SQLite 3 WAL Mode (busy_timeout=30s)")]
        LOG["logs/dormmarket_audit.log"]
        ZP["Zarinpal Sandbox API v4 / شبیه‌ساز محلی"]
    end

    UI --> SS
    UI --> EB
    UI --> VITE
    VITE --> MW
    MW --> THR
    THR --> AUTH
    AUTH --> API
    API --> ESCROW
    ESCROW --> DB
    ESCROW --> AUDIT
    AUDIT --> LOG
    API --> ZP
    API --> DOCS
    MW --> HEALTH
    HEALTH --> DB
```

---

## ۲. ماشین حالت چرخه امانی باکس‌ها (Escrow State Machine)

```mermaid
stateDiagram-v2
    [*] --> open : ساخت باکس توسط سرگروه
    open --> open : رزرو سهم / افزایش سهم / لغو سهم قبل از تکمیل
    open --> completed : رسیدن مجموع سهم‌ها به total_capacity
    open --> expired : پایان مهلت deadline + بازگشت خودکار وجه اعضا
    open --> [*] : حذف توسط سرگروه یا مدیر + بازگشت اتمیک وجه اعضا

    completed --> ready_for_pickup : اعلام خرید کالا توسط سرگروه (mark-ready)
    completed --> [*] : لغو اضطراری مدیر + بازگشت اتمیک وجه اعضا

    ready_for_pickup --> ready_for_pickup : تایید دریافت کالا توسط هر خریدار
    ready_for_pickup --> delivered : تایید همه اعضا یا تایید اضطراری مدیر + تسویه اتمیک با سرگروه (is_settled=True)

    delivered --> [*] : ثبت امتیاز و نظر خریدار تاییدشده (LeaderRating)
    expired --> [*]
```

---

## ۳. دیاگرام توالی رزرو اتمیک و تسویه امانی (Race-Condition Safe Sequence)

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as دانشجوی خریدار
    participant API as ParticipateInCampaignView
    participant DB as SQLite (WAL + Row Lock)
    participant Audit as dormmarket_audit.log
    actor Leader as سرگروه باکس

    Buyer->>API: POST /api/campaigns/{id}/participate/ {reserved_shares}
    API->>DB: BEGIN transaction.atomic()
    API->>DB: SELECT campaign FOR UPDATE
    API->>DB: SELECT student FOR UPDATE
    alt موجودی ناکافی یا ظرفیت ناکافی یا منقضی
        API-->>Buyer: 400 Bad Request (Rollback کامل — بدون تغییر موجودی)
    else معتبر و موجودی کافی
        API->>DB: کسر دقیق added_cost از wallet_balance
        API->>DB: ایجاد یا افزایش reserved_shares روی Participation
        API->>DB: ثبت WalletTransaction (type=reserve, debit, balance_after)
        API->>DB: در صورت تکمیل ظرفیت -> status = completed
        API->>DB: COMMIT
        API->>Audit: ثبت ESCROW_RESERVE_SHARES / ESCROW_TOPUP_SHARES
        API-->>Buyer: 201 Created / 200 OK (Top-Up)
    end

    Note over Leader,Buyer: پس از خرید و تحویل کالا در خوابگاه
    Leader->>API: POST /api/campaigns/{id}/mark-ready/
    Buyer->>API: POST /api/campaigns/{id}/confirm-delivery/
    API->>DB: BEGIN transaction.atomic() + check is_settled == False
    API->>DB: واریز total_pool به کیف پول سرگروه + WalletTransaction (payout)
    API->>DB: status = delivered, is_settled = True, settled_amount = total_pool
    API->>DB: COMMIT
    API->>Audit: ثبت ESCROW_SETTLEMENT_PAYOUT
    API-->>Buyer: 200 OK {settled: true}
```

---

## ۴. دیاگرام موجودیت-رابطه پایگاه‌داده (ERD)

```mermaid
erDiagram
    Student ||--o{ PaymentTransaction : initiates
    Student ||--o{ WalletTransaction : owns
    Student ||--o{ Campaign : leads
    Student ||--o{ Participation : joins
    Student ||--o{ Comment : writes
    Student ||--o{ Notification : receives
    Student ||--o{ Bookmark : saves
    Student ||--o{ LeaderRating : rates
    Student ||--o{ LeaderRating : rated_as_leader

    Campaign ||--o{ Participation : contains
    Campaign ||--o{ Comment : has_chat
    Campaign ||--o{ Bookmark : bookmarked_by
    Campaign ||--o{ LeaderRating : reviewed_on

    Student {
        int id PK
        string phone_number UK
        string first_name
        string last_name
        string dormitory_name
        string room_number
        int wallet_balance
        bool is_staff
        bool is_superuser
    }

    PaymentTransaction {
        int id PK
        int user_id FK
        int amount
        string authority UK
        bool is_paid
        string ref_id
        datetime created_at
    }

    WalletTransaction {
        int id PK
        int user_id FK
        string transaction_type
        string direction
        int amount
        int balance_after
        string description
        string reference_code
        int campaign_id
        datetime created_at
    }

    Campaign {
        int id PK
        int leader_id FK
        string product_name
        string category
        int total_capacity
        int gross_price
        string status
        datetime deadline
        bool is_settled
        int settled_amount
        datetime settled_at
    }

    Participation {
        int id PK
        int user_id FK
        int campaign_id FK
        int reserved_shares
        bool is_received
        datetime received_at
        bool is_refunded
        datetime joined_at
    }

    Comment {
        int id PK
        int campaign_id FK
        int user_id FK
        text text
        datetime created_at
    }

    Notification {
        int id PK
        int user_id FK
        string title
        text message
        bool is_read
        datetime created_at
    }

    Bookmark {
        int id PK
        int user_id FK
        int campaign_id FK
        datetime created_at
    }

    LeaderRating {
        int id PK
        int campaign_id FK
        int rater_id FK
        int leader_id FK
        int score
        string comment
        datetime created_at
    }
```

---

## ۵. تصمیمات کلیدی معماری و امنیتی

1. **چرا SQLite در حالت WAL (`Write-Ahead Logging`)؟**
   - در حالت پیش‌فرض SQLite (Rollback Journal)، خوانندگان و نویسندگان هم‌زمان همدیگر را مسدود می‌کنند. با فعال‌سازی خودکار `PRAGMA journal_mode=WAL;`، `PRAGMA synchronous=NORMAL;` و `PRAGMA busy_timeout=30000;` روی سیگنال `connection_created` در `accounts/apps.py`، ده‌ها دانشجو و پنل ادمین می‌توانند بدون خطای `database is locked` به‌صورت هم‌زمان کار کنند.
2. **چرا `sessionStorage` برای توکن‌های JWT در فرانت‌اند؟**
   - ذخیره Access/Refresh Token به‌صورت مجزا در هر تب مرورگر (`sessionStorage`) همراه با احراز هویت کاملاً Stateless در سرور اجازه می‌دهد در جلسه دفاع یا استفاده روزمره، چندین کاربر و پنل ادمین هم‌زمان در تب‌های مختلف یک مرورگر وارد شوند بدون اینکه نشست‌ها روی هم بیفتند.
3. **چگونه Race Condition در درگاه پرداخت و تسویه امانی حل شده است؟**
   - تماس شبکه با زرین‌پال (`requests.post`) کاملاً **بیرون** از `transaction.atomic()` انجام می‌شود تا قفل دیتابیس در زمان انتظار شبکه نگه داشته نشود.
   - تایید نهایی پرداخت، کسر/بازگشت کیف پول و تسویه با سرگروه همگی داخل `transaction.atomic()` با قفل `select_for_update()` و پرچم Idempotency (`is_paid` / `is_settled`) اجرا می‌شوند تا حتی در درخواست‌های موازی، واریز یا برداشت تکراری غیرممکن باشد.
4. **لایه مشاهده‌پذیری، ممیزی و امنیت:**
   - میدلور اختصاصی `ResponseTimingAndSecurityMiddleware` زمان پاسخ‌دهی (`X-Response-Time-ms`) و هدرهای امنیتی استاندارد را تزریق می‌کند.
   - تمام رخدادهای حساس مالی در `logs/dormmarket_audit.log` با `RotatingFileHandler` ثبت می‌شوند و ادمین می‌تواند هر لحظه از طریق `/api/admin/ledger-audit/` سلامت ترازنامه امانی و نبود مغایرت را راستی‌آزمایی کند.
   - محدودکننده نرخ درخواست (`DRF Throttling` شامل سقف `auth: 30/min`) در برابر حملات Brute-Force محافظت ایجاد می‌کند.
5. **چرخه کامل امانی، تعامل اجتماعی و DevOps:**
   - **کد تحویل ۶ رقمی (`pickup_code`):** روی مدل `Participation` به‌صورت یکتا در هر باکس تولید می‌شود و فقط برای خود خریدار سهم و مدیر قابل مشاهده است.
   - **حل اختلاف امانی (`EscrowDispute`):** تا زمانی که هرگونه اختلاف باز (`OPEN`) روی باکس وجود دارد، تسویه نهایی به سرگروه مسدود است تا مدیر حکم بازگشت وجه یا آزادسازی را به‌صورت اتمیک صادر کند.
   - **جداسازی کانال‌های گفتگو:** پیام‌های `PUBLIC_QA` برای مهمان و کاربر قابل مشاهده و پیام‌های `DELIVERY_COORD` صرفاً برای سرگروه، خریداران فعال باکس و مدیر قابل دسترسی است (`403` برای غیرعضو).
   - **پیشنهاد کالا و گزارش صرفه‌جویی:** مدل `ProductRequest` امکان ثبت نیاز و رای‌گیری خوابگاهی را فراهم می‌کند و `WalletSavingsAnalyticsView` روند ۶ ماهه صرفه‌جویی کاربر را محاسبه می‌کند.
   - **CI/CD و کانتینرسازی:** پایپ‌لاین `.github/workflows/ci.yml` و `Dockerfile` چندمرحله‌ای + `docker-compose.yml` آماده استقرار تک‌فرمانی روی سرور هستند.

</div>
