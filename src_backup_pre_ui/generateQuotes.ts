import { db } from './lib/db';
import { Service, ServiceItem } from './types';

export async function generateTestQuotes() {
 try {
 const clients = await db.clients.toArray();
 
 if (clients.length === 0) {
 console.log('Nenhum cliente cadastrado para gerar orçamentos.');
 return;
 }

 const today = new Date();
 // Setting to 2026-06-01 based on current system time
 
 const newServices: Service[] = [];

 for (const client of clients) {
 if (!client.id) continue;

 // Orçamento 1: Pacote Econômico
 const items1: ServiceItem[] = [
 { id: Math.random().toString(), description: 'Sofá 2 Lugares', type: 'estofado', dirt_level: 'baixo', price: 150 },
 { id: Math.random().toString(), description: 'Cadeira de Jantar', type: 'estofado', dirt_level: 'baixo', price: 40 },
 { id: Math.random().toString(), description: 'Cadeira de Jantar', type: 'estofado', dirt_level: 'baixo', price: 40 },
 { id: Math.random().toString(), description: 'Almofada', type: 'tecido', dirt_level: 'baixo', price: 20 }
 ];
 newServices.push({
 client_id: client.id,
 type: 'limpeza',
 items: items1,
 total_price: items1.reduce((sum, i) => sum + i.price, 0),
 discount: 0,
 extra_fees: [],
 status: 'orcamento',
 scheduled_at: today,
 created_at: today,
 technician_notes: 'Orçamento Pacote Econômico',
 internal_notes: 'Gerado automaticamente'
 });

 // Orçamento 2: Pacote Intermediário
 const items2: ServiceItem[] = [
 { id: Math.random().toString(), description: 'Sofá Retrátil 3 Lugares', type: 'estofado', dirt_level: 'medio', price: 250 },
 { id: Math.random().toString(), description: 'Tapete Sala', type: 'carpete', dirt_level: 'medio', price: 120 },
 { id: Math.random().toString(), description: 'Poltrona', type: 'estofado', dirt_level: 'medio', price: 80 },
 { id: Math.random().toString(), description: 'Higienização Interna Carro', type: 'lavagem', dirt_level: 'medio', price: 180 }
 ];
 newServices.push({
 client_id: client.id,
 type: 'limpeza',
 items: items2,
 total_price: items2.reduce((sum, i) => sum + i.price, 0),
 discount: 0,
 extra_fees: [],
 status: 'orcamento',
 scheduled_at: today,
 created_at: today,
 technician_notes: 'Orçamento Pacote Intermediário',
 internal_notes: 'Gerado automaticamente'
 });

 // Orçamento 3: Pacote Premium (Impermeabilização + Limpeza Profunda)
 const items3: ServiceItem[] = [
 { id: Math.random().toString(), description: 'Sofá 4 Lugares (Limpeza)', type: 'estofado', dirt_level: 'alto', price: 300 },
 { id: Math.random().toString(), description: 'Sofá 4 Lugares (Impermeabilização)', type: 'impermeabilizacao', dirt_level: 'baixo', price: 400 },
 { id: Math.random().toString(), description: 'Colchão Casal Queen', type: 'estofado', dirt_level: 'alto', price: 220 },
 { id: Math.random().toString(), description: 'Tapete Peludo 3x2m', type: 'carpete', dirt_level: 'alto', price: 150 },
 { id: Math.random().toString(), description: 'Cadeira Escritório', type: 'estofado', dirt_level: 'alto', price: 60 }
 ];
 newServices.push({
 client_id: client.id,
 type: 'impermeabilizacao',
 items: items3,
 total_price: items3.reduce((sum, i) => sum + i.price, 0),
 discount: 50, // Added some discount
 extra_fees: [{ name: 'Deslocamento', value: 30 }],
 status: 'orcamento',
 scheduled_at: today,
 created_at: today,
 technician_notes: 'Orçamento VIP com Impermeabilização',
 internal_notes: 'Gerado automaticamente'
 });
 }

 await db.services.bulkAdd(newServices);
 console.log(`Gerados ${newServices.length} orçamentos com sucesso!`);
 
 // Dispatch event so the UI updates
 window.dispatchEvent(new Event('cleancontrol-db-updated'));
 
 } catch (error) {
 console.error('Erro ao gerar orçamentos:', error);
 }
}
