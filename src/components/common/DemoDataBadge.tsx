import React from 'react';
import { AlertCircle } from 'lucide-react';

interface DemoDataBadgeProps {
  className?: string;
  size?: 'sm' | 'md';
}

export const DemoDataBadge: React.FC<DemoDataBadgeProps> = ({ className = '', size = 'sm' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider rounded-full border border-amber-300 bg-amber-50 text-amber-800 ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${className}`}
      title="This record is demonstration data and does not represent an actual official dispatch or live agency response."
    >
      <AlertCircle className={size === 'sm' ? 'w-3 h-3 text-amber-600' : 'w-3.5 h-3.5 text-amber-600'} />
      Demo Data
    </span>
  );
};
