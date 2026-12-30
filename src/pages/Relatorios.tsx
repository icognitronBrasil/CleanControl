import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Service, ServiceItem, Client, TeamMember, StockItem, Expense, Equipment, Vehicle } from '../types';
import { useServices } from '../hooks/useServices';
import { useClients } from '../hooks/useClients';
import { useStock } from '../hooks/useStock';
import { useTeam } from '../hooks/useTeam';
import { useExpenses } from '../hooks/useExpenses';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { 
 FileText, Download, AlertTriangle, 
 ChevronRight, Clock, User, CheckCircle2, BarChart3,
 DollarSign, Package, Users, Briefcase, Calendar, SlidersHorizontal, ShoppingBag
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency } from '../utils/formatters';
import { getServiceCompetenceDate, isFiadoPayment, parseLocalDateInput } from '../utils/financialCompetence';
import PdfLayoutConfigurator, { PdfConfig } from '../components/ui/PdfLayoutConfigurator';

import { motion } from 'motion/react';
import { cn } from '../lib/utils';

const container = {
 hidden: { opacity: 0 },
 show: {
 opacity: 1,
 transition: {
 staggerChildren: 0.1
 }
 }
};

const item = {
 hidden: { opacity: 0, y: 20 },
 show: { opacity: 1, y: 0 }
};

export default function Relatorios() {
 const { services } = useServices();
 const { clients } = useClients();
 const { stock, movements } = useStock();
 const { team } = useTeam();
 const { expenses } = useExpenses();

  const currentDate = new Date();
  const [isFinModalOpen, setIsFinModalOpen] = useState(false);
  const [isIAModalOpen, setIsIAModalOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(96);

  React.useEffect(() => {
    const updateHeaderHeight = () => {
      const header = document.querySelector('header');
      if (header) {
        setHeaderHeight(header.offsetHeight);
      }
    };
    updateHeaderHeight();
    const timeoutId = setTimeout(updateHeaderHeight, 100);
    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      window.removeEventListener('resize', updateHeaderHeight);
      clearTimeout(timeoutId);
    };
  }, []);

  const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);
  const [comMonth, setComMonth] = useState(currentDate.getMonth());
  const [comYear, setComYear] = useState(currentDate.getFullYear());

  const [finPeriodType, setFinPeriodType] = useState<'month' | 'all' | 'custom'>('month');
  const [finCustomStart, setFinCustomStart] = useState('');
  const [finCustomEnd, setFinCustomEnd] = useState('');
  const [finMonth, setFinMonth] = useState(currentDate.getMonth());
  const [finYear, setFinYear] = useState(currentDate.getFullYear());
  const [finStatus, setFinStatus] = useState<'concluido' | 'todos'>('concluido');
  const [finLayout, setFinLayout] = useState<'simples' | 'detalhado' | 'dre'>('simples');

  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [exportType, setExportType] = useState<'rework' | 'stock' | 'purchases' | 'clients' | 'team' | 'cashflow' | null>(null);
  const [reportPeriodType, setReportPeriodType] = useState<'month' | 'all' | 'custom'>('month');
  const [reportCustomStart, setReportCustomStart] = useState('');
  const [reportCustomEnd, setReportCustomEnd] = useState('');
  const [reportMonth, setReportMonth] = useState(currentDate.getMonth());
  const [reportYear, setReportYear] = useState(currentDate.getFullYear());

  const [pdfConfigState, setPdfConfigState] = useState<{
    isOpen: boolean;
    title: string;
    filename: string;
    generateDoc: (config: PdfConfig) => jsPDF;
  }>({
    isOpen: false,
    title: '',
    filename: '',
    generateDoc: () => new jsPDF()
  });

 const reworkServices = useMemo(() => services.filter(s => s.rework_reason), [services]);

  const generatePDFTitleStyles = (doc: jsPDF, title: string, config?: PdfConfig) => {
    const margin = 14;
    const pageWidth = doc.internal.pageSize.getWidth();
    const getX = () => {
      if (config?.alignment === 'center') return pageWidth / 2;
      if (config?.alignment === 'right') return pageWidth - margin;
      return margin;
    };
    const textOptions = config?.alignment ? { align: config.alignment } : undefined;

    doc.setFontSize(config?.fontSize ? config.fontSize + 8 : 22);
    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "bold");
    doc.text("CleanControl", getX(), 22, textOptions);
    
    doc.setFontSize(config?.fontSize ? config.fontSize + 2 : 14);
    doc.setFont("helvetica", "normal");
    doc.text(title, getX(), 34, textOptions);
  };

  const attachPDFFooter = (doc: jsPDF, periodText: string, config?: PdfConfig) => {
    const pageCount = (doc as any).internal.getNumberOfPages();
    const margin = 14;
    const pageHeight = doc.internal.pageSize.getHeight();
    const pageWidth = doc.internal.pageSize.getWidth();
    const generatedAt = format(new Date(), "dd/MM/yyyy HH:mm");
    const footerText = `Período do Relatório: ${periodText} | Gerado em: ${generatedAt}`;

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);

      // Linha sutil separadora acima do rodapé
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(margin, pageHeight - 24, pageWidth - margin, pageHeight - 24);

      // Texto do período e data de emissão à esquerda
      doc.text(footerText, margin, pageHeight - 14);

      // Paginação à direita
      const pageStr = `Página ${i} de ${pageCount}`;
      doc.text(pageStr, pageWidth - margin, pageHeight - 14, { align: 'right' });
    }
    



  };

 const currentMonthInterval = useMemo(() => ({ start: startOfMonth(currentDate), end: endOfMonth(currentDate) }), [currentDate]);
  
 const aiInsights = useMemo(() => {
   const concluded = services.filter(s => s.status === 'concluido' && isWithinInterval(new Date(s.scheduled_at), currentMonthInterval));
   const pending = services.filter(s => s.status === 'agendado' && isWithinInterval(new Date(s.scheduled_at), currentMonthInterval));
   const orcamentos = services.filter(s => s.status === 'orcamento' && isWithinInterval(new Date(s.created_at), currentMonthInterval));
   
   const faturamento = concluded.reduce((a, b) => a + b.total_price, 0);
   const faturamentoPendente = pending.reduce((a, b) => a + b.total_price, 0);
   const valorOrcamentos = orcamentos.reduce((a, b) => a + b.total_price, 0);

   const typeCount = concluded.reduce((acc, s) => {
     acc[s.type] = (acc[s.type] || 0) + 1;
     return acc;
   }, {} as Record<string, number>);

   const bestServiceType = Object.entries(typeCount).sort((a,b) => b[1] - a[1])[0]?.[0] || 'Nenhum';
   const typeMap: Record<string, string> = {
     limpeza: 'Limpeza Geral',
     lavagem: 'Lavagem de Tapetes/Estofados',
     coleta_entrega: 'Coleta/Entrega',
     impermeabilizacao: 'Impermeabilização'
   };

   return {
     faturamento,
     qtdConcluidos: concluded.length,
     faturamentoPendente,
     qtdPendentes: pending.length,
     valorOrcamentos,
     qtdOrcamentos: orcamentos.length,
     bestServiceType: typeMap[bestServiceType] || bestServiceType,
     mes: format(currentDate, "MMMM", { locale: ptBR })
   };
 }, [services, currentMonthInterval, currentDate]);

 
  const handleExportCommissions = () => {
    const start = new Date(comYear, comMonth, 1);
    const end = endOfMonth(start);
    const interval = { start, end };

    const monthServices = services.filter(s => 
      s.status === 'concluido' && 
      s.team_member_id && 
      isWithinInterval(new Date(s.scheduled_at), interval)
    );

    const teamCommissions = team.map(member => {
      const memberServices = monthServices.filter(s => s.team_member_id === member.id);
      const totalVendas = memberServices.reduce((acc, s) => acc + s.total_price, 0);
      const commissionRate = member.commission_rate || 0;
      const totalComissao = (totalVendas * commissionRate) / 100;
      return {
        ...member,
        totalVendas,
        totalComissao,
        qtdServicos: memberServices.length,
        comissaoRate: commissionRate
      };
    }).filter(t => t.totalVendas > 0);

    const tableData = teamCommissions.map(t => [
      t.name,
      t.qtdServicos,
      formatCurrency(t.totalVendas),
      t.comissaoRate + '%',
      formatCurrency(t.totalComissao)
    ]);

    const filename = `comissoes_${comMonth+1}_${comYear}.pdf`;
    
    setPdfConfigState({
      isOpen: true,
      title: "Configurar Folha de Comissões",
      filename,
      generateDoc: (config: PdfConfig) => {
        const doc = new jsPDF(config.orientation, 'pt', 'a4');
        const periodStr = format(start, "MMMM yyyy", { locale: ptBR });
        generatePDFTitleStyles(doc, "Folha de Pagamento / Comissões", config);

        autoTable(doc, {
          startY: 48,
          head: [['Técnico', 'Serviços', 'Venda Gerada', 'Taxa %', 'Comissão a Pagar']],
          body: tableData,
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold', halign: config.alignment },
          styles: { fontSize: config.fontSize, halign: config.alignment },
          margin: { top: 48, bottom: 35, left: 14, right: 14 }
        });
        attachPDFFooter(doc, periodStr, config);
        return doc;
      }
    });

    setIsCommissionModalOpen(false);
  };

  const handleExportFinanceiro = () => {
    let start: Date, end: Date, titleMonthStr: string, fileNameStr: string;
    
    if (finPeriodType === 'custom' && finCustomStart && finCustomEnd) {
      start = new Date(`${finCustomStart}T00:00:00`);
      end = new Date(`${finCustomEnd}T23:59:59`);
      if (start.getTime() > end.getTime()) {
        toast.error('A Data Inicial não pode ser maior que a Data Final.');
        return;
      }
      titleMonthStr = `${format(start, 'dd/MM/yyyy')} até ${format(end, 'dd/MM/yyyy')}`;
      fileNameStr = `faturamento_personalizado.pdf`;
    } else if (finPeriodType === 'all') {
      start = new Date(2000, 0, 1);
      end = new Date(2100, 0, 1);
      titleMonthStr = 'Todo o Período';
      fileNameStr = `faturamento_geral.pdf`;
    } else {
      start = new Date(finYear, finMonth, 1);
      end = endOfMonth(start);
      titleMonthStr = format(start, "MMMM yyyy", { locale: ptBR });
      fileNameStr = `faturamento_${finMonth+1}_${finYear}.pdf`;
    }
    const interval = { start, end };
    
    const filterFunc = finPeriodType === 'all' 
    ? () => true 
    : (s: Service) => isWithinInterval(getServiceCompetenceDate(s), interval);
 
    let filteredServices = services.filter(s => s.status !== 'orcamento' && s.status !== 'cancelado').filter(filterFunc);
    
    if (finStatus === 'concluido') {
      filteredServices = filteredServices.filter(s => (s.status === 'concluido' || s.prepaid === true) && !isFiadoPayment(s.payment_method));
    }

    filteredServices.sort((a, b) => getServiceCompetenceDate(a).getTime() - getServiceCompetenceDate(b).getTime());
    
    setPdfConfigState({
      isOpen: true,
      title: finLayout === 'dre' ? "Configurar Demonstrativo DRE" : "Configurar Relatório Financeiro",
      filename: finLayout === 'dre' ? `demonstrativo_dre_${finPeriodType}.pdf` : fileNameStr,
      generateDoc: (config: PdfConfig) => {
        const doc = new jsPDF(config.orientation, 'pt', 'a4');
        const periodStr = titleMonthStr;
        const reportTitle = finLayout === 'dre' 
          ? "Demonstrativo de Resultado (DRE e Insumos)" 
          : "Relatório Financeiro e de Faturamento";
        generatePDFTitleStyles(doc, reportTitle, config);
        
        if (finLayout === 'simples') {
          const tableData = filteredServices.map(s => {
            const client = clients.find(c => c.id === s.client_id);
            return [
              format(new Date(s.scheduled_at), 'dd/MM/yyyy'),
              client?.name || 'N/A',
              s.type,
              `R$ ${formatCurrency(s.total_price)}`
            ];
          });
          const total = filteredServices.reduce((acc, s) => acc + s.total_price, 0);
          tableData.push(['', '', 'RECEITA TOTAL:', `R$ ${formatCurrency(total)}`]);
          
          autoTable(doc, {
            startY: 48,
            head: [['Data', 'Cliente', 'Serviço Resolvido', 'Receita']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [16, 185, 129], fontStyle: 'bold', halign: config.alignment },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            styles: { fontSize: config.fontSize, cellPadding: 5, halign: config.alignment },
            margin: { top: 48, bottom: 35, left: 14, right: 14 }
          });
        } else if (finLayout === 'detalhado') {
          const tableData = filteredServices.map(s => {
            const client = clients.find(c => c.id === s.client_id);
            const itemsDetail = s.items.map(i => i.description).join(', ');
            return [
              format(new Date(s.scheduled_at), 'dd/MM/yyyy HH:mm'),
              client?.name || 'N/A',
              s.type,
              itemsDetail || 'N/A',
              s.status.toUpperCase(),
              `R$ ${formatCurrency(s.total_price)}`
            ];
          });
          const total = filteredServices.reduce((acc, s) => acc + s.total_price, 0);
          tableData.push(['', '', '', '', 'RECEITA TOTAL:', `R$ ${formatCurrency(total)}`]);
          
          autoTable(doc, {
            startY: 48,
            head: [['Data/Hora', 'Cliente', 'Serviço', 'Composição', 'Status', 'Receita']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [15, 23, 42], fontStyle: 'bold', halign: config.alignment },
            styles: { fontSize: config.fontSize > 8 ? config.fontSize - 2 : config.fontSize, cellPadding: 4, halign: config.alignment },
            margin: { top: 48, bottom: 35, left: 14, right: 14 }
          });
        } else {
          // finLayout === 'dre' (Demonstrativo DRE Completo com Insumos e Despesas)
          const filterExpenseFunc = finPeriodType === 'all'
            ? () => true
            : (e: any) => isWithinInterval(parseLocalDateInput(e.date), interval);

          const periodExpenses = expenses.filter(filterExpenseFunc);
          const insumosExpenses = periodExpenses.filter(e => e.category === 'Produtos');
          const outrasExpenses = periodExpenses.filter(e => e.category !== 'Produtos');

          const totalReceitas = filteredServices.reduce((acc, s) => acc + s.total_price, 0);
          const totalInsumos = insumosExpenses.reduce((acc, e) => acc + e.amount, 0);
          const totalOutras = outrasExpenses.reduce((acc, e) => acc + e.amount, 0);
          const totalDespesas = totalInsumos + totalOutras;
          const lucroLiquido = totalReceitas - totalDespesas;

          const dreRows: any[] = [];

          dreRows.push(['', '1. RECEITAS DE SERVIÇOS', '', '']);
          filteredServices.forEach(s => {
            const client = clients.find(c => c.id === s.client_id);
            dreRows.push([
              format(new Date(s.scheduled_at), 'dd/MM/yyyy'),
              `Receita: ${s.type}`,
              client?.name || 'Cliente',
              `+ R$ ${formatCurrency(s.total_price)}`
            ]);
          });
          dreRows.push(['', 'TOTAL DE RECEITAS BRUTAS:', '', `R$ ${formatCurrency(totalReceitas)}`]);

          dreRows.push(['', '', '', '']);
          dreRows.push(['', '2. CUSTO DE INSUMOS E PRODUTOS (ESTOQUE)', '', '']);
          if (insumosExpenses.length === 0) {
            dreRows.push(['-', 'Nenhuma compra de insumo registrada no período', '-', 'R$ 0,00']);
          } else {
            insumosExpenses.forEach(e => {
              dreRows.push([
                format(parseLocalDateInput(e.date), 'dd/MM/yyyy'),
                'Compra de Insumos / Estoque',
                `${e.description} [${e.status === 'pago' ? 'PAGO' : 'A PAGAR'}]`,
                `- R$ ${formatCurrency(e.amount)}`
              ]);
            });
          }
          dreRows.push(['', 'SUBTOTAL CUSTO DE INSUMOS:', '', `- R$ ${formatCurrency(totalInsumos)}`]);

          dreRows.push(['', '', '', '']);
          dreRows.push(['', '3. OUTRAS DESPESAS OPERACIONAIS', '', '']);
          if (outrasExpenses.length === 0) {
            dreRows.push(['-', 'Nenhuma outra despesa no período', '-', 'R$ 0,00']);
          } else {
            outrasExpenses.forEach(e => {
              dreRows.push([
                format(parseLocalDateInput(e.date), 'dd/MM/yyyy'),
                e.category,
                `${e.description} [${e.status === 'pago' ? 'PAGO' : 'A PAGAR'}]`,
                `- R$ ${formatCurrency(e.amount)}`
              ]);
            });
          }
          dreRows.push(['', 'SUBTOTAL OUTRAS DESPESAS:', '', `- R$ ${formatCurrency(totalOutras)}`]);

          dreRows.push(['', '', '', '']);
          dreRows.push(['', 'RESULTADO LÍQUIDO DO PERÍODO (LUCRO REAL):', '', `${lucroLiquido >= 0 ? '+' : '-'} R$ ${formatCurrency(Math.abs(lucroLiquido))}`]);

          autoTable(doc, {
            startY: 48,
            head: [['Data', 'Classificação Contábil', 'Origem / Descrição Detalhada', 'Valor']],
            body: dreRows,
            theme: 'grid',
            headStyles: { fillColor: [15, 23, 42], fontStyle: 'bold', halign: config.alignment },
            styles: { fontSize: config.fontSize > 8 ? config.fontSize - 2 : config.fontSize, cellPadding: 4, halign: config.alignment },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            margin: { top: 48, bottom: 35, left: 14, right: 14 }
          });
        }
        attachPDFFooter(doc, periodStr, config);
        return doc;
      }
    });
    setIsFinModalOpen(false);
 };

  const generatePDF = (title: string, periodStr: string, data: any[], columns: string[]) => {
    const filename = `${title.toLowerCase().replace(/ /g, '_')}.pdf`;
    
    setPdfConfigState({
      isOpen: true,
      title: `Configurar: ${title}`,
      filename,
      generateDoc: (config: PdfConfig) => {
        const doc = new jsPDF(config.orientation, 'pt', 'a4');
        generatePDFTitleStyles(doc, title, config);
        
        autoTable(doc, {
          startY: 48,
          head: [columns],
          body: data,
          theme: 'striped',
          headStyles: { 
            fillColor: [30, 41, 59],
            fontSize: config.fontSize,
            fontStyle: 'bold',
            halign: config.alignment
          },
          styles: {
            fontSize: config.fontSize > 8 ? config.fontSize - 1 : config.fontSize,
            cellPadding: 4,
            halign: config.alignment
          },
          alternateRowStyles: {
            fillColor: [248, 250, 252]
          },
          margin: { top: 48, bottom: 35, left: 14, right: 14 },
        });
        
        attachPDFFooter(doc, periodStr, config);
        return doc;
      }
    });
  };

  const handleExportGeneric = () => {
    let start: Date, end: Date, titleMonthStr: string;

    if (reportPeriodType === 'custom' && reportCustomStart && reportCustomEnd) {
      start = new Date(`${reportCustomStart}T00:00:00`);
      end = new Date(`${reportCustomEnd}T23:59:59`);
      if (start > end) {
        toast.error('A Data Inicial não pode ser maior que a Data Final.');
        return;
      }
      titleMonthStr = `${format(start, 'dd/MM/yyyy')} até ${format(end, 'dd/MM/yyyy')}`;
    } else if (reportPeriodType === 'all') {
      start = new Date(2000, 0, 1);
      end = new Date(2100, 0, 1);
      titleMonthStr = 'Todo o Período';
    } else {
      start = new Date(reportYear, reportMonth, 1);
      end = endOfMonth(start);
      titleMonthStr = format(start, "MMMM yyyy", { locale: ptBR });
    }
    const interval = { start, end };

    const filterByDate = (item: any, field: string) => {
      if (reportPeriodType === 'all') return true;
      if (!item[field]) return true;
      return isWithinInterval(new Date(item[field]), interval);
    };

    if (exportType === 'clients') {
      const filtered = clients.filter(c => filterByDate(c, 'created_at'));
      const tableData = filtered.map(c => [
        c.name,
        c.phone,
        c.address ? `${c.address}${c.address_number ? ', ' + c.address_number : ''}${c.address_complement ? ' - ' + c.address_complement : ''}${c.bairro ? ', ' + c.bairro : ''}` : 'Não informado',
        c.property_type,
        format(new Date(c.created_at), 'dd/MM/yyyy')
      ]);
      generatePDF('Base de Clientes', titleMonthStr, tableData, ['Nome', 'Telefone', 'Endereço', 'Tipo Imóvel', 'Data Cadastro']);
    } else if (exportType === 'team') {
      const filtered = team.filter(t => filterByDate(t, 'created_at'));
      const tableData = filtered.map(t => [
        t.name,
        t.role,
        t.phone,
        t.active ? 'Ativo' : 'Inativo',
        t.commission_rate ? `${t.commission_rate}%` : 'N/A'
      ]);
      generatePDF('Equipe CleanControl', titleMonthStr, tableData, ['Nome', 'Função', 'Telefone', 'Status', 'Taxa Com.']);
    } else if (exportType === 'stock') {
      const tableData = stock.map(s => [
        s.name,
        s.category,
        `${s.quantity} ${s.unit}`,
        s.quantity <= s.min_quantity ? 'ALERTA / REPOR' : 'OK',
        `R$ ${formatCurrency(s.price_per_unit)}`
      ]);
      generatePDF('Inventário de Insumos', titleMonthStr, tableData, ['Item', 'Categoria', 'Quantidade', 'Status', 'Preço Unit.']);
    } else if (exportType === 'purchases') {
      const purchaseMoves = movements.filter(m => m.type === 'entrada' && filterByDate(m, 'date'));
      purchaseMoves.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      let totalCost = 0;
      const tableData = purchaseMoves.map(m => {
        const itemCost = (m.unit_cost || 0) * (m.quantity || 0);
        totalCost += itemCost;
        return [
          format(new Date(m.date), 'dd/MM/yyyy'),
          m.supplier_name || 'Estoque Inicial / Aquisição',
          m.stock_name,
          `${m.quantity} ${m.unit || ''}`,
          `R$ ${formatCurrency(m.unit_cost)}`,
          `R$ ${formatCurrency(itemCost)}`,
          m.notes || '-'
        ];
      });

      if (purchaseMoves.length === 0) {
        tableData.push(['-', 'Nenhuma compra ou reposição registrada no período', '-', '-', '-', 'R$ 0,00', '-']);
      } else {
        tableData.push(['', '', '', '', 'TOTAL COMPRADO:', `R$ ${formatCurrency(totalCost)}`, '']);
      }

      generatePDF('Compras e Reposições de Insumos', titleMonthStr, tableData, ['Data', 'Fornecedor', 'Produto', 'Qtd / Unidade', 'Custo Unit.', 'Total (R$)', 'Observação']);
    } else if (exportType === 'rework') {
      const filtered = reworkServices.filter(s => filterByDate(s, 'scheduled_at'));
      const tableData = filtered.map(s => {
        const client = clients.find(c => c.id === s.client_id);
        return [
          client?.name || 'N/A',
          format(new Date(s.scheduled_at), 'dd/MM/yyyy'),
          s.rework_reason || 'N/A',
          s.technician_notes || 'N/A'
        ];
      });
      generatePDF('Relatório de Retrabalhos', titleMonthStr, tableData, ['Cliente', 'Data', 'Motivo do Retrabalho', 'Anotação do Técnico']);
    } else if (exportType === 'cashflow') {
      const concluded = services.filter(s => s.status === 'concluido' && filterByDate(s, 'scheduled_at'));
      const paidExpenses = expenses.filter(e => e.status === 'pago' && filterByDate(e, 'date'));

      const transactions: { date: Date, type: string, description: string, amount: number }[] = [];
      
      concluded.forEach(s => {
        const client = clients.find(c => c.id === s.client_id);
        transactions.push({
          date: new Date(s.scheduled_at),
          type: 'Entrada',
          description: `Receita - ${client?.name || 'Cliente'}`,
          amount: s.total_price
        });
      });

      paidExpenses.forEach(e => {
        transactions.push({
          date: parseLocalDateInput(e.date),
          type: 'Saída',
          description: `Despesa - ${e.category} (${e.description})`,
          amount: -e.amount
        });
      });

      transactions.sort((a, b) => a.date.getTime() - b.date.getTime());

      let balance = 0;
      const tableData = transactions.map(t => {
        balance += t.amount;
        return [
          format(t.date, 'dd/MM/yyyy'),
          t.type,
          t.description,
          t.amount > 0 ? `+ R$ ${formatCurrency(t.amount)}` : `- R$ ${formatCurrency(Math.abs(t.amount))}`,
          `R$ ${formatCurrency(balance)}`
        ];
      });

      tableData.push(['', '', 'SALDO FINAL DO PERÍODO', '', `R$ ${formatCurrency(balance)}`]);

      generatePDF('Fluxo de Caixa Diário', titleMonthStr, tableData, ['Data', 'Tipo', 'Descrição', 'Valor', 'Saldo Acumulado']);
    }

    setIsPeriodModalOpen(false);
  };

 return (
 <motion.div 
 variants={container}
 initial="hidden"
 animate="show"
 className="p-4 lg:p-8 space-y-12"
 >
 <div 
   className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-2 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-4"
   style={{ top: `${headerHeight}px` }}
 >
  <div className="space-y-3">
  <motion.div variants={item} className="border-b border-white/20 pb-3">
  <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-3">
  <BarChart3 className="size-5 md:size-[24px] text-rose-500 filter drop-shadow-[0_2px_4px_rgba(244,63,94,0.15)]" /> RELATÓRIOS <span className="text-rose-500 ">HUB</span>
  </h1>
  <p className="text-slate-700 dark:text-slate-300 font-medium text-xs md:text-sm mt-0.5 italic">Exportação de dados e análise financeira.</p>
  </motion.div>
  </div>
 </div>

 <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-10">
 
 {/* 1. Financeiro */}
 <motion.div variants={item} className="glass-panel glass-panel-hover p-6 md:p-10 rounded-2xl md:rounded-[2rem] transition-all group relative overflow-hidden">
 <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-green-500/10 rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500 blur-xl" />
 
 <div className="relative z-10 space-y-6 md:space-y-8">
 <div className="flex items-center gap-4">
 <div className="w-12 h-12 md:w-16 md:h-16 rounded-full border border-green-500/20 text-green-500 flex items-center justify-center shrink-0">
 <DollarSign size={24} className="md:size-8" />
 </div>
 <h2 className="text-xl md:text-2xl font-bold text-slate-100 uppercase truncate">Financeiro</h2>
 </div>
 
 <p className="text-slate-700 dark:text-slate-300 font-medium text-base leading-relaxed">Controle detalhado de faturamento e receitas confirmadas.</p>
 
 <div className="flex flex-col gap-3 pt-2 md:pt-4">
 <button 
 className="w-full text-left glass-button py-6 md:py-8 px-4 md:px-6 rounded-xl md:rounded-2xl font-black uppercase text-[10px] md:text-xs tracking-widest text-slate-700 dark:text-slate-300 hover:text-white transition-all flex items-center group/btn" 
 onClick={() => setIsFinModalOpen(true)}
 >
 <SlidersHorizontal size={16} className="mr-3 text-green-500 group-hover/btn:text-white transition-all" /> CONFIGURAR FATURAMENTO
 </button>
 <Button 
  variant="ghost" 
  className="w-full justify-start text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 hover:border-green-500 group/btn transition-all py-6 md:py-8 rounded-2xl"
  onClick={() => { setExportType('cashflow'); setIsPeriodModalOpen(true); }}
  >
  <DollarSign size={16} className="mr-3 text-green-500 group-hover/btn:text-white transition-all" /> FLUXO DE CAIXA (PDF)
  <Download size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
  </Button>
 </div>
 </div>
 </motion.div>

 {/* 2. Operacional & Qualidade */}
 <motion.div variants={item} className="glass-panel glass-panel-hover p-6 md:p-10 rounded-2xl md:rounded-[2rem] transition-all group relative overflow-hidden">
 <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-blue-500/10 rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500 blur-xl" />
 
 <div className="relative z-10 space-y-6 md:space-y-8">
 <div className="flex items-center gap-4">
 <div className="w-12 h-12 md:w-16 md:h-16 rounded-full border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
 <BarChart3 size={24} className="md:size-8" />
 </div>
 <h2 className="text-xl md:text-2xl font-bold text-slate-100 uppercase truncate">Operacional</h2>
 </div>
 
 <p className="text-slate-700 dark:text-slate-300 font-medium text-base leading-relaxed">Avalie o desempenho, qualidade de serviço e problemas técnicos.</p>
 
 <div className="flex flex-col gap-3 pt-2 md:pt-4">
  <Button 
  variant="ghost" 
  className="w-full justify-start text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 hover:border-blue-900 group/btn transition-all py-6 md:py-8 rounded-2xl"
  onClick={() => { setExportType('rework'); setIsPeriodModalOpen(true); }}
  >
  <AlertTriangle size={16} className="mr-3 text-blue-500 group-hover/btn:text-white transition-all" /> OCORRÊNCIAS DE RETRABALHO
  <Download size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
  </Button>
 </div>
 </div>
 </motion.div>

 {/* 3. Estoque */}
 <motion.div variants={item} className="glass-panel glass-panel-hover p-6 md:p-10 rounded-2xl md:rounded-[2rem] transition-all group relative overflow-hidden">
 <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-orange-500/10 rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500 blur-xl" />
 
 <div className="relative z-10 space-y-6 md:space-y-8">
 <div className="flex items-center gap-4">
 <div className="w-12 h-12 md:w-16 md:h-16 rounded-full border border-orange-500/20 text-orange-500 flex items-center justify-center shrink-0">
 <Package size={24} className="md:size-8" />
 </div>
 <h2 className="text-xl md:text-2xl font-bold text-slate-100 uppercase truncate">Estoque</h2>
 </div>
 
 <p className="text-slate-700 dark:text-slate-300 font-medium text-base leading-relaxed">Controle de insumos de limpeza, consumo e necessidades de reposição.</p>
 
 <div className="flex flex-col gap-3 pt-2 md:pt-4">
  <Button 
  variant="ghost" 
  className="w-full justify-start text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 hover:border-orange-500 group/btn transition-all py-6 md:py-8 rounded-2xl"
  onClick={() => { setExportType('stock'); setIsPeriodModalOpen(true); }}
  >
  <FileText size={16} className="mr-3 text-orange-500 group-hover/btn:text-white transition-all" /> INVENTÁRIO ATUAL (PDF)
  <Download size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
  </Button>
  <Button 
  variant="ghost" 
  className="w-full justify-start text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 hover:border-emerald-500 group/btn transition-all py-6 md:py-8 rounded-2xl"
  onClick={() => { setExportType('purchases'); setIsPeriodModalOpen(true); }}
  >
  <ShoppingBag size={16} className="mr-3 text-emerald-500 group-hover/btn:text-white transition-all" /> COMPRAS E ENTRADAS (PDF)
  <Download size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
  </Button>
 </div>
 </div>
 </motion.div>

 {/* 4. Cadastros (Clientes e Equipe) */}
 <motion.div variants={item} className="glass-panel glass-panel-hover p-6 md:p-10 rounded-2xl md:rounded-[2rem] transition-all group relative overflow-hidden">
 <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-purple-500/10 rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500 blur-xl" />
 
 <div className="relative z-10 space-y-6 md:space-y-8">
 <div className="flex items-center gap-4">
 <div className="w-12 h-12 md:w-16 md:h-16 rounded-full border border-purple-500/20 text-purple-500 flex items-center justify-center shrink-0">
 <Users size={24} className="md:size-8" />
 </div>
 <h2 className="text-xl md:text-2xl font-bold text-slate-100 uppercase truncate">Cadastros</h2>
 </div>
 
 <p className="text-slate-700 dark:text-slate-300 font-medium text-base leading-relaxed">Extraia informações completas sobre sua carteira de clientes e seu time.</p>
 
 <div className="flex flex-col gap-3 pt-2 md:pt-4">
  <Button 
  variant="ghost" 
  className="w-full justify-start text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 hover:border-blue-900 group/btn transition-all py-6 md:py-8 rounded-2xl"
  onClick={() => { setExportType('clients'); setIsPeriodModalOpen(true); }}
  >
  <Users size={16} className="mr-3 text-purple-500 group-hover/btn:text-white transition-all" /> BASE DE CLIENTES
  <Download size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
  </Button>
  <Button 
  variant="ghost" 
  className="w-full justify-start text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 hover:border-blue-900 group/btn transition-all py-6 md:py-8 rounded-2xl"
  onClick={() => { setExportType('team'); setIsPeriodModalOpen(true); }}
  >
  <Briefcase size={16} className="mr-3 text-purple-500 group-hover/btn:text-white transition-all" /> MEMBROS DA EQUIPE
  <Download size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
  </Button>
 </div>
 </div>
 </motion.div>

 </div>

 {reworkServices.length > 0 && (
 <motion.div variants={item} className="space-y-6">
 <div className="flex items-center justify-between">
 <h3 className="text-xl font-black uppercase italic text-slate-700 dark:text-slate-300 tracking-wider">Histórico de Retrabalhos Recentes</h3>
 <span className="px-3 py-1 bg-red-100 text-red-600 text-[10px] font-black uppercase italic rounded-full rounded-tr-none">
 {reworkServices.length} Ocorrências
 </span>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
 {reworkServices.slice(0, 6).map((service) => {
 const client = clients.find(c => c.id === service.client_id);
 const isCompleted = service.status === 'concluido';
 return (
 <div 
 key={service.id} 
 className={cn(
 "card-base p-4 group transition-all",
 isCompleted ? "hover:border-amber-400" : "hover:border-red-500"
 )}
 >
 <div className="flex items-center justify-between mb-4">
 <div className="flex items-center gap-2">
 <div className={cn(
 "w-8 h-8 rounded-lg flex items-center justify-center",
 isCompleted ? "bg-amber-900/20 backdrop-blur-md text-amber-600 animate-pulse" : "bg-red-900/20 backdrop-blur-md text-red-600"
 )}
 >
 {isCompleted ? <CheckCircle2 size={14} className="text-amber-500 animate-pulse" /> : <AlertTriangle size={14} />}
 </div>
 <span className="text-[10px] font-black uppercase italic text-slate-700 dark:text-slate-300">ID #{service.id}</span>
 </div>
 <span className={cn(
 "text-[10px] font-black uppercase italic px-2 py-0.5 rounded-full border",
 isCompleted 
 ? "bg-amber-100 text-amber-700 border-amber-300 animate-pulse" 
 : "bg-red-100 text-red-700 border-red-200"
 )}
 >
 {isCompleted ? 'Retrabalho Concluído' : 'Em Retrabalho'}
 </span>
 </div>

 <div className="space-y-3">
 <div className="flex items-center gap-3">
 <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center overflow-hidden">
 <User size={16} className="text-slate-700 dark:text-slate-300" />
 </div>
 <div className="truncate">
 <p className="text-xs font-black uppercase italic text-white line-clamp-1">{client?.name}</p>
 <div className="flex items-center gap-1 text-[10px] text-slate-700 dark:text-slate-300">
 <Clock size={10} />
 {format(new Date(service.scheduled_at), 'dd MMM yyyy', { locale: ptBR })}
 </div>
 </div>
 </div>

 <div className={cn(
 "p-3 rounded-xl border",
 isCompleted 
 ? "bg-amber-950/40 border-amber-500/30" 
 : "bg-red-950/40 border-red-500/30"
 )}
 >
 <p className={cn(
 "text-[10px] font-black uppercase italic mb-1 tracking-tighter",
 isCompleted ? "text-amber-300" : "text-red-300"
 )}
 >Motivo do Retrabalho:</p>
 <p className="text-[11px] text-slate-700 dark:text-slate-300 italic line-clamp-2 leading-tight">
 "{service.rework_reason}"
 </p>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </motion.div>
 )}

 <motion.div variants={item} className="glass-panel p-8 md:p-12 rounded-2xl md:rounded-[3rem] shadow-lg relative overflow-hidden group">
 <div className="absolute -right-20 -top-20 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl opacity-50 group-hover:scale-150 transition-transform duration-1000" />
 
 <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8">
 <div className="space-y-1 text-center md:text-left">
 <h3 className="text-xl md:text-3xl font-bold uppercase text-slate-100 tracking-widest">Precisa de mais <span className="text-sky-400">insights</span>?</h3>
 <p className="text-sm md:text-base text-slate-700 dark:text-slate-300 font-medium">Resumo analítico automático do seu negócio.</p>
 </div>
 <button onClick={() => setIsIAModalOpen(true)} className="w-full md:w-auto glass-button py-5 md:py-6 px-10 md:px-12 rounded-xl md:rounded-2xl text-slate-100 font-bold uppercase tracking-widest text-xs md:text-sm hover:text-sky-300 transition-all border border-slate-700 hover:border-sky-500/50">Solicitar IA</button>
 </div>
 </motion.div>

 <Modal isOpen={isIAModalOpen} onClose={() => setIsIAModalOpen(false)} title="Análise Inteligente (IA)" size="lg">
   <div className="space-y-6">
     <div className="p-6 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-sky-500/20 shadow-xl relative overflow-hidden">
       <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
         <BarChart3 size={100} className="text-sky-400" />
       </div>
       <h4 className="text-sky-400 font-black uppercase tracking-widest text-[10px] mb-4 flex items-center gap-2">
         <div className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
         Resumo Executivo • {aiInsights.mes}
       </h4>
       
       <p className="text-slate-800 dark:text-slate-200 text-sm md:text-base font-medium leading-relaxed italic relative z-10">
         Neste mês de <span className="text-sky-300 font-bold capitalize">{aiInsights.mes}</span>, sua empresa já faturou <span className="text-emerald-400 font-black">R$ {aiInsights.faturamento.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span> com <span className="text-white font-bold">{aiInsights.qtdConcluidos}</span> serviço(s) concluído(s). 
         
         O serviço de maior sucesso tem sido <span className="text-amber-400 font-bold">"{aiInsights.bestServiceType}"</span>.
         <br/><br/>
         Olhando para o futuro, você possui <span className="text-sky-300 font-bold">R$ {aiInsights.faturamentoPendente.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span> garantidos em serviços a executar ({aiInsights.qtdPendentes}), além de <span className="text-violet-400 font-bold">R$ {aiInsights.valorOrcamentos.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span> em propostas esperando aprovação ({aiInsights.qtdOrcamentos} orçamentos).
       </p>
     </div>
     
     <div className="flex justify-end pt-2">
       <button onClick={() => setIsIAModalOpen(false)} className="glass-button py-4 px-10 text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 hover:text-white transition-all rounded-xl border border-white/20 bg-slate-700/60 hover:bg-white/10">Entendi</button>
     </div>
   </div>
 </Modal>

 <Modal isOpen={isFinModalOpen} onClose={() => setIsFinModalOpen(false)} title="Personalizar Relatório Financeiro">
 <div className="space-y-6">

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="md:col-span-2">
      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Tipo de Período</label>
      <select 
        value={finPeriodType} 
        onChange={e => setFinPeriodType(e.target.value as any)} 
        className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
      >
        <option value="month" className="bg-slate-900 text-white">Mês Específico</option>
        <option value="custom" className="bg-slate-900 text-white">Período Personalizado (De / Até)</option>
        <option value="all" className="bg-slate-900 text-white">Todo o Período</option>
      </select>
    </div>
  </div>

  {finPeriodType === 'month' && (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
      <div>
        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Mês de Referência</label>
        <select 
          value={finMonth} 
          onChange={e => setFinMonth(Number(e.target.value))} 
          className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
        >
          {Array.from({length: 12}).map((_, i) => (
            <option key={i} value={i} className="bg-slate-900 text-white">{format(new Date(2020, i, 1), 'MMMM', { locale: ptBR }).toUpperCase()}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Ano</label>
        <select 
          value={finYear} 
          onChange={e => setFinYear(Number(e.target.value))} 
          className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
        >
          {Array.from({length: 5}).map((_, i) => {
            const y = currentDate.getFullYear() - i;
            return <option key={y} value={y} className="bg-slate-900 text-white">{y}</option>;
          })}
        </select>
      </div>
    </div>
  )}

  {finPeriodType === 'custom' && (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
      <div>
        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Data Inicial (De)</label>
        <input 
          type="date"
          value={finCustomStart} 
          onChange={e => setFinCustomStart(e.target.value)} 
          className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
        />
      </div>
      <div>
        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Data Final (Até)</label>
        <input 
          type="date"
          value={finCustomEnd} 
          onChange={e => setFinCustomEnd(e.target.value)} 
          className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
        />
      </div>
    </div>
  )}
 
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Status dos Serviços</label>
 <select 
 value={finStatus} 
 onChange={e => setFinStatus(e.target.value as 'concluido' | 'todos')} 
 className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
 >
 <option value="concluido" className="bg-slate-900 text-white">Apenas Concluídos / Receita Real</option>
 <option value="todos" className="bg-slate-900 text-white">Todos (Inclui Agendamentos/Retrabalho)</option>
 </select>
 </div>
 <div>
 <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Apresentação e Estrutura</label>
 <select 
 value={finLayout} 
 onChange={e => setFinLayout(e.target.value as 'simples' | 'detalhado')} 
 className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all"
 >
 <option value="simples" className="bg-slate-900 text-white">Faturamento Simples (Receitas de Serviços)</option>
 <option value="detalhado" className="bg-slate-900 text-white">Faturamento Detalhado (Composição de Itens e Status)</option>
 <option value="dre" className="bg-slate-900 text-white">Demonstrativo DRE Completo (Receitas, Compras de Insumos e Lucro Líquido)</option>
 </select>
 </div>
 </div>
 
 
 <div className="pt-6 border-t border-white/20 flex flex-col-reverse sm:flex-row justify-end gap-3 mt-4">
 <button onClick={() => setIsFinModalOpen(false)} className="w-full sm:w-auto glass-button py-4 px-6 font-black uppercase tracking-widest text-[10px] rounded-xl text-slate-700 dark:text-slate-300 hover:text-white transition-all">
 Cancelar
 </button>
 {!(finPeriodType === 'custom' && (!finCustomStart || !finCustomEnd)) && (
   <button 
     onClick={handleExportFinanceiro} 
     className="w-full sm:w-auto glass-button border-green-500/30 py-4 px-6 text-green-500 font-bold uppercase tracking-widest text-[10px] rounded-xl hover:text-white hover:border-green-400 hover:bg-green-500/10 active:scale-95 transition-all flex items-center justify-center">
     <FileText size={14} className="mr-2" /> Gerar Relatório
   </button>
 )}
 </div>
 </div>
 </Modal>

  <Modal isOpen={isPeriodModalOpen} onClose={() => setIsPeriodModalOpen(false)} title="Filtrar Relatório por Período">
    <div className="space-y-6">

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Tipo de Período</label>
          <select 
            value={reportPeriodType} 
            onChange={e => setReportPeriodType(e.target.value as any)} 
            className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          >
            <option value="month" className="bg-slate-900 text-white">Mês Específico</option>
            <option value="custom" className="bg-slate-900 text-white">Período Personalizado (De / Até)</option>
            <option value="all" className="bg-slate-900 text-white">Todo o Período</option>
          </select>
        </div>
      </div>

      {reportPeriodType === 'month' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Mês de Referência</label>
            <select 
              value={reportMonth} 
              onChange={e => setReportMonth(Number(e.target.value))} 
              className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
            >
              {Array.from({length: 12}).map((_, i) => (
                <option key={i} value={i} className="bg-slate-900 text-white">{format(new Date(2020, i, 1), 'MMMM', { locale: ptBR }).toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Ano</label>
            <select 
              value={reportYear} 
              onChange={e => setReportYear(Number(e.target.value))} 
              className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
            >
              {Array.from({length: 5}).map((_, i) => {
                const y = currentDate.getFullYear() - i;
                return <option key={y} value={y} className="bg-slate-900 text-white">{y}</option>;
              })}
            </select>
          </div>
        </div>
      )}

      {reportPeriodType === 'custom' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Data Inicial (De)</label>
            <input 
              type="date"
              value={reportCustomStart} 
              onChange={e => setReportCustomStart(e.target.value)} 
              className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">Data Final (Até)</label>
            <input 
              type="date"
              value={reportCustomEnd} 
              onChange={e => setReportCustomEnd(e.target.value)} 
              className="w-full px-4 py-3 bg-[rgba(15,23,42,0.6)] border border-white/20 rounded-xl text-sm font-bold text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
            />
          </div>
        </div>
      )}

      <p className="text-[10px] text-slate-700 dark:text-slate-300 italic mt-2">
        Apenas registros correspondentes a este período (agendamentos ou criações) serão incluídos no documento.
      </p>
      
      <div className="pt-6 border-t border-white/20 flex flex-col-reverse sm:flex-row justify-end gap-3 mt-4">
        <button onClick={() => setIsPeriodModalOpen(false)} className="w-full sm:w-auto glass-button py-4 px-6 font-black uppercase tracking-widest text-[10px] rounded-xl text-slate-700 dark:text-slate-300 hover:text-white transition-all">
          Cancelar
        </button>
        {!(reportPeriodType === 'custom' && (!reportCustomStart || !reportCustomEnd)) && (
          <button 
            onClick={handleExportGeneric} 
            className="w-full sm:w-auto glass-button border-blue-500/30 py-4 px-6 text-blue-500 font-bold uppercase tracking-widest text-[10px] rounded-xl hover:text-white hover:border-blue-400 hover:bg-blue-500/10 active:scale-95 transition-all flex items-center justify-center">
            <FileText size={14} className="mr-2" /> Gerar Relatório
          </button>
        )}
      </div>
    </div>
  </Modal>

 <PdfLayoutConfigurator
        isOpen={pdfConfigState.isOpen}
        onClose={() => setPdfConfigState(s => ({ ...s, isOpen: false }))}
        title={pdfConfigState.title}
        filename={pdfConfigState.filename}
        generateDoc={pdfConfigState.generateDoc}
      />
 </motion.div>
 );
}
