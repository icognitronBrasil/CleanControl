import { format } from 'date-fns';
import { Service } from '../types';

/**
 * Returns the canonical competence date for a completed service:
 * payment_date -> finished_at -> scheduled_at -> created_at
 */
export function getServiceCompetenceDate(service: Pick<Service, 'payment_date' | 'finished_at' | 'scheduled_at' | 'created_at'>): Date {
  const raw = service.payment_date || service.finished_at || service.scheduled_at || service.created_at;
  const parsed = raw ? new Date(raw) : new Date(0);
  return isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

/**
 * Parses a YYYY-MM-DD input string in local noon (T12:00:00) to avoid UTC-3 day shifts.
 */
export function parseLocalDateInput(dateVal: Date | string | undefined | null): Date {
  if (!dateVal) return new Date();
  if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? new Date() : dateVal;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
    return new Date(`${dateVal}T12:00:00`);
  }
  const d = new Date(dateVal);
  return isNaN(d.getTime()) ? new Date() : d;
}

/**
 * Formats a Date into YYYY-MM-DD in local timezone (never using toISOString()).
 */
export function formatLocalDateInput(date: Date | string | undefined | null): string {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return format(d, 'yyyy-MM-dd');
}

export function isFiadoPayment(method?: string | null): boolean {
  const m = String(method || '').trim().toLowerCase();
  return m === 'fiado' || m.includes('devendo');
}
