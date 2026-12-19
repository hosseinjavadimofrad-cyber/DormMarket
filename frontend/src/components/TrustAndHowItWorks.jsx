import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Lock,
  RotateCcw,
  Scale,
  ShoppingBag,
  Users,
  SearchCheck,
  Wallet,
  MessageSquareText,
  BadgeCheck,
  Link2,
  PackageCheck,
  Truck,
  Award,
  Compass,
  Plus,
  Headphones,
  CheckCircle2,
} from 'lucide-react';

const BUYER_STEPS = [
  {
    step: '۱',
    title: 'انتخاب باکس و مقایسه قیمت',
    description:
      'باکس‌های خوابگاه خود را ببینید، قیمت عمده هر سهم را با لینک دیجی‌کالا، باسلام، ترب یا اسنپ‌مارکت مقایسه کنید.',
    icon: SearchCheck,
    accent: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70',
  },
  {
    step: '۲',
    title: 'رزرو سهم با پرداخت امانی',
    description:
      'سهم خود را از کیف پول (شارژشده با زرین‌پال) رزرو کنید؛ مبلغ تا زمان تحویل واقعی کالا در حساب امانی محفوظ می‌ماند.',
    icon: Wallet,
    accent: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
  },
  {
    step: '۳',
    title: 'هماهنگی در چت اختصاصی اعضا',
    description:
      'با تکمیل ظرفیت، در گفتگوی خصوصی همان باکس با سرگروه و هم‌باکسی‌ها برای زمان و اتاق تحویل هماهنگ شوید.',
    icon: MessageSquareText,
    accent: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/70',
  },
  {
    step: '۴',
    title: 'تایید تحویل و نظر خریدار تاییدشده',
    description:
      'پس از تحویل سالم کالا دکمه «سهمم را تحویل گرفتم» را بزنید تا تسویه انجام شود و امتیاز و نظر واقعی ثبت کنید.',
    icon: BadgeCheck,
    accent: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/70',
  },
];

const LEADER_STEPS = [
  {
    step: '۱',
    title: 'ثبت باکس با استخراج خودکار کالا',
    description:
      'لینک فروشگاه مرجع را بچسبانید تا نام و عکس کالا خودکار پر شود؛ قیمت عمده، ظرفیت و مهلت زمانی باکس را مشخص کنید.',
    icon: Link2,
    accent: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/70',
  },
  {
    step: '۲',
    title: 'تکمیل ظرفیت بدون ریسک انصراف',
    description:
      'لینک مستقیم باکس را در گروه خوابگاه به اشتراک بگذارید؛ به محض تکمیل ظرفیت، سهم تمام اعضا قفل و قطعی می‌شود.',
    icon: PackageCheck,
    accent: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/70',
  },
  {
    step: '۳',
    title: 'خرید کالا و اعلام «آماده تحویل»',
    description:
      'پس از تهیه سفارش عمده، وضعیت باکس را به «آماده تحویل» تغییر دهید تا اعلان فوری برای تمام اعضا ارسال شود.',
    icon: Truck,
    accent: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/70',
  },
  {
    step: '۴',
    title: 'تسویه اتمیک کیف پول و نشان اعتماد',
    description:
      'با تایید دریافت اعضا، کل مبلغ جمع‌آوری‌شده یک‌جا به کیف پول شما واریز شده و امتیاز سرگروهی‌تان افزایش می‌یابد.',
    icon: Award,
    accent: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/70',
  },
];

const RED_LINES = [
  {
    id: 'escrow',
    badge: 'خط قرمز اول • تضمین مالی',
    title: 'خط قرمز تسویه زودهنگام (قفل امانی Escrow)',
    description:
      'مبلغ پرداختی هر خریدار در حساب امانی DormMarket قفل می‌ماند و تا زمان خرید کالا و تایید دریافت فیزیکی توسط خریداران، هیچ ریالی به حساب سرگروه واریز نمی‌شود.',
    guarantee: 'اجرای اتمیک در دیتابیس با جلوگیری کامل از تسویه تکراری',
    icon: ShieldCheck,
    cardBorder: 'border-emerald-200/80 dark:border-emerald-900/60 hover:border-emerald-400/80',
    iconWrap: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-300/60 dark:border-emerald-800/70',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'privacy',
    badge: 'خط قرمز دوم • حفاظت اطلاعات',
    title: 'خط قرمز حریم خصوصی دانشجویان',
    description:
      'شماره موبایل و شماره اتاق هیچ دانشجویی در ویترین عمومی نمایش داده نمی‌شود و دسترسی به چت و اطلاعات هماهنگی صرفاً برای اعضای تاییدشده همان باکس باز است.',
    guarantee: 'کنترل دسترسی سمت سرور (Server-side PII Protection)',
    icon: Lock,
    cardBorder: 'border-sky-200/80 dark:border-sky-900/60 hover:border-sky-400/80',
    iconWrap: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-300/60 dark:border-sky-800/70',
    badgeClass: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
  },
  {
    id: 'expiry',
    badge: 'خط قرمز سوم • بازگشت خودکار وجه',
    title: 'خط قرمز ضرر در انقضای مهلت باکس',
    description:
      'اگر مهلت زمانی (Deadline) یک باکس به پایان برسد و ظرفیت آن تکمیل نشود، کل مبلغ سهم همه اعضا به‌صورت اتمیک و خودکار به کیف پولشان بازگردانده می‌شود.',
    guarantee: 'ثبت شفاف رکورد بازگشت وجه در دفتر کل تراکنش‌ها',
    icon: RotateCcw,
    cardBorder: 'border-amber-200/80 dark:border-amber-900/60 hover:border-amber-400/80',
    iconWrap: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-300/60 dark:border-amber-800/70',
    badgeClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
  },
  {
    id: 'unilateral',
    badge: 'خط قرمز چهارم • تعهد دوطرفه',
    title: 'خط قرمز لغو یا حذف یک‌طرفه پس از تکمیل',
    description:
      'به محض تکمیل ظرفیت باکس، نه خریدار می‌تواند رزرو را لغو کند و نه سرگروه اجازه حذف خودسرانه دارد؛ هرگونه اختلاف احتمالی منصفانه با داوری ادمین حل می‌شود.',
    guarantee: 'حفظ حقوق سرگروه هنگام خرید عمده و حقوق خریدار تا تحویل',
    icon: Scale,
    cardBorder: 'border-rose-200/80 dark:border-rose-900/60 hover:border-rose-400/80',
    iconWrap: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-300/60 dark:border-rose-800/70',
    badgeClass: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
  },
];

export default function TrustAndHowItWorks({
  activeTab = 'how',
  onTabChange,
  onOpenTour,
  onOpenCreate,
  onOpenSupport,
}) {
  const [roleView, setRoleView] = useState('buyer');
  const steps = roleView === 'buyer' ? BUYER_STEPS : LEADER_STEPS;

  return (
    <motion.section
      id="trust-charter"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.28 }}
      className="scroll-mt-24 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 space-y-5"
    >
      {/* هدر دوتبه بخش راهنما و منشور امنیت */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/25">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              شفافیت کامل در خرید گروهی DormMarket
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              مراحل ساده کارکرد پلتفرم و خط قرمزهای تغییرناپذیر امنیت مالی و حریم خصوصی
            </p>
          </div>
        </div>

        {/* سوییچر دو تب اصلی */}
        <div
          role="tablist"
          aria-label="راهنما و منشور امنیت"
          className="inline-flex p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 self-start lg:self-auto gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'how'}
            onClick={() => onTabChange?.('how')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === 'how'
                ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>چجوری کار می‌کنه؟</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'redlines'}
            onClick={() => onTabChange?.('redlines')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === 'redlines'
                ? 'bg-gradient-to-l from-rose-600 to-pink-600 text-white shadow-md shadow-rose-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>خط قرمزها و منشور امنیت</span>
          </button>
        </div>
      </div>

      {/* محتوای تب فعال */}
      <AnimatePresence mode="wait">
        {activeTab === 'how' ? (
          <motion.div
            key="tab-how"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
          >
            {/* سوییچر نقش خریدار / سرگروه */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="inline-flex items-center gap-2 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 self-start">
                <button
                  type="button"
                  onClick={() => setRoleView('buyer')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    roleView === 'buyer'
                      ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>مسیر خریدار (مشارکت در باکس)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoleView('leader')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    roleView === 'leader'
                      ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>مسیر سرگروه (ساخت باکس)</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {onOpenTour && (
                  <button
                    type="button"
                    onClick={onOpenTour}
                    className="btn-secondary px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold"
                  >
                    <Compass className="w-4 h-4 text-indigo-500" />
                    <span>تور تصویری تعاملی</span>
                  </button>
                )}
                {onOpenCreate && (
                  <button
                    type="button"
                    onClick={onOpenCreate}
                    className="btn-brand px-4 py-2 rounded-xl text-xs sm:text-sm font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>ساخت باکس جدید</span>
                  </button>
                )}
              </div>
            </div>

            {/* ۴ مرحله شماره‌دار نقش انتخابی */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`role-${roleView}`}
                initial={{ opacity: 0, x: roleView === 'buyer' ? 12 : -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: roleView === 'buyer' ? -12 : 12 }}
                transition={{ duration: 0.22 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                {steps.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={`${roleView}-${item.step}`}
                      className="rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-indigo-300/80 dark:hover:border-indigo-700/80 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.accent}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-[11px] font-black text-slate-700 dark:text-slate-200 tabular-nums">
                            گام {item.step}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="tab-redlines"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {/* بنر منشور امنیت */}
            <div className="rounded-2xl bg-gradient-to-l from-[#0f172a] via-[#1c1d52] to-[#2e1650] border border-indigo-400/25 p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm sm:text-base font-black">
                    منشور خط قرمزهای غیرقابل‌نقض DormMarket
                  </p>
                  <p className="text-xs sm:text-sm text-slate-200 mt-0.5 leading-relaxed">
                    تمام تضمین‌های زیر به‌صورت سیستمی در تراکنش‌های اتمیک سرور پیاده‌سازی شده‌اند تا هیچ دانشجویی متضرر نشود.
                  </p>
                </div>
              </div>
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-l from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-xs sm:text-sm font-black shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <Headphones className="w-4 h-4" />
                  <span>گزارش تخلف یا پیگیری اختلاف</span>
                </button>
              )}
            </div>

            {/* ۴ کارت خط قرمز */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {RED_LINES.map((rule) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={rule.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border ${rule.cardBorder} p-5 shadow-xs transition-colors flex flex-col justify-between gap-3.5`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${rule.badgeClass}`}
                        >
                          {rule.badge}
                        </span>
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${rule.iconWrap}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white">
                        {rule.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {rule.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{rule.guarantee}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
