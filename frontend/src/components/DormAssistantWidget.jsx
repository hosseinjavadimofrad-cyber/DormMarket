import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  X,
  Send,
  RotateCcw,
  Wallet,
  ShieldCheck,
  Headphones,
  Plus,
  LayoutDashboard,
  ReceiptText,
  ArrowUp,
  LogIn,
} from 'lucide-react';
import { formatPrice, getSmartFallbackImage } from '../utils/helpers';
import { QUICK_ASSISTANT_CHIPS, getAssistantReply } from '../utils/chatbotEngine';

function getStorageKey(userId) {
  return `dormmarket_support_chat_${userId || 'guest'}`;
}

function createWelcomeMessage() {
  return {
    id: `welcome-${Date.now()}`,
    role: 'bot',
    text: 'برای جستجوی سریع باکس‌ها یا پرسش درباره پرداخت امانی، رزرو سهم و رفع خطاها پیام خود را بنویسید.',
    actions: [],
    cards: [],
  };
}

function loadHistory(userId) {
  try {
    const raw = sessionStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [createWelcomeMessage()];
}

export default function DormAssistantWidget({
  user,
  campaigns = [],
  onSelectCampaign,
  onOpenWallet,
  onOpenCreate,
  onOpenDashboard,
  onOpenTransactions,
  onOpenGuide,
  onOpenSupport,
  onOpenLogin,
  externalOpen,
  onExternalOpenChange,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = typeof externalOpen === 'boolean' ? externalOpen : internalOpen;
  const setOpen = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(open) : next;
      if (typeof onExternalOpenChange === 'function') {
        onExternalOpenChange(resolved);
      } else {
        setInternalOpen(resolved);
      }
    },
    [open, onExternalOpenChange]
  );
  const [messages, setMessages] = useState(() => loadHistory(user?.id));
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef(null);
  const storageKey = getStorageKey(user?.id);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 280);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const next = loadHistory(user?.id);
    Promise.resolve().then(() => setMessages(next));
  }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {}
  }, [messages, storageKey]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, messages, typing]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const sendQuery = (textToSend) => {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed || typing) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      actions: [],
      cards: [],
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    setTimeout(() => {
      const reply = getAssistantReply(trimmed, { user, campaigns });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          ...reply,
        },
      ]);
      setTyping(false);
    }, 220);
  };

  const handleReset = () => {
    const fresh = [createWelcomeMessage()];
    setMessages(fresh);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(fresh));
    } catch {}
  };

  const handleAction = (actionId) => {
    setOpen(false);
    if (actionId === 'open_wallet') onOpenWallet?.();
    else if (actionId === 'open_create') onOpenCreate?.();
    else if (actionId === 'open_dashboard') onOpenDashboard?.();
    else if (actionId === 'open_transactions') onOpenTransactions?.();
    else if (actionId === 'open_guide') onOpenGuide?.();
    else if (actionId === 'open_support') onOpenSupport?.();
    else if (actionId === 'open_login') onOpenLogin?.();
  };

  const getActionIcon = (actionId) => {
    if (actionId === 'open_wallet') return Wallet;
    if (actionId === 'open_create') return Plus;
    if (actionId === 'open_dashboard') return LayoutDashboard;
    if (actionId === 'open_transactions') return ReceiptText;
    if (actionId === 'open_guide') return ShieldCheck;
    if (actionId === 'open_login') return LogIn;
    return Headphones;
  };

  return (
    <div className="fixed left-3 sm:left-5 bottom-[4.75rem] md:bottom-5 z-40 tracking-normal max-w-[calc(100vw-1.5rem)] pointer-events-none">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="pointer-events-auto mb-3 w-[calc(100vw-1.5rem)] sm:w-[365px] max-w-[365px] h-[480px] max-h-[70vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col overflow-hidden"
          >
            {/* هدر ساده و جدی */}
            <div className="px-4 py-3 bg-slate-900 dark:bg-slate-950 text-white border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">پشتیبانی و راهنما</p>
                  <p className="text-[11px] text-slate-300 truncate">جستجوی باکس‌ها و پاسخ سوالات</p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="شروع گفت‌وگوی جدید"
                  aria-label="شروع گفت‌وگوی جدید"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="بستن پنجره پشتیبانی"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* بدنه پیام‌ها */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 dark:bg-slate-950/40">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-br-sm font-semibold'
                        : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.cards?.length > 0 && (
                    <div className="w-[92%] space-y-1.5">
                      {msg.cards.map((card) => (
                        <button
                          key={`bot-card-${card.id}`}
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onSelectCampaign?.(card.campaign);
                          }}
                          className="w-full p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 flex items-center gap-2.5 text-right transition-colors cursor-pointer"
                        >
                          <img
                            src={card.image}
                            alt={card.product_name}
                            onError={(e) => {
                              e.currentTarget.src = getSmartFallbackImage(card.campaign);
                            }}
                            className="w-12 h-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {card.product_name}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                              {formatPrice(card.unit_price)} تومان • {formatPrice(card.remaining_capacity)} سهم مانده
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.actions?.length > 0 && (
                    <div className="w-[92%] flex flex-wrap gap-1.5">
                      {msg.actions.map((act) => {
                        const Icon = getActionIcon(act.id);
                        return (
                          <button
                            key={`${msg.id}-${act.id}`}
                            type="button"
                            onClick={() => handleAction(act.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              act.tone === 'primary'
                                ? 'btn-brand'
                                : 'btn-secondary'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span>{act.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {typing && (
                <div className="flex justify-end">
                  <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    در حال بررسی...
                  </div>
                </div>
              )}
            </div>

            {/* گزینه‌های سریع */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {QUICK_ASSISTANT_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => sendQuery(chip.label)}
                  className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* فیلد پیام */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuery(input);
              }}
              className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="سوال یا نام کالا را بنویسید..."
                className="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-slate-400 dark:focus:border-slate-600 text-base sm:text-sm outline-none text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!input.trim() || typing}
                aria-label="ارسال پیام"
                className="btn-brand w-10 h-10 rounded-xl shrink-0 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* دکمه شناور: در موبایل فقط فلش بازگشت به بالا هنگام اسکرول پایین نمایش داده می‌شود تا روی کارت‌ها نیفتد */}
      <div className="flex flex-col items-end gap-2">
        <AnimatePresence>
          {showScrollTop && !open && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="بازگشت به بالای صفحه"
              title="بازگشت به بالا"
              className="pointer-events-auto w-9 h-9 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-md flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? 'بستن پشتیبانی و راهنما' : 'باز کردن پشتیبانی و راهنما'}
          title="پشتیبانی و راهنما"
          className="pointer-events-auto hidden md:inline-flex h-11 px-4 rounded-2xl bg-white/90 dark:bg-[#10182B]/90 backdrop-blur-md text-slate-800 dark:text-slate-100 border border-slate-200/85 dark:border-slate-700/70 shadow-lg shadow-slate-900/10 hover:shadow-xl hover:-translate-y-0.5 items-center gap-2 font-semibold text-xs sm:text-sm cursor-pointer transition-all"
        >
          {open ? (
            <X className="w-4 h-4 shrink-0" />
          ) : (
            <span className="relative flex items-center justify-center">
              <MessageCircle className="w-4 h-4 shrink-0 text-[var(--brand-primary-hex)]" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#10182B] animate-pulse" />
            </span>
          )}
          <span>{open ? 'بستن' : 'پشتیبانی و راهنما'}</span>
        </button>
      </div>
    </div>
  );
}
