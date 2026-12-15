import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Building2, DoorClosed, Phone, Lock, ShoppingBag, Sparkles, LogIn, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { parseNumericInput, extractDrfErrors } from '../utils/helpers';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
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
    `w-full py-3.5 rounded-xl border text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400 ${
      hasError
        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/20'
        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
    }`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 relative overflow-hidden font-sans">

      {/* افکت‌های نوری پس‌زمینه */}
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/15 dark:bg-indigo-600/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-violet-500/15 dark:bg-violet-600/10 blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[28rem] z-10"
      >
        {/* هدر و لوگو */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30 mb-4">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">DormMarket</h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-2 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            خرید عمده خوابگاهی، تا ۴۰٪ ارزان‌تر
          </p>
        </div>

        {/* کارت اصلی */}
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl border border-slate-200/80 dark:border-slate-800">

          {/* تب‌های انتخاب وضعیت (ورود/ثبت‌نام) */}
          <div className="flex p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-8">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                isLogin
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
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
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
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
                  {/* نام و نام خانوادگی */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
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
                      <div className="relative">
                        <input
                          name="last_name"
                          value={form.last_name}
                          onChange={handleChange}
                          placeholder="نام خانوادگی"
                          className={`${inputStyle(errors.last_name)} px-4`}
                        />
                      </div>
                      {errors.last_name && (
                        <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.last_name}</p>
                      )}
                    </div>
                  </div>

                  {/* خوابگاه و اتاق */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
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
                        <DoorClosed className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                        <input
                          dir="ltr"
                          name="room_number"
                          value={form.room_number}
                          onChange={handleChange}
                          placeholder="شماره اتاق"
                          className={`${inputStyle(errors.room_number)} pr-10 pl-4 text-right`}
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

            {/* شماره موبایل (مشترک) */}
            <div>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                <input
                  dir="ltr"
                  type="tel"
                  inputMode="numeric"
                  name="phone_number"
                  value={form.phone_number}
                  onChange={handlePhoneChange}
                  placeholder="09123456789"
                  className={`${inputStyle(errors.phone_number)} pr-10 pl-4 text-left font-medium tracking-wider`}
                />
              </div>
              {errors.phone_number && (
                <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.phone_number}</p>
              )}
            </div>

            {/* رمز عبور (مشترک) */}
            <div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                <input
                  dir="ltr"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder={isLogin ? 'رمز عبور' : 'رمز عبور (حداقل ۸ کاراکتر، ترکیب حروف و عدد)'}
                  className={`${inputStyle(errors.password)} pr-10 pl-4 text-left tracking-widest`}
                />
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1 leading-relaxed">{errors.password}</p>
              )}
            </div>

            {/* تکرار رمز عبور (فقط ثبت‌نام) */}
            <AnimatePresence>
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                    <input
                      dir="ltr"
                      type="password"
                      name="password_confirm"
                      value={form.password_confirm}
                      onChange={handleChange}
                      placeholder="تکرار رمز عبور"
                      className={`${inputStyle(errors.password_confirm)} pr-10 pl-4 text-left tracking-widest`}
                    />
                  </div>
                  {errors.password_confirm && (
                    <p className="text-[11px] text-rose-500 font-semibold mt-1 pr-1">{errors.password_confirm}</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* دکمه ارسال */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 mt-6 rounded-2xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 transition-transform active:scale-[0.98] cursor-pointer flex justify-center items-center gap-2"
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