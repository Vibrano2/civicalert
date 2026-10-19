import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'mint';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 min-h-[44px] select-none disabled:opacity-55 disabled:cursor-not-allowed';

  const variantStyles = {
    primary:
      'bg-[#087F5B] text-white hover:bg-[#066347] active:bg-[#054d37] focus-visible:ring-[#087F5B] shadow-sm',
    secondary:
      'bg-[#102542] text-white hover:bg-[#1a385f] active:bg-[#0b1b31] focus-visible:ring-[#102542] shadow-sm',
    outline:
      'border-2 border-[#102542] text-[#102542] bg-transparent hover:bg-slate-50 active:bg-slate-100 focus-visible:ring-[#102542]',
    mint:
      'bg-[#EAF7F1] text-[#087F5B] border border-[#087F5B]/30 hover:bg-[#daf0e5] active:bg-[#c8e9d9] focus-visible:ring-[#087F5B]',
    ghost:
      'text-[#102542] hover:bg-slate-100 active:bg-slate-200 focus-visible:ring-slate-400',
  };

  const sizeStyles = {
    sm: 'text-sm px-3.5 py-1.5 gap-1.5',
    md: 'text-base px-5 py-2.5 gap-2',
    lg: 'text-lg px-6 py-3.5 gap-2.5 font-semibold',
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};
