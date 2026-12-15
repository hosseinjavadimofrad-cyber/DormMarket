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
      iconStyle: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70',
    },
    {
      title: 'مجموع تراکنش‌های موفق بانکی',
      value: `${formatPrice(stats.total_transactions)} تومان`,
      icon: CreditCard,
      iconStyle: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
    },
    {
      title: 'تعداد کل دانشجویان ثبت‌نامی',
      value: `${formatPrice(stats.total_users)} نفر`,
      icon: Users,
      iconStyle: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-800/70',
    },
    {
      title: 'باکس‌های در حال عضوگیری',
      value: `${formatPrice(stats.active_campaigns)} باکس`,
      icon: Package,
      iconStyle: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/70',
    },
    {
      title: 'باکس‌های تکمیل‌شده و در جریان',
      value: `${formatPrice(stats.completed_campaigns)} باکس`,
      icon: TrendingUp,
      iconStyle: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/70',
    },
    {
      title: 'باکس‌های تحویل و تسویه‌شده',
      value: `${formatPrice(stats.delivered_campaigns || 0)} باکس`,
      icon: CheckCircle,
      iconStyle: 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border-teal-200/70 dark:border-teal-800/70',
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
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs cursor-pointer transition-colors"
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
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs hover:border-indigo-300/70 dark:hover:border-indigo-700/70 transition-colors"
            >
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${card.iconStyle}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.title}</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">{card.value}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}