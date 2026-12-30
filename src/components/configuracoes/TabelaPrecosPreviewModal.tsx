import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Printer, Download } from 'lucide-react';
import { ItemTypePricing, AppSettings } from '../../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { shareOrSaveFile } from '../../utils/fileUtils';
import toast from 'react-hot-toast';

export type PriceTableScope = 'itens' | 'tapetes' | 'ambos';

interface TabelaPrecosPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialScope: PriceTableScope;
  items: ItemTypePricing[];
  rugs: Array<{ id: string; name: string; pricePerSqm: number }>;
  settings: AppSettings;
}

export const TabelaPrecosPreviewModal: React.FC<TabelaPrecosPreviewModalProps> = ({
  isOpen,
  onClose,
  initialScope,
  items,
  rugs,
  settings,
}) => {
  const [scope, setScope] = useState<PriceTableScope>(initialScope);

  useEffect(() => {
    if (isOpen) setScope(initialScope);
  }, [isOpen, initialScope]);

  const showItems = scope === 'itens' || scope === 'ambos';
  const showRugs = scope === 'tapetes' || scope === 'ambos';

  const handleDownloadPDF = async () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 16;

      // Cabeçalho da Empresa
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text((settings.companyName || 'CleanControl').toUpperCase(), 14, y);
      y += 6;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const infoParts = [
        settings.companyPhone ? `Tel: ${settings.companyPhone}` : '',
        settings.companyCnpj ? `CNPJ: ${settings.companyCnpj}` : '',
        settings.companyAddress || '',
      ].filter(Boolean);
      if (infoParts.length > 0) {
        doc.text(infoParts.join('  •  '), 14, y);
        y += 6;
      }

      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, pageWidth - 14, y);
      y += 8;

      // Título do Documento
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 58, 138);
      const titleText =
        scope === 'itens'
          ? 'TABELA DE PREÇOS — TIPOS DE SERVIÇO E ITENS'
          : scope === 'tapetes'
            ? 'TABELA DE PREÇOS — TAPETES POR METRO QUADRADO (m²)'
            : 'TABELA DE PREÇOS COMPLETA';
      doc.text(titleText, 14, y);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Emitido em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`, pageWidth - 14, y, { align: 'right' });
      y += 6;

      if (showItems && items.length > 0) {
        if (scope === 'ambos') {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 23, 42);
          doc.text('1. Tipos de Serviço e Itens (Itens do Orçamento)', 14, y + 3);
          y += 6;
        }
        autoTable(doc, {
          startY: y,
          head: [['Descrição do Tipo de Item', 'Tipo de Serviço', 'Forma de Valor', 'Valor']],
          body: items.map(it => {
            const mode = it.pricingMode || (it.value === 'carpete' ? 'm2' : 'unitario');
            const priceStr = `R$ ${(it.unitPrice || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${mode === 'm2' ? '/m²' : '/un'}`;
            return [
              it.name || '',
              it.serviceType || 'Limpeza',
              mode === 'm2' ? 'Metro Quadrado (m²)' : 'Valor Unitário',
              priceStr,
            ];
          }),
          styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
          headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          margin: { top: 16, right: 14, bottom: 18, left: 14 },
          showHead: 'everyPage',
          columnStyles: { 3: { halign: 'right', fontStyle: 'bold', cellWidth: 32 } },
        });
        y = (doc as any).lastAutoTable.finalY + 10;
      }

      if (showRugs && rugs.length > 0) {
        if (y > 240) {
          doc.addPage();
          y = 18;
        }
        if (scope === 'ambos') {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 23, 42);
          doc.text('2. Preços de Tapetes por Metro Quadrado (m²)', 14, y);
          y += 4;
        }
        autoTable(doc, {
          startY: y,
          head: [['Nome do Tecido', 'Forma de Valor', 'Valor / m²']],
          body: rugs.map(r => [
            r.name || '',
            'Metro Quadrado (m²)',
            `R$ ${(r.pricePerSqm || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} /m²`,
          ]),
          styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
          headStyles: { fillColor: [190, 24, 93], textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [253, 242, 248] },
          margin: { top: 16, right: 14, bottom: 18, left: 14 },
          showHead: 'everyPage',
          columnStyles: { 2: { halign: 'right', fontStyle: 'bold', cellWidth: 36 } },
        });
      }

      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Página ${i} de ${totalPages}`,
          pageWidth / 2,
          doc.internal.pageSize.getHeight() - 8,
          { align: 'center' }
        );
      }

      const blob = doc.output('blob');
      const fileName = `tabela_precos_${scope}_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      await shareOrSaveFile(blob, fileName, 'Tabela de Preços');
      toast.success('PDF gerado com sucesso!');
    } catch (err) {
      console.error('Erro ao gerar PDF da tabela de preços:', err);
      toast.error('Erro ao gerar PDF.');
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById('tabela-precos-print-area');
    if (!printContent) return;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <html>
        <head>
          <title>Tabela de Preços — ${settings.companyName || 'CleanControl'}</title>
          <style>
            @page { size: A4; margin: 15mm 12mm; }
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 8px; }
            h1 { margin: 0 0 4px 0; font-size: 20px; text-transform: uppercase; }
            .meta { font-size: 11px; color: #475569; margin-bottom: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; }
            h2 { font-size: 13px; text-transform: uppercase; color: #1e3a8a; margin: 18px 0 8px 0; page-break-after: avoid; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
            thead { display: table-header-group; }
            tr { page-break-inside: avoid; }
            th { background: #1e3a8a; color: #fff; text-align: left; padding: 8px 10px; font-size: 11px; text-transform: uppercase; }
            th.right, td.right { text-align: right; }
            td { padding: 7px 10px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) td { background: #f8fafc; }
            .rug th { background: #be185d; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 250);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pré-visualização da Tabela de Preços" size="xl">
      <div className="space-y-4">
        {/* Seletor de escopo + Botões de Ação */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 p-3 rounded-xl border border-white/15">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'itens', label: 'Serviços e Itens' },
                { id: 'tapetes', label: 'Tapetes (m²)' },
                { id: 'ambos', label: 'Tabela Completa' },
              ] as const
            ).map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  scope === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5">
              <Printer size={14} /> Imprimir
            </Button>
            <Button variant="primary" size="sm" onClick={handleDownloadPDF} className="gap-1.5 bg-blue-600 hover:bg-blue-500 text-white">
              <Download size={14} /> Baixar PDF
            </Button>
          </div>
        </div>

        {/* Folha de Pré-visualização */}
        <div
          id="tabela-precos-print-area"
          className="bg-white text-slate-900 rounded-xl p-6 shadow-inner max-h-[65vh] overflow-y-auto space-y-5"
        >
          <div className="border-b border-slate-200 pb-3 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-black uppercase text-slate-900">
                {settings.companyName || 'CleanControl'}
              </h1>
              <p className="text-xs text-slate-600 meta">
                {[settings.companyPhone, settings.companyCnpj, settings.companyAddress].filter(Boolean).join(' • ')}
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-bold text-blue-900 uppercase">Tabela de Preços</p>
              <p>{format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
            </div>
          </div>

          {showItems && (
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-blue-900 mb-2">
                Tipos de Serviço e Itens ({items.length})
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-blue-900 text-white">
                    <th className="py-2 px-3">Descrição do Tipo de Item</th>
                    <th className="py-2 px-3">Tipo de Serviço</th>
                    <th className="py-2 px-3">Forma de Valor</th>
                    <th className="py-2 px-3 text-right right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map(it => {
                    const mode = it.pricingMode || (it.value === 'carpete' ? 'm2' : 'unitario');
                    return (
                      <tr key={it.id} className="even:bg-slate-50">
                        <td className="py-2 px-3 font-semibold">{it.name}</td>
                        <td className="py-2 px-3">{it.serviceType || 'Limpeza'}</td>
                        <td className="py-2 px-3">{mode === 'm2' ? 'Metro Quadrado (m²)' : 'Valor Unitário'}</td>
                        <td className="py-2 px-3 text-right right font-bold">
                          R$ {(it.unitPrice || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {mode === 'm2' ? '/m²' : '/un'}
                        </td>
                      </tr>
                    );
                  })}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-400">Nenhum item cadastrado.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {showRugs && (
            <div className="rug">
              <h2 className="text-xs font-black uppercase tracking-wider text-pink-700 mb-2">
                Preços de Tapetes por Metro Quadrado — m² ({rugs.length})
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-pink-700 text-white">
                    <th className="py-2 px-3">Nome do Tecido</th>
                    <th className="py-2 px-3">Forma de Valor</th>
                    <th className="py-2 px-3 text-right right">Valor / m²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rugs.map(r => (
                    <tr key={r.id} className="even:bg-pink-50/40">
                      <td className="py-2 px-3 font-semibold">{r.name}</td>
                      <td className="py-2 px-3">Metro Quadrado (m²)</td>
                      <td className="py-2 px-3 text-right right font-bold">
                        R$ {(r.pricePerSqm || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} /m²
                      </td>
                    </tr>
                  ))}
                  {rugs.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-slate-400">Nenhum tecido cadastrado.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
