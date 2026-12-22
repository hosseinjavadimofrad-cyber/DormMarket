import { useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Flame,
  ChevronRight,
  ChevronLeft,
  Zap,
  BadgePercent,
  Scale,
  Check,
  Building2,
  Eye,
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

export default function HotDealsCarousel({
  campaigns = [],
  compareIds = [],
  onParticipate,
  onOpenDetail,
  onToggleCompare,
}) {
  const scrollRef = useRef(null);

  const hotDeals = useMemo(() => {
    const activeOpen = campaigns.filter(
      (c) => (c.status === 'open' || c.status === 'active') && Number(c.remaining_capacity) > 0
    );

    if (activeOpen.length === 0) return [];

    return activeOpen
      .map((camp) => {
        const reserved = Math.max(0, Number(camp.total_capacity) - Number(camp.remaining_capacity));
        const fillPct =
          camp.total_capacity > 0
            ? Math.min(100, Math.round((reserved / camp.total_capacity) * 100))
            : 0;
        const { store, retailPrice } = parseStoreLinkMeta(camp.product_link);
        const discountPct = computeDiscountPercent(camp.unit_price, retailPrice) || 0;
        const score = fillPct * 1.2 + discountPct * 1.4 + (camp.deadline ? 8 : 0);
        return { camp, fillPct, store, retailPrice, discountPct, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }, [campaigns]);

  if (hotDeals.length === 0) return null;

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    // در RTL اسکرول به سمت چپ با مقدار منفی و به سمت راست با مقدار مثبت انجام می‌شود
    el.scrollBy({ left: direction * 316, behavior: 'smooth' });
  };

  return (
    <motion.section
      id="hot-deals"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28 }}
      className="scroll-mt-24 rounded-3xl bg-gradient-to-l from-orange-50/90 via-white to-amber-50/70 dark:from-orange-950/25 dark:via-slate-900 dark:to-amber-950/15 border border-orange-200/80 dark:border-orange-900/50 p-4 sm:p-6 shadow-xs space-y-4"
    >
      {/* هدر کاروسل شگفت‌انگیز */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white">
                پیشنهادهای شگفت‌انگیز و باکس‌های داغ امروز
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-black tabular-nums">
                {formatPrice(hotDeals.length)} فرصت فعال
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              بیشترین درصد تکمیل ظرفیت یا بالاترین تخفیف خرید عمده خوابگاهی
            </p>
          </div>
        </div>

        {/* دکمه‌های اسکرول راست و چپ */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleScroll(1)}
            title="مشاهده موارد قبلی"
            aria-label="اسکرول به راست"
            className="btn-icon-soft w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 shadow-2xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll(-1)}
            title="مشاهده موارد بعدی"
            aria-label="اسکرول به چپ"
            className="btn-icon-soft w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 shadow-2xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ردیف کاروسل افقی */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1"
      >
        {hotDeals.map(({ camp, fillPct, store, retailPrice, discountPct }) => {
          const thumb = getSmartCampaignImage(camp);
          const isCompared = compareIds.includes(camp.id);

          return (
            <motion.article
              key={`hot-deal-${camp.id}`}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="w-[272px] sm:w-[298px] shrink-0 snap-start rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-700/80 shadow-xs hover:shadow-lg transition-all flex flex-col overflow-hidden"
            >
              {/* تصویر محصول و بج‌های کلیدی */}
              <div
                onClick={() => onOpenDetail(camp)}
                className="relative h-36 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer group"
              >
                <img
                  src={thumb}
                  alt={camp.product_name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = getSmartFallbackImage(camp);
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/15" />

                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-l from-orange-500 to-rose-500 text-white text-[10px] font-black shadow-xs tabular-nums">
                    <Flame className="w-3 h-3 fill-white" />
                    {formatPrice(fillPct)}٪ تکمیل
                  </span>
                  {discountPct > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black shadow-xs tabular-nums">
                      <BadgePercent className="w-2.5 h-2.5" />
                      {formatPrice(discountPct)}٪
                    </span>
                  )}
                </div>

                {store && (
                  <div className="absolute top-2.5 left-2.5">
                    <span
                      title={`مرجع قیمت: ${store.name}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/92 dark:bg-slate-900/90 backdrop-blur-md text-[10px] font-bold text-slate-700 dark:text-slate-200 shadow-2xs"
                    >
                      <StoreLogo storeId={store.id} className="w-3.5 h-3.5 rounded shrink-0" />
                      {store.name}
                    </span>
                  </div>
                )}

                {camp.deadline && (
                  <div className="absolute bottom-2 right-2.5 left-2.5 flex justify-end">
                    <div className="bg-slate-950/75 backdrop-blur-md rounded-lg px-2 py-0.5 text-white">
                      <CountdownTimer deadline={camp.deadline} status="open" compact />
                    </div>
                  </div>
                )}
              </div>

              {/* محتوای کارت */}
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <h3
                    onClick={() => onOpenDetail(camp)}
                    className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    {camp.product_name}
                  </h3>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">{camp.leader_dorm || camp.leader_name}</span>
                    </span>
                    <span className="font-bold text-orange-600 dark:text-orange-400 shrink-0 tabular-nums">
                      {formatPrice(camp.remaining_capacity)} سهم مانده
                    </span>
                  </div>

                  {/* نوار پیشرفت رنگی */}
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${Math.max(fillPct, 6)}%` }}
                      className="h-full rounded-full bg-gradient-to-l from-rose-500 via-orange-500 to-amber-400"
                    />
                  </div>
                </div>

                {/* قیمت و دکمه‌های عملیات */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <div>
                      <span className="text-[10px] text-slate-400 block">قیمت هر سهم</span>
                      <span className="text-base font-black text-slate-900 dark:text-white">
                        {formatPrice(camp.unit_price)}{' '}
                        <span className="text-[11px] font-semibold text-slate-500">تومان</span>
                      </span>
                    </div>
                    {retailPrice && discountPct > 0 && (
                      <span className="text-[11px] text-slate-400 line-through">
                        {formatPrice(retailPrice)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onParticipate(camp)}
                      className="btn-brand flex-1 py-2 px-3 rounded-xl text-xs"
                    >
                      <Zap className="w-3.5 h-3.5 fill-white shrink-0" />
                      <span>
                        {Number(camp.my_participation?.reserved_shares || 0) > 0
                          ? '+ افزایش سهم'
                          : 'رزرو سریع'}
                      </span>
                    </button>

                    {onToggleCompare && (
                      <button
                        type="button"
                        onClick={() => onToggleCompare(camp)}
                        title={isCompared ? 'حذف از لیست مقایسه' : 'افزودن به مقایسه کنارهم'}
                        aria-label={isCompared ? 'حذف از مقایسه' : 'افزودن به مقایسه'}
                        className={`btn-icon-soft w-9 h-9 rounded-xl border shrink-0 ${
                          isCompared
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                        }`}
                      >
                        {isCompared ? <Check className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenDetail(camp)}
                      title="مشاهده جزئیات و چت باکس"
                      aria-label="جزئیات باکس"
                      className="btn-icon-soft w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </motion.section>
  );
}
