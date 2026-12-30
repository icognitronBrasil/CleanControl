import React, { useState, useEffect } from 'react';
import { differenceInDays, differenceInHours, differenceInMinutes, differenceInSeconds, isAfter, addDays } from 'date-fns';
import { Clock } from 'lucide-react';
import { cn } from '../lib/utils';
import { useSettings } from '../contexts/SettingsContext';

interface BudgetCountdownProps {
  createdAt?: Date | string | null | undefined;
  expiresAt?: Date | string | null | undefined;
  className?: string;
  iconSize?: number;
}

export function BudgetCountdown({ createdAt, expiresAt, className, iconSize = 10 }: BudgetCountdownProps) {
  const { settings } = useSettings();
  const [timeLeft, setTimeLeft] = useState<{ d: number; h: number; m: number; s: number } | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!createdAt && !expiresAt) return;
    
    const target = expiresAt 
      ? new Date(expiresAt) 
      : addDays(new Date(createdAt!), settings.budgetExpirationDays ?? 15);
    
    const calculateTimeLeft = () => {
      const now = new Date();
      if (!isAfter(target, now)) {
        setExpired(true);
        setTimeLeft(null);
        return;
      }
      
      setExpired(false);
      const diffDays = differenceInDays(target, now);
      const diffHours = differenceInHours(target, now) % 24;
      const diffMinutes = differenceInMinutes(target, now) % 60;
      const diffSeconds = differenceInSeconds(target, now) % 60;
      
      setTimeLeft({ d: diffDays, h: diffHours, m: diffMinutes, s: diffSeconds });
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    
    return () => clearInterval(interval);
  }, [createdAt, expiresAt, settings.budgetExpirationDays]);

  if (!createdAt && !expiresAt) {
    return <span className={cn("text-slate-700 dark:text-slate-300 font-bold", className)}>Data inválida</span>;
  }

  if (expired) {
    return (
      <div className={cn("flex items-center gap-1 text-[10px] uppercase font-black italic text-red-500", className)}>
        <Clock size={iconSize} /> Expirado
      </div>
    );
  }

  if (!timeLeft) return null;

  return (
    <div className={cn(
      "flex items-center gap-1 text-[10px] uppercase font-black italic",
      timeLeft.d < 3 ? "text-amber-500 animate-pulse" : "text-amber-500",
      className
    )}>
      <Clock size={iconSize} />
      <span>
        {timeLeft.d > 0 && `${timeLeft.d}d `}
        {String(timeLeft.h).padStart(2, '0')}:{String(timeLeft.m).padStart(2, '0')}:{String(timeLeft.s).padStart(2, '0')}
      </span>
    </div>
  );
}
