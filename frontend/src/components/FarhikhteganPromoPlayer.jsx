import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  X,
  Film,
  Building2,
  ShieldCheck,
  TrendingDown,
  ShoppingBag,
  Users,
  CheckCircle2,
  Package,
  ArrowLeft,
  Video,
  Layers,
  Coffee,
  Droplets,
  BookOpen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import { createTeaserAudioEngine } from '../utils/teaserAudio';
import { ZarinpalLogo } from './BrandLogos';
import realDormFrameImg from '../assets/teaser/farhikhtegan-dorm-real.jpg';
import magic3dFrameImg from '../assets/teaser/farhikhtegan-dorm-3d.jpg';
import deliveryCampusBgImg from '../assets/teaser/farhikhtegan-delivery-bg.jpg';

const TOTAL_DURATION_MS = 24000;
const SCENE_DURATION_MS = 6000;
const OPTIONAL_VIDEO_URL = '/videos/farhikhtegan-promo.mp4';

const SCENE_DISSOLVE_TRANSITION = {
  duration: 0.54,
  ease: [0.22, 1, 0.36, 1],
};

const CAPTION_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1],
};

const SCENES = [
  { id: 0, startMs: 0, badge: 'سکانس ۱', label: '۱. خوابگاه‌های دانشجویی' },
  { id: 1, startMs: 6000, badge: 'سکانس ۲', label: '۲. صرفه‌جویی عمده' },
  { id: 2, startMs: 12000, badge: 'سکانس ۳', label: '۳. امانی و تحویل' },
  { id: 3, startMs: 18000, badge: 'سکانس ۴', label: '۴. شروع خرید' },
];

const WAVE_SPARKS = [
  { top: '16%', offset: 14, size: 7, color: '#22d3ee' },
  { top: '30%', offset: 26, size: 5, color: '#c084fc' },
  { top: '44%', offset: 18, size: 8, color: '#67e8f9' },
  { top: '58%', offset: 30, size: 6, color: '#a855f7' },
  { top: '72%', offset: 16, size: 7, color: '#38bdf8' },
  { top: '84%', offset: 24, size: 5, color: '#e879f9' },
];

const LIGHT_PARTICLES = [
  { left: '12%', top: '76%', size: 5, delay: '0s', dur: '5.5s' },
  { left: '26%', top: '82%', size: 4, delay: '1.2s', dur: '6.2s' },
  { left: '44%', top: '72%', size: 6, delay: '0.5s', dur: '5.8s' },
  { left: '63%', top: '84%', size: 4, delay: '1.8s', dur: '6.4s' },
  { left: '78%', top: '74%', size: 5, delay: '0.9s', dur: '5.2s' },
  { left: '89%', top: '80%', size: 4, delay: '2.1s', dur: '6s' },
];

const ROOMMATE_JOINERS = [
  { room: 'اتاق ۲۰۴', name: 'علیرضا م.', shares: '۲ سهم', color: 'from-violet-500 to-indigo-500', icon: Coffee },
  { room: 'اتاق ۲۰۸', name: 'حسین ر.', shares: '۳ سهم', color: 'from-emerald-500 to-teal-500', icon: Package },
  { room: 'اتاق ۳۱۲', name: 'مهدی ک.', shares: '۲ سهم', color: 'from-amber-500 to-orange-500', icon: Droplets },
  { room: 'اتاق ۴۰۵', name: 'امیرحسین ن.', shares: '۳ سهم', color: 'from-sky-500 to-cyan-500', icon: BookOpen },
];

function formatTimePersian(ms) {
  const totalSec = Math.max(0, Math.min(24, Math.floor(ms / 1000)));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${mm}:${ss}`.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

function getSceneCaption(sceneIdx, sceneProgress) {
  if (sceneIdx === 0) {
    return sceneProgress >= 0.52
      ? 'تحول هوشمند خرید گروهی در خوابگاه‌های دانشجویی — مستقیم با قیمت عمده.'
      : 'غروب طلایی محوطه خوابگاه‌های دانشجویی؛ آغاز یک خرید گروهی به‌صرفه.';
  }
  if (sceneIdx === 1) {
    return sceneProgress >= 0.72
      ? 'ظرفیت باکس با همراهی هم‌اتاقی‌ها تکمیل شد — تا ۳۲٪ صرفه‌جویی واقعی نسبت به خرید تکی.'
      : 'هم‌خوابگاهی‌ها از اتاق‌های مختلف به باکس می‌پیوندند و هزینه خرید عمده بین همه تقسیم می‌شود.';
  }
  if (sceneIdx === 2) {
    return sceneProgress >= 0.66
      ? 'تحویل حضوری جلوی درب خوابگاه با کد ۶ رقمی تایید و وجه امانی به‌صورت اتمیک با سرگروه تسویه شد.'
      : 'ارسال سریع سفارش گروهی به درب خوابگاه شما با پوشش پرداخت امانی زرین‌پال.';
  }
  return 'همین حالا به باکس‌های فعال خوابگاه خود بپیوندید یا باکس خرید جدید بسازید.';
}

/* کامیون/ون تحویل واقعی‌طور سه‌بعدی روشن، پرکنتراست و شفاف با جعبه‌های خرید گروهی و برند DormMarket */
function GlossyDeliveryVan3D({ isMoving, isBraking, arrived }) {
  return (
    <svg
      viewBox="0 0 340 162"
      className="w-full h-auto overflow-visible drop-shadow-[0_14px_22px_rgba(2,6,23,0.78)]"
      role="img"
      aria-label="ون تحویل هوشمند DormMarket"
    >
      <defs>
        {/* پرتو نور قوی و واضح چراغ جلوی LED روی آسفالت */}
        <linearGradient id="dmVanBeamStrong" x1="1" y1="0.45" x2="0" y2="0.55">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="28%" stopColor="#fef08a" stopOpacity="0.62" />
          <stop offset="68%" stopColor="#fde68a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>

        {/* بدنه سفید مرواریدی روشن و پرکنتراست */}
        <linearGradient id="dmVanPearlBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#f8fafc" />
          <stop offset="78%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>

        {/* هایلایت براق بالای بدنه */}
        <linearGradient id="dmVanTopSheen" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="55%" stopColor="#ede9fe" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
        </linearGradient>

        {/* نوار برند بنفش-نیلی-فیروزه‌ای روشن و شاخص */}
        <linearGradient id="dmVanVibrantStripe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="52%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>

        {/* شیشه کابین بازتاب‌دار روشن و شفاف */}
        <linearGradient id="dmVanCabinGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.95" />
          <stop offset="32%" stopColor="#38bdf8" stopOpacity="0.82" />
          <stop offset="72%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        {/* محفظه نمایش جعبه‌های خرید گروهی داخل بار */}
        <linearGradient id="dmCargoBayBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>

        {/* سایه عمیق و واضح زیر خودرو روی آسفالت */}
        <radialGradient id="dmVanRoadShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.88" />
          <stop offset="68%" stopColor="#020617" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>

        {/* هاله درخشان قرمز چراغ ترمز */}
        <radialGradient id="dmBrakeFlare" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff2e55" stopOpacity="1" />
          <stop offset="42%" stopColor="#f43f5e" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
        </radialGradient>

        {/* رینگ آلومینیومی نقره‌ای براق */}
        <radialGradient id="dmBrightAlloyRim" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="62%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
      </defs>

      {/* سایه تماس عمیق و طبیعی روی آسفالت */}
      <ellipse cx="188" cy="142" rx="134" ry="13" fill="url(#dmVanRoadShadow)" />

      {/* پرتو نور مخروطی قوی چراغ جلو روی آسفالت */}
      <polygon points="58,97 -72,62 -72,138 58,118" fill="url(#dmVanBeamStrong)" />

      {/* خطوط سرعت درخشان پشت ون حین حرکت */}
      {isMoving && !isBraking && (
        <g opacity="0.9">
          <line x1="312" y1="42" x2="366" y2="42" stroke="#22d3ee" strokeWidth="2.8" strokeLinecap="round" className="dm-speed-line" />
          <line x1="316" y1="64" x2="380" y2="64" stroke="#c4b5fd" strokeWidth="3" strokeLinecap="round" className="dm-speed-line" style={{ animationDelay: '0.14s' }} />
          <line x1="312" y1="88" x2="358" y2="88" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" className="dm-speed-line" style={{ animationDelay: '0.28s' }} />
        </g>
      )}

      {/* بدنه اصلی با تعلیق نرم روی جاده و شیب ترمز */}
      <g
        className={isMoving ? 'dm-van-suspension' : ''}
        style={{
          transformOrigin: '180px 130px',
          transform: isBraking ? 'rotate(-1.5deg)' : 'rotate(0deg)',
          transition: 'transform 260ms ease-out',
        }}
      >
        {/* چراغ سقفی کوچک برند */}
        <rect x="122" y="14" width="38" height="9" rx="4.5" fill="url(#dmVanVibrantStripe)" stroke="#e9d5ff" strokeWidth="1" />
        <rect x="131" y="17" width="20" height="3" rx="1.5" fill="#ffffff" opacity="0.92" />

        {/* بدنه یکپارچه سفید مرواریدی براق با حاشیه تیز */}
        <path
          d="M122 22 L292 22 Q310 22 312 39 L316 112 Q316 125 302 125 L68 125 Q54 125 54 110 L56 88 Q57 78 69 71 L98 35 Q106 22 122 22 Z"
          fill="url(#dmVanPearlBody)"
          stroke="#ffffff"
          strokeWidth="1.8"
        />

        {/* هایلایت براق بالای سقف و شانه */}
        <path
          d="M120 25 L290 25 Q304 25 307 37 L308 49 L106 49 L110 32 Q114 25 120 25 Z"
          fill="url(#dmVanTopSheen)"
        />

        {/* خط کانتور بدنه و درز درب */}
        <line x1="134" y1="78" x2="312" y2="78" stroke="#94a3b8" strokeOpacity="0.55" strokeWidth="1.4" />
        <line x1="134" y1="79.5" x2="312" y2="79.5" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M144 26 L144 121" stroke="#94a3b8" strokeOpacity="0.6" strokeWidth="1.3" />
        <rect x="127" y="84" width="11" height="3.6" rx="1.8" fill="#334155" />

        {/* نوار برند بنفش-نیلی-فیروزه‌ای در پایین بدنه */}
        <path
          d="M66 101 L314 101 L315 115 Q314 123 304 123 L68 123 Q58 123 58 114 Z"
          fill="url(#dmVanVibrantStripe)"
        />
        <line x1="66" y1="101" x2="314" y2="101" stroke="#f5f3ff" strokeWidth="1.5" />

        {/* سپر جلو و عقب + جلوپنجره با خطوط تیز */}
        <path d="M52 106 Q51 125 69 126 L86 126 L86 108 Q66 106 52 106 Z" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
        <path d="M300 108 L316 108 Q319 124 305 126 L296 126 Z" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
        <rect x="54" y="92" width="13" height="13" rx="2.8" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
        <line x1="56" y1="96" x2="65" y2="96" stroke="#94a3b8" strokeWidth="1" />
        <line x1="56" y1="100" x2="65" y2="100" stroke="#94a3b8" strokeWidth="1" />

        {/* شیشه جلوی کابین با بازتاب آسمان و آینه بغل */}
        <path
          d="M102 35 L136 35 L136 73 L73 73 Q75 66 82 58 Z"
          fill="url(#dmVanCabinGlass)"
          stroke="#1e293b"
          strokeWidth="1.5"
        />
        <polygon points="97,37 115,37 92,71 79,71" fill="#ffffff" opacity="0.34" />
        <rect x="85" y="63" width="10" height="13" rx="3.2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />

        {/* چراغ جلوی LED بسیار روشن */}
        <path d="M56 86 Q64 83 75 87 L72 95 Q60 96 55 93 Z" fill="#ffffff" stroke="#f59e0b" strokeWidth="1.1" />
        <circle cx="60" cy="90" r="8" fill="#fef08a" opacity="0.72" />

        {/* چراغ خطر قرمز عقب + هاله روشن هنگام ترمز و توقف */}
        <rect
          x="309"
          y="76"
          width="7.5"
          height="21"
          rx="2.8"
          fill={isBraking || arrived ? '#ff2e55' : '#e11d48'}
        />
        {(isBraking || arrived) && (
          <circle cx="313" cy="86" r="22" fill="url(#dmBrakeFlare)" />
        )}

        {/* محفظه شیشه‌ای بار با جعبه‌های خرید گروهی چیده‌شده */}
        <g transform="translate(152, 31)">
          <rect x="0" y="0" width="54" height="30" rx="6" fill="url(#dmCargoBayBg)" stroke="#a78bfa" strokeWidth="1.2" />
          {/* جعبه اول (نارنجی/طلایی) */}
          <rect x="5" y="10" width="15" height="15" rx="2.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="0.9" />
          <line x1="12.5" y1="10" x2="12.5" y2="25" stroke="#fef3c7" strokeWidth="1.1" />
          {/* جعبه دوم (سبز زمردی) */}
          <rect x="21" y="7" width="16" height="18" rx="2.5" fill="#10b981" stroke="#d1fae5" strokeWidth="0.9" />
          <line x1="29" y1="7" x2="29" y2="25" stroke="#d1fae5" strokeWidth="1.1" />
          {/* جعبه سوم (بنفش-آبی) */}
          <rect x="38" y="12" width="12" height="13" rx="2.2" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.9" />
          {/* انعکاس شیشه */}
          <polygon points="4,2 18,2 10,28 2,28" fill="#ffffff" opacity="0.16" />
        </g>

        {/* تابلوی خوانا و پرکنتراست برند DormMarket روی بدنه باری */}
        <g transform="translate(212, 31)">
          <rect
            x="0"
            y="0"
            width="92"
            height="34"
            rx="7.5"
            fill="#ffffff"
            stroke="#7c3aed"
            strokeWidth="1.4"
          />
          <rect x="68" y="6" width="19" height="22" rx="5" fill="url(#dmVanVibrantStripe)" />
          <path
            d="M73.5 14 L81.5 14 L82.5 22 L72.5 22 Z M75.5 14 Q77.5 10.2 79.5 14"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="35"
            y="16.5"
            textAnchor="middle"
            fill="#1e1b4b"
            fontSize="10.4"
            fontWeight="700"
            fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
          >
            DormMarket
          </text>
          <text
            x="35"
            y="28"
            textAnchor="middle"
            fill="#6d28d9"
            fontSize="7"
            fontWeight="600"
            fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
          >
            ارسال گروهی خوابگاه
          </text>
        </g>

        {/* تگ زیرین خوانا روی بدنه سفید */}
        <rect x="152" y="67" width="152" height="22" rx="6" fill="#eef2ff" stroke="#c7d2fe" strokeWidth="1" />
        <text
          x="228"
          y="81.5"
          textAnchor="middle"
          fill="#312e81"
          fontSize="9.2"
          fontWeight="700"
          fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
        >
          خوابگاه‌های دانشجویی — تحویل امانی
        </text>

        {/* گلگیرهای تیره */}
        <path d="M80 126 A25 25 0 0 1 130 126" fill="#020617" />
        <path d="M238 126 A25 25 0 0 1 288 126" fill="#020617" />
      </g>

      {/* چرخ جلو و عقب با رینگ آلومینیومی نقره‌ای براق چرخان */}
      {[105, 263].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 128)`}>
          <g className={isMoving ? 'dm-promo-wheel' : ''}>
            <circle cx="0" cy="0" r="20.5" fill="#0f172a" stroke="#475569" strokeWidth="2" />
            <circle cx="0" cy="0" r="16.5" fill="none" stroke="#1e293b" strokeWidth="2.4" />
            <circle cx="0" cy="0" r="12.5" fill="url(#dmBrightAlloyRim)" stroke="#475569" strokeWidth="1" />
            {[0, 60, 120].map((deg) => (
              <line
                key={deg}
                x1="-10.5"
                y1="0"
                x2="10.5"
                y2="0"
                stroke="#334155"
                strokeWidth="2"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="3.8" fill="#6366f1" stroke="#ffffff" strokeWidth="1.2" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/* سکانس ۱: تحول سینمایی نمای واقعی خوابگاه سمنان و ون سفید به انیمیشن سه‌بعدی پیکساری با موج انرژی بنفش-فیروزه‌ای */
function SceneOneDormitory({ sceneProgress }) {
  const rawWaveT = Math.min(1, Math.max(0, (sceneProgress - 0.22) / 0.56));
  const easedWaveT =
    rawWaveT < 0.5
      ? 4 * rawWaveT * rawWaveT * rawWaveT
      : 1 - Math.pow(-2 * rawWaveT + 2, 3) / 2;
  const waveLeftPct = 104 - easedWaveT * 114;
  const clipLeftPct = Math.max(0, Math.min(100, waveLeftPct));
  const showWaveBeam = rawWaveT > 0.01 && rawWaveT < 0.99;
  const morphedPastHalf = rawWaveT >= 0.52;

  return (
    <motion.div
      key="promo-scene-1"
      initial={{ opacity: 0, scale: 1.045 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.965 }}
      transition={SCENE_DISSOLVE_TRANSITION}
      className="absolute inset-0 w-full h-full overflow-hidden select-none bg-slate-950 will-change-transform"
    >
      {/* هر دو فریم هم‌زاویه باندل‌شده توسط Vite داخل ظرف مشترک Ken Burns */}
      <div className="absolute inset-0 dm-ken-burns">
        <img
          src={realDormFrameImg}
          alt="نمای واقعی غروب طلایی محوطه خوابگاه‌های دانشجویی"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <img
          src={magic3dFrameImg}
          alt="تحول سه‌بعدی خرید گروهی خوابگاه‌های دانشجویی با باکس‌های شناور"
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            clipPath: `inset(0 0 0 ${clipLeftPct}%)`,
            filter: 'saturate(1.16) contrast(1.06) brightness(1.03)',
          }}
        />

        {/* موج انرژی درخشان بنفش و فیروزه‌ای هنگام عبور از راست به چپ */}
        {showWaveBeam && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-20"
            style={{ left: `${waveLeftPct}%` }}
          >
            <div className="absolute inset-y-0 -left-16 w-32 bg-gradient-to-r from-cyan-400/0 via-violet-500/55 to-cyan-400/0 blur-2xl" />
            <div className="absolute inset-y-0 -left-5 w-12 bg-gradient-to-r from-transparent via-cyan-300/85 to-violet-500/75 blur-sm" />
            <div className="absolute inset-y-0 -left-[2px] w-[4px] bg-gradient-to-b from-violet-200 via-white to-cyan-200 shadow-[0_0_24px_6px_rgba(34,211,238,0.9),0_0_52px_14px_rgba(139,92,246,0.85)]" />
            {WAVE_SPARKS.map((sp, i) => (
              <span
                key={i}
                className="absolute rounded-full"
                style={{
                  top: sp.top,
                  left: `${sp.offset}px`,
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 12px 3px ${sp.color}`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* بج‌های بالایی با فاصله ایمن در موبایل */}
      <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-3.5 top-2.5 sm:top-3.5 z-20 flex flex-wrap items-center justify-between gap-1.5">
        <motion.span
          initial={{ opacity: 0, y: -8, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="px-2.5 sm:px-3 py-1 rounded-xl text-white text-[10.5px] sm:text-xs font-semibold shadow-lg border border-white/30 backdrop-blur-md inline-flex items-center gap-1.5"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0 text-amber-200" />
          <span>خوابگاه‌های دانشجویی</span>
        </motion.span>

        <span
          className={`px-2.5 py-1 rounded-full backdrop-blur-md border text-[10px] sm:text-[11px] font-semibold transition-colors duration-300 ${
            morphedPastHalf
              ? 'bg-cyan-500/30 border-cyan-300/50 text-cyan-100'
              : 'bg-slate-950/60 border-white/25 text-amber-200'
          }`}
        >
          {morphedPastHalf ? 'انیمیشن سه‌بعدی DormMarket' : 'غروب محوطه خوابگاه'}
        </span>
      </div>

      {/* ذرات نورانی شناور */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {LIGHT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="dm-promo-particle absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: morphedPastHalf ? 'rgba(103, 232, 249, 0.9)' : 'rgba(253, 230, 138, 0.85)',
              boxShadow: morphedPastHalf
                ? '0 0 10px rgba(139, 92, 246, 0.9)'
                : '0 0 8px rgba(253, 230, 138, 0.8)',
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

/* سکانس ۲: همراهی هم‌اتاقی‌ها + شمارشگر زنده ۳۲٪ صرفه‌جویی عمده (فشرده و بدون ۱ پیکسل بریدگی در موبایل) */
function SceneTwoGroupSavings({ sceneProgress }) {
  const fillPercent = Math.min(100, Math.round(20 + sceneProgress * 88));
  const joinedCount = Math.min(4, Math.floor(sceneProgress * 5.2) + 1);
  const showSavingBadge = sceneProgress >= 0.35;
  const animatedSavingPct = showSavingBadge
    ? Math.min(32, Math.round(((sceneProgress - 0.35) / 0.35) * 32))
    : 0;

  return (
    <motion.div
      key="promo-scene-2"
      initial={{ opacity: 0, scale: 1.045 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.965 }}
      transition={SCENE_DISSOLVE_TRANSITION}
      className="absolute inset-0 w-full h-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#3b0764] p-2.5 sm:p-5 flex flex-col justify-center gap-2.5 sm:gap-4 select-none will-change-transform"
    >
      <div className="pointer-events-none absolute -top-16 -left-16 w-56 h-56 rounded-full bg-violet-500/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-emerald-400/20 blur-3xl animate-float-delayed" />

      {/* ردیف بالای فشرده بدون سرریز در موبایل */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/14 border border-white/25 text-[11px] sm:text-xs font-semibold text-indigo-100 backdrop-blur-md">
          <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          مشارکت هم‌اتاقی‌ها
        </span>

        <AnimatePresence>
          {showSavingBadge && (
            <motion.span
              initial={{ opacity: 0, scale: 0.72, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-white text-[11px] sm:text-xs font-bold shadow-lg shadow-emerald-500/40 border border-emerald-200/40 tabular-nums"
            >
              <TrendingDown className="w-3.5 h-3.5 shrink-0" />
              تا {animatedSavingPct.toLocaleString('fa-IR')}٪ صرفه‌جویی عمده
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* کارت‌های اتاق‌ها: چیدمان افقی کم‌ارتفاع در موبایل (۲×۲ کامل داخل کادر) و ۴ ستونه در دسکتاپ */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {ROOMMATE_JOINERS.map((rm, idx) => {
          const joined = idx < joinedCount;
          const Icon = rm.icon;
          return (
            <motion.div
              key={rm.room}
              initial={{ opacity: 0.25, y: 10, scale: 0.94 }}
              animate={
                joined
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0.34, y: 6, scale: 0.95 }
              }
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`rounded-xl sm:rounded-2xl p-2 sm:p-3 border backdrop-blur-md transition-colors flex items-center sm:flex-col sm:items-stretch gap-2 sm:gap-2.5 ${
                joined
                  ? 'bg-white/16 border-white/35 shadow-lg shadow-indigo-950/30'
                  : 'bg-white/5 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between shrink-0 sm:w-full">
                <span
                  className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br ${rm.color} text-white flex items-center justify-center shadow-sm shrink-0`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                </span>
                <span className="hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/15 text-white tabular-nums">
                  {rm.shares}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] sm:text-sm font-bold text-white truncate">{rm.room}</p>
                  <span className="sm:hidden text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-white tabular-nums shrink-0">
                    {rm.shares}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-white/85 truncate">{rm.name}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* نوار پیشرفت ظرفیت باکس — کاملاً داخل کادر موبایل بدون بریدگی */}
      <div className="relative z-10 rounded-xl sm:rounded-2xl bg-white/12 border border-white/25 backdrop-blur-md p-2.5 sm:p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-sm text-white">
          <span className="font-semibold flex items-center gap-1.5 truncate">
            <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
            باکس عمده خوابگاهی
          </span>
          <span className="font-bold text-emerald-300 tabular-nums shrink-0">
            {fillPercent.toLocaleString('fa-IR')}٪ {fillPercent >= 100 ? 'تکمیل شد!' : 'در حال تکمیل'}
          </span>
        </div>
        <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-950/70 overflow-hidden p-0.5">
          <div
            className="animate-progress-sheen h-full rounded-full bg-gradient-to-l from-emerald-400 via-teal-400 to-indigo-400 transition-all duration-100"
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}

/* سکانس ۳: کامیون/ون تحویل براق سه‌بعدی بزرگ و واضح روی پس‌زمینه باندل‌شده جاده و سردر خوابگاه */
function SceneThreeEscrowDelivery({ sceneProgress }) {
  // حرکت نرم و شتاب‌یافته GPU از سمت راست جاده تا مرکز-چپ جلوی سردر نورانی خوابگاه
  const travelT = Math.min(1, sceneProgress / 0.66);
  const easedT = 1 - Math.pow(1 - travelT, 2.4);

  const vanLeftPct = 82 - easedT * 63; // از ۸۲٪ (ورود روان از راست) تا ۱۹٪ (مرکز-چپ جلوی سردر)
  const vanBottomPct = 16 - easedT * 8; // هم‌تراز با آسفالت از ۱۶٪ تا ۸٪
  const vanScale = 0.86 + easedT * 0.18;
  const isMoving = travelT < 0.985;
  const isBraking = travelT >= 0.74 && travelT < 0.99;
  const arrived = sceneProgress >= 0.66;

  return (
    <motion.div
      key="promo-scene-3"
      initial={{ opacity: 0, scale: 1.045 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.965 }}
      transition={SCENE_DISSOLVE_TRANSITION}
      className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950 select-none will-change-transform"
    >
      {/* پس‌زمینه سینمایی با حرکت ظریف Ken Burns (فقط transform برای ۶۰ فریم روان) */}
      <div className="absolute inset-0 dm-ken-burns-subtle">
        <img
          src={deliveryCampusBgImg}
          alt="جاده و سردر نورانی خوابگاه دانشجویی"
          className="w-full h-full object-cover object-bottom"
        />
      </div>
      {/* سایه بسیار ملایم فقط در لبه بالایی برای خوانایی بج‌ها؛ جاده و کامیون کاملاً روشن بمانند */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-slate-950/65 to-transparent" />

      {/* نوار بج‌های بالایی کاملاً جدا از کامیون */}
      <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-3.5 top-2.5 sm:top-3.5 z-30 flex flex-wrap items-center justify-between gap-1.5">
        <motion.span
          initial={{ opacity: 0, scale: 0.92, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-slate-950/75 backdrop-blur-md border border-emerald-300/45 text-white text-[10.5px] sm:text-xs font-semibold shadow-lg"
        >
          <ZarinpalLogo className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-md shrink-0" />
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" />
          <span>پرداخت امانی زرین‌پال</span>
        </motion.span>

        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-950/80 backdrop-blur-md border border-amber-300/45 text-amber-100 text-[10px] sm:text-xs font-semibold shadow-md">
          <Building2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>ارسال به درب خوابگاه</span>
        </span>
      </div>

      {/* بج سبز درخشان کد تحویل ۶ رقمی کنار/بالای کامیون پس از توقف جلوی سردر */}
      <AnimatePresence>
        {arrived && (
          <motion.div
            initial={{ opacity: 0, scale: 0.72, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 380, damping: 18 }}
            className="pointer-events-none absolute left-3 sm:left-6 top-[54px] sm:top-[62px] z-30"
          >
            <span className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-white text-[11px] sm:text-xs font-bold shadow-[0_0_24px_rgba(16,185,129,0.7)] border border-emerald-100/60">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>کد تحویل ۶ رقمی ✓</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* موج نورانی تحویل هنگام توقف خودرو جلوی درب خوابگاه */}
      {arrived && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          style={{ left: '16%', bottom: '18%' }}
        >
          <span className="dm-delivery-pulse block w-16 h-16 sm:w-24 sm:h-24 rounded-full border-2 border-emerald-300/90 bg-cyan-400/20 shadow-[0_0_28px_rgba(52,211,153,0.75)]" />
        </div>
      )}

      {/* کامیون/ون تحویل براق سه‌بعدی بزرگ و کاملاً واضح روی جاده */}
      <div
        dir="ltr"
        className="pointer-events-none absolute z-20 w-[195px] sm:w-[275px] md:w-[310px] will-change-transform"
        style={{
          left: `${vanLeftPct}%`,
          bottom: `${vanBottomPct}%`,
          transform: `translate3d(0, 0, 0) scale(${vanScale})`,
          transformOrigin: 'bottom center',
        }}
      >
        <GlossyDeliveryVan3D isMoving={isMoving} isBraking={isBraking} arrived={arrived} />
      </div>
    </motion.div>
  );
}

/* سکانس ۴: پایان‌بندی برند DormMarket با ورود مرحله‌ای ۶۰ فریم و وسط‌چین کامل بدون بریدگی در موبایل */
function SceneFourBrandFinale({ onExploreBoxes }) {
  return (
    <motion.div
      key="promo-scene-4"
      initial={{ opacity: 0, scale: 1.045 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.965 }}
      transition={SCENE_DISSOLVE_TRANSITION}
      className="absolute inset-0 w-full h-full overflow-hidden flex flex-col items-center justify-center text-center px-4 py-3 sm:py-6 select-none will-change-transform"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 35%, color-mix(in oklab, var(--brand-primary-hex) 65%, #312e81), #090d20 78%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-52 h-52 sm:w-72 sm:h-72 rounded-full border border-white/15 animate-ping"
        style={{ animationDuration: '3.2s' }}
      />
      <div className="pointer-events-none absolute w-60 h-60 sm:w-80 sm:h-80 rounded-full bg-white/10 blur-3xl animate-float-slow" />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {LIGHT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="dm-promo-particle absolute rounded-full bg-white/75 shadow-[0_0_8px_rgba(255,255,255,0.7)]"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center gap-2.5 sm:gap-4 max-w-md px-2">
        <motion.div
          initial={{ scale: 0.78, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-white shadow-2xl border border-white/30 shrink-0"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          <ShoppingBag className="w-6 h-6 sm:w-8 sm:h-8" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-1"
        >
          <p dir="ltr" className="text-xl sm:text-3xl font-bold text-white tracking-normal drop-shadow-sm">
            DormMarket
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white/95 leading-relaxed">
            بازارچه هوشمند خوابگاه‌های دانشجویی
          </p>
        </motion.div>

        <motion.button
          type="button"
          initial={{ opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
          onClick={onExploreBoxes}
          className="btn-shimmer-hover inline-flex items-center justify-center gap-2 px-4 py-2 sm:px-6 sm:py-2.5 rounded-2xl bg-white text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-semibold shadow-xl shadow-slate-950/35 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer shrink-0"
        >
          <span>مشاهده باکس‌های فعال</span>
          <ArrowLeft className="w-4 h-4 shrink-0 text-[var(--brand-primary-hex)]" />
        </motion.button>
      </div>
    </motion.div>
  );
}

/* اکولایزر صوتی زنده ۴ میله‌ای */
function LiveAudioEqualizer({ active }) {
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2.5px] h-3.5 px-0.5">
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className={`w-[2.5px] rounded-full transition-all duration-200 ${
            active
              ? `bg-emerald-400 dm-eq-bar-${bar}`
              : 'h-1 bg-slate-500'
          }`}
        />
      ))}
    </span>
  );
}

/* مودال سینمایی پخش‌کننده تیزر با چیدمان Mobile-First ضدبریدگی و زیرنویس مجزا */
function PromoVideoModal({ onClose, onExploreBoxes, audioEngine }) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [hasRealVideo, setHasRealVideo] = useState(false);
  const [useRealVideo, setUseRealVideo] = useState(false);
  const [sceneSweepNonce, setSceneSweepNonce] = useState(0);

  const rafRef = useRef(null);
  const lastFrameRef = useRef(null);
  const prevSceneRef = useRef(0);
  const lastSweepSceneRef = useRef(0);
  const sfxFlagsRef = useRef({
    waveWhoosh: false,
    waveChime: false,
    savingPop: false,
    deliveryPop: false,
    finaleFanfare: false,
  });

  const stopAudioNow = useCallback(() => {
    audioEngine?.destroy();
  }, [audioEngine]);

  const handleWrappedClose = useCallback(() => {
    stopAudioNow();
    onClose?.();
  }, [stopAudioNow, onClose]);

  const { isClosing, handleClose } = useAnimatedClose(handleWrappedClose);

  useEffect(() => {
    if (isClosing) {
      audioEngine?.pause();
    }
  }, [isClosing, audioEngine]);

  useEffect(() => {
    return () => {
      audioEngine?.destroy();
    };
  }, [audioEngine]);

  useEffect(() => {
    let cancelled = false;
    fetch(OPTIONAL_VIDEO_URL, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.toLowerCase().startsWith('video/')) {
          setHasRealVideo(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    audioEngine?.setMuted(isMuted);
  }, [isMuted, audioEngine]);

  useEffect(() => {
    if (useRealVideo || isClosing || !isPlaying) {
      audioEngine?.pause();
    } else {
      audioEngine?.start();
    }
  }, [isPlaying, useRealVideo, isClosing, audioEngine]);

  useEffect(() => {
    if (!isPlaying || useRealVideo || isClosing) {
      lastFrameRef.current = null;
      return undefined;
    }

    const tick = (now) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(80, now - lastFrameRef.current);
      lastFrameRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= TOTAL_DURATION_MS) {
          setIsPlaying(false);
          return TOTAL_DURATION_MS;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastFrameRef.current = null;
    };
  }, [isPlaying, useRealVideo, isClosing]);

  const activeSceneIdx = Math.min(3, Math.floor(elapsedMs / SCENE_DURATION_MS));
  const sceneProgress = Math.min(
    1,
    Math.max(0, (elapsedMs - activeSceneIdx * SCENE_DURATION_MS) / SCENE_DURATION_MS)
  );
  const overallPercent = Math.min(100, (elapsedMs / TOTAL_DURATION_MS) * 100);
  const currentSceneMeta = SCENES[activeSceneIdx] || SCENES[0];
  const currentCaption = getSceneCaption(activeSceneIdx, sceneProgress);

  useEffect(() => {
    if (activeSceneIdx !== lastSweepSceneRef.current) {
      lastSweepSceneRef.current = activeSceneIdx;
      setSceneSweepNonce((n) => n + 1);
    }
  }, [activeSceneIdx]);

  useEffect(() => {
    if (!isPlaying || useRealVideo || isClosing) return;

    if (activeSceneIdx !== prevSceneRef.current) {
      prevSceneRef.current = activeSceneIdx;
      if (activeSceneIdx === 3) {
        if (!sfxFlagsRef.current.finaleFanfare) {
          sfxFlagsRef.current.finaleFanfare = true;
          audioEngine?.playFanfare();
        }
      } else {
        audioEngine?.playWhoosh();
      }
    }

    if (activeSceneIdx === 0 && sceneProgress >= 0.22 && !sfxFlagsRef.current.waveWhoosh) {
      sfxFlagsRef.current.waveWhoosh = true;
      audioEngine?.playWhoosh();
    }

    if (activeSceneIdx === 0 && sceneProgress >= 0.54 && !sfxFlagsRef.current.waveChime) {
      sfxFlagsRef.current.waveChime = true;
      audioEngine?.playPopChime();
    }

    if (activeSceneIdx === 1 && sceneProgress >= 0.35 && !sfxFlagsRef.current.savingPop) {
      sfxFlagsRef.current.savingPop = true;
      audioEngine?.playPopChime();
    }

    if (activeSceneIdx === 2 && sceneProgress >= 0.66 && !sfxFlagsRef.current.deliveryPop) {
      sfxFlagsRef.current.deliveryPop = true;
      audioEngine?.playPopChime();
    }
  }, [activeSceneIdx, sceneProgress, isPlaying, useRealVideo, isClosing, audioEngine]);

  const resetSfxFlags = () => {
    prevSceneRef.current = 0;
    sfxFlagsRef.current = {
      waveWhoosh: false,
      waveChime: false,
      savingPop: false,
      deliveryPop: false,
      finaleFanfare: false,
    };
  };

  const handleTogglePlay = useCallback(() => {
    if (elapsedMs >= TOTAL_DURATION_MS) {
      resetSfxFlags();
      setElapsedMs(0);
      setIsPlaying(true);
      audioEngine?.restart();
      return;
    }
    setIsPlaying((p) => !p);
  }, [elapsedMs, audioEngine]);

  const handleReplay = useCallback(() => {
    resetSfxFlags();
    setElapsedMs(0);
    setIsPlaying(true);
    audioEngine?.restart();
  }, [audioEngine]);

  const handleSeek = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetMs = Math.round(ratio * TOTAL_DURATION_MS);
    const targetScene = Math.min(3, Math.floor(targetMs / SCENE_DURATION_MS));
    prevSceneRef.current = targetScene;
    sfxFlagsRef.current = {
      waveWhoosh: targetMs >= 1320,
      waveChime: targetMs >= 3240,
      savingPop: targetMs >= 8100,
      deliveryPop: targetMs >= 15960,
      finaleFanfare: targetMs >= 18000,
    };
    setElapsedMs(targetMs);
  }, []);

  const handleJumpScene = useCallback(
    (startMs) => {
      const targetScene = Math.min(3, Math.floor(startMs / SCENE_DURATION_MS));
      prevSceneRef.current = targetScene;
      sfxFlagsRef.current = {
        waveWhoosh: targetScene > 0,
        waveChime: targetScene > 0,
        savingPop: targetScene > 1,
        deliveryPop: targetScene > 2,
        finaleFanfare: targetScene === 3,
      };
      setElapsedMs(startMs);
      setIsPlaying(true);
      if (targetScene === 3) {
        audioEngine?.playFanfare();
      } else {
        audioEngine?.playWhoosh();
      }
    },
    [audioEngine]
  );

  const handleExploreFromFinale = useCallback(() => {
    handleClose();
    setTimeout(() => {
      onExploreBoxes?.();
    }, 260);
  }, [handleClose, onExploreBoxes]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-[70] bg-slate-950/84 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto tracking-normal ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        role="dialog"
        aria-modal="true"
        aria-label="تیزر معرفی سامانه خرید گروهی خوابگاه‌ها"
        className="w-[95vw] max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden my-auto"
      >
        {/* هدر سینمایی پلیر با تیتر کامل و خوانا روی موبایل */}
        <div className="shrink-0 px-3.5 sm:px-5 py-2.5 sm:py-3 bg-slate-950/92 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundImage: 'var(--brand-gradient)' }}
            >
              <Film className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-base font-bold text-white leading-snug">
                تیزر معرفی سامانه خرید گروهی خوابگاه‌ها
              </p>
              <p className="hidden sm:block text-[11px] text-slate-400 truncate mt-0.5">
                خرید عمده گروهی، پرداخت امانی زرین‌پال و تحویل حضوری درب خوابگاه
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasRealVideo && (
              <button
                type="button"
                onClick={() => setUseRealVideo((v) => !v)}
                className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {useRealVideo ? <Layers className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">
                  {useRealVideo ? 'تیزر انیمیشنی' : 'ویدیوی واقعی'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن پخش‌کننده تیزر"
              className="btn-close-modal-dark w-8.5 h-8.5 rounded-xl shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* بدنه قابل اسکرول ایمن برای نمایشگرهای کوتاه موبایل */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          {/* صحنه نمایش با ترنزیشن هم‌پوشان سینمایی Cross-Dissolve + موج نور گذرا */}
          <div className="relative shrink-0 w-full h-[290px] sm:h-[360px] md:h-[390px] min-h-[290px] sm:min-h-[360px] md:min-h-[390px] bg-slate-950 overflow-hidden">
            {useRealVideo && hasRealVideo ? (
              <video
                src={OPTIONAL_VIDEO_URL}
                controls
                autoPlay
                playsInline
                onError={() => setUseRealVideo(false)}
                className="w-full h-full min-h-[290px] sm:min-h-[360px] object-cover"
              />
            ) : (
              <>
                <AnimatePresence mode="sync" initial={false}>
                  {activeSceneIdx === 0 && (
                    <SceneOneDormitory key="s1" sceneProgress={sceneProgress} />
                  )}
                  {activeSceneIdx === 1 && (
                    <SceneTwoGroupSavings key="s2" sceneProgress={sceneProgress} />
                  )}
                  {activeSceneIdx === 2 && (
                    <SceneThreeEscrowDelivery key="s3" sceneProgress={sceneProgress} />
                  )}
                  {activeSceneIdx === 3 && (
                    <SceneFourBrandFinale key="s4" onExploreBoxes={handleExploreFromFinale} />
                  )}
                </AnimatePresence>

                {/* موج نور سینمایی ظریف هنگام انتقال بین سکانس‌ها */}
                {sceneSweepNonce > 0 && (
                  <div
                    key={`scene-light-sweep-${sceneSweepNonce}`}
                    aria-hidden="true"
                    className="dm-scene-light-sweep pointer-events-none absolute inset-y-0 left-0 w-[60%] z-40 bg-gradient-to-r from-transparent via-violet-300/35 to-transparent"
                    style={{
                      backgroundImage:
                        'linear-gradient(90deg, transparent 0%, rgba(167,139,250,0.22) 32%, rgba(255,255,255,0.42) 50%, rgba(34,211,238,0.24) 68%, transparent 100%)',
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* نوار زیرنویس اختصاصی و مجزا زیر صحنه با انیمیشن بسیار نرم fade + slide-up */}
          {!useRealVideo && (
            <div className="shrink-0 px-3.5 sm:px-5 py-2.5 min-h-[54px] sm:min-h-[52px] bg-gradient-to-l from-slate-950 via-slate-900/95 to-slate-950 border-t border-white/10 flex items-start sm:items-center gap-2.5 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeSceneIdx}-${currentCaption}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={CAPTION_TRANSITION}
                  className="flex items-start sm:items-center gap-2.5 w-full"
                >
                  <span
                    className="shrink-0 mt-0.5 sm:mt-0 px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-semibold text-white"
                    style={{ backgroundImage: 'var(--brand-gradient)' }}
                  >
                    {currentSceneMeta.badge}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-100 font-medium leading-relaxed">
                    {currentCaption}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* کنترل‌های واقعی پلیر + گرید ۲×۲ کامل هر ۴ سکانس در موبایل */}
          {!useRealVideo && (
            <div className="shrink-0 px-3.5 sm:px-5 py-3 bg-slate-950/95 border-t border-white/10 space-y-2.5">
              {/* نوار پیشرفت تعاملی */}
              <div
                dir="ltr"
                role="slider"
                tabIndex={0}
                aria-label="نوار پیشرفت ویدیو"
                aria-valuemin={0}
                aria-valuemax={24}
                aria-valuenow={Math.round(elapsedMs / 1000)}
                onClick={handleSeek}
                className="relative h-2.5 w-full rounded-full bg-white/12 cursor-pointer overflow-hidden"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{
                    width: `${overallPercent}%`,
                    backgroundImage: 'var(--brand-gradient)',
                  }}
                />
                {[25, 50, 75].map((mark) => (
                  <span
                    key={mark}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-slate-950/80"
                    style={{ left: `${mark}%` }}
                  />
                ))}
              </div>

              {/* ردیف کنترل‌های پخش، پخش مجدد، صدا+اکولایزر و تایمر */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'توقف موقت' : 'پخش'}
                    className="btn-brand h-9 px-3.5 rounded-xl text-xs font-semibold"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 shrink-0" />
                        <span>توقف</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 shrink-0 fill-white" />
                        <span>{elapsedMs >= TOTAL_DURATION_MS ? 'پخش مجدد' : 'ادامه پخش'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReplay}
                    title="پخش مجدد از ابتدا"
                    aria-label="پخش مجدد از ابتدا"
                    className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    title={isMuted ? 'وصل صدای تیزر' : 'قطع صدای تیزر'}
                    aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
                    className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      isMuted
                        ? 'bg-rose-500/20 border-rose-400/35 text-rose-200 hover:bg-rose-500/30'
                        : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    )}
                    <LiveAudioEqualizer active={isPlaying && !isMuted} />
                  </button>
                </div>

                <span
                  dir="ltr"
                  className="px-2.5 py-1.5 rounded-xl bg-white/8 border border-white/12 text-[11px] sm:text-xs font-semibold text-slate-200 tabular-nums whitespace-nowrap"
                >
                  {formatTimePersian(elapsedMs)} / ۰۰:۲۴
                </span>
              </div>

              {/* گرید ۲×۲ کامل و مرتب برای نمایش هر ۴ سکانس بدون بریدگی در موبایل */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {SCENES.map((sc) => {
                  const active = activeSceneIdx === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleJumpScene(sc.startMs)}
                      className={`h-9 px-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center text-center truncate ${
                        active
                          ? 'bg-white text-slate-900 border-white shadow-xs'
                          : 'bg-white/8 text-slate-200 border-white/12 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{sc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* کارت پیش‌نمایش جمع‌وجور و شیک در ویترین اصلی */
export default function FarhikhteganPromoPlayer({ onExploreBoxes }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeAudioEngine, setActiveAudioEngine] = useState(null);

  const handleOpenPromo = () => {
    const engine = createTeaserAudioEngine();
    engine.start();
    setActiveAudioEngine(engine);
    setModalOpen(true);
  };

  const handleClosePromo = () => {
    activeAudioEngine?.destroy();
    setActiveAudioEngine(null);
    setModalOpen(false);
  };

  return (
    <>
      <section
        aria-label="تیزر معرفی خرید گروهی در خوابگاه‌های دانشجویی"
        onClick={handleOpenPromo}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenPromo();
          }
        }}
        className="group relative rounded-3xl p-4 sm:p-5 lg:p-6 bg-gradient-to-br from-[#0B1026] via-[#1C144A] to-[#2E1065] border border-violet-400/30 shadow-2xl shadow-indigo-950/20 dark:shadow-black/50 hover:border-violet-300/55 hover:shadow-violet-950/35 transition-all duration-300 cursor-pointer overflow-hidden"
      >
        {/* هاله‌های نوری سینمایی و خط درخشان بالای کارت */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-cyan-400/70 via-fuchsia-400/90 to-violet-400/70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-fuchsia-500/20 blur-3xl animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-cyan-400/15 blur-3xl animate-float-delayed"
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-stretch lg:items-center gap-5 lg:gap-7">
          {/* پیش‌نمایش ویدیویی بزرگ و سینمایی (۴۸٪ عرض دسکتاپ، تمام‌عرض موبایل) */}
          <div className="relative w-full lg:w-[48%] aspect-video min-h-[220px] sm:min-h-[260px] rounded-2xl overflow-hidden shrink-0 border border-white/20 shadow-2xl shadow-slate-950/60 bg-slate-950">
            <div className="relative w-full h-full transition-transform duration-700 ease-out group-hover:scale-105 will-change-transform">
              <img
                src={magic3dFrameImg}
                alt="خرید گروهی در خوابگاه‌های دانشجویی"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-slate-950/15 group-hover:via-slate-950/10 transition-colors duration-300" />

            {/* بج بالای کاور */}
            <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>پیش‌نمایش HD</span>
            </div>

            {/* دکمه Play بزرگ و درخشان با حلقه پالس سینمایی */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="relative flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="dm-showcase-pulse-ring absolute inline-flex w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-violet-300/75 bg-fuchsia-500/25"
                />
                <span
                  aria-hidden="true"
                  className="dm-showcase-pulse-ring absolute inline-flex w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-cyan-300/60"
                  style={{ animationDelay: '0.85s' }}
                />
                <span
                  className="relative w-15 h-15 sm:w-18 sm:h-18 rounded-full text-white flex items-center justify-center shadow-[0_0_32px_rgba(168,85,247,0.75)] border-2 border-white/75 group-hover:scale-110 transition-transform duration-300"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 52%, #4f46e5 100%)',
                  }}
                >
                  <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white mr-[-3px]" />
                </span>
              </span>
            </div>

            {/* برچسب زمان و صدا در پایین کاور */}
            <div className="pointer-events-none absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/20 text-white text-[11px] sm:text-xs font-bold tabular-nums inline-flex items-center gap-1.5 shadow-lg">
                <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>۰۰:۲۴ • با صدا و انیمیشن</span>
              </span>
            </div>
          </div>

          {/* ستون متن و فراخوان پرانرژی کنار ویدیو */}
          <div className="flex-1 min-w-0 flex flex-col justify-center space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-violet-300/35 text-violet-100 text-[11px] sm:text-xs font-bold backdrop-blur-md">
                <Film className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>تیزر معرفی سامانه • ۲۴ ثانیه</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/35 text-emerald-200 text-[11px] font-bold">
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span>موزیک و موشن‌گرافیک</span>
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl lg:text-[26px] font-black text-white leading-snug tracking-normal">
                خرید گروهی در خوابگاه‌های دانشجویی
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed max-w-xl">
                در ۲۴ ثانیه ببینید چطور با هم‌اتاقی‌ها باکس عمده می‌سازید، با قفل امانی زرین‌پال با خیال راحت پرداخت می‌کنید و سفارش را مستقیم درب خوابگاه تحویل می‌گیرید.
              </p>
            </div>

            {/* ۳ پیل رنگی کلیدی */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/18 border border-emerald-300/35 text-emerald-100 text-xs font-bold backdrop-blur-sm">
                <TrendingDown className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>تا ۳۲٪ صرفه‌جویی عمده</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/18 border border-amber-300/35 text-amber-100 text-xs font-bold backdrop-blur-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>پرداخت امانی زرین‌پال</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/18 border border-cyan-300/35 text-cyan-100 text-xs font-bold backdrop-blur-sm">
                <Package className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>تحویل درب خوابگاه</span>
              </span>
            </div>

            {/* دکمه CTA بزرگ و پرانرژی */}
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <span
                className="btn-shimmer-hover inline-flex items-center justify-center gap-2.5 h-11 sm:h-12 px-5 sm:px-6 rounded-2xl text-white text-xs sm:text-sm font-bold shadow-xl shadow-fuchsia-600/35 border border-white/25 group-hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap"
                style={{
                  backgroundImage: 'linear-gradient(270deg, #7c3aed 0%, #c026d3 55%, #4f46e5 100%)',
                }}
              >
                <Play className="w-4 h-4 fill-white shrink-0" />
                <span>پخش تیزر معرفی (۲۴ ثانیه)</span>
                <ArrowLeft className="w-4 h-4 shrink-0 group-hover:-translate-x-0.5 transition-transform" />
              </span>
            </div>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {modalOpen && (
          <PromoVideoModal
            key="farhikhtegan-promo-modal"
            onClose={handleClosePromo}
            onExploreBoxes={onExploreBoxes}
            audioEngine={activeAudioEngine}
          />
        )}
      </AnimatePresence>
    </>
  );
}
