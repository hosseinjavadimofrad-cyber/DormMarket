import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import {
  X,
  Users,
  Send,
  Lock,
  Building2,
  Phone,
  ExternalLink,
  Heart,
  Star,
  Truck,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  BadgeCheck,
  ZoomIn,
  KeyRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  extractDrfErrors,
  getCampaignStatusMeta,
  getSmartCampaignImage,
  getSmartFallbackImage,
  getCategoryMeta,
  isAdminUser,
  formatPersianDateTime,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';
import RatingModal from './RatingModal';
import ConfirmActionModal from './admin/ConfirmActionModal';
import { StoreLogo } from './BrandLogos';
import ShareBoxMenu from './ShareBoxMenu';

const ESCROW_STEPS = [
  { id: 'open', label: 'عضوگیری' },
  { id: 'completed', label: 'تکمیل' },
  { id: 'ready_for_pickup', label: 'آماده تحویل' },
  { id: 'delivered', label: 'تسویه‌شده' },
];

export default function CampaignDetailModal({
  campaign,
  onClose,
  onParticipate,
  onToggleBookmark,
  onOpenQr,
  onOpenLightbox,
  onRefresh,
}) {
  const { user, fetchProfile } = useAuth();
  const [tab, setTab] = useState('details'); // details | members | chat | reviews
  const [comments, setComments] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatForbidden, setChatForbidden] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [imgFallbackLevel, setImgFallbackLevel] = useState(0);
  const [pickupCodeInput, setPickupCodeInput] = useState('');
  const [verifyingPickup, setVerifyingPickup] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose, {
    listenEscape: !showRatingModal && !confirmState,
  });

  const handleVerifyPickupCode = async (e) => {
    e.preventDefault();
    const digits = pickupCodeInput.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '').slice(0, 6);
    if (digits.length !== 6) {
      toast.error('کد تحویل باید دقیقاً شامل ۶ رقم باشد.');
      return;
    }
    setVerifyingPickup(true);
    try {
      const res = await api.post(`/campaigns/${campaign.id}/verify-pickup/`, { pickup_code: digits });
      toast.success(res.data?.detail || 'تحویل سهم با موفقیت تایید شد.');
      setPickupCodeInput('');
      onRefresh?.();
    } catch (err) {
      toast.error(extractDrfErrors(err, 'کد تحویل واردشده معتبر نیست.').message);
    } finally {
      setVerifyingPickup(false);
    }
  };

  const primaryImg = getSmartCampaignImage(campaign);
  const smartFallbackImg = getSmartFallbackImage(campaign);
  const catMeta = getCategoryMeta(campaign.category);
  const { store, cleanUrl, retailPrice } = parseStoreLinkMeta(campaign.product_link);
  const discountPct = computeDiscountPercent(campaign.unit_price, retailPrice);

  const status = campaign.status === 'active' ? 'open' : campaign.status;
  const statusMeta = getCampaignStatusMeta(status);
  const isLeader = Boolean(user && campaign.leader === user.id);
  const admin = isAdminUser(user);
  const myPart = campaign.my_participation;
  const isMemberOrAdmin = Boolean(isLeader || admin || myPart);
  const [chatChannel, setChatChannel] = useState(isMemberOrAdmin ? 'DELIVERY_COORD' : 'PUBLIC_QA');
  const currentStepIdx = ESCROW_STEPS.findIndex((s) => s.id === status);
  const reserved = Math.max(0, campaign.total_capacity - campaign.remaining_capacity);
  const fillPercent =
    campaign.total_capacity > 0
      ? Math.min(100, Math.round((reserved / campaign.total_capacity) * 100))
      : 0;

  const imageSrc =
    imgFallbackLevel === 0 ? primaryImg : imgFallbackLevel === 1 ? smartFallbackImg : null;

  const fetchComments = useCallback(async () => {
    setChatLoading(true);
    setChatForbidden(false);
    try {
      const res = await api.get(`/campaigns/${campaign.id}/comments/?channel=${chatChannel}`);
      setComments(res.data);
    } catch (err) {
      if (err?.response?.status === 403 || err?.response?.status === 401) {
        setChatForbidden(true);
        setComments([]);
      }
    } finally {
      setChatLoading(false);
    }
  }, [campaign.id, chatChannel]);

  useEffect(() => {
    if (tab === 'chat') {
      Promise.resolve().then(() => fetchComments());
    }
  }, [tab, fetchComments]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    if (!user) {
      toast.error('برای ارسال پیام ابتدا وارد حساب کاربری شوید.');
      return;
    }
    try {
      await api.post(`/campaigns/${campaign.id}/comments/`, {
        text: newComment.trim(),
        channel: chatChannel,
      });
      setNewComment('');
      fetchComments();
    } catch (err) {
      toast.error(extractDrfErrors(err, 'فقط اعضای این باکس مجاز به ارسال پیام هستند.').message);
    }
  };

  const handleMarkReady = () => {
    setConfirmState({
      type: 'mark_ready',
      tone: 'primary',
      title: 'تایید آماده تحویل شدن کالا',
      description: `آیا کالای باکس «${campaign.product_name}» خریداری شده و آماده تحویل در خوابگاه است؟`,
      confirmText: 'بله، آماده تحویل است',
    });
  };

  const handleConfirmDelivery = (adminFinalize = false) => {
    setConfirmState({
      type: 'confirm_delivery',
      adminFinalize,
      tone: adminFinalize ? 'warning' : 'success',
      title: adminFinalize ? 'تایید اضطراری تحویل و تسویه' : 'تایید دریافت سهم کالا',
      description: adminFinalize
        ? `تحویل باکس «${campaign.product_name}» نهایی شده و مبلغ به کیف پول سرگروه (${campaign.leader_name}) واریز می‌شود.`
        : `آیا سهم خود از باکس «${campaign.product_name}» را سالم تحویل گرفته‌اید؟`,
      confirmText: adminFinalize ? 'تایید و تسویه' : 'تایید دریافت',
    });
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'mark_ready') {
        const { data } = await api.post(`/campaigns/${campaign.id}/mark-ready/`);
        toast.success(data?.detail || 'وضعیت به «آماده تحویل» تغییر یافت.');
        await Promise.all([onRefresh?.(data?.campaign), fetchProfile()]);
      } else if (confirmState.type === 'confirm_delivery') {
        const { data } = await api.post(`/campaigns/${campaign.id}/confirm-delivery/`, {
          admin_finalize: Boolean(confirmState.adminFinalize),
        });
        toast.success(data?.detail || 'تحویل با موفقیت تایید شد.');
        await Promise.all([onRefresh?.(data?.campaign), fetchProfile()]);
      }
      setConfirmState(null);
    } catch (err) {
      toast.error(extractDrfErrors(err, 'اجرای عملیات با خطا مواجه شد.').message);
    } finally {
      setActionLoading(false);
    }
  };

  const TABS = [
    { id: 'details', label: 'جزئیات و مقایسه' },
    { id: 'members', label: `اعضا (${formatPrice(campaign.participants?.length || 0)})` },
    { id: 'chat', label: 'گفتگو' },
    { id: 'reviews', label: `نظرات (${formatPrice(campaign.verified_reviews?.length || 0)})` },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm overflow-y-auto ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xl my-auto flex flex-col max-h-[90vh] tracking-normal"
      >
        {/* نوار بالای ساده */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${statusMeta.softClass}`}>
              {statusMeta.label}
            </span>
            <span className="text-xs font-bold text-slate-400 truncate">
              {catMeta.shortLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ShareBoxMenu campaign={campaign} variant="modal" onOpenQr={onOpenQr} />
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(campaign)}
                title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن'}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  campaign.is_bookmarked
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-4 h-4 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن جزئیات"
              className="btn-close-modal w-9 h-9 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* بدنه قابل اسکرول */}
        <div className="overflow-y-auto flex-1">
          {/* بخش بالایی دو‌ستونه: تصویر با زوم + اطلاعات کلیدی و دکمه اصلی */}
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch border-b border-slate-100 dark:border-slate-800">
            {/* ستون تصویر */}
            <div className="md:col-span-6">
              <div className={`relative rounded-2xl overflow-hidden aspect-[16/10] md:h-full md:aspect-auto md:min-h-[240px] border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br ${catMeta.gradient} group`}>
                {imageSrc ? (
                  <>
                    <img
                      src={imageSrc}
                      alt={campaign.product_name}
                      loading="lazy"
                      onError={() => setImgFallbackLevel((lvl) => lvl + 1)}
                      onClick={() =>
                        onOpenLightbox?.({
                          src: imageSrc,
                          alt: campaign.product_name,
                          caption: `قیمت هر سهم: ${formatPrice(campaign.unit_price)} تومان`,
                        })
                      }
                      className="w-full h-full object-cover cursor-zoom-in group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    {onOpenLightbox && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenLightbox({
                            src: imageSrc,
                            alt: campaign.product_name,
                            caption: `قیمت هر سهم: ${formatPrice(campaign.unit_price)} تومان`,
                          })
                        }
                        title="بزرگ‌نمایی"
                        className="absolute bottom-2.5 left-2.5 w-9 h-9 rounded-xl bg-slate-950/70 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-md border border-white/15 cursor-pointer"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500">
                    {catMeta.label}
                  </div>
                )}

                {discountPct && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-sm tabular-nums">
                    {formatPrice(discountPct)}٪ تخفیف
                  </span>
                )}
              </div>
            </div>

            {/* ستون اطلاعات کلیدی */}
            <div className="md:col-span-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                  {campaign.product_name}
                </h3>

                {/* سرگروه و امتیاز */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    سرگروه: {campaign.leader_name}
                  </span>
                  {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')}
                    </span>
                  )}
                  {campaign.leader_dorm && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Building2 className="w-3.5 h-3.5" />
                      {campaign.leader_dorm}
                    </span>
                  )}
                </div>

                {/* قیمت هر سهم */}
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                    {formatPrice(campaign.unit_price)}
                  </span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    تومان / هر سهم
                  </span>
                  {retailPrice && discountPct && (
                    <span className="text-xs font-semibold text-slate-400 line-through mr-1">
                      {formatPrice(retailPrice)}
                    </span>
                  )}
                </div>

                {/* نوار ظرفیت زنده + تایمر */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {status === 'expired'
                        ? 'مهلت به پایان رسید'
                        : `${formatPrice(campaign.remaining_capacity)} از ${formatPrice(campaign.total_capacity)} سهم باقی‌مانده`}
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {formatPrice(fillPercent)}٪
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${fillPercent}%` }}
                      className={`h-full rounded-full ${
                        status === 'expired'
                          ? 'bg-slate-400'
                          : status === 'open'
                          ? 'bg-indigo-600'
                          : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                  {campaign.deadline && (
                    <div className="pt-0.5">
                      <CountdownTimer deadline={campaign.deadline} status={status} compact />
                    </div>
                  )}
                </div>
              </div>

              {/* دکمه اصلی و خط تضمین کوتاه */}
              <div className="space-y-2 pt-1">
                {status === 'open' && campaign.remaining_capacity > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onParticipate(campaign);
                    }}
                    className="btn-brand w-full min-h-[46px] rounded-xl text-sm font-semibold"
                  >
                    {myPart ? '+ افزایش سهم / رزرو مجدد' : 'رزرو سهم'}
                  </button>
                )}

                {status === 'completed' && (isLeader || admin) && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleMarkReady}
                    className="btn-brand w-full min-h-[46px] rounded-xl text-sm font-bold gap-2"
                  >
                    <Truck className="w-4 h-4" />
                    <span>{actionLoading ? 'در حال ثبت...' : 'اعلام آماده تحویل'}</span>
                  </button>
                )}

                {status === 'ready_for_pickup' && myPart && !myPart.is_received && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleConfirmDelivery(false)}
                    className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionLoading ? 'در حال تایید...' : 'سهمم را تحویل گرفتم'}</span>
                  </button>
                )}

                {status === 'ready_for_pickup' && admin && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleConfirmDelivery(true)}
                    className="w-full py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>تایید و تسویه اضطراری (ادمین)</span>
                  </button>
                )}

                {(status === 'delivered' || (status === 'ready_for_pickup' && myPart?.is_received)) &&
                  myPart &&
                  !isLeader &&
                  !campaign.user_has_rated && (
                    <button
                      type="button"
                      onClick={() => setShowRatingModal(true)}
                      className="w-full min-h-[44px] rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Star className="w-4 h-4 fill-white" />
                      <span>ثبت امتیاز و نظر</span>
                    </button>
                  )}

                <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>پرداخت امانی؛ تسویه با سرگروه فقط پس از تایید تحویل</span>
                </p>
              </div>
            </div>
          </div>

          {/* تب‌های منظم و خلوت */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 overflow-x-auto no-scrollbar">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative px-3.5 py-3 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {t.label}
                {tab === t.id && (
                  <motion.span
                    layoutId="detailTabUnderline"
                    className="absolute bottom-0 inset-x-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400"
                  />
                )}
              </button>
            ))}
          </div>

          {/* محتوای تب فعال */}
          <div className="p-5">
            {tab === 'details' && (
              <div className="space-y-4">
                {/* مراحل چرخه امانی فشرده */}
                {status === 'expired' ? (
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>مهلت این باکس پایان یافته و مبالغ اعضا بازگردانده شده است.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2 text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    {ESCROW_STEPS.map((step, idx) => {
                      const done = currentStepIdx >= idx;
                      return (
                        <div key={step.id} className="flex flex-col items-center gap-1">
                          <span
                            className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                              done
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                            }`}
                          >
                            {(idx + 1).toLocaleString('fa-IR')}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              done ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* تایید تحویل حضوری با کد ۶ رقمی (فقط برای سرگروه یا مدیر) */}
                {(isLeader || admin) && (status === 'completed' || status === 'ready_for_pickup') && (
                  <form
                    onSubmit={handleVerifyPickupCode}
                    className="p-4 rounded-2xl bg-indigo-50/75 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/30 space-y-2.5"
                  >
                    <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-200">
                      <KeyRound className="w-4 h-4 shrink-0" />
                      <p className="text-xs font-bold">ثبت تحویل حضوری با کد ۶ رقمی</p>
                    </div>
                    <p className="text-[11px] text-indigo-700/85 dark:text-indigo-300/85 leading-relaxed">
                      کد ۶ رقمی محرمانه را از خریدار هنگام تحویل کالا دریافت و وارد کنید تا سهم او به‌صورت رسمی تایید شود.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        maxLength={6}
                        value={pickupCodeInput}
                        onChange={(e) => setPickupCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="مثلاً 482913"
                        className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-sm font-bold tracking-[0.25em] text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 tabular-nums"
                      />
                      <button
                        type="submit"
                        disabled={verifyingPickup || pickupCodeInput.length !== 6}
                        className="btn-brand h-10 px-4 rounded-xl text-xs font-bold whitespace-nowrap disabled:opacity-50"
                      >
                        {verifyingPickup ? 'در حال بررسی...' : 'تایید تحویل'}
                      </button>
                    </div>
                  </form>
                )}

                {/* مقایسه قیمت فروشگاه مرجع */}
                {store && cleanUrl && (
                  <div className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${store.badgeClass}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StoreLogo storeId={store.id} className="w-8 h-8 rounded-lg shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold">مرجع قیمت: {store.name}</p>
                        {retailPrice && (
                          <p className="text-[11px] opacity-85 tabular-nums">
                            تک‌فروشی: {formatPrice(retailPrice)} تومان
                          </p>
                        )}
                      </div>
                    </div>
                    <a
                      href={cleanUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shrink-0 ${store.solidClass}`}
                    >
                      <span>مشاهده در {store.name}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {/* اطلاعات تماس سرگروه (فقط در صورت دسترسی) */}
                {(campaign.leader_room || campaign.leader_phone || myPart) && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {campaign.leader_dorm && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                        {campaign.leader_dorm}
                        {campaign.leader_room ? ` — اتاق ${campaign.leader_room}` : ''}
                      </span>
                    )}
                    {campaign.leader_phone && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums" dir="ltr">
                        <Phone className="w-3.5 h-3.5 text-emerald-500" />
                        {campaign.leader_phone}
                      </span>
                    )}
                    {myPart && (
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mr-auto">
                        سهم شما: {formatPrice(myPart.reserved_shares)} عدد
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'members' && (
              <div className="space-y-2">
                {campaign.participants?.length > 0 ? (
                  campaign.participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {p.user_name}
                          </span>
                          {p.user_dorm && (
                            <span className="text-[11px] text-slate-400">
                              ({p.user_dorm}{p.user_room ? ` - اتاق ${p.user_room}` : ''})
                            </span>
                          )}
                          {p.is_received && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> تحویل شد
                            </span>
                          )}
                        </div>
                        {p.user_phone && (
                          <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums" dir="ltr">
                            {p.user_phone}
                          </p>
                        )}
                      </div>
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold shrink-0 tabular-nums">
                        {formatPrice(p.reserved_shares)} سهم
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                    <Users className="w-6 h-6 opacity-50" />
                    <span>هنوز عضوی در این باکس ثبت نشده است.</span>
                  </div>
                )}
              </div>
            )}

            {tab === 'chat' && (
              <div className="space-y-3">
                {/* انتخابگر کانال گفتگو: عمومی / هماهنگی تحویل اعضا */}
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setChatChannel('PUBLIC_QA')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      chatChannel === 'PUBLIC_QA'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    پرسش و پاسخ عمومی
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatChannel('DELIVERY_COORD')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      chatChannel === 'DELIVERY_COORD'
                        ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {!isMemberOrAdmin && <Lock className="w-3 h-3 shrink-0" />}
                    <span>هماهنگی تحویل اعضا</span>
                  </button>
                </div>

                {chatLoading ? (
                  <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
                    در حال بارگذاری گفتگو...
                  </div>
                ) : chatForbidden ? (
                  <div className="flex flex-col items-center justify-center text-center py-10 px-4 gap-3 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                      <Lock className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-100">
                      کانال هماهنگی تحویل مخصوص اعضای باکس است
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                      برای حفظ حریم خصوصی زمان و مکان تحویل، فقط سرگروه و خریداران این باکس به این کانال دسترسی دارند.
                    </p>
                    {status === 'open' && campaign.remaining_capacity > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onParticipate(campaign);
                        }}
                        className="btn-brand px-5 py-2.5 rounded-xl text-xs font-bold"
                      >
                        رزرو سهم و ورود به هماهنگی تحویل
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-2.5 min-h-[160px] max-h-[250px] overflow-y-auto px-1">
                      {comments.length === 0 ? (
                        <p className="text-xs text-center text-slate-400 py-10">
                          {chatChannel === 'PUBLIC_QA'
                            ? 'هنوز پرسشی ثبت نشده است. اگر سوالی درباره کالا دارید بپرسید.'
                            : 'اولین پیام هماهنگی زمان و مکان تحویل را بفرستید.'}
                        </p>
                      ) : (
                        comments.map((c) => (
                          <div
                            key={c.id}
                            className={`p-3 rounded-2xl text-xs max-w-[82%] ${
                              c.is_leader
                                ? 'bg-indigo-100 dark:bg-indigo-900/50 mr-auto'
                                : 'bg-slate-100 dark:bg-slate-800 ml-auto'
                            }`}
                          >
                            <p className="font-bold mb-1 text-slate-800 dark:text-slate-100">
                              {c.user_name}
                              {c.is_leader && (
                                <span className="text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full mr-1.5">
                                  سرگروه
                                </span>
                              )}
                            </p>
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{c.text}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <form onSubmit={handleSend} className="flex gap-2">
                      <input
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder={
                          chatChannel === 'PUBLIC_QA'
                            ? user
                              ? 'پرسش خود را درباره این باکس بنویسید...'
                              : 'برای ثبت پرسش ابتدا وارد حساب کاربری شوید'
                            : 'پیام هماهنگی زمان و مکان تحویل...'
                        }
                        disabled={!user}
                        className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={!user}
                        aria-label="ارسال پیام"
                        className="btn-brand w-11 h-11 rounded-xl shrink-0 disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {tab === 'reviews' && (
              <div className="space-y-2.5">
                {campaign.verified_reviews?.length > 0 ? (
                  campaign.verified_reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {rev.rater_name}
                          </span>
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                            <BadgeCheck className="w-3 h-3" />
                            خریدار تاییدشده
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5" dir="ltr">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.score
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                          «{rev.comment}»
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400 text-left tabular-nums">
                        {formatPersianDateTime(rev.created_at)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="py-10 text-center text-xs text-slate-400">
                    هنوز نظری برای این باکس ثبت نشده است.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {showRatingModal && (
        <RatingModal
          campaignId={campaign.id}
          campaignName={campaign.product_name}
          leaderName={campaign.leader_name}
          onClose={() => setShowRatingModal(false)}
          onRated={() => onRefresh?.()}
        />
      )}

      <ConfirmActionModal
        isOpen={Boolean(confirmState)}
        onClose={() => !actionLoading && setConfirmState(null)}
        onConfirm={executeConfirmedAction}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmText={confirmState?.confirmText || 'تایید'}
        tone={confirmState?.tone || 'primary'}
        loading={actionLoading}
      />
    </motion.div>
  );
}
