import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Lead } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = async () => {
    try {
      const allLeads = await db.leads.reverse().toArray();
      setLeads(allLeads);
    } catch (error) {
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
      await db.leads.update(id, { ...data, updated_at: new Date() });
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
      await db.leads.delete(id);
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
