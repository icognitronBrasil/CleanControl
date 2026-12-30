const fs = require('fs');
const file = 'src/hooks/useStock.ts';
let content = fs.readFileSync(file, 'utf8');

const addStockItemOriginal = `  const addStockItem = async (item: Omit<StockItem, 'id' | 'last_restocked'>) => {
  const newItem: StockItem = {
  ...item,
  last_restocked: new Date(),
  };
  const id = await db.stock.add(newItem);
  await fetchStock();
  triggerUpdate();
  return id;
  };`;

const addStockItemNew = `  const addStockItem = async (item: Omit<StockItem, 'id' | 'last_restocked'>) => {
    const newItem: StockItem = {
      ...item,
      last_restocked: new Date(),
    };
    const id = await db.stock.add(newItem);
    await fetchStock();
    triggerUpdate();

    const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
    await db.activityLog.add({
      timestamp: new Date(),
      action: 'Adição ao Estoque',
      entity_type: 'estoque',
      entity_id: id as number,
      details: \`\${operatorName};;Cadastrou "\${newItem.name}" com \${newItem.quantity} \${newItem.unit}\`
    });

    return id;
  };`;

const updateStockItemOriginal = `  const updateStockItem = async (id: number, data: Partial<StockItem>) => {
  await db.stock.update(id, data);
  await fetchStock();
  triggerUpdate();
  };`;

const updateStockItemNew = `  const updateStockItem = async (id: number, data: Partial<StockItem>) => {
    const oldItem = await db.stock.get(id);
    await db.stock.update(id, data);
    await fetchStock();
    triggerUpdate();

    if (oldItem) {
      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
      const changes: string[] = [];

      if (data.quantity !== undefined && data.quantity !== oldItem.quantity) {
        const diff = data.quantity - oldItem.quantity;
        if (diff > 0) {
          changes.push(\`Adicionou \${diff} \${oldItem.unit}(s) ao estoque (Total: \${data.quantity})\`);
        } else {
          changes.push(\`Removeu \${Math.abs(diff)} \${oldItem.unit}(s) do estoque (Total: \${data.quantity})\`);
        }
      }
      if (data.name && data.name !== oldItem.name) {
        changes.push(\`Alterou nome para "\${data.name}"\`);
      }

      if (changes.length > 0) {
        await db.activityLog.add({
          timestamp: new Date(),
          action: 'Atualização de Estoque',
          entity_type: 'estoque',
          entity_id: id,
          details: \`\${operatorName};;[ID: \${id}] \${changes.join(', ')}\`
        });
      }
    }
  };`;

const deleteStockItemOriginal = `  const deleteStockItem = async (id: number) => {
  await db.stock.delete(id);
  await fetchStock();
  triggerUpdate();
  };`;

const deleteStockItemNew = `  const deleteStockItem = async (id: number) => {
    const oldItem = await db.stock.get(id);
    await db.stock.delete(id);
    await fetchStock();
    triggerUpdate();

    if (oldItem) {
      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
      await db.activityLog.add({
        timestamp: new Date(),
        action: 'Exclusão de Item do Estoque',
        entity_type: 'estoque',
        entity_id: id,
        details: \`\${operatorName};;Excluiu "\${oldItem.name}"\`
      });
    }
  };`;

content = content.replace(addStockItemOriginal, addStockItemNew);
content = content.replace(updateStockItemOriginal, updateStockItemNew);
content = content.replace(deleteStockItemOriginal, deleteStockItemNew);

fs.writeFileSync(file, content);
console.log('useStock refactored successfully.');
