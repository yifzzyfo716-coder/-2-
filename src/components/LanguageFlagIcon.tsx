import React from 'react';
import type { LanguageCode } from '../game/types';

interface LanguageFlagIconProps {
  lang: LanguageCode;
  className?: string;
}

export const LanguageFlagIcon: React.FC<LanguageFlagIconProps> = ({
  lang,
  className = 'w-7 h-5 rounded-[3px] shrink-0 overflow-hidden shadow-sm border border-white/20',
}) => {
  if (lang === 'th') {
    return (
      <svg
        viewBox="0 0 30 20"
        aria-hidden="true"
        className={className}
      >
        <rect width="30" height="20" fill="#A51931" />
        <rect y="3.33" width="30" height="13.34" fill="#F4F5F8" />
        <rect y="6.67" width="30" height="6.66" fill="#2D2A4A" />
      </svg>
    );
  }

  if (lang === 'my') {
    return (
      <svg
        viewBox="0 0 30 20"
        aria-hidden="true"
        className={className}
      >
        <rect width="30" height="6.67" y="0" fill="#FECB00" />
        <rect width="30" height="6.67" y="6.67" fill="#34B233" />
        <rect width="30" height="6.66" y="13.34" fill="#EA2839" />
        <polygon
          points="15,3.4 16.65,8.25 21.75,8.3 17.65,11.35 19.18,16.25 15,13.28 10.82,16.25 12.35,11.35 8.25,8.3 13.35,8.25"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (lang === 'id') {
    return (
      <svg
        viewBox="0 0 30 20"
        aria-hidden="true"
        className={className}
      >
        <rect width="30" height="10" y="0" fill="#CE1126" />
        <rect width="30" height="10" y="10" fill="#FFFFFF" />
      </svg>
    );
  }

  if (lang === 'km') {
    return (
      <svg
        viewBox="0 0 30 20"
        aria-hidden="true"
        className={className}
      >
        <rect width="30" height="5" y="0" fill="#032EA1" />
        <rect width="30" height="10" y="5" fill="#E00025" />
        <rect width="30" height="5" y="15" fill="#032EA1" />
        {/* Angkor Wat white silhouette */}
        <path
          d="M8.5,14.2 L21.5,14.2 L21.5,13.3 L20.5,13.3 L20.5,11.6 L19.6,11.6 L19.6,9.4 L19.1,8.2 L18.5,7.3 L17.9,8.2 L17.4,9.4 L17.4,11.3 L16.4,11.3 L16.4,8.6 L15.7,7.0 L15.0,5.9 L14.3,7.0 L13.6,8.6 L13.6,11.3 L12.6,11.3 L12.6,9.4 L12.1,8.2 L11.5,7.3 L10.9,8.2 L10.4,9.4 L10.4,11.6 L9.5,11.6 L9.5,13.3 L8.5,13.3 Z"
          fill="#FFFFFF"
        />
        <rect x="14.4" y="11.8" width="1.2" height="1.5" fill="#E00025" />
        <rect x="11.1" y="11.9" width="0.9" height="1.3" fill="#E00025" />
        <rect x="18.0" y="11.9" width="0.9" height="1.3" fill="#E00025" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden="true"
      className={className}
    >
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="3.8" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2.0" />
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="5.8" />
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.4" />
    </svg>
  );
};
