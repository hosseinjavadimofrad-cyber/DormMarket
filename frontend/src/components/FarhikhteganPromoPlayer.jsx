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

const TOTAL_DURATION_MS = 24000;
const SCENE_DURATION_MS = 6000;
const OPTIONAL_VIDEO_URL = '/videos/farhikhtegan-promo.mp4';
const OPTIONAL_DORM_PHOTO_URL = '/images/farhikhtegan-dorm.jpg';
const REAL_DORM_FRAME_URL = '/images/farhikhtegan-dorm-real.jpg';
const MAGIC_3D_FRAME_URL = '/images/farhikhtegan-dorm-3d.jpg';
const DELIVERY_CAMPUS_BG_URL = '/images/farhikhtegan-delivery-bg.jpg';

const SCENES = [
  { id: 0, startMs: 0, badge: 'سکانس ۱', label: '۱. خوابگاه فرهیختگان' },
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
      ? 'تحول هوشمند خرید گروهی خوابگاه برادران فرهیختگان دانشگاه سمنان — مستقیم با قیمت عمده.'
      : 'غروب طلایی محوطه خوابگاه برادران فرهیختگان دانشگاه سمنان؛ آغاز یک خرید گروهی به‌صرفه.';
  }
  if (sceneIdx === 1) {
    return sceneProgress >= 0.72
      ? 'ظرفیت باکس با همراهی هم‌اتاقی‌ها تکمیل شد — تا ۳۲٪ صرفه‌جویی واقعی نسبت به خرید تکی.'
      : 'هم‌خوابگاهی‌ها از اتاق‌های مختلف به باکس می‌پیوندند و هزینه خرید عمده بین همه تقسیم می‌شود.';
  }
  if (sceneIdx === 2) {
    return sceneProgress >= 0.68
      ? 'تحویل حضوری جلوی درب خوابگاه با کد ۶ رقمی تایید و وجه امانی به‌صورت اتمیک با سرگروه تسویه شد.'
      : 'ارسال سریع سفارش گروهی به درب خوابگاه برادران فرهیختگان سمنان با پوشش پرداخت امانی زرین‌پال.';
  }
  return 'همین حالا به باکس‌های فعال خوابگاه برادران فرهیختگان بپیوندید یا باکس خرید خودتان را بسازید.';
}

/* کامیون/ون تحویل واقعی‌طور انیمیشنی با سایه‌روشن سه‌بعدی براق، چراغ‌های LED، رینگ چرخان و لوگوی DormMarket */
function GlossyDeliveryVan3D({ isMoving, isBraking, arrived }) {
  return (
    <svg
      viewBox="0 0 320 155"
      className="w-full h-auto overflow-visible drop-shadow-[0_14px_20px_rgba(2,6,23,0.62)]"
      role="img"
      aria-label="ون تحویل هوشمند DormMarket"
    >
      <defs>
        {/* پرتو نور مخروطی چراغ جلوی LED روی آسفالت */}
        <linearGradient id="dmVanBeam" x1="1" y1="0.45" x2="0" y2="0.55">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.82" />
          <stop offset="38%" stopColor="#fde68a" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>

        {/* بدنه سفید مرواریدی براق با سایه‌روشن سه‌بعدی */}
        <linearGradient id="dmVanWhiteBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="32%" stopColor="#f8fafc" />
          <stop offset="68%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>

        {/* انعکاس درخشان بالای بدنه */}
        <linearGradient id="dmVanGlossSheen" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#e0e7ff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.08" />
        </linearGradient>

        {/* نوار بنفش-نیلی مدرن برند روی پایین بدنه */}
        <linearGradient id="dmVanBrandStripe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="55%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>

        {/* شیشه جلوی تیره براق با انعکاس آسمان */}
        <linearGradient id="dmVanWindshield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
          <stop offset="38%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        {/* سایه نرم زیر خودرو روی آسفالت */}
        <radialGradient id="dmVanShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.72" />
          <stop offset="70%" stopColor="#020617" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>

        {/* هاله قرمز چراغ ترمز */}
        <radialGradient id="dmBrakeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff2e55" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#f43f5e" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
        </radialGradient>

        {/* رینگ آلومینیومی */}
        <radialGradient id="dmAlloyRim" cx="42%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="65%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </radialGradient>
      </defs>

      {/* سایه تماس نرم زیر بدنه روی جاده */}
      <ellipse cx="176" cy="134" rx="126" ry="12" fill="url(#dmVanShadow)" />

      {/* پرتو نور مخروطی چراغ جلو روی آسفالت */}
      <polygon points="56,93 -62,64 -62,130 56,112" fill="url(#dmVanBeam)" />

      {/* خطوط سرعت ظریف پشت خودرو حین حرکت */}
      {isMoving && !isBraking && (
        <g opacity="0.8">
          <line x1="296" y1="42" x2="346" y2="42" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" className="dm-speed-line" />
          <line x1="300" y1="62" x2="362" y2="62" stroke="#a78bfa" strokeWidth="2.6" strokeLinecap="round" className="dm-speed-line" style={{ animationDelay: '0.14s' }} />
          <line x1="296" y1="84" x2="342" y2="84" stroke="#34d399" strokeWidth="2" strokeLinecap="round" className="dm-speed-line" style={{ animationDelay: '0.28s' }} />
        </g>
      )}

      {/* بدنه اصلی با تعلیق ظریف حین حرکت و شیب نرم هنگام ترمز */}
      <g
        className={isMoving ? 'dm-van-suspension' : ''}
        style={{
          transformOrigin: '170px 124px',
          transform: isBraking ? 'rotate(-1.3deg)' : 'rotate(0deg)',
          transition: 'transform 280ms ease-out',
        }}
      >
        {/* سقف و بدنه یکپارچه ون تحویل مدرن */}
        <path
          d="M118 22 L274 22 Q292 22 294 38 L298 106 Q298 118 286 118 L66 118 Q52 118 52 104 L54 84 Q55 74 66 68 L94 34 Q102 22 118 22 Z"
          fill="url(#dmVanWhiteBody)"
          stroke="#94a3b8"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />

        {/* هایلایت براق سه‌بعدی سقف و شانه بدنه */}
        <path
          d="M116 25 L272 25 Q286 25 289 37 L290 48 L102 48 L106 32 Q110 25 116 25 Z"
          fill="url(#dmVanGlossSheen)"
        />

        {/* خط کانتور سه‌بعدی بدنه باری */}
        <line x1="126" y1="74" x2="294" y2="74" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="126" y1="75.5" x2="294" y2="75.5" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1" />

        {/* خط درز درب کشویی باری */}
        <path d="M138 28 L138 114" stroke="#94a3b8" strokeOpacity="0.55" strokeWidth="1.2" />
        <path d="M214 28 L214 114" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="1.1" />
        {/* دستگیره درب */}
        <rect x="122" y="79" width="10" height="3.2" rx="1.5" fill="#475569" />
        <rect x="198" y="79" width="11" height="3.2" rx="1.5" fill="#475569" />

        {/* نوار رنگی براق بنفش-فیروزه‌ای روی قسمت پایین بدنه */}
        <path
          d="M64 96 L296 96 L297 109 Q296 116 287 116 L66 116 Q56 116 56 108 Z"
          fill="url(#dmVanBrandStripe)"
        />
        <line x1="64" y1="96" x2="296" y2="96" stroke="#c4b5fd" strokeOpacity="0.8" strokeWidth="1.2" />

        {/* سپر جلو و عقب مدرن تیره */}
        <path d="M51 101 Q50 118 67 119 L82 119 L82 103 Q64 101 51 101 Z" fill="#1e293b" />
        <path d="M284 103 L298 103 Q301 118 288 119 L280 119 Z" fill="#1e293b" />
        {/* جلوپنجره تیره */}
        <rect x="52" y="88" width="12" height="12" rx="2.5" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />

        {/* شیشه جلو و شیشه جانبی کابین با انعکاس براق */}
        <path
          d="M98 35 L130 35 L130 70 L70 70 Q72 64 78 57 Z"
          fill="url(#dmVanWindshield)"
          stroke="#334155"
          strokeWidth="1.2"
        />
        {/* انعکاس مورب روی شیشه */}
        <polygon points="94,37 110,37 88,68 76,68" fill="#ffffff" opacity="0.22" />
        {/* آینه بغل */}
        <rect x="82" y="61" width="9" height="12" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="0.9" />

        {/* چراغ جلوی LED درخشان */}
        <path d="M54 83 Q62 80 71 84 L68 91 Q58 92 53 89 Z" fill="#fef9c3" stroke="#f59e0b" strokeWidth="0.8" />
        <circle cx="58" cy="87" r="6" fill="#fef08a" opacity="0.55" />

        {/* چراغ خطر قرمز عقب (+ درخشش قوی‌تر هنگام ترمز و توقف) */}
        <rect
          x="291"
          y="74"
          width="6.5"
          height="19"
          rx="2.5"
          fill={isBraking || arrived ? '#ff2e55' : '#e11d48'}
        />
        {(isBraking || arrived) && (
          <circle cx="295" cy="83" r="18" fill="url(#dmBrakeGlow)" />
        )}

        {/* کارت لوگوی خوانا و شیک DormMarket روی بدنه باری */}
        <g transform="translate(154, 42)">
          <rect
            x="0"
            y="0"
            width="124"
            height="42"
            rx="9"
            fill="#ffffff"
            fillOpacity="0.94"
            stroke="#c4b5fd"
            strokeWidth="1.2"
          />
          {/* آیکون کیسه خرید بنفش */}
          <rect x="92" y="9" width="24" height="24" rx="6.5" fill="url(#dmVanBrandStripe)" />
          <path
            d="M99 17 L109 17 L110 27 L98 27 Z M101.5 17 Q104 12.5 106.5 17"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="46"
            y="22"
            textAnchor="middle"
            fill="#1e1b4b"
            fontSize="12.2"
            fontWeight="700"
            fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
          >
            DormMarket
          </text>
          <text
            x="46"
            y="34"
            textAnchor="middle"
            fill="#6d28d9"
            fontSize="7.4"
            fontWeight="600"
            fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
          >
            تحویل امانی دانشگاه سمنان
          </text>
        </g>

        {/* گلگیرهای قوسی تیره روی چرخ‌ها */}
        <path d="M77 119 A24 24 0 0 1 125 119" fill="#0f172a" />
        <path d="M225 119 A24 24 0 0 1 273 119" fill="#0f172a" />
      </g>

      {/* چرخ جلو و چرخ عقب با لاستیک واقعی و رینگ ۶ پره چرخان */}
      {[101, 249].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 121)`}>
          <g className={isMoving ? 'dm-promo-wheel' : ''}>
            <circle cx="0" cy="0" r="19" fill="#0f172a" stroke="#334155" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="15.5" fill="none" stroke="#1e293b" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="11.5" fill="url(#dmAlloyRim)" stroke="#475569" strokeWidth="1" />
            {[0, 60, 120].map((deg) => (
              <line
                key={deg}
                x1="-9.5"
                y1="0"
                x2="9.5"
                y2="0"
                stroke="#334155"
                strokeWidth="1.8"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="3.2" fill="#4f46e5" stroke="#ffffff" strokeWidth="1" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/* سکانس ۱: تحول سینمایی نمای واقعی خوابگاه سمنان و ون سفید به انیمیشن سه‌بعدی پیکساری با موج انرژی بنفش-فیروزه‌ای */
function SceneOneDormitory({ sceneProgress, hasRealPhoto }) {
  const rawWaveT = Math.min(1, Math.max(0, (sceneProgress - 0.22) / 0.56));
  const easedWaveT =
    rawWaveT < 0.5
      ? 4 * rawWaveT * rawWaveT * rawWaveT
      : 1 - Math.pow(-2 * rawWaveT + 2, 3) / 2;
  const waveLeftPct = 104 - easedWaveT * 114;
  const clipLeftPct = Math.max(0, Math.min(100, waveLeftPct));
  const showWaveBeam = rawWaveT > 0.01 && rawWaveT < 0.99;
  const morphedPastHalf = rawWaveT >= 0.52;

  const realFrameSrc = hasRealPhoto ? OPTIONAL_DORM_PHOTO_URL : REAL_DORM_FRAME_URL;

  return (
    <motion.div
      key="promo-scene-1"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="relative w-full h-full overflow-hidden select-none bg-slate-950"
    >
      {/* هر دو فریم هم‌زاویه داخل یک ظرف مشترک Ken Burns */}
      <div className="relative w-full h-full dm-ken-burns">
        <img
          src={realFrameSrc}
          alt="نمای واقعی غروب طلایی خوابگاه برادران فرهیختگان دانشگاه سمنان"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {!hasRealPhoto && (
          <img
            src={MAGIC_3D_FRAME_URL}
            alt="تحول سه‌بعدی پیکساری خوابگاه فرهیختگان سمنان با باکس‌های شناور"
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              clipPath: `inset(0 0 0 ${clipLeftPct}%)`,
              filter: 'saturate(1.16) contrast(1.06) brightness(1.03)',
            }}
          />
        )}

        {/* موج انرژی درخشان بنفش و فیروزه‌ای هنگام عبور از راست به چپ */}
        {!hasRealPhoto && showWaveBeam && (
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

      {/* تابلوی شیشه‌ای خوانا در بخش بالایی صحنه با فاصله ایمن از لبه‌های موبایل */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-1.5">
        <motion.span
          initial={{ opacity: 0, y: -8, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="px-3 py-1 rounded-xl text-white text-[10.5px] sm:text-xs font-semibold shadow-lg border border-white/30 backdrop-blur-md inline-flex items-center gap-1.5"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0 text-amber-200" />
          <span>خوابگاه برادران فرهیختگان — دانشگاه سمنان</span>
        </motion.span>

        <span
          className={`px-2.5 py-1 rounded-full backdrop-blur-md border text-[10px] sm:text-[11px] font-semibold transition-colors duration-300 ${
            morphedPastHalf
              ? 'bg-cyan-500/30 border-cyan-300/50 text-cyan-100'
              : 'bg-slate-950/55 border-white/25 text-amber-200'
          }`}
        >
          {morphedPastHalf ? 'انیمیشن سه‌بعدی DormMarket' : 'غروب طلایی سمنان'}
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

/* سکانس ۲: همراهی هم‌اتاقی‌ها + شمارشگر زنده ۳۲٪ صرفه‌جویی عمده */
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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#3b0764] p-3 sm:p-5 flex flex-col justify-between gap-2 select-none"
    >
      <div className="pointer-events-none absolute -top-16 -left-16 w-56 h-56 rounded-full bg-violet-500/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-emerald-400/20 blur-3xl animate-float-delayed" />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/14 border border-white/25 text-[10.5px] sm:text-xs font-semibold text-indigo-100 backdrop-blur-md">
          <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          مشارکت هم‌اتاقی‌ها
        </span>

        <AnimatePresence>
          {showSavingBadge && (
            <motion.span
              initial={{ opacity: 0, scale: 0.72, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-white text-[11px] sm:text-xs font-bold shadow-lg shadow-emerald-500/40 border border-emerald-200/40 tabular-nums"
            >
              <TrendingDown className="w-3.5 h-3.5 shrink-0" />
              تا {animatedSavingPct.toLocaleString('fa-IR')}٪ صرفه‌جویی عمده
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* کارت‌های اتاق‌ها — چیدمان فشرده ۲×۲ در موبایل و ۴تایی در دسکتاپ بدون سرریز */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5 my-auto">
        {ROOMMATE_JOINERS.map((rm, idx) => {
          const joined = idx < joinedCount;
          const Icon = rm.icon;
          return (
            <motion.div
              key={rm.room}
              initial={{ opacity: 0.25, y: 12, scale: 0.92 }}
              animate={
                joined
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0.32, y: 8, scale: 0.94 }
              }
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`rounded-xl sm:rounded-2xl p-2 sm:p-3 border backdrop-blur-md transition-colors ${
                joined
                  ? 'bg-white/16 border-white/35 shadow-lg shadow-indigo-950/30'
                  : 'bg-white/5 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br ${rm.color} text-white flex items-center justify-center shadow-sm shrink-0`}
                >
                  <Icon className="w-3 h-3 sm:w-4 sm:h-4" />
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white/15 text-white tabular-nums">
                  {rm.shares}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-bold text-white truncate">{rm.room}</p>
              <p className="text-[10px] text-white/85 truncate">{rm.name}</p>
            </motion.div>
          );
        })}
      </div>

      {/* نوار پیشرفت ظرفیت باکس */}
      <div className="relative z-10 rounded-xl sm:rounded-2xl bg-white/12 border border-white/25 backdrop-blur-md p-2.5 sm:p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-white">
          <span className="font-semibold flex items-center gap-1.5 truncate">
            <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
            باکس عمده خوابگاه فرهیختگان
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

/* سکانس ۳: کامیون/ون تحویل واقعی‌طور سه‌بعدی روی پس‌زمینه سینمایی جاده و سردر خوابگاه فرهیختگان */
function SceneThreeEscrowDelivery({ sceneProgress }) {
  // حرکت نرم با پرسپکتیو واقعی جاده از سمت راست (دورتر) تا جلوی سردر نورانی خوابگاه (نزدیک‌تر)
  const travelT = Math.min(1, sceneProgress / 0.68);
  const easedT = 1 - Math.pow(1 - travelT, 2.5);

  const vanLeftPct = 78 - easedT * 52; // از ۷۸٪ (راست) به ۲۶٪ (جلوی سردر خوابگاه)
  const vanBottomPct = 22 - easedT * 13; // همراه با خط آسفالت از ۲۲٪ به ۹٪
  const vanScale = 0.72 + easedT * 0.34; // بزرگ شدن طبیعی حین نزدیک شدن در پرسپکتیو جاده
  const isMoving = travelT < 0.985;
  const isBraking = travelT >= 0.76 && travelT < 0.99;
  const arrived = sceneProgress >= 0.68;

  return (
    <motion.div
      key="promo-scene-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none"
    >
      {/* پس‌زمینه سینمایی واقعی‌انیمیشنی جاده آسفالت و سردر نورانی خوابگاه در غروب */}
      <img
        src={DELIVERY_CAMPUS_BG_URL}
        alt="جاده و سردر نورانی خوابگاه برادران فرهیختگان دانشگاه سمنان"
        className="absolute inset-0 w-full h-full object-cover object-bottom"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/55 via-transparent to-slate-950/35" />

      {/* نوار بالای شفاف بدون تداخل: بج زرین‌پال + بج کد تحویل ۶ رقمی */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex flex-wrap items-center justify-between gap-1.5">
        <motion.span
          initial={{ opacity: 0, scale: 0.92, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-slate-950/70 backdrop-blur-md border border-emerald-300/45 text-white text-[10.5px] sm:text-xs font-semibold shadow-lg"
        >
          <ZarinpalLogo className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-md shrink-0" />
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" />
          <span>پرداخت امانی زرین‌پال</span>
        </motion.span>

        <AnimatePresence>
          {arrived && (
            <motion.span
              initial={{ opacity: 0, scale: 0.72, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-white text-[11px] sm:text-xs font-bold shadow-lg shadow-emerald-500/45 border border-emerald-200/45"
            >
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>کد تحویل ۶ رقمی ✓</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* برچسب ظریف روی سردر خوابگاه در سمت چپ */}
      <div className="pointer-events-none absolute left-3 sm:left-5 top-[34%] sm:top-[36%] z-10">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-950/80 backdrop-blur-md border border-amber-300/45 text-amber-100 text-[9.5px] sm:text-[11px] font-semibold shadow-md">
          <Building2 className="w-3 h-3 text-amber-300 shrink-0" />
          سردر خوابگاه فرهیختگان
        </span>
      </div>

      {/* موج نورانی تحویل هنگام توقف خودرو جلوی درب خوابگاه */}
      {arrived && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          style={{ left: '22%', bottom: '18%' }}
        >
          <span className="dm-delivery-pulse block w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-emerald-300/80 bg-cyan-400/15 shadow-[0_0_24px_rgba(52,211,153,0.65)]" />
        </div>
      )}

      {/* کامیون/ون تحویل واقعی‌طور سه‌بعدی متحرک روی جاده */}
      <div
        dir="ltr"
        className="pointer-events-none absolute z-20 w-[150px] sm:w-[220px] md:w-[250px] will-change-transform"
        style={{
          left: `${vanLeftPct}%`,
          bottom: `${vanBottomPct}%`,
          transform: `scale(${vanScale})`,
          transformOrigin: 'bottom center',
        }}
      >
        <GlossyDeliveryVan3D isMoving={isMoving} isBraking={isBraking} arrived={arrived} />
      </div>
    </motion.div>
  );
}

/* سکانس ۴: پایان‌بندی هیجانی برند + دکمه فراخوان سریع */
function SceneFourBrandFinale({ onExploreBoxes }) {
  return (
    <motion.div
      key="promo-scene-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center text-center p-4 sm:p-8 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 35%, color-mix(in oklab, var(--brand-primary-hex) 65%, #312e81), #090d20 78%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-white/15 animate-ping"
        style={{ animationDuration: '3.2s' }}
      />
      <div className="pointer-events-none absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-white/10 blur-3xl animate-float-slow" />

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

      <motion.div
        initial={{ scale: 0.84, opacity: 0, filter: 'blur(6px)' }}
        animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center gap-2.5 sm:gap-3 max-w-md px-2"
      >
        <div
          className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-white shadow-2xl border border-white/30"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          <ShoppingBag className="w-6 h-6 sm:w-8 sm:h-8" />
        </div>

        <div className="space-y-1">
          <p dir="ltr" className="text-xl sm:text-3xl font-bold text-white tracking-normal drop-shadow-sm">
            DormMarket
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white/95 leading-relaxed">
            بازارچه هوشمند خوابگاه برادران فرهیختگان دانشگاه سمنان
          </p>
        </div>

        <button
          type="button"
          onClick={onExploreBoxes}
          className="btn-shimmer-hover mt-0.5 inline-flex items-center justify-center gap-2 h-9.5 sm:h-11 px-5 sm:px-6 rounded-2xl bg-white text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-semibold shadow-xl shadow-slate-950/35 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>مشاهده باکس‌های فعال</span>
          <ArrowLeft className="w-4 h-4 shrink-0 text-[var(--brand-primary-hex)]" />
        </button>
      </motion.div>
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
function PromoVideoModal({ onClose, onExploreBoxes, hasRealPhoto, audioEngine }) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [hasRealVideo, setHasRealVideo] = useState(false);
  const [useRealVideo, setUseRealVideo] = useState(false);

  const rafRef = useRef(null);
  const lastFrameRef = useRef(null);
  const prevSceneRef = useRef(0);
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

    if (activeSceneIdx === 2 && sceneProgress >= 0.68 && !sfxFlagsRef.current.deliveryPop) {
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
      deliveryPop: targetMs >= 16080,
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
        aria-label="تیزر ویدیویی خوابگاه برادران فرهیختگان دانشگاه سمنان"
        className="w-[95vw] max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden my-auto"
      >
        {/* هدر سینمایی پلیر با تیتر کامل و خوانا روی موبایل */}
        <div className="shrink-0 px-3.5 sm:px-5 py-3 bg-slate-950/92 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundImage: 'var(--brand-gradient)' }}
            >
              <Film className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-base font-bold text-white leading-snug">
                تیزر اختصاصی خوابگاه برادران فرهیختگان دانشگاه سمنان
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
          {/* صحنه نمایش با ارتفاع کافی و ریسپانسیو در موبایل و دسکتاپ */}
          <div className="relative shrink-0 w-full h-[250px] sm:h-[340px] md:h-[380px] bg-slate-950 overflow-hidden">
            {useRealVideo && hasRealVideo ? (
              <video
                src={OPTIONAL_VIDEO_URL}
                controls
                autoPlay
                playsInline
                onError={() => setUseRealVideo(false)}
                className="w-full h-full object-cover"
              />
            ) : (
              <AnimatePresence mode="wait">
                {activeSceneIdx === 0 && (
                  <SceneOneDormitory
                    key="s1"
                    sceneProgress={sceneProgress}
                    hasRealPhoto={hasRealPhoto}
                  />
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
            )}
          </div>

          {/* نوار زیرنویس اختصاصی و کاملاً مجزا زیر صحنه (بدون هیچ تداخلی با کامیون، جاده یا ساختمان) */}
          {!useRealVideo && (
            <div className="shrink-0 px-3.5 sm:px-5 py-2.5 bg-gradient-to-l from-slate-950 via-slate-900/95 to-slate-950 border-t border-white/10 flex items-start sm:items-center gap-2.5">
              <span
                className="shrink-0 mt-0.5 sm:mt-0 px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-semibold text-white"
                style={{ backgroundImage: 'var(--brand-gradient)' }}
              >
                {currentSceneMeta.badge}
              </span>
              <p className="text-xs sm:text-sm text-slate-100 font-medium leading-relaxed">
                {currentCaption}
              </p>
            </div>
          )}

          {/* کنترل‌های واقعی پلیر + گرید ۲×۲ کامل هر ۴ سکانس در موبایل */}
          {!useRealVideo && (
            <div className="shrink-0 px-3.5 sm:px-5 py-3 bg-slate-950/95 border-t border-white/10 space-y-3">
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
  const [hasRealPhoto, setHasRealPhoto] = useState(false);
  const [activeAudioEngine, setActiveAudioEngine] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const probeImg = new Image();
    probeImg.onload = () => {
      if (!cancelled && probeImg.naturalWidth > 0) {
        setHasRealPhoto(true);
      }
    };
    probeImg.onerror = () => {
      if (!cancelled) setHasRealPhoto(false);
    };
    probeImg.src = OPTIONAL_DORM_PHOTO_URL;
    return () => {
      cancelled = true;
    };
  }, []);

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
        aria-label="تیزر معرفی خرید گروهی خوابگاه برادران فرهیختگان سمنان"
        onClick={handleOpenPromo}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenPromo();
          }
        }}
        className="group ui-card rounded-2xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 hover:border-[var(--brand-soft-border)] transition-all duration-200 cursor-pointer overflow-hidden"
      >
        <div className="relative w-full sm:w-52 h-34 sm:h-28 rounded-xl overflow-hidden shrink-0 border border-slate-200/70 dark:border-slate-700/60 bg-slate-900">
          <div className="relative w-full h-full transition-transform duration-500 group-hover:scale-105">
            <img
              src={hasRealPhoto ? OPTIONAL_DORM_PHOTO_URL : MAGIC_3D_FRAME_URL}
              alt="خوابگاه برادران فرهیختگان دانشگاه سمنان"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent group-hover:via-slate-950/5 transition-colors" />

          <div className="absolute inset-0 flex items-center justify-center">
            <span className="relative flex items-center justify-center">
              <span
                className="animate-ping absolute inline-flex h-11 w-11 rounded-full opacity-50"
                style={{ backgroundColor: 'var(--brand-primary-hex)' }}
              />
              <span
                className="relative w-10 h-10 rounded-full text-white flex items-center justify-center shadow-lg border border-white/50 group-hover:scale-110 transition-transform duration-200"
                style={{ backgroundImage: 'var(--brand-gradient)' }}
              >
                <Play className="w-4 h-4 fill-white mr-[-2px]" />
              </span>
            </span>
          </div>

          <span
            dir="ltr"
            className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm border border-white/15 text-white text-[10px] font-semibold tabular-nums inline-flex items-center gap-1"
          >
            <Volume2 className="w-3 h-3 text-emerald-300" />
            ۰۰:۲۴
          </span>
        </div>

        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-primary-hex)] dark:text-indigo-300 text-[11px] font-semibold">
                <Film className="w-3 h-3 shrink-0" />
                تیزر اختصاصی دانشگاه سمنان
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <Volume2 className="w-3 h-3 shrink-0" />
                همراه با موزیک و افکت صوتی
              </span>
            </div>

            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[var(--brand-primary-hex)] transition-colors">
              خرید گروهی در خوابگاه برادران فرهیختگان سمنان
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
              آشنایی ۲۴ ثانیه‌ای با سفارش عمده هم‌اتاقی‌ها، پرداخت امانی زرین‌پال و تحویل حضوری درب خوابگاه فرهیختگان
            </p>
          </div>

          <span className="btn-brand btn-shimmer-hover h-9.5 px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center">
            <Play className="w-3.5 h-3.5 fill-white shrink-0" />
            <span>پخش تیزر</span>
          </span>
        </div>
      </section>

      <AnimatePresence>
        {modalOpen && (
          <PromoVideoModal
            key="farhikhtegan-promo-modal"
            onClose={handleClosePromo}
            onExploreBoxes={onExploreBoxes}
            hasRealPhoto={hasRealPhoto}
            audioEngine={activeAudioEngine}
          />
        )}
      </AnimatePresence>
    </>
  );
}
