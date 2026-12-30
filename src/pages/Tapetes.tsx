import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Service, ServiceItem } from '../types';
import { Truck, CheckCircle2, Package, Search, Calendar, ChevronRight, Clock, Eye, EyeOff } from 'lucide-react';
import { useClients } from '../hooks/useClients';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import BaixaRotasModal from '../components/BaixaRotasModal';
import { isTapeteItem, getClientInitials, generateRugCode } from '../utils/itemRules';
import { removeRugFromScheduledDeliveryRoutes } from '../utils/rugDeliverySync';
import { triggerDbUpdate, subscribeToDbUpdates } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';
import { isFiadoPayment } from '../utils/financialCompetence';
import { Modal } from '../components/ui/Modal';

const KANBAN_COLUMNS = [
  { id: 'coletado', title: 'Fila de Coleta', color: 'bg-slate-100/50 dark:bg-white/5 border-slate-300 dark:border-white/10 text-slate-800 dark:text-slate-300' },
  { id: 'ja_coletado', title: 'Já coletado', color: 'bg-indigo-100/50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800/50 text-indigo-900 dark:text-indigo-300' },
  { id: 'em_lavagem', title: 'Em Lavagem', color: 'bg-blue-100/50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50 text-blue-900 dark:text-blue-300' },
  { id: 'pronto', title: 'Pronto / Seco', color: 'bg-emerald-100/50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-300' },
  { id: 'entrega_agendada', title: 'Entrega Agend.', color: 'bg-amber-100/50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-300' },
  { id: 'retorno', title: 'Retorno', color: 'bg-red-100/50 dark:bg-red-900/20 border-red-300 dark:border-red-800/50 text-red-900 dark:text-red-300' },
  { id: 'entregue', title: 'Entregue', color: 'bg-slate-100/50 dark:bg-slate-800/40 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300' }
] as const;

const DELIVERED_VISIBLE_MS = 24 * 60 * 60 * 1000; // 24 horas visível com contador regressivo
const DELIVERED_HIDDEN_MAX_MS = 7 * 24 * 60 * 60 * 1000; // últimos 7 dias ao mostrar ocultos

const formatCountdown24h = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

type RugItemCard = {
  serviceId: number;
  item: ServiceItem;
  clientName: string;
  serviceDate: Date;
  status: string;
  serviceStatus: string;
  deliveredAt?: Date | null;
};

export default function Tapetes() {
  const [pendingDeliveryPayment, setPendingDeliveryPayment] = useState<{ serviceId: number; itemId: string; itemDescription: string } | null>(null);
  const [rugs, setRugs] = useState<RugItemCard[]>([]);
  const [search, setSearch] = useState('');
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [showHiddenDelivered, setShowHiddenDelivered] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [baixaModalOpen, setBaixaModalOpen] = useState<{ isOpen: boolean; type: 'coleta' | 'entrega' }>({ isOpen: false, type: 'coleta' });
  const [headerHeight, setHeaderHeight] = useState(80);
  const navigate = useNavigate();

  const hasActive24hCountdown = rugs.some(r => {
    const st = r.item.rug_status || (r.serviceStatus === 'concluido' ? 'entregue' : 'coletado');
    if (st !== 'entregue' || !r.deliveredAt) return false;
    return Date.now() - r.deliveredAt.getTime() < 24 * 60 * 60 * 1000;
  });

  useEffect(() => {
    if (!hasActive24hCountdown) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [hasActive24hCountdown]);

  useEffect(() => {
    const updateHeaderHeight = () => {
      const header = document.querySelector('header');
      if (header) {
        setHeaderHeight(header.offsetHeight);
      }
    };
    updateHeaderHeight();
    const timer = setTimeout(updateHeaderHeight, 100);
    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      window.removeEventListener('resize', updateHeaderHeight);
      clearTimeout(timer);
    };
  }, []);

  const fetchRugs = async () => {
    try {
      const allServices = await db.services.toArray();
      const allClients = await db.clients.toArray();
      
      // Garante unicidade global de rug_code em todos os tapetes do banco (corrige legados/duplicados)
      const seenCodes = new Set<string>();
      let anyRugCodeHealed = false;
      for (const s of allServices) {
        if (!Array.isArray(s.items) || s.status === 'cancelado') continue;
        const c = allClients.find(cl => String(cl.id) === String(s.client_id));
        let changed = false;
        let seq = 1;
        const updatedItems = s.items.map(it => {
          if (!isTapeteItem(it)) return it;
          if (it.rug_code && !seenCodes.has(it.rug_code)) {
            seenCodes.add(it.rug_code);
            seq++;
            return it;
          }
          const nextCode = generateRugCode(seenCodes, {
            clientName: c?.name,
            orderNumber: s.linked_upholstery_service_id || s.id,
            sequence: seq++,
          });
          changed = true;
          return { ...it, rug_code: nextCode };
        });
        if (changed && s.id) {
          s.items = updatedItems;
          await db.services.update(s.id, { items: updatedItems });
          anyRugCodeHealed = true;
        }
      }
      if (anyRugCodeHealed) {
        triggerDbUpdate();
      }

      const rugsList: RugItemCard[] = [];
      allServices.forEach(s => {
        const isApprovedRugBudget = s.status === 'orcamento' && (s.budget_stage === 'liberado_agendamento' || s.budget_stage === 'ja_aprovado');
        if (
          (s.status === 'orcamento' && !isApprovedRugBudget) ||
          s.status === 'cancelado' ||
          s.status === 'retrabalho' ||
          s.status === 'retrabalho_agendado' ||
          s.is_delivery
        ) return;
        
        (s.items || []).forEach(item => {
          if (isTapeteItem(item)) {
            const c = allClients.find(c => String(c.id) === String(s.client_id));
            const effectiveStatus =
              item.rug_status ||
              (s.status === 'concluido' ? 'entregue' : s.status === 'na_lavanderia' ? 'ja_coletado' : 'coletado');
            const rawDelivered =
              effectiveStatus === 'entregue'
                ? (item.rug_delivered_at || s.finished_at || s.payment_date || s.created_at)
                : null;
            const parsedDelivered = rawDelivered ? new Date(rawDelivered) : null;
            const deliveredAt =
              parsedDelivered && !isNaN(parsedDelivered.getTime())
                ? (parsedDelivered.getTime() > Date.now() ? new Date() : parsedDelivered)
                : null;
            rugsList.push({
              serviceId: s.id!,
              item: item,
              clientName: c?.name || 'Desconhecido',
              serviceDate: new Date(s.scheduled_at || s.created_at),
              status: effectiveStatus,
              serviceStatus: s.status,
              deliveredAt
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
    return subscribeToDbUpdates(fetchRugs);
  }, []);

  const handleDragStart = (e: React.DragEvent, serviceId: number, itemId: string, itemDescription: string) => {
    e.dataTransfer.setData('serviceId', serviceId.toString());
    e.dataTransfer.setData('itemId', itemId);
    e.dataTransfer.setData('itemDescription', itemDescription);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const moveRugToStatus = async (serviceId: number, itemId: string, itemDescription: string, newStatus: string, paymentMethodOverride?: string) => {
    if (!serviceId || (!itemId && !itemDescription)) return;

    try {
      const service = await db.services.get(serviceId);
      if (service) {
        let itemIndex = itemId ? service.items.findIndex(i => i.id === itemId) : -1;
        if (itemIndex === -1 && itemDescription) {
          itemIndex = service.items.findIndex(i => isTapeteItem(i) && i.description === itemDescription);
        }
        if (itemIndex > -1) {
          const targetItem = service.items[itemIndex];
          const prevStatus = targetItem.rug_status || (service.status === 'concluido' ? 'entregue' : service.status === 'na_lavanderia' ? 'ja_coletado' : 'coletado');
          if (prevStatus === newStatus) return;

          if (prevStatus === 'coletado' && newStatus !== 'coletado' && service.status !== 'agendado' && service.status !== 'na_lavanderia') {
            toast.error('Agende a coleta deste tapete na Agenda antes de movê-lo da Fila de Coleta!');
            return;
          }
          if (prevStatus !== 'coletado' && newStatus === 'coletado') {
            toast.error('Um tapete já coletado não pode retornar para a Fila de Coleta!');
            return;
          }

          const now = new Date();
          const updatedItems = service.items.map((it, idx) =>
            idx === itemIndex
              ? {
                  ...it,
                  rug_status: newStatus as any,
                  rug_delivered_at: newStatus === 'entregue' ? now : undefined,
                  ...(newStatus !== 'retorno' ? { return_reason: undefined } : {}),
                }
              : it
          );
          const allItemsAreRugs = updatedItems.length > 0 && updatedItems.every(i => isTapeteItem(i));
          const willCompleteAllRugs = allItemsAreRugs && newStatus === 'entregue' && updatedItems.every(i => i.rug_status === 'entregue');
          const isAlreadyPaid = Boolean(service.prepaid) || (Boolean(service.payment_method) && !isFiadoPayment(service.payment_method));

          if (willCompleteAllRugs && !isAlreadyPaid && !paymentMethodOverride) {
            setPendingDeliveryPayment({ serviceId, itemId, itemDescription });
            return;
          }

          const updates: Partial<Service> = { items: updatedItems };
          let removedFromDeliveryRoute = false;

          await db.transaction('rw', db.services, async () => {
            if (prevStatus === 'entrega_agendada' && newStatus !== 'entrega_agendada') {
              const syncRes = await removeRugFromScheduledDeliveryRoutes(
                serviceId,
                service.client_id,
                targetItem
              );
              removedFromDeliveryRoute = syncRes.updatedRoutes > 0 || syncRes.removedRoutes > 0;
            }

            if (allItemsAreRugs) {
              if (newStatus === 'entregue' && updatedItems.every(i => i.rug_status === 'entregue')) {
                updates.status = 'concluido';
                updates.finished_at = now;
                if (!isAlreadyPaid && paymentMethodOverride) {
                  updates.payment_method = paymentMethodOverride;
                  updates.payment_date = now;
                }
                if (service.originated_from_budget || service.budget_stage) {
                  updates.budget_stage = 'finalizado';
                }
              } else if (newStatus === 'coletado' && updatedItems.every(i => (i.rug_status || 'coletado') === 'coletado')) {
                updates.status = 'aguardando_coleta';
              } else if (
                newStatus !== 'coletado' &&
                newStatus !== 'entregue' &&
                (service.status === 'orcamento' ||
                  service.status === 'aguardando_coleta' ||
                  service.status === 'agendado' ||
                  service.status === 'agendado_entrega' ||
                  service.status === 'concluido')
              ) {
                updates.status = 'na_lavanderia';
                if (service.status === 'orcamento') {
                  updates.originated_from_budget = true;
                  updates.budget_stage = 'agendado';
                }
              }
            }

            await db.services.update(serviceId, updates);
          });

          await logActivity('Movimentação Kanban Tapetes', 'tapetes', serviceId, `Tapete "${targetItem.description}" movido de ${prevStatus} para ${newStatus}${paymentMethodOverride ? ` (${paymentMethodOverride})` : ''}`);
          triggerDbUpdate();
          toast.success(
            removedFromDeliveryRoute
              ? 'Tapete movido e removido da rota de entrega na Agenda!'
              : 'Status do tapete atualizado!'
          );
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao atualizar status');
    }
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const serviceId = Number(e.dataTransfer.getData('serviceId'));
    const itemId = e.dataTransfer.getData('itemId');
    const itemDescription = e.dataTransfer.getData('itemDescription');
    await moveRugToStatus(serviceId, itemId, itemDescription, newStatus);
  };

  const filteredRugs = rugs.filter(r => {
    const q = search.toLowerCase();
    return (
      r.clientName.toLowerCase().includes(q) || 
      r.item.description.toLowerCase().includes(q) ||
      (r.item.rug_code && r.item.rug_code.toLowerCase().includes(q))
    );
  });

  const getDeliveredTiming = (rug: RugItemCard) => {
    const deliveredMs = rug.deliveredAt ? rug.deliveredAt.getTime() : 0;
    const elapsedMs = deliveredMs > 0 ? Math.max(0, nowMs - deliveredMs) : DELIVERED_VISIBLE_MS;
    const remainingMs = Math.max(0, DELIVERED_VISIBLE_MS - elapsedMs);
    const isWithin24h = deliveredMs > 0 && elapsedMs < DELIVERED_VISIBLE_MS;
    const isHiddenWithin7d = !isWithin24h && deliveredMs > 0 && elapsedMs <= DELIVERED_HIDDEN_MAX_MS;
    return { elapsedMs, remainingMs, isWithin24h, isHiddenWithin7d };
  };

  const hiddenDeliveredCount = filteredRugs.filter(r => {
    if (r.status !== 'entregue') return false;
    return getDeliveredTiming(r).isHiddenWithin7d;
  }).length;

  return (
    <div
      className="tapetes-kanban-page fixed left-0 right-0 bottom-0 lg:left-[186px] flex flex-col px-4 md:px-6 lg:px-8 pt-4 md:pt-5 pb-3 gap-4 overflow-hidden z-20"
      style={{ top: `${headerHeight}px` }}
    >
      <div
        data-testid="tapetes-fixed-header"
        className="shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-800/90 backdrop-blur-md p-5 md:p-6 rounded-3xl border border-white/20 shadow-md z-20"
      >
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-3 uppercase italic">
            <Package size={28} className="text-pink-500" /> Kanban de Tapetes
          </h1>
          <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-1">Gerencie a lavanderia de tapetes arrastando os cartões.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex items-center w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none z-10" size={18} />
            <input
              type="text"
              placeholder="Buscar por cliente ou tapete..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-white/20 bg-slate-700/60 backdrop-blur-md text-sm font-bold text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all shadow-inner"
            />
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <button
              type="button"
              data-testid="toggle-hidden-delivered-btn"
              onClick={() => setShowHiddenDelivered(prev => !prev)}
              title="Exibir ou ocultar tapetes da coluna Entregue após 24h (somente últimos 7 dias)"
              className={cn(
                "flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all border whitespace-nowrap cursor-pointer",
                showHiddenDelivered
                  ? "bg-emerald-600/25 text-emerald-300 border-emerald-400/50 hover:bg-emerald-600/35"
                  : "bg-slate-700/60 hover:bg-slate-600/80 text-slate-200 hover:text-white border-white/20"
              )}
            >
              {showHiddenDelivered ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>{showHiddenDelivered ? 'Ocultar Entregues >24h' : 'Mostrar Ocultos (7d)'}</span>
              {hiddenDeliveredCount > 0 && (
                <span
                  data-testid="hidden-delivered-count"
                  className="px-1.5 py-0.5 rounded-full bg-white/15 text-[10px] font-black tabular-nums"
                >
                  {hiddenDeliveredCount}
                </span>
              )}
            </button>
            <button 
              onClick={() => setBaixaModalOpen({ isOpen: true, type: 'coleta' })}
              className="flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white px-4 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all border border-blue-500/30 whitespace-nowrap flex-1 cursor-pointer"
            >
              <Package size={16} /> Baixa Coletas
            </button>
            <button 
              onClick={() => setBaixaModalOpen({ isOpen: true, type: 'entrega' })}
              className="flex items-center justify-center gap-2 bg-amber-600/20 hover:bg-amber-600 text-amber-400 hover:text-white px-4 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all border border-amber-500/30 whitespace-nowrap flex-1 cursor-pointer"
            >
              <Package size={16} /> Baixa Entregas
            </button>
          </div>
        </div>
      </div>

      <div
        data-testid="tapetes-kanban-board"
        className="flex-1 min-h-0 flex gap-4 overflow-x-auto overflow-y-hidden pb-2 custom-scrollbar items-stretch"
      >
        {KANBAN_COLUMNS.map(col => {
          const colRugs = filteredRugs.filter(r => {
            if (r.status !== col.id) return false;
            if (col.id !== 'entregue') return true;
            const timing = getDeliveredTiming(r);
            if (timing.isWithin24h) return true;
            if (showHiddenDelivered && timing.isHiddenWithin7d) return true;
            return false;
          });
          return (
            <div 
              key={col.id} 
              data-kanban-column={col.id}
              onDragOver={(e) => {
                handleDragOver(e);
                if (dragOverColumn !== col.id) setDragOverColumn(col.id);
              }}
              onDragLeave={() => {
                if (dragOverColumn === col.id) setDragOverColumn(null);
              }}
              onDrop={(e) => {
                setDragOverColumn(null);
                handleDrop(e, col.id);
              }}
              className={cn(
                "flex-shrink-0 w-80 h-full min-h-0 rounded-3xl border p-4 flex flex-col gap-3 transition-all",
                col.color,
                dragOverColumn === col.id && "ring-2 ring-sky-400 border-sky-400 scale-[1.01]"
              )}
            >
              <div className="shrink-0 flex justify-between items-center pb-1 border-b border-white/10">
                <h3 className="font-black uppercase tracking-wider text-sm flex items-center gap-2">
                  {col.id === 'entregue' && <CheckCircle2 size={16} />}
                  {col.title}
                </h3>
                <span className="text-xs font-black bg-slate-900/75 text-white border border-white/20 px-2.5 py-0.5 rounded-full shadow-sm">{colRugs.length}</span>
              </div>
              
              <div
                data-kanban-cards-scroll={col.id}
                className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto pr-1.5 custom-scrollbar"
              >
                {colRugs.map(rug => {
                  const deliveredTiming = col.id === 'entregue' ? getDeliveredTiming(rug) : null;
                  const isHiddenCard = Boolean(deliveredTiming && !deliveredTiming.isWithin24h);
                  return (
                  <div 
                    key={rug.item.id + '-' + rug.serviceId}
                    draggable
                    data-kanban-card-id={`${rug.serviceId}-${rug.item.id || ''}`}
                    data-rug-hidden-delivered={isHiddenCard ? 'true' : undefined}
                    onDragStart={(e) => handleDragStart(e, rug.serviceId, rug.item.id || '', rug.item.description)}
                    className={cn(
                      "p-4 rounded-2xl border shadow-sm transition-all group cursor-grab active:cursor-grabbing hover:shadow-md hover:border-pink-300",
                      isHiddenCard
                        ? "bg-slate-800/55 border-slate-500/40 opacity-85"
                        : (rug.status === 'coletado' && (rug.serviceStatus === 'aguardando_coleta' || rug.serviceStatus === 'agendado'))
                          ? "bg-slate-700/60 backdrop-blur-md border-white/20"
                          : "bg-white dark:bg-slate-800/80 backdrop-blur-md border-white/20"
                    )}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex flex-col gap-1">
                        <span className="w-fit text-[10px] font-mono font-black px-2 py-0.5 rounded-md bg-violet-500/25 text-violet-200 border border-violet-400/45 tracking-wider">
                          {rug.item.rug_code || `${getClientInitials(rug.clientName)}-${String(rug.serviceId).padStart(3, '0')}-1`}
                        </span>
                        <p className="font-bold text-slate-800 dark:text-white text-sm leading-tight">{rug.item.description}</p>
                        {rug.item.return_reason && (
                          <span className="text-[10px] text-red-400 italic mt-1 bg-red-900/20 px-2 py-0.5 rounded border border-red-500/20">
                            {rug.item.return_reason}
                          </span>
                        )}
                      </div>
                      {rug.status === 'coletado' && (rug.serviceStatus === 'aguardando_coleta' || rug.serviceStatus === 'agendado') && (
                        <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full ml-2 text-center whitespace-nowrap">
                          Aguardando<br/>Coleta
                        </span>
                      )}
                    </div>
                    {col.id === 'entregue' && deliveredTiming && (
                      <div className="mb-2.5">
                        {deliveredTiming.isWithin24h ? (
                          <div
                            data-testid={`rug-delivered-countdown-${rug.serviceId}-${rug.item.id || ''}`}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-200 shadow-inner"
                            title="Contador regressivo de 24h: após zerar, este tapete será ocultado automaticamente da coluna Entregue"
                          >
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                              <Clock size={13} className="shrink-0" />
                              <span>Oculta em</span>
                            </span>
                            <span className="text-xs font-black font-mono tabular-nums text-white tracking-wider">
                              {formatCountdown24h(deliveredTiming.remainingMs)}
                            </span>
                          </div>
                        ) : (
                          <div
                            data-testid={`rug-delivered-hidden-badge-${rug.serviceId}-${rug.item.id || ''}`}
                            className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-600/35 border border-slate-400/35 text-slate-200 text-[10px] font-bold"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Eye size={12} className="shrink-0 text-emerald-300" />
                              <span>Oculto (&gt;24h)</span>
                            </span>
                            {rug.deliveredAt && (
                              <span className="font-mono text-slate-300">
                                {format(rug.deliveredAt, 'dd/MM HH:mm', { locale: ptBR })}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    <div 
                      className="flex flex-col gap-1.5 mt-3 cursor-pointer group-hover:opacity-90"
                      onClick={() => {
                        const dt = rug.serviceDate ? new Date(rug.serviceDate) : null;
                        const dateQuery = dt && !isNaN(dt.getTime()) ? `&view=day&date=${format(dt, 'yyyy-MM-dd')}` : '&view=day';
                        navigate(`/agenda?service=${rug.serviceId}${dateQuery}`);
                      }}
                    >
                      <p className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider flex items-center justify-between gap-1">
                         <span>Cliente</span>
                         <span className="text-pink-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"><Calendar size={10} /> Abrir Agenda</span>
                      </p>
                      <p className="text-xs font-bold text-blue-200 truncate bg-blue-900/40 hover:bg-blue-900/60 transition-colors backdrop-blur-md px-2 py-1.5 rounded-md border border-blue-500/20">{rug.clientName}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 mt-2">
                      <p className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider flex items-center gap-1">
                        <Calendar size={12} /> Data do Pedido
                      </p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{format(rug.serviceDate, "dd MMM yyyy", { locale: ptBR })}</p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-white/10" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label="Mover etapa do tapete"
                        value={rug.status}
                        onChange={(e) => moveRugToStatus(rug.serviceId, rug.item.id || '', rug.item.description, e.target.value)}
                        className="w-full text-[11px] font-bold bg-slate-900/90 text-white border border-white/20 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-pink-500"
                      >
                        {KANBAN_COLUMNS.map(c => (
                          <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                            Etapa: {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  );
                })}
                {col.id === 'entregue' && !showHiddenDelivered && hiddenDeliveredCount > 0 && (
                  <button
                    type="button"
                    data-testid="column-show-hidden-delivered-btn"
                    onClick={() => setShowHiddenDelivered(true)}
                    className="w-full text-center px-3 py-2.5 rounded-2xl border border-dashed border-slate-400/40 bg-slate-800/40 hover:bg-slate-700/60 text-[11px] font-bold text-slate-200 transition-colors cursor-pointer"
                  >
                    + Mostrar {hiddenDeliveredCount} oculto(s) nos últimos 7 dias
                  </button>
                )}
                {colRugs.length === 0 && !(col.id === 'entregue' && hiddenDeliveredCount > 0) && (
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
      <Modal
        isOpen={!!pendingDeliveryPayment}
        onClose={() => setPendingDeliveryPayment(null)}
        title="Forma de Pagamento na Entrega"
        size="sm"
      >
        {pendingDeliveryPayment && (
          <div className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              O tapete <strong className="text-white">{pendingDeliveryPayment.itemDescription}</strong> ainda não foi pago. Selecione a forma de pagamento para concluir a entrega:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {['PIX', 'Dinheiro', 'Cartão de Crédito', 'Cartão de Débito', 'fiado'].map(method => (
                <button
                  key={method}
                  type="button"
                  onClick={async () => {
                    const target = pendingDeliveryPayment;
                    setPendingDeliveryPayment(null);
                    await moveRugToStatus(target.serviceId, target.itemId, target.itemDescription, 'entregue', method);
                  }}
                  className={`px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-all cursor-pointer ${
                    method === 'fiado'
                      ? 'col-span-2 bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
                      : 'bg-slate-800 hover:bg-emerald-600/30 text-slate-200 hover:text-emerald-200 border-white/15 hover:border-emerald-400/50'
                  }`}
                >
                  {method === 'fiado' ? 'Devendo / Em Aberto (Fiado)' : method}
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
