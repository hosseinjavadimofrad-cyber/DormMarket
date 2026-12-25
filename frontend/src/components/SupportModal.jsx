import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import {
  Headphones,
  X,
  Send,
  ShieldAlert,
  Lightbulb,
  Wallet,
  Wrench,
  CheckCircle2,
  Copy,
  Check,
  Clock,
  AlertCircle,
  MessageSquarePlus,
  History,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  normalizeStrictDigits,
  validateProductNameField,
  formatPersianDateTime,
  formatPrice,
} from '../utils/helpers';

const SUPPORT_TOPICS = [
  {
    id: 'technical',
    label: 'پشتیبانی فنی',
    icon: Wrench,
    badgeClass: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/70',
  },
  {
    id: 'escrow',
    label: 'پیگیری مالی و امانی',
    icon: Wallet,
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70',
  },
  {
    id: 'report',
    label: 'گزارش تخلف یا اختلاف',
    icon: ShieldAlert,
    badgeClass: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70',
  },
  {
    id: 'suggestion',
    label: 'پیشنهاد بهبود',
    icon: Lightbulb,
    badgeClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70',
  },
];

function getStorageKey(userId) {
  return `dm_support_tickets_${userId || 'guest'}`;
}

function loadTickets(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function generateTrackingCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DM-1405-${rand}`;
}

export default function SupportModal({ user, campaigns = [], onClose }) {
  const [activeTab, setActiveTab] = useState('new');
  const [topic, setTopic] = useState('technical');
  const [relatedBoxId, setRelatedBoxId] = useState('');
  const [subject, setSubject] = useState('');
  const [phoneInput, setPhoneInput] = useState(user?.phone_number || '');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [tickets, setTickets] = useState(() => loadTickets(user?.id));
  const [lastCreated, setLastCreated] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const { isClosing, handleClose } = useAnimatedClose(onClose);

  const validateSubject = (val) => {
    const trimmed = String(val || '').trim();
    if (!trimmed) return 'وارد کردن عنوان درخواست الزامی است.';
    if (trimmed.length < 4) return 'عنوان درخواست باید حداقل ۴ کاراکتر باشد.';
    const baseErr = validateProductNameField(trimmed, { required: true });
    if (baseErr) return 'عنوان باید شامل متن فارسی یا انگلیسی معتبر باشد (نه صرفاً عدد).';
    return '';
  };

  const validatePhone = (val) => {
    const trimmed = String(val || '').trim();
    if (!trimmed) return 'شماره تماس برای پیگیری الزامی است.';
    const check = normalizeStrictDigits(trimmed, { allowCommas: false, maxDigits: 11 });
    if (!check.isValidType) return check.error;
    if (!/^09\d{9}$/.test(check.cleanDigits)) {
      return 'شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.';
    }
    return '';
  };

  const validateMessage = (val) => {
    const trimmed = String(val || '').trim();
    if (!trimmed) return 'لطفاً شرح کامل درخواست یا گزارش را بنویسید.';
    if (trimmed.length < 15) return 'توضیحات باید حداقل ۱۵ کاراکتر باشد تا دقیق بررسی شود.';
    if (/^[0-9۰-۹٠-٩\s.,/_-]+$/.test(trimmed)) {
      return 'متن درخواست نمی‌تواند فقط شامل عدد یا علامت باشد.';
    }
    if (trimmed.length > 1000) return 'متن درخواست نباید بیشتر از ۱۰۰۰ کاراکتر باشد.';
    return '';
  };

  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    const res = normalizeStrictDigits(raw, { allowCommas: false, maxDigits: 11 });
    if (!res.isValidType) {
      setPhoneInput(raw);
      setErrors((prev) => ({ ...prev, phone: res.error }));
      return;
    }
    setPhoneInput(res.cleanDigits);
    setErrors((prev) => ({
      ...prev,
      phone:
        res.cleanDigits.length === 11 && !/^09\d{9}$/.test(res.cleanDigits)
          ? 'شماره موبایل باید با 09 شروع شود.'
          : '',
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {
      subject: validateSubject(subject),
      phone: validatePhone(phoneInput),
      message: validateMessage(message),
    };
    const filtered = Object.fromEntries(Object.entries(nextErrors).filter(([, v]) => Boolean(v)));
    setErrors(filtered);

    if (Object.keys(filtered).length > 0) {
      toast.error('لطفاً خطاهای مشخص‌شده در فرم را اصلاح کنید.');
      return;
    }

    const cleanPhone = normalizeStrictDigits(phoneInput, {
      allowCommas: false,
      maxDigits: 11,
    }).cleanDigits;
    const relatedCamp = campaigns.find((c) => String(c.id) === String(relatedBoxId));
    const topicMeta = SUPPORT_TOPICS.find((t) => t.id === topic) || SUPPORT_TOPICS[0];

    const newTicket = {
      id: Date.now(),
      trackingCode: generateTrackingCode(),
      topic,
      topicLabel: topicMeta.label,
      subject: subject.trim(),
      phone: cleanPhone,
      message: message.trim(),
      relatedBoxName: relatedCamp ? relatedCamp.product_name : '',
      status: 'در حال بررسی',
      createdAt: new Date().toISOString(),
    };

    const updated = [newTicket, ...tickets].slice(0, 25);
    setTickets(updated);
    try {
      localStorage.setItem(getStorageKey(user?.id), JSON.stringify(updated));
    } catch {}

    setLastCreated(newTicket);
    setSubject('');
    setMessage('');
    setRelatedBoxId('');
    setErrors({});
    toast.success(`تیکت شما با کد پیگیری ${newTicket.trackingCode} ثبت شد.`);
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success('کد پیگیری کپی شد.');
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      toast.error('کپی خودکار پشتیبانی نشد.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl mx-auto my-auto max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* هدر مرکز پشتیبانی */}
        <div className="px-5 py-4 bg-gradient-to-l from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">
                مرکز پشتیبانی، پیشنهاد و گزارش تخلف
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                پاسخ‌گویی و داوری سریع اختلافات باکس‌های خوابگاهی با کد پیگیری اختصاصی
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن مرکز پشتیبانی"
            className="btn-close-modal-dark w-9 h-9 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* تب‌های مودال */}
        <div className="px-5 pt-3.5 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('new');
              setLastCreated(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'new'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>ثبت درخواست جدید</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
              activeTab === 'history'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>تیکت‌های من ({formatPrice(tickets.length)})</span>
          </button>
        </div>

        {/* محتوای قابل اسکرول */}
        <div className="p-5 overflow-y-auto flex-1">
          <AnimatePresence mode="wait">
            {activeTab === 'new' ? (
              lastCreated ? (
                <motion.div
                  key="support-success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-6 text-center space-y-4"
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-slate-900 dark:text-white">
                      درخواست شما با موفقیت ثبت شد!
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      تیم پشتیبانی DormMarket پیام شما را دریافت کرد و با شماره تماس ثبت‌شده در کوتاه‌ترین زمان پیگیری خواهد کرد.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      کد پیگیری اختصاصی:
                    </span>
                    <span dir="ltr" className="text-sm font-bold text-indigo-600 dark:text-indigo-400 tracking-wider">
                      {lastCreated.trackingCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(lastCreated.trackingCode)}
                      className="btn-icon-soft p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600"
                      title="کپی کد پیگیری"
                    >
                      {copiedCode === lastCreated.trackingCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('history')}
                      className="btn-brand px-4 py-2.5 rounded-xl text-xs"
                    >
                      مشاهده تاریخچه تیکت‌ها
                    </button>
                    <button
                      type="button"
                      onClick={() => setLastCreated(null)}
                      className="btn-secondary px-4 py-2.5 rounded-xl text-xs"
                    >
                      ثبت درخواست جدید
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="support-form"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  {/* انتخاب موضوع */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      موضوع درخواست
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {SUPPORT_TOPICS.map((item) => {
                        const Icon = item.icon;
                        const active = topic === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setTopic(item.id)}
                            className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="text-[11px] text-center leading-tight">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* عنوان و شماره تماس */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        عنوان کوتاه <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => {
                          setSubject(e.target.value);
                          setErrors((prev) => ({ ...prev, subject: validateSubject(e.target.value) }));
                        }}
                        placeholder="مثلاً: پیگیری تحویل باکس شوینده"
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 transition-all ${
                          errors.subject
                            ? 'border-rose-400 focus:ring-rose-400'
                            : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                        }`}
                      />
                      {errors.subject && (
                        <p className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          {errors.subject}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        شماره موبایل پیگیری <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={phoneInput}
                        onChange={handlePhoneChange}
                        placeholder="09123456789"
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs sm:text-sm font-bold text-left tabular-nums focus:outline-none focus:ring-2 transition-all ${
                          errors.phone
                            ? 'border-rose-400 focus:ring-rose-400'
                            : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                        }`}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* انتخاب اختیاری باکس مرتبط */}
                  {campaigns.length > 0 && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        باکس مرتبط (اختیاری)
                      </label>
                      <select
                        value={relatedBoxId}
                        onChange={(e) => setRelatedBoxId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">— مرتبط با باکس خاصی نیست —</option>
                        {campaigns.slice(0, 20).map((c) => (
                          <option key={`sup-camp-${c.id}`} value={c.id}>
                            {c.product_name} (سرگروه: {c.leader_name})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* شرح درخواست */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        شرح کامل پیام یا گزارش <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {formatPrice(message.length)} / ۱٬۰۰۰
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        setErrors((prev) => ({ ...prev, message: validateMessage(e.target.value) }));
                      }}
                      placeholder="جزئیات مشکل، پیشنهاد یا گزارش اختلاف خود را شفاف بنویسید تا تیم داوری سریع‌تر رسیدگی کند..."
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs sm:text-sm font-medium leading-relaxed focus:outline-none focus:ring-2 transition-all resize-none ${
                        errors.message
                          ? 'border-rose-400 focus:ring-rose-400'
                          : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                      }`}
                    />
                    {errors.message && (
                      <p className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <div className="pt-1 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="btn-secondary px-4 py-2.5 rounded-xl text-xs"
                    >
                      انصراف
                    </button>
                    <button type="submit" className="btn-brand px-5 py-2.5 rounded-xl text-xs">
                      <Send className="w-3.5 h-3.5" />
                      <span>ثبت تیکت و دریافت کد پیگیری</span>
                    </button>
                  </div>
                </motion.form>
              )
            ) : (
              <motion.div
                key="support-history"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {tickets.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                      <History className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      هنوز هیچ تیکت پشتیبانی ثبت نکرده‌اید
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      هر زمان سوال، پیشنهاد یا گزارشی داشتید، از تب «ثبت درخواست جدید» کد پیگیری دریافت کنید.
                    </p>
                  </div>
                ) : (
                  tickets.map((t) => {
                    const topicMeta =
                      SUPPORT_TOPICS.find((item) => item.id === t.topic) || SUPPORT_TOPICS[0];
                    return (
                      <div
                        key={t.id}
                        className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              dir="ltr"
                              className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold tracking-wide"
                            >
                              {t.trackingCode}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold ${topicMeta.badgeClass}`}
                            >
                              {t.topicLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              {t.status}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                              {formatPersianDateTime(t.createdAt)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(t.trackingCode)}
                              title="کپی کد پیگیری"
                              className="btn-icon-soft p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600"
                            >
                              {copiedCode === t.trackingCode ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>

                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          {t.subject}
                        </h4>

                        {t.relatedBoxName && (
                          <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1">
                            <Package className="w-3.5 h-3.5" />
                            باکس مرتبط: {t.relatedBoxName}
                          </p>
                        )}

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {t.message}
                        </p>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
