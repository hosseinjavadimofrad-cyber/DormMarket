import { useMemo } from 'react';
import {
  Flame,
  ShieldCheck,
  Building2,
  BadgePercent,
  Package,
  Sparkles,
  Radio,
} from 'lucide-react';
import {
  formatPrice,
  parseStoreLinkMeta,
  computeDiscountPercent,
} from '../utils/helpers';

export default function LiveHighlightsTicker({
  campaigns = [],
  activeCount = 0,
  openRemainingShares = 0,
  onSelectCampaign,
}) {
  const tickerItems = useMemo(() => {
    const openBoxes = campaigns.filter(
      (c) => (c.status === 'open' || c.status === 'active') && Number(c.remaining_capacity) > 0
    );

    const dormSet = new Set(
      campaigns.map((c) => (c.leader_dorm || '').trim()).filter(Boolean)
    );

    let maxDiscount = 0;
    openBoxes.forEach((c) => {
      const { retailPrice } = parseStoreLinkMeta(c.product_link);
      const disc = computeDiscountPercent(c.unit_price, retailPrice) || 0;
      if (disc > maxDiscount) maxDiscount = disc;
    });

    const baseItems = [
      {
        id: 'escrow-status',
        icon: ShieldCheck,
        tone: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/80 dark:border-emerald-800/70',
        text: 'سیستم پرداخت امانی زرین‌پال فعال و تضمین‌شده است',
      },
      {
        id: 'max-discount',
        icon: BadgePercent,
        tone: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200/80 dark:border-rose-800/70',
        text:
          maxDiscount > 0
            ? `بیشترین تخفیف عمده فعال هم‌اکنون: ${formatPrice(maxDiscount)}٪ زیر قیمت تک‌فروشی`
            : 'خرید عمده خوابگاهی تا ۴۰٪ ارزان‌تر از خرید تک‌فروشی',
      },
      {
        id: 'active-stats',
        icon: Package,
        tone: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/80 dark:border-indigo-800/70',
        text: `${formatPrice(activeCount)} باکس فعال با ${formatPrice(openRemainingShares)} سهم آماده رزرو`,
      },
      {
        id: 'dorms-count',
        icon: Building2,
        tone: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border-sky-200/80 dark:border-sky-800/70',
        text:
          dormSet.size > 0
            ? `${formatPrice(dormSet.size)} خوابگاه دانشجویی هم‌اکنون در ویترین فعال هستند`
            : 'آماده راه‌اندازی باکس گروهی در خوابگاه شما',
      },
    ];

    const latestBoxes = openBoxes.slice(0, 3).map((box) => ({
      id: `live-box-${box.id}`,
      icon: Flame,
      tone: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200/80 dark:border-amber-800/70 hover:border-amber-400',
      text: `باکس باز: «${box.product_name}» — هر سهم ${formatPrice(box.unit_price)} تومان`,
      campaign: box,
    }));

    return [...baseItems, ...latestBoxes];
  }, [campaigns, activeCount, openRemainingShares]);

  // تکرار یک‌دست برای لوپ پیوسته بدون پرش
  const loopedItems = [...tickerItems, ...tickerItems];

  return (
    <section
      aria-label="نوار زنده آمار و صرفه‌جویی خوابگاه"
      className="relative overflow-hidden rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-indigo-200/70 dark:border-indigo-900/60 shadow-sm flex items-center"
    >
      {/* بج ثابت «زنده» در سمت راست */}
      <div className="relative z-20 shrink-0 px-3.5 sm:px-4 py-3 bg-gradient-to-l from-indigo-600 to-violet-600 text-white flex items-center gap-2 shadow-md">
        <span className="relative flex w-2.5 h-2.5 shrink-0">
          <span className="absolute inline-flex w-full h-full rounded-full bg-amber-300 opacity-80 animate-ping" />
          <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-amber-300" />
        </span>
        <Radio className="w-4 h-4 shrink-0 hidden sm:block" />
        <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">گزارش زنده ویترین</span>
      </div>

      {/* مسیر متحرک افقی (متوقف هنگام Hover روی هر آیتم) */}
      <div className="relative flex-1 overflow-hidden py-2.5">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white dark:from-slate-900 to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white dark:from-slate-900 to-transparent z-10" />

        <div className="dm-ticker-track flex items-center gap-3 w-max px-4">
          {loopedItems.map((item, idx) => {
            const Icon = item.icon;
            const clickable = Boolean(item.campaign && onSelectCampaign);
            const Tag = clickable ? 'button' : 'span';

            return (
              <Tag
                key={`${item.id}-${idx}`}
                type={clickable ? 'button' : undefined}
                onClick={clickable ? () => onSelectCampaign(item.campaign) : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-bold whitespace-nowrap tabular-nums transition-colors ${item.tone} ${
                  clickable ? 'cursor-pointer' : ''
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.text}</span>
                {clickable && <Sparkles className="w-3.5 h-3.5 opacity-80 shrink-0" />}
              </Tag>
            );
          })}
        </div>
      </div>
    </section>
  );
}
