import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Link2, Check, Send, MessageCircle, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice } from '../utils/helpers';

export default function ShareBoxMenu({ campaign, variant = 'card', onOpenQr }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (!campaign) return null;

  const getShareUrl = () => {
    if (typeof window === 'undefined') return `/market?box=${campaign.id}`;
    return `${window.location.origin}/market?box=${campaign.id}`;
  };

  const shareText = `باکس خرید گروهی «${campaign.product_name}» در DormMarket — هر سهم فقط ${formatPrice(
    campaign.unit_price
  )} تومان (${formatPrice(campaign.remaining_capacity)} سهم باقی‌مانده)!`;

  const handleCopyLink = async (e) => {
    e.stopPropagation();
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('لینک مستقیم باکس در حافظه کپی شد!');
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1100);
    } catch {
      toast.error('کپی خودکار انجام نشد؛ لینک را دستی کپی کنید.');
    }
  };

  const shareUrl = getShareUrl();
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(shareText)}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;

  const btnClass =
    variant === 'modal'
      ? 'p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer'
      : variant === 'list'
      ? 'h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center transition-colors cursor-pointer'
      : 'p-2 rounded-full bg-white/90 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300 border border-white/60 dark:border-slate-700/80 hover:text-indigo-600 dark:hover:text-indigo-400 backdrop-blur-md shadow-xs transition-colors cursor-pointer';

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.9 }}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        title="اشتراک‌گذاری لینک مستقیم باکس"
        aria-label="اشتراک‌گذاری باکس"
        className={btnClass}
      >
        <Share2 className={variant === 'modal' || variant === 'list' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 6 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 mt-2 w-52 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-xl p-2 z-50 text-right space-y-1"
          >
            <p className="px-2.5 py-1 text-[10px] font-extrabold text-slate-400 dark:text-slate-500">
              اشتراک‌گذاری این باکس با هم‌خوابگاهی‌ها
            </p>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <Link2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              )}
              <span>{copied ? 'لینک کپی شد!' : 'کپی لینک مستقیم باکس'}</span>
            </button>

            {onOpenQr && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  onOpenQr(campaign);
                }}
                className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-violet-950/60 hover:text-violet-700 dark:hover:text-violet-300 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                <span>کد QR و پوستر باکس</span>
              </button>
            )}

            <a
              href={telegramHref}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/60 hover:text-sky-700 dark:hover:text-sky-300 flex items-center gap-2 transition-colors"
            >
              <Send className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>ارسال سریع در تلگرام</span>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>ارسال سریع در واتساپ</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
