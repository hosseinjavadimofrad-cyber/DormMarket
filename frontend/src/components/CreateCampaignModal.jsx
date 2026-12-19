import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Package,
  CheckCircle2,
  Link as LinkIcon,
  Image as ImageIcon,
  Upload,
  Trash2,
  Clock,
  Sparkles,
  ExternalLink,
  Tag,
  Store,
  Loader2,
  Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import {
  formatPrice,
  formatNumericDisplay,
  normalizeStrictDigits,
  isPureDigitsInput,
  validateProductNameField,
  validateUrlField,
  isValidHttpUrl,
  extractDrfErrors,
  STORE_BRANDS,
  STORE_BRAND_LIST,
  parseStoreLinkMeta,
  attachRetailPriceToUrl,
  computeDiscountPercent,
  matchSmartProductImage,
} from '../utils/helpers';
import { StoreLogo } from './BrandLogos';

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
const SUPPORTED_OG_STORES = new Set(['digikala', 'basalam', 'torob', 'snappmarket']);

export default function CreateCampaignModal({ onClose, onCreated }) {
  const [loading, setLoading] = useState(false);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [errors, setErrors] = useState({});
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'link'
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [linkImgBroken, setLinkImgBroken] = useState(false);
  const [deadlinePreset, setDeadlinePreset] = useState('48');
  const [customDeadline, setCustomDeadline] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    product_name: '',
    category: 'other',
    product_link: '',
    product_image_link: '',
    total_capacity: '',
    gross_price: '',
    retail_price: '',
  });

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const detectedLinkMeta = parseStoreLinkMeta(form.product_link);
  const activeStore =
    detectedLinkMeta.store && detectedLinkMeta.store.id !== 'other'
      ? detectedLinkMeta.store
      : selectedStoreId
      ? STORE_BRANDS[selectedStoreId]
      : detectedLinkMeta.store;

  const canFetchOg = Boolean(
    detectedLinkMeta.store && SUPPORTED_OG_STORES.has(detectedLinkMeta.store.id)
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));

    if (name === 'product_name') {
      const liveErr = value.trim() ? validateProductNameField(value, { required: false }) : '';
      setErrors((p) => ({ ...p, product_name: liveErr || null }));
      return;
    }

    if (name === 'product_image_link') {
      setLinkImgBroken(false);
      const liveErr = value.trim() ? validateUrlField(value, { fieldLabel: 'لینک تصویر کالا' }) : '';
      setErrors((p) => ({ ...p, product_image_link: liveErr || null }));
      return;
    }

    if (name === 'product_link') {
      const liveErr = value.trim() ? validateUrlField(value, { fieldLabel: 'لینک کالا' }) : '';
      setErrors((p) => ({ ...p, product_link: liveErr || null }));
      if (!liveErr) {
        const meta = parseStoreLinkMeta(value);
        if (meta.store && SUPPORTED_OG_STORES.has(meta.store.id)) {
          setSelectedStoreId(meta.store.id);
        }
        if (meta.retailPrice && !form.retail_price) {
          setForm((p) => ({ ...p, product_link: value, retail_price: String(meta.retailPrice) }));
        }
      }
      return;
    }

    setErrors((p) => ({ ...p, [name]: null }));
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    const maxDigits = name === 'total_capacity' ? 4 : 9;
    const labelMap = {
      total_capacity: 'ظرفیت کل باکس',
      gross_price: 'قیمت کل باکس',
      retail_price: 'قیمت تک‌فروشی',
    };
    const check = normalizeStrictDigits(value, { allowCommas: true, maxDigits });
    if (!check.isValidType) {
      setForm((p) => ({ ...p, [name]: check.rawDisplay }));
      setErrors((p) => ({
        ...p,
        [name]: `${labelMap[name] || 'این فیلد'} فقط باید شامل عدد باشد (حروف و کاراکترهای غیرعددی مجاز نیستند).`,
      }));
      return;
    }

    setForm((p) => ({ ...p, [name]: check.cleanDigits }));
    setErrors((p) => ({ ...p, [name]: null }));
  };

  const handleSelectStore = (storeId) => {
    setSelectedStoreId((prev) => (prev === storeId ? '' : storeId));
  };

  const handleFetchLinkPreview = async () => {
    const rawUrl = form.product_link.trim();
    if (!rawUrl || !isValidHttpUrl(rawUrl)) {
      toast.error('ابتدا یک لینک معتبر از دیجی‌کالا، باسلام، ترب یا اسنپ‌مارکت وارد کنید.');
      return;
    }

    setFetchingPreview(true);
    try {
      const { data } = await api.post('/campaigns/preview-link/', { url: rawUrl });
      const updates = {};
      if (data.title) updates.product_name = data.title;
      if (data.retail_price) updates.retail_price = String(data.retail_price);
      if (data.image_url) {
        updates.product_image_link = data.image_url;
        setImageMode('link');
        setLinkImgBroken(false);
      }
      if (data.store && SUPPORTED_OG_STORES.has(data.store)) {
        setSelectedStoreId(data.store);
      }

      setForm((prev) => ({ ...prev, ...updates }));
      setErrors((prev) => ({
        ...prev,
        product_name: null,
        product_image_link: null,
        product_link: null,
      }));
      toast.success(`اطلاعات کالا از ${data.store_label || 'فروشگاه'} با موفقیت خوانده شد!`);
    } catch (err) {
      const { message } = extractDrfErrors(
        err,
        'استخراج خودکار از این صفحه ممکن نشد؛ می‌توانید عنوان و عکس کالا را دستی وارد کنید.'
      );
      toast.error(message);
    } finally {
      setFetchingPreview(false);
    }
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
    const nameErr = validateProductNameField(form.product_name, { required: true });
    if (nameErr) {
      newErrs.product_name = nameErr;
    }

    if (!String(form.total_capacity || '').trim()) {
      newErrs.total_capacity = 'وارد کردن ظرفیت کل باکس الزامی است.';
    } else if (!isPureDigitsInput(form.total_capacity, { allowCommas: true })) {
      newErrs.total_capacity = 'ظرفیت کل باکس فقط باید شامل عدد صحیح باشد.';
    } else {
      const capacity = Number(form.total_capacity);
      if (capacity < 2) {
        newErrs.total_capacity = 'ظرفیت کل باکس باید حداقل ۲ عدد باشد.';
      } else if (capacity > 1000) {
        newErrs.total_capacity = 'ظرفیت کل باکس نمی‌تواند بیشتر از ۱,۰۰۰ عدد باشد.';
      }
    }

    if (!String(form.gross_price || '').trim()) {
      newErrs.gross_price = 'وارد کردن قیمت کل باکس الزامی است.';
    } else if (!isPureDigitsInput(form.gross_price, { allowCommas: true })) {
      newErrs.gross_price = 'قیمت کل باکس فقط باید شامل عدد صحیح باشد.';
    } else {
      const price = Number(form.gross_price);
      if (price < 5000) {
        newErrs.gross_price = 'قیمت کل باکس باید حداقل ۵,۰۰۰ تومان باشد.';
      } else if (price > 500000000) {
        newErrs.gross_price = 'قیمت کل باکس نمی‌تواند بیشتر از ۵۰۰,۰۰۰,۰۰۰ تومان باشد.';
      }
    }

    if (String(form.retail_price || '').trim()) {
      if (!isPureDigitsInput(form.retail_price, { allowCommas: true })) {
        newErrs.retail_price = 'قیمت تک‌فروشی فقط باید شامل عدد صحیح باشد.';
      } else {
        const retail = Number(form.retail_price);
        if (retail < 1000 || retail > 500000000) {
          newErrs.retail_price = 'قیمت تک‌فروشی باید بین ۱,۰۰۰ تا ۵۰۰,۰۰۰,۰۰۰ تومان باشد.';
        }
      }
    }

    const linkErr = validateUrlField(form.product_link, { fieldLabel: 'لینک کالا' });
    if (linkErr) {
      newErrs.product_link = linkErr;
    }

    if (imageMode === 'link') {
      const imgLinkErr = validateUrlField(form.product_image_link, { fieldLabel: 'لینک تصویر کالا' });
      if (imgLinkErr) {
        newErrs.product_image_link = imgLinkErr;
      }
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
      const trimmedName = form.product_name.trim();
      formData.append('product_name', trimmedName);
      formData.append('category', form.category);
      formData.append('total_capacity', String(Number(form.total_capacity)));
      formData.append('gross_price', String(Number(form.gross_price)));

      // ساخت لینک نهایی فروشگاه مرجع (در صورت انتخاب فروشگاه بدون لینک مستقیم، لینک جستجوی معتبر همان فروشگاه ساخته می‌شود)
      let finalProductLink = form.product_link.trim();
      if (!finalProductLink && selectedStoreId && STORE_BRANDS[selectedStoreId]?.baseUrl) {
        finalProductLink = `${STORE_BRANDS[selectedStoreId].baseUrl}${encodeURIComponent(trimmedName)}`;
      }
      if (finalProductLink) {
        finalProductLink = attachRetailPriceToUrl(finalProductLink, form.retail_price);
        formData.append('product_link', finalProductLink);
      }

      if (imageMode === 'upload' && imageFile) {
        formData.append('product_image', imageFile);
      } else if (imageMode === 'link' && form.product_image_link.trim()) {
        formData.append('product_image_link', form.product_image_link.trim());
      }
      if (deadlineIso) {
        formData.append('deadline', deadlineIso);
      }

      const { data: createdCampaign } = await api.post('/campaigns/', formData);
      toast.success('کمپین با موفقیت منتشر شد!');
      onCreated(createdCampaign);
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

  const cap = isPureDigitsInput(form.total_capacity) ? Number(form.total_capacity || 0) : 0;
  const price = isPureDigitsInput(form.gross_price) ? Number(form.gross_price || 0) : 0;
  const retailNum = isPureDigitsInput(form.retail_price) ? Number(form.retail_price || 0) : 0;
  const livePrice = cap > 0 && price > 0 ? Math.floor(price / cap) : 0;
  const discountPct = computeDiscountPercent(livePrice, retailNum);
  const savingsPerShare = discountPct ? retailNum - livePrice : 0;
  const smartPreview = matchSmartProductImage(form.product_name, form.category);
  const hasCustomImagePreview =
    Boolean(imagePreviewUrl) ||
    Boolean(
      imageMode === 'link' &&
        form.product_image_link.trim() &&
        isValidHttpUrl(form.product_image_link) &&
        !linkImgBroken
    );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto font-sans"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto tracking-normal"
      >
        {/* هدر مودال */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 bg-gradient-to-l from-indigo-50/70 via-white to-violet-50/50 dark:from-indigo-950/30 dark:via-slate-900 dark:to-violet-950/20">
          <div className="flex gap-3 items-center">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                راه‌اندازی کمپین خرید عمده
              </h3>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                فیلدهای ستاره‌دار الزامی هستند • پشتیبانی از مقایسه قیمت فروشگاه‌ها
              </p>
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
          {/* بخش جدید: اتصال و مقایسه با فروشگاه‌های معتبر ایرانی */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/30 dark:from-slate-800/70 dark:via-indigo-950/25 dark:to-slate-900 border border-indigo-200/70 dark:border-indigo-900/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Store className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                مرجع قیمت و اتصال به فروشگاه
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">
                  اختیاری
                </span>
              </label>

              {activeStore && activeStore.id !== 'other' && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${activeStore.badgeClass}`}
                >
                  <StoreLogo storeId={activeStore.id} className="w-4 h-4 shrink-0 rounded" />
                  فروشگاه انتخابی: {activeStore.name}
                </span>
              )}
            </div>

            {/* انتخابگر سریع ۴ فروشگاه با لوگوهای واقعی */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STORE_BRAND_LIST.map((store) => {
                const isSelected = activeStore?.id === store.id;
                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => handleSelectStore(store.id)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      isSelected ? store.solidClass : store.outlineClass
                    }`}
                  >
                    <StoreLogo
                      storeId={store.id}
                      className={`w-4.5 h-4.5 shrink-0 rounded ${isSelected ? 'ring-1 ring-white/80' : ''}`}
                    />
                    {store.name}
                  </button>
                );
              })}
            </div>

            {/* ورودی لینک کالا + دکمه خواندن خودکار OpenGraph */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  dir="ltr"
                  name="product_link"
                  value={form.product_link}
                  onChange={handleChange}
                  placeholder={activeStore?.placeholder || 'https://www.digikala.com/product/...'}
                  className={`w-full pr-4 pl-10 py-2.5 rounded-xl border ${
                    errors.product_link
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  } text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400`}
                />
              </div>

              <button
                type="button"
                onClick={handleFetchLinkPreview}
                disabled={fetchingPreview || !canFetchOg}
                title={
                  canFetchOg
                    ? 'خواندن خودکار عنوان و تصویر کالا از صفحه فروشگاه'
                    : 'ابتدا لینک یکی از ۴ فروشگاه دیجی‌کالا، باسلام، ترب یا اسنپ‌مارکت را بچسبانید'
                }
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                {fetchingPreview ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                <span>{fetchingPreview ? 'در حال خواندن...' : 'استخراج خودکار'}</span>
              </button>
            </div>

            {errors.product_link && (
              <span className="text-xs text-rose-500 font-bold block">{errors.product_link}</span>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                با چسباندن لینک دیجی‌کالا، باسلام، ترب یا اسنپ‌مارکت، بج رسمی فروشگاه روی کارت نمایش داده می‌شود.
              </span>
              {selectedStoreId && STORE_BRANDS[selectedStoreId]?.baseUrl && (
                <a
                  href={`${STORE_BRANDS[selectedStoreId].baseUrl}${encodeURIComponent(
                    form.product_name.trim() || ''
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline shrink-0"
                >
                  <ExternalLink className="w-3 h-3" />
                  جستجو در {STORE_BRANDS[selectedStoreId].name}
                </a>
              )}
            </div>
          </div>

          {/* ردیف اول: نام و دسته‌بندی */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                نام محصول <span className="text-rose-500">*</span>
              </label>
              <input
                name="product_name"
                value={form.product_name}
                onChange={handleChange}
                placeholder="مثال: کارتن ۳۰ عددی نودل الیت"
                className={`w-full px-4 py-3 rounded-xl border ${
                  errors.product_name
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                } text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.product_name && (
                <span className="text-xs text-rose-500 font-bold">{errors.product_name}</span>
              )}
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

          {/* ردیف دوم: ظرفیت، قیمت کل و قیمت تک‌فروشی مرجع */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                تعداد داخل باکس <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                name="total_capacity"
                value={formatNumericDisplay(form.total_capacity)}
                onChange={handleNumberChange}
                placeholder="مثال: ۲۰"
                className={`w-full px-4 py-3 rounded-xl border tabular-nums ${
                  errors.total_capacity
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                } text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.total_capacity && (
                <span className="text-xs text-rose-500 font-bold">{errors.total_capacity}</span>
              )}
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
                className={`w-full px-4 py-3 rounded-xl border tabular-nums ${
                  errors.gross_price
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                } text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all`}
              />
              {errors.gross_price && (
                <span className="text-xs text-rose-500 font-bold">{errors.gross_price}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-emerald-500" />
                قیمت تک‌فروشی
                <span className="text-[10px] font-medium text-slate-400">(اختیاری)</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                name="retail_price"
                value={formatNumericDisplay(form.retail_price)}
                onChange={handleNumberChange}
                placeholder="مثال: ۳۵,۰۰۰"
                className={`w-full px-4 py-3 rounded-xl border tabular-nums ${
                  errors.retail_price
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                } text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all`}
              />
              {errors.retail_price && (
                <span className="text-xs text-rose-500 font-bold">{errors.retail_price}</span>
              )}
            </div>
          </div>

          {/* ردیف سوم: مهلت زمانی باکس */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 flex-wrap">
              <Clock className="w-4 h-4 text-indigo-500" />
              مهلت زمانی تکمیل باکس
              <span className="text-[11px] font-medium text-slate-400">
                (در صورت تکمیل نشدن، وجوه خودکار برمی‌گردند)
              </span>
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
            {errors.deadline && (
              <span className="text-xs text-rose-500 font-bold block">{errors.deadline}</span>
            )}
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
                        {imageFile?.name} (
                        {Math.round((imageFile?.size || 0) / 1024).toLocaleString('fa-IR')} کیلوبایت)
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
                    className="w-full py-6 px-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-white/70 dark:bg-slate-900/60 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                  >
                    <Upload className="w-6 h-6 text-indigo-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      برای انتخاب تصویر کلیک کنید
                    </span>
                    <span className="text-[11px] text-slate-400">
                      فرمت‌های JPG، PNG یا WEBP — حداکثر ۳ مگابایت
                    </span>
                  </button>
                )}
                {errors.product_image && (
                  <span className="text-xs text-rose-500 font-bold mt-1.5 block">
                    {errors.product_image}
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="relative">
                  <ImageIcon className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                  <input
                    dir="ltr"
                    name="product_image_link"
                    value={form.product_image_link}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className={`w-full pr-4 pl-10 py-3 rounded-xl border ${
                      errors.product_image_link
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                    } text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400`}
                  />
                </div>
                {form.product_image_link.trim() &&
                  isValidHttpUrl(form.product_image_link) &&
                  !linkImgBroken && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                      <img
                        src={form.product_image_link.trim()}
                        alt="پیش‌نمایش لینک تصویر"
                        loading="lazy"
                        onError={() => setLinkImgBroken(true)}
                        className="w-full h-36 object-cover"
                      />
                    </div>
                  )}
                {errors.product_image_link && (
                  <span className="text-xs text-rose-500 font-bold block">
                    {errors.product_image_link}
                  </span>
                )}
              </div>
            )}

            {/* پیش‌نمایش هوشمند تصویر انتخاب‌شده بر اساس نام کالا */}
            {!hasCustomImagePreview && (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80">
                <img
                  src={smartPreview.image}
                  alt={smartPreview.label}
                  loading="lazy"
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-extrabold">
                      <Sparkles className="w-3 h-3" />
                      تصویر هوشمند انتخاب‌شده
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                      {smartPreview.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {form.product_name.trim()
                      ? 'بر اساس عنوان کالا به‌صورت هوشمند انتخاب شد؛ اگر عکسی آپلود نکنید همین تصویر نمایش داده می‌شود.'
                      : 'با نوشتن نام کالا (مثلاً نودل، قهوه یا دستمال)، تصویر مرتبط به‌صورت خودکار انتخاب می‌شود.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* پیش‌نمایش قیمت و درصد تخفیف عمده */}
          <div className="p-4 bg-gradient-to-l from-indigo-50/80 via-slate-50 to-emerald-50/70 dark:from-indigo-950/35 dark:via-slate-800/70 dark:to-emerald-950/25 border border-indigo-200/70 dark:border-slate-700 rounded-2xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
                پیش‌نمایش قیمت هر سهم:
              </span>
              <span className="text-lg sm:text-xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {livePrice > 0 ? `${formatPrice(livePrice)} تومان` : '---'}
              </span>
            </div>

            {discountPct && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-xs">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-white font-black tabular-nums">
                  <Sparkles className="w-3 h-3" />
                  {formatPrice(discountPct)}٪ ارزان‌تر{activeStore ? ` از ${activeStore.name}` : ' از تک‌فروشی'}
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  صرفه‌جویی {formatPrice(savingsPerShare)} تومان در هر سهم
                </span>
              </div>
            )}
          </div>

          {/* دکمه ثبت با سیستم دکمه برند یکدست */}
          <button
            type="submit"
            disabled={loading}
            className="btn-brand w-full py-3.5 rounded-xl text-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{loading ? 'در حال انتشار اطلاعات...' : 'انتشار نهایی کمپین'}</span>
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
