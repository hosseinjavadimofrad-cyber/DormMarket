import { formatPrice, getSmartCampaignImage } from './helpers';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeChatText(input = '') {
  return String(input)
    .toLowerCase()
    .replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)))
    .replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGITS.indexOf(ch)))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/إ|أ|آ/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/\u200c/g, ' ')
    .replace(/[.,،؛:;!?؟()[\]{}"'«»/\\|_+\-=*&^%$#@~`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const QUICK_ASSISTANT_CHIPS = [
  { id: 'gateway', label: 'خطای درگاه پرداخت' },
  { id: 'escrow', label: 'چرا پولم قفل شده؟' },
  { id: 'cheap', label: 'باکس‌های ارزان' },
  { id: 'wallet', label: 'موجودی کیف پولم' },
  { id: 'repeat', label: 'لغو یا افزایش سهم' },
];

/**
 * موتور هوشمند پاسخ‌گویی، جستجوی زنده و عیب‌یابی DormMarket (کاملاً آفلاین).
 */
export function getAssistantReply(rawQuery, { user, campaigns = [] } = {}) {
  const q = normalizeChatText(rawQuery);
  const walletBalance = Number(user?.wallet_balance || 0);
  const openCampaigns = campaigns.filter(
    (c) => (c.status === 'open' || c.status === 'active') && Number(c.remaining_capacity) > 0
  );

  // ۱) خطای درگاه پرداخت / شارژ نشدن کیف پول
  if (/(درگاه|زرین|پرداخت|شارژ نشد|خطای شبکه|بانک|فیلترشکن|vpn|سندباکس|sandbox)/.test(q)) {
    return {
      text: [
        '🔍 دلیلش چیه؟',
        'وقتی اتصال به سرور آنلاین Sandbox زرین‌پال برقرار نمی‌شود، معمولاً یکی از این موارد رخ داده: قطع یا ناپایداری اینترنت، روشن بودن فیلترشکن (VPN)، اختلال موقت زرین‌پال یا بسته شدن صفحه قبل از بازگشت.',
        '',
        '✅ چطور حلش کنم؟',
        '۱. فیلترشکن را خاموش کرده و اتصال اینترنت را بررسی کنید.',
        '۲. دوباره روی «شارژ کیف پول» بزنید و تا بازگشت خودکار به سایت صبر کنید.',
        '۳. اگر در محیط تست/دفاع آفلاین هستید، پس از نمایش خطای درگاه، دکمه سبز «تست شارژ آفلاین» داخل پنجره کیف پول ظاهر می‌شود.',
      ].join('\n'),
      actions: [
        { id: 'open_wallet', label: 'باز کردن کیف پول', tone: 'primary' },
        { id: 'open_support', label: 'ثبت تیکت و ارسال به پشتیبانی', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۲) قفل شدن پول / چرا پول به حساب سرگروه نرفته؟ (Escrow)
  if (/(قفل|امانی|escrow|سرگروه نرفته|واریز نشده|تسویه|کی پول میرسه|کی واریز)/.test(q)) {
    return {
      text: [
        '🔍 دلیلش چیه؟',
        'این یک ویژگی امنیتی است نه باگ! در سیستم امانی (Escrow) DormMarket، مبلغ پرداختی خریداران تا لحظه تحویل واقعی کالا قفل می‌ماند تا هیچ دانشجویی متضرر نشود.',
        '',
        '✅ چطور تسویه انجام می‌شود؟',
        '۱. پس از تکمیل ظرفیت، سرگروه کالا را می‌خرد و دکمه «اعلام آماده تحویل» را می‌زند.',
        '۲. هر خریدار پس از دریافت سالم سهم خود، دکمه «سهمم را تحویل گرفتم» را تایید می‌کند.',
        '۳. به محض تایید اعضا، کل مبلغ به‌صورت اتمیک به کیف پول سرگروه واریز می‌شود.',
      ].join('\n'),
      actions: [
        { id: 'open_guide', label: 'مطالعه منشور امنیت (/guide)', tone: 'primary' },
        { id: 'open_dashboard', label: 'مشاهده باکس‌های من', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۳) نتوانستن رزرو سهم / کمبود موجودی
  if (/(نمی تونم رزرو|نمیتونم رزرو|خطا.*رزرو|کمبود موجودی|کافی نیست|موجودی کم|چرا رزرو نمیشه)/.test(q)) {
    return {
      text: [
        '🔍 دلیلش چیه؟',
        `موجودی فعلی کیف پول شما ${formatPrice(walletBalance)} تومان است. اگر رزرو انجام نمی‌شود، یکی از این ۳ علت وجود دارد:`,
        '• موجودی کیف پول کمتر از هزینه سهم‌های انتخابی است.',
        '• ظرفیت باقی‌مانده باکس کمتر از تعداد درخواستی شده یا پر شده است.',
        '• مهلت زمانی (Deadline) باکس به پایان رسیده است.',
        '',
        '✅ چطور حلش کنم؟',
        'کیف پول خود را شارژ کنید یا تعداد سهم کمتری از یک باکس فعال انتخاب نمایید.',
      ].join('\n'),
      actions: [
        { id: 'open_wallet', label: 'شارژ فوری کیف پول', tone: 'primary' },
        { id: 'open_support', label: 'ثبت تیکت پشتیبانی', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۴) مخفی بودن شماره تماس یا اتاق سرگروه
  if (/(شماره|موبایل|تلفن|اتاق|تماس|نمی بینم|نمیبینم|حریم خصوصی)/.test(q)) {
    return {
      text: [
        '🔍 دلیلش چیه؟',
        'طبق خط قرمز حریم خصوصی DormMarket، شماره موبایل، شماره اتاق و چت هر باکس در ویترین عمومی مخفی می‌مانند.',
        '',
        '✅ چطور ببینم؟',
        'به محض اینکه حتی ۱ سهم در همان باکس رزرو کنید، عضو تاییدشده محسوب می‌شوید و شماره تماس، شماره اتاق و گفتگوی هماهنگی برایتان باز می‌شود.',
      ].join('\n'),
      actions: [{ id: 'open_guide', label: 'مشاهده قوانین حریم خصوصی', tone: 'secondary' }],
      cards: [],
    };
  }

  // ۵) لغو باکس / افزایش سهم / رزرو مجدد
  if (/(لغو|حذف|انصراف|افزایش سهم|رزرو مجدد|دوباره رزرو|اضافه کردن سهم)/.test(q)) {
    return {
      text: [
        '🔍 قوانین لغو و افزایش سهم:',
        '• **افزایش سهم (رزرو مجدد):** تا زمانی که باکس «در حال عضوگیری» و دارای ظرفیت خالی باشد، می‌توانید دوباره روی دکمه «+ افزایش سهم» بزنید و فقط هزینه سهم‌های جدید پرداخت می‌شود.',
        '• **لغو رزرو / حذف باکس:** فقط پیش از تکمیل ظرفیت مجاز است و کل مبلغ مجموع سهم‌ها به‌صورت اتمیک به کیف پول برمی‌گردد.',
        '• پس از تکمیل ظرفیت، برای جلوگیری از ضرر اعضا، لغو یک‌طرفه بسته می‌شود و پیگیری فقط از طریق داوری پشتیبانی انجام می‌گیرد.',
      ].join('\n'),
      actions: [
        { id: 'open_dashboard', label: 'مدیریت باکس‌ها و سهام من', tone: 'primary' },
        { id: 'open_support', label: 'ثبت درخواست داوری', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۶) بازگشت وجه در انقضا
  if (/(انقضا|منقضی|پر نشد|تکمیل نشد|بازگشت وجه|برگشت پول)/.test(q)) {
    return {
      text: [
        '✅ بازگشت خودکار وجه:',
        'اگر مهلت زمانی یک باکس تمام شود و ظرفیتش پر نشده باشد، سیستم به‌صورت خودکار وضعیت باکس را به «منقضی» تغییر می‌دهد و ۱۰۰٪ مبلغ پرداختی تمام اعضا بدون هیچ کسری به کیف پولشان بازمی‌گردد.',
        'می‌توانید رسید و رکورد بازگشت وجه را در تب «تاریخچه تراکنش‌ها» در داشبورد ببینید.',
      ].join('\n'),
      actions: [{ id: 'open_transactions', label: 'تاریخچه تراکنش‌ها', tone: 'primary' }],
      cards: [],
    };
  }

  // ۷) ورود / ثبت‌نام / خطای شماره یا رمز
  if (/(ورود|ثبت نام|لاگین|رمز|پسورد|فراموش|خطای شماره|حساب)/.test(q)) {
    return {
      text: [
        '🔍 عیب‌یابی ورود و ثبت‌نام:',
        '• شماره موبایل باید ۱۱ رقمی و با `09` شروع شود (اعداد فارسی خودکار به انگلیسی تبدیل می‌شوند).',
        '• رمز عبور در ثبت‌نام باید حداقل ۸ کاراکتر و ترکیبی از حروف و عدد باشد.',
        '• اگر با پیام «شماره قبلاً ثبت شده» مواجه می‌شوید، روی تب «ورود به حساب» بزنید.',
      ].join('\n'),
      actions: [{ id: 'open_support', label: 'ثبت تیکت پشتیبانی', tone: 'secondary' }],
      cards: [],
    };
  }

  // ۸) رسید تراکنش
  if (/(رسید|فاکتور|چاپ|پرینت|تراکنش|کد پیگیری)/.test(q)) {
    return {
      text: 'برای مشاهده و چاپ رسید رسمی هر واریز، رزرو، بازگشت وجه یا تسویه، وارد «داشبورد من» ← تب «تاریخچه تراکنش‌ها» شوید و روی دکمه «رسید رسمی» کنار تراکنش بزنید.',
      actions: [{ id: 'open_transactions', label: 'باز کردن تاریخچه تراکنش‌ها', tone: 'primary' }],
      cards: [],
    };
  }

  // ۹) موجودی کیف پول / اطلاعات حساب
  if (/(موجودی|کیف پول|پولم چقدره|حساب من|پروفایل)/.test(q)) {
    return {
      text: `موجودی فعلی کیف پول شما **${formatPrice(walletBalance)} تومان** است.${
        user?.dormitory_name ? `\nخوابگاه ثبت‌شده: ${user.dormitory_name}` : ''
      }`,
      actions: [
        { id: 'open_wallet', label: 'شارژ کیف پول', tone: 'primary' },
        { id: 'open_dashboard', label: 'رفتن به داشبورد من', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۱۰) جستجوی باکس‌های ارزان / زیر بودجه مشخص
  const budgetMatch = q.match(/(?:زیر|تا|کمتر از)\s*(\d+)/);
  if (budgetMatch || /(ارزان|اقتصادی|بصرفه|به صرفه|تخفیف|داغ|نزدیک تکمیل)/.test(q)) {
    let limit = null;
    if (budgetMatch) {
      const rawNum = Number(budgetMatch[1]);
      limit = rawNum < 1000 ? rawNum * 1000 : rawNum;
    }

    let list = [...openCampaigns];
    if (limit) {
      list = list.filter((c) => Number(c.unit_price || 0) <= limit);
      list.sort((a, b) => Number(a.unit_price) - Number(b.unit_price));
    } else if (/(داغ|نزدیک تکمیل)/.test(q)) {
      list.sort((a, b) => {
        const fillA = a.total_capacity ? (a.total_capacity - a.remaining_capacity) / a.total_capacity : 0;
        const fillB = b.total_capacity ? (b.total_capacity - b.remaining_capacity) / b.total_capacity : 0;
        return fillB - fillA;
      });
    } else {
      list.sort((a, b) => Number(a.unit_price) - Number(b.unit_price));
    }

    const topCards = list.slice(0, 3).map((c) => ({
      id: c.id,
      product_name: c.product_name,
      unit_price: c.unit_price,
      remaining_capacity: c.remaining_capacity,
      image: getSmartCampaignImage(c),
      campaign: c,
    }));

    return {
      text:
        topCards.length > 0
          ? limit
            ? `${formatPrice(topCards.length)} باکس فعال با قیمت سهم تا ${formatPrice(limit)} تومان پیدا شد:`
            : 'این باکس‌های فعال بهترین قیمت یا نزدیک‌ترین ظرفیت به تکمیل را دارند:'
          : 'در حال حاضر باکس فعالی مطابق این بودجه پیدا نشد؛ می‌توانید خودتان یک باکس جدید بسازید!',
      actions:
        topCards.length === 0
          ? [{ id: 'open_create', label: 'ساخت باکس جدید', tone: 'primary' }]
          : [],
      cards: topCards,
    };
  }

  // ۱۱) جستجوی زنده کالا بر اساس عنوان/دسته در ویترین
  const tokens = q
    .split(' ')
    .filter((t) => t.length >= 2 && !['داری', 'دارین', 'هست', 'باکس', 'خرید', 'میخوام', 'چی', 'کجا'].includes(t));
  if (tokens.length > 0) {
    const matched = openCampaigns
      .filter((c) => {
        const hay = normalizeChatText(`${c.product_name || ''} ${c.category || ''} ${c.leader_dorm || ''}`);
        return tokens.some((tok) => hay.includes(tok));
      })
      .slice(0, 3)
      .map((c) => ({
        id: c.id,
        product_name: c.product_name,
        unit_price: c.unit_price,
        remaining_capacity: c.remaining_capacity,
        image: getSmartCampaignImage(c),
        campaign: c,
      }));

    if (matched.length > 0) {
      return {
        text: `این باکس‌های فعال مرتبط با «${rawQuery.trim()}» در ویترین پیدا شدند:`,
        actions: [],
        cards: matched,
      };
    }
  }

  // پاسخ پیش‌فرض هوشمند + پیشنهاد تیکت
  return {
    text: [
      'متوجه سوال دقیق شما نشدم، اما می‌توانم در این موارد فوراً کمکتان کنم:',
      '• عیب‌یابی خطای درگاه زرین‌پال و کمبود موجودی',
      '• توضیح قفل امانی (Escrow)، حریم خصوصی و بازگشت وجه',
      '• جستجوی زنده کالا (مثلاً: «نودل»، «قهوه»، «زیر ۵۰ هزار تومان»)',
      '',
      'اگر مشکل برطرف نشد، مستقیماً یک تیکت برای پشتیبانی ثبت کنید:',
    ].join('\n'),
    actions: [
      { id: 'open_support', label: 'ثبت تیکت و ارسال به پشتیبانی', tone: 'primary' },
      { id: 'open_guide', label: 'راهنما و امنیت', tone: 'secondary' },
    ],
    cards: [],
  };
}
