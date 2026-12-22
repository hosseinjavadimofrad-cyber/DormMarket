import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  ZoomIn,
  Zap,
  MessageSquareText,
  QrCode,
  Scale,
  Check,
  Users,
  Building2,
  Star,
  ExternalLink,
  BadgePercent,
  Heart,
} from 'lucide-react';
import {
  formatPrice,
  getCampaignStatusMeta,
  getSmartCampaignImage,
  getSmartFallbackImage,
  getCategoryMeta,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';
import { StoreLogo } from './BrandLogos';

export default function QuickViewModal({
  campaign,
  isCompared = false,
  onClose,
  onParticipate,
  onOpenFullDetail,
  onOpenQr,
  onOpenLightbox,
  onToggleCompare,
  onToggleBookmark,
}) {
  const primaryImage = getSmartCampaignImage(campaign);
  const smartFallback = getSmartFallbackImage(campaign);
  const [imgFallback, setImgFallback] = useState(0);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!campaign) return null;

  const activeImageSrc = imgFallback === 0 ? primaryImage : smartFallback;
  const catMeta = getCategoryMeta(campaign.category);
  const status = campaign.status === 'active' ? 'open' : campaign.status;
  const statusMeta = getCampaignStatusMeta(status);
  const isOpen = status === 'open' && Number(campaign.remaining_capacity) > 0;
  const reserved = Math.max(0, Number(campaign.total_capacity) - Number(campaign.remaining_capacity));
  const percent =
    campaign.total_capacity > 0
      ? Math.min(100, Math.round((reserved / campaign.total_capacity) * 100))
      : 0;
  const { store, cleanUrl, retailPrice } = parseStoreLinkMeta(campaign.product_link);
  const discountPct = computeDiscountPercent(campaign.unit_price, retailPrice);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden tracking-normal"
      >
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* ستون تصویر با قابلیت زوم تمام‌صفحه */}
          <div
            className={`md:col-span-5 relative min-h-[220px] md:min-h-[340px] bg-gradient-to-br ${catMeta.gradient} overflow-hidden group`}
          >
            <img
              src={activeImageSrc}
              alt={campaign.product_name}
              onError={() => setImgFallback(1)}
              onClick={() =>
                onOpenLightbox?.({
                  src: activeImageSrc,
                  alt: campaign.product_name,
                  caption: `قیمت هر سهم: ${formatPrice(campaign.unit_price)} تومان`,
                })
              }
              className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/15 pointer-events-none" />

            <div className="absolute top-3 right-3">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs ${statusMeta.badgeClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                {statusMeta.label}
              </span>
            </div>

            {discountPct && (
              <div className="absolute bottom-3 right-3">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black shadow-sm tabular-nums">
                  <BadgePercent className="w-3 h-3" />
                  {formatPrice(discountPct)}٪ تخفیف عمده
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                onOpenLightbox?.({
                  src: activeImageSrc,
                  alt: campaign.product_name,
                  caption: `قیمت هر سهم: ${formatPrice(campaign.unit_price)} تومان`,
                })
              }
              title="بزرگ‌نمایی تمام‌صفحه تصویر"
              aria-label="بزرگ‌نمایی تمام‌صفحه تصویر"
              className="btn-icon-soft absolute bottom-3 left-3 px-2.5 py-1.5 rounded-xl bg-slate-950/75 hover:bg-slate-900 text-white text-[11px] font-bold gap-1 backdrop-blur-md border border-white/15"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>زوم عکس</span>
            </button>
          </div>

          {/* ستون اطلاعات سریع و اکشن‌ها */}
          <div className="md:col-span-7 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400">
                    نمای سریع باکس • {catMeta.label}
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug mt-0.5">
                    {campaign.product_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="بستن پیش‌نمایش سریع"
                  className="btn-icon-soft w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* متادیتا سرگروه و خوابگاه */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                  <Users className="w-3.5 h-3.5 text-indigo-500" />
                  سرگروه: {campaign.leader_name}
                </span>
                {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
                  <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
                  </span>
                )}
                {campaign.leader_dorm && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {campaign.leader_dorm}
                  </span>
                )}
              </div>

              {store && cleanUrl && (
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${store.badgeClass}`}
                >
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  <span>مقایسه قیمت در {store.name}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              {campaign.deadline && (status === 'open' || status === 'expired') && (
                <div>
                  <CountdownTimer deadline={campaign.deadline} status={status} compact />
                </div>
              )}

              {/* قیمت و نوار ظرفیت */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-2.5 tabular-nums">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">قیمت هر سهم</span>
                      {retailPrice && discountPct && (
                        <span className="text-[11px] text-slate-400 line-through">
                          {formatPrice(retailPrice)}
                        </span>
                      )}
                    </div>
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      {formatPrice(campaign.unit_price)}{' '}
                      <span className="text-xs font-semibold text-slate-500">تومان</span>
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block">قیمت کل باکس</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {formatPrice(campaign.gross_price)} تومان
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      {isOpen
                        ? `${formatPrice(campaign.remaining_capacity)} از ${formatPrice(campaign.total_capacity)} سهم باقی‌مانده`
                        : statusMeta.label}
                    </span>
                    <span className="font-black text-indigo-600 dark:text-indigo-400">
                      {formatPrice(percent)}٪
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200/70 dark:bg-slate-700 overflow-hidden">
                    <div
                      style={{ width: `${percent}%` }}
                      className="h-full rounded-full bg-gradient-to-l from-indigo-600 to-violet-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* دکمه‌های اقدام سریع */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isOpen}
                  onClick={() => {
                    onClose?.();
                    onParticipate?.(campaign);
                  }}
                  className="btn-brand flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  <span>
                    {isOpen
                      ? Number(campaign.my_participation?.reserved_shares || 0) > 0
                        ? '+ افزایش سهم / رزرو مجدد'
                        : 'رزرو فوری سهم'
                      : statusMeta.label}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onOpenFullDetail?.(campaign);
                  }}
                  className="btn-secondary py-2.5 px-3.5 rounded-xl text-xs"
                >
                  <MessageSquareText className="w-4 h-4 text-indigo-500" />
                  <span>جزئیات و چت</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {onOpenQr && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenQr(campaign);
                    }}
                    className="btn-secondary py-2 px-2 rounded-xl text-[11px]"
                  >
                    <QrCode className="w-3.5 h-3.5 text-indigo-500" />
                    <span>پوستر QR</span>
                  </button>
                )}

                {onToggleCompare && (
                  <button
                    type="button"
                    onClick={() => onToggleCompare(campaign)}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                      isCompared
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'btn-secondary'
                    }`}
                  >
                    {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                    <span>{isCompared ? 'در مقایسه' : 'مقایسه'}</span>
                  </button>
                )}

                {onToggleBookmark && (
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(campaign)}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                      campaign.is_bookmarked
                        ? 'bg-rose-500 text-white border-rose-500'
                        : 'btn-secondary'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
                    <span>{campaign.is_bookmarked ? 'نشان‌شده' : 'نشان‌کردن'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
