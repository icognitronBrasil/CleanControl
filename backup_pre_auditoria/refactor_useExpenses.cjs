const fs = require('fs');
const file = 'src/hooks/useExpenses.ts';
let content = fs.readFileSync(file, 'utf8');

const addExpenseOriginal = `  const addExpense = async (expense: Omit<Expense, 'id'>) => {
    try {
      await db.expenses.add(expense as Expense);
      await fetchExpenses();
    } catch (error) {
      console.error('Failed to add expense:', error);
      throw error;
    }
  };`;

const addExpenseNew = `  const addExpense = async (expense: Omit<Expense, 'id'>) => {
    try {
      const id = await db.expenses.add(expense as Expense);
      await fetchExpenses();

      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
      await db.activityLog.add({
        timestamp: new Date(),
        action: 'Lançamento de Despesa',
        entity_type: 'financeiro',
        entity_id: id as number,
        details: \`\${operatorName};;Cadastrou despesa "\${expense.description}" no valor de R$ \${expense.amount.toLocaleString('pt-BR', {minimumFractionDigits: 2})}\`
      });
    } catch (error) {
      console.error('Failed to add expense:', error);
      throw error;
    }
  };`;

const updateExpenseOriginal = `  const updateExpense = async (id: number, updates: Partial<Expense>) => {
    try {
      await db.expenses.update(id, updates);
      await fetchExpenses();
    } catch (error) {
      console.error('Failed to update expense:', error);
      throw error;
    }
  };`;

const updateExpenseNew = `  const updateExpense = async (id: number, updates: Partial<Expense>) => {
    try {
      const oldExpense = await db.expenses.get(id);
      await db.expenses.update(id, updates);
      await fetchExpenses();

      if (oldExpense) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        const changes: string[] = [];

        if (updates.status && updates.status !== oldExpense.status) {
          changes.push(\`Alterou status para "\${updates.status === 'paid' ? 'Pago' : 'Pendente'}"\`);
        }
        if (updates.amount && updates.amount !== oldExpense.amount) {
          changes.push(\`Alterou valor de R$ \${oldExpense.amount} para R$ \${updates.amount}\`);
        }

        if (changes.length > 0) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Atualização de Despesa',
            entity_type: 'financeiro',
            entity_id: id,
            details: \`\${operatorName};;\${changes.join(', ')}\`
          });
        }
      }
    } catch (error) {
      console.error('Failed to update expense:', error);
      throw error;
    }
  };`;

const deleteExpenseOriginal = `  const deleteExpense = async (id: number) => {
    try {
      await db.expenses.delete(id);
      await fetchExpenses();
    } catch (error) {
      console.error('Failed to delete expense:', error);
      throw error;
    }
  };`;

const deleteExpenseNew = `  const deleteExpense = async (id: number) => {
    try {
      const oldExpense = await db.expenses.get(id);
      await db.expenses.delete(id);
      await fetchExpenses();

      if (oldExpense) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        await db.activityLog.add({
          timestamp: new Date(),
          action: 'Exclusão de Despesa',
          entity_type: 'financeiro',
          entity_id: id,
          details: \`\${operatorName};;Excluiu a despesa "\${oldExpense.description}" no valor de R$ \${oldExpense.amount}\`
        });
      }
    } catch (error) {
      console.error('Failed to delete expense:', error);
      throw error;
    }
  };`;

content = content.replace(addExpenseOriginal, addExpenseNew);
content = content.replace(updateExpenseOriginal, updateExpenseNew);
content = content.replace(deleteExpenseOriginal, deleteExpenseNew);

fs.writeFileSync(file, content);
console.log('useExpenses refactored successfully.');
