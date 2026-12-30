/**
 * Regra de negócio centralizada:
 * Os únicos tipos de itens que entram no Fluxo de Tapetes (coleta, lavanderia,
 * Kanban de Tapetes, baixa de rotas e entrega) são exclusivamente TAPETES.
 * Carpetes, estofados, colchões, poltronas e demais itens são executados no local
 * e nunca entram no fluxo de tapetes.
 */
const normalizeItemText = (val?: string) =>
  (val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const isTapeteItem = (
  item?: { type?: string; description?: string; service_type?: string; on_site_wash?: boolean } | null
): boolean => {
  if (!item) return false;
  if (item.on_site_wash) return false;
  const type = normalizeItemText(item.type);
  if (type.includes('carpete')) return false;
  if (type === 'tapete' || type === 'tapetes') return true;

  const serviceType = normalizeItemText(item.service_type);
  if (serviceType === 'lavagem_tapete' || serviceType === 'lavagem de tapete') {
    return true;
  }

  if (type) return false;

  const desc = normalizeItemText(item.description);
  return desc.startsWith('tapete');
};

/**
 * Retorna true quando o registro é um orçamento de Lavagem de Tapete já aprovado
 * (todos os itens são tapetes, ou tipo 'lavagem' sem itens de estofado),
 * devendo aparecer diretamente em Coletas e Fila de Coletas (Agendar Lote de Coletas)
 * em vez da aba Orçamentos do modal Agendar Serviço.
 */
export const isApprovedRugBudgetForCollection = (
  service?: { status?: string; budget_stage?: string; type?: string; items?: Array<{ type?: string; description?: string; service_type?: string }> } | null
): boolean => {
  if (!service) return false;
  if (service.status !== 'orcamento' || (service.budget_stage !== 'liberado_agendamento' && service.budget_stage !== 'ja_aprovado')) return false;
  if (Array.isArray(service.items) && service.items.length > 0) {
    return service.items.every((item) => isTapeteItem(item));
  }
  return normalizeItemText(service.type) === 'lavagem';
};

/**
 * Extrai iniciais legíveis do nome do cliente (ex.: "Antonio Carlos" -> "AC", "Maria" -> "MA").
 */
export const getClientInitials = (name?: string): string => {
  const cleaned = (name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim();
  if (!cleaned) return 'CL';
  const words = cleaned
    .split(/\s+/)
    .filter(w => w.length > 0 && !['DE', 'DA', 'DO', 'DOS', 'DAS', 'E'].includes(w.toUpperCase()));
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const single = words[0] || cleaned;
  return single.slice(0, 2).toUpperCase().padEnd(2, 'X');
};

/**
 * Gera um código único legível para etiqueta/rastreio de tapetes recolhidos:
 * Formato padrão: Iniciais + Nº do Pedido + Sequência (ex.: AC-042-1).
 */
export const generateRugCode = (
  existingCodes?: Set<string>,
  options?: { clientName?: string; orderNumber?: number | string; sequence?: number }
): string => {
  const initials = getClientInitials(options?.clientName);
  const orderPart =
    options?.orderNumber !== undefined && options?.orderNumber !== null && String(options.orderNumber).trim() !== ''
      ? String(options.orderNumber).padStart(3, '0')
      : String(Math.floor(100 + Math.random() * 900));

  let seq = options?.sequence && options.sequence > 0 ? options.sequence : 1;
  for (let attempt = 0; attempt < 99; attempt++) {
    const code = `${initials}-${orderPart}-${seq}`;
    if (!existingCodes || !existingCodes.has(code)) {
      existingCodes?.add(code);
      return code;
    }
    seq++;
  }
  const fallback = `${initials}-${orderPart}-${Date.now().toString().slice(-3)}`;
  existingCodes?.add(fallback);
  return fallback;
};
