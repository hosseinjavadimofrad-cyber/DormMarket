import { useEffect, useState } from 'react';
import { Users, Wallet, Package, CheckCircle, CreditCard } from 'lucide-react';
import api from '../services/api';

const formatPrice = (num) => Number(num || 0).toLocaleString('fa-IR');

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/campaigns/admin-stats/').then(res => setStats(res.data)).catch(() => {});
  }, []);

  if (!stats) return <div className="p-10 text-center animate-pulse">در حال بارگذاری آمار مدیر...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-black mb-6">📈 داشبورد مدیریت کلان پلتفرم</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-indigo-500 text-white p-6 rounded-3xl shadow-lg">
          <Wallet className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">مجموع پول در گردش (کیف پول‌ها)</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.total_wallet)} ت</p>
        </div>
        <div className="bg-emerald-500 text-white p-6 rounded-3xl shadow-lg">
          <CreditCard className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">مجموع تراکنش‌های موفق بانکی</p>
          <p className="text-3xl font-black mt-1">{formatPrice(stats.total_transactions)} ت</p>
        </div>
        <div className="bg-violet-500 text-white p-6 rounded-3xl shadow-lg">
          <Users className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">تعداد کل دانشجویان ثبت‌نامی</p>
          <p className="text-3xl font-black mt-1">{stats.total_users} نفر</p>
        </div>
        <div className="bg-sky-500 text-white p-6 rounded-3xl shadow-lg">
          <Package className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">باکس‌های در حال عضوگیری</p>
          <p className="text-3xl font-black mt-1">{stats.active_campaigns} باکس</p>
        </div>
        <div className="bg-amber-500 text-white p-6 rounded-3xl shadow-lg">
          <CheckCircle className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-semibold opacity-90">باکس‌های موفق و تکمیل شده</p>
          <p className="text-3xl font-black mt-1">{stats.completed_campaigns} باکس</p>
        </div>
      </div>
    </div>
  );
}