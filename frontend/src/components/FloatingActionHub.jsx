import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import {
  Sparkles,
  Plus,
  Wallet,
  Compass,
  MousePointer2,
  ArrowUp,
  Search,
  Headphones,
  X,
} from 'lucide-react';

export default function FloatingActionHub({
  onOpenCreate,
  onOpenWallet,
  onOpenTour,
  onOpenSupport,
  onOpenCommandPalette,
  customCursorEnabled,
  onToggleCustomCursor,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const hubRef = useRef(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - doc.clientHeight;
      const current = window.scrollY || doc.scrollTop || 0;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, current / maxScroll)) : 0;
      setScrollPct(Math.round(ratio * 100));
      setShowScrollTop(current > 280);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (hubRef.current && !hubRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scrollPct / 100) * circumference;

  return (
    <>
      {/* نوار باریک گرادینت پیشرفت اسکرول در بالاترین لبه صفحه */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress, transformOrigin: '100% 50%' }}
        className="fixed top-0 inset-x-0 h-[3px] z-[90] bg-gradient-to-l from-indigo-600 via-violet-500 to-amber-400 pointer-events-none"
      />

      {/* هاب شناور دسترسی سریع (با فاصله ایمن از منوی پایین موبایل) */}
      <div
        ref={hubRef}
        className="fixed left-4 bottom-20 md:bottom-6 z-40 flex flex-col items-start gap-2.5 tracking-normal"
      >
        {/* منوی بازشوی سریع */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="w-56 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-2xl p-2 space-y-1"
            >
              <p className="px-2.5 py-1 text-[10px] font-extrabold text-slate-400 dark:text-slate-500">
                دسترسی سریع هوشمند
              </p>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCreate?.();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Plus className="w-3.5 h-3.5" />
                </span>
                <span>ساخت سریع باکس جدید</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenWallet?.();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Wallet className="w-3.5 h-3.5" />
                </span>
                <span>شارژ کیف پول (زرین‌پال)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCommandPalette?.();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <span>جستجوی سریع</span>
                </span>
                <kbd
                  dir="ltr"
                  className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9px] font-bold text-slate-500"
                >
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenTour?.();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <Compass className="w-3.5 h-3.5" />
                </span>
                <span>تور راهنمای ۴ مرحله‌ای</span>
              </button>

              {onOpenSupport && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSupport();
                  }}
                  className="w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Headphones className="w-3.5 h-3.5" />
                  </span>
                  <span>پشتیبانی و گزارش تخلف</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleCustomCursor?.()}
                className="hidden md:flex w-full px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <MousePointer2 className="w-3.5 h-3.5" />
                  </span>
                  <span>کرسر اختصاصی</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    customCursorEnabled
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {customCursorEnabled ? 'روشن' : 'خاموش'}
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ردیف دکمه‌های شناور: بازگشت به بالا با حلقه پیشرفت + دکمه اصلی هاب */}
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setMenuOpen((o) => !o)}
            title="ابزارهای سریع DormMarket"
            aria-label="ابزارهای سریع"
            aria-expanded={menuOpen}
            className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center cursor-pointer border border-white/20"
          >
            <motion.span
              animate={{ rotate: menuOpen ? 90 : 0 }}
              transition={{ duration: 0.2 }}
              className="inline-flex"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </motion.span>
          </motion.button>

          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.92 }}
                onClick={scrollToTop}
                title={`بازگشت به بالای صفحه (${scrollPct.toLocaleString('fa-IR')}٪)`}
                aria-label="بازگشت به بالای صفحه"
                className="relative w-11 h-11 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700 shadow-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400 cursor-pointer"
              >
                <svg
                  viewBox="0 0 44 44"
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                >
                  <circle
                    cx="22"
                    cy="22"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="text-slate-200/70 dark:text-slate-800"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    className="text-indigo-600 dark:text-indigo-400 transition-all duration-150"
                  />
                </svg>
                <ArrowUp className="w-4 h-4 relative z-10" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
