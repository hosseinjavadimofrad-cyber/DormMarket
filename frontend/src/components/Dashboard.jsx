import { useEffect, useState, useCallback, useMemo } from 'react';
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
  Calculator,
  SlidersHorizontal,
  Palette,
  Sun,
  Moon,
  Type,
  Check,
  Copy,
  AlertTriangle,
  KeyRound,
  TrendingDown,
  PiggyBank,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  formatPersianDateTime,
  getCampaignStatusMeta,
  WALLET_TX_META,
  ACCENT_THEMES,
  extractDrfErrors,
} from '../utils/helpers';
import CountdownTimer from './CountdownTimer';
import {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import RatingModal from './RatingModal';
import ConfirmActionModal from './admin/ConfirmActionModal';
import EmptyStateIllustration from './EmptyStateIllustration';
import DailyQuoteStrip from './DailyQuoteStrip';
import TransactionReceiptModal from './TransactionReceiptModal';
import SavingsCalculator from './SavingsCalculator';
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
  darkMode = false,
  setDarkMode,
  accentTheme = 'indigo',
  setAccentTheme,
  fontSizeMode = 'normal',
  setFontSizeMode,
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
  const [disputeTarget, setDisputeTarget] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeError, setDisputeError] = useState('');
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);
  const [copiedPickupId, setCopiedPickupId] = useState(null);
  const [savingsAnalytics, setSavingsAnalytics] = useState(null);

  const fetchSavingsAnalytics = useCallback(async () => {
    try {
      const res = await api.get('/wallet/savings-analytics/');
      setSavingsAnalytics(res.data);
    } catch {
      // بدون خطای مزاحم
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchSavingsAnalytics());
  }, [fetchSavingsAnalytics]);

  const handleCopyPickupCode = async (id, code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedPickupId(id);
      toast.success('کد تحویل ۶ رقمی کپی شد.');
      setTimeout(() => setCopiedPickupId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.error('کپی انجام نشد؛ لطفاً کد را دستی یادداشت کنید.');
    }
  };

  const handleSubmitDispute = async (e) => {
    e.preventDefault();
    if (!disputeTarget) return;
    const cleaned = disputeReason.trim();
    if (/[<>]/.test(cleaned)) {
      const msg = 'استفاده از کاراکترهای < و > در شرح اختلاف مجاز نیست؛ لطفاً متن ساده بدون کد وارد کنید.';
      setDisputeError(msg);
      toast.error(msg, { id: 'dispute-validation-error' });
      return;
    }
    if (cleaned.length < 10) {
      const msg = 'لطفاً شرح اختلاف را با حداقل ۱۰ کاراکتر بنویسید.';
      setDisputeError(msg);
      toast.error(msg, { id: 'dispute-validation-error' });
      return;
    }
    setDisputeError('');
    setDisputeSubmitting(true);
    try {
      await api.post(`/participations/${disputeTarget.id}/dispute/`, { reason: cleaned });
      toast.success('گزارش اختلاف مالی ثبت شد و تسویه این باکس تا بررسی مدیریت متوقف گردید.');
      setDisputeTarget(null);
      setDisputeReason('');
      setDisputeError('');
      await refreshAll();
    } catch (err) {
      const safeMsg = extractDrfErrors(err, 'خطا در ثبت گزارش اختلاف مالی.').message;
      setDisputeError(safeMsg);
      toast.error(safeMsg, { id: 'dispute-submit-error' });
    } finally {
      setDisputeSubmitting(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => setSubTab(initialTab));
  }, [initialTab]);

  useEffect(() => {
    if (!disputeTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !disputeSubmitting) setDisputeTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disputeTarget, disputeSubmitting]);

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

  const realSavingsSummary = useMemo(() => {
    const activeParts = (data.my_participations || []).filter(
      (item) => item.campaign_status !== 'expired'
    );
    const totalSpend = activeParts.reduce((sum, item) => sum + Number(item.total_cost || 0), 0);
    const totalShares = activeParts.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    // تخمین صرفه‌جویی واقعی (~۲۸٪ نسبت به خرید تک‌فروشی خوابگاهی)
    const estimatedSaved = Math.round((totalSpend * 0.28) / 1000) * 1000;
    return {
      participationsCount: activeParts.length,
      totalShares,
      totalSpend,
      estimatedSaved,
      createdCount: (data.created_campaigns || []).length,
    };
  }, [data.my_participations, data.created_campaigns]);

  const userInitials = useMemo(() => {
    const first = (user?.first_name || '').trim().charAt(0);
    const last = (user?.last_name || '').trim().charAt(0);
    return `${first}${last}`.trim() || 'د';
  }, [user]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const DASHBOARD_TABS = [
    { id: 'created', label: `باکس‌های من (${data.created_campaigns.length.toLocaleString('fa-IR')})`, icon: Users },
    { id: 'participations', label: `مشارکت‌های من (${data.my_participations.length.toLocaleString('fa-IR')})`, icon: ShoppingBag },
    { id: 'transactions', label: 'تراکنش‌ها', icon: ReceiptText },
    { id: 'calculator', label: 'ماشین‌حساب', icon: Calculator },
    { id: 'settings', label: 'تنظیمات', icon: SlidersHorizontal },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 overflow-x-hidden">
      {/* کارت پروفایل و کیف پول */}
      <div className="ui-card rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-5 min-w-0 bg-[linear-gradient(135deg,var(--brand-soft-bg),transparent_55%)]">
        <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[var(--brand-soft-bg)] text-[var(--brand-primary-hex)] border border-[var(--brand-soft-border)] flex items-center justify-center text-lg sm:text-xl font-bold shrink-0">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                {user?.first_name || 'دانشجو'} {user?.last_name}
              </h2>
              <button
                type="button"
                onClick={onOpenProfile}
                className="btn-secondary whitespace-nowrap shrink-0 h-8 px-3 rounded-lg text-xs"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>ویرایش پروفایل</span>
              </button>
              {user?.rating_count > 0 && (
                <span className="whitespace-nowrap shrink-0 inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {Number(user.rating_avg).toLocaleString('fa-IR')} ({formatPrice(user.rating_count)})
                </span>
              )}
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium break-words">
              {user?.dormitory_name
                ? `${user.dormitory_name} — اتاق ${user.room_number} • ${user.phone_number}`
                : user?.phone_number}
            </p>
            <DailyQuoteStrip />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 tabular-nums">
            <div className="text-center">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">باکس‌های من</p>
              <p className="text-base font-bold text-slate-900 dark:text-white">{formatPrice(realSavingsSummary.createdCount)}</p>
            </div>
            <span className="w-px h-7 bg-slate-200 dark:bg-slate-700" />
            <div className="text-center">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">مشارکت‌ها</p>
              <p className="text-base font-bold text-slate-900 dark:text-white">{formatPrice(realSavingsSummary.participationsCount)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gradient-to-l from-emerald-50 to-teal-50/60 dark:from-emerald-950/50 dark:to-teal-950/30 border border-emerald-200/80 dark:border-emerald-800/60 px-4 py-2.5 rounded-xl shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Wallet className="w-4.5 h-4.5 shrink-0" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">موجودی کیف پول</p>
              <p className="text-base font-bold text-emerald-950 dark:text-emerald-50 tabular-nums whitespace-nowrap">
                {formatPrice(user?.wallet_balance)} تومان
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenWallet}
              className="whitespace-nowrap shrink-0 h-9 px-3.5 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-sm shadow-emerald-600/20 transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              + شارژ کیف پول
            </button>
          </div>
        </div>
      </div>

      {/* گزارش تحلیلی صرفه‌جویی ماهانه و ترمی (SVG سبک) */}
      {savingsAnalytics && (
        <div className="ui-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <PiggyBank className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  گزارش صرفه‌جویی خریدهای گروهی شما
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  محاسبه‌شده بر اساس {formatPrice(savingsAnalytics.total_participations)} مشارکت فعال (میانگین تخفیف {Number(savingsAnalytics.avg_discount_percent || 0).toLocaleString('fa-IR')}٪)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 px-4 py-2.5">
                <p className="text-[11px] font-bold text-emerald-700/85 dark:text-emerald-300/85">
                  صرفه‌جویی این ماه
                </p>
                <p className="text-base sm:text-lg font-bold text-emerald-900 dark:text-emerald-100 tabular-nums whitespace-nowrap">
                  {formatPrice(savingsAnalytics.this_month_savings)} ت
                </p>
              </div>
              <div className="rounded-xl bg-indigo-50/90 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-500/30 px-4 py-2.5">
                <p className="text-[11px] font-bold text-indigo-700/85 dark:text-indigo-300/85">
                  کل صرفه‌جویی ترم
                </p>
                <p className="text-base sm:text-lg font-bold text-indigo-900 dark:text-indigo-100 tabular-nums whitespace-nowrap">
                  {formatPrice(savingsAnalytics.total_term_savings)} ت
                </p>
              </div>
            </div>
          </div>

          {Array.isArray(savingsAnalytics.monthly_series) && savingsAnalytics.monthly_series.length > 0 && (() => {
            const series = savingsAnalytics.monthly_series;
            const maxVal = Math.max(1, ...series.map((m) => Number(m.savings || 0)));
            return (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <svg
                  viewBox="0 0 600 135"
                  className="w-full h-32 sm:h-36 overflow-visible"
                  role="img"
                  aria-label="نمودار روند صرفه‌جویی ۶ ماه اخیر"
                >
                  {series.map((m, idx) => {
                    const barW = 54;
                    const slotW = 600 / series.length;
                    const cx = idx * slotW + slotW / 2;
                    const val = Number(m.savings || 0);
                    const barH = Math.max(val > 0 ? 10 : 4, Math.round((val / maxVal) * 78));
                    const y = 96 - barH;
                    const isLast = idx === series.length - 1;
                    return (
                      <g key={m.month_key}>
                        <rect
                          x={cx - barW / 2}
                          y={y}
                          width={barW}
                          height={barH}
                          rx={10}
                          className={
                            val > 0
                              ? isLast
                                ? 'fill-emerald-500 dark:fill-emerald-400'
                                : 'fill-indigo-500/80 dark:fill-indigo-400/75'
                              : 'fill-slate-200 dark:fill-slate-800'
                          }
                        />
                        {val > 0 && (
                          <text
                            x={cx}
                            y={y - 6}
                            textAnchor="middle"
                            className="fill-slate-700 dark:fill-slate-200 text-[10px] font-bold"
                          >
                            {Math.round(val / 1000).toLocaleString('fa-IR')} هزار
                          </text>
                        )}
                        <text
                          x={cx}
                          y={118}
                          textAnchor="middle"
                          className="fill-slate-500 dark:fill-slate-400 text-[11px] font-bold"
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            );
          })()}
        </div>
      )}

      {/* تب‌های آرام و یکدست داشبورد (Segmented Control) */}
      <div className="ui-tab-rail flex items-center gap-1 overflow-x-auto no-scrollbar">
        {DASHBOARD_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer tabular-nums ${
                active
                  ? 'ui-tab-active'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* محتوای تب‌ها */}
      {subTab === 'created' ? (
        data.created_campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-5 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-indigo-200 dark:border-slate-800 shadow-xs">
            <EmptyStateIllustration variant="campaigns" className="w-44 h-34 mb-3" />
            <p className="font-bold text-base text-slate-900 dark:text-white">
              هنوز هیچ باکسی به عنوان سرگروه نساخته‌ای!
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
              همین حالا اولین خرید گروهی خوابگاه را استارت بزن و هزینه خرید عمده را با هم‌خوابگاهی‌ها تقسیم کن.
            </p>
            {onOpenCreate && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="btn-brand mt-5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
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
                      <h3 className="font-semibold text-base text-slate-900 dark:text-white">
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
            <p className="font-bold text-base text-slate-900 dark:text-white">
              هنوز در هیچ باکسی سهمی رزرو نکرده‌ای!
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
              سری به ویترین بزن و از میان باکس‌های فعال خوابگاه، سهم دلخواهت را با قیمت عمده و تا ۴۰٪ ارزان‌تر بردار.
            </p>
            {onGoToExplore && (
              <button
                type="button"
                onClick={onGoToExplore}
                className="btn-brand mt-5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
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
                      <h4 className="font-semibold text-slate-900 dark:text-white">{item.campaign_name}</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        تعداد سهم رزرو شده:{' '}
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          {formatPrice(item.reserved_shares)} عدد
                        </strong>
                      </p>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-2">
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

                  {/* کد تحویل ۶ رقمی اختصاصی خریدار */}
                  {item.pickup_code && !item.is_refunded && (
                    <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/75 dark:bg-indigo-500/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600/10 dark:bg-indigo-400/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <KeyRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-indigo-700/80 dark:text-indigo-300/80">
                            کد تحویل حضوری (محرمانه)
                          </p>
                          <p
                            dir="ltr"
                            className="text-base font-bold tracking-[0.22em] text-indigo-950 dark:text-indigo-100 tabular-nums"
                          >
                            {item.pickup_code}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyPickupCode(item.id, item.pickup_code)}
                        className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-500/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                      >
                        {copiedPickupId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>کپی</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* وضعیت اختلاف مالی باز یا حل‌شده */}
                  {item.has_open_dispute && (
                    <div className="w-full py-2 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>گزارش اختلاف مالی این سهم باز است و تسویه تا صدور حکم مدیر متوقف شده.</span>
                    </div>
                  )}
                  {!item.has_open_dispute && item.dispute_status === 'REFUNDED_BUYER' && (
                    <div className="w-full py-2 px-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>اختلاف مالی به نفع شما حل شد و وجه به کیف پول بازگشت.</span>
                    </div>
                  )}
                  {!item.has_open_dispute && item.dispute_status === 'RELEASED_LEADER' && (
                    <div className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>اختلاف مالی بررسی و به نفع سرگروه بسته شد.</span>
                    </div>
                  )}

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
                    <div className="space-y-2">
                      <div className="w-full py-2.5 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>ظرفیت تکمیل شد — در انتظار خرید توسط سرگروه</span>
                      </div>
                      {!item.is_received && !item.has_open_dispute && (
                        <button
                          type="button"
                          onClick={() => {
                            setDisputeTarget(item);
                            setDisputeReason('');
                            setDisputeError('');
                          }}
                          className="w-full py-2 rounded-xl border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>ثبت گزارش اختلاف مالی</span>
                        </button>
                      )}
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
                          className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Star className="w-4 h-4 fill-white" />
                          <span>ثبت امتیاز و نظر خریدار</span>
                        </button>
                      ) : (
                        <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>دریافت سهم و نظر شما ثبت شد (در انتظار سایر اعضا)</span>
                        </div>
                      )
                    ) : (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelivery(item)}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>تایید دریافت سهم</span>
                        </button>
                        {!item.has_open_dispute && (
                          <button
                            type="button"
                            onClick={() => {
                              setDisputeTarget(item);
                              setDisputeReason('');
                            }}
                            className="w-full py-2 rounded-xl border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>ثبت گزارش اختلاف مالی</span>
                          </button>
                        )}
                      </div>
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
                        className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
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
      ) : subTab === 'transactions' ? (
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
              <p className="font-bold text-base text-slate-900 dark:text-white">
                تراکنشی در این فیلتر ثبت نشده است
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
                پس از اولین شارژ کیف پول، رزرو سهم یا تسویه سرگروهی، تمام جزئیات مالی با تاریخ شمسی در اینجا ثبت می‌شوند.
              </p>
              {onOpenWallet && (
                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="btn-brand mt-5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
                >
                  <Wallet className="w-4 h-4" />
                  شارژ کیف پول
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
                        <p className={`text-base font-bold ${meta.amountClass}`} dir="ltr">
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
      ) : subTab === 'calculator' ? (
        <div className="space-y-6">
          {/* خلاصه عددی صرفه‌جویی واقعی کاربر در DormMarket */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  خرید گروهی ثبت‌شده شما
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {formatPrice(realSavingsSummary.participationsCount)} باکس ({formatPrice(realSavingsSummary.totalShares)} سهم)
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <TrendingDown className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  مجموع مبلغ خرید گروهی شما
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {formatPrice(realSavingsSummary.totalSpend)}{' '}
                  <span className="text-xs font-bold text-slate-400">تومان</span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/70 p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <PiggyBank className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  صرفه‌جویی تخمینی شما تا امروز
                </p>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                  {formatPrice(realSavingsSummary.estimatedSaved)}{' '}
                  <span className="text-xs font-bold">تومان</span>
                </p>
              </div>
            </div>
          </div>

          <SavingsCalculator onOpenCreate={onOpenCreate} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* هدر تب تنظیمات */}
          <div className="ui-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  تنظیمات ظاهر و نمایش
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  انتخاب رنگ اصلی، حالت روز/شب و اندازه متن‌ها
                </p>
              </div>
            </div>

            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="btn-secondary px-4 py-2.5 rounded-xl text-sm shrink-0"
              >
                <Edit3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>ویرایش پروفایل و خوابگاه</span>
              </button>
            )}
          </div>

          {/* گرید ۲×۲ تنظیمات ظاهری */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* کارت ۱: انتخاب ۴ رنگ برند */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    رنگ برند دلخواه سایت
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    بلافاصله روی دکمه‌ها، تب‌های فعال و هایلایت‌های کل پلتفرم اعمال می‌شود
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {ACCENT_THEMES.map((item) => {
                  const selected = accentTheme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAccentTheme?.(item.id)}
                      className={`p-3.5 rounded-2xl border text-right flex items-center gap-3 transition-all cursor-pointer ${
                        selected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/20 shadow-xs'
                          : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${item.swatch}, ${item.secondary})`,
                        }}
                      >
                        {selected && <Check className="w-4.5 h-4.5" />}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-sm font-bold text-slate-900 dark:text-white">
                          {item.label}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.desc}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* کارت ۲: حالت نمایش (روز / شب) */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/70 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    تم نمایش (حالت روز و شب)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    مناسب مطالعه شبانه در خوابگاه یا استفاده روزمره با کنتراست بالا
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDarkMode?.(false)}
                  className={`p-4 rounded-2xl border text-right flex flex-col gap-2 transition-all cursor-pointer ${
                    !darkMode
                      ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20 text-slate-900 shadow-xs'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-300'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="block text-sm font-bold">حالت روشن (روز)</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      پس‌زمینه لطیف و شفاف
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDarkMode?.(true)}
                  className={`p-4 rounded-2xl border text-right flex flex-col gap-2 transition-all cursor-pointer ${
                    darkMode
                      ? 'bg-indigo-950/60 border-indigo-400 ring-2 ring-indigo-500/25 text-white shadow-xs'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-800 text-indigo-300 flex items-center justify-center">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="block text-sm font-bold">حالت تاریک (شب)</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      کاهش خستگی چشم در شب
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* کارت ۳: اندازه نوشته‌های سایت */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Type className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    اندازه نوشته‌ها و خوانایی
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    فونت آفلاین Estedad FD با اعداد فارسی یکپارچه در کل سایت
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFontSizeMode?.('normal')}
                  className={`py-3.5 px-4 rounded-2xl border text-sm font-bold transition-all cursor-pointer ${
                    fontSizeMode === 'normal'
                      ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-primary-hex)] border-[var(--brand-soft-border)] ring-1 ring-[var(--brand-primary-hex)]/20'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  استاندارد (پیشنهادی)
                </button>

                <button
                  type="button"
                  onClick={() => setFontSizeMode?.('large')}
                  className={`py-3.5 px-4 rounded-2xl border text-base font-bold transition-all cursor-pointer ${
                    fontSizeMode === 'large'
                      ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-primary-hex)] border-[var(--brand-soft-border)] ring-1 ring-[var(--brand-primary-hex)]/20'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  درشت‌تر (+A)
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 text-sm">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  پیش‌نمایش خوانایی قیمت و متن:
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  ۲۸,۵۰۰ تومان
                </span>
              </div>
            </div>
          </div>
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
        {disputeTarget && (
          <motion.div
            key="dashboard-dispute-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MODAL_BACKDROP_TRANSITION}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
            onClick={() => !disputeSubmitting && setDisputeTarget(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={MODAL_PANEL_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitDispute}
              className="w-full max-w-md mx-auto rounded-2xl bg-white dark:bg-[#10182B] border border-slate-200 dark:border-slate-700/60 shadow-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      ثبت گزارش اختلاف مالی امانی
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      باکس: {disputeTarget.campaign_name} ({formatPrice(disputeTarget.total_cost)} تومان)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disputeSubmitting}
                  onClick={() => setDisputeTarget(null)}
                  aria-label="بستن پنجره ثبت اختلاف"
                  className="btn-close-modal w-8.5 h-8.5 rounded-xl shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  شرح مشکل یا دلیل ثبت اختلاف
                </label>
                <textarea
                  rows={4}
                  value={disputeReason}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDisputeReason(nextVal);
                    if (/[<>]/.test(nextVal)) {
                      setDisputeError('استفاده از کاراکترهای < و > مجاز نیست؛ لطفاً متن ساده بدون کد وارد کنید.');
                    } else if (disputeError) {
                      setDisputeError('');
                    }
                  }}
                  placeholder="مثلاً کالا تحویل داده نشده، مغایرت دارد یا سرگروه پاسخگو نیست..."
                  className={`w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 resize-none ${
                    disputeError
                      ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
                      : 'border-slate-200 dark:border-slate-700 focus:ring-rose-500/40 focus:border-rose-500'
                  }`}
                />
                {disputeError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 leading-relaxed">
                    {disputeError}
                  </p>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  با ثبت این گزارش، تسویه حساب با سرگروه تا زمان صدور حکم مدیریت قفل می‌شود.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={disputeSubmitting}
                  onClick={() => setDisputeTarget(null)}
                  className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={disputeSubmitting}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {disputeSubmitting ? 'در حال ثبت...' : 'ثبت گزارش اختلاف'}
                </button>
              </div>
            </motion.form>
          </motion.div>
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