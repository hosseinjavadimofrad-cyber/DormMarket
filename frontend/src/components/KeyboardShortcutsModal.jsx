import { motion } from 'framer-motion';
import { Keyboard, X, Search, Plus, Sun, HelpCircle, CornerDownLeft } from 'lucide-react';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';

const SHORTCUTS = [
  {
    keys: ['Ctrl', 'K'],
    label: 'باز کردن جستجو و فرمان سریع',
    desc: 'جستجو در باکس‌ها، پرش به دسته‌ها و اجرای اکشن‌ها',
    icon: Search,
    badgeClass: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
  },
  {
    keys: ['N'],
    label: 'ساخت باکس گروهی جدید',
    desc: 'باز شدن سریع فرم ثبت کمپین (خارج از فیلدهای متنی)',
    icon: Plus,
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
  },
  {
    keys: ['D'],
    label: 'تغییر فوری تم تاریک / روشن',
    desc: 'سوییچ آنی بین حالت روز و شب بدون کلیک',
    icon: Sun,
    badgeClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300',
  },
  {
    keys: ['?'],
    label: 'نمایش راهنمای میانبرهای کیبورد',
    desc: 'باز و بسته کردن همین پنجره راهنما',
    icon: HelpCircle,
    badgeClass: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400',
  },
  {
    keys: ['ESC'],
    label: 'بستن پنجره یا منوی فعال',
    desc: 'بستن مودال‌ها، پنل اعلان‌ها و لایت‌باکس تصاویر',
    icon: CornerDownLeft,
    badgeClass: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
  },
];

export default function KeyboardShortcutsModal({ onClose }) {
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden tracking-normal"
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                میانبرهای سریع کیبورد DormMarket
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                کاربری سریع‌تر در دسکتاپ بدون تداخل با تایپ در فرم‌ها
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن راهنمای میانبرها"
            className="btn-close-modal w-8.5 h-8.5 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5">
          {SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.keys.join('+')}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.badgeClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div dir="ltr" className="flex items-center gap-1 shrink-0">
                  {item.keys.map((k, idx) => (
                    <span key={k} className="inline-flex items-center gap-1">
                      <kbd className="min-w-[28px] px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold text-center shadow-2xs">
                        {k}
                      </kbd>
                      {idx < item.keys.length - 1 && (
                        <span className="text-[10px] text-slate-400 font-bold">+</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
