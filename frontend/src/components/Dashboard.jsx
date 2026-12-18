import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  ShoppingBag,
  Phone,
  CheckCircle2,
  Wallet,
  Edit3,
  Trash2,
  RotateCcw,
  Building2,
  ReceiptText,
  Truck,
  Star,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Plus,
  Store,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  formatPersianDateTime,
  getCampaignStatusMeta,
  WALLET_TX_META,
  extractDrfErrors,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';
import RatingModal from './RatingModal';
import ConfirmActionModal from './admin/ConfirmActionModal';
import EmptyStateIllustration from './EmptyStateIllustration';
import StudentBadges from './StudentBadges';
import TransactionReceiptModal from './TransactionReceiptModal';
import { DashboardSkeleton, TransactionListSkeleton } from './Skeletons';

const TX_FILTERS = [
  { id: '', label: 'همه تراکنش‌ها' },
  { id: 'topup', label: 'شارژ زرین‌پال' },
  { id: 'reserve', label: 'رزرو سهم' },
  { id: 'refund', label: 'بازگشت وجه' },
  { id: 'payout', label: 'تسویه سرگروه' },
];

export default function Dashboard({
  initialTab = 'created',
  onOpenWallet,
  onOpenProfile,
  onOpenCreate,
  onGoToExplore,
  onDataChanged,
}) {
  const { user, fetchProfile } = useAuth();
  const [data, setData] = useState({ created_campaigns: [], my_participations: [] });
  const [transactions, setTransactions] = useState([]);
  const [txTypeFilter, setTxTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [subTab, setSubTab] = useState(initialTab);
  const [ratingTarget, setRatingTarget] = useState(null);
  const [receiptTx, setReceiptTx] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => setSubTab(initialTab));
  }, [initialTab]);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/campaigns/my-dashboard/');
      setData(res.data);
    } catch {
      toast.error('خطا در دریافت اطلاعات داشبورد');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    setTxLoading(true);
    try {
      const params = txTypeFilter ? { type: txTypeFilter } : {};
      const res = await api.get('/accounts/wallet/transactions/', { params });
      setTransactions(res.data);
    } catch {
      toast.error('خطا در دریافت تاریخچه تراکنش‌ها');
    } finally {
      setTxLoading(false);
    }
  }, [txTypeFilter]);

  useEffect(() => {
    Promise.resolve().then(() => fetchDashboard());
  }, [fetchDashboard]);

  useEffect(() => {
    if (subTab === 'transactions') {
      Promise.resolve().then(() => fetchTransactions());
    }
  }, [subTab, fetchTransactions]);

  const refreshAll = async () => {
    await Promise.all([
      fetchDashboard(),
      fetchProfile(),
      subTab === 'transactions' ? fetchTransactions() : Promise.resolve(),
    ]);
    onDataChanged?.();
  };

  const handleDeleteCampaign = (camp) => {
    setConfirmState({
      type: 'delete_campaign',
      target: camp,
      tone: 'danger',
      title: 'حذف باکس و بازگشت وجه اعضا',
      description: `آیا از حذف کمپین «${camp.product_name}» مطمئن هستید؟ مبلغ سهم تمام مشارکت‌کنندگان به‌صورت خودکار و اتمیک به کیف پولشان بازگردانده می‌شود.`,
      confirmText: 'بله، باکس حذف شود',
    });
  };

  const handleMarkReady = (camp) => {
    setConfirmState({
      type: 'mark_ready',
      target: camp,
      tone: 'primary',
      title: 'تایید خرید و آماده تحویل شدن کالا',
      description: `آیا کالای باکس «${camp.product_name}» خریداری شده و آماده تحویل به اعضا در خوابگاه است؟ پس از تایید، به همه اعضای باکس اعلان ارسال می‌شود.`,
      confirmText: 'بله، آماده تحویل است',
    });
  };

  const handleCancelParticipation = (item) => {
    setConfirmState({
      type: 'cancel_participation',
      target: item,
      tone: 'warning',
      title: 'لغو رزرو سهم و بازگشت وجه',
      description: `آیا مطمئن هستید رزرو «${item.campaign_name}» را لغو کنید؟ مبلغ ${formatPrice(item.total_cost)} تومان بلافاصله به کیف پول شما برمی‌گردد.`,
      confirmText: 'لغو رزرو و بازگشت وجه',
    });
  };

  const handleConfirmDelivery = (item) => {
    setConfirmState({
      type: 'confirm_delivery',
      target: item,
      tone: 'success',
      title: 'تایید دریافت سهم کالا',
      description: `آیا سهم خود از باکس «${item.campaign_name}» را سالم تحویل گرفته‌اید؟ با تایید همه اعضا، مبلغ امانی به کیف پول سرگروه واریز می‌شود.`,
      confirmText: 'تایید دریافت کالا',
    });
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      if (confirmState.type === 'delete_campaign') {
        const res = await api.delete(`/campaigns/${confirmState.target.id}/`);
        toast.success(res.data?.detail || 'کمپین حذف و مبالغ اعضا به کیف پولشان برگشت.');
      } else if (confirmState.type === 'mark_ready') {
        const res = await api.post(`/campaigns/${confirmState.target.id}/mark-ready/`);
        toast.success(res.data?.detail || 'وضعیت به «آماده تحویل» تغییر یافت.');
      } else if (confirmState.type === 'cancel_participation') {
        const res = await api.delete(`/campaigns/participations/${confirmState.target.id}/`);
        toast.success(res.data?.detail || 'رزرو لغو شد و مبلغ به کیف پول بازگشت.');
      } else if (confirmState.type === 'confirm_delivery') {
        const res = await api.post(`/campaigns/${confirmState.target.campaign}/confirm-delivery/`);
        toast.success(res.data?.detail || 'دریافت سهم شما تایید شد.');
      }
      setConfirmState(null);
      await refreshAll();
    } catch (err) {
      toast.error(extractDrfErrors(err, 'اجرای عملیات با خطا مواجه شد.').message);
    } finally {
      setConfirmLoading(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* کارت پروفایل و کیف پول */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-7 text-white shadow-lg mb-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-black">
              سلام {user?.first_name || 'دانشجو'} {user?.last_name}
            </h2>
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              ویرایش پروفایل
            </button>
            {user?.rating_count > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-400/15 border border-amber-300/30 text-amber-200 text-xs font-bold tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                امتیاز سرگروهی: {Number(user.rating_avg).toLocaleString('fa-IR')} ({formatPrice(user.rating_count)} نظر)
              </span>
            )}
          </div>
          <p className="text-slate-300 text-xs sm:text-sm mt-2">
            {user?.dormitory_name
              ? `${user.dormitory_name} — اتاق ${user.room_number} • ${user.phone_number}`
              : user?.phone_number}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3 bg-white/8 border border-white/15 px-4 py-3 rounded-xl">
          <Wallet className="w-6 h-6 text-emerald-400" />
          <div>
            <p className="text-[11px] text-slate-300">موجودی کیف پول</p>
            <p className="text-lg font-black tabular-nums">{formatPrice(user?.wallet_balance)} تومان</p>
          </div>
          <button
            type="button"
            onClick={onOpenWallet}
            className="mr-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors active:scale-95 cursor-pointer"
          >
            + شارژ کیف پول
          </button>
        </div>
      </div>

      {/* نوار نشان‌های افتخار و گیمیفیکیشن دانشجو */}
      <StudentBadges
        user={user}
        createdCampaigns={data.created_campaigns}
        participations={data.my_participations}
      />

      {/* تب‌های داشبورد */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          type="button"
          onClick={() => setSubTab('created')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer border ${
            subTab === 'created'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span className="tabular-nums">باکس‌های من ({data.created_campaigns.length.toLocaleString('fa-IR')})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('participations')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer border ${
            subTab === 'participations'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">سهام رزروشده من ({data.my_participations.length.toLocaleString('fa-IR')})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('transactions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer border ${
            subTab === 'transactions'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <ReceiptText className="w-4 h-4" />
          <span>تاریخچه تراکنش‌ها</span>
        </button>
      </div>

      {/* محتوای تب‌ها */}
      {subTab === 'created' ? (
        data.created_campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-5 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-indigo-200 dark:border-slate-800 shadow-xs">
            <EmptyStateIllustration variant="campaigns" className="w-44 h-34 mb-3" />
            <p className="font-black text-base text-slate-900 dark:text-white">
              هنوز هیچ باکسی به عنوان سرگروه نساخته‌ای!
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
              همین حالا اولین خرید گروهی خوابگاه را استارت بزن و هزینه خرید عمده را با هم‌خوابگاهی‌ها تقسیم کن.
            </p>
            {onOpenCreate && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                ساخت اولین باکس
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {data.created_campaigns.map((camp) => {
              const status = camp.status === 'active' ? 'open' : camp.status;
              const statusMeta = getCampaignStatusMeta(status);
              return (
                <motion.div
                  key={camp.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="space-y-1">
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                        {camp.product_name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        ظرفیت کل: {formatPrice(camp.total_capacity)} • باقی‌مانده: {formatPrice(camp.remaining_capacity)} • قیمت واحد:{' '}
                        {formatPrice(camp.unit_price)} تومان
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {camp.deadline && <CountdownTimer deadline={camp.deadline} status={status} compact />}
                        {status === 'ready_for_pickup' && (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300">
                            تایید تحویل اعضا: {formatPrice(camp.received_count)} از {formatPrice(camp.active_participants_count)}
                          </span>
                        )}
                        {status === 'delivered' && camp.is_settled && (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300">
                            تسویه‌شده: {formatPrice(camp.settled_amount)} تومان ({formatPersianDateTime(camp.settled_at)})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${statusMeta.softClass}`}>
                        {statusMeta.label}
                      </span>

                      {status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleMarkReady(camp)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          خریداری شد (آماده تحویل)
                        </button>
                      )}

                      {status === 'open' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCampaign(camp)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف کمپین
                        </button>
                      )}
                    </div>
                  </div>

                  {/* لیست مشارکت‌کنندگان */}
                  <div className="mt-4">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">
                      لیست هم‌خوابگاهی‌های مشارکت‌کننده برای تحویل:
                    </p>
                    {camp.participants?.length > 0 ? (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {camp.participants.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="font-bold text-slate-800 dark:text-slate-100">{p.user_name}</p>
                                {p.is_received && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                    <CheckCircle2 className="w-3 h-3" /> تحویل گرفت
                                  </span>
                                )}
                              </div>
                              {p.user_dorm && (
                                <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                  <Building2 className="w-3 h-3" /> {p.user_dorm}
                                  {p.user_room ? ` (اتاق ${p.user_room})` : ''}
                                </p>
                              )}
                              {p.user_phone && (
                                <p className="text-slate-500 flex items-center gap-1 mt-0.5" dir="ltr">
                                  <Phone className="w-3 h-3" /> {p.user_phone}
                                </p>
                              )}
                            </div>
                            <div className="text-left shrink-0">
                              <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold">
                                {formatPrice(p.reserved_shares)} سهم
                              </span>
                              <p className="text-[11px] text-slate-500 mt-1">{formatPrice(p.total_cost)} ت</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">هنوز کسی در این باکس سهمی رزرو نکرده است.</p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )
      ) : subTab === 'participations' ? (
        data.my_participations.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-5 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-emerald-200 dark:border-slate-800 shadow-xs">
            <EmptyStateIllustration variant="participations" className="w-44 h-34 mb-3" />
            <p className="font-black text-base text-slate-900 dark:text-white">
              هنوز در هیچ باکسی سهمی رزرو نکرده‌ای!
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
              سری به ویترین بزن و از میان باکس‌های فعال خوابگاه، سهم دلخواهت را با قیمت عمده و تا ۴۰٪ ارزان‌تر بردار.
            </p>
            {onGoToExplore && (
              <button
                type="button"
                onClick={onGoToExplore}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-emerald-500/25 transition-all cursor-pointer"
              >
                <Store className="w-4 h-4" />
                مشاهده ویترین باکس‌ها
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {data.my_participations.map((item) => {
              const status = item.campaign_status === 'active' ? 'open' : item.campaign_status;
              const statusMeta = getCampaignStatusMeta(status);
              const canRate =
                (status === 'delivered' || (status === 'ready_for_pickup' && item.is_received)) &&
                !item.is_refunded &&
                item.campaign_leader_id !== user?.id &&
                !item.has_rated;

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white">{item.campaign_name}</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        تعداد سهم رزرو شده:{' '}
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          {formatPrice(item.reserved_shares)} عدد
                        </strong>
                      </p>
                      <p className="text-sm font-black text-slate-800 dark:text-slate-100 mt-2">
                        مبلغ پرداختی: {formatPrice(item.total_cost)} تومان
                      </p>
                      {item.is_refunded && (
                        <p className="text-[11px] font-bold text-sky-600 dark:text-sky-400 mt-1">
                          مبلغ این سفارش به کیف پول شما بازگردانده شد.
                        </p>
                      )}
                    </div>
                    <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${statusMeta.softClass}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* اکشن متناسب با مرحله Escrow */}
                  {status === 'open' && !item.is_refunded && (
                    <button
                      type="button"
                      onClick={() => handleCancelParticipation(item)}
                      className="w-full py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>لغو رزرو و بازگشت وجه به کیف پول</span>
                    </button>
                  )}

                  {status === 'completed' && !item.is_refunded && (
                    <div className="w-full py-2.5 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>ظرفیت تکمیل شد — در انتظار خرید توسط سرگروه</span>
                    </div>
                  )}

                  {status === 'ready_for_pickup' && !item.is_refunded && (
                    item.is_received ? (
                      canRate ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRatingTarget({
                              campaignId: item.campaign,
                              campaignName: item.campaign_name,
                              leaderName: item.campaign_leader_name,
                            })
                          }
                          className="w-full py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all"
                        >
                          <Star className="w-4 h-4 fill-white" />
                          <span>ثبت امتیاز و نظر خریدار تاییدشده</span>
                        </button>
                      ) : (
                        <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>دریافت سهم و نظر شما ثبت شد (در انتظار سایر اعضا)</span>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConfirmDelivery(item)}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>سهمم را تحویل گرفتم ✅</span>
                      </button>
                    )
                  )}

                  {status === 'delivered' && !item.is_refunded && (
                    canRate ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRatingTarget({
                            campaignId: item.campaign,
                            campaignName: item.campaign_name,
                            leaderName: item.campaign_leader_name,
                          })
                        }
                        className="w-full py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all"
                      >
                        <Star className="w-4 h-4 fill-white" />
                        <span>ثبت امتیاز اعتماد برای سرگروه</span>
                      </button>
                    ) : item.has_rated ? (
                      <div className="w-full py-2.5 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>امتیاز شما برای این سرگروه ثبت شده است</span>
                      </div>
                    ) : (
                      <div className="w-full py-2.5 px-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تحویل و تسویه نهایی تکمیل شد</span>
                      </div>
                    )
                  )}
                </motion.div>
              );
            })}
          </div>
        )
      ) : (
        /* تب سوم: تاریخچه تراکنش‌های کیف پول (دفتر کل) */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {TX_FILTERS.map((f) => (
              <button
                key={f.id || 'all'}
                type="button"
                onClick={() => setTxTypeFilter(f.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  txTypeFilter === f.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {txLoading ? (
            <TransactionListSkeleton />
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-14 px-5 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-amber-200 dark:border-slate-800 shadow-xs">
              <EmptyStateIllustration variant="transactions" className="w-44 h-34 mb-3" />
              <p className="font-black text-base text-slate-900 dark:text-white">
                تراکنشی در این فیلتر ثبت نشده است
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
                پس از اولین شارژ کیف پول، رزرو سهم یا تسویه سرگروهی، تمام جزئیات مالی با تاریخ شمسی در اینجا ثبت می‌شوند.
              </p>
              {onOpenWallet && (
                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 text-xs sm:text-sm font-black shadow-md shadow-amber-500/25 transition-all cursor-pointer"
                >
                  <Wallet className="w-4 h-4" />
                  شارژ سریع با زرین‌پال
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {transactions.map((tx) => {
                const meta = WALLET_TX_META[tx.transaction_type] || WALLET_TX_META.topup;
                const isCredit = tx.direction === 'credit';
                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCredit
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isCredit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}>
                            {tx.transaction_type_display || meta.label}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium">
                            {formatPersianDateTime(tx.created_at)}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1.5">
                          {tx.description}
                        </p>
                        {tx.reference_code && (
                          <p className="text-[11px] text-slate-400 mt-0.5" dir="ltr">
                            کد مرجع: {tx.reference_code}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="sm:text-left border-t sm:border-t-0 border-slate-100 dark:border-slate-800 pt-2 sm:pt-0 shrink-0 tabular-nums flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <div>
                        <p className={`text-base font-black ${meta.amountClass}`} dir="ltr">
                          {isCredit ? '+' : '-'}{formatPrice(tx.amount)} تومان
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          مانده پس از تراکنش: <strong className="text-slate-700 dark:text-slate-200">{formatPrice(tx.balance_after)}</strong> تومان
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReceiptTx(tx)}
                        title="مشاهده و چاپ رسید رسمی تراکنش"
                        className="btn-secondary px-3 py-1.5 rounded-xl text-[11px] shrink-0"
                      >
                        <ReceiptText className="w-3.5 h-3.5 text-indigo-500" />
                        <span>رسید رسمی</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {ratingTarget && (
          <RatingModal
            key="dashboard-rating-modal"
            campaignId={ratingTarget.campaignId}
            campaignName={ratingTarget.campaignName}
            leaderName={ratingTarget.leaderName}
            onClose={() => setRatingTarget(null)}
            onRated={refreshAll}
          />
        )}
        {receiptTx && (
          <TransactionReceiptModal
            key="dashboard-receipt-modal"
            transaction={receiptTx}
            user={user}
            onClose={() => setReceiptTx(null)}
          />
        )}
      </AnimatePresence>
      <ConfirmActionModal
        isOpen={Boolean(confirmState)}
        onClose={() => !confirmLoading && setConfirmState(null)}
        onConfirm={executeConfirmedAction}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmText={confirmState?.confirmText || 'تایید'}
        tone={confirmState?.tone || 'danger'}
        loading={confirmLoading}
      />
    </div>
  );
}