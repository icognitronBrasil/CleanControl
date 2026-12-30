export interface Client {
 id?: number;
 name: string;
 phone: string;
 email?: string;
 address: string;
 address_number?: string;
 address_complement?: string;
 bairro?: string;
 cidade?: string;
 cep: string;
 property_type: string;
 access_notes: string;
 preferences: string;
 payment_pref: string;
 trust_limit: number;
 tags: string[];
 created_at: Date;
 archived: boolean;
 cpf_cnpj?: string;
 imported_lead_id?: number;
}

export type ServiceStatus = 'orcamento' | 'aguardando_coleta' | 'agendado' | 'na_lavanderia' | 'agendado_entrega' | 'concluido' | 'cancelado' | 'retrabalho' | 'retrabalho_agendado';
export type ServiceType = 'limpeza' | 'lavagem' | 'coleta_entrega' | 'impermeabilizacao';
export type RugStatus = 'coletado' | 'em_lavagem' | 'pronto' | 'entrega_agendada' | 'entregue' | 'retorno';

export interface ServiceItem {
 id: string;
 description: string;
 type: string; // 'tecido', 'estofado', 'carpete', 'tapete'
 fabric_type?: string;
 width?: number; // em metros
 length?: number; // em metros
 unit_price?: number; // preço base por m2 na hora que foi orçado
 observations?: string; // Observações específicas do item (ex: manchas, odores)
 dirt_level: 'baixo' | 'medio' | 'alto';
 price: number;
 rug_status?: RugStatus; // Controla individualmente cada tapete
 return_reason?: string; // Motivo do retorno (falha na entrega)
}

export interface Service {
 id?: number;
 client_id: number;
 team_member_id?: number;
 type: ServiceType;
 items: ServiceItem[];
 total_price: number;
 discount: number;
 extra_fees: { name: string; value: number }[];
 status: ServiceStatus;
 scheduled_at: Date;
 duration?: number;
 expires_at?: Date;
 technician_notes: string;
 internal_notes: string;
 satisfaction_rating?: number;
 rework_reason?: string;
 cancel_reason?: string;
 original_service_id?: number;
 has_conflict?: boolean;
 finished_at?: Date;
 payment_method?: string;
 payment_installments?: number;
 payment_date?: Date;
 photos?: { type: 'before' | 'after'; url: string }[];
 created_at: Date;
 is_delivery?: boolean;
 delivery_turn?: 'manha' | 'tarde' | 'integral';
 delivered_items?: string[]; // IDs dos itens (tapetes) que estao sendo entregues neste agendamento
}

export type PaymentMethod = 'cartao_credito_2x' | 'cartao_debito' | 'pix_5off' | 'dinheiro' | 'fiado';

export interface Payment {
 id?: number;
 service_id: number;
 amount: number;
 method: PaymentMethod;
 paid_at: Date;
 received_by_technician: boolean;
}

export type ExpenseCategory = 'Combustível' | 'Produtos' | 'Manutenção' | 'Marketing' | 'Folha de Pagamento' | 'Pró-labore' | 'Fornecedores' | 'Outros';

export interface Expense {
 id?: number;
 description: string;
 amount: number;
 date: Date;
 category: ExpenseCategory;
 status: 'pago' | 'pendente';
 due_date?: Date;
 expense_type?: 'employee' | 'supplier' | 'prolabore' | 'other';
 recipient_id?: number;
}

export interface Setting {
 key: string;
 value: any;
}

export interface ActivityLog {
 id?: number;
 timestamp: Date;
 action: string;
 entity_type: string;
 entity_id?: number;
 details: string;
}

export interface StockItem {
 id?: number;
 name: string;
 category: string;
 quantity: number;
 unit: string;
 min_quantity: number;
 price_per_unit: number;
 last_restocked: Date;
}

export interface TeamMember {
 id?: number;
 name: string;
 role: string;
 phone: string;
 email?: string;
 avatar?: string;
 active: boolean;
 remuneration_type?: 'salary' | 'commission' | 'both';
 base_salary?: number;
 commission_rate?: number;
 vehicle?: string;
 vehicle_color?: string;
 vehicle_plate?: string;
 cpf: string;
 rg: string;
 last_service?: string;
 stats?: { completed: number; rating: number };
 address?: string;
 address_number?: string;
 address_complement?: string;
 neighborhood?: string;
 city?: string;
 state?: string;
 cep?: string;
 bank_account?: string;
 bank_name?: string;
 pix_key?: string;
 notes?: string;
}

export interface WhatsAppTemplate {
 id?: number;
 name: string;
 content: string;
 variables: string[];
}

 export interface AppSettings {
 companyName: string;
 logoUrl?: string;
 theme: 'classic';
 fontSize: 'small' | 'medium' | 'large';
 primaryColor: string;
 secondaryColor: string;
 baseCep: string;
 freeRadiusKm: number;
 travelFee: number;
 parkingFee: number;
 cancellationThresholdHours: number;
 cancellationFeePercent: number;
 rainThreshold: number;
 minMarginPercent: number;
 commissionType: 'fixed' | 'percent' | 'salary';
 commissionValue: number;
 whatsappPrefix: string;
 supabaseUrl?: string;
 supabaseAnonKey?: string;
 budgetExpirationDays?: number;
 rugPricing?: { id: string; name: string; pricePerSqm: number }[];
}

export interface Equipment {
  id?: number;
  name: string;
  serial_number?: string;
  purchase_date?: Date;
  status: 'disponivel' | 'em_manutencao' | 'quebrado';
  assignee_id?: number; // Referência ao TeamMember
  notes?: string;
}

export interface Vehicle {
  id?: number;
  plate: string;
  model: string;
  brand: string;
  year?: string;
  current_km?: number;
  next_maintenance_date?: Date;
  ipva_due_date?: Date;
  assignee_id?: number; // Referência ao TeamMember
  notes?: string;
}

export type LeadStatus = 'novo' | 'em_negociacao' | 'orcamento_enviado' | 'ganho' | 'perdido';

export interface Lead {
  id?: number;
  name: string;
  phone: string;
  source?: string;
  estimated_value?: number;
  status: LeadStatus;
  notes?: string;
  created_at: Date;
  updated_at?: Date;
  // Campos compatíveis com Cliente (opcionais para lead)
  cpf_cnpj?: string;
  email?: string;
  cep?: string;
  address?: string;
  address_number?: string;
  address_complement?: string;
  bairro?: string;
  cidade?: string;
  property_type?: string;
  access_notes?: string;
  preferences?: string;
  payment_pref?: string;
  trust_limit?: number;
}

export interface Supplier {
  id?: number;
  name: string;
  cnpj_cpf?: string;
  contact_name?: string;
  phone: string;
  email?: string;
  category: string; // e.g., 'Produtos Químicos', 'Oficina', 'Gráfica'
  address?: string;
  address_number?: string;
  address_complement?: string;
  notes?: string;
}
