import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Client } from '../types';
import { capitalizeName } from '../utils/stringUtils';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    try {
      // Usando Dexie reverse e toArray para melhor performance do que JavaScript sort
      const allClients = await db.clients.reverse().toArray();
      setClients(allClients);
    } catch (error) {
      toast.error("Erro ao buscar clientes:");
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
        operator: operatorName,
        details: `Cadastrou o cliente "${newClient.name}"`
      });

      triggerDbUpdate();
      toast.success("Cliente cadastrado com sucesso!");
      return id;
    } catch (error) {
      toast.error("Erro ao adicionar cliente:");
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
        checkField('social_handle', '@ / Redes Sociais');
        checkField('address', 'endereço');
        checkField('address_number', 'número');
        checkField('address_complement', 'complemento');
        checkField('bairro', 'bairro');
        checkField('cidade', 'cidade');
        checkField('estado', 'UF/estado');
        checkField('cep', 'CEP');
        checkField('property_type', 'tipo de imóvel');
        checkField('cpf_cnpj', 'CPF/CNPJ');
        checkField('email', 'email');
        checkField('payment_pref', 'pagamento preferido');
        checkField('trust_limit', 'limite de confiança');
        checkField('preferences', 'preferências');
        checkField('access_notes', 'notas de acesso');
        if (data.archived !== undefined && data.archived !== oldClient.archived) {
          changes.push(data.archived ? 'Arquivou o cliente' : 'Reativou o cliente');
        }

        if (changes.length > 0) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Atualização de Cadastro',
            entity_type: 'cliente',
            entity_id: id,
            operator: operatorName,
            details: changes.join(', ')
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
      const linkedServicesCount = await db.services.where('client_id').equals(id).count();
      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';

      if (linkedServicesCount === 0) {
        await db.clients.delete(id);
        if (oldClient) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Exclusão Permanente de Cliente',
            entity_type: 'cliente',
            entity_id: id,
            details: `${operatorName};;Excluiu permanentemente o cliente "${oldClient.name}" (sem histórico de serviços)`
          });
        }
        triggerDbUpdate();
        toast.success("Cliente excluído permanentemente!");
      } else {
        await db.clients.update(id, { archived: true });
        if (oldClient) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Exclusão/Arquivamento de Cliente',
            entity_type: 'cliente',
            entity_id: id,
            details: `${operatorName};;Arquivou o cliente "${oldClient.name}" (possui ${linkedServicesCount} serviço(s) no histórico)`
          });
        }
        triggerDbUpdate();
        toast.success("Cliente arquivado com sucesso (possui histórico de serviços)!");
      }
    } catch (error) {
      console.error("Erro ao arquivar/excluir cliente:", error);
      toast.error("Erro ao arquivar/excluir cliente.");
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
          // Evita fundir homônimos com telefones diferentes
          if (phoneMatches) return true;
          if (nameMatches && (!cPhone || !kPhone)) return true;
          return false;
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
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        // Envolve operações complexas em transação Dexie com merge inteligente + migração de logs
        await db.transaction('rw', db.clients, db.services, db.activityLog, async () => {
          for (const item of duplicatesToRemove) {
            const kept = await db.clients.get(item.keptId);
            const dup = await db.clients.get(item.dupId);
            if (kept && dup) {
              const mergedPatch: Partial<Client> = {};
              const fillIfEmpty = <K extends keyof Client>(field: K) => {
                if (!kept[field] && dup[field]) {
                  mergedPatch[field] = dup[field];
                }
              };
              fillIfEmpty('phone');
              fillIfEmpty('social_handle');
              fillIfEmpty('cpf_cnpj');
              fillIfEmpty('email');
              fillIfEmpty('cep');
              fillIfEmpty('address');
              fillIfEmpty('address_number');
              fillIfEmpty('address_complement');
              fillIfEmpty('bairro');
              fillIfEmpty('cidade');
              fillIfEmpty('estado');
              fillIfEmpty('property_type');
              fillIfEmpty('access_notes');
              fillIfEmpty('preferences');
              fillIfEmpty('payment_pref');
              fillIfEmpty('trust_limit');
              if (Object.keys(mergedPatch).length > 0) {
                await db.clients.update(item.keptId, mergedPatch);
              }
            }
            await db.services.where('client_id').equals(item.dupId).modify({ client_id: item.keptId });
            await db.activityLog
              .filter(l => l.entity_type === 'cliente' && l.entity_id === item.dupId)
              .modify({ entity_id: item.keptId });
            await db.clients.delete(item.dupId);
          }
          
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Deduplicação',
            entity_type: 'cliente',
            operator: operatorName,
            details: `Mesclados e eliminados ${duplicatesToRemove.length} cadastros duplicados de clientes preservando campos e histórico.`
          });
        });
        
        triggerDbUpdate();
        toast.success(`${duplicatesToRemove.length} duplicatas removidas!`);
      } else {
        toast.success("Nenhuma duplicata encontrada.");
      }
      return duplicatesToRemove;
    } catch (error) {
      toast.error("Erro na deduplicação:");
      console.error("Erro na deduplicação:", error);
      toast.error("Erro ao deduplicar clientes.");
      throw error;
    }
  };

  return { clients, loading, addClient, updateClient, deleteClient, deduplicateClients, refresh: fetchClients };
}
