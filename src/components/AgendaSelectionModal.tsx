import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useClients } from '../hooks/useClients';
import { useServices } from '../hooks/useServices';
import { useTeam } from '../hooks/useTeam';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Search, Plus, Calendar, Clock, RotateCcw, FileText, User, AlertCircle, Package } from 'lucide-react';
import { formatPhone, formatCurrency } from '../utils/formatters';
import { isTapeteItem, isApprovedRugBudgetForCollection, generateRugCode } from '../utils/itemRules';
import { servicesHaveTimeConflict } from '../utils/scheduleConflicts';
import { format, differenceInHours } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import { Client, Service } from '../types';

interface AgendaSelectionModalProps {
 selectedDate: Date;
 selectedHour: number;
 onSuccess: () => void;
 onCancel: () => void;
 onOpenNewClient: (client?: Client) => void;
}

export default function AgendaSelectionModal({ 
 selectedDate, 
 selectedHour, 
 onSuccess, 
 onCancel,
 onOpenNewClient
}: AgendaSelectionModalProps) {
 const { clients, refresh: refreshClients } = useClients();
 const { services, addService, updateService, refresh: refreshServices } = useServices();
 const { team, refresh: refreshTeam } = useTeam();
 const [search, setSearch] = useState('');
 const [tab, setTab] = useState<'orcamentos' | 'retrabalhos' | 'coletas' | 'entregas'>('orcamentos');
 const [selectedEntity, setSelectedEntity] = useState<{ type: 'client' | 'service' | 'service_delivery' | 'service_coleta', data: any } | null>(null);
 const [techId, setTechId] = useState<string>('');
 const [showConflictWarning, setShowConflictWarning] = useState(false);
 const [errorMessage, setErrorMessage] = useState('');
 const [scheduledTime, setScheduledTime] = useState(`${String(selectedHour).padStart(2, '0')}:00`);
 const [selectedItemsToApprove, setSelectedItemsToApprove] = useState<string[]>([]);
 const [collectRugsTogether, setCollectRugsTogether] = useState(false);
 const [selectedBatchIds, setSelectedBatchIds] = useState<number[]>([]);
 const [isSubmitting, setIsSubmitting] = useState(false);

 // Refresh data on mount to ensure list is perfectly synchronized when opening the modal
 React.useEffect(() => {
 refreshServices?.();
 refreshClients?.();
 refreshTeam?.();
 }, []);

 const filteredClients = clients.filter(c => 
 c.name.toLowerCase().includes(search.toLowerCase()) || 
 c.phone.includes(search)
 ).slice(0, 10);

 const quotes = services.filter(s => {
 if (s.status !== 'orcamento' || (s.budget_stage !== 'liberado_agendamento' && s.budget_stage !== 'ja_aprovado')) return false;
 if (isApprovedRugBudgetForCollection(s)) return false;
 const client = clients.find(c => String(c.id) === String(s.client_id));
 if (!client) return false;
 return client.name.toLowerCase().includes(search.toLowerCase()) ||
 s.type.toLowerCase().includes(search.toLowerCase());
 }).slice(0, 100);

 const reworks = services.filter(s => {
 if (s.status !== 'retrabalho') return false;
 const client = clients.find(c => String(c.id) === String(s.client_id));
 if (!client) return false;
 const term = search.toLowerCase();
 const matchesItem = (s.items || []).some((i: any) =>
   (i.description || '').toLowerCase().includes(term) ||
   (i.observations || '').toLowerCase().includes(term)
 );
 const matchesReason = (s.rework_reason || '').toLowerCase().includes(term);
 return client.name.toLowerCase().includes(term) ||
 s.type.toLowerCase().includes(term) ||
 matchesItem ||
 matchesReason;
 }).slice(0, 100);

 const coletasList = services.filter(s => {
    const isPendingColeta = s.status === 'aguardando_coleta' || isApprovedRugBudgetForCollection(s);
    if (!isPendingColeta) return false;
    const client = clients.find(c => String(c.id) === String(s.client_id));
    if (!client) return false;
    const term = search.toLowerCase();
    const matchesItem = (s.items || []).some((i: any) =>
      (i.description || '').toLowerCase().includes(term)
    );
    return client.name.toLowerCase().includes(term) ||
           s.type.toLowerCase().includes(term) ||
           matchesItem;
  }).slice(0, 100);

  const entregasList = services.filter(s => {
    if (s.status === 'orcamento' || s.status === 'cancelado' || s.status === 'concluido') return false;
    if (s.is_delivery) return false;
    
    const hasDeliverableRugs = s.items?.some((i: any) => 
      isTapeteItem(i) && 
      ['pronto', 'retorno'].includes(i.rug_status)
    );
    if (!hasDeliverableRugs) return false;

    const client = clients.find(c => String(c.id) === String(s.client_id));
    if (!client) return false;
    return client.name.toLowerCase().includes(search.toLowerCase()) ||
           s.type.toLowerCase().includes(search.toLowerCase());
  }).slice(0, 100);

 const handleEntitySelect = (type: 'client' | 'service' | 'service_delivery' | 'service_coleta', data: any) => {
 setSelectedEntity({ type, data });
 setCollectRugsTogether(false);
 if (type === 'service' && data.status === 'orcamento' && data.items) {
   setSelectedItemsToApprove(data.items.map((i: any) => i.id || i.description));
 } else if (type === 'service_delivery' && data.items) {
    const deliverable = data.items.filter((i: any) => 
      isTapeteItem(i) && 
      ['pronto', 'retorno'].includes(i.rug_status)
    );
    setSelectedItemsToApprove(deliverable.map((i: any) => i.id || i.description));
  } else {
   setSelectedItemsToApprove([]);
 }
 };

  const handleConfirmBatch = async () => {
    if (selectedBatchIds.length === 0) return;
    setIsSubmitting(true);
    try {
      const [hours, minutes] = scheduledTime.split(':').map(Number);
      const dt = new Date(selectedDate);
      dt.setHours(hours, minutes, 0, 0);
      if (dt.getTime() < Date.now() - 60000) {
        toast.error('Não é possível agendar coletas/entregas em data ou horário passado.');
        setIsSubmitting(false);
        return;
      }

      if (tab === 'coletas') {
        const existingCodes = new Set<string>(
          services.flatMap(s => (s.items || []).map((it: any) => it.rug_code).filter(Boolean) as string[])
        );
        for (const id of selectedBatchIds) {
          const target = services.find(s => s.id === id);
          const targetClient = clients.find(c => String(c.id) === String(target?.client_id));
          const isFromBudget = target?.status === 'orcamento' || Boolean(target?.originated_from_budget);
          let rugSeq = 1;
          const updatedItems = (target?.items || []).map((it: any) =>
            isTapeteItem(it) && !it.rug_code
              ? {
                  ...it,
                  rug_code: generateRugCode(existingCodes, {
                    clientName: targetClient?.name,
                    orderNumber: target?.linked_upholstery_service_id || target?.id,
                    sequence: rugSeq++,
                  }),
                }
              : it
          );
          await updateService(id, {
            type: 'coleta_entrega',
            status: 'agendado',
            scheduled_at: dt,
            team_member_id: techId ? Number(techId) : undefined,
            ...(target?.items ? { items: updatedItems } : {}),
            ...(isFromBudget ? { originated_from_budget: true, budget_stage: 'agendado' as const } : {})
          });
        }
      } else if (tab === 'entregas') {
        for (const id of selectedBatchIds) {
          const service = services.find(s => s.id === id);
          if (!service) continue;
          
          const deliverableRugs = service.items.filter((i: any) => 
            isTapeteItem(i) && 
            ['pronto', 'retorno'].includes(i.rug_status)
          );
          if (deliverableRugs.length === 0) continue;

          const deliveryService: any = {
            client_id: service.client_id,
            team_member_id: techId ? Number(techId) : undefined,
            type: 'coleta_entrega',
            items: deliverableRugs.map((i: any) => ({ ...i, rug_status: 'entrega_agendada' })),
            total_price: 0,
            discount: 0,
            extra_fees: [],
            status: 'agendado',
            scheduled_at: dt,
            is_delivery: true,
            original_service_id: service.id,
            internal_notes: `[Entrega de tapetes agendada - serviço #${service.id}]`
          };

          await addService(deliveryService);
          
          const updatedItems = service.items.map((i: any) => {
            if (deliverableRugs.some((dr: any) => (dr.id && dr.id === i.id) || (!dr.id && dr.description === i.description))) {
              return { ...i, rug_status: 'entrega_agendada' };
            }
            return i;
          });
          
          let newStatus = service.status;
          if (updatedItems.every((i: any) => i.rug_status === 'entrega_agendada' || i.rug_status === 'entregue' || !isTapeteItem(i))) {
            newStatus = 'agendado_entrega';
          }
          await updateService(service.id!, {
            items: updatedItems,
            status: newStatus
          });
        }
      }
      onSuccess();
    } finally {
      setIsSubmitting(false);
    }
  };

 const handleConfirm = async (overrideConflict: boolean = false) => {
 if (!selectedEntity) return;

 const [hours, minutes] = scheduledTime.split(':').map(Number);
 const scheduledAt = new Date(selectedDate);
 scheduledAt.setHours(hours, minutes, 0, 0);

 if (scheduledAt.getTime() <= Date.now()) {
 setErrorMessage('Agendar uma data e hora válida');
 return;
 }

 setErrorMessage('');

 // Conflict Check
 if (techId && !overrideConflict) {
 const candidateCheck = {
   id: selectedEntity.type === 'service' ? selectedEntity.data?.id : undefined,
   status: 'agendado' as const,
   is_delivery: false,
   team_member_id: Number(techId),
   scheduled_at: scheduledAt,
   duration: selectedEntity.type === 'service' ? (selectedEntity.data?.duration || 2) : 2,
 };
 const conflict = services.find(s => servicesHaveTimeConflict(candidateCheck, s));

 if (conflict) {
 setShowConflictWarning(true);
 return;
 }
 }

 try {
    if (selectedEntity.type === 'service_coleta') {
      const dt = scheduledAt;
      await updateService(selectedEntity.data.id, {
        status: 'agendado',
        scheduled_at: dt,
        team_member_id: techId ? Number(techId) : undefined
      });
      onSuccess();
      return;
    }

  if (selectedEntity.type === 'service_delivery') {
    const selectedRugsForDelivery = selectedItemsToApprove;
    if (selectedRugsForDelivery.length === 0) {
      setErrorMessage('Selecione pelo menos um tapete para entregar.');
      return;
    }
    const dt = scheduledAt;
    
    const deliveryService: Service = {
      client_id: selectedEntity.data.client_id,
      team_member_id: techId ? Number(techId) : undefined,
      type: 'coleta_entrega',
      items: selectedEntity.data.items.filter((i: any) => selectedRugsForDelivery.includes(i.id || i.description)),
      total_price: 0,
      discount: 0,
      extra_fees: [],
      status: 'agendado',
      scheduled_at: dt,
      technician_notes: 'Entrega de tapete. Cobrar saldo do pedido original se houver.',
      internal_notes: `[Entrega vinculada ao serviço original #${selectedEntity.data.id}]`,
      created_at: new Date(),
      is_delivery: true,
      original_service_id: selectedEntity.data.id
    };
    await addService(deliveryService);

    const newItems = [...selectedEntity.data.items];
    newItems.forEach((i: any) => {
      if (selectedRugsForDelivery.includes(i.id || i.description)) {
        i.rug_status = 'entrega_agendada';
      }
    });
    await updateService(selectedEntity.data.id, { items: newItems });
    
    onSuccess();
    return;
  } else if (selectedEntity.type === 'service') {
 const isOrcamento = selectedEntity.data.status === 'orcamento';
 let updatePayload: any = {
   scheduled_at: scheduledAt,
   status: isOrcamento ? 'agendado' : selectedEntity.data.status === 'retrabalho' ? 'retrabalho_agendado' : selectedEntity.data.status,
   team_member_id: techId ? Number(techId) : selectedEntity.data.team_member_id,
   has_conflict: overrideConflict
 };

 if (isOrcamento) {
   const approvedItems = selectedEntity.data.items.filter((i: any) => selectedItemsToApprove.includes(i.id || i.description));
   const rejectedItems = selectedEntity.data.items.filter((i: any) => !selectedItemsToApprove.includes(i.id || i.description));
   
   if (approvedItems.length === 0) {
     setErrorMessage('Aprove pelo menos um item do orçamento.');
     return;
   }

   const hasEstofados = approvedItems.some((i: any) => !isTapeteItem(i));
   const hasTapetes = approvedItems.some((i: any) => isTapeteItem(i));
   const isOnlyTapetes = hasTapetes && !hasEstofados && approvedItems.length > 0;
   const isMixed = hasTapetes && hasEstofados;

   let baseInternalNotes = selectedEntity.data.internal_notes || "";
   if (rejectedItems.length > 0) {
     const rejectedDesc = rejectedItems.map((i: any) => `- ${i.description} (R$ ${i.price})`).join("\n");
     baseInternalNotes += baseInternalNotes ? `\n\n[ITENS REJEITADOS NA APROVAÇÃO]\n${rejectedDesc}` : `[ITENS REJEITADOS NA APROVAÇÃO]\n${rejectedDesc}`;
   }

   const approvedItemsPrice = approvedItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
   const extraFeesTotal = selectedEntity.data.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
   const effectiveDiscount = selectedEntity.data.discount_percent !== undefined && selectedEntity.data.discount_percent > 0
     ? Number(((approvedItemsPrice * selectedEntity.data.discount_percent) / 100).toFixed(2))
     : Math.min(approvedItemsPrice, selectedEntity.data.discount || 0);
   const novoTotal = Number((Math.max(0, approvedItemsPrice - effectiveDiscount) + extraFeesTotal).toFixed(2));

   if (isOnlyTapetes) {
      await updateService(selectedEntity.data.id, {
        items: approvedItems,
        total_price: novoTotal,
        status: 'aguardando_coleta',
        scheduled_at: scheduledAt,
        originated_from_budget: true,
        budget_stage: 'agendado',
        internal_notes: baseInternalNotes,
        team_member_id: techId ? Number(techId) : selectedEntity.data.team_member_id,
        has_conflict: overrideConflict
      });
      onSuccess();
      return;
   } else if (isMixed) {
      if (collectRugsTogether) {
         // Desmembra, mas ambos agendados
         const upholsteryItems = approvedItems.filter((i: any) => !isTapeteItem(i));
         const rugItems = approvedItems.filter((i: any) => isTapeteItem(i));
         
         const rugTotalPrice = rugItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
         const uphTotalPrice = Math.max(0, novoTotal - rugTotalPrice);

         // Service 1: Estofados (updates current)
         await updateService(selectedEntity.data.id, {
            items: upholsteryItems,
            total_price: uphTotalPrice,
            status: 'agendado',
            scheduled_at: scheduledAt,
            originated_from_budget: true,
            budget_stage: 'agendado',
            team_member_id: techId ? Number(techId) : selectedEntity.data.team_member_id,
            has_conflict: overrideConflict,
            internal_notes: baseInternalNotes ? `${baseInternalNotes}\n[Desmembrado do orçamento misto. Tapetes em outro registro]` : '[Desmembrado do orçamento misto. Tapetes em outro registro]'
         });

         // Service 2: Tapetes (creates new)
         await addService({
            client_id: selectedEntity.data.client_id,
            team_member_id: techId ? Number(techId) : selectedEntity.data.team_member_id,
            type: 'lavagem',
            items: rugItems,
            total_price: rugTotalPrice,
            discount: 0,
            extra_fees: [],
            status: 'agendado',
            scheduled_at: scheduledAt,
            technician_notes: selectedEntity.data.technician_notes,
            internal_notes: '[Originado do orçamento misto. Coletar tapetes junto com a limpeza de estofados]',
            linked_upholstery_service_id: selectedEntity.data.id
         });
         onSuccess();
         return;
      } else {
         // Desmembra, Estofados agendados, Tapetes aguardando_coleta
         const upholsteryItems = approvedItems.filter((i: any) => !isTapeteItem(i));
         const rugItems = approvedItems.filter((i: any) => isTapeteItem(i));
         
         const rugTotalPrice = rugItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
         const uphTotalPrice = Math.max(0, novoTotal - rugTotalPrice);

         await updateService(selectedEntity.data.id, {
            items: upholsteryItems,
            total_price: uphTotalPrice,
            status: 'agendado',
            scheduled_at: scheduledAt,
            originated_from_budget: true,
            budget_stage: 'agendado',
            team_member_id: techId ? Number(techId) : selectedEntity.data.team_member_id,
            has_conflict: overrideConflict,
            internal_notes: baseInternalNotes ? `${baseInternalNotes}\n[Desmembrado. Tapetes enviados para fila de coleta]` : '[Desmembrado. Tapetes enviados para fila de coleta]'
         });

         await addService({
            client_id: selectedEntity.data.client_id,
            team_member_id: techId ? Number(techId) : selectedEntity.data.team_member_id,
            type: 'lavagem',
            items: rugItems,
            total_price: rugTotalPrice,
            discount: 0,
            extra_fees: [],
            status: 'aguardando_coleta',
            scheduled_at: new Date(),
            technician_notes: selectedEntity.data.technician_notes,
            internal_notes: '[Originado do orçamento misto. Coletar tapetes depois]',
            linked_upholstery_service_id: selectedEntity.data.id
         });
         onSuccess();
         return;
      }
   } else {
      updatePayload.items = approvedItems;
      updatePayload.total_price = novoTotal;
      updatePayload.internal_notes = baseInternalNotes;
      updatePayload.originated_from_budget = true;
      updatePayload.budget_stage = 'agendado';
   }
 }

 // Update existing service
 await updateService(selectedEntity.data.id, updatePayload);
 } else {
 onOpenNewClient(selectedEntity.data);
 return;
 }
 onSuccess();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao agendar serviço');
    }
 };

 const isSameHour = (d1: Date, d2: Date) => {
 return d1.getFullYear() === d2.getFullYear() &&
 d1.getMonth() === d2.getMonth() &&
 d1.getDate() === d2.getDate() &&
 d1.getHours() === d2.getHours();
 };

 return (
 <div className="space-y-6">
 <div className="bg-blue-900/30 backdrop-blur-md p-4 rounded-2xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 bg-blue-900 text-white rounded-xl flex items-center justify-center">
 <Clock size={20} />
 </div>
 <div>
 <p className="text-[10px] font-black uppercase text-blue-600 italic">Horário Selecionado</p>
 <p className="text-sm font-black text-slate-700 dark:text-slate-300 uppercase">
 {format(selectedDate, "EEEE, dd/MM/yyyy", { locale: ptBR })}
 </p>
 </div>
 </div>
 
 <div className="flex items-center gap-2">
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 italic">Hora:</span>
 <input 
 type="time"
 value={scheduledTime}
 onChange={(e) => setScheduledTime(e.target.value)}
 className="rounded-xl border border-white/20 bg-slate-800/80 backdrop-blur-md px-3 py-1.5 text-sm font-black text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all shadow-sm"
 />
 {(() => {
 const h = Number(scheduledTime.split(':')[0]);
 if (h < 8 || h > 18) {
 return (
 <span className="text-[8px] bg-amber-500 font-extrabold uppercase text-white px-2 py-1 rounded-full animate-pulse tracking-widest italic whitespace-nowrap">
 H. Especial
 </span>
 );
 }
 return null;
 })()}
 </div>
 </div>

 {!selectedEntity ? (
 <div className="space-y-4">
 <div className="relative">
 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300" size={18} />
 <Input 
 placeholder="Pesquisar orçamento ou retrabalho..." 
 className="pl-10"
 value={search}
 onChange={(e) => setSearch(e.target.value)}
 />
 </div>

 <div className="flex bg-white/10 p-1 rounded-xl">
 <button 
 data-testid="agenda-tab-orcamentos"
 onClick={() => { setTab('orcamentos'); setSelectedBatchIds([]); }}
 className={cn("flex-1 px-2 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", tab === 'orcamentos' ? "bg-sky-500/20 border border-sky-500/40 text-sky-300 shadow-sm" : "text-slate-400 hover:text-white")}
 >Orçamentos</button>
 <button 
 data-testid="agenda-tab-retrabalhos"
 onClick={() => { setTab('retrabalhos'); setSelectedBatchIds([]); }}
 className={cn("flex-1 px-2 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", tab === 'retrabalhos' ? "bg-sky-500/20 border border-sky-500/40 text-sky-300 shadow-sm" : "text-slate-400 hover:text-white")}
 >Retrabalhos{reworks.length > 0 ? ` (${reworks.length})` : ''}</button>
 <button 
  data-testid="agenda-tab-coletas"
  onClick={() => { setTab('coletas'); setSelectedBatchIds([]); setSelectedEntity(null); }}
  className={cn("flex-1 px-2 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", tab === 'coletas' ? "bg-sky-500/20 border border-sky-500/40 text-sky-300 shadow-sm" : "text-slate-400 hover:text-white")}
  >Coletas{coletasList.length > 0 ? ` (${coletasList.length})` : ''}</button>
  <button 
  data-testid="agenda-tab-entregas"
  onClick={() => { setTab('entregas'); setSelectedBatchIds([]); setSelectedEntity(null); }}
  className={cn("flex-1 px-2 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", tab === 'entregas' ? "bg-sky-500/20 border border-sky-500/40 text-sky-300 shadow-sm" : "text-slate-400 hover:text-white")}
  >Entregas</button>
 </div>

 <div className="max-h-[50vh] md:max-h-80 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
 {tab === 'orcamentos' && filterServices(quotes, clients, handleEntitySelect, 'orcamentos')}
 {tab === 'retrabalhos' && filterServices(reworks, clients, handleEntitySelect, 'retrabalhos')}
 {['coletas', 'entregas'].includes(tab) && (() => {
          const list = tab === 'coletas' ? coletasList : entregasList;
          if (list.length === 0) return <div className="p-8 text-center text-slate-700 dark:text-slate-300 italic text-sm">Nenhum item encontrado.</div>;
          return (
            <div className="space-y-3">
              <div className="flex justify-between items-center px-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={selectedBatchIds.length > 0 && selectedBatchIds.length === list.length}
                    onChange={() => {
                      if (selectedBatchIds.length === list.length) {
                        setSelectedBatchIds([]);
                      } else {
                        setSelectedBatchIds(list.map(s => s.id!));
                      }
                    }}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Selecionar Todos</span>
                </label>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{selectedBatchIds.length} selecionado(s)</span>
              </div>
              {list.map(service => {
                const client = clients.find(c => String(c.id) === String(service.client_id));
                const isSelected = selectedBatchIds.includes(service.id!);
                const rugItems = (service.items || []).filter((i: any) => isTapeteItem(i));
                return (
                  <div 
                    key={service.id}
                    data-agenda-coleta-id={tab === 'coletas' ? service.id : undefined}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-4 ${isSelected ? 'border-blue-500 bg-blue-900/30 backdrop-blur-md' : 'border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md hover:border-blue-200'}`}
                    onClick={() => {
                      setSelectedBatchIds(prev => prev.includes(service.id!) ? prev.filter(i => i !== service.id!) : [...prev, service.id!]);
                    }}
                  >
                    <input 
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-1 pointer-events-none"
                    />
                    <div className="flex-1">
                      <h4 className="font-bold text-white">{client?.name || 'Cliente'}</h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300">{client?.address}{client?.bairro ? ` - ${client.bairro}` : ''}</p>
                      {tab === 'coletas' && rugItems.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {rugItems.map((it: any, idx: number) => (
                            <span
                              key={`${it.id || idx}`}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-pink-500/15 text-pink-200 border border-pink-500/30"
                            >
                              {it.rug_code && (
                                <span className="font-mono font-black text-[10px] px-1 rounded bg-violet-500/30 text-violet-100 border border-violet-400/40">
                                  {it.rug_code}
                                </span>
                              )}
                              <span>{it.description || 'Tapete'}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300 flex flex-wrap gap-2">
                        <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">R$ {formatCurrency(service.total_price)}</span>
                        {tab === 'coletas' && (
                           <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">{rugItems.length || service.items.length} tapete(s)</span>
                        )}
                        {tab === 'entregas' && (
                           <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">{service.items.filter((i: any) => i.rug_status === 'pronto' || i.rug_status === 'retorno').length} tapete(s) liberado(s)</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              
              <div className="pt-2 space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic block">
                  Técnico / Motorista da Rota (Opcional)
                </label>
                <select
                  value={techId}
                  onChange={(e) => setTechId(e.target.value)}
                  className="w-full rounded-xl bg-slate-800 border border-white/20 px-3 py-2.5 text-xs font-bold text-white"
                >
                  <option value="">Definir depois na Agenda</option>
                  {team.filter((t: any) => t.active !== false).map((t: any) => (
                    <option key={t.id} value={String(t.id)}>{t.name}</option>
                  ))}
                </select>
              </div>

              <Button 
                variant="primary" 
                className="w-full bg-blue-600 mt-4" 
                disabled={selectedBatchIds.length === 0 || isSubmitting}
                onClick={handleConfirmBatch}
              >
                Agendar {tab === 'coletas' ? 'Coletas' : 'Entregas'} ({selectedBatchIds.length}) para {scheduledTime}
              </Button>
            </div>
          );
        })()}
 </div>
 </div>
 ) : showConflictWarning ? (
 <div className="space-y-6 animate-in fade-in zoom-in duration-300">
 <div className="p-6 md:p-8 bg-red-900/20 backdrop-blur-md rounded-[2rem] md:rounded-3xl border-2 border-red-100 text-center space-y-4">
 <div className="w-14 h-14 md:w-16 md:h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
 <AlertCircle size={28} className="md:size-8" />
 </div>
 <h3 className="text-lg md:text-xl font-black text-white uppercase tracking-tighter italic">
 Conflito Detectado!
 </h3>
 <p className="text-sm md:text-base text-slate-700 dark:text-slate-300 font-medium">
 Este técnico já tem um serviço agendado para este mesmo horário.
 </p>
 </div>

 <div className="flex flex-col gap-3">
 <Button 
 className="w-full bg-red-600 hover:bg-red-700 py-6 text-xs font-black uppercase tracking-widest text-white"
 onClick={() => handleConfirm(true)}
 >
 Agendar mesmo assim?
 </Button>
 <Button 
 variant="ghost" 
 className="w-full py-6 text-xs font-black uppercase tracking-widest"
 onClick={() => setShowConflictWarning(false)}
 >
 Voltar a tela anterior
 </Button>
 </div>
 </div>
 ) : (
 <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-2xl border border-white/20 ">
 <div className="flex justify-between items-start">
 <div className="flex gap-4">
 <div className="w-12 h-12 bg-sky-950/60 border border-sky-500/30 backdrop-blur-md rounded-xl shadow-sm flex items-center justify-center text-sky-400">
 {selectedEntity.type === 'client' ? <User size={24} /> : (selectedEntity.type === 'service_delivery' || selectedEntity.type === 'service_coleta') ? <Package size={24} /> : <FileText size={24} />}
 </div>
 <div>
 <p className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 italic">Selecionado</p>
 <h4 className="text-xl font-black text-white ">
 {selectedEntity.type === 'client' 
 ? selectedEntity.data.name 
 : clients.find(c => String(c.id) === String(selectedEntity.data.client_id))?.name}
 </h4>
 <p className="text-sm text-slate-700 dark:text-slate-300">
 {(selectedEntity.type === 'service' || selectedEntity.type === 'service_delivery' || selectedEntity.type === 'service_coleta') && `Status: ${selectedEntity.data.status}`}
 </p>
 </div>
 </div>
 <Button variant="ghost" size="sm" onClick={() => setSelectedEntity(null)}>Trocar</Button>
 </div>
 </div>

 {selectedEntity.type === 'service' && selectedEntity.data.status === 'retrabalho' && (() => {
   const rwItems = (selectedEntity.data.items || [])
     .map((i: any) => i.description?.trim() || i.type)
     .filter(Boolean);
   const rwItemObs = (selectedEntity.data.items || [])
     .map((i: any) => i.observations?.trim())
     .filter(Boolean);
   const rwObsParts = [
     selectedEntity.data.rework_reason?.trim(),
     ...rwItemObs,
   ].filter(Boolean);
   const rwObsText =
     rwObsParts.join(' • ') ||
     selectedEntity.data.technician_notes?.trim() ||
     selectedEntity.data.internal_notes?.trim() ||
     'Sem observações informadas.';

   return (
     <div
       data-testid="selected-rework-details"
       className="p-4 bg-red-950/30 backdrop-blur-md border border-red-500/30 rounded-xl space-y-2 text-xs"
     >
       <div>
         <span className="text-[10px] font-black uppercase tracking-wider text-red-300 block mb-1">
           Item(ns) do Retrabalho
         </span>
         <div className="flex flex-wrap gap-1.5">
           {rwItems.length > 0 ? (
             rwItems.map((desc: string, idx: number) => (
               <span
                 key={`${desc}-${idx}`}
                 className="px-2 py-0.5 rounded-md bg-red-500/15 text-red-100 border border-red-500/30 font-semibold text-[11px]"
               >
                 {desc}
               </span>
             ))
           ) : (
             <span className="text-slate-300 italic">Item não especificado</span>
           )}
         </div>
       </div>
       <div>
         <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block mb-0.5">
           Observações / Motivo
         </span>
         <p className="text-slate-200 leading-snug">{rwObsText}</p>
       </div>
     </div>
   );
 })()}

 {selectedEntity.type === 'service' && selectedEntity.data.status === 'orcamento' && (() => {
  const approvedItems = selectedEntity.data.items.filter((i: any) => selectedItemsToApprove.includes(i.id || i.description));
  const hasEstofados = approvedItems.some((i: any) => !isTapeteItem(i));
  const hasTapetes = approvedItems.some((i: any) => isTapeteItem(i));
  const isOnlyTapetes = hasTapetes && !hasEstofados && approvedItems.length > 0;
  const isMixed = hasTapetes && hasEstofados;

  return (
    <div className="space-y-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Selecione os itens aprovados pelo cliente:</p>
      <div className="space-y-2 bg-slate-700/60 backdrop-blur-md border border-white/20 p-3 rounded-xl max-h-48 overflow-y-auto">
        {selectedEntity.data.items.map((item: any, idx: number) => {
          const itemId = item.id || item.description;
          const isChecked = selectedItemsToApprove.includes(itemId);
          return (
            <label key={idx} className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${isChecked ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-transparent hover:bg-slate-700/60'}`}>
              <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  className="w-4 h-4 rounded border-white/20 bg-slate-700/60 text-blue-600 focus:ring-blue-900"
                  checked={isChecked}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedItemsToApprove(prev => [...prev, itemId]);
                    } else {
                      setSelectedItemsToApprove(prev => prev.filter(id => id !== itemId));
                    }
                  }}
                />
                <span className={`text-xs font-bold ${isChecked ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>{item.description}</span>
              </div>
              <span className={`text-xs font-black italic ${isChecked ? 'text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>{formatCurrency(item.price || 0)}</span>
            </label>
          );
        })}
      </div>
      <div className="flex justify-between items-center bg-blue-900/10 p-3 rounded-lg border border-blue-500/20">
        <span className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300">Novo Total:</span>
        <span className="text-lg font-black text-blue-400">
          {(() => {
            const approvedItemsPrice = selectedEntity.data.items
              .filter((i: any) => selectedItemsToApprove.includes(i.id || i.description))
              .reduce((acc: number, item: any) => acc + (item.price || 0), 0);
            const extraFeesTotal = selectedEntity.data.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
            const effectiveDiscount = selectedEntity.data.discount_percent !== undefined && selectedEntity.data.discount_percent > 0
              ? Number(((approvedItemsPrice * selectedEntity.data.discount_percent) / 100).toFixed(2))
              : Math.min(approvedItemsPrice, selectedEntity.data.discount || 0);
            return formatCurrency(Number((Math.max(0, approvedItemsPrice - effectiveDiscount) + extraFeesTotal).toFixed(2)));
          })()}
        </span>
      </div>

      {isOnlyTapetes ? (
        <div className="p-4 bg-amber-900/20 backdrop-blur-md border border-amber-200 rounded-xl">
          <p className="text-sm font-bold text-amber-800 italic">Este orçamento contém apenas tapetes. Ao confirmar, ele será movido para a Fila de Coletas, onde você poderá agendá-lo em lote com outros clientes.</p>
        </div>
      ) : isMixed ? (
        <div className="p-4 bg-slate-700/60 backdrop-blur-md border border-white/20 rounded-xl space-y-3">
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative inline-flex items-center cursor-pointer mt-0.5">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={collectRugsTogether}
                onChange={(e) => setCollectRugsTogether(e.target.checked)}
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-slate-800/80 backdrop-blur-md after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </div>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Coletar tapetes no mesmo dia/hora da limpeza dos estofados.</span>
          </label>
          {!collectRugsTogether && (
            <p className="text-[10px] text-slate-700 dark:text-slate-300 italic mt-1 ml-14">Os tapetes irão para a Fila de Coletas para serem agendados depois.</p>
          )}
        </div>
      ) : null}
    </div>
  );
 })()}

 {selectedEntity.type === 'service_coleta' && (
        <div className="p-4 bg-blue-900/20 backdrop-blur-md border border-blue-200/20 rounded-xl">
          <p className="text-sm font-bold text-blue-200 italic">Agendando Coleta. O cliente será inserido na rota deste horário.</p>
        </div>
      )}

 {selectedEntity.type === 'service_delivery' && (() => {
  const deliverableRugs = selectedEntity.data.items.filter((i: any) => 
    isTapeteItem(i) && 
    ['pronto', 'retorno'].includes(i.rug_status)
  );

  return (
    <div className="space-y-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Selecione os tapetes para agendar a entrega:</p>
      <div className="space-y-2 bg-slate-700/60 backdrop-blur-md border border-white/20 p-3 rounded-xl max-h-48 overflow-y-auto">
        {deliverableRugs.map((item: any, idx: number) => {
          const itemId = item.id || item.description;
          const isChecked = selectedItemsToApprove.includes(itemId);
          return (
            <label key={idx} className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${isChecked ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-transparent hover:bg-slate-700/60'}`}>
              <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  className="w-4 h-4 rounded border-white/20 bg-slate-700/60 text-blue-600 focus:ring-blue-900"
                  checked={isChecked}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedItemsToApprove(prev => [...prev, itemId]);
                    } else {
                      setSelectedItemsToApprove(prev => prev.filter(id => id !== itemId));
                    }
                  }}
                />
                <span className={`text-xs font-bold ${isChecked ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>{item.description}</span>
              </div>
              <span className={`text-[10px] font-black italic uppercase px-2 py-0.5 rounded-md ${isChecked ? 'bg-emerald-900/40 text-emerald-400' : 'bg-white/10 text-slate-700 dark:text-slate-300'}`}>{item.rug_status?.replace('_', ' ') || 'coletado'}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
 })()}

 <div className="space-y-3">
 <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 italic">Atribuir Técnico *</label>
 <select 
 value={techId}
 onChange={(e) => setTechId(e.target.value)}
 className="w-full rounded-xl border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md p-4 text-sm font-bold focus:ring-2 focus:ring-blue-900 transition-all"
 >
 <option value="">Ainda não definido</option>
 {team.filter(t => t.role === 'tecnico' && t.active).map(t => (
 <option key={t.id} value={t.id}>{t.name}</option>
 ))}
 </select>
 </div>

 {errorMessage && (
 <p className="text-xs text-red-650 font-bold bg-red-900/20 backdrop-blur-md p-3 rounded-xl border border-red-200">
 {errorMessage}
 </p>
 )}

 <div className="flex gap-4 pt-4 border-t border-white/20 ">
 <Button variant="ghost" className="flex-1" onClick={onCancel}>Cancelar</Button>
 <Button className="flex-1 bg-blue-900 py-6" onClick={() => handleConfirm()}>Confirmar Agendamento</Button>
 </div>
 </div>
 )}
 </div>
 );
}

function filterClients(items: Client[], onSelect: any, onNew: any) {
 return (
 <>
 <button 
 onClick={onNew}
 className="w-full flex items-center gap-3 p-4 bg-emerald-900/20 backdrop-blur-md border border-emerald-100 rounded-xl hover:bg-emerald-100 transition-all group"
 >
 <div className="w-10 h-10 bg-emerald-600 text-white rounded-lg flex items-center justify-center">
 <Plus size={20} />
 </div>
 <div className="text-left">
 <p className="font-bold text-emerald-900 ">Novo Cliente</p>
 <p className="text-xs text-emerald-600">Criar cadastro e orçar/agendar</p>
 </div>
 </button>
 {items.map(client => (
 <button
 key={client.id}
 onClick={() => onSelect('client', client)}
 className="w-full flex items-center justify-between p-4 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-xl hover:bg-slate-700/60 backdrop-blur-md transition-all text-left"
 >
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-300">
 <User size={20} />
 </div>
 <div>
 <p className="font-bold text-white text-sm">{client.name}</p>
 <p className="text-[10px] text-slate-700 dark:text-slate-300">{formatPhone(client.phone)} • {client.address}{client.bairro ? ` • ${client.bairro}` : ''}{client.cidade ? ` • ${client.cidade}` : ''}</p>
 </div>
 </div>
 <div className="text-[10px] font-black uppercase text-blue-600 italic">Selecionar</div>
 </button>
 ))}
 </>
 );
}

function filterServices(items: Service[], clients: Client[], onSelect: any, context?: string) {
 if (items.length === 0) {
 return (
 <div data-testid="agenda-selection-empty" className="p-8 text-center text-slate-700 dark:text-slate-300 italic text-sm">
 {context === 'orcamentos'
 ? 'Nenhum orçamento com status Já Aprovado disponível para agendamento.'
 : 'Nenhum item encontrado.'}
 </div>
 );
 }
 return items.map(service => {
 const client = clients.find(c => String(c.id) === String(service.client_id));
 const isReworkCard = context === 'retrabalhos' || service.status === 'retrabalho';
 const reworkItemNames = isReworkCard
   ? (service.items || []).map((i: any) => i.description?.trim() || i.type).filter(Boolean)
   : [];
 const reworkItemNotes = isReworkCard
   ? (service.items || []).map((i: any) => i.observations?.trim()).filter(Boolean)
   : [];
 const reworkObservations = isReworkCard
   ? ([service.rework_reason?.trim(), ...reworkItemNotes].filter(Boolean).join(' • ') ||
      service.technician_notes?.trim() ||
      service.internal_notes?.trim() ||
      '')
   : '';

 return (
 <button
 key={service.id}
 data-agenda-quote-id={service.id}
 data-agenda-rework-id={isReworkCard ? service.id : undefined}
 onClick={() => onSelect('service', service)}
 className="w-full flex items-start justify-between gap-3 p-4 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-xl hover:bg-slate-700/60 backdrop-blur-md transition-all text-left cursor-pointer"
 >
 <div className="flex items-start gap-3 min-w-0 flex-1">
      <div className={cn(
        "w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
        (context === 'coletas' || context === 'entregas') ? "bg-pink-100 text-pink-600" : isReworkCard ? "bg-red-100 text-red-600" : "bg-teal-100 text-teal-700"
      )}>
        {(context === 'coletas' || context === 'entregas') ? <Package size={20} /> : isReworkCard ? <RotateCcw size={20} /> : <FileText size={20} />}
      </div>
 <div className="min-w-0 flex-1 space-y-1">
 <p className="font-bold text-white leading-tight">{client?.name || 'Cliente'}</p>
 {isReworkCard ? (
   <div className="space-y-1.5 pt-0.5">
     <div
       data-testid={`rework-items-${service.id}`}
       className="flex flex-wrap items-center gap-1"
     >
       <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Item:</span>
       {reworkItemNames.length > 0 ? (
         reworkItemNames.map((itemDesc: string, idx: number) => (
           <span
             key={`${itemDesc}-${idx}`}
             className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-red-500/15 text-red-200 border border-red-500/30"
           >
             {itemDesc}
           </span>
         ))
       ) : (
         <span className="text-[11px] text-slate-300 italic">Item não informado</span>
       )}
     </div>
     <div
       data-testid={`rework-observations-${service.id}`}
       className="text-[11px] text-amber-200/95 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5 leading-snug"
     >
       <span className="font-black uppercase text-[10px] text-amber-300 mr-1">Obs.:</span>
       <span>{reworkObservations || 'Sem observações informadas'}</span>
     </div>
   </div>
 ) : (
   <div className="space-y-1.5 pt-0.5">
     <p className="text-[10px] text-slate-300 font-semibold">
       {service.budget_stage === 'liberado_agendamento'
         ? 'Liberado para Agendamento'
         : service.status === 'orcamento'
           ? 'Aguardando Liberação'
           : service.status}{' '}
       • <span className="text-sky-300 font-black">R$ {formatCurrency(service.total_price)}</span>
     </p>
     {(() => {
       const onSiteItems = (service.items || []).filter((i: any) => !isTapeteItem(i));
       const itemsToShow = onSiteItems.length > 0 ? onSiteItems : (service.items || []);
       if (itemsToShow.length === 0) return null;
       return (
         <div className="flex flex-wrap gap-1">
           {itemsToShow.map((it: any, idx: number) => (
             <span
               key={`${service.id}-item-${it.id || idx}`}
               className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-200 border border-sky-500/30"
             >
               {it.description || it.type}
               {it.on_site_wash ? ' (Lavado no Local)' : ''}
             </span>
           ))}
         </div>
       );
     })()}
   </div>
 )}
 </div>
 </div>
 <div className="text-[10px] font-black uppercase text-blue-600 italic shrink-0 mt-1">Agendar</div>
 </button>
 );
 });
}
