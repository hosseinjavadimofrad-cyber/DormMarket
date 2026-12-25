import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  Wallet,
  ReceiptText,
  RefreshCw,
  ArrowRight,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice } from '../utils/helpers';
import { ZarinpalLogo } from './BrandLogos';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';

export default function PaymentResultModal({
  result,
  walletBalance,
  onClose,
  onOpenTransactions,
  onRetryTopUp,
}) {
  const [copied, setCopied] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  if (!result) return null;

  const isSuccess = result.status === 'success';
  const isAlreadyPaid = result.status === 'already_paid';

  const handleCopyRef = async () => {
    if (!result.refId) return;
    try {
      await navigator.clipboard.writeText(result.refId);
      setCopied(true);
      toast.success('کد پیگیری در حافظه کپی شد.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('امکان کپی خودکار نبود.');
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
      className={`fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm tracking-normal ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* نوار بالای هویت زرین‌پال */}
        <div
          className={`px-5 py-4 text-white flex items-center justify-between gap-2 ${
            isSuccess
              ? 'bg-gradient-to-l from-emerald-600 via-teal-600 to-[#0b1f52]'
              : isAlreadyPaid
              ? 'bg-gradient-to-l from-amber-500 via-orange-500 to-[#0b1f52]'
              : 'bg-gradient-to-l from-rose-600 via-red-600 to-[#0b1f52]'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold">
            <ZarinpalLogo className="w-6 h-6 rounded-lg ring-1 ring-amber-300/60 shrink-0" />
            رسید درگاه پرداخت زرین‌پال
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
              DormMarket Pay
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن رسید پرداخت"
              className="btn-close-modal-dark w-8 h-8 rounded-xl shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 text-center space-y-5">
          {/* آیکون انیمیشنی وضعیت */}
          <motion.div
            initial={{ scale: 0.5, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 16, delay: 0.08 }}
            className={`w-18 h-18 rounded-2xl mx-auto flex items-center justify-center shadow-lg ${
              isSuccess
                ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-emerald-500/30'
                : isAlreadyPaid
                ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-amber-500/30'
                : 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-rose-500/30'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-10 h-10" />
            ) : isAlreadyPaid ? (
              <AlertTriangle className="w-10 h-10" />
            ) : (
              <XCircle className="w-10 h-10" />
            )}
          </motion.div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isSuccess
                ? 'شارژ کیف پول با موفقیت انجام شد!'
                : isAlreadyPaid
                ? 'این تراکنش قبلاً تایید شده است'
                : 'پرداخت ناموفق بود یا لغو شد'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {isSuccess
                ? 'مبلغ واریزی به‌صورت آنی به کیف پول دانشجویی شما اضافه و در دفتر کل تراکنش‌ها ثبت گردید.'
                : isAlreadyPaid
                ? 'مبلغ این رسید قبلاً در موجودی کیف پول شما اعمال شده و نیازی به اقدام مجدد نیست.'
                : 'در صورت کسر وجه از حساب بانکی، مبلغ حداکثر ظرف ۷۲ ساعت به‌صورت خودکار از سوی شاپرک به حسابتان بازمی‌گردد.'}
            </p>
          </div>

          {/* جزئیات رسید: کد پیگیری و موجودی زنده */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-3 text-xs">
            {result.refId && (
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-700/70">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">کد پیگیری زرین‌پال</span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-100 hover:border-indigo-400 cursor-pointer transition-colors tabular-nums"
                >
                  <span dir="ltr">{result.refId}</span>
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-semibold">
                <Wallet className="w-3.5 h-3.5 text-indigo-500" />
                موجودی فعلی کیف پول
              </span>
              <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {formatPrice(walletBalance)} تومان
              </span>
            </div>
          </div>

          {/* دکمه‌های اقدام */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {isSuccess || isAlreadyPaid ? (
              <>
                <button
                  type="button"
                  onClick={onOpenTransactions}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors cursor-pointer"
                >
                  <ReceiptText className="w-4 h-4" />
                  تاریخچه تراکنش‌ها
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  ادامه خرید در ویترین
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
                >
                  بستن
                </button>
                <button
                  type="button"
                  onClick={onRetryTopUp}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-l from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  تلاش مجدد شارژ
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
