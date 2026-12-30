import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { StockItem } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useStock() {
  const [stock, setStock] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStock = async () => {
    try {
      const allStock = await db.stock.toArray();
      setStock(allStock.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
      console.error("Erro ao buscar estoque:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
    return subscribeToDbUpdates(fetchStock);
  }, []);

  const addStockItem = async (item: Omit<StockItem, 'id' | 'last_restocked'>) => {
    try {
      const newItem: StockItem = {
        ...item,
        last_restocked: new Date(),
      };
      const id = await db.stock.add(newItem);
      triggerDbUpdate();
      toast.success("Item adicionado ao estoque!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar item:", error);
      toast.error("Erro ao adicionar item.");
      throw error;
    }
  };

  const updateStockItem = async (id: number, data: Partial<StockItem>) => {
    try {
      await db.stock.update(id, data);
      triggerDbUpdate();
      toast.success("Estoque atualizado!");
    } catch (error) {
      console.error("Erro ao atualizar estoque:", error);
      toast.error("Erro ao atualizar estoque.");
      throw error;
    }
  };

  const deleteStockItem = async (id: number) => {
    try {
      await db.stock.delete(id);
      triggerDbUpdate();
      toast.success("Item excluído!");
    } catch (error) {
      console.error("Erro ao excluir item:", error);
      toast.error("Erro ao excluir item.");
      throw error;
    }
  };

  return { stock, loading, addStockItem, updateStockItem, deleteStockItem, refresh: fetchStock };
}
