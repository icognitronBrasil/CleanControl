import { db } from '../lib/db';
import { addDays, startOfMonth, format } from 'date-fns';
import { Client, Service, TeamMember, StockItem, Payment, ActivityLog, ServiceItem } from '../types';

export const simulateDatabase = async () => {
  // 1. Limpar todas as tabelas (apaga dados existentes)
  await db.clients.clear();
  await db.services.clear();
  await db.team.clear();
  await db.stock.clear();
  await db.payments.clear();
  await db.activityLog.clear();

  const today = new Date();

  // 2. Injetar Equipe Completa
  const teamMock: TeamMember[] = [
    { 
      name: 'João Silva', role: 'tecnico', phone: '11999999991', active: true, commission_rate: 15, 
      vehicle: 'Kombi', vehicle_color: 'Branca', vehicle_plate: 'ABC1234', cpf: '111.111.111-11', rg: '11.111.111-1',
      address: 'Rua das Laranjeiras, 10', neighborhood: 'Centro', city: 'São Paulo', state: 'SP', cep: '01000-000',
      bank_account: '12345-6', bank_name: 'Nubank', pix_key: '111.111.111-11', notes: 'Excelente técnico, especialista em couro.'
    },
    { 
      name: 'Marcos Paulo', role: 'tecnico', phone: '11999999992', active: true, commission_rate: 20, 
      vehicle: 'Fiorino', vehicle_color: 'Prata', vehicle_plate: 'XYZ9876', cpf: '222.222.222-22', rg: '22.222.222-2',
      address: 'Av Paulista, 1000', neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP', cep: '01310-100',
      bank_account: '98765-4', bank_name: 'Itaú', pix_key: '11999999992', notes: 'Rápido e eficiente.'
    },
    { 
      name: 'Ana Souza', role: 'admin', phone: '11999999993', active: true, cpf: '333.333.333-33', rg: '33.333.333-3',
      address: 'Rua Augusta, 500', neighborhood: 'Consolação', city: 'São Paulo', state: 'SP', cep: '01305-000',
      bank_account: '11111-1', bank_name: 'Bradesco', pix_key: 'ana@empresa.com', notes: 'Gerente geral.'
    },
  ];
  await db.team.bulkAdd(teamMock);
  const team = await db.team.toArray();
  const tecnicos = team.filter(t => t.role === 'tecnico');

  // 3. Injetar Estoque Completo
  const stockMock: StockItem[] = [
    { name: 'Shampoo Neutro', category: 'Químicos', quantity: 5, unit: 'L', min_quantity: 10, price_per_unit: 45.0, last_restocked: new Date() },
    { name: 'Impermeabilizante Base Solvente', category: 'Químicos', quantity: 20, unit: 'L', min_quantity: 5, price_per_unit: 120.0, last_restocked: new Date() },
    { name: 'Escova Rotativa Macia', category: 'Equipamentos', quantity: 3, unit: 'un', min_quantity: 2, price_per_unit: 35.0, last_restocked: new Date() },
  ];
  await db.stock.bulkAdd(stockMock);

  // 4. Injetar Clientes Completos
  const clientsMock: Client[] = [
    { 
      name: 'Carlos Ferreira', phone: '11988887771', email: 'carlos@email.com', address: 'Rua das Flores, 123', 
      bairro: 'Centro', cidade: 'São Paulo', cep: '01000-000', property_type: 'Casa', access_notes: 'Cachorro no quintal', 
      preferences: 'Gosta do perfume cítrico', payment_pref: 'pix_5off', trust_limit: 1500, tags: ['VIP'], 
      created_at: today, archived: false, cpf_cnpj: '123.456.789-00'
    },
    { 
      name: 'Mariana Guedes', phone: '11988887772', email: 'mariana@email.com', address: 'Av Paulista, 1000', 
      bairro: 'Bela Vista', cidade: 'São Paulo', cep: '01310-100', property_type: 'Apartamento', access_notes: 'Deixar na portaria', 
      preferences: 'Sem perfume', payment_pref: 'cartao_credito_2x', trust_limit: 500, tags: ['Alérgico'], 
      created_at: today, archived: false, cpf_cnpj: '987.654.321-11'
    },
    { 
      name: 'Empresa XYZ', phone: '11988887773', email: 'contato@xyz.com', address: 'Rua Faria Lima, 100', 
      bairro: 'Itaim', cidade: 'São Paulo', cep: '01452-000', property_type: 'Comercial', access_notes: 'Acesso doca 2', 
      preferences: 'Limpeza a seco', payment_pref: 'cartao_debito', trust_limit: 5000, tags: ['Empresa'], 
      created_at: today, archived: false, cpf_cnpj: '12.345.678/0001-99'
    }
  ];
  await db.clients.bulkAdd(clientsMock);
  const clients = await db.clients.toArray();

  // 5. Injetar Serviços e Pagamentos
  const logsMock: ActivityLog[] = [];

  // Gerar 35 serviços espalhados pelos próximos 30 dias (A partir da data atual)
  for (let i = 1; i <= 35; i++) {
    const client = clients[i % clients.length];
    const tech = tecnicos[i % tecnicos.length];
    
    // A partir da data atual (0 a 30 dias no futuro)
    const daysOffset = Math.floor(Math.random() * 30);
    const scheduledDate = addDays(today, daysOffset);
    scheduledDate.setHours(9 + (i % 8), 0, 0, 0); // Horários entre 9h e 16h
    
    let status: Service['status'] = Math.random() < 0.6 ? 'agendado' : 'orcamento';
    const type: Service['type'] = i % 3 === 0 ? 'lavagem' : (i % 2 === 0 ? 'limpeza' : 'impermeabilizacao');
    const duration = 1 + Math.floor(Math.random() * 4);

    // Gerar no mínimo 3 itens
    const numItems = 3 + Math.floor(Math.random() * 3); // 3 a 5 itens
    const items: ServiceItem[] = [];
    let totalPrice = 0;

    for (let j = 0; j < numItems; j++) {
      if (type === 'lavagem') {
        const width = 1.0 + Math.random() * 2;
        const length = 1.5 + Math.random() * 2;
        const sqPrice = 35.0; // preco por m2
        const price = width * length * sqPrice;
        items.push({
          id: `item-${i}-${j}`,
          description: `Tapete Modelo ${j + 1}`,
          type: 'tapete',
          dirt_level: 'medio',
          price: Number(price.toFixed(2)),
          width: Number(width.toFixed(2)),
          length: Number(length.toFixed(2)),
          unit_price: sqPrice,
          rug_status: status === 'agendado' ? 'coletado' : undefined
        });
        totalPrice += price;
      } else {
        const price = 100 + Math.random() * 150;
        items.push({
          id: `item-${i}-${j}`,
          description: type === 'limpeza' ? `Estofado ${j + 1}` : `Impermeabilização ${j + 1}`,
          type: 'estofado',
          dirt_level: 'medio',
          price: Number(price.toFixed(2)),
          fabric_type: 'Suede',
          observations: 'Mancha leve no braço direito'
        });
        totalPrice += price;
      }
    }

    const serviceData: Service = {
      client_id: client.id!,
      team_member_id: status !== 'orcamento' ? tech.id : undefined,
      type: type,
      status: status,
      items: items,
      total_price: Number(totalPrice.toFixed(2)),
      discount: 10, // R$ 10 reais
      extra_fees: [{ name: 'Deslocamento', value: 25 }],
      scheduled_at: scheduledDate,
      duration: duration,
      created_at: new Date(),
      technician_notes: 'Necessário usar escova rotativa macia.',
      internal_notes: 'Cliente muito exigente com pontualidade.',
      has_conflict: false,
      is_delivery: type === 'lavagem'
    };

    if (status === 'orcamento') {
      serviceData.expires_at = addDays(today, 5); // expira em 5 dias
    }

    const serviceId = await db.services.add(serviceData);

    logsMock.push({
      timestamp: new Date(),
      action: 'CRIACAO',
      entity_type: 'service',
      entity_id: serviceId as number,
      details: `Serviço ${type} gerado via simulador com ${numItems} itens orçados.`
    });
  }

  await db.activityLog.bulkAdd(logsMock);
  
  return true;
};
