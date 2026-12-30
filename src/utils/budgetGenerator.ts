import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addDays, format, isPast } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AppSettings, Client, Service, ServiceItem } from '../types';
import { formatCurrency, formatPhone, getClientAddressFields, groupAddressFieldsIntoRows } from './formatters';
import { getItemServiceTypeLabel, getServiceTypeLabel } from './receiptGenerator';
import { isTapeteItem } from './itemRules';

export interface BudgetFinancialSummary {
  budgetNumber: string;
  createdAt: Date;
  expiresAt: Date;
  isExpired: boolean;
  createdDateStr: string;
  createdTimeStr: string;
  expiresDateStr: string;
  subtotal: number;
  discount: number;
  discountPercent: number;
  discountPercentLabel: string;
  travelFee: number;
  parkingFee: number;
  otherExtraFees: number;
  total: number;
  addressParts: string;
}

export function getBudgetItemDetailLines(item: ServiceItem): string[] {
  const details: string[] = [];

  if (isTapeteItem(item) && item.fabric_type && item.fabric_type.trim()) {
    const trimmedFabric = item.fabric_type.trim();
    const normFabric = trimmedFabric
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const normDesc = (item.description || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (normFabric !== 'geral' && !normDesc.includes(normFabric)) {
      details.push(`Tecido: ${trimmedFabric}`);
    }
  }

  const w = Number(item.width) || 0;
  const l = Number(item.length) || 0;
  const unitPrice = Number(item.unit_price) || 0;
  const qty = Number(item.quantity) || 1;

  if (w > 0 && l > 0) {
    const area = Number((w * l).toFixed(2));
    const dimText = `${w.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}m × ${l.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}m (${area.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²)`;
    if (unitPrice > 0) {
      details.push(`${dimText} • R$ ${formatCurrency(unitPrice)}/m²`);
    } else {
      details.push(dimText);
    }
  } else if (qty > 1 || unitPrice > 0) {
    if (unitPrice > 0) {
      details.push(`Qtd: ${qty} × R$ ${formatCurrency(unitPrice)}`);
    } else if (qty > 1) {
      details.push(`Qtd: ${qty}`);
    }
  }

  if (item.observations && item.observations.trim()) {
    details.push(`Obs: ${item.observations.trim()}`);
  }

  return details;
}

export function computeBudgetFinancialSummary(
  budget: Service,
  client: Client,
  settings?: AppSettings
): BudgetFinancialSummary {
  const budgetNumber = `ORC-${String(budget.id || 0).padStart(5, '0')}`;
  const createdAt = budget.created_at ? new Date(budget.created_at) : new Date();
  const expirationDays = settings?.budgetExpirationDays ?? 15;
  const expiresAt = budget.expires_at ? new Date(budget.expires_at) : addDays(createdAt, expirationDays);
  const isExpired = isPast(expiresAt);

  const createdDateStr = format(createdAt, 'dd/MM/yyyy', { locale: ptBR });
  const createdTimeStr = format(createdAt, 'HH:mm', { locale: ptBR });
  const expiresDateStr = format(expiresAt, 'dd/MM/yyyy', { locale: ptBR });

  const travelFee =
    Number((budget as any).travel_fee || (budget as any).deslocamento || 0) ||
    Number(
      (budget.extra_fees as any[])?.find((f) => f.name?.toLowerCase().includes('deslocamento'))?.value ||
        (budget.extra_fees as any[])?.find((f) => f.name?.toLowerCase().includes('deslocamento'))?.amount ||
        0
    ) ||
    0;

  const parkingFee =
    budget.extra_fees
      ?.filter((f: any) => f.name?.toLowerCase().includes('estacionamento'))
      .reduce((sum: number, f: any) => sum + Number((f as any).amount || (f as any).value || 0), 0) || 0;

  const otherExtraFees =
    budget.extra_fees
      ?.filter((f: any) => {
        const n = (f.name || '').toLowerCase();
        return !n.includes('deslocamento') && !n.includes('estacionamento');
      })
      .reduce((sum: number, f: any) => sum + Number((f as any).amount || (f as any).value || 0), 0) || 0;

  const discount = Number(budget.discount || 0);

  const subtotal =
    budget.items && budget.items.length > 0
      ? budget.items.reduce((sum, item) => sum + (Number(item.price) || 0), 0)
      : Math.max(0, (budget.total_price || 0) - travelFee - parkingFee - otherExtraFees + discount);

  const discountPercent =
    discount > 0
      ? budget.discount_percent !== undefined && budget.discount_percent !== null && budget.discount_percent > 0
        ? Number(budget.discount_percent)
        : subtotal > 0
          ? Number(((discount / subtotal) * 100).toFixed(2))
          : 0
      : 0;

  const discountPercentLabel =
    discountPercent > 0
      ? ` (${discountPercent.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%)`
      : '';

  const total = Number((Math.max(0, subtotal - discount) + travelFee + parkingFee + otherExtraFees).toFixed(2));

  const addressParts = [
    client.address,
    client.address_number ? `nº ${client.address_number}` : '',
    client.address_complement,
    client.bairro ? `Bairro ${client.bairro}` : '',
    client.cidade ? `${client.cidade}${client.estado ? '/' + client.estado : ''}` : '',
    client.cep ? `CEP ${client.cep}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  return {
    budgetNumber,
    createdAt,
    expiresAt,
    isExpired,
    createdDateStr,
    createdTimeStr,
    expiresDateStr,
    subtotal,
    discount,
    discountPercent,
    discountPercentLabel,
    travelFee,
    parkingFee,
    otherExtraFees,
    total,
    addressParts,
  };
}

export function formatBudgetShareMessage(
  budget: Service,
  client: Client,
  settings?: AppSettings
): string {
  const companyName = (settings?.companyName && settings.companyName.trim()) || 'Nossa Empresa';
  const summary = computeBudgetFinancialSummary(budget, client, settings);

  const lines: string[] = [];
  lines.push(`*PROPOSTA DE ORÇAMENTO #${summary.budgetNumber}*`);
  lines.push(`*${companyName}*`);
  if (settings?.companyPhone || settings?.companyWhatsapp) {
    const contactPhone = settings.companyWhatsapp || settings.companyPhone || '';
    lines.push(`Contato: ${formatPhone(contactPhone)}`);
  }
  lines.push('');
  lines.push(`*Cliente:* ${client.name}`);
  if (client.phone) lines.push(`*Telefone:* ${formatPhone(client.phone)}`);
  if (client.social_handle) lines.push(`*Rede Social:* ${client.social_handle}`);
  const shareAddressFields = getClientAddressFields(client);
  shareAddressFields.forEach((f) => lines.push(`*${f.label}:* ${f.value}`));
  lines.push(`*Emissão:* ${summary.createdDateStr} às ${summary.createdTimeStr}`);
  lines.push(`*Validade:* até ${summary.expiresDateStr}`);
  lines.push('');
  lines.push('*ITENS DO ORÇAMENTO:*');

  if (budget.items && budget.items.length > 0) {
    budget.items.forEach((item, idx) => {
      const svcType = getItemServiceTypeLabel(item, budget.type);
      const itemDesc = item.description || item.type || 'Item';
      lines.push(`${idx + 1}. *${svcType}* — ${itemDesc}`);
      const detailLines = getBudgetItemDetailLines(item);
      detailLines.forEach((d) => lines.push(`   • ${d}`));
      lines.push(`   • Valor: R$ ${formatCurrency(item.price)}`);
    });
  } else {
    lines.push(`1. ${getServiceTypeLabel(budget.type, budget.items)} — R$ ${formatCurrency(summary.subtotal)}`);
  }

  lines.push('');
  lines.push('*RESUMO FINANCEIRO:*');
  lines.push(`• Subtotal dos Itens: R$ ${formatCurrency(summary.subtotal)}`);
  if (summary.discount > 0) {
    lines.push(`• Desconto Aplicado${summary.discountPercentLabel}: - R$ ${formatCurrency(summary.discount)}`);
  }
  if (summary.travelFee > 0) {
    lines.push(`• Deslocamento: + R$ ${formatCurrency(summary.travelFee)}`);
  }
  if (summary.parkingFee > 0) {
    lines.push(`• Taxa de Estacionamento: + R$ ${formatCurrency(summary.parkingFee)}`);
  }
  if (summary.otherExtraFees > 0) {
    lines.push(`• Outras Taxas Extras: + R$ ${formatCurrency(summary.otherExtraFees)}`);
  }
  lines.push(`• *VALOR TOTAL: R$ ${formatCurrency(summary.total)}*`);
  lines.push('');
  lines.push(`Proposta válida até ${summary.expiresDateStr}. Qualquer dúvida, estamos à disposição!`);
  lines.push(`Atenciosamente, ${companyName}`);

  return lines.join('\n');
}

export async function generateBudgetPDFDoc(
  budget: Service,
  client: Client,
  settings?: AppSettings
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let currentY = 36;

  const companyName = (settings?.companyName && settings.companyName.trim()) || 'Nossa Empresa';
  const companySlogan =
    settings?.companySlogan !== undefined ? settings.companySlogan : 'Higienização e Limpeza Especializada';
  const summary = computeBudgetFinancialSummary(budget, client, settings);
  const serviceTypeLabel = getServiceTypeLabel(budget.type, budget.items);

  // 1. Faixa decorativa superior
  doc.setFillColor(30, 58, 138);
  doc.rect(margin, currentY, contentWidth, 4, 'F');
  currentY += 14;

  // 2. Cabeçalho da Empresa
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

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text(companyName, textStartX, currentY + 14);

  let infoY = currentY + 26;
  if (companySlogan) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(companySlogan, textStartX, infoY);
    infoY += 11;
  }

  const cnpjText = settings?.companyCnpj || 'Não informado';
  const phoneText = settings?.companyPhone ? formatPhone(settings.companyPhone) : 'Não informado';
  const whatsText = settings?.companyWhatsapp
    ? formatPhone(settings.companyWhatsapp)
    : settings?.companyPhone
      ? formatPhone(settings.companyPhone)
      : 'Não informado';

  const drawLabelValue = (label: string, val: string, y: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(30, 41, 59);
    doc.text(label, textStartX, y);
    const labelWidth = doc.getTextWidth(label);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(val, textStartX + labelWidth + 2, y);
  };

  drawLabelValue('CNPJ / CPF da Empresa:', cnpjText, infoY);
  infoY += 10;
  drawLabelValue('Telefone Comercial:', phoneText, infoY);
  infoY += 10;
  drawLabelValue('WhatsApp Comercial:', whatsText, infoY);
  infoY += 10;

  if (settings?.companyEmail) {
    drawLabelValue('E-mail:', settings.companyEmail, infoY);
    infoY += 10;
  }
  if (settings?.companyAddress) {
    drawLabelValue('Endereço:', settings.companyAddress, infoY);
    infoY += 10;
  }

  // Caixa de Identificação do Orçamento à direita
  const boxWidth = 175;
  const boxX = pageWidth - margin - boxWidth;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(boxX, headerStartY, boxWidth, 66, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text('PROPOSTA DE ORÇAMENTO', boxX + boxWidth / 2, headerStartY + 13, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(2, 132, 199); // sky-600
  doc.text(`#${summary.budgetNumber}`, boxX + boxWidth / 2, headerStartY + 29, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Emissão: ${summary.createdDateStr} às ${summary.createdTimeStr}`, boxX + boxWidth / 2, headerStartY + 43, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(summary.isExpired ? 220 : 16, summary.isExpired ? 38 : 140, summary.isExpired ? 38 : 90);
  doc.text(
    summary.isExpired ? `Expirado em: ${summary.expiresDateStr}` : `Válido até: ${summary.expiresDateStr}`,
    boxX + boxWidth / 2,
    headerStartY + 56,
    { align: 'center' }
  );

  currentY = Math.max(infoY + 8, headerStartY + 76);

  // Linha divisória
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 16;

  // 3. Dados do Cliente (com endereço separado por campos)
  const extraLeft: [string, string][] = [];
  const extraRight: [string, string][] = [];
  if (client.cpf_cnpj) extraLeft.push(['CPF/CNPJ:', client.cpf_cnpj]);
  if (client.email) extraRight.push(['E-mail:', client.email]);
  if (client.social_handle) {
    if (extraLeft.length <= extraRight.length) extraLeft.push(['Rede Social:', client.social_handle]);
    else extraRight.push(['Rede Social:', client.social_handle]);
  }
  const maxExtraPairs = Math.max(extraLeft.length, extraRight.length);

  const pdfAddressFields = getClientAddressFields(client);
  const pdfAddressRows = groupAddressFieldsIntoRows(pdfAddressFields);
  const addressRowCount = Math.max(1, pdfAddressRows.length);

  const clientBoxHeight =
    42 +
    maxExtraPairs * 13 +
    10 + // divisória sutil para seção de endereço
    addressRowCount * 13 +
    (client.access_notes ? 15 : 0) +
    6;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, currentY, contentWidth, clientBoxHeight, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text('DADOS DO CLIENTE', margin + 12, currentY + 15);

  doc.setFontSize(8.2);
  const col1X = margin + 12;
  const col2X = margin + contentWidth * 0.52;
  const col1MaxW = col2X - col1X - 10;
  const col2MaxW = margin + contentWidth - col2X - 10;
  let cY = currentY + 30;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Cliente:', col1X, cY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(doc.splitTextToSize(client.name || 'Não informado', col1MaxW - 42)[0] || '', col1X + 42, cY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Telefone:', col2X, cY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(client.phone ? formatPhone(client.phone) : 'Não informado', col2X + 46, cY);

  for (let i = 0; i < maxExtraPairs; i++) {
    cY += 13;
    if (extraLeft[i]) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(extraLeft[i][0], col1X, cY);
      const lblW = doc.getTextWidth(extraLeft[i][0]) + 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text(doc.splitTextToSize(extraLeft[i][1], col1MaxW - lblW)[0] || '', col1X + lblW, cY);
    }
    if (extraRight[i]) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(extraRight[i][0], col2X, cY);
      const lblW = doc.getTextWidth(extraRight[i][0]) + 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text(doc.splitTextToSize(extraRight[i][1], col2MaxW - lblW)[0] || '', col2X + lblW, cY);
    }
  }

  // Divisória sutil antes dos campos de endereço
  cY += 6;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(col1X, cY, margin + contentWidth - 12, cY);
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
      const leftAvailW = rightField ? col1MaxW - leftLblW : contentWidth - 24 - leftLblW;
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
    doc.text('Conforme cadastro do cliente', col1X + 48, cY);
  }

  if (client.access_notes) {
    cY += 14;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Obs. Acesso:', col1X, cY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const accessLine = doc.splitTextToSize(client.access_notes, contentWidth - 82);
    doc.text(accessLine[0] || '', col1X + 58, cY);
  }

  currentY += clientBoxHeight + 16;

  // 4. Tabela Detalhada de Itens do Orçamento
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text('DETALHAMENTO DOS SERVIÇOS ORÇADOS', margin, currentY);
  currentY += 8;

  const tableRows: any[][] = [];
  if (budget.items && budget.items.length > 0) {
    budget.items.forEach((item, index) => {
      const svcType = getItemServiceTypeLabel(item, budget.type);
      const detailLines = getBudgetItemDetailLines(item);
      const itemFullDesc = [
        item.description || item.type || 'Item',
        ...detailLines.map((line) => `• ${line}`),
      ].join('\n');
      tableRows.push([
        String(index + 1).padStart(2, '0'),
        svcType,
        itemFullDesc,
        `R$ ${formatCurrency(item.price)}`,
      ]);
    });
  } else {
    tableRows.push(['01', serviceTypeLabel, 'Serviço Orçado', `R$ ${formatCurrency(summary.subtotal)}`]);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Tipo de Serviço', 'Descrição / Detalhes do Item', 'Valor']],
    body: tableRows,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: 7,
    },
    styles: {
      fontSize: 8.2,
      textColor: [30, 41, 59],
      cellPadding: 7,
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 26, halign: 'center', fontStyle: 'bold', textColor: [100, 116, 139] },
      1: { cellWidth: 112, halign: 'left', fontStyle: 'bold', textColor: [30, 58, 138] },
      2: { cellWidth: 'auto', halign: 'left' },
      3: { cellWidth: 78, halign: 'right', fontStyle: 'bold', textColor: [15, 23, 42] },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  currentY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 18 : currentY + 100;

  // Verifica quebra de página para o bloco de resumo
  if (currentY > pageHeight - 170) {
    doc.addPage();
    currentY = 40;
  }

  // 5. Resumo Financeiro e Condições da Proposta
  const summaryStartY = currentY;
  const summaryBoxWidth = 235;
  const summaryBoxX = pageWidth - margin - summaryBoxWidth;
  const leftBoxWidth = contentWidth - summaryBoxWidth - 16;

  const extraRowsCount =
    (summary.discount > 0 ? 1 : 0) +
    (summary.travelFee > 0 ? 1 : 0) +
    (summary.parkingFee > 0 ? 1 : 0) +
    (summary.otherExtraFees > 0 ? 1 : 0);
  const summaryBoxHeight = Math.max(92, 70 + extraRowsCount * 13);

  // Lado Esquerdo: Condições & Validade
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, summaryStartY, leftBoxWidth, summaryBoxHeight, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 58, 138);
  doc.text('CONDIÇÕES DA PROPOSTA', margin + 10, summaryStartY + 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(71, 85, 105);
  const termsText = [
    `• Validade: proposta válida até ${summary.expiresDateStr}.`,
    '• Agendamento sujeito à confirmação e disponibilidade de agenda.',
    '• Descontos incidem exclusivamente sobre os itens do orçamento (taxas de deslocamento e estacionamento permanecem inalteradas).',
  ].join('\n');
  const splitTerms = doc.splitTextToSize(termsText, leftBoxWidth - 20);
  doc.text(splitTerms, margin + 10, summaryStartY + 29);

  // Lado Direito: Resumo Financeiro
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(summaryBoxX, summaryStartY, summaryBoxWidth, summaryBoxHeight, 4, 4, 'FD');

  let sY = summaryStartY + 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal dos Itens:', summaryBoxX + 10, sY);
  doc.text(`R$ ${formatCurrency(summary.subtotal)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });

  if (summary.discount > 0) {
    sY += 13;
    doc.setTextColor(220, 38, 38);
    doc.text(`Desconto Aplicado${summary.discountPercentLabel}:`, summaryBoxX + 10, sY);
    doc.text(`- R$ ${formatCurrency(summary.discount)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  if (summary.travelFee > 0) {
    sY += 13;
    doc.setTextColor(30, 58, 138);
    doc.text('Deslocamento:', summaryBoxX + 10, sY);
    doc.text(`+ R$ ${formatCurrency(summary.travelFee)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  if (summary.parkingFee > 0) {
    sY += 13;
    doc.setTextColor(30, 58, 138);
    doc.text('Taxa de Estacionamento:', summaryBoxX + 10, sY);
    doc.text(`+ R$ ${formatCurrency(summary.parkingFee)}`, summaryBoxX + summaryBoxWidth - 10, sY, { align: 'right' });
  }

  if (summary.otherExtraFees > 0) {
    sY += 13;
    doc.setTextColor(30, 58, 138);
    doc.text('Outras Taxas Extras:', summaryBoxX + 10, sY);
    doc.text(`+ R$ ${formatCurrency(summary.otherExtraFees)}`, summaryBoxX + summaryBoxWidth - 10, sY, {
      align: 'right',
    });
  }

  sY += 15;
  doc.setFillColor(30, 58, 138);
  doc.roundedRect(summaryBoxX + 8, sY - 2, summaryBoxWidth - 16, 28, 3, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL DO ORÇAMENTO:', summaryBoxX + 14, sY + 15);
  doc.setFontSize(12);
  doc.text(`R$ ${formatCurrency(summary.total)}`, summaryBoxX + summaryBoxWidth - 14, sY + 16, { align: 'right' });

  // 6. Rodapé
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(margin, pageHeight - 28, pageWidth - margin, pageHeight - 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${companyName} • Proposta de Orçamento emitida em ${summary.createdDateStr} às ${summary.createdTimeStr}`,
    margin,
    pageHeight - 16
  );
  doc.text(`Orçamento #${summary.budgetNumber}`, pageWidth - margin, pageHeight - 16, { align: 'right' });

  return doc;
}
