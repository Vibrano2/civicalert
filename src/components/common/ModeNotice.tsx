import React from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';

/**
 * Honest mode banner for public pages (slice 10): live API, device-only
 * demo, or API-configured-but-unreachable demo fallback. The wording is
 * supplied by the page so it always matches what that page actually did.
 */
export const ModeNotice: React.FC<{
  variant: 'live' | 'demo' | 'unreachable';
  children: React.ReactNode;
}> = ({ variant, children }) => {
  if (variant === 'live') {
    return (
      <div className="bg-[#E8F5EC] border border-[#0B7A3E]/30 rounded-xl p-4 text-xs text-[#14532d] flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
        <p>{children}</p>
      </div>
    );
  }
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3">
      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
      <p>{children}</p>
    </div>
  );
};

/**
 * Spam honeypot: invisible to people, tempting to bots. The API rejects
 * any submission where it is filled. Never pre-fill it.
 */
export const HoneypotField: React.FC<{
  value: string;
  onChange: (value: string) => void;
}> = ({ value, onChange }) => (
  <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
    <label>
      Website
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  </div>
);
