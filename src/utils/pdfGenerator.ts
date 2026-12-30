import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Client, Service } from '../types';
import { db } from '../lib/db';
import { format } from 'date-fns';
import { formatCurrency } from './formatters';
import { PdfConfig } from '../components/ui/PdfLayoutConfigurator';

export const generateHistoryPDFDoc = async (client: Client, services: Service[], config?: PdfConfig): Promise<jsPDF> => {
  const doc = new jsPDF(config?.orientation || 'p', 'pt', 'a4');

  const teamMembers = await db.team.toArray();
  const teamMap = new Map<number, string>();
  teamMembers.forEach(t => teamMap.set(t.id!, t.name));

  const storedSettings = await db.settings.toArray();
  const settingsMap = storedSettings.reduce((acc: any, curr) => ({ ...acc, [curr.key]: curr.value }), {});
  const logoUrl = settingsMap['logoUrl'];
  const companyName = settingsMap['companyName'] || 'CleanControl';

  const allLogs = await db.activityLog.toArray();

  // Settings
  const margin = 40;
  let currentY = margin;

  // Company Header
  if (logoUrl) {
      try {
          const imgFmt = logoUrl.startsWith('data:image/jpeg') || logoUrl.startsWith('data:image/jpg') ? 'JPEG' : logoUrl.startsWith('data:image/webp') ? 'WEBP' : 'PNG';
          doc.addImage(logoUrl, imgFmt, margin, currentY - 5, 40, 40);
          doc.setFontSize(22);
          doc.setFont('helvetica', 'bold');
          doc.text(companyName, margin + 50, currentY + 25);
          currentY += 50;
      } catch (e) {
          console.error('Failed to add logo', e);
          doc.setFontSize(18);
          doc.setFont('helvetica', 'bold');
          doc.text(companyName, margin, currentY);
          currentY += 20;
      }
  } else {
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(companyName, margin, currentY);
      currentY += 20;
  }

  // Title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(`Histórico de Serviços - ${client.name}`, margin, currentY);
  currentY += 20;

  // Client Info
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Telefone: ${client.phone}`, margin, currentY);
  currentY += 12;
  doc.text(`Endereço: ${client.address}${client.bairro ? ` - ${client.bairro}` : ''}`, margin, currentY);
  currentY += 12;
  if (client.email) {
    doc.text(`Email: ${client.email}`, margin, currentY);
    currentY += 12;
  }
  currentY += 10;

  // Stats
  const completedServices = services.filter((s) => s.status === 'concluido');
  const totalFaturado = completedServices.reduce((sum, s) => sum + s.total_price, 0);

  doc.setFontSize(config?.fontSize ? config.fontSize + 2 : 12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Resumo:`, margin, currentY);
  currentY += 12;
  doc.setFontSize(config?.fontSize || 10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Serviços Concluídos: ${completedServices.length}`, margin, currentY);
  currentY += 12;
  doc.text(`Total Faturado: R$ ${formatCurrency(totalFaturado)}`, margin, currentY);
  currentY += 20;

  // Table Data
  const tableColumn = ["Data / Status", "Itens e Execuções", "Pagamento / Totais", "Observações / Auditoria"];
  const tableRows: any[] = [];

  // Sort services by date descending
  const sortedServices = [...services].sort((a,b) => {
    const da = a.scheduled_at ? new Date(a.scheduled_at).getTime() : new Date(a.created_at).getTime();
    const dbTime = b.scheduled_at ? new Date(b.scheduled_at).getTime() : new Date(b.created_at).getTime();
    return dbTime - da;
  });

  sortedServices.forEach((service) => {
    // 1. Data e Status
    let statusText = '';
    switch(service.status) {
      case 'concluido': statusText = 'Concluído'; break;
      case 'agendado': statusText = 'Agendado'; break;
      case 'orcamento': statusText = 'Orçamento'; break;
      case 'cancelado': statusText = 'Cancelado'; break;
      case 'retrabalho': statusText = 'Retrabalho'; break;
      default: statusText = service.status;
    }

    let dateText = "Sem data";
    if (service.scheduled_at) {
        dateText = format(new Date(service.scheduled_at), "dd/MM/yyyy HH:mm");
    } else if (service.created_at) {
        dateText = format(new Date(service.created_at), "dd/MM/yyyy (criação)");
    }

    const techName = service.team_member_id ? teamMap.get(service.team_member_id) : 'Não atribuído';

    const col1 = `ID: #${service.id}\nData: ${dateText}\nStatus: ${statusText}\nTécnico: ${techName}`;

    // 2. Itens
    const itemsStr = service.items.map(i => {
       const obs = i.fabric_type ? `\n  Tecido: ${i.fabric_type} | Suj: ${i.dirt_level || 'N/A'}` : '';
       const val = `R$ ${formatCurrency(i.price)}`;
       return `• ${i.description}${obs}\n  Valor: ${val}`;
    }).join('\n\n');

    // 3. Pagamento e Totais
    const hasDiscount = service.discount > 0;
    const travelFee = Number((service as any).travel_fee || 0);
    const extraFeesTotal = (service.extra_fees?.reduce((acc, f) => acc + Number(f.value ?? (f as any).amount ?? 0), 0) || 0);
    const hasExtra = (service.extra_fees && service.extra_fees.length > 0) || travelFee > 0;
    
    const itemsSubtotal = service.items?.length
      ? service.items.reduce((acc, i) => acc + (i.price || 0), 0)
      : Math.max(0, service.total_price + service.discount - extraFeesTotal - travelFee);
    const discountPct = hasDiscount
      ? (service.discount_percent && service.discount_percent > 0
          ? Number(service.discount_percent)
          : itemsSubtotal > 0
            ? Number(((service.discount / itemsSubtotal) * 100).toFixed(2))
            : 0)
      : 0;
    const discountPctLabel = discountPct > 0
      ? ` (${discountPct.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%)`
      : '';

    let totalsStr = `Serviços: R$ ${formatCurrency(itemsSubtotal)}`;
    if (hasDiscount) totalsStr += `\nDesconto${discountPctLabel}: -R$ ${formatCurrency(service.discount)}`;
    if (hasExtra) totalsStr += `\nTaxas: +R$ ${formatCurrency(extraFeesTotal + travelFee)}`;
    totalsStr += `\nTOTAL FINAL: R$ ${formatCurrency(service.total_price)}`;

    let pgtoStr = `Método: ${service.payment_method || 'A definir'}`;
    if (service.payment_installments && (service.payment_method === 'CRÉDITO' || service.payment_method === 'cartao_credito_2x')) {
        pgtoStr += `\nParcelas: ${service.payment_installments}x`;
    }
    if (service.payment_date) {
        pgtoStr += `\nData Pgto: ${format(new Date(service.payment_date), "dd/MM/yyyy")}`;
    }

    const satStr = service.satisfaction_rating ? `\nAvaliação: ${service.satisfaction_rating}/5 estrelas` : '';

    const col3 = `[TOTAIS]\n${totalsStr}\n\n[PAGAMENTO]\n${pgtoStr}${satStr}`;

    // 4. Observações e Auditoria
    let obsAudit = '';
    if (service.technician_notes) obsAudit += `Notas do Técnico: ${service.technician_notes}\n`;
    if (service.internal_notes) obsAudit += `Notas Internas: ${service.internal_notes}\n`;
    if (service.rework_reason) obsAudit += `Motivo Retrabalho: ${service.rework_reason}\n`;
    
    // add logs
    const serviceLogs = allLogs
      .filter(l => l.entity_id === service.id && l.entity_type === 'service')
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    if (serviceLogs.length > 0) {
        obsAudit += `\n[HISTÓRICO]\n`;
        serviceLogs.slice(0, 5).forEach(l => {
            const parts = l.details.split(';;');
            const op = parts.length > 1 ? parts[0] : 'Op';
            const det = parts.length > 1 ? parts[1] : l.details;
            const logDate = format(new Date(l.timestamp), "dd/MM/yy HH:mm");
            obsAudit += ` - [${logDate}] ${op}: ${l.action}\n      ${det}\n`;
        });
    }
    if (!obsAudit) obsAudit = "Nenhuma observação ou alteração.";

    tableRows.push([
      col1,
      itemsStr,
      col3,
      obsAudit
    ]);
  });

  autoTable(doc, {
    startY: currentY,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    styles: { fontSize: config?.fontSize || 8, cellPadding: 6, cellWidth: 'wrap', textColor: [0, 0, 0], lineColor: [200, 200, 200], lineWidth: 0.5, halign: config?.alignment || 'left' },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0, halign: config?.alignment || 'left' },
    columnStyles: {
        0: { cellWidth: 80 },
        1: { cellWidth: config?.orientation === 'l' ? 250 : 150 },
        2: { cellWidth: 100 },
        3: { cellWidth: 'auto' }
    },
    margin: { bottom: 45 },
    didDrawPage: (data) => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();
      const footerText = `Período do Relatório: Histórico Completo | Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`;

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);

      // Linha sutil separadora acima do rodapé
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);

      // Texto do período e data à esquerda
      doc.text(footerText, margin, pageHeight - 18);

      // Paginação à direita
      doc.text(`Página ${pageCount}`, pageWidth - margin, pageHeight - 18, { align: 'right' });
    }
  });

  return doc;
};
