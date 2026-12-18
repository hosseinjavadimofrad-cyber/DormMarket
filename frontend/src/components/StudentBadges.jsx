import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Rocket,
  Users,
  Award,
  PiggyBank,
  ShieldCheck,
  Trophy,
  CheckCircle2,
  Lock,
  Info,
} from 'lucide-react';
import { formatPrice } from '../utils/helpers';

export default function StudentBadges({ user, createdCampaigns = [], participations = [] }) {
  const [activeTooltip, setActiveTooltip] = useState(null);

  const { badges, unlockedCount, rankTitle, nextBadgeHint } = useMemo(() => {
    const createdCount = createdCampaigns.length;
    const activeParts = participations.filter((p) => !p.is_refunded);
    const partCount = activeParts.length;
    const deliveredParts = activeParts.filter(
      (p) => p.is_received || p.campaign_status === 'delivered'
    ).length;
    const totalVolume = activeParts.reduce((sum, p) => sum + Number(p.total_cost || 0), 0);
    const ratingAvg = Number(user?.rating_avg || 0);
    const ratingCount = Number(user?.rating_count || 0);

    const list = [
      {
        id: 'pioneer',
        title: 'پیشگام خوابگاه',
        tooltip: 'با راه‌اندازی حداقل ۱ باکس خرید گروهی به‌عنوان سرگروه این نشان باز می‌شود.',
        icon: Rocket,
        unlocked: createdCount >= 1,
        progressPct: Math.min(100, Math.round((createdCount / 1) * 100)),
        progressText: `${formatPrice(Math.min(createdCount, 1))} از ۱ باکس ساخته‌شده`,
        gradient: 'from-indigo-500 to-violet-600',
        softBg: 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/70',
      },
      {
        id: 'team_player',
        title: 'هم‌باکس فعال',
        tooltip: 'با مشارکت و رزرو سهم در حداقل ۳ باکس خرید گروهی فعال می‌شود.',
        icon: Users,
        unlocked: partCount >= 3,
        progressPct: Math.min(100, Math.round((partCount / 3) * 100)),
        progressText: `${formatPrice(Math.min(partCount, 3))} از ۳ مشارکت گروهی`,
        gradient: 'from-sky-500 to-cyan-500',
        softBg: 'bg-sky-50/80 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/70',
      },
      {
        id: 'trusted_leader',
        title: 'سرگروه خوش‌نام',
        tooltip: 'کسب میانگین امتیاز اعتماد ۴ ستاره یا بالاتر از خریداران تاییدشده.',
        icon: Award,
        unlocked: ratingCount >= 1 && ratingAvg >= 4,
        progressPct:
          ratingCount >= 1 ? Math.min(100, Math.round((ratingAvg / 4) * 100)) : 0,
        progressText:
          ratingCount >= 1
            ? `امتیاز فعلی: ${ratingAvg.toLocaleString('fa-IR')} از ۵`
            : 'نیازمند اولین امتیاز سرگروهی',
        gradient: 'from-amber-500 to-orange-500',
        softBg: 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/70',
      },
      {
        id: 'smart_saver',
        title: 'خریدار اقتصادی',
        tooltip: 'با رسیدن مجموع خریدهای گروهی شما به ۵۰۰,۰۰۰ تومان این نشان اهدا می‌شود.',
        icon: PiggyBank,
        unlocked: totalVolume >= 500000,
        progressPct: Math.min(100, Math.round((totalVolume / 500000) * 100)),
        progressText: `${formatPrice(Math.min(totalVolume, 500000))} از ۵۰۰,۰۰۰ تومان`,
        gradient: 'from-emerald-500 to-teal-500',
        softBg: 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/70',
      },
      {
        id: 'escrow_guardian',
        title: 'حامی تحویل امانی',
        tooltip: 'با تحویل گرفتن و تایید دریافت حداقل ۱ سفارش گروهی فعال می‌شود.',
        icon: ShieldCheck,
        unlocked: deliveredParts >= 1,
        progressPct: Math.min(100, Math.round((deliveredParts / 1) * 100)),
        progressText: `${formatPrice(Math.min(deliveredParts, 1))} از ۱ تحویل تاییدشده`,
        gradient: 'from-rose-500 to-pink-500',
        softBg: 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/70',
      },
    ];

    const unlocked = list.filter((b) => b.unlocked).length;
    const ranks = [
      'دانشجوی تازه‌وارد',
      'هم‌باکس آینده‌دار',
      'خریدار هوشمند خوابگاه',
      'سرگروه حرفه‌ای خرید عمده',
      'ستاره اقتصادی خوابگاه',
      'قهرمان طلایی DormMarket',
    ];
    const nextLocked = list.find((b) => !b.unlocked);

    return {
      badges: list,
      unlockedCount: unlocked,
      rankTitle: ranks[unlocked] || ranks[0],
      nextBadgeHint: nextLocked
        ? `نشان بعدی شما: «${nextLocked.title}» (${nextLocked.tooltip})`
        : 'تبریک! تمام نشان‌های افتخار DormMarket را کسب کرده‌اید!',
    };
  }, [user, createdCampaigns, participations]);

  const overallPct = Math.round((unlockedCount / badges.length) * 100);

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs mb-7 space-y-4 tracking-normal">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                نشان‌های افتخار و سطح فعالیت شما
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-extrabold">
                {rankTitle}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{nextBadgeHint}</p>
          </div>
        </div>

        <div className="sm:w-48 shrink-0 space-y-1 tabular-nums">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-slate-500 dark:text-slate-400">پیشرفت کل نشان‌ها</span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {formatPrice(unlockedCount)} از {formatPrice(badges.length)} ({formatPrice(overallPct)}٪)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${overallPct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-l from-indigo-600 via-violet-500 to-amber-400"
            />
          </div>
        </div>
      </div>

      {/* کارت‌های نشان افتخار */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {badges.map((badge) => {
          const Icon = badge.icon;
          const isOpenTip = activeTooltip === badge.id;

          return (
            <div
              key={badge.id}
              onMouseEnter={() => setActiveTooltip(badge.id)}
              onMouseLeave={() => setActiveTooltip(null)}
              onClick={() => setActiveTooltip((prev) => (prev === badge.id ? null : badge.id))}
              className={`relative rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                badge.unlocked
                  ? `${badge.softBg} shadow-2xs`
                  : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 opacity-85 hover:opacity-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                    badge.unlocked
                      ? `bg-gradient-to-br ${badge.gradient} text-white`
                      : 'bg-slate-200/80 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                {badge.unlocked ? (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold">
                    <CheckCircle2 className="w-3 h-3" />
                    کسب‌شده
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                    <Lock className="w-2.5 h-2.5" />
                    قفل
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-1">
                  <h4 className="text-xs font-black text-slate-900 dark:text-white">
                    {badge.title}
                  </h4>
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {badge.progressText}
                </p>
                <div className="w-full h-1.5 rounded-full bg-white/80 dark:bg-slate-900/70 mt-2 overflow-hidden">
                  <div
                    style={{ width: `${badge.progressPct}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.unlocked
                        ? `bg-gradient-to-l ${badge.gradient}`
                        : 'bg-indigo-400 dark:bg-indigo-500'
                    }`}
                  />
                </div>
              </div>

              {/* Tooltip توضیح فارسی */}
              <AnimatePresence>
                {isOpenTip && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute inset-x-2 -top-2 -translate-y-full z-30 p-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-medium leading-relaxed shadow-xl border border-slate-700 pointer-events-none"
                  >
                    {badge.tooltip}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
