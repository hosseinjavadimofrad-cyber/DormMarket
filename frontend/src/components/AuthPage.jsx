import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Building2, DoorClosed, Phone, Lock, ShoppingBag, Sparkles, LogIn, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    dormitory_name: '',
    room_number: '',
    phone_number: '',
    password: '',
    confirm_password: ''
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePhoneChange = (e) => {
    // تبدیل اعداد فارسی به انگلیسی و حذف حروف اضافه برای شماره موبایل
    const numericValue = e.target.value
      .replace(/[۰-۹]/g, (w) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(w))
      .replace(/\D/g, '');
    setForm({ ...form, phone_number: numericValue });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.phone_number || !form.password) {
      return toast.error('شماره موبایل و رمز عبور الزامی است.');
    }

    setLoading(true);

    try {
      if (isLogin) {
        await login(form.phone_number, form.password);
        toast.success('با موفقیت وارد شدید!');
      } else {
        if (form.password !== form.confirm_password) {
          setLoading(false);
          return toast.error('رمز عبور و تکرار آن یکسان نیستند.');
        }
        if (form.password.length < 6) {
          setLoading(false);
          return toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد.');
        }
        if (!form.first_name || !form.last_name || !form.dormitory_name || !form.room_number) {
          setLoading(false);
          return toast.error('لطفاً تمام فیلدهای ثبت‌نام را پر کنید.');
        }
        
        await register({
          phone_number: form.phone_number,
          password: form.password,
          first_name: form.first_name,
          last_name: form.last_name,
          dormitory_name: form.dormitory_name,
          room_number: form.room_number
        });
        toast.success('ثبت‌نام با موفقیت انجام شد!');
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در برقراری ارتباط. لطفاً اطلاعات را بررسی کنید.');
    } finally {
      setLoading(false);
    }
  };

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
              onClick={() => setIsLogin(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${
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
              onClick={() => setIsLogin(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${
                !isLogin 
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              ثبت‌نام جدید
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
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
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                      <input 
                        name="first_name" 
                        value={form.first_name} 
                        onChange={handleChange} 
                        placeholder="نام" 
                        className="w-full pr-10 pl-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400" 
                      />
                    </div>
                    <div className="relative">
                      <input 
                        name="last_name" 
                        value={form.last_name} 
                        onChange={handleChange} 
                        placeholder="نام خانوادگی" 
                        className="w-full px-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400" 
                      />
                    </div>
                  </div>

                  {/* خوابگاه و اتاق */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                      <input 
                        name="dormitory_name" 
                        value={form.dormitory_name} 
                        onChange={handleChange} 
                        placeholder="نام خوابگاه" 
                        className="w-full pr-10 pl-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400" 
                      />
                    </div>
                    <div className="relative">
                      <DoorClosed className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                      <input 
                        dir="ltr"
                        name="room_number" 
                        value={form.room_number} 
                        onChange={handleChange} 
                        placeholder="شماره اتاق" 
                        className="w-full pr-10 pl-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400 text-right" 
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* شماره موبایل (مشترک) */}
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
              <input 
                dir="ltr"
                type="tel"
                name="phone_number" 
                value={form.phone_number} 
                onChange={handlePhoneChange} 
                placeholder="09123456789" 
                className="w-full pr-10 pl-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400 text-left font-medium tracking-wider" 
              />
            </div>

            {/* رمز عبور (مشترک) */}
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
              <input 
                dir="ltr"
                type="password" 
                name="password" 
                value={form.password} 
                onChange={handleChange} 
                placeholder={isLogin ? "رمز عبور" : "رمز عبور (حداقل ۶ کاراکتر)"} 
                className="w-full pr-10 pl-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400 text-left tracking-widest" 
              />
            </div>

            {/* تکرار رمز عبور (فقط ثبت‌نام) */}
            <AnimatePresence>
              {!isLogin && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }} 
                  animate={{ opacity: 1, height: 'auto' }} 
                  exit={{ opacity: 0, height: 0 }}
                  className="relative overflow-hidden"
                >
                  <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-4" />
                  <input 
                    dir="ltr"
                    type="password" 
                    name="confirm_password" 
                    value={form.confirm_password} 
                    onChange={handleChange} 
                    placeholder="تکرار رمز عبور" 
                    className="w-full pr-10 pl-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-400 text-left tracking-widest" 
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* دکمه ارسال */}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 mt-6 rounded-2xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 transition-transform active:scale-[0.98] cursor-pointer flex justify-center items-center gap-2"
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