import { useEffect, useMemo, useRef } from 'react';
import { Flame, Package } from 'lucide-react';
import {
  formatPrice,
  getSmartCampaignImage,
  getSmartFallbackImage,
} from '../utils/helpers';

const MARQUEE_SPEED_PX_PER_SEC = 50;

/**
 * نوار زنده و بی‌نهایت «در آستانه تکمیل» با موتور ریاضی requestAnimationFrame + ResizeObserver.
 * با تکرار پایه (حداقل ۱۰ کارت در هر نیم‌ریل) و محاسبه دقیق باقیمانده (offset % halfWidth)،
 * حرکت همیشه پیوسته، بدون پرش و بدون حتی یک لحظه خالی ماندن باقی می‌ماند.
 */
export default function UrgentBoxesTicker({ campaigns = [], onSelect }) {
  const trackRef = useRef(null);
  const groupRef = useRef(null);
  const pausedRef = useRef(false);

  // تضمین حداقل ۱۰ کارت در هر گروه پایه تا عرض نیم‌ریل همیشه بیشتر از عرض صفحه باشد
  const groupItems = useMemo(() => {
    if (!Array.isArray(campaigns) || campaigns.length === 0) return [];
    const repeatCount = Math.max(1, Math.ceil(10 / campaigns.length));
    return Array.from({ length: repeatCount }, () => campaigns).flat();
  }, [campaigns]);

  useEffect(() => {
    const trackEl = trackRef.current;
    const groupEl = groupRef.current;
    if (!trackEl || !groupEl || groupItems.length === 0) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      trackEl.style.transform = 'translate3d(0px, 0, 0)';
      return undefined;
    }

    let halfWidth = groupEl.offsetWidth || 0;
    let offset = 0;
    let lastTs = null;
    let rafId = null;

    const measure = () => {
      const nextWidth = groupEl.offsetWidth;
      if (nextWidth > 0) {
        halfWidth = nextWidth;
        offset = offset % halfWidth;
      }
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(groupEl);

    const step = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (halfWidth <= 0) {
        measure();
      }

      if (!pausedRef.current && halfWidth > 0) {
        offset = (offset + MARQUEE_SPEED_PX_PER_SEC * dt) % halfWidth;
        trackEl.style.transform = `translate3d(${-offset}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [groupItems]);

  if (groupItems.length === 0) return null;

  const pauseTicker = () => {
    pausedRef.current = true;
  };
  const resumeTicker = () => {
    pausedRef.current = false;
  };

  const renderGroup = (copyIdx) => (
    <div
      key={`urgent-group-${copyIdx}`}
      ref={copyIdx === 0 ? groupRef : undefined}
      aria-hidden={copyIdx === 1}
      className="flex shrink-0 items-center gap-2.5 pr-2.5"
    >
      {groupItems.map((camp, idx) => {
        const thumb = getSmartCampaignImage(camp) || getSmartFallbackImage(camp);
        return (
          <button
            key={`urgent-${copyIdx}-${idx}-${camp.id}`}
            type="button"
            dir="rtl"
            tabIndex={copyIdx === 1 ? -1 : 0}
            onClick={() => onSelect?.(camp)}
            className="shrink-0 group flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-xl bg-white dark:bg-slate-900/90 border border-amber-200/75 dark:border-slate-700/75 hover:border-orange-400 dark:hover:border-orange-500/70 shadow-2xs hover:shadow-sm transition-all cursor-pointer"
          >
            {thumb ? (
              <img
                src={thumb}
                alt={camp.product_name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-7 h-7 rounded-lg object-cover shrink-0"
              />
            ) : (
              <span className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/70 text-orange-600 flex items-center justify-center shrink-0">
                <Package className="w-3.5 h-3.5" />
              </span>
            )}
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[185px] sm:max-w-[230px] truncate group-hover:text-orange-600 dark:group-hover:text-orange-300 transition-colors">
              {camp.product_name}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-300 text-[11px] font-semibold tabular-nums whitespace-nowrap">
              فقط {formatPrice(camp._rem)} سهم
            </span>
            <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {formatPrice(camp.unit_price)} ت
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      role="region"
      aria-label="باکس‌های در آستانه تکمیل"
      className="relative rounded-2xl bg-gradient-to-l from-amber-50/95 via-orange-50/65 to-white dark:from-amber-950/35 dark:via-orange-950/15 dark:to-[#10182B] border border-amber-200/80 dark:border-amber-800/50 px-3 sm:px-3.5 py-2 flex items-center gap-2.5 sm:gap-3 overflow-hidden shadow-2xs"
    >
      {/* برچسب ثابت‌شده در سمت راست نوار */}
      <div className="relative z-10 shrink-0 flex items-center gap-1.5 pl-3 border-l border-amber-200/80 dark:border-amber-800/60">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
        </span>
        <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400 fill-orange-500/20 shrink-0" />
        <span className="text-xs font-bold text-orange-900 dark:text-orange-200 whitespace-nowrap">
          در آستانه تکمیل
        </span>
      </div>

      {/* ناحیه متحرک با محوشدگی نرم لبه‌ها و لوپ ریاضی بی‌نهایت */}
      <div
        dir="ltr"
        onMouseEnter={pauseTicker}
        onMouseLeave={resumeTicker}
        onTouchStart={pauseTicker}
        onTouchEnd={resumeTicker}
        onTouchCancel={resumeTicker}
        onFocus={pauseTicker}
        onBlur={resumeTicker}
        className="dm-urgent-marquee-mask relative flex-1 min-w-0 overflow-hidden"
      >
        <div ref={trackRef} className="flex w-max items-center will-change-transform">
          {renderGroup(0)}
          {renderGroup(1)}
        </div>
      </div>
    </div>
  );
}
