import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
 variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'outline';
 size?: 'sm' | 'md' | 'lg';
 isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
 ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, ...props }, ref) => {
  const variants = {
    primary: 'bg-blue-900/40 border border-blue-500/30 text-white hover:bg-blue-800/60 shadow-[0_0_15px_rgba(30,58,138,0.3)] backdrop-blur-md',
    secondary: 'bg-slate-800/40 border border-slate-600/30 text-white hover:bg-slate-700/60 backdrop-blur-md',
    success: 'bg-emerald-900/40 border border-emerald-500/30 text-emerald-100 hover:bg-emerald-800/60 shadow-[0_0_15px_rgba(16,185,129,0.2)] backdrop-blur-md',
    danger: 'bg-rose-900/40 border border-rose-500/30 text-rose-100 hover:bg-rose-800/60 shadow-[0_0_15px_rgba(225,29,72,0.2)] backdrop-blur-md',
    ghost: 'bg-transparent hover:bg-white/10 text-slate-700 dark:text-slate-300',
    outline: 'bg-transparent border border-white/20 hover:bg-white/10 text-slate-800 dark:text-slate-200'
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };

 return (
 <button
 ref={ref}
 disabled={isLoading || disabled}
 className={cn(
 'inline-flex items-center justify-center rounded-lg font-medium transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100',
 variants[variant],
 sizes[size],
 className
 )}
 {...props}
 >
 {isLoading ? (
 <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
 ) : null}
 {children}
 </button>
 );
 }
);
