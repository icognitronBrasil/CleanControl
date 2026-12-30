import { Client, Service } from '../types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function formatWhatsAppMessageRaw(
 client: Client,
  service: Service,
  template: string,
  extra?: { technicianName?: string; companyName?: string; validadeOrcamentoFormatada?: string }
): string {
  let message = template;
 
 const replacements: Record<string, string> = {
 '{nome_cliente}': client.name || '',
 '{data_servico}': service.scheduled_at ? format(new Date(service.scheduled_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : '',
 '{hora_servico}': service.scheduled_at ? format(new Date(service.scheduled_at), 'HH:mm') : '',
 '{tecnico_responsavel}': extra?.technicianName || 'ainda a definir',
 '{itens_servico}': service.items ? service.items.map(i => i.description).join(', ') : '',
 '{valor_total}': service.total_price !== undefined ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.total_price) : '',
  '{nome_empresa}': extra?.companyName || 'CleanControl',
  '{endereco_cliente}': client.address ? `${client.address}${client.address_number ? ', ' + client.address_number : ''}${client.address_complement ? ' - ' + client.address_complement : ''}${client.bairro ? ', Bairro ' + client.bairro : ''}${client.cidade ? ', ' + client.cidade : ''}, ${client.cep || ''}` : '',
  '{validade_orcamento}': extra?.validadeOrcamentoFormatada || '',
  
  // Legacy support
 '{{nome}}': client.name || '',
 '{{data}}': service.scheduled_at ? format(new Date(service.scheduled_at), 'dd/MM/yyyy', { locale: ptBR }) : '',
 '{{hora}}': service.scheduled_at ? format(new Date(service.scheduled_at), 'HH:mm') : '',
 '{{endereco}}': client.address ? `${client.address}${client.bairro ? `, Bairro ${client.bairro}` : ''}${client.cidade ? `, ${client.cidade}` : ''}, ${client.cep || ''}` : '',
 '{{servico}}': service.items ? service.items.map(i => i.description).join(', ') : '',
 '{{valor}}': service.total_price !== undefined ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.total_price) : '',
 };

 Object.entries(replacements).forEach(([key, value]) => {
 const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
 message = message.replace(new RegExp(escapedKey, 'g'), value);
 });

 return message;
}

export function formatWhatsAppMessage(
  client: Client,
  service: Service,
  template: string,
  extra?: { technicianName?: string; companyName?: string; validadeOrcamentoFormatada?: string }
): string {
  const raw = formatWhatsAppMessageRaw(client, service, template, extra);
 return encodeURIComponent(raw);
}

export function getWhatsAppLink(phone: string, message?: string) {
 // Remove non-digits
 const cleanPhone = phone.replace(/\D/g, '');
 const prefix = cleanPhone.startsWith('55') ? '' : '55';
 const baseUrl = `https://wa.me/${prefix}${cleanPhone}`;
 return message ? `${baseUrl}?text=${message}` : baseUrl;
}

