import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Client, Service, TeamMember, AppSettings } from '../types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency, formatPhone, getClientAddressFields, groupAddressFieldsIntoRows } from './formatters';
import { isTapeteItem } from './itemRules';
import { isFiadoPayment } from './financialCompetence';

export function getServiceTypeLabel(type?: string, items?: { type?: string; service_type?: string }[]): string {
  if (items && items.length > 0) {
    const firstItemServiceType = items.find(i => i.service_type)?.service_type;
    if (firstItemServiceType) {
      const clean = firstItemServiceType.toLowerCase().trim();
      if (clean === 'limpeza') return 'Limpeza';
      if (clean === 'lavagem' || clean === 'lavagem_tapete') return 'Lavagem de Tapete';
      if (clean === 'coleta_entrega' || clean === 'coleta' || clean === 'entrega') return 'Coleta / Entrega';
      if (clean === 'impermeabilizacao' || clean === 'impermeabilização') return 'Impermeabilização';
      return firstItemServiceType.trim();
    }
  }
  if (type) {
    const clean = type.toLowerCase().trim();
    if (clean === 'limpeza') return 'Limpeza';
    if (clean === 'lavagem' || clean === 'lavagem_tapete') return 'Lavagem de Tapete';
    if (clean === 'coleta_entrega' || clean === 'coleta' || clean === 'entrega') return 'Coleta / Entrega';
    if (clean === 'impermeabilizacao' || clean === 'impermeabilização') return 'Impermeabilização';
    return type.trim();
  }
  if (items && items.length > 0) {
    if (items.every(i => isTapeteItem(i))) {
      return 'Lavagem de Tapete';
    }
    if (items.some(i => i.type === 'impermeabilizacao' || i.service_type === 'impermeabilizacao')) {
      return 'Impermeabilização';
    }
  }
  return 'Limpeza';
}

export function getPaymentMethodLabel(method?: string, installments?: number): string {
  if (!method) return 'Não especificado';
  const clean = method.toLowerCase();
  if (clean.includes('pix')) return 'PIX';
  if (clean.includes('dinheiro')) return 'Dinheiro';
  if (clean.includes('debito') || clean.includes('débito')) return 'Cartão de Débito';
  if (clean.includes('credito') || clean.includes('crédito')) {
    return installments && installments > 1 ? `Cartão de Crédito (${installments}x)` : 'Cartão de Crédito à Vista';
  }
  if (clean.includes('garantia')) return 'Garantia (Sem Custo Adicional)';
  return method;
}

export function getItemServiceTypeLabel(item?: { type?: string; service_type?: string; on_site_wash?: boolean } | null, fallbackServiceType?: string): string {
  const isRug = (item?.type || '').toLowerCase().trim() === 'tapete';
  const rugLabel = item?.on_site_wash
    ? 'Lavagem de Tapete (Lavado no Local)'
    : 'Lavagem de Tapete (Coletado p/ Lavanderia)';
  if (item?.service_type) {
    const clean = item.service_type.toLowerCase().trim();
    if (clean === 'limpeza') return 'Limpeza';
    if (clean === 'lavagem_tapete') return rugLabel;
    if (clean === 'lavagem') return isRug ? rugLabel : 'Lavagem';
    if (clean === 'coleta_entrega' || clean === 'coleta' || clean === 'entrega') return 'Coleta / Entrega';
    if (clean === 'impermeabilizacao' || clean === 'impermeabilização') return 'Impermeabilização';
    return item.service_type.trim();
  }
  if (item?.type) {
    const clean = item.type.toLowerCase().trim();
    if (clean === 'tapete') return rugLabel;
    if (clean === 'impermeabilizacao' || clean === 'impermeabilização') return 'Impermeabilização';
  }
  if (fallbackServiceType) {
    const clean = fallbackServiceType.toLowerCase().trim();
    if (clean === 'limpeza') return 'Limpeza';
    if (clean === 'lavagem_tapete') return rugLabel;
    if (clean === 'lavagem') return isRug ? rugLabel : 'Lavagem';
    if (clean === 'coleta_entrega' || clean === 'coleta' || clean === 'entrega') return 'Coleta / Entrega';
    if (clean === 'impermeabilizacao' || clean === 'impermeabilização') return 'Impermeabilização';
    return fallbackServiceType.trim();
  }
  return 'Limpeza';
}

export function getReceiptWarrantyTexts(settings?: AppSettings): {
  warrantyDays: number;
  ventilationHours: number;
  warrantyLine: string;
  ventilationLine: string;
  combinedText: string;
} {
  const warrantyDays = Math.max(0, Number(settings?.technicalWarrantyDays ?? 7) || 0);
  const ventilationHours = Math.max(0, Number(settings?.dryingVentilationHours ?? 6) || 0);

  const daysLabel = warrantyDays === 1 ? '1 dia' : `${warrantyDays} dias`;
  const hoursLabel = ventilationHours === 1 ? '1 hora' : `${ventilationHours} horas`;

  const warrantyLine = `${daysLabel} para contestação de serviços.`;
  const ventilationLine = `Recomenda-se manter o ambiente bem ventilado por ${hoursLabel} após o término do serviço para secagem completa do item.`;
  const combinedText = `${warrantyLine} ${ventilationLine}`;

  return { warrantyDays, ventilationHours, warrantyLine, ventilationLine, combinedText };
}

export function formatReceiptWhatsAppMessage(
  client?: Client | null,
  settings?: AppSettings,
  service?: Service | null
): string {
  const companyName = (settings?.companyName && settings.companyName.trim()) || 'Nossa Empresa';
  const receiptNumber = service?.id ? `REC-${String(service.id).padStart(5, '0')}` : '';
  const clientName = client?.name ? `Cliente: ${client.name}` : '';
  const itemsList =
    service?.items && service.items.length > 0
      ? `Itens:\n${service.items.map(i => `• ${i.description || i.type}`).join('\n')}`
      : '';
  const totalFormatted =
    service?.total_price !== undefined
      ? `Valor Total: R$ ${formatCurrency(service.total_price)}`
      : '';
  const paymentLine = service?.payment_method
    ? `Forma de Pagamento: ${service.payment_method}${service.payment_installments && service.payment_installments > 1 ? ` (${service.payment_installments}x)` : ''}`
    : '';

  const details = [receiptNumber ? `Recibo Nº ${receiptNumber}` : '', clientName, itemsList, totalFormatted, paymentLine]
    .filter(Boolean)
    .join('\n');

  return `Recibo de execução de serviço${details ? `\n\n${details}` : ''}

Agradecemos pela preferência e confiança em nossos serviços!

Atenciosamente,
${companyName}`;
}

export async function generateReceiptPDFDoc(
  service: Service,
  client: Client,
  teamMember?: TeamMember | null,
  settings?: AppSettings
): Promise<jsPDF> {
  const doc = new jsPDF('p', 'pt', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  
  let currentY = margin;

  const companyName = (settings?.companyName && settings.companyName.trim()) || 'Nossa Empresa';
  const companySlogan = settings?.companySlogan !== undefined ? settings.companySlogan : 'Higienização e Limpeza Especializada';
  const receiptNum = `REC-${String(service.id || 0).padStart(5, '0')}`;
  
  const completionDate = service.finished_at || service.payment_date || service.scheduled_at || new Date();
  const dayFormatted = format(new Date(completionDate), "dd/MM/yyyy", { locale: ptBR });
  const timeFormatted = format(new Date(completionDate), "HH:mm", { locale: ptBR });
  
  const isConcluido = service.status === 'concluido';
  const isFiado = isFiadoPayment(service.payment_method);
  const isPaid = isConcluido && !isFiado;
  const serviceTypeLabel = getServiceTypeLabel(service.type, service.items);
  const paymentLabel = getPaymentMethodLabel(service.payment_method, service.payment_installments);

  const travelFee = Number((service as any).travel_fee || (service as any).deslocamento || 0) ||
    Number((service.extra_fees as any[])?.find(f => f.name?.toLowerCase().includes('deslocamento'))?.value ||
           (service.extra_fees as any[])?.find(f => f.name?.toLowerCase().includes('deslocamento'))?.amount || 0) ||
    0;

  const parkingFee = service.extra_fees
    ?.filter((f: any) => f.name?.toLowerCase().includes('estacionamento'))
    .reduce((sum: number, f: any) => sum + Number((f as any).amount || (f as any).value || 0), 0) || 0;

  const otherExtraFees = service.extra_fees
    ?.filter((f: any) => {
      const n = (f.name || '').toLowerCase();
      return !n.includes('deslocamento') && !n.includes('estacionamento');
    })
    .reduce((sum: number, f: any) => sum + Number((f as any).amount || (f as any).value || 0), 0) || 0;

  const discount = service.discount || 0;

  const subtotal = service.items && service.items.length > 0
    ? service.items.reduce((sum, item) => sum + (item.price || 0), 0)
    : Math.max(0, (service.total_price || 0) - travelFee - parkingFee - otherExtraFees + discount);

  const discountPercent =
    discount > 0
      ? (service.discount_percent !== undefined && service.discount_percent !== null && service.discount_percent > 0
          ? Number(service.discount_percent)
          : subtotal > 0
            ? Number(((discount / subtotal) * 100).toFixed(2))
            : 0)
      : 0;

  const discountPercentLabel = discountPercent > 0
    ? ` (${discountPercent.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%)`
    : '';

  const receiptTotal = Number((Math.max(0, subtotal - discount) + travelFee + parkingFee + otherExtraFees).toFixed(2));

  // 1. Top Decorative Bar
  doc.setFillColor(30, 58, 138); // blue-900
  doc.rect(margin, currentY, contentWidth, 4, 'F');
  currentY += 14;

  // 2. Company Header
  const headerStartY = currentY;
  let textStartX = margin;

  if (settings?.logoUrl) {
    try {
      const imgFmt = settings.logoUrl.startsWith('data:image/jpeg') || settings.logoUrl.startsWith('data:image/jpg')
        ? 'JPEG'
        : settings.logoUrl.startsWith('data:image/webp')
          ? 'WEBP'
          : 'PNG';
      doc.addImage(settings.logoUrl, imgFmt, margin, currentY, 48, 48);
      textStartX = margin + 58;
    } catch {
      textStartX = margin;
    }
  }

  // Company Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(30, 58, 138); // Navy blue
  doc.text(companyName, textStartX, currentY + 12);

  if (companySlogan) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text(companySlogan, textStartX, currentY + 22);
  }

  // CNPJ / CPF da Empresa
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59); // Slate-800
  doc.text('CNPJ / CPF da Empresa:', textStartX, currentY + 32);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(settings?.companyCnpj || 'Não cadastrado', textStartX + 96, currentY + 32);

  // Telefone Comercial
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Telefone Comercial:', textStartX, currentY + 42);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(settings?.companyPhone ? formatPhone(settings.companyPhone) : 'Não informado', textStartX + 80, currentY + 42);

  // WhatsApp Comercial
  const whatsappNum = settings?.companyWhatsapp || settings?.companyPhone;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('WhatsApp Comercial:', textStartX, currentY + 52);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(whatsappNum ? formatPhone(whatsappNum) : 'Não informado', textStartX + 88, currentY + 52);

  if (settings?.companyEmail || settings?.companyAddress) {
    const contactParts = [
      settings?.companyEmail ? `E-mail: ${settings.companyEmail}` : '',
      settings?.companyAddress || settings?.companyCity || ''
    ].filter(Boolean).join(' • ');

    if (contactParts) {
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(contactParts, textStartX, currentY + 62);
    }
  }

  // Receipt Identification Box on Top Right
  const badgeWidth = 165;
  const badgeX = pageWidth - margin - badgeWidth;
  doc.setFillColor(241, 245, 249); // slate-100
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(1);
  doc.roundedRect(badgeX, headerStartY, badgeWidth, 62, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text(isConcluido ? 'RECIBO DE PAGAMENTO' : 'RECIBO DE SERVIÇO', badgeX + badgeWidth / 2, headerStartY + 15, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(220, 38, 38); // Red emphasis for ID
  doc.text(`Nº ${receiptNum}`, badgeX + badgeWidth / 2, headerStartY + 32, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(5, 150, 105); // Emerald-600
  doc.text(`${isConcluido ? 'Conclusão' : 'Emissão'}: ${dayFormatted}`, badgeX + badgeWidth / 2, headerStartY + 48, { align: 'center' });

  currentY = Math.max(headerStartY + 74, textStartX !== margin ? headerStartY + 68 : headerStartY + 60);

  // Divider Line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 12;

  // 3. Client & Service Info Box (com endereço separado por campos)
  const pdfAddressFields = getClientAddressFields(client);
  const pdfAddressRows = groupAddressFieldsIntoRows(pdfAddressFields);
  const addressRowCount = Math.max(1, pdfAddressRows.length);
  const topRowsCount = client.cpf_cnpj ? 3 : 2;
  const infoBoxHeight = 28 + topRowsCount * 14 + 10 + addressRowCount * 13 + 6;

  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, currentY, contentWidth, infoBoxHeight, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text('DADOS DO CLIENTE & DETALHES DO ATENDIMENTO', margin + 10, currentY + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(30, 41, 59);

  const col1X = margin + 10;
  const col2X = margin + contentWidth * 0.52;
  const col1MaxW = col2X - col1X - 10;
  const col2MaxW = margin + contentWidth - col2X - 10;
  let cY = currentY + 28;

  // Row 1: Cliente | Dia de Conclusão
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Cliente:', col1X, cY);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(client.name || 'Cliente', col1MaxW - 40)[0] || '', col1X + 40, cY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 58, 138);
  const dateLabel = isConcluido ? 'Dia de Conclusão:' : 'Data de Emissão:';
  doc.text(dateLabel, col2X, cY);
  const dateLblW = doc.getTextWidth(dateLabel) + 4;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105); // Emerald-600
  doc.text(dayFormatted, col2X + dateLblW, cY);

  // Row 2: Telefone | Técnico
  cY += 14;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Telefone:', col1X, cY);
  doc.setFont('helvetica', 'normal');
  doc.text(client.phone ? formatPhone(client.phone) : 'Não informado', col1X + 44, cY);

  doc.setFont('helvetica', 'bold');
  doc.text('Técnico:', col2X, cY);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(teamMember?.name || `${companyName} - Equipe Técnica`, col2MaxW - 42)[0] || '', col2X + 42, cY);

  // Row 3 (opcional): CPF/CNPJ
  if (client.cpf_cnpj) {
    cY += 14;
    doc.setFont('helvetica', 'bold');
    doc.text('CPF/CNPJ:', col1X, cY);
    doc.setFont('helvetica', 'normal');
    doc.text(client.cpf_cnpj, col1X + 50, cY);
  }

  // Divisória sutil antes dos campos de endereço
  cY += 6;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(col1X, cY, margin + contentWidth - 10, cY);
  cY += 11;

  if (pdfAddressRows.length > 0) {
    pdfAddressRows.forEach(([leftField, rightField], rowIdx) => {
      if (rowIdx > 0) cY += 13;
      const leftLabel = `${leftField.label}:`;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(leftLabel, col1X, cY);
      const leftLblW = doc.getTextWidth(leftLabel) + 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const leftAvailW = rightField ? col1MaxW - leftLblW : contentWidth - 20 - leftLblW;
      doc.text(doc.splitTextToSize(leftField.value, Math.max(40, leftAvailW))[0] || '', col1X + leftLblW, cY);

      if (rightField) {
        const rightLabel = `${rightField.label}:`;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(rightLabel, col2X, cY);
        const rightLblW = doc.getTextWidth(rightLabel) + 4;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text(doc.splitTextToSize(rightField.value, Math.max(40, col2MaxW - rightLblW))[0] || '', col2X + rightLblW, cY);
      }
    });
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Endereço:', col1X, cY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text('Endereço não informado', col1X + 48, cY);
  }

  currentY += infoBoxHeight + 10;

  // 4. Executed Services Table (com Tipo de Serviço ao lado de Item / Serviço Executado)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text('SERVIÇOS EXECUTADOS', margin, currentY);
  currentY += 6;

  const tableRows: any[] = [];
  let itemsSubtotal = 0;

  (service.items || []).forEach((item, index) => {
    itemsSubtotal += item.price;
    tableRows.push([
      String(index + 1).padStart(2, '0'),
      item.description,
      getItemServiceTypeLabel(item, service.type),
      `R$ ${formatCurrency(item.price)}`
    ]);
  });

  if (tableRows.length === 0) {
    tableRows.push(['01', 'Serviço Concluído', serviceTypeLabel, `R$ ${formatCurrency(service.total_price)}`]);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Item / Serviço Executado', 'Tipo de Serviço', 'Valor']],
    body: tableRows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left'
    },
    columnStyles: {
      0: { cellWidth: 25, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 120 },
      3: { cellWidth: 90, halign: 'right', fontStyle: 'bold' }
    },
    margin: { left: margin, right: margin }
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // 5. Financial Breakdown & Payment Highlight Box
  const summaryBoxWidth = 260;
  const summaryBoxX = pageWidth - margin - summaryBoxWidth;

  // Bloco opcional de Observações da Execução / Itens não executados
  const notExecItems = Array.isArray(service.not_executed_items) ? service.not_executed_items : [];
  const finishObsText = (service.finish_observations || '').trim();
  if (notExecItems.length > 0 || finishObsText) {
    const obsLines: string[] = [];
    if (notExecItems.length > 0) {
      obsLines.push(`Itens não executados (removidos da cobrança): ${notExecItems.map(i => i.description).join(', ')}`);
    }
    if (finishObsText) {
      obsLines.push(`Motivo / Observações: ${finishObsText}`);
    }
    const wrappedObs = doc.splitTextToSize(obsLines.join('\n'), contentWidth - 20);
    const obsBoxHeight = Math.max(36, 20 + wrappedObs.length * 10);

    if (currentY + obsBoxHeight > pageHeight - 170) {
      doc.addPage();
      currentY = 40;
    }

    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.roundedRect(margin, currentY, contentWidth, obsBoxHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(146, 64, 14);
    doc.text('OBSERVAÇÕES DA EXECUÇÃO', margin + 10, currentY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(wrappedObs, margin + 10, currentY + 25);

    currentY += obsBoxHeight + 12;
  }

  const summaryStartY = currentY;
  const warrantyTexts = getReceiptWarrantyTexts(settings);
  const leftBoxWidth = contentWidth - summaryBoxWidth - 14;

  const extraRowsCount =
    (discount > 0 ? 1 : 0) +
    (travelFee > 0 ? 1 : 0) +
    (parkingFee > 0 ? 1 : 0) +
    (otherExtraFees > 0 ? 1 : 0);
  const rightMinHeight = Math.max(90, 74 + extraRowsCount * 12);

  // Pré-calcula linhas do box esquerdo para garantir altura suficiente sem sobreposição
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isPaid ? 7.5 : 8);
  const declarationText = `Declaramos para os devidos fins ter recebido de ${client.name || 'Cliente'} a quantia líquida estipulada neste recibo, referente à prestação integral dos serviços descritos neste documento (${serviceTypeLabel}), conferindo-lhe plena, geral e irrevogável quitação.`;
  const splitDec = isPaid ? doc.splitTextToSize(declarationText, leftBoxWidth - 20) : [];
  const warrantyNoteStr = `• ${warrantyTexts.warrantyLine}\n• ${warrantyTexts.ventilationLine}`;
  const splitNotes = doc.splitTextToSize(warrantyNoteStr, leftBoxWidth - 20);
  const warrantyHeaderYOffset = isPaid ? 26 + splitDec.length * 9 + 10 : 22;
  const leftMinHeight = warrantyHeaderYOffset + 12 + splitNotes.length * (isPaid ? 9 : 10) + 10;
  const summaryBoxHeight = Math.max(rightMinHeight, leftMinHeight);

  // Left Note / Declaration Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, summaryStartY, leftBoxWidth, summaryBoxHeight, 4, 4, 'FD');

  if (isPaid) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text('DECLARAÇÃO DE QUITAÇÃO', margin + 10, summaryStartY + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(splitDec, margin + 10, summaryStartY + 26);

    // Garantia Técnica & Orientações de Secagem
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text('GARANTIA TÉCNICA:', margin + 10, summaryStartY + warrantyHeaderYOffset);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(splitNotes, margin + 10, summaryStartY + warrantyHeaderYOffset + 11);
  } else {
    // Para serviços não concluídos: apenas Garantia Técnica
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text('GARANTIA TÉCNICA:', margin + 10, summaryStartY + warrantyHeaderYOffset);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(splitNotes, margin + 10, summaryStartY + warrantyHeaderYOffset + 14);
  }

  // Right Side: Financial Totals
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(summaryBoxX, summaryStartY, summaryBoxWidth, summaryBoxHeight, 4, 4, 'FD');

  let sY = summaryStartY + 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal dos Itens:', summaryBoxX + 10, sY);
  doc.text(`R$ ${formatCurrency(subtotal)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });

  if (discount > 0) {
    sY += 12;
    doc.setTextColor(220, 38, 38);
    doc.text(`Desconto Aplicado${discountPercentLabel}:`, summaryBoxX + 10, sY);
    doc.text(`- R$ ${formatCurrency(discount)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  if (travelFee > 0) {
    sY += 12;
    doc.setTextColor(30, 58, 138);
    doc.text('Deslocamento:', summaryBoxX + 10, sY);
    doc.text(`+ R$ ${formatCurrency(travelFee)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  if (parkingFee > 0) {
    sY += 12;
    doc.setTextColor(30, 58, 138);
    doc.text('Taxa de Estacionamento:', summaryBoxX + 10, sY);
    doc.text(`+ R$ ${formatCurrency(parkingFee)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  if (otherExtraFees > 0) {
    sY += 12;
    doc.setTextColor(30, 58, 138);
    doc.text('Outras Taxas Extras:', summaryBoxX + 10, sY);
    doc.text(`+ R$ ${formatCurrency(otherExtraFees)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  // Highlight Box for Total Paid
  sY += 14;
  doc.setFillColor(16, 185, 129); // Emerald-500
  doc.roundedRect(summaryBoxX + 8, sY - 2, summaryBoxWidth - 16, 26, 3, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(isPaid ? 'VALOR TOTAL PAGO:' : isFiado ? 'VALOR EM ABERTO:' : 'VALOR TOTAL:', summaryBoxX + 14, sY + 14);
  doc.setFontSize(12);
  doc.text(`R$ ${formatCurrency(receiptTotal)}`, summaryBoxX + summaryBoxWidth - 14, sY + 15, { align: 'right' });

  sY += 34;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 58, 138);
  if (isPaid) {
    doc.text(`Forma de pagamento: ${paymentLabel} • Status: PAGO / QUITADO`, summaryBoxX + 10, sY);
  } else if (isConcluido && isFiado) {
    doc.text(`Forma de pagamento: Devendo/em aberto • Status: EM ABERTO / A RECEBER`, summaryBoxX + 10, sY);
  } else {
    doc.text('Forma de pagamento : ', summaryBoxX + 10, sY);
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.8);
    // Risco ao lado para preenchimento manual quando entregue em mãos
    const formaTextW = doc.getTextWidth('Forma de pagamento : ');
    doc.line(summaryBoxX + 10 + formaTextW + 2, sY, summaryBoxX + summaryBoxWidth - 14, sY);
  }

  currentY = summaryStartY + summaryBoxHeight + 12;

  // 6. Signatures Section (add new page if overflowing footer)
  if (currentY > pageHeight - 115) {
    doc.addPage();
    currentY = margin + 20;
  }
  const sigBoxY = Math.max(currentY, pageHeight - 110);
  const sigColWidth = (contentWidth - 40) / 2;

  // Prestador Signature
  doc.setDrawColor(148, 163, 184); // slate-400
  doc.setLineWidth(0.8);
  doc.line(margin, sigBoxY + 30, margin + sigColWidth, sigBoxY + 30);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(companyName, margin + sigColWidth / 2, sigBoxY + 42, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const prestadorSub = settings?.companyCnpj ? `CNPJ/CPF: ${settings.companyCnpj} • Prestador` : 'Assinatura / Carimbo do Prestador';
  doc.text(prestadorSub, margin + sigColWidth / 2, sigBoxY + 52, { align: 'center' });

  // Cliente Signature
  const sigClientX = pageWidth - margin - sigColWidth;
  doc.line(sigClientX, sigBoxY + 30, sigClientX + sigColWidth, sigBoxY + 30);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(client.name || 'Cliente', sigClientX + sigColWidth / 2, sigBoxY + 42, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Assinatura do Tomador / Cliente', sigClientX + sigColWidth / 2, sigBoxY + 52, { align: 'center' });

  // 7. Footer line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(margin, pageHeight - 24, pageWidth - margin, pageHeight - 24);

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(`${companyName} • Gestão Profissional de Serviços • ${isConcluido ? 'Concluído em' : 'Emitido em'} ${dayFormatted} às ${timeFormatted}`, margin, pageHeight - 14);
  doc.text(`Recibo #${receiptNum}`, pageWidth - margin, pageHeight - 14, { align: 'right' });

  return doc;
}
