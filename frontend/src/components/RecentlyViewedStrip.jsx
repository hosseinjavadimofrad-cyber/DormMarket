import { motion } from 'framer-motion';
import { History, Trash2, ChevronLeft } from 'lucide-react';
import {
  formatPrice,
  getCampaignStatusMeta,
  getCategoryDefaultImage,
  resolveMediaUrl,
} from '../utils/helpers';

export default function RecentlyViewedStrip({
  items = [],
  onOpenDetail,
  onClearHistory,
}) {
  if (items.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              بازدیدهای اخیر شما
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              بازگشت سریع به آخرین باکس‌هایی که بررسی کرده‌اید
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>پاک کردن تاریخچه</span>
        </button>
      </div>

      <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-0.5">
        {items.map((camp) => {
          const thumb =
            resolveMediaUrl(camp.image_url || camp.product_image_link) ||
            getCategoryDefaultImage(camp.category);
          const st = camp.status === 'active' ? 'open' : camp.status;
          const statusMeta = getCampaignStatusMeta(st);

          return (
            <button
              key={`recent-${camp.id}`}
              type="button"
              onClick={() => onOpenDetail?.(camp)}
              className="group w-60 shrink-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-700 p-2.5 flex items-center gap-3 text-right transition-all cursor-pointer active:scale-[0.98]"
            >
              <img
                src={thumb}
                alt={camp.product_name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = getCategoryDefaultImage(camp.category);
                }}
                className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200/70 dark:border-slate-700"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {camp.product_name}
                </p>
                <div className="flex items-center justify-between gap-1.5 text-[11px] tabular-nums">
                  <span className="font-black text-slate-700 dark:text-slate-200">
                    {formatPrice(camp.unit_price)} ت
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                    {statusMeta.label}
                  </span>
                </div>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            </button>
          );
        })}
      </div>
    </motion.section>
  );
}
