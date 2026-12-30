import Dexie, { type Table } from 'dexie';
import { Client, Service, Payment, Setting, ActivityLog, WhatsAppTemplate, StockItem, TeamMember, Expense, Equipment, Vehicle, Lead, Supplier } from '../types';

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
 }
}

export const db = new CleanControlDB();
