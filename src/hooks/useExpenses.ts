import toast from 'react-hot-toast';
import { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/db';
import { Expense } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const allExpenses = await db.expenses.reverse().toArray();
      setExpenses(allExpenses);
    } catch (error) {
      console.error('Erro ao buscar despesas:', error);
      toast.error('Erro ao carregar despesas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
    return subscribeToDbUpdates(fetchExpenses);
  }, [fetchExpenses]);

  const addExpense = async (expense: Omit<Expense, 'id'>) => {
    try {
      const id = await db.expenses.add(expense as Expense);
      await logActivity('Nova Despesa', 'financeiro', Number(id), `Lançou despesa "${expense.description}" — R$ ${Number(expense.amount || 0).toFixed(2)} (${expense.status})`);
      triggerDbUpdate();
      toast.success("Despesa adicionada!");
    } catch (error) {
      console.error('Erro ao adicionar despesa:', error);
      toast.error("Erro ao adicionar despesa.");
      throw error;
    }
  };

  const updateExpense = async (id: number, updates: Partial<Expense>) => {
    try {
      const old = await db.expenses.get(id);
      await db.expenses.update(id, updates);
      await logActivity('Atualização de Despesa', 'financeiro', id, `Atualizou despesa "${updates.description || old?.description || `#${id}`}" (${updates.status || old?.status || ''})`);
      triggerDbUpdate();
      toast.success("Despesa atualizada!");
    } catch (error) {
      console.error('Erro ao atualizar despesa:', error);
      toast.error("Erro ao atualizar despesa.");
      throw error;
    }
  };

  const deleteExpense = async (id: number) => {
    try {
      const old = await db.expenses.get(id);
      await db.expenses.delete(id);
      await logActivity('Exclusão de Despesa', 'financeiro', id, `Excluiu despesa "${old?.description || `#${id}`}" — R$ ${Number(old?.amount || 0).toFixed(2)}`);
      triggerDbUpdate();
      toast.success("Despesa excluída!");
    } catch (error) {
      console.error('Erro ao excluir despesa:', error);
      toast.error("Erro ao excluir despesa.");
      throw error;
    }
  };

  return {
    expenses,
    loading,
    addExpense,
    updateExpense,
    deleteExpense,
    refreshExpenses: fetchExpenses
  };
}
