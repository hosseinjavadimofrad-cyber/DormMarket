import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Minus, Sparkles, CheckCircle2, Wallet, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export default function BookingModal({ campaign, onClose, onSuccess, onNeedTopUp }) {
  const { user, fetchProfile } = useAuth();
  const [shares, setShares] = useState(1);
  const [loading, setLoading] = useState(false);

  if (!campaign) return null;

  const maxShares = campaign.remaining_capacity;
  const totalCost = Math.round(shares * Number(campaign.unit_price || 0));
  const estimatedSaving = Math.round(totalCost * 0.35);
  const walletBalance = Number(user?.wallet_balance || 0);
  const hasEnoughBalance = walletBalance >= totalCost;
  const shortage = Math.max(0, totalCost - walletBalance);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await api.post(`/campaigns/${campaign.id}/participate/`, {
        reserved_shares: shares,
      });

      await fetchProfile();

      if (shares === maxShares) {
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        toast.success('ایول! آخرین سهم را برداشتی و این باکس کامل شد 🎉');
      } else {
        toast.success(`${shares} سهم رزرو شد و مبلغ از کیف پول کسر گردید!`);
      }

      onSuccess();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.detail || 'خطا در رزرو سهم.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl max-h-[90vh] overflow-y-auto my-auto tracking-normal"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">رزرو سهم از باکس</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{campaign.product_name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {/* انتخابگر تعداد سهم */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">تعداد سهم درخواستی</span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold tabular-nums">
                حداکثر: {maxShares.toLocaleString('fa-IR')} عدد
              </span>
            </div>

            <div className="flex items-center justify-center gap-5 my-2">
              <button
                type="button"
                onClick={() => setShares((s) => Math.max(1, s - 1))}
                className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-slate-600 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <span className="text-3xl font-black text-slate-900 dark:text-white w-14 text-center tabular-nums">
                {shares.toLocaleString('fa-IR')}
              </span>

              <button
                type="button"
                onClick={() => setShares((s) => Math.min(maxShares, s + 1))}
                className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-slate-600 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <input
              type="range"
              min={1}
              max={maxShares}
              value={shares}
              onChange={(e) => setShares(Number(e.target.value))}
              className="w-full accent-indigo-600 mt-3 cursor-pointer"
            />
          </div>

          {/* ماشین‌حساب و موجودی کیف پول */}
          <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 mb-5 tabular-nums">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>موجودی کیف پول شما:</span>
              <span className={`font-bold ${hasEnoughBalance ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                {formatPrice(walletBalance)} تومان
              </span>
            </div>
            <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-2 border-t border-slate-200/70 dark:border-slate-700">
              <span>مبلغ قابل پرداخت:</span>
              <span className="text-indigo-600 dark:text-indigo-400">{formatPrice(totalCost)} تومان</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold pt-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>صرفه‌جویی تقریبی شما: {formatPrice(estimatedSaving)} تومان</span>
            </div>
          </div>

          {!hasEnoughBalance ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs font-semibold tabular-nums">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>برای رزرو این تعداد سهم، به {formatPrice(shortage)} تومان شارژ بیشتر نیاز دارید.</span>
              </div>
              <button
                type="button"
                onClick={() => onNeedTopUp(Math.ceil(shortage / 10000) * 10000)}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer tabular-nums"
              >
                <Wallet className="w-4 h-4" />
                <span>شارژ سریع کیف پول ({formatPrice(Math.ceil(shortage / 10000) * 10000)} تومان)</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleConfirm}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'در حال پرداخت و ثبت...' : 'پرداخت از کیف پول و رزرو سهم'}</span>
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}