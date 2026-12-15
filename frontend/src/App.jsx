import { useEffect, useState, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  TrendingDown,
  Package,
  CheckCircle2,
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
  Star,
  Quote,
  Zap,
  PiggyBank,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import api from './services/api';
import {
  formatPrice,
  isAdminUser,
  parseStoreLinkMeta,
  getCategoryDefaultImage,
  STORE_BRAND_LIST,
} from './utils/helpers';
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
import PaymentResultModal from './components/PaymentResultModal';
import ConfirmActionModal from './components/admin/ConfirmActionModal';
import EmptyStateIllustration from './components/EmptyStateIllustration';
import { StoreLogo, ZarinpalLogo } from './components/BrandLogos';
import { CampaignCardSkeleton } from './components/Skeletons';

const CATEGORIES = [
  {
    id: '',
    label: 'همه موارد',
    icon: LayoutGrid,
    activeClass: 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 border-transparent',
    idleClass: 'bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-900/60 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/60',
  },
  {
    id: 'food',
    label: 'خوراکی',
    icon: UtensilsCrossed,
    activeClass: 'bg-gradient-to-l from-amber-500 to-orange-500 text-white shadow-sm shadow-orange-500/25 border-transparent',
    idleClass: 'bg-amber-50/75 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/60 hover:bg-amber-100/80 dark:hover:bg-amber-950/60',
  },
  {
    id: 'cleaning',
    label: 'شوینده',
    icon: Sparkles,
    activeClass: 'bg-gradient-to-l from-sky-500 to-cyan-500 text-white shadow-sm shadow-sky-500/25 border-transparent',
    idleClass: 'bg-sky-50/75 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border-sky-200/70 dark:border-sky-900/60 hover:bg-sky-100/80 dark:hover:bg-sky-950/60',
  },
  {
    id: 'stationery',
    label: 'لوازم‌التحریر',
    icon: BookOpen,
    activeClass: 'bg-gradient-to-l from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/25 border-transparent',
    idleClass: 'bg-emerald-50/75 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60',
  },
  {
    id: 'other',
    label: 'متفرقه',
    icon: Package,
    activeClass: 'bg-gradient-to-l from-fuchsia-600 to-purple-600 text-white shadow-sm shadow-purple-500/25 border-transparent',
    idleClass: 'bg-purple-50/75 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-900/60 hover:bg-purple-100/80 dark:hover:bg-purple-950/60',
  },
];

const STATUS_FILTERS = [
  { id: '', label: 'همه', icon: SlidersHorizontal },
  { id: 'open', label: 'عضوگیری', icon: Clock },
  { id: 'completed', label: 'تکمیل‌شده', icon: CheckCircle2 },
  { id: 'ready_for_pickup', label: 'آماده تحویل', icon: Truck },
  { id: 'delivered', label: 'تحویل‌شده', icon: CheckCircle2 },
  { id: 'expired', label: 'منقضی', icon: AlertCircle },
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'جدیدترین', icon: Sparkles },
  { id: 'cheapest', label: 'ارزان‌ترین', icon: TrendingDown },
  { id: 'almost_full', label: 'نزدیک به تکمیل', icon: Flame },
];

const STUDENT_TESTIMONIALS = [
  {
    id: 1,
    name: 'امیرحسین مرادی',
    initials: 'ام',
    avatarImg: '/images/avatar-student-1.jpg',
    dorm: 'خوابگاه کوی دانشگاه • بلوک ۴',
    monthlySaving: 480000,
    rating: 5,
    avatarClass: 'from-indigo-500 to-violet-600',
    accentClass: 'border-indigo-200/80 dark:border-indigo-900/60',
    quote:
      'با بچه‌های طبقه کارتن ۳۰ عددی نودل و شوینده رو عمده بستیم؛ هر کدوممون نزدیک ۳۵٪ ارزان‌تر از سوپرمارکت خریدیم و تسویه امانی باعث شد همه با خیال راحت سهم بردارند.',
  },
  {
    id: 2,
    name: 'زهرا کریمی',
    initials: 'زک',
    avatarImg: '/images/avatar-student-2.jpg',
    dorm: 'خوابگاه خواهران بهار • اتاق ۲۱۲',
    monthlySaving: 390000,
    rating: 5,
    avatarClass: 'from-rose-500 to-orange-500',
    accentClass: 'border-rose-200/80 dark:border-rose-900/60',
    quote:
      'لینک دیجی‌کالا رو که می‌گذارند، قیمت سهم با قیمت تک‌فروشی مقایسه می‌شه و واقعاً تفاوتش چشم‌گیره! چت داخل باکس هم هماهنگی تحویل رو خیلی ساده کرده.',
  },
  {
    id: 3,
    name: 'محمدرضا حسینی',
    initials: 'مح',
    avatarImg: '/images/avatar-student-3.jpg',
    dorm: 'خوابگاه شهید بهشتی • بلوک ۲',
    monthlySaving: 540000,
    rating: 5,
    avatarClass: 'from-emerald-500 to-teal-600',
    accentClass: 'border-emerald-200/80 dark:border-emerald-900/60',
    quote:
      'اول ترم بسته کاغذ A4 و لوازم‌التحریر رو سرگروه شدم؛ دو روزه ظرفیت پر شد و بعد از اینکه همه دریافت رو تایید کردند، پولش مستقیم و بی‌دردسر به کیف پولم نشست.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '۱',
    title: 'انتخاب یا ساخت باکس',
    description: 'در باکس‌های فعال خوابگاه سهم بردارید یا به‌عنوان سرگروه یک خرید گروهی جدید ثبت کنید.',
    image: '/images/step-box.jpg',
    icon: ShoppingBag,
    iconBox: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70',
  },
  {
    step: '۲',
    title: 'پرداخت امن امانی',
    description: 'مبلغ سهم شما به‌صورت امانی نگهداری می‌شود و در صورت لغو یا پایان مهلت، خودکار به کیف پول برمی‌گردد.',
    image: '/images/step-escrow.jpg',
    icon: ShieldCheck,
    iconBox: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
  },
  {
    step: '۳',
    title: 'تحویل کالا و تسویه',
    description: 'در چت اختصاصی باکس برای تحویل در خوابگاه هماهنگ کنید؛ پس از تایید دریافت اعضا، وجه با سرگروه تسویه می‌شود.',
    image: '/images/step-delivery.jpg',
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
  const [paymentResult, setPaymentResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [failedAvatars, setFailedAvatars] = useState({});
  const [failedStepImgs, setFailedStepImgs] = useState({});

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
      const refId = params.get('ref_id') || '';
      setPaymentResult({ status: 'success', refId });
      toast.success(refId ? `کیف پول شارژ شد. کد پیگیری: ${refId}` : 'کیف پول شما با موفقیت شارژ شد.', {
        duration: 5000,
      });
      import('canvas-confetti').then((confetti) =>
        confetti.default({ particleCount: 160, spread: 85, origin: { y: 0.6 } })
      );
      if (user) fetchProfile();
    } else if (paymentStatus === 'failed') {
      setPaymentResult({ status: 'failed', refId: '' });
      toast.error('پرداخت ناموفق بود یا لغو شد.', { duration: 4500 });
    } else if (paymentStatus === 'already_paid') {
      setPaymentResult({ status: 'already_paid', refId: params.get('ref_id') || '' });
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

  const handleDeleteFromExplore = (campaign) => {
    setDeleteTarget(campaign);
  };

  const confirmDeleteFromExplore = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await api.delete(`/campaigns/${deleteTarget.id}/`);
      toast.success(res.data?.detail || 'کمپین حذف و مبالغ اعضا به کیف پولشان برگشت.');
      setDeleteTarget(null);
      await Promise.all([fetchCampaigns(), fetchProfile()]);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در حذف کمپین.');
    } finally {
      setDeleteLoading(false);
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
  const hotCampaigns = openCampaigns
    .filter((c) => {
      if (!c.total_capacity || c.remaining_capacity <= 0) return false;
      const pct = ((c.total_capacity - c.remaining_capacity) / c.total_capacity) * 100;
      return pct >= 70;
    })
    .sort((a, b) => a.remaining_capacity / a.total_capacity - b.remaining_capacity / b.total_capacity);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative overflow-x-clip font-sans tracking-normal">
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
                onOpenCreate={() => setShowCreateModal(true)}
                onGoToExplore={() => setActiveTab('explore')}
                onDataChanged={fetchCampaigns}
              />
            ) : (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9 pb-8 space-y-8">
                {/* بخش Hero مدرن، زنده و انیمیشنی (با فاصله ایمن از بالا) */}
                <motion.section
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0d1538] via-[#1b1c54] to-[#2e1a66] px-6 pt-8 pb-7 sm:px-9 sm:pt-10 sm:pb-9 lg:px-11 lg:pt-11 lg:pb-10 text-white border border-indigo-400/20 shadow-xl shadow-indigo-950/20"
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
                  <div className="absolute inset-0 bg-gradient-to-l from-[#0b122f]/90 via-[#15194a]/80 to-[#2d1a68]/75 pointer-events-none" />

                  {/* المان‌های نورپردازی شناور انیمیشنی */}
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, -10, 0], opacity: [0.35, 0.55, 0.35] }}
                    transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -top-16 -left-16 w-60 h-60 rounded-full bg-amber-400/25 blur-3xl"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, 12, 0], opacity: [0.25, 0.45, 0.25] }}
                    transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -bottom-20 right-1/3 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl"
                  />

                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
                    <div className="max-w-2xl space-y-4">
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.05 }}
                        className="pt-0.5"
                      >
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 text-amber-200 text-xs font-extrabold leading-normal backdrop-blur-md shadow-xs">
                          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          خرید گروهی و هوشمند خوابگاه
                        </span>
                      </motion.div>

                      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug tracking-normal">
                        خرید عمده خوابگاهی،{' '}
                        <span className="bg-gradient-to-l from-amber-300 via-yellow-200 to-cyan-200 bg-clip-text text-transparent">
                          ساده و تا ۴۰٪ ارزان‌تر
                        </span>
                      </h2>

                      <p className="text-slate-200/90 text-sm sm:text-[15px] leading-relaxed max-w-xl font-medium">
                        قیمت کالاها را با دیجی‌کالا، باسلام، ترب و اسنپ‌مارکت مقایسه کن، با پرداخت امن امانی سهم بردار و پس از تحویل در خوابگاه تسویه شود.
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setShowCreateModal(true)}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-indigo-500 via-violet-500 to-fuchsia-500 hover:from-indigo-400 hover:to-fuchsia-400 text-white font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          ساخت باکس جدید
                        </motion.button>

                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-100 tabular-nums">
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm">
                            <Package className="w-3.5 h-3.5 text-cyan-300" />
                            {formatPrice(activeCount)} باکس فعال
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm">
                            <Users className="w-3.5 h-3.5 text-emerald-300" />
                            {formatPrice(openRemainingShares)} سهم آماده
                          </span>
                        </div>
                      </div>

                      {/* نشان لوگوهای واقعی فروشگاه‌های متصل */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-200">
                        <span className="font-semibold ml-0.5 text-slate-300">مقایسه مرجع قیمت با:</span>
                        {STORE_BRAND_LIST.map((store) => (
                          <span
                            key={store.id}
                            className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white/12 border border-white/18 text-white font-bold backdrop-blur-sm"
                          >
                            <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                            {store.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* کارت گرافیکی شناور کیف پول در Hero */}
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                      className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 lg:min-w-[265px] flex flex-col justify-between gap-3.5 shadow-xl shadow-slate-950/30"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-indigo-100 font-bold">موجودی کیف پول امانی</span>
                        <ZarinpalLogo className="w-7 h-7 rounded-lg ring-1 ring-amber-300/60 shrink-0" />
                      </div>
                      <p className="text-2xl font-black text-white tabular-nums tracking-normal">
                        {formatPrice(user?.wallet_balance)}{' '}
                        <span className="text-xs font-medium text-amber-200">تومان</span>
                      </p>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          setSuggestedTopUp(200000);
                          setShowWalletModal(true);
                        }}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-l from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/25 transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> شارژ سریع با زرین‌پال
                      </motion.button>
                    </motion.div>
                  </div>
                </motion.section>

                {/* نوار برجسته «باکس‌های داغ و نزدیک به تکمیل» (ظرفیت ۷۰٪ به بالا) */}
                {!loadingCampaigns && hotCampaigns.length > 0 && (
                  <motion.section
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="rounded-2xl bg-gradient-to-l from-orange-50 via-amber-50/85 to-rose-50/75 dark:from-orange-950/35 dark:via-amber-950/20 dark:to-rose-950/25 border border-orange-200/80 dark:border-orange-900/60 p-4 sm:p-5 shadow-xs space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm shadow-orange-500/30 flex items-center justify-center shrink-0">
                          <Flame className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                            باکس‌های داغ و نزدیک به تکمیل
                            <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-black tabular-nums">
                              {formatPrice(hotCampaigns.length)} باکس
                            </span>
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
                            بیش از ۷۰٪ ظرفیت این باکس‌ها پر شده؛ آخرین سهم‌ها را قبل از بسته شدن رزرو کنید!
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {hotCampaigns.slice(0, 3).map((camp) => {
                        const reserved = Math.max(0, camp.total_capacity - camp.remaining_capacity);
                        const pct = Math.min(100, Math.round((reserved / camp.total_capacity) * 100));
                        const thumb = camp.image_url || camp.product_image_link || getCategoryDefaultImage(camp.category);
                        const { store } = parseStoreLinkMeta(camp.product_link);

                        return (
                          <motion.div
                            key={`hot-${camp.id}`}
                            whileHover={{ y: -2 }}
                            onClick={() => setDetailCampaign(camp)}
                            className="rounded-xl bg-white/95 dark:bg-slate-900/95 border border-orange-200/80 dark:border-orange-900/50 p-3 flex items-center gap-3 shadow-xs cursor-pointer hover:border-orange-400 transition-all"
                          >
                            <img
                              src={thumb}
                              alt={camp.product_name}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = getCategoryDefaultImage(camp.category);
                              }}
                              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-800"
                            />
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-start justify-between gap-1.5">
                                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                  {camp.product_name}
                                </h4>
                                <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-black tabular-nums">
                                  {formatPrice(pct)}٪
                                </span>
                              </div>

                              <div className="w-full h-1.5 rounded-full bg-orange-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-l from-rose-500 via-orange-500 to-amber-400"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <div className="min-w-0 tabular-nums">
                                  <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                    {formatPrice(camp.unit_price)} ت
                                  </p>
                                  <p className="text-[10px] font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1 truncate">
                                    <span>فقط {formatPrice(camp.remaining_capacity)} سهم مانده</span>
                                    {store && (
                                      <StoreLogo storeId={store.id} className="w-3.5 h-3.5 rounded shrink-0 inline-block" />
                                    )}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedCampaign(camp);
                                  }}
                                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-l from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white text-[11px] font-extrabold shadow-xs cursor-pointer transition-all"
                                >
                                  <Zap className="w-3 h-3 fill-white" />
                                  رزرو فوری
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.section>
                )}

                {/* پنل یکپارچه و تراز ۲-ردیفه جستجو و فیلترها */}
                <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                  {/* ردیف اول: دسته‌بندی‌های رنگی + جستجو */}
                  <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const isActive = categoryFilter === cat.id;
                        return (
                          <motion.button
                            key={cat.id || 'all'}
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setCategoryFilter(cat.id)}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                              isActive ? cat.activeClass : cat.idleClass
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{cat.label}</span>
                          </motion.button>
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

                  {/* ردیف دوم: تراز و بدون شکستن دکمه پاک‌سازی به خط سوم */}
                  <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setBookmarkedOnly((b) => !b)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                          bookmarkedOnly
                            ? 'bg-gradient-to-l from-rose-500 to-pink-500 text-white border-transparent shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-white' : ''}`} />
                        <span>نشان‌شده‌ها</span>
                      </motion.button>

                      <span className="shrink-0 h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

                      {STATUS_FILTERS.map((st) => {
                        const Icon = st.icon;
                        const active = statusFilter === st.id;
                        return (
                          <button
                            key={st.id || 'all'}
                            type="button"
                            onClick={() => setStatusFilter(st.id)}
                            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 border border-transparent'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-nowrap overflow-x-auto no-scrollbar pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/60 dark:border-slate-800">
                      <span className="shrink-0 text-[11px] font-bold text-slate-400 dark:text-slate-500 inline-flex items-center gap-1 whitespace-nowrap">
                        <ArrowUpDown className="w-3 h-3" />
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
                            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            <Icon className="w-3 h-3 shrink-0" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}

                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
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
                        className="flex flex-col items-center justify-center text-center py-14 px-5 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-indigo-200 dark:border-slate-700 shadow-xs"
                      >
                        <EmptyStateIllustration
                          variant={bookmarkedOnly ? 'bookmarks' : hasActiveFilters ? 'search' : 'campaigns'}
                          className="w-48 h-36 mb-3"
                        />
                        <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1.5">
                          {bookmarkedOnly
                            ? 'هنوز هیچ باکسی را نشان نکرده‌اید'
                            : hasActiveFilters
                            ? 'باکسی با این فیلترها پیدا نشد'
                            : 'هنوز هیچ باکس خریدی ثبت نشده است'}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
                          {bookmarkedOnly
                            ? 'با زدن دکمه قلب روی هر کارت، می‌توانید باکس‌های دلخواهتان را برای دسترسی سریع ذخیره کنید.'
                            : hasActiveFilters
                            ? 'فیلترها را پاک کنید تا همه باکس‌ها نمایش داده شوند یا خودتان باکس جدید بسازید.'
                            : 'اولین سرگروه خوابگاه باشید و یک خرید گروهی جدید با مقایسه قیمت استارت بزنید.'}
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
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white text-sm font-extrabold flex items-center gap-2 shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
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
                        {campaigns.map((camp, idx) => (
                          <CampaignCard
                            key={camp.id}
                            index={idx}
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

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                    {HOW_IT_WORKS_STEPS.map((item, idx) => {
                      const Icon = item.icon;
                      const stepImgFailed = Boolean(failedStepImgs[item.step]);
                      return (
                        <motion.div
                          key={item.step}
                          initial={{ opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -3 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.28, delay: idx * 0.08 }}
                          className="group h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-lg hover:border-indigo-300/70 dark:hover:border-indigo-700/70 transition-all flex flex-col"
                        >
                          {/* تصویر واقعی بهینه‌شده هر گام */}
                          <div className="relative h-32 w-full bg-gradient-to-br from-indigo-100 to-violet-100 dark:from-slate-800 dark:to-indigo-950 overflow-hidden">
                            {!stepImgFailed && (
                              <img
                                src={item.image}
                                alt={item.title}
                                loading="lazy"
                                onError={() =>
                                  setFailedStepImgs((prev) => ({ ...prev, [item.step]: true }))
                                }
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
                            <div className="absolute top-3 right-3">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-800 dark:text-white text-[11px] font-black shadow-xs tabular-nums">
                                گام {item.step}
                              </span>
                            </div>
                            <div className="absolute bottom-3 left-3">
                              <div className={`w-9 h-9 rounded-xl border backdrop-blur-md flex items-center justify-center shadow-sm ${item.iconBox}`}>
                                <Icon className="w-4.5 h-4.5" />
                              </div>
                            </div>
                          </div>

                          <div className="p-5 flex-1 flex flex-col">
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1.5">
                              {item.title}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>

                {/* بخش جدید و انیمیشنی «تجربه و نظرات دانشجویان خوابگاهی» */}
                <section className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold mb-2">
                        <Sparkles className="w-3 h-3" />
                        صدای دانشجویان DormMarket
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                        تجربه و نظرات دانشجویان خوابگاهی
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                        دانشجویان چطور با خرید گروهی خوابگاهی هزینه‌های ماهانه خود را کاهش دادند؟
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                    {STUDENT_TESTIMONIALS.map((review, idx) => {
                      const avatarBroken = Boolean(failedAvatars[review.id]);
                      return (
                        <motion.article
                          key={review.id}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -4 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.3, delay: idx * 0.08 }}
                          className={`h-full rounded-2xl bg-white dark:bg-slate-900 border ${review.accentClass} p-5 shadow-xs hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-black/30 transition-shadow flex flex-col justify-between gap-4`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                {!avatarBroken && review.avatarImg ? (
                                  <img
                                    src={review.avatarImg}
                                    alt={review.name}
                                    loading="lazy"
                                    onError={() =>
                                      setFailedAvatars((prev) => ({ ...prev, [review.id]: true }))
                                    }
                                    className="w-11 h-11 rounded-full object-cover shrink-0 ring-2 ring-indigo-500/20 shadow-sm"
                                  />
                                ) : (
                                  <div
                                    className={`w-11 h-11 rounded-full bg-gradient-to-br ${review.avatarClass} text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm`}
                                  >
                                    {review.initials}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                                    {review.name}
                                  </h4>
                                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                    {review.dorm}
                                  </p>
                                </div>
                              </div>
                              <Quote className="w-5 h-5 text-slate-200 dark:text-slate-700 shrink-0" />
                            </div>

                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: review.rating }).map((_, sIdx) => (
                                <Star
                                  key={sIdx}
                                  className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                                />
                              ))}
                            </div>

                            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                              «{review.quote}»
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold tabular-nums">
                              <PiggyBank className="w-3.5 h-3.5 shrink-0" />
                              صرفه‌جویی ماهانه: {formatPrice(review.monthlySaving)} تومان
                            </span>
                          </div>
                        </motion.article>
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
            {paymentResult && (
              <PaymentResultModal
                key="payment-result-modal"
                result={paymentResult}
                walletBalance={user?.wallet_balance}
                onClose={() => setPaymentResult(null)}
                onOpenTransactions={() => {
                  setPaymentResult(null);
                  setDashboardInitialTab('transactions');
                  setActiveTab('dashboard');
                }}
                onRetryTopUp={() => {
                  setPaymentResult(null);
                  setSuggestedTopUp(200000);
                  setShowWalletModal(true);
                }}
              />
            )}
          </AnimatePresence>

          {/* مودال تایید اختصاصی حذف باکس از ویترین (بدون window.confirm) */}
          <ConfirmActionModal
            isOpen={Boolean(deleteTarget)}
            onClose={() => !deleteLoading && setDeleteTarget(null)}
            onConfirm={confirmDeleteFromExplore}
            title="حذف باکس و بازگشت وجه اعضا"
            description={
              deleteTarget
                ? `آیا از حذف کمپین «${deleteTarget.product_name}» مطمئن هستید؟ مبالغ تمام مشارکت‌کنندگان به‌صورت خودکار و اتمیک به کیف پولشان بازگردانده می‌شود.`
                : ''
            }
            confirmText="بله، باکس حذف شود"
            tone="danger"
            loading={deleteLoading}
          />
        </>
      )}
    </div>
  );
}