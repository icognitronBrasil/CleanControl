import { Client, Service } from '../types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatPhone } from './formatters';

const PAYMENT_LABELS: Record<string, string> = {
  cartao_credito_2x: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  pix_5off: 'PIX',
  dinheiro: 'Dinheiro',
  fiado: 'A Prazo / Fiado',
};

export function formatWhatsAppMessageRaw(
  client: Client,
  service: Service,
  template: string,
  extra?: { technicianName?: string; companyName?: string; validadeOrcamentoFormatada?: string; recipientMode?: 'cliente' | 'tecnico' }
): string {
  let message = template;

  const fullAddress = client.address
    ? `${client.address}${client.address_number ? ', ' + client.address_number : ''}${client.address_complement ? ' - ' + client.address_complement : ''}${client.bairro ? ', Bairro ' + client.bairro : ''}${client.cidade ? ', ' + client.cidade : ''}${client.estado ? ' - ' + client.estado : ''}${client.cep ? ', CEP ' + client.cep : ''}`
    : 'Endereço não informado';

  const mapsQueryParts = [
    client.address,
    client.address_number,
    client.bairro,
    client.cidade,
    client.estado,
    client.cep,
  ].filter(p => p && String(p).trim() !== '');
  const mapsLink =
    mapsQueryParts.length > 0
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQueryParts.join(', '))}`
      : 'Endereço não informado';

  const clientContact = client.phone?.trim()
    ? formatPhone(client.phone)
    : client.social_handle?.trim()
      ? (client.social_handle.trim().startsWith('@') ? client.social_handle.trim() : `@${client.social_handle.trim()}`)
      : 'Não informado';

  const paymentLabel =
    (service.payment_method && (PAYMENT_LABELS[service.payment_method] || service.payment_method)) ||
    (client.payment_pref && client.payment_pref !== 'Ainda não definido' ? client.payment_pref : 'A combinar');

  const ITEM_TYPE_LABELS: Record<string, string> = {
    estofado: 'Estofado',
    tapete: 'Tapete',
    carpete: 'Carpete',
    colchao: 'Colchão',
    tecido: 'Tecido',
  };

  const formattedItemNames = (service.items || [])
    .map(i => {
      const baseName = i.description?.trim() || ITEM_TYPE_LABELS[(i.type || '').toLowerCase()] || i.type || '';
      if (!baseName) return '';
      if (extra?.recipientMode === 'tecnico' && i.service_type?.trim()) {
        return `${baseName} (${i.service_type.trim()})`;
      }
      return baseName;
    })
    .filter(Boolean);
  const itemsLabel = formattedItemNames.join(', ');

  const isRework =
    service.status === 'retrabalho' ||
    service.status === 'retrabalho_agendado' ||
    !!service.rework_reason;

  const isAutoReworkTechNote = (text: string) =>
    /^RETRABALHO\s+(referente ao serviço #\d+|—\s*Item\(ns\):)/i.test(text.trim());
  const isAutoReworkInternalNote = (text: string) =>
    /^Retrabalho\s+(do serviço original #\d+|referente ao\(s\) item\(ns\):)/i.test(text.trim());

  const cleanTechNotes =
    service.technician_notes &&
    service.technician_notes !== 'Não disponível para orçamentos'
      ? service.technician_notes.trim()
      : '';
  const cleanInternalNotes = service.internal_notes?.trim() || '';

  const serviceNotesParts: string[] = [];

  if (isRework) {
    const reworkHeader = itemsLabel
      ? `RETRABALHO — Item(ns): ${itemsLabel}`
      : 'RETRABALHO';
    const reasonText = service.rework_reason?.trim();
    serviceNotesParts.push(
      reasonText ? `${reworkHeader} | Motivo: ${reasonText}` : reworkHeader
    );

    if (cleanTechNotes && !isAutoReworkTechNote(cleanTechNotes)) {
      serviceNotesParts.push(cleanTechNotes);
    }
    if (cleanInternalNotes && !isAutoReworkInternalNote(cleanInternalNotes)) {
      serviceNotesParts.push(cleanInternalNotes);
    }
  } else {
    if (cleanTechNotes) serviceNotesParts.push(cleanTechNotes);
    if (cleanInternalNotes) serviceNotesParts.push(cleanInternalNotes);
  }

  const itemObsParts = (service.items || [])
    .map(i =>
      i.observations?.trim()
        ? `${i.description?.trim() || ITEM_TYPE_LABELS[(i.type || '').toLowerCase()] || i.type}: ${i.observations.trim()}`
        : ''
    )
    .filter(Boolean);
  serviceNotesParts.push(...itemObsParts);

  const serviceNotes = serviceNotesParts.length > 0 ? serviceNotesParts.join(' | ') : 'Sem observações';

  const accessNotes = client.access_notes?.trim() || 'Sem observações de acesso';

  const parsedScheduledDate = service.scheduled_at ? new Date(service.scheduled_at) : null;
  const hasValidScheduledDate = Boolean(parsedScheduledDate && !isNaN(parsedScheduledDate.getTime()));

  const replacements: Record<string, string> = {
    '{nome_cliente}': client.name || '',
    '{telefone_cliente}': clientContact,
    '{data_servico}': hasValidScheduledDate ? format(parsedScheduledDate!, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : '',
    '{hora_servico}': hasValidScheduledDate ? format(parsedScheduledDate!, 'HH:mm') : '',
    '{tecnico_responsavel}': extra?.technicianName || 'ainda a definir',
    '{itens_servico}': itemsLabel,
    '{valor_total}': service.total_price !== undefined ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.total_price) : '',
    '{forma_pagamento}': paymentLabel,
    '{nome_empresa}': (extra?.companyName && extra.companyName.trim()) || 'Nossa Empresa',
    '{endereco_cliente}': fullAddress,
    '{link_maps}': mapsLink,
    '{observacoes_acesso}': accessNotes,
    '{observacoes_servico}': serviceNotes,
    '{validade_orcamento}': extra?.validadeOrcamentoFormatada || '',

    // Legacy support
    '{{nome}}': client.name || '',
    '{{data}}': hasValidScheduledDate ? format(parsedScheduledDate!, 'dd/MM/yyyy', { locale: ptBR }) : '',
    '{{hora}}': hasValidScheduledDate ? format(parsedScheduledDate!, 'HH:mm') : '',
    '{{endereco}}': fullAddress,
    '{{servico}}': service.items ? service.items.map(i => i.description || i.type).join(', ') : '',
    '{{valor}}': service.total_price !== undefined ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.total_price) : '',
  };

  Object.entries(replacements).forEach(([key, value]) => {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    message = message.replace(new RegExp(escapedKey, 'g'), () => value);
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

export function getWhatsAppLink(phone?: string, message?: string) {
  const cleanPhone = (phone || '').replace(/\D/g, '');
  if (!cleanPhone) return '';
  // Telefone brasileiro com DDI 55 tem 12 ou 13 dígitos; 10-11 dígitos (incluindo DDD 55/RS) precisam do prefixo 55
  const hasCountryCode = cleanPhone.length >= 12 && cleanPhone.startsWith('55');
  const prefix = hasCountryCode ? '' : '55';
  const baseUrl = `https://wa.me/${prefix}${cleanPhone}`;
  return message ? `${baseUrl}?text=${message}` : baseUrl;
}

