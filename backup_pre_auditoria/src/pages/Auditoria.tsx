import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../lib/db';
import { ActivityLog } from '../types';
import { motion } from 'motion/react';
import { ShieldCheck, Search, Filter, Calendar, Users, Briefcase, DollarSign, Package, User } from 'lucide-react';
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
    const allLogs = await db.activityLog.toArray();
    setLogs(allLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
    window.addEventListener('cleancontrol-db-updated', fetchLogs);
    return () => window.removeEventListener('cleancontrol-db-updated', fetchLogs);
  }, []);

  const getEntityIcon = (type: string) => {
    switch(type) {
      case 'cliente': return <Users size={14} className="text-amber-500" />;
      case 'service': return <Briefcase size={14} className="text-blue-500" />;
      case 'financeiro': return <DollarSign size={14} className="text-emerald-500" />;
      case 'estoque': return <Package size={14} className="text-orange-500" />;
      default: return <ShieldCheck size={14} className="text-slate-300" />;
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (selectedEntity !== 'all' && log.entity_type !== selectedEntity) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const details = log.details.toLowerCase();
        const action = log.action.toLowerCase();
        if (!details.includes(query) && !action.includes(query)) return false;
      }
      return true;
    });
  }, [logs, selectedEntity, searchQuery]);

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
              <p className="text-slate-300 font-medium text-xs mt-0.5">Rastreamento completo de atividades do sistema.</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input
                type="text"
                placeholder="Buscar em logs (operador, ação...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-800/80 border border-white/20 rounded-xl text-xs font-medium text-white placeholder-slate-500 focus:ring-2 focus:ring-purple-500/50 outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex bg-slate-700/60 rounded-xl p-1 border border-white/20 overflow-x-auto w-full md:w-auto mt-4 gap-1">
          {[
            { id: 'all', label: 'Todos os Logs', icon: Filter },
            { id: 'cliente', label: 'Clientes', icon: Users },
            { id: 'service', label: 'Serviços/Orçamentos', icon: Briefcase },
            { id: 'financeiro', label: 'Financeiro', icon: DollarSign },
            { id: 'estoque', label: 'Estoque', icon: Package },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedEntity(tab.id)}
                className={`px-4 py-2 flex-1 md:flex-none flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all shrink-0 ${selectedEntity === tab.id ? 'bg-purple-600 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-slate-700/60'}`}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <motion.div variants={item} className="bg-slate-800/80 backdrop-blur-md p-6 rounded-[2rem] border border-white/20 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/20 text-slate-300 text-[10px] font-black uppercase tracking-wider italic">
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">Módulo</th>
                <th className="py-3 px-4">Ação Realizada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredLogs.length > 0 ? filteredLogs.map((log) => {
                const parts = (log.details || '').split(';;');
                const operator = parts.length > 1 ? parts[0] : 'Sistema';
                const actionDetails = parts.length > 1 ? parts[1] : log.details;

                return (
                  <tr key={log.id} className="hover:bg-slate-700/60 transition-colors group">
                    <td className="py-3 px-4 text-xs font-bold text-slate-300">
                      <div className="flex items-center gap-2">
                        <Calendar size={12} className="text-slate-300" />
                        {format(new Date(log.timestamp), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                        <User size={12} className="text-slate-300" />
                        {operator}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-slate-700/60 px-2 py-1 rounded-md">
                        {getEntityIcon(log.entity_type)}
                        {log.entity_type === 'service' ? 'Serviço' : log.entity_type}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-black text-white italic">{log.action}</p>
                      <p className="text-[11px] font-medium text-slate-300 mt-0.5 truncate max-w-xl" title={actionDetails}>
                        {actionDetails}
                      </p>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={4} className="py-10 text-center">
                    {loading ? (
                      <span className="text-sm font-bold text-slate-300 italic">Carregando logs da auditoria...</span>
                    ) : (
                      <span className="text-sm font-bold text-slate-300 italic">Nenhum log encontrado para estes filtros.</span>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
