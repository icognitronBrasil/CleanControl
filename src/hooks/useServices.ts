import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Service } from '../types';
import { formatCurrency } from '../utils/formatters';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { computeConflictServiceIds, recalculateAllServiceConflicts } from '../utils/scheduleConflicts';

export function useServices() {
 const [services, setServices] = useState<Service[]>([]);
 const [loading, setLoading] = useState(true);

  const fetchServices = async () => {
    try {
      // Use Dexie reverse to avoid JS in-memory sort
      const allServices = await db.services.reverse().toArray();
      const conflictIds = computeConflictServiceIds(allServices);
      const staleUpdates: { id: number; has_conflict: boolean }[] = [];
      const syncedServices = allServices.map(s => {
        if (s.id === undefined) return s;
        const shouldHaveConflict = conflictIds.has(s.id);
        if (Boolean(s.has_conflict) !== shouldHaveConflict) {
          staleUpdates.push({ id: s.id, has_conflict: shouldHaveConflict });
          return { ...s, has_conflict: shouldHaveConflict };
        }
        return s;
      });
      setServices(syncedServices);
      if (staleUpdates.length > 0) {
        Promise.all(
          staleUpdates.map(item => db.services.update(item.id, { has_conflict: item.has_conflict }))
        ).catch(err => console.error('Erro ao sincronizar conflitos de agenda:', err));
      }
    } catch (error) {
      toast.error("Erro ao buscar serviços:");
      console.error("Erro ao buscar serviços:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
    return subscribeToDbUpdates(fetchServices);
  }, []);

  const addService = async (service: Omit<Service, 'id' | 'created_at'>) => {
    try {
      const newService: Service = {
        ...service,
        created_at: new Date(),
      };
      const id = await db.services.add(newService);
      await recalculateAllServiceConflicts();
      triggerDbUpdate();

      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
      const isBudget = service.status === 'orcamento';
      const actionText = isBudget ? 'Criação de Orçamento' : 'Criação de Agendamento';
      const priceText = `com valor de R$ ${formatCurrency(service.total_price)}`;
      
      await db.activityLog.add({
        timestamp: new Date(),
        action: actionText,
        entity_type: 'service',
        entity_id: id as number,
        details: `${operatorName};;Criado como ${isBudget ? 'Orçamento' : 'Serviço Agendado'} ${priceText}`
      });

      toast.success(isBudget ? 'Orçamento criado!' : 'Serviço agendado!', { id: isBudget ? 'toast-budget-created' : 'toast-service-created' });
      return id;
    } catch (error) {
      toast.error("Erro ao adicionar serviço:");
      console.error("Erro ao adicionar serviço:", error);
      toast.error("Erro ao adicionar serviço.");
      throw error;
    }
  };

  const updateService = async (id: number, data: Partial<Service>) => {
    try {
      const oldService = await db.services.get(id);
      await db.services.update(id, data);
      await recalculateAllServiceConflicts();
      triggerDbUpdate();

      if (oldService) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        const changes: string[] = [];

        if (data.status && data.status !== oldService.status) {
          const statusMap: Record<string, string> = {
            orcamento: 'Orçamento',
            agendado: 'Agendado',
            concluido: 'Concluído',
            cancelado: 'Cancelado',
            retrabalho: 'Retrabalho'
          };
          const oldStatusStr = statusMap[oldService.status] || oldService.status;
          const newStatusStr = statusMap[data.status] || data.status;
          changes.push(`Alterou status de "${oldStatusStr}" para "${newStatusStr}"`);
        }

        if (data.team_member_id !== undefined && data.team_member_id !== oldService.team_member_id) {
          if (data.team_member_id) {
            const teamMember = await db.team.get(data.team_member_id);
            changes.push(`Equipe alterada para "${teamMember ? teamMember.name : 'Membro ID ' + data.team_member_id}"`);
          } else {
            changes.push(`Equipe desvinculada do serviço`);
          }
        }

        if (data.total_price !== undefined && data.total_price !== oldService.total_price) {
          changes.push(`Alterou o valor de R$ ${formatCurrency(oldService.total_price)} para R$ ${formatCurrency(data.total_price)}`);
        }

        if (data.scheduled_at && new Date(data.scheduled_at).getTime() !== new Date(oldService.scheduled_at).getTime()) {
          const oldDate = new Date(oldService.scheduled_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
          const newDate = new Date(data.scheduled_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
          changes.push(`Reagendou o serviço de ${oldDate} para ${newDate}`);
        }

        if (data.cancel_reason && data.cancel_reason !== oldService.cancel_reason) {
          changes.push(`Cancelamento justificado: "${data.cancel_reason}"`);
        }

        if (data.rework_reason && data.rework_reason !== oldService.rework_reason) {
          changes.push(`Retrabalho solicitado: "${data.rework_reason}"`);
        }

        if (data.technician_notes && data.technician_notes !== oldService.technician_notes) {
          changes.push(`Notas técnicas atualizadas: "${data.technician_notes}"`);
        }

        if (data.internal_notes && data.internal_notes !== oldService.internal_notes) {
          changes.push(`Notas internas atualizadas: "${data.internal_notes}"`);
        }

        if (data.payment_method && data.payment_method !== oldService.payment_method) {
          changes.push(`Método de pagamento definido como "${data.payment_method}"`);
        }

        if (data.payment_date && data.payment_date !== oldService.payment_date) {
          const pDate = new Date(data.payment_date).toLocaleString('pt-BR', { dateStyle: 'short' });
          changes.push(`Data de pagamento definida para ${pDate}`);
        }

        if (data.items && oldService.items) {
          const oldIds = oldService.items.map(i => i.id);
          const newIds = data.items.map(i => i.id);
          
          const added = data.items.filter(i => !oldIds.includes(i.id));
          const removed = oldService.items.filter(i => !newIds.includes(i.id));
          
          added.forEach(item => changes.push(`Adicionou item "${item.description}"`));
          removed.forEach(item => changes.push(`Removeu item "${item.description}"`));
          
          data.items.filter(i => oldIds.includes(i.id)).forEach(newItem => {
            const oldItem = oldService.items.find(i => i.id === newItem.id);
            if (oldItem && JSON.stringify(oldItem) !== JSON.stringify(newItem)) {
              changes.push(`Alterou especificações do item "${newItem.description}"`);
            }
          });
        }

        if (changes.length > 0) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Atualização de Serviço',
            entity_type: 'service',
            entity_id: id,
            details: `${operatorName};;${changes.join(', ')}`
          });
        }
      }
      toast.success("Serviço atualizado!", { id: 'toast-service-updated' });
    } catch (error) {
      toast.error("Erro ao atualizar serviço:");
      console.error("Erro ao atualizar serviço:", error);
      toast.error("Erro ao atualizar serviço.");
      throw error;
    }
  };

  const deleteService = async (id: number) => {
    try {
      const oldService = await db.services.get(id);
      await db.transaction('rw', db.services, db.payments, db.activityLog, async () => {
        await db.payments.where('service_id').equals(id).delete();
        await db.services.delete(id);
        
        if (oldService) {
          const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Exclusão de Serviço',
            entity_type: 'service',
            entity_id: id,
            details: `${operatorName};;Excluiu permanentemente o serviço/orçamento do cliente ID ${oldService.client_id}`
          });
        }
      });
      
      await recalculateAllServiceConflicts();
      triggerDbUpdate();
      toast.success("Serviço excluído!");
    } catch (error) {
      toast.error("Erro ao deletar serviço:");
      console.error("Erro ao deletar serviço:", error);
      toast.error("Erro ao deletar serviço.");
      throw error;
    }
  };

 return { services, loading, addService, updateService, deleteService, refresh: fetchServices };
}
