import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  X,
  Sunrise,
  Sun,
  Sunset,
  MoonStar,
  Plus,
  Flame,
  Wallet,
  Compass,
  Package,
  Building2,
  Sparkles,
  ChevronLeft,
} from 'lucide-react';
import { formatPrice } from '../utils/helpers';
import { ZarinpalLogo } from './BrandLogos';

const ANNOUNCEMENT_STORAGE_KEY = 'dm_top_announcement_closed';

export function TopAnnouncementBar({ onOpenTrustCharter }) {
  const [visible, setVisible] = useState(() => {
    try {
      return sessionStorage.getItem(ANNOUNCEMENT_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const handleClose = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(ANNOUNCEMENT_STORAGE_KEY, '1');
    } catch {}
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="relative z-40 overflow-hidden bg-slate-950 text-white border-b border-white/10"
        >
          <div className="absolute inset-0 bg-gradient-to-l from-indigo-950/90 via-slate-950 to-violet-950/90 pointer-events-none" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-[11px] sm:text-xs">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-extrabold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                تضمین ۱۰۰٪ امانی
              </span>

              <p className="text-slate-200 font-medium truncate">
                پرداخت امن با درگاه{' '}
                <span className="text-amber-300 font-extrabold inline-flex items-center gap-1 align-middle">
                  <ZarinpalLogo className="w-3.5 h-3.5 rounded inline-block" />
                  زرین‌پال
                </span>{' '}
                <span className="hidden md:inline text-slate-300">
                  • مقایسه لحظه‌ای قیمت عمده با دیجی‌کالا، باسلام، ترب و اسنپ‌مارکت
                </span>
              </p>

              {onOpenTrustCharter && (
                <button
                  type="button"
                  onClick={onOpenTrustCharter}
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-indigo-200 hover:text-white font-bold transition-colors cursor-pointer shrink-0"
                >
                  <span>منشور و خط قرمزهای امنیت</span>
                  <ChevronLeft className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              title="بستن نوار اطلاع‌رسانی"
              aria-label="بستن نوار اطلاع‌رسانی"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function getTimeGreeting(dateObj) {
  const hour = dateObj.getHours();
  if (hour >= 5 && hour < 12) {
    return {
      text: 'صبح بخیر',
      subtitle: 'بیایید امروز با خرید گروهی هوشمند در هزینه‌های خوابگاه صرفه‌جویی کنیم',
      icon: Sunrise,
      iconBg: 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70',
    };
  }
  if (hour >= 12 && hour < 16) {
    return {
      text: 'ظهر بخیر',
      subtitle: 'باکس‌های فعال امروز آماده‌اند؛ آخرین سهم‌ها را پیش از تکمیل بررسی کنید',
      icon: Sun,
      iconBg: 'bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70',
    };
  }
  if (hour >= 16 && hour < 20) {
    return {
      text: 'عصر بخیر',
      subtitle: 'بهترین زمان برای بستن سفارش عمده خوابگاه و هماهنگی تحویل با هم‌اتاقی‌ها',
      icon: Sunset,
      iconBg: 'bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-300 border-orange-200/80 dark:border-orange-800/70',
    };
  }
  return {
    text: 'شب بخیر',
    subtitle: 'با آرامش کالاهای مورد نیاز فردای خوابگاه را مقایسه و رزرو امانی کنید',
    icon: MoonStar,
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/70',
  };
}

export default function WelcomeBar({
  user,
  activeCount = 0,
  hotCount = 0,
  onOpenCreate,
  onJumpHotDeals,
  onOpenWallet,
  onOpenTour,
}) {
  const [now] = useState(() => new Date());
  const greeting = useMemo(() => getTimeGreeting(now), [now]);
  const persianToday = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now);
    } catch {
      return '';
    }
  }, [now]);

  const GreetingIcon = greeting.icon;
  const displayName = user?.first_name || 'دانشجوی';

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 sm:p-5"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* خوش‌آمدگویی هوشمند + اطلاعات لحظه‌ای کاربر */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs ${greeting.iconBg}`}
          >
            <GreetingIcon className="w-5 h-5" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {greeting.text}، {displayName} عزیز!
              </h1>
              {persianToday && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                  <Sparkles className="w-3 h-3 text-indigo-500" />
                  {persianToday}
                </span>
              )}
              {user?.dormitory_name && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                  <Building2 className="w-3 h-3" />
                  {user.dormitory_name}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {greeting.subtitle}
            </p>

            {/* آمار جمع‌وجور زنده */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Package className="w-3.5 h-3.5 text-indigo-500" />
                {formatPrice(activeCount)} باکس فعال در ویترین
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <Wallet className="w-3.5 h-3.5" />
                موجودی کیف پول: {formatPrice(user?.wallet_balance)} تومان
              </span>
            </div>
          </div>
        </div>

        {/* دکمه‌های میانبر تجاری و منظم */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-brand px-4 py-2.5 rounded-xl text-xs"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>ساخت باکس جدید</span>
          </button>

          <button
            type="button"
            onClick={onJumpHotDeals}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" />
            <span>باکس‌های داغ امروز</span>
            {hotCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-black tabular-nums leading-none">
                {formatPrice(hotCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenWallet}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span>شارژ کیف پول</span>
          </button>

          <button
            type="button"
            onClick={onOpenTour}
            className="btn-secondary px-3.5 py-2.5 rounded-xl text-xs"
          >
            <Compass className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>راهنمای سریع</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
}
