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
  UserRound,
  ShieldCheck,
  ReceiptText,
  ChevronLeft,
  ChevronDown,
  X,
  Search,
  Palette,
  Check,
  Compass,
  Type,
  Calculator,
  SlidersHorizontal,
  Code2,
  MessageCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPrice, isAdminUser, ACCENT_THEMES } from '../utils/helpers';
import NotificationDrawer from './NotificationDrawer';
import {
  MODAL_BACKDROP_TRANSITION,
  DRAWER_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';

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
  onOpenAssistant,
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
    setShowNotifs(false);
    setProfileMenuOpen(false);
    fn?.();
  };

  const goToExplore = () => {
    setDrawerOpen(false);
    setShowNotifs(false);
    setProfileMenuOpen(false);
    setActiveTab('explore');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const drawerPrimaryItems = [
    {
      id: 'explore',
      label: 'ویترین باکس‌ها',
      icon: Store,
      isActive: activeTab === 'explore',
      iconBg:
        'bg-[var(--brand-soft-bg)] text-[var(--brand-primary-hex)] border-[var(--brand-soft-border)]',
      onClick: goToExplore,
    },
    ...(user
      ? [
          {
            id: 'dashboard',
            label: 'داشبورد من',
            icon: LayoutDashboard,
            isActive: activeTab === 'dashboard',
            iconBg:
              'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-500/30',
            onClick: () => runDrawerAction(() => setActiveTab('dashboard')),
          },
          {
            id: 'create',
            label: 'ساخت باکس جدید',
            icon: Plus,
            isActive: false,
            iconBg:
              'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/30',
            onClick: () => runDrawerAction(onOpenCreate),
          },
        ]
      : []),
  ];

  const drawerToolItems = [
    ...(user
      ? [
          {
            id: 'transactions',
            label: 'تراکنش‌های مالی',
            icon: ReceiptText,
            isActive: false,
            iconBg:
              'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-200/70 dark:border-amber-500/30',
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
                  icon: Calculator,
                  isActive: false,
                  iconBg:
                    'bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-200/70 dark:border-teal-500/30',
                  onClick: () => runDrawerAction(onOpenCalculator),
                },
              ]
            : []),
          ...(onOpenAppearanceSettings
            ? [
                {
                  id: 'appearance-settings',
                  label: 'تنظیمات ظاهر',
                  icon: SlidersHorizontal,
                  isActive: false,
                  iconBg:
                    'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700',
                  onClick: () => runDrawerAction(onOpenAppearanceSettings),
                },
              ]
            : []),
        ]
      : []),
    ...(onOpenAssistant
      ? [
          {
            id: 'assistant',
            label: 'پشتیبانی و راهنما',
            icon: MessageCircle,
            isActive: false,
            iconBg:
              'bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-200/70 dark:border-sky-500/30',
            onClick: () => runDrawerAction(onOpenAssistant),
          },
        ]
      : []),
    ...(admin
      ? [
          {
            id: 'admin',
            label: 'پنل مدیریت',
            icon: ShieldCheck,
            isActive: activeTab === 'admin',
            iconBg:
              'bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-200/70 dark:border-violet-500/30',
            onClick: () => runDrawerAction(() => setActiveTab('admin')),
          },
        ]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip backdrop-blur-md bg-white/85 dark:bg-slate-950/85 border-b border-slate-200/70 dark:border-slate-800/70 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3">
          {/* دکمه همبرگری ظریف + لوگو */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'بستن منوی دسترسی سریع' : 'باز کردن منوی دسترسی سریع'}
              aria-expanded={drawerOpen}
              title="منوی دسترسی سریع"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/70 dark:border-slate-800 flex flex-col items-center justify-center gap-[4px] transition-colors cursor-pointer touch-manipulation select-none shrink-0 group"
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
              onClick={goToExplore}
              className="flex items-center gap-2 cursor-pointer shrink-0 text-right group whitespace-nowrap"
            >
              <div className="w-8 h-8 rounded-xl bg-[image:var(--brand-gradient)] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span
                dir="ltr"
                className="font-bold text-base sm:text-lg text-slate-900 dark:text-white tracking-normal whitespace-nowrap shrink-0 hidden sm:block"
              >
                DormMarket
              </span>
            </button>
          </div>

          {/* ناوبری مرکزی: هماهنگ با رنگ برند اصلی سایت */}
          <nav className="hidden md:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={goToExplore}
              className={`whitespace-nowrap shrink-0 h-9 flex items-center gap-1.5 px-3.5 rounded-xl text-xs lg:text-sm font-bold border transition-all cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-[image:var(--brand-gradient)] text-white border-transparent shadow-sm shadow-indigo-500/25'
                  : 'bg-[var(--brand-soft-bg)] text-[var(--brand-primary-hex)] border-[var(--brand-soft-border)] hover:bg-indigo-100/80 dark:text-indigo-300 dark:hover:bg-indigo-500/25'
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
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/25 dark:bg-indigo-500 dark:border-indigo-400'
                    : 'bg-slate-100/90 text-slate-700 border-slate-200/80 hover:bg-indigo-50/80 hover:text-indigo-700 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700/80 dark:hover:bg-indigo-500/20'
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
                    ? 'bg-[image:var(--brand-gradient)] text-white border-transparent shadow-sm shadow-indigo-500/25'
                    : 'bg-slate-100/90 text-slate-700 border-slate-200/80 hover:bg-indigo-50/90 hover:text-indigo-700 hover:border-indigo-200/75 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700/80 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-200'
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
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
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
          <div className="flex items-center gap-1 sm:gap-1.5 relative min-w-0 shrink-0">
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="جستجو و دستور سریع (Ctrl + K)"
                aria-label="جستجو"
                className="whitespace-nowrap shrink-0 w-8 h-8 sm:w-auto sm:h-9 sm:px-3 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer touch-manipulation select-none"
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
                  className="btn-icon-soft w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer touch-manipulation select-none shrink-0"
                >
                  {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-brand whitespace-nowrap shrink-0 h-8 sm:h-9 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold shadow-sm"
                >
                  <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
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
                  className="whitespace-nowrap shrink-0 h-8 sm:h-9 max-w-[104px] sm:max-w-none flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-500/15 hover:bg-emerald-100/90 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px] sm:text-sm shadow-xs transition-all cursor-pointer touch-manipulation select-none tabular-nums"
                >
                  <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span dir="ltr" className="inline-block truncate tabular-nums">
                    {formatPrice(user?.wallet_balance)}
                  </span>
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
                  className="btn-icon-soft w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 relative touch-manipulation select-none shrink-0"
                >
                  <Bell className="w-4 h-4 shrink-0" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 min-w-[15px] h-[15px] px-1 bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full tabular-nums">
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
                  className="btn-icon-soft w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer touch-manipulation select-none shrink-0"
                >
                  {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
                </button>

                {/* منوی کشویی پروفایل کاربری (در موبایل از نوار پایین و منوی همبرگری در دسترس است) */}
                <div className="relative shrink-0 hidden sm:block" ref={profileMenuRef}>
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
                    <div className="w-7 h-7 rounded-lg bg-[image:var(--brand-gradient)] text-white flex items-center justify-center shadow-xs shrink-0">
                      <UserRound className="w-4 h-4 shrink-0" strokeWidth={2.2} />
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
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto mt-2 sm:w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden z-50"
                      >
                        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-xl bg-[image:var(--brand-gradient)] text-white flex items-center justify-center shadow-sm shrink-0">
                              <UserRound className="w-5 h-5 shrink-0" strokeWidth={2.1} />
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
              transition={MODAL_BACKDROP_TRANSITION}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm"
            />

            <motion.aside
              key="drawer-panel"
              initial={{ x: '100%', opacity: 0.7 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.7 }}
              transition={DRAWER_PANEL_TRANSITION}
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
                    <p className="text-sm font-bold text-slate-900 dark:text-white">DormMarket</p>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      منوی سریع پلتفرم خوابگاهی
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="بستن منو"
                  className="btn-close-modal w-8.5 h-8.5 rounded-xl shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 space-y-3 flex-1">
                {/* کارت جمع‌وجور کاربر یا دعوت ورود مهمان */}
                {isGuest ? (
                  <div className="rounded-2xl ui-hero-banner p-4 text-white space-y-2.5">
                    <p className="text-sm font-bold">ورود به DormMarket</p>
                    <p className="text-xs text-white/85 leading-relaxed">
                      برای رزرو سهم و مدیریت کیف پول وارد شوید.
                    </p>
                    <button
                      type="button"
                      onClick={() => runDrawerAction(onOpenLogin)}
                      className="w-full h-9 rounded-full bg-white text-slate-900 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>ورود / ثبت‌نام</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-900 dark:bg-slate-950 p-3.5 text-white border border-slate-800 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[image:var(--brand-gradient)] text-white flex items-center justify-center shadow-sm shrink-0">
                        <UserRound className="w-4.5 h-4.5 shrink-0" strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-sm truncate">
                          {user?.first_name} {user?.last_name}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-300 mt-0.5 truncate">
                          <span>{user?.dormitory_name || 'خوابگاه'}</span>
                          <span className="opacity-40">•</span>
                          <span dir="ltr" className="tabular-nums">{user?.phone_number}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {formatPrice(user?.wallet_balance)}
                        </span>{' '}
                        <span className="text-[11px] font-medium text-emerald-300">تومان</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => runDrawerAction(onOpenWallet)}
                        className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                      >
                        <Plus className="w-3 h-3" />
                        <span>شارژ</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* گروه ۱: بخش اصلی */}
                <div className="space-y-1">
                  {drawerPrimaryItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className={`w-full py-2.5 px-3 rounded-2xl border text-right flex items-center justify-between gap-2.5 transition-all cursor-pointer group ${
                          item.isActive
                            ? 'bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-200'
                            : 'bg-transparent border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${item.iconBg}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold whitespace-nowrap">{item.label}</span>
                        </div>
                        <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-[var(--brand-primary-hex)] group-hover:-translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>

                {/* گروه ۲: ابزارها */}
                {drawerToolItems.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    <p className="px-3 pb-0.5 text-[11px] font-bold text-slate-400">ابزارها</p>
                    {drawerToolItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onClick}
                          className={`w-full py-2.5 px-3 rounded-2xl border text-right flex items-center justify-between gap-2.5 transition-all cursor-pointer group ${
                            item.isActive
                              ? 'bg-violet-50/90 dark:bg-violet-500/15 border-violet-200/80 dark:border-violet-500/30 text-violet-700 dark:text-violet-200'
                              : 'bg-transparent border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${item.iconBg}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-bold whitespace-nowrap">{item.label}</span>
                          </div>
                          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-[var(--brand-primary-hex)] group-hover:-translate-x-0.5 transition-all shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* تنظیمات سریع ظاهر و تم */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  {typeof setAccentTheme === 'function' && (
                    <div className="px-3 py-2 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-[var(--brand-primary-hex)]" />
                        رنگ برند
                      </span>
                      <div className="flex items-center gap-1.5">
                        {ACCENT_THEMES.map((t) => {
                          const selected = accentTheme === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setAccentTheme(t.id)}
                              title={t.label}
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer ${
                                selected ? 'scale-110 ring-2 ring-offset-2 ring-slate-300 dark:ring-slate-600' : 'opacity-80 hover:opacity-100'
                              }`}
                              style={{ backgroundImage: `linear-gradient(135deg, ${t.swatch}, ${t.secondary})` }}
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDarkMode(!darkMode)}
                      className="h-9 px-3 rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-500" />}
                      <span>{darkMode ? 'حالت روشن' : 'حالت تاریک'}</span>
                    </button>

                    {typeof setFontSizeMode === 'function' && (
                      <button
                        type="button"
                        onClick={() => setFontSizeMode(fontSizeMode === 'large' ? 'normal' : 'large')}
                        className="h-9 px-3 rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Type className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{fontSizeMode === 'large' ? 'فونت عادی' : 'فونت درشت'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* فوتر منوی کناری: خروج از حساب + امضای توسعه‌دهنده */}
              <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                {!isGuest && (
                  <button
                    type="button"
                    onClick={() => runDrawerAction(logout)}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200/70 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>خروج از حساب کاربری</span>
                  </button>
                )}
                <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-center">
                  <Code2 className="w-3.5 h-3.5 text-[var(--brand-primary-hex)] opacity-85 shrink-0" />
                  <span>طراحی و توسعه داده شده توسط مهندس حسین جوادی مفرد</span>
                </p>
              </div>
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
            onClick={goToExplore}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'explore'
                ? 'text-[var(--brand-primary-hex)] dark:text-white bg-[var(--brand-soft-bg)]'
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
                      ? 'text-violet-600 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50'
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
