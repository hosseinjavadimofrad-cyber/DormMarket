import { useState } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import { X, Plus, Minus, TrendingDown, CheckCircle2, Wallet, AlertTriangle, Layers } from 'lucide-react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatPrice,
  normalizeStrictDigits,
  isPureDigitsInput,
  extractDrfErrors,
} from '../utils/helpers';

export default function BookingModal({ campaign, onClose, onSuccess, onNeedTopUp }) {
  const { user, fetchProfile } = useAuth();
  const [sharesInput, setSharesInput] = useState('1');
  const [shareError, setShareError] = useState('');
  const [loading, setLoading] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose, { disabled: loading });

  if (!campaign) return null;

  const maxShares = campaign.remaining_capacity;
  const existingShares = Number(campaign.my_participation?.reserved_shares || 0);
  const isTopUp = existingShares > 0;
  const isValidDigits =
    String(sharesInput).trim() !== '' && isPureDigitsInput(sharesInput, { allowCommas: false });
  const parsedShares = isValidDigits ? Number(sharesInput) : 0;
  const isShareInRange = isValidDigits && parsedShares >= 1 && parsedShares <= maxShares;
  const effectiveShares = isShareInRange ? parsedShares : 1;

  const totalCost = Math.round(effectiveShares * Number(campaign.unit_price || 0));
  const estimatedSaving = Math.round(totalCost * 0.35);
  const walletBalance = Number(user?.wallet_balance || 0);
  const hasEnoughBalance = walletBalance >= totalCost;
  const shortage = Math.max(0, totalCost - walletBalance);
  const newTotalShares = existingShares + effectiveShares;

  const handleSharesInputChange = (e) => {
    const check = normalizeStrictDigits(e.target.value, { allowCommas: false, maxDigits: 4 });
    if (!check.isValidType) {
      setSharesInput(check.rawDisplay);
      setShareError('تعداد سهم فقط باید شامل عدد صحیح باشد (حروف و علائم مجاز نیست).');
      return;
    }
    setSharesInput(check.cleanDigits);
    if (!check.cleanDigits) {
      setShareError('وارد کردن تعداد سهم الزامی است.');
      return;
    }
    const num = Number(check.cleanDigits);
    if (num < 1) {
      setShareError('تعداد سهم باید حداقل ۱ عدد باشد.');
    } else if (num > maxShares) {
      setShareError(`حداکثر سهم قابل رزرو در این باکس ${formatPrice(maxShares)} عدد است.`);
    } else {
      setShareError('');
    }
  };

  const stepShares = (delta) => {
    const base = isShareInRange ? parsedShares : 1;
    const next = Math.min(maxShares, Math.max(1, base + delta));
    setSharesInput(String(next));
    setShareError('');
  };

  const handleConfirm = async () => {
    if (!isValidDigits) {
      const msg = 'تعداد سهم فقط باید شامل عدد صحیح باشد.';
      setShareError(msg);
      toast.error(msg);
      return;
    }
    if (!isShareInRange) {
      const msg = `تعداد سهم باید بین ۱ تا ${formatPrice(maxShares)} عدد باشد.`;
      setShareError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      await api.post(`/campaigns/${campaign.id}/participate/`, {
        reserved_shares: parsedShares,
      });

      await fetchProfile();

      if (parsedShares === maxShares) {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        toast.success('آخرین سهم رزرو شد و ظرفیت این باکس تکمیل گردید.');
      } else if (isTopUp) {
        toast.success(
          `${formatPrice(parsedShares)} سهم جدید اضافه شد! مجموع سهم شما در این باکس: ${formatPrice(existingShares + parsedShares)} عدد`
        );
      } else {
        toast.success(`${formatPrice(parsedShares)} سهم رزرو شد و مبلغ از کیف پول کسر گردید!`);
      }

      onSuccess();
      onClose();
    } catch (err) {
      const { message } = extractDrfErrors(err, 'خطا در رزرو سهم.');
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl max-h-[90vh] overflow-y-auto my-auto tracking-normal"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {isTopUp ? 'افزایش سهم / رزرو مجدد' : 'رزرو سهم از باکس'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{campaign.product_name}</p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            aria-label="بستن پنجره رزرو"
            className="btn-close-modal w-9 h-9 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {/* باکس اطلاع‌رسانی سهم‌های قبلی کاربر در حالت رزرو مجدد */}
          {isTopUp && (
            <div className="mb-4 p-3.5 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/70 flex items-start gap-2.5 tabular-nums">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Layers className="w-4 h-4" />
              </div>
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-indigo-900 dark:text-indigo-200">
                  شما تا الان {formatPrice(existingShares)} سهم در این باکس دارید — می‌توانید تا {formatPrice(maxShares)} سهم دیگر اضافه کنید.
                </p>
                <p className="text-indigo-700/85 dark:text-indigo-300/85 font-semibold mt-0.5">
                  مجموع سهم شما پس از این افزایش: <strong className="font-bold">{formatPrice(newTotalShares)} سهم</strong>
                </p>
              </div>
            </div>
          )}

          {/* انتخابگر و ورودی عددی تعداد سهم */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isTopUp ? 'تعداد سهم جدید برای اضافه کردن' : 'تعداد سهم درخواستی'}
              </span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold tabular-nums">
                حداکثر: {maxShares.toLocaleString('fa-IR')} عدد
              </span>
            </div>

            <div className="flex items-center justify-center gap-3 my-2">
              <button
                type="button"
                onClick={() => stepShares(-1)}
                className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-slate-600 transition-colors cursor-pointer shrink-0"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="text"
                inputMode="numeric"
                aria-label="تعداد سهم درخواستی"
                value={isValidDigits ? Number(sharesInput).toLocaleString('fa-IR') : sharesInput}
                onChange={handleSharesInputChange}
                className={`w-24 py-2 rounded-xl border text-2xl font-bold text-center tabular-nums focus:outline-none focus:ring-2 transition-all ${
                  shareError
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 focus:ring-rose-500/30'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-indigo-500'
                }`}
              />

              <button
                type="button"
                onClick={() => stepShares(1)}
                className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-slate-600 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {shareError && (
              <p className="text-[11px] text-rose-500 font-bold text-center mt-1.5">{shareError}</p>
            )}

            <input
              type="range"
              min={1}
              max={maxShares}
              value={effectiveShares}
              onChange={(e) => {
                setSharesInput(String(e.target.value));
                setShareError('');
              }}
              className="w-full accent-indigo-600 mt-3 cursor-pointer"
            />
          </div>

          {/* ماشین‌حساب و موجودی کیف پول */}
          <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 mb-5 tabular-nums">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>موجودی کیف پول شما:</span>
              <span
                className={`font-bold ${
                  hasEnoughBalance ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {formatPrice(walletBalance)} تومان
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200/70 dark:border-slate-700">
              <span>{isTopUp ? 'مبلغ قابل پرداخت (سهم‌های جدید):' : 'مبلغ قابل پرداخت:'}</span>
              <span className="text-indigo-600 dark:text-indigo-400">{formatPrice(totalCost)} تومان</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold pt-1">
              <TrendingDown className="w-3.5 h-3.5" />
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
              disabled={loading || Boolean(shareError) || !isShareInRange}
              onClick={handleConfirm}
              className="btn-brand w-full py-3 rounded-xl text-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {loading
                  ? 'در حال پرداخت و ثبت...'
                  : isTopUp
                  ? `افزودن ${formatPrice(effectiveShares)} سهم و کسر از کیف پول`
                  : 'پرداخت از کیف پول و رزرو سهم'}
              </span>
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
