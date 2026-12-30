import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Lead } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';

export function useLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = async () => {
    try {
      const allLeads = await db.leads.reverse().toArray();
      setLeads(allLeads);
    } catch (error) {
      toast.error("Erro ao buscar leads:");
      console.error("Erro ao buscar leads:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    return subscribeToDbUpdates(fetchLeads);
  }, []);

  const addLead = async (data: Omit<Lead, 'id' | 'created_at'>) => {
    try {
      const id = await db.leads.add({ ...data, created_at: new Date() });
      await logActivity('Novo Lead', 'crm', Number(id), `Cadastrou lead "${data.name}" (${data.phone || 'sem telefone'})`);
      triggerDbUpdate();
      toast.success("Lead cadastrado com sucesso!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar lead:", error);
      toast.error("Erro ao adicionar lead.");
      throw error;
    }
  };

  const updateLead = async (id: number, data: Partial<Lead>) => {
    try {
      const oldLead = await db.leads.get(id);
      await db.leads.update(id, { ...data, updated_at: new Date() });
      const statusChange = data.status && oldLead?.status !== data.status ? ` | Status: ${oldLead?.status} → ${data.status}` : '';
      await logActivity('Atualização de Lead', 'crm', id, `Atualizou lead "${data.name || oldLead?.name || `#${id}`}"${statusChange}`);
      triggerDbUpdate();
      toast.success("Lead atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar lead:", error);
      toast.error("Erro ao atualizar lead.");
      throw error;
    }
  };

  const deleteLead = async (id: number) => {
    try {
      const oldLead = await db.leads.get(id);
      await db.transaction('rw', db.leads, db.clients, async () => {
        const linkedClients = await db.clients.filter(c => c.imported_lead_id === id).toArray();
        for (const c of linkedClients) {
          if (c.id) await db.clients.update(c.id, { imported_lead_id: undefined });
        }
        await db.leads.delete(id);
      });
      await logActivity('Exclusão de Lead', 'crm', id, `Removeu lead "${oldLead?.name || `#${id}`}"`);
      triggerDbUpdate();
      toast.success("Lead removido com sucesso!");
    } catch (error) {
      console.error("Erro ao remover lead:", error);
      toast.error("Erro ao remover lead.");
      throw error;
    }
  };

  return { leads, loading, addLead, updateLead, deleteLead, refresh: fetchLeads };
}
