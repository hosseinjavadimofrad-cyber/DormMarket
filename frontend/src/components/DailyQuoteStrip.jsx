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

export default function DailyQuoteStrip({ variant = 'default' }) {
  const [activeIndex, setActiveIndex] = useState(() => getCurrentQuoteIndex());

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIdx = getCurrentQuoteIndex();
      setActiveIndex((prev) => (prev !== nextIdx ? nextIdx : prev));
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const current = STUDENT_QUOTES[activeIndex];

  if (variant === 'hero') {
    return (
      <div className="relative z-10 mt-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2 flex items-center gap-2 text-xs text-white/95">
        <Quote className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
        <div
          key={activeIndex}
          className="animate-fade-up flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 flex-1 leading-relaxed"
        >
          <span className="font-medium text-white/95">«{current.text}»</span>
          <span className="font-extrabold text-emerald-200 whitespace-nowrap">
            — {current.author}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      key={activeIndex}
      className="animate-fade-up inline-flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 pt-0.5"
    >
      <Quote className="w-3.5 h-3.5 text-[var(--brand-primary-hex)] opacity-80 shrink-0" />
      <span className="font-medium">«{current.text}»</span>
      <span className="font-bold text-[var(--brand-primary-hex)] whitespace-nowrap">
        — {current.author}
      </span>
    </div>
  );
}
