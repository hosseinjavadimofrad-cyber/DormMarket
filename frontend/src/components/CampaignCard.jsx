import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Package,
  Users,
  Eye,
  Trash2,
  Building2,
  Heart,
  Star,
  ExternalLink,
  Flame,
  Sparkles,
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
import CountdownTimer from './CountdownTimer';
import { StoreLogo } from './BrandLogos';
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
  const { store, cleanUrl, retailPrice } = parseStoreLinkMeta(campaign.product_link);
  const discountPct = computeDiscountPercent(campaign.unit_price, retailPrice);

  // 0: smart primary image (custom upload or keyword match), 1: smart keyword/category fallback, 2: icon placeholder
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
    if (isOpen && hasExistingShare) return '+ افزایش سهم / رزرو مجدد';
    if (isOpen) return 'رزرو سهم';
    if (status === 'completed') return 'تکمیل ظرفیت';
    if (status === 'ready_for_pickup') return 'آماده تحویل';
    if (status === 'delivered') return 'تحویل و تسویه‌شده';
    if (isExpired) return 'مهلت پایان یافت';
    return 'غیرفعال';
  };

  const topAccentClass = isExpired
    ? 'from-slate-400 to-slate-500'
    : !isOpen
    ? 'from-emerald-500 to-teal-500'
    : isAlmostFull
    ? 'from-rose-500 via-orange-500 to-amber-400'
    : 'from-indigo-600 via-violet-500 to-indigo-500';

  /* =================== نمای لیستی فشرده (List View) =================== */
  if (viewMode === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: Math.min(index * 0.035, 0.22) }}
        className="group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 transition-all p-4 flex flex-col md:flex-row md:items-center gap-4 tracking-normal"
      >
        <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-l ${topAccentClass}`} />
        {/* تصویر بندانگشتی */}
        <div
          onClick={() => onOpenDetail(campaign)}
          className={`relative w-full md:w-48 h-36 md:h-32 shrink-0 rounded-xl bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
        >
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={campaign.product_name}
              loading="lazy"
              onError={() => setFallbackLevel((lvl) => lvl + 1)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className={`w-9 h-9 ${categoryMeta.iconColor}`} />
            </div>
          )}

          <div className="absolute top-2 right-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-2xs ${
                isAlmostFull
                  ? 'bg-gradient-to-l from-amber-500 to-orange-500 text-white'
                  : statusMeta.badgeClass
              }`}
            >
              {isAlmostFull ? (
                <Flame className="w-2.5 h-2.5 fill-white animate-pulse" />
              ) : (
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
              )}
              {isAlmostFull ? 'داغ' : statusMeta.label}
            </span>
          </div>

          {discountPct && (
            <div className="absolute bottom-2 right-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black tabular-nums">
                {formatPrice(discountPct)}٪ تخفیف
              </span>
            </div>
          )}
        </div>

        {/* اطلاعات میانی */}
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                onClick={() => onOpenDetail(campaign)}
                className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer truncate"
              >
                {campaign.product_name}
              </h3>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                  <Users className="w-3.5 h-3.5 text-indigo-500" />
                  {campaign.leader_name}
                </span>
                {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
                  <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-extrabold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
                  </span>
                )}
                {campaign.leader_dorm && (
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {campaign.leader_dorm}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {store && cleanUrl && (
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${store.badgeClass}`}
                >
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  <span>{store.name}</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
              )}
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                {formatPrice(campaign.total_capacity)} تایی
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[160px]">
              <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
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
                      : 'bg-gradient-to-l from-indigo-600 to-violet-500'
                  }`}
                />
              </div>
            </div>

            {campaign.deadline && (status === 'open' || isExpired) && (
              <CountdownTimer deadline={campaign.deadline} status={status} compact />
            )}
          </div>
        </div>

        {/* ستون قیمت و دکمه‌های عملیات در نمای لیستی */}
        <div className="md:w-56 shrink-0 pt-3 md:pt-0 md:pr-4 border-t md:border-t-0 md:border-r border-slate-100 dark:border-slate-800 flex sm:flex-row md:flex-col items-center md:items-stretch justify-between gap-3">
          <div className="tabular-nums text-right md:text-left">
            <div className="flex items-center md:justify-end gap-1.5">
              <span className="text-[11px] text-slate-400">هر سهم:</span>
              {retailPrice && discountPct && (
                <span className="text-[11px] text-slate-400 line-through">
                  {formatPrice(retailPrice)}
                </span>
              )}
            </div>
            <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              {formatPrice(campaign.unit_price)}{' '}
              <span className="text-xs font-semibold text-slate-500">تومان</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(campaign)}
                title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن باکس'}
                className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  campaign.is_bookmarked
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-4 h-4 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
              </button>
            )}

            <ShareBoxMenu campaign={campaign} variant="list" onOpenQr={onOpenQr} />

            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(campaign)}
                title={isCompared ? 'حذف از مقایسه کنارهم' : 'افزودن به مقایسه کنارهم'}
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

            <button
              type="button"
              onClick={() => (onQuickView ? onQuickView(campaign) : onOpenDetail(campaign))}
              title="نمای سریع و زوم تصویر"
              aria-label="نمای سریع باکس"
              className="btn-icon-soft h-10 w-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!isOpen}
              onClick={() => onParticipate(campaign)}
              className={`flex-1 px-4 h-10 rounded-xl text-sm font-bold whitespace-nowrap ${
                !isOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 font-bold cursor-not-allowed'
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

  /* =================== نمای کارتی استاندارد (Grid View) =================== */
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.045, 0.28), ease: 'easeOut' }}
      className="group relative h-full flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 shadow-sm hover:shadow-2xl hover:shadow-indigo-500/12 dark:hover:shadow-black/45 transition-all tracking-normal"
    >
      {/* نوار رنگی ظریف بالای کارت (Top Accent Bar) */}
      <div className={`h-1.5 w-full rounded-t-2xl bg-gradient-to-l ${topAccentClass} shrink-0`} />

      {/* بخش تصویر با نسبت استاندارد 16/10 و منوی اشتراک آزاد از بریدگی */}
      <div className="relative shrink-0">
        <div
          onClick={() => onOpenDetail(campaign)}
          className={`relative aspect-[16/10] w-full bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
        >
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={campaign.product_name}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500"
              onError={() => setFallbackLevel((lvl) => lvl + 1)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2">
              <Package className={`w-12 h-12 ${categoryMeta.iconColor} opacity-80`} />
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {categoryMeta.label}
              </span>
            </div>
          )}

          {/* گرادینت ظریف پایین تصویر */}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent pointer-events-none" />

          {/* بج وضعیت در بالا-راست */}
          <div className="absolute top-3 right-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold backdrop-blur-md shadow-sm ${
                isAlmostFull
                  ? 'bg-gradient-to-l from-rose-500 to-orange-500 text-white border border-amber-300/60'
                  : statusMeta.badgeClass
              }`}
            >
              {isAlmostFull ? (
                <Flame className="w-3.5 h-3.5 fill-white animate-pulse" />
              ) : (
                <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
              )}
              {isAlmostFull ? 'داغ • در حال تکمیل' : statusMeta.label}
            </span>
          </div>

          {/* بج تخفیف عمده در پایین-راست تصویر */}
          {discountPct && (
            <div className="absolute bottom-2.5 right-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-l from-emerald-600 to-teal-500 text-white text-xs font-black shadow-md tabular-nums">
                <Sparkles className="w-3.5 h-3.5" />
                {formatPrice(discountPct)}٪ تخفیف عمده
              </span>
            </div>
          )}
        </div>

        {/* دکمه‌های بوکمارک، اشتراک‌گذاری و حذف در بالا-چپ (بیرون از overflow-hidden برای باز شدن کامل منوی اشتراک) */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          {onToggleBookmark && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.85 }}
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(campaign);
              }}
              title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن باکس'}
              className={`p-2 rounded-full backdrop-blur-md shadow-xs border transition-colors cursor-pointer ${
                campaign.is_bookmarked
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white/90 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300 border-white/60 dark:border-slate-700/80 hover:text-rose-500'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
            </motion.button>
          )}

          <ShareBoxMenu campaign={campaign} variant="card" onOpenQr={onOpenQr} />

          {canDelete && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.88 }}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(campaign);
              }}
              title="حذف کمپین"
              className="p-2 rounded-full bg-white/90 dark:bg-slate-900/85 hover:bg-rose-500 text-rose-600 hover:text-white border border-white/60 dark:border-slate-700/80 backdrop-blur-md shadow-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </div>
      </div>

      {/* بدنه کارت با هم‌ترازی دقیق */}
      <div className="p-5 flex-1 flex flex-col">
        {/* عنوان و تعداد */}
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <h3
            onClick={() => onOpenDetail(campaign)}
            className="font-extrabold text-base sm:text-[17px] leading-snug text-slate-900 dark:text-white line-clamp-2 min-h-[2.8rem] cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            {campaign.product_name}
          </h3>
          <span className="shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 tabular-nums">
            {formatPrice(campaign.total_capacity)} تایی
          </span>
        </div>

        {/* متادیتا: سرگروه، امتیاز و خوابگاه */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-3">
          <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
            <Users className="w-3.5 h-3.5 text-indigo-500" />
            {campaign.leader_name}
          </span>

          {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
            <span
              title={`امتیاز اعتماد از ${campaign.leader_rating_count} نظر`}
              className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-extrabold tabular-nums"
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
            </span>
          )}

          {campaign.leader_dorm && (
            <span className="inline-flex items-center gap-1 truncate max-w-[160px] font-medium">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{campaign.leader_dorm}</span>
            </span>
          )}
        </div>

        {/* بج رسمی فروشگاه مرجع + مقایسه قیمت */}
        {store && cleanUrl && (
          <div className="mb-3">
            <a
              href={cleanUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-opacity hover:opacity-85 ${store.badgeClass}`}
            >
              <StoreLogo storeId={store.id} className="w-4 h-4 shrink-0 rounded" />
              <span>مرجع قیمت: {store.name}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </a>
          </div>
        )}

        {/* تایمر شمارش معکوس */}
        {campaign.deadline && (status === 'open' || isExpired) && (
          <div className="mb-3">
            <CountdownTimer deadline={campaign.deadline} status={status} compact />
          </div>
        )}

        {/* بلوک پایین هم‌تراز: قیمت، نوار پیشرفت و دکمه اکشن */}
        <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
          <div className="flex items-end justify-between gap-2 tabular-nums">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">قیمت هر سهم</p>
                {retailPrice && discountPct && (
                  <span className="text-xs font-semibold text-slate-400 line-through">
                    {formatPrice(retailPrice)}
                  </span>
                )}
              </div>
              <p className="text-xl font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                {formatPrice(campaign.unit_price)}{' '}
                <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">تومان</span>
              </p>
            </div>
            <div className="text-left">
              <p className="text-xs text-slate-400 font-semibold">کل باکس</p>
              <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
                {formatPrice(campaign.gross_price)} ت
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
              <span className="font-bold text-slate-600 dark:text-slate-300">
                {isExpired
                  ? 'مهلت تکمیل به پایان رسید'
                  : !isOpen
                  ? 'ظرفیت تکمیل شد'
                  : `${formatPrice(campaign.remaining_capacity)} سهم باقی‌مانده`}
              </span>
              <span
                className={`font-black ${
                  isAlmostFull
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {formatPrice(percent)}٪
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  isExpired
                    ? 'bg-slate-400'
                    : !isOpen
                    ? 'bg-gradient-to-l from-emerald-500 to-teal-400'
                    : isAlmostFull
                    ? 'bg-gradient-to-l from-orange-500 via-amber-500 to-yellow-400'
                    : 'bg-gradient-to-l from-indigo-600 to-violet-500'
                }`}
              />
            </div>

            {hasExistingShare && isOpen && (
              <p className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 mt-1.5 tabular-nums">
                شما تا الان {formatPrice(myShares)} سهم در این باکس دارید
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => (onQuickView ? onQuickView(campaign) : onOpenDetail(campaign))}
              title="نمای سریع باکس و زوم عکس"
              aria-label="نمای سریع باکس"
              className="btn-icon-soft h-10 w-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-600 dark:text-slate-300"
            >
              <Eye className="w-4 h-4" />
            </motion.button>

            {onToggleCompare && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onToggleCompare(campaign)}
                title={isCompared ? 'حذف از مقایسه کنارهم' : 'افزودن به مقایسه کنارهم'}
                aria-label={isCompared ? 'حذف از مقایسه' : 'افزودن به مقایسه'}
                className={`btn-icon-soft h-10 px-3 shrink-0 rounded-xl border text-xs font-bold gap-1 ${
                  isCompared
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400'
                }`}
              >
                {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                <span>{isCompared ? 'مقایسه ✓' : 'مقایسه'}</span>
              </motion.button>
            )}

            <button
              type="button"
              disabled={!isOpen}
              onClick={() => onParticipate(campaign)}
              className={`flex-1 h-10 rounded-xl text-sm font-extrabold ${
                !isOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 font-bold cursor-not-allowed'
                  : isAlmostFull
                  ? 'btn-brand !bg-none bg-gradient-to-l from-orange-500 via-amber-500 to-rose-500'
                  : 'btn-brand'
              }`}
            >
              {getCtaLabel()}
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
