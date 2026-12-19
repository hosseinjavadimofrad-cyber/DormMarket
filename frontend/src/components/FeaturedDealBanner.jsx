import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Flame,
  Zap,
  Eye,
  Plus,
  Building2,
  Users,
  BadgePercent,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import {
  formatPrice,
  getSmartCampaignImage,
  getSmartFallbackImage,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';
import { StoreLogo } from './BrandLogos';

export default function FeaturedDealBanner({
  campaigns = [],
  onParticipate,
  onQuickView,
  onOpenCreate,
  onOpenLightbox,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const featured = useMemo(() => {
    const openBoxes = campaigns.filter(
      (c) => (c.status === 'open' || c.status === 'active') && Number(c.remaining_capacity) > 0
    );
    if (openBoxes.length === 0) return null;

    const scored = openBoxes.map((camp) => {
      const reserved = Math.max(0, Number(camp.total_capacity) - Number(camp.remaining_capacity));
      const fillPct =
        camp.total_capacity > 0
          ? Math.min(100, Math.round((reserved / camp.total_capacity) * 100))
          : 0;
      const { store, cleanUrl, retailPrice } = parseStoreLinkMeta(camp.product_link);
      const discountPct = computeDiscountPercent(camp.unit_price, retailPrice) || 0;
      const savingPerShare =
        retailPrice && retailPrice > camp.unit_price ? retailPrice - camp.unit_price : 0;
      const score = discountPct * 1.6 + fillPct * 1.25 + (camp.deadline ? 10 : 0);
      return { camp, fillPct, store, cleanUrl, retailPrice, discountPct, savingPerShare, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0];
  }, [campaigns]);

  // حالت دعوت رنگی شیک وقتی هنوز باکس فعالی ثبت نشده است
  if (!featured) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.28 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-600 via-violet-600 to-fuchsia-600 p-6 sm:p-8 text-white shadow-xl shadow-indigo-500/25 border border-white/20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-16 w-60 h-60 rounded-full bg-amber-300/25 blur-3xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-amber-200 text-xs sm:text-sm font-extrabold backdrop-blur-sm">
              <Sparkles className="w-4 h-4 shrink-0" />
              پیشنهاد ویژه و اقتصادی امروز
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold leading-snug">
              اولین باکس اقتصادی خوابگاه را بسازید و تا ۴۰٪ ارزان‌تر بخرید!
            </h2>
            <p className="text-sm sm:text-base text-indigo-100 leading-relaxed font-medium">
              کافی است لینک کالا از دیجی‌کالا، باسلام، ترب یا اسنپ‌مارکت را وارد کنید؛ قیمت سهم‌ها خودکار محاسبه می‌شود و پرداخت تمام اعضا تحت تضمین امانی زرین‌پال است.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-shimmer shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-l from-amber-400 via-yellow-400 to-amber-300 hover:brightness-105 text-slate-950 text-sm sm:text-base font-black shadow-lg shadow-amber-500/30 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>ساخت اولین باکس خوابگاه</span>
          </button>
        </div>
      </motion.section>
    );
  }

  const { camp, fillPct, store, cleanUrl, retailPrice, discountPct, savingPerShare } = featured;
  const thumb = !imgFailed ? getSmartCampaignImage(camp) : getSmartFallbackImage(camp);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-rose-50 via-white to-amber-50/90 dark:from-rose-950/35 dark:via-slate-900 dark:to-amber-950/25 border-2 border-rose-200/80 dark:border-rose-900/60 shadow-xl shadow-rose-500/10 dark:shadow-black/35"
    >
      {/* نوار رنگی برجسته بالای کارت ویژه */}
      <div className="h-1.5 w-full bg-gradient-to-l from-rose-500 via-orange-500 to-amber-400" />

      <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* تصویر بزرگ و چشم‌گیر محصول */}
        <div className="lg:col-span-5 relative group">
          <div
            onClick={() =>
              onOpenLightbox?.({
                src: thumb,
                alt: camp.product_name,
                caption: `پیشنهاد ویژه امروز • هر سهم ${formatPrice(camp.unit_price)} تومان`,
              })
            }
            className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border-2 border-white dark:border-slate-800 shadow-lg cursor-zoom-in bg-slate-100 dark:bg-slate-800"
          >
            <img
              src={thumb}
              alt={camp.product_name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/15 pointer-events-none" />

            {/* بج درصد تخفیف بولد یا داغ‌ترین باکس */}
            <div className="absolute top-3 right-3 flex flex-wrap items-center gap-2">
              {discountPct > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-500 text-white text-xs sm:text-sm font-black shadow-md tabular-nums">
                  <BadgePercent className="w-4 h-4 shrink-0" />
                  {formatPrice(discountPct)}٪ تخفیف عمده
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-l from-rose-600 to-orange-500 text-white text-xs sm:text-sm font-black shadow-md tabular-nums">
                  <Flame className="w-4 h-4 fill-white shrink-0" />
                  {formatPrice(fillPct)}٪ تکمیل ظرفیت
                </span>
              )}
            </div>

            {store && (
              <div className="absolute bottom-3 right-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 text-xs font-extrabold shadow-sm">
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  مرجع قیمت: {store.name}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* اطلاعات ویژه، شمارش معکوس درشت و دکمه‌های رزرو فوری */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-l from-rose-600 to-orange-500 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-rose-500/25">
              <Sparkles className="w-4 h-4 shrink-0" />
              پیشنهاد ویژه و اقتصادی امروز
            </span>

            {camp.deadline && (
              <div className="scale-105 origin-left">
                <CountdownTimer deadline={camp.deadline} status="open" />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {camp.product_name}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-500 shrink-0" />
                سرگروه: {camp.leader_name}
              </span>
              {camp.leader_dorm && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-rose-500 shrink-0" />
                  {camp.leader_dorm}
                </span>
              )}
              {store && cleanUrl && (
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
                >
                  <span>بررسی در {store.name}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* جعبه قیمت بولد و نوار پیشرفت */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-rose-200/70 dark:border-slate-800 shadow-xs tabular-nums">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  قیمت هر سهم گروهی
                </span>
                {retailPrice && discountPct > 0 && (
                  <span className="text-xs font-bold text-slate-400 line-through">
                    {formatPrice(retailPrice)} تومان
                  </span>
                )}
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-0.5">
                {formatPrice(camp.unit_price)}{' '}
                <span className="text-sm font-bold text-slate-500">تومان</span>
              </p>
              {savingPerShare > 0 && (
                <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  صرفه‌جویی خالص هر سهم: {formatPrice(savingPerShare)} تومان
                </p>
              )}
            </div>

            <div className="flex flex-col justify-center space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                <span className="text-slate-700 dark:text-slate-200">
                  فقط {formatPrice(camp.remaining_capacity)} سهم باقی‌مانده
                </span>
                <span className="text-rose-600 dark:text-rose-400 font-black">
                  {formatPrice(fillPct)}٪
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-rose-100 dark:bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${Math.max(fillPct, 8)}%` }}
                  className="h-full rounded-full bg-gradient-to-l from-rose-600 via-orange-500 to-amber-400"
                />
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                تضمین ۱۰۰٪ امانی تا لحظه تحویل در خوابگاه
              </span>
            </div>
          </div>

          {/* دکمه‌های اقدام بولد */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onParticipate?.(camp)}
              className="btn-shimmer inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-l from-rose-600 via-orange-500 to-amber-500 hover:brightness-105 text-white text-sm sm:text-base font-black shadow-lg shadow-rose-500/30 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Zap className="w-4.5 h-4.5 fill-white shrink-0" />
              <span>
                {Number(camp.my_participation?.reserved_shares || 0) > 0
                  ? '+ افزایش سهم / رزرو مجدد'
                  : 'رزرو فوری سهم'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickView?.(camp)}
              className="btn-secondary px-5 py-3 rounded-xl text-sm font-bold"
            >
              <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>نمای سریع و جزئیات</span>
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
