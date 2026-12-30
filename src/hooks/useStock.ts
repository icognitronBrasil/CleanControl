import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { StockItem, StockMovement, Expense } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';

export interface MovementLine {
  stock_id: number;
  quantity: number;
  unit_cost?: number;
}

export interface RequisitionInput {
  team_member_id: number;
  team_member_name: string;
  destination: 'externo' | 'tapetes';
  lines: MovementLine[];
  notes?: string;
  date?: Date;
  batch_id?: string;
}

export interface PurchaseInput {
  supplier_id: number;
  supplier_name: string;
  lines: MovementLine[];
  paid: boolean;
  due_date?: Date;
  notes?: string;
  date?: Date;
}

const newBatchId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function useStock() {
  const [stock, setStock] = useState<StockItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStock = async () => {
    try {
      const allStock = await db.stock.toArray();
      setStock(allStock.sort((a, b) => a.name.localeCompare(b.name)));
      const allMov = await db.stockMovements.toArray();
      setMovements(allMov.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    } catch (error) {
      toast.error("Erro ao buscar estoque:");
      console.error("Erro ao buscar estoque:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
    return subscribeToDbUpdates(fetchStock);
  }, []);

  const addStockItem = async (
    item: Omit<StockItem, 'id' | 'last_restocked'>,
    options?: {
      generateInitialExpense?: boolean;
      supplier_id?: number;
      supplier_name?: string;
      paid?: boolean;
    }
  ) => {
    try {
      const newItem: StockItem = {
        ...item,
        last_restocked: new Date(),
      };
      
      let id: number = 0;
      const totalCost = Number(item.quantity || 0) * Number(item.price_per_unit || 0);
      const date = new Date();

      let loggedExpenseId = 0;
      let loggedNames: string[] = [];
      await db.transaction('rw', db.stock, db.stockMovements, db.expenses, async () => {
        id = (await db.stock.add(newItem)) as number;

        if (item.quantity > 0) {
          let expense_id: number | undefined;

          if (options?.generateInitialExpense && totalCost > 0) {
            const expense: Expense = {
              description: `Estoque Inicial - ${item.name}: ${item.quantity} ${item.unit}`,
              amount: +totalCost.toFixed(2),
              date,
              category: 'Produtos',
              status: options.paid !== false ? 'pago' : 'pendente',
              due_date: date,
              expense_type: options.supplier_id ? 'supplier' : 'other',
              recipient_id: options.supplier_id,
            };
            expense_id = (await db.expenses.add(expense)) as number;
          }

          const batch_id = newBatchId();
          await db.stockMovements.add({
            stock_id: id,
            stock_name: item.name,
            unit: item.unit,
            type: 'entrada',
            quantity: item.quantity,
            unit_cost: item.price_per_unit,
            date,
            supplier_id: options?.supplier_id,
            supplier_name: options?.supplier_name || 'Estoque Inicial / Aquisição',
            expense_id,
            batch_id,
            notes: 'Cadastro inicial de produto com saldo em estoque',
          });
        }
      });

      triggerDbUpdate();
      toast.success(
        options?.generateInitialExpense && totalCost > 0 
          ? "Item adicionado e despesa inicial lançada no Financeiro!" 
          : "Item adicionado ao estoque!"
      );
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
      toast.error("Erro ao atualizar estoque:");
      console.error("Erro ao atualizar estoque:", error);
      toast.error("Erro ao atualizar estoque.");
      throw error;
    }
  };

  const deleteStockItem = async (id: number) => {
    try {
      const movCount = await db.stockMovements.where('stock_id').equals(id).count();
      if (movCount > 0) {
        toast.error(`Este produto possui ${movCount} movimentação(ões) no histórico e não pode ser excluído.`);
        return;
      }
      await db.stock.delete(id);
      triggerDbUpdate();
      toast.success("Item excluído!");
    } catch (error) {
      console.error("Erro ao excluir item:", error);
      toast.error("Erro ao excluir item.");
      throw error;
    }
  };

  /** Saída de insumos solicitada por um prestador (fica com ele ou na área de limpeza). */
  const registerRequisition = async (input: RequisitionInput): Promise<StockMovement[]> => {
    const batch_id = input.batch_id || newBatchId();
    const date = input.date || new Date();
    const created: StockMovement[] = [];
    try {
      await db.transaction('rw', db.stock, db.stockMovements, async () => {
        for (const line of input.lines) {
          const item = await db.stock.get(line.stock_id);
          if (!item) throw new Error('Item não encontrado.');
          if (line.quantity <= 0) throw new Error(`Quantidade inválida para ${item.name}.`);
          if (line.quantity > item.quantity) {
            throw new Error(`Saldo insuficiente de ${item.name} (disponível: ${item.quantity} ${item.unit}).`);
          }
          await db.stock.update(item.id!, { quantity: +(item.quantity - line.quantity).toFixed(3) });
          const mov: StockMovement = {
            stock_id: item.id!,
            stock_name: item.name,
            unit: item.unit,
            type: 'saida',
            quantity: line.quantity,
            unit_cost: item.price_per_unit,
            date,
            team_member_id: input.team_member_id,
            team_member_name: input.team_member_name,
            destination: input.destination,
            batch_id,
            notes: input.notes,
          };
          mov.id = await db.stockMovements.add(mov) as number;
          created.push(mov);
        }
      });
      triggerDbUpdate();
      toast.success('Requisição registrada e estoque baixado!');
      return created;
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao registrar requisição.');
      throw error;
    }
  };

  /** Entrada de compra: soma ao saldo e gera despesa ao fornecedor (paga ou a pagar). */
  const registerPurchase = async (input: PurchaseInput) => {
    const batch_id = newBatchId();
    const date = input.date || new Date();
    try {
      let loggedExpenseId = 0;
      let loggedNames: string[] = [];
      await db.transaction('rw', db.stock, db.stockMovements, db.expenses, async () => {
        let total = 0;
        const names: string[] = [];
        const items: { item: StockItem; line: MovementLine }[] = [];
        for (const line of input.lines) {
          const item = await db.stock.get(line.stock_id);
          if (!item) throw new Error('Item não encontrado.');
          if (line.quantity <= 0) throw new Error(`Quantidade inválida para ${item.name}.`);
          const cost = line.unit_cost ?? item.price_per_unit;
          if (cost < 0) throw new Error(`Custo unitário não pode ser negativo para ${item.name}.`);
          total += cost * line.quantity;
          names.push(`${item.name} (${line.quantity} ${item.unit})`);
          items.push({ item, line: { ...line, unit_cost: cost } });
        }

        let expense_id: number | undefined = undefined;
        if (total > 0) {
          const expense: Expense = {
            description: `Compra de insumos - ${input.supplier_name}: ${names.join(', ')}`,
            amount: +total.toFixed(2),
            date,
            category: 'Produtos',
            status: input.paid ? 'pago' : 'pendente',
            due_date: input.paid ? date : input.due_date,
            expense_type: 'supplier',
            recipient_id: input.supplier_id,
          };
          expense_id = await db.expenses.add(expense) as number;
        }

        for (const { item, line } of items) {
          const freshItem = (await db.stock.get(item.id!)) || item;
          const prevQty = Math.max(0, Number(freshItem.quantity) || 0);
          const prevCost = Math.max(0, Number(freshItem.price_per_unit) || 0);
          const nextQty = +(prevQty + line.quantity).toFixed(3);
          const weightedAvgCost =
            nextQty > 0
              ? +(((prevQty * prevCost) + (line.quantity * line.unit_cost!)) / nextQty).toFixed(2)
              : line.unit_cost!;
          await db.stock.update(item.id!, {
            quantity: nextQty,
            price_per_unit: weightedAvgCost,
            last_restocked: date,
          });
          await db.stockMovements.add({
            stock_id: item.id!,
            stock_name: item.name,
            unit: item.unit,
            type: 'entrada',
            quantity: line.quantity,
            unit_cost: line.unit_cost!,
            date,
            supplier_id: input.supplier_id,
            supplier_name: input.supplier_name,
            expense_id,
            batch_id,
            notes: input.notes,
          });
        }
        loggedExpenseId = expense_id || 0;
        loggedNames = names;
      });
      await logActivity('Entrada de Estoque (Compra)', 'estoque', loggedExpenseId, `Compra de ${input.supplier_name}: ${loggedNames.join(', ')}`);
      triggerDbUpdate();
      toast.success(input.paid ? 'Entrada registrada e despesa lançada como PAGA!' : 'Entrada registrada e despesa lançada A PAGAR!');
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao registrar entrada.');
      throw error;
    }
  };

  return {
    stock, movements, loading,
    addStockItem, updateStockItem, deleteStockItem,
    registerRequisition, registerPurchase,
    refresh: fetchStock,
  };
}
