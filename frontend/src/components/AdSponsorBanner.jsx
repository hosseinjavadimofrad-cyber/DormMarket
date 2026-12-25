import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Megaphone,
  ArrowLeft,
  X,
  Check,
  Store,
  Phone,
  Coffee,
  ShoppingCart,
  GraduationCap,
  Send,
  BadgePercent,
} from 'lucide-react';
import toast from 'react-hot-toast';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import { normalizeStrictDigits, isPureDigitsInput } from '../utils/helpers';

const SPONSOR_PLANS = [
  {
    id: 'weekly_banner',
    title: 'بنر هفتگی ویترین',
    price: '۴۵۰,۰۰۰ تومان',
    period: '۷ روز نمایش فعال',
    desc: 'نمایش مستقیم در جایگاه تبلیغاتی ویترین اصلی برای دانشجویان خوابگاه فرهیختگان',
  },
  {
    id: 'cafe_monthly',
    title: 'معرفی کافه و رستوران',
    price: '۱,۲۰۰,۰۰۰ تومان',
    period: '۱ ماه • پرطرفدار',
    featured: true,
    desc: 'بنر اختصاصی ویترین همراه با کد تخفیف ویژه دانشجویان دانشگاه سمنان',
  },
  {
    id: 'semester_partner',
    title: 'اسپانسرینگ ویژه ترم',
    price: '۳,۲۰۰,۰۰۰ تومان',
    period: '۱ ترم کامل تحصیلی',
    desc: 'جایگاه ثابت در کل ترم تحصیلی به همراه گزارش ماهانه بازدید و کلیک',
  },
];

const AD_STORAGE_KEY = 'dormmarket_ad_sponsor_requests';

function SponsorOrderModal({ onClose }) {
  const [selectedPlan, setSelectedPlan] = useState('cafe_monthly');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  const handlePhoneChange = (e) => {
    const check = normalizeStrictDigits(e.target.value, { allowCommas: false, maxDigits: 11 });
    if (!check.isValidType) {
      setPhone(check.rawDisplay);
      setErrors((prev) => ({
        ...prev,
        phone: 'شماره تماس فقط باید شامل عدد باشد.',
      }));
      return;
    }
    setPhone(check.cleanDigits);
    if (check.cleanDigits.length >= 2 && !check.cleanDigits.startsWith('09')) {
      setErrors((prev) => ({ ...prev, phone: 'شماره موبایل باید با 09 شروع شود.' }));
    } else {
      setErrors((prev) => ({ ...prev, phone: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const cleanName = businessName.trim();

    if (!cleanName || cleanName.length < 2) {
      nextErrors.businessName = 'نام کسب‌وکار باید حداقل ۲ حرف باشد.';
    }
    if (!phone) {
      nextErrors.phone = 'وارد کردن شماره تماس الزامی است.';
    } else if (!isPureDigitsInput(phone, { allowCommas: false }) || !/^09\d{9}$/.test(phone)) {
      nextErrors.phone = 'شماره تماس باید ۱۱ رقم و با شروع 09 باشد.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    const planObj = SPONSOR_PLANS.find((p) => p.id === selectedPlan) || SPONSOR_PLANS[0];
    const trackingCode = `AD-1405-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const existing = JSON.parse(localStorage.getItem(AD_STORAGE_KEY) || '[]');
      const nextList = [
        {
          code: trackingCode,
          businessName: cleanName,
          phone,
          planId: planObj.id,
          planTitle: planObj.title,
          note: note.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(Array.isArray(existing) ? existing : []),
      ].slice(0, 20);
      localStorage.setItem(AD_STORAGE_KEY, JSON.stringify(nextList));
    } catch {}

    toast.success(
      `درخواست همکاری «${cleanName}» برای ${planObj.title} ثبت شد (کد پیگیری: ${trackingCode}).`
    );
    handleClose();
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
      className={`fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto tracking-normal ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        role="dialog"
        aria-modal="true"
        aria-label="فرم سفارش تبلیغ و همکاری"
        className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] overflow-y-auto"
      >
        {/* هدر مودال */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-sm shrink-0"
              style={{ backgroundImage: 'var(--brand-gradient)' }}
            >
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                سفارش تبلیغ و همکاری دانشجویی
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                نمایش هدفمند برای دانشجویان دانشگاه سمنان و خوابگاه فرهیختگان
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن فرم سفارش تبلیغ"
            className="btn-close-modal w-9 h-9 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4" noValidate>
          {/* انتخاب پلن تبلیغاتی */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              انتخاب پلن تبلیغاتی
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SPONSOR_PLANS.map((plan) => {
                const active = selectedPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`relative text-right p-3 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-1.5 ${
                      active
                        ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-primary-hex)] shadow-sm'
                        : 'bg-slate-50/80 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        {plan.title}
                      </span>
                      {active && (
                        <span
                          className="w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0"
                          style={{ backgroundImage: 'var(--brand-gradient)' }}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-[var(--brand-primary-hex)] dark:text-indigo-300 tabular-nums">
                      {plan.price}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {plan.period}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {plan.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* نام کسب‌وکار و شماره تماس */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                نام کسب‌وکار یا خدمت
              </label>
              <div className="relative group">
                <Store className="pointer-events-none w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors" />
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => {
                    setBusinessName(e.target.value);
                    if (errors.businessName) setErrors((p) => ({ ...p, businessName: '' }));
                  }}
                  placeholder="مثلاً: کافه کتاب سمنان"
                  className={`w-full h-11 pr-10 pl-3.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    errors.businessName
                      ? 'border-rose-400 bg-rose-50/70 dark:bg-rose-950/25'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15'
                  }`}
                />
              </div>
              {errors.businessName && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                  {errors.businessName}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                شماره تماس هماهنگی
              </label>
              <div className="relative group">
                <Phone className="pointer-events-none w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors" />
                <input
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  value={phone}
                  onChange={handlePhoneChange}
                  placeholder="09123456789"
                  className={`w-full h-11 pr-10 pl-3.5 rounded-xl border text-sm font-medium text-left tabular-nums outline-none transition-all ${
                    errors.phone
                      ? 'border-rose-400 bg-rose-50/70 dark:bg-rose-950/25'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15'
                  }`}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              توضیح کوتاه یا پیشنهاد تخفیف دانشجویی (اختیاری)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: ۱۵٪ تخفیف ویژه دانشجویان خوابگاه فرهیختگان..."
              className="w-full h-11 px-3.5 rounded-xl border bg-slate-50/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-sm font-medium outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 transition-all"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary h-10 px-4 rounded-xl text-xs font-semibold"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="btn-brand btn-shimmer-hover h-10 px-5 rounded-xl text-xs sm:text-sm font-semibold"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>ثبت درخواست تبلیغ</span>
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

/* بنر جایگاه اختصاصی تبلیغات و اسپانسرینگ در ویترین */
export default function AdSponsorBanner() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <section
        aria-label="جایگاه تبلیغات و اسپانسرینگ"
        className="dm-sponsor-glow ui-card rounded-3xl p-5 sm:p-6 border-[var(--brand-soft-border)] bg-gradient-to-l from-[var(--brand-soft-bg)] via-white to-slate-50/90 dark:from-indigo-950/35 dark:via-[#10182B] dark:to-slate-900/95"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-primary-hex)] dark:text-indigo-300 text-[11px] font-semibold">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                فضای تبلیغاتی ویژه
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <BadgePercent className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                تعرفه حمایتی ویژه اطراف دانشگاه سمنان
              </span>
            </div>

            <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              تبلیغات شما را اینجا نمایش می‌دهیم
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              معرفی کافه‌ها، رستوران‌ها، سوپرمارکت‌ها و خدمات اطراف دانشگاه سمنان و خوابگاه فرهیختگان به دانشجویان
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {[
                { label: 'کافه و رستوران', icon: Coffee },
                { label: 'سوپرمارکت و تخفیف', icon: ShoppingCart },
                { label: 'خدمات دانشجویی', icon: GraduationCap },
              ].map((tag) => {
                const Icon = tag.icon;
                return (
                  <span
                    key={tag.label}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/85 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    <Icon className="w-3 h-3 text-[var(--brand-primary-hex)] shrink-0" />
                    <span>{tag.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-brand btn-shimmer-hover w-full md:w-auto h-11 px-5 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>سفارش تبلیغ و همکاری</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {modalOpen && (
          <SponsorOrderModal key="ad-sponsor-modal" onClose={() => setModalOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
