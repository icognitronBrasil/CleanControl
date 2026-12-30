import { db } from '../lib/db';
import { Service } from '../types';

/**
 * Normaliza a duração do serviço para horas.
 * Valores > 24 são interpretados como minutos (ex.: 120 -> 2h).
 */
export const normalizeDurationHours = (duration?: number): number => {
  const parsed = Number(duration);
  if (!parsed || isNaN(parsed) || parsed <= 0) return 2;
  if (parsed >= 15) return Math.max(0.5, parsed / 60);
  return Math.max(0.5, parsed);
};

export const isServiceEligibleForConflict = (
  service?: Partial<Service> | null
): boolean => {
  if (!service) return false;
  if (service.is_delivery) return false;
  if (service.type === 'coleta_entrega') return false;
  if (!service.team_member_id) return false;
  if (
    !service.status ||
    ['orcamento', 'cancelado', 'aguardando_coleta', 'na_lavanderia', 'agendado_entrega', 'concluido'].includes(
      service.status
    )
  ) {
    return false;
  }
  return Boolean(service.scheduled_at);
};

export const servicesHaveTimeConflict = (
  a?: Partial<Service> | null,
  b?: Partial<Service> | null
): boolean => {
  if (!a || !b) return false;
  if (a.id !== undefined && b.id !== undefined && String(a.id) === String(b.id)) {
    return false;
  }
  if (
    (a.linked_upholstery_service_id !== undefined && String(a.linked_upholstery_service_id) === String(b.id)) ||
    (b.linked_upholstery_service_id !== undefined && String(b.linked_upholstery_service_id) === String(a.id))
  ) {
    return false;
  }
  if (!isServiceEligibleForConflict(a) || !isServiceEligibleForConflict(b)) {
    return false;
  }
  if (Number(a.team_member_id) !== Number(b.team_member_id)) {
    return false;
  }

  const startA = new Date(a.scheduled_at!).getTime();
  const startB = new Date(b.scheduled_at!).getTime();
  if (isNaN(startA) || isNaN(startB)) return false;

  const endA = startA + normalizeDurationHours(a.duration) * 60 * 60 * 1000;
  const endB = startB + normalizeDurationHours(b.duration) * 60 * 60 * 1000;

  return startA < endB && startB < endA;
};

export const computeConflictServiceIds = (services: Service[]): Set<number> => {
  const eligible = services.filter(s => s.id !== undefined && isServiceEligibleForConflict(s));
  const conflictIds = new Set<number>();

  for (let i = 0; i < eligible.length; i++) {
    for (let j = i + 1; j < eligible.length; j++) {
      if (servicesHaveTimeConflict(eligible[i], eligible[j])) {
        conflictIds.add(eligible[i].id!);
        conflictIds.add(eligible[j].id!);
      }
    }
  }

  return conflictIds;
};

/**
 * Recalcula `has_conflict` para todos os serviços persistidos no IndexedDB,
 * limpando imediatamente avisos de conflito quando um serviço é movido para
 * um horário sem conflito, troca de técnico, é concluído ou cancelado/excluído.
 */
export const recalculateAllServiceConflicts = async (): Promise<boolean> => {
  const allServices = await db.services.toArray();
  const conflictIds = computeConflictServiceIds(allServices);
  let changed = false;

  for (const s of allServices) {
    if (s.id === undefined) continue;
    const shouldHaveConflict = conflictIds.has(s.id);
    if (Boolean(s.has_conflict) !== shouldHaveConflict) {
      await db.services.update(s.id, { has_conflict: shouldHaveConflict });
      changed = true;
    }
  }

  return changed;
};
