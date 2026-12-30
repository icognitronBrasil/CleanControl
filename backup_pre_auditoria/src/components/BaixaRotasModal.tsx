import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Service, Client } from '../types';
import { db } from '../lib/db';
import { format, isSameDay } from 'date-fns';
import { MapPin, Truck, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface BaixaRotasModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'coleta' | 'entrega';
}

export default function BaixaRotasModal({ isOpen, onClose, type }: BaixaRotasModalProps) {
  const [date, setDate] = useState<Date>(new Date());
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  // State to hold the checkout actions for each rug
  // Record<itemId, { status: 'sucesso' | 'falha', reason?: string }>
  const [actions, setActions] = useState<Record<string, { status: 'sucesso' | 'falha', reason?: string }>>({});

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, date]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const allServices = await db.services.toArray();
      const allClients = await db.clients.toArray();

      let filtered = allServices.filter(s => isSameDay(new Date(s.scheduled_at), date));

      if (type === 'coleta') {
        filtered = filtered.filter(s => s.status === 'agendado' && !s.is_delivery && s.items.length > 0 && s.items.every(i => i.type === 'tapete' || i.type === 'carpete'));
      } else {
        filtered = filtered.filter(s => s.is_delivery && s.status === 'agendado');
      }

      setServices(filtered);
      setClients(allClients);
      
      // Initialize actions
      const initialActions: typeof actions = {};
      filtered.forEach(s => {
        s.items.filter(i => i.type === 'tapete' || i.type === 'carpete').forEach(i => {
          initialActions[i.id!] = { status: 'sucesso' }; // default to success
        });
      });
      setActions(initialActions);

    } catch (err) {
      console.error(err);
      toast.error('Erro ao buscar rotas.');
    } finally {
      setLoading(false);
    }
  };

  const handleActionChange = (itemId: string, field: 'status' | 'reason', value: any) => {
    setActions(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [field]: value
      }
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      for (const s of services) {
        if (type === 'coleta') {
          // Process Coleta
          const newItems = [...s.items];
          let allFailed = true;

          newItems.forEach(item => {
            const action = actions[item.id!];
            if (action && action.status === 'sucesso') {
              item.rug_status = 'coletado';
              allFailed = false;
            } else if (action && action.status === 'falha') {
              item.rug_status = undefined; // Volta pra aguardando coleta logic
            }
          });

          if (allFailed) {
            // Se tudo falhou, volta o serviço inteiro para a fila de coletas
            await db.services.update(s.id!, { status: 'aguardando_coleta', items: newItems });
          } else {
            // Sucesso (parcial ou total)
            await db.services.update(s.id!, { status: 'na_lavanderia', items: newItems });
          }

        } else {
          // Process Entrega
          // O serviço de entrega ('coleta_entrega') é marcado como concluído.
          // O serviço ORIGINAL é atualizado com os status dos tapetes.
          if (!s.original_service_id) continue;
          
          const originalService = await db.services.get(s.original_service_id);
          if (!originalService) continue;

          const originalItems = [...originalService.items];
          let deliverySuccessCount = 0;

          s.items.forEach(deliveryItem => {
            const action = actions[deliveryItem.id!];
            const origItem = originalItems.find(i => i.id === deliveryItem.id);
            if (origItem) {
              if (action && action.status === 'sucesso') {
                origItem.rug_status = 'entregue';
                deliverySuccessCount++;
              } else if (action && action.status === 'falha') {
                origItem.rug_status = 'retorno';
                origItem.return_reason = action.reason || 'Sem motivo informado';
              }
            }
          });

          // Atualiza serviço original
          const allCompleted = originalItems.every(i => i.rug_status === 'entregue' || (i.type !== 'tapete' && i.type !== 'carpete'));
          await db.services.update(originalService.id!, {
            items: originalItems,
            ...(allCompleted ? { status: 'concluido' } : {})
          });

          // Atualiza serviço de entrega
          await db.services.update(s.id!, { status: 'concluido' });
        }
      }

      toast.success('Baixa realizada com sucesso!');
      window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao realizar baixa.');
    } finally {
      setLoading(false);
    }
  };

  const title = type === 'coleta' ? 'Dar Baixa em Coletas' : 'Dar Baixa em Entregas';
  const Icon = type === 'coleta' ? MapPin : Truck;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="xl">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-700/60 p-4 rounded-2xl border border-white/20">
          <p className="text-sm text-slate-300 font-medium">
            Selecione o que efetivamente chegou/foi entregue. O que falhar retornará ao fluxo adequado.
          </p>
          <Input 
            type="date"
            value={format(date, 'yyyy-MM-dd')}
            onChange={(e) => setDate(new Date(e.target.value + 'T12:00:00'))}
            className="w-full sm:w-auto"
          />
        </div>

        {services.length === 0 && !loading && (
          <div className="text-center py-10 text-slate-300 font-medium italic">
            Nenhuma rota de {type} agendada para este dia.
          </div>
        )}

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          {services.map(service => {
            const client = clients.find(c => c.id === service.client_id);
            const tapetes = service.items.filter(i => i.type === 'tapete' || i.type === 'carpete');

            return (
              <div key={service.id} className="bg-slate-800/80 p-4 rounded-2xl border border-white/20 space-y-3">
                <div className="flex items-center gap-2 font-bold text-lg text-white">
                  <Icon size={18} className={type === 'coleta' ? "text-blue-400" : "text-amber-400"} />
                  {client?.name}
                </div>

                <div className="space-y-2 pl-6">
                  {tapetes.map(item => {
                    const action = actions[item.id!] || { status: 'sucesso' };
                    const isSuccess = action.status === 'sucesso';

                    return (
                      <div key={item.id} className="flex flex-col gap-2 p-3 rounded-xl bg-black/20 border border-white/20">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-medium text-slate-300 flex-1">{item.description} ({item.dirt_level})</span>
                          
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => handleActionChange(item.id!, 'status', 'sucesso')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all ${isSuccess ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-700/60 text-slate-300 hover:bg-white/10'}`}
                            >
                              <CheckCircle2 size={14} /> Sucesso
                            </button>
                            <button
                              onClick={() => handleActionChange(item.id!, 'status', 'falha')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all ${!isSuccess ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-slate-700/60 text-slate-300 hover:bg-white/10'}`}
                            >
                              <XCircle size={14} /> Falha
                            </button>
                          </div>
                        </div>

                        {!isSuccess && (
                          <div className="mt-2 animate-in fade-in slide-in-from-top-2">
                            <Input
                              placeholder="Motivo da falha (ex: Cliente ausente)"
                              value={action.reason || ''}
                              onChange={(e) => handleActionChange(item.id!, 'reason', e.target.value)}
                              className="text-sm border-red-500/30 focus:border-red-500"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {services.length > 0 && (
          <div className="pt-4 border-t border-white/20">
            <Button
              variant="primary"
              className="w-full py-4 text-sm font-black uppercase tracking-widest"
              onClick={handleSubmit}
              isLoading={loading}
            >
              Confirmar Baixas e Atualizar Kanban
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
