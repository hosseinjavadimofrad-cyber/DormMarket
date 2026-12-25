import { useState } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import { X, Star, Send, BadgeCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { extractDrfErrors } from '../utils/helpers';

const SCORE_LABELS = {
  1: 'ضعیف و نامناسب',
  2: 'نیاز به بهبود دارد',
  3: 'متوسط و قابل قبول',
  4: 'خوب و منظم',
  5: 'عالی و کاملاً قابل اعتماد',
};

const LETTER_RE = /[a-zA-Z\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/g;

const validateReviewComment = (text) => {
  const trimmed = String(text || '').trim();
  if (!trimmed) return '';
  const letters = (trimmed.match(LETTER_RE) || []).length;
  if (letters < 2) {
    return 'متن نظر باید شامل حروف فارسی یا انگلیسی معتبر باشد و نمی‌تواند فقط عدد یا علامت باشد.';
  }
  if (trimmed.length > 300) {
    return 'متن نظر نباید بیشتر از ۳۰۰ کاراکتر باشد.';
  }
  return '';
};

export default function RatingModal({ campaignId, campaignName, leaderName, onClose, onRated }) {
  const [score, setScore] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [loading, setLoading] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose, { disabled: loading });

  const activeScore = hovered || score;

  const handleCommentChange = (e) => {
    const val = e.target.value;
    setComment(val);
    setCommentError(validateReviewComment(val));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errMsg = validateReviewComment(comment);
    if (errMsg) {
      setCommentError(errMsg);
      toast.error(errMsg);
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/campaigns/${campaignId}/rate/`, {
        score,
        comment: comment.trim(),
      });
      toast.success(data?.detail || 'امتیاز و نظر شما با موفقیت ثبت شد!');
      onRated?.();
      onClose();
    } catch (err) {
      const { fieldErrors, message } = extractDrfErrors(err, 'خطا در ثبت امتیاز و نظر خریدار.');
      if (fieldErrors.comment) {
        setCommentError(fieldErrors.comment);
      }
      toast.error(message);
    } finally {
      setLoading(false);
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
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl max-h-[90vh] overflow-y-auto my-auto tracking-normal"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                ثبت امتیاز و نظر خریدار
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                <BadgeCheck className="w-3 h-3" />
                خریدار تاییدشده
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              باکس «{campaignName}» — سرگروه: {leaderName}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            aria-label="بستن پنجره امتیازدهی"
            className="btn-close-modal w-9 h-9 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          <div className="p-5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 text-center">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-3">
              تجربه کیفیت کالا و هماهنگی تحویل توسط سرگروه چطور بود؟
            </p>
            <div className="flex items-center justify-center gap-2 mb-2.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setScore(star)}
                  className="p-1 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                  aria-label={`${star} ستاره`}
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      star <= activeScore
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              {activeScore.toLocaleString('fa-IR')} از ۵ — {SCORE_LABELS[activeScore]}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              تجربه و نظر شما برای سایر هم‌خوابگاهی‌ها
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={comment}
              onChange={handleCommentChange}
              placeholder="مثلاً: بسته‌بندی تمیز بود و سرگروه سر ساعت در خوابگاه تحویل داد. کاملاً به‌صرفه بود!"
              className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 resize-none transition-all ${
                commentError
                  ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/25 focus:ring-rose-500/30'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 focus:ring-indigo-500'
              }`}
            />
            <div className="flex items-center justify-between gap-2 mt-1">
              {commentError ? (
                <p className="text-[11px] text-rose-500 font-bold">{commentError}</p>
              ) : (
                <p className="text-[11px] text-slate-400">
                  نظر شما با نشان «خریدار تاییدشده» نمایش داده می‌شود.
                </p>
              )}
              <p className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                {comment.length.toLocaleString('fa-IR')} / ۳۰۰
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(commentError)}
            className="btn-brand w-full py-3 rounded-xl text-sm"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'در حال ثبت نظر...' : 'ثبت امتیاز و نظر خریدار تاییدشده'}</span>
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
