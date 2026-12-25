import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
  DRAWER_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import {
  Scale,
  X,
  Trash2,
  Star,
  Building2,
  ExternalLink,
  Award,
  Info,
  Eye,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import {
  formatPrice,
  getCampaignStatusMeta,
  getSmartCampaignImage,
  getSmartFallbackImage,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';
import { StoreLogo } from './BrandLogos';

export default function CompareDrawer({
  items = [],
  modalOpen = false,
  onOpenModal,
  onCloseModal,
  onRemoveItem,
  onClearAll,
  onParticipate,
  onOpenDetail,
}) {
  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseModal?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, onCloseModal]);

  const enriched = useMemo(() => {
    const mapped = items.map((camp) => {
      const status = camp.status === 'active' ? 'open' : camp.status;
      const isOpen = status === 'open' && Number(camp.remaining_capacity) > 0;
      const reserved = Math.max(0, Number(camp.total_capacity) - Number(camp.remaining_capacity));
      const fillPct =
        camp.total_capacity > 0
          ? Math.min(100, Math.round((reserved / camp.total_capacity) * 100))
          : 0;
      const { store, cleanUrl, retailPrice } = parseStoreLinkMeta(camp.product_link);
      const discountPct = computeDiscountPercent(camp.unit_price, retailPrice) || 0;
      const rating =
        camp.leader_rating_avg !== null && camp.leader_rating_avg !== undefined
          ? Number(camp.leader_rating_avg)
          : null;
      return {
        camp,
        status,
        statusMeta: getCampaignStatusMeta(status),
        isOpen,
        fillPct,
        store,
        cleanUrl,
        retailPrice,
        discountPct,
        rating,
      };
    });

    const minUnitPrice =
      mapped.length >= 2 ? Math.min(...mapped.map((m) => Number(m.camp.unit_price || Infinity))) : null;
    const maxDiscount =
      mapped.length >= 2 ? Math.max(...mapped.map((m) => m.discountPct)) : 0;
    const maxFill =
      mapped.length >= 2 ? Math.max(...mapped.map((m) => m.fillPct)) : 0;
    const rated = mapped.filter((m) => m.rating !== null);
    const maxRating = rated.length >= 2 ? Math.max(...rated.map((m) => m.rating)) : null;

    return { mapped, minUnitPrice, maxDiscount, maxFill, maxRating };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <>
      {/* نوار شناور مقایسه در پایین صفحه (با فاصله ایمن از منوی پایین موبایل) */}
      <AnimatePresence>
        {!modalOpen && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={DRAWER_PANEL_TRANSITION}
            className="fixed bottom-[4.65rem] md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl"
          >
            <div className="rounded-2xl bg-slate-900/95 dark:bg-slate-900/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl shadow-slate-950/35 px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/35 text-indigo-300 flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                  {items.map((camp) => {
                    const thumb = getSmartCampaignImage(camp);
                    return (
                      <div
                        key={`dock-${camp.id}`}
                        className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl bg-white/10 border border-white/15 shrink-0 max-w-[140px]"
                      >
                        <img
                          src={thumb}
                          alt={camp.product_name}
                          onError={(e) => {
                            e.currentTarget.src = getSmartFallbackImage(camp);
                          }}
                          className="w-6 h-6 rounded-lg object-cover shrink-0"
                        />
                        <span className="text-[11px] font-bold truncate">{camp.product_name}</span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem?.(camp.id)}
                          title="حذف از مقایسه"
                          aria-label={`حذف ${camp.product_name} از مقایسه`}
                          className="p-0.5 rounded-md text-slate-300 hover:text-rose-300 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                <span className="text-[11px] font-bold text-slate-300 tabular-nums hidden sm:inline">
                  {formatPrice(items.length)} از ۳
                </span>
                <button
                  type="button"
                  onClick={onClearAll}
                  title="پاک‌سازی لیست مقایسه"
                  aria-label="پاک‌سازی لیست مقایسه"
                  className="btn-icon-soft p-2 rounded-xl bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-rose-200 border border-white/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenModal}
                  className="btn-brand px-4 py-2 rounded-xl text-xs"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>مشاهده مقایسه ({formatPrice(items.length)})</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* مودال جدول مقایسه کنارهم */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MODAL_BACKDROP_TRANSITION}
            onClick={onCloseModal}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={MODAL_PANEL_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              {/* هدر مودال مقایسه */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      مقایسه کنارهم باکس‌های انتخابی ({formatPrice(items.length)} از ۳)
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      بهترین گزینه‌ها در قیمت سهم، تخفیف، درصد تکمیل و امتیاز سرگروه به‌صورت خودکار هایلایت شده‌اند
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll?.();
                      onCloseModal?.();
                    }}
                    className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    پاک‌سازی همه
                  </button>
                  <button
                    type="button"
                    onClick={onCloseModal}
                    aria-label="بستن مقایسه"
                    className="btn-close-modal w-9 h-9 rounded-xl shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* بدنه قابل اسکرول جدول مقایسه‌ای */}
              <div className="overflow-auto p-4 sm:p-5 flex-1">
                {items.length === 1 && (
                  <div className="mb-4 px-4 py-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>برای مقایسه دقیق‌تر و هایلایت بهترین گزینه، ۱ یا ۲ باکس دیگر را نیز از ویترین انتخاب کنید.</span>
                  </div>
                )}

                <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full min-w-[640px] text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800">
                        <th className="p-3.5 text-xs font-bold text-slate-500 dark:text-slate-400 w-40 align-top">
                          معیار مقایسه
                        </th>
                        {enriched.mapped.map(({ camp, statusMeta }) => {
                          const thumb = getSmartCampaignImage(camp);
                          return (
                            <th
                              key={`col-${camp.id}`}
                              className="p-3.5 align-top border-r border-slate-200/70 dark:border-slate-800"
                            >
                              <div className="space-y-2.5">
                                <div className="relative h-28 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                                  <img
                                    src={thumb}
                                    alt={camp.product_name}
                                    onError={(e) => {
                                      e.currentTarget.src = getSmartFallbackImage(camp);
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => onRemoveItem?.(camp.id)}
                                    title="حذف از مقایسه"
                                    className="absolute top-2 left-2 p-1.5 rounded-lg bg-slate-950/70 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                  <span
                                    className={`absolute bottom-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${statusMeta.badgeClass}`}
                                  >
                                    {statusMeta.label}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 min-h-[2.4rem]">
                                  {camp.product_name}
                                </p>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {/* قیمت هر سهم */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          قیمت هر سهم
                        </td>
                        {enriched.mapped.map(({ camp }) => {
                          const isBest =
                            enriched.minUnitPrice !== null &&
                            Number(camp.unit_price) === enriched.minUnitPrice;
                          return (
                            <td
                              key={`unit-${camp.id}`}
                              className={`p-3.5 border-r border-slate-100 dark:border-slate-800 tabular-nums ${
                                isBest ? 'bg-emerald-50/60 dark:bg-emerald-950/25' : ''
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-bold text-slate-900 dark:text-white">
                                  {formatPrice(camp.unit_price)}{' '}
                                  <span className="text-[11px] font-semibold text-slate-500">تومان</span>
                                </span>
                                {isBest && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                                    <CheckCircle2 className="w-3 h-3" />
                                    ارزان‌ترین سهم
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      {/* قیمت کل باکس و تخفیف */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          قیمت کل و تخفیف عمده
                        </td>
                        {enriched.mapped.map(({ camp, discountPct, retailPrice }) => {
                          const isBestDiscount =
                            enriched.maxDiscount > 0 && discountPct === enriched.maxDiscount;
                          return (
                            <td
                              key={`gross-${camp.id}`}
                              className={`p-3.5 border-r border-slate-100 dark:border-slate-800 tabular-nums ${
                                isBestDiscount ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
                              }`}
                            >
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                {formatPrice(camp.gross_price)} تومان
                              </p>
                              {discountPct > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                    {formatPrice(discountPct)}٪ صرفه‌جویی
                                  </span>
                                  {retailPrice && (
                                    <span className="text-[10px] text-slate-400 line-through">
                                      تکی: {formatPrice(retailPrice)}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">قیمت تک‌فروشی ثبت نشده</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {/* درصد تکمیل و ظرفیت */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          درصد تکمیل ظرفیت
                        </td>
                        {enriched.mapped.map(({ camp, fillPct }) => {
                          const isTopFill = enriched.maxFill > 0 && fillPct === enriched.maxFill;
                          return (
                            <td
                              key={`cap-${camp.id}`}
                              className={`p-3.5 border-r border-slate-100 dark:border-slate-800 tabular-nums ${
                                isTopFill ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                  {formatPrice(fillPct)}٪ تکمیل
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {formatPrice(camp.remaining_capacity)} از {formatPrice(camp.total_capacity)} مانده
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  style={{ width: `${fillPct}%` }}
                                  className="h-full rounded-full bg-gradient-to-l from-indigo-600 to-violet-500"
                                />
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      {/* فروشگاه مرجع */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          فروشگاه مرجع قیمت
                        </td>
                        {enriched.mapped.map(({ camp, store, cleanUrl }) => (
                          <td
                            key={`store-${camp.id}`}
                            className="p-3.5 border-r border-slate-100 dark:border-slate-800"
                          >
                            {store && cleanUrl ? (
                              <a
                                href={cleanUrl}
                                target="_blank"
                                rel="noreferrer"
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${store.badgeClass}`}
                              >
                                <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                                <span>{store.name}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-slate-400">لینک مرجع ندارد</span>
                            )}
                          </td>
                        ))}
                      </tr>

                      {/* مهلت زمانی */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          مهلت زمانی باکس
                        </td>
                        {enriched.mapped.map(({ camp, status }) => (
                          <td
                            key={`deadline-${camp.id}`}
                            className="p-3.5 border-r border-slate-100 dark:border-slate-800"
                          >
                            {camp.deadline ? (
                              <CountdownTimer deadline={camp.deadline} status={status} compact />
                            ) : (
                              <span className="text-slate-400">بدون محدودیت زمانی</span>
                            )}
                          </td>
                        ))}
                      </tr>

                      {/* سرگروه و امتیاز اعتماد */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          امتیاز سرگروه و خوابگاه
                        </td>
                        {enriched.mapped.map(({ camp, rating }) => {
                          const isTopRated =
                            enriched.maxRating !== null && rating === enriched.maxRating;
                          return (
                            <td
                              key={`leader-${camp.id}`}
                              className={`p-3.5 border-r border-slate-100 dark:border-slate-800 ${
                                isTopRated ? 'bg-amber-50/60 dark:bg-amber-950/25' : ''
                              }`}
                            >
                              <p className="font-bold text-slate-900 dark:text-white">
                                {camp.leader_name}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
                                {rating !== null ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                    {rating.toLocaleString('fa-IR')} از ۵
                                    {isTopRated && (
                                      <Award className="w-3.5 h-3.5 text-amber-500 mr-0.5" />
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">بدون امتیاز ثبت‌شده</span>
                                )}
                                {camp.leader_dorm && (
                                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                                    <Building2 className="w-3 h-3" />
                                    {camp.leader_dorm}
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      {/* دکمه‌های اقدام */}
                      <tr>
                        <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/30">
                          اقدام سریع
                        </td>
                        {enriched.mapped.map(({ camp, isOpen }) => (
                          <td
                            key={`act-${camp.id}`}
                            className="p-3.5 border-r border-slate-100 dark:border-slate-800"
                          >
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!isOpen}
                                onClick={() => {
                                  onCloseModal?.();
                                  onParticipate?.(camp);
                                }}
                                className="btn-brand flex-1 py-2 px-3 rounded-xl text-xs"
                              >
                                <Zap className="w-3.5 h-3.5 fill-white" />
                                <span>
                                  {isOpen
                                    ? Number(camp.my_participation?.reserved_shares || 0) > 0
                                      ? '+ افزایش سهم'
                                      : 'رزرو سهم'
                                    : 'تکمیل‌شده'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onCloseModal?.();
                                  onOpenDetail?.(camp);
                                }}
                                title="مشاهده جزئیات کامل"
                                className="btn-secondary p-2 rounded-xl"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
