import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { formatPhone } from '../../utils/formatters';
import { getServiceCompetenceDate } from '../../utils/financialCompetence';

function cn(...inputs: any[]) {
 return inputs.filter(Boolean).join(' ');
}

interface MonthlyServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  monthlyServices: any[];
  clientMap: Map<number, any>;
  onNavigateToAgenda: (serviceId: number, date: Date) => void;
}

export function MonthlyServicesModal({
  isOpen,
  onClose,
  monthlyServices,
  clientMap,
  onNavigateToAgenda
}: MonthlyServicesModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, isOpen]);

  const filteredServices = useMemo(() => {
    return monthlyServices.filter(s => {
      const client = clientMap.get(s.client_id);
      const clientName = client ? client.name.toLowerCase() : "";
      const serviceType = s.type.toLowerCase();
      const query = searchQuery.toLowerCase();
      return clientName.includes(query) || serviceType.includes(query);
    });
  }, [monthlyServices, clientMap, searchQuery]);

  const paginatedServices = useMemo(() => {
    const startIndex = (page - 1) * 10;
    return filteredServices.slice(startIndex, startIndex + 10);
  }, [filteredServices, page]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredServices.length / 10) || 1;
  }, [filteredServices]);

  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  const handleNavigate = (service: any) => {
    handleClose();
    onNavigateToAgenda(service.id, new Date(service.scheduled_at));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Faturamento (Serviços do Mês)"
      size="xl"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-700/60 backdrop-blur-md p-4 rounded-2xl border border-dashed border-white/20">
          <div>
            <h3 className="text-xs font-black uppercase italic tracking-widest text-slate-700 dark:text-slate-300">Visão Geral Mensal</h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium italic mt-0.5">Listagem unificada de serviços concluídos (finalizados) deste mês.</p>
          </div>
          <div className="flex gap-5">
            <div className="text-right border-l border-white/20 pl-5">
              <span className="text-[8px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest italic">Total Computado</span>
              <span className="text-xl font-black text-emerald-600 italic">R$ {filteredServices.reduce((sum, s) => sum + s.total_price, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300" />
          <input
            type="text"
            placeholder="Buscar por cliente ou serviço..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-150 bg-white dark:bg-slate-800/80 backdrop-blur-md text-white text-xs font-bold uppercase italic tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-600/40 placeholder:text-slate-700 dark:text-slate-300 placeholder:normal-case placeholder:font-medium placeholder:italic"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/20 shadow-sm max-h-[50vh] custom-scrollbar bg-white dark:bg-slate-800/80 backdrop-blur-md">
          <table className="w-full text-left border-collapse min-w-[750px]">
            <thead className="sticky top-0 bg-slate-700/60 backdrop-blur-md border-b border-slate-150 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 z-10">
              <tr>
                <th className="py-4 px-5">Cliente</th>
                <th className="py-4 px-4">Serviço</th>
                <th className="py-4 px-4">Agendamento</th>
                <th className="py-4 px-4 text-right">Preço</th>
                <th className="py-4 px-4 text-center">Status</th>
                <th className="py-4 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700 dark:text-slate-300">
              {paginatedServices.length > 0 ? (
                paginatedServices.map(service => {
                  const client = clientMap.get(service.client_id);
                  const date = getServiceCompetenceDate(service);
                  
                  return (
                    <tr key={service.id} className="hover:bg-slate-700/60 backdrop-blur-md/40 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-black text-white italic uppercase tracking-tight text-[13px]">{client?.name || 'Não cadastrado'}</div>
                        <div className="text-[10px] text-slate-700 dark:text-slate-300 font-mono tracking-wider mt-0.5">{formatPhone(client?.phone) || 'N/A'}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-[10px] px-2 py-1 rounded-lg bg-slate-700/60 backdrop-blur-md font-black tracking-widest uppercase italic text-slate-700 dark:text-slate-300 border border-white/20">
                          {service.type}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-black text-white italic uppercase">{format(date, "dd 'de' MMMM", { locale: ptBR })}</div>
                        <div className="text-[10px] text-slate-700 dark:text-slate-300 font-mono mt-0.5">🕗 {format(date, "HH:mm")}</div>
                      </td>
                      <td className="py-4 px-4 text-right font-black text-white text-[13px] italic">
                        R$ {service.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={cn(
                          "inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest leading-none border mx-auto",
                          service.status === 'concluido' ? "bg-emerald-900/20 backdrop-blur-md text-emerald-700 border-emerald-200" :
                          (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? "bg-red-900/20 backdrop-blur-md text-red-700 border-red-200" :
                          "bg-blue-900/30 backdrop-blur-md text-blue-700 border-blue-200"
                        )}>
                          {service.status === 'concluido' ? 'Concluído' : (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? 'Retrabalho' : 'Agendado'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          onClick={() => handleNavigate(service)}
                          className="text-[10px] px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase italic tracking-widest rounded-xl transition-all active:scale-95 shadow-sm hover:shadow-md cursor-pointer"
                        >
                          Ir para Agenda
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-700 dark:text-slate-300 uppercase tracking-widest italic font-black text-[11px]">
                    Nenhum agendamento encontrado para o mês.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="flex justify-between items-center bg-slate-700/60 backdrop-blur-md p-4 rounded-2xl border border-white/20">
            <span className="text-[10px] uppercase font-black italic text-slate-700 dark:text-slate-300">
              Página {page} de {totalPages} 
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                disabled={page === 1}
                className="font-black italic uppercase text-[10px] px-3 h-8 rounded-lg disabled:opacity-40"
              >
                Anterior
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  size="sm"
                  variant={page === p ? "primary" : "outline"}
                  onClick={() => setPage(p)}
                  className={cn(
                    "font-black italic text-[10px] w-8 h-8 rounded-lg p-0 flex items-center justify-center",
                    page === p ? "bg-emerald-600 text-white border-0" : ""
                  )}
                >
                  {p}
                </Button>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                disabled={page === totalPages}
                className="font-black italic uppercase text-[10px] px-3 h-8 rounded-lg disabled:opacity-40"
              >
                Próximo
              </Button>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="px-6 py-4 rounded-xl text-[10px] font-black uppercase italic tracking-widest hover:bg-slate-700/60 backdrop-blur-md"
          >
            Fechar Visualização
          </Button>
        </div>
      </div>
    </Modal>
  );
}
