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
  const str = String(numericString);
  const stripped = toEnglishDigits(str.replace(/[,٬]/g, ''));
  if (!/^\d+$/.test(stripped)) {
    return str;
  }
  const num = Number(stripped);
  return Number.isNaN(num) ? str : num.toLocaleString('fa-IR');
};

export const isPureDigitsInput = (rawValue, { allowCommas = true } = {}) => {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return true;
  const source = allowCommas ? String(rawValue).replace(/[,٬]/g, '') : String(rawValue);
  if (source === '') return true;
  return /^\d+$/.test(toEnglishDigits(source));
};

export const normalizeStrictDigits = (rawValue, { allowCommas = true, maxDigits = 12 } = {}) => {
  const str = String(rawValue ?? '');
  const source = allowCommas ? str.replace(/[,٬]/g, '') : str;
  if (source === '') {
    return { isValidType: true, rawDisplay: '', cleanDigits: '', error: '' };
  }
  const en = toEnglishDigits(source);
  if (!/^\d+$/.test(en)) {
    return {
      isValidType: false,
      rawDisplay: str,
      cleanDigits: '',
      error: 'فقط وارد کردن عدد مجاز است (حروف و کاراکترهای غیرعددی مجاز نیستند).',
    };
  }
  const sliced = en.slice(0, maxDigits);
  return {
    isValidType: true,
    rawDisplay: sliced,
    cleanDigits: sliced,
    error: '',
  };
};

const PERSIAN_LATIN_LETTERS_RE =
  /^[a-zA-Z\u0621-\u063A\u0641-\u0655\u067E\u0686\u0698\u06A9\u06AF\u06CC\u06BE\u06AA\u06C0\u06D2\s\u200c]+$/;

const LETTER_CHAR_GLOBAL_RE =
  /[a-zA-Z\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u06BE\u06AA\u06C0\u06D2]/g;

export const validateLettersOnlyField = (
  rawValue,
  { fieldLabel = 'این فیلد', required = true, minLength = 2 } = {}
) => {
  const str = String(rawValue ?? '');
  const trimmed = str.trim();
  if (!trimmed) {
    return required ? `وارد کردن ${fieldLabel} الزامی است.` : '';
  }
  if (/[0-9۰-۹٠-٩]/.test(str)) {
    return `${fieldLabel} فقط باید شامل حروف باشد؛ وارد کردن عدد مجاز نیست.`;
  }
  if (!PERSIAN_LATIN_LETTERS_RE.test(str)) {
    return `${fieldLabel} فقط باید شامل حروف فارسی یا انگلیسی و فاصله باشد.`;
  }
  if (trimmed.replace(/\s+/g, ' ').length < minLength) {
    return `${fieldLabel} باید حداقل ${minLength.toLocaleString('fa-IR')} حرف باشد.`;
  }
  return '';
};

export const validateProductNameField = (rawValue, { required = true } = {}) => {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return required ? 'وارد کردن نام محصول الزامی است.' : '';
  }
  if (/^[0-9۰-۹٠-٩\s.,/_-]+$/.test(trimmed)) {
    return 'نام محصول نمی‌تواند فقط عدد باشد؛ لطفاً نام واقعی کالا را وارد کنید.';
  }
  const lettersCount = (trimmed.match(LETTER_CHAR_GLOBAL_RE) || []).length;
  if (lettersCount < 2) {
    return 'نام محصول باید حداقل شامل ۲ حرف فارسی یا انگلیسی معتبر باشد.';
  }
  if (trimmed.length > 255) {
    return 'نام محصول نباید بیشتر از ۲۵۵ کاراکتر باشد.';
  }
  return '';
};

export const isAdminUser = (user) => Boolean(user && (user.is_staff || user.is_superuser));

export const ACCENT_THEMES = [
  { id: 'indigo', label: 'نیلی', desc: 'پیش‌فرض مدرن', swatch: '#4f46e5', secondary: '#7c3aed' },
  { id: 'emerald', label: 'زمردی', desc: 'سبز بانشاط', swatch: '#059669', secondary: '#0d9488' },
  { id: 'sky', label: 'اقیانوسی', desc: 'آبی شفاف', swatch: '#0284c7', secondary: '#0891b2' },
  { id: 'rose', label: 'یاقوتی', desc: 'سرخ پرانرژی', swatch: '#e11d48', secondary: '#db2777' },
];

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

/**
 * تبدیل آدرس‌های مدیای محلی به مسیر نسبی /media/... تا روی هر دامنه یا IP شبکه
 * (dormmarket.local، localhost:5173 یا گوشی روی Wi-Fi) از طریق پراکسی Vite بدون خطا لود شود.
 */
export const resolveMediaUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  const localMediaMatch = trimmed.match(/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::8000)?(\/media\/.+)$/i);
  if (localMediaMatch) {
    return localMediaMatch[1];
  }
  return trimmed;
};

const SMART_PRODUCT_RULES = [
  {
    src: '/images/products/noodles.jpg',
    label: 'نودل و ماکارونی',
    keywords: [
      'نودل', 'نودالیت', 'ماکارونی', 'پاستا', 'اسپاگتی', 'لازانیا', 'رشته', 'سوپ',
      'noodle', 'ramen', 'pasta', 'spaghetti', 'macaroni',
    ],
  },
  {
    src: '/images/products/tea-herbal.jpg',
    label: 'چای و دمنوش',
    keywords: ['چای', 'دمنوش', 'تی بگ', 'تی‌بگ', 'زعفران', 'هل', 'آویشن', 'tea', 'herbal'],
  },
  {
    src: '/images/products/coffee-tea.jpg',
    label: 'قهوه و نسکافه',
    keywords: [
      'قهوه', 'نسکافه', 'اسپرسو', 'کافی', 'کاپوچینو', 'لاته', 'موکا', 'هات چاکلت', 'شکلات داغ',
      'coffee', 'nescafe', 'espresso', 'cappuccino', 'latte', 'mocha',
    ],
  },
  {
    src: '/images/products/snacks.jpg',
    label: 'تنقلات و میان‌وعده',
    keywords: [
      'چیپس', 'پفک', 'کرانچی', 'بیسکویت', 'بیسکوییت', 'شکلات', 'کیک', 'کلوچه', 'ویفر',
      'پاستیل', 'تخمه', 'آجیل', 'پسته', 'بادام', 'لواشک', 'اسنک', 'کراکر', 'پاپ کورن', 'پاپ‌کورن',
      'تنقلات', 'چوب شور', 'پرتزل', 'chip', 'snack', 'biscuit', 'cookie', 'chocolate', 'cake', 'wafer', 'nuts',
    ],
  },
  {
    src: '/images/products/dairy-breakfast.jpg',
    label: 'لبنیات و صبحانه',
    keywords: [
      'شیر', 'ماست', 'پنیر', 'کره', 'خامه', 'تخم مرغ', 'تخم‌مرغ', 'دوغ', 'کشک', 'عسل', 'مربا',
      'حلوا', 'صبحانه', 'لبنیات', 'milk', 'yogurt', 'cheese', 'butter', 'egg', 'honey', 'dairy', 'breakfast',
    ],
  },
  {
    src: '/images/products/drinks.jpg',
    label: 'نوشیدنی و آبمیوه',
    keywords: [
      'آبمیوه', 'آب‌میوه', 'نوشابه', 'دلستر', 'ماءالشعیر', 'آب معدنی', 'انرژی زا', 'انرژی‌زا',
      'شربت', 'آیس تی', 'رانی', 'ساندیس', 'نوشیدنی', 'juice', 'soda', 'cola', 'water', 'drink', 'beverage',
    ],
  },
  {
    src: '/images/products/canned-groceries.jpg',
    label: 'خواربار و کنسرو',
    keywords: [
      'تن ماهی', 'ماهی', 'کنسرو', 'لوبیا', 'عدسی', 'خوراک', 'روغن', 'برنج', 'رب', 'گوجه',
      'حبوبات', 'عدس', 'نخود', 'سویا', 'شکر', 'قند', 'نمک', 'ادویه', 'خرما', 'زیتون', 'سس',
      'کچاپ', 'مایونز', 'خواربار', 'سوپرمارکت', 'tuna', 'canned', 'rice', 'oil', 'grocery', 'sugar', 'beans', 'sauce',
    ],
  },
  {
    src: '/images/products/tissue.jpg',
    label: 'دستمال کاغذی و توالت',
    keywords: [
      'دستمال', 'توالت', 'حوله‌ای', 'حوله ای', 'کلینکس', 'کاغذی',
      'tissue', 'napkin', 'toilet', 'paper towel',
    ],
  },
  {
    src: '/images/products/personal-care.jpg',
    label: 'مراقبت شخصی و بهداشتی',
    keywords: [
      'شامپو', 'صابون', 'خمیردندان', 'خمیر دندان', 'مسواک', 'نخ دندان', 'دهانشویه', 'دهان‌شویه',
      'ژل شستشو', 'مام', 'دئودورانت', 'بادی اسپلش', 'کرم', 'لوسیون', 'ضدآفتاب', 'ضد آفتاب',
      'تیغ', 'ژیلت', 'بهداشتی', 'shampoo', 'soap', 'toothpaste', 'toothbrush', 'deodorant', 'lotion', 'skincare',
    ],
  },
  {
    src: '/images/products/detergent.jpg',
    label: 'شوینده و نظافت',
    keywords: [
      'ظرفشویی', 'لباسشویی', 'پودر', 'تاید', 'مشکین', 'وایتکس', 'سفیدکننده', 'جرم گیر', 'جرم‌گیر',
      'شیشه پاک', 'شیشه‌پاک', 'اسپری', 'اسکاچ', 'کیسه زباله', 'شوینده', 'نظافت', 'مایع',
      'detergent', 'bleach', 'cleaner', 'dishwash', 'laundry', 'spray',
    ],
  },
  {
    src: '/images/products/stationery.jpg',
    label: 'لوازم‌التحریر و مطالعه',
    keywords: [
      'دفتر', 'دفترچه', 'خودکار', 'روان نویس', 'روان‌نویس', 'مداد', 'اتود', 'پاک کن', 'پاک‌کن',
      'تراش', 'ماژیک', 'هایلایتر', 'کاغذ', 'آچهار', 'a4', 'زونکن', 'پوشه', 'کلاسور', 'منگنه',
      'چسب', 'خط کش', 'خط‌کش', 'جزوه', 'کتاب', 'تحریر', 'notebook', 'pen', 'pencil', 'paper',
      'marker', 'highlighter', 'folder', 'stationery',
    ],
  },
  {
    src: '/images/products/dorm-essentials.jpg',
    label: 'لوازم کاربردی خوابگاه',
    keywords: [
      'سه راهی', 'سه‌راهی', 'محافظ', 'لامپ', 'چراغ', 'کتری', 'چای ساز', 'فلاسک', 'ماگ', 'لیوان',
      'قاشق', 'چنگال', 'بشقاب', 'قابلمه', 'ماهیتابه', 'چوب لباسی', 'رخت آویز', 'قفل', 'حوله',
      'ملحفه', 'روبالشی', 'پتو', 'سبد', 'نظم دهنده', 'کابل', 'شارژر', 'پاوربانک',
      'lamp', 'kettle', 'mug', 'extension', 'power', 'cable', 'charger', 'dorm', 'pillow',
    ],
  },
];

const CATEGORY_SMART_DEFAULTS = {
  food: { src: '/images/products/canned-groceries.jpg', label: 'خوراکی و خواربار' },
  cleaning: { src: '/images/products/detergent.jpg', label: 'شوینده و بهداشتی' },
  stationery: { src: '/images/products/stationery.jpg', label: 'لوازم‌التحریر' },
  other: { src: '/images/products/dorm-essentials.jpg', label: 'لوازم خوابگاه' },
};

const normalizePersianText = (text = '') =>
  String(text)
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const matchSmartProductImage = (title = '', category = 'other') => {
  const normalized = normalizePersianText(title);
  if (normalized) {
    for (const rule of SMART_PRODUCT_RULES) {
      if (rule.keywords.some((kw) => normalized.includes(normalizePersianText(kw)))) {
        return { src: rule.src, label: rule.label, matchedByKeyword: true };
      }
    }
  }
  const catFallback = CATEGORY_SMART_DEFAULTS[category] || CATEGORY_SMART_DEFAULTS.other;
  return { src: catFallback.src, label: catFallback.label, matchedByKeyword: false };
};

export const getSmartFallbackImage = (campaignOrTitle, category = 'other') => {
  if (campaignOrTitle && typeof campaignOrTitle === 'object') {
    const title = campaignOrTitle.product_name || campaignOrTitle.title || '';
    return matchSmartProductImage(title, campaignOrTitle.category).src;
  }
  return matchSmartProductImage(campaignOrTitle || '', category).src;
};

/**
 * انتخاب هوشمند تصویر کالا:
 * ۱) تصویر آپلودشده یا لینک اختصاصی معتبر کمپین
 * ۲) تحلیل کلیدواژه‌های نام کالا (فارسی/انگلیسی) مستقل از دسته‌بندی
 * ۳) تصویر پیش‌فرض هوشمند مرتبط با دسته‌بندی
 */
export const getSmartCampaignImage = (campaign) => {
  if (!campaign) return CATEGORY_SMART_DEFAULTS.other.src;
  const custom = resolveMediaUrl(campaign.image_url || campaign.product_image_link);
  if (custom) return custom;
  return getSmartFallbackImage(campaign);
};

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
  if (!value || !String(value).trim()) return true;
  const trimmed = String(value).trim();
  if (/\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return true;
    const parts = host.split('.');
    return parts.length >= 2 && parts.every((p) => p.length > 0) && parts[parts.length - 1].length >= 2;
  } catch {
    return false;
  }
};

export const validateUrlField = (rawValue, { fieldLabel = 'لینک', required = false } = {}) => {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return required ? `وارد کردن ${fieldLabel} الزامی است.` : '';
  }
  if (!isValidHttpUrl(trimmed)) {
    return `فرمت ${fieldLabel} معتبر نیست؛ باید با http:// یا https:// و دامنه معتبر شروع شود.`;
  }
  return '';
};

export const STORE_BRANDS = {
  digikala: {
    id: 'digikala',
    name: 'دیجی‌کالا',
    domain: 'digikala.com',
    baseUrl: 'https://www.digikala.com/search/?q=',
    placeholder: 'https://www.digikala.com/product/dkp-...',
    badgeClass:
      'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80',
    solidClass: 'bg-gradient-to-l from-rose-600 to-red-500 text-white shadow-sm shadow-rose-500/20',
    outlineClass:
      'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/40',
    dotClass: 'bg-rose-500',
  },
  basalam: {
    id: 'basalam',
    name: 'باسلام',
    domain: 'basalam.com',
    baseUrl: 'https://basalam.com/s?q=',
    placeholder: 'https://basalam.com/.../product/...',
    badgeClass:
      'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 border border-orange-200/80 dark:border-orange-800/80',
    solidClass: 'bg-gradient-to-l from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/20',
    outlineClass:
      'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-800/80 hover:bg-orange-50 dark:hover:bg-orange-950/40',
    dotClass: 'bg-orange-500',
  },
  torob: {
    id: 'torob',
    name: 'ترب',
    domain: 'torob.com',
    baseUrl: 'https://torob.com/search/?query=',
    placeholder: 'https://torob.com/p/...',
    badgeClass:
      'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200/80 dark:border-red-800/80',
    solidClass: 'bg-gradient-to-l from-red-600 to-rose-600 text-white shadow-sm shadow-red-500/20',
    outlineClass:
      'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/80 hover:bg-red-50 dark:hover:bg-red-950/40',
    dotClass: 'bg-red-500',
  },
  snappmarket: {
    id: 'snappmarket',
    name: 'اسنپ‌مارکت',
    domain: 'snapp.market',
    baseUrl: 'https://snapp.market/search?query=',
    placeholder: 'https://snapp.market/products/...',
    badgeClass:
      'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/80',
    solidClass: 'bg-gradient-to-l from-blue-600 to-cyan-500 text-white shadow-sm shadow-blue-500/20',
    outlineClass:
      'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/40',
    dotClass: 'bg-blue-500',
  },
  other: {
    id: 'other',
    name: 'فروشگاه مرجع',
    domain: '',
    baseUrl: '',
    placeholder: 'https://...',
    badgeClass:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80',
    solidClass: 'bg-indigo-600 text-white',
    outlineClass:
      'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/40',
    dotClass: 'bg-indigo-500',
  },
};

export const STORE_BRAND_LIST = [
  STORE_BRANDS.digikala,
  STORE_BRANDS.basalam,
  STORE_BRANDS.torob,
  STORE_BRANDS.snappmarket,
];

export const parseStoreLinkMeta = (rawUrl) => {
  if (!rawUrl || !String(rawUrl).trim()) {
    return { store: null, cleanUrl: '', retailPrice: null };
  }
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { store: null, cleanUrl: '', retailPrice: null };
    }
    const host = parsed.hostname.toLowerCase();
    let store = STORE_BRANDS.other;
    if (host === 'digikala.com' || host.endsWith('.digikala.com')) {
      store = STORE_BRANDS.digikala;
    } else if (host === 'basalam.com' || host.endsWith('.basalam.com')) {
      store = STORE_BRANDS.basalam;
    } else if (host === 'torob.com' || host.endsWith('.torob.com')) {
      store = STORE_BRANDS.torob;
    } else if (
      host === 'snapp.market' ||
      host.endsWith('.snapp.market') ||
      host === 'snappmarket.com' ||
      host.endsWith('.snappmarket.com')
    ) {
      store = STORE_BRANDS.snappmarket;
    }

    let retailPrice = null;
    if (parsed.hash) {
      const hashMatch = parsed.hash.match(/dm_retail=(\d+)/);
      if (hashMatch) {
        const val = Number(hashMatch[1]);
        if (val > 0 && val <= 500_000_000) {
          retailPrice = val;
        }
      }
    }

    const cleanParsed = new URL(parsed.toString());
    if (cleanParsed.hash && cleanParsed.hash.includes('dm_retail=')) {
      cleanParsed.hash = '';
    }

    return {
      store,
      cleanUrl: cleanParsed.toString(),
      retailPrice,
    };
  } catch {
    return { store: null, cleanUrl: '', retailPrice: null };
  }
};

export const attachRetailPriceToUrl = (rawUrl, retailPrice) => {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const numPrice = Number(retailPrice || 0);
    if (numPrice >= 1000 && numPrice <= 500_000_000) {
      parsed.hash = `dm_retail=${Math.round(numPrice)}`;
    } else if (parsed.hash && parsed.hash.includes('dm_retail=')) {
      parsed.hash = '';
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
};

export const computeDiscountPercent = (unitPrice, retailPrice) => {
  const unit = Number(unitPrice || 0);
  const retail = Number(retailPrice || 0);
  if (unit <= 0 || retail <= unit) return null;
  const pct = Math.round(((retail - unit) / retail) * 100);
  return pct >= 1 && pct <= 95 ? pct : null;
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
