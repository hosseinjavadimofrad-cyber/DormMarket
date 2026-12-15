import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Package, CheckCircle2, Link as LinkIcon, Image as ImageIcon, Upload, Trash2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import {
  formatPrice,
  formatNumericDisplay,
  parseNumericInput,
  isValidHttpUrl,
  extractDrfErrors,
} from '../utils/helpers';

const DEADLINE_PRESETS = [
  { id: '24', label: '۲۴ ساعت', hours: 24 },
  { id: '48', label: '۴۸ ساعت', hours: 48 },
  { id: '72', label: '۷۲ ساعت', hours: 72 },
  { id: '168', label: '۱ هفته', hours: 168 },
  { id: 'none', label: 'بدون محدودیت', hours: null },
  { id: 'custom', label: 'تاریخ دلخواه', hours: null },
];

const MAX_FILE_SIZE = 3 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function CreateCampaignModal({ onClose, onCreated }) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'link'
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [deadlinePreset, setDeadlinePreset] = useState('48');
  const [customDeadline, setCustomDeadline] = useState('');
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    product_name: '',
    category: 'other',
    product_link: '',
    product_image_link: '',
    total_capacity: '',
    gross_price: '',
  });

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: null }));
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    const numericValue = parseNumericInput(value);

    setForm((p) => ({ ...p, [name]: numericValue }));
    setErrors((p) => ({ ...p, [name]: null }));
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      const msg = 'فرمت تصویر باید JPG، PNG یا WEBP باشد.';
      setErrors((p) => ({ ...p, product_image: msg }));
      toast.error(msg);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      const msg = 'حجم تصویر نباید بیشتر از ۳ مگابایت باشد.';
      setErrors((p) => ({ ...p, product_image: msg }));
      toast.error(msg);
      return;
    }

    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setErrors((p) => ({ ...p, product_image: null }));
  };

  const handleClearImageFile = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setErrors((p) => ({ ...p, product_image: null }));
  };

  const computeDeadlineIso = () => {
    if (deadlinePreset === 'none') return null;
    if (deadlinePreset === 'custom') {
      if (!customDeadline) return null;
      const d = new Date(customDeadline);
      return Number.isNaN(d.getTime()) ? 'INVALID' : d.toISOString();
    }
    const presetObj = DEADLINE_PRESETS.find((p) => p.id === deadlinePreset);
    if (!presetObj?.hours) return null;
    return new Date(Date.now() + presetObj.hours * 3600 * 1000).toISOString();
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

    if (imageMode === 'link' && form.product_image_link.trim() && !isValidHttpUrl(form.product_image_link)) {
      newErrs.product_image_link = 'لینک تصویر کالا معتبر نیست؛ باید با http:// یا https:// شروع شود.';
    }

    if (deadlinePreset === 'custom') {
      if (!customDeadline) {
        newErrs.deadline = 'لطفاً تاریخ و ساعت مهلت را مشخص کنید.';
      } else {
        const dt = new Date(customDeadline);
        if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now() + 5 * 60 * 1000) {
          newErrs.deadline = 'مهلت زمانی باید حداقل ۵ دقیقه بعد از زمان فعلی باشد.';
        }
      }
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

    const deadlineIso = computeDeadlineIso();
    if (deadlineIso === 'INVALID') {
      setErrors((p) => ({ ...p, deadline: 'تاریخ مهلت نامعتبر است.' }));
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('product_name', form.product_name.trim());
      formData.append('category', form.category);
      formData.append('total_capacity', String(Number(form.total_capacity)));
      formData.append('gross_price', String(Number(form.gross_price)));

      if (form.product_link.trim()) {
        formData.append('product_link', form.product_link.trim());
      }
      if (imageMode === 'upload' && imageFile) {
        formData.append('product_image', imageFile);
      } else if (imageMode === 'link' && form.product_image_link.trim()) {
        formData.append('product_image_link', form.product_image_link.trim());
      }
      if (deadlineIso) {
        formData.append('deadline', deadlineIso);
      }

      await api.post('/campaigns/', formData);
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
  const livePrice = cap > 0 && price > 0 ? Math.floor(price / cap) : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto font-sans"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl relative my-auto max-h-[92vh] overflow-y-auto tracking-normal"
      >
        {/* هدر مودال */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800">
          <div className="flex gap-3 items-center">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 flex items-center justify-center">
              <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">راه‌اندازی کمپین خرید عمده</h3>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">فیلدهای ستاره‌دار الزامی هستند</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* فرم */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>

          {/* ردیف اول: نام و دسته‌بندی */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                نام محصول <span className="text-rose-500">*</span>
              </label>
              <input
                name="product_name"
                value={form.product_name}
                onChange={handleChange}
                placeholder="مثال: کارتن ۳۰ عددی نودل الیت"
                className={`w-full px-4 py-3 rounded-xl border ${errors.product_name ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.product_name && <span className="text-xs text-rose-500 font-bold">{errors.product_name}</span>}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                دسته‌بندی <span className="text-rose-500">*</span>
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                <option value="food">خوراکی و آشامیدنی 🍔</option>
                <option value="cleaning">شوینده و بهداشتی 🧼</option>
                <option value="stationery">لوازم‌التحریر ✏️</option>
                <option value="other">متفرقه 📦</option>
              </select>
            </div>
          </div>

          {/* ردیف دوم: ظرفیت و قیمت کل */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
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
                className={`w-full px-4 py-3 rounded-xl border ${errors.total_capacity ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.total_capacity && <span className="text-xs text-rose-500 font-bold">{errors.total_capacity}</span>}
            </div>

            <div className="flex flex-col gap-2">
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
                className={`w-full px-4 py-3 rounded-xl border ${errors.gross_price ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.gross_price && <span className="text-xs text-rose-500 font-bold">{errors.gross_price}</span>}
            </div>
          </div>

          {/* ردیف سوم: مهلت زمانی باکس */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              مهلت زمانی تکمیل باکس
              <span className="text-[11px] font-medium text-slate-400">(در صورت تکمیل نشدن، وجوه خودکار برمی‌گردند)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {DEADLINE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDeadlinePreset(preset.id);
                    setErrors((p) => ({ ...p, deadline: null }));
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    deadlinePreset === preset.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {deadlinePreset === 'custom' && (
              <div>
                <input
                  type="datetime-local"
                  dir="ltr"
                  value={customDeadline}
                  onChange={(e) => {
                    setCustomDeadline(e.target.value);
                    setErrors((p) => ({ ...p, deadline: null }));
                  }}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-slate-900 ${
                    errors.deadline ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'
                  } focus:ring-2 focus:ring-indigo-500 outline-none`}
                />
              </div>
            )}
            {errors.deadline && <span className="text-xs text-rose-500 font-bold block">{errors.deadline}</span>}
          </div>

          {/* ردیف چهارم: تصویر کالا (آپلود یا لینک) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-indigo-500" />
                تصویر کالا <span className="text-xs font-medium text-slate-400">(اختیاری)</span>
              </label>
              <div className="flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    imageMode === 'upload'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  آپلود از دستگاه
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('link')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    imageMode === 'link'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  لینک تصویر
                </button>
              </div>
            </div>

            {imageMode === 'upload' ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {imagePreviewUrl ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <img
                      src={imagePreviewUrl}
                      alt="پیش‌نمایش کالا"
                      loading="lazy"
                      onError={handleClearImageFile}
                      className="w-full h-44 object-cover"
                    />
                    <div className="p-2.5 flex items-center justify-between text-xs bg-white/95 dark:bg-slate-900/95 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[70%]">
                        {imageFile?.name} ({Math.round((imageFile?.size || 0) / 1024).toLocaleString('fa-IR')} کیلوبایت)
                      </span>
                      <button
                        type="button"
                        onClick={handleClearImageFile}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> حذف
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-7 px-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-white/70 dark:bg-slate-900/60 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                  >
                    <Upload className="w-6 h-6 text-indigo-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      برای انتخاب تصویر کلیک کنید
                    </span>
                    <span className="text-[11px] text-slate-400">فرمت‌های JPG، PNG یا WEBP — حداکثر ۳ مگابایت</span>
                  </button>
                )}
                {errors.product_image && <span className="text-xs text-rose-500 font-bold mt-1.5 block">{errors.product_image}</span>}
              </div>
            ) : (
              <div>
                <div className="relative">
                  <ImageIcon className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                  <input
                    dir="ltr"
                    name="product_image_link"
                    value={form.product_image_link}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className={`w-full pr-4 pl-10 py-3 rounded-xl border ${errors.product_image_link ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400`}
                  />
                </div>
                {errors.product_image_link && <span className="text-xs text-rose-500 font-bold mt-1.5 block">{errors.product_image_link}</span>}
              </div>
            )}
          </div>

          {/* لینک فروشگاه اختیاری */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex justify-between">
              لینک کالا در فروشگاه
              <span className="text-xs font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">اختیاری</span>
            </label>
            <div className="relative">
              <LinkIcon className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                dir="ltr"
                name="product_link"
                value={form.product_link}
                onChange={handleChange}
                placeholder="https://..."
                className={`w-full pr-4 pl-10 py-3 rounded-xl border ${errors.product_link ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'} text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400`}
              />
            </div>
            {errors.product_link && <span className="text-xs text-rose-500 font-bold">{errors.product_link}</span>}
          </div>

          {/* پیش‌نمایش قیمت */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
              پیش‌نمایش قیمت هر سهم:
            </span>
            <span className="text-lg sm:text-xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              {livePrice > 0 ? `${formatPrice(livePrice)} تومان` : '---'}
            </span>
          </div>

          {/* دکمه ثبت */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{loading ? 'در حال انتشار اطلاعات...' : 'انتشار نهایی کمپین'}</span>
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}