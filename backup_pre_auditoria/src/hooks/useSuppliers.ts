import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Supplier } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSuppliers = async () => {
    try {
      const allSuppliers = await db.suppliers.reverse().toArray();
      setSuppliers(allSuppliers);
    } catch (error) {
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
      await db.suppliers.update(id, data);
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
      await db.suppliers.delete(id);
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
