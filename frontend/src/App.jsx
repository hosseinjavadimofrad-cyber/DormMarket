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
  ShoppingBag,
  ShieldCheck,
  GraduationCap,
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

const HOW_IT_WORKS_STEPS = [
  {
    step: '۱',
    title: 'انتخاب یا ساخت باکس',
    description: 'در باکس‌های فعال خوابگاه سهم بردارید یا به‌عنوان سرگروه یک خرید گروهی جدید ثبت کنید.',
    icon: ShoppingBag,
    iconBox: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70',
  },
  {
    step: '۲',
    title: 'پرداخت امن امانی',
    description: 'مبلغ سهم شما به‌صورت امانی نگهداری می‌شود و در صورت لغو یا پایان مهلت، خودکار به کیف پول برمی‌گردد.',
    icon: ShieldCheck,
    iconBox: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
  },
  {
    step: '۳',
    title: 'تحویل کالا و تسویه',
    description: 'در چت اختصاصی باکس برای تحویل در خوابگاه هماهنگ کنید؛ پس از تایید دریافت اعضا، وجه با سرگروه تسویه می‌شود.',
    icon: Truck,
    iconBox: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/70',
  },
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
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">در حال آماده‌سازی DormMarket...</p>
      </div>
    );
  }

  const openCampaigns = campaigns.filter((c) => c.status === 'open' || c.status === 'active');
  const activeCount = openCampaigns.length;
  const openRemainingShares = openCampaigns.reduce((sum, c) => sum + Number(c.remaining_capacity || 0), 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative overflow-x-hidden font-sans tracking-normal">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            fontFamily: "'Vazirmatn FD', 'Vazirmatn', system-ui, sans-serif",
            borderRadius: '14px',
            background: darkMode ? '#0f172a' : '#ffffff',
            color: darkMode ? '#f8fafc' : '#0f172a',
            border: darkMode ? '1px solid #1e293b' : '1px solid #e2e8f0',
            boxShadow: '0 10px 28px rgba(15, 23, 42, 0.12)',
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

          <div className="flex-1">
            {activeTab === 'admin' && isAdminUser(user) ? (
              <AdminDashboard
                onBackToExplore={() => setActiveTab('explore')}
                onDataChanged={fetchCampaigns}
              />
            ) : activeTab === 'dashboard' ? (
              <Dashboard
                initialTab={dashboardInitialTab}
                onOpenWallet={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
                onOpenProfile={() => setShowProfileModal(true)}
                onDataChanged={fetchCampaigns}
              />
            ) : (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
                {/* بخش Hero مدرن، خلوت و متعادل */}
                <motion.section
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 sm:p-9 lg:p-10 text-white border border-slate-800 shadow-lg"
                >
                  {!heroImgFailed && (
                    <img
                      src="/images/hero-market.jpg"
                      alt="خرید عمده و گروهی خوابگاه"
                      loading="lazy"
                      onError={() => setHeroImgFailed(true)}
                      className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-l from-slate-950/92 via-slate-900/85 to-indigo-950/80 pointer-events-none" />

                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
                    <div className="max-w-2xl space-y-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-bold">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        خرید گروهی و هوشمند خوابگاه
                      </span>
                      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug tracking-normal">
                        خرید عمده خوابگاهی،{' '}
                        <span className="text-indigo-300">ساده و تا ۴۰٪ ارزان‌تر</span>
                      </h2>
                      <p className="text-slate-300 text-sm sm:text-[15px] leading-relaxed max-w-xl font-medium">
                        در باکس‌های فعال سهم بردار، با پرداخت امن امانی خرید کن و پس از تحویل کالا تسویه شود.
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowCreateModal(true)}
                          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center gap-2 shadow-sm transition-colors active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          ساخت باکس جدید
                        </button>

                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-200 tabular-nums">
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 border border-white/10">
                            <Package className="w-3.5 h-3.5 text-indigo-300" />
                            {formatPrice(activeCount)} باکس فعال
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 border border-white/10">
                            <Users className="w-3.5 h-3.5 text-emerald-300" />
                            {formatPrice(openRemainingShares)} سهم آماده
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* کارت مینیمال کیف پول */}
                    <div className="bg-white/8 backdrop-blur-md border border-white/15 rounded-2xl p-5 lg:min-w-[250px] flex flex-col justify-between gap-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-300 font-medium">موجودی کیف پول</span>
                        <Wallet className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-2xl font-black text-white tabular-nums tracking-normal">
                        {formatPrice(user?.wallet_balance)}{' '}
                        <span className="text-xs font-medium text-slate-300">تومان</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
                        className="w-full py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors active:scale-95 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> شارژ سریع کیف پول
                      </button>
                    </div>
                  </div>
                </motion.section>

                {/* پنل یکپارچه و منظم جستجو و فیلترها */}
                <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                  {/* ردیف بالا: دسته‌بندی‌ها و جستجو */}
                  <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const isActive = categoryFilter === cat.id;
                        return (
                          <button
                            key={cat.id || 'all'}
                            type="button"
                            onClick={() => setCategoryFilter(cat.id)}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full lg:w-72 shrink-0">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="جستجوی کالا یا برند..."
                        className="w-full pr-10 pl-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm font-medium focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          aria-label="پاک کردن جستجو"
                          className="absolute left-2.5 top-2.5 p-0.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ردیف پایین: نشان‌شده‌ها، وضعیت و مرتب‌سازی */}
                  <div className="px-3.5 sm:px-4 py-3 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setBookmarkedOnly((b) => !b)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                          bookmarkedOnly
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-white' : ''}`} />
                        <span>نشان‌شده‌ها</span>
                      </button>

                      <span className="shrink-0 h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />

                      {STATUS_FILTERS.map((st) => {
                        const Icon = st.icon;
                        const active = statusFilter === st.id;
                        return (
                          <button
                            key={st.id || 'all'}
                            type="button"
                            onClick={() => setStatusFilter(st.id)}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 border border-transparent'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-200/60 dark:border-slate-800">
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
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}

                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer mr-auto xl:mr-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>پاک‌سازی</span>
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {/* گرید کمپین‌ها (هم‌ارتفاع) */}
                <section>
                  <AnimatePresence mode="wait">
                    {loadingCampaigns ? (
                      <motion.div
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
                      >
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <CampaignCardSkeleton key={i} />
                        ))}
                      </motion.div>
                    ) : campaigns.length === 0 ? (
                      <motion.div
                        key="empty"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center justify-center text-center py-16 px-5 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700"
                      >
                        <div
                          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
                            bookmarkedOnly
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-500'
                              : hasActiveFilters
                              ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                          }`}
                        >
                          {bookmarkedOnly ? (
                            <Heart className="w-7 h-7" />
                          ) : hasActiveFilters ? (
                            <Search className="w-7 h-7" />
                          ) : (
                            <Layers className="w-7 h-7" />
                          )}
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-1.5">
                          {bookmarkedOnly
                            ? 'هنوز هیچ باکسی را نشان نکرده‌اید'
                            : hasActiveFilters
                            ? 'باکسی با این فیلترها پیدا نشد'
                            : 'هنوز هیچ باکس خریدی ثبت نشده است'}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
                          {bookmarkedOnly
                            ? 'با زدن دکمه قلب روی هر کارت، می‌توانید باکس‌های دلخواهتان را ذخیره کنید.'
                            : hasActiveFilters
                            ? 'فیلترها را پاک کنید تا همه باکس‌ها نمایش داده شوند یا خودتان باکس جدید بسازید.'
                            : 'اولین سرگروه خوابگاه باشید و یک خرید گروهی جدید استارت بزنید.'}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={resetFilters}
                              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" />
                              نمایش همه باکس‌ها
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setShowCreateModal(true)}
                            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            ساخت باکس جدید
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="grid"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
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
                </section>

                {/* بخش مینیمال «چطور کار می‌کند؟» */}
                <section className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
                    <div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                        DormMarket چطور کار می‌کند؟
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                        خرید گروهی مطمئن در ۳ گام ساده برای دانشجویان خوابگاه
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                    {HOW_IT_WORKS_STEPS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.step}
                          className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.iconBox}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 tabular-nums">
                              گام {item.step}
                            </span>
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">
                              {item.title}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </main>
            )}
          </div>

          {/* فوتر حرفه‌ای و مینیمال (با فاصله ایمن از نوار پایین موبایل) */}
          <footer className="mt-10 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 pb-24 md:pb-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <span className="font-black text-base text-slate-900 dark:text-white">DormMarket</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                    پلتفرم خرید گروهی خوابگاهی با کیف پول امانی (Escrow)، چت اعضای باکس و مدیریت شفاف تراکنش‌ها.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ویترین باکس‌ها
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDashboardInitialTab('created');
                      setActiveTab('dashboard');
                    }}
                    className="px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    داشبورد من
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSuggestedTopUp(200000);
                      setShowWalletModal(true);
                    }}
                    className="px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    کیف پول
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
                  >
                    + ساخت باکس جدید
                  </button>
                </div>
              </div>

              <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                  <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  پروژه کارشناسی مهندسی فناوری اطلاعات (IT)
                </span>
                <span>طراحی‌شده برای کاهش هزینه‌های دانشجویی در خوابگاه</span>
              </div>
            </div>
          </footer>

          {/* مودال‌ها با انیمیشن ورود و خروج روان */}
          <AnimatePresence>
            {detailCampaign && (
              <CampaignDetailModal
                key="detail-modal"
                campaign={detailCampaign}
                onClose={() => setDetailCampaign(null)}
                onParticipate={setSelectedCampaign}
                onToggleBookmark={handleToggleBookmark}
                onRefresh={handleRefreshDetail}
              />
            )}
            {selectedCampaign && (
              <BookingModal
                key="booking-modal"
                campaign={selectedCampaign}
                onClose={() => setSelectedCampaign(null)}
                onSuccess={fetchCampaigns}
                onNeedTopUp={(amount) => { setSuggestedTopUp(amount); setShowWalletModal(true); }}
              />
            )}
            {showCreateModal && (
              <CreateCampaignModal
                key="create-modal"
                onClose={() => setShowCreateModal(false)}
                onCreated={fetchCampaigns}
              />
            )}
            {showWalletModal && (
              <WalletModal
                key="wallet-modal"
                suggestedAmount={suggestedTopUp}
                onClose={() => setShowWalletModal(false)}
                onOpenTransactions={() => {
                  setShowWalletModal(false);
                  setDashboardInitialTab('transactions');
                  setActiveTab('dashboard');
                }}
              />
            )}
            {showProfileModal && (
              <ProfileModal
                key="profile-modal"
                onClose={() => setShowProfileModal(false)}
              />
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}