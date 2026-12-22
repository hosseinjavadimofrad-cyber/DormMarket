import { ShoppingBag, ShieldCheck, ExternalLink } from 'lucide-react';
import { ZarinpalLogo } from './BrandLogos';

export default function Footer({
  onNavigateExplore,
  onOpenSupport,
  onJumpGuide,
}) {
  return (
    <footer className="mt-14 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 pb-24 md:pb-8 tracking-normal">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* ستون ۱: معرفی کوتاه */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-base font-black text-slate-900 dark:text-white">
                DormMarket
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
              سامانه خرید عمده گروهی خوابگاه با پرداخت امانی (Escrow)؛ کاهش هزینه‌های روزمره دانشجویی با تسویه شفاف پس از تایید تحویل.
            </p>
          </div>

          {/* ستون ۲: لینک‌های اصلی */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              دسترسی سریع
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={onNavigateExplore}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  ویترین باکس‌ها
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onJumpGuide}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  راهنمای سامانه و چرخه امانی
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  پشتیبانی و ثبت گزارش
                </button>
              </li>
              <li>
                <a
                  href="/api/docs/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <span>مستندات API (Swagger)</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              </li>
            </ul>
          </div>

          {/* ستون ۳: پرداخت امانی و اعتماد */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              تضمین پرداخت و حریم خصوصی
            </h4>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 p-3.5 flex items-center gap-3">
              <ZarinpalLogo className="w-9 h-9 rounded-lg shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>پرداخت امانی زرین‌پال</span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  قفل وجه تا تایید تحویل کالا و بازگشت خودکار در صورت انقضا.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>© DormMarket — تمامی حقوق محفوظ است.</p>
          <p className="tabular-nums">نسخه ۲.۰ • سامانه خرید گروهی خوابگاه‌های دانشجویی</p>
        </div>
      </div>
    </footer>
  );
}
