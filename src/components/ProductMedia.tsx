import { useState } from 'react';
import type { ProductCategory } from '../types/store';

interface ProductMediaProps {
  imageUrl: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

function CustomStationerySvg({
  variant,
  title,
}: {
  variant: string;
  title: string;
}) {
  if (variant === 'svg:grid-notebook-pack') {
    return (
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="stoneBg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E9ECEF" />
            <stop offset="100%" stopColor="#DDE2E8" />
          </linearGradient>
          <pattern id="dotGrid" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.85" fill="#94A3B8" opacity="0.55" />
          </pattern>
          <filter id="studioShadow" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.14" />
          </filter>
        </defs>
        <rect width="400" height="300" fill="url(#stoneBg1)" />
        <g filter="url(#studioShadow)">
          <rect x="118" y="106" width="196" height="138" rx="6" fill="#334155" />
          <rect x="131" y="106" width="12" height="138" fill="#1E293B" />
          <rect x="100" y="80" width="196" height="138" rx="6" fill="#1D4ED8" />
          <rect x="113" y="80" width="12" height="138" fill="#1E3A8A" />
          <rect x="82" y="54" width="196" height="138" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="95" y="54" width="12" height="138" fill="#E2E8F0" />
          <rect x="122" y="76" width="132" height="84" rx="2" fill="url(#dotGrid)" />
          <line x1="122" y1="174" x2="196" y2="174" stroke="#1D4ED8" strokeWidth="2.5" />
        </g>
      </svg>
    );
  }

  if (variant === 'svg:technical-fineliner-set') {
    const widths = [1, 1.5, 2, 2.8, 3.6, 4.5];
    return (
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="stoneBg2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECEFF2" />
            <stop offset="100%" stopColor="#DCE1E7" />
          </linearGradient>
          <filter id="penShadow" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="3" dy="6" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.16" />
          </filter>
        </defs>
        <rect width="400" height="300" fill="url(#stoneBg2)" />
        <rect x="46" y="38" width="308" height="224" rx="10" fill="#F8FAFC" stroke="#D5DCE4" strokeWidth="1" filter="url(#penShadow)" />
        {widths.map((w, i) => {
          const x = 90 + i * 42;
          return (
            <g key={i} filter="url(#penShadow)">
              <rect x={x} y="62" width="16" height="150" rx="4" fill="#1E293B" />
              <rect x={x} y="62" width="16" height="34" rx="3" fill="#0F172A" />
              <rect x={x + 16} y="70" width="3" height="26" rx="1" fill="#94A3B8" />
              <rect x={x + 2} y="104" width="12" height="4" fill="#1D4ED8" />
              <polygon points={`${x + 3},212 ${x + 13},212 ${x + 8},232`} fill="#CBD5E1" />
              <line x1={x + 8} y1="232" x2={x + 8} y2="244" stroke="#0F172A" strokeWidth={w * 0.75} strokeLinecap="round" />
            </g>
          );
        })}
      </svg>
    );
  }

  if (variant === 'svg:watercolor-cotton-pad') {
    return (
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="stoneBg3" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EAECEF" />
            <stop offset="100%" stopColor="#DADFE5" />
          </linearGradient>
          <filter id="padShadow" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.14" />
          </filter>
        </defs>
        <rect width="400" height="300" fill="url(#stoneBg3)" />
        <g filter="url(#padShadow)">
          <rect x="82" y="38" width="236" height="224" rx="4" fill="#FCFBF8" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="82" y="38" width="236" height="18" rx="2" fill="#1E293B" />
          <ellipse cx="164" cy="144" rx="54" ry="34" fill="#1D4ED8" opacity="0.2" />
          <ellipse cx="226" cy="160" rx="58" ry="38" fill="#0F766E" opacity="0.18" />
          <ellipse cx="196" cy="126" rx="42" ry="28" fill="#B45309" opacity="0.14" />
          <line x1="110" y1="224" x2="290" y2="224" stroke="#E2E8F0" strokeWidth="1.5" />
          <rect x="110" y="234" width="84" height="6" rx="2" fill="#64748B" />
          <rect x="242" y="234" width="48" height="6" rx="2" fill="#CBD5E1" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 400 300"
      className="w-full h-full"
      role="img"
      aria-label={title}
    >
      <rect width="400" height="300" fill="#ECEFF3" />
      <rect x="96" y="56" width="208" height="188" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="120" y="84" width="160" height="10" rx="2" fill="#1D4ED8" opacity="0.85" />
      <rect x="120" y="108" width="128" height="6" rx="2" fill="#94A3B8" />
      <rect x="120" y="124" width="144" height="6" rx="2" fill="#CBD5E1" />
      <rect x="120" y="168" width="84" height="44" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
      <rect x="216" y="168" width="64" height="44" rx="4" fill="#DBEAFE" />
    </svg>
  );
}

export function ProductMedia({
  imageUrl,
  alt,
  category,
  className = '',
}: ProductMediaProps) {
  const [failed, setFailed] = useState(false);

  const isSvgVariant = !imageUrl || imageUrl.startsWith('svg:');

  if (isSvgVariant || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#ECEFF3] flex items-center justify-center ${className}`}
        data-category={category}
      >
        <CustomStationerySvg
          variant={isSvgVariant ? imageUrl || 'svg:default' : 'svg:default'}
          title={alt}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#ECEFF3] ${className}`}>
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
