import { db } from '../lib/db';
import { ServiceItem } from '../types';
import { isTapeteItem } from './itemRules';

export interface DeliveryRouteSyncResult {
  updatedRoutes: number;
  removedRoutes: number;
}

/**
 * Remove APENAS o tapete movimentado de qualquer rota de entrega ativa (`is_delivery: true`)
 * na Agenda. Se o cliente tiver outros tapetes na mesma rota, eles permanecem intactos;
 * se a rota ficar sem tapetes, ela é excluída da Agenda.
 */
export async function removeRugFromScheduledDeliveryRoutes(
  originalServiceId: number,
  clientId: number,
  movedItem: ServiceItem
): Promise<DeliveryRouteSyncResult> {
  const allServices = await db.services.toArray();
  let updatedRoutes = 0;
  let removedRoutes = 0;

  const activeDeliveryRoutes = allServices.filter((s) => {
    if (!s.is_delivery || !s.id) return false;
    if (s.status === 'concluido' || s.status === 'cancelado') return false;

    if (s.original_service_id !== undefined && s.original_service_id !== null) {
      return Number(s.original_service_id) === Number(originalServiceId);
    }
    // Fallback para rotas antigas criadas sem original_service_id
    return Number(s.client_id) === Number(clientId);
  });

  for (const route of activeDeliveryRoutes) {
    const items = Array.isArray(route.items) ? route.items : [];
    let matchIdx = -1;

    if (movedItem.id) {
      matchIdx = items.findIndex((i) => i.id && i.id === movedItem.id);
    }
    if (matchIdx === -1) {
      matchIdx = items.findIndex(
        (i) => isTapeteItem(i) && i.description === movedItem.description
      );
    }

    if (matchIdx === -1) continue;

    const remainingItems = items.filter((_, idx) => idx !== matchIdx);

    if (remainingItems.length === 0) {
      await db.services.delete(route.id!);
      removedRoutes++;
    } else {
      const routeUpdates: Record<string, any> = {
        items: remainingItems,
      };
      if (Array.isArray(route.delivered_items) && movedItem.id) {
        routeUpdates.delivered_items = route.delivered_items.filter(
          (id) => id !== movedItem.id
        );
      }
      await db.services.update(route.id!, routeUpdates);
      updatedRoutes++;
    }
  }

  return { updatedRoutes, removedRoutes };
}
