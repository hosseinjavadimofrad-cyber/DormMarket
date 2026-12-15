import { useEffect, useState, useCallback } from 'react';
import { Users, Wallet, Package, CheckCircle, CreditCard, ShieldAlert, RefreshCw, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { formatPrice, extractDrfErrors } from '../utils/helpers';

export default function AdminDashboard({ onBackToExplore }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setErrorState(null);
    try {
      const res = await api.get('/campaigns/admin-stats/');
      setStats(res.data);
    } catch (err) {
      const status = err?.response?.status;
      const { message } = extractDrfErrors(
        err,
        status === 403
          ? 'شما دسترسی لازم برای مشاهده پنل مدیریت را ندارید.'
          : 'خطا در دریافت آمار مدیریت. لطفاً دوباره تلاش کنید.'
      );
      setErrorState({ status, message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-8 w-64 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-36 rounded-3xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (errorState) {
    const isForbidden = errorState.status === 403;
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center shadow-xl">
          <div className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
            isForbidden
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-500'
              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-500'
          }`}>
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">
            {isForbidden ? 'دسترسی غیرمجاز (۴۰۳)' : 'خطا در بارگذاری اطلاعات'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            {errorState.message}
          </p>
          <div className="flex items-center justify-center gap-3">
            {!isForbidden && (
              <button
                type="button"
                onClick={fetchStats}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                تلاش مجدد
              </button>
            )}
            {onBackToExplore && (
              <button
                type="button"
                onClick={onBackToExplore}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold cursor-pointer transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                بازگشت به ویترین
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-black">📈 داشبورد مدیریت کلان پلتفرم</h2>
        <button
          type="button"
          onClick={fetchStats}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          به‌روزرسانی آمار
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-indigo-500 text-white p-6 rounded-3xl shadow-lg">
          <Wallet className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">مجموع پول در گردش (کیف پول‌ها)</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.total_wallet)} تومان</p>
        </div>
        <div className="bg-emerald-500 text-white p-6 rounded-3xl shadow-lg">
          <CreditCard className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">مجموع تراکنش‌های موفق بانکی</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.total_transactions)} تومان</p>
        </div>
        <div className="bg-violet-500 text-white p-6 rounded-3xl shadow-lg">
          <Users className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">تعداد کل دانشجویان ثبت‌نامی</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.total_users)} نفر</p>
        </div>
        <div className="bg-sky-500 text-white p-6 rounded-3xl shadow-lg">
          <Package className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">باکس‌های در حال عضوگیری</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.active_campaigns)} باکس</p>
        </div>
        <div className="bg-amber-500 text-white p-6 rounded-3xl shadow-lg">
          <CheckCircle className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">باکس‌های موفق و تکمیل شده</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.completed_campaigns)} باکس</p>
        </div>
        <div className="bg-teal-600 text-white p-6 rounded-3xl shadow-lg">
          <CheckCircle className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">باکس‌های تحویل و تسویه‌شده</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.delivered_campaigns || 0)} باکس</p>
        </div>
      </div>
    </div>
  );
}