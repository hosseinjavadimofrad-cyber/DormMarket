import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Wallet,
  ShieldCheck,
  ReceiptText,
  Wifi,
  Sparkles,
  Lock,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  formatNumericDisplay,
  normalizeStrictDigits,
  isPureDigitsInput,
  extractDrfErrors,
} from '../utils/helpers';
import { ZarinpalLogo } from './BrandLogos';

const PRESETS = [
  {
    value: 50000,
    activeClass:
      'bg-gradient-to-l from-sky-500 to-cyan-500 text-white border-sky-400 shadow-sm shadow-sky-500/25',
    idleClass:
      'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-900/70 text-sky-700 dark:text-sky-300 hover:border-sky-400',
  },
  {
    value: 200000,
    popular: true,
    activeClass:
      'bg-gradient-to-l from-indigo-600 to-violet-600 text-white border-indigo-500 shadow-sm shadow-indigo-500/25',
    idleClass:
      'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-900/70 text-indigo-700 dark:text-indigo-300 hover:border-indigo-400',
  },
  {
    value: 500000,
    activeClass:
      'bg-gradient-to-l from-emerald-600 to-teal-500 text-white border-emerald-500 shadow-sm shadow-emerald-500/25',
    idleClass:
      'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/70 text-emerald-700 dark:text-emerald-300 hover:border-emerald-400',
  },
  {
    value: 1000000,
    activeClass:
      'bg-gradient-to-l from-amber-500 to-orange-500 text-white border-amber-400 shadow-sm shadow-amber-500/25',
    idleClass:
      'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-900/70 text-amber-800 dark:text-amber-300 hover:border-amber-400',
  },
];

const PAYMENT_STEPS = [
  { num: '۱', label: 'انتخاب مبلغ' },
  { num: '۲', label: 'درگاه زرین‌پال' },
  { num: '۳', label: 'شارژ آنی کیف پول' },
];

const MIN_TOPUP = 10000;
const MAX_TOPUP = 50000000;

const formatPhoneDisplay = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 4)}  ${digits.slice(4, 7)}  ${digits.slice(7)}`;
  }
  return phone;
};

export default function WalletModal({ onClose, suggestedAmount = 200000, onOpenTransactions }) {
  const { user, fetchProfile } = useAuth();
  const initialAmount = suggestedAmount >= MIN_TOPUP ? String(suggestedAmount) : '200000';
  const [amount, setAmount] = useState(initialAmount);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [canSimulateLocal, setCanSimulateLocal] = useState(false);
  const submittingRef = useRef(false);

  const handleAmountChange = (e) => {
    const check = normalizeStrictDigits(e.target.value, { allowCommas: true, maxDigits: 9 });
    if (!check.isValidType) {
      setAmount(check.rawDisplay);
      setError('مبلغ شارژ فقط باید شامل عدد باشد (حروف و کاراکترهای غیرعددی مجاز نیستند).');
      return;
    }
    setAmount(check.cleanDigits);
    if (error) setError('');
  };

  const handleSelectPreset = (val) => {
    setAmount(String(val));
    if (error) setError('');
  };

  const handleTopUpRequest = async (e) => {
    e.preventDefault();
    if (submittingRef.current || loading || simLoading) return;

    if (!amount || !String(amount).trim()) {
      const msg = 'وارد کردن مبلغ شارژ کیف پول الزامی است.';
      setError(msg);
      toast.error(msg, { id: 'wallet-validation' });
      return;
    }

    if (!isPureDigitsInput(amount, { allowCommas: true })) {
      const msg = 'مبلغ شارژ فقط باید شامل عدد باشد (حروف و کاراکترهای غیرعددی مجاز نیستند).';
      setError(msg);
      toast.error(msg, { id: 'wallet-validation' });
      return;
    }

    const numericAmount = Number(amount);

    if (Number.isNaN(numericAmount) || numericAmount < MIN_TOPUP) {
      const msg = 'حداقل مبلغ شارژ کیف پول ۱۰,۰۰۰ تومان است.';
      setError(msg);
      toast.error(msg, { id: 'wallet-validation' });
      return;
    }

    if (numericAmount > MAX_TOPUP) {
      const msg = 'حداکثر مبلغ شارژ در هر تراکنش ۵۰,۰۰۰,۰۰۰ تومان است.';
      setError(msg);
      toast.error(msg, { id: 'wallet-validation' });
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError('');
    setCanSimulateLocal(false);
    try {
      const { data } = await api.post('/accounts/wallet/request/', {
        amount: numericAmount,
        frontend_origin: window.location.origin,
      });
      window.location.href = data.payment_url;
    } catch (err) {
      const respData = err?.response?.data;
      const { message } = extractDrfErrors(
        err,
        'در حال حاضر دسترسی به سرور آنلاین زرین‌پال برقرار نیست؛ اینترنت یا فیلترشکن را بررسی کنید.'
      );
      setError(message);
      setCanSimulateLocal(Boolean(respData?.can_simulate_local));
      toast.error(message, { id: 'wallet-gateway-error', duration: 5000 });
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleLocalSimulate = async () => {
    if (submittingRef.current || simLoading || loading) return;
    const numericAmount = isPureDigitsInput(amount, { allowCommas: true }) ? Number(amount) : 0;
    if (numericAmount < MIN_TOPUP || numericAmount > MAX_TOPUP) return;

    submittingRef.current = true;
    setSimLoading(true);
    try {
      const { data } = await api.post('/accounts/wallet/simulate-local/', {
        amount: numericAmount,
      });
      await fetchProfile();
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.65 } });
      toast.success(`کیف پول با شبیه‌ساز محلی شارژ شد. کد پیگیری: ${data.ref_id}`, {
        id: 'wallet-sim-success',
        duration: 4500,
      });
      onClose?.();
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در اجرای شبیه‌ساز محلی.').message, {
        id: 'wallet-sim-error',
      });
    } finally {
      submittingRef.current = false;
      setSimLoading(false);
    }
  };

  const isAmountDigitsOnly = isPureDigitsInput(amount, { allowCommas: true });
  const numericAmount = isAmountDigitsOnly ? Number(amount || 0) : 0;
  const projectedBalance = Number(user?.wallet_balance || 0) + (numericAmount >= MIN_TOPUP ? numericAmount : 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto my-auto tracking-normal"
      >
        {/* هدر مودال */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-l from-amber-50/70 via-white to-indigo-50/60 dark:from-amber-950/20 dark:via-slate-900 dark:to-indigo-950/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 flex items-center justify-center">
              <Wallet className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                کیف پول دانشجویی
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                شارژ آنی و امن با درگاه زرین‌پال
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* کارت گرافیکی مدرن دانشجویی (شبیه کارت بانکی هوشمند) */}
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.2 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b1739] via-[#1c2b68] to-[#312272] p-5 text-white shadow-xl shadow-indigo-950/25 border border-indigo-400/20"
          >
            {/* نورپردازی و هاله گرافیکی کارت */}
            <div className="pointer-events-none absolute -top-12 -left-12 w-36 h-36 rounded-full bg-amber-400/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-14 -right-10 w-44 h-44 rounded-full bg-cyan-400/15 blur-2xl" />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  {/* چیپ طلایی شبیه کارت بانکی */}
                  <div className="w-9 h-7 rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-500 border border-amber-200/70 shadow-inner relative overflow-hidden">
                    <span className="absolute inset-x-0 top-1/2 h-px bg-amber-800/30" />
                    <span className="absolute inset-y-0 left-1/3 w-px bg-amber-800/30" />
                    <span className="absolute inset-y-0 right-1/3 w-px bg-amber-800/30" />
                  </div>
                  <Wifi className="w-4 h-4 text-amber-300/80 rotate-90" />
                </div>

                <div className="text-left">
                  <span className="text-[11px] font-black tracking-wide text-amber-300 block">
                    DormMarket Pay
                  </span>
                  <span className="text-[10px] text-indigo-200/80">کارت امانی دانشجویی</span>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-[11px] text-indigo-200/85 font-medium">موجودی فعلی قابل برداشت و رزرو</p>
                <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                  <span className="text-2xl sm:text-[26px] font-black text-white">
                    {formatPrice(user?.wallet_balance)}
                  </span>
                  <span className="text-xs font-semibold text-amber-300">تومان</span>
                </div>
                {numericAmount >= MIN_TOPUP && (
                  <p className="text-[11px] text-emerald-300 font-semibold mt-1 tabular-nums">
                    موجودی پس از شارژ: {formatPrice(projectedBalance)} تومان
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/15 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">
                    {user?.first_name} {user?.last_name}
                  </p>
                  {user?.dormitory_name && (
                    <p className="text-[10px] text-indigo-200/75 truncate">{user.dormitory_name}</p>
                  )}
                </div>
                <span dir="ltr" className="font-bold text-indigo-100 text-xs tabular-nums shrink-0">
                  {formatPhoneDisplay(user?.phone_number)}
                </span>
              </div>
            </div>
          </motion.div>

          {/* بنر هویت بصری زرین‌پال (سرمه‌ای و طلایی) + مراحل پرداخت امن */}
          <div className="rounded-2xl bg-gradient-to-l from-[#0b1f52] via-[#132966] to-[#0f235a] p-3.5 text-white border border-amber-400/35 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <ZarinpalLogo className="w-9 h-9 shrink-0 ring-1 ring-amber-300/60 rounded-xl shadow-xs" />
                <div>
                  <p className="text-xs font-black text-amber-300">درگاه پرداخت امن زرین‌پال</p>
                  <p className="text-[10px] text-slate-300">پشتیبانی از کلیه کارت‌های عضو شتاب (سندباکس)</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-300 text-[10px] font-bold shrink-0">
                <ShieldCheck className="w-3 h-3" />
                شاپرک
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-2.5 border-t border-white/10">
              {PAYMENT_STEPS.map((step, idx) => (
                <div
                  key={step.num}
                  className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-200"
                >
                  <span
                    className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/15 text-amber-200'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span className="truncate">{step.label}</span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleTopUpRequest} className="space-y-4" noValidate>
            {/* مبالغ پیشنهادی رنگی */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                انتخاب سریع مبلغ شارژ (تومان)
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {PRESETS.map((preset) => {
                  const isActive = numericAmount === preset.value;
                  return (
                    <motion.button
                      key={preset.value}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleSelectPreset(preset.value)}
                      className={`relative py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer tabular-nums ${
                        isActive ? preset.activeClass : preset.idleClass
                      }`}
                    >
                      {preset.popular && (
                        <span
                          className={`absolute -top-2 left-2.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                            isActive
                              ? 'bg-amber-300 text-slate-950'
                              : 'bg-indigo-600 text-white'
                          }`}
                        >
                          <Sparkles className="w-2.5 h-2.5" />
                          محبوب
                        </span>
                      )}
                      + {formatPrice(preset.value)} تومان
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* ورودی مبلغ دلخواه */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                مبلغ دلخواه (تومان)
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumericDisplay(amount)}
                  onChange={handleAmountChange}
                  placeholder="مثال: ۲۰۰,۰۰۰"
                  className={`w-full pr-4 pl-16 py-3 rounded-xl border text-sm font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400 transition-all ${
                    error
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/20'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700'
                  }`}
                />
                <span className="absolute left-4 top-3 text-xs font-bold text-slate-400">تومان</span>
              </div>
              {error ? (
                <div className="mt-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 space-y-2">
                  <p className="text-xs text-rose-700 dark:text-rose-300 font-bold flex items-start gap-1.5 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{error}</span>
                  </p>
                  {canSimulateLocal && numericAmount >= MIN_TOPUP && (
                    <button
                      type="button"
                      disabled={simLoading}
                      onClick={handleLocalSimulate}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {simLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>
                        {simLoading
                          ? 'در حال شبیه‌سازی پرداخت...'
                          : `تست شارژ آفلاین (${formatPrice(numericAmount)} تومان)`}
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-500 shrink-0" />
                  حداقل ۱۰,۰۰۰ و حداکثر ۵۰,۰۰۰,۰۰۰ تومان • تراکنش اتمیک و تاییدشده
                </p>
              )}
            </div>

            {/* دکمه اصلی طلایی زرین‌پال */}
            <motion.button
              type="submit"
              disabled={loading || simLoading}
              whileHover={!loading && !simLoading ? { scale: 1.015 } : undefined}
              whileTap={!loading && !simLoading ? { scale: 0.98 } : undefined}
              className="w-full py-3.5 rounded-xl bg-gradient-to-l from-amber-500 via-yellow-400 to-amber-400 hover:from-amber-400 hover:to-yellow-300 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-md shadow-amber-500/25 transition-all cursor-pointer tabular-nums"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {loading
                  ? 'در حال انتقال به درگاه زرین‌پال...'
                  : numericAmount > 0
                  ? `پرداخت امن ${formatPrice(numericAmount)} تومان`
                  : 'اتصال به درگاه زرین‌پال'}
              </span>
              {!loading && <ArrowLeft className="w-4 h-4" />}
            </motion.button>

            {onOpenTransactions && (
              <button
                type="button"
                onClick={onOpenTransactions}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
