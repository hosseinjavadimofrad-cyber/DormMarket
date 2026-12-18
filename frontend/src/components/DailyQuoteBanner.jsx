import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Quote, Sparkles, Sun, Moon, Clock } from 'lucide-react';

const MOTIVATIONAL_QUOTES = [
  {
    text: 'دانش اگر با عمل و همدلی همراه شود، کوچک‌ترین جمع‌ها را به بزرگ‌ترین نیروها تبدیل می‌کند.',
    author: 'ابوعلی سینا',
    role: 'حکیم، پزشک و فیلسوف ایرانی',
  },
  {
    text: 'زیبایی ریاضیات و علم تنها خود را به پیروان صبورتر نشان می‌دهد؛ صبوری رمز هر دستاورد بزرگ است.',
    author: 'مریم میرزاخانی',
    role: 'ریاضی‌دان برجسته ایرانی و برنده مدال فیلدز',
  },
  {
    text: 'بنی‌آدم اعضای یکدیگرند که در آفرینش ز یک گوهرند؛ همیاری، ریشه آرامش و پیشرفت جامعه است.',
    author: 'سعدی شیرازی',
    role: 'شاعر و استاد سخن پارسی',
  },
  {
    text: 'توانا بود هر که دانا بود؛ ز دانش دل پیر برنا بود.',
    author: 'حکیم ابوالقاسم فردوسی',
    role: 'حماسه‌سرای بزرگ ایران',
  },
  {
    text: 'راه لذت از درون رنج‌ها می‌گذرد؛ هر گامی که امروز با پشتکار برمی‌داری، فردای روشن‌تری می‌سازد.',
    author: 'جلال‌الدین محمد بلخی (مولانا)',
    role: 'شاعر و اندیشمند ایرانی',
  },
  {
    text: 'کوشش بی‌وقفه و امید به فردا، سنگی را که سد راه است به پله‌ای برای صعود بدل می‌کند.',
    author: 'پروین اعتصامی',
    role: 'شاعر نامدار معاصر ایران',
  },
  {
    text: 'درون هر دشواری، فرصتی بزرگ نهفته است؛ کافی است نگاهت را به راه‌حل بدوزی نه به مانع.',
    author: 'آلبرت اینشتین',
    role: 'فیزیک‌دان نظری و برنده جایزه نوبل',
  },
  {
    text: 'تنها راه انجام کارهای بزرگ این است که به کاری که انجام می‌دهی عشق بورزی و هرگز از یادگیری نایستی.',
    author: 'استیو جابز',
    role: 'کارآفرین و بنیان‌گذار اپل',
  },
  {
    text: 'همه‌چیز تا پیش از آن‌که انجام شود، غیرممکن به نظر می‌رسد.',
    author: 'نلسون ماندلا',
    role: 'رهبر آزادی‌خواه و برنده نوبل صلح',
  },
  {
    text: 'در زندگی از هیچ‌چیز نباید ترسید، تنها باید آن را شناخت؛ اکنون زمان آن است که بیشتر بدانیم تا کمتر بترسیم.',
    author: 'ماری کوری',
    role: 'فیزیک‌دان و شیمی‌دان، برنده دو جایزه نوبل',
  },
  {
    text: 'نبوغ یک درصد الهام است و نود و نه درصد تلاش مستمر و خستگی‌ناپذیر.',
    author: 'توماس ادیسون',
    role: 'مخترع و کارآفرین',
  },
  {
    text: 'کنار هم آمدن آغاز است، کنار هم ماندن پیشرفت است و با هم کار کردن، موفقیت واقعی.',
    author: 'هنری فورد',
    role: 'صنعتگر و نوآور',
  },
  {
    text: 'بهترین راه برای پیش‌بینی آینده این است که خودت دست‌به‌کار شوی و آن را بسازی.',
    author: 'پیتر دراکر',
    role: 'نظریه‌پرداز برجسته مدیریت',
  },
  {
    text: 'سفری به درازای هزار فرسنگ، همواره با برداشتن نخستین گام کوچک آغاز می‌شود.',
    author: 'لائوتسه',
    role: 'فیلسوف باستانی شرق',
  },
  {
    text: 'ما همان چیزی هستیم که به‌طور مداوم انجام می‌دهیم؛ پس تعالی یک اتفاق نیست، بلکه یک عادت روزانه است.',
    author: 'ارسطو',
    role: 'فیلسوف یونان باستان',
  },
  {
    text: 'یادگیری هرگز ذهن را خسته نمی‌کند؛ ذهن کنجکاو همیشه جوان و زنده می‌ماند.',
    author: 'لئوناردو داوینچی',
    role: 'دانشمند، مخترع و هنرمند عصر رنسانس',
  },
  {
    text: 'راز پیش افتادن در هر مسیری، همین است که همین امروز شروع کنی و کار بزرگ را به گام‌های کوچک بشکنی.',
    author: 'مارک تواین',
    role: 'نویسنده و متفکر آمریکایی',
  },
  {
    text: 'به تنهایی می‌توانیم قطره‌ای باشیم، اما در کنار هم اقیانوسی خروشان خواهیم ساخت.',
    author: 'ریونوسوکه ساتورو',
    role: 'نویسنده ژاپنی',
  },
  {
    text: 'هیچ نیرویی در جهان نیرومندتر از ایده‌ای نیست که زمان تحقق آن فرا رسیده باشد.',
    author: 'ویکتور هوگو',
    role: 'شاعر و رمان‌نویس فرانسوی',
  },
  {
    text: 'خودت همان تغییر مثبتی باش که آرزو داری در جهان و محیط اطرافت ببینی.',
    author: 'ماهاتما گاندی',
    role: 'اندیشمند و مصلح اجتماعی',
  },
  {
    text: 'خوشبختی زمانی رخ می‌دهد که آمادگی علمی تو با فرصتی تازه تلاقی کند.',
    author: 'سنکا',
    role: 'فیلسوف رواقی',
  },
  {
    text: 'مهم نیست چقدر آهسته پیش می‌روی، تا زمانی که از حرکت نایستی برنده خواهی بود.',
    author: 'کنفوسیوس',
    role: 'حکیم و فیلسوف اخلاق',
  },
  {
    text: 'هدف بدون برنامه‌ریزی، تنها یک آرزوست؛ برنامه دقیق، رویا را به واقعیت پیوند می‌زند.',
    author: 'آنتوان دو سنت‌اگزوپری',
    role: 'نویسنده و خلبان فرانسوی',
  },
  {
    text: 'خوش‌بینی ایمانی است که انسان را به دستاورد می‌رساند؛ هیچ کار بزرگی بدون امید و اعتماد شکل نمی‌گیرد.',
    author: 'هلن کلر',
    role: 'نویسنده و سخنران الهام‌بخش',
  },
  {
    text: 'کسی که پرسش می‌پرسد شاید پنج دقیقه نادان به نظر برسد، اما کسی که نمی‌پرسد همیشه در ابهام می‌ماند.',
    author: 'ابوریحان بیرونی (منسوب به حکمت شرقی)',
    role: 'دانشمند و ریاضی‌دان بزرگ ایرانی',
  },
  {
    text: 'درخت دوستی بنشان که کام دل به بار آرد؛ نهال دشمنی برکن که رنج بی‌شمار آرد.',
    author: 'حافظ شیرازی',
    role: 'لسان‌الغیب و شاعر بزرگ ایرانی',
  },
  {
    text: 'هرگز خودت را فریب نده، زیرا تو آسان‌ترین فردی هستی که می‌توانی فریبش دهی؛ صداقت علمی پایه کشف حقیقت است.',
    author: 'ریچارد فاینمن',
    role: 'فیزیک‌دان و برنده جایزه نوبل',
  },
  {
    text: 'انضباط شخصی، پل میان اهداف بزرگ دانشجویی و دستاوردهای حرفه‌ای فرداست.',
    author: 'جیم ران',
    role: 'نویسنده و مربی توسعه فردی',
  },
  {
    text: 'نقطه شروع هر دستاوردی، اشتیاق عمیق و باور روشن به توانایی خویش است.',
    author: 'ناپلئون هیل',
    role: 'نویسنده و پژوهشگر موفقیت',
  },
  {
    text: 'همت بلند دار که مردان روزگار، از همت بلند به جایی رسیده‌اند.',
    author: 'عطار نیشابوری',
    role: 'عارف و شاعر پرآوازه ایرانی',
  },
  {
    text: 'آینده متعلق به کسانی است که به زیبایی رویاهای خود ایمان دارند و برایش تلاش می‌کنند.',
    author: 'النور روزولت',
    role: 'نویسنده و فعال حقوق بشر',
  },
  {
    text: 'مدیریت هوشمندانه هزینه‌های کوچک امروز، آزادی و آرامش مالی فردا را رقم می‌زند.',
    author: 'بنجامین فرانکلین',
    role: 'دانشمند، نویسنده و دولتمرد',
  },
];

const TEHRAN_OFFSET_MS = 3.5 * 3600 * 1000;
const TWELVE_HOURS_MS = 12 * 3600 * 1000;

const getTehranSlotInfo = (timestampMs) => {
  const tehranMs = timestampMs + TEHRAN_OFFSET_MS;
  const slotNumber = Math.floor(tehranMs / TWELVE_HOURS_MS);
  const quoteIndex =
    ((slotNumber % MOTIVATIONAL_QUOTES.length) + MOTIVATIONAL_QUOTES.length) %
    MOTIVATIONAL_QUOTES.length;
  const isFirstHalf = slotNumber % 2 === 0;
  const remainingMs = TWELVE_HOURS_MS - (tehranMs % TWELVE_HOURS_MS);
  const remainingHours = Math.floor(remainingMs / 3600000);
  const remainingMinutes = Math.floor((remainingMs % 3600000) / 60000);

  return {
    slotNumber,
    quoteIndex,
    isFirstHalf,
    periodLabel: isFirstHalf ? 'نوبت روز' : 'نوبت شب',
    remainingHours,
    remainingMinutes,
  };
};

const getPersianDateLabel = (timestampMs) => {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      timeZone: 'Asia/Tehran',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date(timestampMs));
  } catch {
    return 'امروز';
  }
};

export default function DailyQuoteBanner() {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const slotInfo = useMemo(() => getTehranSlotInfo(nowMs), [nowMs]);
  const todayLabel = useMemo(() => getPersianDateLabel(nowMs), [nowMs]);
  const currentQuote = MOTIVATIONAL_QUOTES[slotInfo.quoteIndex];
  const PeriodIcon = slotInfo.isFirstHalf ? Sun : Moon;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-indigo-50/90 via-white to-amber-50/75 dark:from-indigo-950/45 dark:via-slate-900 dark:to-violet-950/35 border border-indigo-200/70 dark:border-indigo-900/60 px-4 py-3.5 sm:px-6 sm:py-4 shadow-xs tracking-normal"
    >
      <div className="pointer-events-none absolute -top-10 -left-10 w-32 h-32 rounded-full bg-amber-300/20 dark:bg-amber-400/10 blur-2xl" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-indigo-100/90 dark:bg-indigo-950/80 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <Quote className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100/90 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                <Sparkles className="w-2.5 h-2.5" />
                جمله انگیزشی همگانی
              </span>
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {todayLabel}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={slotInfo.slotNumber}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
              >
                <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                  «{currentQuote.text}»
                </p>
                <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
                  — {currentQuote.author}{' '}
                  <span className="text-slate-400 dark:text-slate-500 font-medium">
                    ({currentQuote.role})
                  </span>
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* بج ۱۲ ساعته همگام به وقت تهران (بدون دکمه رفرش دستی) */}
        <div className="shrink-0 flex md:flex-col items-center md:items-end justify-between gap-1.5 pt-2 md:pt-0 border-t md:border-t-0 border-indigo-100 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-extrabold shadow-2xs">
            <PeriodIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>پیام ۱۲ ساعت جاری • {slotInfo.periodLabel}</span>
          </span>
          <span
            title="تغییر خودکار و هم‌زمان برای تمام کاربران هر ۱۲ ساعت یک‌بار به وقت تهران (ساعت ۱۲ ظهر و ۱۲ شب)"
            className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums"
          >
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>
              به‌روزرسانی خودکار تا {slotInfo.remainingHours.toLocaleString('fa-IR')} ساعت و{' '}
              {slotInfo.remainingMinutes.toLocaleString('fa-IR')} دقیقه دیگر
            </span>
          </span>
        </div>
      </div>
    </motion.section>
  );
}
