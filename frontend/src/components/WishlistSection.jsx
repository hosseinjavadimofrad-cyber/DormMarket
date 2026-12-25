import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ThumbsUp,
  Plus,
  PackagePlus,
  Building2,
  X,
  Tag,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPrice, extractDrfErrors, getCategoryMeta } from '../utils/helpers';
import {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';

const CATEGORY_OPTIONS = [
  { id: 'food', label: 'خوراکی و آشامیدنی' },
  { id: 'cleaning', label: 'شوینده و بهداشتی' },
  { id: 'stationery', label: 'لوازم‌التحریر' },
  { id: 'other', label: 'متفرقه' },
];

export default function WishlistSection({ onRequireAuth, onLaunchCampaign }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'food',
    dormitory: user?.dormitory_name || 'خوابگاه دانشجویی',
    estimated_unit_price: '',
    description: '',
  });

  const fetchWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/wishlist/');
      setItems(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {
      toast.error('خطا در دریافت لیست پیشنهادهای خوابگاهی.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!showCreate) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) setShowCreate(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreate, submitting]);

  useEffect(() => {
    Promise.resolve().then(() => fetchWishlist());
  }, [fetchWishlist]);

  const handleToggleVote = async (item) => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setVotingId(item.id);
    try {
      const res = await api.post(`/wishlist/${item.id}/vote/`);
      setItems((prev) =>
        prev
          .map((row) =>
            row.id === item.id
              ? {
                  ...row,
                  votes_count: res.data.votes_count,
                  has_voted: res.data.has_voted,
                }
              : row
          )
          .sort((a, b) => b.votes_count - a.votes_count)
      );
      toast.success(res.data.detail || 'رای شما ثبت شد.');
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در ثبت رای.').message);
    } finally {
      setVotingId(null);
    }
  };

  const handleSubmitNew = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.dormitory.trim()) {
      toast.error('لطفاً عنوان کالا و نام خوابگاه را وارد کنید.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        dormitory: form.dormitory.trim(),
        description: form.description.trim(),
      };
      const cleanPrice = String(form.estimated_unit_price || '').replace(/\D/g, '');
      if (cleanPrice) {
        payload.estimated_unit_price = Number(cleanPrice);
      }
      await api.post('/wishlist/', payload);
      toast.success('پیشنهاد شما ثبت شد و به لیست رای‌گیری اضافه گردید.');
      setShowCreate(false);
      setForm({
        title: '',
        category: 'food',
        dormitory: user?.dormitory_name || 'خوابگاه دانشجویی',
        estimated_unit_price: '',
        description: '',
      });
      await fetchWishlist();
    } catch (err) {
      toast.error(extractDrfErrors(err, 'خطا در ثبت پیشنهاد کالا.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="ui-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              پیشنهاد کالا و رای‌گیری خوابگاهی
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            نیازهای پرمصرف خوابگاه خود را ثبت کنید، به پیشنهادهای دیگران رای دهید یا مستقیم از روی آن‌ها باکس جدید بسازید.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              onRequireAuth?.();
              return;
            }
            setForm((prev) => ({
              ...prev,
              dormitory: prev.dormitory || user?.dormitory_name || 'خوابگاه دانشجویی',
            }));
            setShowCreate(true);
          }}
          className="btn-brand h-10 px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>ثبت پیشنهاد جدید</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="ui-card rounded-2xl p-5 h-44 bg-slate-100/70 dark:bg-slate-800/40" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="ui-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            هنوز پیشنهادی ثبت نشده است
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            اولین دانشجویی باشید که نیاز خرید گروهی خوابگاه خود را پیشنهاد می‌دهد.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const cat = getCategoryMeta(item.category);
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="ui-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold">
                      <Tag className="w-3 h-3 shrink-0" />
                      {cat.label || item.category_display}
                    </span>
                    <button
                      type="button"
                      disabled={votingId === item.id}
                      onClick={() => handleToggleVote(item)}
                      className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer tabular-nums ${
                        item.has_voted
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30 hover:bg-indigo-100'
                      }`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${item.has_voted ? 'fill-white' : ''}`} />
                      <span>{formatPrice(item.votes_count)}</span>
                    </button>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {item.title}
                  </h3>

                  {item.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {item.dormitory}
                    </span>
                    <span>توسط {item.created_by_name}</span>
                    {item.estimated_unit_price > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
                        حدود {formatPrice(item.estimated_unit_price)} تومان/سهم
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchCampaign?.(item)}
                  className="w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4 text-[var(--brand-primary-hex)]" />
                  <span>ساخت باکس از این پیشنهاد</span>
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MODAL_BACKDROP_TRANSITION}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
            onClick={() => !submitting && setShowCreate(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={MODAL_PANEL_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitNew}
              className="w-full max-w-md mx-auto rounded-2xl bg-white dark:bg-[#10182B] border border-slate-200 dark:border-slate-700/60 shadow-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  ثبت پیشنهاد کالای جدید
                </h3>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowCreate(false)}
                  aria-label="بستن فرم پیشنهاد کالا"
                  className="btn-close-modal w-8.5 h-8.5 rounded-xl shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    عنوان کالا
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="مثلاً کارتن نودل تند ۱۰ عددی"
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      دسته‌بندی
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="w-full h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      خوابگاه
                    </label>
                    <input
                      required
                      value={form.dormitory}
                      onChange={(e) => setForm((p) => ({ ...p, dormitory: e.target.value }))}
                      placeholder="نام خوابگاه"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    قیمت تقریبی هر سهم (اختیاری - تومان)
                  </label>
                  <input
                    inputMode="numeric"
                    value={form.estimated_unit_price}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        estimated_unit_price: e.target.value.replace(/\D/g, ''),
                      }))
                    }
                    placeholder="مثلاً 45000"
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    توضیح کوتاه (اختیاری)
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="برند، حجم یا پیشنهاد خرید از فروشگاه خاص..."
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-brand h-10 px-4 rounded-xl text-xs font-bold disabled:opacity-60"
                >
                  {submitting ? 'در حال ثبت...' : 'ثبت پیشنهاد'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
