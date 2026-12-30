import { db } from '../lib/db';
import { 
  Client, Service, Payment, Expense, StockItem, TeamMember, 
  ServiceItem, ActivityLog 
} from '../types';

function getRandomDate(start: Date, end: Date) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

export async function simulateMonthData() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  // 1. Team Members
  const teamData: Omit<TeamMember, 'id'>[] = [
    { name: 'Carlos Técnico', role: 'Técnico de Limpeza', phone: '11999999991', active: true, remuneration_type: 'commission', commission_rate: 30, cpf: '111.111.111-11', rg: '11.111.111-1' },
    { name: 'Ana Auxiliar', role: 'Auxiliar', phone: '11999999992', active: true, remuneration_type: 'salary', base_salary: 2000, cpf: '222.222.222-22', rg: '22.222.222-2' }
  ];
  await db.team.bulkAdd(teamData as TeamMember[]);
  const team = await db.team.toArray();

  // 2. Stock
  const stockData: Omit<StockItem, 'id'>[] = [
    { name: 'Detergente Neutro', category: 'Produtos', quantity: 50, unit: 'L', min_quantity: 10, price_per_unit: 15, last_restocked: startOfMonth },
    { name: 'Impermeabilizante Premium', category: 'Produtos', quantity: 20, unit: 'L', min_quantity: 5, price_per_unit: 85, last_restocked: startOfMonth },
    { name: 'Escova Rotativa', category: 'Equipamentos', quantity: 5, unit: 'Un', min_quantity: 2, price_per_unit: 120, last_restocked: startOfMonth }
  ];
  await db.stock.bulkAdd(stockData as StockItem[]);

  // 3. Clients
  const clientsData: Omit<Client, 'id'>[] = Array.from({ length: 15 }).map((_, i) => ({
    name: `Cliente Simulado ${i + 1}`,
    phone: `1198888${String(i).padStart(4, '0')}`,
    address: `Rua Simulação, ${i * 10}`,
    bairro: 'Centro',
    cidade: 'São Paulo',
    cep: '01000-000',
    property_type: i % 2 === 0 ? 'Residencial' : 'Comercial',
    access_notes: 'Portaria 24h',
    preferences: 'Sem perfume forte',
    payment_pref: 'PIX',
    trust_limit: 1000,
    tags: ['Simulação'],
    created_at: getRandomDate(startOfMonth, now),
    archived: false,
  }));
  await db.clients.bulkAdd(clientsData as Client[]);
  const clients = await db.clients.toArray();

  // 4. Services (Budgets and Schedules) - ensure 3 types of items!
  const servicesData: Omit<Service, 'id'>[] = [];
  const paymentsData: Omit<Payment, 'id'>[] = [];
  
  for (let i = 0; i < 30; i++) {
    const client = clients[i % clients.length];
    const technician = team[0];
    
    // Always create 3 types of items as requested
    const items: ServiceItem[] = [
      { id: `item-${i}-1`, description: 'Sofá 3 Lugares', type: 'estofado', dirt_level: 'medio', price: 250 },
      { id: `item-${i}-2`, description: 'Tapete Persa 2x2', type: 'tapete', dirt_level: 'alto', price: 180, rug_status: 'coletado' },
      { id: `item-${i}-3`, description: 'Cadeira de Jantar', type: 'estofado', dirt_level: 'baixo', price: 80 }
    ];
    
    const totalPrice = items.reduce((acc, item) => acc + item.price, 0);
    const serviceDate = getRandomDate(startOfMonth, now);
    
    // Distribute statuses
    let status: Service['status'] = 'concluido';
    if (i % 5 === 0) status = 'orcamento';
    else if (i % 4 === 0) status = 'agendado';
    else if (i % 7 === 0) status = 'na_lavanderia';

    const service: Omit<Service, 'id'> = {
      client_id: client.id!,
      team_member_id: technician.id,
      type: 'limpeza',
      items,
      total_price: totalPrice,
      discount: 0,
      extra_fees: [],
      status,
      scheduled_at: serviceDate,
      duration: 120,
      technician_notes: 'Serviço simulado',
      internal_notes: '',
      created_at: serviceDate,
      payment_method: status === 'concluido' ? 'pix_5off' : undefined,
    };
    
    servicesData.push(service);
  }
  
  const serviceIds = await db.services.bulkAdd(servicesData as Service[], { allKeys: true });

  // Add payments for completed services
  for (let i = 0; i < servicesData.length; i++) {
    if (servicesData[i].status === 'concluido') {
      paymentsData.push({
        service_id: serviceIds[i] as number,
        amount: servicesData[i].total_price,
        method: 'pix_5off',
        paid_at: servicesData[i].scheduled_at,
        received_by_technician: false
      });
    }
  }
  if (paymentsData.length > 0) {
    await db.payments.bulkAdd(paymentsData as Payment[]);
  }

  // 5. Expenses
  const expensesData: Omit<Expense, 'id'>[] = Array.from({ length: 10 }).map((_, i) => ({
    description: `Despesa Simulada ${i + 1}`,
    amount: (i + 1) * 50,
    date: getRandomDate(startOfMonth, now),
    category: i % 2 === 0 ? 'Produtos' : 'Combustível',
    status: 'pago'
  }));
  await db.expenses.bulkAdd(expensesData as Expense[]);

  // 6. Activity Logs
  const logsData: Omit<ActivityLog, 'id'>[] = [
    { timestamp: new Date(), action: 'Simulação', entity_type: 'Sistema', details: 'Dados do mês simulados com sucesso' }
  ];
  await db.activityLog.bulkAdd(logsData as ActivityLog[]);

  // 7. Informações da Empresa (Configurações Gerais & White-Label)
  const companySettings = [
    { key: 'companyName', value: 'CleanControl Higienização & Estofados' },
    { key: 'companySlogan', value: 'Excelência e Cuidado com seu Lar' },
    { key: 'companyCnpj', value: '12.345.678/0001-90' },
    { key: 'companyPhone', value: '(11) 3333-4444' },
    { key: 'companyWhatsapp', value: '(11) 98888-7777' },
    { key: 'companyEmail', value: 'contato@cleancontrol.com.br' },
    { key: 'companyAddress', value: 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP' },
    { key: 'companyCity', value: 'São Paulo - SP' },
    { key: 'baseCep', value: '01310-100' }
  ];
  await db.settings.bulkPut(companySettings);

  return true;
}
