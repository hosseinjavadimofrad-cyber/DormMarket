import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import {
  Search,
  X,
  Plus,
  Wallet,
  LayoutDashboard,
  Store,
  User,
  Sun,
  Moon,
  ShieldCheck,
  UtensilsCrossed,
  Droplets,
  BookOpen,
  Package,
  Heart,
  Compass,
  ReceiptText,
  Palette,
  CornerDownLeft,
  ArrowUpDown,
  Headphones,
  Keyboard,
  Calculator,
  SlidersHorizontal,
} from 'lucide-react';
import {
  formatPrice,
  getCampaignStatusMeta,
  getSmartCampaignImage,
  getSmartFallbackImage,
  getCategoryMeta,
  ACCENT_THEMES,
} from '../utils/helpers';

export default function CommandPalette({
  campaigns = [],
  isAdmin = false,
  darkMode,
  onClose,
  onSelectCampaign,
  onSelectCategory,
  onToggleBookmarksFilter,
  onNavigateTab,
  onOpenCreate,
  onOpenWallet,
  onOpenProfile,
  onOpenTransactions,
  onOpenCalculator,
  onOpenAppearanceSettings,
  onOpenTour,
  onJumpRedLines,
  onOpenSupport,
  onOpenShortcuts,
  onToggleDarkMode,
  onSelectAccent,
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const itemRefs = useRef([]);
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, []);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedCampaigns = campaigns
      .filter((c) => {
        if (!q) return c.status === 'open' || c.status === 'active';
        const catLabel = getCategoryMeta(c.category).label.toLowerCase();
        return (
          (c.product_name || '').toLowerCase().includes(q) ||
          (c.leader_name || '').toLowerCase().includes(q) ||
          (c.leader_dorm || '').toLowerCase().includes(q) ||
          catLabel.includes(q)
        );
      })
      .slice(0, q ? 6 : 4)
      .map((c) => {
        const statusMeta = getCampaignStatusMeta(c.status);
        return {
          id: `camp-${c.id}`,
          type: 'campaign',
          title: c.product_name,
          subtitle: `${statusMeta.label} • سرگروه: ${c.leader_name} • ${formatPrice(c.unit_price)} تومان`,
          badge: `${formatPrice(c.remaining_capacity)} سهم مانده`,
          thumb: getSmartCampaignImage(c),
          fallbackThumb: getSmartFallbackImage(c),
          onSelect: () => {
            onClose();
            onSelectCampaign?.(c);
          },
        };
      });

    const allActions = [
      {
        id: 'act-create',
        title: 'ساخت باکس خرید گروهی جدید',
        subtitle: 'ثبت کالا، ظرفیت و مقایسه قیمت فروشگاه‌ها',
        keywords: 'ساخت باکس جدید کمپین خرید create new',
        icon: Plus,
        iconClass: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400',
        onSelect: () => {
          onClose();
          onOpenCreate?.();
        },
      },
      {
        id: 'act-wallet',
        title: 'شارژ سریع کیف پول (زرین‌پال)',
        subtitle: 'افزایش موجودی حساب دانشجویی',
        keywords: 'شارژ کیف پول زرین پال پرداخت wallet topup',
        icon: Wallet,
        iconClass: 'bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400',
        onSelect: () => {
          onClose();
          onOpenWallet?.();
        },
      },
      {
        id: 'act-explore',
        title: 'رفتن به صفحه ویترین باکس‌ها',
        subtitle: 'مشاهده همه باکس‌های خوابگاه',
        keywords: 'ویترین خانه صفحه اصلی باکس explore home',
        icon: Store,
        iconClass: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('explore');
        },
      },
      {
        id: 'act-dashboard',
        title: 'رفتن به داشبورد من و نشان‌های افتخار',
        subtitle: 'باکس‌های من، سهام رزروشده و گیمیفیکیشن',
        keywords: 'داشبورد من نشان افتخار سهام dashboard badges',
        icon: LayoutDashboard,
        iconClass: 'bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('dashboard');
        },
      },
      {
        id: 'act-transactions',
        title: 'مشاهده دفتر کل و تاریخچه تراکنش‌ها',
        subtitle: 'ریز واریزها، رزروها و تسویه‌های امانی',
        keywords: 'تراکنش مالی تاریخچه دفتر کل transactions',
        icon: ReceiptText,
        iconClass: 'bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400',
        onSelect: () => {
          onClose();
          onOpenTransactions?.();
        },
      },
      ...(onOpenCalculator
        ? [
            {
              id: 'act-calculator',
              title: 'ماشین‌حساب صرفه‌جویی گروهی',
              subtitle: 'تخمین صرفه‌جویی ماهانه، ترمی و گزارش خریدهای شما',
              keywords: 'ماشین حساب صرفه جویی تخفیف calculator savings',
              icon: Calculator,
              iconClass: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400',
              onSelect: () => {
                onClose();
                onOpenCalculator();
              },
            },
          ]
        : []),
      ...(onOpenAppearanceSettings
        ? [
            {
              id: 'act-appearance',
              title: 'تنظیمات و شخصی‌سازی ظاهر سایت',
              subtitle: 'انتخاب رنگ برند، اندازه فونت، تم و کرسر دسکتاپ',
              keywords: 'تنظیمات ظاهر رنگ برند فونت کرسر settings appearance theme',
              icon: SlidersHorizontal,
              iconClass: 'bg-fuchsia-50 dark:bg-fuchsia-950/70 text-fuchsia-600 dark:text-fuchsia-400',
              onSelect: () => {
                onClose();
                onOpenAppearanceSettings();
              },
            },
          ]
        : []),
      ...(isAdmin
        ? [
            {
              id: 'act-admin',
              title: 'ورود به پنل مدیریت کلان و نمودارها',
              subtitle: 'مدیریت کاربران، باکس‌ها و آمار مالی',
              keywords: 'ادمین مدیریت نمودار کاربران admin',
              icon: ShieldCheck,
              iconClass: 'bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400',
              onSelect: () => {
                onClose();
                onNavigateTab?.('admin');
              },
            },
          ]
        : []),
      {
        id: 'act-theme',
        title: darkMode ? 'تغییر به تم روشن (روز)' : 'تغییر به تم تاریک (شب)',
        subtitle: 'سوییچ فوری حالت نمایش Dark / Light',
        keywords: 'تم تاریک روشن شب روز dark light theme',
        icon: darkMode ? Sun : Moon,
        iconClass: 'bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300',
        onSelect: () => {
          onToggleDarkMode?.();
          onClose();
        },
      },
      {
        id: 'act-profile',
        title: 'ویرایش پروفایل و مشخصات خوابگاه',
        subtitle: 'نام، خوابگاه و شماره اتاق',
        keywords: 'پروفایل اتاق خوابگاه مشخصات profile',
        icon: User,
        iconClass: 'bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400',
        onSelect: () => {
          onClose();
          onOpenProfile?.();
        },
      },
      {
        id: 'act-tour',
        title: 'شروع تور راهنمای تعاملی ۴ مرحله‌ای',
        subtitle: 'آشنایی سریع با سازوکار خرید امانی DormMarket',
        keywords: 'راهنما تور آموزش چطور کار میکند tour help',
        icon: Compass,
        iconClass: 'bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400',
        onSelect: () => {
          onClose();
          onOpenTour?.();
        },
      },
      ...(onJumpRedLines
        ? [
            {
              id: 'act-redlines',
              title: 'مشاهده خط قرمزها و منشور امنیت خرید',
              subtitle: 'تضمین امانی Escrow، حریم خصوصی و بازگشت خودکار وجه',
              keywords: 'خط قرمز امنیت منشور امانی حریم خصوصی escrow trust',
              icon: ShieldCheck,
              iconClass: 'bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400',
              onSelect: () => {
                onClose();
                onJumpRedLines();
              },
            },
          ]
        : []),
      ...(onOpenSupport
        ? [
            {
              id: 'act-support',
              title: 'باز کردن مرکز پشتیبانی و گزارش تخلف',
              subtitle: 'ثبت تیکت با کد پیگیری اختصاصی و تاریخچه تیکت‌ها',
              keywords: 'پشتیبانی تیکت گزارش تخلف اختلاف تماس support',
              icon: Headphones,
              iconClass: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400',
              onSelect: () => {
                onClose();
                onOpenSupport();
              },
            },
          ]
        : []),
      ...(onOpenShortcuts
        ? [
            {
              id: 'act-shortcuts',
              title: 'راهنمای میانبرهای کیبورد (?)',
              subtitle: 'مشاهده کلیدهای سریع N، D، Ctrl+K و ?',
              keywords: 'میانبر کیبورد کلید سریع shortcut keyboard',
              icon: Keyboard,
              iconClass: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
              onSelect: () => {
                onClose();
                onOpenShortcuts();
              },
            },
          ]
        : []),
      ...ACCENT_THEMES.map((t) => ({
        id: `accent-${t.id}`,
        title: `تغییر رنگ برند به «${t.label}»`,
        subtitle: t.desc,
        keywords: `رنگ تم پالت برند ${t.label} ${t.id}`,
        icon: Palette,
        swatch: t.swatch,
        iconClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
        onSelect: () => {
          onSelectAccent?.(t.id);
          onClose();
        },
      })),
    ];

    const matchedActions = allActions.filter((a) => {
      if (!q) return !a.id.startsWith('accent-');
      return (
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q)
      );
    });

    const categories = [
      {
        id: 'cat-food',
        title: 'فیلتر دسته: خوراکی و آشامیدنی',
        subtitle: 'نودل، نوشیدنی، قهوه و تنقلات خوابگاهی',
        keywords: 'خوراکی غذا نوشیدنی نودل food',
        icon: UtensilsCrossed,
        iconClass: 'bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('explore');
          onSelectCategory?.('food');
        },
      },
      {
        id: 'cat-cleaning',
        title: 'فیلتر دسته: شوینده و بهداشتی',
        subtitle: 'مایع ظرفشویی، دستمال و مواد نظافت',
        keywords: 'شوینده بهداشتی تمیزکننده cleaning',
        icon: Droplets,
        iconClass: 'bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('explore');
          onSelectCategory?.('cleaning');
        },
      },
      {
        id: 'cat-stationery',
        title: 'فیلتر دسته: لوازم‌التحریر',
        subtitle: 'کاغذ A4، دفتر، خودکار و ملزومات درسی',
        keywords: 'لوازم التحریر کاغذ دفتر درسی stationery',
        icon: BookOpen,
        iconClass: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('explore');
          onSelectCategory?.('stationery');
        },
      },
      {
        id: 'cat-other',
        title: 'فیلتر دسته: متفرقه خوابگاهی',
        subtitle: 'سایر ابزارها و وسایل کاربردی اتاق',
        keywords: 'متفرقه سایر خوابگاه other',
        icon: Package,
        iconClass: 'bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('explore');
          onSelectCategory?.('other');
        },
      },
      {
        id: 'cat-bookmarks',
        title: 'نمایش باکس‌های نشان‌شده من',
        subtitle: 'فیلتر باکس‌های ذخیره‌شده با قلب',
        keywords: 'نشان شده علاقه مندی قلب bookmark saved',
        icon: Heart,
        iconClass: 'bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400',
        onSelect: () => {
          onClose();
          onNavigateTab?.('explore');
          onToggleBookmarksFilter?.();
        },
      },
    ].filter((c) => {
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
      );
    });

    const resultSections = [];
    if (matchedCampaigns.length > 0) {
      resultSections.push({
        id: 'sec-campaigns',
        label: q ? 'باکس‌های یافت‌شده' : 'باکس‌های فعال پیشنهادی',
        items: matchedCampaigns,
      });
    }
    if (matchedActions.length > 0) {
      resultSections.push({
        id: 'sec-actions',
        label: 'دستورات و اکشن‌های سریع',
        items: matchedActions,
      });
    }
    if (categories.length > 0) {
      resultSections.push({
        id: 'sec-categories',
        label: 'پرش سریع به دسته‌بندی‌ها',
        items: categories,
      });
    }
    return resultSections;
  }, [
    campaigns,
    query,
    isAdmin,
    darkMode,
    onClose,
    onSelectCampaign,
    onSelectCategory,
    onToggleBookmarksFilter,
    onNavigateTab,
    onOpenCreate,
    onOpenWallet,
    onOpenProfile,
    onOpenTransactions,
    onOpenCalculator,
    onOpenAppearanceSettings,
    onOpenTour,
    onJumpRedLines,
    onOpenSupport,
    onOpenShortcuts,
    onToggleDarkMode,
    onSelectAccent,
  ]);

  const flatItems = useMemo(() => sections.flatMap((sec) => sec.items), [sections]);
  const activeIdx = flatItems.length > 0 ? Math.min(selectedIndex, flatItems.length - 1) : 0;

  useEffect(() => {
    const el = itemRefs.current[activeIdx];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIdx]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      flatItems[activeIdx]?.onSelect?.();
    }
  };

  let runningIdx = -1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-[85] flex items-start justify-center pt-12 sm:pt-20 px-4 pb-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto tracking-normal ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: -12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -12 }}
        transition={MODAL_PANEL_TRANSITION}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-modal="true"
        aria-label="پالت جستجو و دستور سریع"
        className="w-full max-w-xl rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* نوار جستجو */}
        <div className="px-4 py-3.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="جستجوی نام باکس، دسته‌بندی یا دستور سریع (مثلاً: شارژ، تم، ساخت باکس)..."
            className="flex-1 bg-transparent text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              className="btn-close-modal w-7.5 h-7.5 rounded-lg"
              aria-label="پاک کردن عبارت"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن جستجوی سریع"
              className="btn-close-modal w-8 h-8 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* نتایج */}
        <div className="max-h-[58vh] overflow-y-auto p-2.5 space-y-3">
          {sections.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                موردی برای «{query}» پیدا نشد
              </p>
              <p className="text-xs text-slate-400">
                عبارت دیگری امتحان کنید یا مستقیماً یک باکس جدید بسازید.
              </p>
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.id} className="space-y-1">
                <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {section.label}
                </p>
                {section.items.map((item) => {
                  runningIdx += 1;
                  const itemIndex = runningIdx;
                  const isSelected = itemIndex === activeIdx;
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[itemIndex] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      onClick={item.onSelect}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-right transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.type === 'campaign' ? (
                          <img
                            src={item.thumb}
                            alt={item.title}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = item.fallbackThumb;
                            }}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200/70 dark:border-slate-700"
                          />
                        ) : (
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconClass}`}
                          >
                            {item.swatch ? (
                              <span
                                className="w-4 h-4 rounded-full"
                                style={{ backgroundColor: item.swatch }}
                              />
                            ) : (
                              Icon && <Icon className="w-4.5 h-4.5" />
                            )}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge && (
                          <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                            {item.badge}
                          </span>
                        )}
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* فوتر راهنمای کلیدها */}
        <div className="px-4 py-2.5 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-indigo-500" />
              جابه‌جایی با کلیدهای بالا/پایین
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3 text-indigo-500" />
              اجرا با Enter
            </span>
          </div>
          <span className="font-bold text-indigo-600 dark:text-indigo-400">DormMarket Quick Command</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
