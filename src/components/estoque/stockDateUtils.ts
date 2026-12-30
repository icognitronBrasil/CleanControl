import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subDays,
  subMonths
} from 'date-fns';

export type PeriodType = 'today' | 'week' | 'month' | 'last_month' | 'last30' | 'custom' | 'all';

export interface DateInterval {
  start: Date;
  end: Date;
}

export const PERIOD_OPTIONS: { id: PeriodType; label: string }[] = [
  { id: 'month', label: 'Este Mês' },
  { id: 'today', label: 'Hoje' },
  { id: 'week', label: 'Esta Semana' },
  { id: 'last_month', label: 'Mês Anterior' },
  { id: 'last30', label: 'Últimos 30 Dias' },
  { id: 'custom', label: 'Personalizado' },
  { id: 'all', label: 'Todo o Histórico' },
];

export function getPeriodInterval(
  periodType: PeriodType,
  customStart?: string,
  customEnd?: string
): DateInterval | null {
  const now = new Date();
  if (periodType === 'all') return null;

  if (periodType === 'today') {
    return { start: startOfDay(now), end: endOfDay(now) };
  }
  if (periodType === 'week') {
    return {
      start: startOfWeek(now, { weekStartsOn: 0 }),
      end: endOfWeek(now, { weekStartsOn: 0 })
    };
  }
  if (periodType === 'month') {
    return { start: startOfMonth(now), end: endOfMonth(now) };
  }
  if (periodType === 'last_month') {
    const prev = subMonths(now, 1);
    return { start: startOfMonth(prev), end: endOfMonth(prev) };
  }
  if (periodType === 'last30') {
    return { start: startOfDay(subDays(now, 29)), end: endOfDay(now) };
  }
  if (periodType === 'custom') {
    if (!customStart && !customEnd) return null;
    let start = new Date(1970, 0, 1, 0, 0, 0, 0);
    let end = new Date(2099, 11, 31, 23, 59, 59, 999);
    if (customStart) {
      const [y, m, d] = customStart.split('-').map(Number);
      start = new Date(y, m - 1, d, 0, 0, 0, 0);
    }
    if (customEnd) {
      const [y, m, d] = customEnd.split('-').map(Number);
      end = new Date(y, m - 1, d, 23, 59, 59, 999);
    }
    return { start, end };
  }
  return null;
}

export function isDateInInterval(date: Date | string | number | undefined | null, interval: DateInterval | null): boolean {
  if (!date) return false;
  if (!interval) return true;
  const d = new Date(date).getTime();
  if (isNaN(d)) return false;
  return d >= interval.start.getTime() && d <= interval.end.getTime();
}

export function formatIntervalDescription(periodType: PeriodType, customStart?: string, customEnd?: string): string {
  const interval = getPeriodInterval(periodType, customStart, customEnd);
  if (!interval) return 'Todo o histórico';
  return `${interval.start.toLocaleDateString('pt-BR')} até ${interval.end.toLocaleDateString('pt-BR')}`;
}
