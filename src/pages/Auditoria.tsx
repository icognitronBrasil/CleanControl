import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../lib/db';
import { subscribeToDbUpdates } from '../lib/sync';
import { ActivityLog } from '../types';
import { motion } from 'motion/react';
import { ShieldCheck, Search, Filter, Calendar, Users, Briefcase, DollarSign, Package, User, Layers, Target, UserCheck, Truck, Settings, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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

export default function Auditoria() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntity, setSelectedEntity] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const PAGE_SIZE = 50;
  const [headerHeight, setHeaderHeight] = useState(96);

  useEffect(() => {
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

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const allLogs = await db.activityLog.orderBy('timestamp').reverse().toArray();
      setLogs(allLogs);
    } catch (err) {
      console.error('Erro ao carregar logs de auditoria:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    return subscribeToDbUpdates(fetchLogs);
  }, []);

  const getEntityIcon = (type: string) => {
    switch(type) {
      case 'cliente': return <Users size={14} className="text-amber-500" />;
      case 'service': return <Briefcase size={14} className="text-blue-500" />;
      case 'tapetes': return <Layers size={14} className="text-cyan-400" />;
      case 'crm': return <Target size={14} className="text-pink-400" />;
      case 'equipe': return <UserCheck size={14} className="text-indigo-400" />;
      case 'frota':
      case 'equipamento':
      case 'fornecedor': return <Truck size={14} className="text-teal-400" />;
      case 'configuracao': return <Settings size={14} className="text-purple-400" />;
      case 'financeiro': return <DollarSign size={14} className="text-emerald-500" />;
      case 'estoque': return <Package size={14} className="text-orange-500" />;
      default: return <ShieldCheck size={14} className="text-slate-700 dark:text-slate-300" />;
    }
  };

  const getEntityLabel = (type: string) => {
    const map: Record<string, string> = {
      cliente: 'Cliente',
      service: 'Serviço',
      tapetes: 'Tapetes',
      crm: 'CRM',
      equipe: 'Equipe',
      frota: 'Frota',
      equipamento: 'Equipamento',
      fornecedor: 'Fornecedor',
      configuracao: 'Configuração',
      financeiro: 'Financeiro',
      estoque: 'Estoque',
    };
    return map[type] || type;
  };

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (selectedEntity !== 'all') {
        if (selectedEntity === 'recursos') {
          if (!['frota', 'equipamento', 'fornecedor'].includes(log.entity_type)) return false;
        } else if (log.entity_type !== selectedEntity) {
          return false;
        }
      }
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const details = (log.details || '').toLowerCase();
        const action = (log.action || '').toLowerCase();
        const op = (log.operator || '').toLowerCase();
        if (!details.includes(query) && !action.includes(query) && !op.includes(query)) return false;
      }
      if (startDate) {
        const start = new Date(`${startDate}T00:00:00`);
        if (new Date(log.timestamp) < start) return false;
      }
      if (endDate) {
        const end = new Date(`${endDate}T23:59:59`);
        if (new Date(log.timestamp) > end) return false;
      }
      return true;
    });
  }, [logs, selectedEntity, searchQuery, startDate, endDate]);

  const handleExportCsv = () => {
    const header = ['Data/Hora', 'Operador', 'Modulo', 'Acao', 'Detalhes'];
    const rows = filteredLogs.map(log => {
      const rawDetails = log.details || '';
      const sepIdx = rawDetails.indexOf(';;');
      const op = log.operator || (sepIdx !== -1 ? rawDetails.slice(0, sepIdx) : 'Sistema');
      const det = log.operator ? rawDetails : (sepIdx !== -1 ? rawDetails.slice(sepIdx + 2) : rawDetails);
      return [
        format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm'),
        op,
        getEntityLabel(log.entity_type),
        log.action || '',
        det,
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(';');
    });
    const csv = '\uFEFF' + [header.join(';'), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria_cleancontrol_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedEntity, searchQuery, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, currentPage]);

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 lg:p-8 space-y-6"
    >
      <div 
        className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300"
        style={{ top: `${headerHeight}px` }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <ShieldCheck size={28} className="text-purple-500 filter drop-shadow-[0_2px_4px_rgba(168,85,247,0.3)]" />
            <div>
              <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
                Auditoria <span className="text-purple-500">Global</span>
              </h1>
              <p className="text-slate-700 dark:text-slate-300 font-medium text-xs mt-0.5">Rastreamento completo de atividades do sistema.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input
                type="text"
                placeholder="Buscar (operador, ação...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-800/80 border border-white/20 rounded-xl text-xs font-medium text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500/50 outline-none"
              />
            </div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="Data Inicial"
              className="px-2.5 py-2 bg-slate-800/80 border border-white/20 rounded-xl text-xs font-bold text-white outline-none"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="Data Final"
              className="px-2.5 py-2 bg-slate-800/80 border border-white/20 rounded-xl text-xs font-bold text-white outline-none"
            />
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} /> CSV
            </button>
          </div>
        </div>

        <div className="flex bg-slate-700/60 rounded-xl p-1 border border-white/20 overflow-x-auto w-full md:w-auto mt-4 gap-1">
          {[
            { id: 'all', label: 'Todos', icon: Filter },
            { id: 'cliente', label: 'Clientes', icon: Users },
            { id: 'service', label: 'Serviços/Orç.', icon: Briefcase },
            { id: 'tapetes', label: 'Tapetes', icon: Layers },
            { id: 'crm', label: 'CRM', icon: Target },
            { id: 'financeiro', label: 'Financeiro', icon: DollarSign },
            { id: 'estoque', label: 'Estoque', icon: Package },
            { id: 'equipe', label: 'Equipe', icon: UserCheck },
            { id: 'recursos', label: 'Frota/Equip./Forn.', icon: Truck },
            { id: 'configuracao', label: 'Configs', icon: Settings },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedEntity(tab.id)}
                className={`px-4 py-2 flex-1 md:flex-none flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all shrink-0 ${selectedEntity === tab.id ? 'bg-purple-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:text-white hover:bg-slate-700/60'}`}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <motion.div variants={item} className="card-base rounded-[2rem] p-4 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/20 text-slate-700 dark:text-slate-300 text-[10px] font-black uppercase tracking-wider italic">
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">Módulo</th>
                <th className="py-3 px-4">Ação Realizada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginatedLogs.length > 0 ? paginatedLogs.map((log) => {
                const rawDetails = log.details || '';
                const sepIdx = rawDetails.indexOf(';;');
                const operator = log.operator || (sepIdx !== -1 ? rawDetails.slice(0, sepIdx) : 'Sistema');
                const actionDetails = log.operator
                  ? rawDetails
                  : (sepIdx !== -1 ? rawDetails.slice(sepIdx + 2) : rawDetails);

                const isExpanded = expandedLogId === log.id;
                return (
                  <tr
                    key={log.id}
                    onClick={() => setExpandedLogId(isExpanded ? null : (log.id ?? null))}
                    className="hover:bg-slate-700/60 transition-colors group cursor-pointer"
                  >
                    <td className="py-3 px-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <Calendar size={12} className="text-slate-700 dark:text-slate-300" />
                        {format(new Date(log.timestamp), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <User size={12} className="text-slate-700 dark:text-slate-300" />
                        {operator}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-slate-700/60 px-2 py-1 rounded-md">
                        {getEntityIcon(log.entity_type)}
                        {getEntityLabel(log.entity_type)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-black text-white italic">{log.action}</p>
                      <p
                        className={`text-[11px] font-medium text-slate-300 mt-0.5 ${isExpanded ? 'whitespace-pre-wrap break-words' : 'truncate max-w-xl'}`}
                        title={actionDetails}
                      >
                        {actionDetails}
                      </p>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={4} className="py-10 text-center">
                    {loading ? (
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-300 italic">Carregando logs da auditoria...</span>
                    ) : (
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-300 italic">Nenhum log encontrado para estes filtros.</span>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredLogs.length > PAGE_SIZE && (
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/10 text-xs font-bold text-slate-300">
            <span>
              Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredLogs.length)} de {filteredLogs.length} registros
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/15 hover:bg-slate-700 disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronLeft size={14} /> Anterior
              </button>
              <span className="px-2 text-purple-300">
                Página {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/15 hover:bg-slate-700 disabled:opacity-40 flex items-center gap-1"
              >
                Próxima <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
