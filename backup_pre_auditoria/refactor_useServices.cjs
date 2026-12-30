const fs = require('fs');
const file = 'src/hooks/useServices.ts';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `        if (data.internal_notes && data.internal_notes !== oldService.internal_notes) {
          changes.push(\`Notas internas atualizadas: "\${data.internal_notes}"\`);
        }`;

const replacementStr = `        if (data.internal_notes && data.internal_notes !== oldService.internal_notes) {
          changes.push(\`Notas internas atualizadas: "\${data.internal_notes}"\`);
        }

        if (data.payment_method && data.payment_method !== oldService.payment_method) {
          changes.push(\`Método de pagamento definido como "\${data.payment_method}"\`);
        }

        if (data.payment_date && data.payment_date !== oldService.payment_date) {
          const pDate = new Date(data.payment_date).toLocaleString('pt-BR', { dateStyle: 'short' });
          changes.push(\`Data de pagamento definida para \${pDate}\`);
        }

        if (data.items && oldService.items) {
          const oldIds = oldService.items.map(i => i.id);
          const newIds = data.items.map(i => i.id);
          
          const added = data.items.filter(i => !oldIds.includes(i.id));
          const removed = oldService.items.filter(i => !newIds.includes(i.id));
          
          added.forEach(item => changes.push(\`Adicionou item "\${item.description}"\`));
          removed.forEach(item => changes.push(\`Removeu item "\${item.description}"\`));
          
          data.items.filter(i => oldIds.includes(i.id)).forEach(newItem => {
            const oldItem = oldService.items.find(i => i.id === newItem.id);
            if (oldItem && JSON.stringify(oldItem) !== JSON.stringify(newItem)) {
              changes.push(\`Alterou especificações do item "\${newItem.description}"\`);
            }
          });
        }`;

content = content.replace(targetStr, replacementStr);

fs.writeFileSync(file, content);
console.log('useServices refactored successfully.');
