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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  isAdminUser,
  getCampaignStatusMeta,
  getCategoryDefaultImage,
  getCategoryMeta,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';

export default function CampaignCard({ campaign, onParticipate, onOpenDetail, onDelete, onToggleBookmark }) {
  const { user } = useAuth();
  const customImage = campaign.image_url || campaign.product_image_link;
  const defaultCategoryImage = getCategoryDefaultImage(campaign.category);
  const categoryMeta = getCategoryMeta(campaign.category);

  // 0: custom image (if exists), 1: local category image, 2: gradient placeholder fallback
  const [fallbackLevel, setFallbackLevel] = useState(customImage ? 0 : 1);

  const activeImageSrc =
    fallbackLevel === 0 && customImage
      ? customImage
      : fallbackLevel <= 1
      ? defaultCategoryImage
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

  const getCtaLabel = () => {
    if (isOpen) return 'رزرو سهم';
    if (status === 'completed') return 'تکمیل ظرفیت';
    if (status === 'ready_for_pickup') return 'آماده تحویل';
    if (status === 'delivered') return 'تحویل و تسویه‌شده';
    if (isExpired) return 'مهلت پایان یافت';
    return 'غیرفعال';
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="group h-full flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/80 overflow-hidden shadow-xs hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-black/30 transition-all tracking-normal"
    >
      {/* بخش تصویر تمیز با نسبت استاندارد 16/10 */}
      <div
        onClick={() => onOpenDetail(campaign)}
        className={`relative aspect-[16/10] w-full shrink-0 bg-gradient-to-br ${categoryMeta.gradient} overflow-hidden cursor-pointer`}
      >
        {activeImageSrc ? (
          <img
            src={activeImageSrc}
            alt={campaign.product_name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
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

        {/* یک بج وضعیت ملایم در بالا-راست */}
        <div className="absolute top-3 right-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs ${
              isAlmostFull
                ? 'bg-white/92 dark:bg-slate-900/90 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80'
                : statusMeta.badgeClass
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAlmostFull ? 'bg-amber-500 animate-pulse' : statusMeta.dotClass
              }`}
            />
            {isAlmostFull ? 'در حال تکمیل' : statusMeta.label}
          </span>
        </div>

        {/* دکمه بوکمارک و حذف */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {onToggleBookmark && (
            <motion.button
              type="button"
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

          {canDelete && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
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
        {/* عنوان و دسته‌بندی */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3
            onClick={() => onOpenDetail(campaign)}
            className="font-extrabold text-[15px] leading-snug text-slate-900 dark:text-white line-clamp-2 min-h-[2.6rem] cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            {campaign.product_name}
          </h3>
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
            {formatPrice(campaign.total_capacity)} تایی
          </span>
        </div>

        {/* متادیتا: سرگروه، امتیاز و خوابگاه */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-3">
          <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            {campaign.leader_name}
          </span>

          {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
            <span
              title={`امتیاز اعتماد از ${campaign.leader_rating_count} نظر`}
              className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold tabular-nums"
            >
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
            </span>
          )}

          {campaign.leader_dorm && (
            <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{campaign.leader_dorm}</span>
            </span>
          )}
        </div>

        {/* تایمر شمارش معکوس (در صورت وجود) */}
        {campaign.deadline && (status === 'open' || isExpired) && (
          <div className="mb-3">
            <CountdownTimer deadline={campaign.deadline} status={status} compact />
          </div>
        )}

        {/* بلوک پایین هم‌تراز: قیمت، نوار پیشرفت و دکمه اکشن */}
        <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
          {/* قیمت هر سهم به‌صورت برجسته */}
          <div className="flex items-end justify-between gap-2 tabular-nums">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">قیمت هر سهم</p>
              <p className="text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                {formatPrice(campaign.unit_price)}{' '}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">تومان</span>
              </p>
            </div>
            <div className="text-left">
              <p className="text-[10px] text-slate-400">کل باکس</p>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {formatPrice(campaign.gross_price)} ت
              </p>
            </div>
          </div>

          {/* نوار پیشرفت ظریف */}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1.5 tabular-nums">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {isExpired
                  ? 'مهلت تکمیل به پایان رسید'
                  : !isOpen
                  ? 'ظرفیت تکمیل شد'
                  : `${formatPrice(campaign.remaining_capacity)} سهم باقی‌مانده`}
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {formatPrice(percent)}٪
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  isExpired
                    ? 'bg-slate-400'
                    : !isOpen
                    ? 'bg-emerald-500'
                    : isAlmostFull
                    ? 'bg-amber-500'
                    : 'bg-indigo-600 dark:bg-indigo-500'
                }`}
              />
            </div>
          </div>

          {/* دکمه‌های پایین کارت */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onOpenDetail(campaign)}
              title="جزئیات و گفتگو"
              className="h-10 w-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!isOpen}
              onClick={() => onParticipate(campaign)}
              className={`flex-1 h-10 rounded-xl font-bold text-sm transition-colors ${
                !isOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white shadow-xs active:scale-[0.98] cursor-pointer'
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