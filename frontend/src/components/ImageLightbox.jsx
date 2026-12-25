import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import useAnimatedClose, { MODAL_BACKDROP_TRANSITION } from '../hooks/useAnimatedClose';

export default function ImageLightbox({ src, alt = 'تصویر کالا', caption = '', onClose }) {
  const [scale, setScale] = useState(1);
  const { isClosing, handleClose } = useAnimatedClose(onClose, { listenEscape: false });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(2.6, Number((s + 0.35).toFixed(2))));
      if (e.key === '-') setScale((s) => Math.max(1, Number((s - 0.35).toFixed(2))));
      if (e.key === '0') setScale(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  if (!src) return null;

  const zoomIn = () => setScale((s) => Math.min(2.6, Number((s + 0.35).toFixed(2))));
  const zoomOut = () => setScale((s) => Math.max(1, Number((s - 0.35).toFixed(2))));
  const resetZoom = () => setScale(1);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-[70] bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 tracking-normal ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      {/* نوار کنترل زوم بالای صفحه */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-3 text-white z-10">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold truncate">{alt}</p>
          {caption && <p className="text-[11px] text-slate-300 truncate">{caption}</p>}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={zoomOut}
            disabled={scale <= 1}
            title="کوچک‌نمایی (-)"
            aria-label="کوچک‌نمایی"
            className="btn-icon-soft w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white border border-white/15"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold tabular-nums min-w-[56px] text-center">
            {Math.round(scale * 100).toLocaleString('fa-IR')}٪
          </span>

          <button
            type="button"
            onClick={zoomIn}
            disabled={scale >= 2.6}
            title="بزرگ‌نمایی (+)"
            aria-label="بزرگ‌نمایی"
            className="btn-icon-soft w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white border border-white/15"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {scale > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              title="بازنشانی زوم"
              aria-label="بازنشانی زوم"
              className="btn-icon-soft w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            title="بستن (ESC)"
            aria-label="بستن نمایش تمام‌صفحه"
            className="btn-close-modal-dark w-9 h-9 rounded-xl mr-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ناحیه نمایش تصویر */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
        className="flex-1 w-full flex items-center justify-center overflow-auto py-4"
      >
        <motion.img
          src={src}
          alt={alt}
          onClick={() => (scale > 1 ? resetZoom() : zoomIn())}
          animate={{ scale: isClosing ? 0.94 : scale, opacity: isClosing ? 0 : 1 }}
          transition={isClosing ? MODAL_BACKDROP_TRANSITION : { type: 'spring', stiffness: 260, damping: 24 }}
          className={`max-h-[78vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl border border-white/15 select-none ${
            scale > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
        />
      </div>

      <p className="text-[11px] text-slate-400">
        روی عکس کلیک کنید تا بزرگ‌نمایی شود • برای خروج کلید ESC را بزنید
      </p>
    </motion.div>
  );
}
