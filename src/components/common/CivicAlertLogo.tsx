import React from 'react';
import { Link } from 'react-router-dom';

interface PinIconProps {
  size?: number;
  className?: string;
  variant?: 'green' | 'white';
}

/**
 * Approved CivicAlert Symbol:
 * Clean vector SVG map pin with exclamation mark inside.
 * Flat green fill (#087F5B), no gradients, recognizable at 32px.
 */
export const CivicAlertPinIcon: React.FC<PinIconProps> = ({
  size = 32,
  className = '',
  variant = 'green',
}) => {
  const pinFill = variant === 'white' ? '#FFFFFF' : '#087F5B';
  const exclamationColor = variant === 'white' ? '#102542' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="CivicAlert Map Pin Icon"
      role="img"
    >
      {/* Map Pin Body with clean flat fill */}
      <path
        d="M16 2C10.477 2 6 6.477 6 12C6 19.5 16 30 16 30C16 30 26 19.5 26 12C26 6.477 21.523 2 16 2Z"
        fill={pinFill}
      />
      {/* Exclamation Mark Stem */}
      <path
        d="M16 8V15"
        stroke={exclamationColor}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Exclamation Mark Dot */}
      <circle
        cx="16"
        cy="19"
        r="1.4"
        fill={exclamationColor}
      />
    </svg>
  );
};

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'color' | 'white';
  showTagline?: boolean;
  className?: string;
}

export const CivicAlertLogo: React.FC<LogoProps> = ({
  size = 'md',
  variant = 'color',
  showTagline = false,
  className = '',
}) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;

  const civicColor = variant === 'white' ? 'text-white' : 'text-[#102542]';
  const alertColor = variant === 'white' ? 'text-[#EAF7F1]' : 'text-[#087F5B]';
  const taglineColor = variant === 'white' ? 'text-slate-300' : 'text-[#475569]';

  const textSize = size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <CivicAlertPinIcon
        size={iconSize}
        variant={variant === 'white' ? 'white' : 'green'}
      />
      <div className="flex flex-col">
        <span className={`font-extrabold tracking-tight ${textSize} leading-none select-none`}>
          <span className={civicColor}>Civic</span>
          <span className={alertColor}>Alert</span>
        </span>
        {showTagline && (
          <span className={`text-[11px] font-medium tracking-wide mt-1 ${taglineColor}`}>
            Cleaner Communities. Safer Nigeria.
          </span>
        )}
      </div>
    </div>
  );
};

export const CivicAlertNavLogo: React.FC<{ variant?: 'color' | 'white' }> = ({ variant = 'color' }) => {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087F5B] rounded-lg p-1"
      aria-label="CivicAlert Home"
    >
      <CivicAlertLogo size="md" variant={variant} showTagline={false} />
    </Link>
  );
};

export const CivicAlertFooterLogo: React.FC = () => {
  return (
    <Link
      to="/"
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg p-1"
      aria-label="CivicAlert Home"
    >
      <CivicAlertLogo size="md" variant="white" showTagline={true} />
    </Link>
  );
};
