import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Database,
  Activity,
  Lock,
  Wallet,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { formatPrice, formatPersianDateTime } from '../../utils/helpers';
import {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../../hooks/useAnimatedClose';

export default function LedgerAuditModal({
  isOpen,
  loading,
  auditData,
  healthData,
  onRefresh,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const isHealthy = Boolean(auditData?.healthy);
  const metrics = auditData?.metrics || {};
  const checks = auditData?.checks || {};

  const integrityRows = [
    {
      label: 'نبود کاربر با موجودی منفی',
      count: checks.negative_wallet_users_count ?? 0,
    },
    {
      label: 'نبود باکس با فروش مازاد بر ظرفیت',
      count: checks.overbooked_campaigns_count ?? 0,
    },
    {
      label: 'نبود باکس تحویل‌شده بدون تسویه',
      count: checks.unsettled_delivered_count ?? 0,
    },
    {
      label: 'نبود تسویه تکراری در دفتر کل',
      count: checks.duplicate_payout_campaigns_count ?? 0,
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-950/60 backdrop-blur-sm tracking-normal"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={MODAL_PANEL_TRANSITION}
            className="w-full max-w-2xl mx-auto my-auto max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        {/* هدر مودال */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isHealthy || loading
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
              }`}
            >
              {isHealthy || loading ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                ممیزی سلامت مالی و ترازنامه امانی (Escrow)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                بررسی هم‌زمان یکپارچگی کیف پول‌ها، حساب امانی و سلامت سرویس
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="به‌روزرسانی ممیزی"
              title="به‌روزرسانی"
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره ممیزی"
              className="btn-close-modal w-9 h-9 rounded-xl shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* بدنه */}
        <div className="p-5 space-y-5">
          {loading && !auditData ? (
            <div className="py-10 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
              در حال اجرای ممیزی یکپارچگی دفتر کل و سلامت پایگاه‌داده...
            </div>
          ) : (
            <>
              {/* بنر وضعیت کلی */}
              <div
                className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  isHealthy
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-800/70 text-rose-800 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {isHealthy ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span>
                    {isHealthy
                      ? 'ترازنامه مالی و حساب امانی ۱۰۰٪ سالم و بدون مغایرت است.'
                      : 'مغایرت مالی در بررسی امانی شناسایی شد!'}
                  </span>
                </div>
                {auditData?.checked_at && (
                  <span className="text-xs font-semibold opacity-80 tabular-nums whitespace-nowrap">
                    {formatPersianDateTime(auditData.checked_at)}
                  </span>
                )}
              </div>

              {/* کارت‌های عددی ترازنامه امانی */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <Wallet className="w-3.5 h-3.5 text-indigo-500" />
                    <span>کل موجودی کیف پول‌ها</span>
                  </div>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                    {formatPrice(metrics.total_user_wallet_balance)} ت
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>مبالغ قفل‌شده امانی</span>
                  </div>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                    {formatPrice(metrics.total_escrow_locked)} ت
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>تسویه‌شده با سرگروه‌ها</span>
                  </div>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                    {formatPrice(metrics.total_settled_payouts)} ت
                  </p>
                </div>
              </div>

              {/* چک‌لیست کنترل‌های خودکار */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {integrityRows.map((row) => {
                  const ok = row.count === 0;
                  return (
                    <div
                      key={row.label}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {row.label}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                          ok
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {ok ? 'تایید شد (۰ خطا)' : `${formatPrice(row.count)} مورد`}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* سلامت سرویس و SQLite WAL از /api/health/ */}
              {healthData && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <Activity className="w-4 h-4 text-indigo-500" />
                    <span>وضعیت زنده سرور و پایگاه‌داده (/api/health/)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-400">حالت SQLite</p>
                      <p className="font-bold text-slate-900 dark:text-white uppercase mt-0.5 flex items-center gap-1">
                        <Database className="w-3.5 h-3.5 text-emerald-500" />
                        {healthData.database?.journal_mode || 'wal'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-400">تاخیر دیتابیس</p>
                      <p className="font-bold text-slate-900 dark:text-white mt-0.5" dir="ltr">
                        {healthData.db_latency_ms} ms
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-400">نسخه API</p>
                      <p className="font-bold text-slate-900 dark:text-white mt-0.5" dir="ltr">
                        v{healthData.version}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] text-slate-400">وضعیت اتصال</p>
                      <p className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {healthData.status === 'ok' ? 'پایدار (OK)' : 'نیازمند بررسی'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
