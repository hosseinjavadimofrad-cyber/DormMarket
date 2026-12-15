import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Wallet, CreditCard, CheckCircle2, ReceiptText } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  formatNumericDisplay,
  parseNumericInput,
  extractDrfErrors,
} from '../utils/helpers';

const PRESETS = [50000, 200000, 500000, 1000000];
const MIN_TOPUP = 10000;
const MAX_TOPUP = 50000000;

export default function WalletModal({ onClose, suggestedAmount = 200000, onOpenTransactions }) {
  const { user } = useAuth();
  const initialAmount = suggestedAmount >= MIN_TOPUP ? String(suggestedAmount) : '200000';
  const [amount, setAmount] = useState(initialAmount);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setAmount(suggestedAmount >= MIN_TOPUP ? String(suggestedAmount) : '200000');
    setError('');
  }, [suggestedAmount]);

  const handleAmountChange = (e) => {
    const cleaned = parseNumericInput(e.target.value).slice(0, 9);
    setAmount(cleaned);
    if (error) setError('');
  };

  const handleSelectPreset = (val) => {
    setAmount(String(val));
    if (error) setError('');
  };

  const handleTopUpRequest = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!amount || Number.isNaN(numericAmount) || numericAmount < MIN_TOPUP) {
      const msg = 'حداقل مبلغ شارژ کیف پول ۱۰,۰۰۰ تومان است.';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (numericAmount > MAX_TOPUP) {
      const msg = 'حداکثر مبلغ شارژ در هر تراکنش ۵۰,۰۰۰,۰۰۰ تومان است.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/accounts/wallet/request/', { amount: numericAmount });
      window.location.href = data.payment_url;
    } catch (err) {
      const { message } = extractDrfErrors(err, 'خطا در ارتباط با درگاه پرداخت.');
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  };

  const numericAmount = Number(amount || 0);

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
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">شارژ کیف پول</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">اتصال به درگاه امن بانکی (زرین‌پال)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="relative overflow-hidden rounded-xl bg-slate-900 border border-slate-800 p-5 text-white mb-5">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-300">DormMarket Pay</span>
              <CreditCard className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-xs text-slate-400">موجودی فعلی شما</p>
            <p className="text-2xl font-black mt-0.5 tabular-nums">
              {formatPrice(user?.wallet_balance)} <span className="text-xs font-medium text-slate-300">تومان</span>
            </p>
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10 text-xs text-slate-300">
              <span>{user?.first_name} {user?.last_name}</span>
              <span dir="ltr" className="tabular-nums">{user?.phone_number}</span>
            </div>
          </div>

          <form onSubmit={handleTopUpRequest} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                انتخاب سریع مبلغ (تومان)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleSelectPreset(val)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                      numericAmount === val
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                    }`}
                  >
                    + {formatPrice(val)} تومان
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                مبلغ دلخواه (تومان)
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumericDisplay(amount)}
                  onChange={handleAmountChange}
                  placeholder="مثال: ۲۰۰,۰۰۰"
                  className={`w-full pr-4 pl-16 py-3 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${
                    error
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/20'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700'
                  }`}
                />
                <span className="absolute left-4 top-3 text-xs font-bold text-slate-400">تومان</span>
              </div>
              {error ? (
                <p className="text-[11px] text-rose-500 font-semibold mt-1.5">{error}</p>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1.5">
                  حداقل ۱۰,۰۰۰ و حداکثر ۵۰,۰۰۰,۰۰۰ تومان
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-all cursor-pointer tabular-nums"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {loading
                  ? 'در حال اتصال به درگاه...'
                  : numericAmount > 0
                  ? `پرداخت ${formatPrice(numericAmount)} تومان`
                  : 'اتصال به درگاه پرداخت'}
              </span>
            </button>

            {onOpenTransactions && (
              <button
                type="button"
                onClick={onOpenTransactions}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ReceiptText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>مشاهده تاریخچه تراکنش‌های کیف پول</span>
              </button>
            )}
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}