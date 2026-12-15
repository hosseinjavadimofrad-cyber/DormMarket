import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Wallet, CreditCard, Sparkles, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');
const PRESETS = [50000, 200000, 500000, 1000000];

export default function WalletModal({ onClose, suggestedAmount = 200000 }) {
  const { user } = useAuth();
  const [amount, setAmount] = useState(suggestedAmount > 10000 ? suggestedAmount : 200000);
  const [loading, setLoading] = useState(false);

  const handleTopUpRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/accounts/wallet/request/', { amount: Number(amount) });
      // انتقال مستقیم کاربر به درگاه زرین‌پال
      window.location.href = data.payment_url;
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در ارتباط با درگاه پرداخت.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">شارژ کیف پول</h3>
              <p className="text-[11px] text-slate-500">اتصال به درگاه امن بانکی (زرین‌پال)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-emerald-500 via-teal-600 to-indigo-700 p-5 text-white shadow-lg shadow-emerald-500/20 mb-5">
          <div className="absolute -left-10 -bottom-10 w-36 h-36 bg-white/10 rounded-full blur-2xl" />
          <div className="flex items-center justify-between mb-5 relative z-10">
            <span className="text-xs font-bold tracking-wider uppercase opacity-90">DormMarket Pay</span>
            <CreditCard className="w-5 h-5 opacity-85" />
          </div>
          <p className="text-xs text-emerald-100 relative z-10">موجودی فعلی شما</p>
          <p className="text-2xl font-black mt-0.5 relative z-10">
            {formatPrice(user?.wallet_balance)} <span className="text-xs font-medium">تومان</span>
          </p>
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/15 text-xs relative z-10">
            <span>{user?.first_name} {user?.last_name}</span>
            <span dir="ltr">{user?.phone_number}</span>
          </div>
        </div>

        <form onSubmit={handleTopUpRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">انتخاب سریع مبلغ (تومان)</label>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    Number(amount) === val
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 hover:border-emerald-400'
                  }`}
                >
                  + {formatPrice(val)} تومان
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">مبلغ دلخواه (تومان)</label>
            <input
              type="number"
              min={10000}
              step={10000}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{loading ? 'در حال اتصال به درگاه...' : `پرداخت ${formatPrice(amount)} تومان`}</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
}