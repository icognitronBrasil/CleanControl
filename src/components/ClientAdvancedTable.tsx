import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Client, Service } from '../types';
import { Search, Filter, ArrowUpDown, MoreVertical, X, CheckCircle2, Clock, PlayCircle, AlertCircle, RefreshCw, Download, ChevronDown, ChevronUp, Calendar, DollarSign, MapPin, Briefcase, FileText, Loader2, Phone } from 'lucide-react';
import { Button } from './ui/Button';
import { Input, NumericInput, CurrencyInput } from './ui/Input';
import { Modal } from './ui/Modal';
import { useNavigate } from 'react-router-dom';
import { formatPhone, formatCurrency } from '../utils/formatters';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import PdfLayoutConfigurator, { PdfConfig } from './ui/PdfLayoutConfigurator';
import { db } from '../lib/db';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ClientAdvancedTableProps {
  clients: Client[];
  services: Service[];
  onViewHistory: (client: Client) => void;
  onEditClient: (client: Client) => void;
}

export default function ClientAdvancedTable({ clients, services, onViewHistory, onEditClient }: ClientAdvancedTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<string>('todos');
  const [sortField, setSortField] = useState<'name' | 'created_at' | 'total_services' | 'total_revenue'>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Advanced Filters State
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dateType, setDateType] = useState<'created_at' | 'lastMovementDate'>('lastMovementDate');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [revenueMin, setRevenueMin] = useState('');
  const [revenueMax, setRevenueMax] = useState('');
  const [servicesMin, setServicesMin] = useState('');
  const [servicesMax, setServicesMax] = useState('');
  const [cityFilter, setCityFilter] = useState('todos');

  // PDF Export State
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const pdfRef = useRef<HTMLDivElement>(null);

  // Extract unique cities
  const uniqueCities = useMemo(() => {
    const cities = clients.map(c => c.cidade).filter(Boolean) as string[];
    return Array.from(new Set(cities)).sort();
  }, [clients]);

  // Enrich clients with movement data (only active clients by default)
  const enrichedClients = useMemo(() => {
    return clients.filter(c => !c.archived).map(client => {
      const clientServices = services.filter(s => String(s.client_id) === String(client.id));
      const completedServices = clientServices.filter(s => s.status === 'concluido');
      const totalRevenue = completedServices.reduce((sum, s) => sum + s.total_price, 0);
      const lastService = clientServices.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
      
      const statusCounts = clientServices.reduce((acc, current) => {
        const s = current.status;
        if (!acc[s]) acc[s] = 0;
        acc[s]++;
        return acc;
      }, {} as Record<string, number>);

      return {
        ...client,
        clientServices,
        totalRevenue,
        totalServices: clientServices.length,
        completedServices: completedServices.length,
        statusCounts,
        lastMovementStatus: lastService?.status || 'Nenhum',
        lastMovementDate: lastService?.created_at || client.created_at,
      };
    });
  }, [clients, services]);

  // Apply Filters
  const filteredData = useMemo(() => {
    let result = enrichedClients;

    // Check if any filter is active
    const isFilterActive = 
      searchTerm !== '' || 
      statusFilter !== 'todos' || 
      propertyTypeFilter !== 'todos' || 
      cityFilter !== 'todos' || 
      startDate !== '' || 
      endDate !== '' || 
      revenueMin !== '' || 
      revenueMax !== '' || 
      servicesMin !== '' || 
      servicesMax !== '';

    if (isFilterActive) {
      if (searchTerm) {
        const lowerTerm = searchTerm.toLowerCase();
        result = result.filter(c => 
          c.name.toLowerCase().includes(lowerTerm) || 
          (c.phone || '').includes(searchTerm) || (c.social_handle || '').toLowerCase().includes(lowerTerm) || 
          (c.email && c.email.toLowerCase().includes(lowerTerm)) ||
          (c.address && c.address.toLowerCase().includes(lowerTerm)) ||
          (c.cidade && c.cidade.toLowerCase().includes(lowerTerm))
        );
      }

      if (statusFilter !== 'todos') {
        if (statusFilter === 'Nenhum') {
          result = result.filter(c => c.clientServices.length === 0);
        } else {
          result = result.filter(c => c.clientServices.some(s => s.status === statusFilter));
        }
      }

      if (propertyTypeFilter !== 'todos') {
        result = result.filter(c => c.property_type === propertyTypeFilter);
      }

      if (cityFilter !== 'todos') {
        result = result.filter(c => c.cidade === cityFilter);
      }

      if (startDate || endDate) {
        const start = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0;
        const endObj = endDate ? new Date(`${endDate}T23:59:59.999`) : new Date(2100, 1, 1);
        const end = endObj.getTime();

        result = result.filter(c => {
          const d = new Date(dateType === 'created_at' ? c.created_at : c.lastMovementDate).getTime();
          return d >= start && d <= end;
        });
      }

      if (revenueMin !== '' && Number(revenueMin) > 0) {
        result = result.filter(c => c.totalRevenue >= Number(revenueMin));
      }
      
      if (revenueMax !== '' && Number(revenueMax) > 0) {
        result = result.filter(c => c.totalRevenue <= Number(revenueMax));
      }

      if (servicesMin !== '') {
        result = result.filter(c => c.totalServices >= Number(servicesMin));
      }

      if (servicesMax !== '') {
        result = result.filter(c => c.totalServices <= Number(servicesMax));
      }
    } else {
      // No filters active: we show all clients.
      result = [...result]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    // Sort
    result.sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];
      
      if (sortField === 'total_services') {
        aValue = a.totalServices;
        bValue = b.totalServices;
      } else if (sortField === 'total_revenue') {
        aValue = a.totalRevenue;
        bValue = b.totalRevenue;
      } else if (sortField === 'created_at') {
        aValue = new Date(a.created_at).getTime();
        bValue = new Date(b.created_at).getTime();
      } else {
        aValue = String(a.name).toLowerCase();
        bValue = String(b.name).toLowerCase();
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [enrichedClients, searchTerm, statusFilter, propertyTypeFilter, sortField, sortDirection, cityFilter, startDate, endDate, dateType, revenueMin, revenueMax, servicesMin, servicesMax]);

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc'); // Default to desc for dates and numbers, though name might prefer asc.
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'concluido': return <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-md text-[10px] font-black uppercase flex items-center gap-1 w-max"><CheckCircle2 size={12}/> Concluído</span>;
      case 'agendado': return <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-md text-[10px] font-black uppercase flex items-center gap-1 w-max"><Clock size={12}/> Agendado</span>;
      case 'orcamento': return <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-md text-[10px] font-black uppercase flex items-center gap-1 w-max"><AlertCircle size={12}/> Orçamento</span>;
      case 'retrabalho': return <span className="bg-orange-100 text-orange-800 px-2.5 py-1 rounded-md text-[10px] font-black uppercase flex items-center gap-1 w-max"><RefreshCw size={12}/> Retrabalho (Fila)</span>;
      case 'retrabalho_agendado': return <span className="bg-red-100 text-red-800 px-2.5 py-1 rounded-md text-[10px] font-black uppercase flex items-center gap-1 w-max"><RefreshCw size={12}/> Retrabalho Agendado</span>;
      case 'cancelado': return <span className="bg-red-100 text-red-800 px-2.5 py-1 rounded-md text-[10px] font-black uppercase flex items-center gap-1 w-max"><X size={12}/> Cancelado</span>;
      default: return <span className="bg-white/10 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-md text-[10px] font-black uppercase w-max">{status}</span>;
    }
  };


  const createPdfDocument = async (config: PdfConfig) => {
    const { fontSize, alignment, orientation } = config;
    const doc = new jsPDF(orientation, 'pt', 'a4');

    const storedSettings = await db.settings.toArray();
    const settingsMap = storedSettings.reduce((acc: any, curr) => ({ ...acc, [curr.key]: curr.value }), {});
    const logoUrl = settingsMap['logoUrl'];
    const companyName = settingsMap['companyName'] || 'CleanControl';

    const margin = 40;
    let currentPosition = margin;
    const pageWidth = doc.internal.pageSize.getWidth();

    const getX = () => {
      if (alignment === 'center') return pageWidth / 2;
      if (alignment === 'right') return pageWidth - margin;
      return margin;
    };
    const textOptions = { align: alignment };

    // Company Header
    if (logoUrl) {
      try {
        if (alignment === 'left') {
           doc.addImage(logoUrl, 'PNG', margin, currentPosition - 5, 40, 40);
           doc.setFontSize(22);
           doc.setFont('helvetica', 'bold');
           doc.text(companyName, margin + 50, currentPosition + 25, textOptions);
        } else {
           // For center/right, just put text for now to avoid complex logo math
           doc.setFontSize(22);
           doc.setFont('helvetica', 'bold');
           doc.text(companyName, getX(), currentPosition + 25, textOptions);
        }
        currentPosition += 50;
      } catch (e) {
        console.error('Failed to add logo', e);
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(companyName, getX(), currentPosition, textOptions);
        currentPosition += 20;
      }
    } else {
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(companyName, getX(), currentPosition, textOptions);
      currentPosition += 20;
    }

    doc.setFontSize(fontSize + 4);
    doc.setFont('helvetica', 'normal');
    doc.text("Relatório de Clientes", getX(), currentPosition, textOptions);
    currentPosition += 20;

    doc.setFontSize(fontSize - 2);
    if (statusFilter !== 'todos') {
      doc.text(`Status: ${statusFilter.toUpperCase()}`, getX(), currentPosition, textOptions);
      currentPosition += 15;
    }
    if (propertyTypeFilter !== 'todos') {
      doc.text(`Tipo de Imóvel: ${propertyTypeFilter}`, getX(), currentPosition, textOptions);
      currentPosition += 15;
    }
    if (cityFilter !== 'todos') {
      doc.text(`Cidade: ${cityFilter}`, getX(), currentPosition, textOptions);
      currentPosition += 15;
    }
    if (searchTerm) {
      doc.text(`Busca: "${searchTerm}"`, getX(), currentPosition, textOptions);
      currentPosition += 15;
    }
    if (revenueMin || revenueMax) {
      doc.text(`Faturamento (R$): ${revenueMin ? 'Mín ' + revenueMin : ''} ${revenueMax ? 'Máx ' + revenueMax : ''}`, getX(), currentPosition, textOptions);
      currentPosition += 15;
    }
    currentPosition += 15;

    const tableColumn = ["Cliente / Tipo", "Contato / Endereço", "Movimentação & Status", "Faturamento", "Desde / Ult. Movimento"];
    const tableRows = filteredData.map(client => {
      const sortedStatuses = Object.entries(client.statusCounts || {}).sort((a,b)=> (b[1] as number) - (a[1] as number));
      const statuses = sortedStatuses.map(([k,v]) => {
        let label = k;
        switch(k) {
          case 'concluido': label = 'Concluído'; break;
          case 'agendado': label = 'Agendado'; break;
          case 'orcamento': label = 'Orçamento'; break;
          case 'retrabalho': label = 'Retrabalho'; break;
          case 'retrabalho_agendado': label = 'Retrabalho Agendado'; break;
          case 'cancelado': label = 'Cancelado'; break;
          default: break;
        }
        return `${label}: ${v}`;
      }).join('\n');
      
      const contactInfo = [
        client.phone,
        client.email ? client.email : "",
        `${client.address || ''}${client.cidade ? ` - ${client.cidade}` : ''}`
      ].filter(Boolean).join('\n');

      return [
        `${client.name}\n[${client.property_type}]`,
        contactInfo,
        `Total: ${client.totalServices}\n${statuses}`,
        `R$ ${client.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        `Cliente desde: ${format(new Date(client.created_at), 'dd/MM/yyyy')}\nÚltimo Reg: ${format(new Date(client.lastMovementDate), 'dd/MM/yyyy')}`
      ];
    });

    const reportDateStr = `Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`;

    autoTable(doc, {
      startY: currentPosition,
      head: [tableColumn],
      body: tableRows,
      theme: 'grid',
      styles: { fontSize: fontSize, halign: alignment, cellPadding: 4, textColor: [0, 0, 0], lineColor: [200, 200, 200], lineWidth: 0.5 },
      headStyles: { halign: alignment, fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0 },
      pageBreak: 'auto',
      rowPageBreak: 'avoid', // Prevents rows from being cut across pages
      margin: { bottom: 60, top: 40, left: margin, right: margin },
      didDrawPage: (data) => {
        // Footer: Page number and date/time
        const pageCount = (doc as any).internal.getNumberOfPages();
        const str = `Página ${pageCount}`;
        const pageHeight = doc.internal.pageSize.getHeight();
        const pageWidth = doc.internal.pageSize.getWidth();
        const periodStr = (startDate || endDate) 
          ? `${startDate ? format(new Date(startDate + 'T00:00:00'), 'dd/MM/yyyy') : 'Início'} até ${endDate ? format(new Date(endDate + 'T23:59:59'), 'dd/MM/yyyy') : 'Atual'}`
          : 'Todo o Período';
        const footerText = `Período do Relatório: ${periodStr} | Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`;
        
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);

        // Linha sutil separadora acima do rodapé
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.line(margin, pageHeight - 38, pageWidth - margin, pageHeight - 38);
        
        // Left side: Period and Date
        doc.text(footerText, margin, pageHeight - 25);
        
        // Right side: Page number
        doc.text(str, pageWidth - margin, pageHeight - 25, { align: 'right' });
      }
    });

    return doc;
  };

  return (
    <div className="bg-white dark:bg-slate-800/80 backdrop-blur-md rounded-[2rem] border border-white/20 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-280px)] lg:h-[calc(100vh-250px)] relative">
      <div className="p-5 border-b border-white/20 bg-slate-700/60 space-y-4">
        {/* Filters Top */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 w-full max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300" size={18} />
            <Input 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome, telefone, email, endereço ou cidade..." 
              className="pl-10 h-12 bg-white dark:bg-slate-800/80 backdrop-blur-md rounded-xl text-sm font-bold italic shadow-sm border-white/20"
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <Button 
              onClick={() => setShowAdvanced(!showAdvanced)} 
              variant="outline" 
              className={cn("h-12 px-4 rounded-xl text-xs font-black uppercase tracking-wider bg-white dark:bg-slate-800/80 backdrop-blur-md shadow-sm flex items-center gap-2", showAdvanced ? "border-sky-400 text-sky-400 bg-sky-950/40" : "text-slate-300")}
            >
              <Filter size={16} />
              Filtros Avançados
              {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </Button>
            <Button 
              onClick={() => setShowPdfPreview(true)} 
              variant="primary" 
              className="h-12 px-6 rounded-xl text-xs font-black uppercase tracking-wider bg-red-600 hover:bg-red-700 text-white shadow-sm flex items-center gap-2"
            >
              <FileText size={16} /> PDF
            </Button>
          </div>
        </div>

        {/* Filters Row */}
        {showAdvanced && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 card-base shadow-sm animate-in slide-in-from-top-2">
            {/* Location & Contact Filter */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1"><MapPin size={12}/> Localização & Imóvel</label>
              <div className="flex flex-col gap-2">
                <select 
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-white/20 bg-slate-800/40 text-sm font-bold text-slate-800 dark:text-slate-200 italic outline-none focus:border-blue-900"
                >
                  <option value="todos">Cidades (Todas)</option>
                  {uniqueCities.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select 
                  value={propertyTypeFilter}
                  onChange={(e) => setPropertyTypeFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-white/20 bg-slate-800/40 text-sm font-bold text-slate-800 dark:text-slate-200 italic outline-none focus:border-blue-900"
                >
                  <option value="todos">Tipos de Imóvel (Todos)</option>
                  <option value="Residencial">Residencial</option>
                  <option value="Apartamento">Apartamento</option>
                  <option value="Comercial">Comercial</option>
                </select>
              </div>
            </div>

            {/* Status & Engagement */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1"><Briefcase size={12}/> Movimentação e Status</label>
              <div className="flex flex-col gap-2">
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-white/20 bg-slate-800/40 text-sm font-bold text-slate-800 dark:text-slate-200 italic outline-none focus:border-blue-900"
                >
                  <option value="todos">Status Atual (Todos)</option>
                  <option value="orcamento">Orçamento em Aberto</option>
                  <option value="agendado">Agendado</option>
                  <option value="concluido">Concluído</option>
                  <option value="retrabalho">Retrabalho</option>
                  <option value="retrabalho_agendado">Retrabalho Agendado</option>
                  <option value="cancelado">Cancelado</option>
                  <option value="Nenhum">Sem Registro de Movimentação</option>
                </select>
                <div className="flex items-center gap-2">
                  <NumericInput 
                    placeholder="Qtd. Mín."
                    value={servicesMin}
                    onChange={(e) => setServicesMin(e.target.value)}
                    className="h-9 text-xs font-bold"
                  />
                  <span className="text-slate-700 dark:text-slate-300">-</span>
                  <NumericInput 
                    placeholder="Qtd. Máx."
                    value={servicesMax}
                    onChange={(e) => setServicesMax(e.target.value)}
                    className="h-9 text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Financial Filter */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1"><DollarSign size={12}/> Faturamento (R$)</label>
              <div className="flex items-center gap-2">
                  <CurrencyInput 
                    placeholder="Min (R$)"
                    value={revenueMin ? Number(revenueMin) : 0}
                    onChange={(val) => setRevenueMin(String(val))}
                    className="h-9 text-xs font-bold"
                  />
                <span className="text-slate-700 dark:text-slate-300">-</span>
                  <CurrencyInput 
                    placeholder="Máx (R$)"
                    value={revenueMax ? Number(revenueMax) : 0}
                    onChange={(val) => setRevenueMax(String(val))}
                    className="h-9 text-xs font-bold"
                  />
              </div>
              <div className="text-[10px] text-slate-700 dark:text-slate-300 font-medium px-1">Filtre faixa de valor faturado.</div>
            </div>

            {/* Period Filter */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1"><Calendar size={12}/> Período</label>
              <div className="flex flex-col gap-2">
                <select 
                  value={dateType}
                  onChange={(e) => setDateType(e.target.value as any)}
                  className="h-9 px-3 rounded-lg border border-white/20 bg-slate-800/40 text-xs font-bold text-slate-800 dark:text-slate-200 italic outline-none focus:border-blue-900"
                >
                  <option value="lastMovementDate">Data Última Movimentação</option>
                  <option value="created_at">Data de Cadastro Cliente</option>
                </select>
                <div className="flex items-center gap-2">
                  <Input 
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 text-xs font-bold w-full p-2"
                  />
                  <span className="text-slate-700 dark:text-slate-300">-</span>
                  <Input 
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 text-xs font-bold w-full p-2"
                  />
                </div>
              </div>
            </div>

            <div className="col-span-full flex justify-end mt-2 border-t border-white/20 pt-4">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 hover:text-slate-700 dark:text-slate-300"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('todos');
                  setPropertyTypeFilter('todos');
                  setCityFilter('todos');
                  setStartDate('');
                  setEndDate('');
                  setRevenueMin('');
                  setRevenueMax('');
                  setServicesMin('');
                  setServicesMax('');
                }}
              >
                Limpar Todos os Filtros
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[1000px]">
          <thead className="bg-white/10 text-slate-800 dark:text-slate-200 text-[10px] uppercase font-black tracking-widest sticky top-0 z-10">
            <tr>
              <th className="p-4 pl-6 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => toggleSort('name')}>
                <div className="flex items-center gap-1.5">
                  Cliente {sortField === 'name' && <ArrowUpDown size={12} className="text-blue-600" />}
                </div>
              </th>
              <th className="p-4">Contato & Endereço</th>
              <th className="p-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 cursor-pointer hover:text-slate-800 dark:text-slate-200 transition-colors w-max" onClick={() => toggleSort('total_services')}>
                    Movimentação {sortField === 'total_services' && <ArrowUpDown size={12} className="text-blue-600" />}
                  </div>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-7 px-2 py-0 border border-white/20 rounded-md bg-white dark:bg-slate-800/80 backdrop-blur-md text-slate-800 dark:text-slate-200 text-[10px] font-bold outline-none cursor-pointer hover:bg-slate-800/40 w-max"
                  >
                    <option value="todos">Todos</option>
                    <option value="orcamento">Orçamentos</option>
                    <option value="agendado">Agendados</option>
                    <option value="concluido">Concluído</option>
                    <option value="retrabalho">Retrabalho</option>
                    <option value="retrabalho_agendado">Retrabalho Agendado</option>
                    <option value="cancelado">Cancelado</option>
                    <option value="Nenhum">Nenhum</option>
                  </select>
                </div>
              </th>
              <th className="p-4 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => toggleSort('total_revenue')}>
                <div className="flex items-center gap-1.5">
                  Faturamento {sortField === 'total_revenue' && <ArrowUpDown size={12} className="text-blue-600" />}
                </div>
              </th>
              <th className="p-4 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => toggleSort('created_at')}>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  Desde / Ult. Movimento {sortField === 'created_at' && <ArrowUpDown size={12} className="text-blue-600" />}
                </div>
              </th>
              <th className="p-4 pr-6 text-right w-24">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredData.length > 0 ? filteredData.map((client) => (
              <tr key={client.id} className="hover:bg-slate-700/60 transition-colors group">
                <td className="p-4 pl-6 align-top max-w-[200px]">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-white truncate" title={client.name}>{client.name}</span>
                    <span className="text-[10px] bg-white/10 text-white font-bold uppercase w-max px-2 py-0.5 rounded-full tracking-wider">
                      {client.property_type}
                    </span>
                  </div>
                </td>
                <td className="p-4 align-top max-w-[250px]">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Phone size={11} className="text-slate-700 dark:text-slate-300" />
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{client.phone ? formatPhone(client.phone) : 'Sem telefone'}</span>
                    </div>
                    {client.social_handle && (
                      <span className="text-[11px] font-bold text-pink-400">
                        {client.social_handle.startsWith('@') ? client.social_handle : `@${client.social_handle}`}
                      </span>
                    )}
                    {client.email && <span className="text-xs text-slate-700 dark:text-slate-300 truncate" title={client.email}>{client.email}</span>}
                    <span className="text-xs text-slate-700 dark:text-slate-300 truncate" title={client.address}>{client.address}{client.cidade ? ` - ${client.cidade}` : ''}</span>
                  </div>
                </td>
                <td className="p-4 align-top">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-sm font-bold text-slate-800 dark:text-slate-200 mb-1 pb-1 border-b border-white/20">
                      <span>Total</span>
                      <span className="bg-slate-800 text-white px-2 py-0.5 rounded-md text-xs">{client.totalServices}</span>
                    </div>
                    {Object.entries(client.statusCounts || {}).sort((a,b)=>(b[1] as number)-(a[1] as number)).map(([key, count]) => {
                      let label = key;
                      switch(key) {
                        case 'concluido': label = 'Concluído'; break;
                        case 'agendado': label = 'Agendado'; break;
                        case 'orcamento': label = 'Orçamento'; break;
                        case 'retrabalho': label = 'Retrabalho (Fila)'; break;
                        case 'retrabalho_agendado': label = 'Retrabalho Agendado'; break;
                        case 'cancelado': label = 'Cancelado'; break;
                        default: break;
                      }
                      return (
                        <div key={key} className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300">
                          <span className="font-medium text-slate-700 dark:text-slate-300 uppercase tracking-wider">{label}</span>
                          <span className="font-bold bg-white/10 px-1.5 py-0.5 rounded text-white">{count as number}</span>
                        </div>
                      )
                    })}
                  </div>
                </td>
                <td className="p-4 align-top">
                  <span className="text-base font-black italic text-emerald-700">
                    R$ {client.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </td>
                <td className="p-4 align-top">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-black text-slate-700 dark:text-slate-300">Cliente desde: <span className="text-slate-800 dark:text-slate-200">{format(new Date(client.created_at), 'dd/MM/yyyy')}</span></span>
                    <span className="text-[10px] uppercase font-black text-slate-700 dark:text-slate-300 mt-1">Último Reg: <span className="text-slate-800 dark:text-slate-200">{format(new Date(client.lastMovementDate), 'dd/MM/yyyy')}</span></span>
                  </div>
                </td>
                <td className="p-4 pr-6 align-top">
                  <div className="flex items-center justify-end gap-2 text-slate-700 dark:text-slate-300">
                    <button 
                      onClick={() => onEditClient(client)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors hover:text-slate-800 dark:text-slate-200" 
                      title="Opções de Cliente / Editar"
                    >
                      <MoreVertical size={16} />
                    </button>
                    <button 
                      onClick={() => onViewHistory(client)}
                      className="text-[10px] px-3 py-1.5 font-black uppercase italic bg-sky-500/20 border border-sky-500/30 backdrop-blur-md text-sky-300 rounded-lg hover:bg-sky-500 hover:text-white transition-colors"
                    >
                      Ver Histórico
                    </button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={6} className="p-16 text-center text-slate-700 dark:text-slate-300">
                  <div className="flex flex-col items-center gap-4">
                    <Search size={48} className="text-slate-800 dark:text-slate-200" />
                    <div>
                      <p className="font-black italic text-lg text-slate-800 dark:text-slate-200">Nenhum resultado encontrado.</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">Ajuste os filtros ou o termo de busca para visualizar clientes.</p>
                    </div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
          {filteredData.length > 0 && (
            <tfoot className="bg-slate-800/40 border-t border-white/20 sticky bottom-0 z-10">
              <tr>
                <td colSpan={2} className="p-4 pl-6 text-xs font-black uppercase text-slate-700 dark:text-slate-300">
                  Total Exibido: {filteredData.length} clientes
                </td>
                <td colSpan={1} className="p-4 text-xs font-black uppercase text-slate-700 dark:text-slate-300">
                  Total Serviços: {filteredData.reduce((acc, c) => acc + c.totalServices, 0)}
                </td>
                <td colSpan={3} className="p-4 text-base font-black italic text-emerald-700">
                  Total Faturado: R$ {filteredData.reduce((acc, c) => acc + c.totalRevenue, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <PdfLayoutConfigurator
        isOpen={showPdfPreview}
        onClose={() => setShowPdfPreview(false)}
        title="Configurar e Gerar PDF"
        filename={`relatorio_clientes_${format(new Date(), 'dd_MM_yyyy')}.pdf`}
        generateDoc={createPdfDocument}
      />
    </div>
  );
}
