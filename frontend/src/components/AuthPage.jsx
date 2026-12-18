import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Building2,
  DoorClosed,
  Phone,
  Lock,
  ShoppingBag,
  Sparkles,
  LogIn,
  UserPlus,
  ShieldCheck,
  TrendingDown,
  MessageCircle,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Check,
  ArrowLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  parseNumericInput,
  normalizeStrictDigits,
  isPureDigitsInput,
  validateLettersOnlyField,
  extractDrfErrors,
  STORE_BRAND_LIST,
} from '../utils/helpers';
import { StoreLogo, ZarinpalLogo } from './BrandLogos';

const DORM_PRESETS = [
  'خوابگاه کوی دانشگاه',
  'خوابگاه شهید بهشتی',
  'خوابگاه بهار',
  'خوابگاه فاطمیه',
  'خوابگاه مرکزی',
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
  const hasStrongExtra = password.length >= 10 && (/[A-Z]/.test(password) || /[^a-zA-Z0-9\u0600-\u06FF]/.test(password));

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

  return {
    score,
    ...levels[score],
    hasMinLength,
    hasLetterAndDigit,
  };
};

export default function AuthPage({ darkMode, setDarkMode }) {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [errors, setErrors] = useState({});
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
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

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
    const check = normalizeStrictDigits(e.target.value, { allowCommas: false, maxDigits: 6 });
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
    if (errors.dormitory_name) {
      setErrors((prev) => ({ ...prev, dormitory_name: null }));
    }
  };

  const handlePhoneChange = (e) => {
    const check = normalizeStrictDigits(e.target.value, { allowCommas: false, maxDigits: 11 });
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

  const validateForm = () => {
    const newErrors = {};

    if (!form.phone_number) {
      newErrors.phone_number = 'وارد کردن شماره موبایل الزامی است.';
    } else if (!isPureDigitsInput(form.phone_number, { allowCommas: false })) {
      newErrors.phone_number = 'شماره موبایل فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).';
    } else if (!/^09\d{9}$/.test(parseNumericInput(form.phone_number))) {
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

      if (!String(form.room_number || '').trim()) {
        newErrors.room_number = 'وارد کردن شماره اتاق الزامی است.';
      } else if (!isPureDigitsInput(form.room_number, { allowCommas: false }) || Number(parseNumericInput(form.room_number)) <= 0) {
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
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('لطفاً خطاهای مشخص‌شده در فرم را برطرف کنید.');
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      if (isLogin) {
        await login(form.phone_number, form.password);
        toast.success('با موفقیت وارد شدید!');
      } else {
        await register({
          phone_number: form.phone_number,
          password: form.password,
          password_confirm: form.password_confirm,
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          dormitory_name: form.dormitory_name.trim(),
          room_number: form.room_number.trim(),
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
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (hasError, ringColor = 'focus:ring-indigo-500/30 focus:border-indigo-500') =>
    `w-full py-3 rounded-xl border text-sm tracking-normal focus:bg-white dark:focus:bg-slate-800 focus:ring-4 outline-none transition-all placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-100 ${
      hasError
        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/25 focus:ring-rose-500/20'
        : `bg-slate-50/90 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 ${ringColor}`
    }`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/50 dark:from-slate-950 dark:via-[#0d1229] dark:to-slate-950 p-4 sm:p-6 relative overflow-hidden font-sans tracking-normal">
      {/* هاله‌های نوری متحرک */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.45, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[-15%] left-[-8%] w-[500px] h-[500px] rounded-full bg-indigo-500/20 dark:bg-indigo-600/20 blur-[120px] pointer-events-none"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1.05, 0.95, 1.05], opacity: [0.25, 0.4, 0.25] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-[-12%] right-[-8%] w-[540px] h-[540px] rounded-full bg-fuchsia-500/15 dark:bg-violet-600/20 blur-[120px] pointer-events-none"
      />

      {/* دکمه شکیل تغییر تم Dark/Light در گوشه صفحه */}
      {typeof setDarkMode === 'function' && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
          className="fixed top-4 left-4 z-30 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-amber-300 shadow-lg text-xs font-bold cursor-pointer transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          <span className="hidden sm:inline">{darkMode ? 'حالت روشن' : 'حالت تاریک'}</span>
        </motion.button>
      )}

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-5xl z-10 grid lg:grid-cols-12 rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-indigo-950/10 dark:shadow-black/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden"
      >
        {/* ستون بصری زنده و پویا (دسکتاپ) */}
        <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-9 text-white overflow-hidden bg-gradient-to-br from-[#0e173a] via-[#221d6b] to-[#3c1b70]">
          {!heroImgFailed && (
            <img
              src="/images/auth-dorm.jpg"
              alt="فضای دانشجویی DormMarket"
              loading="lazy"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090f28]/95 via-[#181952]/75 to-[#291a63]/65" />

          {/* نورپردازی داخلی ستون بصری */}
          <motion.div
            aria-hidden="true"
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 rounded-full bg-amber-400/20 blur-3xl"
          />

          {/* لوگو و برند */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 border border-white/25 flex items-center justify-center shadow-lg shadow-indigo-950/40">
                <ShoppingBag className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-normal">DormMarket</h1>
                <p className="text-xs text-indigo-200 font-medium">پلتفرم خرید گروهی خوابگاهی</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-[11px] font-bold text-amber-200">
              <Sparkles className="w-3 h-3 text-amber-300" />
              نسخه دانشجویی
            </span>
          </div>

          {/* تیتر + کارت‌های شیشه‌ای شناور */}
          <div className="relative z-10 space-y-5 my-6">
            <h2 className="text-3xl font-black leading-snug tracking-normal">
              خرید عمده خوابگاهی،{' '}
              <span className="bg-gradient-to-l from-amber-300 via-yellow-200 to-cyan-200 bg-clip-text text-transparent">
                تا ۴۰٪ ارزان‌تر از بازار!
              </span>
            </h2>
            <p className="text-sm text-indigo-100/90 leading-relaxed">
              کارتن‌های خوراکی، شوینده و لوازم‌التحریر را با هم‌خوابگاهی‌ها شریک شو؛ با کیف پول امانی و تسویه پس از تایید تحویل.
            </p>

            {/* دو کارت شیشه‌ای شناور متحرک */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="p-3.5 rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 shadow-lg space-y-1.5"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center">
                  <TrendingDown className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-black text-white">تا ۴۰٪ صرفه‌جویی</p>
                <p className="text-[11px] text-indigo-100/80 leading-snug">
                  مقایسه مستقیم با قیمت تک‌فروشی بازار
                </p>
              </motion.div>

              <motion.div
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                className="p-3.5 rounded-2xl bg-white/12 backdrop-blur-md border border-amber-300/30 shadow-lg space-y-1.5"
              >
                <ZarinpalLogo className="w-8 h-8 rounded-xl ring-1 ring-amber-300/60" />
                <p className="text-xs font-black text-amber-300">پرداخت امن زرین‌پال</p>
                <p className="text-[11px] text-indigo-100/80 leading-snug">
                  کیف پول امانی با بازگشت خودکار وجه
                </p>
              </motion.div>
            </div>

            {/* ویژگی‌های اطمینان */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs font-bold">
              <MessageCircle className="w-4.5 h-4.5 text-sky-300 shrink-0" />
              <span>چت اختصاصی اعضای هر باکس + حفظ حریم خصوصی شماره تماس</span>
            </div>
          </div>

          {/* نوار لوگوهای فروشگاه‌های مرجع */}
          <div className="relative z-10 pt-4 border-t border-white/15 space-y-2">
            <p className="text-[11px] font-bold text-indigo-200/85">
              پشتیبانی از اتصال و مقایسه قیمت با فروشگاه‌های معتبر:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {STORE_BRAND_LIST.map((store) => (
                <span
                  key={store.id}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white/12 border border-white/18 text-[11px] font-bold text-white backdrop-blur-sm"
                >
                  <StoreLogo storeId={store.id} className="w-4 h-4 rounded shrink-0" />
                  {store.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ستون فرم ورود و ثبت‌نام */}
        <div className="lg:col-span-6 p-6 sm:p-9 flex flex-col justify-center">
          {/* هدر موبایل */}
          <div className="flex flex-col items-center mb-6 lg:hidden">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-normal">DormMarket</h1>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              خرید عمده خوابگاهی، تا ۴۰٪ ارزان‌تر
            </p>
          </div>

          <div className="hidden lg:block mb-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={isLogin ? 'hdr-login' : 'hdr-reg'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-normal">
                  {isLogin ? 'خوش برگشتی! 👋' : 'ساخت حساب دانشجویی'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  {isLogin
                    ? 'با شماره موبایل و رمز عبورت وارد ویترین باکس‌های خوابگاه شو.'
                    : 'فقط چند ثانیه تا شروع خرید گروهی و صرفه‌جویی در خوابگاه فاصله داری.'}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* تب‌های ورود / ثبت‌نام با نشانگر متحرک */}
          <div className="relative grid grid-cols-2 p-1.5 bg-slate-100 dark:bg-slate-800/90 rounded-2xl mb-6 border border-slate-200/70 dark:border-slate-700/70">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`relative z-10 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                isLogin
                  ? 'text-indigo-700 dark:text-indigo-200'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {isLogin && (
                <motion.span
                  layoutId="authModePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-xl bg-white dark:bg-slate-900 shadow-sm border border-indigo-100 dark:border-indigo-900/60"
                />
              )}
              <LogIn className="w-4 h-4" />
              ورود به حساب
            </button>

            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`relative z-10 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                !isLogin
                  ? 'text-indigo-700 dark:text-indigo-200'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {!isLogin && (
                <motion.span
                  layoutId="authModePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-xl bg-white dark:bg-slate-900 shadow-sm border border-indigo-100 dark:border-indigo-900/60"
                />
              )}
              <UserPlus className="w-4 h-4" />
              ثبت‌نام جدید
            </button>
          </div>

          {/* فرم با انیمیشن Slide/Fade بین ورود و ثبت‌نام */}
          <AnimatePresence mode="wait">
            <motion.form
              key={isLogin ? 'login-form' : 'register-form'}
              initial={{ opacity: 0, x: isLogin ? 14 : -14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isLogin ? -14 : 14 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              onSubmit={handleSubmit}
              className="space-y-3.5"
              noValidate
            >
              {!isLogin && (
                <>
                  {/* نام و نام خانوادگی */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="relative">
                        <User className="w-4 h-4 text-indigo-500 absolute right-3.5 top-3.5" />
                        <input
                          name="first_name"
                          value={form.first_name}
                          onChange={handleChange}
                          placeholder="نام"
                          className={`${inputStyle(errors.first_name)} pr-10 pl-4`}
                        />
                      </div>
                      {errors.first_name && (
                        <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.first_name}</p>
                      )}
                    </div>
                    <div>
                      <input
                        name="last_name"
                        value={form.last_name}
                        onChange={handleChange}
                        placeholder="نام خانوادگی"
                        className={`${inputStyle(errors.last_name)} px-4`}
                      />
                      {errors.last_name && (
                        <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.last_name}</p>
                      )}
                    </div>
                  </div>

                  {/* نام خوابگاه + انتخاب سریع خوابگاه‌های رایج + شماره اتاق */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7">
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-violet-500 absolute right-3.5 top-3.5" />
                          <input
                            name="dormitory_name"
                            value={form.dormitory_name}
                            onChange={handleChange}
                            placeholder="نام خوابگاه"
                            className={`${inputStyle(
                              errors.dormitory_name,
                              'focus:ring-violet-500/25 focus:border-violet-500'
                            )} pr-10 pl-4`}
                          />
                        </div>
                        {errors.dormitory_name && (
                          <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">
                            {errors.dormitory_name}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-5">
                        <div className="relative">
                          <DoorClosed className="w-4 h-4 text-sky-500 absolute right-3.5 top-3.5" />
                          <input
                            dir="ltr"
                            inputMode="numeric"
                            name="room_number"
                            value={form.room_number}
                            onChange={handleRoomChange}
                            placeholder="شماره اتاق"
                            className={`${inputStyle(
                              errors.room_number,
                              'focus:ring-sky-500/25 focus:border-sky-500'
                            )} pr-10 pl-4 text-right tabular-nums`}
                          />
                        </div>
                        {errors.room_number && (
                          <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.room_number}</p>
                        )}
                      </div>
                    </div>

                    {/* دکمه‌های انتخاب سریع خوابگاه‌های رایج */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        انتخاب سریع:
                      </span>
                      {DORM_PRESETS.map((dorm) => {
                        const isPicked = form.dormitory_name === dorm;
                        return (
                          <button
                            key={dorm}
                            type="button"
                            onClick={() => handleSelectDormPreset(dorm)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                              isPicked
                                ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                : 'bg-violet-50/70 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 border-violet-200/70 dark:border-violet-900/60 hover:bg-violet-100 dark:hover:bg-violet-950/60'
                            }`}
                          >
                            {dorm.replace('خوابگاه ', '')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* شماره موبایل */}
              <div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-emerald-500 absolute right-3.5 top-3.5" />
                  <input
                    dir="ltr"
                    type="tel"
                    inputMode="numeric"
                    name="phone_number"
                    value={form.phone_number}
                    onChange={handlePhoneChange}
                    placeholder="09123456789"
                    className={`${inputStyle(
                      errors.phone_number,
                      'focus:ring-emerald-500/25 focus:border-emerald-500'
                    )} pr-10 pl-4 text-left font-medium tabular-nums`}
                  />
                </div>
                {errors.phone_number && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.phone_number}</p>
                )}
              </div>

              {/* رمز عبور + نوار زنده سنجش قدرت رمز در حالت ثبت‌نام */}
              <div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-amber-500 absolute right-3.5 top-3.5" />
                  <input
                    dir="ltr"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder={isLogin ? 'رمز عبور' : 'رمز عبور (حداقل ۸ کاراکتر، حروف و عدد)'}
                    className={`${inputStyle(errors.password)} pr-10 pl-10 text-left`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute left-3 top-3 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* نوار زنده و رنگی سنجش قدرت رمز عبور */}
                {!isLogin && form.password.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        قدرت رمز عبور:
                      </span>
                      <span className={`font-black ${passwordStrength.textClass}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            passwordStrength.score >= step
                              ? passwordStrength.barClass
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          passwordStrength.hasMinLength
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        حداقل ۸ کاراکتر
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          passwordStrength.hasLetterAndDigit
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        ترکیب حروف و عدد
                      </span>
                    </div>
                  </motion.div>
                )}

                {errors.password && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1 leading-relaxed">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* تکرار رمز عبور */}
              {!isLogin && (
                <div>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-indigo-500 absolute right-3.5 top-3.5" />
                    <input
                      dir="ltr"
                      type={showPassword ? 'text' : 'password'}
                      name="password_confirm"
                      value={form.password_confirm}
                      onChange={handleChange}
                      placeholder="تکرار رمز عبور"
                      className={`${inputStyle(errors.password_confirm)} pr-10 pl-4 text-left`}
                    />
                  </div>
                  {errors.password_confirm && (
                    <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">
                      {errors.password_confirm}
                    </p>
                  )}
                </div>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={!loading ? { scale: 1.015 } : undefined}
                whileTap={!loading ? { scale: 0.98 } : undefined}
                className="w-full py-3.5 mt-3 rounded-xl bg-gradient-to-l from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-indigo-500/25 transition-all cursor-pointer flex justify-center items-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{isLogin ? 'ورود به پلتفرم DormMarket' : 'ساخت حساب و شروع خرید گروهی'}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </motion.form>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
