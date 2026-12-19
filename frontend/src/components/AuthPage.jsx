import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Building2,
  DoorClosed,
  Phone,
  Lock,
  ShoppingBag,
  LogIn,
  UserPlus,
  ShieldCheck,
  TrendingDown,
  PackageCheck,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Check,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  normalizeStrictDigits,
  isPureDigitsInput,
  validateLettersOnlyField,
  extractDrfErrors,
  STORE_BRAND_LIST,
} from '../utils/helpers';
import { StoreLogo, ZarinpalLogo } from './BrandLogos';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function normalizeDigits(value = '') {
  return String(value)
    .replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)))
    .replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGITS.indexOf(ch)))
    .replace(/[\s\u200c\u200e\u200f-]+/g, '');
}

const DORM_PRESETS = [
  'خوابگاه کوی دانشگاه',
  'خوابگاه شهید بهشتی',
  'خوابگاه بهار',
  'خوابگاه فاطمیه',
  'خوابگاه مرکزی',
];

const ESCROW_FLOW_PILLS = [
  { step: '۱', title: 'انتخاب یا ساخت باکس', sub: 'مقایسه قیمت عمده' },
  { step: '۲', title: 'قفل امانی زرین‌پال', sub: 'تضمین ۱۰۰٪ سرمایه' },
  { step: '۳', title: 'تحویل و تسویه آنی', sub: 'صرفه‌جویی تا ۴۰٪' },
];

const evaluatePasswordStrength = (password = '') => {
  if (!password) {
    return {
      score: 0,
      label: '',
      textClass: 'text-slate-400',
      barClass: 'bg-slate-200 dark:bg-slate-700',
      hasMinLength: false,
      hasLetterAndDigit: false,
    };
  }

  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z\u0600-\u06FF]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasLetterAndDigit = hasLetter && hasDigit;
  const hasStrongExtra =
    password.length >= 10 &&
    (/[A-Z]/.test(password) || /[^a-zA-Z0-9\u0600-\u06FF]/.test(password));

  let score = 1;
  if (hasMinLength && (hasLetter || hasDigit)) score = 2;
  if (hasMinLength && hasLetterAndDigit) score = 3;
  if (hasMinLength && hasLetterAndDigit && hasStrongExtra) score = 4;

  const levels = {
    1: { label: 'ضعیف', textClass: 'text-rose-600 dark:text-rose-400', barClass: 'bg-rose-500' },
    2: { label: 'متوسط', textClass: 'text-amber-600 dark:text-amber-400', barClass: 'bg-amber-500' },
    3: { label: 'خوب', textClass: 'text-sky-600 dark:text-sky-400', barClass: 'bg-sky-500' },
    4: { label: 'قوی و ایمن', textClass: 'text-emerald-600 dark:text-emerald-400', barClass: 'bg-emerald-500' },
  };

  return { score, ...levels[score], hasMinLength, hasLetterAndDigit };
};

export default function AuthPage({ darkMode, setDarkMode }) {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    dormitory_name: '',
    room_number: '',
    phone_number: '',
    password: '',
    password_confirm: '',
  });

  const passwordStrength = useMemo(() => evaluatePasswordStrength(form.password), [form.password]);

  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setErrors({});
    setFormError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError('');

    if (name === 'first_name' || name === 'last_name' || name === 'dormitory_name') {
      const labelMap = {
        first_name: 'نام',
        last_name: 'نام خانوادگی',
        dormitory_name: 'نام خوابگاه',
      };
      const liveErr = value
        ? validateLettersOnlyField(value, { fieldLabel: labelMap[name], required: false, minLength: 1 })
        : '';
      setErrors((prev) => ({ ...prev, [name]: liveErr || null }));
      return;
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleRoomChange = (e) => {
    const normalized = normalizeDigits(e.target.value);
    const check = normalizeStrictDigits(normalized, { allowCommas: false, maxDigits: 6 });
    if (formError) setFormError('');
    if (!check.isValidType) {
      setForm((prev) => ({ ...prev, room_number: check.rawDisplay }));
      setErrors((prev) => ({
        ...prev,
        room_number: 'شماره اتاق فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).',
      }));
      return;
    }
    setForm((prev) => ({ ...prev, room_number: check.cleanDigits }));
    setErrors((prev) => ({ ...prev, room_number: null }));
  };

  const handleSelectDormPreset = (dormName) => {
    setForm((prev) => ({ ...prev, dormitory_name: dormName }));
    if (formError) setFormError('');
    if (errors.dormitory_name) {
      setErrors((prev) => ({ ...prev, dormitory_name: null }));
    }
  };

  const handlePhoneChange = (e) => {
    const normalized = normalizeDigits(e.target.value);
    const check = normalizeStrictDigits(normalized, { allowCommas: false, maxDigits: 11 });
    if (formError) setFormError('');
    if (!check.isValidType) {
      setForm((prev) => ({ ...prev, phone_number: check.rawDisplay }));
      setErrors((prev) => ({
        ...prev,
        phone_number: 'شماره موبایل فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).',
      }));
      return;
    }
    setForm((prev) => ({ ...prev, phone_number: check.cleanDigits }));
    if (check.cleanDigits.length >= 2 && !check.cleanDigits.startsWith('09')) {
      setErrors((prev) => ({ ...prev, phone_number: 'شماره موبایل باید با 09 شروع شود.' }));
    } else {
      setErrors((prev) => ({ ...prev, phone_number: null }));
    }
  };

  const validateForm = (normalizedPhone, normalizedRoom) => {
    const newErrors = {};

    if (!normalizedPhone) {
      newErrors.phone_number = 'وارد کردن شماره موبایل الزامی است.';
    } else if (!isPureDigitsInput(normalizedPhone, { allowCommas: false })) {
      newErrors.phone_number = 'شماره موبایل فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).';
    } else if (!/^09\d{9}$/.test(normalizedPhone)) {
      newErrors.phone_number = 'شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.';
    }

    if (!form.password) {
      newErrors.password = 'وارد کردن رمز عبور الزامی است.';
    }

    if (!isLogin) {
      const fnErr = validateLettersOnlyField(form.first_name, { fieldLabel: 'نام', required: true, minLength: 2 });
      if (fnErr) newErrors.first_name = fnErr;

      const lnErr = validateLettersOnlyField(form.last_name, { fieldLabel: 'نام خانوادگی', required: true, minLength: 2 });
      if (lnErr) newErrors.last_name = lnErr;

      const dormErr = validateLettersOnlyField(form.dormitory_name, { fieldLabel: 'نام خوابگاه', required: true, minLength: 2 });
      if (dormErr) newErrors.dormitory_name = dormErr;

      if (!normalizedRoom) {
        newErrors.room_number = 'وارد کردن شماره اتاق الزامی است.';
      } else if (!isPureDigitsInput(normalizedRoom, { allowCommas: false }) || Number(normalizedRoom) <= 0) {
        newErrors.room_number = 'شماره اتاق فقط باید شامل عدد معتبر باشد.';
      }

      if (form.password && form.password.length < 8) {
        newErrors.password = 'رمز عبور باید حداقل ۸ کاراکتر باشد.';
      } else if (form.password && /^\d+$/.test(form.password)) {
        newErrors.password = 'رمز عبور نمی‌تواند تماماً از اعداد باشد؛ از حروف نیز استفاده کنید.';
      }

      if (!form.password_confirm) {
        newErrors.password_confirm = 'تکرار رمز عبور الزامی است.';
      } else if (form.password !== form.password_confirm) {
        newErrors.password_confirm = 'رمز عبور و تکرار آن یکسان نیستند.';
      }
    }

    setErrors(newErrors);
    return { valid: Object.keys(newErrors).length === 0, newErrors };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const normalizedPhone = normalizeDigits(form.phone_number);
    const normalizedRoom = normalizeDigits(form.room_number);
    if (normalizedPhone !== form.phone_number || normalizedRoom !== form.room_number) {
      setForm((prev) => ({
        ...prev,
        phone_number: normalizedPhone,
        room_number: normalizedRoom,
      }));
    }

    const { valid, newErrors } = validateForm(normalizedPhone, normalizedRoom);
    if (!valid) {
      const firstErr = Object.values(newErrors)[0] || 'لطفاً خطاهای مشخص‌شده در فرم را برطرف کنید.';
      setFormError(firstErr);
      toast.error(firstErr);
      return;
    }

    setLoading(true);
    setErrors({});
    setFormError('');

    try {
      if (isLogin) {
        await login(normalizedPhone, form.password);
        toast.success('با موفقیت وارد شدید!');
      } else {
        await register({
          phone_number: normalizedPhone,
          password: form.password,
          password_confirm: form.password_confirm,
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          dormitory_name: form.dormitory_name.trim(),
          room_number: normalizedRoom,
        });
        toast.success('ثبت‌نام با موفقیت انجام شد!');
      }
    } catch (err) {
      const { fieldErrors, message } = extractDrfErrors(
        err,
        isLogin ? 'شماره موبایل یا رمز عبور اشتباه است.' : 'خطا در ثبت‌نام. لطفاً اطلاعات را بررسی کنید.'
      );
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      setFormError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (hasError) =>
    `w-full h-12 rounded-xl border text-base sm:text-sm font-semibold tracking-normal outline-none transition-all placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-100 ${
      hasError
        ? 'border-rose-400 bg-rose-50/70 dark:bg-rose-950/25 focus:ring-4 focus:ring-rose-500/20'
        : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15'
    }`;

  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 relative overflow-x-clip bg-slate-50 dark:bg-slate-950 font-sans tracking-normal">
      {/* مش‌گرادینت نرم و مدرن پس‌زمینه */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,0.14),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.14),transparent_55%)]"
      />

      {/* کارت مرکزی دو‌ستونه لوکس و متعادل */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-2xl shadow-indigo-950/10 dark:shadow-black/50 overflow-hidden"
      >
        {/* بنر هدر گرافیکی لوکس مخصوص موبایل و پنجره‌های کوچک (< lg) */}
        <div className="lg:hidden relative p-5 sm:p-6 text-white overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 space-y-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -left-14 w-44 h-44 rounded-full bg-indigo-500/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -right-10 w-48 h-48 rounded-full bg-emerald-400/18 blur-3xl"
          />

          {/* ردیف بالای هدر موبایل: لوگو + دکمه شیشه‌ای تغییر تم */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 border border-white/25 flex items-center justify-center shadow-lg shadow-indigo-950/40 shrink-0">
                <ShoppingBag className="w-5 h-5 text-white shrink-0" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-black leading-tight truncate">DormMarket</p>
                <p className="text-xs text-indigo-200 font-semibold truncate">
                  خرید گروهی خوابگاه
                </p>
              </div>
            </div>

            {typeof setDarkMode === 'function' && (
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                aria-label="تغییر تم نمایش"
                className="min-w-[40px] min-h-[40px] px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white backdrop-blur-md flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer touch-manipulation select-none shrink-0"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-200 shrink-0" />
                )}
                <span className="hidden sm:inline">{darkMode ? 'روشن' : 'تاریک'}</span>
              </button>
            )}
          </div>

          {/* تیتر کوتاه و جذاب موبایل */}
          <div className="relative z-10 space-y-3">
            <h1 className="text-xl sm:text-2xl font-extrabold leading-snug">
              خرید عمده خوابگاهی،{' '}
              <span className="bg-gradient-to-l from-amber-300 via-yellow-200 to-emerald-200 bg-clip-text text-transparent">
                ساده و تا ۴۰٪ ارزان‌تر
              </span>
            </h1>

            {/* مینی‌کارت شیشه‌ای مزایا */}
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ZarinpalLogo className="w-7 h-7 rounded-lg ring-1 ring-amber-300/50 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>پرداخت ۱۰۰٪ امانی زرین‌پال</span>
                  </p>
                  <p className="text-[11px] text-indigo-200/90 font-medium">
                    بازگشت خودکار وجه در انقضای باکس
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-black tabular-nums shrink-0">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                تا ۴۰٪ صرفه‌جویی
              </span>
            </div>

            {/* لوگوی مرتب فروشگاه‌های مرجع */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {STORE_BRAND_LIST.map((store) => (
                <span
                  key={`mob-${store.id}`}
                  className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white"
                >
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  <span className="truncate">{store.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ستون معرفی دسکتاپ (راست — خلوت، شیک و مدرن) */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-9 text-white overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -left-20 w-64 h-64 rounded-full bg-indigo-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-12 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl"
          />

          {/* ردیف بالا: لوگو + دکمه شیشه‌ای تغییر تم */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 border border-white/20 flex items-center justify-center shadow-lg shadow-indigo-950/40 shrink-0">
                <ShoppingBag className="w-6 h-6 text-white shrink-0" />
              </div>
              <div>
                <p className="text-xl font-black leading-tight">DormMarket</p>
                <p className="text-xs text-indigo-200 font-semibold mt-0.5">خرید گروهی خوابگاه</p>
              </div>
            </div>

            {typeof setDarkMode === 'function' && (
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                aria-label="تغییر تم نمایش"
                className="min-w-[40px] min-h-[40px] px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white backdrop-blur-md flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer touch-manipulation select-none shrink-0"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-200 shrink-0" />
                )}
                <span>{darkMode ? 'روشن' : 'تاریک'}</span>
              </button>
            )}
          </div>

          {/* تیتر کوتاه + یک کارت شیشه‌ای گرافیکی چرخه امانی و صرفه‌جویی */}
          <div className="relative z-10 space-y-6 my-8">
            <h1 className="text-3xl font-extrabold leading-snug">
              خرید عمده خوابگاهی،{' '}
              <span className="bg-gradient-to-l from-amber-300 via-yellow-200 to-emerald-200 bg-clip-text text-transparent">
                ساده و تا ۴۰٪ ارزان‌تر
              </span>
            </h1>

            {/* کارت شیشه‌ای واحد (Glass Card) */}
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 space-y-4 shadow-xl shadow-slate-950/25">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/12">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-300/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4.5 h-4.5 shrink-0" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-white">چرخه امن امانی</p>
                    <p className="text-xs text-indigo-200">ضمانت بازگشت خودکار وجه</p>
                  </div>
                </div>
                <ZarinpalLogo className="w-8 h-8 rounded-xl ring-1 ring-amber-300/50 shrink-0" />
              </div>

              <div className="space-y-3">
                {ESCROW_FLOW_PILLS.map((item) => (
                  <div key={item.step} className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white leading-tight">{item.title}</p>
                      <p className="text-xs text-indigo-200/85 mt-0.5">{item.sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-white/12 flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <TrendingDown className="w-4 h-4 shrink-0" />
                  میانگین صرفه‌جویی دانشجویی
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-black tabular-nums">
                  تا ۴۰٪
                </span>
              </div>
            </div>
          </div>

          {/* لوگوی تمیز ۴ فروشگاه مرجع در پایین */}
          <div className="relative z-10 pt-4 border-t border-white/12">
            <div className="grid grid-cols-2 gap-2">
              {STORE_BRAND_LIST.map((store) => (
                <span
                  key={store.id}
                  className="inline-flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white"
                >
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  <span className="truncate">{store.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ستون فرم ورود و ثبت‌نام (چپ) */}
        <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-center">
          {/* تیتر حالت فعال */}
          <div className="mb-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={isLogin ? 'hdr-login' : 'hdr-reg'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {isLogin ? 'ورود به حساب کاربری' : 'ساخت حساب دانشجویی'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium leading-relaxed">
                  {isLogin
                    ? 'شماره موبایل و رمز عبور خود را برای ورود به ویترین وارد کنید.'
                    : 'اطلاعات دانشجویی خود را وارد کنید تا در باکس‌های خوابگاه شریک شوید.'}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* سوییچر کپسولی لمسی و تراز با layoutId غیرمسدودکننده */}
          <div className="relative grid grid-cols-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 mb-5 gap-1">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`relative z-10 min-h-[48px] px-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation select-none ${
                isLogin
                  ? 'text-indigo-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {isLogin && (
                <motion.span
                  layoutId="authTabPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="pointer-events-none absolute inset-0 rounded-xl bg-white dark:bg-indigo-600 shadow-sm border border-slate-200/70 dark:border-indigo-500 -z-10"
                />
              )}
              <LogIn className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">ورود به حساب</span>
            </button>

            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`relative z-10 min-h-[48px] px-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation select-none ${
                !isLogin
                  ? 'text-indigo-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {!isLogin && (
                <motion.span
                  layoutId="authTabPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="pointer-events-none absolute inset-0 rounded-xl bg-white dark:bg-indigo-600 shadow-sm border border-slate-200/70 dark:border-indigo-500 -z-10"
                />
              )}
              <UserPlus className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">ساخت حساب جدید</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <AnimatePresence initial={false}>
              {!isLogin && (
                <motion.div
                  key="register-extra"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4 overflow-hidden"
                >
                  {/* نام و نام خانوادگی */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        نام
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          name="first_name"
                          value={form.first_name}
                          onChange={handleChange}
                          placeholder="مثلاً: علی"
                          className={`${inputClass(errors.first_name)} pr-10 pl-3.5`}
                        />
                      </div>
                      {errors.first_name && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                          {errors.first_name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        نام خانوادگی
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          name="last_name"
                          value={form.last_name}
                          onChange={handleChange}
                          placeholder="مثلاً: رضایی"
                          className={`${inputClass(errors.last_name)} pr-10 pl-3.5`}
                        />
                      </div>
                      {errors.last_name && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                          {errors.last_name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* نام خوابگاه + شماره اتاق */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        نام خوابگاه
                      </label>
                      <div className="relative">
                        <Building2 className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          name="dormitory_name"
                          value={form.dormitory_name}
                          onChange={handleChange}
                          placeholder="مثلاً: خوابگاه شهید بهشتی"
                          className={`${inputClass(errors.dormitory_name)} pr-10 pl-3.5`}
                        />
                      </div>
                      {errors.dormitory_name && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                          {errors.dormitory_name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        شماره اتاق
                      </label>
                      <div className="relative">
                        <DoorClosed className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          dir="ltr"
                          inputMode="numeric"
                          name="room_number"
                          value={form.room_number}
                          onChange={handleRoomChange}
                          placeholder="204"
                          className={`${inputClass(errors.room_number)} pr-10 pl-3 text-left tabular-nums`}
                        />
                      </div>
                      {errors.room_number && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                          {errors.room_number}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* انتخاب سریع خوابگاه‌های رایج */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DORM_PRESETS.map((dorm) => {
                      const active = form.dormitory_name === dorm;
                      return (
                        <button
                          key={dorm}
                          type="button"
                          onClick={() => handleSelectDormPreset(dorm)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer touch-manipulation select-none ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                          }`}
                        >
                          {dorm}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* شماره موبایل (نرمال‌سازی خودکار اعداد فارسی/عربی + بدون زوم موبایل) */}
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                شماره موبایل
              </label>
              <div className="relative">
                <Phone className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  name="phone_number"
                  value={form.phone_number}
                  onChange={handlePhoneChange}
                  placeholder="09123456789"
                  autoComplete="tel"
                  className={`${inputClass(errors.phone_number)} pr-10 pl-4 text-left tabular-nums`}
                />
              </div>
              {errors.phone_number && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                  {errors.phone_number}
                </p>
              )}
            </div>

            {/* رمز عبور */}
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                رمز عبور
              </label>
              <div className="relative">
                <Lock className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  className={`${inputClass(errors.password)} pr-10 pl-12 text-left`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer touch-manipulation select-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 shrink-0" />
                  ) : (
                    <Eye className="w-4 h-4 shrink-0" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                  {errors.password}
                </p>
              )}

              {/* نوار رنگی سنجش قدرت رمز در ثبت‌نام */}
              {!isLogin && form.password && (
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500 dark:text-slate-400">قدرت رمز عبور:</span>
                    <span className={passwordStrength.textClass}>{passwordStrength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-1.5 rounded-full transition-colors ${
                          passwordStrength.score >= lvl
                            ? passwordStrength.barClass
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        passwordStrength.hasMinLength ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      حداقل ۸ کاراکتر
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        passwordStrength.hasLetterAndDigit ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      ترکیب حروف و عدد
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* تکرار رمز عبور (فقط در ثبت‌نام) */}
            {!isLogin && (
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  تکرار رمز عبور
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none shrink-0 w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    name="password_confirm"
                    value={form.password_confirm}
                    onChange={handleChange}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className={`${inputClass(errors.password_confirm)} pr-10 pl-4 text-left`}
                  />
                </div>
                {errors.password_confirm && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1">
                    {errors.password_confirm}
                  </p>
                )}
              </div>
            )}

            {/* باکس خطای شفاف داخل فرم دقیقاً بالای دکمه ورود (همیشه دیده می‌شود روی گوشی) */}
            <AnimatePresence>
              {formError && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-300/80 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-bold flex items-start gap-2.5 leading-relaxed"
                >
                  <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  <span>{formError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* دکمه اصلی ارسال گرادینت پرانرژی و کاملاً لمسی */}
            <button
              type="submit"
              disabled={loading}
              className="btn-brand relative z-10 w-full min-h-[48px] h-12 rounded-xl text-base font-extrabold mt-2 gap-2 touch-manipulation select-none"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  <span>{isLogin ? 'در حال ورود...' : 'در حال ساخت حساب...'}</span>
                </>
              ) : (
                <>
                  <span>{isLogin ? 'ورود به DormMarket' : 'تکمیل ثبت‌نام و ورود'}</span>
                  <ArrowLeft className="w-4.5 h-4.5 shrink-0" />
                </>
              )}
            </button>

            <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold text-center">
              <PackageCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>حفظ حریم خصوصی شماره تماس و پرداخت ۱۰۰٪ امانی زرین‌پال</span>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
