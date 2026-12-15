import { useState } from 'react';
import { motion } from 'framer-motion';
import { Package, Users, CheckCircle2, Clock, Flame, Eye, Trash2, Building2, Heart, Star, Truck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatPrice, isAdminUser, getCampaignStatusMeta } from '../utils/helpers';
import CountdownTimer from './CountdownTimer';

export default function CampaignCard({ campaign, onParticipate, onOpenDetail, onDelete, onToggleBookmark }) {
  const { user } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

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

  const imageSrc = !imgFailed ? (campaign.image_url || campaign.product_image_link) : null;

  const getCtaLabel = () => {
    if (isOpen) return 'رزرو سهم در این باکس';
    if (status === 'completed') return 'ظرفیت تکمیل شد';
    if (status === 'ready_for_pickup') return 'خریداری‌شده و آماده تحویل';
    if (status === 'delivered') return 'تحویل و تسویه‌شده';
    if (isExpired) return 'مهلت به پایان رسید';
    return 'غیرفعال';
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.25 }}
      className="group flex flex-col justify-between rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-indigo-500/10 transition-all"
    >
      <div>
        <div
          onClick={() => onOpenDetail(campaign)}
          className="relative h-44 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-slate-800 dark:to-slate-800/60 overflow-hidden cursor-pointer"
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={campaign.product_name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-indigo-300 dark:text-slate-600">
              <Package className="w-16 h-16" />
            </div>
          )}

          {/* بج وضعیت */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            {isAlmostFull ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/95 text-white backdrop-blur-md shadow-sm animate-pulse">
                <Flame className="w-3.5 h-3.5" />
                در حال تکمیل!
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md shadow-sm ${statusMeta.badgeClass}`}>
                {status === 'ready_for_pickup' ? (
                  <Truck className="w-3.5 h-3.5" />
                ) : status === 'delivered' || status === 'completed' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : isExpired ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                {statusMeta.label}
              </span>
            )}
          </div>

          {/* دکمه نشان‌کردن و حذف */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            {onToggleBookmark && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(campaign);
                }}
                title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'افزودن به نشان‌شده‌ها'}
                className={`p-2 rounded-full backdrop-blur-md shadow-sm transition-transform hover:scale-110 active:scale-95 cursor-pointer ${
                  campaign.is_bookmarked
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/85 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-4 h-4 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(campaign);
                }}
                title="حذف کمپین (با بازگشت وجه مشارکت‌کنندگان)"
                className="p-2 rounded-full bg-rose-500/90 hover:bg-rose-600 text-white backdrop-blur-md shadow-sm transition-transform hover:scale-105 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3
              onClick={() => onOpenDetail(campaign)}
              className="font-extrabold text-base text-slate-900 dark:text-white line-clamp-1 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {campaign.product_name}
            </h3>
            <span className="shrink-0 text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {campaign.total_capacity.toLocaleString('fa-IR')} تایی
            </span>
          </div>

          {/* سرگروه، امتیاز اعتماد و خوابگاه */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3">
            <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              {campaign.leader_name}
            </span>
            {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
              <span
                title={`میانگین امتیاز اعتماد از ${campaign.leader_rating_count} نظر`}
                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 font-extrabold text-[11px]"
              >
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
                <span className="font-medium opacity-75">({Number(campaign.leader_rating_count || 0).toLocaleString('fa-IR')})</span>
              </span>
            )}
            {campaign.leader_dorm && (
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-violet-500" />
                {campaign.leader_dorm}
              </span>
            )}
          </div>

          {/* شمارش معکوس مهلت */}
          {campaign.deadline && (status === 'open' || isExpired) && (
            <div className="mb-3">
              <CountdownTimer deadline={campaign.deadline} status={status} compact />
            </div>
          )}

          {/* قیمت‌ها */}
          <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 mb-4">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">قیمت هر سهم</p>
              <p className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                {formatPrice(campaign.unit_price)} <span className="text-[10px] font-medium">تومان</span>
              </p>
            </div>
            <div className="border-r border-slate-200 dark:border-slate-700 pr-2.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">قیمت کل باکس</p>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {formatPrice(campaign.gross_price)} <span className="text-[10px] font-medium">تومان</span>
              </p>
            </div>
          </div>

          {/* نوار پیشرفت متحرک */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {isExpired
                  ? 'مهلت تکمیل به پایان رسید'
                  : !isOpen
                  ? 'ظرفیت کارتن پر شد!'
                  : `${campaign.remaining_capacity.toLocaleString('fa-IR')} سهم باقی‌مانده`}
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {percent.toLocaleString('fa-IR')}٪
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  isExpired
                    ? 'bg-slate-400'
                    : !isOpen
                    ? 'bg-gradient-to-l from-emerald-500 to-teal-400'
                    : isAlmostFull
                    ? 'bg-gradient-to-l from-amber-500 to-orange-500'
                    : 'bg-gradient-to-l from-indigo-600 to-violet-500'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* دکمه‌های پایین کارت */}
      <div className="px-5 pb-5 flex gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(campaign)}
          title="جزئیات و گفتگو"
          className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={!isOpen}
          onClick={() => onParticipate(campaign)}
          className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all ${
            !isOpen
              ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              : 'bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-500/20 active:scale-[0.98] cursor-pointer'
          }`}
        >
          {getCtaLabel()}
        </button>
      </div>
    </motion.div>
  );
}