import { useState } from 'react';
import {
  ShoppingBag,
  ShieldCheck,
  Mail,
  Clock,
  Copy,
  Check,
  ArrowUp,
  ExternalLink,
  Lock,
  Code2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ZarinpalLogo } from './BrandLogos';

const SUPPORT_EMAIL = 'support@dormmarket.ir';

export default function Footer({
  onNavigateExplore,
  onNavigateDashboard,
  onOpenSupport,
  onJumpGuide,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      toast.success('ایمیل پشتیبانی کپی شد.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('کپی خودکار در این مرورگر پشتیبانی نشد.');
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="mt-14 bg-white dark:bg-[#0c1324] border-t border-slate-200/80 dark:border-slate-800/80 pb-24 md:pb-8 tracking-normal">
      {/* نوار رنگی بسیار باریک برند در لبه بالای فوتر */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full bg-[linear-gradient(270deg,var(--brand-primary-hex),var(--brand-secondary-hex))]"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* ستون ۱: معرفی کوتاه برند */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[image:var(--brand-gradient)] text-white flex items-center justify-center shadow-sm shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-base font-black text-slate-900 dark:text-white">
                DormMarket
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
              سامانه خرید عمده گروهی خوابگاهی با پرداخت امانی؛ کاهش هزینه‌های روزمره دانشجویی با تسویه شفاف پس از تایید تحویل.
            </p>
          </div>

          {/* ستون ۲: لینک‌های اصلی (ساده و خطی) */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              لینک‌های اصلی
            </h4>
            <ul className="space-y-2 text-sm font-medium text-slate-600 dark:text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={onNavigateExplore}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  ویترین باکس‌ها
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateDashboard}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  داشبورد من
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onJumpGuide}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  راهنما و قوانین
                </button>
              </li>
              <li>
                <a
                  href="/api/docs/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  <span>مستندات API</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  پشتیبانی و گزارش تخلف
                </button>
              </li>
            </ul>
          </div>

          {/* ستون ۳: پشتیبانی و ۲ نشان اعتماد جمع‌وجور */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              پشتیبانی و پرداخت امانی
            </h4>
            <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span dir="ltr" className="font-medium select-all">
                  {SUPPORT_EMAIL}
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  title="کپی ایمیل پشتیبانی"
                  aria-label="کپی ایمیل پشتیبانی"
                  className="p-1 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="tabular-nums">شنبه تا پنج‌شنبه • ۹ تا ۲۱</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/50 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <ZarinpalLogo className="w-4 h-4 rounded shrink-0" />
                  <span>زرین‌پال</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/50 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>تضمین امانی</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>حریم خصوصی</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* نوار پایینی فوتر: کپی‌رایت، امضای رسمی توسعه‌دهنده و بازگشت به بالا */}
        <div className="border-t border-slate-200/80 dark:border-slate-800 mt-8 pt-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium">© DormMarket — تمامی حقوق سامانه محفوظ است.</p>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 font-bold self-start md:self-auto">
            <Code2 className="w-3.5 h-3.5 text-[var(--brand-primary-hex)] shrink-0" />
            <span>طراحی و توسعه داده شده توسط مهندس حسین جوادی مفرد</span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1 self-start md:self-auto font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            <span>بازگشت به بالا</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
