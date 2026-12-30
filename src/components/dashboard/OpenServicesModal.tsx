import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { formatPhone } from '../../utils/formatters';

function cn(...inputs: any[]) {
 return inputs.filter(Boolean).join(' ');
}

interface OpenServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  sortedOpenServices: any[];
  clientMap: Map<number, any>;
  teamMap: Map<number, any>;
  onNavigateToAgenda: (serviceId: number, date: Date) => void;
}

export function OpenServicesModal({
  isOpen,
  onClose,
  sortedOpenServices,
  clientMap,
  teamMap,
  onNavigateToAgenda
}: OpenServicesModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, isOpen]);

  const filteredServices = useMemo(() => {
    return sortedOpenServices.filter(s => {
      const client = clientMap.get(s.client_id);
      const clientName = client ? client.name.toLowerCase() : "";
      const serviceType = s.type.toLowerCase();
      const query = searchQuery.toLowerCase();
      return clientName.includes(query) || serviceType.includes(query);
    });
  }, [sortedOpenServices, clientMap, searchQuery]);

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
      title="Serviços Agendados e Não Finalizados"
      size="xl"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-700/60 backdrop-blur-md p-4 rounded-2xl border border-dashed border-white/20">
          <div>
            <h3 className="text-xs font-black uppercase italic tracking-widest text-slate-700 dark:text-slate-300">Visão Geral dos Agendamentos</h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium italic mt-0.5">Listagem unificada em tempo real de serviços pendentes de conclusão.</p>
          </div>
          <div className="flex gap-5">
            <div className="text-right">
              <span className="text-[8px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest italic">Serviços</span>
              <span className="text-xl font-black text-blue-900 italic">{filteredServices.length}</span>
            </div>
            <div className="text-right border-l border-white/20 pl-5">
              <span className="text-[8px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest italic">Valor Aberto</span>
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
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-150 bg-white dark:bg-slate-800/80 backdrop-blur-md text-white text-xs font-bold uppercase italic tracking-wider focus:outline-none focus:ring-2 focus:ring-blue-900/40 placeholder:text-slate-700 dark:text-slate-300 placeholder:normal-case placeholder:font-medium placeholder:italic"
          />
        </div>

        <div className="hidden md:block overflow-x-auto rounded-2xl border border-white/20 shadow-sm max-h-[50vh] custom-scrollbar bg-white dark:bg-slate-800/80 backdrop-blur-md">
          <table className="w-full text-left border-collapse min-w-[750px]">
            <thead className="sticky top-0 bg-slate-700/60 backdrop-blur-md border-b border-slate-150 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 z-10">
              <tr>
                <th className="py-4 px-5">Cliente</th>
                <th className="py-4 px-4">Serviço</th>
                <th className="py-4 px-4">Agendamento</th>
                <th className="py-4 px-4">Responsável</th>
                <th className="py-4 px-4 text-right">Preço</th>
                <th className="py-4 px-4 text-center">Status</th>
                <th className="py-4 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700 dark:text-slate-300">
              {paginatedServices.length > 0 ? (
                paginatedServices.map(service => {
                  const client = clientMap.get(service.client_id);
                  const technician = teamMap.get(service.team_member_id);
                  const date = new Date(service.scheduled_at);
                  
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
                      <td className="py-4 px-4">
                        {technician ? (
                          <span className="inline-flex items-center gap-1 bg-blue-900/30 backdrop-blur-md/50 text-blue-900 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase italic tracking-wider">
                            👤 {technician.name.split(' ')[0]}
                          </span>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300 font-black uppercase italic tracking-widest text-[10px] border border-dashed border-white/20 px-2 py-0.5 rounded-lg">Definir</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right font-black text-white text-[13px] italic">
                        R$ {service.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={cn(
                          "inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest leading-none border mx-auto",
                          (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? "bg-red-900/20 backdrop-blur-md text-red-700 border-red-200" :
                            "bg-blue-900/30 backdrop-blur-md text-blue-700 border-blue-200"
                          )}>
                            {(service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? 'Retrabalho' : 'Agendado'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          onClick={() => handleNavigate(service)}
                          className="text-[10px] px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white font-black uppercase italic tracking-widest rounded-xl transition-all active:scale-95 shadow-sm hover:shadow-md cursor-pointer"
                        >
                          Ir para Agenda
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-slate-700 dark:text-slate-300 uppercase tracking-widest italic font-black text-[11px]">
                    Nenhum agendamento pendente encontrado para a busca.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="block md:hidden space-y-4 max-h-[50vh] overflow-y-auto pr-1 custom-scrollbar">
          {paginatedServices.length > 0 ? (
            paginatedServices.map(service => {
              const client = clientMap.get(service.client_id);
              const technician = teamMap.get(service.team_member_id);
              const date = new Date(service.scheduled_at);
              
              return (
                <div key={service.id} className="p-4 rounded-xl border border-slate-150 bg-white dark:bg-slate-800/80 backdrop-blur-md shadow-sm space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="font-black text-white italic uppercase tracking-tight text-xs">{client?.name || 'Não cadastrado'}</div>
                      <div className="text-[10px] text-slate-700 dark:text-slate-300 font-mono tracking-wider mt-0.5">{formatPhone(client?.phone) || 'N/A'}</div>
                    </div>
                    <span className={cn(
                      "inline-block px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest leading-none border",
                      (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? "bg-red-900/20 backdrop-blur-md text-red-700 border-red-200" :
                        "bg-blue-900/30 backdrop-blur-md text-blue-700 border-blue-200"
                      )}>
                        {(service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? 'Retrabalho' : 'Agendado'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-700/60 backdrop-blur-md p-2.5 rounded-lg border border-white/20">
                    <div>
                      <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Serviço</span>
                      <div className="font-black text-slate-800 dark:text-slate-200 uppercase italic mt-0.5">{service.type}</div>
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Agendamento</span>
                      <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {format(date, "dd/MM", { locale: ptBR })} - {format(date, "HH:mm")}
                      </div>
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Responsável</span>
                      <div className="mt-0.5">
                        {technician ? (
                          <span className="inline-flex items-center gap-1 bg-blue-900/30 backdrop-blur-md/50 text-blue-900 px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase italic tracking-wider">
                            👤 {technician.name.split(' ')[0]}
                          </span>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300 font-black uppercase italic tracking-widest text-[8px] border border-dashed border-white/20 px-1.5 py-0.5 rounded-md">Definir</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Valor</span>
                      <div className="font-black text-emerald-600 italic text-[11px] mt-0.5">
                        R$ {service.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      onClick={() => handleNavigate(service)}
                      className="w-full text-center text-[10px] py-2 bg-blue-900 hover:bg-blue-950 text-white font-black uppercase italic tracking-widest rounded-lg transition-all active:scale-95 shadow-sm block cursor-pointer"
                    >
                      Ir para Agenda
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 text-slate-700 dark:text-slate-300 uppercase tracking-widest italic font-black text-[10px]">
              Nenhum agendamento pendente encontrado para a busca.
            </div>
          )}
        </div>
        
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-700/60 backdrop-blur-md p-4 rounded-2xl border border-white/20">
            <span className="text-[10px] uppercase font-black italic text-slate-405">
              Página {page} de {totalPages} ({filteredServices.length} itens no total)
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
                    page === p ? "bg-blue-900 text-white " : ""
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
