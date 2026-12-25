import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import toast, { Toaster, useToasterStore } from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Droplets,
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
  LayoutList,
  UtensilsCrossed,
  BookOpen,
  X,
  Users,
  Compass,
  Building2,
  ChevronDown,
  ShieldCheck,
  Filter,
  ArrowRight,
  History,
  Trophy,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import api from './services/api';
import {
  formatPrice,
  formatNumericDisplay,
  normalizeStrictDigits,
  isAdminUser,
  getSmartCampaignImage,
  getSmartFallbackImage,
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
import WishlistSection from './components/WishlistSection';
import DailyQuoteStrip from './components/DailyQuoteStrip';

function CountUpNumber({ target, duration = 700, format = (v) => v.toLocaleString('fa-IR') }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const end = Number(target || 0);
    if (end <= 0) {
      Promise.resolve().then(() => setDisplay(0));
      return undefined;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      Promise.resolve().then(() => setDisplay(end));
      return undefined;
    }
    let startTime = null;
    let rafId = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min(1, (timestamp - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(end * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return <>{format(display)}</>;
}
import AdminDashboard from './components/AdminDashboard';
import PaymentResultModal from './components/PaymentResultModal';
import CommandPalette from './components/CommandPalette';
import InteractiveTourModal from './components/InteractiveTourModal';
import FaqSection from './components/FaqSection';
import DormAssistantWidget from './components/DormAssistantWidget';
import FeaturedDealBanner from './components/FeaturedDealBanner';
import HotDealsCarousel from './components/HotDealsCarousel';
import TrustAndHowItWorks from './components/TrustAndHowItWorks';
import CompareDrawer from './components/CompareDrawer';
import TopLeadersSection from './components/TopLeadersSection';
import RecentlyViewedStrip from './components/RecentlyViewedStrip';
import SupportModal from './components/SupportModal';
import Footer from './components/Footer';
import BoxQrModal from './components/BoxQrModal';
import MobileAccessModal from './components/MobileAccessModal';
import QuickViewModal from './components/QuickViewModal';
import ImageLightbox from './components/ImageLightbox';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
import ConfirmActionModal from './components/admin/ConfirmActionModal';
import EmptyStateIllustration from './components/EmptyStateIllustration';
import FarhikhteganPromoPlayer from './components/FarhikhteganPromoPlayer';
import AdSponsorBanner from './components/AdSponsorBanner';
import { CampaignCardSkeleton } from './components/Skeletons';

const CATEGORIES = [
  {
    id: '',
    label: 'همه موارد',
    subtitle: 'تمامی باکس‌های خوابگاه',
    image: '/images/hero-market.jpg',
    icon: LayoutGrid,
    ringClass: 'ring-indigo-500',
    iconBadgeClass: 'bg-indigo-500/25 text-indigo-100 border-indigo-300/35',
    activeClass: 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 border-transparent',
    idleClass: 'bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-900/60 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/60',
  },
  {
    id: 'food',
    label: 'خوراکی',
    subtitle: 'نودل، نوشیدنی و تنقلات',
    image: '/images/cat-food.jpg',
    icon: UtensilsCrossed,
    ringClass: 'ring-amber-500',
    iconBadgeClass: 'bg-amber-500/25 text-amber-100 border-amber-300/35',
    activeClass: 'bg-gradient-to-l from-amber-500 to-orange-500 text-white shadow-sm shadow-orange-500/25 border-transparent',
    idleClass: 'bg-amber-50/75 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/60 hover:bg-amber-100/80 dark:hover:bg-amber-950/60',
  },
  {
    id: 'cleaning',
    label: 'شوینده',
    subtitle: 'مواد بهداشتی و نظافت',
    image: '/images/cat-cleaning.jpg',
    icon: Droplets,
    ringClass: 'ring-sky-500',
    iconBadgeClass: 'bg-sky-500/25 text-sky-100 border-sky-300/35',
    activeClass: 'bg-sky-600 text-white border-transparent',
    idleClass: 'bg-sky-50/75 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border-sky-200/70 dark:border-sky-900/60 hover:bg-sky-100/80 dark:hover:bg-sky-950/60',
  },
  {
    id: 'stationery',
    label: 'لوازم‌التحریر',
    subtitle: 'کاغذ، دفتر و ملزومات درسی',
    image: '/images/cat-stationery.jpg',
    icon: BookOpen,
    ringClass: 'ring-emerald-500',
    iconBadgeClass: 'bg-emerald-500/25 text-emerald-100 border-emerald-300/35',
    activeClass: 'bg-gradient-to-l from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/25 border-transparent',
    idleClass: 'bg-emerald-50/75 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60',
  },
  {
    id: 'other',
    label: 'متفرقه',
    subtitle: 'سایر نیازهای خوابگاهی',
    image: '/images/cat-other.jpg',
    icon: Package,
    ringClass: 'ring-fuchsia-500',
    iconBadgeClass: 'bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-300/35',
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
  { id: 'newest', label: 'جدیدترین', icon: Clock },
  { id: 'cheapest', label: 'ارزان‌ترین', icon: TrendingDown },
  { id: 'almost_full', label: 'نزدیک به تکمیل', icon: Flame },
];

const COMPARE_STORAGE_KEY = 'dm_compare_ids';
const getRecentStorageKey = (userId) => `dormmarket_recent_views_${userId || 'guest'}`;

const PRICE_PRESETS = [
  { id: 'under50', label: 'تا ۵۰ هزار ت', min: '', max: '50000' },
  { id: '50to150', label: '۵۰ تا ۱۵۰ هزار ت', min: '50000', max: '150000' },
  { id: '150to400', label: '۱۵۰ تا ۴۰۰ هزار ت', min: '150000', max: '400000' },
  { id: 'over400', label: 'بالای ۴۰۰ هزار ت', min: '400000', max: '' },
];

function getTabFromPathname(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/login') return 'login';
  if (clean === '/dashboard') return 'dashboard';
  if (clean === '/admin') return 'admin';
  if (clean === '/guide') return 'guide';
  return 'explore';
}

function getPathnameForState(tab, currentUser) {
  if (tab === 'login') return currentUser ? '/' : '/login';
  if (tab === 'dashboard') return currentUser ? '/dashboard' : '/login';
  if (tab === 'guide') return '/guide';
  if (tab === 'admin') return isAdminUser(currentUser) ? '/admin' : currentUser ? '/' : '/login';
  return '/';
}

function getTitleForState(tab, currentUser) {
  if (tab === 'login' && !currentUser) return 'ورود و ثبت‌نام | DormMarket';
  if (tab === 'dashboard' && currentUser) return 'داشبورد من | DormMarket';
  if (tab === 'guide') return 'راهنما و چرخه امانی | DormMarket';
  if (tab === 'admin' && isAdminUser(currentUser)) return 'پنل مدیریت | DormMarket';
  return 'DormMarket | خرید عمده گروهی خوابگاه';
}

function loadStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const { user, loading: authLoading, fetchProfile } = useAuth();
  const { toasts } = useToasterStore();

  // سقف حداکثر ۲ Toast هم‌زمان و حذف خودکار Toastهای تکراری
  useEffect(() => {
    const visible = toasts.filter((t) => t.visible);
    if (visible.length > 2) {
      visible
        .slice(2)
        .forEach((t) => toast.dismiss(t.id));
    }
    const seenMessages = new Set();
    visible.forEach((t) => {
      const key = typeof t.message === 'string' ? t.message.trim() : '';
      if (key && seenMessages.has(key)) {
        toast.dismiss(t.id);
      } else if (key) {
        seenMessages.add(key);
      }
    });
  }, [toasts]);

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [accentTheme, setAccentTheme] = useState(() => localStorage.getItem('accent_theme') || 'indigo');
  const [fontSizeMode, setFontSizeMode] = useState(() =>
    localStorage.getItem('font_size_mode') === 'large' ? 'large' : 'normal'
  );
  const [viewMode, setViewMode] = useState(() =>
    localStorage.getItem('explore_view_mode') === 'list' ? 'list' : 'grid'
  );
  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== 'undefined' ? getTabFromPathname(window.location.pathname) : 'explore'
  );
  const [dashboardInitialTab, setDashboardInitialTab] = useState('created');
  const [storefrontTab, setStorefrontTab] = useState('all'); // all | hot | leaders | recent
  const [trustTab, setTrustTab] = useState('how');
  const [campaigns, setCampaigns] = useState([]);
  const [allCampaigns, setAllCampaigns] = useState([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [leaderFilter, setLeaderFilter] = useState(null);
  const [dormFilter, setDormFilter] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [priceErrors, setPriceErrors] = useState({ min: '', max: '' });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [ordering, setOrdering] = useState('newest');
  const [search, setSearch] = useState('');

  const [compareIds, setCompareIds] = useState(() => loadStoredJson(COMPARE_STORAGE_KEY, []));
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [detailCampaign, setDetailCampaign] = useState(null);
  const [quickViewCampaign, setQuickViewCampaign] = useState(null);
  const [qrCampaign, setQrCampaign] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createDraft, setCreateDraft] = useState(null);
  const [openDisputesCount, setOpenDisputesCount] = useState(0);

  useEffect(() => {
    if (!isAdminUser(user)) {
      Promise.resolve().then(() => setOpenDisputesCount(0));
      return;
    }
    api
      .get('/disputes/?status=OPEN')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setOpenDisputesCount(list.length);
      })
      .catch(() => {});
  }, [user, activeTab]);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [suggestedTopUp, setSuggestedTopUp] = useState(200000);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showTourModal, setShowTourModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showMobileQrModal, setShowMobileQrModal] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const isPopStateNavRef = useRef(false);
  const hasInitializedRouteRef = useRef(false);
  const postLoginReturnRef = useRef(null);

  const requireAuth = useCallback(
    (actionFn, returnTab = null) => {
      if (user) {
        actionFn?.();
        return true;
      }
      postLoginReturnRef.current = {
        tab: returnTab || (activeTab === 'login' ? 'explore' : activeTab),
        action: actionFn || null,
      };
      toast('برای ادامه، وارد حساب کاربری شوید.');
      setActiveTab('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    },
    [user, activeTab]
  );

  const handleAuthSuccess = useCallback((explicitTab) => {
    const pending = postLoginReturnRef.current;
    postLoginReturnRef.current = null;
    if (explicitTab) {
      setActiveTab(explicitTab);
    } else if (pending?.tab) {
      setActiveTab(pending.tab);
      if (pending.action) {
        setTimeout(() => pending.action(), 120);
      }
    } else {
      setActiveTab('explore');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTabChange = useCallback(
    (nextTab) => {
      if (nextTab === 'dashboard') {
        if (!user) {
          requireAuth(null, 'dashboard');
          return;
        }
        setDashboardInitialTab('created');
      } else if (nextTab === 'admin') {
        if (!user) {
          requireAuth(null, 'admin');
          return;
        }
      }
      setActiveTab(nextTab);
      if (nextTab === 'explore') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    },
    [user, requireAuth]
  );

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
    const root = document.documentElement;
    if (fontSizeMode === 'large') {
      root.classList.add('font-size-large');
    } else {
      root.classList.remove('font-size-large');
    }
    localStorage.setItem('font_size_mode', fontSizeMode);
  }, [fontSizeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accentTheme);
    localStorage.setItem('accent_theme', accentTheme);
  }, [accentTheme]);

  useEffect(() => {
    localStorage.setItem('explore_view_mode', viewMode);
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {}
  }, [compareIds]);

  // بارگذاری اختصاصی تاریخچه بازدیدهای اخیر برای هر کاربر پس از ورود یا تغییر حساب
  const recentStorageKey = getRecentStorageKey(user?.id);
  useEffect(() => {
    const stored = loadStoredJson(recentStorageKey, []);
    Promise.resolve().then(() => {
      setRecentlyViewed(stored);
    });
  }, [recentStorageKey]);

  const recordRecentlyViewed = useCallback(
    (camp) => {
      if (!camp?.id) return;
      const snap = {
        id: camp.id,
        product_name: camp.product_name,
        unit_price: camp.unit_price,
        status: camp.status,
        category: camp.category,
        image_url: camp.image_url || '',
        product_image_link: camp.product_image_link || '',
      };
      setRecentlyViewed((prev) => {
        const next = [snap, ...prev.filter((item) => item.id !== camp.id)].slice(0, 8);
        try {
          localStorage.setItem(recentStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [recentStorageKey]
  );

  const removeFromRecentlyViewed = useCallback(
    (campaignId) => {
      if (!campaignId) return;
      setRecentlyViewed((prev) => {
        const next = prev.filter((item) => item.id !== campaignId);
        if (next.length !== prev.length) {
          try {
            localStorage.setItem(recentStorageKey, JSON.stringify(next));
          } catch {}
        }
        return next;
      });
    },
    [recentStorageKey]
  );

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewed([]);
    try {
      localStorage.setItem(recentStorageKey, JSON.stringify([]));
    } catch {}
  }, [recentStorageKey]);

  const handleOpenParticipate = useCallback(
    (camp) => {
      if (!camp) return;
      recordRecentlyViewed(camp);
      if (!user) {
        requireAuth(() => setSelectedCampaign(camp), 'explore');
        return;
      }
      setSelectedCampaign(camp);
    },
    [recordRecentlyViewed, user, requireAuth]
  );

  const handleOpenQuickView = useCallback(
    (camp) => {
      if (!camp) return;
      recordRecentlyViewed(camp);
      setQuickViewCampaign(camp);
    },
    [recordRecentlyViewed]
  );

  const openDashboardTab = useCallback(
    (tabName) => {
      if (!user) {
        requireAuth(() => {
          setDashboardInitialTab(tabName);
          setActiveTab('dashboard');
        }, 'dashboard');
        return;
      }
      setDashboardInitialTab(tabName);
      setActiveTab('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, requireAuth]
  );

  const openCampaignDetail = useCallback(
    (camp) => {
      if (!camp) return;
      const liveMatch =
        allCampaigns.find((c) => c.id === camp.id) || campaigns.find((c) => c.id === camp.id);
      if (liveMatch) {
        recordRecentlyViewed(liveMatch);
        setDetailCampaign(liveMatch);
      } else if (camp.total_capacity !== undefined) {
        recordRecentlyViewed(camp);
        setDetailCampaign(camp);
      } else {
        api
          .get(`/campaigns/${camp.id}/`)
          .then((res) => {
            recordRecentlyViewed(res.data);
            setDetailCampaign(res.data);
          })
          .catch(() => {
            toast.error('این باکس دیگر در دسترس نیست.');
          });
      }
    },
    [allCampaigns, campaigns, recordRecentlyViewed]
  );

  const handleToggleCompare = useCallback((camp) => {
    if (!camp?.id) return;
    setCompareIds((prev) => {
      if (prev.includes(camp.id)) {
        toast.success('از لیست مقایسه حذف شد.');
        return prev.filter((id) => id !== camp.id);
      }
      if (prev.length >= 3) {
        toast.error('حداکثر ۳ باکس را می‌توانید هم‌زمان مقایسه کنید.');
        return prev;
      }
      toast.success(`«${camp.product_name}» به لیست مقایسه اضافه شد.`);
      return [...prev, camp.id];
    });
  }, []);

  const scrollToExploreSection = useCallback((elementId) => {
    setActiveTab('explore');
    setTimeout(() => {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
  }, []);

  const jumpToTrustSection = useCallback((targetTab = 'how') => {
    setTrustTab(targetTab);
    setActiveTab('guide');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // همگام‌سازی آدرس تمیز مرورگر (/، /dashboard، /admin، /login) و ریدایرکت جایگزین مسیر قدیمی /market به /
  useEffect(() => {
    if (authLoading) return;
    const targetPath = getPathnameForState(activeTab, user);
    document.title = getTitleForState(activeTab, user);

    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const currentSearch = window.location.search || '';
    const nextUrl = `${targetPath}${currentSearch}`;

    if (currentPath !== targetPath) {
      if (!hasInitializedRouteRef.current || isPopStateNavRef.current || currentPath === '/market') {
        window.history.replaceState({ tab: activeTab }, '', nextUrl);
      } else {
        window.history.pushState({ tab: activeTab }, '', nextUrl);
      }
    }
    hasInitializedRouteRef.current = true;
    isPopStateNavRef.current = false;
  }, [activeTab, user, authLoading]);

  // پشتیبانی کامل از دکمه‌های Back و Forward مرورگر
  useEffect(() => {
    const handlePopState = () => {
      isPopStateNavRef.current = true;
      setActiveTab(getTabFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // میانبرهای سراسری کیبورد: Ctrl+K، ?، N، D (فقط خارج از فیلدهای متنی)
  useEffect(() => {
    if (!user && activeTab === 'login') return undefined;
    const handleGlobalShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
        return;
      }

      const activeEl = document.activeElement;
      const tag = activeEl?.tagName?.toLowerCase();
      const isEditing =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(activeEl?.isContentEditable);

      if (isEditing || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '?' || e.key === '؟') {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        requireAuth(() => setShowCreateModal(true), 'explore');
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDarkMode((prev) => {
          const next = !prev;
          toast.success(next ? 'حالت تاریک فعال شد.' : 'حالت روشن فعال شد.');
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, [user, activeTab, requireAuth]);

  useEffect(() => {
    if (authLoading) return;

    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    if (!paymentStatus) return;

    const refId = params.get('ref_id') || '';
    params.delete('payment');
    params.delete('ref_id');
    const nextSearch = params.toString();
    window.history.replaceState(
      null,
      '',
      nextSearch ? `${window.location.pathname}?${nextSearch}` : window.location.pathname
    );

    Promise.resolve().then(() => {
      if (paymentStatus === 'success') {
        setPaymentResult({ status: 'success', refId });
        toast.success(
          refId ? `کیف پول شارژ شد. کد پیگیری: ${refId}` : 'کیف پول شما با موفقیت شارژ شد.',
          { duration: 5000 }
        );
        confetti({ particleCount: 160, spread: 85, origin: { y: 0.6 } });
        if (user) fetchProfile();
      } else if (paymentStatus === 'failed') {
        setPaymentResult({ status: 'failed', refId: '' });
        toast.error('پرداخت ناموفق بود یا لغو شد.', { duration: 4500 });
      } else if (paymentStatus === 'already_paid') {
        setPaymentResult({ status: 'already_paid', refId });
        toast.error('این تراکنش قبلاً ثبت شده است.');
      }
    });
  }, [authLoading, user, fetchProfile]);

  useEffect(() => {
    if (authLoading) return;

    const params = new URLSearchParams(window.location.search);
    const boxId = params.get('box');
    if (!boxId) return;

    params.delete('box');
    const nextSearch = params.toString();
    window.history.replaceState(
      null,
      '',
      nextSearch ? `${window.location.pathname}?${nextSearch}` : window.location.pathname
    );

    if (!/^\d+$/.test(boxId)) {
      toast.error('لینک اشتراک‌گذاری باکس معتبر نیست.');
      return;
    }

    api
      .get(`/campaigns/${boxId}/`)
      .then((res) => {
        setActiveTab('explore');
        recordRecentlyViewed(res.data);
        setDetailCampaign(res.data);
      })
      .catch(() => {
        toast.error('باکس مورد نظر یافت نشد یا حذف شده است.');
      });
  }, [authLoading, user, recordRecentlyViewed]);

  const fetchCampaigns = useCallback(async () => {
    setLoadingCampaigns(true);
    try {
      const params = { ordering };
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      if (bookmarkedOnly && user) params.bookmarked = 'true';
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/campaigns/', { params });
      setCampaigns(data);

      const isUnfiltered = !categoryFilter && !statusFilter && !bookmarkedOnly && !search.trim();
      if (isUnfiltered) {
        setAllCampaigns(data);
      } else {
        setAllCampaigns((prev) => {
          if (prev.length === 0) return data;
          const byId = new Map(prev.map((item) => [item.id, item]));
          data.forEach((item) => byId.set(item.id, item));
          return Array.from(byId.values());
        });
      }
    } catch {} finally {
      setLoadingCampaigns(false);
    }
  }, [user, categoryFilter, statusFilter, bookmarkedOnly, ordering, search]);

  const fetchVerifiedReviews = useCallback(async () => {}, []);

  useEffect(() => {
    const timer = setTimeout(fetchCampaigns, 250);
    return () => clearTimeout(timer);
  }, [fetchCampaigns]);

  useEffect(() => {
    const timer = setTimeout(fetchVerifiedReviews, 300);
    return () => clearTimeout(timer);
  }, [fetchVerifiedReviews]);

  const handleDeleteFromExplore = (campaign) => {
    setDeleteTarget(campaign);
  };

  const confirmDeleteFromExplore = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const targetId = deleteTarget.id;
      const res = await api.delete(`/campaigns/${targetId}/`);
      toast.success(res.data?.detail || 'کمپین حذف و مبالغ اعضا به کیف پولشان برگشت.');
      removeFromRecentlyViewed(targetId);
      setCompareIds((prev) => prev.filter((id) => id !== targetId));
      setDeleteTarget(null);
      await Promise.all([fetchCampaigns(), fetchProfile()]);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در حذف کمپین.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleToggleBookmark = async (campaign) => {
    if (!user) {
      requireAuth(null, 'explore');
      return;
    }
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
    await Promise.all([fetchCampaigns(), fetchVerifiedReviews()]);
    if (updatedCampaign) {
      setDetailCampaign(updatedCampaign);
    } else if (detailCampaign) {
      try {
        const { data } = await api.get(`/campaigns/${detailCampaign.id}/`);
        setDetailCampaign(data);
      } catch {}
    }
  };

  const handlePriceFilterChange = (bound, rawValue) => {
    const check = normalizeStrictDigits(rawValue, { allowCommas: true, maxDigits: 9 });
    if (!check.isValidType) {
      if (bound === 'min') setMinPriceInput(rawValue);
      else setMaxPriceInput(rawValue);
      setPriceErrors((prev) => ({ ...prev, [bound]: 'فقط وارد کردن عدد مجاز است.' }));
      return;
    }

    const nextMinStr = bound === 'min' ? check.cleanDigits : minPriceInput;
    const nextMaxStr = bound === 'max' ? check.cleanDigits : maxPriceInput;

    if (bound === 'min') setMinPriceInput(check.cleanDigits);
    else setMaxPriceInput(check.cleanDigits);

    const minVal = /^\d+$/.test(nextMinStr) ? Number(nextMinStr) : null;
    const maxVal = /^\d+$/.test(nextMaxStr) ? Number(nextMaxStr) : null;
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setPriceErrors({
        min: '',
        max: 'حداکثر قیمت باید بزرگ‌تر یا مساوی حداقل قیمت باشد.',
      });
    } else {
      setPriceErrors((prev) => ({ ...prev, [bound]: '', max: bound === 'min' ? '' : '' }));
    }
  };

  const applyPricePreset = (preset) => {
    setMinPriceInput(preset.min);
    setMaxPriceInput(preset.max);
    setPriceErrors({ min: '', max: '' });
  };

  const validMinPrice = /^\d+$/.test(minPriceInput) ? Number(minPriceInput) : null;
  const validMaxPrice = /^\d+$/.test(maxPriceInput) ? Number(maxPriceInput) : null;
  const isPriceRangeValid =
    !priceErrors.min &&
    !priceErrors.max &&
    (validMinPrice === null || validMaxPrice === null || validMinPrice <= validMaxPrice);

  const advancedFiltersCount =
    (dormFilter ? 1 : 0) + (validMinPrice !== null || validMaxPrice !== null ? 1 : 0);

  const hasActiveFilters = Boolean(
    categoryFilter ||
      statusFilter ||
      bookmarkedOnly ||
      leaderFilter ||
      dormFilter ||
      minPriceInput ||
      maxPriceInput ||
      ordering !== 'newest' ||
      search.trim()
  );

  const resetFilters = () => {
    setCategoryFilter('');
    setStatusFilter('');
    setBookmarkedOnly(false);
    setLeaderFilter(null);
    setDormFilter('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setPriceErrors({ min: '', max: '' });
    setOrdering('newest');
    setSearch('');
  };

  const catalogSource = useMemo(
    () => (allCampaigns.length > 0 ? allCampaigns : campaigns),
    [allCampaigns, campaigns]
  );

  const availableDorms = useMemo(() => {
    const dormSet = new Set();
    catalogSource.forEach((c) => {
      const dorm = (c.leader_dorm || '').trim();
      if (dorm) dormSet.add(dorm);
    });
    return Array.from(dormSet).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [catalogSource]);

  const displayedCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (leaderFilter && c.leader !== leaderFilter.id) return false;
      if (dormFilter && (c.leader_dorm || '').trim() !== dormFilter) return false;
      if (isPriceRangeValid) {
        const unit = Number(c.unit_price || 0);
        if (validMinPrice !== null && unit < validMinPrice) return false;
        if (validMaxPrice !== null && unit > validMaxPrice) return false;
      }
      return true;
    });
  }, [campaigns, leaderFilter, dormFilter, isPriceRangeValid, validMinPrice, validMaxPrice]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (categoryFilter) {
      const cat = CATEGORIES.find((c) => c.id === categoryFilter);
      chips.push({
        id: 'category',
        label: `دسته: ${cat?.label || categoryFilter}`,
        onRemove: () => setCategoryFilter(''),
      });
    }
    if (statusFilter) {
      const st = STATUS_FILTERS.find((s) => s.id === statusFilter);
      chips.push({
        id: 'status',
        label: `وضعیت: ${st?.label || statusFilter}`,
        onRemove: () => setStatusFilter(''),
      });
    }
    if (bookmarkedOnly) {
      chips.push({
        id: 'bookmarked',
        label: 'فقط نشان‌شده‌ها',
        onRemove: () => setBookmarkedOnly(false),
      });
    }
    if (search.trim()) {
      chips.push({
        id: 'search',
        label: `جستجو: «${search.trim()}»`,
        onRemove: () => setSearch(''),
      });
    }
    if (leaderFilter) {
      chips.push({
        id: 'leader',
        label: `سرگروه: ${leaderFilter.name}`,
        onRemove: () => setLeaderFilter(null),
      });
    }
    if (dormFilter) {
      chips.push({
        id: 'dorm',
        label: `خوابگاه: ${dormFilter}`,
        onRemove: () => setDormFilter(''),
      });
    }
    if (validMinPrice !== null || validMaxPrice !== null) {
      const priceLabel =
        validMinPrice !== null && validMaxPrice !== null
          ? `قیمت سهم: ${formatPrice(validMinPrice)} تا ${formatPrice(validMaxPrice)} ت`
          : validMinPrice !== null
          ? `قیمت سهم: از ${formatPrice(validMinPrice)} ت`
          : `قیمت سهم: تا ${formatPrice(validMaxPrice)} ت`;
      chips.push({
        id: 'price',
        label: priceLabel,
        onRemove: () => {
          setMinPriceInput('');
          setMaxPriceInput('');
          setPriceErrors({ min: '', max: '' });
        },
      });
    }
    if (ordering !== 'newest') {
      const ord = SORT_OPTIONS.find((o) => o.id === ordering);
      chips.push({
        id: 'ordering',
        label: `مرتب‌سازی: ${ord?.label || ordering}`,
        onRemove: () => setOrdering('newest'),
      });
    }
    return chips;
  }, [
    categoryFilter,
    statusFilter,
    bookmarkedOnly,
    search,
    leaderFilter,
    dormFilter,
    validMinPrice,
    validMaxPrice,
    ordering,
  ]);

  const compareItems = useMemo(() => {
    const byId = new Map(catalogSource.map((c) => [c.id, c]));
    campaigns.forEach((c) => byId.set(c.id, c));
    return compareIds.map((id) => byId.get(id)).filter(Boolean);
  }, [compareIds, catalogSource, campaigns]);

  const hydratedRecentItems = useMemo(() => {
    const byId = new Map(catalogSource.map((c) => [c.id, c]));
    // پس از بارگذاری کاتالوگ کامل، باکس‌های حذف‌شده به‌صورت خودکار فیلتر می‌شوند
    if (allCampaigns.length > 0) {
      return recentlyViewed.map((item) => byId.get(item.id)).filter(Boolean);
    }
    return recentlyViewed.map((item) => byId.get(item.id) || item);
  }, [recentlyViewed, catalogSource, allCampaigns.length]);

  // پاک‌سازی دائمی باکس‌های حذف‌شده از localStorage کاربر پس از دریافت فهرست کامل
  useEffect(() => {
    if (allCampaigns.length === 0 || recentlyViewed.length === 0) return;
    const validIds = new Set(allCampaigns.map((c) => c.id));
    const pruned = recentlyViewed.filter((item) => validIds.has(item.id));
    if (pruned.length !== recentlyViewed.length) {
      try {
        localStorage.setItem(recentStorageKey, JSON.stringify(pruned));
      } catch {}
      Promise.resolve().then(() => setRecentlyViewed(pruned));
    }
  }, [allCampaigns, recentlyViewed, recentStorageKey]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 font-sans">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">در حال آماده‌سازی DormMarket...</p>
      </div>
    );
  }

  const openCampaigns = catalogSource.filter((c) => c.status === 'open' || c.status === 'active');
  const activeCount = openCampaigns.length;
  const almostFullCampaigns = openCampaigns
    .map((c) => {
      const total = Number(c.total_capacity || 0);
      const rem = Number(c.remaining_capacity || 0);
      const reserved = Math.max(0, total - rem);
      const pct = total > 0 ? Math.round((reserved / total) * 100) : 0;
      return { ...c, _fillPct: pct, _rem: rem };
    })
    .filter((c) => c._rem > 0 && (c._fillPct >= 65 || c._rem <= 3))
    .sort((a, b) => b._fillPct - a._fillPct || a._rem - b._rem)
    .slice(0, 6);
  const urgentMarqueeSegment = (() => {
    if (almostFullCampaigns.length === 0) return [];
    const repeatCount = Math.max(1, Math.ceil(6 / almostFullCampaigns.length));
    return Array.from({ length: repeatCount }, () => almostFullCampaigns).flat();
  })();
  const urgentMarqueeDuration = `${Math.max(25, Math.min(35, urgentMarqueeSegment.length * 5))}s`;
  const avgSavingPct = (() => {
    const pcts = openCampaigns
      .map((c) => {
        const unit = Number(c.price_per_share || 0);
        const retail = Number(c.market_price || c.retail_price || 0);
        if (retail > unit && retail > 0) {
          return Math.round(((retail - unit) / retail) * 100);
        }
        return Number(c.discount_percent || 0);
      })
      .filter((v) => v > 0);
    if (pcts.length === 0) return 32;
    return Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
  })();

  const showAuthScreen =
    !user && (activeTab === 'login' || activeTab === 'dashboard' || activeTab === 'admin');

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900 dark:text-slate-100 transition-colors relative overflow-x-clip font-sans tracking-normal">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            fontFamily: "'Estedad FD', 'Vazirmatn FD', 'Vazirmatn', system-ui, sans-serif",
            borderRadius: '14px',
            background: darkMode ? '#0f172a' : '#ffffff',
            color: darkMode ? '#f8fafc' : '#0f172a',
            border: darkMode ? '1px solid #1e293b' : '1px solid #e2e8f0',
            boxShadow: '0 10px 28px rgba(15, 23, 42, 0.12)',
            fontSize: '14px',
            fontWeight: 700,
          },
        }}
      />

      {showAuthScreen ? (
        <AuthPage
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onBackToExplore={() => {
            postLoginReturnRef.current = null;
            setStorefrontTab('all');
            setActiveTab('explore');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onAuthSuccess={handleAuthSuccess}
        />
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={handleTabChange}
            onOpenLogin={() => {
              postLoginReturnRef.current = { tab: activeTab, action: null };
              setActiveTab('login');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCreate={() => requireAuth(() => setShowCreateModal(true), 'explore')}
            onOpenWallet={() =>
              requireAuth(() => {
                setSuggestedTopUp(200000);
                setShowWalletModal(true);
              }, 'explore')
            }
            onOpenProfile={() => requireAuth(() => setShowProfileModal(true), 'explore')}
            onOpenTransactions={() => openDashboardTab('transactions')}
            onOpenCalculator={() => openDashboardTab('calculator')}
            onOpenAppearanceSettings={() => openDashboardTab('settings')}
            onOpenCommandPalette={() => setShowCommandPalette(true)}
            onOpenAssistant={() => setAssistantOpen(true)}
            onOpenTour={() => setShowTourModal(true)}
            onJumpRedLines={() => jumpToTrustSection('redlines')}
            onOpenSupport={() => setShowSupportModal(true)}
            onOpenShortcuts={() => setShowShortcutsModal(true)}
            onOpenMobileQr={() => setShowMobileQrModal(true)}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            accentTheme={accentTheme}
            setAccentTheme={setAccentTheme}
            fontSizeMode={fontSizeMode}
            setFontSizeMode={setFontSizeMode}
            openDisputesCount={openDisputesCount}
          />

          <div className="flex-1">
            <AnimatePresence mode="wait">
            {activeTab === 'admin' && isAdminUser(user) ? (
              <motion.div
                key="tab-admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <AdminDashboard
                  onBackToExplore={() => setActiveTab('explore')}
                  onDataChanged={fetchCampaigns}
                />
              </motion.div>
            ) : activeTab === 'dashboard' ? (
              <motion.div
                key="tab-dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <Dashboard
                  initialTab={dashboardInitialTab}
                  onOpenWallet={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
                  onOpenProfile={() => setShowProfileModal(true)}
                  onOpenCreate={() => setShowCreateModal(true)}
                  onGoToExplore={() => setActiveTab('explore')}
                  onDataChanged={() => {
                    fetchCampaigns();
                    fetchVerifiedReviews();
                  }}
                  darkMode={darkMode}
                  setDarkMode={setDarkMode}
                  accentTheme={accentTheme}
                  setAccentTheme={setAccentTheme}
                  fontSizeMode={fontSizeMode}
                  setFontSizeMode={setFontSizeMode}
                />
              </motion.div>
            ) : activeTab === 'guide' ? (
              <motion.main
                key="tab-guide"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-10 space-y-6 overflow-x-hidden"
              >
                <div className="ui-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      راهنمای خرید گروهی و منشور امنیت DormMarket
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                      هر آنچه درباره چرخه امانی (Escrow)، حریم خصوصی و سوالات متداول باید بدانید
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('explore');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-secondary shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-sm"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>بازگشت به ویترین</span>
                  </button>
                </div>

                <TrustAndHowItWorks
                  activeTab={trustTab}
                  onTabChange={setTrustTab}
                  onOpenTour={() => setShowTourModal(true)}
                  onOpenCreate={() => setShowCreateModal(true)}
                  onOpenSupport={() => setShowSupportModal(true)}
                />

                <FaqSection />
              </motion.main>
            ) : (
              <motion.main
                key="tab-explore"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3.5 pb-24 md:pb-10 space-y-3.5 overflow-x-hidden"
              >
                {/* بنر هیرو کم‌ارتفاع و مارکت‌پلیسی برای نمایش سریع باکس‌ها در نمای اول */}
                <section className="ui-hero-banner rounded-[24px] px-5 py-3.5 sm:px-6 sm:py-4 text-white relative overflow-hidden">
                  {/* هاله‌های نوری بسیار ملایم و شناور داخل کادر بنر */}
                  <div
                    aria-hidden="true"
                    className="animate-float-slow pointer-events-none absolute -top-20 -right-12 w-56 h-56 rounded-full bg-white/15 blur-2xl"
                  />
                  <div
                    aria-hidden="true"
                    className="animate-float-delayed pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-300/15 blur-2xl"
                  />

                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white/95">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          <span>خرید گروهی هوشمند خوابگاهی</span>
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-white leading-snug">
                        خرید عمده گروهی خوابگاه، با قیمت عمده و ضمانت امانی
                      </h1>
                      <p className="text-xs sm:text-[13px] font-medium text-white/85 leading-relaxed">
                        با هم‌خوابگاهی‌ها شریک شوید، مستقیم به قیمت عمده بخرید و تا تحویل حضوری کالا وجه شما در حساب امانی محفوظ بماند.
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => requireAuth(() => setShowCreateModal(true), 'explore')}
                          className="btn-shimmer-hover inline-flex items-center justify-center gap-1.5 whitespace-nowrap h-9 px-4 rounded-xl bg-white text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-bold shadow-md shadow-slate-950/15 transition-all hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
                        >
                          <Plus className="w-4 h-4 shrink-0 text-[var(--brand-primary-hex)]" />
                          <span>ساخت باکس جدید</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpToTrustSection('how')}
                          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
                        >
                          <Compass className="w-4 h-4 shrink-0" />
                          <span>چطور کار می‌کند؟</span>
                        </button>
                      </div>
                    </div>

                    {/* ۳ کارت شیشه‌ای آمار زنده با عرض منعطف و نمایش کامل بدون بریدگی */}
                    <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2 sm:gap-2.5 lg:w-auto shrink-0">
                      <div className="flex-1 min-w-fit rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 px-3 sm:px-4 py-2.5 flex flex-col justify-center">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <Package className="w-3.5 h-3.5 text-white/90 shrink-0 hidden sm:block" />
                          <p className="text-sm sm:text-lg font-bold text-white leading-tight tabular-nums whitespace-nowrap">
                            <CountUpNumber target={activeCount} format={(v) => formatPrice(v)} />
                          </p>
                        </div>
                        <p className="text-[11px] font-semibold text-white/85 whitespace-nowrap mt-0.5">
                          باکس فعال
                        </p>
                      </div>

                      <div className="flex-1 min-w-fit rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 px-3 sm:px-4 py-2.5 flex flex-col justify-center">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <TrendingDown className="w-3.5 h-3.5 text-emerald-200 shrink-0 hidden sm:block" />
                          <p className="text-sm sm:text-lg font-bold text-white leading-tight tabular-nums whitespace-nowrap">
                            تا <CountUpNumber target={avgSavingPct} />٪
                          </p>
                        </div>
                        <p className="text-[11px] font-semibold text-white/85 whitespace-nowrap mt-0.5">
                          صرفه‌جویی عمده
                        </p>
                      </div>

                      <div className="flex-1 min-w-fit rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 px-3 sm:px-4 py-2.5 flex flex-col justify-center">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-200 shrink-0 hidden sm:block" />
                          <p className="text-sm sm:text-base font-bold text-white leading-tight tabular-nums whitespace-nowrap">
                            <CountUpNumber target={100} />٪ امانی
                          </p>
                        </div>
                        <p className="text-[11px] font-semibold text-white/85 whitespace-nowrap mt-0.5">
                          تضمین زرین‌پال
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* نوار شیشه‌ای باریک و تمام‌عرض جمله انگیزشی ۱۲ ساعته داخل بنر Hero */}
                  <DailyQuoteStrip variant="hero" />
                </section>

                {/* پیش‌نمایش تیزر ویدیویی انیمیشنی اختصاصی خوابگاه برادران فرهیختگان دانشگاه سمنان */}
                <FarhikhteganPromoPlayer
                  onExploreBoxes={() => {
                    setStorefrontTab('all');
                    scrollToExploreSection('storefront-grid');
                  }}
                />

                {/* نوار زنده و خودکار «در آستانه تکمیل» با توقف نرم روی هاور/لمس */}
                {almostFullCampaigns.length > 0 && (
                  <div
                    role="region"
                    aria-label="باکس‌های در آستانه تکمیل"
                    className="relative rounded-2xl bg-gradient-to-l from-amber-50/95 via-orange-50/65 to-white dark:from-amber-950/35 dark:via-orange-950/15 dark:to-[#10182B] border border-amber-200/80 dark:border-amber-800/50 px-3 sm:px-3.5 py-2 flex items-center gap-2.5 sm:gap-3 overflow-hidden shadow-2xs"
                  >
                    {/* برچسب ثابت‌شده در سمت راست نوار */}
                    <div className="relative z-10 shrink-0 flex items-center gap-1.5 pl-3 border-l border-amber-200/80 dark:border-amber-800/60">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
                      </span>
                      <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400 fill-orange-500/20 shrink-0" />
                      <span className="text-xs font-bold text-orange-900 dark:text-orange-200 whitespace-nowrap">
                        در آستانه تکمیل
                      </span>
                    </div>

                    {/* ناحیه متحرک با محوشدگی گرادیانی لبه‌ها و لوپ بی‌وقفه ایمن در برابر باگ RTL */}
                    <div className="dm-urgent-marquee-viewport dm-urgent-marquee-mask relative flex-1 min-w-0 overflow-hidden no-scrollbar">
                      <div
                        dir="ltr"
                        className="dm-urgent-marquee-track hover:[animation-play-state:paused]"
                        style={{ '--dm-marquee-duration': urgentMarqueeDuration }}
                      >
                        {[0, 1].map((copyIdx) => (
                          <div
                            key={`urgent-copy-${copyIdx}`}
                            aria-hidden={copyIdx === 1}
                            className="flex shrink-0 items-center gap-2.5 pr-2.5"
                          >
                            {urgentMarqueeSegment.map((camp, itemIdx) => {
                              const thumb =
                                getSmartCampaignImage(camp) || getSmartFallbackImage(camp);
                              return (
                                <button
                                  key={`almost-full-${copyIdx}-${itemIdx}-${camp.id}`}
                                  type="button"
                                  dir="rtl"
                                  tabIndex={copyIdx === 1 ? -1 : 0}
                                  onClick={() => openCampaignDetail(camp)}
                                  className="shrink-0 group flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-xl bg-white dark:bg-slate-900/90 border border-amber-200/75 dark:border-slate-700/75 hover:border-orange-400 dark:hover:border-orange-500/70 shadow-2xs hover:shadow-sm transition-all cursor-pointer"
                                >
                                  {thumb ? (
                                    <img
                                      src={thumb}
                                      alt={camp.product_name}
                                      loading="lazy"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                      className="w-7 h-7 rounded-lg object-cover shrink-0"
                                    />
                                  ) : (
                                    <span className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/70 text-orange-600 flex items-center justify-center shrink-0">
                                      <Package className="w-3.5 h-3.5" />
                                    </span>
                                  )}
                                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[185px] sm:max-w-[230px] truncate group-hover:text-orange-600 dark:group-hover:text-orange-300 transition-colors">
                                    {camp.product_name}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-300 text-[11px] font-semibold tabular-nums whitespace-nowrap">
                                    فقط {formatPrice(camp._rem)} سهم
                                  </span>
                                  <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                    {formatPrice(camp.unit_price)} ت
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* نوار کپسولی هلالی تب‌های ویترین */}
                <div className="inline-flex sm:flex items-center gap-1 overflow-x-auto no-scrollbar rounded-full p-1 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200/80 dark:border-slate-700/55 shadow-2xs max-w-full">
                  {[
                    { id: 'all', label: 'همه باکس‌ها', icon: LayoutGrid },
                    { id: 'hot', label: 'پیشنهادهای داغ و ویژه', icon: Flame },
                    { id: 'wishlist', label: 'پیشنهاد کالا', icon: Plus },
                    { id: 'leaders', label: 'سرگروه‌های برتر', icon: Trophy },
                    { id: 'recent', label: `بازدیدهای اخیر (${formatPrice(hydratedRecentItems.length)})`, icon: History },
                  ].map((t) => {
                    const Icon = t.icon;
                    const active = storefrontTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setStorefrontTab(t.id)}
                        className={`relative whitespace-nowrap shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer z-10 ${
                          active
                            ? 'text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:text-[var(--brand-primary-hex)] hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="storefrontTabPill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="pointer-events-none absolute inset-0 rounded-full bg-[image:var(--brand-gradient)] shadow-sm -z-10"
                          />
                        )}
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* تب پیشنهاد کالا و رای‌گیری خوابگاهی */}
                {storefrontTab === 'wishlist' && (
                  <WishlistSection
                    onRequireAuth={() => requireAuth(() => {}, 'explore')}
                    onLaunchCampaign={(wishItem) =>
                      requireAuth(() => {
                        setCreateDraft(wishItem);
                        setShowCreateModal(true);
                      }, 'explore')
                    }
                  />
                )}

                {/* تب ۲: پیشنهادهای داغ و ویژه */}
                {storefrontTab === 'hot' && (
                  <div className="space-y-5">
                    {!loadingCampaigns && (
                      <FeaturedDealBanner
                        campaigns={catalogSource}
                        onParticipate={handleOpenParticipate}
                        onQuickView={handleOpenQuickView}
                        onOpenCreate={() => requireAuth(() => setShowCreateModal(true), 'explore')}
                        onOpenLightbox={setLightboxImage}
                      />
                    )}
                    {!loadingCampaigns && (
                      <HotDealsCarousel
                        campaigns={catalogSource}
                        compareIds={compareIds}
                        onParticipate={handleOpenParticipate}
                        onOpenDetail={openCampaignDetail}
                        onToggleCompare={handleToggleCompare}
                      />
                    )}
                  </div>
                )}

                {/* تب ۳: سرگروه‌های برتر */}
                {storefrontTab === 'leaders' && (
                  <TopLeadersSection
                    campaigns={catalogSource}
                    selectedLeaderId={leaderFilter?.id || null}
                    onSelectLeader={(leaderObj) => {
                      setLeaderFilter(leaderObj ? { id: leaderObj.id, name: leaderObj.name } : null);
                      if (leaderObj) {
                        setStorefrontTab('all');
                        scrollToExploreSection('storefront-grid');
                      }
                    }}
                  />
                )}

                {/* تب ۴: بازدیدهای اخیر */}
                {storefrontTab === 'recent' && (
                  hydratedRecentItems.length > 0 ? (
                    <RecentlyViewedStrip
                      items={hydratedRecentItems}
                      onOpenDetail={openCampaignDetail}
                      onClearHistory={() => {
                        clearRecentlyViewed();
                        toast.success('تاریخچه بازدیدهای اخیر پاک شد.');
                      }}
                    />
                  ) : (
                    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 py-14 px-5 text-center space-y-3">
                      <EmptyStateIllustration variant="search" className="w-40 h-32 mx-auto" />
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        هنوز باکسی را مشاهده نکرده‌اید
                      </p>
                      <button
                        type="button"
                        onClick={() => setStorefrontTab('all')}
                        className="btn-brand px-5 py-2.5 rounded-xl text-sm font-bold"
                      >
                        مشاهده همه باکس‌ها
                      </button>
                    </div>
                  )
                )}

                {/* تب ۱ (پیش‌فرض): پنل جستجو و فیلتر ۲ ردیفه فشرده + گرید تمیز محصولات */}
                <div className={storefrontTab === 'all' ? 'space-y-4' : 'hidden'}>
                {/* پنل یکپارچه و حداکثر ۲-ردیفه جستجو و فیلترها */}
                <section
                  id="storefront-grid"
                  className="scroll-mt-24 rounded-3xl bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-700/55 shadow-sm overflow-hidden"
                >
                  {/* ردیف اول: دسته‌بندی‌ها + کادر جستجو */}
                  <div className="px-3.5 sm:px-4 py-2.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const isActive = categoryFilter === cat.id;
                        return (
                          <motion.button
                            key={cat.id || 'all'}
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setCategoryFilter(cat.id)}
                            className={`shrink-0 h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                              isActive ? cat.activeClass : cat.idleClass
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{cat.label}</span>
                          </motion.button>
                        );
                      })}
                    </div>

                    <div className="relative w-full md:w-64 lg:w-72 shrink-0">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="جستجوی کالا یا برند..."
                        className="w-full h-9 pr-10 pl-8 rounded-full bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm font-medium focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          aria-label="پاک کردن جستجو"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ردیف دوم: در موبایل دو ردیف تمیز و تک‌خطی با اسکرول افقی نرم، در دسکتاپ کنار هم */}
                  <div className="px-3 sm:px-4 py-2 bg-slate-50/80 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2">
                    <div className="flex flex-nowrap md:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setBookmarkedOnly((b) => !b)}
                        className={`shrink-0 h-8 inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                          bookmarkedOnly
                            ? 'bg-gradient-to-l from-rose-500 to-pink-500 text-white border-transparent shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 shrink-0 ${bookmarkedOnly ? 'fill-white' : ''}`} />
                        <span>نشان‌شده‌ها</span>
                      </motion.button>

                      {leaderFilter && (
                        <button
                          type="button"
                          onClick={() => setLeaderFilter(null)}
                          className="shrink-0 h-8 inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-800/70 hover:bg-amber-200/80 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>سرگروه: {leaderFilter.name}</span>
                          <X className="w-3 h-3 shrink-0" />
                        </button>
                      )}

                      <span className="shrink-0 h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

                      {STATUS_FILTERS.map((st) => {
                        const Icon = st.icon;
                        const active = statusFilter === st.id;
                        return (
                          <button
                            key={st.id || 'all'}
                            type="button"
                            onClick={() => setStatusFilter(st.id)}
                            className={`shrink-0 h-8 inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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

                    <div className="flex flex-nowrap md:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 pt-2 md:pt-0 border-t border-slate-200/60 dark:border-slate-800/80 md:border-t-0">
                      <span className="hidden sm:inline-flex shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400 items-center gap-1 whitespace-nowrap">
                        <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
                        <span>مرتب‌سازی:</span>
                      </span>
                      {SORT_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const active = ordering === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOrdering(opt.id)}
                            className={`shrink-0 h-8 inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
                          className="shrink-0 h-8 inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>پاک‌سازی</span>
                        </button>
                      )}

                      <span className="shrink-0 h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

                      {/* دکمه بازشوی فیلتر پیشرفته (بازه قیمت سهم و خوابگاه) */}
                      <button
                        type="button"
                        onClick={() => setShowAdvancedFilters((v) => !v)}
                        className={`shrink-0 h-8 inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          showAdvancedFilters || advancedFiltersCount > 0
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                        }`}
                      >
                        <Filter className="w-3.5 h-3.5 shrink-0" />
                        <span>فیلتر پیشرفته</span>
                        {advancedFiltersCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-white/25 text-[10px] font-bold tabular-nums">
                            {formatPrice(advancedFiltersCount)}
                          </span>
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                            showAdvancedFilters ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {/* دکمه‌های تغییر نمای ویترین (Grid / List) */}
                      <div
                        role="group"
                        aria-label="تغییر نمای نمایش باکس‌ها"
                        className="shrink-0 inline-flex items-center p-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-2xs"
                      >
                        <button
                          type="button"
                          onClick={() => setViewMode('grid')}
                          title="نمای کارتی"
                          aria-label="نمای کارتی"
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                            viewMode === 'grid'
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">کارتی</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('list')}
                          title="نمای لیستی فشرده"
                          aria-label="نمای لیستی فشرده"
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                            viewMode === 'list'
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <LayoutList className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">لیستی</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* پنل بازشوی فیلتر پیشرفته: بازه قیمت هر سهم + خوابگاه */}
                  <AnimatePresence>
                    {showAdvancedFilters && (
                      <motion.div
                        initial={{ height: 0, opacity: 0, y: -6 }}
                        animate={{ height: 'auto', opacity: 1, y: 0 }}
                        exit={{ height: 0, opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/90"
                      >
                        <div className="px-4 pt-3 pb-0 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                            <Filter className="w-3.5 h-3.5 text-indigo-500" />
                            فیلترهای پیشرفته باکس‌ها
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowAdvancedFilters(false)}
                            aria-label="بستن فیلترهای پیشرفته"
                            className="btn-close-modal w-7.5 h-7.5 rounded-lg shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-4 pt-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          {/* بازه قیمت هر سهم */}
                          <div className="lg:col-span-8 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                بازه قیمت هر سهم (تومان)
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {PRICE_PRESETS.map((preset) => {
                                  const isSelected =
                                    minPriceInput === preset.min && maxPriceInput === preset.max;
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => applyPricePreset(preset)}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                        isSelected
                                          ? 'bg-indigo-600 text-white border-indigo-600'
                                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-indigo-400'
                                      }`}
                                    >
                                      {preset.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <div className="relative">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    dir="ltr"
                                    value={formatNumericDisplay(minPriceInput)}
                                    onChange={(e) => handlePriceFilterChange('min', e.target.value)}
                                    placeholder="حداقل (مثلاً ۲۰,۰۰۰)"
                                    aria-label="حداقل قیمت هر سهم"
                                    className={`w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs font-bold text-right tabular-nums focus:outline-none focus:ring-2 ${
                                      priceErrors.min
                                        ? 'border-rose-400 focus:ring-rose-400/40'
                                        : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                                    }`}
                                  />
                                  <span className="absolute left-3 top-2 text-[10px] font-bold text-slate-400 pointer-events-none">
                                    تومان
                                  </span>
                                </div>
                                {priceErrors.min && (
                                  <p className="mt-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                    {priceErrors.min}
                                  </p>
                                )}
                              </div>

                              <div>
                                <div className="relative">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    dir="ltr"
                                    value={formatNumericDisplay(maxPriceInput)}
                                    onChange={(e) => handlePriceFilterChange('max', e.target.value)}
                                    placeholder="حداکثر (مثلاً ۱۵۰,۰۰۰)"
                                    aria-label="حداکثر قیمت هر سهم"
                                    className={`w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs font-bold text-right tabular-nums focus:outline-none focus:ring-2 ${
                                      priceErrors.max
                                        ? 'border-rose-400 focus:ring-rose-400/40'
                                        : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                                    }`}
                                  />
                                  <span className="absolute left-3 top-2 text-[10px] font-bold text-slate-400 pointer-events-none">
                                    تومان
                                  </span>
                                </div>
                                {priceErrors.max && (
                                  <p className="mt-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                    {priceErrors.max}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* فیلتر پویا بر اساس خوابگاه */}
                          <div className="lg:col-span-4 space-y-2">
                            <label
                              htmlFor="dorm-filter-select"
                              className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
                            >
                              <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                              فیلتر خوابگاه
                            </label>
                            <select
                              id="dorm-filter-select"
                              value={dormFilter}
                              onChange={(e) => setDormFilter(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="">همه خوابگاه‌ها ({formatPrice(availableDorms.length)} خوابگاه فعال)</option>
                              {availableDorms.map((dorm) => (
                                <option key={`dorm-opt-${dorm}`} value={dorm}>
                                  {dorm}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>

                {/* نوار برچسب‌های فیلتر فعال (Active Filter Chips) */}
                {activeFilterChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 -mt-3">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      فیلترهای فعال ({formatPrice(displayedCampaigns.length)} نتیجه):
                    </span>
                    {activeFilterChips.map((chip) => (
                      <span
                        key={chip.id}
                        className="inline-flex items-center gap-1.5 pr-2.5 pl-1.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold tabular-nums"
                      >
                        <span>{chip.label}</span>
                        <button
                          type="button"
                          onClick={chip.onRemove}
                          title={`حذف فیلتر ${chip.label}`}
                          aria-label={`حذف فیلتر ${chip.label}`}
                          className="p-0.5 rounded-full hover:bg-indigo-200/70 dark:hover:bg-indigo-800/70 transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer mr-1"
                    >
                      پاک‌سازی همه
                    </button>
                  </div>
                )}

                {/* گرید کمپین‌ها (هم‌ارتفاع) */}
                <section>
                  <AnimatePresence mode="wait">
                    {loadingCampaigns ? (
                      <motion.div
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch"
                      >
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <CampaignCardSkeleton key={i} />
                        ))}
                      </motion.div>
                    ) : displayedCampaigns.length === 0 ? (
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
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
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
                              className="btn-secondary px-4 py-2.5 rounded-xl text-sm"
                            >
                              <RotateCcw className="w-4 h-4" />
                              <span>نمایش همه باکس‌ها</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => requireAuth(() => setShowCreateModal(true), 'explore')}
                            className="btn-brand px-5 py-2.5 rounded-xl text-sm"
                          >
                            <Plus className="w-4 h-4" />
                            <span>ساخت باکس جدید</span>
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`campaigns-${viewMode}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className={
                          viewMode === 'list'
                            ? 'flex flex-col gap-3.5'
                            : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch'
                        }
                      >
                        {displayedCampaigns.map((camp, idx) => (
                          <CampaignCard
                            key={camp.id}
                            index={idx}
                            campaign={camp}
                            viewMode={viewMode}
                            isCompared={compareIds.includes(camp.id)}
                            onToggleCompare={handleToggleCompare}
                            onParticipate={handleOpenParticipate}
                            onOpenDetail={openCampaignDetail}
                            onQuickView={handleOpenQuickView}
                            onOpenQr={setQrCampaign}
                            onDelete={handleDeleteFromExplore}
                            onToggleBookmark={handleToggleBookmark}
                          />
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>
                </div>

                {/* جایگاه اختصاصی تبلیغات و اسپانسرینگ اطراف دانشگاه سمنان */}
                <div className="pt-4">
                  <AdSponsorBanner />
                </div>
              </motion.main>
            )}
            </AnimatePresence>
          </div>

          {/* فوتر مینیمال ۳-ستونه */}
          <Footer
            onNavigateExplore={() => {
              setStorefrontTab('all');
              setActiveTab('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateDashboard={() => openDashboardTab('created')}
            onOpenSupport={() => setShowSupportModal(true)}
            onJumpGuide={() => jumpToTrustSection('how')}
          />

          {/* نوار شناور و مودال مقایسه کنارهم باکس‌ها */}
          <CompareDrawer
            items={compareItems}
            modalOpen={showCompareModal}
            onOpenModal={() => setShowCompareModal(true)}
            onCloseModal={() => setShowCompareModal(false)}
            onRemoveItem={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
            onClearAll={() => {
              setCompareIds([]);
              toast.success('لیست مقایسه پاک‌سازی شد.');
            }}
            onParticipate={handleOpenParticipate}
            onOpenDetail={openCampaignDetail}
          />

          {/* پشتیبانی و راهنمای شناور */}
          <DormAssistantWidget
            user={user}
            campaigns={catalogSource}
            externalOpen={assistantOpen}
            onExternalOpenChange={setAssistantOpen}
            onSelectCampaign={openCampaignDetail}
            onOpenWallet={() =>
              requireAuth(() => {
                setSuggestedTopUp(200000);
                setShowWalletModal(true);
              }, 'explore')
            }
            onOpenCreate={() => requireAuth(() => setShowCreateModal(true), 'explore')}
            onOpenDashboard={() => openDashboardTab('created')}
            onOpenTransactions={() => openDashboardTab('transactions')}
            onOpenGuide={() => jumpToTrustSection('how')}
            onOpenSupport={() => setShowSupportModal(true)}
            onOpenLogin={() => {
              postLoginReturnRef.current = { tab: activeTab, action: null };
              setActiveTab('login');
            }}
          />

          {/* مودال‌ها با انیمیشن ورود و خروج روان */}
          <AnimatePresence>
            {showCommandPalette && (
              <CommandPalette
                key="command-palette"
                campaigns={catalogSource}
                isAdmin={isAdminUser(user)}
                darkMode={darkMode}
                onClose={() => setShowCommandPalette(false)}
                onSelectCampaign={openCampaignDetail}
                onSelectCategory={(catId) => {
                  setActiveTab('explore');
                  setCategoryFilter(catId);
                }}
                onToggleBookmarksFilter={() => {
                  if (!user) {
                    requireAuth(null, 'explore');
                    return;
                  }
                  setActiveTab('explore');
                  setBookmarkedOnly((prev) => !prev);
                }}
                onNavigateTab={handleTabChange}
                onOpenCreate={() => requireAuth(() => setShowCreateModal(true), 'explore')}
                onOpenWallet={() =>
                  requireAuth(() => {
                    setSuggestedTopUp(200000);
                    setShowWalletModal(true);
                  }, 'explore')
                }
                onOpenProfile={() => requireAuth(() => setShowProfileModal(true), 'explore')}
                onOpenTransactions={() => openDashboardTab('transactions')}
                onOpenCalculator={() => openDashboardTab('calculator')}
                onOpenAppearanceSettings={() => openDashboardTab('settings')}
                onOpenTour={() => setShowTourModal(true)}
                onJumpRedLines={() => jumpToTrustSection('redlines')}
                onOpenSupport={() => setShowSupportModal(true)}
                onOpenShortcuts={() => setShowShortcutsModal(true)}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onSelectAccent={(themeId) => setAccentTheme(themeId)}
              />
            )}
            {showShortcutsModal && (
              <KeyboardShortcutsModal
                key="shortcuts-modal"
                onClose={() => setShowShortcutsModal(false)}
              />
            )}
            {showMobileQrModal && (
              <MobileAccessModal
                key="mobile-access-modal"
                onClose={() => setShowMobileQrModal(false)}
              />
            )}
            {quickViewCampaign && (
              <QuickViewModal
                key={`quick-view-${quickViewCampaign.id}`}
                campaign={quickViewCampaign}
                isCompared={compareIds.includes(quickViewCampaign.id)}
                onClose={() => setQuickViewCampaign(null)}
                onParticipate={handleOpenParticipate}
                onOpenFullDetail={openCampaignDetail}
                onOpenQr={setQrCampaign}
                onOpenLightbox={setLightboxImage}
                onToggleCompare={handleToggleCompare}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {qrCampaign && (
              <BoxQrModal
                key={`qr-modal-${qrCampaign.id}`}
                campaign={qrCampaign}
                onClose={() => setQrCampaign(null)}
              />
            )}
            {lightboxImage && (
              <ImageLightbox
                key="image-lightbox"
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                caption={lightboxImage.caption}
                onClose={() => setLightboxImage(null)}
              />
            )}
            {showSupportModal && (
              <SupportModal
                key="support-modal"
                user={user}
                campaigns={catalogSource}
                onClose={() => setShowSupportModal(false)}
              />
            )}
            {showTourModal && (
              <InteractiveTourModal
                key="interactive-tour-modal"
                onClose={() => setShowTourModal(false)}
                onOpenCreate={() => requireAuth(() => setShowCreateModal(true), 'explore')}
              />
            )}
            {detailCampaign && (
              <CampaignDetailModal
                key="detail-modal"
                campaign={detailCampaign}
                onClose={() => setDetailCampaign(null)}
                onParticipate={handleOpenParticipate}
                onToggleBookmark={handleToggleBookmark}
                onOpenQr={setQrCampaign}
                onOpenLightbox={setLightboxImage}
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
                key={createDraft ? `create-draft-${createDraft.id}` : 'create-modal'}
                initialDraft={createDraft}
                onClose={() => {
                  setShowCreateModal(false);
                  setCreateDraft(null);
                }}
                onCreated={(createdCamp) => {
                  if (createdCamp?.id) {
                    recordRecentlyViewed(createdCamp);
                  }
                  setCreateDraft(null);
                  fetchCampaigns();
                }}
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