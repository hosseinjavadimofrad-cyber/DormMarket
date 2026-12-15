import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Users, Send, CheckCircle2, Share2, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export default function CampaignDetailModal({ campaign, onClose, onParticipate }) {
  const [tab, setTab] = useState('details'); // details or chat
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  const fetchComments = async () => {
    try { const res = await api.get(`/campaigns/${campaign.id}/comments/`); setComments(res.data); } catch {}
  };

  useEffect(() => { if (tab === 'chat') fetchComments(); }, [tab]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.post(`/campaigns/${campaign.id}/comments/`, { text: newComment });
      setNewComment('');
      fetchComments();
    } catch (err) { toast.error(err.response?.data?.detail || 'فقط اعضای این باکس مجاز به ارسال پیام هستند.'); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl my-8 flex flex-col max-h-[85vh]">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
          <h3 className="font-extrabold text-sm">{campaign.product_name}</h3>
          <button onClick={onClose} className="p-2 bg-slate-200 dark:bg-slate-700 rounded-full"><X className="w-4 h-4"/></button>
        </div>

        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button onClick={() => setTab('details')} className={`flex-1 py-2.5 text-xs font-bold ${tab === 'details' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>اطلاعات باکس</button>
          <button onClick={() => setTab('chat')} className={`flex-1 py-2.5 text-xs font-bold ${tab === 'chat' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>گفتگو هماهنگی (چت)</button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          {tab === 'details' ? (
            <div className="space-y-4">
              <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl">
                <p className="text-xs text-slate-500">قیمت هر سهم</p>
                <p className="text-xl font-black text-indigo-600">{formatPrice(campaign.unit_price)} ت</p>
                <p className="text-[10px] mt-2 font-bold bg-indigo-200/50 text-indigo-800 px-2 py-1 rounded-lg inline-block">باقی‌مانده: {campaign.remaining_capacity} عدد</p>
              </div>
              <div>
                <p className="text-xs font-bold mb-2 flex items-center gap-1"><Users className="w-4 h-4 text-indigo-500"/> مشارکت‌کنندگان</p>
                <div className="space-y-1.5">
                  {campaign.participants?.map((p) => (
                    <div key={p.id} className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                      <span>{p.user_name} <span className="text-[10px] text-slate-400">({p.user_dorm})</span></span>
                      <span className="text-indigo-600">{p.reserved_shares} سهم</span>
                    </div>
                  ))}
                </div>
              </div>
              {campaign.status === 'active' && (
                <button onClick={() => { onClose(); onParticipate(campaign); }} className="w-full py-3 bg-gradient-to-l from-indigo-600 to-violet-600 text-white font-bold rounded-xl shadow-lg mt-4 cursor-pointer">
                  رزرو سهم از این باکس
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="flex-1 space-y-3 mb-4 min-h-[250px]">
                {comments.length === 0 ? <p className="text-xs text-center text-slate-400 mt-10">اولین پیام هماهنگی را بفرستید.</p> : comments.map(c => (
                  <div key={c.id} className={`p-3 rounded-2xl text-xs w-4/5 ${c.is_leader ? 'bg-indigo-100 dark:bg-indigo-900/50 mr-auto' : 'bg-slate-100 dark:bg-slate-800 ml-auto'}`}>
                    <p className="font-bold mb-1">{c.user_name} {c.is_leader && <span className="text-[9px] bg-indigo-500 text-white px-1.5 rounded-full ml-1">سرگروه</span>}</p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{c.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSend} className="flex gap-2">
                <input value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="پیام هماهنگی تحویل..." className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border text-sm focus:ring-2 focus:ring-indigo-500" />
                <button type="submit" className="px-4 bg-indigo-600 text-white rounded-xl cursor-pointer hover:bg-indigo-500"><Send className="w-4 h-4"/></button>
              </form>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}