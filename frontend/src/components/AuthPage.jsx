import { useState } from 'react';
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
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { parseNumericInput, extractDrfErrors } from '../utils/helpers';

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

  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handlePhoneChange = (e) => {
    const numericValue = parseNumericInput(e.target.value).slice(0, 11);
    setForm((prev) => ({ ...prev, phone_number: numericValue }));
    if (errors.phone_number) {
      setErrors((prev) => ({ ...prev, phone_number: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.phone_number) {
      newErrors.phone_number = 'وارد کردن شماره موبایل الزامی است.';
    } else if (!/^09\d{9}$/.test(form.phone_number)) {
      newErrors.phone_number = 'شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.';
    }

    if (!form.password) {
      newErrors.password = 'وارد کردن رمز عبور الزامی است.';
    }

    if (!isLogin) {
      if (!form.first_name.trim()) newErrors.first_name = 'نام الزامی است.';
      if (!form.last_name.trim()) newErrors.last_name = 'نام خانوادگی الزامی است.';
      if (!form.dormitory_name.trim()) newErrors.dormitory_name = 'نام خوابگاه الزامی است.';
      if (!form.room_number.trim()) newErrors.room_number = 'شماره اتاق الزامی است.';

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

  const inputStyle = (hasError) =>
    `w-full py-3.5 rounded-xl border text-sm tracking-normal focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-100 ${
      hasError
        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/25'
        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
    }`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 relative overflow-hidden font-sans tracking-normal">
      {/* هاله‌های نوری ملایم */}
      <div className="absolute top-[-15%] left-[-10%] w-[520px] h-[520px] rounded-full bg-indigo-500/15 dark:bg-indigo-600/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-12%] right-[-10%] w-[560px] h-[560px] rounded-full bg-violet-500/15 dark:bg-violet-600/15 blur-[120px] pointer-events-none" />

      {/* دکمه تغییر تم در گوشه صفحه */}
      {typeof setDarkMode === 'function' && (
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
          className="fixed top-4 left-4 z-30 p-2.5 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-amber-300 shadow-md hover:scale-105 transition-all cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl z-10 grid lg:grid-cols-12 rounded-[2.25rem] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl shadow-indigo-500/10 border border-slate-200/80 dark:border-slate-800 overflow-hidden"
      >
        {/* ستون بصری (دسکتاپ) */}
        <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 text-white overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-700 to-slate-900">
          {!heroImgFailed && (
            <img
              src="/images/auth-dorm.jpg"
              alt="فضای دانشجویی DormMarket"
              loading="lazy"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-45 scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-indigo-950/70 to-indigo-900/55" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
              <ShoppingBag className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-normal">DormMarket</h1>
              <p className="text-xs text-indigo-200 font-medium">پلتفرم خرید گروهی خوابگاهی</p>
            </div>
          </div>

          <div className="relative z-10 space-y-6 my-8">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              مخصوص دانشجویان خوابگاه
            </span>
            <h2 className="text-3xl font-black leading-snug tracking-normal">
              کارتن‌های عمده را با هم‌خوابگاهی‌ها شریک شو، <span className="text-amber-300">تا ۴۰٪ ارزان‌تر بخر!</span>
            </h2>
            <p className="text-sm text-indigo-100/90 leading-relaxed">
              از خوراکی و شوینده تا لوازم‌التحریر؛ با کیف پول امانی و تسویه پس از تحویل، خیال همه اعضای باکس راحت است.
            </p>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs font-bold">
                <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
                <span>پرداخت امانی (Escrow) و تسویه با سرگروه پس از تایید تحویل</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs font-bold">
                <TrendingDown className="w-5 h-5 text-amber-300 shrink-0" />
                <span>بازگشت خودکار وجه در صورت لغو یا پایان مهلت باکس</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs font-bold">
                <MessageCircle className="w-5 h-5 text-sky-300 shrink-0" />
                <span>چت اختصاصی اعضای هر باکس با حفظ حریم خصوصی شماره تماس</span>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-[11px] text-indigo-200/75">
            DormMarket • خرید هوشمند و گروهی دانشجویی
          </p>
        </div>

        {/* ستون فرم ورود و ثبت‌نام */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center">
          {/* هدر موبایل */}
          <div className="flex flex-col items-center mb-6 lg:hidden">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-normal">DormMarket</h1>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              خرید عمده خوابگاهی، تا ۴۰٪ ارزان‌تر
            </p>
          </div>

          <div className="hidden lg:block mb-6">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-normal">
              {isLogin ? 'خوش برگشتی! 👋' : 'ساخت حساب دانشجویی'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {isLogin
                ? 'با شماره موبایل و رمز عبورت وارد ویترین باکس‌های خوابگاه شو.'
                : 'فقط چند ثانیه تا شروع خرید گروهی با هم‌خوابگاهی‌ها فاصله داری.'}
            </p>
          </div>

          {/* تب‌های ورود / ثبت‌نام */}
          <div className="flex p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                isLogin
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LogIn className="w-4 h-4" />
              ورود به حساب
            </button>
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                !isLogin
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              ثبت‌نام جدید
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-4" />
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute right-3.5 top-4" />
                        <input
                          name="dormitory_name"
                          value={form.dormitory_name}
                          onChange={handleChange}
                          placeholder="نام خوابگاه"
                          className={`${inputStyle(errors.dormitory_name)} pr-10 pl-4`}
                        />
                      </div>
                      {errors.dormitory_name && (
                        <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.dormitory_name}</p>
                      )}
                    </div>
                    <div>
                      <div className="relative">
                        <DoorClosed className="w-4 h-4 text-slate-400 absolute right-3.5 top-4" />
                        <input
                          dir="ltr"
                          name="room_number"
                          value={form.room_number}
                          onChange={handleChange}
                          placeholder="شماره اتاق"
                          className={`${inputStyle(errors.room_number)} pr-10 pl-4 text-right tabular-nums`}
                        />
                      </div>
                      {errors.room_number && (
                        <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.room_number}</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* شماره موبایل */}
            <div>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-4" />
                <input
                  dir="ltr"
                  type="tel"
                  inputMode="numeric"
                  name="phone_number"
                  value={form.phone_number}
                  onChange={handlePhoneChange}
                  placeholder="09123456789"
                  className={`${inputStyle(errors.phone_number)} pr-10 pl-4 text-left font-medium tabular-nums`}
                />
              </div>
              {errors.phone_number && (
                <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.phone_number}</p>
              )}
            </div>

            {/* رمز عبور */}
            <div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-4" />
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
                  className="absolute left-3 top-3.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1 leading-relaxed">{errors.password}</p>
              )}
            </div>

            {/* تکرار رمز عبور */}
            <AnimatePresence>
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-4" />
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
                    <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.password_confirm}</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 mt-4 rounded-2xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 transition-all active:scale-[0.98] cursor-pointer flex justify-center items-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                isLogin ? 'ورود به پلتفرم' : 'ساخت حساب کاربری'
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}