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
