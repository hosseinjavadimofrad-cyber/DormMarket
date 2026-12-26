import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  UserRound,
  Wallet,
  Package,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  LayoutDashboard,
  Receipt,
  Search,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Star,
  UserCheck,
  UserX,
  Trash2,
  Truck,
  BadgeCheck,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Building2,
  Download,
  Activity,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  formatPersianDateTime,
  extractDrfErrors,
  getCampaignStatusMeta,
  getCategoryMeta,
  getSmartCampaignImage,
  getSmartFallbackImage,
  WALLET_TX_META,
} from '../utils/helpers';
import { AdminStatsSkeleton } from './Skeletons';
import { FinancialTrendChart, CategoryDonutChart } from './admin/AdminCharts';
import ConfirmActionModal from './admin/ConfirmActionModal';
import LedgerAuditModal from './admin/LedgerAuditModal';

const ADMIN_TABS = [
  { id: 'overview', label: 'نمای کلی و نمودارها', icon: LayoutDashboard },
  { id: 'campaigns', label: 'مدیریت باکس‌ها', icon: Package },
  { id: 'disputes', label: 'حل اختلاف امانی', icon: ShieldAlert },
  { id: 'users', label: 'کاربران ثبت‌نامی', icon: Users },
  { id: 'transactions', label: 'گزارش تراکنش‌ها', icon: Receipt },
];

function ListSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3, 4, 5].map((row) => (
        <div
          key={row}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-2 flex-1">
            <div className="h-4 w-48 rounded-md bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-72 max-w-full rounded-md bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-7 w-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-8 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PaginationBar({ meta, onPageChange }) {
  if (!meta || meta.count <= 0) return null;
  const start = (meta.page - 1) * meta.page_size + 1;
  const end = Math.min(meta.page * meta.page_size, meta.count);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
        نمایش <span className="font-bold text-slate-800 dark:text-slate-200">{formatPrice(start)}</span> تا{' '}
        <span className="font-bold text-slate-800 dark:text-slate-200">{formatPrice(end)}</span> از{' '}
        <span className="font-bold text-slate-800 dark:text-slate-200">{formatPrice(meta.count)}</span> مورد
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
          قبلی
        </button>

        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
          صفحه {formatPrice(meta.page)} از {formatPrice(meta.total_pages)}
        </span>

        <button
          type="button"
          disabled={meta.page >= meta.total_pages}
          onClick={() => onPageChange(meta.page + 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          بعدی
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function EmptyStateCard({ icon, title, subtitle, hasFilters, onReset }) {
  const IconComp = icon;
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto mb-3.5 flex items-center justify-center">
        <IconComp className="w-6 h-6" />
      </div>
      <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">{title}</h4>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
        {subtitle}
      </p>
      {hasFilters && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-950 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          پاک کردن فیلترها
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard({ onBackToExplore, onDataChanged }) {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // آمار کلان و نمودارها
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  // تب مدیریت باکس‌ها
  const [campaignsData, setCampaignsData] = useState({
    results: [],
    count: 0,
    page: 1,
    page_size: 10,
    total_pages: 1,
  });
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campSearchInput, setCampSearchInput] = useState('');
  const [campSearch, setCampSearch] = useState('');
  const [campStatus, setCampStatus] = useState('');
  const [campCategory, setCampCategory] = useState('');
  const [campPage, setCampPage] = useState(1);

  // تب مدیریت کاربران
  const [usersData, setUsersData] = useState({
    results: [],
    count: 0,
    page: 1,
    page_size: 10,
    total_pages: 1,
    summary: { total_users: 0, active_users: 0, dormitories_count: 0, dormitories: [] },
  });
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearchInput, setUserSearchInput] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userDorm, setUserDorm] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userPage, setUserPage] = useState(1);

  // تب گزارش تراکنش‌ها
  const [txData, setTxData] = useState({
    results: [],
    count: 0,
    page: 1,
    page_size: 12,
    total_pages: 1,
    summary: { total_credit: 0, total_debit: 0 },
  });
  const [txLoading, setTxLoading] = useState(false);
  const [txSearchInput, setTxSearchInput] = useState('');
  const [txSearch, setTxSearch] = useState('');
  const [txType, setTxType] = useState('');
  const [txDirection, setTxDirection] = useState('');
  const [txPage, setTxPage] = useState(1);

  // تب حل اختلاف امانی
  const [disputes, setDisputes] = useState([]);
  const [disputesLoading, setDisputesLoading] = useState(false);
  const [disputeStatusFilter, setDisputeStatusFilter] = useState('OPEN');
  const [disputeNotes, setDisputeNotes] = useState({});
  const [resolvingDisputeId, setResolvingDisputeId] = useState(null);

  // پنجره تایید عملیات حساس
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // ابزارهای ممیزی سلامت مالی و خروجی اکسل (CSV)
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditData, setAuditData] = useState(null);
  const [healthData, setHealthData] = useState(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  const handleOpenLedgerAudit = async () => {
    setAuditOpen(true);
    setAuditLoading(true);
    try {
      const [auditRes, healthRes] = await Promise.all([
        api.get('/admin/ledger-audit/'),
        api.get('/health/'),
      ]);
      setAuditData(auditRes.data);
      setHealthData(healthRes.data);
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در اجرای ممیزی سلامت مالی.').message);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleExportCsv = async (kind) => {
    setExportingCsv(true);
    try {
      const endpoint =
        kind === 'campaigns' ? '/admin/export/campaigns/' : '/admin/export/transactions/';
      const res = await api.get(endpoint, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        kind === 'campaigns' ? 'dormmarket_campaigns.csv' : 'dormmarket_transactions.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(
        kind === 'campaigns'
          ? 'فایل اکسل (CSV) گزارش باکس‌ها دانلود شد.'
          : 'فایل اکسل (CSV) دفتر کل تراکنش‌ها دانلود شد.'
      );
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در دریافت خروجی اکسل (CSV).').message);
    } finally {
      setExportingCsv(false);
    }
  };

  const fetchDisputesList = useCallback(async () => {
    setDisputesLoading(true);
    try {
      const params = disputeStatusFilter ? `?status=${disputeStatusFilter}` : '';
      const res = await api.get(`/disputes/${params}`);
      setDisputes(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در دریافت لیست اختلاف‌های مالی.').message);
    } finally {
      setDisputesLoading(false);
    }
  }, [disputeStatusFilter]);

  useEffect(() => {
    if (activeTab === 'disputes') {
      Promise.resolve().then(() => fetchDisputesList());
    }
  }, [activeTab, fetchDisputesList]);

  const handleResolveDispute = async (dispute, decision) => {
    setResolvingDisputeId(dispute.id);
    try {
      const note = (disputeNotes[dispute.id] || '').trim();
      const res = await api.post(`/admin/disputes/${dispute.id}/resolve/`, {
        decision,
        admin_note: note,
      });
      toast.success(res.data?.detail || 'حکم اختلاف مالی با موفقیت ثبت شد.');
      setDisputeNotes((prev) => ({ ...prev, [dispute.id]: '' }));
      await Promise.all([fetchDisputesList(), fetchStats({ silent: true })]);
      onDataChanged?.();
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در ثبت حکم اختلاف مالی.').message);
    } finally {
      setResolvingDisputeId(null);
    }
  };

  const fetchStats = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setStatsLoading(true);
    }
    setErrorState(null);
    try {
      const res = await api.get('/campaigns/admin-stats/');
      setStats(res.data);
    } catch (err) {
      const status = err?.response?.status;
      const { message } = extractDrfErrors(
        err,
        status === 403
          ? 'شما دسترسی لازم برای مشاهده پنل مدیریت را ندارید.'
          : 'خطا در دریافت آمار مدیریت. لطفاً دوباره تلاش کنید.'
      );
      setErrorState({ status, message });
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchCampaignsList = useCallback(async () => {
    setCampaignsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(campPage));
      params.set('page_size', '10');
      if (campSearch.trim()) params.set('search', campSearch.trim());
      if (campStatus) params.set('status', campStatus);
      if (campCategory) params.set('category', campCategory);

      const res = await api.get(`/campaigns/admin/campaigns/?${params.toString()}`);
      setCampaignsData(res.data);
    } catch (err) {
      const { message } = extractDrfErrors(err, 'خطا در دریافت لیست باکس‌ها.');
      toast.error(message);
    } finally {
      setCampaignsLoading(false);
    }
  }, [campPage, campSearch, campStatus, campCategory]);

  const fetchUsersList = useCallback(async () => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(userPage));
      params.set('page_size', '10');
      if (userSearch.trim()) {
        params.set('q', userSearch.trim());
        params.set('search', userSearch.trim());
      }
      if (userDorm) params.set('dorm', userDorm);
      if (userStatus) params.set('status', userStatus);
      if (userRole) params.set('role', userRole);

      const res = await api.get(`/accounts/admin/users/?${params.toString()}`);
      setUsersData(res.data);
    } catch (err) {
      const { message } = extractDrfErrors(err, 'خطا در دریافت لیست کاربران.');
      toast.error(message);
    } finally {
      setUsersLoading(false);
    }
  }, [userPage, userSearch, userDorm, userStatus, userRole]);

  const fetchTransactionsList = useCallback(async () => {
    setTxLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(txPage));
      params.set('page_size', '12');
      if (txSearch.trim()) params.set('search', txSearch.trim());
      if (txType) params.set('type', txType);
      if (txDirection) params.set('direction', txDirection);

      const res = await api.get(`/accounts/admin/transactions/?${params.toString()}`);
      setTxData(res.data);
    } catch (err) {
      const { message } = extractDrfErrors(err, 'خطا در دریافت گزارش تراکنش‌ها.');
      toast.error(message);
    } finally {
      setTxLoading(false);
    }
  }, [txPage, txSearch, txType, txDirection]);

  // بارگذاری اولیه آمار
  useEffect(() => {
    Promise.resolve().then(() => fetchStats());
  }, [fetchStats]);

  // دیبانس جستجوها
  useEffect(() => {
    const timer = setTimeout(() => {
      setCampSearch(campSearchInput);
      setCampPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [campSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setUserSearch(userSearchInput);
      setUserPage(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [userSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTxSearch(txSearchInput);
      setTxPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [txSearchInput]);

  // واکشی داده‌های تب فعال
  useEffect(() => {
    if (errorState) return;
    if (activeTab === 'campaigns') {
      Promise.resolve().then(() => fetchCampaignsList());
    }
  }, [activeTab, errorState, fetchCampaignsList]);

  useEffect(() => {
    if (errorState) return;
    if (activeTab === 'users') {
      Promise.resolve().then(() => fetchUsersList());
    }
  }, [activeTab, errorState, fetchUsersList]);

  useEffect(() => {
    if (errorState) return;
    if (activeTab === 'transactions') {
      Promise.resolve().then(() => fetchTransactionsList());
    }
  }, [activeTab, errorState, fetchTransactionsList]);

  const handleRefreshCurrent = () => {
    if (activeTab === 'overview') {
      fetchStats();
    } else if (activeTab === 'campaigns') {
      fetchCampaignsList();
      fetchStats({ silent: true });
    } else if (activeTab === 'users') {
      fetchUsersList();
      fetchStats({ silent: true });
    } else if (activeTab === 'transactions') {
      fetchTransactionsList();
      fetchStats({ silent: true });
    }
  };

  // اجرای اکشن تاییدشده از پنجره ConfirmActionModal
  const handleExecuteConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'cancel_campaign') {
        const res = await api.delete(`/campaigns/${confirmState.target.id}/`);
        toast.success(res.data?.detail || 'باکس لغو شد و وجوه اعضا به کیف پولشان بازگشت.');
        await Promise.all([fetchCampaignsList(), fetchStats({ silent: true })]);
        onDataChanged?.();
      } else if (confirmState.type === 'mark_ready') {
        const res = await api.post(`/campaigns/${confirmState.target.id}/mark-ready/`);
        toast.success(res.data?.detail || 'وضعیت باکس به «آماده تحویل» تغییر یافت.');
        await Promise.all([fetchCampaignsList(), fetchStats({ silent: true })]);
        onDataChanged?.();
      } else if (confirmState.type === 'finalize_delivery') {
        const res = await api.post(`/campaigns/${confirmState.target.id}/confirm-delivery/`, {
          admin_finalize: true,
        });
        toast.success(res.data?.detail || 'تحویل نهایی تایید و تسویه با سرگروه انجام شد.');
        await Promise.all([fetchCampaignsList(), fetchStats({ silent: true })]);
        onDataChanged?.();
      } else if (confirmState.type === 'toggle_user') {
        const res = await api.post(`/accounts/admin/users/${confirmState.target.id}/toggle-active/`);
        toast.success(res.data?.detail || 'وضعیت حساب کاربر به‌روزرسانی شد.');
        await Promise.all([fetchUsersList(), fetchStats({ silent: true })]);
      }
      setConfirmState(null);
    } catch (err) {
      const { message } = extractDrfErrors(err, 'اجرای عملیات مدیریتی با خطا مواجه شد.');
      toast.error(message);
    } finally {
      setActionLoading(false);
    }
  };

  if (statsLoading && !stats) {
    return <AdminStatsSkeleton />;
  }

  if (errorState) {
    const isForbidden = errorState.status === 403;
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center shadow-lg">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
              isForbidden
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-500'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-500'
            }`}
          >
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            {isForbidden ? 'دسترسی غیرمجاز (۴۰۳)' : 'خطا در بارگذاری اطلاعات'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            {errorState.message}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!isForbidden && (
              <button
                type="button"
                onClick={() => fetchStats()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                تلاش مجدد
              </button>
            )}
            {onBackToExplore && (
              <button
                type="button"
                onClick={onBackToExplore}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold cursor-pointer transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                بازگشت به ویترین
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const inProgressCount =
    Number(stats?.waiting_pickup_campaigns || 0) + Number(stats?.ready_for_pickup_campaigns || 0);

  const statCards = [
    {
      title: 'مجموع موجودی کیف پول‌ها',
      amount: formatPrice(stats?.total_wallet),
      unit: 'تومان',
      hint: 'اعتبار در گردش حساب دانشجویان',
      icon: Wallet,
      cardBg:
        'bg-gradient-to-br from-indigo-50/95 via-white to-violet-50/85 dark:from-indigo-950/55 dark:via-[#10182B] dark:to-violet-950/35 border-indigo-200/85 dark:border-indigo-500/30',
      glowBg: 'bg-indigo-400/20 dark:bg-indigo-500/20',
      topBar: 'bg-gradient-to-l from-indigo-500 via-violet-500 to-purple-500',
      iconStyle:
        'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/35',
      valueColor: 'text-indigo-950 dark:text-white',
      hintBadge:
        'bg-indigo-100/85 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 border-indigo-200/75 dark:border-indigo-500/30',
    },
    {
      title: 'مجموع شارژ موفق بانکی',
      amount: formatPrice(stats?.total_transactions),
      unit: 'تومان',
      hint: 'واریزهای تاییدشده درگاه زرین‌پال',
      icon: CreditCard,
      cardBg:
        'bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/85 dark:from-emerald-950/55 dark:via-[#10182B] dark:to-teal-950/35 border-emerald-200/85 dark:border-emerald-500/30',
      glowBg: 'bg-emerald-400/20 dark:bg-emerald-500/20',
      topBar: 'bg-gradient-to-l from-emerald-500 via-teal-500 to-cyan-500',
      iconStyle:
        'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/35',
      valueColor: 'text-emerald-950 dark:text-white',
      hintBadge:
        'bg-emerald-100/85 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-200/75 dark:border-emerald-500/30',
    },
    {
      title: 'حجم تسویه‌شده با سرگروه‌ها',
      amount: formatPrice(stats?.total_settled_volume || 0),
      unit: 'تومان',
      hint: 'آزادسازی امانی پس از تایید تحویل',
      icon: TrendingUp,
      cardBg:
        'bg-gradient-to-br from-amber-50/95 via-white to-orange-50/85 dark:from-amber-950/50 dark:via-[#10182B] dark:to-orange-950/35 border-amber-200/90 dark:border-amber-500/30',
      glowBg: 'bg-amber-400/22 dark:bg-amber-500/20',
      topBar: 'bg-gradient-to-l from-amber-500 via-orange-500 to-rose-400',
      iconStyle:
        'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/35',
      valueColor: 'text-amber-950 dark:text-white',
      hintBadge:
        'bg-amber-100/85 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-200/80 dark:border-amber-500/30',
    },
    {
      title: 'کل دانشجویان ثبت‌نامی',
      amount: formatPrice(stats?.total_users),
      unit: 'نفر',
      hint: `${formatPrice(stats?.active_users ?? stats?.total_users)} حساب فعال • مشاهده لیست`,
      icon: Users,
      onClick: () => {
        setActiveTab('users');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      cardBg:
        'bg-gradient-to-br from-fuchsia-50/90 via-white to-purple-50/85 dark:from-fuchsia-950/45 dark:via-[#10182B] dark:to-violet-950/35 border-fuchsia-200/85 dark:border-fuchsia-500/30',
      glowBg: 'bg-fuchsia-400/20 dark:bg-fuchsia-500/20',
      topBar: 'bg-gradient-to-l from-violet-500 via-fuchsia-500 to-pink-500',
      iconStyle:
        'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-fuchsia-500/35',
      valueColor: 'text-fuchsia-950 dark:text-white',
      hintBadge:
        'bg-fuchsia-100/80 dark:bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-200/75 dark:border-fuchsia-500/30',
    },
    {
      title: 'باکس‌های فعال و در جریان',
      amount: formatPrice(stats?.active_campaigns),
      unit: 'فعال',
      hint: `${formatPrice(inProgressCount)} باکس در انتظار خرید یا تحویل`,
      icon: Package,
      cardBg:
        'bg-gradient-to-br from-sky-50/95 via-white to-cyan-50/85 dark:from-sky-950/50 dark:via-[#10182B] dark:to-cyan-950/35 border-sky-200/85 dark:border-sky-500/30',
      glowBg: 'bg-sky-400/20 dark:bg-sky-500/20',
      topBar: 'bg-gradient-to-l from-sky-500 via-cyan-500 to-blue-500',
      iconStyle:
        'bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-lg shadow-sky-500/35',
      valueColor: 'text-sky-950 dark:text-white',
      hintBadge:
        'bg-sky-100/85 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-200/75 dark:border-sky-500/30',
    },
    {
      title: 'باکس‌های تحویل و تسویه‌شده',
      amount: formatPrice(stats?.delivered_campaigns || 0),
      unit: 'باکس',
      hint: `${formatPrice(stats?.expired_campaigns || 0)} باکس منقضی‌شده و بازگشت وجه`,
      icon: CheckCircle2,
      cardBg:
        'bg-gradient-to-br from-teal-50/95 via-white to-emerald-50/85 dark:from-teal-950/50 dark:via-[#10182B] dark:to-emerald-950/35 border-teal-200/85 dark:border-teal-500/30',
      glowBg: 'bg-teal-400/20 dark:bg-teal-500/20',
      topBar: 'bg-gradient-to-l from-teal-500 via-emerald-500 to-green-500',
      iconStyle:
        'bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-500/35',
      valueColor: 'text-teal-950 dark:text-white',
      hintBadge:
        'bg-teal-100/85 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border-teal-200/75 dark:border-teal-500/30',
    },
  ];

  const hasCampFilters = Boolean(campSearchInput.trim() || campStatus || campCategory);
  const hasUserFilters = Boolean(userSearchInput.trim() || userDorm || userStatus || userRole);
  const hasTxFilters = Boolean(txSearchInput.trim() || txType || txDirection);

  const isCurrentRefreshing =
    (activeTab === 'overview' && statsLoading) ||
    (activeTab === 'campaigns' && campaignsLoading) ||
    (activeTab === 'users' && usersLoading) ||
    (activeTab === 'transactions' && txLoading);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 space-y-6 tracking-normal">
      {/* هدر پنل مدیریت */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            پنل عملیاتی مدیریت DormMarket
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            مدیریت کلان، آمار و نظارت مالی
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            تحلیل زنده گردش مالی، مدیریت چرخه امانی باکس‌ها، کاربران و دفتر کل تراکنش‌ها
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenLedgerAudit}
            className="btn-secondary h-10 px-3.5 rounded-xl text-xs whitespace-nowrap"
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>ممیزی سلامت مالی</span>
          </button>

          <button
            type="button"
            onClick={() => handleExportCsv(activeTab === 'campaigns' ? 'campaigns' : 'transactions')}
            disabled={exportingCsv}
            className="btn-secondary h-10 px-3.5 rounded-xl text-xs whitespace-nowrap disabled:opacity-60"
            title={
              activeTab === 'campaigns'
                ? 'دانلود فایل اکسل فارسی (CSV) گزارش باکس‌ها'
                : 'دانلود فایل اکسل فارسی (CSV) دفتر کل تراکنش‌ها'
            }
          >
            <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>
              {activeTab === 'campaigns' ? 'خروجی اکسل باکس‌ها' : 'خروجی اکسل تراکنش‌ها'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRefreshCurrent}
            disabled={isCurrentRefreshing}
            className="btn-secondary h-10 px-3.5 rounded-xl text-xs whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCurrentRefreshing ? 'animate-spin' : ''}`} />
            <span>به‌روزرسانی</span>
          </button>
        </div>
      </div>

      {/* نوار ۵ تب عملیاتی */}
      <div className="ui-tab-rail">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-1">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const openCount = Number(stats?.open_disputes_count || 0);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'ui-tab-active'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.id === 'disputes' && openCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                    {openCount.toLocaleString('fa-IR')}
                  </span>
                )}
                {tab.id === 'users' && Number(stats?.total_users || 0) > 0 && (
                  <span
                    className={`min-w-[20px] h-[18px] px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300'
                    }`}
                  >
                    {Number(stats?.total_users || 0).toLocaleString('fa-IR')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= تب ۱: نمای کلی و نمودارها ================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              const isClickable = typeof card.onClick === 'function';
              return (
                <div
                  key={card.title}
                  onClick={card.onClick}
                  role={isClickable ? 'button' : undefined}
                  tabIndex={isClickable ? 0 : undefined}
                  onKeyDown={
                    isClickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            card.onClick();
                          }
                        }
                      : undefined
                  }
                  className={`group relative rounded-3xl border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden ${card.cardBg} ${
                    isClickable ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className={`h-1.5 w-full ${card.topBar}`} />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -bottom-10 -left-10 w-32 h-32 rounded-full blur-2xl transition-opacity duration-300 opacity-75 group-hover:opacity-100 ${card.glowBg}`}
                  />
                  <div className="relative z-10 p-5 sm:p-6 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        {card.title}
                      </p>
                      <p
                        className={`text-2xl sm:text-3xl font-black tracking-tight leading-none flex flex-wrap items-baseline gap-1.5 ${card.valueColor}`}
                      >
                        <span dir="ltr" className="inline-block tabular-nums">
                          {card.amount}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                          {card.unit}
                        </span>
                      </p>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-bold tabular-nums ${card.hintBadge}`}
                      >
                        {card.hint}
                      </span>
                    </div>
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${card.iconStyle}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 min-w-0">
              <FinancialTrendChart data={stats?.daily_financials || []} />
            </div>
            <div className="xl:col-span-5 min-w-0">
              <CategoryDonutChart
                categoryBreakdown={stats?.category_breakdown || []}
                statusBreakdown={stats?.status_breakdown || []}
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= تب ۲: مدیریت باکس‌ها ================= */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          {/* نوار جستجو و فیلتر باکس‌ها */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={campSearchInput}
                  onChange={(e) => setCampSearchInput(e.target.value)}
                  placeholder="جستجوی نام باکس، سرگروه، موبایل یا خوابگاه..."
                  className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={campStatus}
                  onChange={(e) => {
                    setCampStatus(e.target.value);
                    setCampPage(1);
                  }}
                  aria-label="فیلتر وضعیت باکس"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه وضعیت‌ها</option>
                  <option value="open">در حال عضوگیری</option>
                  <option value="completed">تکمیل ظرفیت</option>
                  <option value="ready_for_pickup">آماده تحویل</option>
                  <option value="delivered">تحویل و تسویه‌شده</option>
                  <option value="expired">منقضی‌شده</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={campCategory}
                  onChange={(e) => {
                    setCampCategory(e.target.value);
                    setCampPage(1);
                  }}
                  aria-label="فیلتر دسته‌بندی باکس"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه دسته‌ها</option>
                  <option value="food">خوراکی</option>
                  <option value="cleaning">شوینده</option>
                  <option value="stationery">لوازم‌التحریر</option>
                  <option value="other">متفرقه</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                {hasCampFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setCampSearchInput('');
                      setCampSearch('');
                      setCampStatus('');
                      setCampCategory('');
                      setCampPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    حذف فیلتر
                  </button>
                )}
                <span className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold tabular-nums shrink-0">
                  {formatPrice(campaignsData.count)} باکس
                </span>
              </div>
            </div>
          </div>

          {campaignsLoading ? (
            <ListSkeleton />
          ) : campaignsData.results.length === 0 ? (
            <EmptyStateCard
              icon={Package}
              title="باکسی مطابق فیلتر انتخابی یافت نشد"
              subtitle="می‌توانید عبارت جستجو یا فیلترهای وضعیت و دسته‌بندی را تغییر دهید."
              hasFilters={hasCampFilters}
              onReset={() => {
                setCampSearchInput('');
                setCampSearch('');
                setCampStatus('');
                setCampCategory('');
                setCampPage(1);
              }}
            />
          ) : (
            <>
              {/* جدول دسکتاپ باکس‌ها */}
              <div className="hidden lg:block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-4">عنوان باکس و دسته</th>
                        <th className="py-3.5 px-4">سرگروه و خوابگاه</th>
                        <th className="py-3.5 px-4">ظرفیت و مبلغ کل</th>
                        <th className="py-3.5 px-4">وضعیت</th>
                        <th className="py-3.5 px-4 text-left">عملیات مدیریتی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                      {campaignsData.results.map((camp) => {
                        const statusMeta = getCampaignStatusMeta(camp.status);
                        const catMeta = getCategoryMeta(camp.category);
                        const reservedShares = Math.max(
                          0,
                          Number(camp.total_capacity || 0) - Number(camp.remaining_capacity || 0)
                        );
                        const fillPct = camp.total_capacity
                          ? Math.min(100, Math.round((reservedShares / camp.total_capacity) * 100))
                          : 0;

                        return (
                          <tr
                            key={camp.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-3.5 px-4 max-w-[290px]">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={getSmartCampaignImage(camp)}
                                  alt={camp.product_name}
                                  loading="lazy"
                                  onError={(e) => {
                                    const fb = getSmartFallbackImage(camp);
                                    if (!e.currentTarget.dataset.fb) {
                                      e.currentTarget.dataset.fb = '1';
                                      e.currentTarget.src = fb;
                                    }
                                  }}
                                  className="w-11 h-11 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700/80 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-slate-900 dark:text-white truncate">
                                    {camp.product_name}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold">
                                      {catMeta.shortLabel}
                                    </span>
                                    <span className="tabular-nums">
                                      {formatPersianDateTime(camp.created_at)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                {camp.leader_name}
                              </p>
                              <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                <span>{camp.leader_dorm || '---'}</span>
                                {camp.leader_phone && (
                                  <span dir="ltr" className="tabular-nums font-medium">
                                    {camp.leader_phone}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 min-w-[180px]">
                              <div className="flex items-center justify-between text-[11px] font-bold tabular-nums mb-1">
                                <span className="text-slate-800 dark:text-slate-200">
                                  <span dir="ltr" className="inline-block tabular-nums">
                                    {formatPrice(camp.gross_price)}
                                  </span>{' '}
                                  تومان
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {formatPrice(reservedShares)} / {formatPrice(camp.total_capacity)} سهم
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-indigo-500"
                                  style={{ width: `${fillPct}%` }}
                                />
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${statusMeta.softClass}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                {statusMeta.label}
                              </span>
                              {(camp.status === 'ready_for_pickup' || camp.status === 'delivered') && (
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 tabular-nums">
                                  تایید دریافت: {formatPrice(camp.received_count)} از{' '}
                                  {formatPrice(camp.active_participants_count)} عضو
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-1.5">
                                {camp.status === 'completed' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmState({
                                        type: 'mark_ready',
                                        target: camp,
                                        tone: 'primary',
                                        title: 'تغییر وضعیت به «آماده تحویل»',
                                        description: `آیا مطمئن هستید باکس «${camp.product_name}» را به وضعیت «خریداری‌شده و آماده تحویل» منتقل کنید؟ به تمام اعضا اعلان ارسال می‌شود.`,
                                        confirmText: 'بله، آماده تحویل است',
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/80 font-bold hover:bg-sky-100 dark:hover:bg-sky-950 cursor-pointer transition-colors"
                                  >
                                    <Truck className="w-3.5 h-3.5" />
                                    آماده تحویل
                                  </button>
                                )}

                                {camp.status === 'ready_for_pickup' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmState({
                                        type: 'finalize_delivery',
                                        target: camp,
                                        tone: 'warning',
                                        title: 'تایید تحویل و تسویه اضطراری',
                                        description: `با تایید این عملیات، تحویل باکس «${camp.product_name}» به‌صورت اضطراری نهایی شده و کل مبلغ جمع‌آوری‌شده به‌صورت اتمیک به کیف پول سرگروه (${camp.leader_name}) واریز می‌شود.`,
                                        confirmText: 'تایید تحویل و تسویه',
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 font-bold hover:bg-amber-100 dark:hover:bg-amber-950 cursor-pointer transition-colors"
                                  >
                                    <BadgeCheck className="w-3.5 h-3.5" />
                                    تسویه اضطراری
                                  </button>
                                )}

                                {camp.status !== 'delivered' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmState({
                                        type: 'cancel_campaign',
                                        target: camp,
                                        tone: 'danger',
                                        title: 'لغو اضطراری و بازگشت وجه اعضا',
                                        description: `آیا از لغو و حذف اضطراری باکس «${camp.product_name}» مطمئن هستید؟ مبالغ تمام خریداران به‌صورت اتمیک به کیف پولشان برگشت داده می‌شود و این عملیات قابل بازگشت نیست.`,
                                        confirmText: 'لغو و بازگشت وجه',
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 font-bold hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    لغو اضطراری
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-bold">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    تسویه‌شده
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* کارت‌های موبایل باکس‌ها (بدون اسکرول افقی) */}
              <div className="lg:hidden space-y-3">
                {campaignsData.results.map((camp) => {
                  const statusMeta = getCampaignStatusMeta(camp.status);
                  const catMeta = getCategoryMeta(camp.category);
                  const reservedShares = Math.max(
                    0,
                    Number(camp.total_capacity || 0) - Number(camp.remaining_capacity || 0)
                  );
                  const fillPct = camp.total_capacity
                    ? Math.min(100, Math.round((reservedShares / camp.total_capacity) * 100))
                    : 0;

                  return (
                    <div
                      key={camp.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={getSmartCampaignImage(camp)}
                            alt={camp.product_name}
                            loading="lazy"
                            onError={(e) => {
                              const fb = getSmartFallbackImage(camp);
                              if (!e.currentTarget.dataset.fb) {
                                e.currentTarget.dataset.fb = '1';
                                e.currentTarget.src = fb;
                              }
                            }}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700/80 shrink-0"
                          />
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {camp.product_name}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {catMeta.label} • سرگروه: {camp.leader_name}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold shrink-0 ${statusMeta.softClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-950/50 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800">
                        <div>
                          <span className="text-[11px] text-slate-400">قیمت کل</span>
                          <p className="font-bold text-slate-900 dark:text-white">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {formatPrice(camp.gross_price)}
                            </span>{' '}
                            تومان
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400">ظرفیت پرشده</span>
                          <p className="font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatPrice(reservedShares)} از {formatPrice(camp.total_capacity)} ({formatPrice(fillPct)}٪)
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {camp.status === 'completed' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                type: 'mark_ready',
                                target: camp,
                                tone: 'primary',
                                title: 'تغییر وضعیت به «آماده تحویل»',
                                description: `آیا مطمئن هستید باکس «${camp.product_name}» را به وضعیت «آماده تحویل» منتقل کنید؟`,
                                confirmText: 'بله، آماده تحویل است',
                              })
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/80 text-xs font-bold cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            آماده تحویل
                          </button>
                        )}

                        {camp.status === 'ready_for_pickup' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                type: 'finalize_delivery',
                                target: camp,
                                tone: 'warning',
                                title: 'تایید تحویل و تسویه اضطراری',
                                description: `تحویل باکس «${camp.product_name}» نهایی شده و مبلغ به کیف پول سرگروه (${camp.leader_name}) واریز می‌شود.`,
                                confirmText: 'تایید و تسویه',
                              })
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 text-xs font-bold cursor-pointer"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" />
                            تسویه اضطراری
                          </button>
                        )}

                        {camp.status !== 'delivered' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                type: 'cancel_campaign',
                                target: camp,
                                tone: 'danger',
                                title: 'لغو اضطراری باکس',
                                description: `باکس «${camp.product_name}» حذف شده و وجوه تمام اعضا به کیف پولشان بازگردانده می‌شود.`,
                                confirmText: 'لغو و بازگشت وجه',
                              })
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            لغو اضطراری
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <PaginationBar meta={campaignsData} onPageChange={(p) => setCampPage(p)} />
            </>
          )}
        </div>
      )}

      {/* ================= تب ۳: کاربران ثبت‌نامی ================= */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* نوار جستجو و فیلتر کاربران (با فیلتر خوابگاه، وضعیت و نقش) */}
          <div className="rounded-2xl bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={userSearchInput}
                  onChange={(e) => setUserSearchInput(e.target.value)}
                  placeholder="جستجوی نام، موبایل، خوابگاه یا شماره اتاق..."
                  className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={userDorm}
                  onChange={(e) => {
                    setUserDorm(e.target.value);
                    setUserPage(1);
                  }}
                  aria-label="فیلتر خوابگاه"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه خوابگاه‌ها</option>
                  {(usersData.summary?.dormitories || []).map((dorm) => (
                    <option key={dorm} value={dorm}>
                      {dorm}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={userRole}
                  onChange={(e) => {
                    setUserRole(e.target.value);
                    setUserPage(1);
                  }}
                  aria-label="فیلتر نقش کاربری"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه نقش‌ها</option>
                  <option value="student">دانشجویان</option>
                  <option value="admin">مدیران</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={userStatus}
                  onChange={(e) => {
                    setUserStatus(e.target.value);
                    setUserPage(1);
                  }}
                  aria-label="فیلتر وضعیت حساب"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه وضعیت‌ها</option>
                  <option value="active">حساب‌های فعال</option>
                  <option value="inactive">حساب‌های غیرفعال</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-1.5">
                {hasUserFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserSearchInput('');
                      setUserSearch('');
                      setUserDorm('');
                      setUserStatus('');
                      setUserRole('');
                      setUserPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    حذف
                  </button>
                )}
                <button
                  type="button"
                  onClick={fetchUsersList}
                  disabled={usersLoading}
                  title="بروزرسانی لیست کاربران"
                  className="h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
                </button>
                <span className="px-2.5 py-2 rounded-xl bg-fuchsia-50 dark:bg-fuchsia-950/50 border border-fuchsia-200/70 dark:border-fuchsia-500/30 text-fuchsia-700 dark:text-fuchsia-300 text-xs font-bold tabular-nums shrink-0">
                  <span dir="ltr" className="inline-block">
                    {formatPrice(usersData.count)}
                  </span>{' '}
                  کاربر
                </span>
              </div>
            </div>
          </div>

          {usersLoading ? (
            <ListSkeleton />
          ) : usersData.results.length === 0 ? (
            <EmptyStateCard
              icon={Users}
              title="کاربری با این مشخصات پیدا نشد"
              subtitle="عبارت جستجو یا فیلتر خوابگاه، وضعیت و نقش کاربری را تغییر دهید."
              hasFilters={hasUserFilters}
              onReset={() => {
                setUserSearchInput('');
                setUserSearch('');
                setUserDorm('');
                setUserStatus('');
                setUserRole('');
                setUserPage(1);
              }}
            />
          ) : (
            <>
              {/* جدول دسکتاپ کاربران */}
              <div className="hidden lg:block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-4">کاربر و نقش</th>
                        <th className="py-3.5 px-4">تماس و محل اقامت</th>
                        <th className="py-3.5 px-4">موجودی کیف پول</th>
                        <th className="py-3.5 px-4">فعالیت و امتیاز اعتماد</th>
                        <th className="py-3.5 px-4">وضعیت</th>
                        <th className="py-3.5 px-4 text-left">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                      {usersData.results.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        const isProtectedSuperuser = u.is_superuser && !currentUser?.is_superuser;
                        const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim() || 'دانشجو';

                        return (
                          <tr
                            key={u.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${
                                    u.is_staff || u.is_superuser
                                      ? 'bg-gradient-to-br from-violet-500 to-fuchsia-600'
                                      : 'bg-gradient-to-br from-indigo-500 to-sky-500'
                                  }`}
                                >
                                  <UserRound className="w-4 h-4 shrink-0" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {fullName}
                                    </span>
                                    {(u.is_staff || u.is_superuser) && (
                                      <span className="px-2 py-0.5 rounded-full bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-200 border border-fuchsia-200/80 dark:border-fuchsia-500/35 text-[10px] font-bold">
                                        {u.is_superuser ? 'مدیر ارشد' : 'مدیر'}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                                    عضویت: {formatPersianDateTime(u.date_joined)}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {u.phone_number}
                                </span>
                              </p>
                              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-500/15 border border-sky-200/75 dark:border-sky-500/30 text-sky-800 dark:text-sky-200 text-[11px] font-semibold">
                                <Building2 className="w-3 h-3 shrink-0" />
                                {u.dormitory_name || '---'} • اتاق {u.room_number || '---'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 dark:text-white">
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {formatPrice(u.wallet_balance)}
                                </span>{' '}
                                تومان
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold">
                                  {formatPrice(u.created_campaigns_count)} باکس
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold">
                                  {formatPrice(u.participations_count)} مشارکت
                                </span>
                                {u.rating_count > 0 && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    {Number(u.rating_avg).toLocaleString('fa-IR')} ({formatPrice(u.rating_count)})
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              {u.is_active ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70 text-[11px] font-bold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  فعال
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/70 text-[11px] font-bold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  غیرفعال
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-left">
                              {isSelf ? (
                                <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-bold">
                                  حساب فعلی شما
                                </span>
                              ) : isProtectedSuperuser ? (
                                <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-bold">
                                  محافظت‌شده
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      type: 'toggle_user',
                                      target: u,
                                      tone: u.is_active ? 'danger' : 'primary',
                                      title: u.is_active ? 'غیرفعال‌سازی حساب کاربری' : 'فعال‌سازی مجدد حساب کاربری',
                                      description: u.is_active
                                        ? `آیا مطمئن هستید حساب کاربری «${fullName}» (${u.phone_number}) غیرفعال شود؟ این کاربر تا زمان فعال‌سازی مجدد امکان ورود به سیستم را نخواهد داشت.`
                                        : `آیا مطمئن هستید حساب کاربری «${fullName}» (${u.phone_number}) مجدداً فعال شود؟`,
                                      confirmText: u.is_active ? 'غیرفعال کردن حساب' : 'فعال کردن حساب',
                                    })
                                  }
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                                    u.is_active
                                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 hover:bg-rose-100 dark:hover:bg-rose-950'
                                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-950'
                                  }`}
                                >
                                  {u.is_active ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5" />
                                      غیرفعال‌سازی
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" />
                                      فعال‌سازی
                                    </>
                                  )}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* کارت‌های موبایل کاربران */}
              <div className="lg:hidden space-y-3">
                {usersData.results.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isProtectedSuperuser = u.is_superuser && !currentUser?.is_superuser;
                  const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim() || 'دانشجو';

                  return (
                    <div
                      key={u.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${
                              u.is_staff || u.is_superuser
                                ? 'bg-gradient-to-br from-violet-500 to-fuchsia-600'
                                : 'bg-gradient-to-br from-indigo-500 to-sky-500'
                            }`}
                          >
                            <UserRound className="w-4 h-4 shrink-0" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {fullName}
                              </h4>
                              {(u.is_staff || u.is_superuser) && (
                                <span className="px-2 py-0.5 rounded-full bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-200 text-[10px] font-bold">
                                  {u.is_superuser ? 'مدیر ارشد' : 'مدیر'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              <span dir="ltr" className="inline-block tabular-nums">
                                {u.phone_number}
                              </span>
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                            u.is_active
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {u.is_active ? 'فعال' : 'غیرفعال'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-950/50 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800">
                        <div>
                          <span className="text-[11px] text-slate-400">کیف پول</span>
                          <p className="font-bold text-slate-900 dark:text-white">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {formatPrice(u.wallet_balance)}
                            </span>{' '}
                            تومان
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400">خوابگاه</span>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {u.dormitory_name || '---'} ({u.room_number || '---'})
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>
                          {formatPrice(u.created_campaigns_count)} باکس • {formatPrice(u.participations_count)} مشارکت
                        </span>
                        {!isSelf && !isProtectedSuperuser ? (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                type: 'toggle_user',
                                target: u,
                                tone: u.is_active ? 'danger' : 'primary',
                                title: u.is_active ? 'غیرفعال‌سازی حساب کاربری' : 'فعال‌سازی حساب کاربری',
                                description: u.is_active
                                  ? `حساب «${fullName}» غیرفعال شده و امکان ورود نخواهد داشت.`
                                  : `حساب «${fullName}» مجدداً فعال می‌شود.`,
                                confirmText: u.is_active ? 'غیرفعال کردن' : 'فعال کردن',
                              })
                            }
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                              u.is_active
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {u.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                          </button>
                        ) : (
                          <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold">
                            {isSelf ? 'حساب شما' : 'محافظت‌شده'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <PaginationBar meta={usersData} onPageChange={(p) => setUserPage(p)} />
            </>
          )}
        </div>
      )}

      {/* ================= تب ۴: گزارش تراکنش‌ها ================= */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          {/* خلاصه مالی فیلتر جاری */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  مجموع واریزها (بر اساس فیلتر فعلی)
                </p>
                <p className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 flex items-baseline gap-1.5">
                  <span dir="ltr" className="inline-block tabular-nums">
                    +{formatPrice(txData.summary?.total_credit || 0)}
                  </span>
                  <span className="text-xs font-bold">تومان</span>
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-5 h-5" />
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  مجموع برداشت‌ها (بر اساس فیلتر فعلی)
                </p>
                <p className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 mt-1 flex items-baseline gap-1.5">
                  <span dir="ltr" className="inline-block tabular-nums">
                    -{formatPrice(txData.summary?.total_debit || 0)}
                  </span>
                  <span className="text-xs font-bold">تومان</span>
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200/70 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* نوار جستجو و فیلتر تراکنش‌ها */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={txSearchInput}
                  onChange={(e) => setTxSearchInput(e.target.value)}
                  placeholder="جستجوی نام کاربر، موبایل، شرح یا کد پیگیری..."
                  className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={txType}
                  onChange={(e) => {
                    setTxType(e.target.value);
                    setTxPage(1);
                  }}
                  aria-label="فیلتر نوع تراکنش"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه انواع تراکنش</option>
                  <option value="topup">شارژ زرین‌پال</option>
                  <option value="reserve">رزرو سهم باکس</option>
                  <option value="refund">بازگشت وجه</option>
                  <option value="payout">تسویه سرگروه</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={txDirection}
                  onChange={(e) => {
                    setTxDirection(e.target.value);
                    setTxPage(1);
                  }}
                  aria-label="فیلتر جهت تراکنش"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="">همه جهت‌ها</option>
                  <option value="credit">واریز (+)</option>
                  <option value="debit">برداشت (-)</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                {hasTxFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setTxSearchInput('');
                      setTxSearch('');
                      setTxType('');
                      setTxDirection('');
                      setTxPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    حذف فیلتر
                  </button>
                )}
                <span className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold tabular-nums shrink-0">
                  {formatPrice(txData.count)} تراکنش
                </span>
              </div>
            </div>
          </div>

          {txLoading ? (
            <ListSkeleton />
          ) : txData.results.length === 0 ? (
            <EmptyStateCard
              icon={Receipt}
              title="تراکنشی در دفتر کل یافت نشد"
              subtitle="هنوز تراکنشی مطابق فیلترهای انتخابی ثبت نشده است."
              hasFilters={hasTxFilters}
              onReset={() => {
                setTxSearchInput('');
                setTxSearch('');
                setTxType('');
                setTxDirection('');
                setTxPage(1);
              }}
            />
          ) : (
            <>
              {/* جدول دسکتاپ تراکنش‌ها */}
              <div className="hidden lg:block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-4">کاربر</th>
                        <th className="py-3.5 px-4">نوع تراکنش</th>
                        <th className="py-3.5 px-4">شرح و کد پیگیری</th>
                        <th className="py-3.5 px-4">تاریخ ثبت</th>
                        <th className="py-3.5 px-4 text-left">مبلغ و مانده</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                      {txData.results.map((tx) => {
                        const meta = WALLET_TX_META[tx.transaction_type] || WALLET_TX_META.topup;
                        const isCredit = tx.direction === 'credit';

                        return (
                          <tr
                            key={tx.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {tx.user_name}
                              </p>
                              <p dir="ltr" className="text-right text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                                {tx.user_phone}
                              </p>
                            </td>

                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 max-w-[300px]">
                              <p className="font-medium text-slate-700 dark:text-slate-200 line-clamp-2">
                                {tx.description}
                              </p>
                              {tx.reference_code && (
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                                  کد مرجع:{' '}
                                  <span dir="ltr" className="inline-block font-semibold">
                                    {tx.reference_code}
                                  </span>
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                              {formatPersianDateTime(tx.created_at)}
                            </td>

                            <td className="py-3.5 px-4 text-left whitespace-nowrap">
                              <p
                                className={`font-bold ${
                                  isCredit
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {isCredit ? '+' : '-'}
                                  {formatPrice(tx.amount)}
                                </span>{' '}
                                تومان
                              </p>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                مانده:{' '}
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {formatPrice(tx.balance_after)}
                                </span>{' '}
                                تومان
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* کارت‌های موبایل تراکنش‌ها */}
              <div className="lg:hidden space-y-3">
                {txData.results.map((tx) => {
                  const meta = WALLET_TX_META[tx.transaction_type] || WALLET_TX_META.topup;
                  const isCredit = tx.direction === 'credit';

                  return (
                    <div
                      key={tx.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <p className="text-xs font-bold text-slate-900 dark:text-white mt-1.5">
                            {tx.user_name}{' '}
                            <span dir="ltr" className="inline-block text-slate-400 font-medium tabular-nums">
                              ({tx.user_phone})
                            </span>
                          </p>
                        </div>

                        <div className="text-left shrink-0 tabular-nums">
                          <p
                            className={`text-sm font-bold ${
                              isCredit
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            <span dir="ltr" className="inline-block tabular-nums">
                              {isCredit ? '+' : '-'}
                              {formatPrice(tx.amount)}
                            </span>{' '}
                            تومان
                          </p>
                          <p className="text-[10px] text-slate-400">
                            مانده:{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              {formatPrice(tx.balance_after)}
                            </span>{' '}
                            تومان
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {tx.description}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 tabular-nums">
                        <span>{formatPersianDateTime(tx.created_at)}</span>
                        {tx.reference_code && (
                          <span dir="ltr" className="font-semibold">
                            {tx.reference_code}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <PaginationBar meta={txData} onPageChange={(p) => setTxPage(p)} />
            </>
          )}
        </div>
      )}

      {/* ================= تب اختصاصی: حل اختلاف امانی ================= */}
      {activeTab === 'disputes' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-700/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'OPEN', label: 'اختلاف‌های باز' },
                { id: 'REFUNDED_BUYER', label: 'بازگشت وجه به خریدار' },
                { id: 'RELEASED_LEADER', label: 'آزادسازی برای سرگروه' },
                { id: '', label: 'همه موارد' },
              ].map((f) => (
                <button
                  key={f.id || 'all'}
                  type="button"
                  onClick={() => setDisputeStatusFilter(f.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    disputeStatusFilter === f.id
                      ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={fetchDisputesList}
              className="btn-secondary h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${disputesLoading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
          </div>

          {disputesLoading ? (
            <ListSkeleton />
          ) : disputes.length === 0 ? (
            <EmptyStateCard
              icon={ShieldCheck}
              title="اختلاف مالی در این دسته وجود ندارد"
              subtitle="تمام تراکنش‌های امانی در وضعیت عادی و تحت نظارت سامانه قرار دارند."
              hasFilters={Boolean(disputeStatusFilter)}
              onReset={() => setDisputeStatusFilter('')}
            />
          ) : (
            <div className="space-y-4">
              {disputes.map((d) => {
                const isOpen = d.status === 'OPEN';
                const statusBadge =
                  d.status === 'OPEN'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-700'
                    : d.status === 'REFUNDED_BUYER'
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-700'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700';

                return (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-700/50 p-5 shadow-sm space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-400 tabular-nums">
                            اختلاف #{d.id}
                          </span>
                          <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                            {d.campaign_name}
                          </h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge}`}>
                            {d.status_display}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>خریدار: <strong className="text-slate-700 dark:text-slate-200">{d.opened_by_name}</strong>{d.opened_by_phone ? ` (${d.opened_by_phone})` : ''}</span>
                          <span>سرگروه: <strong className="text-slate-700 dark:text-slate-200">{d.leader_name}</strong>{d.leader_phone ? ` (${d.leader_phone})` : ''}</span>
                          <span>
                            مبلغ مورد اختلاف:{' '}
                            <strong className="text-rose-600 dark:text-rose-400">
                              <span dir="ltr" className="inline-block tabular-nums">
                                {formatPrice(d.disputed_amount)}
                              </span>{' '}
                              تومان
                            </strong>{' '}
                            (
                            <span dir="ltr" className="inline-block tabular-nums">
                              {formatPrice(d.reserved_shares)}
                            </span>{' '}
                            سهم)
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {formatPersianDateTime(d.created_at)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                        گزارش خریدار:
                      </p>
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                        {d.reason}
                      </p>
                    </div>

                    {isOpen ? (
                      <div className="space-y-3 pt-1">
                        <textarea
                          rows={2}
                          value={disputeNotes[d.id] || ''}
                          onChange={(e) =>
                            setDisputeNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                          }
                          placeholder="توضیح مدیر برای ثبت در پرونده و حکم نهایی (اختیاری)..."
                          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
                        />
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={resolvingDisputeId === d.id}
                            onClick={() => handleResolveDispute(d, 'refund_buyer')}
                            className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>بازگشت وجه به خریدار</span>
                          </button>
                          <button
                            type="button"
                            disabled={resolvingDisputeId === d.id}
                            onClick={() => handleResolveDispute(d, 'release_leader')}
                            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>آزادسازی به نفع سرگروه</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span>
                          حکم صادرشده توسط <strong className="text-slate-700 dark:text-slate-200">{d.resolved_by_name || 'مدیریت'}</strong>
                          {d.admin_note ? ` — توضیح: ${d.admin_note}` : ''}
                        </span>
                        {d.resolved_at && (
                          <span className="tabular-nums">{formatPersianDateTime(d.resolved_at)}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* پنجره تایید امن عملیات حساس */}
      <ConfirmActionModal
        isOpen={Boolean(confirmState)}
        onClose={() => !actionLoading && setConfirmState(null)}
        onConfirm={handleExecuteConfirmedAction}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmText={confirmState?.confirmText || 'تایید'}
        tone={confirmState?.tone || 'danger'}
        loading={actionLoading}
      />

      {/* مودال ممیزی سلامت مالی و ترازنامه امانی */}
      <LedgerAuditModal
        isOpen={auditOpen}
        loading={auditLoading}
        auditData={auditData}
        healthData={healthData}
        onRefresh={handleOpenLedgerAudit}
        onClose={() => setAuditOpen(false)}
      />
    </div>
  );
}
