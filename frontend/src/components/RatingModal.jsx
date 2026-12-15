import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Star, Send } from 'lucide-react';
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

export default function RatingModal({ campaignId, campaignName, leaderName, onClose, onRated }) {
  const [score, setScore] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const activeScore = hovered || score;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post(`/campaigns/${campaignId}/rate/`, {
        score,
        comment: comment.trim(),
      });
      toast.success(data?.detail || 'امتیاز شما با موفقیت ثبت شد!');
      onRated?.();
      onClose();
    } catch (err) {
      const { message } = extractDrfErrors(err, 'خطا در ثبت امتیاز سرگروه.');
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl max-h-[90vh] overflow-y-auto my-auto tracking-normal"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">ثبت امتیاز اعتماد سرگروه</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              باکس «{campaignName}» — سرگروه: {leaderName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-100 dark:border-amber-900/50 text-center">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-3">
              تجربه تحویل و هماهنگی با سرگروه چطور بود؟
            </p>
            <div className="flex items-center justify-center gap-2 mb-2.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setScore(star)}
                  className="p-1 transition-transform hover:scale-115 active:scale-95 cursor-pointer"
                  aria-label={`${star} ستاره`}
                >
                  <Star
                    className={`w-9 h-9 transition-colors ${
                      star <= activeScore
                        ? 'text-amber-400 fill-amber-400 drop-shadow-sm'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-xs font-extrabold text-amber-700 dark:text-amber-300">
              {activeScore.toLocaleString('fa-IR')} از ۵ — {SCORE_LABELS[activeScore]}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              نظر کوتاه (اختیاری)
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="مثلاً: تحویل سریع و دقیق در اتاق خوابگاه، ممنون!"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
            />
            <p className="text-[11px] text-slate-400 text-left mt-1">
              {comment.length.toLocaleString('fa-IR')} / ۳۰۰
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'در حال ثبت امتیاز...' : 'ثبت نهایی امتیاز'}</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
}
