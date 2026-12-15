import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { X, Users, Send, Lock, Building2, Phone, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatPrice, extractDrfErrors } from '../utils/helpers';

export default function CampaignDetailModal({ campaign, onClose, onParticipate }) {
  const [tab, setTab] = useState('details'); // details or chat
  const [comments, setComments] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatForbidden, setChatForbidden] = useState(false);
  const [newComment, setNewComment] = useState('');

  const fetchComments = useCallback(async () => {
    setChatLoading(true);
    setChatForbidden(false);
    try {
      const res = await api.get(`/campaigns/${campaign.id}/comments/`);
      setComments(res.data);
    } catch (err) {
      if (err?.response?.status === 403) {
        setChatForbidden(true);
      }
    } finally {
      setChatLoading(false);
    }
  }, [campaign.id]);

  useEffect(() => {
    if (tab === 'chat') {
      fetchComments();
    }
  }, [tab, fetchComments]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.post(`/campaigns/${campaign.id}/comments/`, { text: newComment.trim() });
      setNewComment('');
      fetchComments();
    } catch (err) {
      const { message } = extractDrfErrors(err, 'فقط اعضای این باکس، سرگروه و مدیر مجاز به ارسال پیام هستند.');
      toast.error(message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl my-8 flex flex-col max-h-[85vh]"
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
          <h3 className="font-extrabold text-sm">{campaign.product_name}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-slate-200 dark:bg-slate-700 rounded-full cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('details')}
            className={`flex-1 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
              tab === 'details' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            اطلاعات باکس
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`flex-1 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
              tab === 'chat' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            گفتگو هماهنگی (چت)
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          {tab === 'details' ? (
            <div className="space-y-4">
              <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl">
                <p className="text-xs text-slate-500 dark:text-slate-400">قیمت هر سهم</p>
                <p className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {formatPrice(campaign.unit_price)} تومان
                </p>
                <p className="text-[11px] mt-2 font-bold bg-indigo-200/60 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 rounded-lg inline-block">
                  باقی‌مانده: {formatPrice(campaign.remaining_capacity)} عدد از {formatPrice(campaign.total_capacity)}
                </p>
              </div>

              {/* اطلاعات سرگروه (موبایل و اتاق فقط برای اعضای همان باکس نمایش داده می‌شود) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-1.5">
                <p className="font-bold text-slate-700 dark:text-slate-200">سرگروه: {campaign.leader_name}</p>
                {campaign.leader_dorm && (
                  <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-violet-500" />
                    <span>
                      {campaign.leader_dorm}
                      {campaign.leader_room ? ` — اتاق ${campaign.leader_room}` : ''}
                    </span>
                  </p>
                )}
                {campaign.leader_phone && (
                  <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{campaign.leader_phone}</span>
                  </p>
                )}
                {campaign.product_link && (
                  <a
                    href={campaign.product_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline pt-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    مشاهده لینک کالا در فروشگاه
                  </a>
                )}
              </div>

              <div>
                <p className="text-xs font-bold mb-2 flex items-center gap-1">
                  <Users className="w-4 h-4 text-indigo-500" /> مشارکت‌کنندگان
                </p>
                {campaign.participants?.length > 0 ? (
                  <div className="space-y-1.5">
                    {campaign.participants.map((p) => (
                      <div key={p.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                        <div>
                          <span>
                            {p.user_name}{' '}
                            {p.user_dorm && (
                              <span className="text-[10px] text-slate-400">
                                ({p.user_dorm}{p.user_room ? ` - اتاق ${p.user_room}` : ''})
                              </span>
                            )}
                          </span>
                          {p.user_phone && (
                            <p className="text-[10px] text-slate-400 mt-0.5" dir="ltr">{p.user_phone}</p>
                          )}
                        </div>
                        <span className="text-indigo-600 dark:text-indigo-400 shrink-0">
                          {formatPrice(p.reserved_shares)} سهم
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-3">هنوز کسی در این باکس سهمی رزرو نکرده است.</p>
                )}
              </div>

              {campaign.status === 'active' && (
                <button
                  type="button"
                  onClick={() => { onClose(); onParticipate(campaign); }}
                  className="w-full py-3 bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold rounded-xl shadow-lg mt-4 cursor-pointer transition-all"
                >
                  رزرو سهم از این باکس
                </button>
              )}
            </div>
          ) : chatLoading ? (
            <div className="py-16 text-center text-xs text-slate-400 animate-pulse">در حال بارگذاری گفتگو...</div>
          ) : chatForbidden ? (
            <div className="flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-500 flex items-center justify-center mb-4">
                <Lock className="w-7 h-7" />
              </div>
              <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mb-2">
                دسترسی مخصوص اعضای باکس
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
                برای حفظ حریم خصوصی اعضا، گفتگوی هماهنگی تحویل فقط برای خریداران این باکس، سرگروه و مدیر قابل مشاهده است.
              </p>
              {campaign.status === 'active' && (
                <button
                  type="button"
                  onClick={() => { onClose(); onParticipate(campaign); }}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md cursor-pointer transition-colors"
                >
                  رزرو سهم و ورود به گفتگو
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="flex-1 space-y-3 mb-4 min-h-[250px]">
                {comments.length === 0 ? (
                  <p className="text-xs text-center text-slate-400 mt-10">اولین پیام هماهنگی را بفرستید.</p>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-2xl text-xs w-4/5 ${
                        c.is_leader ? 'bg-indigo-100 dark:bg-indigo-900/50 mr-auto' : 'bg-slate-100 dark:bg-slate-800 ml-auto'
                      }`}
                    >
                      <p className="font-bold mb-1">
                        {c.user_name}{' '}
                        {c.is_leader && (
                          <span className="text-[9px] bg-indigo-500 text-white px-1.5 py-0.5 rounded-full mr-1">سرگروه</span>
                        )}
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="پیام هماهنگی تحویل..."
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 bg-indigo-600 text-white rounded-xl cursor-pointer hover:bg-indigo-500 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}