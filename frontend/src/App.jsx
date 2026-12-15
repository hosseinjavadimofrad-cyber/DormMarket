import { useEffect, useState, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  TrendingDown,
  Package,
  CheckCircle2,
  Wallet,
  Layers,
  Plus,
  Clock,
  Flame,
  ArrowUpDown,
  SlidersHorizontal,
  RotateCcw,
  Heart,
  Truck,
  AlertCircle,
  LayoutGrid,
  UtensilsCrossed,
  BookOpen,
  X,
  Users,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import api from './services/api';
import { formatPrice, isAdminUser } from './utils/helpers';
import Navbar from './components/Navbar';
import AuthPage from './components/AuthPage';
import CampaignCard from './components/CampaignCard';
import BookingModal from './components/BookingModal';
import CreateCampaignModal from './components/CreateCampaignModal';
import Dashboard from './components/Dashboard';
import WalletModal from './components/WalletModal';
import ProfileModal from './components/ProfileModal';
import CampaignDetailModal from './components/CampaignDetailModal';
import AdminDashboard from './components/AdminDashboard';
import { CampaignCardSkeleton } from './components/Skeletons';

const CATEGORIES = [
  { id: '', label: 'همه موارد', icon: LayoutGrid },
  { id: 'food', label: 'خوراکی', icon: UtensilsCrossed },
  { id: 'cleaning', label: 'شوینده', icon: Sparkles },
  { id: 'stationery', label: 'لوازم‌التحریر', icon: BookOpen },
  { id: 'other', label: 'متفرقه', icon: Package },
];

const STATUS_FILTERS = [
  { id: '', label: 'همه وضعیت‌ها', icon: SlidersHorizontal },
  { id: 'open', label: 'در حال عضوگیری', icon: Clock },
  { id: 'completed', label: 'تکمیل ظرفیت', icon: CheckCircle2 },
  { id: 'ready_for_pickup', label: 'آماده تحویل', icon: Truck },
  { id: 'delivered', label: 'تحویل‌شده', icon: CheckCircle2 },
  { id: 'expired', label: 'منقضی‌شده', icon: AlertCircle },
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'جدیدترین', icon: Sparkles },
  { id: 'cheapest', label: 'ارزان‌ترین', icon: TrendingDown },
  { id: 'almost_full', label: 'نزدیک به تکمیل', icon: Flame },
];

export default function App() {
  const { user, loading: authLoading, fetchProfile } = useAuth();
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeTab, setActiveTab] = useState('explore');
  const [dashboardInitialTab, setDashboardInitialTab] = useState('created');
  const [campaigns, setCampaigns] = useState([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [ordering, setOrdering] = useState('newest');
  const [search, setSearch] = useState('');

  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [detailCampaign, setDetailCampaign] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [suggestedTopUp, setSuggestedTopUp] = useState(200000);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // تنظیم تم تاریک/روشن
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // رصد پرداخت زرین‌پال پس از اتمام بارگذاری احراز هویت
  useEffect(() => {
    if (authLoading) return;

    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    if (!paymentStatus) return;

    if (paymentStatus === 'success') {
      const refId = params.get('ref_id');
      toast.success(refId ? `کیف پول شارژ شد. کد پیگیری: ${refId}` : 'کیف پول شما با موفقیت شارژ شد.', {
        duration: 6000,
      });
      import('canvas-confetti').then((confetti) =>
        confetti.default({ particleCount: 150, spread: 80, origin: { y: 0.6 } })
      );
      if (user) fetchProfile();
    } else if (paymentStatus === 'failed') {
      toast.error('پرداخت ناموفق بود یا لغو شد.', { duration: 5000 });
    } else if (paymentStatus === 'already_paid') {
      toast.error('این تراکنش قبلاً ثبت شده است.');
    }

    window.history.replaceState(null, '', window.location.pathname);
  }, [authLoading, user, fetchProfile]);

  // دریافت کمپین‌ها با فیلتر دسته‌بندی، وضعیت، نشان‌شده‌ها، مرتب‌سازی و جستجو
  const fetchCampaigns = useCallback(async () => {
    if (!user) return;
    setLoadingCampaigns(true);
    try {
      const params = { ordering };
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      if (bookmarkedOnly) params.bookmarked = 'true';
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/campaigns/', { params });
      setCampaigns(data);
    } catch {} finally {
      setLoadingCampaigns(false);
    }
  }, [user, categoryFilter, statusFilter, bookmarkedOnly, ordering, search]);

  useEffect(() => {
    const timer = setTimeout(fetchCampaigns, 250);
    return () => clearTimeout(timer);
  }, [fetchCampaigns]);

  const handleDeleteFromExplore = async (campaign) => {
    if (!window.confirm(`کمپین «${campaign.product_name}» حذف شود؟`)) return;
    try {
      await api.delete(`/campaigns/${campaign.id}/`);
      toast.success('کمپین با موفقیت حذف شد.');
      await Promise.all([fetchCampaigns(), fetchProfile()]);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در حذف کمپین.');
    }
  };

  const handleToggleBookmark = async (campaign) => {
    try {
      const { data } = await api.post(`/campaigns/${campaign.id}/bookmark/`);
      const nextBookmarked = Boolean(data?.bookmarked);
      setCampaigns((prev) => {
        if (bookmarkedOnly && !nextBookmarked) {
          return prev.filter((c) => c.id !== campaign.id);
        }
        return prev.map((c) => (c.id === campaign.id ? { ...c, is_bookmarked: nextBookmarked } : c));
      });
      setDetailCampaign((prev) =>
        prev && prev.id === campaign.id ? { ...prev, is_bookmarked: nextBookmarked } : prev
      );
      toast.success(data?.detail || (nextBookmarked ? 'به نشان‌شده‌ها اضافه شد.' : 'از نشان‌شده‌ها حذف شد.'));
    } catch {
      toast.error('خطا در تغییر وضعیت نشان‌کردن.');
    }
  };

  const handleRefreshDetail = async (updatedCampaign) => {
    await fetchCampaigns();
    if (updatedCampaign) {
      setDetailCampaign(updatedCampaign);
    } else if (detailCampaign) {
      try {
        const { data } = await api.get(`/campaigns/${detailCampaign.id}/`);
        setDetailCampaign(data);
      } catch {}
    }
  };

  const hasActiveFilters = Boolean(
    categoryFilter || statusFilter || bookmarkedOnly || ordering !== 'newest' || search.trim()
  );

  const resetFilters = () => {
    setCategoryFilter('');
    setStatusFilter('');
    setBookmarkedOnly(false);
    setOrdering('newest');
    setSearch('');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 font-sans">
        <div className="w-11 h-11 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">در حال آماده‌سازی DormMarket...</p>
      </div>
    );
  }

  const openCampaigns = campaigns.filter((c) => c.status === 'open' || c.status === 'active');
  const activeCount = openCampaigns.length;
  const openRemainingShares = openCampaigns.reduce((sum, c) => sum + Number(c.remaining_capacity || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative overflow-x-hidden font-sans tracking-normal">
      {/* هاله‌های نوری پس‌زمینه */}
      <div className="fixed top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 dark:bg-indigo-600/15 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-violet-500/10 dark:bg-violet-600/15 blur-[120px] pointer-events-none" />

      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            fontFamily: "'Vazirmatn FD', 'Vazirmatn', system-ui, sans-serif",
            borderRadius: '16px',
            background: darkMode ? '#0f172a' : '#ffffff',
            color: darkMode ? '#f8fafc' : '#0f172a',
            border: darkMode ? '1px solid #1e293b' : '1px solid #e2e8f0',
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
            fontSize: '13px',
            fontWeight: 600,
          },
        }}
      />

      {!user ? (
        <AuthPage darkMode={darkMode} setDarkMode={setDarkMode} />
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={(tab) => {
              if (tab === 'dashboard') setDashboardInitialTab('created');
              setActiveTab(tab);
            }}
            onOpenCreate={() => setShowCreateModal(true)}
            onOpenWallet={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
            onOpenProfile={() => setShowProfileModal(true)}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />

          <div className="pb-24 md:pb-10">
            {activeTab === 'admin' && isAdminUser(user) ? (
              <AdminDashboard onBackToExplore={() => setActiveTab('explore')} />
            ) : activeTab === 'dashboard' ? (
              <Dashboard
                initialTab={dashboardInitialTab}
                onOpenWallet={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
                onOpenProfile={() => setShowProfileModal(true)}
                onDataChanged={fetchCampaigns}
              />
            ) : (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
                {/* بنر اصلی مدرن (Hero Section) با تصویر واقعی و Overlay گرادینت شیک */}
                <motion.section
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] bg-gradient-to-br from-indigo-700 via-violet-700 to-slate-900 p-6 sm:p-10 lg:p-12 text-white shadow-2xl shadow-indigo-500/20 mb-8 border border-white/10"
                >
                  {!heroImgFailed && (
                    <img
                      src="/images/hero-market.jpg"
                      alt="خرید عمده و گروهی خوابگاه"
                      loading="lazy"
                      onError={() => setHeroImgFailed(true)}
                      className="absolute inset-0 w-full h-full object-cover opacity-20 scale-105 pointer-events-none"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-l from-indigo-950/90 via-indigo-900/75 to-violet-900/70 pointer-events-none" />
                  <div className="absolute -left-24 -top-24 w-80 h-80 bg-fuchsia-500/20 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute right-10 bottom-0 w-56 h-56 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />

                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="max-w-2xl">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-xs font-bold mb-4 shadow-sm">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        پلتفرم هوشمند خرید گروهی دانشجویان خوابگاه
                      </span>
                      <h2 className="text-2xl sm:text-4xl lg:text-[2.75rem] font-black leading-snug tracking-normal">
                        هوشمندانه‌تر بخر،{' '}
                        <span className="text-transparent bg-clip-text bg-gradient-to-l from-amber-200 to-yellow-300">
                          تا ۴۰٪ کمتر هزینه کن!
                        </span>
                      </h2>
                      <p className="text-indigo-100/90 text-sm sm:text-base mt-3.5 leading-relaxed max-w-xl font-medium">
                        در باکس‌های فعال سهم بردار یا یک کارتن جدید استارت بزن. مبلغ سهم در لحظه رزرو به‌صورت امانی از کیف پولت کسر شده و پس از تحویل کالا با سرگروه تسویه می‌شود.
                      </p>

                      {/* دکمه اقدام سریع + خلاصه آمار زنده */}
                      <div className="flex flex-wrap items-center gap-3 mt-6">
                        <button
                          type="button"
                          onClick={() => setShowCreateModal(true)}
                          className="px-5 py-3 rounded-2xl bg-white text-indigo-700 hover:bg-indigo-50 font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-slate-950/20 transition-all active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          ساخت باکس جدید
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 rounded-2xl text-xs font-bold tabular-nums">
                            <Package className="w-4 h-4 text-sky-300" />
                            <span>{formatPrice(activeCount)} باکس فعال</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 rounded-2xl text-xs font-bold tabular-nums">
                            <Users className="w-4 h-4 text-amber-300" />
                            <span>{formatPrice(openRemainingShares)} سهم آماده رزرو</span>
                          </div>
                          <div className="hidden sm:flex items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 rounded-2xl text-xs font-bold">
                            <TrendingDown className="w-4 h-4 text-emerald-300" />
                            <span>تضمین امانی</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* کارت شیشه‌ای کیف پول */}
                    <div className="bg-white/12 backdrop-blur-xl border border-white/20 rounded-3xl p-6 lg:min-w-[270px] text-center shadow-2xl">
                      <div className="w-12 h-12 bg-white/15 border border-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                        <Wallet className="w-6 h-6 text-amber-300" />
                      </div>
                      <p className="text-xs text-indigo-100/90 font-medium">موجودی کیف پول شما</p>
                      <p className="text-3xl font-black mt-1 mb-4 tabular-nums tracking-normal">
                        {formatPrice(user?.wallet_balance)}{' '}
                        <span className="text-sm font-medium opacity-80">تومان</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
                        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/25 transition-all active:scale-95 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> شارژ سریع کیف پول
                      </button>
                    </div>
                  </div>
                </motion.section>

                {/* نوار دسته‌بندی‌ها و جستجو */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 mb-4">
                  <div className="flex overflow-x-auto gap-2 pb-1 lg:pb-0 no-scrollbar">
                    {CATEGORIES.map((cat) => {
                      const Icon = cat.icon;
                      const isActive = categoryFilter === cat.id;
                      return (
                        <button
                          key={cat.id || 'all'}
                          type="button"
                          onClick={() => setCategoryFilter(cat.id)}
                          className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 border-indigo-600'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* نوار جستجو با دکمه پاک‌سازی سریع */}
                  <div className="relative w-full lg:w-80">
                    <Search className="w-4 h-4 text-slate-400 absolute right-4 top-3.5" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="جستجوی نام کالا یا برند..."
                      className="w-full pr-11 pl-10 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs transition-all"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label="پاک کردن جستجو"
                        className="absolute left-3 top-3 p-0.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* نوار فیلتر وضعیت، نشان‌شده‌ها و مرتب‌سازی */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-xs mb-7">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 xl:pb-0">
                    <button
                      type="button"
                      onClick={() => setBookmarkedOnly((b) => !b)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                        bookmarkedOnly
                          ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                          : 'bg-rose-50/80 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-950/60'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-white' : ''}`} />
                      <span>نشان‌شده‌ها</span>
                    </button>

                    <span className="shrink-0 text-[11px] font-bold text-slate-400 dark:text-slate-500 mx-1">وضعیت:</span>
                    {STATUS_FILTERS.map((st) => {
                      const Icon = st.icon;
                      const active = statusFilter === st.id;
                      return (
                        <button
                          key={st.id || 'all'}
                          type="button"
                          onClick={() => setStatusFilter(st.id)}
                          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 ml-1 inline-flex items-center gap-1">
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      مرتب‌سازی:
                    </span>
                    {SORT_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = ordering === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setOrdering(opt.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                              : 'bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        title="پاک کردن فیلترها"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer mr-auto xl:mr-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>پاک‌سازی</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* گرید کمپین‌ها، اسکلتون یا Empty Stateهای هوشمند */}
                <AnimatePresence mode="wait">
                  {loadingCampaigns ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <CampaignCardSkeleton key={i} />
                      ))}
                    </motion.div>
                  ) : campaigns.length === 0 ? (
                    <motion.div
                      key="empty"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex flex-col items-center justify-center text-center py-20 px-5 rounded-[2rem] bg-white/70 dark:bg-slate-900/60 backdrop-blur-sm border-2 border-dashed border-slate-300 dark:border-slate-700"
                    >
                      <div
                        className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-5 shadow-inner ${
                          bookmarkedOnly
                            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-500'
                            : hasActiveFilters
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        {bookmarkedOnly ? (
                          <Heart className="w-9 h-9" />
                        ) : hasActiveFilters ? (
                          <Search className="w-9 h-9" />
                        ) : (
                          <Layers className="w-9 h-9" />
                        )}
                      </div>
                      <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">
                        {bookmarkedOnly
                          ? 'هنوز هیچ باکسی را نشان نکرده‌اید!'
                          : hasActiveFilters
                          ? 'هیچ باکسی با فیلترهای انتخابی پیدا نشد'
                          : 'هنوز هیچ باکس خریدی ثبت نشده است!'}
                      </h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
                        {bookmarkedOnly
                          ? 'با زدن دکمه قلب روی هر باکس در ویترین، می‌توانید آن را برای دسترسی سریع ذخیره کنید.'
                          : hasActiveFilters
                          ? 'می‌توانید فیلترها را پاک کنید تا همه باکس‌ها نمایش داده شوند یا خودتان باکس دلخواهتان را بسازید.'
                          : 'اولین سرگروه خوابگاه باشید! یک کارتن خرید گروهی بسازید تا هم‌خوابگاهی‌ها با شما شریک شوند.'}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="px-5 py-3 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                            نمایش همه باکس‌ها
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowCreateModal(true)}
                          className="px-6 py-3 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-5 h-5" />
                          من سرگروه می‌شوم
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="grid"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                      {campaigns.map((camp) => (
                        <CampaignCard
                          key={camp.id}
                          campaign={camp}
                          onParticipate={setSelectedCampaign}
                          onOpenDetail={setDetailCampaign}
                          onDelete={handleDeleteFromExplore}
                          onToggleBookmark={handleToggleBookmark}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </main>
            )}
          </div>

          {/* مودال‌ها */}
          {detailCampaign && (
            <CampaignDetailModal
              campaign={detailCampaign}
              onClose={() => setDetailCampaign(null)}
              onParticipate={setSelectedCampaign}
              onToggleBookmark={handleToggleBookmark}
              onRefresh={handleRefreshDetail}
            />
          )}
          {selectedCampaign && (
            <BookingModal
              campaign={selectedCampaign}
              onClose={() => setSelectedCampaign(null)}
              onSuccess={fetchCampaigns}
              onNeedTopUp={(amount) => { setSuggestedTopUp(amount); setShowWalletModal(true); }}
            />
          )}
          {showCreateModal && <CreateCampaignModal onClose={() => setShowCreateModal(false)} onCreated={fetchCampaigns} />}
          {showWalletModal && (
            <WalletModal
              suggestedAmount={suggestedTopUp}
              onClose={() => setShowWalletModal(false)}
              onOpenTransactions={() => {
                setShowWalletModal(false);
                setDashboardInitialTab('transactions');
                setActiveTab('dashboard');
              }}
            />
          )}
          {showProfileModal && <ProfileModal onClose={() => setShowProfileModal(false)} />}
        </>
      )}
    </div>
  );
}