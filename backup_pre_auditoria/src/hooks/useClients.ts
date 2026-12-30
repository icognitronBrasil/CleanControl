import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Client } from '../types';
import { capitalizeName } from '../utils/stringUtils';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    try {
      // Usando Dexie reverse e toArray para melhor performance do que JavaScript sort
      const allClients = await db.clients.reverse().toArray();
      setClients(allClients);
    } catch (error) {
      console.error("Erro ao buscar clientes:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
    return subscribeToDbUpdates(fetchClients);
  }, []);

  const addClient = async (client: Omit<Client, 'id' | 'created_at' | 'archived'>) => {
    try {
      const newClient: Client = {
        ...client,
        name: capitalizeName(client.name),
        created_at: new Date(),
        archived: false,
      };
      const id = await db.clients.add(newClient);
      
      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
      await db.activityLog.add({
        timestamp: new Date(),
        action: 'Cadastro de Cliente',
        entity_type: 'cliente',
        entity_id: id as number,
        details: `${operatorName};;Cadastrou o cliente "${newClient.name}"`
      });

      triggerDbUpdate();
      toast.success("Cliente cadastrado com sucesso!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar cliente:", error);
      toast.error("Erro ao adicionar cliente.");
      throw error;
    }
  };

  const updateClient = async (id: number, data: Partial<Client>) => {
    try {
      const oldClient = await db.clients.get(id);
      const updatedData = { ...data };
      if (updatedData.name) {
        updatedData.name = capitalizeName(updatedData.name);
      }
      await db.clients.update(id, updatedData);

      if (oldClient) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        const changes: string[] = [];
        
        const checkField = (field: keyof Client, label: string) => {
          if (data[field] !== undefined && data[field] !== oldClient[field]) {
            changes.push(`Alterou ${label} de "${oldClient[field] || 'vazio'}" para "${data[field] || 'vazio'}"`);
          }
        };

        checkField('name', 'nome');
        checkField('phone', 'telefone');
        checkField('address', 'endereço');
        checkField('bairro', 'bairro');
        checkField('cidade', 'cidade');
        checkField('cep', 'CEP');
        checkField('cpf_cnpj', 'CPF/CNPJ');
        checkField('email', 'email');
        checkField('preferences', 'preferências');
        checkField('access_notes', 'notas de acesso');

        if (changes.length > 0) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Atualização de Cadastro',
            entity_type: 'cliente',
            entity_id: id,
            details: `${operatorName};;${changes.join(', ')}`
          });
        }
      }
      triggerDbUpdate();
      toast.success("Cliente atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar cliente:", error);
      toast.error("Erro ao atualizar cliente.");
      throw error;
    }
  };

  const deleteClient = async (id: number) => {
    try {
      const oldClient = await db.clients.get(id);
      await db.clients.update(id, { archived: true });

      if (oldClient) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        await db.activityLog.add({
          timestamp: new Date(),
          action: 'Exclusão/Arquivamento de Cliente',
          entity_type: 'cliente',
          entity_id: id,
          details: `${operatorName};;Arquivou o cliente "${oldClient.name}"`
        });
      }
      triggerDbUpdate();
      toast.success("Cliente arquivado com sucesso!");
    } catch (error) {
      console.error("Erro ao arquivar cliente:", error);
      toast.error("Erro ao arquivar cliente.");
      throw error;
    }
  };

  const deduplicateClients = async () => {
    try {
      const allClients = await db.clients.toArray();
      const keptClients: Client[] = [];
      const duplicatesToRemove: { dupId: number; keptId: number; dupName: string }[] = [];
      
      const normalizeName = (name: string) => (name || '').toLowerCase().trim().replace(/\s+/g, ' ');
      const normalizePhone = (phone: string) => {
        const clean = (phone || '').replace(/\D/g, '');
        return clean.length >= 8 ? clean : '';
      };

      const sortedClients = [...allClients].sort((a, b) => (a.id || 0) - (b.id || 0));

      for (const client of sortedClients) {
        if (!client.id) continue;
        const cName = normalizeName(client.name);
        const cPhone = normalizePhone(client.phone);
        
        const match = keptClients.find(k => {
          const kName = normalizeName(k.name);
          const kPhone = normalizePhone(k.phone);
          const nameMatches = cName !== '' && cName === kName;
          const phoneMatches = cPhone !== '' && cPhone === kPhone;
          return nameMatches || phoneMatches;
        });
        
        if (match && match.id) {
          duplicatesToRemove.push({
            dupId: client.id,
            keptId: match.id,
            dupName: client.name
          });
        } else {
          keptClients.push(client);
        }
      }
      
      if (duplicatesToRemove.length > 0) {
        // Envolve operações complexas em transação Dexie
        await db.transaction('rw', db.clients, db.services, db.activityLog, async () => {
          for (const item of duplicatesToRemove) {
            await db.services.where('client_id').equals(item.dupId).modify({ client_id: item.keptId });
            await db.clients.delete(item.dupId);
          }
          
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Deduplicação',
            entity_type: 'cliente',
            details: `Eliminados ${duplicatesToRemove.length} cadastros duplicados de clientes.`
          });
        });
        
        triggerDbUpdate();
        toast.success(`${duplicatesToRemove.length} duplicatas removidas!`);
      } else {
        toast.success("Nenhuma duplicata encontrada.");
      }
      return duplicatesToRemove;
    } catch (error) {
      console.error("Erro na deduplicação:", error);
      toast.error("Erro ao deduplicar clientes.");
      throw error;
    }
  };

  return { clients, loading, addClient, updateClient, deleteClient, deduplicateClients, refresh: fetchClients };
}
