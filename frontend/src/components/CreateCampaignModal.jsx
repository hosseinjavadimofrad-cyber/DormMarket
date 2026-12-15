import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Package, CheckCircle2, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import {
  formatPrice,
  formatNumericDisplay,
  parseNumericInput,
  isValidHttpUrl,
  extractDrfErrors,
} from '../utils/helpers';

export default function CreateCampaignModal({ onClose, onCreated }) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    product_name: '',
    category: 'other',
    product_link: '',
    product_image_link: '',
    total_capacity: '',
    gross_price: '',
  });

  // هندلر برای ورودی‌های متنی ساده (نام و لینک)
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: null }));
  };

  // هندلر اختصاصی برای ورودی‌های عددی (تبدیل ارقام فارسی و حذف حروف غیرعددی)
  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    const numericValue = parseNumericInput(value);

    setForm((p) => ({ ...p, [name]: numericValue }));
    setErrors((p) => ({ ...p, [name]: null }));
  };

  const validate = () => {
    const newErrs = {};
    if (!form.product_name.trim() || form.product_name.trim().length < 2) {
      newErrs.product_name = 'نام محصول باید حداقل ۲ کاراکتر باشد.';
    }

    const capacity = Number(form.total_capacity);
    if (!form.total_capacity || capacity < 2) {
      newErrs.total_capacity = 'ظرفیت کل باکس باید حداقل ۲ عدد باشد.';
    } else if (capacity > 1000) {
      newErrs.total_capacity = 'ظرفیت کل باکس نمی‌تواند بیشتر از ۱,۰۰۰ عدد باشد.';
    }

    const price = Number(form.gross_price);
    if (!form.gross_price || price < 5000) {
      newErrs.gross_price = 'قیمت کل باکس باید حداقل ۵,۰۰۰ تومان باشد.';
    } else if (price > 500000000) {
      newErrs.gross_price = 'قیمت کل باکس نمی‌تواند بیشتر از ۵۰۰,۰۰۰,۰۰۰ تومان باشد.';
    }

    if (form.product_link.trim() && !isValidHttpUrl(form.product_link)) {
      newErrs.product_link = 'لینک کالا معتبر نیست؛ باید با http:// یا https:// شروع شود.';
    }

    if (form.product_image_link.trim() && !isValidHttpUrl(form.product_image_link)) {
      newErrs.product_image_link = 'لینک تصویر کالا معتبر نیست؛ باید با http:// یا https:// شروع شود.';
    }

    setErrors(newErrs);
    return Object.keys(newErrs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('لطفاً خطاهای فرم را برطرف کنید.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/campaigns/', {
        product_name: form.product_name.trim(),
        category: form.category,
        product_link: form.product_link.trim() || null,
        product_image_link: form.product_image_link.trim() || null,
        total_capacity: Number(form.total_capacity),
        gross_price: Number(form.gross_price),
      });
      toast.success('کمپین با موفقیت منتشر شد!');
      onCreated();
      onClose();
    } catch (err) {
      const { fieldErrors, message } = extractDrfErrors(err, 'خطا در انتشار کمپین.');
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const cap = Number(form.total_capacity);
  const price = Number(form.gross_price);
  // یکسان با بک‌اند: int(gross_price / total_capacity)
  const livePrice = cap > 0 && price > 0 ? Math.floor(price / cap) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-9 shadow-2xl relative my-auto"
      >
        {/* هدر مودال */}
        <div className="flex justify-between items-start mb-8 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex gap-4 items-center">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center shadow-inner">
              <Package className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">راه‌اندازی کمپین خرید عمده</h3>
              <p className="text-xs font-medium text-slate-500 mt-1.5">فیلدهای ستاره‌دار الزامی هستند</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* فرم */}
        <form onSubmit={handleSubmit} className="space-y-7" noValidate>

          {/* ردیف اول: نام و دسته‌بندی */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                نام محصول <span className="text-rose-500">*</span>
              </label>
              <input
                name="product_name"
                value={form.product_name}
                onChange={handleChange}
                placeholder="مثال: کارتن ۳۰ عددی نودل الیت"
                className={`w-full px-4 py-3.5 rounded-xl border ${errors.product_name ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.product_name && <span className="text-xs text-rose-500 font-bold">{errors.product_name}</span>}
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                دسته‌بندی <span className="text-rose-500">*</span>
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full px-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                <option value="food">خوراکی و آشامیدنی 🍔</option>
                <option value="cleaning">شوینده و بهداشتی 🧼</option>
                <option value="stationery">لوازم‌التحریر ✏️</option>
                <option value="other">متفرقه 📦</option>
              </select>
            </div>
          </div>

          {/* ردیف دوم: ظرفیت و قیمت کل (با فرمت سه‌رقم سه‌رقم) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                تعداد کل داخل باکس <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                name="total_capacity"
                value={formatNumericDisplay(form.total_capacity)}
                onChange={handleNumberChange}
                placeholder="مثال: ۲۰"
                className={`w-full px-4 py-3.5 rounded-xl border ${errors.total_capacity ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.total_capacity && <span className="text-xs text-rose-500 font-bold">{errors.total_capacity}</span>}
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                قیمت کل باکس (تومان) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                name="gross_price"
                value={formatNumericDisplay(form.gross_price)}
                onChange={handleNumberChange}
                placeholder="مثال: ۵۰۰,۰۰۰"
                className={`w-full px-4 py-3.5 rounded-xl border ${errors.gross_price ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.gross_price && <span className="text-xs text-rose-500 font-bold">{errors.gross_price}</span>}
            </div>
          </div>

          {/* ردیف سوم: لینک‌های اختیاری */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex justify-between">
                لینک کالا در فروشگاه
                <span className="text-xs font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">اختیاری</span>
              </label>
              <div className="relative">
                <LinkIcon className="w-4 h-4 text-slate-400 absolute left-4 top-4" />
                <input
                  dir="ltr"
                  name="product_link"
                  value={form.product_link}
                  onChange={handleChange}
                  placeholder="https://..."
                  className={`w-full pr-4 pl-10 py-3.5 rounded-xl border ${errors.product_link ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400`}
                />
              </div>
              {errors.product_link && <span className="text-xs text-rose-500 font-bold">{errors.product_link}</span>}
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex justify-between">
                لینک تصویر کالا
                <span className="text-xs font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">اختیاری</span>
              </label>
              <div className="relative">
                <ImageIcon className="w-4 h-4 text-slate-400 absolute left-4 top-4" />
                <input
                  dir="ltr"
                  name="product_image_link"
                  value={form.product_image_link}
                  onChange={handleChange}
                  placeholder="https://..."
                  className={`w-full pr-4 pl-10 py-3.5 rounded-xl border ${errors.product_image_link ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400`}
                />
              </div>
              {errors.product_image_link && <span className="text-xs text-rose-500 font-bold">{errors.product_image_link}</span>}
            </div>
          </div>

          {/* پیش‌نمایش قیمت */}
          <div className="mt-8 p-5 bg-indigo-50/80 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800/80 rounded-2xl flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm font-bold text-indigo-800 dark:text-indigo-300">
              پیش‌نمایش قیمت هر سهم:
            </span>
            <span className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {livePrice > 0 ? `${formatPrice(livePrice)} تومان` : '---'}
            </span>
          </div>

          {/* دکمه ثبت */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 mt-2 rounded-2xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/30 transition-transform active:scale-[0.98] cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>{loading ? 'در حال انتشار اطلاعات...' : 'انتشار نهایی کمپین'}</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
}