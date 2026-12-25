import { useState } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Printer,
  Copy,
  Check,
  ShoppingBag,
  Building2,
  Users,
  BadgePercent,
  QrCode,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice, parseStoreLinkMeta, computeDiscountPercent } from '../utils/helpers';
import { StoreLogo } from './BrandLogos';

export default function BoxQrModal({ campaign, onClose }) {
  const [copied, setCopied] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  if (!campaign) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?box=${campaign.id}`
      : `/?box=${campaign.id}`;

  const { store, retailPrice } = parseStoreLinkMeta(campaign.product_link);
  const discountPct = computeDiscountPercent(campaign.unit_price, retailPrice);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('لینک مستقیم باکس کپی شد!');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('کپی خودکار پشتیبانی نشد.');
    }
  };

  const handlePrint = () => {
    window.print();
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
        {/* نوار برند قابل چاپ بالای پوستر */}
        <div className="px-5 py-4 bg-gradient-to-l from-indigo-600 via-violet-600 to-indigo-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">DormMarket</p>
              <p className="text-[11px] text-indigo-100 font-semibold">
                پوستر خرید گروهی خوابگاه
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن کارت QR"
            className="dm-no-print btn-close-modal-dark w-8.5 h-8.5 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* بدنه پوستر QR */}
        <div className="p-5 sm:p-6 space-y-4 text-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold">
                <QrCode className="w-3 h-3" />
                اسکن و رزرو مستقیم سهم
              </span>
              {discountPct && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold tabular-nums">
                  <BadgePercent className="w-3 h-3" />
                  {formatPrice(discountPct)}٪ ارزان‌تر
                </span>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug pt-1">
              {campaign.product_name}
            </h3>

            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              {campaign.leader_dorm && (
                <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                  <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                  {campaign.leader_dorm}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                سرگروه: {campaign.leader_name}
              </span>
            </div>
          </div>

          {/* کادر کد QR با کنتراست حداکثری برای اسکن سریع روی صفحه و چاپ */}
          <div className="mx-auto w-fit p-4 rounded-2xl bg-white border-2 border-dashed border-indigo-200 shadow-inner">
            <QRCodeSVG
              value={shareUrl}
              size={188}
              level="M"
              bgColor="#ffffff"
              fgColor="#0f172a"
              includeMargin={false}
            />
          </div>

          {/* جعبه قیمت و ظرفیت */}
          <div className="grid grid-cols-2 gap-2.5 tabular-nums">
            <div className="p-3 rounded-2xl bg-indigo-50/75 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-900/60">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">
                قیمت هر سهم
              </span>
              <span className="text-base font-bold text-indigo-700 dark:text-indigo-300 mt-0.5 block">
                {formatPrice(campaign.unit_price)}{' '}
                <span className="text-[11px] font-semibold">تومان</span>
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">
                ظرفیت باقی‌مانده
              </span>
              <span className="text-base font-bold text-slate-900 dark:text-white mt-0.5 block">
                {formatPrice(campaign.remaining_capacity)}{' '}
                <span className="text-[11px] font-semibold text-slate-500">
                  از {formatPrice(campaign.total_capacity)}
                </span>
              </span>
            </div>
          </div>

          {store && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
              <span>مقایسه‌شده با قیمت مرجع {store.name}</span>
            </div>
          )}

          {/* لینک مستقیم قابل خواندن */}
          <div
            dir="ltr"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate"
          >
            {shareUrl}
          </div>

          <p className="text-[10px] text-slate-400 dark:text-slate-500">
            با اسکن کد QR بالا توسط دوربین گوشی، مستقیماً وارد صفحه رزرو امانی این باکس شوید.
          </p>

          {/* دکمه‌های عملیات (مخفی در چاپ) */}
          <div className="dm-no-print pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="btn-brand flex-1 py-2.5 px-4 rounded-xl text-xs"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ کارت و پوستر</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="btn-secondary flex-1 py-2.5 px-4 rounded-xl text-xs"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4 text-indigo-500" />
              )}
              <span>{copied ? 'لینک کپی شد!' : 'کپی لینک مستقیم'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
