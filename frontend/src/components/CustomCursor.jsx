import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, [role="button"], .cursor-pointer';

function isDesktopMouseEnvironment() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  const isSmallViewport = window.innerWidth < 1024;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasTouchSupport = 'ontouchstart' in window;
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    !isSmallViewport &&
    !isCoarsePointer &&
    !hasTouchSupport &&
    isFinePointer &&
    !prefersReducedMotion
  );
}

export default function CustomCursor({ enabledByUser = true }) {
  const [deviceCapable, setDeviceCapable] = useState(false);
  const [touchDetected, setTouchDetected] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 420, damping: 28, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 420, damping: 28, mass: 0.4 });

  const dotX = useSpring(mouseX, { stiffness: 900, damping: 38, mass: 0.2 });
  const dotY = useSpring(mouseY, { stiffness: 900, damping: 38, mass: 0.2 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const finePointer = window.matchMedia('(pointer: fine)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateCapability = () => {
      setDeviceCapable(isDesktopMouseEnvironment());
    };
    const handleFirstTouch = () => {
      setTouchDetected(true);
      setVisible(false);
    };

    updateCapability();

    window.addEventListener('resize', updateCapability, { passive: true });
    window.addEventListener('touchstart', handleFirstTouch, { passive: true, once: true });
    finePointer.addEventListener?.('change', updateCapability);
    coarsePointer.addEventListener?.('change', updateCapability);
    reducedMotion.addEventListener?.('change', updateCapability);

    return () => {
      window.removeEventListener('resize', updateCapability);
      window.removeEventListener('touchstart', handleFirstTouch);
      finePointer.removeEventListener?.('change', updateCapability);
      coarsePointer.removeEventListener?.('change', updateCapability);
      reducedMotion.removeEventListener?.('change', updateCapability);
    };
  }, []);

  const enabled = deviceCapable && !touchDetected && enabledByUser;

  useEffect(() => {
    if (!enabled) return undefined;

    const handleMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);
    };

    const handleOver = (e) => {
      const target = e.target;
      if (target && typeof target.closest === 'function') {
        setHovered(Boolean(target.closest(INTERACTIVE_SELECTOR)));
      }
    };

    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);
    const handleLeave = () => setVisible(false);
    const handleEnter = () => setVisible(true);

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mouseover', handleOver, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleLeave);
    document.documentElement.addEventListener('mouseenter', handleEnter);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseover', handleOver);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.documentElement.removeEventListener('mouseleave', handleLeave);
      document.documentElement.removeEventListener('mouseenter', handleEnter);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none"
    >
      {/* حلقه هاله‌ای نرم */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.84 : hovered ? 1.5 : 1,
        }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className={`pointer-events-none fixed top-0 left-0 w-8 h-8 rounded-full border transition-colors duration-200 ${
          hovered
            ? 'border-indigo-500/80 dark:border-amber-300/80 bg-indigo-500/12 dark:bg-amber-300/12 shadow-[0_0_18px_rgba(99,102,241,0.28)]'
            : 'border-indigo-500/45 dark:border-indigo-300/45 bg-indigo-500/5'
        }`}
      />

      {/* نقطه مرکزی دقیق */}
      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 1.3 : hovered ? 0.65 : 1,
        }}
        transition={{ duration: 0.12 }}
        className={`pointer-events-none fixed top-0 left-0 w-2 h-2 rounded-full transition-colors duration-150 ${
          hovered
            ? 'bg-amber-500 dark:bg-amber-300'
            : 'bg-indigo-600 dark:bg-indigo-400'
        }`}
      />
    </div>
  );
}
