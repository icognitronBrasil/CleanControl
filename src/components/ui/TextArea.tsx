import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="w-full relative">
        <textarea
          ref={ref}
          className={cn(
            "w-full rounded-2xl border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md px-5 py-4 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm placeholder:text-slate-500 text-slate-800 dark:text-slate-200 resize-y min-h-[100px]",
            error && "border-red-500 focus:border-red-500 ring-1 ring-red-500/20",
            className
          )}
          {...props}
        />
        {error && (
          <span className="absolute -bottom-5 left-2 text-[10px] font-black uppercase tracking-widest text-red-500 italic">
            {error}
          </span>
        )}
      </div>
    );
  }
);

TextArea.displayName = 'TextArea';
