import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Service, Client } from '../types';
import { isTapeteItem, getClientInitials } from './itemRules';
import { formatPhone } from './formatters';

export interface RugLabelEntry {
  code: string;
  clientName: string;
  clientPhone: string;
  description: string;
  dimensions: string;
  dateLabel: string;
}

export function generateRugLabelsPDFDoc(
  services: Service[],
  clients: Client[],
  companyName?: string
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const labels: RugLabelEntry[] = [];

  services.forEach((service) => {
    const client = clients.find((c) => String(c.id) === String(service.client_id));
    const clientName = client?.name || 'Cliente';
    const clientPhone = formatPhone(client?.phone) || '';
    const dt = service.scheduled_at ? new Date(service.scheduled_at) : new Date();
    const dateLabel = !isNaN(dt.getTime()) ? format(dt, 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '';
    const rugs = (service.items || []).filter((i) => isTapeteItem(i));

    rugs.forEach((item, idx) => {
      const code =
        item.rug_code ||
        `${getClientInitials(clientName)}-${String(service.linked_upholstery_service_id || service.id || 0).padStart(3, '0')}-${idx + 1}`;
      const w = Number(item.width) || 0;
      const l = Number(item.length) || 0;
      const dimensions =
        w > 0 && l > 0
          ? `${w.toFixed(2).replace('.', ',')}m x ${l.toFixed(2).replace('.', ',')}m (${(w * l).toFixed(2).replace('.', ',')}m²)`
          : '';

      labels.push({
        code,
        clientName,
        clientPhone,
        description: item.description || item.fabric_type || 'Tapete',
        dimensions,
        dateLabel,
      });
    });
  });

  const pageWidth = 210;
  const marginX = 12;
  const marginY = 12;
  const gapX = 8;
  const gapY = 8;
  const cols = 2;
  const rows = 4;
  const perPage = cols * rows;
  const cardW = (pageWidth - marginX * 2 - gapX) / cols; // ~89mm
  const cardH = 62; // 4 * 62 + 3 * 8 + 24 = 296mm (fits A4 297mm)
  const brand = (companyName || 'CleanControl').trim().toUpperCase();

  labels.forEach((lbl, index) => {
    if (index > 0 && index % perPage === 0) {
      doc.addPage();
    }
    const posInPage = index % perPage;
    const col = posInPage % cols;
    const row = Math.floor(posInPage / cols);
    const x = marginX + col * (cardW + gapX);
    const y = marginY + row * (cardH + gapY);

    // Outer dashed cutting border
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([2, 1.5], 0);
    doc.roundedRect(x, y, cardW, cardH, 3, 3, 'S');
    doc.setLineDashPattern([], 0);

    // Top brand bar
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(x + 2, y + 2, cardW - 4, 8, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(brand, x + 5, y + 7.2);
    if (lbl.dateLabel) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(lbl.dateLabel, x + cardW - 5, y + 7.2, { align: 'right' });
    }

    // Highlighted Big Code Box
    doc.setFillColor(237, 233, 254); // soft violet
    doc.setDrawColor(124, 58, 237);
    doc.setLineWidth(0.5);
    doc.roundedRect(x + 4, y + 13, cardW - 8, 15, 2, 2, 'FD');
    doc.setTextColor(76, 29, 149);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(lbl.code, x + cardW / 2, y + 23.2, { align: 'center' });

    // Client Name
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const clientLines = doc.splitTextToSize(lbl.clientName.toUpperCase(), cardW - 10);
    doc.text(clientLines[0] || lbl.clientName.toUpperCase(), x + 5, y + 35);

    if (lbl.clientPhone) {
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(`Tel: ${lbl.clientPhone}`, x + 5, y + 40.5);
    }

    // Divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(x + 5, y + 43.5, x + cardW - 5, y + 43.5);

    // Rug Description & Dimensions
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const descLines = doc.splitTextToSize(lbl.description, cardW - 10);
    doc.text(descLines[0] || lbl.description, x + 5, y + 49);

    if (lbl.dimensions) {
      doc.setTextColor(3, 105, 161);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(`Medidas: ${lbl.dimensions}`, x + 5, y + 55);
    }
  });

  return doc;
}

export function openRugLabelsPDF(
  services: Service[],
  clients: Client[],
  companyName?: string
): void {
  const doc = generateRugLabelsPDFDoc(services, clients, companyName);
  const firstDate = services[0]?.scheduled_at ? new Date(services[0].scheduled_at) : new Date();
  const dateStr = !isNaN(firstDate.getTime()) ? format(firstDate, 'dd-MM-yyyy') : 'rota';
  const fileName = `Etiquetas_Coleta_${dateStr}.pdf`;

  const blobUrl = URL.createObjectURL(doc.output('blob'));
  window.open(blobUrl, '_blank');
  doc.save(fileName);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}
