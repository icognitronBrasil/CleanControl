import { db } from '../lib/db';
import { WhatsAppTemplate, WhatsAppTemplateRecipient } from '../types';

export const DEFAULT_WHATSAPP_TEMPLATES: Omit<WhatsAppTemplate, 'id'>[] = [
  // Modelos para Cliente
  {
    name: 'Confirmação de Agendamento',
    recipient: 'cliente',
    content:
      'Olá, {nome_cliente}! Tudo bem? Gostaríamos de confirmar seu agendamento para o dia {data_servico} às {hora_servico}. O técnico responsável pelo serviço será {tecnico_responsavel}. Nos vemos em breve!',
    variables: ['nome_cliente', 'data_servico', 'hora_servico', 'tecnico_responsavel'],
  },
  {
    name: 'Envio de Orçamento',
    recipient: 'cliente',
    content:
      'Olá, {nome_cliente}! Segue o orçamento para o serviço de {itens_servico}. Valor total: {valor_total}. Ficamos no aguardo de sua confirmação para prosseguirmos com o agendamento! Atenciosamente, {nome_empresa}.',
    variables: ['nome_cliente', 'itens_servico', 'valor_total', 'nome_empresa'],
  },
  {
    name: 'Agradecimento & Avaliação',
    recipient: 'cliente',
    content:
      'Olá, {nome_cliente}! Gostou do nosso serviço de {itens_servico}? Agradecemos a confiança na {nome_empresa}! Se puder, avalie nosso atendimento. Sua opinião é muito importante para nós!',
    variables: ['nome_cliente', 'itens_servico', 'nome_empresa'],
  },
  {
    name: 'Lembrete de Serviço',
    recipient: 'cliente',
    content:
      'Olá, {nome_cliente}! Passando para lembrar que seu serviço está agendado para amanhã, {data_servico}, às {hora_servico}. Caso precise reagendar, por favor nos avise com antecedência. Obrigado!',
    variables: ['nome_cliente', 'data_servico', 'hora_servico'],
  },
  // Modelos para Técnico
  {
    name: 'Ordem de Serviço (Técnico)',
    recipient: 'tecnico',
    content:
      'Olá, {tecnico_responsavel}! Segue os dados do serviço agendado:\n\n📅 Data: {data_servico} às {hora_servico}\n👤 Cliente: {nome_cliente}\n📞 Contato: {telefone_cliente}\n📍 Endereço: {endereco_cliente}\n🗺️ Mapa: {link_maps}\n🛋️ Serviços: {itens_servico}\n💰 Valor: {valor_total} ({forma_pagamento})\n🔑 Acesso: {observacoes_acesso}\n📝 Observações: {observacoes_servico}\n\nBom trabalho! - {nome_empresa}',
    variables: [
      'tecnico_responsavel',
      'data_servico',
      'hora_servico',
      'nome_cliente',
      'telefone_cliente',
      'endereco_cliente',
      'link_maps',
      'itens_servico',
      'valor_total',
      'forma_pagamento',
      'observacoes_acesso',
      'observacoes_servico',
      'nome_empresa',
    ],
  },
  {
    name: 'Lembrete de Atendimento (Técnico)',
    recipient: 'tecnico',
    content:
      'Olá, {tecnico_responsavel}! Lembrete do seu atendimento agendado para {data_servico} às {hora_servico}.\n\n👤 Cliente: {nome_cliente} ({telefone_cliente})\n📍 Endereço: {endereco_cliente}\n🗺️ Mapa: {link_maps}\n🛋️ Serviços: {itens_servico}\n📝 Observações: {observacoes_servico}\n\nQualquer imprevisto, avise a equipe ({nome_empresa}).',
    variables: [
      'tecnico_responsavel',
      'data_servico',
      'hora_servico',
      'nome_cliente',
      'telefone_cliente',
      'endereco_cliente',
      'link_maps',
      'itens_servico',
      'observacoes_servico',
      'nome_empresa',
    ],
  },
  {
    name: 'Rota de Coleta / Entrega (Técnico)',
    recipient: 'tecnico',
    content:
      'Olá, {tecnico_responsavel}! Segue os dados da rota de coleta/entrega:\n\n📅 Data: {data_servico} às {hora_servico}\n👤 Cliente: {nome_cliente} ({telefone_cliente})\n📍 Endereço: {endereco_cliente}\n🗺️ Mapa: {link_maps}\n🧺 Itens: {itens_servico}\n🔑 Acesso: {observacoes_acesso}\n📝 Obs.: {observacoes_servico}',
    variables: [
      'tecnico_responsavel',
      'data_servico',
      'hora_servico',
      'nome_cliente',
      'telefone_cliente',
      'endereco_cliente',
      'link_maps',
      'itens_servico',
      'observacoes_acesso',
      'observacoes_servico',
    ],
  },
];

export function inferTemplateRecipient(template: Pick<WhatsAppTemplate, 'name' | 'recipient'>): WhatsAppTemplateRecipient {
  if (template.recipient === 'tecnico' || template.recipient === 'cliente') {
    return template.recipient;
  }
  const lower = (template.name || '').toLowerCase();
  if (
    lower.includes('técnico') ||
    lower.includes('tecnico') ||
    lower.includes('ordem de serviço') ||
    lower.includes('ordem de servico') ||
    lower.includes('rota de coleta')
  ) {
    return 'tecnico';
  }
  return 'cliente';
}

let activeSyncPromise: Promise<WhatsAppTemplate[]> | null = null;

/**
 * Deduplica modelos duplicados no IndexedDB (por nome normalizado + destinatário),
 * garante que modelos padrão de cliente e técnico existam sem duplicação,
 * e é seguro contra chamadas simultâneas (ex: React StrictMode).
 */
export async function syncAndDeduplicateWhatsAppTemplates(): Promise<WhatsAppTemplate[]> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    const existing = await db.templates.toArray();

    // 1. Se o banco estiver vazio, inserir todos os modelos padrão uma única vez
    if (existing.length === 0) {
      await db.templates.bulkAdd(DEFAULT_WHATSAPP_TEMPLATES);
      return await db.templates.toArray();
    }

    // 2. Normalizar destinatário e remover duplicados (mesmo nome + destinatário ou mesmo nome + conteúdo)
    const seenKeys = new Set<string>();
    const idsToDelete: number[] = [];
    const updates: Promise<any>[] = [];
    const kept: WhatsAppTemplate[] = [];

    for (const tpl of existing) {
      const recipient = inferTemplateRecipient(tpl);
      const normalizedName = (tpl.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const key = `${recipient}::${normalizedName}`;

      if (seenKeys.has(key)) {
        if (tpl.id !== undefined) {
          idsToDelete.push(tpl.id);
        }
        continue;
      }

      seenKeys.add(key);

      if (tpl.recipient !== recipient && tpl.id !== undefined) {
        updates.push(db.templates.update(tpl.id, { recipient }));
      }

      kept.push({ ...tpl, recipient });
    }

    if (idsToDelete.length > 0) {
      await db.templates.bulkDelete(idsToDelete);
    }
    if (updates.length > 0) {
      await Promise.all(updates);
    }

    // 3. Se não existir nenhum template para técnico ainda, semear os modelos padrão de técnico
    const hasTechnicianTemplate = kept.some(t => inferTemplateRecipient(t) === 'tecnico');
    if (!hasTechnicianTemplate) {
      const techDefaults = DEFAULT_WHATSAPP_TEMPLATES.filter(t => t.recipient === 'tecnico');
      const toAdd = techDefaults.filter(def => {
        const key = `tecnico::${def.name.trim().toLowerCase().replace(/\s+/g, ' ')}`;
        return !seenKeys.has(key);
      });
      if (toAdd.length > 0) {
        await db.templates.bulkAdd(toAdd);
      }
    }

    return await db.templates.toArray();
  })().finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}

export async function restoreDefaultWhatsAppTemplates(): Promise<WhatsAppTemplate[]> {
  await db.templates.clear();
  await db.templates.bulkAdd(DEFAULT_WHATSAPP_TEMPLATES);
  return await db.templates.toArray();
}
