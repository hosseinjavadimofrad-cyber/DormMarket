import { Store } from 'lucide-react';

export function DigikalaLogo({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-label="دیجی‌کالا">
      <rect width="40" height="40" rx="11" fill="#EF394E" />
      {/* لبخند شاخص برند دیجی‌کالا */}
      <path
        d="M10.5 16.5C12.8 23.2 16.3 26.5 20 26.5C23.7 26.5 27.2 23.2 29.5 16.5"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="15" cy="13" r="2.1" fill="#FFFFFF" />
      <circle cx="25" cy="13" r="2.1" fill="#FFFFFF" />
    </svg>
  );
}

export function BasalamLogo({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-label="باسلام">
      <rect width="40" height="40" rx="11" fill="#FF5C35" />
      {/* نشان هندسی الهام‌گرفته از «ب» و غرفه بازار باسلام */}
      <path
        d="M11 16.5V21C11 23.5 13 25.2 15.8 25.2H24.2C27 25.2 29 23.5 29 21V16.5"
        stroke="#FFFFFF"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 15.5C16.2 13 18 11.8 20 11.8C22 11.8 23.8 13 25.5 15.5"
        stroke="#FFE0D6"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="20" cy="30.2" r="2.3" fill="#FFFFFF" />
    </svg>
  );
}

export function TorobLogo({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-label="ترب">
      <rect width="40" height="40" rx="11" fill="#D73948" />
      {/* برگ‌های بالای تربچه */}
      <path
        d="M20 13.5C19.5 10.2 17.3 8.5 14.8 8.7C15 11.3 16.8 13.3 20 13.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M20 13.5C20.5 10.2 22.7 8.5 25.2 8.7C25 11.3 23.2 13.3 20 13.5Z"
        fill="#FFD5DA"
      />
      {/* بدنه تربچه شاخص ترب */}
      <path
        d="M20 13.8C14.7 13.8 11.5 17.5 11.5 21.8C11.5 26.2 15.6 29.2 20 31.8C24.4 29.2 28.5 26.2 28.5 21.8C28.5 17.5 25.3 13.8 20 13.8Z"
        fill="#FFFFFF"
      />
      <path
        d="M16.5 20.5C17.6 22.2 19.3 23 21.5 22.7"
        stroke="#D73948"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SnappMarketLogo({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-label="اسنپ‌مارکت">
      <rect width="40" height="40" rx="11" fill="#2446F5" />
      {/* دسته سبد خرید اسنپ‌مارکت */}
      <path
        d="M15.2 15.5V13.8C15.2 11.2 17.3 9.2 20 9.2C22.7 9.2 24.8 11.2 24.8 13.8V15.5"
        stroke="#93C5FD"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* بدنه سبد + حرکت سریع */}
      <rect x="10.5" y="15.2" width="19" height="15.3" rx="4.2" fill="#FFFFFF" />
      <path
        d="M15.2 22.8L18.4 25.8L25 19.5"
        stroke="#2446F5"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZarinpalLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-label="زرین‌پال">
      <rect width="40" height="40" rx="11" fill="#0B1F52" />
      {/* نوار طلایی شاخص زرین‌پال */}
      <path
        d="M11.5 13H28.5L16 27H28.5"
        stroke="#F6C324"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 13H22.5"
        stroke="#FDE047"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <circle cx="11.5" cy="27" r="2.4" fill="#FDE047" />
    </svg>
  );
}

export function StoreLogo({ storeId, className = 'w-5 h-5' }) {
  if (storeId === 'digikala') return <DigikalaLogo className={className} />;
  if (storeId === 'basalam') return <BasalamLogo className={className} />;
  if (storeId === 'torob') return <TorobLogo className={className} />;
  if (storeId === 'snappmarket') return <SnappMarketLogo className={className} />;
  if (storeId === 'zarinpal') return <ZarinpalLogo className={className} />;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md bg-indigo-600 text-white ${className}`}
    >
      <Store className="w-[62%] h-[62%]" />
    </span>
  );
}
