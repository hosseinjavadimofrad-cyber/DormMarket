import { useState, useEffect } from 'react';
import { Quote } from 'lucide-react';

const STUDENT_QUOTES = [
  { text: 'مهم‌ترین چیز این است که هرگز از پرسیدن دست نکشیم.', author: 'آلبرت اینشتین' },
  { text: 'بنی‌آدم اعضای یکدیگرند که در آفرینش ز یک گوهرند.', author: 'سعدی' },
  { text: 'خوشبختی از کارهای کوچک و درست روزانه شکل می‌گیرد.', author: 'سنکا' },
  { text: 'بهترین راه پیش‌بینی آینده، ساختن آن است.', author: 'پیتر دراکر' },
  { text: 'سرمایه‌گذاری در دانش همیشه بیشترین سود را دارد.', author: 'بنجامین فرانکلین' },
  { text: 'تنها راه انجام کارهای بزرگ این است که کارتان را دوست بدارید.', author: 'استیو جابز' },
  { text: 'تا وقتی نتوانی هزینه‌های کوچک را مدیریت کنی، ثروت بزرگ هم نمی‌ماند.', author: 'وارن بافت' },
  { text: 'توانا بود هر که دانا بود، ز دانش دل پیر برنا بود.', author: 'فردوسی' },
  { text: 'موفقیت مجموع تلاش‌های کوچکی است که هر روز تکرار می‌شوند.', author: 'رابرت کالیر' },
  { text: 'مراقب هزینه‌های کوچک باشید؛ یک سوراخ کوچک کشتی بزرگ را غرق می‌کند.', author: 'بنجامین فرانکلین' },
  { text: 'هر کاری در ابتدا غیرممکن به نظر می‌رسد تا زمانی که انجام شود.', author: 'نلسون ماندلا' },
  { text: 'کیفیت یک عمل اتفاقی نیست؛ بلکه نتیجه یک عادت درست است.', author: 'ارسطو' },
  { text: 'ساده‌ترین راه برای جلو زدن، شروع کردن است.', author: 'مارک تواین' },
  { text: 'آنچه به دست می‌آوریم با آنچه در مسیر آن یاد می‌گیریم قابل مقایسه نیست.', author: 'رالف والدو امرسون' },
  { text: 'زمان باارزش‌ترین دارایی هر انسان است؛ آن را هوشمندانه خرج کنید.', author: 'سنکا' },
  { text: 'تفاوت میان عادی و فوق‌العاده، همان تلاش کوچک اضافه است.', author: 'جیمی جانسون' },
];

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

function getCurrentQuoteIndex() {
  return Math.floor(Date.now() / TWELVE_HOURS_MS) % STUDENT_QUOTES.length;
}

export default function DailyQuoteStrip() {
  const [activeIndex, setActiveIndex] = useState(() => getCurrentQuoteIndex());

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIdx = getCurrentQuoteIndex();
      setActiveIndex((prev) => (prev !== nextIdx ? nextIdx : prev));
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const current = STUDENT_QUOTES[activeIndex];

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-full bg-[linear-gradient(135deg,var(--brand-soft-bg),rgba(255,255,255,0.92))] dark:bg-[linear-gradient(135deg,var(--brand-soft-bg),rgba(16,24,43,0.92))] border border-[var(--brand-soft-border)] shadow-sm px-4 sm:px-5 py-2.5 flex items-center gap-3">
      <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-900 border border-[var(--brand-soft-border)] text-[var(--brand-primary-hex)] flex items-center justify-center shrink-0 shadow-2xs">
        <Quote className="w-3.5 h-3.5" />
      </div>

      <div
        key={activeIndex}
        className="animate-fade-up flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 flex-1"
      >
        <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
          «{current.text}»
        </p>
        <span className="shrink-0 text-xs font-extrabold text-[var(--brand-primary-hex)] whitespace-nowrap">
          — {current.author}
        </span>
      </div>
    </div>
  );
}
