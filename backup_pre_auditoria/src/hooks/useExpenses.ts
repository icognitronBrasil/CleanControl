import { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/db';
import { Expense } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const allExpenses = await db.expenses.reverse().toArray();
      setExpenses(allExpenses);
    } catch (error) {
      console.error('Failed to fetch expenses:', error);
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
      await db.expenses.add(expense as Expense);
      triggerDbUpdate();
      toast.success("Despesa adicionada!");
    } catch (error) {
      console.error('Failed to add expense:', error);
      toast.error("Erro ao adicionar despesa.");
      throw error;
    }
  };

  const updateExpense = async (id: number, updates: Partial<Expense>) => {
    try {
      await db.expenses.update(id, updates);
      triggerDbUpdate();
      toast.success("Despesa atualizada!");
    } catch (error) {
      console.error('Failed to update expense:', error);
      toast.error("Erro ao atualizar despesa.");
      throw error;
    }
  };

  const deleteExpense = async (id: number) => {
    try {
      await db.expenses.delete(id);
      triggerDbUpdate();
      toast.success("Despesa excluída!");
    } catch (error) {
      console.error('Failed to delete expense:', error);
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
