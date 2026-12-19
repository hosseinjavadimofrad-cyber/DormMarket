import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  BadgePercent,
  RotateCcw,
  Lock,
  ShoppingBag,
  Package,
  Users,
  TrendingDown,
  Store,
  Flame,
  Calculator,
  LayoutDashboard,
  HelpCircle,
  ChevronLeft,
  BellRing,
  Smartphone,
  CheckCircle2,
  Headphones,
  Clock,
  Mail,
  Copy,
  Check,
  Building2,
  ArrowUp,
  GraduationCap,
  AlertCircle,
  Search,
  Compass,
} from 'lucide-react';
import {
  formatPrice,
  STORE_BRAND_LIST,
  normalizeStrictDigits,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';
import { StoreLogo, ZarinpalLogo } from './BrandLogos';

const NEWSLETTER_STORAGE_KEY = 'dm_hot_deals_newsletter';
const SUPPORT_EMAIL = 'support@dormmarket.ir';

const CARD_CLASS =
  'h-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/80 dark:border-slate-800 hover:border-indigo-200/80 dark:hover:border-indigo-900/70 rounded-2xl p-5 shadow-sm transition-colors';

const TRUST_STRIP = [
  {
    id: 'escrow',
    title: 'پرداخت ۱۰۰٪ امانی (Escrow)',
    desc: 'تسویه با سرگروه فقط پس از تایید تحویل',
    icon: ShieldCheck,
    iconWrap: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-transparent shadow-sm shadow-emerald-500/25',
    hover: 'hover:border-emerald-300 dark:hover:border-emerald-800',
  },
  {
    id: 'saving',
    title: 'تا ۴۰٪ صرفه‌جویی خوابگاهی',
    desc: 'قیمت عمده در مقایسه با تک‌فروشی',
    icon: BadgePercent,
    iconWrap: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-transparent shadow-sm shadow-indigo-500/25',
    hover: 'hover:border-indigo-300 dark:hover:border-indigo-800',
  },
  {
    id: 'refund',
    title: 'بازگشت خودکار وجه در انقضا',
    desc: 'برگشت اتمیک کل مبلغ به کیف پول اعضا',
    icon: RotateCcw,
    iconWrap: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white border-transparent shadow-sm shadow-amber-500/25',
    hover: 'hover:border-amber-300 dark:hover:border-amber-800',
  },
  {
    id: 'privacy',
    title: 'حفظ حریم خصوصی تماس و اتاق',
    desc: 'فقط برای اعضای تاییدشده همان باکس',
    icon: Lock,
    iconWrap: 'bg-gradient-to-br from-sky-500 to-cyan-600 text-white border-transparent shadow-sm shadow-sky-500/25',
    hover: 'hover:border-sky-300 dark:hover:border-sky-800',
  },
];

function loadSubscription() {
  try {
    const raw = localStorage.getItem(NEWSLETTER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.phone === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function maskPhone(phone) {
  if (!phone || phone.length !== 11) return phone || '';
  return `${phone.slice(0, 4)}•••${phone.slice(7)}`;
}

function QuickLinkRow({ icon: Icon, label, onClick, iconClass, highlight = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl border text-right transition-all active:scale-[0.985] cursor-pointer ${
        highlight
          ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/60 hover:border-rose-300 dark:hover:border-rose-800'
          : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
      }`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${iconClass}`}
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
        <span
          className={`text-sm font-bold truncate ${
            highlight ? 'text-rose-700 dark:text-rose-300' : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          {label}
        </span>
      </span>
      <ChevronLeft
        className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:-translate-x-1 ${
          highlight ? 'text-rose-400' : 'text-slate-400 group-hover:text-indigo-500'
        }`}
      />
    </button>
  );
}

export default function Footer({
  campaigns = [],
  activeCount = 0,
  openRemainingShares = 0,
  onNavigateExplore,
  onNavigateDashboard,
  onOpenWallet,
  onOpenCreate,
  onOpenTour,
  onOpenSupport,
  onOpenCommandPalette,
  onOpenMobileQr,
  onJumpHowItWorks,
  onJumpRedLines,
  onJumpHotDeals,
  onJumpCalculator,
  onJumpFaq,
}) {
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [subscription, setSubscription] = useState(() => loadSubscription());
  const [emailCopied, setEmailCopied] = useState(false);

  const { avgSavingPct, dormCount } = useMemo(() => {
    const discounts = campaigns
      .map((c) => {
        const { retailPrice } = parseStoreLinkMeta(c.product_link);
        return computeDiscountPercent(c.unit_price, retailPrice) || 0;
      })
      .filter((d) => d > 0);
    const avg = discounts.length
      ? Math.round(discounts.reduce((s, d) => s + d, 0) / discounts.length)
      : null;
    const dorms = new Set(
      campaigns.map((c) => (c.leader_dorm || '').trim()).filter(Boolean)
    );
    return { avgSavingPct: avg, dormCount: dorms.size };
  }, [campaigns]);

  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    const res = normalizeStrictDigits(raw, { allowCommas: false, maxDigits: 11 });
    if (!res.isValidType) {
      setPhoneInput(raw);
      setPhoneError('فقط وارد کردن عدد مجاز است؛ حروف و علائم پذیرفته نمی‌شوند.');
      return;
    }
    setPhoneInput(res.cleanDigits);
    if (res.cleanDigits.length >= 2 && !res.cleanDigits.startsWith('09')) {
      setPhoneError('شماره موبایل باید با 09 شروع شود.');
    } else {
      setPhoneError('');
    }
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    const res = normalizeStrictDigits(phoneInput, { allowCommas: false, maxDigits: 11 });
    if (!phoneInput.trim()) {
      setPhoneError('لطفاً شماره موبایل خود را وارد کنید.');
      return;
    }
    if (!res.isValidType) {
      setPhoneError('فقط وارد کردن عدد مجاز است؛ حروف و علائم پذیرفته نمی‌شوند.');
      return;
    }
    if (!/^09\d{9}$/.test(res.cleanDigits)) {
      setPhoneError('شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.');
      return;
    }
    const record = { phone: res.cleanDigits, subscribedAt: new Date().toISOString() };
    try {
      localStorage.setItem(NEWSLETTER_STORAGE_KEY, JSON.stringify(record));
    } catch {}
    setSubscription(record);
    setPhoneInput('');
    setPhoneError('');
    toast.success('عضویت شما در اطلاع‌رسانی باکس‌های داغ فعال شد.');
  };

  const handleUnsubscribe = () => {
    try {
      localStorage.removeItem(NEWSLETTER_STORAGE_KEY);
    } catch {}
    setSubscription(null);
    toast.success('عضویت اطلاع‌رسانی لغو شد.');
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setEmailCopied(true);
      toast.success('ایمیل پشتیبانی کپی شد.');
      setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      toast.error('کپی خودکار در این مرورگر پشتیبانی نشد.');
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="mt-14 border-t border-slate-200/80 dark:border-slate-800 bg-gradient-to-b from-slate-100/70 to-slate-50 dark:from-slate-900/60 dark:to-slate-950 pb-24 md:pb-8 tracking-normal">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-5">
        {/* ۱) نوار تضمین‌ها و مزایای سریع */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TRUST_STRIP.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className={`flex items-center gap-3 p-3.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-sm transition-colors ${item.hover}`}
              >
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.iconWrap}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* ۲) چیدمان اصلی باکسی (Bento) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-stretch">
          {/* باکس ۱: هویت برند، آمار زنده و فروشگاه‌های مرجع */}
          <section className={`${CARD_CLASS} xl:col-span-4 flex flex-col gap-4`}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  DormMarket
                </p>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  بازار هوشمند خرید گروهی خوابگاه
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
              خرید عمده دانشجویی با کیف پول امانی، مقایسه قیمت با فروشگاه‌های معتبر و تحویل هماهنگ درون خوابگاه.
            </p>

            {/* مینی‌کارت‌های آماری */}
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-900/60 px-2 py-2.5 text-center">
                <Package className="w-4 h-4 mx-auto text-indigo-600 dark:text-indigo-400" />
                <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                  {formatPrice(activeCount)}
                </p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">باکس فعال</p>
              </div>
              <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/60 px-2 py-2.5 text-center">
                <Users className="w-4 h-4 mx-auto text-emerald-600 dark:text-emerald-400" />
                <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                  {formatPrice(openRemainingShares)}
                </p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">سهم آماده</p>
              </div>
              <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900/60 px-2 py-2.5 text-center">
                <TrendingDown className="w-4 h-4 mx-auto text-amber-600 dark:text-amber-400" />
                <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                  {avgSavingPct ? `${formatPrice(avgSavingPct)}٪` : 'تا ۴۰٪'}
                </p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">میانگین تخفیف</p>
              </div>
            </div>

            {/* گرید متوازن ۲×۲ لوگوهای فروشگاه‌های مرجع */}
            <div className="mt-auto space-y-2">
              <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
                <Store className="w-4 h-4 text-indigo-500" />
                فروشگاه‌های مرجع مقایسه قیمت
              </p>
              <div className="grid grid-cols-2 gap-2">
                {STORE_BRAND_LIST.map((store) => (
                  <span
                    key={`footer-store-${store.id}`}
                    className="flex items-center justify-center gap-2 px-2.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200"
                  >
                    <StoreLogo storeId={store.id} className="w-4.5 h-4.5 rounded shrink-0" />
                    <span className="truncate">{store.name}</span>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* باکس ۲: دسترسی سریع و امنیت */}
          <section className={`${CARD_CLASS} xl:col-span-3 flex flex-col gap-3`}>
            <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
              دسترسی سریع و امنیت
            </h4>
            <div className="space-y-1.5">
              <QuickLinkRow
                icon={Store}
                label="ویترین باکس‌ها"
                onClick={onNavigateExplore}
                iconClass="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70"
              />
              <QuickLinkRow
                icon={Flame}
                label="باکس‌های داغ امروز"
                onClick={onJumpHotDeals}
                iconClass="bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-800/70"
              />
              <QuickLinkRow
                icon={Calculator}
                label="ماشین‌حساب صرفه‌جویی"
                onClick={onJumpCalculator}
                iconClass="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70"
              />
              <QuickLinkRow
                icon={ShieldCheck}
                label="خط قرمزها و منشور امنیت"
                onClick={onJumpRedLines}
                highlight
                iconClass="bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/70"
              />
              <QuickLinkRow
                icon={LayoutDashboard}
                label="داشبورد و تراکنش‌ها"
                onClick={onNavigateDashboard}
                iconClass="bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-800/70"
              />
              <QuickLinkRow
                icon={HelpCircle}
                label="سوالات متداول"
                onClick={onJumpFaq}
                iconClass="bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/70"
              />
              {onOpenMobileQr && (
                <QuickLinkRow
                  icon={Smartphone}
                  label="باز کردن در گوشی (QR)"
                  onClick={onOpenMobileQr}
                  iconClass="bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 border-cyan-200/70 dark:border-cyan-800/70"
                />
              )}
            </div>

            <div className="mt-auto pt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onJumpHowItWorks}
                className="btn-secondary px-2.5 py-2.5 rounded-xl text-xs font-bold"
              >
                چجوری کار می‌کنه؟
              </button>
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="جستجوی سریع (Ctrl + K)"
                className="btn-secondary px-2.5 py-2.5 rounded-xl text-xs font-bold"
              >
                <Search className="w-3.5 h-3.5" />
                <span dir="ltr">Ctrl K</span>
              </button>
            </div>
          </section>

          {/* باکس ۳: خبرنامه باکس‌های داغ + راه‌های ارتباطی */}
          <section className={`${CARD_CLASS} md:col-span-2 xl:col-span-5 flex flex-col gap-4`}>
            {/* خبرنامه */}
            <div className="rounded-2xl bg-gradient-to-l from-indigo-50 via-white to-violet-50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/30 border border-indigo-200/70 dark:border-indigo-900/60 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/30">
                  <BellRing className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    اطلاع از باکس‌های داغ خوابگاه
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                    وقتی باکس پرتخفیف یا نزدیک به تکمیل در خوابگاه شما ثبت شد، زودتر از همه باخبر شوید.
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {subscription ? (
                  <motion.div
                    key="subscribed"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        عضویت فعال برای{' '}
                        <span dir="ltr" className="tabular-nums">
                          {maskPhone(subscription.phone)}
                        </span>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleUnsubscribe}
                      className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      لغو عضویت
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="newsletter-form"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubscribe}
                    noValidate
                    className="space-y-1.5"
                  >
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={phoneInput}
                          onChange={handlePhoneChange}
                          placeholder="09123456789"
                          aria-label="شماره موبایل برای اطلاع‌رسانی"
                          aria-invalid={Boolean(phoneError)}
                          className={`w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border text-sm font-bold text-left tabular-nums focus:outline-none focus:ring-2 transition-all ${
                            phoneError
                              ? 'border-rose-400 focus:ring-rose-400/40'
                              : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                          }`}
                        />
                      </div>
                      <button type="submit" className="btn-brand px-4 py-2.5 rounded-xl text-sm font-bold shrink-0">
                        <BellRing className="w-4 h-4" />
                        <span>عضویت رایگان</span>
                      </button>
                    </div>
                    {phoneError && (
                      <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {phoneError}
                      </p>
                    )}
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* راه‌های ارتباطی و پشتیبانی */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">ساعات پاسخ‌گویی</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100 tabular-nums truncate">
                    شنبه تا پنج‌شنبه • ۹ تا ۲۱
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">ایمیل پشتیبانی</p>
                  <p dir="ltr" className="text-sm font-extrabold text-slate-800 dark:text-slate-100 truncate text-right">
                    {SUPPORT_EMAIL}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  title="کپی ایمیل پشتیبانی"
                  aria-label="کپی ایمیل پشتیبانی"
                  className="btn-icon-soft w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0"
                >
                  {emailCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="mt-auto flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={onOpenSupport}
                className="btn-brand flex-1 px-4 py-2.5 rounded-xl text-sm font-bold"
              >
                <Headphones className="w-4 h-4" />
                <span>مرکز پشتیبانی و گزارش تخلف</span>
              </button>
              <div className="grid grid-cols-3 sm:flex gap-2">
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="btn-secondary px-3 py-2.5 rounded-xl text-xs font-bold"
                >
                  ساخت باکس
                </button>
                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="btn-secondary px-3 py-2.5 rounded-xl text-xs font-bold"
                >
                  کیف پول
                </button>
                <button
                  type="button"
                  onClick={onOpenTour}
                  className="btn-secondary px-3 py-2.5 rounded-xl text-xs font-bold"
                >
                  راهنما
                </button>
              </div>
            </div>
          </section>

          {/* باکس ۴: نمادهای اعتماد و اعتبارسنجی */}
          <section className={`${CARD_CLASS} md:col-span-2 xl:col-span-12`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                نمادهای اعتماد و اعتبارسنجی
              </h4>
              <button
                type="button"
                onClick={onJumpRedLines}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                مشاهده منشور کامل امنیت
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={onJumpRedLines}
                className="group p-4 rounded-2xl bg-gradient-to-l from-amber-50 to-white dark:from-amber-950/30 dark:to-slate-900 border border-amber-200/80 dark:border-amber-900/60 hover:border-amber-400 dark:hover:border-amber-700 flex items-center gap-3 text-right transition-all active:scale-[0.985] cursor-pointer"
              >
                <ZarinpalLogo className="w-11 h-11 rounded-xl shrink-0 shadow-sm group-hover:scale-105 transition-transform" />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">درگاه پرداخت امن زرین‌پال</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                    تایید دوطرفه تراکنش • محیط Sandbox
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onJumpRedLines}
                className="group p-4 rounded-2xl bg-gradient-to-l from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 hover:border-emerald-400 dark:hover:border-emerald-700 flex items-center gap-3 text-right transition-all active:scale-[0.985] cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">گواهی چرخه امانی DormMarket</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                    قفل وجه تا تایید تحویل • تسویه اتمیک
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onJumpRedLines}
                className="group p-4 rounded-2xl bg-gradient-to-l from-indigo-50 to-white dark:from-indigo-950/30 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-900/60 hover:border-indigo-400 dark:hover:border-indigo-700 flex items-center gap-3 text-right transition-all active:scale-[0.985] cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">نشان خوابگاه‌های تحت پوشش</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium tabular-nums">
                    {dormCount > 0
                      ? `${formatPrice(dormCount)} خوابگاه فعال در ویترین`
                      : 'آماده پوشش خوابگاه‌های دانشجویی'}
                  </p>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* ۳) نوار پایینی کپی‌رایت */}
        <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-sm px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              © DormMarket — تمامی حقوق محفوظ است
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold tabular-nums">
              <GraduationCap className="w-3.5 h-3.5" />
              نسخه ۲.۰ • پروژه کارشناسی مهندسی فناوری اطلاعات
            </span>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
              <span className="relative flex w-2.5 h-2.5">
                <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-emerald-500" />
              </span>
              سیستم امانی فعال
            </span>
            <button
              type="button"
              onClick={scrollToTop}
              className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>بازگشت به بالا</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
