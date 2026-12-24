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
  Star,
  ArrowLeft,
  BadgePercent,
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
import CountdownTimer from './CountdownTimer';

const AVATAR_PALETTES = [
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'س';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0][0]}${parts[1][0]}`;
}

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
  const savingPerShare =
    retailPrice && retailPrice > campaign.unit_price ? retailPrice - campaign.unit_price : 0;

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
  const isAlmostFull = isOpen && (percent >= 65 || campaign.remaining_capacity <= 3);
  const isExpired = status === 'expired';
  const statusMeta = getCampaignStatusMeta(status);

  const isLeader = Boolean(user && campaign.leader === user.id);
  const admin = isAdminUser(user);
  const canDelete = (isLeader && status === 'open') || (admin && status !== 'delivered');
  const myShares = Number(campaign.my_participation?.reserved_shares || 0);
  const hasExistingShare = myShares > 0;
  const avatarClass = AVATAR_PALETTES[(campaign.leader || 0) % AVATAR_PALETTES.length];

  const getCtaLabel = () => {
    if (isOpen && hasExistingShare) return '+ افزایش سهم';
    if (isOpen) return 'رزرو سهم';
    if (status === 'completed') return 'تکمیل شده';
    if (status === 'ready_for_pickup') return 'آماده تحویل';
    if (status === 'delivered') return 'تحویل شده';
    if (isExpired) return 'منقضی شده';
    return 'غیرفعال';
  };

  const progressBarClass = isExpired
    ? 'bg-slate-400'
    : !isOpen
    ? 'bg-gradient-to-l from-emerald-500 to-teal-400'
    : isAlmostFull
    ? 'bg-gradient-to-l from-orange-500 via-amber-500 to-yellow-400'
    : 'bg-[linear-gradient(270deg,var(--brand-primary-hex),var(--brand-secondary-hex))]';

  /* =================== نمای لیستی تمیز و هم‌تراز (List View) =================== */
  if (viewMode === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
        className="group relative rounded-[22px] bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-700/50 hover:border-indigo-400/70 dark:hover:border-indigo-500/60 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_30px_-10px_rgba(15,23,42,0.14)] transition-all p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center gap-4 tracking-normal"
      >
        <div
          onClick={() => onOpenDetail(campaign)}
          className={`relative aspect-[16/10] w-full md:w-48 md:shrink-0 rounded-2xl bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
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

          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/65 to-transparent pointer-events-none" />

          <div className="absolute top-2 right-2 flex items-center gap-1">
            {discountPct ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-black shadow-sm tabular-nums">
                <BadgePercent className="w-3 h-3 shrink-0" />
                {formatPrice(discountPct)}٪ صرفه‌جویی
              </span>
            ) : isAlmostFull ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-l from-orange-600 to-amber-500 text-white text-[11px] font-black shadow-sm tabular-nums">
                <Flame className="w-3 h-3 fill-white shrink-0" />
                فقط {formatPrice(campaign.remaining_capacity)} سهم تا تکمیل
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            )}
          </div>

          <div className="absolute bottom-2 right-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/55 backdrop-blur-md text-white text-[10px] font-semibold">
              {categoryMeta.shortLabel}
              {campaign.leader_dorm ? ` • ${campaign.leader_dorm}` : ''}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-6 h-6 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${avatarClass}`}>
                {getInitials(campaign.leader_name)}
              </span>
              <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                {campaign.leader_name || 'سرگروه خوابگاه'}
              </span>
              {campaign.leader_rating_count > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
                </span>
              )}
            </div>
            {campaign.deadline && isOpen && (
              <CountdownTimer deadline={campaign.deadline} status={status} compact />
            )}
          </div>

          <h3
            onClick={() => onOpenDetail(campaign)}
            className="font-extrabold text-base text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer line-clamp-1"
          >
            {campaign.product_name}
          </h3>

          <div className="max-w-md p-2.5 rounded-xl bg-slate-50/95 dark:bg-slate-800/55 border border-slate-200/75 dark:border-slate-700/60 space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {formatPrice(reserved)} از {formatPrice(campaign.total_capacity)} سهم ({percent.toLocaleString('fa-IR')}٪)
              </span>
              <span className={`font-extrabold ${isAlmostFull ? 'text-orange-600 dark:text-orange-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                {isAlmostFull
                  ? `فقط ${formatPrice(campaign.remaining_capacity)} سهم تا تکمیل`
                  : isOpen
                  ? `${formatPrice(campaign.remaining_capacity)} سهم باقی‌مانده`
                  : isExpired
                  ? 'پایان مهلت'
                  : 'تکمیل شد'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-200/90 dark:bg-slate-700/80 ring-1 ring-inset ring-slate-300/40 dark:ring-slate-600/40 overflow-hidden">
              <div style={{ width: `${Math.max(percent, isOpen ? 6 : percent)}%` }} className={`h-full rounded-full ${progressBarClass}`} />
            </div>
          </div>
        </div>

        <div className="md:w-52 shrink-0 pt-3 md:pt-0 md:pr-4 border-t md:border-t-0 md:border-r border-slate-100 dark:border-slate-800 flex sm:flex-row md:flex-col items-center md:items-stretch justify-between gap-3">
          <div className="tabular-nums text-right md:text-left">
            <div className="flex items-center md:justify-end gap-1.5">
              {retailPrice && discountPct && (
                <span className="text-xs text-slate-400 line-through">
                  {formatPrice(retailPrice)}
                </span>
              )}
              <span className="text-[11px] font-semibold text-slate-500">تومان / سهم</span>
            </div>
            <p className="text-xl font-black text-slate-900 dark:text-white leading-tight">
              {formatPrice(campaign.unit_price)}
            </p>
            {savingPerShare > 0 && (
              <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {formatPrice(savingPerShare)} تومان سود هر سهم
              </p>
            )}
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
              <span>{getCtaLabel()}</span>
              {isOpen && <ArrowLeft className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>
        </div>
      </motion.article>
    );
  }

  /* =================== نمای کارتی استودیویی و پرجلوه (Grid View) =================== */
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index * 0.035, 0.24), ease: 'easeOut' }}
      className="group relative h-full flex flex-col rounded-[24px] bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-700/50 hover:border-indigo-400/75 dark:hover:border-indigo-500/65 shadow-[0_2px_6px_rgba(15,23,42,0.04),0_14px_30px_-14px_rgba(15,23,42,0.12)] hover:shadow-[0_18px_40px_-14px_rgba(79,70,229,0.2)] dark:hover:shadow-[0_20px_42px_-14px_rgba(0,0,0,0.65)] hover:-translate-y-1.5 transition-all duration-300 tracking-normal"
    >
      {/* قاب تصویر استودیویی */}
      <div className="relative shrink-0 p-2.5 pb-0">
        <div
          onClick={() => onOpenDetail(campaign)}
          className={`relative aspect-[16/10] w-full rounded-[18px] bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
        >
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={campaign.product_name}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              onError={() => setFallbackLevel((lvl) => lvl + 1)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className={`w-11 h-11 ${categoryMeta.iconColor} opacity-80`} />
            </div>
          )}

          {/* گرادینت نرم پایین تصویر برای خوانایی تگ دسته و خوابگاه */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/70 via-slate-950/25 to-transparent pointer-events-none" />

          {/* گوشه بالا-راست: سیگنال شفاف درصد صرفه‌جویی یا فوریت تکمیل */}
          <div className="absolute top-2.5 right-2.5 flex flex-wrap items-center gap-1.5">
            {discountPct ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-black shadow-md ring-1 ring-white/20 tabular-nums">
                <BadgePercent className="w-3.5 h-3.5 shrink-0" />
                {formatPrice(discountPct)}٪ صرفه‌جویی
              </span>
            ) : isAlmostFull ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-l from-orange-600 to-amber-500 text-white text-[11px] font-black shadow-md tabular-nums">
                <Flame className="w-3 h-3 fill-white shrink-0" />
                فقط {formatPrice(campaign.remaining_capacity)} سهم تا تکمیل
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs ${statusMeta.badgeClass}`}>
                {status === 'open' ? (
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                ) : (
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                )}
                {statusMeta.label}
              </span>
            )}
          </div>

          {/* لبه پایین تصویر: تگ شیشه‌ای مرتب دسته‌بندی و خوابگاه + نشانگر فوریت */}
          <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/15 text-white text-[11px] font-semibold truncate">
              <Building2 className="w-3 h-3 text-slate-200 shrink-0" />
              <span className="truncate">
                {categoryMeta.shortLabel}
                {campaign.leader_dorm ? ` • ${campaign.leader_dorm}` : ''}
              </span>
            </span>

            {isAlmostFull && discountPct && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gradient-to-l from-orange-600 to-amber-500 text-white text-[10px] font-black shadow-sm tabular-nums">
                <Flame className="w-2.5 h-2.5 fill-white shrink-0" />
                فقط {formatPrice(campaign.remaining_capacity)} سهم تا تکمیل
              </span>
            )}
          </div>
        </div>

        {/* گوشه بالا-چپ: دکمه‌های آیکونی شیشه‌ای ظریف */}
        <div className="absolute top-5 left-5 z-20 flex items-center gap-1">
          {onToggleBookmark && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(campaign);
              }}
              title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن'}
              aria-label={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن'}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border shadow-sm transition-all active:scale-90 cursor-pointer ${
                campaign.is_bookmarked
                  ? 'bg-rose-500 border-rose-400 text-white'
                  : 'bg-white/90 dark:bg-slate-900/80 border-white/60 dark:border-slate-700/70 text-slate-600 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-600'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onQuickView) onQuickView(campaign);
              else onOpenDetail(campaign);
            }}
            title="نمای سریع"
            aria-label="نمای سریع"
            className="w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/80 border border-white/60 dark:border-slate-700/70 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-600 dark:text-slate-200 flex items-center justify-center backdrop-blur-md shadow-sm transition-all active:scale-90 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <ShareBoxMenu campaign={campaign} variant="card" onOpenQr={onOpenQr} />
          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(campaign);
              }}
              title="حذف باکس"
              aria-label="حذف باکس"
              className="w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/80 border border-white/60 dark:border-slate-700/70 hover:bg-rose-500 text-rose-600 hover:text-white flex items-center justify-center backdrop-blur-md shadow-sm transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* بدنه منظم و پرکنتراست */}
      <div className="p-4 pt-3.5 flex-1 flex flex-col gap-3">
        {/* عنوان یک‌دست با ارتفاع ثابت */}
        <h3
          onClick={() => onOpenDetail(campaign)}
          className="font-extrabold text-[15px] sm:text-base leading-[1.6] text-slate-900 dark:text-white line-clamp-2 min-h-[3.25rem] cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          {campaign.product_name}
        </h3>

        {/* ردیف سرگروه و تایمر باقی‌مانده */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-6 h-6 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${avatarClass}`}>
              {getInitials(campaign.leader_name)}
            </span>
            <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
              {campaign.leader_name || 'سرگروه خوابگاه'}
            </span>
            {campaign.leader_rating_count > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
              </span>
            )}
          </div>

          {campaign.deadline && isOpen && (
            <div className="shrink-0">
              <CountdownTimer deadline={campaign.deadline} status={status} compact />
            </div>
          )}
        </div>

        {/* کادر ظرفیت زنده با خوانایی بالا و سیگنال فوریت */}
        <div
          className={`p-3 rounded-2xl border space-y-2 tabular-nums ${
            isAlmostFull
              ? 'bg-amber-50/85 dark:bg-amber-950/30 border-amber-200/85 dark:border-amber-800/55'
              : !isOpen && !isExpired
              ? 'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-200/75 dark:border-emerald-800/45'
              : 'bg-slate-50/95 dark:bg-slate-800/55 border-slate-200/75 dark:border-slate-700/55'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {formatPrice(reserved)} از {formatPrice(campaign.total_capacity)} سهم{' '}
              <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                ({percent.toLocaleString('fa-IR')}٪)
              </span>
            </span>
            <span
              className={`font-extrabold inline-flex items-center gap-1 ${
                isExpired
                  ? 'text-slate-500'
                  : !isOpen
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : isAlmostFull
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {isAlmostFull && <Flame className="w-3.5 h-3.5 fill-orange-500/20 shrink-0" />}
              {isExpired
                ? 'منقضی'
                : !isOpen
                ? 'تکمیل شد'
                : isAlmostFull
                ? `فقط ${formatPrice(campaign.remaining_capacity)} سهم تا تکمیل`
                : `${formatPrice(campaign.remaining_capacity)} سهم باقی‌مانده`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-200/95 dark:bg-slate-700/85 ring-1 ring-inset ring-slate-300/45 dark:ring-slate-600/45 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(percent, isOpen ? 8 : percent)}%` }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className={`h-full rounded-full ${progressBarClass} ${isOpen ? 'animate-progress-sheen' : ''}`}
            />
          </div>
        </div>

        {/* فوتر قیمت و اقدام */}
        <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-end justify-between gap-3">
          <div className="min-w-0 tabular-nums space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {retailPrice && discountPct ? (
                <span className="text-[11px] font-semibold text-slate-400 line-through">
                  {formatPrice(retailPrice)}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-slate-400">قیمت هر سهم</span>
              )}
              {savingPerShare > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  {formatPrice(savingPerShare)} ت سود
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-slate-900 dark:text-white leading-none">
                {formatPrice(campaign.unit_price)}
              </span>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                تومان
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(campaign)}
                title={isCompared ? 'حذف از مقایسه' : 'افزودن به مقایسه'}
                aria-label={isCompared ? 'حذف از مقایسه' : 'افزودن به مقایسه'}
                className={`btn-icon-soft h-10 w-9 shrink-0 rounded-xl border ${
                  isCompared
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/70 text-slate-500 dark:text-slate-300 hover:border-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-400'
                }`}
              >
                {isCompared ? <Check className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              disabled={!isOpen}
              onClick={() => onParticipate(campaign)}
              className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap inline-flex items-center gap-1.5 ${
                !isOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : 'btn-brand'
              }`}
            >
              <span>{getCtaLabel()}</span>
              {isOpen && <ArrowLeft className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
