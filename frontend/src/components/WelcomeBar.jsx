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
          <div className="absolute inset-0 bg-gradient-to-l from-indigo-950/95 via-slate-950 to-violet-950/95 pointer-events-none" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-extrabold shrink-0 text-xs">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                تضمین ۱۰۰٪ امانی
              </span>

              <p className="text-slate-100 font-semibold truncate">
                پرداخت امن با درگاه{' '}
                <span className="text-amber-300 font-extrabold inline-flex items-center gap-1 align-middle">
                  <ZarinpalLogo className="w-4 h-4 rounded inline-block" />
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
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-indigo-100 hover:text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  <span>منشور و خط قرمزهای امنیت</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              title="بستن نوار اطلاع‌رسانی"
              aria-label="بستن نوار اطلاع‌رسانی"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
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
      subtitle: 'بیایید امروز با خرید گروهی هوشمند تا ۴۰٪ در هزینه‌های خوابگاه صرفه‌جویی کنیم',
      icon: Sunrise,
      iconGrad: 'from-amber-400 via-orange-500 to-rose-500 shadow-orange-500/35',
    };
  }
  if (hour >= 12 && hour < 16) {
    return {
      text: 'ظهر بخیر',
      subtitle: 'باکس‌های فعال امروز آماده‌اند؛ آخرین سهم‌های اقتصادی را پیش از تکمیل بررسی کنید',
      icon: Sun,
      iconGrad: 'from-sky-500 via-cyan-500 to-indigo-500 shadow-sky-500/35',
    };
  }
  if (hour >= 16 && hour < 20) {
    return {
      text: 'عصر بخیر',
      subtitle: 'بهترین زمان برای بستن سفارش عمده خوابگاه و هماهنگی تحویل با هم‌اتاقی‌ها',
      icon: Sunset,
      iconGrad: 'from-orange-500 via-rose-500 to-pink-500 shadow-rose-500/35',
    };
  }
  return {
    text: 'شب بخیر',
    subtitle: 'با آرامش کالاهای مورد نیاز فردای خوابگاه را مقایسه و با پرداخت امانی رزرو کنید',
    icon: MoonStar,
    iconGrad: 'from-indigo-600 via-violet-600 to-purple-600 shadow-indigo-500/40',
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-100/85 via-white to-violet-100/80 dark:from-indigo-950/75 dark:via-slate-900 dark:to-violet-950/70 border-2 border-indigo-200/80 dark:border-indigo-800/75 shadow-lg shadow-indigo-500/10 dark:shadow-indigo-950/50"
    >
      {/* نوار رنگی درخشان بالای باکس */}
      <div className="h-1.5 w-full bg-gradient-to-l from-indigo-600 via-violet-500 to-amber-400" />

      {/* هاله‌های نور رنگی ملایم در پس‌زمینه */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -left-14 w-52 h-52 rounded-full bg-indigo-400/15 dark:bg-indigo-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-1/4 w-56 h-56 rounded-full bg-emerald-400/12 dark:bg-emerald-500/10 blur-3xl"
      />

      <div className="relative z-10 p-5 sm:p-6 space-y-5">
        {/* ردیف بالا: خوش‌آمدگویی بولد + مینی‌باکس‌های رنگی آمار */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            {/* آیکون داخل کادر گرادینت درخشان */}
            <div
              className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${greeting.iconGrad} text-white flex items-center justify-center shrink-0 shadow-lg ring-4 ring-white/80 dark:ring-slate-900/80`}
            >
              <GreetingIcon className="w-7 h-7" />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
                  {greeting.text}، {displayName} عزیز!
                </h1>
                {persianToday && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 border border-indigo-200/80 dark:border-indigo-700/70 text-indigo-700 dark:text-indigo-200 text-xs font-bold shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    {persianToday}
                  </span>
                )}
                {user?.dormitory_name && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600/12 dark:bg-indigo-500/20 border border-indigo-300/70 dark:border-indigo-700/70 text-indigo-800 dark:text-indigo-200 text-xs font-bold">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    {user.dormitory_name}
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                {greeting.subtitle}
              </p>
            </div>
          </div>

          {/* مینی‌باکس‌های رنگی، بولد و خوانا برای آمار */}
          <div className="grid grid-cols-2 sm:flex items-stretch gap-3 shrink-0 tabular-nums">
            <div className="rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-300/80 dark:border-indigo-700/70 px-4 py-2.5 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/30">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  باکس فعال
                </span>
                <span className="block text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                  {formatPrice(activeCount)}{' '}
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">باکس</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenWallet}
              className="rounded-2xl bg-emerald-500/12 dark:bg-emerald-500/15 hover:bg-emerald-500/20 border border-emerald-300/80 dark:border-emerald-700/70 px-4 py-2.5 flex items-center gap-3 text-right shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/30">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  موجودی کیف پول
                </span>
                <span className="block text-base sm:text-lg font-extrabold text-emerald-800 dark:text-emerald-200 leading-tight truncate">
                  {formatPrice(user?.wallet_balance)}{' '}
                  <span className="text-xs font-bold">تومان</span>
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* ردیف پایین: دکمه‌های میانبر پررنگ، زنده و خوش‌استایل */}
        <div className="pt-4 border-t border-indigo-200/60 dark:border-indigo-800/60 flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-brand px-5 py-2.5 rounded-xl text-sm font-bold"
          >
            <Plus className="w-4.5 h-4.5 shrink-0" />
            <span>ساخت باکس جدید</span>
          </button>

          <button
            type="button"
            onClick={onJumpHotDeals}
            className="btn-shimmer inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-l from-orange-500 via-amber-500 to-rose-500 hover:brightness-105 text-white shadow-md shadow-orange-500/30 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Flame className="w-4.5 h-4.5 fill-white shrink-0" />
            <span>باکس‌های داغ امروز</span>
            {hotCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-white/25 text-white text-xs font-extrabold tabular-nums leading-none">
                {formatPrice(hotCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenWallet}
            className="btn-shimmer inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-l from-emerald-600 to-teal-500 hover:brightness-105 text-white shadow-md shadow-emerald-500/30 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Wallet className="w-4.5 h-4.5 shrink-0" />
            <span>شارژ کیف پول</span>
          </button>

          <button
            type="button"
            onClick={onOpenTour}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-white/90 dark:bg-slate-800/90 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border-2 border-indigo-300/80 dark:border-indigo-700/80 shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Compass className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>راهنمای سریع</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
}
