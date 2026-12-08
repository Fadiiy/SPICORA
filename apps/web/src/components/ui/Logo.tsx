import React from 'react';
import { BRAND_CONFIG } from '../../config/brand';

interface LogoProps {
  variant?: 'horizontal' | 'stacked' | 'icon';
  tone?: 'dark' | 'light' | 'monochrome';
  brandName?: string;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'horizontal',
  tone = 'dark',
  brandName = BRAND_CONFIG.name,
  className = '',
}) => {
  const isLight = tone === 'light';
  const isMono = tone === 'monochrome';

  const textColor = isMono ? 'text-neutral-900' : isLight ? 'text-[#F8F5EE]' : 'text-[#183B2B]';
  const subColor = isMono ? 'text-neutral-700' : isLight ? 'text-[#E9DDC8]' : 'text-[#79563C]';

  const emblem = (
    <svg viewBox="0 0 64 64" fill="none" className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" aria-hidden="true">
      <rect
        width="64"
        height="64"
        rx="14"
        fill={isMono ? 'transparent' : isLight ? 'rgba(248,245,238,0.08)' : '#183B2B'}
        stroke={isMono ? '#171717' : '#C99A36'}
        strokeWidth={isMono ? '2.5' : '1.5'}
      />
      <path
        d="M32 13C32 13 42 22 42 32C42 42 32 51 32 51C32 51 22 42 22 32C22 22 32 13 32 13Z"
        stroke={isMono ? '#171717' : '#F8F5EE'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M13 32C13 32 22 22 32 22C42 22 51 32 51 32C51 32 42 42 32 42C22 42 13 32 13 32Z"
        stroke={isMono ? '#171717' : '#C99A36'}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="4" fill={isMono ? '#171717' : '#C99A36'} />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{emblem}</span>;
  }

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        {emblem}
        <div className="text-center">
          <div className={`font-display text-xl font-bold tracking-[0.22em] ${textColor}`}>{brandName}</div>
          <div className={`text-[9px] font-medium uppercase tracking-[0.2em] ${subColor}`}>
            {BRAND_CONFIG.taglineEn}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-3 ${className}`}>
      {emblem}
      <div className="leading-none">
        <div className={`font-display text-base sm:text-xl font-bold tracking-[0.12em] sm:tracking-[0.18em] ${textColor}`}>{brandName}</div>
        <div className={`mt-1 hidden sm:block text-[9px] font-medium uppercase tracking-[0.18em] ${subColor}`}>
          {BRAND_CONFIG.taglineEn}
        </div>
      </div>
    </div>
  );
};
