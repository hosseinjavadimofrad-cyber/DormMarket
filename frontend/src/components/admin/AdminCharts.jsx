import { useMemo, useState } from 'react';
import { BarChart3, PieChart, Layers } from 'lucide-react';
import { formatPrice, getCampaignStatusMeta } from '../../utils/helpers';

const SVG_FONT_STYLE = {
  fontFamily: "'Estedad FD', 'Vazirmatn FD', 'Vazirmatn', system-ui, sans-serif",
};

const METRIC_CONFIG = [
  {
    key: 'total_volume',
    label: 'کل گردش',
    color: '#6366f1',
    colorEnd: '#8b5cf6',
    activePill:
      'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30 border-transparent',
    softBg:
      'bg-indigo-100/90 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-500/35',
  },
  {
    key: 'topup',
    label: 'شارژ زرین‌پال',
    color: '#10b981',
    colorEnd: '#0d9488',
    activePill:
      'bg-gradient-to-l from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/30 border-transparent',
    softBg:
      'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-500/35',
  },
  {
    key: 'reserve',
    label: 'رزرو سهم',
    color: '#f43f5e',
    colorEnd: '#ec4899',
    activePill:
      'bg-gradient-to-l from-rose-600 to-pink-600 text-white shadow-md shadow-rose-500/30 border-transparent',
    softBg:
      'bg-rose-100/90 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200 border border-rose-200/80 dark:border-rose-500/35',
  },
  {
    key: 'payout',
    label: 'تسویه سرگروه',
    color: '#f59e0b',
    colorEnd: '#ea580c',
    activePill:
      'bg-gradient-to-l from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/30 border-transparent',
    softBg:
      'bg-amber-100/90 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200 border border-amber-200/80 dark:border-amber-500/35',
  },
  {
    key: 'refund',
    label: 'بازگشت وجه',
    color: '#0ea5e9',
    colorEnd: '#06b6d4',
    activePill:
      'bg-gradient-to-l from-sky-600 to-cyan-600 text-white shadow-md shadow-sky-500/30 border-transparent',
    softBg:
      'bg-sky-100/90 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200 border border-sky-200/80 dark:border-sky-500/35',
  },
];

const CATEGORY_COLORS = {
  food: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    bar: 'bg-gradient-to-l from-amber-500 to-orange-400',
    border: 'border-amber-200/80 dark:border-amber-500/30',
    activeBg: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-300 dark:border-amber-500/50',
    badge: 'bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  },
  cleaning: {
    stroke: '#0ea5e9',
    dot: 'bg-sky-500',
    bar: 'bg-gradient-to-l from-sky-500 to-cyan-400',
    border: 'border-sky-200/80 dark:border-sky-500/30',
    activeBg: 'bg-sky-50/90 dark:bg-sky-950/35 border-sky-300 dark:border-sky-500/50',
    badge: 'bg-sky-100/90 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  },
  stationery: {
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    bar: 'bg-gradient-to-l from-emerald-500 to-teal-400',
    border: 'border-emerald-200/80 dark:border-emerald-500/30',
    activeBg: 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-500/50',
    badge: 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  other: {
    stroke: '#8b5cf6',
    dot: 'bg-violet-500',
    bar: 'bg-gradient-to-l from-violet-500 to-indigo-500',
    border: 'border-violet-200/80 dark:border-violet-500/30',
    activeBg: 'bg-violet-50/90 dark:bg-violet-950/35 border-violet-300 dark:border-violet-500/50',
    badge: 'bg-violet-100/90 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
  },
};

const STATUS_BAR_COLORS = {
  open: 'bg-gradient-to-l from-indigo-500 to-violet-500',
  completed: 'bg-gradient-to-l from-emerald-500 to-teal-500',
  ready_for_pickup: 'bg-gradient-to-l from-sky-500 to-cyan-500',
  delivered: 'bg-gradient-to-l from-teal-500 to-emerald-500',
  expired: 'bg-slate-400 dark:bg-slate-500',
};

const formatJalaliShortDay = (isoDate) => {
  if (!isoDate) return '---';
  try {
    const date = new Date(`${isoDate}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return isoDate;
  }
};

const formatJalaliFullDay = (isoDate) => {
  if (!isoDate) return '---';
  try {
    const date = new Date(`${isoDate}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return isoDate;
  }
};

const formatCompactAxis = (val) => {
  const num = Number(val || 0);
  if (num === 0) return '۰';
  if (num >= 1_000_000) {
    const millions = num / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? millions.toLocaleString('fa-IR')
      : millions.toLocaleString('fa-IR', { maximumFractionDigits: 1 });
    return `${formatted} م`;
  }
  if (num >= 1_000) {
    const thousands = Math.round(num / 1_000);
    return `${thousands.toLocaleString('fa-IR')} ه‍`;
  }
  return num.toLocaleString('fa-IR');
};

export function FinancialTrendChart({ data = [] }) {
  const [metricKey, setMetricKey] = useState('total_volume');
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, data.length - 1));
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const activeMetric = METRIC_CONFIG.find((m) => m.key === metricKey) || METRIC_CONFIG[0];

  const safeActiveIndex =
    data.length > 0 ? Math.min(Math.max(activeIndex, 0), data.length - 1) : 0;

  const { totalMetricSum, maxValue, points, yTicks } = useMemo(() => {
    const values = data.map((d) => Number(d[metricKey] || 0));
    const sum = values.reduce((acc, v) => acc + v, 0);
    const rawMax = Math.max(...values, 0);
    const niceMax = rawMax > 0 ? Math.ceil(rawMax / 10_000) * 10_000 : 100_000;

    const plotLeft = 56;
    const plotRight = 600;
    const plotTop = 26;
    const plotBottom = 184;
    const plotHeight = plotBottom - plotTop;
    const count = Math.max(data.length, 1);
    const step = (plotRight - plotLeft) / count;

    const pts = data.map((item, idx) => {
      const val = Number(item[metricKey] || 0);
      const ratio = niceMax > 0 ? val / niceMax : 0;
      const barHeight = Math.max(val > 0 ? 6 : 0, ratio * plotHeight);
      const cx = plotLeft + step * idx + step / 2;
      const y = plotBottom - barHeight;
      return {
        ...item,
        index: idx,
        value: val,
        cx,
        y,
        barHeight,
        barWidth: Math.min(36, step * 0.48),
        slotX: plotLeft + step * idx,
        slotWidth: step,
        shortLabel: formatJalaliShortDay(item.date),
      };
    });

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
      value: Math.round(niceMax * fraction),
      y: plotBottom - fraction * plotHeight,
    }));

    return {
      totalMetricSum: sum,
      maxValue: rawMax,
      points: pts,
      yTicks: ticks,
    };
  }, [data, metricKey]);

  const selectedDay = data[safeActiveIndex] || null;
  const hoveredPoint = hoveredIndex !== null ? points[hoveredIndex] || null : null;

  const linePath =
    points.length > 1
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].cx.toFixed(1)} 184 L ${points[0].cx.toFixed(1)} 184 Z`
      : '';

  return (
    <div className="rounded-3xl bg-white dark:bg-[#10182B] border border-indigo-200/70 dark:border-indigo-500/25 p-5 sm:p-6 shadow-md shadow-indigo-950/[0.04] dark:shadow-black/30 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              روند گردش مالی ۷ روز اخیر
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1">
              <span>مجموع دوره ({activeMetric.label}):</span>
              <span className="font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1">
                <span dir="ltr" className="inline-block tabular-nums">
                  {formatPrice(totalMetricSum)}
                </span>
                <span>تومان</span>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* دکمه‌های Pill رنگی و چشم‌گیر تغییر شاخص نمودار */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {METRIC_CONFIG.map((metric) => {
          const isSelected = metric.key === metricKey;
          return (
            <button
              key={metric.key}
              type="button"
              onClick={() => setMetricKey(metric.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 cursor-pointer ${
                isSelected
                  ? metric.activePill
                  : 'bg-slate-100/90 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: isSelected ? '#ffffff' : metric.color }}
              />
              {metric.label}
            </button>
          );
        })}
      </div>

      {/* بوم SVG واکنش‌گرا همراه با تولتیپ شناور خوانا هنگام هاور */}
      <div
        className="relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-slate-50/90 to-white dark:from-slate-950/70 dark:to-slate-900/50 border border-slate-200/70 dark:border-slate-800 px-2 pt-3 pb-1"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {hoveredPoint && (
          <div
            className="pointer-events-none absolute z-20 px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xl border border-white/15 dark:border-slate-300 text-[11px] font-bold whitespace-nowrap transition-all duration-150"
            style={{
              left: `${Math.min(82, Math.max(18, (hoveredPoint.cx / 620) * 100))}%`,
              top: '10px',
              transform: 'translateX(-50%)',
            }}
          >
            <span className="opacity-80 ml-1.5">{hoveredPoint.shortLabel}:</span>
            <span dir="ltr" className="inline-block tabular-nums">
              {formatPrice(hoveredPoint.value)}
            </span>{' '}
            <span>تومان</span>
          </div>
        )}

        <div dir="ltr" className="w-full">
          <svg
            viewBox="0 0 620 222"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`نمودار ${activeMetric.label} در ۷ روز گذشته`}
          >
            <defs>
              <linearGradient id={`areaGrad-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={activeMetric.color} stopOpacity="0.32" />
                <stop offset="100%" stopColor={activeMetric.colorEnd} stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={`barGrad-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={activeMetric.color} stopOpacity="1" />
                <stop offset="100%" stopColor={activeMetric.colorEnd} stopOpacity="0.82" />
              </linearGradient>
              <linearGradient id={`barGradMuted-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={activeMetric.color} stopOpacity="0.58" />
                <stop offset="100%" stopColor={activeMetric.colorEnd} stopOpacity="0.28" />
              </linearGradient>
            </defs>

            {/* خطوط افقی راهنما و محور Y */}
            {yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1="56"
                  y1={tick.y}
                  x2="600"
                  y2={tick.y}
                  stroke="currentColor"
                  className="text-slate-200/90 dark:text-slate-800"
                  strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x="48"
                  y={tick.y + 4}
                  textAnchor="end"
                  style={SVG_FONT_STYLE}
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-semibold tabular-nums"
                >
                  {formatCompactAxis(tick.value)}
                </text>
              </g>
            ))}

            {/* ناحیه و خط روند */}
            {maxValue > 0 && areaPath && (
              <path d={areaPath} fill={`url(#areaGrad-${metricKey})`} />
            )}

            {/* ستون‌های روزانه با گرادیان پررنگ */}
            {points.map((pt) => {
              const isActive = pt.index === safeActiveIndex;
              return (
                <g
                  key={pt.date}
                  className="cursor-pointer"
                  onMouseEnter={() => {
                    setActiveIndex(pt.index);
                    setHoveredIndex(pt.index);
                  }}
                  onClick={() => setActiveIndex(pt.index)}
                >
                  <rect
                    x={pt.slotX}
                    y="16"
                    width={pt.slotWidth}
                    height="198"
                    fill={isActive ? activeMetric.color : 'transparent'}
                    fillOpacity={isActive ? '0.08' : '0'}
                    rx="10"
                  />

                  {pt.barHeight > 0 ? (
                    <rect
                      x={pt.cx - pt.barWidth / 2}
                      y={pt.y}
                      width={pt.barWidth}
                      height={pt.barHeight}
                      rx="7"
                      fill={
                        isActive
                          ? `url(#barGrad-${metricKey})`
                          : `url(#barGradMuted-${metricKey})`
                      }
                      className="transition-all duration-200"
                    />
                  ) : (
                    <rect
                      x={pt.cx - pt.barWidth / 2}
                      y="181"
                      width={pt.barWidth}
                      height="3"
                      rx="1.5"
                      className="fill-slate-300/70 dark:fill-slate-700/70"
                    />
                  )}

                  <text
                    x={pt.cx}
                    y="206"
                    textAnchor="middle"
                    style={SVG_FONT_STYLE}
                    className={`text-[10.5px] tabular-nums transition-colors ${
                      isActive
                        ? 'fill-slate-900 dark:fill-white font-bold'
                        : 'fill-slate-500 dark:fill-slate-400 font-medium'
                    }`}
                  >
                    {pt.shortLabel}
                  </text>
                </g>
              );
            })}

            {/* خط و نقاط اتصال روی میله‌ها */}
            {maxValue > 0 && linePath && (
              <>
                <path
                  d={linePath}
                  fill="none"
                  stroke={activeMetric.color}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                />
                {points.map((pt) => {
                  const isActive = pt.index === safeActiveIndex;
                  return (
                    <circle
                      key={`dot-${pt.date}`}
                      cx={pt.cx}
                      cy={pt.y}
                      r={isActive ? 5.2 : 3.2}
                      fill={isActive ? activeMetric.color : '#ffffff'}
                      stroke={isActive ? '#ffffff' : activeMetric.color}
                      strokeWidth="2.2"
                      className="pointer-events-none transition-all duration-200"
                    />
                  );
                })}
              </>
            )}
          </svg>
        </div>

        {maxValue === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 shadow-xs">
              در ۷ روز اخیر تراکنشی برای «{activeMetric.label}» ثبت نشده است
            </span>
          </div>
        )}
      </div>

      {/* پنل جزئیات تعاملی روز انتخاب‌شده */}
      {selectedDay && (
        <div className="mt-4 rounded-2xl bg-slate-50/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-800 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              جزئیات {formatJalaliFullDay(selectedDay.date)}
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${activeMetric.softBg}`}>
              <span>{activeMetric.label}:</span>
              <span dir="ltr" className="inline-block tabular-nums">
                {formatPrice(selectedDay[metricKey])}
              </span>
              <span>تومان</span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-emerald-200/70 dark:border-emerald-500/25 px-2.5 py-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">شارژ زرین‌پال</p>
              <p className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                <span dir="ltr" className="inline-block tabular-nums">
                  {formatPrice(selectedDay.topup)}
                </span>
                <span className="text-[10px]">تومان</span>
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-rose-200/70 dark:border-rose-500/25 px-2.5 py-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">رزرو سهم</p>
              <p className="font-bold text-rose-600 dark:text-rose-400 mt-0.5 flex items-center gap-1">
                <span dir="ltr" className="inline-block tabular-nums">
                  {formatPrice(selectedDay.reserve)}
                </span>
                <span className="text-[10px]">تومان</span>
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-amber-200/70 dark:border-amber-500/25 px-2.5 py-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">تسویه سرگروه</p>
              <p className="font-bold text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1">
                <span dir="ltr" className="inline-block tabular-nums">
                  {formatPrice(selectedDay.payout)}
                </span>
                <span className="text-[10px]">تومان</span>
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-sky-200/70 dark:border-sky-500/25 px-2.5 py-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">بازگشت وجه</p>
              <p className="font-bold text-sky-600 dark:text-sky-400 mt-0.5 flex items-center gap-1">
                <span dir="ltr" className="inline-block tabular-nums">
                  {formatPrice(selectedDay.refund)}
                </span>
                <span className="text-[10px]">تومان</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CategoryDonutChart({ categoryBreakdown = [], statusBreakdown = [] }) {
  const [activeCategory, setActiveCategory] = useState(null);

  const totalCount = useMemo(
    () => categoryBreakdown.reduce((sum, item) => sum + Number(item.count || 0), 0),
    [categoryBreakdown]
  );

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (totalCount <= 0) return [];
    const nonZeroItems = categoryBreakdown.filter((item) => Number(item.count || 0) > 0);
    const gap = nonZeroItems.length > 1 ? 3.5 : 0;

    return nonZeroItems.reduce((acc, item) => {
      const prevEnd = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
      const ratio = Number(item.count) / totalCount;
      const segLength = ratio * circumference;
      const visibleLength = Math.max(0, segLength - gap);
      const colors = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.other;

      acc.push({
        ...item,
        percent: Math.round(ratio * 100),
        strokeColor: colors.stroke,
        dashArray: `${visibleLength} ${circumference - visibleLength}`,
        dashOffset: -prevEnd,
        endOffset: prevEnd + segLength,
      });
      return acc;
    }, []);
  }, [categoryBreakdown, totalCount, circumference]);

  const focusedItem = activeCategory
    ? categoryBreakdown.find((item) => item.category === activeCategory)
    : null;
  const focusedPercent =
    focusedItem && totalCount > 0 ? Math.round((Number(focusedItem.count) / totalCount) * 100) : 0;

  const totalStatusCount = useMemo(
    () => statusBreakdown.reduce((sum, item) => sum + Number(item.count || 0), 0),
    [statusBreakdown]
  );

  return (
    <div className="rounded-3xl bg-white dark:bg-[#10182B] border border-amber-200/70 dark:border-amber-500/25 p-5 sm:p-6 shadow-md shadow-amber-950/[0.04] dark:shadow-black/30 flex flex-col justify-between gap-5">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/30 flex items-center justify-center shrink-0">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                سهم دسته‌بندی باکس‌ها
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                توزیع تعداد و ارزش ریالی کل باکس‌ها
              </p>
            </div>
          </div>
        </div>

        {/* نمودار دایره‌ای درخشان + ردیف‌های رنگی با نوار پیشرفت */}
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-br from-amber-500/12 via-indigo-500/10 to-emerald-500/12 blur-xl"
            />
            <svg
              viewBox="0 0 160 160"
              className="w-full h-full relative z-10 drop-shadow-[0_6px_14px_rgba(15,23,42,0.12)]"
              role="img"
              aria-label="نمودار سهم دسته‌بندی باکس‌ها"
            >
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-slate-100 dark:text-slate-800"
                strokeWidth="20"
              />
              <g transform="rotate(-90 80 80)">
                {segments.map((seg) => {
                  const isHovered = activeCategory === seg.category;
                  const isDimmed = activeCategory && !isHovered;
                  return (
                    <circle
                      key={seg.category}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={seg.strokeColor}
                      strokeWidth={isHovered ? 24 : 20}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      opacity={isDimmed ? 0.35 : 1}
                      className="cursor-pointer transition-all duration-200"
                      onMouseEnter={() => setActiveCategory(seg.category)}
                      onMouseLeave={() => setActiveCategory(null)}
                      onClick={() =>
                        setActiveCategory((prev) => (prev === seg.category ? null : seg.category))
                      }
                    />
                  );
                })}
              </g>
            </svg>

            {/* متن وسط دونات با کنتراست بالا */}
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center pointer-events-none px-5">
              <div className="w-24 h-24 rounded-full bg-white/95 dark:bg-slate-900/95 border border-slate-200/70 dark:border-slate-700/70 shadow-inner flex flex-col items-center justify-center px-2">
                {focusedItem ? (
                  <>
                    <span className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {formatPrice(focusedPercent)}
                      </span>
                      ٪
                    </span>
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 line-clamp-1">
                      {focusedItem.label}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {formatPrice(focusedItem.count)}
                      </span>{' '}
                      باکس
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      dir="ltr"
                      className="inline-block text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight"
                    >
                      {formatPrice(totalCount)}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      کل باکس‌ها
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {categoryBreakdown.map((item) => {
              const colors = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.other;
              const share =
                totalCount > 0 ? Math.round((Number(item.count || 0) / totalCount) * 100) : 0;
              const isSelected = activeCategory === item.category;
              return (
                <button
                  key={item.category}
                  type="button"
                  onMouseEnter={() => setActiveCategory(item.category)}
                  onMouseLeave={() => setActiveCategory(null)}
                  onClick={() =>
                    setActiveCategory((prev) => (prev === item.category ? null : item.category))
                  }
                  className={`w-full px-3 py-2.5 rounded-2xl border text-right transition-all duration-200 cursor-pointer space-y-2 ${
                    isSelected
                      ? colors.activeBg
                      : `bg-slate-50/70 dark:bg-slate-900/55 ${colors.border} hover:bg-white dark:hover:bg-slate-800/60`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-3 h-3 rounded-full shrink-0 shadow-xs ${colors.dot}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                          <span>ارزش:</span>
                          <span dir="ltr" className="inline-block font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                            {formatPrice(item.total_value)}
                          </span>
                          <span>تومان</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-left shrink-0 flex flex-col items-end gap-0.5">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {formatPrice(item.count)}
                        </span>{' '}
                        باکس
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${colors.badge}`}>
                        <span dir="ltr" className="inline-block tabular-nums">
                          {formatPrice(share)}
                        </span>
                        ٪
                      </span>
                    </div>
                  </div>

                  {/* نوار پیشرفت افقی رنگی زیر هر دسته */}
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${colors.bar}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* تفکیک وضعیت‌های چرخه امانی */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
          <Layers className="w-3.5 h-3.5 text-indigo-500" />
          توزیع وضعیت باکس‌ها در چرخه امانی
        </div>
        <div className="space-y-2.5">
          {statusBreakdown.map((item) => {
            const meta = getCampaignStatusMeta(item.status);
            const pct =
              totalStatusCount > 0
                ? Math.round((Number(item.count || 0) / totalStatusCount) * 100)
                : 0;
            const barClass = STATUS_BAR_COLORS[item.status] || 'bg-indigo-500';
            return (
              <div key={item.status} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {formatPrice(item.count)}
                    </span>{' '}
                    باکس{' '}
                    <span className="text-slate-400 dark:text-slate-500 font-medium">
                      (
                      <span dir="ltr" className="inline-block tabular-nums">
                        {formatPrice(pct)}
                      </span>
                      ٪)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
