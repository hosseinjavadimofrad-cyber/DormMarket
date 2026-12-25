import { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import {
  X,
  Package,
  CheckCircle2,
  Link as LinkIcon,
  Image as ImageIcon,
  Upload,
  Trash2,
  Clock,
  Store,
  Loader2,
  Wand2,
  Users,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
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
  analyzeProductKeywords,
  getCategoryMeta,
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

export default function CreateCampaignModal({ onClose, onCreated, initialDraft = null }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [errors, setErrors] = useState({});
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'link'
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [linkImgBroken, setLinkImgBroken] = useState(false);
  const [selectedAltSrc, setSelectedAltSrc] = useState('');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [deadlinePreset, setDeadlinePreset] = useState('48');
  const [customDeadline, setCustomDeadline] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const fileInputRef = useRef(null);
  const { isClosing, handleClose } = useAnimatedClose(onClose, { disabled: loading });

  const [form, setForm] = useState({
    product_name: initialDraft?.title || '',
    category: initialDraft?.category || 'other',
    product_link: '',
    product_image_link: '',
    total_capacity: '',
    gross_price: '',
    retail_price: initialDraft?.estimated_unit_price
      ? String(Math.round(Number(initialDraft.estimated_unit_price) * 1.25))
      : '',
  });

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const smartMatch = useMemo(
    () => analyzeProductKeywords(form.product_name, form.category),
    [form.product_name, form.category]
  );

  // انتخاب خودکار دسته‌بندی مرتبط وقتی کاربر هنوز دسته‌بندی را دستی تغییر نداده است
  useEffect(() => {
    if (
      !categoryTouched &&
      smartMatch.matchedByKeyword &&
      smartMatch.suggestedCategory &&
      smartMatch.suggestedCategory !== form.category
    ) {
      Promise.resolve().then(() => {
        setForm((prev) => ({ ...prev, category: smartMatch.suggestedCategory }));
      });
    }
  }, [categoryTouched, smartMatch.matchedByKeyword, smartMatch.suggestedCategory, form.category]);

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

    if (name === 'category') {
      setCategoryTouched(true);
      setSelectedAltSrc('');
      setForm((p) => ({ ...p, category: value }));
      setErrors((p) => ({ ...p, category: null }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));

    if (name === 'product_name') {
      setSelectedAltSrc('');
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
        [name]: `${labelMap[name] || 'این فیلد'} فقط باید شامل عدد باشد.`,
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
      toast.error('ابتدا لینک معتبر فروشگاه را وارد کنید.');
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
      toast.success(`اطلاعات از ${data.store_label || 'فروشگاه'} دریافت شد.`);
    } catch (err) {
      toast.error(extractDrfErrors(err, 'استخراج خودکار ممکن نشد؛ عنوان را دستی وارد کنید.').message);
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
    setImageMode('upload');
    setImagePreviewUrl(URL.createObjectURL(file));
    setErrors((p) => ({ ...p, product_image: null }));
  };

  const handleClearCustomImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl('');
    setForm((p) => ({ ...p, product_image_link: '' }));
    setLinkImgBroken(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setErrors((p) => ({ ...p, product_image: null, product_image_link: null }));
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
    if (nameErr) newErrs.product_name = nameErr;

    if (!String(form.total_capacity || '').trim()) {
      newErrs.total_capacity = 'ظرفیت کل باکس الزامی است.';
    } else if (!isPureDigitsInput(form.total_capacity, { allowCommas: true })) {
      newErrs.total_capacity = 'فقط عدد صحیح وارد کنید.';
    } else {
      const capacity = Number(form.total_capacity);
      if (capacity < 2) newErrs.total_capacity = 'حداقل ۲ سهم.';
      else if (capacity > 1000) newErrs.total_capacity = 'حداکثر ۱,۰۰۰ سهم.';
    }

    if (!String(form.gross_price || '').trim()) {
      newErrs.gross_price = 'قیمت کل باکس الزامی است.';
    } else if (!isPureDigitsInput(form.gross_price, { allowCommas: true })) {
      newErrs.gross_price = 'فقط عدد صحیح وارد کنید.';
    } else {
      const price = Number(form.gross_price);
      if (price < 5000) newErrs.gross_price = 'حداقل ۵,۰۰۰ تومان.';
      else if (price > 500000000) newErrs.gross_price = 'حداکثر ۵۰۰,۰۰۰,۰۰۰ تومان.';
    }

    if (String(form.retail_price || '').trim()) {
      if (!isPureDigitsInput(form.retail_price, { allowCommas: true })) {
        newErrs.retail_price = 'فقط عدد صحیح وارد کنید.';
      } else {
        const retail = Number(form.retail_price);
        if (retail < 1000 || retail > 500000000) {
          newErrs.retail_price = 'بین ۱,۰۰۰ تا ۵۰۰,۰۰۰,۰۰۰ تومان.';
        }
      }
    }

    const linkErr = validateUrlField(form.product_link, { fieldLabel: 'لینک کالا' });
    if (linkErr) newErrs.product_link = linkErr;

    if (imageMode === 'link') {
      const imgLinkErr = validateUrlField(form.product_image_link, { fieldLabel: 'لینک تصویر' });
      if (imgLinkErr) newErrs.product_image_link = imgLinkErr;
    }

    if (deadlinePreset === 'custom') {
      if (!customDeadline) {
        newErrs.deadline = 'تاریخ و ساعت را مشخص کنید.';
      } else {
        const dt = new Date(customDeadline);
        if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now() + 5 * 60 * 1000) {
          newErrs.deadline = 'مهلت باید حداقل ۵ دقیقه بعد از الان باشد.';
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
      if (deadlineIso) formData.append('deadline', deadlineIso);

      const { data: createdCampaign } = await api.post('/campaigns/', formData);
      toast.success('باکس خرید گروهی با موفقیت منتشر شد.');
      onCreated(createdCampaign);
      onClose();
    } catch (err) {
      const { fieldErrors, message } = extractDrfErrors(err, 'خطا در انتشار باکس.');
      if (Object.keys(fieldErrors).length > 0) setErrors((prev) => ({ ...prev, ...fieldErrors }));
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
  const categoryMeta = getCategoryMeta(form.category);

  const hasUploadedPreview = Boolean(imagePreviewUrl);
  const hasValidLinkPreview = Boolean(
    imageMode === 'link' &&
      form.product_image_link.trim() &&
      isValidHttpUrl(form.product_image_link) &&
      !linkImgBroken
  );
  const hasCustomImage = hasUploadedPreview || hasValidLinkPreview;

  const activePreviewImage = hasUploadedPreview
    ? imagePreviewUrl
    : hasValidLinkPreview
    ? form.product_image_link.trim()
    : selectedAltSrc || smartMatch.src;

  const inputBase = (hasErr) =>
    `w-full h-11 px-3.5 rounded-xl border text-sm font-semibold outline-none transition-all placeholder-slate-400 ${
      hasErr
        ? 'border-rose-400 bg-rose-50/70 dark:bg-rose-950/25 focus:ring-2 focus:ring-rose-500/30'
        : 'bg-slate-50/90 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
    }`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm overflow-y-auto font-sans ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-4xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto tracking-normal"
      >
        {/* هدر ساده و مدرن */}
        <div className="sticky top-0 z-20 px-5 sm:px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
          <div className="flex gap-3 items-center min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              ساخت باکس خرید گروهی
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            aria-label="بستن مودال"
            className="btn-close-modal min-w-[40px] min-h-[40px] rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* چیدمان دو‌ستونه: فرم (راست) + کارت پیش‌نمایش زنده (چپ) */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" noValidate>
          {/* نوار پیش‌نمایش فشرده مخصوص موبایل */}
          <div className="lg:hidden flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <img
              src={activePreviewImage}
              alt={form.product_name || smartMatch.label}
              onError={(e) => {
                e.currentTarget.src = smartMatch.src;
              }}
              className="w-20 h-16 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {form.product_name.trim() || 'نام محصول'}
              </p>
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {livePrice > 0 ? `${formatPrice(livePrice)} ت / سهم` : categoryMeta.shortLabel}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-bold text-slate-600 dark:text-slate-300 underline cursor-pointer shrink-0"
                >
                  {hasCustomImage ? 'تغییر عکس' : 'آپلود عکس'}
                </button>
              </div>
              {smartMatch.matchedKeywords.length > 0 && !hasCustomImage && (
                <div className="flex flex-wrap gap-1">
                  {smartMatch.matchedKeywords.slice(0, 2).map((kw) => (
                    <span
                      key={kw}
                      className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ستون فرم (راست — ۷ ستون) */}
          <div className="lg:col-span-7 space-y-4">
            {/* نام محصول + دسته‌بندی */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-7">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  نام محصول <span className="text-rose-500">*</span>
                </label>
                <input
                  name="product_name"
                  value={form.product_name}
                  onChange={handleChange}
                  placeholder="مثال: کارتن ۳۰ عددی نودل الیت"
                  className={inputBase(errors.product_name)}
                />
                {errors.product_name && (
                  <p className="text-xs text-rose-500 font-bold mt-1">{errors.product_name}</p>
                )}
              </div>

              <div className="sm:col-span-5">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  دسته‌بندی
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className={`${inputBase(false)} cursor-pointer`}
                >
                  <option value="food">خوراکی و آشامیدنی</option>
                  <option value="cleaning">شوینده و بهداشتی</option>
                  <option value="stationery">لوازم‌التحریر</option>
                  <option value="other">متفرقه</option>
                </select>
              </div>
            </div>

            {/* ظرفیت، قیمت کل و قیمت تک‌فروشی */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  تعداد سهم <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  name="total_capacity"
                  value={formatNumericDisplay(form.total_capacity)}
                  onChange={handleNumberChange}
                  placeholder="۲۰"
                  className={`${inputBase(errors.total_capacity)} tabular-nums`}
                />
                {errors.total_capacity && (
                  <p className="text-xs text-rose-500 font-bold mt-1">{errors.total_capacity}</p>
                )}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  قیمت کل (تومان) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  name="gross_price"
                  value={formatNumericDisplay(form.gross_price)}
                  onChange={handleNumberChange}
                  placeholder="۵۰۰,۰۰۰"
                  className={`${inputBase(errors.gross_price)} tabular-nums`}
                />
                {errors.gross_price && (
                  <p className="text-xs text-rose-500 font-bold mt-1">{errors.gross_price}</p>
                )}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  قیمت تک‌فروشی
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  name="retail_price"
                  value={formatNumericDisplay(form.retail_price)}
                  onChange={handleNumberChange}
                  placeholder="اختیاری"
                  className={`${inputBase(errors.retail_price)} tabular-nums`}
                />
                {errors.retail_price && (
                  <p className="text-xs text-rose-500 font-bold mt-1">{errors.retail_price}</p>
                )}
              </div>
            </div>

            {/* مهلت زمانی */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                <Clock className="w-4 h-4 text-indigo-500" />
                مهلت تکمیل باکس
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DEADLINE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDeadlinePreset(preset.id);
                      setErrors((p) => ({ ...p, deadline: null }));
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      deadlinePreset === preset.id
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {deadlinePreset === 'custom' && (
                <input
                  type="datetime-local"
                  dir="ltr"
                  value={customDeadline}
                  onChange={(e) => {
                    setCustomDeadline(e.target.value);
                    setErrors((p) => ({ ...p, deadline: null }));
                  }}
                  className={inputBase(errors.deadline)}
                />
              )}
              {errors.deadline && (
                <p className="text-xs text-rose-500 font-bold">{errors.deadline}</p>
              )}
            </div>

            {/* مرجع قیمت فروشگاه (فشرده و تمیز) */}
            <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-indigo-500" />
                  فروشگاه مرجع (اختیاری)
                </label>
                {activeStore && activeStore.id !== 'other' && (
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold ${activeStore.badgeClass}`}>
                    <StoreLogo storeId={activeStore.id} className="w-3.5 h-3.5 rounded shrink-0" />
                    {activeStore.name}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {STORE_BRAND_LIST.map((store) => {
                  const isSelected = activeStore?.id === store.id;
                  return (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => handleSelectStore(store.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        isSelected ? store.solidClass : store.outlineClass
                      }`}
                    >
                      <StoreLogo storeId={store.id} className="w-4 h-4 shrink-0 rounded" />
                      {store.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    dir="ltr"
                    name="product_link"
                    value={form.product_link}
                    onChange={handleChange}
                    placeholder="https://www.digikala.com/product/..."
                    className={`${inputBase(errors.product_link)} pl-9 text-left`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleFetchLinkPreview}
                  disabled={fetchingPreview || !canFetchOg}
                  className="shrink-0 h-11 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {fetchingPreview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                  <span>استخراج</span>
                </button>
              </div>
              {errors.product_link && (
                <p className="text-xs text-rose-500 font-bold">{errors.product_link}</p>
              )}
            </div>

            {/* لینک تصویر (در صورت تمایل به وارد کردن URL) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                  لینک مستقیم تصویر (اختیاری)
                </label>
                {hasCustomImage && (
                  <button
                    type="button"
                    onClick={handleClearCustomImage}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    حذف تصویر دلخواه
                  </button>
                )}
              </div>
              <input
                dir="ltr"
                name="product_image_link"
                value={form.product_image_link}
                onChange={(e) => {
                  setImageMode('link');
                  handleChange(e);
                }}
                placeholder="https://example.com/photo.jpg"
                className={`${inputBase(errors.product_image_link)} text-left`}
              />
              {errors.product_image_link && (
                <p className="text-xs text-rose-500 font-bold">{errors.product_image_link}</p>
              )}
              {errors.product_image && (
                <p className="text-xs text-rose-500 font-bold">{errors.product_image}</p>
              )}
            </div>

            {/* دکمه انتشار */}
            <button
              type="submit"
              disabled={loading}
              className="btn-brand w-full min-h-[48px] h-12 rounded-xl text-sm sm:text-base font-semibold"
            >
              <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
              <span>{loading ? 'در حال انتشار...' : 'انتشار باکس'}</span>
            </button>
          </div>

          {/* ستون پیش‌نمایش زنده محصول در دسکتاپ (چپ — ۵ ستون) */}
          <aside className="hidden lg:block lg:col-span-5 sticky top-20 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                پیش‌نمایش زنده کارت
              </span>
              {smartMatch.matchedByKeyword && !hasCustomImage && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <Wand2 className="w-3 h-3" />
                  تطبیق هوشمند
                </span>
              )}
            </div>

            {/* کارت شبیه‌سازی‌شده با استایل دقیق ویترین */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-lg overflow-hidden">
              <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img
                  src={activePreviewImage}
                  alt={form.product_name || smartMatch.label}
                  onError={(e) => {
                    if (imageMode === 'link') setLinkImgBroken(true);
                    e.currentTarget.src = smartMatch.src;
                  }}
                  className="w-full h-full object-cover transition-all duration-300"
                />
                <div className="absolute top-3 right-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[11px] font-bold backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    در حال عضوگیری
                  </span>
                </div>
                {discountPct && (
                  <div className="absolute bottom-3 right-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-sm tabular-nums">
                      {formatPrice(discountPct)}٪ تخفیف
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 truncate">
                    {categoryMeta.shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{user?.dormitory_name || 'خوابگاه دانشجویی'}</span>
                  </span>
                </div>

                <h4 className="font-semibold text-base text-slate-900 dark:text-white line-clamp-2 min-h-[2.7rem] leading-snug">
                  {form.product_name.trim() || 'نام کالا را وارد کنید...'}
                </h4>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Users className="w-3.5 h-3.5" />
                      {cap > 0 ? `${formatPrice(cap)} سهم آماده` : 'ظرفیت مشخص نشده'}
                    </span>
                    <span className="font-bold">۰٪</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full w-0 rounded-full bg-indigo-600" />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 tabular-nums">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400">قیمت هر سهم</span>
                    <span className="text-lg font-bold text-slate-900 dark:text-white">
                      {livePrice > 0 ? formatPrice(livePrice) : '---'}{' '}
                      {livePrice > 0 && <span className="text-xs font-bold text-slate-500">تومان</span>}
                    </span>
                  </div>
                  <span className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                    رزرو سهم
                  </span>
                </div>
              </div>
            </div>

            {/* کلیدواژه‌های شناسایی‌شده */}
            {!hasCustomImage && smartMatch.matchedKeywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 px-1">
                {smartMatch.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            )}

            {/* انتخاب سریع بین پیشنهادهای تصویر مرتبط */}
            {!hasCustomImage && smartMatch.alternatives.length > 1 && (
              <div className="grid grid-cols-3 gap-2">
                {smartMatch.alternatives.map((altSrc) => {
                  const isActive = (selectedAltSrc || smartMatch.src) === altSrc;
                  return (
                    <button
                      key={altSrc}
                      type="button"
                      onClick={() => setSelectedAltSrc(altSrc)}
                      className={`relative aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        isActive
                          ? 'border-indigo-600 ring-2 ring-indigo-500/25'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={altSrc} alt="" className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}

            {/* دکمه آپلود تصویر دلخواه */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary flex-1 h-10 rounded-xl text-xs font-bold"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{hasUploadedPreview ? 'تغییر تصویر آپلودی' : 'آپلود تصویر دلخواه'}</span>
              </button>
              {hasCustomImage && (
                <button
                  type="button"
                  onClick={handleClearCustomImage}
                  className="h-10 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              تسویه امن امانی پس از تایید تحویل اعضا
            </p>
          </aside>
        </form>
      </motion.div>
    </motion.div>
  );
}
