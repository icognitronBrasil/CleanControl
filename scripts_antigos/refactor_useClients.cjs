const fs = require('fs');
const file = 'src/hooks/useClients.ts';
let content = fs.readFileSync(file, 'utf8');

const addClientOriginal = `  const addClient = async (client: Omit<Client, 'id' | 'created_at' | 'archived'>) => {
    try {
      const newClient: Client = {
        ...client,
        name: capitalizeName(client.name),
        created_at: new Date(),
        archived: false,
      };
      const id = await db.clients.add(newClient);
      await fetchClients();
      triggerUpdate();
      return id;
    } catch (error) {
      console.error("Erro ao adicionar cliente:", error);
      throw error;
    }
  };`;

const addClientNew = `  const addClient = async (client: Omit<Client, 'id' | 'created_at' | 'archived'>) => {
    try {
      const newClient: Client = {
        ...client,
        name: capitalizeName(client.name),
        created_at: new Date(),
        archived: false,
      };
      const id = await db.clients.add(newClient);
      await fetchClients();
      triggerUpdate();
      
      const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
      await db.activityLog.add({
        timestamp: new Date(),
        action: 'Cadastro de Cliente',
        entity_type: 'cliente',
        entity_id: id as number,
        details: \`\${operatorName};;Cadastrou o cliente "\${newClient.name}"\`
      });

      return id;
    } catch (error) {
      console.error("Erro ao adicionar cliente:", error);
      throw error;
    }
  };`;

const updateClientOriginal = `  const updateClient = async (id: number, data: Partial<Client>) => {
    try {
      const updatedData = { ...data };
      if (updatedData.name) {
        updatedData.name = capitalizeName(updatedData.name);
      }
      await db.clients.update(id, updatedData);
      await fetchClients();
      triggerUpdate();
    } catch (error) {
      console.error("Erro ao atualizar cliente:", error);
      throw error;
    }
  };`;

const updateClientNew = `  const updateClient = async (id: number, data: Partial<Client>) => {
    try {
      const oldClient = await db.clients.get(id);
      const updatedData = { ...data };
      if (updatedData.name) {
        updatedData.name = capitalizeName(updatedData.name);
      }
      await db.clients.update(id, updatedData);
      await fetchClients();
      triggerUpdate();

      if (oldClient) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        const changes: string[] = [];
        
        const checkField = (field: keyof Client, label: string) => {
          if (data[field] !== undefined && data[field] !== oldClient[field]) {
            changes.push(\`Alterou \${label} de "\${oldClient[field] || 'vazio'}" para "\${data[field] || 'vazio'}"\`);
          }
        };

        checkField('name', 'nome');
        checkField('phone', 'telefone');
        checkField('address', 'endereço');
        checkField('bairro', 'bairro');
        checkField('cidade', 'cidade');
        checkField('cep', 'CEP');
        checkField('cpf_cnpj', 'CPF/CNPJ');
        checkField('email', 'email');
        checkField('preferences', 'preferências');
        checkField('access_notes', 'notas de acesso');

        if (changes.length > 0) {
          await db.activityLog.add({
            timestamp: new Date(),
            action: 'Atualização de Cadastro',
            entity_type: 'cliente',
            entity_id: id,
            details: \`\${operatorName};;\${changes.join(', ')}\`
          });
        }
      }
    } catch (error) {
      console.error("Erro ao atualizar cliente:", error);
      throw error;
    }
  };`;

const deleteClientOriginal = `  const deleteClient = async (id: number) => {
    try {
      await db.clients.update(id, { archived: true });
      await fetchClients();
      triggerUpdate();
    } catch (error) {
      console.error("Erro ao arquivar cliente:", error);
      throw error;
    }
  };`;

const deleteClientNew = `  const deleteClient = async (id: number) => {
    try {
      const oldClient = await db.clients.get(id);
      await db.clients.update(id, { archived: true });
      await fetchClients();
      triggerUpdate();

      if (oldClient) {
        const operatorName = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
        await db.activityLog.add({
          timestamp: new Date(),
          action: 'Exclusão/Arquivamento de Cliente',
          entity_type: 'cliente',
          entity_id: id,
          details: \`\${operatorName};;Arquivou o cliente "\${oldClient.name}"\`
        });
      }
    } catch (error) {
      console.error("Erro ao arquivar cliente:", error);
      throw error;
    }
  };`;

content = content.replace(addClientOriginal, addClientNew);
content = content.replace(updateClientOriginal, updateClientNew);
content = content.replace(deleteClientOriginal, deleteClientNew);

fs.writeFileSync(file, content);
console.log('useClients refactored successfully.');
