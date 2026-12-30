import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon, type, onKeyDown, ...props }, ref) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (type === 'number' && ['e', 'E', '+', '-'].includes(e.key)) {
        e.preventDefault();
      }
      onKeyDown?.(e);
    };

    return (
      <div className="w-full space-y-1 sm:space-y-1.5">
        {label && (
          <label className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none text-slate-200">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            type={type}
            onKeyDown={handleKeyDown}
            className={cn(
              "glass-input w-full rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm text-white placeholder:text-slate-400",
              icon && "pl-8 sm:pl-10",
              error && "border-red-500/50 focus:border-red-500/50 focus:ring-red-500/20",
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);

interface CurrencyInputProps extends Omit<InputProps, 'onChange' | 'value'> {
  value?: number;
  onChange?: (value: number) => void;
}

export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onFocus, onBlur, onChange, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);
    const [inputValue, setInputValue] = React.useState('');

    React.useEffect(() => {
      if (!isFocused) {
        if (value === 0 || !value) {
          setInputValue('0,00');
        } else {
          setInputValue(value.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }));
        }
      }
    }, [value, isFocused]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let raw = e.target.value;
      
      let cleaned = raw;
      if (cleaned.includes('.') && cleaned.includes(',')) {
        cleaned = cleaned.replace(/\./g, '');
      } else {
        cleaned = cleaned.replace(/\./g, ',');
      }
      cleaned = cleaned.replace(/[^\d,-]/g, '');

      const firstComma = cleaned.indexOf(',');
      if (firstComma !== -1) {
        const before = cleaned.slice(0, firstComma + 1);
        const after = cleaned.slice(firstComma + 1).replace(/,/g, '');
        cleaned = before + after;
      }

      setInputValue(cleaned);

      const numericString = cleaned.replace(',', '.');
      const val = numericString === '' || numericString === '-' ? 0 : parseFloat(numericString);
      
      if (!isNaN(val) && onChange) {
        onChange(val);
      }
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      if (value === 0 || !value) {
        setInputValue('');
      } else {
        setInputValue((prev) => prev.replace(/\./g, ''));
      }
      setTimeout(() => e.target.select(), 10);
      if (onFocus) onFocus(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      if (onBlur) onBlur(e);
    };

    return (
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        value={inputValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...props}
      />
    );
  }
);

export const TextArea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          className={cn(
            "glass-input w-full rounded-lg px-3 py-2 text-sm min-h-[100px] placeholder:text-slate-700 dark:text-slate-300",
            error && "border-red-500/50 focus:border-red-500/50 focus:ring-red-500/20",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);
export const NumericInput = Input;
