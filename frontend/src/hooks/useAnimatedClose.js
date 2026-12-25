import { useState, useRef, useCallback, useEffect } from 'react';

export const MODAL_EXIT_DURATION = 240;
export const MODAL_BACKDROP_TRANSITION = { duration: 0.24, ease: 'easeOut' };
export const MODAL_PANEL_TRANSITION = { duration: 0.25, ease: [0.22, 1, 0.36, 1] };
export const DRAWER_PANEL_TRANSITION = { duration: 0.25, ease: [0.22, 1, 0.36, 1] };

/**
 * هوک سبک و استاندارد برای اجرای انیمیشن خروج نرم (Exit Transition)
 * پیش از حذف کامپوننت از DOM با پشتیبانی کامل از کلید Escape و prefers-reduced-motion.
 */
export default function useAnimatedClose(
  onClose,
  { duration = MODAL_EXIT_DURATION, disabled = false, listenEscape = true } = {}
) {
  const [isClosing, setIsClosing] = useState(false);
  const timerRef = useRef(null);
  const closingRef = useRef(false);

  const handleClose = useCallback(() => {
    if (disabled || closingRef.current) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || duration <= 0) {
      onClose?.();
      return;
    }

    closingRef.current = true;
    setIsClosing(true);
    timerRef.current = setTimeout(() => {
      onClose?.();
    }, duration);
  }, [onClose, duration, disabled]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!listenEscape) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listenEscape, handleClose]);

  return { isClosing, handleClose };
}
