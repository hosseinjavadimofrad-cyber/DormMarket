import {
  ShoppingBag,
  ShieldCheck,
  GraduationCap,
  Headphones,
  Compass,
  Flame,
  Calculator,
  HelpCircle,
  Search,
  Package,
  Users,
  ArrowUp,
  Lock,
  Plus,
} from 'lucide-react';
import { formatPrice, STORE_BRAND_LIST } from '../utils/helpers';
import { StoreLogo, ZarinpalLogo } from './BrandLogos';

export default function Footer({
  activeCount = 0,
  openRemainingShares = 0,
  onNavigateExplore,
  onNavigateDashboard,
  onOpenWallet,
  onOpenCreate,
  onOpenTour,
  onOpenSupport,
  onOpenCommandPalette,
  onJumpHowItWorks,
  onJumpRedLines,
  onJumpHotDeals,
  onJumpCalculator,
  onJumpFaq,
}) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-14 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        {/* ۴ ستون تجاری منظم */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-slate-100 dark:border-slate-800">
          {/* ستون ۱: معرفی برند، آمار زنده و فروشگاه‌های متصل */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="font-black text-base text-slate-900 dark:text-white leading-tight">
                  DormMarket
                </p>
                <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                  بازار هوشمند خرید گروهی خوابگاه
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              پلتفرم تخصصی خرید عمده و گروهی دانشجویان با کیف پول امانی (Escrow)، مقایسه قیمت فروشگاه‌های معتبر و تحویل هماهنگ درون خوابگاه.
            </p>

            {/* آمار زنده */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70">
                <Package className="w-3.5 h-3.5" />
                {formatPrice(activeCount)} باکس فعال
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70">
                <Users className="w-3.5 h-3.5" />
                {formatPrice(openRemainingShares)} سهم آماده
              </span>
            </div>

            {/* لوگوهای فروشگاه‌های مرجع */}
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {STORE_BRAND_LIST.map((store) => (
                <span
                  key={`footer-store-${store.id}`}
                  title={store.name}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300"
                >
                  <StoreLogo storeId={store.id} className="w-3.5 h-3.5 rounded shrink-0" />
                  {store.name}
                </span>
              ))}
            </div>
          </div>

          {/* ستون ۲: دسترسی سریع و منشور امنیت */}
          <div className="space-y-3">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              دسترسی سریع و امنیت
            </h4>
            <ul className="space-y-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={onNavigateExplore}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  ویترین باکس‌های خوابگاه
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onJumpHotDeals}
                  className="inline-flex items-center gap-1.5 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>باکس‌های داغ و شگفت‌انگیز</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onJumpCalculator}
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-indigo-500" />
                  <span>ماشین‌حساب صرفه‌جویی گروهی</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onJumpRedLines}
                  className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 hover:underline font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>خط قرمزها و منشور امنیت</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateDashboard}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  داشبورد و تاریخچه تراکنش‌ها
                </button>
              </li>
            </ul>
          </div>

          {/* ستون ۳: راهنمای خریداران و پشتیبانی */}
          <div className="space-y-3">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              راهنمای خریداران و پشتیبانی
            </h4>
            <ul className="space-y-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={onJumpHowItWorks}
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-indigo-500" />
                  <span>چجوری کار می‌کنه؟ (خریدار / سرگروه)</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTour}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  تور راهنمای تعاملی ۴ مرحله‌ای
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onJumpFaq}
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                  <span>سوالات متداول</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <span>جستجوی سریع (Ctrl + K)</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="inline-flex items-center gap-1.5 font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>مرکز پشتیبانی و گزارش تخلف</span>
                </button>
              </li>
            </ul>

            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCreate}
                className="btn-brand px-3.5 py-2 rounded-xl text-[11px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ساخت باکس</span>
              </button>
              <button
                type="button"
                onClick={onOpenWallet}
                className="btn-secondary px-3 py-2 rounded-xl text-[11px]"
              >
                شارژ کیف پول
              </button>
            </div>
          </div>

          {/* ستون ۴: نمادهای اعتماد و هویت پروژه کارشناسی */}
          <div className="space-y-3">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              نمادهای اعتماد و تضمین خرید
            </h4>

            <div className="space-y-2.5">
              {/* کارت زرین‌پال */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3">
                <ZarinpalLogo className="w-9 h-9 rounded-xl shrink-0 shadow-2xs" />
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    پرداخت امن زرین‌پال
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    تایید دوطرفه تراکنش (Sandbox)
                  </p>
                </div>
              </div>

              {/* کارت تضمین امانی */}
              <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                    تضمین امانی ۱۰۰٪ Escrow
                  </p>
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                    تسویه فقط پس از تایید تحویل کالا
                  </p>
                </div>
              </div>

              {/* کارت هویت دانشگاهی */}
              <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-900/60 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-indigo-950 dark:text-indigo-200">
                    پروژه کارشناسی فناوری اطلاعات
                  </p>
                  <p className="text-[10px] text-indigo-700 dark:text-indigo-400 mt-0.5">
                    مهندسی فناوری اطلاعات (B.Sc. IT)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* نوار پایانی فوتر */}
        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-semibold">
            © DormMarket — طراحی‌شده برای کاهش هوشمند هزینه‌های دانشجویی در خوابگاه
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="btn-secondary self-start sm:self-auto px-3 py-1.5 rounded-xl text-[11px]"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>بازگشت به بالای صفحه</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
