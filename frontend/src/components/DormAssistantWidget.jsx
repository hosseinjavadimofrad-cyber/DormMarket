import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  X,
  Send,
  RotateCcw,
  Sparkles,
  Wallet,
  ShieldCheck,
  Headphones,
  Plus,
  LayoutDashboard,
  ReceiptText,
  ArrowUp,
} from 'lucide-react';
import { formatPrice, getSmartFallbackImage } from '../utils/helpers';
import { QUICK_ASSISTANT_CHIPS, getAssistantReply } from '../utils/chatbotEngine';

function getStorageKey(userId) {
  return `dormmarket_assistant_${userId || 'guest'}`;
}

function createWelcomeMessage(user) {
  const name = user?.first_name ? `${user.first_name} عزیز` : 'دوست عزیز';
  return {
    id: `welcome-${Date.now()}`,
    role: 'bot',
    text: `سلام ${name}! من دستیار هوشمند و عیب‌یاب DormMarket هستم. هر مشکلی در درگاه پرداخت، رزرو، امانی یا پیدا کردن کالا دارید بپرسید.`,
    actions: [],
    cards: [],
  };
}

function loadHistory(userId, user) {
  try {
    const raw = sessionStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [createWelcomeMessage(user)];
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
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => loadHistory(user?.id, user));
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

  // بارگذاری تاریخچه مجزا هنگام تغییر کاربر
  useEffect(() => {
    const next = loadHistory(user?.id, user);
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
  }, [open]);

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
    }, 340);
  };

  const handleReset = () => {
    const fresh = [createWelcomeMessage(user)];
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
  };

  const getActionIcon = (actionId) => {
    if (actionId === 'open_wallet') return Wallet;
    if (actionId === 'open_create') return Plus;
    if (actionId === 'open_dashboard') return LayoutDashboard;
    if (actionId === 'open_transactions') return ReceiptText;
    if (actionId === 'open_guide') return ShieldCheck;
    return Headphones;
  };

  return (
    <div className="fixed right-4 bottom-20 md:bottom-6 z-40 tracking-normal">
      {/* پنجره بازشو چت‌بات هوشمند */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mb-3 w-[calc(100vw-2rem)] sm:w-[375px] h-[500px] max-h-[72vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* هدر تمیز */}
            <div className="px-4 py-3.5 bg-gradient-to-l from-indigo-600 via-violet-600 to-indigo-700 text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black truncate">دستیار هوشمند DormMarket</p>
                  <p className="text-[11px] text-indigo-100 truncate">پشتیبانی آنی و عیب‌یابی آفلاین</p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="شروع گفت‌وگوی جدید"
                  aria-label="شروع گفت‌وگوی جدید"
                  className="w-8 h-8 rounded-xl bg-white/12 hover:bg-white/22 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="بستن دستیار هوشمند"
                  className="w-8 h-8 rounded-xl bg-white/12 hover:bg-white/22 flex items-center justify-center transition-colors cursor-pointer"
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
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-sm font-semibold'
                        : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm shadow-2xs'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* کارت‌های مینیاتوری قابل کلیک باکس‌ها */}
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
                          className="w-full p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 flex items-center gap-2.5 text-right transition-colors cursor-pointer"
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
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {card.product_name}
                            </p>
                            <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                              {formatPrice(card.unit_price)} تومان • {formatPrice(card.remaining_capacity)} سهم مانده
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* دکمه‌های اقدام مستقیم */}
                  {msg.actions?.length > 0 && (
                    <div className="w-[92%] flex flex-wrap gap-1.5">
                      {msg.actions.map((act) => {
                        const Icon = getActionIcon(act.id);
                        return (
                          <button
                            key={`${msg.id}-${act.id}`}
                            type="button"
                            onClick={() => handleAction(act.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                              act.tone === 'primary'
                                ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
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
                  <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 animate-pulse">
                    در حال بررسی...
                  </div>
                </div>
              )}
            </div>

            {/* چیپ‌های سریع عیب‌یابی و جستجو */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {QUICK_ASSISTANT_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => sendQuery(chip.label)}
                  className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* فیلد پیام (16px برای جلوگیری از زوم در موبایل) */}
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
                placeholder="سوالت یا خطا را بنویس..."
                className="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-indigo-500 text-base sm:text-sm outline-none text-slate-900 dark:text-white"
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

      {/* تنها دکمه شناور پایین راست (همراه با دکمه آرام بازگشت به بالا پس از اسکرول) */}
      <div className="flex flex-col items-end gap-2">
        <AnimatePresence>
          {showScrollTop && !open && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={{ duration: 0.18 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="بازگشت به بالای صفحه"
              title="بازگشت به بالا"
              className="w-10 h-10 rounded-full bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-md flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? 'بستن دستیار هوشمند' : 'باز کردن دستیار هوشمند و رفع اشکال'}
          title="دستیار هوشمند و رفع اشکال"
          className="h-11 px-4 rounded-2xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border border-slate-800/80 dark:border-slate-200 shadow-lg flex items-center gap-2 font-bold text-xs sm:text-sm cursor-pointer transition-colors hover:bg-slate-800 dark:hover:bg-white"
        >
          {open ? (
            <X className="w-4 h-4 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 shrink-0 text-amber-400 dark:text-amber-600" />
          )}
          <span className="hidden sm:inline">{open ? 'بستن دستیار' : 'دستیار هوشمند'}</span>
        </motion.button>
      </div>
    </div>
  );
}
