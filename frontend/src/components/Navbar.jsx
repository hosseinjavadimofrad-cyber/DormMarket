import { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  Plus,
  Sun,
  Moon,
  LogOut,
  LayoutDashboard,
  Store,
  Wallet,
  Bell,
  User,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPrice, isAdminUser, formatPersianDateTime } from '../utils/helpers';

export default function Navbar({
  activeTab,
  setActiveTab,
  onOpenCreate,
  onOpenWallet,
  onOpenProfile,
  darkMode,
  setDarkMode,
}) {
  const { user, logout } = useAuth();
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const notifRef = useRef(null);
  const admin = isAdminUser(user);

  useEffect(() => {
    if (user) {
      api.get('/campaigns/notifications/').then((res) => setNotifs(res.data)).catch(() => {});
    }
  }, [user, activeTab]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  const handleToggleNotifs = async () => {
    const nextOpen = !showNotifs;
    setShowNotifs(nextOpen);
    if (nextOpen && unreadCount > 0) {
      try {
        await api.post('/campaigns/notifications/read/');
        setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
      } catch {}
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 dark:bg-slate-900/85 border-b border-slate-200/75 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* لوگو */}
          <div onClick={() => setActiveTab('explore')} className="flex items-center gap-2.5 cursor-pointer shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <h1 className="font-extrabold text-base sm:text-lg bg-gradient-to-l from-indigo-600 to-violet-500 bg-clip-text text-transparent tracking-normal">
                DormMarket
              </h1>
              <p className="text-[10px] font-medium text-slate-400 hidden sm:block">خرید گروهی خوابگاهی</p>
            </div>
          </div>

          {/* ناوبری اصلی (دسکتاپ و تبلت) */}
          <nav className="hidden md:flex items-center bg-slate-100/90 dark:bg-slate-800/90 p-1 rounded-2xl gap-1 border border-slate-200/60 dark:border-slate-700/60">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>ویترین</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>داشبورد من</span>
            </button>

            {admin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>مدیریت</span>
              </button>
            )}
          </nav>

          {/* ابزارهای کاربر */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative">
            {/* تغییر تم */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-amber-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-transparent dark:border-slate-700/80 transition-all active:scale-95 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* نوتیفیکیشن */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotifs}
                title="اعلان‌ها"
                aria-label="اعلان‌ها"
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center rounded-full animate-bounce tabular-nums">
                    {unreadCount.toLocaleString('fa-IR')}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto mt-2.5 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2.5 max-h-80 overflow-y-auto z-50">
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1.5">
                    <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">اعلان‌های شما</p>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {notifs.length.toLocaleString('fa-IR')} مورد
                    </span>
                  </div>
                  {notifs.length === 0 ? (
                    <p className="text-xs text-center py-6 text-slate-400">هنوز اعلانی دریافت نکرده‌اید.</p>
                  ) : (
                    notifs.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-xl mb-1.5 text-xs transition-colors ${
                          n.is_read
                            ? 'bg-slate-50 dark:bg-slate-800/70'
                            : 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-indigo-700 dark:text-indigo-300">{n.title}</p>
                          <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                            {formatPersianDateTime(n.created_at)}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* کیف پول */}
            <button
              type="button"
              onClick={onOpenWallet}
              title="شارژ و مدیریت کیف پول"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 font-extrabold text-xs transition-colors cursor-pointer tabular-nums"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>{formatPrice(user?.wallet_balance)}</span>
              <span className="hidden lg:inline text-[10px] font-semibold opacity-80">تومان</span>
            </button>

            {/* دکمه ساخت کمپین (دسکتاپ) */}
            <button
              type="button"
              onClick={onOpenCreate}
              className="hidden md:flex px-3.5 py-2 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20 items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ساخت باکس</span>
            </button>

            {/* دکمه پروفایل (دسکتاپ) */}
            <button
              type="button"
              onClick={onOpenProfile}
              title="ویرایش پروفایل دانشجو"
              className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <div className="w-5 h-5 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center shrink-0">
                <User className="w-3 h-3" />
              </div>
              <span className="max-w-[90px] truncate">{user?.first_name || 'پروفایل'}</span>
            </button>

            {/* خروج */}
            <button
              type="button"
              onClick={logout}
              title="خروج از حساب"
              aria-label="خروج از حساب"
              className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* نوار ناوبری پایین صفحه اختصاصی موبایل */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 shadow-[0_-8px_30px_rgba(0,0,0,0.06)]">
        <div className="max-w-md mx-auto flex items-center justify-around gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
              activeTab === 'explore'
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/50'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>ویترین</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
              activeTab === 'dashboard'
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/50'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>داشبورد</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreate}
            className="flex flex-col items-center justify-center px-3.5 py-2 -mt-5 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/35 active:scale-95 transition-transform cursor-pointer"
            aria-label="ساخت باکس جدید"
          >
            <Plus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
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
        </div>
      </nav>
    </>
  );
}