export const toEnglishDigits = (value = '') =>
  String(value)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

export const parseNumericInput = (value = '') =>
  toEnglishDigits(value).replace(/\D/g, '');

export const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export const formatNumericDisplay = (numericString) => {
  if (numericString === '' || numericString === null || numericString === undefined) {
    return '';
  }
  const num = Number(numericString);
  return Number.isNaN(num) ? '' : num.toLocaleString('fa-IR');
};

export const isAdminUser = (user) => Boolean(user && (user.is_staff || user.is_superuser));

export const formatPersianDateTime = (isoString) => {
  if (!isoString) return '---';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '---';
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return new Date(isoString).toLocaleString('fa-IR');
  }
};

export const CAMPAIGN_STATUS_META = {
  open: {
    label: 'در حال عضوگیری',
    dotClass: 'bg-indigo-500',
    badgeClass:
      'bg-white/92 dark:bg-slate-900/90 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80',
    softClass:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70',
  },
  active: {
    label: 'در حال عضوگیری',
    dotClass: 'bg-indigo-500',
    badgeClass:
      'bg-white/92 dark:bg-slate-900/90 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80',
    softClass:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70',
  },
  completed: {
    label: 'تکمیل ظرفیت',
    dotClass: 'bg-emerald-500',
    badgeClass:
      'bg-white/92 dark:bg-slate-900/90 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80',
    softClass:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70',
  },
  ready_for_pickup: {
    label: 'آماده تحویل',
    dotClass: 'bg-sky-500',
    badgeClass:
      'bg-white/92 dark:bg-slate-900/90 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/80',
    softClass:
      'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70',
  },
  delivered: {
    label: 'تحویل و تسویه‌شده',
    dotClass: 'bg-teal-500',
    badgeClass:
      'bg-white/92 dark:bg-slate-900/90 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/80',
    softClass:
      'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/70',
  },
  expired: {
    label: 'منقضی‌شده',
    dotClass: 'bg-slate-400',
    badgeClass:
      'bg-white/92 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700',
    softClass:
      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700',
  },
};

export const getCampaignStatusMeta = (status) =>
  CAMPAIGN_STATUS_META[status] || CAMPAIGN_STATUS_META.open;

export const CATEGORY_DEFAULT_IMAGES = {
  food: '/images/cat-food.jpg',
  cleaning: '/images/cat-cleaning.jpg',
  stationery: '/images/cat-stationery.jpg',
  other: '/images/cat-other.jpg',
};

export const CATEGORY_META = {
  food: {
    label: 'خوراکی و آشامیدنی',
    shortLabel: 'خوراکی',
    gradient: 'from-amber-100 via-orange-50 to-rose-100 dark:from-amber-950/60 dark:via-slate-900 dark:to-rose-950/40',
    iconColor: 'text-amber-500 dark:text-amber-400',
  },
  cleaning: {
    label: 'شوینده و بهداشتی',
    shortLabel: 'شوینده',
    gradient: 'from-sky-100 via-cyan-50 to-indigo-100 dark:from-sky-950/60 dark:via-slate-900 dark:to-indigo-950/40',
    iconColor: 'text-sky-500 dark:text-sky-400',
  },
  stationery: {
    label: 'لوازم‌التحریر',
    shortLabel: 'لوازم‌التحریر',
    gradient: 'from-emerald-100 via-teal-50 to-sky-100 dark:from-emerald-950/60 dark:via-slate-900 dark:to-teal-950/40',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
  },
  other: {
    label: 'متفرقه و خوابگاهی',
    shortLabel: 'متفرقه',
    gradient: 'from-violet-100 via-indigo-50 to-fuchsia-100 dark:from-violet-950/60 dark:via-slate-900 dark:to-fuchsia-950/40',
    iconColor: 'text-indigo-500 dark:text-indigo-400',
  },
};

export const getCategoryDefaultImage = (category) =>
  CATEGORY_DEFAULT_IMAGES[category] || CATEGORY_DEFAULT_IMAGES.other;

export const getCategoryMeta = (category) =>
  CATEGORY_META[category] || CATEGORY_META.other;

export const WALLET_TX_META = {
  topup: {
    label: 'شارژ زرین‌پال',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    amountClass: 'text-emerald-600 dark:text-emerald-400',
  },
  reserve: {
    label: 'رزرو سهم باکس',
    badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800',
    amountClass: 'text-rose-600 dark:text-rose-400',
  },
  refund: {
    label: 'بازگشت وجه',
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800',
    amountClass: 'text-sky-600 dark:text-sky-400',
  },
  payout: {
    label: 'تسویه سرگروه',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
    amountClass: 'text-amber-600 dark:text-amber-400',
  },
};

export const isValidHttpUrl = (value) => {
  if (!value || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const ENGLISH_ERROR_MAP = [
  [/no active account found with the given credentials/i, 'شماره موبایل یا رمز عبور اشتباه است.'],
  [/this field is required/i, 'پر کردن این فیلد الزامی است.'],
  [/this field may not be blank/i, 'این فیلد نمی‌تواند خالی باشد.'],
  [/enter a valid url/i, 'لطفاً یک لینک معتبر با شروع http:// یا https:// وارد کنید.'],
  [/a valid integer is required/i, 'لطفاً یک عدد صحیح معتبر وارد کنید.'],
  [/already exists/i, 'این مقدار قبلاً در سیستم ثبت شده است.'],
  [/ensure this field has at least (\d+) characters/i, 'تعداد کاراکترهای واردشده کمتر از حد مجاز است.'],
  [/ensure this field has no more than (\d+) characters/i, 'تعداد کاراکترهای واردشده بیش از حد مجاز است.'],
  [/ensure this value is greater than or equal to/i, 'مقدار واردشده کمتر از حداقل مجاز است.'],
  [/ensure this value is less than or equal to/i, 'مقدار واردشده بیشتر از حداکثر مجاز است.'],
  [/token not valid|authentication credentials were not provided/i, 'نشست کاربری شما معتبر نیست؛ لطفاً دوباره وارد شوید.'],
  [/you do not have permission/i, 'شما مجوز انجام این عملیات را ندارید.'],
  [/not found/i, 'مورد درخواستی یافت نشد.'],
];

export const translateServerMessage = (rawMsg) => {
  if (!rawMsg) return '';
  const text = String(rawMsg).trim();
  for (const [pattern, faText] of ENGLISH_ERROR_MAP) {
    if (pattern.test(text)) {
      return faText;
    }
  }
  return text;
};

/**
 * استخراج خطاهای فیلدی و پیام کلی فارسی از پاسخ خطای Axios / DRF
 */
export const extractDrfErrors = (err, fallbackMessage = 'خطایی در ارتباط با سرور رخ داد.') => {
  const data = err?.response?.data;
  const fieldErrors = {};

  if (!data) {
    return { fieldErrors, message: fallbackMessage };
  }

  if (typeof data === 'string') {
    return { fieldErrors, message: translateServerMessage(data) || fallbackMessage };
  }

  if (typeof data.detail === 'string') {
    return { fieldErrors, message: translateServerMessage(data.detail) || fallbackMessage };
  }

  const collectedMessages = [];

  for (const [key, val] of Object.entries(data)) {
    const items = Array.isArray(val) ? val : [val];
    const translated = items
      .filter((item) => item !== null && item !== undefined && String(item).trim() !== '')
      .map((item) => translateServerMessage(item));

    if (translated.length > 0) {
      const joined = translated.join(' ');
      if (key !== 'non_field_errors' && key !== 'detail') {
        fieldErrors[key] = joined;
      }
      collectedMessages.push(joined);
    }
  }

  return {
    fieldErrors,
    message: collectedMessages[0] || fallbackMessage,
  };
};
