import { useEffect, useState } from 'react';
import { Timer, AlertCircle } from 'lucide-react';

function getRemaining(deadline) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, diff: 0 };

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { expired: false, days, hours, minutes, seconds, diff };
}

export default function CountdownTimer({ deadline, status, compact = false }) {
  const [remaining, setRemaining] = useState(() => getRemaining(deadline));

  useEffect(() => {
    if (!deadline) return undefined;
    const tick = () => setRemaining(getRemaining(deadline));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  if (!deadline || !remaining) return null;
  if (status && !['open', 'active', 'expired'].includes(status)) return null;

  const isExpired = status === 'expired' || remaining.expired;
  const isUrgent = !isExpired && remaining.diff < 6 * 3600 * 1000;
  const isSoon = !isExpired && !isUrgent && remaining.diff < 24 * 3600 * 1000;

  let text = '';
  if (isExpired) {
    text = 'مهلت به پایان رسید';
  } else if (remaining.days > 0) {
    text = `${remaining.days.toLocaleString('fa-IR')} روز و ${remaining.hours.toLocaleString('fa-IR')} ساعت مانده`;
  } else if (remaining.hours > 0) {
    text = `${remaining.hours.toLocaleString('fa-IR')} ساعت و ${remaining.minutes.toLocaleString('fa-IR')} دقیقه مانده`;
  } else {
    text = `${remaining.minutes.toLocaleString('fa-IR')} دقیقه و ${remaining.seconds.toLocaleString('fa-IR')} ثانیه مانده`;
  }

  const colorClass = isExpired
    ? 'bg-slate-200/90 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
    : isUrgent
    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800'
    : isSoon
    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    : 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-100 dark:border-indigo-900';

  return (
    <div
      className={`inline-flex items-center gap-1.5 border font-bold tabular-nums tracking-normal ${
        compact ? 'px-2.5 py-1 rounded-xl text-[11px]' : 'px-3 py-1.5 rounded-xl text-xs'
      } ${colorClass}`}
    >
      {isExpired ? (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Timer className={`w-3.5 h-3.5 shrink-0 ${isUrgent ? 'animate-pulse' : ''}`} />
      )}
      <span>{text}</span>
    </div>
  );
}
