import Dexie, { type Table } from 'dexie';
import { Client, Service, Payment, Setting, ActivityLog, WhatsAppTemplate, StockItem, TeamMember, Expense, Equipment, Vehicle, Lead, Supplier, StockMovement } from '../types';

export class CleanControlDB extends Dexie {
 clients!: Table<Client>;
 services!: Table<Service>;
 payments!: Table<Payment>;
 settings!: Table<Setting>;
 activityLog!: Table<ActivityLog>;
 expenses!: Table<Expense>;
 templates!: Table<WhatsAppTemplate>;
 stock!: Table<StockItem>;
 team!: Table<TeamMember>;
 equipments!: Table<Equipment>;
 vehicles!: Table<Vehicle>;
 leads!: Table<Lead>;
 suppliers!: Table<Supplier>;
 stockMovements!: Table<StockMovement>;

 constructor() {
 super('CleanControlDB');
 this.version(3).stores({
 clients: '++id, name, phone, address, cep, archived',
 services: '++id, client_id, team_member_id, status, scheduled_at',
 payments: '++id, service_id, method, paid_at',
 expenses: '++id, date, category, status',
 settings: 'key',
 activityLog: '++id, timestamp, action',
 templates: '++id, name',
 stock: '++id, name, category',
 team: '++id, name, role, active'
 });

 this.version(4).stores({
   equipments: '++id, status, assignee_id',
   vehicles: '++id, plate, assignee_id',
   leads: '++id, status, created_at',
   suppliers: '++id, category'
 });
  this.version(5).stores({
    stockMovements: '++id, stock_id, type, team_member_id, destination, supplier_id, date, batch_id'
  });
  this.version(6).stores({
    activityLog: '++id, timestamp, action, entity_type, entity_id'
  });
  this.version(7).stores({
    clients: '++id, name, phone, address, cep, archived, imported_lead_id',
    services: '++id, client_id, team_member_id, status, scheduled_at, linked_upholstery_service_id, original_service_id',
    expenses: '++id, date, category, status, recipient_id, expense_type',
    suppliers: '++id, category, archived'
  });
  this.version(8).stores({
    services: '++id, client_id, team_member_id, status, scheduled_at, linked_upholstery_service_id, original_service_id, budget_stage, finished_at, payment_date',
    stock_items: '++id, category, quantity, archived',
    leads: '++id, status, created_at, archived'
  });
 }
}

export const db = new CleanControlDB();
