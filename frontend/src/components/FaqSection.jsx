import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    id: 'escrow',
    question: 'پرداخت امانی (Escrow) در DormMarket چطور امنیت پول من را تضمین می‌کند؟',
    answer:
      'هنگامی که سهمی از یک باکس رزرو می‌کنید، مبلغ از کیف پول شما کسر شده اما تا زمان تحویل واقعی کالا به حساب سرگروه واریز نمی‌شود. وجه در حساب امانی پلتفرم قفل می‌ماند و تنها پس از تایید دریافت کالا توسط خریداران، به‌صورت اتمیک با سرگروه تسویه می‌گردد.',
  },
  {
    id: 'expiry',
    question: 'اگر ظرفیت باکس تا پایان مهلت زمانی پر نشود یا سرگروه آن را لغو کند چه می‌شود؟',
    answer:
      'در صورت پایان مهلت زمانی (Deadline) یا لغو باکس پیش از تکمیل ظرفیت، وضعیت باکس به‌صورت خودکار تغییر کرده و ۱۰۰٪ مبلغ پرداختی تمام اعضا بدون هیچ کسری به کیف پولشان بازگردانده می‌شود و رکورد «بازگشت وجه» در دفتر کل تراکنش‌ها ثبت می‌گردد.',
  },
  {
    id: 'privacy',
    question: 'آیا شماره موبایل و شماره اتاق من برای همه کاربران سایت قابل مشاهده است؟',
    answer:
      'خیر؛ برای حفظ کامل حریم خصوصی دانشجویان، در ویترین عمومی فقط نام و نام خوابگاه نمایش داده می‌شود. شماره موبایل، شماره اتاق و گفتگوی هماهنگی (چت باکس) صرفاً برای خریداران فعال همان باکس و سرگروه قابل دسترسی است.',
  },
  {
    id: 'settlement',
    question: 'مبلغ جمع‌آوری‌شده چه زمانی به کیف پول سرگروه واریز می‌شود؟',
    answer:
      'پس از تکمیل ظرفیت، سرگروه کالا را خریداری کرده و وضعیت باکس را به «آماده تحویل» تغییر می‌دهد. سپس هر عضو پس از تحویل گرفتن سهم خود دکمه «سهمم را تحویل گرفتم» را می‌زند؛ به محض تایید تحویل، کل مبلغ جمع‌آوری‌شده یک‌جا و بدون امکان تکرار به کیف پول سرگروه واریز می‌شود.',
  },
  {
    id: 'stores',
    question: 'اتصال و مقایسه قیمت با دیجی‌کالا، باسلام، ترب و اسنپ‌مارکت چطور کار می‌کند؟',
    answer:
      'سرگروه هنگام ساخت باکس می‌تواند لینک کالا در این ۴ فروشگاه معتبر را وارد کند تا نام و تصویر محصول خودکار استخراج شود. همچنین با ثبت قیمت تک‌فروشی مرجع، درصد تخفیف خرید عمده و لینک مستقیم استعلام قیمت روی کارت باکس نمایش داده می‌شود.',
  },
  {
    id: 'reviews',
    question: 'چه کسانی اجازه ثبت امتیاز ستاره‌ای و نظر در صفحه باکس‌ها را دارند؟',
    answer:
      'فقط خریداران واقعی همان باکس که سهم خود را رزرو کرده و دریافت فیزیکی کالا را تایید کرده‌اند می‌توانند امتیاز اعتماد (۱ تا ۵ ستاره) و نظر خود را با نشان رسمی «خریدار تاییدشده» ثبت کنند.',
  },
];

export default function FaqSection() {
  const [openId, setOpenId] = useState('escrow');

  return (
    <motion.section
      id="faq-section"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28 }}
      className="scroll-mt-24 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 tracking-normal"
    >
      <div className="flex items-center gap-3 mb-5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/25">
          <HelpCircle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
            سوالات متداول دانشجویان
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
            پاسخ شفاف به پرسش‌های رایج درباره امنیت مالی، حریم خصوصی و نحوه تحویل در خوابگاه
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-2xl bg-white dark:bg-slate-900 border transition-all overflow-hidden ${
                isOpen
                  ? 'border-indigo-400 dark:border-indigo-600 shadow-md shadow-indigo-500/8'
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenId((prev) => (prev === item.id ? '' : item.id))}
                aria-expanded={isOpen}
                className="w-full px-4 py-4 text-right flex items-center justify-between gap-3 cursor-pointer"
              >
                <span className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                  {item.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    isOpen
                      ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <p className="px-4 pb-4 pt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                      {item.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
