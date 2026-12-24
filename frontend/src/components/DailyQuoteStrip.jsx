import { useState, useMemo } from 'react';
import { Quote, RefreshCw } from 'lucide-react';

const STUDENT_QUOTES = [
  'پیشرفت واقعی در دانشگاه نتیجه کارهای کوچک و پیوسته‌ای است که هر روز تکرار می‌شوند.',
  'مدیریت هوشمند هزینه‌ها در دوران دانشجویی، اولین تمرین استقلال مالی در آینده است.',
  'کار گروهی درست نه تنها هزینه را کم می‌کند، بلکه مسیر رسیدن به هدف را هم کوتاه‌تر می‌سازد.',
  'هر تصمیمی که امروز برای نظم و پس‌انداز می‌گیری، خیال فردایت را آسوده‌تر می‌کند.',
  'بهترین شب‌های امتحان آن‌هایی هستند که با برنامه‌ریزی شروع شده‌اند، نه با عجله لحظه آخر.',
  'سادگی در زندگی خوابگاهی یعنی تمرکز بیشتر روی یادگیری، دوستی‌های ماندگار و ساختن آینده.',
  'موفقیت فقط نمره بالا نیست؛ یاد گرفتن مسئولیت‌پذیری، اعتمادسازی و کار تیمی هم بخشی از آن است.',
  'اگر هدفت را به قدم‌های کوچک تقسیم کنی، حتی سخت‌ترین پروژه‌ها هم قابل انجام می‌شوند.',
  'صرفه‌جویی هوشمندانه به معنای کمتر زندگی کردن نیست؛ به معنای بهتر خرج کردن است.',
  'هر روزی که یک مهارت تازه یاد می‌گیری، یک قدم از دیروز خودت جلوتر هستی.',
  'آرامش ذهنی دانشجو وقتی بیشتر است که هم وقتش مدیریت شده باشد و هم هزینه‌هایش شفاف باشد.',
  'اعتماد در یک جمع خوابگاهی با شفافیت، خوش‌قولی و پایبندی به تعهدات ساخته می‌شود.',
  'به‌جای منتظر ماندن برای شرایط بی‌نقص، با همان امکاناتی که امروز داری شروع کن.',
  'تلاش‌های بی‌صدای امروز در کتابخانه و خوابگاه، نتایج چشمگیر فردا را رقم می‌زنند.',
  'همکاری واقعی یعنی همه در سود، امنیت و راحتی یک تصمیم درست شریک باشند.',
  'نظم کوچک در کارهای روزانه، تفاوت بزرگی بین خستگی و بهره‌وری ایجاد می‌کند.',
];

function getTehran12HourIndex() {
  const tehranOffsetMs = 3.5 * 3600 * 1000;
  const twelveHoursMs = 12 * 3600 * 1000;
  return Math.floor((Date.now() + tehranOffsetMs) / twelveHoursMs) % STUDENT_QUOTES.length;
}

export default function DailyQuoteStrip() {
  const baseIndex = useMemo(() => getTehran12HourIndex(), []);
  const [manualOffset, setManualOffset] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const activeIndex = (baseIndex + manualOffset) % STUDENT_QUOTES.length;
  const currentQuote = STUDENT_QUOTES[activeIndex];

  const handleNext = () => {
    setSpinning(true);
    setManualOffset((prev) => prev + 1);
    setTimeout(() => setSpinning(false), 380);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200/80 dark:border-slate-700/55 shadow-xs px-4 py-3 flex items-center justify-between gap-3">
      {/* نوار کناری ظریف با گرادینت برند */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-1 bg-[image:var(--brand-gradient)]"
      />

      <div className="flex items-center gap-3 min-w-0 pr-1.5">
        <div className="w-8 h-8 rounded-xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-primary-hex)] flex items-center justify-center shrink-0">
          <Quote className="w-4 h-4" />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-extrabold whitespace-nowrap">
            انگیزه امروز
          </span>
          <p
            key={activeIndex}
            className="animate-fade-up text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed truncate sm:whitespace-normal"
          >
            {currentQuote}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleNext}
        title="نمایش جمله انگیزشی بعدی"
        aria-label="نمایش جمله انگیزشی بعدی"
        className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 hover:text-[var(--brand-primary-hex)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
      >
        <RefreshCw className={`w-3.5 h-3.5 transition-transform duration-300 ${spinning ? 'rotate-180' : ''}`} />
      </button>
    </div>
  );
}
