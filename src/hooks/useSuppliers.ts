import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Supplier } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSuppliers = async () => {
    try {
      const allSuppliers = await db.suppliers.reverse().toArray();
      setSuppliers(allSuppliers);
    } catch (error) {
      toast.error("Erro ao buscar fornecedores:");
      console.error("Erro ao buscar fornecedores:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
    return subscribeToDbUpdates(fetchSuppliers);
  }, []);

  const addSupplier = async (data: Omit<Supplier, 'id'>) => {
    try {
      const id = await db.suppliers.add(data);
      await logActivity('Novo Fornecedor', 'fornecedor', Number(id), `Cadastrou fornecedor "${data.name}" (${data.category})`);
      triggerDbUpdate();
      toast.success("Fornecedor cadastrado com sucesso!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar fornecedor:", error);
      toast.error("Erro ao adicionar fornecedor.");
      throw error;
    }
  };

  const updateSupplier = async (id: number, data: Partial<Supplier>) => {
    try {
      const old = await db.suppliers.get(id);
      await db.suppliers.update(id, data);
      await logActivity('Atualização de Fornecedor', 'fornecedor', id, `Atualizou fornecedor "${data.name || old?.name || `#${id}`}"`);
      triggerDbUpdate();
      toast.success("Fornecedor atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar fornecedor:", error);
      toast.error("Erro ao atualizar fornecedor.");
      throw error;
    }
  };

  const deleteSupplier = async (id: number) => {
    try {
      const old = await db.suppliers.get(id);
      const linkedMovements = await db.stockMovements.where('supplier_id').equals(id).count();
      const linkedExpenses = await db.expenses.filter(e => e.expense_type === 'supplier' && e.recipient_id === id).count();
      if (linkedMovements > 0 || linkedExpenses > 0) {
        await db.suppliers.update(id, { archived: true });
        await logActivity('Arquivamento de Fornecedor', 'fornecedor', id, `Arquivou fornecedor "${old?.name || `#${id}`}" (${linkedMovements} compra(s) e ${linkedExpenses} despesa(s) vinculadas)`);
        triggerDbUpdate();
        toast.success("Fornecedor arquivado (possui compras/despesas vinculadas).");
        return;
      }
      await db.suppliers.delete(id);
      await logActivity('Exclusão de Fornecedor', 'fornecedor', id, `Removeu fornecedor "${old?.name || `#${id}`}"`);
      triggerDbUpdate();
      toast.success("Fornecedor removido com sucesso!");
    } catch (error) {
      console.error("Erro ao remover fornecedor:", error);
      toast.error("Erro ao remover fornecedor.");
      throw error;
    }
  };

  return { suppliers, loading, addSupplier, updateSupplier, deleteSupplier, refresh: fetchSuppliers };
}
