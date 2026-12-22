import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Package,
  Eye,
  Trash2,
  Building2,
  Heart,
  Flame,
  Scale,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  isAdminUser,
  getCampaignStatusMeta,
  getSmartCampaignImage,
  getSmartFallbackImage,
  getCategoryMeta,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';
import ShareBoxMenu from './ShareBoxMenu';

export default function CampaignCard({
  campaign,
  index = 0,
  viewMode = 'grid',
  isCompared = false,
  onToggleCompare,
  onParticipate,
  onOpenDetail,
  onQuickView,
  onOpenQr,
  onDelete,
  onToggleBookmark,
}) {
  const { user } = useAuth();
  const primaryImage = getSmartCampaignImage(campaign);
  const smartFallbackImage = getSmartFallbackImage(campaign);
  const categoryMeta = getCategoryMeta(campaign.category);
  const { retailPrice } = parseStoreLinkMeta(campaign.product_link);
  const discountPct = computeDiscountPercent(campaign.unit_price, retailPrice);

  const [fallbackLevel, setFallbackLevel] = useState(0);
  const activeImageSrc =
    fallbackLevel === 0
      ? primaryImage
      : fallbackLevel === 1
      ? smartFallbackImage
      : null;

  const reserved = Math.max(0, campaign.total_capacity - campaign.remaining_capacity);
  const percent =
    campaign.total_capacity > 0
      ? Math.min(100, Math.round((reserved / campaign.total_capacity) * 100))
      : 0;

  const status = campaign.status === 'active' ? 'open' : campaign.status;
  const isOpen = status === 'open' && campaign.remaining_capacity > 0;
  const isAlmostFull = isOpen && percent >= 70;
  const isExpired = status === 'expired';
  const statusMeta = getCampaignStatusMeta(status);

  const isLeader = Boolean(user && campaign.leader === user.id);
  const admin = isAdminUser(user);
  const canDelete = (isLeader && status === 'open') || (admin && status !== 'delivered');
  const myShares = Number(campaign.my_participation?.reserved_shares || 0);
  const hasExistingShare = myShares > 0;

  const getCtaLabel = () => {
    if (isOpen && hasExistingShare) return '+ افزایش سهم';
    if (isOpen) return 'رزرو سهم';
    if (status === 'completed') return 'تکمیل شده';
    if (status === 'ready_for_pickup') return 'آماده تحویل';
    if (status === 'delivered') return 'تحویل شده';
    if (isExpired) return 'منقضی شده';
    return 'غیرفعال';
  };

  /* =================== نمای لیستی تمیز و هم‌تراز (List View) =================== */
  if (viewMode === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
        className="group relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 shadow-xs hover:shadow-lg transition-all p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center gap-4 tracking-normal"
      >
        <div
          onClick={() => onOpenDetail(campaign)}
          className={`relative aspect-[16/10] w-full md:w-44 md:shrink-0 rounded-xl bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
        >
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={campaign.product_name}
              loading="lazy"
              onError={() => setFallbackLevel((lvl) => lvl + 1)}
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className={`w-9 h-9 ${categoryMeta.iconColor}`} />
            </div>
          )}

          <div className="absolute top-2 right-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs ${
                isAlmostFull
                  ? 'bg-orange-500 text-white'
                  : statusMeta.badgeClass
              }`}
            >
              {isAlmostFull && <Flame className="w-3 h-3 fill-white" />}
              {isAlmostFull ? 'نزدیک تکمیل' : statusMeta.label}
            </span>
          </div>

          {discountPct && (
            <div className="absolute bottom-2 right-2">
              <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black tabular-nums shadow-xs">
                {formatPrice(discountPct)}٪ تخفیف
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
              {categoryMeta.shortLabel}
            </span>
            {campaign.leader_dorm && (
              <>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="inline-flex items-center gap-1 truncate">
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{campaign.leader_dorm}</span>
                </span>
              </>
            )}
          </div>

          <h3
            onClick={() => onOpenDetail(campaign)}
            className="font-extrabold text-base text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer line-clamp-1"
          >
            {campaign.product_name}
          </h3>

          <div className="max-w-md space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {isOpen
                  ? `${formatPrice(campaign.remaining_capacity)} سهم باقی‌مانده`
                  : isExpired
                  ? 'مهلت پایان یافت'
                  : 'ظرفیت تکمیل شد'}
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {formatPrice(percent)}٪
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${percent}%` }}
                className={`h-full rounded-full ${
                  isExpired
                    ? 'bg-slate-400'
                    : !isOpen
                    ? 'bg-emerald-500'
                    : isAlmostFull
                    ? 'bg-gradient-to-l from-orange-500 to-amber-400'
                    : 'bg-indigo-600'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="md:w-52 shrink-0 pt-3 md:pt-0 md:pr-4 border-t md:border-t-0 md:border-r border-slate-100 dark:border-slate-800 flex sm:flex-row md:flex-col items-center md:items-stretch justify-between gap-3">
          <div className="tabular-nums text-right md:text-left">
            <div className="flex items-center md:justify-end gap-1.5">
              <span className="text-[11px] text-slate-400">قیمت هر سهم</span>
              {retailPrice && discountPct && (
                <span className="text-[11px] text-slate-400 line-through">
                  {formatPrice(retailPrice)}
                </span>
              )}
            </div>
            <p className="text-lg font-black text-slate-900 dark:text-white leading-tight">
              {formatPrice(campaign.unit_price)}{' '}
              <span className="text-xs font-semibold text-slate-500">تومان</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(campaign)}
                title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن'}
                className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  campaign.is_bookmarked
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-4 h-4 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
              </button>
            )}
            <ShareBoxMenu campaign={campaign} variant="list" onOpenQr={onOpenQr} />
            <button
              type="button"
              disabled={!isOpen}
              onClick={() => onParticipate(campaign)}
              className={`flex-1 px-4 h-10 rounded-xl text-sm font-bold whitespace-nowrap ${
                !isOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'btn-brand'
              }`}
            >
              {getCtaLabel()}
            </button>
          </div>
        </div>
      </motion.article>
    );
  }

  /* =================== نمای کارتی مینیمال و لوکس (Grid View) =================== */
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.04, 0.24), ease: 'easeOut' }}
      className="group relative h-full flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 shadow-xs hover:shadow-xl hover:shadow-indigo-500/10 dark:hover:shadow-black/40 transition-all tracking-normal"
    >
      {/* بخش تصویر: تمیز، با حداکثر ۲ بج گوشه‌ای */}
      <div className="relative shrink-0">
        <div
          onClick={() => onOpenDetail(campaign)}
          className={`relative aspect-[16/10] w-full rounded-t-2xl bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
        >
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={campaign.product_name}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
              onError={() => setFallbackLevel((lvl) => lvl + 1)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className={`w-11 h-11 ${categoryMeta.iconColor} opacity-80`} />
            </div>
          )}

          {/* بج ۱: وضعیت باکس (بالا-راست) */}
          <div className="absolute top-3 right-3">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs ${
                isAlmostFull
                  ? 'bg-orange-500/95 text-white'
                  : statusMeta.badgeClass
              }`}
            >
              {isAlmostFull && <Flame className="w-3 h-3 fill-white" />}
              {isAlmostFull ? 'نزدیک تکمیل' : statusMeta.label}
            </span>
          </div>

          {/* بج ۲: تخفیف عمده (پایین-راست، فقط در صورت وجود) */}
          {discountPct && (
            <div className="absolute bottom-2.5 right-3">
              <span className="inline-flex px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-black shadow-sm tabular-nums backdrop-blur-sm">
                {formatPrice(discountPct)}٪ تخفیف
              </span>
            </div>
          )}
        </div>

        {/* دکمه‌های آیکونی ظریف (بالا-چپ، بیرون از overflow-hidden برای منوی اشتراک) */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1">
          {onToggleBookmark && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(campaign);
              }}
              title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن'}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-xs transition-colors cursor-pointer ${
                campaign.is_bookmarked
                  ? 'bg-rose-500 text-white'
                  : 'bg-white/90 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300 hover:text-rose-500'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
            </button>
          )}
          <ShareBoxMenu campaign={campaign} variant="card" onOpenQr={onOpenQr} />
          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(campaign);
              }}
              title="حذف باکس"
              className="w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/85 hover:bg-rose-500 text-rose-600 hover:text-white flex items-center justify-center backdrop-blur-md shadow-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* بدنه تمیز و هم‌ارتفاع */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* خط متادیتای کوتاه: دسته و خوابگاه */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
            {categoryMeta.shortLabel}
          </span>
          {campaign.leader_dorm && (
            <span className="inline-flex items-center gap-1 truncate max-w-[160px] font-medium">
              <Building2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
              <span className="truncate">{campaign.leader_dorm}</span>
            </span>
          )}
        </div>

        {/* عنوان یک‌دست */}
        <h3
          onClick={() => onOpenDetail(campaign)}
          className="font-extrabold text-[15px] sm:text-base leading-snug text-slate-900 dark:text-white line-clamp-2 min-h-[2.75rem] cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          {campaign.product_name}
        </h3>

        {/* نوار پیشرفت ظرفیت */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              {isExpired
                ? 'مهلت پایان یافت'
                : !isOpen
                ? 'ظرفیت تکمیل شد'
                : `${formatPrice(campaign.remaining_capacity)} از ${formatPrice(campaign.total_capacity)} سهم مانده`}
            </span>
            <span className={`font-black ${isAlmostFull ? 'text-orange-600 dark:text-orange-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
              {formatPrice(percent)}٪
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className={`h-full rounded-full ${
                isExpired
                  ? 'bg-slate-400'
                  : !isOpen
                  ? 'bg-emerald-500'
                  : isAlmostFull
                  ? 'bg-gradient-to-l from-orange-500 to-amber-400'
                  : 'bg-indigo-600'
              }`}
            />
          </div>
        </div>

        {/* ردیف پایین هم‌تراز: قیمت هر سهم + دکمه اصلی و ابزارهای ظریف */}
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-baseline justify-between gap-2 tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                {formatPrice(campaign.unit_price)}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                تومان / سهم
              </span>
            </div>
            {retailPrice && discountPct && (
              <span className="text-xs font-semibold text-slate-400 line-through">
                {formatPrice(retailPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!isOpen}
              onClick={() => onParticipate(campaign)}
              className={`flex-1 h-10 rounded-xl text-sm font-extrabold ${
                !isOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : 'btn-brand'
              }`}
            >
              {getCtaLabel()}
            </button>

            <button
              type="button"
              onClick={() => (onQuickView ? onQuickView(campaign) : onOpenDetail(campaign))}
              title="نمای سریع"
              aria-label="نمای سریع"
              className="btn-icon-soft h-10 w-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              <Eye className="w-4 h-4" />
            </button>

            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(campaign)}
                title={isCompared ? 'حذف از مقایسه' : 'افزودن به مقایسه'}
                aria-label={isCompared ? 'حذف از مقایسه' : 'افزودن به مقایسه'}
                className={`btn-icon-soft h-10 w-10 shrink-0 rounded-xl border ${
                  isCompared
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400'
                }`}
              >
                {isCompared ? <Check className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
