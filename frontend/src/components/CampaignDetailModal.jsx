import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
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
  Sparkles,
  BadgeCheck,
  MessageSquareQuote,
  ZoomIn,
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
  { id: 'completed', label: 'تکمیل ظرفیت' },
  { id: 'ready_for_pickup', label: 'آماده تحویل' },
  { id: 'delivered', label: 'تحویل و تسویه' },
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
  const [tab, setTab] = useState('details'); // details or chat
  const [comments, setComments] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatForbidden, setChatForbidden] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const primaryImg = getSmartCampaignImage(campaign);
  const smartFallbackImg = getSmartFallbackImage(campaign);
  const catMeta = getCategoryMeta(campaign.category);
  const { store, cleanUrl, retailPrice } = parseStoreLinkMeta(campaign.product_link);
  const discountPct = computeDiscountPercent(campaign.unit_price, retailPrice);
  const [imgFallbackLevel, setImgFallbackLevel] = useState(0);

  const status = campaign.status === 'active' ? 'open' : campaign.status;
  const statusMeta = getCampaignStatusMeta(status);
  const isLeader = Boolean(user && campaign.leader === user.id);
  const admin = isAdminUser(user);
  const myPart = campaign.my_participation;
  const currentStepIdx = ESCROW_STEPS.findIndex((s) => s.id === status);
  const imageSrc =
    imgFallbackLevel === 0
      ? primaryImg
      : imgFallbackLevel === 1
      ? smartFallbackImg
      : null;

  const fetchComments = useCallback(async () => {
    setChatLoading(true);
    setChatForbidden(false);
    try {
      const res = await api.get(`/campaigns/${campaign.id}/comments/`);
      setComments(res.data);
    } catch (err) {
      if (err?.response?.status === 403) {
        setChatForbidden(true);
      }
    } finally {
      setChatLoading(false);
    }
  }, [campaign.id]);

  useEffect(() => {
    if (tab === 'chat') {
      Promise.resolve().then(() => fetchComments());
    }
  }, [tab, fetchComments]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.post(`/campaigns/${campaign.id}/comments/`, { text: newComment.trim() });
      setNewComment('');
      fetchComments();
    } catch (err) {
      const { message } = extractDrfErrors(err, 'فقط اعضای این باکس، سرگروه و مدیر مجاز به ارسال پیام هستند.');
      toast.error(message);
    }
  };

  const handleMarkReady = () => {
    setConfirmState({
      type: 'mark_ready',
      tone: 'primary',
      title: 'تایید خرید و آماده تحویل شدن کالا',
      description: `آیا کالای باکس «${campaign.product_name}» خریداری شده و آماده تحویل به اعضا در خوابگاه است؟ پس از تایید، اعلان به تمام خریداران ارسال می‌شود.`,
      confirmText: 'بله، آماده تحویل است',
    });
  };

  const handleConfirmDelivery = (adminFinalize = false) => {
    setConfirmState({
      type: 'confirm_delivery',
      adminFinalize,
      tone: adminFinalize ? 'warning' : 'success',
      title: adminFinalize ? 'تایید اضطراری تحویل و تسویه امانی' : 'تایید دریافت سهم کالا',
      description: adminFinalize
        ? `آیا تحویل نهایی باکس «${campaign.product_name}» را به‌عنوان مدیر تایید و کل مبلغ جمع‌آوری‌شده را به کیف پول سرگروه (${campaign.leader_name}) واریز می‌کنید؟`
        : `آیا سهم خود از باکس «${campaign.product_name}» را سالم تحویل گرفته‌اید؟ پس از تایید همه اعضا، مبلغ امانی با سرگروه تسویه می‌شود.`,
      confirmText: adminFinalize ? 'تایید نهایی و تسویه' : 'تایید دریافت کالا',
    });
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'mark_ready') {
        const { data } = await api.post(`/campaigns/${campaign.id}/mark-ready/`);
        toast.success(data?.detail || 'وضعیت باکس به «آماده تحویل» تغییر یافت.');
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xl my-8 flex flex-col max-h-[88vh] tracking-normal"
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-slate-800/40 gap-2">
          <div className="min-w-0">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">{campaign.product_name}</h3>
            <span className={`inline-block mt-1 px-2 py-0.5 rounded-lg text-[10px] font-bold ${statusMeta.softClass}`}>
              {statusMeta.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ShareBoxMenu campaign={campaign} variant="modal" onOpenQr={onOpenQr} />
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(campaign)}
                title={campaign.is_bookmarked ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن باکس'}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  campaign.is_bookmarked
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-4 h-4 ${campaign.is_bookmarked ? 'fill-white' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('details')}
            className={`flex-1 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
              tab === 'details' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            اطلاعات و چرخه تحویل
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`flex-1 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
              tab === 'chat' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            گفتگو هماهنگی (چت)
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          {tab === 'details' ? (
            <div className="space-y-4">
              <div className={`relative rounded-2xl overflow-hidden aspect-[16/9] border border-slate-200 dark:border-slate-800 bg-gradient-to-br ${catMeta.gradient} group`}>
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
                        title="بزرگ‌نمایی تمام‌صفحه عکس"
                        className="btn-icon-soft absolute bottom-2.5 left-2.5 px-2.5 py-1.5 rounded-xl bg-slate-950/75 hover:bg-slate-900 text-white text-[11px] font-bold gap-1 backdrop-blur-md border border-white/15"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>زوم تمام‌صفحه</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500">
                    {catMeta.label}
                  </div>
                )}
              </div>

              {/* نوار مراحل امانی (Escrow) */}
              {status === 'expired' ? (
                <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>مهلت تکمیل این باکس به پایان رسیده و مبالغ مشارکت‌کنندگان به کیف پولشان بازگشته است.</span>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {ESCROW_STEPS.map((step, idx) => {
                      const done = currentStepIdx >= idx;
                      const current = currentStepIdx === idx;
                      return (
                        <div key={step.id} className="flex flex-col items-center gap-1">
                          <div
                            className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center ${
                              done
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                            } ${current ? 'ring-4 ring-indigo-500/20' : ''}`}
                          >
                            {(idx + 1).toLocaleString('fa-IR')}
                          </div>
                          <span
                            className={`text-[10px] font-bold leading-tight ${
                              done ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {status === 'ready_for_pickup' && (
                    <p className="text-[11px] text-center text-sky-600 dark:text-sky-400 font-bold mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                      تایید دریافت اعضا: {formatPrice(campaign.received_count)} از {formatPrice(campaign.active_participants_count)} نفر
                    </p>
                  )}
                  {status === 'delivered' && campaign.is_settled && (
                    <p className="text-[11px] text-center text-teal-600 dark:text-teal-400 font-bold mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                      تسویه نهایی به مبلغ {formatPrice(campaign.settled_amount)} تومان در {formatPersianDateTime(campaign.settled_at)} انجام شد.
                    </p>
                  )}
                </div>
              )}

              <div className="text-center p-4 bg-gradient-to-br from-indigo-50 via-violet-50/60 to-indigo-50 dark:from-indigo-950/45 dark:via-slate-900 dark:to-violet-950/35 border border-indigo-200/70 dark:border-indigo-900/60 rounded-2xl space-y-2 tabular-nums">
                <p className="text-xs text-slate-500 dark:text-slate-400">قیمت هر سهم در خرید گروهی</p>
                <div className="flex flex-wrap items-baseline justify-center gap-2">
                  <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                    {formatPrice(campaign.unit_price)} تومان
                  </p>
                  {retailPrice && discountPct && (
                    <span className="text-xs font-bold text-slate-400 line-through">
                      {formatPrice(retailPrice)} تومان
                    </span>
                  )}
                </div>

                {discountPct && (
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-l from-emerald-600 to-teal-500 text-white text-[11px] font-black shadow-xs">
                      <Sparkles className="w-3.5 h-3.5" />
                      {formatPrice(discountPct)}٪ ارزان‌تر{store ? ` از ${store.name}` : ' از تک‌فروشی'} (صرفه‌جویی {formatPrice(retailPrice - campaign.unit_price)} تومان)
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  <span className="text-[11px] font-bold bg-indigo-200/60 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 rounded-lg">
                    باقی‌مانده: {formatPrice(campaign.remaining_capacity)} از {formatPrice(campaign.total_capacity)}
                  </span>
                  {campaign.deadline && <CountdownTimer deadline={campaign.deadline} status={status} compact />}
                </div>
              </div>

              {/* کارت مقایسه و اتصال مستقیم به فروشگاه مرجع */}
              {store && cleanUrl && (
                <div className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${store.badgeClass}`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StoreLogo storeId={store.id} className="w-9 h-9 shrink-0 shadow-xs rounded-xl" />
                    <div className="min-w-0">
                      <p className="text-xs font-black">مرجع قیمت: {store.name}</p>
                      <p className="text-[11px] opacity-85">
                        {retailPrice
                          ? `قیمت تک‌فروشی ثبت‌شده: ${formatPrice(retailPrice)} تومان`
                          : 'مقایسه مستقیم مشخصات و قیمت کالا در فروشگاه'}
                      </p>
                    </div>
                  </div>
                  <a
                    href={cleanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-opacity hover:opacity-90 ${store.solidClass}`}
                  >
                    <span>بررسی در {store.name}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* اطلاعات سرگروه */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-700 dark:text-slate-200">سرگروه: {campaign.leader_name}</p>
                  {campaign.leader_rating_avg !== null && campaign.leader_rating_avg !== undefined && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-extrabold text-[11px]">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {Number(campaign.leader_rating_avg).toLocaleString('fa-IR')} از ۵ ({formatPrice(campaign.leader_rating_count)} نظر)
                    </span>
                  )}
                </div>
                {campaign.leader_dorm && (
                  <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-violet-500" />
                    <span>
                      {campaign.leader_dorm}
                      {campaign.leader_room ? ` — اتاق ${campaign.leader_room}` : ''}
                    </span>
                  </p>
                )}
                {campaign.leader_phone && (
                  <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{campaign.leader_phone}</span>
                  </p>
                )}
              </div>

              {/* مشارکت‌کنندگان */}
              <div>
                <p className="text-xs font-bold mb-2 flex items-center gap-1">
                  <Users className="w-4 h-4 text-indigo-500" /> مشارکت‌کنندگان
                </p>
                {campaign.participants?.length > 0 ? (
                  <div className="space-y-1.5">
                    {campaign.participants.map((p) => (
                      <div key={p.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs font-semibold gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{p.user_name}</span>
                            {p.user_dorm && (
                              <span className="text-[10px] text-slate-400">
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
                            <p className="text-[10px] text-slate-400 mt-0.5" dir="ltr">{p.user_phone}</p>
                          )}
                        </div>
                        <span className="text-indigo-600 dark:text-indigo-400 shrink-0">
                          {formatPrice(p.reserved_shares)} سهم
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-3">هنوز کسی در این باکس سهمی رزرو نکرده است.</p>
                )}
              </div>

              {/* نظرات خریداران تاییدشده این باکس */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold mb-2.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
                    <MessageSquareQuote className="w-4 h-4 text-emerald-500" />
                    نظرات خریداران تاییدشده
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {formatPrice(campaign.verified_reviews?.length || 0)} نظر
                  </span>
                </p>

                {campaign.verified_reviews?.length > 0 ? (
                  <div className="space-y-2">
                    {campaign.verified_reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3 rounded-xl bg-emerald-50/40 dark:bg-slate-800/80 border border-emerald-200/60 dark:border-slate-700/80 space-y-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {rev.rater_name}
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              <BadgeCheck className="w-3 h-3" />
                              خریدار تاییدشده
                            </span>
                            {rev.rater_dorm && (
                              <span className="text-[10px] text-slate-400">({rev.rater_dorm})</span>
                            )}
                          </div>

                          <div className="flex items-center gap-0.5" dir="ltr">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3 h-3 ${
                                  s <= rev.score
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {rev.comment ? (
                          <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                            «{rev.comment}»
                          </p>
                        ) : (
                          <p className="text-slate-400 italic text-[11px]">
                            ثبت امتیاز رضایت بدون متن نظر
                          </p>
                        )}

                        <p className="text-[10px] text-slate-400 text-left tabular-nums">
                          {formatPersianDateTime(rev.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-xl py-3 px-3 text-center">
                    نظرات خریداران تنها پس از خرید و تایید تحویل کالا در اینجا ثبت و نمایش داده می‌شوند.
                  </p>
                )}
              </div>

              {/* دکمه‌های عملیاتی Escrow و رزرو */}
              <div className="space-y-2 pt-2">
                {status === 'open' && campaign.remaining_capacity > 0 && (
                  <div className="space-y-1.5">
                    {myPart && (
                      <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/70 rounded-xl px-3 py-2 text-center tabular-nums">
                        شما تا الان {formatPrice(myPart.reserved_shares)} سهم در این باکس دارید — می‌توانید تا {formatPrice(campaign.remaining_capacity)} سهم دیگر اضافه کنید.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => { onClose(); onParticipate(campaign); }}
                      className="btn-brand w-full py-3 text-sm rounded-xl"
                    >
                      {myPart ? '+ افزایش سهم / رزرو مجدد' : 'رزرو سهم از این باکس'}
                    </button>
                  </div>
                )}

                {status === 'completed' && (isLeader || admin) && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleMarkReady}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Truck className="w-4 h-4" />
                    <span>{actionLoading ? 'در حال ثبت...' : 'کالا خریداری شد و آماده تحویل است'}</span>
                  </button>
                )}

                {status === 'ready_for_pickup' && myPart && !myPart.is_received && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleConfirmDelivery(false)}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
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
                    className="w-full py-2.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>تایید نهایی اضطراری و تسویه با سرگروه (ادمین)</span>
                  </button>
                )}

                {(status === 'delivered' || (status === 'ready_for_pickup' && myPart?.is_received)) &&
                  myPart &&
                  !isLeader &&
                  !campaign.user_has_rated && (
                    <button
                      type="button"
                      onClick={() => setShowRatingModal(true)}
                      className="w-full py-3 bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Star className="w-4 h-4 fill-white text-white" />
                      <span>ثبت امتیاز و نظر خریدار تاییدشده</span>
                    </button>
                  )}
              </div>
            </div>
          ) : chatLoading ? (
            <div className="py-16 text-center text-xs text-slate-400 animate-pulse">در حال بارگذاری گفتگو...</div>
          ) : chatForbidden ? (
            <div className="flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-500 flex items-center justify-center mb-4">
                <Lock className="w-7 h-7" />
              </div>
              <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mb-2">
                دسترسی مخصوص اعضای باکس
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
                برای حفظ حریم خصوصی اعضا، گفتگوی هماهنگی تحویل فقط برای خریداران این باکس، سرگروه و مدیر قابل مشاهده است.
              </p>
              {status === 'open' && campaign.remaining_capacity > 0 && (
                <button
                  type="button"
                  onClick={() => { onClose(); onParticipate(campaign); }}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md cursor-pointer transition-colors"
                >
                  رزرو سهم و ورود به گفتگو
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="flex-1 space-y-3 mb-4 min-h-[250px]">
                {comments.length === 0 ? (
                  <p className="text-xs text-center text-slate-400 mt-10">اولین پیام هماهنگی را بفرستید.</p>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-2xl text-xs w-4/5 ${
                        c.is_leader ? 'bg-indigo-100 dark:bg-indigo-900/50 mr-auto' : 'bg-slate-100 dark:bg-slate-800 ml-auto'
                      }`}
                    >
                      <p className="font-bold mb-1">
                        {c.user_name}{' '}
                        {c.is_leader && (
                          <span className="text-[9px] bg-indigo-500 text-white px-1.5 py-0.5 rounded-full mr-1">سرگروه</span>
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
                  placeholder="پیام هماهنگی تحویل..."
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 bg-indigo-600 text-white rounded-xl cursor-pointer hover:bg-indigo-500 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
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