import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Star, Building2, Package, CheckCircle2, Filter, X } from 'lucide-react';
import { formatPrice } from '../utils/helpers';

const MEDAL_STYLES = [
  {
    rankLabel: 'رتبه اول',
    badgeClass: 'bg-gradient-to-l from-amber-400 to-yellow-500 text-slate-950 shadow-sm shadow-amber-500/30',
    ringClass: 'ring-amber-400/60',
    avatarGrad: 'from-amber-500 to-orange-500',
  },
  {
    rankLabel: 'رتبه دوم',
    badgeClass: 'bg-gradient-to-l from-slate-300 to-slate-400 text-slate-900 shadow-sm',
    ringClass: 'ring-slate-300/70 dark:ring-slate-600',
    avatarGrad: 'from-slate-500 to-slate-700',
  },
  {
    rankLabel: 'رتبه سوم',
    badgeClass: 'bg-gradient-to-l from-orange-400 to-amber-600 text-white shadow-sm shadow-orange-500/25',
    ringClass: 'ring-orange-400/50',
    avatarGrad: 'from-orange-500 to-amber-600',
  },
];

export default function TopLeadersSection({
  campaigns = [],
  selectedLeaderId = null,
  onSelectLeader,
}) {
  const leaders = useMemo(() => {
    const map = new Map();

    campaigns.forEach((camp) => {
      if (!camp.leader) return;
      const existing = map.get(camp.leader) || {
        id: camp.leader,
        name: camp.leader_name || 'سرگروه خوابگاه',
        dorm: camp.leader_dorm || 'خوابگاه دانشجویی',
        ratingAvg:
          camp.leader_rating_avg !== null && camp.leader_rating_avg !== undefined
            ? Number(camp.leader_rating_avg)
            : null,
        ratingCount: Number(camp.leader_rating_count || 0),
        totalBoxes: 0,
        openBoxes: 0,
        completedOrDelivered: 0,
      };

      existing.totalBoxes += 1;
      const st = camp.status === 'active' ? 'open' : camp.status;
      if (st === 'open' && Number(camp.remaining_capacity) > 0) {
        existing.openBoxes += 1;
      }
      if (st === 'completed' || st === 'ready_for_pickup' || st === 'delivered') {
        existing.completedOrDelivered += 1;
      }
      if (camp.leader_dorm && existing.dorm === 'خوابگاه دانشجویی') {
        existing.dorm = camp.leader_dorm;
      }
      map.set(camp.leader, existing);
    });

    return Array.from(map.values())
      .map((l) => ({
        ...l,
        trustScore:
          (l.ratingAvg || 3.5) * 20 +
          l.ratingCount * 5 +
          l.completedOrDelivered * 10 +
          l.totalBoxes * 4,
      }))
      .sort((a, b) => b.trustScore - a.trustScore)
      .slice(0, 4);
  }, [campaigns]);

  if (leaders.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28 }}
      className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              سرگروه‌های برتر و مورد اعتماد خوابگاه
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              رتبه‌بندی واقعی بر اساس امتیاز خریداران تاییدشده و تعداد باکس‌های موفق
            </p>
          </div>
        </div>

        {selectedLeaderId && (
          <button
            type="button"
            onClick={() => onSelectLeader?.(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-bold hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>حذف فیلتر سرگروه</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {leaders.map((leader, idx) => {
          const medal = MEDAL_STYLES[idx] || {
            rankLabel: `رتبه ${formatPrice(idx + 1)}`,
            badgeClass:
              'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800',
            ringClass: 'ring-indigo-300/60',
            avatarGrad: 'from-indigo-500 to-violet-600',
          };
          const isSelected = selectedLeaderId === leader.id;
          const initials = (leader.name || 'س')
            .split(' ')
            .slice(0, 2)
            .map((p) => p[0])
            .join('');

          return (
            <motion.article
              key={`top-leader-${leader.id}`}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className={`h-full rounded-2xl bg-white dark:bg-slate-900 border p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300/80 dark:hover:border-indigo-700/80'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${medal.avatarGrad} text-white font-black text-xs flex items-center justify-center shrink-0 ring-2 ${medal.ringClass}`}
                    >
                      {initials || 'س'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {leader.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 truncate max-w-full mt-0.5">
                        <Building2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">{leader.dorm}</span>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black ${medal.badgeClass}`}
                  >
                    {medal.rankLabel}
                  </span>
                </div>

                {/* آمار اعتماد و باکس‌ها */}
                <div className="grid grid-cols-2 gap-2.5 pt-1 tabular-nums">
                  <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2.5 border border-amber-200/60 dark:border-amber-900/50">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">امتیاز اعتماد</span>
                    {leader.ratingAvg !== null ? (
                      <span className="inline-flex items-center gap-1 text-sm font-black text-amber-600 dark:text-amber-400 mt-0.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {leader.ratingAvg.toLocaleString('fa-IR')}
                        <span className="text-xs font-semibold text-slate-400">
                          ({formatPrice(leader.ratingCount)})
                        </span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5 block">
                        تازه‌فعال
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 px-3 py-2.5 border border-indigo-200/60 dark:border-indigo-900/50">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">تعداد باکس</span>
                    <span className="inline-flex items-center gap-1 text-sm font-black text-slate-900 dark:text-white mt-0.5">
                      <Package className="w-3.5 h-3.5 text-indigo-500" />
                      {formatPrice(leader.totalBoxes)} باکس
                    </span>
                  </div>
                </div>

                {leader.completedOrDelivered > 0 && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {formatPrice(leader.completedOrDelivered)} خرید گروهی تکمیل‌شده
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectLeader?.(isSelected ? null : leader)}
                className={`w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? 'btn-brand'
                    : 'btn-secondary'
                }`}
              >
                <Filter className="w-3.5 h-3.5 shrink-0" />
                <span>{isSelected ? 'در حال نمایش باکس‌ها (حذف فیلتر)' : 'مشاهده باکس‌های این سرگروه'}</span>
              </button>
            </motion.article>
          );
        })}
      </div>
    </motion.section>
  );
}
