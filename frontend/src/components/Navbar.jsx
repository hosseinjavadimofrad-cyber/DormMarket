import { useState, useEffect } from 'react';
import { ShoppingBag, Plus, Sun, Moon, LogOut, LayoutDashboard, Store, Wallet, Bell } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export default function Navbar({ activeTab, setActiveTab, onOpenCreate, onOpenWallet, darkMode, setDarkMode }) {
  const { user, logout } = useAuth();
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    if (user) api.get('/campaigns/notifications/').then(res => setNotifs(res.data)).catch(()=>{});
  }, [user, activeTab]); // رفرش نوتیف با تغییر تب

  const unreadCount = notifs.filter(n => !n.is_read).length;

  const markAsRead = async () => {
    if (unreadCount > 0) {
      await api.post('/campaigns/notifications/read/');
      setNotifs(notifs.map(n => ({ ...n, is_read: true })));
    }
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/70 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <div onClick={() => setActiveTab('explore')} className="flex items-center gap-2.5 cursor-pointer">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-lg"><ShoppingBag className="w-5 h-5" /></div>
          <h1 className="font-extrabold text-lg hidden sm:block bg-gradient-to-l from-indigo-600 to-violet-500 bg-clip-text text-transparent">DormMarket</h1>
        </div>

        <nav className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button onClick={() => setActiveTab('explore')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeTab==='explore'?'bg-white text-indigo-600 shadow-sm':''}`}>ویترین</button>
          <button onClick={() => setActiveTab('dashboard')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeTab==='dashboard'?'bg-white text-indigo-600 shadow-sm':''}`}>داشبورد</button>
          {user?.is_superuser && (
            <button onClick={() => setActiveTab('admin')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeTab==='admin'?'bg-rose-500 text-white shadow-sm':'text-rose-500'}`}>مدیریت</button>
          )}
        </nav>

        <div className="flex items-center gap-2 relative">
          {/* نوتیفیکیشن */}
          <div className="relative">
            <button onClick={() => { setShowNotifs(!showNotifs); markAsRead(); }} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 cursor-pointer hover:bg-slate-200 relative">
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center rounded-full animate-bounce">{unreadCount}</span>}
            </button>
            {showNotifs && (
              <div className="absolute left-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 max-h-80 overflow-y-auto z-50">
                <p className="text-xs font-bold px-2 py-1.5 text-slate-500">نوتیفیکیشن‌های شما</p>
                {notifs.length===0 ? <p className="text-xs text-center p-4">پیامی ندارید.</p> : notifs.map(n => (
                  <div key={n.id} className={`p-2.5 rounded-xl mb-1 text-xs ${n.is_read ? 'opacity-70 bg-slate-50 dark:bg-slate-800' : 'bg-indigo-50 dark:bg-indigo-900/40 border border-indigo-100'}`}>
                    <p className="font-bold text-indigo-700 dark:text-indigo-300">{n.title}</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={onOpenWallet} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-xs cursor-pointer"><Wallet className="w-4 h-4" /> {formatPrice(user?.wallet_balance)}</button>
          <button onClick={onOpenCreate} className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md flex items-center gap-1 cursor-pointer"><Plus className="w-4 h-4" /> ساخت</button>
          <button onClick={logout} className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </header>
  );
}