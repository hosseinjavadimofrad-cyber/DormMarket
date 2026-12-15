import { motion } from 'framer-motion';

export default function EmptyStateIllustration({ variant = 'campaigns', className = 'w-44 h-36' }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`mx-auto select-none ${className}`}
      aria-hidden="true"
    >
      {variant === 'bookmarks' && (
        <svg viewBox="0 0 220 170" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="bmBg" x1="25" y1="20" x2="195" y2="155" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFE4E6" />
              <stop offset="1" stopColor="#EDE9FE" />
            </linearGradient>
            <linearGradient id="bmHeart" x1="82" y1="44" x2="138" y2="112" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FB7185" />
              <stop offset="1" stopColor="#E11D48" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="90" rx="82" ry="62" fill="url(#bmBg)" className="dark:opacity-20" />
          <rect x="52" y="34" width="116" height="96" rx="18" className="fill-white dark:fill-slate-800 stroke-rose-200 dark:stroke-slate-700" strokeWidth="2.5" />
          <rect x="68" y="106" width="84" height="9" rx="4.5" className="fill-slate-200 dark:fill-slate-700" />
          <rect x="84" y="121" width="52" height="6" rx="3" className="fill-slate-100 dark:fill-slate-700/70" />
          <path
            d="M110 95C110 95 82 78.5 82 60.5C82 52 88.8 45.5 96.8 45.5C102.5 45.5 107.4 48.8 110 53.6C112.6 48.8 117.5 45.5 123.2 45.5C131.2 45.5 138 52 138 60.5C138 78.5 110 95 110 95Z"
            fill="url(#bmHeart)"
          />
          <circle cx="44" cy="46" r="6" fill="#FDA4AF" />
          <circle cx="179" cy="54" r="8" fill="#C4B5FD" />
          <circle cx="174" cy="126" r="5" fill="#FDE047" />
        </svg>
      )}

      {variant === 'search' && (
        <svg viewBox="0 0 220 170" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="srBg" x1="25" y1="20" x2="195" y2="155" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E0E7FF" />
              <stop offset="1" stopColor="#CFFAFE" />
            </linearGradient>
            <linearGradient id="srGlass" x1="76" y1="42" x2="132" y2="98" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6366F1" />
              <stop offset="1" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="88" rx="84" ry="62" fill="url(#srBg)" className="dark:opacity-20" />
          <rect x="44" y="38" width="96" height="86" rx="16" className="fill-white dark:fill-slate-800 stroke-indigo-200 dark:stroke-slate-700" strokeWidth="2.5" />
          <rect x="58" y="54" width="54" height="8" rx="4" className="fill-indigo-200 dark:fill-indigo-900" />
          <rect x="58" y="70" width="68" height="7" rx="3.5" className="fill-slate-200 dark:fill-slate-700" />
          <rect x="58" y="84" width="44" height="7" rx="3.5" className="fill-slate-100 dark:fill-slate-700/70" />
          <circle cx="132" cy="82" r="28" className="fill-white dark:fill-slate-900" stroke="url(#srGlass)" strokeWidth="6" />
          <path d="M153 103L174 124" stroke="url(#srGlass)" strokeWidth="8" strokeLinecap="round" />
          <path d="M123 75C126 71 131 69 136 70" stroke="#A5B4FC" strokeWidth="3" strokeLinecap="round" />
          <circle cx="176" cy="44" r="6" fill="#38BDF8" />
          <circle cx="42" cy="128" r="5" fill="#A78BFA" />
        </svg>
      )}

      {variant === 'participations' && (
        <svg viewBox="0 0 220 170" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="ptBg" x1="25" y1="20" x2="195" y2="155" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D1FAE5" />
              <stop offset="1" stopColor="#E0E7FF" />
            </linearGradient>
            <linearGradient id="ptBag" x1="72" y1="54" x2="148" y2="132" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10B981" />
              <stop offset="1" stopColor="#0D9488" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="90" rx="82" ry="60" fill="url(#ptBg)" className="dark:opacity-20" />
          <path d="M90 62V52C90 41 99 33 110 33C121 33 130 41 130 52V62" stroke="#6366F1" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="68" y="58" width="84" height="76" rx="18" fill="url(#ptBag)" />
          <rect x="85" y="84" width="50" height="10" rx="5" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="95" y="102" width="30" height="7" rx="3.5" fill="#A7F3D0" />
          <circle cx="170" cy="54" r="8" fill="#FBBF24" />
          <circle cx="48" cy="64" r="6" fill="#818CF8" />
          <circle cx="168" cy="124" r="5" fill="#34D399" />
        </svg>
      )}

      {variant === 'transactions' && (
        <svg viewBox="0 0 220 170" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="txBg" x1="25" y1="20" x2="195" y2="155" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF3C7" />
              <stop offset="1" stopColor="#E0E7FF" />
            </linearGradient>
            <linearGradient id="txCard" x1="50" y1="42" x2="170" y2="124" gradientUnits="userSpaceOnUse">
              <stop stopColor="#1E1B4B" />
              <stop offset="1" stopColor="#4338CA" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="90" rx="84" ry="60" fill="url(#txBg)" className="dark:opacity-20" />
          <rect x="48" y="46" width="124" height="80" rx="16" fill="url(#txCard)" />
          <rect x="64" y="64" width="24" height="16" rx="4" fill="#FACC15" />
          <rect x="64" y="96" width="62" height="7" rx="3.5" fill="#C7D2FE" />
          <rect x="64" y="108" width="40" height="6" rx="3" fill="#818CF8" />
          <circle cx="152" cy="70" r="10" fill="#F59E0B" fillOpacity="0.9" />
          <circle cx="141" cy="70" r="10" fill="#FB7185" fillOpacity="0.85" />
          <circle cx="178" cy="42" r="6" fill="#FACC15" />
          <circle cx="42" cy="124" r="5" fill="#34D399" />
        </svg>
      )}

      {variant === 'campaigns' && (
        <svg viewBox="0 0 220 170" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="cpBg" x1="25" y1="20" x2="195" y2="155" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E0E7FF" />
              <stop offset="0.5" stopColor="#FCE7F3" />
              <stop offset="1" stopColor="#FEF3C7" />
            </linearGradient>
            <linearGradient id="cpBox" x1="65" y1="54" x2="155" y2="132" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6366F1" />
              <stop offset="1" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="92" rx="84" ry="60" fill="url(#cpBg)" className="dark:opacity-20" />
          <path d="M62 72L110 48L158 72L110 96L62 72Z" fill="#A5B4FC" />
          <path d="M62 72V118L110 140V96L62 72Z" fill="url(#cpBox)" />
          <path d="M158 72V118L110 140V96L158 72Z" fill="#4F46E5" />
          <path d="M86 60L134 84" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="110" cy="36" r="8" fill="#FBBF24" />
          <circle cx="172" cy="56" r="6" fill="#FB7185" />
          <circle cx="46" cy="58" r="5" fill="#34D399" />
        </svg>
      )}
    </motion.div>
  );
}
