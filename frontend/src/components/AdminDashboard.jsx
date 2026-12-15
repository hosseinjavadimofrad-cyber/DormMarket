import { useEffect, useState, useCallback } from 'react';
import { Users, Wallet, Package, CheckCircle, CreditCard, ShieldAlert, RefreshCw, ArrowRight, TrendingUp } from 'lucide-react';
import api from '../services/api';
import { formatPrice, extractDrfErrors } from '../utils/helpers';
import { AdminStatsSkeleton } from './Skeletons';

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
    return <AdminStatsSkeleton />;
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
          <div className="flex flex-wrap items-center justify-center gap-3">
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

  const statCards = [
    {
      title: 'مجموع پول در گردش (کیف پول‌ها)',
      value: `${formatPrice(stats.total_wallet)} تومان`,
      icon: Wallet,
      gradient: 'from-indigo-600 to-violet-600',
    },
    {
      title: 'مجموع تراکنش‌های موفق بانکی',
      value: `${formatPrice(stats.total_transactions)} تومان`,
      icon: CreditCard,
      gradient: 'from-emerald-600 to-teal-500',
    },
    {
      title: 'تعداد کل دانشجویان ثبت‌نامی',
      value: `${formatPrice(stats.total_users)} نفر`,
      icon: Users,
      gradient: 'from-violet-600 to-fuchsia-600',
    },
    {
      title: 'باکس‌های در حال عضوگیری',
      value: `${formatPrice(stats.active_campaigns)} باکس`,
      icon: Package,
      gradient: 'from-sky-600 to-blue-600',
    },
    {
      title: 'باکس‌های تکمیل‌شده و در جریان',
      value: `${formatPrice(stats.completed_campaigns)} باکس`,
      icon: TrendingUp,
      gradient: 'from-amber-500 to-orange-500',
    },
    {
      title: 'باکس‌های تحویل و تسویه‌شده',
      value: `${formatPrice(stats.delivered_campaigns || 0)} باکس`,
      icon: CheckCircle,
      gradient: 'from-teal-600 to-emerald-600',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 tracking-normal">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">داشبورد مدیریت کلان پلتفرم</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            نمای زنده از وضعیت مالی، کاربران و چرخه باکس‌های DormMarket
          </p>
        </div>
        <button
          type="button"
          onClick={fetchStats}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          به‌روزرسانی آمار
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`relative overflow-hidden bg-gradient-to-br ${card.gradient} text-white p-6 rounded-3xl shadow-lg`}
            >
              <div className="absolute -left-6 -bottom-6 w-28 h-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <p className="text-xs font-semibold text-white/85">{card.title}</p>
              <p className="text-2xl sm:text-3xl font-black mt-1.5 tabular-nums">{card.value}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}