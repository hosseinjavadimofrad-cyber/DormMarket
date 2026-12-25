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

const WAVE_SPARKS = [
  { top: '16%', offset: 14, size: 7, color: '#22d3ee' },
  { top: '30%', offset: 26, size: 5, color: '#c084fc' },
  { top: '44%', offset: 18, size: 8, color: '#67e8f9' },
  { top: '58%', offset: 30, size: 6, color: '#a855f7' },
  { top: '72%', offset: 16, size: 7, color: '#38bdf8' },
  { top: '84%', offset: 24, size: 5, color: '#e879f9' },
];

const SCENES = [
  { id: 0, startMs: 0, label: '۱. خوابگاه فرهیختگان' },
  { id: 1, startMs: 6000, label: '۲. صرفه‌جویی عمده' },
  { id: 2, startMs: 12000, label: '۳. امانی و تحویل' },
  { id: 3, startMs: 18000, label: '۴. شروع خرید' },
];

const GOLDEN_WINDOWS = [
  // بال راست (۳ طبقه × ۲)
  { x: 96, y: 174 },
  { x: 128, y: 174 },
  { x: 96, y: 204 },
  { x: 128, y: 204 },
  { x: 96, y: 234 },
  { x: 128, y: 234 },
  // عمارت مرکزی ۴ طبقه
  { x: 208, y: 140 },
  { x: 244, y: 140 },
  { x: 280, y: 140 },
  { x: 316, y: 140 },
  { x: 352, y: 140 },
  { x: 388, y: 140 },
  { x: 208, y: 174 },
  { x: 244, y: 174 },
  { x: 352, y: 174 },
  { x: 388, y: 174 },
  // بال چپ (۳ طبقه × ۲)
  { x: 472, y: 174 },
  { x: 504, y: 174 },
  { x: 472, y: 204 },
  { x: 504, y: 204 },
  { x: 472, y: 234 },
  { x: 504, y: 234 },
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

/**
 * تصویرسازی معماری روشن و واقع‌گرای ساعت طلایی (Golden-Hour Architectural Art)
 * از مجتمع خوابگاه برادران فرهیختگان دانشگاه سمنان (نمای سنگ و آجر روشن، بالکن‌ها، درختان و تابلوی درخشان)
 */
function GoldenHourDormArt({ litCount = GOLDEN_WINDOWS.length, compact = false }) {
  return (
    <svg
      viewBox="0 0 640 360"
      className="w-full h-full"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="نمای معماری خوابگاه برادران فرهیختگان دانشگاه سمنان"
    >
      <defs>
        {/* آسمان غروب طلایی-بنفش سمنان */}
        <linearGradient id="dmGhSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2e1065" />
          <stop offset="32%" stopColor="#5b21b6" />
          <stop offset="64%" stopColor="#c2410c" />
          <stop offset="86%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>

        {/* هاله خورشید غروب */}
        <radialGradient id="dmGhSun" cx="76%" cy="56%" r="36%">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
          <stop offset="28%" stopColor="#fcd34d" stopOpacity="0.55" />
          <stop offset="68%" stopColor="#f97316" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>

        {/* نمای سنگ روشن دانشگاهی */}
        <linearGradient id="dmStoneFacade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor="#e7d7c1" />
        </linearGradient>

        {/* نمای آجر گرم دانشگاهی */}
        <linearGradient id="dmBrickWing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6b88a" />
          <stop offset="100%" stopColor="#c07a4b" />
        </linearGradient>

        {/* سایه ستون و بام */}
        <linearGradient id="dmRoofTrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#312e81" />
          <stop offset="50%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>

        {/* شیشه پنجره گرم */}
        <linearGradient id="dmWinLit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>

        {/* پرتو نور مورب */}
        <linearGradient id="dmSunBeam" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* پس‌زمینه آسمان و خورشید */}
      <rect width="640" height="360" fill="url(#dmGhSky)" />
      <rect width="640" height="360" fill="url(#dmGhSun)" />
      <circle cx="496" cy="190" r="34" fill="#fef3c7" opacity="0.88" />

      {/* پرتوهای نور ملایم متحرک */}
      <g className="dm-promo-ray">
        <polygon points="496,190 210,30 285,15" fill="url(#dmSunBeam)" />
        <polygon points="496,190 90,115 150,70" fill="url(#dmSunBeam)" />
        <polygon points="496,190 360,12 435,8" fill="url(#dmSunBeam)" />
      </g>

      {/* ابرهای طلایی-یاسی نرم */}
      <g className="dm-promo-cloud" opacity="0.45">
        <ellipse cx="148" cy="70" rx="58" ry="12" fill="#fed7aa" />
        <ellipse cx="182" cy="64" rx="38" ry="10" fill="#fef3c7" />
      </g>
      <g className="dm-promo-cloud" style={{ animationDelay: '-4.2s' }} opacity="0.38">
        <ellipse cx="442" cy="54" rx="64" ry="11" fill="#fde68a" />
        <ellipse cx="476" cy="49" rx="38" ry="9" fill="#fffbeb" />
      </g>

      {/* کوهپایه‌های سمنان در افق */}
      <path
        d="M0 264 L78 216 L168 242 L255 204 L355 238 L468 198 L560 228 L640 208 L640 360 L0 360 Z"
        fill="#4c1d95"
        opacity="0.48"
      />
      <path
        d="M0 278 L112 246 L230 268 L345 236 L475 262 L585 242 L640 256 L640 360 L0 360 Z"
        fill="#312e81"
        opacity="0.62"
      />

      {/* محوطه، چمن و سنگفرش ورودی خوابگاه */}
      <rect x="0" y="274" width="640" height="86" fill="#1e293b" />
      <rect x="0" y="274" width="640" height="12" fill="#065f46" opacity="0.85" />
      <polygon points="274,284 346,284 388,360 232,360" fill="#cbd5e1" opacity="0.28" />
      <line x1="310" y1="286" x2="310" y2="358" stroke="#fef3c7" strokeOpacity="0.25" strokeDasharray="8 8" strokeWidth="2" />

      {/* بال راست (نمای آجر گرم و سنگ روشن) */}
      <rect x="78" y="154" width="102" height="126" rx="5" fill="url(#dmBrickWing)" stroke="#7c2d12" strokeOpacity="0.35" />
      <rect x="74" y="148" width="110" height="8" rx="3" fill="#fff7ed" />
      {/* خط بالکن‌های بال راست */}
      <rect x="86" y="194" width="86" height="4" rx="1.5" fill="#fff7ed" opacity="0.92" />
      <rect x="86" y="224" width="86" height="4" rx="1.5" fill="#fff7ed" opacity="0.92" />
      <rect x="86" y="254" width="86" height="4" rx="1.5" fill="#fff7ed" opacity="0.92" />

      {/* بال چپ (قرینه بال راست) */}
      <rect x="440" y="154" width="102" height="126" rx="5" fill="url(#dmBrickWing)" stroke="#7c2d12" strokeOpacity="0.35" />
      <rect x="436" y="148" width="110" height="8" rx="3" fill="#fff7ed" />
      <rect x="448" y="194" width="86" height="4" rx="1.5" fill="#fff7ed" opacity="0.92" />
      <rect x="448" y="224" width="86" height="4" rx="1.5" fill="#fff7ed" opacity="0.92" />
      <rect x="448" y="254" width="86" height="4" rx="1.5" fill="#fff7ed" opacity="0.92" />

      {/* ساختمان مرکزی مجتمع خوابگاه برادران فرهیختگان */}
      <rect x="180" y="116" width="260" height="166" rx="7" fill="url(#dmStoneFacade)" stroke="#92400e" strokeOpacity="0.3" strokeWidth="1.2" />
      {/* ستون‌های عمودی معماری */}
      <rect x="186" y="122" width="10" height="158" fill="#d6c2a8" opacity="0.7" />
      <rect x="424" y="122" width="10" height="158" fill="#d6c2a8" opacity="0.7" />
      {/* نوار سقف و قرنیز */}
      <rect x="174" y="110" width="272" height="10" rx="3" fill="url(#dmRoofTrim)" />
      {/* بالکن طبقه سوم و دوم مرکزی */}
      <rect x="196" y="162" width="228" height="4.5" rx="1.5" fill="#d97706" opacity="0.45" />
      <rect x="196" y="196" width="228" height="4.5" rx="1.5" fill="#d97706" opacity="0.45" />

      {/* سردر ورودی مجلل و شیشه‌ای مجتمع */}
      <rect x="266" y="206" width="88" height="76" rx="5" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="1.5" />
      <path d="M278 282 L278 228 Q310 212 342 228 L342 282 Z" fill="#fef3c7" opacity="0.28" />
      <rect x="292" y="236" width="36" height="46" rx="2" fill="#fbbf24" opacity="0.35" />
      {/* سایه‌بان سردر */}
      <rect x="256" y="200" width="108" height="9" rx="3" fill="#4f46e5" stroke="#e0e7ff" strokeWidth="1" />

      {/* پنجره‌های نورانی با روشن شدن تدریجی */}
      {GOLDEN_WINDOWS.map((win, idx) => {
        const isLit = idx < litCount;
        return (
          <g key={idx}>
            {isLit && (
              <rect
                x={win.x - 2.5}
                y={win.y - 2.5}
                width="25"
                height="21"
                rx="4.5"
                fill="#fbbf24"
                opacity="0.28"
              />
            )}
            <rect
              x={win.x}
              y={win.y}
              width="20"
              height="16"
              rx="3"
              fill={isLit ? 'url(#dmWinLit)' : '#334155'}
              stroke={isLit ? '#d97706' : '#64748b'}
              strokeWidth="1"
              style={{ transition: 'fill 260ms ease, stroke 260ms ease' }}
            />
            {/* تقسیم شیشه پنجره */}
            <line
              x1={win.x + 10}
              y1={win.y}
              x2={win.x + 10}
              y2={win.y + 16}
              stroke="#78350f"
              strokeOpacity="0.28"
              strokeWidth="0.9"
            />
          </g>
        );
      })}

      {/* درختان سرو و چنار محوطه خوابگاه */}
      {[
        { x: 42, scale: 1.05 },
        { x: 186, scale: 0.9 },
        { x: 434, scale: 0.9 },
        { x: 576, scale: 1.1 },
        { x: 608, scale: 0.88 },
      ].map((t, i) => (
        <g key={i} transform={`translate(${t.x}, 276) scale(${t.scale})`}>
          <rect x="-3" y="-16" width="6" height="18" rx="1.5" fill="#78350f" />
          <ellipse cx="0" cy="-28" rx="14" ry="20" fill="#065f46" />
          <ellipse cx="-4" cy="-32" rx="9" ry="14" fill="#10b981" opacity="0.65" />
        </g>
      ))}

      {/* چراغ‌های محوطه در مسیر ورودی */}
      {[238, 382].map((lx, i) => (
        <g key={i}>
          <rect x={lx - 1.5} y="254" width="3" height="28" fill="#94a3b8" />
          <circle cx={lx} cy="252" r="9" fill="#fde68a" opacity="0.28" />
          <circle cx={lx} cy="252" r="3.5" fill="#fef9c3" />
        </g>
      ))}

      {/* تابلوی خوانا و درخشان روی بام مجتمع */}
      {!compact && (
        <g>
          <rect
            x="178"
            y="74"
            width="264"
            height="32"
            rx="9"
            fill="url(#dmRoofTrim)"
            stroke="#fef3c7"
            strokeOpacity="0.8"
            strokeWidth="1.3"
          />
          <text
            x="310"
            y="95"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="12.5"
            fontWeight="600"
            fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
          >
            خوابگاه برادران فرهیختگان — دانشگاه سمنان
          </text>
        </g>
      )}
    </svg>
  );
}

/* سکانس ۱: تحول سینمایی نمای واقعی خوابگاه سمنان و ون سفید به انیمیشن سه‌بعدی پیکساری با موج انرژی بنفش-فیروزه‌ای */
function SceneOneDormitory({ sceneProgress, hasRealPhoto }) {
  const [imgError, setImgError] = useState(false);

  const litCount = Math.min(
    GOLDEN_WINDOWS.length,
    Math.floor(sceneProgress * (GOLDEN_WINDOWS.length + 5)) + 4
  );

  // موج انرژی بنفش-فیروزه‌ای از ثانیه ۱.۳ تا ۴.۷ به‌نرمی از راست به چپ قاب عبور می‌کند
  const rawWaveT = Math.min(1, Math.max(0, (sceneProgress - 0.22) / 0.56));
  const easedWaveT =
    rawWaveT < 0.5
      ? 4 * rawWaveT * rawWaveT * rawWaveT
      : 1 - Math.pow(-2 * rawWaveT + 2, 3) / 2;
  const waveLeftPct = 104 - easedWaveT * 114; // از ۱۰۴٪ (راست) تا -۱۰٪ (چپ)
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
      {imgError ? (
        <div className="w-full h-full dm-ken-burns">
          <GoldenHourDormArt litCount={litCount} />
        </div>
      ) : (
        /* هر دو فریم هم‌زاویه داخل یک ظرف مشترک Ken Burns تا در تمام فریم‌ها پیکسل‌به‌پیکسل هم‌تراز بمانند */
        <div className="relative w-full h-full dm-ken-burns">
          {/* لایه زیرین: نمای سینمایی واقعی غروب طلایی خوابگاه دانشگاه سمنان و ون سفید */}
          <img
            src={realFrameSrc}
            alt="نمای واقعی غروب طلایی خوابگاه برادران فرهیختگان دانشگاه سمنان"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* لایه رویی هم‌زاویه: نسخه سه‌بعدی پیکساری با باکس‌های شناور و رد نور بنفش-فیروزه‌ای */}
          {!hasRealPhoto && (
            <img
              src={MAGIC_3D_FRAME_URL}
              alt="تحول سه‌بعدی پیکساری خوابگاه فرهیختگان سمنان با باکس‌های شناور"
              onError={() => setImgError(true)}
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
              {/* هاله گسترده بنفش-فیروزه‌ای */}
              <div className="absolute inset-y-0 -left-16 w-32 bg-gradient-to-r from-cyan-400/0 via-violet-500/55 to-cyan-400/0 blur-2xl" />
              {/* نوار پلاسمای میانی */}
              <div className="absolute inset-y-0 -left-5 w-12 bg-gradient-to-r from-transparent via-cyan-300/85 to-violet-500/75 blur-sm" />
              {/* لبه پیشرو سفید-فیروزه‌ای درخشان */}
              <div className="absolute inset-y-0 -left-[2px] w-[4px] bg-gradient-to-b from-violet-200 via-white to-cyan-200 shadow-[0_0_24px_6px_rgba(34,211,238,0.9),0_0_52px_14px_rgba(139,92,246,0.85)]" />
              {/* جرقه‌های انرژی دنباله‌دار سمت راست موج */}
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
      )}

      {/* تابلوی شیشه‌ای بالای صحنه */}
      <motion.div
        initial={{ opacity: 0, y: -10, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="pointer-events-none absolute top-3.5 sm:top-4 inset-x-0 z-20 flex justify-center px-3"
      >
        <span
          className="px-3.5 sm:px-4 py-1.5 rounded-xl text-white text-[11px] sm:text-xs font-semibold shadow-xl border border-white/30 backdrop-blur-md inline-flex items-center gap-1.5"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0 text-amber-200" />
          <span>خوابگاه برادران فرهیختگان — دانشگاه سمنان</span>
        </span>
      </motion.div>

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

      {/* تایپوگرافی پویا و پرانرژی معرفی (scale + blur-to-sharp + slide) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-transparent px-4 sm:px-6 pb-3.5 sm:pb-5 pt-12 text-right">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-1.5"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full backdrop-blur-md border text-[10px] sm:text-[11px] font-semibold transition-colors duration-300 ${
                morphedPastHalf
                  ? 'bg-cyan-500/25 border-cyan-300/45 text-cyan-100'
                  : 'bg-white/15 border-white/25 text-amber-200'
              }`}
            >
              <Building2 className="w-3 h-3 shrink-0" />
              {morphedPastHalf
                ? 'تحول هوشمند خرید گروهی در خوابگاه فرهیختگان'
                : 'غروب طلایی محوطه خوابگاه دانشگاه سمنان'}
            </span>
          </div>
          <h4 className="text-sm sm:text-xl font-bold text-white leading-snug drop-shadow-sm">
            خرید گروهی هوشمند، مستقیم با قیمت عمده درب خوابگاه
          </h4>
        </motion.div>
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
      className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#3b0764] p-4 sm:p-6 flex flex-col justify-between select-none"
    >
      <div className="pointer-events-none absolute -top-16 -left-16 w-60 h-60 rounded-full bg-violet-500/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 w-60 h-60 rounded-full bg-emerald-400/20 blur-3xl animate-float-delayed" />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <motion.span
          initial={{ opacity: 0, x: 12, filter: 'blur(4px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/14 border border-white/25 text-[10px] sm:text-xs font-semibold text-indigo-100 backdrop-blur-md"
        >
          <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          سکانس ۲ • مشارکت هم‌اتاقی‌ها
        </motion.span>

        <AnimatePresence>
          {showSavingBadge && (
            <motion.span
              initial={{ opacity: 0, scale: 0.72, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/40 border border-emerald-200/40 tabular-nums"
            >
              <TrendingDown className="w-4 h-4 shrink-0" />
              تا {animatedSavingPct.toLocaleString('fa-IR')}٪ صرفه‌جویی عمده
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* کارت‌های پرانرژی اتاق‌ها */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 my-auto py-2">
        {ROOMMATE_JOINERS.map((rm, idx) => {
          const joined = idx < joinedCount;
          const Icon = rm.icon;
          return (
            <motion.div
              key={rm.room}
              initial={{ opacity: 0.25, y: 16, scale: 0.9 }}
              animate={
                joined
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0.32, y: 10, scale: 0.93 }
              }
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`rounded-2xl p-2.5 sm:p-3 border backdrop-blur-md transition-colors ${
                joined
                  ? 'bg-white/16 border-white/35 shadow-lg shadow-indigo-950/30'
                  : 'bg-white/5 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br ${rm.color} text-white flex items-center justify-center shadow-sm`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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

      {/* نوار پیشرفت پرانرژی ظرفیت باکس */}
      <div className="relative z-10 rounded-2xl bg-white/12 border border-white/25 backdrop-blur-md p-3 sm:p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-white">
          <span className="font-semibold flex items-center gap-1.5 truncate">
            <Package className="w-4 h-4 text-amber-300 shrink-0" />
            باکس عمده خوابگاه برادران فرهیختگان
          </span>
          <span className="font-bold text-emerald-300 tabular-nums shrink-0">
            {fillPercent.toLocaleString('fa-IR')}٪ {fillPercent >= 100 ? 'تکمیل شد!' : 'در حال تکمیل'}
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-950/70 overflow-hidden p-0.5">
          <div
            className="animate-progress-sheen h-full rounded-full bg-gradient-to-l from-emerald-400 via-teal-400 to-indigo-400 transition-all duration-100"
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}

/* سکانس ۳: پرداخت امانی زرین‌پال + ون تحویل با خطوط سرعت تا درب خوابگاه فرهیختگان */
function SceneThreeEscrowDelivery({ sceneProgress }) {
  const travelT = Math.min(1, sceneProgress / 0.68);
  const easedT = 1 - Math.pow(1 - travelT, 2.5);
  const vanX = Math.round(505 - easedT * 290);
  const arrived = sceneProgress >= 0.65;

  return (
    <motion.div
      key="promo-scene-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#312e81] select-none"
    >
      <div className="relative z-10 px-4 sm:px-6 pt-3.5 sm:pt-4 flex flex-wrap items-center justify-between gap-2">
        <motion.span
          initial={{ opacity: 0, scale: 0.9, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/14 backdrop-blur-md border border-emerald-300/40 text-white text-[11px] sm:text-xs font-semibold shadow-sm"
        >
          <ZarinpalLogo className="w-5 h-5 rounded-md shrink-0" />
          <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>پرداخت امانی زرین‌پال</span>
        </motion.span>

        <AnimatePresence>
          {arrived && (
            <motion.span
              initial={{ opacity: 0, scale: 0.7, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/45 border border-emerald-200/40"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>کد تحویل ۶ رقمی ✓</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* صحنه جاده، ون پرسرعت با خطوط سرعت و درب خوابگاه برادران فرهیختگان */}
      <svg viewBox="0 0 640 280" className="w-full h-[80%]" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="dmHeadlight3" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dmGateStone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="100%" stopColor="#d6c2a8" />
          </linearGradient>
        </defs>

        {/* درب و سردر روشن خوابگاه برادران فرهیختگان */}
        <rect x="26" y="64" width="172" height="148" rx="8" fill="url(#dmGateStone)" stroke="#fbbf24" strokeOpacity="0.5" strokeWidth="1.5" />
        <rect x="34" y="40" width="156" height="26" rx="7" fill="#4f46e5" stroke="#e0e7ff" strokeWidth="1.2" />
        <text
          x="112"
          y="57"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="10.5"
          fontWeight="600"
          fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
        >
          درب خوابگاه برادران فرهیختگان
        </text>
        {[
          [44, 82], [78, 82], [116, 82], [150, 82],
          [44, 114], [150, 114],
        ].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="22" height="18" rx="3" fill="#fbbf24" stroke="#b45309" strokeOpacity="0.4" />
        ))}
        <path
          d="M84 212 L84 146 Q112 128 140 146 L140 212 Z"
          fill="#0f172a"
          stroke={arrived ? '#34d399' : '#fbbf24'}
          strokeWidth="2.2"
        />

        {/* جاده */}
        <rect x="0" y="212" width="640" height="58" fill="#0f172a" />
        <line x1="0" y1="212" x2="640" y2="212" stroke="#64748b" strokeWidth="2" />
        <line
          x1="20"
          y1="242"
          x2="620"
          y2="242"
          stroke="#fbbf24"
          strokeWidth="2.5"
          strokeDasharray="24 18"
          opacity="0.6"
        />

        {/* ون تحویل متحرک همراه با خطوط سرعت */}
        <g transform={`translate(${vanX}, 162)`}>
          {!arrived && (
            <g opacity="0.75">
              <line x1="126" y1="16" x2="178" y2="16" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" className="dm-speed-line" />
              <line x1="128" y1="28" x2="196" y2="28" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" className="dm-speed-line" style={{ animationDelay: '0.15s' }} />
              <line x1="126" y1="40" x2="168" y2="40" stroke="#34d399" strokeWidth="2" strokeLinecap="round" className="dm-speed-line" style={{ animationDelay: '0.3s' }} />
            </g>
          )}

          <polygon points="0,34 -64,20 -64,52 0,44" fill="url(#dmHeadlight3)" />
          <rect x="26" y="4" width="94" height="48" rx="8" fill="#4f46e5" stroke="#ddd6fe" strokeWidth="1.3" />
          <path d="M26 14 L8 18 Q2 20 2 28 L2 48 Q2 52 8 52 L26 52 Z" fill="#6366f1" stroke="#ddd6fe" strokeWidth="1.3" />
          <path d="M22 19 L10 22 L7 32 L22 32 Z" fill="#bae6fd" opacity="0.95" />
          <text
            x="73"
            y="32"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="11"
            fontWeight="700"
            fontFamily="Estedad FD, Vazirmatn FD, sans-serif"
          >
            DormMarket
          </text>
          <g className={arrived ? '' : 'dm-promo-wheel'}>
            <circle cx="26" cy="52" r="10" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
            <line x1="26" y1="45" x2="26" y2="59" stroke="#94a3b8" strokeWidth="1.6" />
          </g>
          <g className={arrived ? '' : 'dm-promo-wheel'}>
            <circle cx="96" cy="52" r="10" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
            <line x1="96" y1="45" x2="96" y2="59" stroke="#94a3b8" strokeWidth="1.6" />
          </g>
        </g>
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 px-4 sm:px-6 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-100">
        <span className="font-semibold">
          {arrived
            ? 'تحویل حضوری با کد ۶ رقمی تایید و وجه به‌صورت اتمیک با سرگروه تسویه شد.'
            : 'ارسال سریع سفارش گروهی به درب خوابگاه برادران فرهیختگان سمنان...'}
        </span>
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
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center text-center p-5 sm:p-8 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 35%, color-mix(in oklab, var(--brand-primary-hex) 65%, #312e81), #090d20 78%)',
      }}
    >
      {/* حلقه‌های نوری در حال گسترش */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-72 h-72 rounded-full border border-white/15 animate-ping"
        style={{ animationDuration: '3.2s' }}
      />
      <div className="pointer-events-none absolute w-80 h-80 rounded-full bg-white/10 blur-3xl animate-float-slow" />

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
        initial={{ scale: 0.8, opacity: 0, filter: 'blur(6px)' }}
        animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center gap-3 max-w-md"
      >
        <div
          className="w-15 h-15 sm:w-17 sm:h-17 rounded-2xl flex items-center justify-center text-white shadow-2xl border border-white/30"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8" />
        </div>

        <div className="space-y-1">
          <p dir="ltr" className="text-2xl sm:text-3xl font-bold text-white tracking-normal drop-shadow-sm">
            DormMarket
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white/95 leading-relaxed">
            بازارچه هوشمند خوابگاه برادران فرهیختگان دانشگاه سمنان
          </p>
        </div>

        <button
          type="button"
          onClick={onExploreBoxes}
          className="btn-shimmer-hover mt-1 inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-6 rounded-2xl bg-white text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-semibold shadow-xl shadow-slate-950/35 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer"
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

/* مودال سینمایی پخش‌کننده تیزر با صدای هیجانی Web Audio */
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

  // توقف فوری صدا به محض شروع انیمیشن بستن مودال یا unmount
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

  // بررسی اختیاری برای فایل ویدیوی واقعی MP4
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

  // همگام‌سازی پخش/مکث و قطع/وصل صدا با موتور صوتی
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

  // موتور پخش نرم ۶۰ فریم بر ثانیه با پاکسازی کامل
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

  // اجرای افکت‌های صوتی Whoosh، Pop/Chime و Fanfare هماهنگ با لحظه رخداد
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

    if (activeSceneIdx === 2 && sceneProgress >= 0.65 && !sfxFlagsRef.current.deliveryPop) {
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
      deliveryPop: targetMs >= 15900,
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
      className={`fixed inset-0 z-[70] bg-slate-950/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto tracking-normal ${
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
        className="w-full max-w-3xl rounded-3xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden my-auto"
      >
        {/* هدر سینمایی پلیر */}
        <div className="px-4 sm:px-5 py-3 bg-slate-950/90 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundImage: 'var(--brand-gradient)' }}
            >
              <Film className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                تیزر اختصاصی خوابگاه برادران فرهیختگان دانشگاه سمنان
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                خرید عمده گروهی، پرداخت امانی زرین‌پال و تحویل درب خوابگاه
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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

        {/* صحنه ۱۶:۹ ویدیو */}
        <div className="relative w-full aspect-video bg-slate-950 overflow-hidden">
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

        {/* کنترل‌های واقعی پلیر (Timeline + Play/Pause + Replay + Mute/Equalizer + سکانس‌ها) */}
        {!useRealVideo && (
          <div className="px-4 sm:px-5 py-3.5 bg-slate-950/95 border-t border-white/10 space-y-3">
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

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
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

                {/* دکمه قطع/وصل صدا همراه با اکولایزر زنده متحرک */}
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

                <span
                  dir="ltr"
                  className="px-2.5 py-1 rounded-lg bg-white/8 border border-white/10 text-[11px] font-semibold text-slate-200 tabular-nums whitespace-nowrap"
                >
                  {formatTimePersian(elapsedMs)} / ۰۰:۲۴
                </span>
              </div>

              {/* دکمه‌های پرش سریع بین ۴ سکانس */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                {SCENES.map((sc) => {
                  const active = activeSceneIdx === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleJumpScene(sc.startMs)}
                      className={`shrink-0 h-8 px-2.5 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 border-white shadow-xs'
                          : 'bg-white/8 text-slate-300 border-white/12 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/* کارت پیش‌نمایش جمع‌وجور و شیک در ویترین اصلی */
export default function FarhikhteganPromoPlayer({ onExploreBoxes }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [hasRealPhoto, setHasRealPhoto] = useState(false);
  const [activeAudioEngine, setActiveAudioEngine] = useState(null);

  // بررسی وجود عکس واقعی خوابگاه در /images/farhikhtegan-dorm.jpg بدون هیچ خطا یا تصویر شکسته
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

  // راه‌اندازی AudioContext دقیقاً داخل کلیک کاربر برای پخش بی‌قیدوشرط در تمام مرورگرها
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
        {/* تصویرک سینمایی دوحالته خوابگاه سمنان (نمای واقعی + تحول سه‌بعدی با باکس‌های شناور در هاور) */}
        <div className="relative w-full sm:w-52 h-34 sm:h-28 rounded-xl overflow-hidden shrink-0 border border-slate-200/70 dark:border-slate-700/60 bg-slate-900">
          <div className="relative w-full h-full transition-transform duration-500 group-hover:scale-105">
            <img
              src={hasRealPhoto ? OPTIONAL_DORM_PHOTO_URL : MAGIC_3D_FRAME_URL}
              alt="خوابگاه برادران فرهیختگان دانشگاه سمنان"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent group-hover:via-slate-950/5 transition-colors" />

          {/* دکمه Play درخشان با حلقه نبض نرم */}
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

          {/* نشانگر مدت زمان و صدا */}
          <span
            dir="ltr"
            className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm border border-white/15 text-white text-[10px] font-semibold tabular-nums inline-flex items-center gap-1"
          >
            <Volume2 className="w-3 h-3 text-emerald-300" />
            ۰۰:۲۴
          </span>
        </div>

        {/* عنوان و توضیحات جمع‌وجور */}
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
