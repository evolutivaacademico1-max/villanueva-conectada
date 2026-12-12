import React from 'react';

export const MUNI_LOGO_SRC = '/muni-logo.jpeg';

interface LogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

export const VillanuevaLogoSVG: React.FC<LogoProps> = ({
  size = 40,
  className = '',
  animated = true,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logotipo Villanueva Conectada"
    >
      <defs>
        <linearGradient id="vcShieldGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0033CC" />
          <stop offset="60%" stopColor="#0055FF" />
          <stop offset="100%" stopColor="#00B8FF" />
        </linearGradient>
        <linearGradient id="vcAccentGrad" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00E5FF" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#vcShieldGrad)" />
      <path
        d="M32 11L49 18.5V31.5C49 42.5 41.8 50.8 32 54C22.2 50.8 15 42.5 15 31.5V18.5L32 11Z"
        fill="#06143D"
        fillOpacity="0.45"
        stroke="url(#vcAccentGrad)"
        strokeWidth="2.2"
        strokeLinejoin="round"
        className={animated ? 'vc-logo-stroke' : ''}
      />
      <path
        d="M22.5 26.5L32 41.5L41.5 26.5"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'vc-logo-stroke' : ''}
      />
      <path
        d="M22.5 26.5L32 20.5L41.5 26.5"
        stroke="#00E5FF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <circle cx="22.5" cy="26.5" r="2.8" fill="#00E5FF" />
      <circle cx="41.5" cy="26.5" r="2.8" fill="#00E5FF" />
      <circle cx="32" cy="41.5" r="2.8" fill="#10B981" />
      <circle cx="32" cy="20.5" r="2.2" fill="#FFFFFF" />
    </svg>
  );
};

interface MuniBadgeProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const MuniCrestContainer: React.FC<MuniBadgeProps> = ({
  className = '',
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'h-9 w-9 rounded-xl',
    md: 'h-14 w-14 rounded-2xl',
    lg: 'h-24 w-24 rounded-2xl',
  }[size];

  return (
    <div
      className={`relative overflow-hidden bg-[#0028E8] border border-cyan-400/40 shadow-sm shrink-0 flex items-center justify-center ${sizeClasses} ${className}`}
    >
      <img
        src={MUNI_LOGO_SRC}
        alt="Escudo Oficial de la Municipalidad de Villa Nueva ¡Resuelve!"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
};
