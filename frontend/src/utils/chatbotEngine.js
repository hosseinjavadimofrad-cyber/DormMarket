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
  { id: 'escrow', label: 'نحوه تسویه امانی' },
  { id: 'cheap', label: 'باکس‌های ارزان' },
  { id: 'wallet', label: 'موجودی کیف پول' },
  { id: 'repeat', label: 'لغو یا افزایش سهم' },
];

export function getAssistantReply(rawQuery, { user, campaigns = [] } = {}) {
  const q = normalizeChatText(rawQuery);
  const walletBalance = Number(user?.wallet_balance || 0);
  const openCampaigns = campaigns.filter(
    (c) => (c.status === 'open' || c.status === 'active') && Number(c.remaining_capacity) > 0
  );

  // ۱) خطای درگاه پرداخت
  if (/(درگاه|زرین|پرداخت|شارژ نشد|خطای شبکه|بانک|فیلترشکن|vpn|سندباکس|sandbox)/.test(q)) {
    return {
      text: [
        'اگر اتصال به درگاه آزمایشی زرین‌پال برقرار نشد، معمولاً به دلیل فیلترشکن (VPN) یا اختلال موقت سرور سندباکس است.',
        '۱. فیلترشکن را خاموش کنید و مجدد تلاش نمایید.',
        '۲. در صورت تداوم خطای درگاه، گزینه «تست شارژ محلی» درون پنجره کیف پول فعال می‌شود.',
      ].join('\n'),
      actions: [
        { id: 'open_wallet', label: 'باز کردن کیف پول', tone: 'primary' },
        { id: 'open_support', label: 'ثبت گزارش مشکل', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۲) چرخه امانی (Escrow)
  if (/(قفل|امانی|escrow|سرگروه نرفته|واریز نشده|تسویه|کی پول میرسه|کی واریز)/.test(q)) {
    return {
      text: [
        'در چرخه امانی DormMarket، مبلغ سهم‌ها تا تحویل واقعی کالا نزد سامانه نگه داشته می‌شود:',
        '۱. پس از تکمیل ظرفیت، سرگروه کالا را خریداری و وضعیت را به «آماده تحویل» تغییر می‌دهد.',
        '۲. پس از تایید دریافت کالا توسط خریداران، کل مبلغ به‌صورت یکجا به کیف پول سرگروه واریز می‌شود.',
      ].join('\n'),
      actions: [
        { id: 'open_guide', label: 'راهنمای چرخه امانی', tone: 'primary' },
        { id: 'open_dashboard', label: 'باکس‌های من', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۳) مشکل در رزرو سهم
  if (/(نمی تونم رزرو|نمیتونم رزرو|خطا.*رزرو|کمبود موجودی|کافی نیست|موجودی کم|چرا رزرو نمیشه)/.test(q)) {
    if (!user) {
      return {
        text: 'برای رزرو سهم لازم است ابتدا وارد حساب کاربری خود شوید. در صفحه ورود، حساب‌های آزمایشی برای بررسی سریع نیز قرار دارند.',
        actions: [{ id: 'open_login', label: 'ورود به حساب', tone: 'primary' }],
        cards: [],
      };
    }
    return {
      text: [
        `موجودی فعلی کیف پول شما ${formatPrice(walletBalance)} تومان است.`,
        'عدم امکان رزرو معمولاً به یکی از این دلایل است: کمبود موجودی کیف پول، پر شدن ظرفیت باکس یا پایان مهلت زمانی.',
      ].join('\n'),
      actions: [
        { id: 'open_wallet', label: 'شارژ کیف پول', tone: 'primary' },
        { id: 'open_support', label: 'ثبت گزارش مشکل', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۴) حریم خصوصی شماره تماس و اتاق
  if (/(شماره|موبایل|تلفن|اتاق|تماس|نمی بینم|نمیبینم|حریم خصوصی)/.test(q)) {
    return {
      text: 'برای حفظ حریم خصوصی، شماره تماس، شماره اتاق و چت هر باکس در نمای عمومی مخفی است و فقط پس از رزرو سهم برای اعضای همان باکس نمایش داده می‌شود.',
      actions: [{ id: 'open_guide', label: 'قوانین حریم خصوصی', tone: 'secondary' }],
      cards: [],
    };
  }

  // ۵) لغو یا افزایش سهم
  if (/(لغو|حذف|انصراف|افزایش سهم|رزرو مجدد|دوباره رزرو|اضافه کردن سهم)/.test(q)) {
    return {
      text: [
        'افزایش سهم: تا زمانی که باکس باز و دارای ظرفیت باشد، می‌توانید سهم خود را افزایش دهید و فقط مبلغ سهم جدید کسر می‌شود.',
        'لغو رزرو: پیش از تکمیل ظرفیت مجاز است و کل مبلغ به کیف پول بازمی‌گردد. پس از تکمیل ظرفیت، پیگیری از طریق پشتیبانی انجام می‌شود.',
      ].join('\n'),
      actions: [
        { id: 'open_dashboard', label: 'مدیریت سهام من', tone: 'primary' },
        { id: 'open_support', label: 'ثبت درخواست پشتیبانی', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۶) بازگشت وجه در انقضا
  if (/(انقضا|منقضی|پر نشد|تکمیل نشد|بازگشت وجه|برگشت پول)/.test(q)) {
    return {
      text: 'در صورت پایان مهلت زمانی بدون تکمیل ظرفیت، باکس به‌صورت خودکار منقضی می‌شود و کل مبلغ پرداختی اعضا بدون کسر به کیف پول بازگردانده می‌شود.',
      actions: [{ id: 'open_transactions', label: 'مشاهده تراکنش‌ها', tone: 'primary' }],
      cards: [],
    };
  }

  // ۷) ورود و ثبت‌نام
  if (/(ورود|ثبت نام|لاگین|رمز|پسورد|فراموش|خطای شماره|حساب)/.test(q)) {
    return {
      text: [
        'شماره موبایل باید ۱۱ رقمی و با 09 شروع شود و رمز عبور ثبت‌نام حداقل ۸ کاراکتر ترکیبی از حروف و عدد باشد.',
        'برای بررسی سریع سامانه می‌توانید از دکمه‌های حساب آزمایشی دانشجو یا مدیر در صفحه ورود استفاده کنید.',
      ].join('\n'),
      actions: [{ id: 'open_support', label: 'ثبت تیکت پشتیبانی', tone: 'secondary' }],
      cards: [],
    };
  }

  // ۸) رسید تراکنش
  if (/(رسید|فاکتور|چاپ|پرینت|تراکنش|کد پیگیری)/.test(q)) {
    return {
      text: 'در بخش «داشبورد من» و تب «تراکنش‌ها»، دکمه «رسید رسمی» در کنار هر ردیف مالی برای مشاهده و چاپ قرار دارد.',
      actions: [{ id: 'open_transactions', label: 'مشاهده تراکنش‌ها', tone: 'primary' }],
      cards: [],
    };
  }

  // ۹) موجودی کیف پول
  if (/(موجودی|کیف پول|پولم چقدره|حساب من|پروفایل)/.test(q)) {
    if (!user) {
      return {
        text: 'برای مشاهده موجودی کیف پول و تراکنش‌ها وارد حساب کاربری خود شوید.',
        actions: [{ id: 'open_login', label: 'ورود به حساب', tone: 'primary' }],
        cards: [],
      };
    }
    return {
      text: `موجودی فعلی کیف پول شما ${formatPrice(walletBalance)} تومان است.${
        user?.dormitory_name ? `\nخوابگاه ثبت‌شده: ${user.dormitory_name}` : ''
      }`,
      actions: [
        { id: 'open_wallet', label: 'شارژ کیف پول', tone: 'primary' },
        { id: 'open_dashboard', label: 'داشبورد من', tone: 'secondary' },
      ],
      cards: [],
    };
  }

  // ۱۰) جستجوی باکس‌های ارزان یا زیر بودجه مشخص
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
            ? `${formatPrice(topCards.length)} باکس فعال تا سقف ${formatPrice(limit)} تومان:`
            : 'باکس‌های فعال پیشنهادی:'
          : 'باکس فعالی در این بازه قیمتی ثبت نشده است.',
      actions:
        topCards.length === 0
          ? [{ id: 'open_create', label: 'ساخت باکس جدید', tone: 'primary' }]
          : [],
      cards: topCards,
    };
  }

  // ۱۱) جستجوی زنده کالا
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
        text: `باکس‌های فعال مرتبط با «${rawQuery.trim()}»:`,
        actions: [],
        cards: matched,
      };
    }
  }

  return {
    text: [
      'می‌توانید نام کالا (مثلاً «نودل»، «قهوه» یا «زیر ۵۰ هزار تومان») را جستجو کنید یا درباره پرداخت، امانی و حریم خصوصی بپرسید.',
      'در صورت نیاز به پیگیری مستقیم، تیکت پشتیبانی ثبت کنید.',
    ].join('\n'),
    actions: [
      { id: 'open_support', label: 'ثبت تیکت پشتیبانی', tone: 'primary' },
      { id: 'open_guide', label: 'راهنمای سامانه', tone: 'secondary' },
    ],
    cards: [],
  };
}
