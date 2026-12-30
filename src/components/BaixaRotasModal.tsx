import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Service, Client } from '../types';
import { db } from '../lib/db';
import { format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MapPin, Truck, CheckCircle2, AlertCircle, XCircle, Calendar, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { isTapeteItem, getClientInitials } from '../utils/itemRules';
import { formatCurrency } from '../utils/formatters';
import { triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';
import { isFiadoPayment } from '../utils/financialCompetence';

interface BaixaRotasModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'coleta' | 'entrega';
  initialRouteKey?: string | null;
}

export default function BaixaRotasModal({ isOpen, onClose, type, initialRouteKey = null }: BaixaRotasModalProps) {
  const [date, setDate] = useState<Date>(new Date());
  const [services, setServices] = useState<Service[]>([]);
  const [originalServicesMap, setOriginalServicesMap] = useState<Record<number, Service>>({});
  const [deliveryPayments, setDeliveryPayments] = useState<Record<number, string>>({});
  const [selectedRouteKey, setSelectedRouteKey] = useState<string | null>(initialRouteKey ? initialRouteKey.slice(0, 13) : null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  // State to hold the checkout actions for each rug
  // Record<itemId, { status: 'sucesso' | 'falha', reason?: string }>
  const [actions, setActions] = useState<Record<string, { status: 'sucesso' | 'falha', reason?: string }>>({});

  useEffect(() => {
    if (isOpen) {
      setSelectedRouteKey(initialRouteKey ? initialRouteKey.slice(0, 13) : null);
      fetchData();
    }
  }, [isOpen, date, type, initialRouteKey]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const allServices = await db.services.toArray();
      const allClients = await db.clients.toArray();

      const origMap: Record<number, Service> = {};
      allServices.forEach(sv => {
        if (sv.id) origMap[sv.id] = sv;
      });
      setOriginalServicesMap(origMap);

      let filtered: Service[];
      if (type === 'coleta') {
        filtered = allServices.filter(
          s => s.status === 'agendado' && !s.is_delivery && Boolean(s.scheduled_at) && s.items.some(i => isTapeteItem(i))
        );
      } else {
        filtered = allServices.filter(
          s => s.is_delivery && s.status === 'agendado' && Boolean(s.scheduled_at)
        );
      }

      setServices(filtered);
      setClients(allClients);
      
      // Initialize actions using composite key `${serviceId}:${itemKey}` to avoid collisions
      const initialActions: typeof actions = {};
      const initPay: Record<number, string> = {};
      filtered.forEach(s => {
        if (type === 'entrega' && s.original_service_id) {
          const orig = origMap[s.original_service_id];
          initPay[s.id!] = orig?.payment_method || 'PIX';
        }
        s.items.filter(i => isTapeteItem(i)).forEach((i, idx) => {
          const actionKey = `${s.id}:${i.id || idx}`;
          initialActions[actionKey] = { status: 'sucesso' }; // default to success
        });
      });
      setActions(initialActions);
      setDeliveryPayments(initPay);

    } catch (err) {
      console.error(err);
      toast.error('Erro ao buscar rotas.');
    } finally {
      setLoading(false);
    }
  };

  const coletaRoutes = React.useMemo(() => {
    const map = new Map<string, { key: string; date: Date; services: Service[]; totalRugs: number }>();
    services.forEach(s => {
      const dt = new Date(s.scheduled_at);
      if (isNaN(dt.getTime())) return;
      const key = format(dt, 'yyyy-MM-dd HH');
      const rugCount = s.items.filter(i => isTapeteItem(i)).length;
      const existing = map.get(key);
      if (existing) {
        existing.services.push(s);
        existing.totalRugs += rugCount;
      } else {
        map.set(key, { key, date: dt, services: [s], totalRugs: rugCount });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [services]);

  const activeServices = selectedRouteKey
    ? (coletaRoutes.find(r => r.key === selectedRouteKey)?.services || [])
    : [];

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
    if (activeServices.length === 0) return;

    if (type === 'coleta') {
      for (const s of activeServices) {
        let rugIdx = 0;
        for (const item of s.items) {
          if (!isTapeteItem(item)) continue;
          const actionKey = `${s.id}:${item.id || rugIdx}`;
          rugIdx++;
          const action = actions[actionKey] || actions[item.id!];
          if (action && action.status === 'falha' && !action.reason?.trim()) {
            toast.error(`Informe o motivo da não coleta para "${item.description || 'Tapete'}".`);
            return;
          }
        }
      }
    }

    setLoading(true);
    try {
      const pendingLogs: Array<{ action: string; entityId: number; details: string }> = [];
      await db.transaction('rw', db.services, async () => {
        for (const s of activeServices) {
          const now = new Date();
          if (type === 'coleta') {
            let allFailed = true;
            let rugIdx = 0;
            const newItems = s.items.map(item => {
              if (!isTapeteItem(item)) return item;
              const actionKey = `${s.id}:${item.id || rugIdx}`;
              rugIdx++;
              const action = actions[actionKey] || actions[item.id!];
              if (action && action.status === 'sucesso') {
                allFailed = false;
                return { ...item, rug_status: 'ja_coletado' as const, return_reason: undefined };
              } else if (action && action.status === 'falha') {
                return {
                  ...item,
                  rug_status: 'coletado' as const,
                  return_reason: action.reason?.trim() || 'Coleta não realizada',
                };
              }
              return item;
            });

            const isOnlyRugs = newItems.every(i => isTapeteItem(i));
            if (allFailed) {
              await db.services.update(s.id!, {
                ...(isOnlyRugs ? { status: 'aguardando_coleta' } : {}),
                items: newItems,
              });
            } else {
              await db.services.update(s.id!, {
                ...(isOnlyRugs ? { status: 'na_lavanderia' } : {}),
                items: newItems,
              });
            }
            pendingLogs.push({
              action: 'Baixa de Coleta de Tapetes',
              entityId: s.id!,
              details: `Baixa de coleta processada (${allFailed ? 'falha total' : 'coletado'})`,
            });
          } else {
            if (!s.original_service_id) continue;
            
            const originalService = await db.services.get(s.original_service_id);
            if (!originalService) continue;

            let deliverySuccessCount = 0;
            let rugIdx = 0;
            const originalItems = originalService.items.map(it => ({ ...it }));

            s.items.filter(i => isTapeteItem(i)).forEach(deliveryItem => {
              const actionKey = `${s.id}:${deliveryItem.id || rugIdx}`;
              rugIdx++;
              const action = actions[actionKey] || actions[deliveryItem.id!];
              const origItem =
                originalItems.find(i => i.id && deliveryItem.id && i.id === deliveryItem.id) ||
                originalItems.find(i => isTapeteItem(i) && i.description === deliveryItem.description);
              if (origItem) {
                if (action && action.status === 'sucesso') {
                  origItem.rug_status = 'entregue';
                  origItem.rug_delivered_at = now;
                  origItem.return_reason = undefined;
                  deliverySuccessCount++;
                } else if (action && action.status === 'falha') {
                  origItem.rug_status = 'retorno';
                  origItem.rug_delivered_at = undefined;
                  origItem.return_reason = action.reason?.trim() || 'Sem motivo informado';
                }
              }
            });

            const allCompleted = originalItems.every(i => i.rug_status === 'entregue' || !isTapeteItem(i));
            const hasRetornoOrPronto = originalItems.some(i => isTapeteItem(i) && (i.rug_status === 'retorno' || i.rug_status === 'pronto'));
            const isOrigOnlyRugs = originalItems.every(i => isTapeteItem(i));

            const updatedDeliveryItems = s.items.map((deliveryItem, dIdx) => {
              if (!isTapeteItem(deliveryItem)) return deliveryItem;
              const actionKey = `${s.id}:${deliveryItem.id || dIdx}`;
              const action = actions[actionKey] || actions[deliveryItem.id!];
              if (action && action.status === 'falha') {
                return { ...deliveryItem, rug_status: 'retorno' as const, return_reason: action.reason?.trim() || 'Sem motivo informado' };
              }
              return { ...deliveryItem, rug_status: 'entregue' as const, rug_delivered_at: now, return_reason: undefined };
            });

            const isAlreadyPrepaid = Boolean(originalService.prepaid) || (Boolean(originalService.payment_method) && !isFiadoPayment(originalService.payment_method));
            const chosenPaymentMethod = isAlreadyPrepaid
              ? originalService.payment_method
              : (deliveryPayments[s.id!] || 'PIX');

            await db.services.update(originalService.id!, {
              items: originalItems,
              ...(allCompleted
                ? {
                    status: 'concluido',
                    finished_at: now,
                    ...(!isAlreadyPrepaid ? { payment_method: chosenPaymentMethod, payment_date: now } : {}),
                    ...(originalService.originated_from_budget || originalService.budget_stage
                      ? { budget_stage: 'finalizado' as const }
                      : {}),
                  }
                : hasRetornoOrPronto && isOrigOnlyRugs
                  ? { status: 'na_lavanderia' }
                  : {}),
            });

            await db.services.update(s.id!, {
              status: 'concluido',
              items: updatedDeliveryItems,
              finished_at: now,
            });
            pendingLogs.push({
              action: 'Baixa de Entrega de Tapetes',
              entityId: originalService.id!,
              details: `Baixa de entrega: ${deliverySuccessCount} entregue(s)`,
            });
          }
        }
      });

      for (const l of pendingLogs) {
        await logActivity(l.action, 'service', l.entityId, l.details);
      }

      toast.success('Baixa realizada com sucesso!');
      triggerDbUpdate();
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
        {!selectedRouteKey ? (
          <>
            <div className="bg-slate-700/60 p-4 rounded-2xl border border-white/20">
              <p className="text-sm text-slate-200 font-medium">
                Selecione qual <strong className="text-white">{type === 'coleta' ? 'Rota de Coletas' : 'Rota de Entregas'}</strong> pendente deseja dar baixa:
              </p>
            </div>

            {coletaRoutes.length === 0 && !loading ? (
              <div className="text-center py-10 text-slate-300 font-medium italic">
                Nenhuma rota de {type} pendente de baixa.
              </div>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {coletaRoutes.map(route => (
                  <button
                    key={route.key}
                    type="button"
                    onClick={() => setSelectedRouteKey(route.key)}
                    className="w-full text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-blue-950/60 border border-white/15 hover:border-blue-400/50 transition-all cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-blue-400 shrink-0" />
                        <span className="font-black text-white text-sm uppercase italic">
                          {format(route.date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        </span>
                      </div>
                      <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/40">
                        {route.totalRugs} {route.totalRugs === 1 ? 'tapete' : 'tapetes'} • {route.services.length} {route.services.length === 1 ? 'cliente' : 'clientes'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {route.services.map(svc => {
                        const cl = clients.find(c => String(c.id) === String(svc.client_id));
                        const rugs = svc.items.filter(i => isTapeteItem(i));
                        return (
                          <div key={svc.id} className="text-xs text-slate-200 flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-white">{cl?.name || 'Cliente'}:</span>
                            {rugs.map((r, rIdx) => (
                              <span key={`${svc.id}-${r.id || rIdx}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[11px]">
                                <span className="font-mono font-black text-[10px] text-violet-300">
                                  {r.rug_code || `${getClientInitials(cl?.name)}-${String(svc.linked_upholstery_service_id || svc.id || 0).padStart(3, '0')}-${rIdx + 1}`}
                                </span>
                                <span>{r.description || 'Tapete'}</span>
                              </span>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
        <>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-700/60 p-4 rounded-2xl border border-white/20">
          {type === 'coleta' ? (
            <div className="flex items-center gap-3 w-full justify-between">
              <button
                type="button"
                onClick={() => setSelectedRouteKey(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-white/15 cursor-pointer"
              >
                <ArrowLeft size={14} /> Voltar para Rotas
              </button>
              <p className="text-xs sm:text-sm text-slate-200 font-medium">
                Confirme os tapetes coletados nesta rota.
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
              Selecione o que efetivamente chegou/foi entregue. O que falhar retornará ao fluxo adequado.
            </p>
          )}
        </div>

        {activeServices.length === 0 && !loading && (
          <div className="text-center py-10 text-slate-700 dark:text-slate-300 font-medium italic">
            Nenhuma rota de {type} agendada para este dia.
          </div>
        )}

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          {activeServices.map(service => {
            const client = clients.find(c => String(c.id) === String(service.client_id));
            const tapetes = service.items.filter(i => isTapeteItem(i));

            return (
              <div key={service.id} className="bg-white dark:bg-slate-800/80 p-4 rounded-2xl border border-white/20 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 font-bold text-lg text-white">
                    <Icon size={18} className={type === 'coleta' ? "text-blue-400" : "text-amber-400"} />
                    {client?.name}
                  </div>
                  {type === 'entrega' && service.original_service_id && (() => {
                    const orig = originalServicesMap[service.original_service_id];
                    if (!orig) return null;
                    const alreadyPaid = Boolean(orig.prepaid) || (Boolean(orig.payment_method) && !isFiadoPayment(orig.payment_method));
                    if (alreadyPaid) {
                      return (
                        <span className="text-[11px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                          ✅ Pago Antecipadamente ({orig.payment_method || 'Quitado'})
                        </span>
                      );
                    }
                    return (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
                          A Cobrar: R$ {formatCurrency(orig.total_price)}
                        </span>
                        <select
                          value={deliveryPayments[service.id!] || 'PIX'}
                          onChange={(e) => setDeliveryPayments(prev => ({ ...prev, [service.id!]: e.target.value }))}
                          className="rounded-lg bg-slate-900 border border-white/20 px-2.5 py-1 text-xs font-bold text-white"
                        >
                          <option value="PIX">PIX</option>
                          <option value="DINHEIRO">DINHEIRO</option>
                          <option value="DÉBITO">DÉBITO</option>
                          <option value="CRÉDITO">CRÉDITO</option>
                          <option value="fiado">Devendo/em aberto</option>
                        </select>
                      </div>
                    );
                  })()}
                </div>

                <div className="space-y-2 pl-6">
                  {tapetes.map((item, idx) => {
                    const actionKey = `${service.id}:${item.id || idx}`;
                    const action = actions[actionKey] || { status: 'sucesso' };
                    const isSuccess = action.status === 'sucesso';
                    const displayCode = item.rug_code || `${getClientInitials(client?.name)}-${String(service.linked_upholstery_service_id || service.id || 0).padStart(3, '0')}-${idx + 1}`;

                    return (
                      <div key={actionKey} className="flex flex-col gap-2 p-3 rounded-xl bg-black/20 border border-white/20">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-medium text-slate-200 flex-1 flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-200 border border-violet-400/40 whitespace-nowrap">
                              {displayCode}
                            </span>
                            <span>{item.description}{item.dirt_level ? ` (${item.dirt_level})` : ''}</span>
                          </span>
                          
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleActionChange(actionKey, 'status', 'sucesso')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all ${isSuccess ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-white/10'}`}
                            >
                              <CheckCircle2 size={14} /> Sucesso
                            </button>
                            <button
                              type="button"
                              onClick={() => handleActionChange(actionKey, 'status', 'falha')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all ${!isSuccess ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-white/10'}`}
                            >
                              <XCircle size={14} /> Falha
                            </button>
                          </div>
                        </div>

                        {!isSuccess && (
                          <div className="mt-2 animate-in fade-in slide-in-from-top-2 space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-wider text-red-300">
                              Motivo da não {type === 'coleta' ? 'coleta' : 'entrega'} *
                            </label>
                            <Input
                              placeholder={type === 'coleta' ? 'Informe obrigatoriamente o motivo (ex: Cliente ausente)' : 'Motivo da falha (ex: Cliente ausente)'}
                              value={action.reason || ''}
                              onChange={(e) => handleActionChange(actionKey, 'reason', e.target.value)}
                              className="text-sm border-red-500/50 focus:border-red-500"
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

        {activeServices.length > 0 && (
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
        </>
        )}
      </div>
    </Modal>
  );
}
