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
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* لوگو */}
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0 text-right"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-xs">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
            <div className="leading-tight">
              <span className="block font-black text-base text-slate-900 dark:text-white tracking-normal">
                DormMarket
              </span>
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hidden sm:block">
                خرید گروهی خوابگاه
              </span>
            </div>
          </button>

          {/* ناوبری اصلی (دسکتاپ و تبلت) */}
          <nav className="hidden md:flex items-center bg-slate-100/80 dark:bg-slate-800/70 p-1 rounded-xl gap-0.5 border border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>ویترین</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>داشبورد من</span>
            </button>

            {admin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>مدیریت</span>
              </button>
            )}
          </nav>

          {/* ابزارهای کاربر */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative">
            {/* کیف پول */}
            <button
              type="button"
              onClick={onOpenWallet}
              title="شارژ و مدیریت کیف پول"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 font-bold text-xs transition-colors cursor-pointer tabular-nums"
            >
              <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{formatPrice(user?.wallet_balance)}</span>
              <span className="hidden lg:inline text-[10px] font-medium text-slate-500 dark:text-slate-400">تومان</span>
            </button>

            {/* دکمه ساخت کمپین (دسکتاپ) */}
            <button
              type="button"
              onClick={onOpenCreate}
              className="hidden md:flex px-3.5 py-2 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-sm shadow-indigo-500/20 items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ساخت باکس</span>
            </button>

            {/* نوتیفیکیشن */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotifs}
                title="اعلان‌ها"
                aria-label="اعلان‌ها"
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center rounded-full tabular-nums">
                    {unreadCount.toLocaleString('fa-IR')}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto mt-2.5 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl p-2.5 max-h-80 overflow-y-auto z-50">
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1.5">
                    <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">اعلان‌های شما</p>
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
                            ? 'bg-slate-50 dark:bg-slate-800/60'
                            : 'bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200/60 dark:border-indigo-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{n.title}</p>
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

            {/* تغییر تم */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="p-2 rounded-xl text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* دکمه پروفایل (دسکتاپ) */}
            <button
              type="button"
              onClick={onOpenProfile}
              title="ویرایش پروفایل دانشجو"
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="max-w-[85px] truncate">{user?.first_name || 'پروفایل'}</span>
            </button>

            {/* خروج */}
            <button
              type="button"
              onClick={logout}
              title="خروج از حساب"
              aria-label="خروج از حساب"
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* نوار ناوبری پایین صفحه اختصاصی موبایل */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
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
            className="flex flex-col items-center justify-center px-3.5 py-2.5 -mt-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30 active:scale-95 transition-transform cursor-pointer"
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