import { useState } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import {
  X,
  Printer,
  Copy,
  Check,
  ShieldCheck,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice, formatPersianDateTime, WALLET_TX_META } from '../utils/helpers';
import { ZarinpalLogo } from './BrandLogos';

export default function TransactionReceiptModal({ transaction, user, onClose }) {
  const [copied, setCopied] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  if (!transaction) return null;

  const meta = WALLET_TX_META[transaction.transaction_type] || WALLET_TX_META.topup;
  const isCredit = transaction.direction === 'credit';
  const isZarinpal = transaction.transaction_type === 'topup';
  const trackingCode = transaction.reference_code || `DM-TX-${String(transaction.id).padStart(5, '0')}`;
  const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'دانشجو';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(trackingCode);
      setCopied(true);
      toast.success('کد پیگیری تراکنش کپی شد.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('کپی خودکار پشتیبانی نشد.');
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
      className={`fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="dm-print-area w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden tracking-normal"
      >
        {/* هدر رسمی رسید */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isZarinpal ? (
              <ZarinpalLogo className="w-10 h-10 rounded-xl ring-1 ring-amber-300/60 shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                <ReceiptText className="w-5 h-5" />
              </div>
            )}
            <div>
              <p className="text-sm font-bold">رسید رسمی تراکنش امانی</p>
              <p className="text-[11px] text-slate-300">
                {isZarinpal ? 'درگاه پرداخت امن زرین‌پال • DormMarket' : 'دفتر کل مالی سامانه DormMarket'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن رسید تراکنش"
            className="dm-no-print btn-close-modal-dark w-8.5 h-8.5 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* بدنه رسید */}
        <div className="p-5 sm:p-6 space-y-5 relative">
          {/* بخش مبلغ و وضعیت */}
          <div className="text-center pb-4 border-b border-dashed border-slate-200 dark:border-slate-700 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>تراکنش موفق و ثبت‌شده در دفتر کل</span>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1 tabular-nums">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  isCredit
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                }`}
              >
                {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
              </span>
              <p dir="ltr" className={`text-2xl sm:text-3xl font-bold ${meta.amountClass}`}>
                {isCredit ? '+' : '-'}
                {formatPrice(transaction.amount)}
              </p>
              <span className="text-xs font-bold text-slate-500">تومان</span>
            </div>
          </div>

          {/* جدول مشخصات تراکنش */}
          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400 font-semibold">نوع عملیات</dt>
              <dd className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}>
                {transaction.transaction_type_display || meta.label}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400 font-semibold">کد پیگیری / مرجع</dt>
              <dd className="flex items-center gap-1.5">
                <span dir="ltr" className="font-bold text-slate-900 dark:text-white tracking-wide">
                  {trackingCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  title="کپی کد پیگیری"
                  className="dm-no-print p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-600 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400 font-semibold">تاریخ و زمان (شمسی)</dt>
              <dd className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                {formatPersianDateTime(transaction.created_at)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400 font-semibold">صاحب کیف پول</dt>
              <dd className="font-bold text-slate-800 dark:text-slate-200">
                {fullName}{' '}
                {user?.phone_number && (
                  <span dir="ltr" className="text-slate-400 text-[11px] mr-1 tabular-nums">
                    ({user.phone_number})
                  </span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400 font-semibold">مانده پس از تراکنش</dt>
              <dd className="font-bold text-slate-900 dark:text-white tabular-nums">
                {formatPrice(transaction.balance_after)} تومان
              </dd>
            </div>

            <div className="pt-1">
              <dt className="text-slate-500 dark:text-slate-400 font-semibold mb-1">شرح تراکنش</dt>
              <dd className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 font-bold text-slate-700 dark:text-slate-200 leading-relaxed">
                {transaction.description}
              </dd>
            </div>
          </dl>

          {/* مهر گرافیکی تایید سامانه امانی DormMarket */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-dashed border-emerald-400/70 dark:border-emerald-700/70">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full border-2 border-dashed border-emerald-600 dark:border-emerald-400 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 -rotate-6">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  تاییدشده توسط سامانه امانی DormMarket
                </p>
                <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                  ثبت اتمیک تراکنش • معتبر بدون نیاز به امضای دستی
                </p>
              </div>
            </div>
          </div>

          {/* دکمه‌های چاپ / ذخیره PDF و کپی کد */}
          <div className="dm-no-print flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-brand flex-1 py-2.5 px-4 rounded-xl text-xs"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ / ذخیره PDF</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="btn-secondary flex-1 py-2.5 px-4 rounded-xl text-xs"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4 text-indigo-500" />
              )}
              <span>{copied ? 'کد کپی شد!' : 'کپی کد پیگیری'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
