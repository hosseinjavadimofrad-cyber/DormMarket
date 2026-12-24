import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  Plus,
  Sun,
  Moon,
  LogOut,
  LogIn,
  LayoutDashboard,
  Store,
  Wallet,
  Bell,
  User,
  ShieldCheck,
  ReceiptText,
  Building2,
  Star,
  ChevronLeft,
  ChevronDown,
  X,
  Search,
  Palette,
  Check,
  Compass,
  Headphones,
  Keyboard,
  Type,
  Calculator,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPrice, isAdminUser, ACCENT_THEMES } from '../utils/helpers';
import NotificationDrawer from './NotificationDrawer';

export default function Navbar({
  activeTab,
  setActiveTab,
  onOpenLogin,
  onOpenCreate,
  onOpenWallet,
  onOpenProfile,
  onOpenTransactions,
  onOpenCalculator,
  onOpenAppearanceSettings,
  onOpenCommandPalette,
  onJumpRedLines,
  onOpenSupport,
  onOpenShortcuts,
  onOpenMobileQr,
  darkMode,
  setDarkMode,
  accentTheme = 'indigo',
  setAccentTheme,
  fontSizeMode = 'normal',
  setFontSizeMode,
  openDisputesCount = 0,
}) {
  const { user, logout } = useAuth();
  const isGuest = !user;
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const admin = isAdminUser(user);

  useEffect(() => {
    if (user) {
      api
        .get('/campaigns/notifications/')
        .then((res) => setNotifs(res.data))
        .catch(() => {});
    }
  }, [user, activeTab]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  const handleToggleNotifs = () => {
    const nextOpen = !showNotifs;
    setShowNotifs(nextOpen);
    setProfileMenuOpen(false);
    if (nextOpen && user) {
      api
        .get('/campaigns/notifications/')
        .then((res) => setNotifs(res.data))
        .catch(() => {});
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post('/campaigns/notifications/read/');
      setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {}
  };

  const runDrawerAction = (fn) => {
    setDrawerOpen(false);
    fn?.();
  };

  const currentAccentObj = ACCENT_THEMES.find((t) => t.id === accentTheme) || ACCENT_THEMES[0];

  const drawerNavItems = [
    {
      id: 'command',
      label: 'جستجو و فرمان سریع (Ctrl+K)',
      sub: 'جستجوی زنده باکس‌ها و اجرای سریع دستورات',
      icon: Search,
      isActive: false,
      iconBg:
        'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70',
      onClick: () => runDrawerAction(onOpenCommandPalette),
    },
    {
      id: 'explore',
      label: 'ویترین باکس‌ها',
      sub: 'مشاهده و مقایسه خریدهای گروهی فعال',
      icon: Store,
      isActive: activeTab === 'explore',
      iconBg:
        'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
      onClick: () => runDrawerAction(() => setActiveTab('explore')),
    },
    ...(user
      ? [
          {
            id: 'dashboard',
            label: 'داشبورد من',
            sub: 'باکس‌های ساخته‌شده، مشارکت‌ها و تراکنش‌ها',
            icon: LayoutDashboard,
            isActive: activeTab === 'dashboard',
            iconBg:
              'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
            onClick: () => runDrawerAction(() => setActiveTab('dashboard')),
          },
          {
            id: 'create',
            label: 'ساخت باکس جدید',
            sub: 'راه‌اندازی خرید عمده به‌عنوان سرگروه',
            icon: Plus,
            isActive: false,
            iconBg:
              'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
            onClick: () => runDrawerAction(onOpenCreate),
          },
          {
            id: 'transactions',
            label: 'تراکنش‌های مالی',
            sub: 'دفتر کل واریز، رزرو و تسویه امانی',
            icon: ReceiptText,
            isActive: false,
            iconBg:
              'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/70',
            onClick: () =>
              runDrawerAction(() => {
                if (onOpenTransactions) onOpenTransactions();
                else setActiveTab('dashboard');
              }),
          },
          ...(onOpenCalculator
            ? [
                {
                  id: 'calculator',
                  label: 'ماشین‌حساب صرفه‌جویی',
                  sub: 'برآورد سود خرید گروهی نسبت به تک‌فروشی',
                  icon: Calculator,
                  isActive: false,
                  iconBg:
                    'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
                  onClick: () => runDrawerAction(onOpenCalculator),
                },
              ]
            : []),
          ...(onOpenAppearanceSettings
            ? [
                {
                  id: 'appearance-settings',
                  label: 'تنظیمات ظاهر',
                  sub: 'رنگ اصلی، اندازه فونت و حالت روز/شب',
                  icon: SlidersHorizontal,
                  isActive: false,
                  iconBg:
                    'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
                  onClick: () => runDrawerAction(onOpenAppearanceSettings),
                },
              ]
            : []),
        ]
      : []),
    ...(admin
      ? [
          {
            id: 'admin',
            label: 'پنل مدیریت',
            sub: 'آمار، ممیزی مالی، مدیریت کاربران و باکس‌ها',
            icon: ShieldCheck,
            isActive: activeTab === 'admin',
            iconBg:
              'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/70',
            onClick: () => runDrawerAction(() => setActiveTab('admin')),
          },
        ]
      : []),
    ...(onJumpRedLines
      ? [
          {
            id: 'guide',
            label: 'راهنمای سامانه و چرخه امانی',
            sub: 'نحوه خرید گروهی، حریم خصوصی و سوالات متداول',
            icon: Compass,
            isActive: activeTab === 'guide',
            iconBg:
              'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
            onClick: () => runDrawerAction(() => setActiveTab('guide')),
          },
        ]
      : []),
    ...(onOpenSupport
      ? [
          {
            id: 'support',
            label: 'پشتیبانی و ثبت گزارش',
            sub: 'ثبت تیکت پیگیری با کد رهگیری',
            icon: Headphones,
            isActive: false,
            iconBg:
              'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
            onClick: () => runDrawerAction(onOpenSupport),
          },
        ]
      : []),
    ...(onOpenShortcuts
      ? [
          {
            id: 'shortcuts',
            label: 'میانبرهای کیبورد (?)',
            sub: 'کلیدهای دسترسی سریع در صفحه',
            icon: Keyboard,
            isActive: false,
            iconBg:
              'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700',
            onClick: () => runDrawerAction(onOpenShortcuts),
          },
        ]
      : []),
    ...(onOpenMobileQr
      ? [
          {
            id: 'mobile-qr',
            label: 'اتصال با موبایل (QR)',
            sub: 'اسکن کد برای باز کردن روی گوشی',
            icon: Smartphone,
            isActive: false,
            iconBg:
              'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
            onClick: () => runDrawerAction(onOpenMobileQr),
          },
        ]
      : []),
    ...(user
      ? [
          {
            id: 'profile',
            label: 'ویرایش پروفایل',
            sub: 'خوابگاه، شماره اتاق و مشخصات فردی',
            icon: User,
            isActive: false,
            iconBg:
              'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700',
            onClick: () => runDrawerAction(onOpenProfile),
          },
        ]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/85 dark:bg-slate-950/85 border-b border-slate-200/70 dark:border-slate-800/70 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* دکمه همبرگری ظریف + لوگو */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'بستن منوی دسترسی سریع' : 'باز کردن منوی دسترسی سریع'}
              aria-expanded={drawerOpen}
              title="منوی دسترسی سریع"
              className="min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/70 dark:border-slate-800 flex flex-col items-center justify-center gap-[4px] transition-colors cursor-pointer touch-manipulation select-none shrink-0 group"
            >
              <motion.span
                animate={drawerOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="w-4 h-[1.8px] rounded-full bg-slate-700 dark:bg-slate-200 origin-center block"
              />
              <motion.span
                animate={drawerOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.16 }}
                className="w-4 h-[1.8px] rounded-full bg-slate-700 dark:bg-slate-200 block"
              />
              <motion.span
                animate={drawerOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="w-4 h-[1.8px] rounded-full bg-slate-700 dark:bg-slate-200 origin-center block"
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="flex items-center gap-2 cursor-pointer shrink-0 text-right group whitespace-nowrap"
            >
              <div className="w-8 h-8 rounded-xl bg-[image:var(--brand-gradient)] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="font-black text-base sm:text-lg text-slate-900 dark:text-white tracking-normal hidden sm:block">
                DormMarket
              </span>
            </button>
          </div>

          {/* ناوبری مرکزی: کپسول‌های رنگی متمایز و خوانا */}
          <nav className="hidden md:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`whitespace-nowrap shrink-0 h-9 flex items-center gap-1.5 px-3.5 rounded-xl text-xs lg:text-sm font-bold border transition-all cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-500/25 dark:bg-rose-500 dark:border-rose-400'
                  : 'bg-rose-50/90 text-rose-700 border-rose-200/75 hover:bg-rose-100/90 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 dark:hover:bg-rose-500/25'
              }`}
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>ویترین</span>
            </button>

            {isGuest ? (
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`whitespace-nowrap shrink-0 h-9 flex items-center gap-1.5 px-3.5 rounded-xl text-xs lg:text-sm font-bold border transition-all cursor-pointer ${
                  activeTab === 'guide'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/25 dark:bg-sky-500 dark:border-sky-400'
                    : 'bg-sky-50/90 text-sky-700 border-sky-200/75 hover:bg-sky-100/90 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30 dark:hover:bg-sky-500/25'
                }`}
              >
                <Compass className="w-4 h-4 shrink-0" />
                <span>راهنما</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className={`whitespace-nowrap shrink-0 h-9 flex items-center gap-1.5 px-3.5 rounded-xl text-xs lg:text-sm font-bold border transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/25 dark:bg-indigo-500 dark:border-indigo-400'
                    : 'bg-indigo-50/90 text-indigo-700 border-indigo-200/75 hover:bg-indigo-100/90 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 dark:hover:bg-indigo-500/25'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>داشبورد من</span>
              </button>
            )}

            {admin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`whitespace-nowrap shrink-0 h-9 flex items-center gap-1.5 px-3.5 rounded-xl text-xs lg:text-sm font-bold border transition-all cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/25 dark:bg-violet-500 dark:border-violet-400'
                    : 'bg-violet-50/90 text-violet-700 border-violet-200/75 hover:bg-violet-100/90 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 dark:hover:bg-violet-500/25'
                }`}
              >
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'admin' ? 'text-white' : 'text-violet-600 dark:text-violet-300'
                  }`}
                />
                <span>مدیریت</span>
                {openDisputesCount > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center tabular-nums ${
                      activeTab === 'admin'
                        ? 'bg-white text-violet-700'
                        : 'bg-amber-500 text-white'
                    }`}
                    title={`${openDisputesCount.toLocaleString('fa-IR')} اختلاف مالی باز`}
                  >
                    {openDisputesCount.toLocaleString('fa-IR')}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* ابزارهای کاربر یا دکمه ورود مهمان */}
          <div className="flex items-center gap-1.5 relative shrink-0">
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="جستجو و دستور سریع (Ctrl + K)"
                aria-label="جستجو"
                className="whitespace-nowrap shrink-0 h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer touch-manipulation select-none"
              >
                <Search className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">جستجو</span>
                <kbd
                  dir="ltr"
                  className="hidden md:inline-block whitespace-nowrap px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-[10px] font-bold text-slate-500 dark:text-slate-400"
                >
                  Ctrl K
                </kbd>
              </button>
            )}

            {isGuest ? (
              <>
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                  aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                  className="btn-icon-soft w-9 h-9 rounded-xl text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer touch-manipulation select-none shrink-0"
                >
                  {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-brand whitespace-nowrap shrink-0 h-9 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold shadow-sm"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>ورود / ثبت‌نام</span>
                </button>
              </>
            ) : (
              <>
                {/* نشانگر زمردی کیف پول */}
                <button
                  type="button"
                  onClick={onOpenWallet}
                  title="شارژ و مدیریت کیف پول"
                  className="whitespace-nowrap shrink-0 h-9 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-500/15 hover:bg-emerald-100/90 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs sm:text-sm shadow-xs transition-all cursor-pointer touch-manipulation select-none tabular-nums"
                >
                  <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{formatPrice(user?.wallet_balance)}</span>
                  <span className="hidden xl:inline text-[11px] font-bold text-emerald-700/80 dark:text-emerald-300/80">
                    تومان
                  </span>
                </button>

                {/* دکمه ساخت باکس با گرادینت برند */}
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="hidden lg:inline-flex btn-brand whitespace-nowrap shrink-0 h-9 px-3.5 rounded-xl text-xs lg:text-sm font-bold shadow-sm touch-manipulation select-none"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>ساخت باکس</span>
                </button>

                {/* اعلان‌ها */}
                <button
                  type="button"
                  onClick={handleToggleNotifs}
                  title="مرکز اعلان‌ها"
                  aria-label="مرکز اعلان‌ها"
                  className="btn-icon-soft w-9 h-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 relative touch-manipulation select-none shrink-0"
                >
                  <Bell className="w-4 h-4 shrink-0" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full tabular-nums">
                      {unreadCount.toLocaleString('fa-IR')}
                    </span>
                  )}
                </button>

                {/* تغییر تم */}
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                  aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                  className="btn-icon-soft w-9 h-9 rounded-xl text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer touch-manipulation select-none shrink-0"
                >
                  {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
                </button>

                {/* منوی کشویی پروفایل کاربری */}
                <div className="relative shrink-0" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen((prev) => !prev);
                      setShowNotifs(false);
                    }}
                    aria-expanded={profileMenuOpen}
                    aria-label="منوی حساب کاربری"
                    title="حساب کاربری و تنظیمات"
                    className={`min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 sm:gap-2 px-1.5 sm:pl-2.5 sm:pr-1.5 py-1.5 rounded-xl border transition-all cursor-pointer touch-manipulation select-none ${
                      profileMenuOpen
                        ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white'
                        : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-black text-xs flex items-center justify-center shrink-0">
                      {(user?.first_name?.[0] || 'د') + (user?.last_name?.[0] || '')}
                    </div>
                    <span className="hidden xl:inline text-sm font-bold max-w-[92px] truncate">
                      {user?.first_name || 'پروفایل'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform hidden sm:block shrink-0 ${
                        profileMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {profileMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.14 }}
                        className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto mt-2 sm:w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden z-50"
                      >
                        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-black text-sm flex items-center justify-center shrink-0">
                              {(user?.first_name?.[0] || 'د') + (user?.last_name?.[0] || '')}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {user?.first_name} {user?.last_name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {user?.dormitory_name || 'خوابگاه دانشجویی'}
                                {user?.room_number ? ` • اتاق ${user.room_number}` : ''}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="p-2 space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onOpenProfile?.();
                            }}
                            className="w-full px-3 py-2 rounded-xl text-right flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <User className="w-4 h-4 text-slate-500 shrink-0" />
                            <span>ویرایش پروفایل</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              setActiveTab('dashboard');
                            }}
                            className="w-full px-3 py-2 rounded-xl text-right flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <LayoutDashboard className="w-4 h-4 text-slate-500 shrink-0" />
                            <span>داشبورد من</span>
                          </button>

                          {admin && (
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false);
                                setActiveTab('admin');
                              }}
                              className="w-full px-3 py-2 rounded-xl text-right flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <ShieldCheck className="w-4 h-4 text-rose-500 shrink-0" />
                              <span>پنل مدیریت</span>
                            </button>
                          )}

                          {onOpenCalculator && (
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false);
                                onOpenCalculator();
                              }}
                              className="w-full px-3 py-2 rounded-xl text-right flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Calculator className="w-4 h-4 text-slate-500 shrink-0" />
                              <span>ماشین‌حساب صرفه‌جویی</span>
                            </button>
                          )}

                          {onOpenAppearanceSettings && (
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false);
                                onOpenAppearanceSettings();
                              }}
                              className="w-full px-3 py-2 rounded-xl text-right flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Palette className="w-4 h-4 text-slate-500 shrink-0" />
                              <span>تنظیمات ظاهر</span>
                            </button>
                          )}

                          <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />

                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              logout();
                            }}
                            className="w-full px-3 py-2 rounded-xl text-right flex items-center gap-2.5 text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          >
                            <LogOut className="w-4 h-4 shrink-0" />
                            <span>خروج از حساب</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* منوی کشویی همبرگری مدرن از سمت راست (RTL Drawer) */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm"
            />

            <motion.aside
              key="drawer-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              aria-label="منوی کشویی ناوبری"
              className="fixed top-0 right-0 bottom-0 z-[55] w-[86vw] max-w-[345px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-l border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col overflow-y-auto tracking-normal"
            >
              {/* هدر داخل منو */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/25">
                    <ShoppingBag className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">DormMarket</p>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      منوی سریع پلتفرم خوابگاهی
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="بستن منو"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-4 flex-1">
                {/* کارت خلاصه کاربر یا دعوت ورود مهمان */}
                {isGuest ? (
                  <div className="rounded-2xl bg-slate-900 p-4 text-white border border-slate-800 space-y-3">
                    <p className="text-sm font-bold">ورود به حساب DormMarket</p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      برای رزرو سهم، ساخت باکس جدید و دسترسی به کیف پول وارد شوید یا از حساب آزمایشی استفاده کنید.
                    </p>
                    <button
                      type="button"
                      onClick={() => runDrawerAction(onOpenLogin)}
                      className="btn-brand w-full h-10 rounded-xl text-xs font-bold"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>ورود / ثبت‌نام</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-900 p-4 text-white border border-slate-800 space-y-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center font-black text-sm shrink-0">
                        {(user?.first_name?.[0] || 'د') + (user?.last_name?.[0] || '')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-sm truncate">
                            {user?.first_name} {user?.last_name}
                          </p>
                          {user?.rating_count > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-200 text-[10px] font-bold tabular-nums shrink-0">
                              <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                              {Number(user.rating_avg).toLocaleString('fa-IR')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 flex items-center gap-1 truncate mt-0.5">
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {user?.dormitory_name || 'خوابگاه دانشجویی'}
                            {user?.room_number ? ` • اتاق ${user.room_number}` : ''}
                          </span>
                        </p>
                        <p className="text-[10px] text-slate-400 tabular-nums mt-0.5" dir="ltr">
                          {user?.phone_number}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-300 block">موجودی کیف پول</span>
                        <span className="text-base font-black text-white tabular-nums">
                          {formatPrice(user?.wallet_balance)}{' '}
                          <span className="text-[11px] font-medium text-emerald-300">تومان</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => runDrawerAction(onOpenWallet)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        شارژ کیف پول
                      </button>
                    </div>
                  </div>
                )}

                {/* لینک‌های ناوبری با آیکون‌های رنگی لطیف */}
                <div className="space-y-1.5">
                  {drawerNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className={`w-full p-2.5 rounded-xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer group ${
                          item.isActive
                            ? 'bg-indigo-50/90 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/80 shadow-2xs'
                            : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:border-slate-200/70 dark:hover:border-slate-700/70'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${item.iconBg}`}
                          >
                            <Icon className="w-4.5 h-4.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                              {item.label}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {item.sub}
                            </p>
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 group-hover:-translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}

                  {/* سوییچ اندازه نوشته‌ها (استاندارد / درشت) داخل منوی همبرگری */}
                  {typeof setFontSizeMode === 'function' && (
                    <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <Type className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          اندازه نوشته‌ها
                        </span>
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                          {fontSizeMode === 'large' ? 'درشت' : 'استاندارد'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFontSizeMode('normal')}
                          className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                            fontSizeMode === 'normal'
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                          }`}
                        >
                          استاندارد
                        </button>
                        <button
                          type="button"
                          onClick={() => setFontSizeMode('large')}
                          className={`py-2 px-3 rounded-xl text-sm font-extrabold border transition-all cursor-pointer ${
                            fontSizeMode === 'large'
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                          }`}
                        >
                          درشت‌تر (+A)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* انتخاب رنگ برند داخل منوی همبرگری */}
                  {typeof setAccentTheme === 'function' && (
                    <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          رنگ برند سایت
                        </span>
                        <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                          {currentAccentObj.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {ACCENT_THEMES.map((t) => {
                          const selected = accentTheme === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setAccentTheme(t.id)}
                              className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                                selected
                                  ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 shadow-2xs text-slate-900 dark:text-white'
                                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-slate-900/50'
                              }`}
                            >
                              <span
                                className="w-5 h-5 rounded-full flex items-center justify-center text-white shadow-xs"
                                style={{
                                  backgroundImage: `linear-gradient(135deg, ${t.swatch}, ${t.secondary})`,
                                }}
                              >
                                {selected && <Check className="w-3 h-3" />}
                              </span>
                              <span>{t.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* سوییچ تم روشن و تاریک داخل منو */}
                  <button
                    type="button"
                    onClick={() => setDarkMode(!darkMode)}
                    className="w-full p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-right flex items-center justify-between gap-3 transition-colors cursor-pointer group mt-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl border border-amber-200/70 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                        {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                          تم نمایش سایت
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          فعلی: {darkMode ? 'حالت تاریک' : 'حالت روشن'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                      تغییر تم
                    </span>
                  </button>
                </div>
              </div>

              {/* فوتر خروج از حساب (فقط کاربران واردشده) */}
              {!isGuest && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => runDrawerAction(logout)}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200/70 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>خروج از حساب کاربری</span>
                  </button>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* پنل کشویی اعلان‌ها */}
      {!isGuest && (
        <NotificationDrawer
          isOpen={showNotifs}
          notifications={notifs}
          unreadCount={unreadCount}
          onClose={() => setShowNotifs(false)}
          onMarkAllRead={handleMarkAllRead}
        />
      )}

      {/* نوار ناوبری پایین صفحه اختصاصی موبایل */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5">
        <div className="max-w-md mx-auto flex items-center justify-around gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
              activeTab === 'explore'
                ? 'text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>ویترین</span>
          </button>

          {isGuest ? (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  activeTab === 'guide'
                    ? 'text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>راهنما</span>
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>ورود / ثبت‌نام</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>داشبورد</span>
              </button>

              <button
                type="button"
                onClick={onOpenCreate}
                className="btn-brand px-3.5 py-2.5 -mt-3 rounded-xl"
                aria-label="ساخت باکس جدید"
              >
                <Plus className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onOpenProfile}
                className="flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>پروفایل</span>
              </button>

              {admin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    activeTab === 'admin'
                      ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>مدیریت</span>
                </button>
              )}
            </>
          )}
        </div>
      </nav>
    </>
  );
}
