import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Building2,
  DoorClosed,
  Phone,
  Lock,
  ShoppingBag,
  Store,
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
  ArrowRight,
  Loader2,
  AlertCircle,
  KeyRound,
  Code2,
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
  { label: 'کوی دانشگاه', value: 'خوابگاه کوی دانشگاه' },
  { label: 'شهید بهشتی', value: 'خوابگاه شهید بهشتی' },
  { label: 'بهار', value: 'خوابگاه بهار' },
  { label: 'فاطمیه', value: 'خوابگاه فاطمیه' },
  { label: 'مرکزی', value: 'خوابگاه مرکزی' },
];

const ESCROW_FLOW_PILLS = [
  {
    step: '۱',
    title: 'انتخاب یا ساخت باکس',
    sub: 'مقایسه قیمت عمده و عضویت هم‌خوابگاهی‌ها',
    icon: ShoppingBag,
  },
  {
    step: '۲',
    title: 'قفل امانی وجه در کیف پول',
    sub: 'مبلغ تا زمان تایید تحویل محفوظ می‌ماند',
    icon: Lock,
  },
  {
    step: '۳',
    title: 'تحویل با کد ۶ رقمی و تسویه آنی',
    sub: 'تایید حضوری امن و آزادسازی خودکار وجه',
    icon: ShieldCheck,
  },
];

const COMMON_WEAK_WORDS = [
  'password',
  'pass',
  'admin',
  'dorm',
  'dormmarket',
  'test',
  'user',
  'student',
  'welcome',
  'letmein',
  'iloveyou',
  'qwerty',
  'asdf',
  'zxcv',
  'qazwsx',
  'semnan',
  'iran',
];

const SEQUENTIAL_CHAR_CHAINS = [
  '0123456789',
  '9876543210',
  'abcdefghijklmnopqrstuvwxyz',
  'zyxwvutsrqponmlkjihgfedcba',
  'qwertyuiop',
  'poiuytrewq',
  'asdfghjkl',
  'lkjhgfdsa',
  'zxcvbnm',
  'mnbvcxz',
];

function hasSequentialPattern(lowerPwd) {
  for (const chain of SEQUENTIAL_CHAR_CHAINS) {
    for (let i = 0; i <= chain.length - 4; i += 1) {
      const seq = chain.slice(i, i + 4);
      if (lowerPwd.includes(seq)) {
        return seq;
      }
    }
  }
  return '';
}

function findPersonalSimilarity(lowerPwd, userInfo = {}) {
  const candidates = [];
  const fn = String(userInfo.first_name || '').trim().toLowerCase();
  const ln = String(userInfo.last_name || '').trim().toLowerCase();
  const phone = normalizeDigits(userInfo.phone_number || '');

  if (fn.length >= 3) candidates.push(fn);
  if (ln.length >= 3) candidates.push(ln);
  if (phone.length >= 6) {
    candidates.push(phone);
    candidates.push(phone.slice(-6));
    if (phone.startsWith('0')) candidates.push(phone.slice(1));
  }

  return candidates.some((token) => token.length >= 3 && lowerPwd.includes(token));
}

const evaluatePasswordStrength = (password = '', userInfo = {}) => {
  if (!password) {
    return {
      score: 0,
      percent: 0,
      label: '',
      warning: '',
      textClass: 'text-slate-400',
      barClass: 'bg-slate-200 dark:bg-slate-700',
      hasMinLength: false,
      noWeakPattern: false,
      hasVariety: false,
      categoryCount: 0,
    };
  }

  const lower = password.toLowerCase();
  const hasMinLength = password.length >= 8;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^a-zA-Z0-9\s]/.test(password);
  const categoryCount = [hasLower, hasUpper, hasDigit, hasSpecial].filter(Boolean).length;
  const hasVariety = categoryCount >= 3 || (password.length >= 12 && categoryCount >= 2);

  let warning = '';
  if (/^\d+$/.test(password)) {
    warning = 'رمز عبور نمی‌تواند تماماً عدد باشد؛ از حروف و علائم نیز استفاده کنید.';
  } else if (/(.)\1{3,}/.test(password)) {
    warning = 'از تکرار پشت‌سرهم یک کاراکتر (مانند 1111 یا aaaa) استفاده نکنید.';
  } else if (hasSequentialPattern(lower)) {
    warning = 'از اعداد یا حروف پشت‌سرهم و الگوهای رایج مانند 123456 یا qwerty استفاده نکنید.';
  } else if (COMMON_WEAK_WORDS.some((w) => lower.includes(w))) {
    warning = 'این رمز شامل کلمات بسیار رایج (مانند password، test یا admin) است؛ ترکیب منحصربه‌فردی انتخاب کنید.';
  } else if (findPersonalSimilarity(lower, userInfo)) {
    warning = 'رمز عبور نباید شامل نام، نام خانوادگی یا شماره موبایل شما باشد.';
  }

  const noWeakPattern = !warning;

  let score = 1;
  let label = 'ضعیف';
  if (!hasMinLength) {
    score = 1;
    label = warning ? 'ضعیف و رایج' : 'کوتاه و ضعیف';
  } else if (!noWeakPattern) {
    score = 1;
    label = 'ضعیف و رایج';
  } else if (hasVariety) {
    score = 3;
    label = 'قوی و ایمن';
  } else {
    score = 2;
    label = 'متوسط';
  }

  const styles = {
    1: {
      percent: 33,
      textClass: 'text-rose-600 dark:text-rose-400',
      barClass: 'bg-rose-500',
    },
    2: {
      percent: 66,
      textClass: 'text-amber-600 dark:text-amber-400',
      barClass: 'bg-amber-500',
    },
    3: {
      percent: 100,
      textClass: 'text-emerald-600 dark:text-emerald-400',
      barClass: 'bg-emerald-500',
    },
  };

  return {
    score,
    label,
    warning,
    ...styles[score],
    hasMinLength,
    noWeakPattern,
    hasVariety,
    categoryCount,
  };
};

export default function AuthPage({ darkMode, setDarkMode, onBackToExplore, onAuthSuccess }) {
  const { login, register, logout } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [studentDemoLoading, setStudentDemoLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [dormJustSelected, setDormJustSelected] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [activeShowcaseStep, setActiveShowcaseStep] = useState(0);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    dormitory_name: '',
    room_number: '',
    phone_number: '',
    password: '',
    password_confirm: '',
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveShowcaseStep((prev) => (prev + 1) % ESCROW_FLOW_PILLS.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [activeShowcaseStep]);

  const passwordStrength = useMemo(
    () =>
      evaluatePasswordStrength(form.password, {
        first_name: form.first_name,
        last_name: form.last_name,
        phone_number: form.phone_number,
      }),
    [form.password, form.first_name, form.last_name, form.phone_number]
  );

  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setErrors({});
    setFormError('');
    setForm({
      first_name: '',
      last_name: '',
      dormitory_name: '',
      room_number: '',
      phone_number: '',
      password: '',
      password_confirm: '',
    });
  };

  const handleFieldChange = (fieldName, value) => {
    setForm((prev) => ({ ...prev, [fieldName]: value }));
    if (formError) setFormError('');

    if (fieldName === 'first_name' || fieldName === 'last_name' || fieldName === 'dormitory_name') {
      const labelMap = {
        first_name: 'نام',
        last_name: 'نام خانوادگی',
        dormitory_name: 'نام خوابگاه',
      };
      const liveErr = value
        ? validateLettersOnlyField(value, { fieldLabel: labelMap[fieldName], required: false, minLength: 1 })
        : '';
      setErrors((prev) => ({ ...prev, [fieldName]: liveErr || null }));
      return;
    }

    if (errors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: null }));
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

  useEffect(() => {
    if (!dormJustSelected) return undefined;
    const t = setTimeout(() => setDormJustSelected(false), 380);
    return () => clearTimeout(t);
  }, [dormJustSelected]);

  const handleSelectDormPreset = (dormName) => {
    setForm((prev) => ({ ...prev, dormitory_name: dormName }));
    setDormJustSelected(true);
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
      } else if (form.password && passwordStrength.warning) {
        newErrors.password = passwordStrength.warning;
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
      setFormError('');
      toast.error(firstErr, { id: 'auth-form-error' });
      return;
    }

    setLoading(true);
    setErrors({});
    setFormError('');

    try {
      if (isLogin) {
        await login(normalizedPhone, form.password);
        toast.success('با موفقیت وارد شدید.');
        onAuthSuccess?.();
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
        toast.success('ثبت‌نام با موفقیت انجام شد.');
        onAuthSuccess?.();
      }
    } catch (err) {
      const { fieldErrors, message } = extractDrfErrors(
        err,
        isLogin ? 'شماره موبایل یا رمز عبور اشتباه است.' : 'خطا در ثبت‌نام. لطفاً اطلاعات را بررسی کنید.'
      );
      const hasFieldErrors = Object.keys(fieldErrors).length > 0;
      if (hasFieldErrors) {
        setErrors(fieldErrors);
        setFormError('');
      } else {
        setFormError(message);
      }
      toast.error(message, { id: 'auth-form-error' });
    } finally {
      setLoading(false);
    }
  };

  const handleStudentDemoLogin = async () => {
    if (loading || studentDemoLoading) return;
    setStudentDemoLoading(true);
    setFormError('');
    setErrors({});
    try {
      const loggedInUser = await login('09121111111', 'Demo1234');
      if (loggedInUser?.is_staff || loggedInUser?.is_superuser) {
        logout?.();
        throw new Error('ورود آزمایشی برای حساب‌های مدیریتی مجاز نیست.');
      }
      toast.success('ورود با حساب دانشجوی آزمایشی انجام شد.');
      onAuthSuccess?.('explore');
    } catch (err) {
      const { message } = extractDrfErrors(err, 'ورود با حساب دانشجوی آزمایشی ناموفق بود.');
      setFormError(message);
      toast.error(message);
    } finally {
      setStudentDemoLoading(false);
    }
  };

  const inputClass = (hasError) =>
    `w-full max-w-full min-w-0 box-border h-12 rounded-2xl border text-sm font-medium tracking-normal outline-none transition-all duration-200 motion-reduce:transition-none placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-100 ${
      hasError
        ? 'border-rose-400 dark:border-rose-500/80 bg-rose-50/70 dark:bg-rose-950/25 focus:bg-white dark:focus:bg-slate-900 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/15'
        : 'bg-slate-50/80 dark:bg-slate-800/60 border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 focus:bg-white dark:focus:bg-slate-900/90 focus:border-violet-500 dark:focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15 dark:focus:ring-violet-400/20'
    }`;

  const iconClass = (hasError) =>
    `pointer-events-none shrink-0 w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200 motion-reduce:transition-none ${
      hasError
        ? 'text-rose-500 dark:text-rose-400'
        : 'text-slate-400 dark:text-slate-500 group-focus-within:text-violet-600 dark:group-focus-within:text-violet-400'
    }`;

  return (
    <div className="w-full max-w-full min-w-0 box-border min-h-screen flex flex-col items-center justify-center p-3 sm:p-6 gap-3 relative overflow-x-hidden bg-transparent font-sans tracking-normal">
      {/* کارت مرکزی دو‌ستونه مرتب با خط گرادیانی ظریف در لبه بالا */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-5xl min-w-0 box-border grid lg:grid-cols-12 rounded-3xl bg-white dark:bg-[#10182B] border border-slate-200/80 dark:border-slate-700/60 shadow-xl shadow-slate-900/[0.06] dark:shadow-slate-950/50 overflow-hidden"
      >
        {/* لمس رنگی بسیار ظریف ۲ پیکسلی در لبه بالای کارت */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[2px] z-30 bg-gradient-to-l from-violet-500 via-indigo-500 to-fuchsia-500 opacity-90"
        />
        {/* بنر هدر موبایل (< lg) — ضدبریدگی در عرض ۳۶۰px تا ۴۳۰px */}
        <div className="lg:hidden relative w-full max-w-full min-w-0 box-border p-4 md:p-6 text-white ui-hero-banner space-y-2.5 md:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-white shrink-0" />
              </div>
              <div className="shrink-0">
                <p
                  dir="ltr"
                  className="text-sm sm:text-base font-bold leading-tight text-white whitespace-nowrap shrink-0"
                >
                  DormMarket
                </p>
                <p className="hidden sm:block text-xs text-white/90 font-medium whitespace-nowrap">
                  خرید گروهی خوابگاه
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onBackToExplore && (
                <button
                  type="button"
                  onClick={onBackToExplore}
                  className="h-8.5 px-2.5 sm:px-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Store className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">ویترین</span>
                  <span className="hidden sm:inline">بازگشت به ویترین</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
              {typeof setDarkMode === 'function' && (
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  title={darkMode ? 'حالت روشن' : 'حالت تاریک'}
                  aria-label="تغییر تم نمایش"
                  className="w-8.5 h-8.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {darkMode ? (
                    <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Moon className="w-4 h-4 text-white shrink-0" />
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3 min-w-0">
            <h1 className="text-sm sm:text-base md:text-xl font-bold leading-snug text-white">
              خرید عمده خوابگاهی با پرداخت امانی
            </h1>

            <div className="hidden md:flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 border border-white/15 p-3">
              <div className="flex items-center gap-2 min-w-0">
                <ZarinpalLogo className="w-7 h-7 rounded-lg shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>پرداخت امانی زرین‌پال</span>
                  </p>
                  <p className="text-xs text-white/90">
                    بازگشت خودکار وجه در انقضای باکس
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-300/35 text-emerald-100 text-xs font-semibold tabular-nums shrink-0">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                صرفه‌جویی گروهی
              </span>
            </div>
          </div>
        </div>

        {/* ستون معرفی دسکتاپ با نمایشگر متحرک ۳ مرحله امانی */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-7 text-white ui-hero-banner overflow-hidden">
          {/* هاله‌های نوری ملایم و شناور */}
          <div
            aria-hidden="true"
            className="animate-float-slow pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full bg-white/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="animate-float-delayed pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-300/15 blur-2xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5 text-white shrink-0" />
              </div>
              <div className="min-w-0">
                <p dir="ltr" className="text-lg font-bold leading-tight text-white whitespace-nowrap">
                  DormMarket
                </p>
                <p className="text-xs text-white/90 font-medium mt-0.5 truncate">خرید گروهی خوابگاه</p>
              </div>
            </div>

            {typeof setDarkMode === 'function' && (
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                title={darkMode ? 'حالت روشن' : 'حالت تاریک'}
                aria-label="تغییر تم نمایش"
                className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-white shrink-0" />
                )}
                <span>{darkMode ? 'روشن' : 'تاریک'}</span>
              </button>
            )}
          </div>

          <div className="relative z-10 space-y-4 my-5">
            <div className="space-y-1.5">
              <h1 className="text-xl xl:text-2xl font-bold leading-snug text-white">
                خرید عمده گروهی خوابگاه با پرداخت امانی
              </h1>
              <p className="text-[13px] text-white/90 leading-relaxed">
                هر مرحله خرید با قفل امانی و کد تحویل ۶ رقمی محافظت می‌شود.
              </p>
            </div>

            {/* نمایشگر متحرک ۳ مرحله چرخه امانی (کلیک‌پذیر + چرخش خودکار هر ۳.۵ ثانیه) */}
            <div className="space-y-2.5">
              {ESCROW_FLOW_PILLS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeShowcaseStep === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveShowcaseStep(idx)}
                    className={`w-full text-right rounded-2xl p-3.5 border transition-all duration-300 cursor-pointer relative overflow-hidden ${
                      isActive
                        ? 'bg-white/20 border-white/45 shadow-lg shadow-slate-950/15 scale-[1.01]'
                        : 'bg-white/10 border-white/15 hover:bg-white/15 opacity-90'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-white text-[var(--brand-primary-hex)] shadow-sm'
                            : 'bg-white/15 text-white border border-white/20'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white leading-tight flex items-center gap-1.5">
                          <span className="text-xs text-white/90 tabular-nums">{item.step}.</span>
                          <span className="truncate">{item.title}</span>
                        </p>
                        <p className="text-xs text-white/90 mt-0.5 truncate">{item.sub}</p>
                      </div>
                    </div>

                    {isActive && (
                      <div className="h-0.5 w-full bg-white/20 rounded-full mt-2.5 overflow-hidden">
                        <div
                          key={`showcase-bar-${activeShowcaseStep}`}
                          className="h-full bg-white rounded-full animate-escrow-progress"
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* کارت شیشه‌ای نشانگر امنیت زنده */}
            <div className="rounded-xl bg-white/15 backdrop-blur-md border border-white/20 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-2 text-white min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">کد تحویل ۶ رقمی اختصاصی</span>
              </span>
              <span className="text-emerald-100 whitespace-nowrap shrink-0">
                ضمانت بازگشت وجه
              </span>
            </div>
          </div>

          <div className="relative z-10 pt-3.5 border-t border-white/20 space-y-2.5">
            <p className="text-xs font-semibold text-white/90 text-center">
              مقایسه خودکار قیمت با فروشگاه‌های معتبر
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {STORE_BRAND_LIST.map((store) => (
                <span
                  key={store.id}
                  className="h-10 inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-white/12 hover:bg-white/18 border border-white/20 text-xs font-semibold text-white transition-colors"
                >
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  <span className="truncate">{store.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ستون فرم ورود و ثبت‌نام */}
        <div className="relative lg:col-span-7 w-full max-w-full min-w-0 box-border p-4 sm:p-6 lg:p-8 flex flex-col justify-center overflow-hidden">
          {/* هاله نوری بسیار کم‌رنگ و غیرشلوغ در گوشه فرم */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-violet-500/[0.06] dark:bg-violet-500/[0.11] blur-3xl"
          />

          <div className="relative z-10 mb-4 sm:mb-5 flex items-start justify-between gap-3 min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <div
                aria-hidden="true"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25 dark:shadow-violet-900/45 flex items-center justify-center shrink-0 transition-transform duration-300 motion-reduce:transition-none"
              >
                {isLogin ? (
                  <LogIn className="w-5 h-5 shrink-0" />
                ) : (
                  <UserPlus className="w-5 h-5 shrink-0" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white tracking-normal leading-snug">
                  {isLogin ? 'ورود به حساب کاربری' : 'ساخت حساب دانشجویی'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {isLogin
                    ? 'شماره موبایل و رمز عبور خود را وارد کنید.'
                    : 'مشخصات دانشجویی خود را برای ایجاد حساب وارد کنید.'}
                </p>
              </div>
            </div>

            {onBackToExplore && (
              <button
                type="button"
                onClick={onBackToExplore}
                className="hidden lg:inline-flex items-center gap-2 h-9.5 px-3.5 rounded-xl bg-violet-50/90 hover:bg-violet-100 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 text-violet-700 dark:text-violet-200 border border-violet-200/80 dark:border-violet-500/35 shadow-sm hover:shadow text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 motion-reduce:transition-none hover:-translate-y-0.5 cursor-pointer group"
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span>بازگشت به ویترین</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5" />
              </button>
            )}
          </div>

          {/* Segmented Control انیمیشنی با پس‌زمینه لغزان روان (Sliding Pill Indicator) */}
          <div
            role="tablist"
            aria-label="انتخاب نوع عملیات حساب کاربری"
            className="relative z-10 w-full max-w-full min-w-0 box-border grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700/80 mb-4 sm:mb-5"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1.5 bottom-1.5 right-1.5 w-[calc(50%-9px)] rounded-xl bg-white dark:bg-gradient-to-l dark:from-violet-600 dark:to-indigo-600 shadow-sm shadow-violet-500/15 dark:shadow-violet-950/40 border border-violet-200/75 dark:border-violet-400/30 transition-all duration-300 ease-out motion-reduce:transition-none ${
                isLogin ? 'translate-x-0' : '-translate-x-[calc(100%+6px)]'
              }`}
            />

            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => switchMode(true)}
              className={`relative z-10 w-full min-w-0 min-h-[44px] px-2 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-normal flex items-center justify-center gap-1.5 transition-colors duration-200 motion-reduce:transition-none cursor-pointer touch-manipulation select-none ${
                isLogin
                  ? 'text-violet-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">ورود به حساب</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => switchMode(false)}
              className={`relative z-10 w-full min-w-0 min-h-[44px] px-2 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-normal flex items-center justify-center gap-1.5 transition-colors duration-200 motion-reduce:transition-none cursor-pointer touch-manipulation select-none ${
                !isLogin
                  ? 'text-violet-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">ساخت حساب جدید</span>
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            autoComplete="off"
            className="relative z-10 w-full max-w-full min-w-0 box-border"
            noValidate
          >
            <div
              key={isLogin ? 'auth-login-panel' : 'auth-register-panel'}
              className="auth-panel-enter w-full max-w-full min-w-0 space-y-3.5"
            >
              {!isLogin && (
                <div className="w-full max-w-full min-w-0 space-y-3">
                  {/* ردیف ۱: نام و نام خانوادگی */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="min-w-0">
                      <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                        نام
                      </label>
                      <div className="relative w-full min-w-0 group">
                        <User className={iconClass(errors.first_name)} />
                        <input
                          name="dm_reg_first_name"
                          autoComplete="off"
                          value={form.first_name}
                          onChange={(e) => handleFieldChange('first_name', e.target.value)}
                          placeholder="مثلاً: علی"
                          className={`${inputClass(errors.first_name)} pr-10.5 pl-3.5`}
                        />
                      </div>
                      {errors.first_name && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                          {errors.first_name}
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                        نام خانوادگی
                      </label>
                      <div className="relative w-full min-w-0 group">
                        <User className={iconClass(errors.last_name)} />
                        <input
                          name="dm_reg_last_name"
                          autoComplete="off"
                          value={form.last_name}
                          onChange={(e) => handleFieldChange('last_name', e.target.value)}
                          placeholder="مثلاً: رضایی"
                          className={`${inputClass(errors.last_name)} pr-10.5 pl-3.5`}
                        />
                      </div>
                      {errors.last_name && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                          {errors.last_name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ردیف ۲: نام خوابگاه (۲ ستون) + شماره اتاق (۱ ستون) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-start">
                    <div className="sm:col-span-2 min-w-0">
                      <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                        نام خوابگاه
                      </label>
                      <div className="relative w-full min-w-0 group">
                        <Building2 className={iconClass(errors.dormitory_name)} />
                        <input
                          name="dm_reg_dormitory"
                          autoComplete="off"
                          value={form.dormitory_name}
                          onChange={(e) => handleFieldChange('dormitory_name', e.target.value)}
                          placeholder="مثلاً: خوابگاه شهید بهشتی"
                          className={`${inputClass(errors.dormitory_name)} ${
                            dormJustSelected ? 'auth-dorm-pulse border-violet-500 bg-white dark:bg-slate-900' : ''
                          } pr-10.5 pl-3.5`}
                        />
                      </div>
                      {errors.dormitory_name && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                          {errors.dormitory_name}
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                        شماره اتاق
                      </label>
                      <div className="relative w-full min-w-0 group">
                        <DoorClosed className={iconClass(errors.room_number)} />
                        <input
                          type="text"
                          dir="ltr"
                          inputMode="numeric"
                          name="dm_reg_room"
                          autoComplete="off"
                          value={form.room_number}
                          onChange={handleRoomChange}
                          placeholder="204"
                          className={`${inputClass(errors.room_number)} pr-10.5 pl-3.5 text-left tabular-nums`}
                        />
                      </div>
                      {errors.room_number && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                          {errors.room_number}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* چیپ‌های انتخاب سریع خوابگاه */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DORM_PRESETS.map((dorm) => {
                      const active = form.dormitory_name === dorm.value;
                      return (
                        <button
                          key={dorm.value}
                          type="button"
                          onClick={() => handleSelectDormPreset(dorm.value)}
                          className={`min-h-[30px] px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-semibold border inline-flex items-center gap-1.5 transition-all duration-200 motion-reduce:transition-none active:scale-[0.97] cursor-pointer touch-manipulation select-none ${
                            active
                              ? 'bg-gradient-to-l from-violet-600 to-indigo-600 text-white border-transparent shadow-sm shadow-violet-500/25'
                              : 'bg-violet-50/55 dark:bg-slate-800/75 text-slate-700 dark:text-slate-300 border-violet-200/75 dark:border-slate-700 hover:border-violet-400 dark:hover:border-violet-500/70 hover:bg-violet-50 dark:hover:bg-violet-950/35 hover:text-violet-700 dark:hover:text-violet-200'
                          }`}
                        >
                          <Building2
                            className={`w-3 h-3 shrink-0 ${
                              active ? 'text-white/95' : 'text-violet-500 dark:text-violet-400'
                            }`}
                          />
                          <span>{dorm.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ردیف ۳: شماره موبایل (تمام‌عرض، ضد Autofill + نرمال‌سازی اعداد فارسی/عربی) */}
              <div className="w-full max-w-full min-w-0">
                <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  شماره موبایل
                </label>
                <div className="relative w-full max-w-full min-w-0 group">
                  <Phone className={iconClass(errors.phone_number)} />
                  <input
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    name="dm_auth_mobile_input"
                    value={form.phone_number}
                    onChange={handlePhoneChange}
                    placeholder="09123456789"
                    autoComplete="off"
                    className={`${inputClass(errors.phone_number)} pr-10.5 pl-3.5 text-left tabular-nums`}
                  />
                </div>
                {errors.phone_number && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                    {errors.phone_number}
                  </p>
                )}
              </div>

              {/* ردیف ۴: رمز عبور (و در ثبت‌نام کنار تکرار رمز عبور + نوارک زنده قدرت رمز) */}
              <div
                className={
                  isLogin
                    ? 'w-full max-w-full min-w-0'
                    : 'grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start w-full max-w-full min-w-0'
                }
              >
                <div className="order-1 w-full max-w-full min-w-0">
                  <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    رمز عبور
                  </label>
                  <div className="relative w-full max-w-full min-w-0 group">
                    <Lock className={iconClass(errors.password)} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      name="dm_auth_secret_input"
                      value={form.password}
                      onChange={(e) => handleFieldChange('password', e.target.value)}
                      placeholder="••••••••"
                      autoComplete={isLogin ? 'off' : 'new-password'}
                      className={`${inputClass(errors.password)} pr-10.5 pl-11 text-left`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 rounded-xl text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors duration-200 motion-reduce:transition-none cursor-pointer touch-manipulation select-none"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 shrink-0" />
                      ) : (
                        <Eye className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* تکرار رمز عبور (در دسکتاپ کنار رمز عبور، در موبایل زیر آن) */}
                {!isLogin && (
                  <div className="order-3 sm:order-2 w-full max-w-full min-w-0">
                    <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      تکرار رمز عبور
                    </label>
                    <div className="relative w-full max-w-full min-w-0 group">
                      <Lock className={iconClass(errors.password_confirm)} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        dir="ltr"
                        name="dm_auth_secret_confirm_input"
                        value={form.password_confirm}
                        onChange={(e) => handleFieldChange('password_confirm', e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className={`${inputClass(errors.password_confirm)} pr-10.5 pl-3.5 text-left`}
                      />
                    </div>
                    {errors.password_confirm && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                        {errors.password_confirm}
                      </p>
                    )}
                  </div>
                )}

                {/* نوارک رنگی زنده و دقیق سنجش قدرت رمز عبور در ثبت‌نام */}
                {!isLogin && form.password && (
                  <div className="order-2 sm:order-3 sm:col-span-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/55 border border-slate-200/75 dark:border-slate-700/70 px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">قدرت رمز عبور:</span>
                      <span className={`font-semibold ${passwordStrength.textClass}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((lvl) => (
                        <div
                          key={lvl}
                          className="h-1.5 rounded-full bg-slate-200/90 dark:bg-slate-700/80 overflow-hidden"
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ease-out motion-reduce:transition-none ${
                              passwordStrength.score >= lvl ? `${passwordStrength.barClass} w-full` : 'w-0'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                    {passwordStrength.warning && (
                      <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-start gap-1.5 leading-relaxed">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{passwordStrength.warning}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span
                        className={`inline-flex items-center gap-1 transition-colors duration-200 motion-reduce:transition-none ${
                          passwordStrength.hasMinLength ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        حداقل ۸ کاراکتر
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 transition-colors duration-200 motion-reduce:transition-none ${
                          passwordStrength.noWeakPattern ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        بدون توالی و الگوهای رایج
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 transition-colors duration-200 motion-reduce:transition-none ${
                          passwordStrength.hasVariety ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        تنوع حروف بزرگ/کوچک، عدد یا علامت خاص (@#$!)
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* باکس خطای شفاف داخل فرم دقیقاً بالای دکمه ورود (همیشه دیده می‌شود روی گوشی) */}
              <AnimatePresence>
                {formError && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    role="alert"
                    className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-300/80 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-semibold flex items-start gap-2.5 leading-relaxed"
                  >
                    <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{formError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* دکمه اصلی ارسال با گرادیان زنده بنفش-نیلی، درخشش ملایم Hover و واکنش کلیک */}
              <button
                type="submit"
                disabled={loading}
                className="btn-shimmer-hover relative z-10 w-full min-h-[48px] h-12 rounded-2xl bg-gradient-to-l from-violet-600 via-indigo-600 to-indigo-600 hover:from-violet-500 hover:via-indigo-500 hover:to-violet-600 text-white text-sm sm:text-base font-semibold tracking-normal shadow-lg shadow-violet-600/25 hover:shadow-xl hover:shadow-violet-600/35 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0 transition-all duration-200 motion-reduce:transition-none inline-flex items-center justify-center gap-2 mt-1 cursor-pointer touch-manipulation select-none"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                    <span>{isLogin ? 'در حال ورود...' : 'در حال ساخت حساب...'}</span>
                  </>
                ) : isLogin ? (
                  <>
                    <span className="inline-flex items-center gap-2">
                      <span>ورود به</span>
                      <span dir="ltr" className="font-semibold tracking-normal">DormMarket</span>
                    </span>
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  </>
                ) : (
                  <>
                    <span>ساخت حساب دانشجویی</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>

              {/* کارت پاستلی ورود آزمایشی دانشجو + نوار امنیتی خوانا برای مدیران */}
              {isLogin && (
                <div className="mt-3 w-full max-w-full min-w-0 box-border rounded-2xl bg-gradient-to-br from-violet-50/80 via-indigo-50/55 to-slate-50/85 dark:from-violet-950/30 dark:via-indigo-950/25 dark:to-slate-900/70 border border-violet-200/70 dark:border-violet-500/25 p-3 sm:p-3.5 space-y-2.5">
                  <button
                    type="button"
                    disabled={loading || studentDemoLoading}
                    onClick={handleStudentDemoLogin}
                    className="group w-full min-w-0 p-2.5 rounded-xl bg-white/95 dark:bg-slate-800/90 hover:bg-violet-50/80 dark:hover:bg-violet-950/40 border border-violet-200/65 dark:border-violet-500/25 hover:border-violet-400/75 dark:hover:border-violet-400/50 flex items-center justify-between gap-2.5 text-right shadow-2xs hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 motion-reduce:transition-none cursor-pointer disabled:opacity-55"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/15 to-indigo-500/20 dark:from-violet-500/25 dark:to-indigo-500/25 border border-violet-300/45 dark:border-violet-400/30 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0 transition-transform duration-200 motion-reduce:transition-none group-hover:scale-105">
                        {studentDemoLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <User className="w-4 h-4 shrink-0" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                          ورود سریع با حساب دانشجوی آزمایشی
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          جهت مشاهده سریع ویترین و خرید گروهی
                        </p>
                      </div>
                    </div>
                    <ArrowLeft className="w-4 h-4 text-violet-500/80 dark:text-violet-400 group-hover:text-violet-700 dark:group-hover:text-violet-200 group-hover:-translate-x-0.5 transition-all duration-200 motion-reduce:transition-none shrink-0" />
                  </button>

                  <div className="rounded-xl bg-indigo-50/85 dark:bg-indigo-950/40 border border-indigo-200/75 dark:border-indigo-500/30 px-3 py-2.5 flex items-start sm:items-center gap-2 text-xs font-medium text-indigo-950/90 dark:text-indigo-100 leading-relaxed text-right">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5 sm:mt-0" />
                    <span>ورود مدیران سامانه فقط با شماره و رمز عبور اختصاصی از فرم بالا انجام می‌شود</span>
                  </div>
                </div>
              )}

              {/* نوار اعتماد پایینی با ۳ بج هم‌تراز */}
              <div className="pt-1.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/85 dark:bg-emerald-950/35 border border-emerald-200/75 dark:border-emerald-800/55 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>پرداخت امانی زرین‌پال</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>حفظ حریم خصوصی شماره تماس</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50/85 dark:bg-violet-950/40 border border-violet-200/75 dark:border-violet-800/55 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>تحویل با کد ۶ رقمی</span>
                </span>
              </div>
            </div>
          </form>
        </div>
      </motion.div>

      {/* امضای ظریف توسعه‌دهنده در پایین صفحه ورود */}
      <p className="relative z-10 inline-flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 text-center">
        <Code2 className="w-3.5 h-3.5 text-[var(--brand-primary-hex)] opacity-85 shrink-0" />
        <span>طراحی و توسعه داده شده توسط مهندس حسین جوادی مفرد</span>
      </p>
    </div>
  );
}
