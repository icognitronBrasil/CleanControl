import { db } from '../lib/db';

export type ActivityEntityType =
  | 'cliente'
  | 'service'
  | 'tapetes'
  | 'financeiro'
  | 'estoque'
  | 'equipe'
  | 'crm'
  | 'frota'
  | 'equipamento'
  | 'fornecedor'
  | 'configuracao'
  | 'Sistema';

export async function logActivity(
  action: string,
  entityType: ActivityEntityType,
  entityId: number,
  details: string,
  operatorOverride?: string
): Promise<void> {
  try {
    const operatorName =
      operatorOverride ||
      (typeof localStorage !== 'undefined'
        ? localStorage.getItem('cleancontrol_operator_name')
        : null) ||
      'Atendente Principal';
    const safeDetails = String(details || '');
    await db.activityLog.add({
      timestamp: new Date(),
      action,
      entity_type: entityType,
      entity_id: Number(entityId) || 0,
      operator: operatorName,
      details: safeDetails,
    });
  } catch (err) {
    console.error('[Audit] Falha ao registrar log de atividade:', err);
  }
}
