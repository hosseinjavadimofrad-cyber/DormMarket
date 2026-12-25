import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ShoppingBag,
  Store,
  ShieldCheck,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
} from 'lucide-react';
import { STORE_BRAND_LIST } from '../utils/helpers';
import { StoreLogo, ZarinpalLogo } from './BrandLogos';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';

const TOUR_STEPS = [
  {
    id: 1,
    badge: 'گام ۱ از ۴ • قدرت خرید گروهی',
    title: 'با هم‌خوابگاهی‌ها شریک شو، عمده و ارزان بخر!',
    description:
      'در DormMarket به‌جای خرید تکی و گران از سوپرمارکت، کارتن‌های خوراکی، شوینده و ملزومات درسی را به‌صورت باکس گروهی می‌بندیم؛ هر دانشجو فقط به اندازه نیاز خودش سهم برمی‌دارد و تا ۴۰٪ کمتر هزینه می‌کند.',
    image: '/images/step-box.jpg',
    icon: ShoppingBag,
    highlights: [
      'امکان رزرو از ۱ سهم تا سقف ظرفیت باقی‌مانده باکس',
      'مهلت زمانی مشخص و شمارش معکوس زنده روی هر باکس',
    ],
  },
  {
    id: 2,
    badge: 'گام ۲ از ۴ • شفافیت قیمت',
    title: 'مقایسه مستقیم با دیجی‌کالا، باسلام، ترب و اسنپ‌مارکت',
    description:
      'سرگروه هنگام ساخت باکس می‌تواند لینک مرجع کالا را از فروشگاه‌های معتبر ایرانی متصل کند تا عنوان و تصویر کالا خودکار خوانده شود و درصد تخفیف عمده نسبت به قیمت تک‌فروشی شفاف روی کارت نمایش داده شود.',
    image: '/images/hero-market.jpg',
    icon: Store,
    showStores: true,
    highlights: [
      'نمایش بج رسمی فروشگاه مرجع و لینک مستقیم بررسی قیمت',
      'محاسبه خودکار درصد صرفه‌جویی هر سهم نسبت به بازار',
    ],
  },
  {
    id: 3,
    badge: 'گام ۳ از ۴ • کیف پول امانی (Escrow)',
    title: 'پرداخت امن زرین‌پال و ضمانت بازگشت خودکار وجه',
    description:
      'مبلغ رزرو سهم بلافاصله به حساب سرگروه نمی‌رود! پول شما در کیف پول امانی DormMarket محفوظ می‌ماند و اگر باکس لغو شود یا مهلت آن به پایان برسد، تمام مبلغ به‌صورت خودکار و اتمیک به کیف پولتان برمی‌گردد.',
    image: '/images/step-escrow.jpg',
    icon: ShieldCheck,
    showZarinpal: true,
    highlights: [
      'ثبت دقیق تمام واریزها، رزروها و بازگشت وجوه در دفتر کل مالی',
      'جلوگیری کامل از ریسک واریز کارت‌به‌کارت دستی در خوابگاه',
    ],
  },
  {
    id: 4,
    badge: 'گام ۴ از ۴ • تحویل، تسویه و اعتبار',
    title: 'چت خصوصی هماهنگی، تایید تحویل و نظر خریدار تاییدشده',
    description:
      'پس از پر شدن باکس، اعضا در چت اختصاصی (با حفظ حریم خصوصی شماره تماس برای افراد غیرعضو) هماهنگ می‌کنند. به محض تحویل کالا و زدن دکمه «سهمم را تحویل گرفتم»، مبلغ با سرگروه تسویه شده و می‌توانید نظر خریدار تاییدشده ثبت کنید.',
    image: '/images/step-delivery.jpg',
    icon: BadgeCheck,
    highlights: [
      'نمایش نظرات واقعی فقط از خریداران تاییدشده پس از تحویل',
      'کسب نشان‌های افتخار دانشجویی در داشبورد با فعالیت در پلتفرم',
    ],
  },
];

export default function InteractiveTourModal({ onClose, onOpenCreate }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState({});
  const { isClosing, handleClose } = useAnimatedClose(onClose, { listenEscape: false });

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowLeft') setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      if (e.key === 'ArrowRight') setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleClose]);

  const current = TOUR_STEPS[stepIdx];
  const Icon = current.icon;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto tracking-normal ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden my-auto"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.2 }}
          >
            {/* بنر تصویری بالای اسلاید */}
            <div className="relative h-48 w-full bg-gradient-to-br from-[#0e173a] via-[#1f2466] to-[#361d72] overflow-hidden">
              {!imgFailed[current.id] && (
                <img
                  src={current.image}
                  alt={current.title}
                  loading="lazy"
                  onError={() => setImgFailed((p) => ({ ...p, [current.id]: true }))}
                  className="w-full h-full object-cover opacity-45"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />

              <button
                type="button"
                onClick={handleClose}
                aria-label="بستن تور راهنما"
                className="btn-close-modal-dark absolute top-3.5 left-3.5 w-9 h-9 rounded-xl backdrop-blur-md"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute top-3.5 right-3.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-amber-200 text-[11px] font-semibold">
                  <Compass className="w-3 h-3 text-amber-300" />
                  {current.badge}
                </span>
              </div>

              <div className="absolute bottom-4 right-5 left-5 flex items-center gap-3 text-white">
                <div className="w-11 h-11 rounded-2xl bg-indigo-600/90 border border-white/25 flex items-center justify-center shrink-0 shadow-lg">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base sm:text-lg font-bold leading-snug">{current.title}</h3>
              </div>
            </div>

            {/* محتوای توضیح */}
            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {current.description}
              </p>

              {current.showStores && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {STORE_BRAND_LIST.map((store) => (
                    <span
                      key={store.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold ${store.badgeClass}`}
                    >
                      <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                      {store.name}
                    </span>
                  ))}
                </div>
              )}

              {current.showZarinpal && (
                <div className="p-3 rounded-xl bg-[#0b1f52] text-white flex items-center gap-3 border border-amber-400/35">
                  <ZarinpalLogo className="w-9 h-9 rounded-xl shrink-0 ring-1 ring-amber-300/60" />
                  <div>
                    <p className="text-xs font-bold text-amber-300">درگاه پرداخت امن زرین‌پال</p>
                    <p className="text-[11px] text-slate-200 mt-0.5">
                      تراکنش‌های اتمیک همراه با ثبت خودکار کد پیگیری بانکی
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-1">
                {current.highlights.map((hl) => (
                  <div
                    key={hl}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* فوتر کنترل مراحل */}
        <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          {/* نقاط پیشرفت */}
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                aria-label={`رفتن به مرحله ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === stepIdx
                    ? 'w-7 bg-indigo-600 dark:bg-indigo-400'
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                قبلی
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="px-4 py-2 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold flex items-center gap-1 shadow-sm cursor-pointer transition-all"
              >
                بعدی
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                {onOpenCreate && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreate();
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    ساخت باکس
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold cursor-pointer transition-all"
                >
                  ورود به ویترین
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
