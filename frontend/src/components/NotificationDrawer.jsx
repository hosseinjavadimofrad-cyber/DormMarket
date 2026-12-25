import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, CheckCheck, Wallet, Package } from 'lucide-react';
import { formatPersianDateTime } from '../utils/helpers';
import {
  MODAL_BACKDROP_TRANSITION,
  DRAWER_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';

const FINANCIAL_KEYWORDS = [
  'کیف پول',
  'مبلغ',
  'تومان',
  'شارژ',
  'تسویه',
  'واریز',
  'بازگشت وجه',
  'زرین',
  'پرداخت',
  'برگشت',
];

function isFinancialNotification(notif) {
  const hay = `${notif.title || ''} ${notif.message || ''}`;
  return FINANCIAL_KEYWORDS.some((kw) => hay.includes(kw));
}

const TABS = [
  { id: 'all', label: 'همه', icon: Bell },
  { id: 'financial', label: 'مالی', icon: Wallet },
  { id: 'boxes', label: 'باکس‌ها', icon: Package },
];

export default function NotificationDrawer({
  isOpen,
  notifications = [],
  unreadCount = 0,
  onClose,
  onMarkAllRead,
}) {
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    if (activeTab === 'financial') {
      return notifications.filter(isFinancialNotification);
    }
    if (activeTab === 'boxes') {
      return notifications.filter((n) => !isFinancialNotification(n));
    }
    return notifications;
  }, [notifications, activeTab]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="notif-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MODAL_BACKDROP_TRANSITION}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs"
          />

          {/* پنل کشویی هوشمند اعلان‌ها از سمت چپ (هماهنگ با RTL و بدون تداخل با منوی همبرگری راست) */}
          <motion.aside
            key="notif-drawer"
            initial={{ x: '-100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 0.7 }}
            transition={DRAWER_PANEL_TRANSITION}
            aria-label="پنل اعلان‌های کاربر"
            className="fixed top-0 bottom-0 left-0 z-50 w-[88vw] max-w-[360px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col tracking-normal"
          >
            {/* هدر پنل اعلان‌ها */}
            <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Bell className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      مرکز اعلان‌ها
                    </h3>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums">
                        {unreadCount.toLocaleString('fa-IR')} جدید
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    مجموع {notifications.length.toLocaleString('fa-IR')} اعلان ثبت‌شده
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="بستن پنل اعلان‌ها"
                className="btn-close-modal w-8.5 h-8.5 rounded-xl shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* تب‌های فیلتر اعلان‌ها + دکمه خواندن همه */}
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {unreadCount > 0 && onMarkAllRead && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>خواندن همه</span>
                </button>
              )}
            </div>

            {/* لیست اعلان‌ها */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              {filtered.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                    <Bell className="w-6 h-6" />
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                    {activeTab === 'financial'
                      ? 'اعلان مالی ثبت نشده است'
                      : activeTab === 'boxes'
                      ? 'اعلانی درباره باکس‌ها وجود ندارد'
                      : 'هنوز هیچ اعلانی دریافت نکرده‌اید'}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    رویدادهای رزرو، تکمیل ظرفیت، آماده تحویل شدن کالا و تسویه‌های کیف پول بلافاصله اینجا نمایش داده می‌شوند.
                  </p>
                </div>
              ) : (
                filtered.map((n) => {
                  const isFin = isFinancialNotification(n);
                  return (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-2xl border transition-colors ${
                        n.is_read
                          ? 'bg-slate-50/75 dark:bg-slate-800/45 border-slate-200/70 dark:border-slate-800'
                          : 'bg-indigo-50/85 dark:bg-indigo-950/45 border-indigo-200/80 dark:border-indigo-800/70 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isFin
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
                              : 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {isFin ? <Wallet className="w-4 h-4" /> : <Package className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                              {n.title}
                            </p>
                            {!n.is_read && (
                              <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {n.message}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1.5 tabular-nums">
                            {formatPersianDateTime(n.created_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
