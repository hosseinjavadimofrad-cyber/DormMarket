import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calculator, Users, Sparkles, Plus, TrendingDown, PiggyBank } from 'lucide-react';
import { formatPrice } from '../utils/helpers';

const PRESET_SCENARIOS = [
  { id: 'room', label: 'اتاق ۴ نفره اقتصادی', spend: 1200000, members: 4 },
  { id: 'floor', label: 'هم‌طبقه‌ای ۸ نفره', spend: 2000000, members: 8 },
  { id: 'block', label: 'کارتن عمده ۱۶ نفره', spend: 3200000, members: 16 },
];

export default function SavingsCalculator({ onOpenCreate }) {
  const [monthlySpend, setMonthlySpend] = useState(1800000);
  const [members, setMembers] = useState(6);

  const calc = useMemo(() => {
    // نرخ تخفیف عمده واقعی بر اساس حجم گروه (بین ۲۰٪ تا ۳۸٪)
    const rate = Math.min(0.38, 0.16 + Math.round(Math.log2(members) * 5.1) / 100);
    const discountPct = Math.round(rate * 100);
    const personalMonthlySaving = Math.round((monthlySpend * rate) / 1000) * 1000;
    const dormMarketCost = Math.max(0, monthlySpend - personalMonthlySaving);
    const semesterSaving = Math.round(personalMonthlySaving * 4.5);
    const yearlySaving = personalMonthlySaving * 9;
    const groupMonthlySaving = personalMonthlySaving * members;

    return {
      discountPct,
      personalMonthlySaving,
      dormMarketCost,
      semesterSaving,
      yearlySaving,
      groupMonthlySaving,
      barRatio: Math.round((1 - rate) * 100),
    };
  }, [monthlySpend, members]);

  return (
    <motion.section
      id="savings-calculator"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3 }}
      className="scroll-mt-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 shadow-xs tracking-normal"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-2xs">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-xl font-black text-slate-900 dark:text-white">
                ماشین‌حساب تعاملی صرفه‌جویی خوابگاهی
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold tabular-nums">
                <TrendingDown className="w-3 h-3" />
                {formatPrice(calc.discountPct)}٪ تخفیف عمده تخمینی
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              هزینه ماهانه خرید خوراکی و ملزومات خوابگاه را تنظیم کن و ببین با خرید گروهی چقدر در جیبت می‌ماند!
            </p>
          </div>
        </div>

        {/* سناریوهای آماده */}
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_SCENARIOS.map((sc) => {
            const active = monthlySpend === sc.spend && members === sc.members;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setMonthlySpend(sc.spend);
                  setMembers(sc.members);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-indigo-300'
                }`}
              >
                {sc.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-center">
        {/* اسلایدرها */}
        <div className="lg:col-span-6 space-y-5">
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="calc-spend-range"
                className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200"
              >
                هزینه خرید ماهانه هر دانشجو
              </label>
              <span className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/70 dark:border-indigo-800/70 text-xs sm:text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {formatPrice(monthlySpend)} تومان
              </span>
            </div>

            <input
              id="calc-spend-range"
              type="range"
              min={500000}
              max={8000000}
              step={100000}
              value={monthlySpend}
              onChange={(e) => setMonthlySpend(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer h-2 rounded-lg"
            />

            <div className="flex justify-between text-[10px] font-semibold text-slate-400 tabular-nums">
              <span>۵۰۰,۰۰۰ تومان</span>
              <span>۴,۰۰۰,۰۰۰ تومان</span>
              <span>۸,۰۰۰,۰۰۰ تومان</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="calc-members-range"
                className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
              >
                <Users className="w-4 h-4 text-indigo-500" />
                تعداد هم‌اتاقی‌ها و اعضای باکس
              </label>
              <span className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/70 dark:border-indigo-800/70 text-xs sm:text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {formatPrice(members)} نفر
              </span>
            </div>

            <input
              id="calc-members-range"
              type="range"
              min={2}
              max={20}
              step={1}
              value={members}
              onChange={(e) => setMembers(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer h-2 rounded-lg"
            />

            <div className="flex justify-between text-[10px] font-semibold text-slate-400 tabular-nums">
              <span>۲ نفر (هم‌اتاقی)</span>
              <span>۱۰ نفر (هم‌طبقه)</span>
              <span>۲۰ نفر (کل بلوک)</span>
            </div>
          </div>

          {/* نمودار مقایسه‌ای کوچک */}
          <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-3 tabular-nums">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              مقایسه پرداخت واقعی ماهانه شما:
            </p>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span>خرید تکی از سوپرمارکت</span>
                <span className="line-through">{formatPrice(monthlySpend)} تومان</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full w-full rounded-full bg-slate-400 dark:bg-slate-500" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                <span>خرید عمده گروهی با DormMarket</span>
                <span>{formatPrice(calc.dormMarketCost)} تومان</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-emerald-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  animate={{ width: `${calc.barRatio}%` }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* خروجی‌های لحظه‌ای و دکمه اقدام */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0e173a] via-[#1c2360] to-[#311d6e] p-6 text-white shadow-xl border border-indigo-400/20 space-y-5 tabular-nums">
            <div className="pointer-events-none absolute -top-14 -left-14 w-44 h-44 rounded-full bg-emerald-400/15 blur-3xl" />

            <div className="relative z-10 flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <PiggyBank className="w-4 h-4" />
                  صرفه‌جویی خالص هر ترم تحصیلی شما
                </span>
                <motion.p
                  key={calc.semesterSaving}
                  initial={{ scale: 0.96, opacity: 0.7 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.18 }}
                  className="text-2xl sm:text-3xl font-black text-white mt-1.5"
                >
                  {formatPrice(calc.semesterSaving)}{' '}
                  <span className="text-xs sm:text-sm font-semibold text-amber-300">تومان</span>
                </motion.p>
              </div>

              <span className="px-3 py-1 rounded-full bg-white/12 border border-white/20 text-xs font-black text-amber-300 shrink-0">
                -{formatPrice(calc.discountPct)}٪
              </span>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <p className="text-[11px] text-indigo-200">سود ماهانه شما</p>
                <p className="text-sm font-black text-emerald-300 mt-1">
                  {formatPrice(calc.personalMonthlySaving)} ت
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <p className="text-[11px] text-indigo-200">سود سال تحصیلی</p>
                <p className="text-sm font-black text-amber-300 mt-1">
                  {formatPrice(calc.yearlySaving)} ت
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <p className="text-[11px] text-indigo-200">سود ماهانه کل باکس</p>
                <p className="text-sm font-black text-cyan-200 mt-1">
                  {formatPrice(calc.groupMonthlySaving)} ت
                </p>
              </div>
            </div>

            <div className="relative z-10 pt-1">
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenCreate}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-l from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>همین الان اولین باکس گروهی را بساز</span>
                <Sparkles className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
