import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Service, ServiceItem } from '../types';
import { Truck, CheckCircle2, Package, Search, Calendar, ChevronRight } from 'lucide-react';
import { useClients } from '../hooks/useClients';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import BaixaRotasModal from '../components/BaixaRotasModal';

const KANBAN_COLUMNS = [
  { id: 'coletado', title: 'Coletado / Fila', color: 'bg-white/10 border-slate-300 text-white' },
  { id: 'em_lavagem', title: 'Em Lavagem', color: 'bg-blue-100 border-blue-200 text-blue-900' },
  { id: 'pronto', title: 'Pronto / Seco', color: 'bg-emerald-100 border-emerald-200 text-emerald-900' },
  { id: 'entrega_agendada', title: 'Entrega Agend.', color: 'bg-amber-100 border-amber-200 text-amber-900' },
  { id: 'retorno', title: 'Retorno', color: 'bg-red-100 border-red-300 text-red-900' },
  { id: 'entregue', title: 'Entregue', color: 'bg-white/10 border-white/20 text-slate-300' }
] as const;

type RugItemCard = {
  serviceId: number;
  item: ServiceItem;
  clientName: string;
  serviceDate: Date;
  status: string;
  serviceStatus: string;
};

export default function Tapetes() {
  const [rugs, setRugs] = useState<RugItemCard[]>([]);
  const { clients } = useClients();
  const [search, setSearch] = useState('');
  const [baixaModalOpen, setBaixaModalOpen] = useState<{ isOpen: boolean; type: 'coleta' | 'entrega' }>({ isOpen: false, type: 'coleta' });
  const navigate = useNavigate();

  const fetchRugs = async () => {
    try {
      const allServices = await db.services.toArray();
      const allClients = await db.clients.toArray();
      
      const rugsList: RugItemCard[] = [];
      allServices.forEach(s => {
        if (s.status === 'orcamento' || s.status === 'cancelado' || s.is_delivery) return;
        
        s.items.forEach(item => {
          if (item.description.toLowerCase().includes('tapete') || item.description.toLowerCase().includes('carpete') || item.type?.toLowerCase().includes('carpete')) {
            const c = allClients.find(c => c.id === s.client_id);
            rugsList.push({
              serviceId: s.id!,
              item: item,
              clientName: c?.name || 'Desconhecido',
              serviceDate: new Date(s.scheduled_at || s.created_at),
              status: item.rug_status || 'coletado',
              serviceStatus: s.status
            });
          }
        });
      });
      setRugs(rugsList.sort((a, b) => b.serviceDate.getTime() - a.serviceDate.getTime()));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchRugs();
    const handleDbUpdate = () => fetchRugs();
    window.addEventListener('cleancontrol-db-updated', handleDbUpdate);
    return () => window.removeEventListener('cleancontrol-db-updated', handleDbUpdate);
  }, []);

  const handleDragStart = (e: React.DragEvent, serviceId: number, itemId: string) => {
    e.dataTransfer.setData('serviceId', serviceId.toString());
    e.dataTransfer.setData('itemId', itemId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const serviceId = Number(e.dataTransfer.getData('serviceId'));
    const itemId = e.dataTransfer.getData('itemId');

    if (!serviceId || !itemId) return;

    try {
      const service = await db.services.get(serviceId);
      if (service) {
        const itemIndex = service.items.findIndex(i => i.id === itemId);
        if (itemIndex > -1) {
          service.items[itemIndex].rug_status = newStatus as any;
          await db.services.update(serviceId, { items: service.items });
          window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));
          toast.success('Status do tapete atualizado!');
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao atualizar status');
    }
  };

  const filteredRugs = rugs.filter(r => 
    r.clientName.toLowerCase().includes(search.toLowerCase()) || 
    r.item.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-800/80 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-3 uppercase italic">
            <Package size={28} className="text-pink-500" /> Kanban de Tapetes
          </h1>
          <p className="text-sm text-slate-300 font-medium mt-1">Gerencie a lavanderia de tapetes arrastando os cartões.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input
              type="text"
              placeholder="Buscar por cliente ou tapete..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-white/20 bg-slate-700/60 backdrop-blur-md text-sm font-bold focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all shadow-inner"
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <button 
              onClick={() => setBaixaModalOpen({ isOpen: true, type: 'coleta' })}
              className="flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white px-4 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all border border-blue-500/30 whitespace-nowrap flex-1"
            >
              <Package size={16} /> Baixa Coletas
            </button>
            <button 
              onClick={() => setBaixaModalOpen({ isOpen: true, type: 'entrega' })}
              className="flex items-center justify-center gap-2 bg-amber-600/20 hover:bg-amber-600 text-amber-400 hover:text-white px-4 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all border border-amber-500/30 whitespace-nowrap flex-1"
            >
              <Package size={16} /> Baixa Entregas
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x min-h-[60vh] items-stretch">
        {KANBAN_COLUMNS.map(col => {
          const colRugs = filteredRugs.filter(r => r.status === col.id);
          return (
            <div 
              key={col.id} 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className={cn(
                "flex-shrink-0 w-80 rounded-3xl border p-4 flex flex-col gap-3 snap-center",
                col.color, "bg-opacity-50"
              )}
            >
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-black uppercase tracking-wider text-sm flex items-center gap-2">
                  {col.id === 'entregue' && <CheckCircle2 size={16} />}
                  {col.title}
                </h3>
                <span className="text-xs font-bold bg-white/50 px-2 py-0.5 rounded-full shadow-sm">{colRugs.length}</span>
              </div>
              
              <div className="flex flex-col gap-3 overflow-y-auto pr-1 flex-1">
                {colRugs.map(rug => (
                  <div 
                    key={rug.item.id + '-' + rug.serviceId}
                    draggable={rug.serviceStatus !== 'aguardando_coleta' && rug.serviceStatus !== 'agendado'}
                    onDragStart={(e) => handleDragStart(e, rug.serviceId, rug.item.id || '')}
                    className={cn(
                      "p-4 rounded-2xl border shadow-sm transition-all group",
                      (rug.serviceStatus === 'aguardando_coleta' || rug.serviceStatus === 'agendado')
                        ? "bg-slate-700/60 backdrop-blur-md border-white/20 opacity-60"
                        : "bg-slate-800/80 backdrop-blur-md border-white/20 hover:shadow-md cursor-grab active:cursor-grabbing hover:border-pink-300"
                    )}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex flex-col">
                        <p className="font-bold text-white text-sm leading-tight">{rug.item.description}</p>
                        {rug.item.return_reason && (
                          <span className="text-[10px] text-red-400 italic mt-1 bg-red-900/20 px-2 py-0.5 rounded border border-red-500/20">
                            {rug.item.return_reason}
                          </span>
                        )}
                      </div>
                      {(rug.serviceStatus === 'aguardando_coleta' || rug.serviceStatus === 'agendado') && (
                        <span className="text-[9px] font-black uppercase text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full ml-2 text-center whitespace-nowrap">
                          Aguardando<br/>Coleta
                        </span>
                      )}
                    </div>
                    <div 
                      className="flex flex-col gap-1.5 mt-3 cursor-pointer group-hover:opacity-90"
                      onClick={() => navigate(`/agenda?service=${rug.serviceId}`)}
                    >
                      <p className="text-[10px] font-black uppercase text-slate-300 tracking-wider flex items-center justify-between gap-1">
                         <span>Cliente</span>
                         <span className="text-pink-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"><Calendar size={10} /> Abrir Agenda</span>
                      </p>
                      <p className="text-xs font-bold text-blue-200 truncate bg-blue-900/40 hover:bg-blue-900/60 transition-colors backdrop-blur-md px-2 py-1.5 rounded-md border border-blue-500/20">{rug.clientName}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 mt-2">
                      <p className="text-[10px] font-black uppercase text-slate-300 tracking-wider flex items-center gap-1">
                        <Calendar size={12} /> Data do Pedido
                      </p>
                      <p className="text-xs font-bold text-slate-200">{format(rug.serviceDate, "dd MMM yyyy", { locale: ptBR })}</p>
                    </div>
                  </div>
                ))}
                {colRugs.length === 0 && (
                  <div className="text-center p-6 border-2 border-dashed border-slate-300/50 rounded-2xl opacity-50">
                    <p className="text-xs font-bold uppercase tracking-wider">Vazio</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {baixaModalOpen.isOpen && (
        <BaixaRotasModal
          isOpen={baixaModalOpen.isOpen}
          onClose={() => setBaixaModalOpen({ ...baixaModalOpen, isOpen: false })}
          type={baixaModalOpen.type}
        />
      )}
    </div>
  );
}
