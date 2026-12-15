import { useEffect, useState, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Sparkles, TrendingDown, Package, CheckCircle2, Wallet, Layers, Plus } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import api from './services/api';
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

const CATEGORIES = [
  { id: '', label: 'همه موارد', icon: '✨' },
  { id: 'food', label: 'خوراکی', icon: '🍔' },
  { id: 'cleaning', label: 'شوینده', icon: '🧼' },
  { id: 'stationery', label: 'لوازم‌التحریر', icon: '✏️' },
  { id: 'other', label: 'متفرقه', icon: '📦' }
];

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export default function App() {
  const { user, loading: authLoading, fetchProfile } = useAuth();
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [activeTab, setActiveTab] = useState('explore');
  const [campaigns, setCampaigns] = useState([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('');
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

  // رصد پرداخت زرین‌پال
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    
    if (paymentStatus === 'success') {
      const refId = params.get('ref_id');
      toast.success(`کیف پول شارژ شد. کد پیگیری: ${refId}`, { duration: 6000 });
      import('canvas-confetti').then((confetti) => confetti.default({ particleCount: 150, spread: 80, origin: { y: 0.6 } }));
      if (user) fetchProfile();
      window.history.replaceState(null, '', window.location.pathname);
    } else if (paymentStatus === 'failed') {
      toast.error('پرداخت ناموفق بود یا لغو شد.', { duration: 5000 });
      window.history.replaceState(null, '', window.location.pathname);
    } else if (paymentStatus === 'already_paid') {
      toast.error('این تراکنش قبلاً ثبت شده است.');
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [user, fetchProfile]);

  // دریافت کمپین‌ها
  const fetchCampaigns = useCallback(async () => {
    if (!user) return;
    setLoadingCampaigns(true);
    try {
      const { data } = await api.get('/campaigns/', { params: { category: categoryFilter, search } });
      setCampaigns(data);
    } catch {} finally {
      setLoadingCampaigns(false);
    }
  }, [user, categoryFilter, search]);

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
    } catch (err) { toast.error(err.response?.data?.detail || 'خطا در حذف.'); }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeCount = campaigns.filter((c) => c.status === 'active').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative overflow-x-hidden font-sans">
      
      {/* هاله‌های نوری پس‌زمینه (Ambient Glow) */}
      <div className="fixed top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 dark:bg-indigo-600/15 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-violet-500/10 dark:bg-violet-600/15 blur-[120px] pointer-events-none" />

      <Toaster position="top-center" toastOptions={{ style: { fontFamily: 'Vazirmatn, sans-serif', borderRadius: '16px' } }} />

      {!user ? (
        <AuthPage />
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onOpenCreate={() => setShowCreateModal(true)}
            onOpenWallet={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
            onOpenProfile={() => setShowProfileModal(true)}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />

          {activeTab === 'admin' ? (
            <AdminDashboard />
          ) : activeTab === 'dashboard' ? (
            <Dashboard onOpenWallet={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }} onOpenProfile={() => setShowProfileModal(true)} onDataChanged={fetchCampaigns} />
          ) : (
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 relative z-10">
              
              {/* بنر اصلی و جذاب (Hero Section) */}
              <motion.section
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-700 p-8 sm:p-12 text-white shadow-2xl shadow-indigo-500/25 mb-10 border border-white/10"
              >
                <div className="absolute -left-20 -top-20 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute right-10 bottom-10 w-40 h-40 bg-black/10 rounded-full blur-2xl pointer-events-none" />
                
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="max-w-2xl">
                    <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold mb-5 shadow-sm">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      بزرگترین پلتفرم خرید عمده دانشجویی
                    </span>
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight">
                      هوشمندانه‌تر بخر، <br className="hidden sm:block" />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-400">تا ۴۰٪ کمتر هزینه کن!</span>
                    </h2>
                    <p className="text-indigo-100/90 text-sm sm:text-base mt-4 leading-relaxed max-w-xl font-medium">
                      در باکس‌های فعال سهم بردار یا یک کارتن جدید استارت بزن. به محض تکمیل ظرفیت، پول مستقیماً از کیف پولت کسر شده و خرید نهایی می‌شود.
                    </p>

                    <div className="flex flex-wrap gap-3 mt-7">
                      <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl text-xs font-bold">
                        <Package className="w-4 h-4 text-sky-300" />
                        <span>{activeCount.toLocaleString('fa-IR')} کارتن باز در این دسته</span>
                      </div>
                      <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl text-xs font-bold">
                        <TrendingDown className="w-4 h-4 text-emerald-300" />
                        <span>تضمین بازگشت فوری وجه</span>
                      </div>
                    </div>
                  </div>

                  {/* کارت شناور کیف پول */}
                  <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 min-w-[260px] text-center shadow-2xl">
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Wallet className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-xs text-indigo-100 font-medium">موجودی فعلی شما</p>
                    <p className="text-3xl font-black mt-1 mb-4 tracking-tight">
                      {formatPrice(user?.wallet_balance)} <span className="text-sm font-medium opacity-80">تومان</span>
                    </p>
                    <button
                      onClick={() => { setSuggestedTopUp(200000); setShowWalletModal(true); }}
                      className="w-full py-3 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> شارژ سریع کیف پول
                    </button>
                  </div>
                </div>
              </motion.section>

              {/* نوار جستجو و دسته‌بندی‌های شیشه‌ای */}
              <div className="flex flex-col lg:flex-row items-center justify-between gap-4 mb-8">
                {/* تب‌های دسته‌بندی */}
                <div className="flex w-full lg:w-auto overflow-x-auto gap-2 pb-2 lg:pb-0 no-scrollbar">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`shrink-0 flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 border border-indigo-500'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>

                {/* نوار جستجو */}
                <div className="relative w-full lg:w-80">
                  <Search className="w-5 h-5 text-slate-400 absolute right-4 top-3.5" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="جستجوی سریع کالا..."
                    className="w-full pr-12 pl-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition-all"
                  />
                </div>
              </div>

              {/* گرید کمپین‌ها یا حالت خالی (Empty State) */}
              <AnimatePresence mode="wait">
                {loadingCampaigns ? (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => <div key={i} className="h-[400px] rounded-3xl bg-slate-200/50 dark:bg-slate-800/50 animate-pulse" />)}
                  </motion.div>
                ) : campaigns.length === 0 ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center text-center py-24 px-4 rounded-[2.5rem] bg-white/40 dark:bg-slate-900/40 backdrop-blur-sm border-2 border-dashed border-slate-300 dark:border-slate-700"
                  >
                    <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-5 shadow-inner">
                      <Layers className="w-10 h-10 text-slate-400 dark:text-slate-500" />
                    </div>
                    <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">
                      هیچ کارتنی در این دسته باز نیست!
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
                      اگر محصول خاصی مد نظرت است، می‌توانی خودت به عنوان سرگروه یک کمپین جدید بسازی و لینک آن را در گروه خوابگاه بفرستی تا بقیه شریک شوند.
                    </p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/30 flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-5 h-5" />
                      من سرگروه می‌شوم
                    </button>
                  </motion.div>
                ) : (
                  <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {campaigns.map((camp) => (
                      <CampaignCard
                        key={camp.id}
                        campaign={camp}
                        onParticipate={setSelectedCampaign}
                        onOpenDetail={setDetailCampaign}
                        onDelete={handleDeleteFromExplore}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </main>
          )}

          {/* مودال‌ها */}
          {detailCampaign && <CampaignDetailModal campaign={detailCampaign} onClose={() => setDetailCampaign(null)} onParticipate={setSelectedCampaign} />}
          {selectedCampaign && <BookingModal campaign={selectedCampaign} onClose={() => setSelectedCampaign(null)} onSuccess={fetchCampaigns} onNeedTopUp={(amount) => { setSuggestedTopUp(amount); setShowWalletModal(true); }} />}
          {showCreateModal && <CreateCampaignModal onClose={() => setShowCreateModal(false)} onCreated={fetchCampaigns} />}
          {showWalletModal && <WalletModal suggestedAmount={suggestedTopUp} onClose={() => setShowWalletModal(false)} />}
          {showProfileModal && <ProfileModal onClose={() => setShowProfileModal(false)} />}
        </>
      )}
    </div>
  );
}