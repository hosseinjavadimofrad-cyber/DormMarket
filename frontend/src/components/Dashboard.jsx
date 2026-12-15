import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  ShoppingBag,
  Phone,
  CheckCircle2,
  Clock,
  Wallet,
  Edit3,
  Trash2,
  RotateCcw,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export default function Dashboard({ onOpenWallet, onOpenProfile, onDataChanged }) {
  const { user, fetchProfile } = useAuth();
  const [data, setData] = useState({ created_campaigns: [], my_participations: [] });
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('created');

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/campaigns/my-dashboard/');
      setData(res.data);
    } catch {
      toast.error('خطا در دریافت اطلاعات داشبورد');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleDeleteCampaign = async (camp) => {
    if (!window.confirm(`آیا از حذف کمپین «${camp.product_name}» مطمئنی؟\nمبلغ سهم تمام مشارکت‌کنندگان به کیف پولشان برمی‌گردد.`)) {
      return;
    }
    try {
      const res = await api.delete(`/campaigns/${camp.id}/`);
      toast.success(res.data?.detail || 'کمپین حذف شد.');
      await Promise.all([fetchDashboard(), fetchProfile()]);
      onDataChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در حذف کمپین.');
    }
  };

  const handleCancelParticipation = async (item) => {
    if (!window.confirm(`آیا رزرو «${item.campaign_name}» را لغو می‌کنی؟\nمبلغ ${formatPrice(item.total_cost)} تومان به کیف پولت برمی‌گردد.`)) {
      return;
    }
    try {
      const res = await api.delete(`/campaigns/participations/${item.id}/`);
      toast.success(res.data?.detail || 'رزرو لغو شد و مبلغ به کیف پول بازگشت.');
      await Promise.all([fetchDashboard(), fetchProfile()]);
      onDataChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'خطا در لغو رزرو.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 grid gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-3xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* کارت پروفایل و کیف پول */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-600 via-violet-600 to-purple-700 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/20 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black">
              سلام {user?.first_name || 'دانشجو'} {user?.last_name} 👋
            </h2>
            <button
              onClick={onOpenProfile}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold backdrop-blur-md transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              ویرایش پروفایل
            </button>
          </div>
          <p className="text-indigo-100 text-sm mt-1.5">
            {user?.dormitory_name
              ? `${user.dormitory_name} — اتاق ${user.room_number} • ${user.phone_number}`
              : user?.phone_number}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3 bg-white/15 backdrop-blur-md px-5 py-3.5 rounded-2xl">
          <Wallet className="w-7 h-7 text-amber-300" />
          <div>
            <p className="text-xs text-indigo-100">موجودی کیف پول</p>
            <p className="text-xl font-black">{formatPrice(user?.wallet_balance)} تومان</p>
          </div>
          <button
            onClick={onOpenWallet}
            className="mr-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold shadow-md transition-all active:scale-95 cursor-pointer"
          >
            + شارژ کیف پول
          </button>
        </div>
      </div>

      {/* تب‌های داشبورد */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setSubTab('created')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
            subTab === 'created'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>باکس‌های من (سرگروه) ({data.created_campaigns.length})</span>
        </button>

        <button
          onClick={() => setSubTab('participations')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
            subTab === 'participations'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>سهام رزرو شده من ({data.my_participations.length})</span>
        </button>
      </div>

      {/* محتوای تب‌ها */}
      {subTab === 'created' ? (
        data.created_campaigns.length === 0 ? (
          <div className="text-center py-16 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500">
            هنوز هیچ کمپینی به عنوان سرگروه نساخته‌ای.
          </div>
        ) : (
          <div className="space-y-4">
            {data.created_campaigns.map((camp) => (
              <motion.div
                key={camp.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                      {camp.product_name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      ظرفیت کل: {camp.total_capacity} • باقی‌مانده: {camp.remaining_capacity} • قیمت واحد:{' '}
                      {formatPrice(camp.unit_price)} تومان
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                        camp.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                      }`}
                    >
                      {camp.status === 'completed' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> تکمیل شده
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" /> فعال
                        </>
                      )}
                    </span>

                    <button
                      onClick={() => handleDeleteCampaign(camp)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      حذف کمپین
                    </button>
                  </div>
                </div>

                {/* لیست مشارکت‌کنندگان */}
                <div className="mt-4">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">
                    لیست هم‌خوابگاهی‌های مشارکت‌کننده برای تحویل:
                  </p>
                  {camp.participants?.length > 0 ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {camp.participants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-100">{p.user_name}</p>
                            {p.user_dorm && (
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3" /> {p.user_dorm} (اتاق {p.user_room})
                              </p>
                            )}
                            <p className="text-slate-500 flex items-center gap-1 mt-0.5" dir="ltr">
                              <Phone className="w-3 h-3" /> {p.user_phone}
                            </p>
                          </div>
                          <div className="text-left">
                            <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold">
                              {p.reserved_shares} سهم
                            </span>
                            <p className="text-[11px] text-slate-500 mt-1">{formatPrice(p.total_cost)} ت</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">هنوز کسی در این باکس سهمی رزرو نکرده است.</p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )
      ) : data.my_participations.length === 0 ? (
        <div className="text-center py-16 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500">
          هنوز در هیچ کمپینی سهمی رزرو نکرده‌ای.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {data.my_participations.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white">{item.campaign_name}</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    تعداد سهم رزرو شده:{' '}
                    <strong className="text-indigo-600 dark:text-indigo-400">{item.reserved_shares} عدد</strong>
                  </p>
                  <p className="text-sm font-black text-slate-800 dark:text-slate-100 mt-2">
                    مبلغ پرداختی: {formatPrice(item.total_cost)} تومان
                  </p>
                </div>
                <span
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${
                    item.campaign_status === 'completed'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  {item.campaign_status === 'completed' ? 'تکمیل شده' : 'در انتظار تکمیل'}
                </span>
              </div>

              <button
                onClick={() => handleCancelParticipation(item)}
                className="w-full py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>لغو رزرو و بازگشت وجه به کیف پول</span>
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}