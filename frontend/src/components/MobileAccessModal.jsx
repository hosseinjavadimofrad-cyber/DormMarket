import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Smartphone,
  QrCode,
  Wifi,
  Globe,
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { isValidHttpUrl } from '../utils/helpers';

function isLocalOnlyUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === 'dormmarket.local' ||
      host === 'www.dormmarket.local'
    );
  } catch {
    return true;
  }
}

export default function MobileAccessModal({ onClose }) {
  const defaultUrl =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const [urlInput, setUrlInput] = useState(defaultUrl);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const trimmedUrl = urlInput.trim();
  const urlValid = isValidHttpUrl(trimmedUrl);
  const qrValue = urlValid ? trimmedUrl : defaultUrl;
  const localOnly = isLocalOnlyUrl(qrValue);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrValue);
      setCopied(true);
      toast.success('آدرس اتصال موبایل کپی شد!');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('کپی خودکار در این مرورگر پشتیبانی نشد.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto font-sans"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] overflow-y-auto tracking-normal"
      >
        {/* هدر مودال */}
        <div className="px-5 py-4 bg-gradient-to-l from-indigo-600 via-violet-600 to-indigo-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black leading-tight truncate">
                مشاهده DormMarket روی گوشی موبایل
              </h3>
              <p className="text-xs text-indigo-100 font-medium mt-0.5 truncate">
                اسکن سریع کد QR برای باز کردن سایت روی وای‌فای یا اینترنت 4G/5G
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن مودال اتصال موبایل"
            className="btn-icon-soft w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* بدنه مودال */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* کادر کد QR */}
          <div className="flex flex-col items-center text-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${
                localOnly
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70'
              }`}
            >
              {localOnly ? (
                <>
                  <QrCode className="w-3.5 h-3.5" />
                  کد QR آدرس فعلی مرورگر
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  آماده اسکن مستقیم روی گوشی موبایل
                </>
              )}
            </span>

            <div className="p-4 rounded-2xl bg-white border-2 border-dashed border-indigo-200 shadow-inner">
              <QRCodeSVG
                value={qrValue}
                size={184}
                level="M"
                bgColor="#ffffff"
                fgColor="#0f172a"
                includeMargin={false}
              />
            </div>
          </div>

          {/* ورودی آدرس و دکمه کپی */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mobile-access-url-input"
                className="text-xs font-extrabold text-slate-700 dark:text-slate-200"
              >
                آدرس کد QR (قابل جای‌گذاری لینک Wi-Fi یا لینک عمومی تونل)
              </label>
              {urlInput !== defaultUrl && (
                <button
                  type="button"
                  onClick={() => setUrlInput(defaultUrl)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  بازنشانی
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                id="mobile-access-url-input"
                type="url"
                dir="ltr"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://192.168.1.5:5173 یا https://xxxx.lhr.life"
                className={`flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border text-sm font-bold text-left tabular-nums focus:outline-none focus:ring-2 transition-all ${
                  trimmedUrl && !urlValid
                    ? 'border-rose-400 focus:ring-rose-400/30 text-rose-600 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500 text-slate-800 dark:text-slate-100'
                }`}
              />
              <button
                type="button"
                onClick={handleCopy}
                className="btn-brand px-4 py-2.5 rounded-xl text-sm shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>

            {trimmedUrl && !urlValid && (
              <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                آدرس معتبر باید با http:// یا https:// شروع شود.
              </p>
            )}

            {localOnly && (
              <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/70 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  آدرس فعلی (<code dir="ltr" className="font-extrabold">{qrValue}</code>) فقط روی همین لپ‌تاپ باز می‌شود. لینک{' '}
                  <code dir="ltr" className="font-extrabold">http://192.168.x.x:5173</code> یا لینک{' '}
                  <code dir="ltr" className="font-extrabold">https://...</code> را در کادر بالا بچسبانید تا کد QR گوشی آماده شود.
                </span>
              </div>
            )}
          </div>

          {/* راهنمای دو روش اتصال موبایل */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                <span className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Wifi className="w-4 h-4" />
                </span>
                <span>روش ۱: وای‌فای / هات‌اسپات</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                گوشی و لپ‌تاپ را به یک وای‌فای یا هات‌اسپات وصل کنید و لینک{' '}
                <code dir="ltr" className="font-bold text-indigo-600 dark:text-indigo-400">
                  http://192.168.x.x:5173
                </code>{' '}
                چاپ‌شده در پنجره{' '}
                <code dir="ltr" className="font-bold">start_dormmarket.bat</code> را باز کنید (در صورت نیاز یک‌بار{' '}
                <code dir="ltr" className="font-bold">setup_dormmarket_domain.bat</code> را بزنید).
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </span>
                <span>روش ۲: اینترنت 4G/5G</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                فایل{' '}
                <span className="inline-flex items-center gap-0.5 font-extrabold text-emerald-700 dark:text-emerald-300" dir="ltr">
                  <Terminal className="w-3 h-3" />
                  mobile_public_link.bat
                </span>{' '}
                را در ریشه پروژه اجرا کنید تا یک لینک عمومی{' '}
                <code dir="ltr" className="font-bold">https://...</code> ساخته شود که روی هر گوشی و اینترنت سیم‌کارت باز می‌شود.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
