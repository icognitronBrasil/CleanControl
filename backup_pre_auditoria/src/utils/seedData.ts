import { db } from '../lib/db';
import { addDays, subDays } from 'date-fns';

export async function seedDatabase() {
 try {
 console.log('Starting seed...');
 // 0. Clear existing data
 await db.services.clear();
 await db.clients.clear();
 await db.team.clear();
 await db.payments.clear();
 await db.activityLog.clear();

 // 1. Create Team Members (Exactly 6 - Organized Flow)
 const teamIds: number[] = [];
 const t1 = await db.team.add({
 name: 'João Silva',
 role: 'tecnico',
 phone: '(11) 98888-7777',
 email: 'joao.silva@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 10,
 cpf: '123.456.789-01',
 rg: '12.345.678-9',
 vehicle: 'Saveiro',
 vehicle_color: 'Branca',
 vehicle_plate: 'ABC-1234',
 stats: { completed: 45, rating: 4.8 }
 });
 teamIds.push(Number(t1));

 const t2 = await db.team.add({
 name: 'Maria Eduarda',
 role: 'vendedor',
 phone: '(11) 97777-6666',
 email: 'maria.eduarda@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 12,
 cpf: '987.654.321-09',
 rg: '98.765.432-1',
 stats: { completed: 38, rating: 4.9 }
 });
 teamIds.push(Number(t2));

 const t3 = await db.team.add({
 name: 'Carlos Eduardo',
 role: 'admin',
 phone: '(11) 96666-5555',
 email: 'carlos.diretor@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 15,
 cpf: '456.789.123-02',
 rg: '34.567.890-1',
 vehicle: 'Corolla',
 vehicle_color: 'Prata',
 vehicle_plate: 'DIR-2026',
 stats: { completed: 12, rating: 5.0 }
 });
 teamIds.push(Number(t3));

 const t4 = await db.team.add({
 name: 'Ana Souza',
 role: 'tecnico',
 phone: '(11) 95555-4444',
 email: 'ana.souza@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 11,
 cpf: '321.654.987-11',
 rg: '87.654.321-2',
 vehicle: 'Fiorino',
 vehicle_color: 'Branca',
 vehicle_plate: 'FLE-3E55',
 stats: { completed: 50, rating: 4.9 }
 });
 teamIds.push(Number(t4));

 const t5 = await db.team.add({
 name: 'Lucas Oliveira',
 role: 'tecnico',
 phone: '(11) 94444-3333',
 email: 'lucas.oliveira@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 8,
 cpf: '234.567.890-12',
 rg: '23.456.789-0',
 vehicle: 'Mobi',
 vehicle_color: 'Vermelho',
 vehicle_plate: 'MOB-4455',
 stats: { completed: 28, rating: 4.7 }
 });
 teamIds.push(Number(t5));

 const t6 = await db.team.add({
 name: 'Fernanda Santos',
 role: 'vendedor',
 phone: '(11) 93333-2222',
 email: 'fernanda.santos@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 10,
 cpf: '543.210.987-65',
 rg: '54.321.098-7',
 stats: { completed: 25, rating: 4.8 }
 });
 teamIds.push(Number(t6));

 const t7 = await db.team.add({
 name: 'Rodrigo Antunes de Souza',
 role: 'tecnico',
 phone: '(11) 98122-3456',
 email: 'rodrigo.souza@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 12,
 cpf: '234.567.891-23',
 rg: '45.678.901-2',
 vehicle: 'Fiorino',
 vehicle_color: 'Prata',
 vehicle_plate: 'ROD-4D21',
 stats: { completed: 18, rating: 4.9 }
 });
 teamIds.push(Number(t7));

 const t8 = await db.team.add({
 name: 'Gabriel Mendes Lima',
 role: 'tecnico',
 phone: '(11) 97455-1212',
 email: 'gabriel.lima@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 10,
 cpf: '345.678.901-34',
 rg: '56.789.012-3',
 vehicle: 'Kwid',
 vehicle_color: 'Branco',
 vehicle_plate: 'GAB-7B14',
 stats: { completed: 24, rating: 4.8 }
 });
 teamIds.push(Number(t8));

 const t9 = await db.team.add({
 name: 'Rafael Ferreira Costa',
 role: 'tecnico',
 phone: '(11) 96199-8800',
 email: 'rafael.costa@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 10,
 cpf: '456.789.012-45',
 rg: '67.890.123-4',
 vehicle: 'Doblo',
 vehicle_color: 'Cinza',
 vehicle_plate: 'RAF-8C92',
 stats: { completed: 31, rating: 4.7 }
 });
 teamIds.push(Number(t9));

 const t10 = await db.team.add({
 name: 'Marcelo Pereira Alves',
 role: 'tecnico',
 phone: '(11) 98511-2233',
 email: 'marcelo.alves@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?w=100&h=100&fit=crop',
 active: true,
 last_service: new Date().toISOString(),
 commission_rate: 11,
 cpf: '567.890.123-56',
 rg: '78.901.234-5',
 vehicle: 'Montana',
 vehicle_color: 'Preta',
 vehicle_plate: 'MAR-9E54',
 stats: { completed: 15, rating: 4.9 }
 });
 teamIds.push(Number(t10));

 // 2. Create 50 Clients
 const clientNames = [
 'Ana Silva', 'Bruno Oliveira', 'Carla Santos', 'Diego Ferreira', 'Elena Costa',
 'Fabio Souza', 'Gisele Lima', 'Hugo Rocha', 'Iara Mendes', 'João Pereira',
 'Kelly Almeida', 'Lucas Ribeiro', 'Marcia Gomes', 'Nelson Martins', 'Olivia Duarte',
 'Paulo Carvalho', 'Quiteria Lopes', 'Ricardo Nunes', 'Sandra Cardoso', 'Tiago Machado',
 'Ursula Vieira', 'Vitor Barbosa', 'Wait Mendes', 'Xuxa Meneghel', 'Yara Flor',
 'Zeca Camargo', 'Aline Barros', 'Bernardo Silva', 'Camila Pitanga', 'Danilo Gentili',
 'Eliana Michaelichen', 'Fausto Silva', 'Gloria Pires', 'Hebe Camargo', 'Igor Guimarães',
 'Jojo Todynho', 'Kleber Bambam', 'Luisa Sonza', 'Maisa Silva', 'Neymar Jr',
 'Oscar Schimidt', 'Pelé Eterno', 'Quevin O Chris', 'Ronaldo Fenômeno', 'Sonia Abrão',
 'Tiririca', 'Ubiratan Silva', 'Vampeta', 'Wagner Moura', 'Xande de Pilares'
 ];

 const clientIds: number[] = [];
 for (let i = 0; i < 50; i++) {
 const id = await db.clients.add({
 name: clientNames[i],
 phone: `(11) 9${Math.floor(10000000 + Math.random() * 90000000)}`,
 email: `${clientNames[i].toLowerCase().replace(/ /g, '.')}@email.com`,
 address: `Rua das Flores, ${100 + i}`,
 bairro: 'Jardim',
 cidade: 'São Paulo',
 cep: `${Math.floor(10000 + Math.random() * 90000)}-${Math.floor(100 + Math.random() * 900)}`,
 property_type: i % 3 === 0 ? 'Comercial' : 'Residencial',
 archived: false,
 access_notes: 'Portão preto, interfone 202',
 preferences: 'Prefere ser avisado 1 hora antes',
 payment_pref: 'PIX',
 trust_limit: 500,
 tags: i % 5 === 0 ? ['VIP', 'Recorrente'] : ['Novo'],
 created_at: subDays(new Date(), Math.floor(Math.random() * 365))
 });
 clientIds.push(Number(id));
 }

 const genItems = () => [{ 
 id: Math.random().toString(36).substr(2, 9), 
 description: 'Sofá 3 Lugares', 
 type: 'estofado', 
 dirt_level: 'medio' as const, 
 price: 250 
 }];

 // 3. Create 30 Pending Budgets (orcamento, NOT expired)
 for (let i = 0; i < 30; i++) {
 await db.services.add({
 client_id: clientIds[i],
 type: 'limpeza',
 items: genItems(),
 total_price: 250,
 discount: 0,
 extra_fees: [],
 status: 'orcamento',
 scheduled_at: addDays(new Date(), 10 + i),
 expires_at: addDays(new Date(), 25 + i),
 technician_notes: '',
 internal_notes: 'Orçamento enviado pelo site.',
 created_at: subDays(new Date(), 2)
 });
 }

 const techIds = [t1, t4, t5, t7, t8, t9, t10].map(Number);

 // 4. Create 10 Scheduled Services (agendado, linked to team)
 for (let i = 0; i < 10; i++) {
 // Agendado: Garantir que seja no FUTURO (mínimo amanhã)
 await db.services.add({
 client_id: clientIds[i + 30], // Use different clients
 team_member_id: techIds[i % techIds.length],
 type: 'limpeza',
 items: genItems(),
 total_price: 250,
 discount: 0,
 extra_fees: [],
 status: 'agendado',
 scheduled_at: addDays(new Date(), 1 + i),
 technician_notes: '',
 internal_notes: 'Agendamento confirmado.',
 created_at: subDays(new Date(), 5)
 });
 }

 // 5. Create 10 Expired Budgets (orcamento, expired)
 for (let i = 0; i < 10; i++) {
 await db.services.add({
 client_id: clientIds[i + 40], // Use different clients
 type: 'limpeza',
 items: genItems(),
 total_price: 250,
 discount: 0,
 extra_fees: [],
 status: 'orcamento',
 scheduled_at: subDays(new Date(), 20),
 expires_at: subDays(new Date(), 1 + i), // Expired
 technician_notes: '',
 internal_notes: 'Cliente não respondeu dentro do prazo.',
 created_at: subDays(new Date(), 30)
 });
 }

 // 6. Create 10 Completed Services (Status: concluido)
 for (let i = 0; i < 10; i++) {
 // Concluído: Garantir que seja no PASSADO
 await db.services.add({
 client_id: clientIds[i],
 team_member_id: techIds[i % techIds.length],
 type: 'limpeza',
 items: genItems(),
 total_price: 250,
 discount: 25,
 extra_fees: [],
 status: 'concluido',
 scheduled_at: subDays(new Date(), 1 + (10 + i)),
 finished_at: subDays(new Date(), 1 + (10 + i)),
 technician_notes: 'Serviço finalizado com sucesso.',
 internal_notes: '',
 created_at: subDays(new Date(), 30 + i)
 });
 }

 // 7. Create 4 Completed Reworks (Status: concluido + reason)
 for (let i = 0; i < 4; i++) {
 // Concluído (retrabalho): PASSADO
 await db.services.add({
 client_id: clientIds[i + 10],
 team_member_id: techIds[0],
 type: 'limpeza',
 items: genItems(),
 total_price: 0,
 discount: 0,
 extra_fees: [],
 status: 'concluido',
 scheduled_at: subDays(new Date(), 1 + (2 + i)),
 finished_at: subDays(new Date(), 1 + (2 + i)),
 technician_notes: 'Retrabalho finalizado.',
 internal_notes: 'Retrabalho de cortesia.',
 rework_reason: 'Mancha persistente no braço do sofá.',
 created_at: subDays(new Date(), 10 + i)
 });
 }

 console.log('Seed completed successfully');
 } catch (error) {
 console.error('Seed failed:', error);
 throw error;
 }
}

