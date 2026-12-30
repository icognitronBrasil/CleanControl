import React, { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Service, ServiceItem, Client, TeamMember, StockItem, Expense, Equipment, Vehicle } from '../types';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useServices } from '../hooks/useServices';
import { useClients } from '../hooks/useClients';
import { useTeam } from '../hooks/useTeam';
import { useSettings, DEFAULT_ITEM_TYPE_PRICING } from '../contexts/SettingsContext';
import { isFiadoPayment } from '../utils/financialCompetence';
import { format, isAfter, differenceInHours } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
 FileText, 
 Search, 
 Filter, 
 CheckCircle2, 
 XCircle, 
 MoreVertical, 
 Clock, 
 User, 
 Calendar,
 ChevronRight,
 ArrowRight,
 Plus,
 AlertTriangle,
 Pencil,
 Package,
 Send,
 Flag,
 Copy
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input, TextArea } from '../components/ui/Input';
import { cn } from '../lib/utils';
import { Modal } from '../components/ui/Modal';
import NovoOrcamento from '../components/NovoOrcamento';
import { BudgetCountdown } from '../components/BudgetCountdown';
import { getWhatsAppLink } from '../utils/whatsapp';
import { formatPhone, formatCurrency } from '../utils/formatters';
import { isTapeteItem, generateRugCode } from '../utils/itemRules';
import { ReciboModal } from '../components/recibo/ReciboModal';
import { OrcamentoPreviewModal } from '../components/orcamento/OrcamentoPreviewModal';

const container = {
 hidden: { opacity: 0 },
 show: {
 opacity: 1,
 transition: { staggerChildren: 0.1 }
 }
};

const item = {
 hidden: { opacity: 0, y: 20 },
 show: { opacity: 1, y: 0 }
};

export default function Orcamentos() {
 const { services, addService, updateService, deleteService, refresh } = useServices();
 const { clients, refresh: refreshClients } = useClients();
 const { team, refresh: refreshTeam } = useTeam();
 const { settings } = useSettings();
 const [searchParams] = useSearchParams();
 const navigate = useNavigate();
 const location = useLocation();
 const [searchTerm, setSearchTerm] = useState('');
 const [statusFilter, setStatusFilter] = useState<'todos' | 'orcamento_por_enviar' | 'orcamento_enviado' | 'ja_aprovado' | 'liberado_agendamento' | 'agendado' | 'finalizado' | 'cancelado'>('todos');
 const [finalizadoStartDate, setFinalizadoStartDate] = useState<string>('');
 const [finalizadoEndDate, setFinalizadoEndDate] = useState<string>('');
 const [budgetToDuplicateConfirm, setBudgetToDuplicateConfirm] = useState<Service | null>(null);
 const [budgetToDuplicate, setBudgetToDuplicate] = useState<Service | null>(null);
 const [isNewOrcamentoOpen, setIsNewOrcamentoOpen] = useState(false);
 const [initialClientForNewOrcamento, setInitialClientForNewOrcamento] = useState<Client | null>(null);
 const [initialItemTypeForNewOrcamento, setInitialItemTypeForNewOrcamento] = useState<string | undefined>();
 const [selectedOrcamento, setSelectedOrcamento] = useState<Service | null>(null);
 const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
 const [selectedItemsToApprove, setSelectedItemsToApprove] = useState<string[]>([]);
 const [budgetToSchedule, setBudgetToSchedule] = useState<Service | null>(null);
 const [scheduleDate, setScheduleDate] = useState(format(new Date(), 'yyyy-MM-dd'));
 const [scheduleTime, setScheduleTime] = useState('14:00');
 const [scheduleTechId, setScheduleTechId] = useState('');
 const [scheduleError, setScheduleError] = useState('');
 const [collectRugsTogether, setCollectRugsTogether] = useState(false);
 const [rugDispositions, setRugDispositions] = useState<Record<string, 'local' | 'coleta'>>({});
 const [budgetToFinish, setBudgetToFinish] = useState<Service | null>(null);
 const [finishPaymentMethod, setFinishPaymentMethod] = useState<string>('PIX');
 const [finishInstallments, setFinishInstallments] = useState<number>(1);
 const [selectedItemsToFinish, setSelectedItemsToFinish] = useState<string[]>([]);
 const [finishObservations, setFinishObservations] = useState<string>('');
 const [finishError, setFinishError] = useState<string>('');
 const [payLinkedRugsTogether, setPayLinkedRugsTogether] = useState(false);
 const [reciboChoiceTarget, setReciboChoiceTarget] = useState<{ parent: Service; linked: Service[]; consolidated: Service } | null>(null);
 const [sendChoiceTarget, setSendChoiceTarget] = useState<{ clicked: Service; unified: Service; groupCount: number } | null>(null);
 const [cancelTarget, setCancelTarget] = useState<{ clicked: Service; group: Service[] } | null>(null);
 const [cancelScope, setCancelScope] = useState<'all' | 'only_this'>('all');
 const [cancelSelectedKeys, setCancelSelectedKeys] = useState<string[]>([]);
 const [cancelReasonText, setCancelReasonText] = useState('');
 const [cancelError, setCancelError] = useState('');
 const [budgetToDelete, setBudgetToDelete] = useState<Service | null>(null);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  const [deleteReason, setDeleteReason] = useState('');
  const [approvalError, setApprovalError] = useState('');
  const [headerHeight, setHeaderHeight] = useState(96);
  const [reciboModalOpen, setReciboModalOpen] = useState(false);
  const [reciboModalService, setReciboModalService] = useState<Service | null>(null);
  const [reciboModalClient, setReciboModalClient] = useState<Client | null>(null);
  const [reciboModalTech, setReciboModalTech] = useState<TeamMember | null>(null);
  const [budgetPreviewOpen, setBudgetPreviewOpen] = useState(false);
  const [budgetPreviewService, setBudgetPreviewService] = useState<Service | null>(null);
  const [budgetPreviewClient, setBudgetPreviewClient] = useState<Client | null>(null);

  const handleOpenReceipt = (budget: Service) => {
    const cl = clients.find(c => String(c.id) === String(budget.client_id)) || null;
    const tc = budget.team_member_id ? team.find(t => t.id === budget.team_member_id) : null;
    setReciboModalService(budget);
    setReciboModalClient(cl);
    setReciboModalTech(tc || null);
    setReciboModalOpen(true);
  };

  const [budgetPreviewIsUnified, setBudgetPreviewIsUnified] = useState(false);

  const handleOpenBudgetPreview = (budget: Service, isUnified = false) => {
    const cl = clients.find(c => String(c.id) === String(budget.client_id)) || null;
    setBudgetPreviewIsUnified(isUnified);
    setBudgetPreviewService(budget);
    setBudgetPreviewClient(cl);
    setBudgetPreviewOpen(true);
  };

  const handleMarkBudgetSent = async (budget: Service) => {
    if (!budget.id) return;
    const targets = budgetPreviewIsUnified ? getLinkedGroup(budget) : [budget];
    for (const part of targets) {
      if (!part.id) continue;
      const currentStage = part.budget_stage;
      const isAlreadyAdvanced =
        part.status !== 'orcamento' ||
        currentStage === 'ja_aprovado' ||
        currentStage === 'liberado_agendamento' ||
        currentStage === 'agendado' ||
        currentStage === 'finalizado';

      await updateService(part.id, {
        originated_from_budget: true,
        budget_sent_at: new Date(),
        ...(isAlreadyAdvanced ? {} : { budget_stage: 'orcamento_enviado' as const }),
      });
    }
    refresh();
  };

  const handleMarkReceiptSent = async (service: Service) => {
    if (!service.id) return;
    await updateService(service.id, {
      originated_from_budget: true,
      receipt_sent: true,
      receipt_sent_at: new Date(),
    });
    refresh();
  };

  const handleOpenScheduleModal = (budget: Service) => {
    const st = getBudgetDisplayStatus(budget);
    if (st.key === 'finalizado') {
      toast.error('Este orçamento já foi finalizado.');
      return;
    }
    if (st.key === 'liberado_agendamento') {
      toast.error('Este orçamento já foi liberado para agendamento na Agenda.');
      return;
    }
    if (st.key === 'agendado') {
      toast.error('Este orçamento já está agendado.');
      return;
    }
    if (st.key !== 'ja_aprovado') {
      toast.error('Somente orçamentos com status Aguardando Liberação podem ser liberados para agendamento.');
      return;
    }
    const now = new Date();
    const existingDt = budget.scheduled_at ? new Date(budget.scheduled_at) : null;
    const useExisting =
      existingDt &&
      !isNaN(existingDt.getTime()) &&
      budget.status !== 'orcamento';
    const defaultHour = Math.min(20, Math.max(9, now.getHours() + 1));
    setBudgetToSchedule(budget);
    setScheduleDate(format(useExisting ? existingDt! : now, 'yyyy-MM-dd'));
    setScheduleTime(
      useExisting ? format(existingDt!, 'HH:mm') : `${String(defaultHour).padStart(2, '0')}:00`
    );
    setScheduleTechId(budget.team_member_id ? String(budget.team_member_id) : '');
    setCollectRugsTogether(false);
    setScheduleError('');
  };

  const getFinishItemKey = (it: ServiceItem, idx: number) => it.id || `finish-item-${idx}-${it.description}`;

  const handleOpenCancelModal = (budget: Service) => {
    const group = getLinkedGroup(budget);
    setCancelTarget({ clicked: budget, group });
    setCancelScope(group.length > 1 ? 'all' : 'only_this');
    const initialItems = group.length > 1 ? group.flatMap(g => g.items || []) : (budget.items || []);
    setCancelSelectedKeys(initialItems.map((it, idx) => it.id || `${it.description}-${idx}`));
    setCancelReasonText('');
    setCancelError('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const reason = cancelReasonText.trim();
    if (!reason) {
      setCancelError('Informe o motivo do cancelamento.');
      return;
    }
    if (cancelSelectedKeys.length === 0) {
      setCancelError('Selecione pelo menos um item para cancelar.');
      return;
    }

    const targets = cancelScope === 'all' ? cancelTarget.group : [cancelTarget.clicked];
    const now = new Date();

    for (const part of targets) {
      if (!part.id) continue;
      const partItems = part.items || [];
      const remainingItems = partItems.filter(
        (it, idx) => !cancelSelectedKeys.includes(it.id || `${it.description}-${idx}`)
      );
      const canceledItems = partItems.filter(
        (it, idx) => cancelSelectedKeys.includes(it.id || `${it.description}-${idx}`)
      );
      if (canceledItems.length === 0) continue;

      if (remainingItems.length === 0) {
        await updateService(part.id, {
          status: 'cancelado',
          budget_stage: 'cancelado',
          originated_from_budget: true,
          cancel_reason: reason,
          finish_observations: reason,
          finished_at: now,
        });
      } else {
        const canceledDesc = canceledItems.map(i => `- ${i.description || i.type}`).join('\n');
        const noteBlock = `[CANCELAMENTO PARCIAL DE ITENS]\n${canceledDesc}\nMotivo: ${reason}`;
        const nextNotes = part.internal_notes ? `${part.internal_notes}\n\n${noteBlock}` : noteBlock;
        const itemsSum = remainingItems.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
        const extraSum = part.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
        const nextDiscount =
          part.discount_percent && part.discount_percent > 0
            ? Number(((itemsSum * part.discount_percent) / 100).toFixed(2))
            : Math.min(itemsSum, part.discount || 0);
        const nextTotal = Number((Math.max(0, itemsSum - nextDiscount) + extraSum + ((part as any).travel_fee || 0)).toFixed(2));
        await updateService(part.id, {
          items: remainingItems,
          total_price: nextTotal,
          discount: nextDiscount,
          internal_notes: nextNotes,
        });
      }
    }

    setCancelTarget(null);
    toast.success('Cancelamento registrado com sucesso!');
    refresh();
  };

  const handleOpenFinishModal = (budget: Service) => {
    const isOnlyLaundryRugs =
      (budget.items || []).length > 0 &&
      (budget.items || []).every(i => isTapeteItem(i) && !i.on_site_wash);
    const isStillInCollectionQueue =
      isOnlyLaundryRugs &&
      (budget.status === 'aguardando_coleta' ||
        (budget.items || []).every(i => (i.rug_status || 'coletado') === 'coletado'));
    if (isStillInCollectionQueue) {
      toast.error('Este tapete ainda está na Fila de Coleta! Realize a coleta e entrega pelo Kanban / Agenda antes de finalizar.');
      return;
    }
    const st = getBudgetDisplayStatus(budget);
    if (st.key === 'orcamento_por_enviar' || st.key === 'orcamento_enviado') {
      toast.error('Aprove o orçamento antes de finalizá-lo.');
      return;
    }
    setBudgetToFinish(budget);
    setFinishPaymentMethod(budget.payment_method || 'PIX');
    setFinishInstallments(budget.payment_installments || 1);
    setSelectedItemsToFinish((budget.items || []).map((it, idx) => getFinishItemKey(it, idx)));
    setFinishObservations(budget.finish_observations || '');
    setPayLinkedRugsTogether(false);
    setFinishError('');
  };


  React.useEffect(() => {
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

  const [budgetToEdit, setBudgetToEdit] = useState<Service | null>(null);

 const handleCloseNewOrcamento = (shouldRefresh = false) => {
 setIsNewOrcamentoOpen(false);
 setInitialClientForNewOrcamento(null);
 setInitialItemTypeForNewOrcamento(undefined);
 if (shouldRefresh) {
 refresh();
 }
 if (searchParams.get('new') === 'true') {
 const nextParams = new URLSearchParams(searchParams.toString());
 nextParams.delete('new');
 nextParams.delete('client_id');
 nextParams.delete('clientId');
 nextParams.delete('itemType');
 navigate(`${location.pathname}?${nextParams.toString()}`, { replace: true });
 }
 };

 const handleCloseEditOrcamento = (shouldRefresh = false) => {
 setBudgetToEdit(null);
 if (shouldRefresh) {
 refresh();
 }
 };

 // Handle URL query parameters for creating a new budget directly (e.g., from Clientes or Dashboard page)
 React.useEffect(() => {
 const isNew = searchParams.get('new') === 'true';
 const clientIdParam = searchParams.get('client_id') || searchParams.get('clientId');
 const itemTypeParam = searchParams.get('itemType');
 
 if (isNew && clients.length > 0) {
 if (clientIdParam) {
 const foundClient = clients.find(c => String(c.id) === String(clientIdParam));
 if (foundClient) {
 setInitialClientForNewOrcamento(foundClient);
 }
 }
 if (itemTypeParam) {
 setInitialItemTypeForNewOrcamento(itemTypeParam);
 }
 setIsNewOrcamentoOpen(true);
 }
 }, [searchParams, clients]);

 // Refresh dynamic services, clients and team data when this screen opens or regains focus 
 React.useEffect(() => {
 refresh();
 refreshClients?.();
 refreshTeam?.();

 const handleFocus = () => {
 refresh();
 refreshClients?.();
 refreshTeam?.();
 };

 window.addEventListener('focus', handleFocus);
 return () => {
 window.removeEventListener('focus', handleFocus);
 };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 const handleDeleteConfirm = async () => {
 if (!budgetToDelete) return;
 const finalReason = deleteReason.trim() || 'Não foi definido na hora da exclusão';
 const existingNotes = budgetToDelete.internal_notes?.trim();
 const mergedNotes = existingNotes ? `${existingNotes}\n[Cancelado]: ${finalReason}` : `[Cancelado]: ${finalReason}`;

 await updateService(budgetToDelete.id, {
 status: 'cancelado',
 cancel_reason: finalReason,
 internal_notes: mergedNotes
 });

 // Cancelar tapetes vinculados (orçamentos mistos desmembrados) em cascata
 const linkedRugs = services.filter(s => s.linked_upholstery_service_id === budgetToDelete.id && s.status !== 'cancelado');
 for (const linked of linkedRugs) {
   if (linked.id) {
     await updateService(linked.id, {
       status: 'cancelado',
       cancel_reason: `Cancelado em cascata com o pedido #${budgetToDelete.id}: ${finalReason}`,
     });
   }
 }
 
 setBudgetToDelete(null);
 setDeleteReason('');
 setDeleteConfirmationText('');
 refresh();
 };

 const linkedByParentMap = useMemo(() => {
   const map = new Map<number, Service[]>();
   for (const s of services) {
     if (s.linked_upholstery_service_id && s.status !== 'cancelado') {
       const list = map.get(s.linked_upholstery_service_id) || [];
       list.push(s);
       map.set(s.linked_upholstery_service_id, list);
     }
   }
   return map;
 }, [services]);

 const budgets = useMemo(() => {
   const base = services
     .filter(
       s =>
         !s.is_delivery &&
         (s.status !== 'cancelado' || s.budget_stage === 'cancelado') &&
         (s.status === 'orcamento' || s.originated_from_budget === true)
     )
     .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

   const seen = new Set<number>();
   const ordered: Service[] = [];
   const byGroup = new Map<number, Service[]>();
   for (const s of base) {
     const gid = s.linked_upholstery_service_id || s.id!;
     const arr = byGroup.get(gid) || [];
     arr.push(s);
     byGroup.set(gid, arr);
   }
   for (const s of base) {
     const gid = s.linked_upholstery_service_id || s.id!;
     if (seen.has(gid)) continue;
     seen.add(gid);
     const grp = byGroup.get(gid) || [s];
     grp.sort((a, b) => (a.linked_upholstery_service_id ? 1 : 0) - (b.linked_upholstery_service_id ? 1 : 0));
     ordered.push(...grp);
   }
   return ordered;
 }, [services]);

 const getBudgetDisplayStatus = (budget: Service) => {
   const isCancelado = budget.status === 'cancelado' || budget.budget_stage === 'cancelado';
   const isFinalizado = !isCancelado && (budget.status === 'concluido' || budget.budget_stage === 'finalizado');
   const isAgendado =
     !isCancelado &&
     !isFinalizado &&
     (budget.status === 'agendado' ||
       budget.status === 'aguardando_coleta' ||
       budget.status === 'na_lavanderia' ||
       budget.status === 'agendado_entrega' ||
       budget.status === 'retrabalho_agendado' ||
       budget.budget_stage === 'agendado');
   const isLiberado = !isCancelado && !isFinalizado && !isAgendado && budget.budget_stage === 'liberado_agendamento';
   const isJaAprovado = !isCancelado && !isFinalizado && !isAgendado && !isLiberado && budget.budget_stage === 'ja_aprovado';
   const isEnviado =
     !isCancelado &&
     !isFinalizado &&
     !isAgendado &&
     !isLiberado &&
     !isJaAprovado &&
     budget.budget_stage !== 'orcamento_por_enviar' &&
     (budget.budget_stage === 'orcamento_enviado' || Boolean(budget.budget_sent_at));

   if (isCancelado) {
     const cancelDate = new Date(budget.finished_at || budget.created_at);
     return {
       key: 'cancelado' as const,
       label: 'Cancelado',
       dateSuffix: !isNaN(cancelDate.getTime()) ? format(cancelDate, 'dd/MM/yyyy', { locale: ptBR }) : '',
       badgeClass: 'bg-red-500/20 text-red-300 border-red-500/45',
       receiptSent: Boolean(budget.receipt_sent),
       edited: Boolean(budget.budget_edited),
     };
   }

   if (isFinalizado) {
     const finDate = new Date(
       budget.finished_at || budget.payment_date || budget.scheduled_at || budget.created_at
     );
     return {
       key: 'finalizado' as const,
       label: 'Finalizado',
       dateSuffix: !isNaN(finDate.getTime()) ? format(finDate, 'dd/MM/yyyy', { locale: ptBR }) : '',
       badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
       receiptSent: Boolean(budget.receipt_sent),
       edited: Boolean(budget.budget_edited),
     };
   }

   if (isAgendado) {
     const schedDate = budget.scheduled_at ? new Date(budget.scheduled_at) : null;
     return {
       key: 'agendado' as const,
       label: 'Agendado',
       dateSuffix:
         schedDate && !isNaN(schedDate.getTime())
           ? format(schedDate, 'dd/MM/yyyy HH:mm', { locale: ptBR })
           : '',
       badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
       receiptSent: Boolean(budget.receipt_sent),
       edited: Boolean(budget.budget_edited),
     };
   }

   if (isLiberado) {
     return {
       key: 'liberado_agendamento' as const,
       label: 'Liberado para Agendamento',
       dateSuffix: '',
       badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
       receiptSent: Boolean(budget.receipt_sent),
       edited: Boolean(budget.budget_edited),
     };
   }

   if (isJaAprovado) {
     return {
       key: 'ja_aprovado' as const,
       label: 'Aguardando Liberação para Agendamento',
       dateSuffix: '',
       badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
       receiptSent: Boolean(budget.receipt_sent),
       edited: Boolean(budget.budget_edited),
     };
   }

   if (isEnviado) {
     return {
       key: 'orcamento_enviado' as const,
       label: 'Orçamento enviado',
       dateSuffix: '',
       badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
       receiptSent: Boolean(budget.receipt_sent),
       edited: Boolean(budget.budget_edited),
     };
   }

   return {
     key: 'orcamento_por_enviar' as const,
     label: 'Orçamento Por Enviar',
     dateSuffix: '',
     badgeClass: 'bg-red-600/25 text-red-300 border-red-500/60 shadow-[0_0_12px_rgba(239,68,68,0.35)] animate-[pulse_2.8s_ease-in-out_infinite]',
     receiptSent: Boolean(budget.receipt_sent),
     edited: Boolean(budget.budget_edited),
   };
 };

 const getRugStageMeta = (stageKey: string) => {
   switch (stageKey) {
     case 'ja_coletado':
       return { label: 'Já coletado', badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35' };
     case 'em_lavagem':
       return { label: 'Em Lavagem', badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-400/35' };
     case 'pronto':
       return { label: 'Pronto / Seco', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35' };
     case 'entrega_agendada':
       return { label: 'Entrega Agend.', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35' };
     case 'retorno':
       return { label: 'Retorno', badgeClass: 'bg-red-500/15 text-red-300 border-red-400/35' };
     case 'entregue':
       return { label: 'Entregue', badgeClass: 'bg-slate-500/20 text-slate-200 border-slate-400/35' };
     case 'coletado':
       return { label: 'Fila de Coleta', badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-400/35' };
     default:
       return { label: 'Aguardando Aprovação', badgeClass: 'bg-slate-600/20 text-slate-300 border-slate-500/35' };
   }
 };

 const resolveRugStageKey = (item: ServiceItem, owner: Service): string => {
   const isApprovedOrReleased = owner.budget_stage === 'ja_aprovado' || owner.budget_stage === 'liberado_agendamento';
   if (owner.status === 'orcamento' && !isApprovedOrReleased) return 'aguardando_aprovacao';
   if (item.rug_status) return item.rug_status;
   if (owner.status === 'concluido') return 'entregue';
   if (owner.status === 'na_lavanderia') return 'ja_coletado';
   if (owner.status === 'agendado_entrega') return 'entrega_agendada';
   if (owner.status === 'aguardando_coleta' || owner.status === 'agendado') return 'coletado';
   if (owner.status === 'orcamento' && isApprovedOrReleased) return 'coletado';
   return 'aguardando_aprovacao';
 };

 const getLinkedGroup = (budget: Service): Service[] => {
   const parentId = budget.linked_upholstery_service_id || budget.id;
   if (!parentId) return [budget];
   const parent = services.find(s => s.id === parentId && s.status !== 'cancelado');
   const children = linkedByParentMap.get(parentId) || [];
   const group: Service[] = [];
   if (parent) group.push(parent);
   children.forEach(ch => {
     if (!group.some(g => g.id === ch.id)) group.push(ch);
   });
   return group.length > 0 ? group : [budget];
 };

 const buildUnifiedBudget = (budget: Service): Service => {
   const group = getLinkedGroup(budget);
   const mergedItems: ServiceItem[] = [];
   group.forEach(part => {
     (part.items || []).forEach(pItem => {
       if (!mergedItems.some(m => m.id && pItem.id && m.id === pItem.id)) {
         mergedItems.push(pItem);
       }
     });
   });
   const sortedItems = [...mergedItems].sort((a, b) => {
     const aIsRug = isTapeteItem({ ...a, on_site_wash: false });
     const bIsRug = isTapeteItem({ ...b, on_site_wash: false });
     if (aIsRug !== bIsRug) return aIsRug ? 1 : -1;
     const aLabel = (a.description || a.type || '').trim();
     const bLabel = (b.description || b.type || '').trim();
     return aLabel.localeCompare(bLabel, 'pt-BR', { sensitivity: 'base' });
   });
   const mergedTotal = group.reduce((sum, part) => sum + (Number(part.total_price) || 0), 0);
   const mergedDiscount = group.reduce((sum, part) => sum + (Number(part.discount) || 0), 0);
   return {
     ...group[0],
     items: sortedItems,
     discount: Number(mergedDiscount.toFixed(2)),
     total_price: Number(mergedTotal.toFixed(2)),
   };
 };

 const buildDisplayBudget = (budget: Service): Service => {
   const sortedItems = [...(budget.items || [])].sort((a, b) => {
     const aIsRug = isTapeteItem({ ...a, on_site_wash: false });
     const bIsRug = isTapeteItem({ ...b, on_site_wash: false });
     if (aIsRug !== bIsRug) return aIsRug ? 1 : -1;
     const aLabel = (a.description || a.type || '').trim();
     const bLabel = (b.description || b.type || '').trim();
     return aLabel.localeCompare(bLabel, 'pt-BR', { sensitivity: 'base' });
   });
   return {
     ...budget,
     items: sortedItems,
   };
 };

 const getEditableBudget = (budget: Service): Service => {
   const linkedChildren = services.filter(
     s => s.linked_upholstery_service_id === budget.id && s.status !== 'cancelado'
   );
   const editableChildren = linkedChildren.filter(
     c => c.status === 'orcamento' || c.status === 'aguardando_coleta'
   );
   const activeChildrenCount = linkedChildren.length - editableChildren.length;
   if (activeChildrenCount > 0) {
     toast('Tapetes já em lavanderia/entrega são gerenciados no Kanban e não aparecem nesta edição.', { icon: 'ℹ️' });
   }
   const editableItems = [...(budget.items || [])];
   editableChildren.forEach(child => {
     (child.items || []).forEach(cItem => {
       if (!editableItems.some(m => m.id && cItem.id && m.id === cItem.id)) {
         editableItems.push(cItem);
       }
     });
   });
   const editableTotal =
     (Number(budget.total_price) || 0) +
     editableChildren.reduce((sum, ch) => sum + (Number(ch.total_price) || 0), 0);
   return {
     ...budget,
     items: editableItems,
     total_price: Number(editableTotal.toFixed(2)),
   };
 };

 const getBudgetRugStatusBadges = (budget: Service): { key: string; text: string; badgeClass: string; title?: string }[] => {
   const directRugs = (budget.items || [])
     .filter(it => isTapeteItem(it))
     .map(it => ({ item: it, owner: budget }));

    // Tapetes vinculados têm card próprio: cada card mostra apenas os seus tapetes
    const linkedRugs: { item: ServiceItem; owner: Service }[] = [];

   const allRugs = [...directRugs, ...linkedRugs];
   if (allRugs.length === 0) return [];

   const resolved = allRugs.map(({ item, owner }, idx) => {
     const stageKey = resolveRugStageKey(item, owner);
     const meta = getRugStageMeta(stageKey);
     const fullDesc = (item.description || '').trim() || `Tapete ${idx + 1}`;
     const shortName = item.rug_code || fullDesc;
     return { stageKey, label: meta.label, badgeClass: meta.badgeClass, shortName, fullDesc };
   });

   const uniqueStages = Array.from(new Set(resolved.map(r => r.stageKey)));
   if (uniqueStages.length === 1) {
     const first = resolved[0];
     const prefix = resolved.length === 1 ? 'Tapete' : `${resolved.length} Tapetes`;
     return [
       {
         key: `${budget.id}-rug-all`,
         text: `${prefix}: ${first.label}`,
         badgeClass: first.badgeClass,
         title: resolved.map(r => `${r.fullDesc} — ${r.label}`).join('\n'),
       },
     ];
   }

   return resolved.map((r, idx) => ({
     key: `${budget.id}-rug-${idx}`,
     text: `${r.shortName}: ${r.label}`,
     badgeClass: r.badgeClass,
     title: `${r.fullDesc} — ${r.label}`,
   }));
 };

 const normalizeText = (val?: string) =>
   (val || '')
     .normalize('NFD')
     .replace(/[\u0300-\u036f]/g, '')
     .toLowerCase()
     .trim();

 const formatFallbackBudgetType = (budgetType?: string): string => {
   const norm = normalizeText(budgetType);
   if (norm === 'lavagem') return 'Lavagem de Tapete';
   if (norm === 'impermeabilizacao') return 'Impermeabilização';
   if (norm === 'limpeza' || !norm) return 'Limpeza';
   return (budgetType || 'Limpeza').trim();
 };

 const formatItemServiceTypeLabel = (it: ServiceItem, fallbackBudgetType?: string): string => {
   const raw = (it.service_type || '').trim();
   const norm = normalizeText(raw);
   if (it.type === 'tapete' || norm === 'lavagem_tapete' || norm === 'lavagem de tapete') {
     return 'Lavagem de Tapete';
   }
   if (!raw) {
     const normFallback = normalizeText(fallbackBudgetType);
     if (normFallback === 'impermeabilizacao') return 'Impermeabilização';
     if (normFallback === 'lavagem') return 'Lavagem';
     return 'Limpeza';
   }
   if (norm === 'limpeza' && raw === raw.toLowerCase()) return 'Limpeza';
   if (norm === 'impermeabilizacao' && raw === raw.toLowerCase()) return 'Impermeabilização';
   if (norm === 'lavagem' && raw === raw.toLowerCase()) return 'Lavagem';
   return raw;
 };

 const getBudgetServiceTypes = (budget: Service): string[] => {
   const labels = (budget.items || [])
     .map(it => formatItemServiceTypeLabel(it, budget.type))
     .filter(Boolean);
   if (labels.length > 0) {
     return labels;
   }
   return [formatFallbackBudgetType(budget.type)];
 };

 const catalogItemPricing = React.useMemo(
   () => (Array.isArray(settings.itemTypePricing) ? settings.itemTypePricing : DEFAULT_ITEM_TYPE_PRICING),
   [settings.itemTypePricing]
 );

 const legacyItemTypeNames: Record<string, string> = {
   estofado: 'Estofado',
   colchao: 'Colchão',
   carpete: 'Carpete',
   tapete: 'Tapete',
   poltrona: 'Poltrona',
   cadeira: 'Cadeira',
   puff: 'Puff',
   cortina: 'Cortina',
   veiculo: 'Veículo',
   outro: 'Outro',
 };

 const formatItemTypeDescription = (it: ServiceItem): string => {
   const rawType = (it.type || '').trim();
   const normType = normalizeText(rawType);
   if (normType === 'tapete') {
     const fabric = (it.fabric_type || '').trim();
     if (fabric && normalizeText(fabric) !== 'geral') {
       return fabric;
     }
     return 'Tapete';
   }
   const matchedCfg = catalogItemPricing.find(cfg => cfg.value === rawType);
   if (matchedCfg?.name) return matchedCfg.name;
   if (normType && legacyItemTypeNames[normType]) {
     return legacyItemTypeNames[normType];
   }
   if (rawType) return rawType;
   return (it.description || '').trim() || 'Item';
 };

 const getBudgetItemDescriptions = (budget: Service): string[] => {
   const list = (budget.items || []).map(it => formatItemTypeDescription(it));
   return list.length > 0 ? list : ['-'];
 };

 const getBudgetItemValues = (budget: Service): { price: number; originalPrice: number; hasDiscount: boolean }[] => {
   const items = budget.items || [];
   const itemsSubtotal = items.reduce((sum, it) => sum + (Number(it.price) || 0), 0);
   const budgetDiscount = Number(budget.discount || 0);
   const budgetDiscountPercent = Number(budget.discount_percent || 0);
   const hasDiscount = budgetDiscount > 0 || budgetDiscountPercent > 0;

   if (items.length === 0) {
     return [
       {
         price: Number(budget.total_price || 0),
         originalPrice: Number(budget.total_price || 0),
         hasDiscount,
       },
     ];
   }

   const effectiveRatio =
     budgetDiscountPercent > 0
       ? Math.min(1, budgetDiscountPercent / 100)
       : budgetDiscount > 0 && itemsSubtotal > 0
         ? Math.min(1, budgetDiscount / itemsSubtotal)
         : 0;

   return items.map((it) => {
     const rawPrice = Number(it.price) || 0;
     const discountedPrice =
       effectiveRatio > 0
         ? Number(Math.max(0, rawPrice * (1 - effectiveRatio)).toFixed(2))
         : rawPrice;
     return {
       price: discountedPrice,
       originalPrice: rawPrice,
       hasDiscount: effectiveRatio > 0 && rawPrice > 0,
     };
   });
 };

 const getServiceTypeBadgeClasses = (label: string) => {
   const norm = normalizeText(label);
   if (norm.includes('tapete')) return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
   if (norm === 'limpeza') return 'bg-sky-500/20 text-sky-400 border-sky-500/30';
   if (norm.includes('impermeabiliz')) return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
   if (norm === 'lavagem') return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
   return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35';
 };

 const getServiceTypeTextClasses = (label: string) => {
   const norm = normalizeText(label);
   if (norm.includes('tapete')) return 'text-amber-400';
   if (norm === 'limpeza') return 'text-sky-400';
   if (norm.includes('impermeabiliz')) return 'text-purple-400';
   if (norm === 'lavagem') return 'text-cyan-300';
   return 'text-indigo-300';
 };

 const searchFilteredBudgets = budgets.filter(b => {
 const client = clients.find(c => String(c.id) === String(b.client_id));
 if (!client) return false; // Remove if client is deleted or doesn't exist
 const term = searchTerm.toLowerCase();
 const normTerm = normalizeText(searchTerm);
 
 // Clean up non-digits for a pure numeric phone search if a numeric search term is used
 const phoneClean = client.phone ? client.phone.replace(/\D/g, '') : '';
 const termClean = term.replace(/\D/g, '');
 
 const matchesPhone = client.phone?.toLowerCase().includes(term) || (termClean && phoneClean.includes(termClean));
 const serviceTypeLabels = getBudgetServiceTypes(b);
 const itemDescriptions = getBudgetItemDescriptions(b);
 const matchesServiceType = normTerm
   ? serviceTypeLabels.some(lbl => normalizeText(lbl).includes(normTerm))
   : true;
 const matchesItemDescription = normTerm
   ? itemDescriptions.some(desc => normalizeText(desc).includes(normTerm))
   : true;
 const statusInfo = getBudgetDisplayStatus(b);
 const rugStatusText = getBudgetRugStatusBadges(b).map(r => r.text).join(' ');
 const matchesStatus = normTerm
   ? normalizeText(`${statusInfo.label} ${statusInfo.dateSuffix} ${statusInfo.edited ? 'Editado' : ''} ${statusInfo.receiptSent ? 'Recibo Enviado/Criado' : ''} ${rugStatusText}`).includes(normTerm)
   : true;
 
 return client.name.toLowerCase().includes(term) ||
 b.type.toLowerCase().includes(term) ||
 matchesServiceType ||
 matchesItemDescription ||
 matchesStatus ||
 matchesPhone;
 });

 const statusCounts = searchFilteredBudgets.reduce(
   (acc, b) => {
     const k = getBudgetDisplayStatus(b).key;
     acc[k] = (acc[k] || 0) + 1;
     if (k !== 'finalizado') {
       acc.todos += 1;
     }
     return acc;
   },
   {
     todos: 0,
     orcamento_por_enviar: 0,
     orcamento_enviado: 0,
     ja_aprovado: 0,
     liberado_agendamento: 0,
     agendado: 0,
     finalizado: 0,
     cancelado: 0,
   } as Record<string, number>
 );

 const filteredBudgets = (() => {
   if (statusFilter === 'todos') {
     return searchFilteredBudgets.filter(b => getBudgetDisplayStatus(b).key !== 'finalizado');
   }
   if (statusFilter === 'finalizado') {
     const finalized = searchFilteredBudgets
       .filter(b => getBudgetDisplayStatus(b).key === 'finalizado')
       .filter(b => {
         if (!finalizadoStartDate && !finalizadoEndDate) return true;
         const rawDate = b.finished_at || b.payment_date || b.scheduled_at || b.created_at;
         if (!rawDate) return false;
         const d = new Date(rawDate);
         if (isNaN(d.getTime())) return false;
         const dateStr = format(d, 'yyyy-MM-dd');
         if (finalizadoStartDate && dateStr < finalizadoStartDate) return false;
         if (finalizadoEndDate && dateStr > finalizadoEndDate) return false;
         return true;
       })
       .sort((a, b) => {
         const da = new Date(a.finished_at || a.payment_date || a.scheduled_at || a.created_at || 0).getTime();
         const db = new Date(b.finished_at || b.payment_date || b.scheduled_at || b.created_at || 0).getTime();
         return db - da;
       });
     return finalized.slice(0, 10);
   }
   return searchFilteredBudgets.filter(b => getBudgetDisplayStatus(b).key === statusFilter);
 })();

 const filteredTotalValue = filteredBudgets.reduce((sum, b) => {
   if (statusFilter === 'todos' && (b.status === 'cancelado' || b.budget_stage === 'cancelado')) return sum;
   return sum + (Number(b.total_price) || 0);
 }, 0);

  const handleApprove = async () => {
    if (!selectedOrcamento) return;

    if (selectedItemsToApprove.length === 0) {
      setApprovalError('Selecione pelo menos um item para aprovar o orçamento.');
      return;
    }

    const group = getLinkedGroup(selectedOrcamento);
    if (group.length > 1) {
      for (const part of group) {
        if (!part.id) continue;
        const partApproved = (part.items || []).filter((i: ServiceItem) =>
          selectedItemsToApprove.includes(i.id || i.description)
        );
        const partRejected = (part.items || []).filter(
          (i: ServiceItem) => !selectedItemsToApprove.includes(i.id || i.description)
        );
        if (partApproved.length === 0) {
          await updateService(part.id, {
            status: 'cancelado',
            budget_stage: 'cancelado' as const,
            cancel_reason: 'Itens não aprovados pelo cliente',
          });
          continue;
        }
        let partNotes = part.internal_notes || '';
        if (partRejected.length > 0) {
          const rejDesc = partRejected.map((i: ServiceItem) => `- ${i.description}`).join('\n');
          partNotes += partNotes
            ? `\n\n[ITENS REJEITADOS NA APROVAÇÃO]\n${rejDesc}`
            : `[ITENS REJEITADOS NA APROVAÇÃO]\n${rejDesc}`;
        }
        const partExtraFees = part.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
        const partApprovedPrice = partApproved.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
        const partDiscount =
          part.discount_percent !== undefined && part.discount_percent > 0
            ? Number(((partApprovedPrice * part.discount_percent) / 100).toFixed(2))
            : Math.min(partApprovedPrice, part.discount || 0);
        const partTotal = Number((Math.max(0, partApprovedPrice - partDiscount) + partExtraFees).toFixed(2));
        const keepPartStage =
          part.status !== 'orcamento' ||
          part.budget_stage === 'liberado_agendamento' ||
          part.budget_stage === 'agendado' ||
          part.budget_stage === 'finalizado';

        await updateService(part.id, {
          items: partApproved,
          total_price: partTotal,
          discount: partDiscount,
          extra_fees: part.extra_fees || [],
          travel_fee: (part as any).travel_fee || 0,
          internal_notes: partNotes,
          originated_from_budget: true,
          budget_approved_at: new Date(),
          ...(keepPartStage ? {} : { budget_stage: 'ja_aprovado' as const }),
        });
      }
      setIsApproveModalOpen(false);
      refresh();
      return;
    }

    const approvedItems = selectedOrcamento.items.filter((i: ServiceItem) =>
      selectedItemsToApprove.includes(i.id || i.description)
    );
    const rejectedItems = selectedOrcamento.items.filter(
      (i: ServiceItem) => !selectedItemsToApprove.includes(i.id || i.description)
    );

    let baseInternalNotes = selectedOrcamento.internal_notes || '';
    if (rejectedItems.length > 0) {
      const rejectedDesc = rejectedItems.map((i: ServiceItem) => `- ${i.description}`).join('\n');
      baseInternalNotes += baseInternalNotes
        ? `\n\n[ITENS REJEITADOS NA APROVAÇÃO]\n${rejectedDesc}`
        : `[ITENS REJEITADOS NA APROVAÇÃO]\n${rejectedDesc}`;
    }

    const extraFeesTotal =
      selectedOrcamento.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
    const approvedItemsPrice = approvedItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
    const discount =
      selectedOrcamento.discount_percent !== undefined && selectedOrcamento.discount_percent > 0
        ? Number(((approvedItemsPrice * selectedOrcamento.discount_percent) / 100).toFixed(2))
        : Math.min(approvedItemsPrice, selectedOrcamento.discount || 0);
    const novoTotal = Number((Math.max(0, approvedItemsPrice - discount) + extraFeesTotal).toFixed(2));

    setApprovalError('');

    const keepAdvancedStage =
      selectedOrcamento.status !== 'orcamento' ||
      selectedOrcamento.budget_stage === 'liberado_agendamento' ||
      selectedOrcamento.budget_stage === 'agendado' ||
      selectedOrcamento.budget_stage === 'finalizado';

    await updateService(selectedOrcamento.id, {
      items: approvedItems,
      total_price: novoTotal,
      discount,
      extra_fees: selectedOrcamento.extra_fees || [],
      travel_fee: (selectedOrcamento as any).travel_fee || 0,
      internal_notes: baseInternalNotes,
      originated_from_budget: true,
      budget_approved_at: new Date(),
      ...(keepAdvancedStage ? {} : { budget_stage: 'ja_aprovado' as const }),
    });

    // Aprova automaticamente a parte vinculada que ainda estiver aguardando aprovação
    const linkedPartners = getLinkedGroup(selectedOrcamento).filter(
      p => p.id !== selectedOrcamento.id && p.status === 'orcamento' && (!p.budget_stage || p.budget_stage === 'orcamento_por_enviar' || p.budget_stage === 'orcamento_enviado')
    );
    for (const partner of linkedPartners) {
      if (partner.id) {
        await updateService(partner.id, {
          originated_from_budget: true,
          budget_approved_at: new Date(),
          budget_stage: 'ja_aprovado' as const,
        });
      }
    }

    const hasLinkedRugs = services.some(
      s => s.linked_upholstery_service_id === selectedOrcamento.id && s.status !== 'cancelado'
    );
    if (hasLinkedRugs) {
      toast('Este orçamento possui tapetes vinculados na Fila de Coletas/Kanban.', { icon: 'ℹ️' });
    }

    setIsApproveModalOpen(false);
    setSelectedOrcamento(null);
    setSelectedItemsToApprove([]);
    toast.success('Orçamento aprovado! Status alterado para Aguardando Liberação para Agendamento.');
    refresh();
  };

  const handleConfirmSchedule = async () => {
    if (!budgetToSchedule) return;

    setScheduleError('');

    // Alerta se orçamento estiver expirado
    if (
      budgetToSchedule.status === 'orcamento' &&
      budgetToSchedule.expires_at &&
      isAfter(new Date(), new Date(budgetToSchedule.expires_at))
    ) {
      if (!window.confirm('⚠️ ALERTA: Este orçamento está EXPIRADO. Deseja liberar para agendamento mesmo assim?')) {
        return;
      }
    }

    const getRugKey = (item: ServiceItem, idx: number) => String(item.id || `${item.description || item.type}-${idx}`);
    const isRawRug = (item: ServiceItem) => isTapeteItem({ ...item, on_site_wash: false });

    const onSiteItems: ServiceItem[] = [];
    const collectionRugItems: ServiceItem[] = [];

    const existingCodes = new Set<string>(
      services.flatMap(s => (s.items || []).map(it => it.rug_code).filter(Boolean) as string[])
    );
    const schedClient = clients.find(c => String(c.id) === String(budgetToSchedule.client_id));
    let rugSeq = 1;

    (budgetToSchedule.items || []).forEach((item: ServiceItem, idx: number) => {
      if (isRawRug(item)) {
        const key = getRugKey(item, idx);
        const choice = rugDispositions[key] || (item.on_site_wash ? 'local' : 'coleta');
        if (choice === 'local') {
          onSiteItems.push({ ...item, on_site_wash: true, rug_status: undefined, rug_code: undefined });
        } else {
          collectionRugItems.push({
            ...item,
            on_site_wash: false,
            rug_status: item.rug_status || 'coletado',
            rug_code: item.rug_code || generateRugCode(existingCodes, {
              clientName: schedClient?.name,
              orderNumber: budgetToSchedule.id,
              sequence: rugSeq++,
            }),
          });
        }
      } else {
        onSiteItems.push(item);
      }
    });

    const baseNotes = budgetToSchedule.internal_notes || '';

    if (onSiteItems.length > 0 && collectionRugItems.length > 0) {
      // Misto: itens no local ficam na Listagem de Agendamento (status 'orcamento', 'ja_aprovado')
      // e tapetes escolhidos para coleta vão para a Fila de Coletas (status 'aguardando_coleta')
      const rawUphSubtotal = onSiteItems.reduce((acc: number, item: any) => acc + (Number(item.price) || 0), 0);
      const rawRugSubtotal = collectionRugItems.reduce((acc: number, item: any) => acc + (Number(item.price) || 0), 0);
      const totalItemsSubtotal = rawUphSubtotal + rawRugSubtotal;
      const originalDiscount = Math.max(0, Number(budgetToSchedule.discount) || 0);
      const rugDiscount =
        totalItemsSubtotal > 0 && originalDiscount > 0
          ? Number(((originalDiscount * rawRugSubtotal) / totalItemsSubtotal).toFixed(2))
          : 0;
      const uphDiscount = Number(Math.max(0, originalDiscount - rugDiscount).toFixed(2));
      const feesTotal = (budgetToSchedule.extra_fees || []).reduce((acc, f) => acc + (Number((f as any).amount || f.value || 0)), 0);
      const rugTotalPrice = Number(Math.max(0, rawRugSubtotal - rugDiscount).toFixed(2));
      const uphTotalPrice = Number(Math.max(0, rawUphSubtotal - uphDiscount + feesTotal).toFixed(2));

      await updateService(budgetToSchedule.id, {
        items: onSiteItems,
        total_price: uphTotalPrice,
        discount: uphDiscount,
        status: 'orcamento',
        originated_from_budget: true,
        budget_stage: 'liberado_agendamento',
        internal_notes: baseNotes
          ? `${baseNotes}\n[Confirmado p/ Agenda. Tapetes enviados para Fila de Coletas]`
          : '[Confirmado p/ Agenda. Tapetes enviados para Fila de Coletas]',
      });

      const existingLinkedChild = services.find(
        s => s.linked_upholstery_service_id === budgetToSchedule.id && s.status !== 'cancelado'
      );

      if (existingLinkedChild?.id) {
        await updateService(existingLinkedChild.id, {
          items: collectionRugItems,
          total_price: rugTotalPrice,
          discount: rugDiscount,
          discount_percent: budgetToSchedule.discount_percent,
          budget_stage: 'liberado_agendamento',
        });
      } else {
        await addService({
          client_id: budgetToSchedule.client_id,
          type: 'lavagem',
          items: collectionRugItems,
          total_price: rugTotalPrice,
          discount: rugDiscount,
          discount_percent: budgetToSchedule.discount_percent,
          extra_fees: [],
          status: 'aguardando_coleta',
          scheduled_at: new Date(),
          originated_from_budget: true,
          budget_stage: 'liberado_agendamento',
          technician_notes: budgetToSchedule.technician_notes,
          internal_notes: '[Originado do orçamento misto. Tapetes liberados para Fila de Coletas]',
          linked_upholstery_service_id: budgetToSchedule.id,
        });
      }

      toast.success('Confirmado! Itens no local liberados na Listagem de Agendamento e tapetes enviados para a Fila de Coletas.');
    } else if (collectionRugItems.length > 0 && onSiteItems.length === 0) {
      // Somente tapetes para coleta
      await updateService(budgetToSchedule.id, {
        items: collectionRugItems,
        status: 'aguardando_coleta',
        originated_from_budget: true,
        budget_stage: 'liberado_agendamento',
        internal_notes: baseNotes
          ? `${baseNotes}\n[Tapetes confirmados para Fila de Coletas]`
          : '[Tapetes confirmados para Fila de Coletas]',
      });
      toast.success('Confirmado! Tapetes enviados para a Fila de Coletas da Agenda.');
    } else {
      // Somente itens no local (estofados e/ou tapetes lavados no local)
      await updateService(budgetToSchedule.id, {
        items: onSiteItems,
        status: 'orcamento',
        originated_from_budget: true,
        budget_stage: 'liberado_agendamento',
        internal_notes: baseNotes
          ? `${baseNotes}\n[Itens confirmados para Listagem de Agendamento na Agenda]`
          : '[Itens confirmados para Listagem de Agendamento na Agenda]',
      });
      toast.success('Confirmado! Itens liberados na Listagem de Agendamento da Agenda.');
    }

    setBudgetToSchedule(null);
    setCollectRugsTogether(false);
    setRugDispositions({});
    refresh();
  };

  const handleConfirmFinish = async () => {
    if (!budgetToFinish) return;

    const allItems = budgetToFinish.items || [];
    const executedItems = allItems.filter((it, idx) =>
      selectedItemsToFinish.includes(getFinishItemKey(it, idx))
    );
    const notExecutedItems = allItems.filter(
      (it, idx) => !selectedItemsToFinish.includes(getFinishItemKey(it, idx))
    );
    const allItemsUnchecked = allItems.length > 0 && executedItems.length === 0;

    if (!allItemsUnchecked && !finishPaymentMethod) {
      setFinishError('Selecione a forma de pagamento.');
      return;
    }

    const trimmedObs = finishObservations.trim();
    if ((notExecutedItems.length > 0 || allItemsUnchecked) && !trimmedObs) {
      setFinishError(
        allItemsUnchecked
          ? 'Informe no campo Observações o motivo da não execução para confirmar o cancelamento.'
          : 'Informe no campo Observações o motivo da não execução do(s) item(ns) desmarcado(s).'
      );
      return;
    }

    const finishNow = new Date();

    if (allItemsUnchecked) {
      const skippedList = notExecutedItems
        .map(it => `- ${it.description || it.type} (R$ ${formatCurrency(it.price)})`)
        .join('\n');
      const block = `[SERVIÇO CANCELADO NA FINALIZAÇÃO — NENHUM ITEM EXECUTADO]\n${skippedList}\nMotivo: ${trimmedObs}`;
      const nextInternalNotes = budgetToFinish.internal_notes
        ? `${budgetToFinish.internal_notes}\n\n${block}`
        : block;
      const previousNotExecuted = Array.isArray(budgetToFinish.not_executed_items)
        ? budgetToFinish.not_executed_items
        : [];
      const mergedNotExecuted = [
        ...previousNotExecuted,
        ...notExecutedItems.map(it => ({
          id: it.id,
          description: it.description || it.type || 'Item',
          service_type: it.service_type,
          price: Number(it.price) || 0,
        })),
      ];

      setFinishError('');
      await updateService(budgetToFinish.id, {
        status: 'cancelado',
        budget_stage: 'cancelado',
        originated_from_budget: true,
        cancel_reason: trimmedObs,
        finish_observations: trimmedObs,
        internal_notes: nextInternalNotes,
        not_executed_items: mergedNotExecuted.length > 0 ? mergedNotExecuted : undefined,
        payment_method: undefined,
        payment_installments: undefined,
        payment_date: undefined,
        finished_at: finishNow,
      });

      const linkedToCancel = services.filter(
        s => s.linked_upholstery_service_id === budgetToFinish.id && s.status !== 'cancelado'
      );
      for (const child of linkedToCancel) {
        if (child.id) {
          await updateService(child.id, {
            status: 'cancelado',
            budget_stage: 'cancelado',
            cancel_reason: trimmedObs,
            finished_at: finishNow,
          });
        }
      }

      setBudgetToFinish(null);
      setSelectedItemsToFinish([]);
      setFinishObservations('');
      setFinishError('');
      toast.success('Serviço salvo com status Cancelado.');
      refresh();
      return;
    }

    const executedSubtotal = executedItems.reduce((sum, it) => sum + (Number(it.price) || 0), 0);
    const extraFeesTotal =
      budgetToFinish.extra_fees?.reduce((acc: number, f: any) => acc + Number((f as any).amount || (f as any).value || 0), 0) || 0;
    const effectiveDiscount =
      budgetToFinish.discount_percent !== undefined && budgetToFinish.discount_percent > 0
        ? Number(((executedSubtotal * budgetToFinish.discount_percent) / 100).toFixed(2))
        : Math.min(executedSubtotal, Number(budgetToFinish.discount || 0));
    const finalTotal = Number((Math.max(0, executedSubtotal - effectiveDiscount) + extraFeesTotal).toFixed(2));

    let nextInternalNotes = budgetToFinish.internal_notes || '';
    if (notExecutedItems.length > 0) {
      const skippedList = notExecutedItems
        .map(it => `- ${it.description || it.type} (R$ ${formatCurrency(it.price)})`)
        .join('\n');
      const block = `[ITENS NÃO EXECUTADOS NA FINALIZAÇÃO]\n${skippedList}\nMotivo: ${trimmedObs}`;
      nextInternalNotes = nextInternalNotes ? `${nextInternalNotes}\n\n${block}` : block;
    } else if (trimmedObs) {
      const block = `[OBSERVAÇÕES NA FINALIZAÇÃO]\n${trimmedObs}`;
      nextInternalNotes = nextInternalNotes ? `${nextInternalNotes}\n\n${block}` : block;
    }

    const previousNotExecuted = Array.isArray(budgetToFinish.not_executed_items)
      ? budgetToFinish.not_executed_items
      : [];
    const mergedNotExecuted = [
      ...previousNotExecuted,
      ...notExecutedItems.map(it => ({
        id: it.id,
        description: it.description || it.type || 'Item',
        service_type: it.service_type,
        price: Number(it.price) || 0,
      })),
    ];

    setFinishError('');

    const finalizedExecutedItems = executedItems.map(it =>
      isTapeteItem(it)
        ? {
            ...it,
            rug_status: 'entregue' as const,
            rug_delivered_at: it.rug_status === 'entregue' && it.rug_delivered_at ? it.rug_delivered_at : finishNow,
          }
        : it
    );

    await updateService(budgetToFinish.id, {
      items: finalizedExecutedItems,
      total_price: finalTotal,
      discount: effectiveDiscount,
      status: 'concluido',
      budget_stage: 'finalizado',
      originated_from_budget: true,
      ...(budgetToFinish.status === 'orcamento' ? { scheduled_at: finishNow } : {}),
      payment_method: budgetToFinish.prepaid ? (budgetToFinish.payment_method || finishPaymentMethod) : finishPaymentMethod,
      payment_installments: budgetToFinish.prepaid
        ? budgetToFinish.payment_installments
        : (finishPaymentMethod === 'CRÉDITO' ? finishInstallments : undefined),
      payment_date: budgetToFinish.prepaid && budgetToFinish.payment_date ? budgetToFinish.payment_date : finishNow,
      finished_at: finishNow,
      internal_notes: nextInternalNotes,
      not_executed_items: mergedNotExecuted.length > 0 ? mergedNotExecuted : undefined,
      finish_observations: trimmedObs || budgetToFinish.finish_observations || undefined,
    });

    const linkedUnpaidRugs = services.filter(
      s =>
        s.linked_upholstery_service_id === budgetToFinish.id &&
        s.status !== 'cancelado' &&
        s.status !== 'concluido' &&
        !s.prepaid
    );
    if (payLinkedRugsTogether && linkedUnpaidRugs.length > 0) {
      for (const child of linkedUnpaidRugs) {
        if (child.id) {
          await updateService(child.id, {
            prepaid: true,
            prepaid_at: finishNow,
            payment_method: finishPaymentMethod,
            payment_installments: finishPaymentMethod === 'CRÉDITO' ? finishInstallments : undefined,
            payment_date: finishNow,
          });
        }
      }
    }

    const hasLinkedRugsOnFinish = services.some(
      s => s.linked_upholstery_service_id === budgetToFinish.id && s.status !== 'cancelado' && s.status !== 'concluido'
    );
    setBudgetToFinish(null);
    setSelectedItemsToFinish([]);
    setFinishObservations('');
    setPayLinkedRugsTogether(false);
    setFinishError('');
    toast.success(
      payLinkedRugsTogether && linkedUnpaidRugs.length > 0
        ? 'Serviço finalizado e tapetes da lavanderia marcados como Pagos Antecipadamente!'
        : 'Orçamento finalizado com sucesso!'
    );
    if (hasLinkedRugsOnFinish && !payLinkedRugsTogether) {
      toast('Lembrete: os tapetes vinculados seguem em aberto no Kanban para pagamento na entrega.', { icon: 'ℹ️' });
    }
    refresh();
  };

 return (
 <motion.div
 variants={container}
 initial="hidden"
 animate="show"
 className="p-4 lg:p-8 space-y-10"
 >
 <div 
   className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-3.5 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-4 flex flex-col gap-3"
   style={{ top: `${headerHeight}px` }}
 >
  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
   <div className="flex items-center gap-3 shrink-0">
     <FileText size={24} className="text-blue-600 filter drop-shadow-[0_2px_4px_rgba(37,99,235,0.2)]" />
     <div>
       <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
         Orçamentos
       </h1>
       <p className="text-slate-700 dark:text-slate-300 font-medium text-xs mt-0.5 italic hidden lg:block">Gerencie orçamentos enviados e converta em agendamentos.</p>
     </div>
   </div>

   <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
     <div className="relative group w-full sm:w-64 lg:w-80">
       <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-900">
         <Search size={16} className="text-slate-700 dark:text-slate-300" />
       </div>
       <Input 
         placeholder="Buscar orçamento..." 
         className="pl-9 py-2.5 text-xs font-bold italic rounded-xl border-white/20 shadow-inner focus:ring-4 focus:ring-blue-900/5 transition-all w-full"
         value={searchTerm}
         onChange={(e) => setSearchTerm(e.target.value)}
       />
     </div>
     <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
       <Button onClick={() => {
         setInitialClientForNewOrcamento(null);
         setInitialItemTypeForNewOrcamento(undefined);
         setIsNewOrcamentoOpen(true);
       }} className="w-full sm:w-auto py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-md active:scale-95 transition-all text-white bg-blue-900 shrink-0">
         <Plus size={16} className="mr-1.5" />
         Novo Orçamento
       </Button>
       <Button onClick={() => {
         setInitialClientForNewOrcamento(null);
         setInitialItemTypeForNewOrcamento('tapete');
         setIsNewOrcamentoOpen(true);
       }} className="w-full sm:w-auto py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-lg active:scale-95 transition-all text-white bg-pink-600 hover:bg-pink-700 shadow-pink-500/20 shrink-0">
         <Package size={16} className="mr-1.5" />
         Orçamento de Tapetes
       </Button>
     </div>
   </div>
  </div>

  {/* Chips de filtro rápido por status + Total Filtrado fixos no cabeçalho */}
  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-white/10">
   <div className="flex flex-wrap items-center gap-1.5">
     {[
       { key: 'todos' as const, label: 'Todos', activeClass: 'bg-blue-600 text-white border-blue-400' },
       { key: 'orcamento_por_enviar' as const, label: 'Por Enviar', activeClass: 'bg-red-600/80 text-white border-red-400' },
       { key: 'orcamento_enviado' as const, label: 'Enviado', activeClass: 'bg-sky-600 text-white border-sky-400' },
       { key: 'ja_aprovado' as const, label: 'Aguardando Liberação', activeClass: 'bg-teal-600 text-white border-teal-400' },
       { key: 'liberado_agendamento' as const, label: 'Liberado', activeClass: 'bg-indigo-600 text-white border-indigo-400' },
       { key: 'agendado' as const, label: 'Agendado', activeClass: 'bg-violet-600 text-white border-violet-400' },
       { key: 'finalizado' as const, label: 'Finalizado', activeClass: 'bg-emerald-600 text-white border-emerald-400' },
       { key: 'cancelado' as const, label: 'Cancelado', activeClass: 'bg-red-700 text-white border-red-400' },
     ].map((chip) => {
       const isActive = statusFilter === chip.key;
       const count = statusCounts[chip.key] || 0;
       return (
         <button
           key={chip.key}
           type="button"
           onClick={() => setStatusFilter(chip.key)}
           className={cn(
             'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer',
             isActive
               ? chip.activeClass
               : 'bg-slate-800/70 text-slate-300 border-white/15 hover:bg-slate-700/80 hover:text-white'
           )}
         >
           <span>{chip.label}</span>
           <span className={cn(
             'px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums',
             isActive ? 'bg-black/25 text-white' : 'bg-slate-900/70 text-slate-300'
           )}>
             {count}
           </span>
         </button>
       );
     })}
   </div>
   <div className="flex flex-wrap items-center gap-2">
     {statusFilter === 'finalizado' && (
       <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800/80 border border-emerald-500/30 text-xs">
         <Calendar size={13} className="text-emerald-400" />
         <span className="text-[10px] font-bold uppercase text-slate-400">De</span>
         <input
           type="date"
           value={finalizadoStartDate}
           onChange={(e) => setFinalizadoStartDate(e.target.value)}
           className="bg-transparent text-slate-200 text-xs font-semibold focus:outline-none [color-scheme:dark]"
           title="Data inicial"
         />
         <span className="text-[10px] font-bold uppercase text-slate-400">Até</span>
         <input
           type="date"
           value={finalizadoEndDate}
           onChange={(e) => setFinalizadoEndDate(e.target.value)}
           className="bg-transparent text-slate-200 text-xs font-semibold focus:outline-none [color-scheme:dark]"
           title="Data final"
         />
         <button
           type="button"
           disabled={!finalizadoStartDate && !finalizadoEndDate}
           onClick={() => {
             setFinalizadoStartDate('');
             setFinalizadoEndDate('');
           }}
           className={cn(
             'px-2 py-0.5 rounded-lg text-[10px] font-black uppercase transition-colors ml-1',
             finalizadoStartDate || finalizadoEndDate
               ? 'bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
               : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
           )}
         >
           Limpar
         </button>
       </div>
     )}
     <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-sky-500/30 text-xs">
       <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Total Filtrado:</span>
       <span className="font-bold text-slate-200 tabular-nums">
         {filteredBudgets.length} {filteredBudgets.length === 1 ? 'orçamento' : 'orçamentos'}
       </span>
       <span className="text-slate-500">•</span>
       <span className="font-black text-sky-300 italic tabular-nums">
         R$ {formatCurrency(filteredTotalValue)}
       </span>
     </div>
   </div>
  </div>
 </div>

 <motion.div variants={item}>
 {/* Desktop View */}
 <div className="hidden md:block space-y-4 pb-24">
 {filteredBudgets.map((budget, bIdx) => {
 const gid = budget.linked_upholstery_service_id || budget.id;
 const prevGid = bIdx > 0 ? (filteredBudgets[bIdx - 1].linked_upholstery_service_id || filteredBudgets[bIdx - 1].id) : null;
 const nextGid = bIdx < filteredBudgets.length - 1 ? (filteredBudgets[bIdx + 1].linked_upholstery_service_id || filteredBudgets[bIdx + 1].id) : null;
 const hasPrevLink = Boolean(gid && prevGid === gid);
 const hasNextLink = Boolean(gid && nextGid === gid);
 const isLinkedVisual = hasPrevLink || hasNextLink;
 const client = clients.find(c => String(c.id) === String(budget.client_id));
 const displayBudget = buildDisplayBudget(budget);
 const serviceLabels = getBudgetServiceTypes(displayBudget);
 const itemDescriptions = getBudgetItemDescriptions(displayBudget);
 const itemValues = getBudgetItemValues(displayBudget);
 const statusInfo = getBudgetDisplayStatus(budget);
 const rugStatusBadges = getBudgetRugStatusBadges(budget);
 return (
 <div key={budget.id} className="relative">
 {isLinkedVisual && (
   <div
     aria-hidden="true"
     className={cn(
       "pointer-events-none absolute -left-3 w-3 border-l-[3px] border-red-500/85",
       hasPrevLink && hasNextLink
         ? "-top-4 -bottom-4"
         : hasNextLink
           ? "top-1/2 -bottom-2 border-t-[3px] rounded-tl-lg"
           : "-top-2 bottom-1/2 border-b-[3px] rounded-bl-lg"
     )}
   >
     {hasNextLink && (
       <span className="absolute -bottom-3 left-0 z-20 px-1.5 py-0.5 rounded bg-red-600 text-white text-[8px] font-black uppercase tracking-widest shadow-md whitespace-nowrap">
         VINCULADO
       </span>
     )}
   </div>
 )}
 <div className={cn(
   "relative bg-white dark:bg-slate-800/80 backdrop-blur-md rounded-2xl md:rounded-[2rem] border shadow-sm overflow-hidden",
   isLinkedVisual ? "border-red-500/35" : "border-white/20"
 )}>
 {(Boolean(budget.prepaid && !isFiadoPayment(budget.payment_method)) || (budget.status === 'concluido' && !isFiadoPayment(budget.payment_method))) && (
   <div
     aria-hidden="true"
     className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
   >
     <div className="-rotate-12 border-2 border-red-500/75 bg-red-600/20 text-red-400 px-8 py-1 rounded-xl font-black text-2xl tracking-[0.35em] uppercase shadow-[0_0_20px_rgba(239,68,68,0.2)] select-none">
       PAGO
     </div>
   </div>
 )}
 <table className="w-full text-left border-collapse table-fixed">
 <thead>
 <tr className="bg-slate-700/60 backdrop-blur-md border-b border-white/20">
 <th className="w-[15%] px-3 xl:px-4 py-3.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Cliente</th>
 <th className="w-[21%] px-3 xl:px-4 py-3.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Descrição do Tipo de Item</th>
 <th className="w-[23%] px-3 xl:px-4 py-3.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Serviço</th>
 <th className="w-[16%] px-3 xl:px-4 py-3.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic whitespace-nowrap">Valor do Item</th>
 <th className="w-[9%] px-3 xl:px-4 py-3.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Criado em</th>
 <th className="w-[16%] px-3 xl:px-4 py-3.5 text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic">Status</th>
 </tr>
 </thead>
 <tbody data-budget-group={budget.id} className="hover:bg-slate-700/40 transition-colors group">
 <tr data-budget-row={budget.id}>
 <td className="px-3 xl:px-4 pt-4 pb-3 align-top">
 <div className="flex items-center gap-2.5">
 <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 backdrop-blur-md flex items-center justify-center text-sky-300 font-black italic shrink-0">
 {client?.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div>
 <p className="font-black text-white italic">{client?.name || 'Cliente deletado'}</p>
 <p className="text-[10px] text-slate-700 dark:text-slate-300 font-bold uppercase">{formatPhone(client?.phone) || 'Não disponível'}</p>
 {budget.linked_upholstery_service_id ? (
   <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 border border-violet-400/35">
     🔗 Pedido #{budget.linked_upholstery_service_id} • Lavanderia
   </span>
 ) : (linkedByParentMap.get(budget.id!) || []).length > 0 ? (
   <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
     🔗 Pedido #{budget.id} • No Local
   </span>
 ) : null}
 </div>
 </div>
 </td>
 <td className="px-3 xl:px-4 pt-4 pb-3 align-top" data-budget-item-desc-cell={budget.id}>
 <div className="flex flex-col items-start gap-1">
 {itemDescriptions.map((desc, idx) => {
 const rawItem = displayBudget.items[idx];
 const isRug = rawItem ? isTapeteItem({ ...rawItem, on_site_wash: false }) : false;
 const displayDesc = isRug && !/^tapete\b/i.test(desc.trim()) ? `Tapete ${desc}` : desc;
 return (
 <div key={`${desc}-${idx}`} className="flex items-center gap-1.5 h-6 max-w-full">
 <span
 className="text-xs px-2.5 h-6 inline-flex items-center rounded-lg font-bold text-slate-100 bg-white/[0.06] border border-white/10 min-w-0 truncate"
 title={displayDesc}
 >
 {displayDesc}
 </span>
 {isRug && !rawItem?.on_site_wash && rawItem?.rug_code && (
 <span className="text-[10px] px-1.5 h-5 inline-flex items-center rounded font-mono font-black bg-violet-500/20 text-violet-200 border border-violet-400/40 whitespace-nowrap shrink-0">
 {rawItem.rug_code}
 </span>
 )}
 </div>
 );
 })}
 </div>
 </td>
 <td className="px-3 xl:px-4 pt-4 pb-3 align-top whitespace-nowrap" data-budget-service-cell={budget.id}>
 <div className="flex flex-col items-start gap-1">
 {serviceLabels.map((serviceLabel, idx) => {
 const rawItem = displayBudget.items[idx];
 const isRug = rawItem ? isTapeteItem({ ...rawItem, on_site_wash: false }) : false;
 return (
 <div key={`${serviceLabel}-${idx}`} className="flex items-center gap-1.5 flex-wrap xl:flex-nowrap min-h-6">
 <span
 className={cn(
 "text-[10px] px-2.5 h-6 inline-flex items-center rounded-full font-black uppercase tracking-widest italic border w-fit whitespace-nowrap",
 getServiceTypeBadgeClasses(serviceLabel)
 )}
 >
 {serviceLabel}
 </span>
 {isRug && (
 rawItem.on_site_wash ? (
 <span className="text-[9px] px-2 h-6 inline-flex items-center rounded-full font-black uppercase tracking-wide border whitespace-nowrap bg-emerald-500/15 text-emerald-300 border-emerald-500/35">
 Lavado no Local
 </span>
 ) : (
 <span className="text-[9px] px-2 h-6 inline-flex items-center rounded-full font-black uppercase tracking-wide border whitespace-nowrap bg-violet-500/15 text-violet-300 border-violet-500/35">
 Coletar (Lavanderia)
 </span>
 )
 )}
 </div>
 );
 })}
 </div>
 <p className="text-xs text-slate-700 dark:text-slate-300 mt-1.5 italic">
 {displayBudget.items.length} {displayBudget.items.length === 1 ? 'item incluso' : 'itens inclusos'}
 </p>
 </td>
 <td className="px-3 xl:px-4 pt-4 pb-3 align-top whitespace-nowrap" data-budget-item-value-cell={budget.id}>
 <div className="flex flex-col items-start gap-1">
 {itemValues.map((itemVal, idx) => {
 const rawItem = displayBudget.items[idx];
 const hasDimensions = Boolean(rawItem?.width && rawItem?.length && Number(rawItem.width) > 0 && Number(rawItem.length) > 0);
 const areaM2 = hasDimensions ? Number(rawItem.width) * Number(rawItem.length) : 0;
 const qty = Math.max(1, Number(rawItem?.quantity) || 1);
 const unitPrice = Number(rawItem?.unit_price) || (hasDimensions && areaM2 > 0 ? itemVal.originalPrice / areaM2 : itemVal.originalPrice / qty);
 return (
 <div
 key={`item-val-${budget.id}-${idx}`}
 data-testid={`budget-item-value-${budget.id}-${idx}`}
 className="h-6 inline-flex items-center gap-1.5 whitespace-nowrap"
 title={itemVal.hasDiscount ? `Valor original: R$ ${formatCurrency(itemVal.originalPrice)}` : undefined}
 >
 <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
 {hasDimensions
   ? `${areaM2.toFixed(2).replace('.', ',')}m² × R$ ${formatCurrency(unitPrice)} =`
   : `${qty}x R$ ${formatCurrency(unitPrice)} =`}
 </span>
 <span className="text-xs font-bold text-slate-100 tabular-nums">
 R$ {formatCurrency(itemVal.price)}
 </span>
 </div>
 );
 })}
 </div>
 </td>
 <td className="px-3 xl:px-4 pt-4 pb-3 align-top whitespace-nowrap">
 <p className="text-xs text-slate-700 dark:text-slate-300 font-bold">{format(new Date(budget.created_at), 'dd/MM/yyyy', { locale: ptBR })}</p>
 {(statusInfo.key === 'orcamento_por_enviar' || statusInfo.key === 'orcamento_enviado') && (
 <div className="mt-1" data-testid={`budget-countdown-${budget.id}`}>
 <BudgetCountdown createdAt={budget.created_at} expiresAt={budget.expires_at} />
 </div>
 )}
 </td>
 <td className="px-3 xl:px-4 pt-4 pb-3 align-top" data-testid={`budget-status-cell-${budget.id}`}>
 <div className="flex flex-col items-start gap-1.5">
 <div className="flex flex-col items-start gap-1">
 <span
 data-testid={`budget-status-badge-${budget.id}`}
 onClick={() => {
   if (statusInfo.key === 'agendado' && budget.scheduled_at) {
     const dt = new Date(budget.scheduled_at);
     if (!isNaN(dt.getTime())) {
       navigate(`/agenda?service=${budget.id}&view=day&date=${format(dt, 'yyyy-MM-dd')}`);
     }
   }
 }}
 title={statusInfo.key === 'agendado' ? 'Clique para abrir este agendamento na Agenda' : undefined}
 className={cn(
 "text-[10px] px-2.5 py-1 inline-flex items-center justify-center rounded-xl font-black uppercase tracking-wider border whitespace-normal text-center leading-tight max-w-[165px]",
 statusInfo.key === 'agendado' && "cursor-pointer hover:brightness-125 transition-all",
 statusInfo.badgeClass
 )}
 >
 {statusInfo.label}
 </span>
 {statusInfo.dateSuffix && (
 <span
 data-testid={`budget-status-date-${budget.id}`}
 className="text-[11px] font-bold text-slate-200 font-mono whitespace-nowrap"
 >
 {statusInfo.dateSuffix}
 </span>
 )}
 </div>
 {rugStatusBadges.length > 0 && (
 <div
 data-testid={`budget-rug-status-${budget.id}`}
 className="flex flex-col items-start gap-1 w-full min-w-0"
 >
 {rugStatusBadges.map((rugBadge) => (
 <span
 key={rugBadge.key}
 title={rugBadge.title}
 className={cn(
 "text-[10px] px-2 py-0.5 inline-flex items-center gap-1 rounded-full font-bold border whitespace-nowrap max-w-full overflow-hidden",
 rugBadge.badgeClass
 )}
 >
 <Package size={10} className="shrink-0" />
 <span className="truncate">{rugBadge.text}</span>
 </span>
 ))}
 </div>
 )}
 {statusInfo.edited && (
 <span
 data-testid={`budget-edited-status-${budget.id}`}
 className="text-[9px] px-2 py-0.5 inline-flex items-center gap-1 rounded-full font-semibold bg-slate-500/15 text-slate-300 border border-slate-400/30 whitespace-nowrap"
 >
 <Pencil size={9} /> Editado
 </span>
 )}
 {statusInfo.receiptSent && (
 <span
 data-testid={`budget-receipt-status-${budget.id}`}
 className="text-[10px] px-2.5 py-0.5 inline-flex items-center gap-1 rounded-full font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap"
 >
 <FileText size={10} /> Recibo Enviado/Criado
 </span>
 )}
 </div>
 </td>
 </tr>
 <tr data-budget-actions-row={budget.id}>
 <td colSpan={6} className="px-3 xl:px-4 pt-0 pb-4">
 <div
 data-testid={`budget-actions-${budget.id}`}
 className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/55 border border-white/10"
 >
 <div className="flex flex-wrap items-center gap-1.5">
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado'}
 data-testid={`budget-btn-editar-${budget.id}`}
 title={budget.status === 'concluido' ? 'Orçamento já finalizado (bloqueado para edição)' : 'Editar Orçamento'}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-600/50 hover:border-slate-500 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 onClick={() => {
 if (budget.status === 'concluido' || budget.status === 'cancelado') return;
 setBudgetToEdit(getEditableBudget(budget));
 }}
 >
 <Pencil size={12} className="text-slate-400" /> Editar
 </button>
 <button
 type="button"
 disabled={budget.status === 'cancelado'}
 data-testid={`send-budget-btn-${budget.id}`}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-sky-950/90 text-slate-200 hover:text-sky-200 border border-slate-600/50 hover:border-sky-500/50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={budget.status === 'cancelado' ? 'Orçamento cancelado' : 'Pré-visualizar e Enviar Orçamento'}
 onClick={() => {
 if (budget.status === 'cancelado') return;
 const linkedGroup = getLinkedGroup(budget);
 if (linkedGroup.length > 1) {
   setSendChoiceTarget({
     clicked: displayBudget,
     unified: buildUnifiedBudget(budget),
     groupCount: linkedGroup.length,
   });
 } else {
   handleOpenBudgetPreview(displayBudget);
 }
 }}
 >
 <Send size={12} className="text-sky-400" /> Enviar Orçamento
 </button>
 <button
 type="button"
 disabled={statusInfo.key !== 'orcamento_enviado'}
 data-testid={`budget-btn-aprovar-${budget.id}`}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-teal-950/90 text-slate-200 hover:text-teal-200 border border-slate-600/50 hover:border-teal-500/50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={statusInfo.key === 'orcamento_enviado' ? 'Aprovar Orçamento' : 'Disponível após Enviar Orçamento'}
 onClick={() => {
 if (statusInfo.key !== 'orcamento_enviado') return;
 const unifiedForApproval = getLinkedGroup(budget).length > 1 ? buildUnifiedBudget(budget) : budget;
 setSelectedOrcamento(unifiedForApproval);
 setSelectedItemsToApprove(unifiedForApproval.items.map((i: ServiceItem) => i.id || i.description));
 setApprovalError('');
 setIsApproveModalOpen(true);
 }}
 >
 <CheckCircle2 size={12} className="text-teal-400" /> Aprovar
 </button>
 <button
 type="button"
 data-testid={`budget-btn-agendar-${budget.id}`}
 disabled={statusInfo.key !== 'ja_aprovado'}
 aria-disabled={statusInfo.key !== 'ja_aprovado'}
 className={cn(
 "inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide border transition-all",
 statusInfo.key === 'ja_aprovado'
 ? "bg-slate-800/90 hover:bg-indigo-950/90 text-slate-200 hover:text-indigo-200 border-slate-600/50 hover:border-indigo-400/50 active:scale-[0.98] cursor-pointer"
 : "bg-slate-800/40 text-slate-500 border-slate-700/50 opacity-55 cursor-not-allowed"
 )}
 title={
 statusInfo.key === 'ja_aprovado'
 ? "Liberar itens para a Agenda / Fila de Coletas"
 : statusInfo.key === 'liberado_agendamento'
 ? "Já liberado para agendamento na Agenda"
 : statusInfo.key === 'agendado'
 ? "Serviço já agendado"
 : statusInfo.key === 'finalizado'
 ? "Serviço já finalizado"
 : "Disponível somente quando o orçamento estiver Aguardando Liberação"
 }
 onClick={() => handleOpenScheduleModal(budget)}
 >
 <Calendar size={12} className={statusInfo.key === 'ja_aprovado' ? "text-indigo-400" : "text-slate-500"} /> Liberar para Agendamento
 </button>
 <button
 type="button"
 disabled={statusInfo.key !== 'liberado_agendamento' && statusInfo.key !== 'agendado'}
 data-testid={`budget-btn-finalizar-${budget.id}`}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-emerald-950/90 text-slate-200 hover:text-emerald-200 border border-slate-600/50 hover:border-emerald-500/50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={
 budget.status === 'concluido'
 ? 'Serviço já finalizado'
 : statusInfo.key !== 'liberado_agendamento' && statusInfo.key !== 'agendado'
 ? 'Libere para agendamento antes de finalizar'
 : 'Finalizar Serviço'
 }
 onClick={() => {
 if (statusInfo.key !== 'liberado_agendamento' && statusInfo.key !== 'agendado') return;
 handleOpenFinishModal(budget);
 }}
 >
 <Flag size={12} className="text-emerald-400" /> Finalizar
 </button>
 <button
 type="button"
 disabled={budget.status === 'cancelado'}
 data-testid={`budget-btn-recibo-${budget.id}`}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-600/50 hover:border-slate-400/60 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={budget.status === 'cancelado' ? 'Orçamento cancelado' : 'Visualizar, Imprimir ou Enviar Recibo'}
 onClick={() => {
 if (budget.status === 'cancelado') return;
 const linkedForReceipt = services.filter(
   s => s.linked_upholstery_service_id === budget.id && s.status !== 'cancelado'
 );
 if (linkedForReceipt.length > 0) {
   setReciboChoiceTarget({ parent: budget, linked: linkedForReceipt, consolidated: buildUnifiedBudget(budget) });
 } else {
   handleOpenReceipt(displayBudget);
 }
 }}
 >
 <FileText size={12} className="text-slate-300" /> Recibo
 </button>
 <button
 type="button"
 data-testid={`budget-btn-duplicar-${budget.id}`}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-amber-950/90 text-slate-200 hover:text-amber-200 border border-slate-600/50 hover:border-amber-500/50 active:scale-[0.98] transition-all cursor-pointer"
 title="Duplicar orçamento para um novo serviço"
 onClick={() => setBudgetToDuplicateConfirm(displayBudget)}
 >
 <Copy size={12} className="text-amber-400" /> Duplicar
 </button>
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado'}
 data-testid={`budget-btn-cancelar-${budget.id}`}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold tracking-wide bg-slate-800/90 hover:bg-red-950/90 text-slate-200 hover:text-red-200 border border-slate-600/50 hover:border-red-500/50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={budget.status === 'concluido' ? 'Serviço já finalizado' : budget.status === 'cancelado' ? 'Já cancelado' : 'Cancelar orçamento (integral, parcial ou desmembrado)'}
 onClick={() => handleOpenCancelModal(budget)}
 >
 <XCircle size={12} className="text-red-400" /> Cancelar
 </button>
 </div>
 <div className="flex items-center gap-2.5 shrink-0">
 {itemValues.some(v => v.hasDiscount) && (
 <span
 data-testid={`budget-footer-discount-tag-${budget.id}`}
 className="text-[10px] px-2 py-1 rounded-lg font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap"
 >
 Já com desconto
 </span>
 )}
 <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/10 border border-sky-500/30">
 <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Total:</span>
 <span className="text-sm font-black text-sky-300 italic tabular-nums">R$ {formatCurrency(displayBudget.total_price)}</span>
 </div>
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado'}
 onClick={() => {
 if (budget.status === 'concluido' || budget.status === 'cancelado') return;
 setBudgetToDelete(budget);
 setDeleteReason('');
 }}
 className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-900/20 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
 title="Excluir Orçamento"
 >
 <XCircle size={17} />
 </button>
 </div>
 </div>
 {statusInfo.key === 'cancelado' && (budget.cancel_reason || budget.finish_observations) && (
 <div className="mt-2 px-3 py-2 rounded-xl bg-red-950/40 border border-red-500/35 text-xs text-red-200 flex items-start gap-2">
 <AlertTriangle size={14} className="text-red-400 shrink-0 mt-0.5" />
 <div>
 <span className="font-black uppercase tracking-wider text-[10px] text-red-300 mr-1.5">Motivo do Cancelamento:</span>
 <span className="text-red-100">{budget.cancel_reason || budget.finish_observations}</span>
 </div>
 </div>
 )}
 </td>
 </tr>
 </tbody>
 </table>
 </div>
 </div>
 );
 })}
 {filteredBudgets.length === 0 && (
 <div className="bg-white dark:bg-slate-800/80 backdrop-blur-md rounded-2xl md:rounded-[2rem] border border-white/20 shadow-sm px-6 py-20 text-center">
 <div className="flex flex-col items-center justify-center text-slate-700 dark:text-slate-300">
 <FileText size={48} className="mb-4 opacity-20" />
 <p className="font-bold italic">Nenhum orçamento encontrado.</p>
 <Button variant="ghost" className="mt-4" onClick={() => setIsNewOrcamentoOpen(true)}>Criar primeiro orçamento</Button>
 </div>
 </div>
 )}
 </div>

 {/* Mobile Cards View */}
 <div className="block md:hidden space-y-4 p-4 min-h-[150px]">
 {filteredBudgets.length > 0 ? (
 filteredBudgets.map((budget) => {
 const client = clients.find(c => String(c.id) === String(budget.client_id));
 const statusInfo = getBudgetDisplayStatus(budget);
 const displayBudget = buildDisplayBudget(budget);
 const rugStatusBadges = getBudgetRugStatusBadges(budget);
 return (
 <div key={budget.id} className="p-4 rounded-xl border border-slate-150 bg-white dark:bg-slate-800/80 backdrop-blur-md shadow-sm space-y-3">
 <div className="flex justify-between items-start gap-2">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 rounded-xl bg-blue-900/30 backdrop-blur-md flex items-center justify-center text-blue-900 font-bold italic shrink-0">
 {client?.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div>
 <div className="font-black text-white italic uppercase tracking-tight text-xs">
 {client?.name || 'Cliente deletado'}
 </div>
 <div className="text-[10px] text-slate-700 dark:text-slate-300 font-mono tracking-wider mt-0.5">
 {formatPhone(client?.phone) || 'Não disponível'}
 </div>
 </div>
 </div>
 <div className="flex flex-col items-end gap-1">
 <div className="flex flex-wrap items-center justify-end gap-1">
 <span
 className={cn(
 "text-[9px] px-2 py-0.5 inline-flex items-center rounded-full font-black uppercase tracking-wider border text-center leading-tight max-w-[165px]",
 statusInfo.badgeClass
 )}
 >
 {statusInfo.label}
 </span>
 {statusInfo.dateSuffix && (
 <span className="text-[10px] font-bold text-slate-200 font-mono whitespace-nowrap">
 {statusInfo.dateSuffix}
 </span>
 )}
 </div>
 {rugStatusBadges.length > 0 && (
 <div className="flex flex-col items-end gap-1">
 {rugStatusBadges.map((rugBadge) => (
 <span
 key={`mobile-${rugBadge.key}`}
 title={rugBadge.title}
 className={cn(
 "text-[9px] px-2 py-0.5 inline-flex items-center gap-1 rounded-full font-bold border whitespace-nowrap max-w-[200px] truncate",
 rugBadge.badgeClass
 )}
 >
 <Package size={9} className="shrink-0" />
 <span className="truncate">{rugBadge.text}</span>
 </span>
 ))}
 </div>
 )}
 {statusInfo.edited && (
 <span className="text-[9px] px-2 py-0.5 inline-flex items-center gap-1 rounded-full font-semibold bg-slate-500/15 text-slate-300 border border-slate-400/30 whitespace-nowrap">
 <Pencil size={8} /> Editado
 </span>
 )}
 {statusInfo.receiptSent && (
 <span className="text-[9px] px-2 py-0.5 inline-flex items-center gap-1 rounded-full font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap">
 <FileText size={9} /> Recibo Enviado/Criado
 </span>
 )}
 </div>
 </div>

 <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-700/60 backdrop-blur-md p-2.5 rounded-lg border border-white/20 ">
 <div>
 <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Descrição do Tipo de Item</span>
 <div className="flex flex-col items-start gap-0.5 mt-0.5">
 {getBudgetItemDescriptions(displayBudget).map((desc, idx) => {
   const rawItem = displayBudget.items[idx];
   const isRug = rawItem ? isTapeteItem({ ...rawItem, on_site_wash: false }) : false;
   const displayDesc = isRug && !/^tapete\b/i.test(desc.trim()) ? `Tapete ${desc}` : desc;
   return (
     <div key={`${desc}-${idx}`} className="inline-flex items-center gap-1 flex-wrap max-w-full">
       <span
         className="font-bold text-slate-100 text-[10px] md:text-xs truncate max-w-full"
         title={displayDesc}
       >
         {displayDesc}
       </span>
       {isRug && !rawItem?.on_site_wash && rawItem?.rug_code && (
         <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-black bg-violet-500/20 text-violet-200 border border-violet-400/40 whitespace-nowrap">
           {rawItem.rug_code}
         </span>
       )}
     </div>
   );
 })}
 </div>
 </div>
 <div>
 <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Serviço</span>
 <div className="flex flex-col items-start gap-1 mt-0.5">
 {getBudgetServiceTypes(displayBudget).map((serviceLabel, idx) => {
   const rawItem = displayBudget.items[idx];
   const isRug = rawItem ? isTapeteItem({ ...rawItem, on_site_wash: false }) : false;
   return (
     <div key={`${serviceLabel}-${idx}`} className="inline-flex items-center gap-1 flex-wrap">
       <span className={cn("font-black uppercase italic text-[10px]", getServiceTypeTextClasses(serviceLabel))}>
         {serviceLabel}
       </span>
       {isRug && (
         rawItem.on_site_wash ? (
           <span className="text-[8px] px-1.5 py-0.5 rounded font-black uppercase border whitespace-nowrap bg-emerald-500/15 text-emerald-300 border-emerald-500/35">
             Lavado no Local
           </span>
         ) : (
           <span className="text-[8px] px-1.5 py-0.5 rounded font-black uppercase border whitespace-nowrap bg-violet-500/15 text-violet-300 border-violet-500/35">
             Coletar (Lavanderia)
           </span>
         )
       )}
     </div>
   );
 })}
 </div>
 <div className="text-[10px] text-slate-400 mt-1 italic">
 {displayBudget.items.length} {displayBudget.items.length === 1 ? 'item incluso' : 'itens inclusos'}
 </div>
 </div>
 <div className="col-span-2">
 <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Valor do Item</span>
 <div className="flex flex-col items-start gap-0.5 mt-0.5">
 {getBudgetItemValues(displayBudget).map((itemVal, idx) => {
   const rawItem = displayBudget.items[idx];
   const hasDimensions = Boolean(rawItem?.width && rawItem?.length && Number(rawItem.width) > 0 && Number(rawItem.length) > 0);
   const areaM2 = hasDimensions ? Number(rawItem.width) * Number(rawItem.length) : 0;
   const qty = Math.max(1, Number(rawItem?.quantity) || 1);
   const unitPrice = Number(rawItem?.unit_price) || (hasDimensions && areaM2 > 0 ? itemVal.originalPrice / areaM2 : itemVal.originalPrice / qty);
   return (
     <div key={`mobile-item-val-${budget.id}-${idx}`} className="inline-flex items-center gap-1.5 flex-wrap">
       <span className="text-[10px] text-slate-300 font-semibold tabular-nums">
         {hasDimensions
           ? `${areaM2.toFixed(2).replace('.', ',')}m² × R$ ${formatCurrency(unitPrice)} =`
           : `${qty}x R$ ${formatCurrency(unitPrice)} =`}
       </span>
       <span className="font-bold text-slate-100 text-[10px] md:text-xs tabular-nums">
         R$ {formatCurrency(itemVal.price)}
       </span>
       {itemVal.hasDiscount && (
         <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
           Já com desconto
         </span>
       )}
     </div>
   );
 })}
 </div>
 </div>
 <div>
 <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Total</span>
 <div className="font-black text-sky-300 italic text-xs mt-0.5 tabular-nums">
 R$ {formatCurrency(displayBudget.total_price)}
 </div>
 </div>
 <div>
 <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Criado em</span>
 <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
 {format(new Date(budget.created_at), 'dd/MM/yyyy', { locale: ptBR })}
 </div>
 </div>
 {(statusInfo.key === 'orcamento_por_enviar' || statusInfo.key === 'orcamento_enviado') && (
 <div>
 <span className="text-[8px] text-slate-700 dark:text-slate-300 uppercase font-black tracking-widest">Validade</span>
 <div className="mt-0.5">
 <BudgetCountdown createdAt={budget.created_at} expiresAt={budget.expires_at} />
 </div>
 </div>
 )}
 </div>

 <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2.5 border-t border-white/15">
 <div className="flex flex-wrap items-center gap-1.5">
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado'}
 className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-600/50 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 onClick={() => {
 if (budget.status === 'concluido' || budget.status === 'cancelado') return;
 setBudgetToEdit(getEditableBudget(budget));
 }}
 >
 <Pencil size={11} className="text-slate-400" /> Editar
 </button>
 <button
 type="button"
 disabled={budget.status === 'cancelado'}
 className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold bg-slate-800/90 hover:bg-sky-950/90 text-slate-200 hover:text-sky-200 border border-slate-600/50 hover:border-sky-500/50 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={budget.status === 'cancelado' ? 'Orçamento cancelado' : 'Pré-visualizar e Enviar Orçamento'}
 onClick={() => {
 if (budget.status === 'cancelado') return;
 const linkedGroup = getLinkedGroup(budget);
 if (linkedGroup.length > 1) {
   setSendChoiceTarget({
     clicked: displayBudget,
     unified: buildUnifiedBudget(budget),
     groupCount: linkedGroup.length,
   });
 } else {
   handleOpenBudgetPreview(displayBudget);
 }
 }}
 >
 <Send size={11} className="text-sky-400" /> Enviar Orçamento
 </button>
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado'}
 className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold bg-slate-800/90 hover:bg-teal-950/90 text-slate-200 hover:text-teal-200 border border-slate-600/50 hover:border-teal-500/50 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 onClick={() => {
 if (budget.status === 'concluido' || budget.status === 'cancelado') return;
 setSelectedOrcamento(budget);
 setSelectedItemsToApprove(budget.items.map((i: ServiceItem) => i.id || i.description));
 setApprovalError('');
 setIsApproveModalOpen(true);
 }}
 >
 <CheckCircle2 size={11} className="text-teal-400" /> Aprovar
 </button>
 <button
 type="button"
 disabled={statusInfo.key !== 'ja_aprovado'}
 aria-disabled={statusInfo.key !== 'ja_aprovado'}
 className={cn(
 "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold border transition-all",
 statusInfo.key === 'ja_aprovado'
 ? "bg-slate-800/90 hover:bg-indigo-950/90 text-slate-200 hover:text-indigo-200 border-slate-600/50 hover:border-indigo-400/50 cursor-pointer"
 : "bg-slate-800/40 text-slate-500 border-slate-700/50 opacity-55 cursor-not-allowed"
 )}
 onClick={() => handleOpenScheduleModal(budget)}
 >
 <Calendar size={11} className={statusInfo.key === 'ja_aprovado' ? "text-indigo-400" : "text-slate-500"} /> Liberar para Agendamento
 </button>
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado' || statusInfo.key === 'orcamento_por_enviar' || statusInfo.key === 'orcamento_enviado'}
 className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold bg-slate-800/90 hover:bg-emerald-950/90 text-slate-200 hover:text-emerald-200 border border-slate-600/50 hover:border-emerald-500/50 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 onClick={() => {
 if (budget.status === 'concluido' || statusInfo.key === 'orcamento_por_enviar' || statusInfo.key === 'orcamento_enviado') return;
 handleOpenFinishModal(budget);
 }}
 >
 <Flag size={11} className="text-emerald-400" /> Finalizar
 </button>
 <button
 type="button"
 disabled={budget.status === 'cancelado'}
 className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-600/50 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title={budget.status === 'cancelado' ? 'Orçamento cancelado' : 'Visualizar, Imprimir ou Enviar Recibo'}
 onClick={() => {
 if (budget.status === 'cancelado') return;
 const linkedForReceipt = services.filter(
   s => s.linked_upholstery_service_id === budget.id && s.status !== 'cancelado'
 );
 if (linkedForReceipt.length > 0) {
   setReciboChoiceTarget({ parent: budget, linked: linkedForReceipt, consolidated: buildUnifiedBudget(budget) });
 } else {
   handleOpenReceipt(displayBudget);
 }
 }}
 >
 <FileText size={11} className="text-slate-300" /> Recibo
 </button>
 <button
 type="button"
 className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[10px] font-semibold bg-slate-800/90 hover:bg-amber-950/90 text-slate-200 hover:text-amber-200 border border-slate-600/50 hover:border-amber-500/50 transition-all cursor-pointer"
 title="Duplicar orçamento para um novo serviço"
 onClick={() => setBudgetToDuplicateConfirm(displayBudget)}
 >
 <Copy size={11} className="text-amber-400" /> Duplicar
 </button>
 </div>
 <button
 type="button"
 disabled={budget.status === 'concluido' || budget.status === 'cancelado'}
 onClick={() => {
 if (budget.status === 'concluido' || budget.status === 'cancelado') return;
 setBudgetToDelete(budget);
 setDeleteReason('');
 }}
 className="p-1.5 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-900/20 backdrop-blur-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
 title="Excluir Orçamento"
 >
 <XCircle size={17} />
 </button>
 </div>
 {statusInfo.key === 'cancelado' && (budget.cancel_reason || budget.finish_observations) && (
 <div className="mt-2 px-3 py-2 rounded-xl bg-red-950/40 border border-red-500/35 text-[11px] text-red-200 flex items-start gap-2">
 <AlertTriangle size={13} className="text-red-400 shrink-0 mt-0.5" />
 <div>
 <span className="font-black uppercase tracking-wider text-[9px] text-red-300 mr-1.5">Motivo do Cancelamento:</span>
 <span className="text-red-100">{budget.cancel_reason || budget.finish_observations}</span>
 </div>
 </div>
 )}
 </div>
 );
 })
 ) : (
 <div className="flex flex-col items-center justify-center text-slate-700 dark:text-slate-300 py-12">
 <FileText size={36} className="mb-2 opacity-20" />
 <p className="font-bold italic text-xs">Nenhum orçamento encontrado.</p>
 <Button variant="ghost" className="mt-3 text-[10px]" onClick={() => setIsNewOrcamentoOpen(true)}>Criar primeiro orçamento</Button>
 </div>
 )}
 </div>
 </motion.div>

 {/* New Budget Modal */}
 <Modal 
 isOpen={isNewOrcamentoOpen} 
 onClose={() => handleCloseNewOrcamento(false)} 
 title={initialItemTypeForNewOrcamento === 'tapete' ? 'Novo Orçamento de Lavagem de Tapetes' : 'Novo Orçamento de Limpeza de Estofados'}
 size="2xl"
 >
 <NovoOrcamento 
 onSuccess={() => handleCloseNewOrcamento(true)}
 onCancel={() => handleCloseNewOrcamento(false)}
 onlyOrcamento={true}
 initialClient={initialClientForNewOrcamento}
 initialItemType={initialItemTypeForNewOrcamento}
 />
 </Modal>

 {/* Edit Budget Modal */}
 <Modal 
 isOpen={!!budgetToEdit} 
 onClose={() => handleCloseEditOrcamento(false)} 
 title={budgetToEdit?.status === 'orcamento' 
 ? `Editar Orçamento de ${budgetToEdit.type === 'lavagem' && budgetToEdit.items?.length > 0 && budgetToEdit.items.every((i: ServiceItem) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}` 
 : `Editar Serviço de ${budgetToEdit?.type === 'lavagem' && budgetToEdit?.items?.length > 0 && budgetToEdit?.items.every((i: ServiceItem) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}`
 }
 size="2xl"
 >
 {budgetToEdit && (
 <NovoOrcamento 
 onSuccess={() => handleCloseEditOrcamento(true)}
 onCancel={() => handleCloseEditOrcamento(false)}
 onlyOrcamento={budgetToEdit.status === 'orcamento'}
 initialService={budgetToEdit}
 />
 )}
 </Modal>

 {/* Duplicate Budget Confirmation Modal */}
 <Modal
   isOpen={!!budgetToDuplicateConfirm}
   onClose={() => setBudgetToDuplicateConfirm(null)}
   title="Duplicar Orçamento?"
   size="sm"
 >
   {budgetToDuplicateConfirm && (() => {
     const dupClient = clients.find(c => String(c.id) === String(budgetToDuplicateConfirm.client_id));
     return (
       <div className="space-y-4">
         <p className="text-sm text-slate-200 leading-relaxed">
           Deseja criar um <strong className="text-white">novo orçamento</strong> com os mesmos itens de{' '}
           <strong className="text-amber-300">{dupClient?.name || 'este cliente'}</strong>?
         </p>
         <div className="p-3 rounded-xl bg-slate-800/80 border border-white/10 text-xs text-slate-300 space-y-1">
           <p className="font-bold text-slate-100">
             {budgetToDuplicateConfirm.items.length}{' '}
             {budgetToDuplicateConfirm.items.length === 1 ? 'item incluso' : 'itens inclusos'} — Total:{' '}
             <span className="text-sky-300 font-black">R$ {formatCurrency(budgetToDuplicateConfirm.total_price)}</span>
           </p>
           <p className="text-[11px] text-slate-400">
             O orçamento original permanecerá intacto. Você poderá revisar ou ajustar valores antes de salvar.
           </p>
         </div>
         <div className="flex gap-2 pt-2">
           <Button
             variant="ghost"
             className="flex-1"
             onClick={() => setBudgetToDuplicateConfirm(null)}
           >
             Cancelar
           </Button>
           <Button
             variant="primary"
             className="flex-1 bg-amber-600 hover:bg-amber-700 text-white"
             onClick={() => {
               const target = budgetToDuplicateConfirm;
               setBudgetToDuplicateConfirm(null);
               setBudgetToDuplicate(target);
             }}
           >
             <Copy size={14} className="mr-1.5" />
             Confirmar Duplicação
           </Button>
         </div>
       </div>
     );
   })()}
 </Modal>

 {/* Duplicate Budget Modal (NovoOrcamento with duplicateAsNew) */}
 <Modal
   isOpen={!!budgetToDuplicate}
   onClose={() => setBudgetToDuplicate(null)}
   title="Novo Orçamento (Duplicado)"
   size="2xl"
 >
   {budgetToDuplicate && (
     <NovoOrcamento
       onSuccess={() => {
         setBudgetToDuplicate(null);
         refresh();
       }}
       onCancel={() => setBudgetToDuplicate(null)}
       onlyOrcamento={true}
       initialService={budgetToDuplicate}
       duplicateAsNew={true}
     />
   )}
 </Modal>

 {/* Approval Modal (Somente Aprovar -> Já Aprovado) */}
 <Modal
   isOpen={isApproveModalOpen}
   onClose={() => {
     setIsApproveModalOpen(false);
     setSelectedItemsToApprove([]);
   }}
   title="Aprovar Orçamento"
 >
   {selectedOrcamento && (() => {
    const approvedItems = selectedOrcamento.items.filter((i: ServiceItem) => selectedItemsToApprove.includes(i.id || i.description));
      const approvedItemsPrice = approvedItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
      const extraFeesTotal = selectedOrcamento.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
      const effectiveDiscount = selectedOrcamento.discount_percent !== undefined && selectedOrcamento.discount_percent > 0
        ? Number(((approvedItemsPrice * selectedOrcamento.discount_percent) / 100).toFixed(2))
        : Math.min(approvedItemsPrice, selectedOrcamento.discount || 0);
      const novoTotal = Number((Math.max(0, approvedItemsPrice - effectiveDiscount) + extraFeesTotal).toFixed(2));

      return (
        <div className="space-y-6">
          <div className="bg-teal-900/25 backdrop-blur-md p-4 rounded-xl border border-teal-500/30">
            <p className="text-slate-200 italic font-medium text-sm">
              Confirmar aprovação do orçamento para <span className="font-black text-white">{clients.find(c => String(c.id) === String(selectedOrcamento?.client_id))?.name}</span>. O status mudará para <span className="font-black text-teal-300">Aguardando Liberação para Agendamento</span>.
            </p>
          </div>
          
          <div className="space-y-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Selecione os itens aprovados pelo cliente:</p>
            <div className="space-y-2 bg-slate-700/60 backdrop-blur-md border border-white/20 p-3 rounded-xl max-h-52 overflow-y-auto custom-scrollbar">
              {selectedOrcamento.items.map((item: any, idx: number) => {
                const itemId = item.id || item.description;
                const isChecked = selectedItemsToApprove.includes(itemId);
                return (
                  <label key={idx} className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${isChecked ? 'bg-teal-900/25 border border-teal-500/30' : 'bg-transparent hover:bg-slate-700/60'}`}>
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-white/20 bg-slate-700/60 text-teal-500 focus:ring-teal-500"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedItemsToApprove(prev => [...prev, itemId]);
                          } else {
                            setSelectedItemsToApprove(prev => prev.filter(id => id !== itemId));
                          }
                        }}
                      />
                      <span className={`text-xs font-bold ${isChecked ? 'text-white' : 'text-slate-300'}`}>{item.description}</span>
                    </div>
                    <span className={`text-xs font-black italic ${isChecked ? 'text-teal-300' : 'text-slate-300'}`}>{formatCurrency(item.price || 0)}</span>
                  </label>
                );
              })}
            </div>
            
            <div className="flex justify-between items-center bg-blue-900/20 p-3 rounded-lg border border-blue-500/30">
              <span className="text-xs font-black uppercase tracking-widest text-slate-300">Total Aprovado:</span>
              <span className="text-lg font-black text-teal-300">{formatCurrency(novoTotal)}</span>
            </div>
          </div>

         {approvalError && (
           <p className="text-xs text-red-400 font-bold bg-red-900/20 backdrop-blur-md p-3 rounded-xl border border-red-500/30">
             {approvalError}
           </p>
         )}

         <div className="flex gap-3 pt-2">
           <Button variant="ghost" className="flex-1" onClick={() => { setIsApproveModalOpen(false); }}>Cancelar</Button>
           <Button variant="primary" data-testid="confirm-approve-budget-btn" className="flex-1 bg-teal-600 hover:bg-teal-500" onClick={handleApprove}>Confirmar Aprovação</Button>
         </div>
       </div>
     );
   })()}
 </Modal>

 {/* Schedule Modal (Agendar -> Confirma liberação para Agenda / Fila de Coletas sem marcar horário) */}
 <Modal
   isOpen={!!budgetToSchedule}
   onClose={() => {
     setBudgetToSchedule(null);
     setCollectRugsTogether(false);
     setRugDispositions({});
     setScheduleError('');
   }}
   title="Liberar para Agendamento"
 >
   {budgetToSchedule && (() => {
     const getRugKey = (item: ServiceItem, idx: number) => String(item.id || `${item.description || item.type}-${idx}`);
     const isRawRug = (item: ServiceItem) => isTapeteItem({ ...item, on_site_wash: false });
     const allItems = budgetToSchedule.items || [];
     const nonRugItems = allItems.filter((i: ServiceItem) => !isRawRug(i));
     const rugItemsWithIdx = allItems
       .map((item: ServiceItem, idx: number) => ({ item, idx, key: getRugKey(item, idx) }))
       .filter(({ item }) => isRawRug(item));

     return (
       <div className="space-y-5">
         <div className="bg-violet-900/25 backdrop-blur-md p-4 rounded-xl border border-violet-500/30 space-y-1">
           <p className="text-white font-bold text-sm">
             Confirmar liberação de <span className="text-sky-300">{clients.find(c => String(c.id) === String(budgetToSchedule.client_id))?.name}</span> (R$ {formatCurrency(budgetToSchedule.total_price)})
           </p>
           <p className="text-slate-300 text-xs">
             Os itens confirmados ficarão prontos na listagem de agendamento da <strong className="text-white">Agenda</strong>. A definição de data, horário e técnico é feita exclusivamente na Agenda.
           </p>
         </div>

         {nonRugItems.length > 0 && (
           <div className="p-3.5 bg-slate-800/70 border border-white/15 rounded-xl space-y-2">
             <p className="text-[11px] font-black uppercase tracking-wider text-sky-300">
               Serviços no Local → Listagem de Agendamento ({nonRugItems.length})
             </p>
             <div className="space-y-1">
               {nonRugItems.map((it: ServiceItem, i: number) => (
                 <div key={i} className="flex items-center justify-between text-xs text-slate-200 bg-slate-900/50 px-3 py-1.5 rounded-lg">
                   <span className="font-semibold truncate">{it.description || it.type}</span>
                   <span className="font-mono text-sky-300 shrink-0 ml-2">R$ {formatCurrency(Number(it.price) || 0)}</span>
                 </div>
               ))}
             </div>
           </div>
         )}

         {rugItemsWithIdx.length > 0 && (
           <div className="p-3.5 bg-slate-800/70 border border-amber-500/30 rounded-xl space-y-3">
             <div>
               <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                 Tapetes ({rugItemsWithIdx.length}) — Escolha o destino de cada tapete:
               </p>
               <p className="text-[11px] text-slate-300 mt-0.5">
                 Confirme um a um se será <strong className="text-white">Lavado no Local</strong> ou enviado para a <strong className="text-white">Fila de Coletas</strong>.
               </p>
             </div>
             <div className="space-y-2">
               {rugItemsWithIdx.map(({ item, key }) => {
                 const choice = rugDispositions[key] || (item.on_site_wash ? 'local' : 'coleta');
                 return (
                   <div key={key} className="bg-slate-900/70 border border-white/15 rounded-xl p-3 space-y-2">
                     <div className="flex items-center justify-between gap-2">
                       <span className="text-xs font-bold text-white truncate">{item.description || item.type}</span>
                       <span className="text-xs font-mono font-bold text-sky-300 shrink-0">R$ {formatCurrency(Number(item.price) || 0)}</span>
                     </div>
                     <div className="grid grid-cols-2 gap-2">
                       <button
                         type="button"
                         onClick={() => setRugDispositions(prev => ({ ...prev, [key]: 'local' }))}
                         className={cn(
                           'px-3 py-2 rounded-lg text-xs font-black uppercase tracking-wider border transition-all cursor-pointer',
                           choice === 'local'
                             ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
                             : 'bg-slate-800/80 text-slate-300 border-white/15 hover:bg-slate-700'
                         )}
                       >
                         Lavado no Local
                       </button>
                       <button
                         type="button"
                         onClick={() => setRugDispositions(prev => ({ ...prev, [key]: 'coleta' }))}
                         className={cn(
                           'px-3 py-2 rounded-lg text-xs font-black uppercase tracking-wider border transition-all cursor-pointer',
                           choice === 'coleta'
                             ? 'bg-violet-600 text-white border-violet-400 shadow-md'
                             : 'bg-slate-800/80 text-slate-300 border-white/15 hover:bg-slate-700'
                         )}
                       >
                         Fila de Coletas
                       </button>
                     </div>
                   </div>
                 );
               })}
             </div>
           </div>
         )}

         {scheduleError && (
           <p className="text-xs text-red-400 font-bold bg-red-900/20 p-3 rounded-xl border border-red-500/30">
             {scheduleError}
           </p>
         )}

         <div className="flex gap-3 pt-2">
           <Button variant="ghost" className="flex-1" onClick={() => setBudgetToSchedule(null)}>Cancelar</Button>
           <Button variant="primary" data-testid="confirm-schedule-budget-btn" className="flex-1 bg-violet-600 hover:bg-violet-500" onClick={handleConfirmSchedule}>
             Confirmar Liberação
           </Button>
         </div>
       </div>
     );
   })()}
 </Modal>

 {/* Finish Modal (Finalizar -> Finalizado dd/MM/yyyy) */}
 <Modal
   isOpen={!!budgetToFinish}
   onClose={() => {
     setBudgetToFinish(null);
     setFinishError('');
   }}
   title="Finalizar Orçamento / Serviço"
   size="lg"
 >
   {budgetToFinish && (() => {
     const allItems = budgetToFinish.items || [];
     const executedItems = allItems.filter((it, idx) =>
       selectedItemsToFinish.includes(getFinishItemKey(it, idx))
     );
     const notExecutedItems = allItems.filter(
       (it, idx) => !selectedItemsToFinish.includes(getFinishItemKey(it, idx))
     );
     const hasUncheckedItems = notExecutedItems.length > 0;
     const allItemsUnchecked = allItems.length > 0 && executedItems.length === 0;
     const executedSubtotal = executedItems.reduce((sum, it) => sum + (Number(it.price) || 0), 0);
     const extraFeesTotal =
       budgetToFinish.extra_fees?.reduce((acc: number, f: any) => acc + Number((f as any).amount || (f as any).value || 0), 0) || 0;
     const effectiveDiscount =
       budgetToFinish.discount_percent !== undefined && budgetToFinish.discount_percent > 0
         ? Number(((executedSubtotal * budgetToFinish.discount_percent) / 100).toFixed(2))
         : Math.min(executedSubtotal, Number(budgetToFinish.discount || 0));
     const finalTotal = Number((Math.max(0, executedSubtotal - effectiveDiscount) + extraFeesTotal).toFixed(2));

     return (
       <div className="space-y-4">
         <div className="bg-emerald-900/25 backdrop-blur-md p-3.5 rounded-xl border border-emerald-500/30">
           <p className="text-slate-200 italic font-medium text-sm">
             Concluir serviço de <span className="font-black text-white">{clients.find(c => String(c.id) === String(budgetToFinish.client_id))?.name}</span> — confirme os itens realmente executados:
           </p>
         </div>

         {/* Checklist de Itens Executados */}
         <div className="space-y-2">
           <div className="flex items-center justify-between">
             <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic">
               Itens do Orçamento ({executedItems.length} de {allItems.length} executados)
             </p>
             {hasUncheckedItems && (
               <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 rounded-full">
                 {notExecutedItems.length} {notExecutedItems.length === 1 ? 'item não executado' : 'itens não executados'}
               </span>
             )}
           </div>
           <div
             data-testid="finish-items-list"
             className="space-y-1.5 bg-slate-800/70 border border-white/15 p-3 rounded-xl max-h-48 overflow-y-auto custom-scrollbar"
           >
             {allItems.map((it, idx) => {
               const itemKey = getFinishItemKey(it, idx);
               const isChecked = selectedItemsToFinish.includes(itemKey);
               const svcLabel = formatItemServiceTypeLabel(it, budgetToFinish.type);
               return (
                 <label
                   key={itemKey}
                   data-testid={`finish-item-row-${idx}`}
                   className={cn(
                     'flex items-center justify-between gap-3 p-2 rounded-lg border cursor-pointer transition-colors',
                     isChecked
                       ? 'bg-emerald-900/20 border-emerald-500/35'
                       : 'bg-red-950/25 border-red-500/30 opacity-80'
                   )}
                 >
                   <div className="flex items-center gap-2.5 min-w-0">
                     <input
                       type="checkbox"
                       data-testid={`finish-item-checkbox-${idx}`}
                       checked={isChecked}
                       onChange={(e) => {
                         setFinishError('');
                         if (e.target.checked) {
                           setSelectedItemsToFinish(prev => [...prev, itemKey]);
                         } else {
                           setSelectedItemsToFinish(prev => prev.filter(k => k !== itemKey));
                         }
                       }}
                       className="w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
                     />
                     <div className="min-w-0">
                       <p className={cn('text-xs font-bold truncate', isChecked ? 'text-white' : 'text-slate-400 line-through')}>
                         {it.description || it.type}
                       </p>
                       <span className="text-[10px] font-semibold text-slate-400 uppercase">{svcLabel}</span>
                     </div>
                   </div>
                   <span className={cn('text-xs font-black font-mono whitespace-nowrap', isChecked ? 'text-emerald-300' : 'text-red-400 line-through')}>
                     R$ {formatCurrency(it.price || 0)}
                   </span>
                 </label>
               );
             })}
           </div>

           <div className="flex justify-between items-center bg-slate-900/70 px-3.5 py-2.5 rounded-xl border border-white/15">
             <span className="text-xs font-black uppercase tracking-wider text-slate-300">
               Valor Final do Serviço Executado:
             </span>
             <span data-testid="finish-final-total" className="text-lg font-black text-emerald-300 tabular-nums">
               R$ {formatCurrency(finalTotal)}
             </span>
           </div>
         </div>

         {/* Campo Observações (Obrigatório se houver item desmarcado) */}
         <div className="space-y-1.5">
           <div className="flex items-center justify-between gap-2">
             <label className="text-xs font-bold text-slate-200">
               {hasUncheckedItems ? 'Observações — Motivo da não execução *' : 'Observações (Opcional)'}
             </label>
             {hasUncheckedItems && (
               <span
                 data-testid="finish-obs-required-badge"
                 className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40"
               >
                 Obrigatório
               </span>
             )}
           </div>
           {hasUncheckedItems && (
             <p className="text-[11px] text-amber-300/90 leading-snug">
               Item(ns) desmarcado(s):{' '}
               <strong className="text-amber-200">
                 {notExecutedItems.map(i => i.description || i.type).join(', ')}
               </strong>
               . Explique o motivo abaixo para liberar a finalização.
             </p>
           )}
           <TextArea
             data-testid="finish-observations-input"
             value={finishObservations}
             onChange={(e) => {
               setFinishObservations(e.target.value);
               if (finishError) setFinishError('');
             }}
             placeholder={
               hasUncheckedItems
                 ? 'Explique obrigatoriamente o motivo de o(s) item(ns) desmarcado(s) não terem sido executados...'
                 : 'Observações adicionais sobre a execução do serviço (opcional)...'
             }
             className={cn(
               'min-h-[80px] text-xs text-white bg-slate-800/80',
               hasUncheckedItems && !finishObservations.trim() ? 'border-amber-400/60 focus:border-amber-400' : 'border-white/20'
             )}
           />
         </div>

         {budgetToFinish.prepaid && (
           <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/45 text-xs text-emerald-200 font-semibold">
             ✅ Estes tapetes já foram <strong className="text-emerald-300 uppercase">Pagos Antecipadamente</strong> ({budgetToFinish.payment_method || 'Quitado'}). Confirme apenas a entrega/finalização abaixo.
           </div>
         )}

         {(() => {
           const linkedUnpaid = services.filter(
             s =>
               s.linked_upholstery_service_id === budgetToFinish.id &&
               s.status !== 'cancelado' &&
               s.status !== 'concluido' &&
               !s.prepaid
           );
           const linkedUnpaidTotal = linkedUnpaid.reduce((sum, ch) => sum + (Number(ch.total_price) || 0), 0);
           if (linkedUnpaid.length === 0 || allItemsUnchecked) return null;
           return (
             <label className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-950/45 border border-indigo-400/35 cursor-pointer hover:bg-indigo-950/65 transition-colors">
               <input
                 type="checkbox"
                 checked={payLinkedRugsTogether}
                 onChange={(e) => setPayLinkedRugsTogether(e.target.checked)}
                 className="w-4 h-4 mt-0.5 rounded accent-indigo-500 cursor-pointer shrink-0"
               />
               <div className="text-xs">
                 <p className="font-bold text-indigo-200">
                   Cliente já pagou também os tapetes da lavanderia (R$ {formatCurrency(linkedUnpaidTotal)})
                 </p>
                 <p className="text-[11px] text-slate-300 mt-0.5">
                   Se desmarcado, os tapetes ficam em aberto para pagamento no dia da entrega.
                 </p>
               </div>
             </label>
           );
         })()}

         {allItemsUnchecked && (
           <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/45 text-xs text-red-200 font-semibold">
             ⚠️ Todos os itens foram desmarcados. Este orçamento/serviço será salvo com o status <strong className="text-red-300 uppercase">Cancelado</strong>. Informe o motivo abaixo para liberar a confirmação.
           </div>
         )}

         {/* Forma de Pagamento */}
         <div className={cn("space-y-2 transition-opacity", allItemsUnchecked && "opacity-45")}>
           <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic">
             Forma de Pagamento {allItemsUnchecked ? '(Desabilitada — Serviço Cancelado)' : '*'}
           </p>
           <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
             {[
               { value: 'PIX', label: 'PIX' },
               { value: 'DINHEIRO', label: 'DINHEIRO' },
               { value: 'DÉBITO', label: 'DÉBITO' },
               { value: 'CRÉDITO', label: 'CRÉDITO' },
               { value: 'fiado', label: 'Devendo/em aberto' },
             ].map((method) => (
               <button
                 key={method.value}
                 type="button"
                 disabled={allItemsUnchecked}
                 onClick={() => {
                   if (allItemsUnchecked) return;
                   setFinishPaymentMethod(method.value);
                 }}
                 className={cn(
                   'py-2.5 px-2.5 rounded-xl text-[11px] font-black uppercase border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                   !allItemsUnchecked && finishPaymentMethod === method.value
                     ? method.value === 'fiado'
                       ? 'bg-amber-600 text-white border-amber-400 shadow-lg'
                       : 'bg-emerald-600 text-white border-emerald-400 shadow-lg'
                     : 'bg-slate-800/80 text-slate-300 border-white/15 hover:bg-slate-700'
                 )}
               >
                 {method.label}
               </button>
             ))}
           </div>
         </div>

         {!allItemsUnchecked && finishPaymentMethod === 'CRÉDITO' && (
           <div className="space-y-1.5">
             <label className="text-xs font-bold text-slate-300 block">Parcelas</label>
             <select
               value={finishInstallments}
               onChange={(e) => setFinishInstallments(Number(e.target.value))}
               className="w-full rounded-xl bg-slate-800 border border-white/20 px-3 py-2.5 text-xs font-bold text-white"
             >
               {[1, 2, 3, 4, 5, 6, 10, 12].map((n) => (
                 <option key={n} value={n}>
                   {n}x {n === 1 ? '(À vista)' : ''}
                 </option>
               ))}
             </select>
           </div>
         )}

         {finishError && (
           <p
             data-testid="finish-error-message"
             className="text-xs text-red-300 font-bold bg-red-950/50 p-3 rounded-xl border border-red-500/40"
           >
             ⚠️ {finishError}
           </p>
         )}

         <div className="flex gap-3 pt-2">
           <Button variant="ghost" className="flex-1" onClick={() => setBudgetToFinish(null)}>Cancelar</Button>
           <Button
             variant="primary"
             data-testid="confirm-finish-budget-btn"
             disabled={hasUncheckedItems && !finishObservations.trim()}
             className={cn(
               'flex-1 disabled:opacity-40 disabled:cursor-not-allowed',
               allItemsUnchecked ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'
             )}
             onClick={handleConfirmFinish}
           >
             {allItemsUnchecked ? 'Confirmar Cancelamento' : 'Confirmar Finalização'}
           </Button>
         </div>
       </div>
     );
   })()}
 </Modal>

 {/* Delete Confirmation Modal */}
 <Modal
 isOpen={!!budgetToDelete}
 onClose={() => {
 setBudgetToDelete(null);
 setDeleteConfirmationText("");
 }}
 title="Confirmar Exclusão de Orçamento"
 >
 <div className="space-y-6">
 <div className="p-5 bg-red-900/20 backdrop-blur-md rounded-2xl border-2 border-red-100 flex items-start gap-4 shadow-sm">
 <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
 <AlertTriangle size={20} className="animate-bounce" />
 </div>
 <div>
 <p className="text-xs font-black text-red-600 uppercase tracking-widest leading-none mb-1">Aviso Importante</p>
 <div className="mb-6 p-4 bg-slate-700/60 backdrop-blur-md rounded-2xl border border-white/20 shadow-inner space-y-2">
 {(() => {
   const delLinked = budgetToDelete
     ? services.filter(s => s.linked_upholstery_service_id === budgetToDelete.id && s.status !== 'cancelado')
     : [];
   const delTotal = budgetToDelete
     ? (Number(budgetToDelete.total_price) || 0) + delLinked.reduce((sum, ch) => sum + (Number(ch.total_price) || 0), 0)
     : 0;
   const delLinkedRugsCount = delLinked.reduce((sum, ch) => sum + (ch.items?.length || 0), 0);
   return (
     <>
       <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed text-center">
         Quer realmente apagar esse registro? Você tem certeza de que realmente deseja excluir o orçamento de{' '}
         <span className="font-black text-white">{clients.find(c => String(c.id) === String(budgetToDelete?.client_id))?.name}</span>{' '}
         no valor total de <span className="font-black text-sky-300">R$ {formatCurrency(delTotal)}</span>?
       </p>
       {delLinkedRugsCount > 0 && (
         <p className="text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-500/35 rounded-xl px-3 py-2 text-center">
           ⚠️ Atenção: {delLinkedRugsCount} {delLinkedRugsCount === 1 ? 'tapete vinculado' : 'tapetes vinculados'} na Fila de Coletas/Kanban também {delLinkedRugsCount === 1 ? 'será cancelado' : 'serão cancelados'} em cascata.
         </p>
       )}
     </>
   );
 })()}
 </div>
 <p className="text-sm font-semibold text-red-600 italic mt-2">
 Essa ação não poderá ser desfeita!!!
 </p>
 </div>
 </div>

 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic ml-1 block">
 Motivo da Exclusão / Cancelamento
 </label>
 <TextArea 
 placeholder="Digite aqui o motivo do cancelamento deste orçamento... (Opcional)"
 value={deleteReason}
 onChange={(e) => setDeleteReason(e.target.value)}
 className="py-3 px-4 rounded-xl font-medium text-white "
 />
 <p className="text-[10px] text-slate-700 dark:text-slate-300 font-bold uppercase italic mt-1 ml-1 leading-normal">
 * Caso não seja preenchido, será registrado no histórico como: <span className="text-amber-500 font-extrabold italic bg-white/10 px-1 py-0.5 rounded ml-0.5">"Não foi definido na hora da exclusão"</span>
 </p>
 </div>

 <div className="space-y-3 mt-4 text-left">
 <label className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest italic ml-1 select-none">
 Para confirmar, digite <span className="text-red-600">SIM</span> abaixo:
 </label>
 <Input 
 value={deleteConfirmationText}
 onChange={(e) => setDeleteConfirmationText(e.target.value)}
 placeholder="Digite SIM"
 className="text-center font-black uppercase text-lg tracking-widest border-2 focus:border-red-500 focus:ring-red-500 transition-all rounded-xl py-3"
 />
 </div>

 <div className="flex gap-4 pt-4 border-t border-white/20 ">
 <Button variant="ghost" className="flex-1 rounded-xl uppercase font-black italic shadow-inner py-4" onClick={() => {
 setBudgetToDelete(null);
 setDeleteConfirmationText("");
 }}>Não, voltar</Button>
 <Button disabled={deleteConfirmationText.trim().toUpperCase() !== 'SIM'} variant="primary" className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:hover:bg-red-600 text-white rounded-xl uppercase font-black italic shadow-lg shadow-red-500/20 active:scale-95 transition-all py-4" onClick={handleDeleteConfirm}>Sim, confirmar exclusão</Button>
 </div>
 </div>
 </Modal>
      <Modal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancelar Orçamento"
        size="md"
      >
        {cancelTarget && (() => {
          const isSplit = cancelTarget.group.length > 1;
          const activeParts = cancelScope === 'all' ? cancelTarget.group : [cancelTarget.clicked];
          const allModalItems = activeParts.flatMap(p =>
            (p.items || []).map((it, idx) => ({
              key: it.id || `${it.description}-${idx}`,
              item: it,
              partLabel: p.linked_upholstery_service_id ? 'Lavanderia' : (isSplit ? 'No Local' : ''),
            }))
          );
          return (
            <div className="space-y-4">
              {isSplit && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCancelScope('all');
                      const items = cancelTarget.group.flatMap(g => g.items || []);
                      setCancelSelectedKeys(items.map((it, idx) => it.id || `${it.description}-${idx}`));
                    }}
                    className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      cancelScope === 'all'
                        ? 'bg-red-500/20 border-red-400 text-red-200'
                        : 'bg-slate-800/80 border-white/10 text-slate-300'
                    }`}
                  >
                    Cancelar Pedido Completo ({cancelTarget.group.length} partes)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCancelScope('only_this');
                      const items = cancelTarget.clicked.items || [];
                      setCancelSelectedKeys(items.map((it, idx) => it.id || `${it.description}-${idx}`));
                    }}
                    className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      cancelScope === 'only_this'
                        ? 'bg-red-500/20 border-red-400 text-red-200'
                        : 'bg-slate-800/80 border-white/10 text-slate-300'
                    }`}
                  >
                    Cancelar Apenas Esta Parte
                  </button>
                </div>
              )}

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Selecione os itens que deseja cancelar:
                </p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {allModalItems.map(({ key, item, partLabel }) => {
                    const checked = cancelSelectedKeys.includes(key);
                    return (
                      <label
                        key={key}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-800/80 border border-white/10 cursor-pointer hover:border-red-400/40"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCancelSelectedKeys(prev =>
                                prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
                              )
                            }
                          />
                          <span className="text-xs font-bold text-white truncate">{item.description || item.type}</span>
                          {partLabel && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                              {partLabel}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-slate-300 tabular-nums">
                          R$ {formatCurrency(item.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Motivo do Cancelamento *
                </label>
                <textarea
                  rows={3}
                  value={cancelReasonText}
                  onChange={e => {
                    setCancelReasonText(e.target.value);
                    if (cancelError) setCancelError('');
                  }}
                  placeholder="Ex: Cliente desistiu do serviço / achou caro..."
                  className="w-full rounded-xl bg-slate-900 border border-white/15 p-3 text-xs text-white placeholder:text-slate-500 focus:border-red-400 outline-none"
                />
              </div>

              {cancelError && <p className="text-xs font-bold text-red-400">{cancelError}</p>}

              <div className="flex gap-3 pt-1">
                <Button variant="outline" className="flex-1" onClick={() => setCancelTarget(null)}>
                  Voltar
                </Button>
                <Button variant="danger" className="flex-1 font-bold" onClick={handleConfirmCancel}>
                  Confirmar Cancelamento
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
      <Modal
        isOpen={!!sendChoiceTarget}
        onClose={() => setSendChoiceTarget(null)}
        title="Enviar Orçamento ao Cliente"
        size="sm"
      >
        {sendChoiceTarget && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Este pedido foi desmembrado em <strong className="text-white">{sendChoiceTarget.groupCount} partes vinculadas</strong> (No Local + Coleta Lavanderia). Como deseja enviar ao cliente?
            </p>
            <button
              type="button"
              onClick={() => {
                const target = sendChoiceTarget.unified;
                setSendChoiceTarget(null);
                handleOpenBudgetPreview(target, true);
              }}
              className="w-full p-3.5 rounded-xl bg-sky-950/60 hover:bg-sky-900/70 border border-sky-400/50 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black uppercase text-sky-300">Enviar Orçamento Completo (Unificado)</p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {sendChoiceTarget.unified.items.length} itens • 1 único PDF / WhatsApp
                </p>
              </div>
              <span className="text-sm font-black text-white tabular-nums">R$ {formatCurrency(sendChoiceTarget.unified.total_price)}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const target = sendChoiceTarget.clicked;
                setSendChoiceTarget(null);
                handleOpenBudgetPreview(target);
              }}
              className="w-full p-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/80 border border-white/15 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black uppercase text-slate-200">Enviar Apenas Esta Parte</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {sendChoiceTarget.clicked.items.length} {sendChoiceTarget.clicked.items.length === 1 ? 'item' : 'itens'}
                </p>
              </div>
              <span className="text-sm font-black text-white tabular-nums">R$ {formatCurrency(sendChoiceTarget.clicked.total_price)}</span>
            </button>
          </div>
        )}
      </Modal>
      <Modal
        isOpen={!!reciboChoiceTarget}
        onClose={() => setReciboChoiceTarget(null)}
        title="Escolher Tipo de Recibo"
        size="sm"
      >
        {reciboChoiceTarget && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Este orçamento possui <strong className="text-white">Serviço no Local</strong> e <strong className="text-violet-300">Tapetes na Lavanderia</strong> vinculados. Qual recibo deseja emitir?
            </p>
            <button
              type="button"
              onClick={() => {
                const target = reciboChoiceTarget.parent;
                setReciboChoiceTarget(null);
                handleOpenReceipt(target);
              }}
              className="w-full p-3.5 rounded-xl bg-slate-800/90 hover:bg-sky-950/60 border border-white/15 hover:border-sky-400/50 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black uppercase text-sky-300">Recibo — Serviço no Local</p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {reciboChoiceTarget.parent.items.length} {reciboChoiceTarget.parent.items.length === 1 ? 'item' : 'itens'}: {reciboChoiceTarget.parent.items.map(i => i.description || i.type).join(', ')}
                </p>
              </div>
              <span className="text-sm font-black text-white tabular-nums">R$ {formatCurrency(reciboChoiceTarget.parent.total_price)}</span>
            </button>
            {reciboChoiceTarget.linked.map((lp) => (
              <button
                key={`rec-choice-${lp.id}`}
                type="button"
                onClick={() => {
                  setReciboChoiceTarget(null);
                  handleOpenReceipt(lp);
                }}
                className="w-full p-3.5 rounded-xl bg-slate-800/90 hover:bg-violet-950/60 border border-white/15 hover:border-violet-400/50 text-left transition-all cursor-pointer flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-black uppercase text-violet-300">Recibo — Tapetes (Lavanderia)</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {lp.items.length} {lp.items.length === 1 ? 'tapete' : 'tapetes'}: {lp.items.map(i => i.description || i.type).join(', ')}{lp.prepaid ? ' • Pago antecipado' : ''}
                  </p>
                </div>
                <span className="text-sm font-black text-white tabular-nums">R$ {formatCurrency(lp.total_price)}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const target = reciboChoiceTarget.consolidated;
                setReciboChoiceTarget(null);
                handleOpenReceipt(target);
              }}
              className="w-full p-3.5 rounded-xl bg-slate-800/90 hover:bg-emerald-950/60 border border-white/15 hover:border-emerald-400/50 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black uppercase text-emerald-300">Recibo Consolidado (Geral)</p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Todos os itens juntos ({reciboChoiceTarget.consolidated.items.length}): {reciboChoiceTarget.consolidated.items.map(i => i.description || i.type).join(', ')}
                </p>
              </div>
              <span className="text-sm font-black text-white tabular-nums">R$ {formatCurrency(reciboChoiceTarget.consolidated.total_price)}</span>
            </button>
          </div>
        )}
      </Modal>

      <ReciboModal
        isOpen={reciboModalOpen}
        onClose={() => {
          setReciboModalOpen(false);
          setReciboModalService(null);
          setReciboModalClient(null);
          setReciboModalTech(null);
        }}
        service={reciboModalService}
        client={reciboModalClient}
        teamMember={reciboModalTech}
        onReceiptSent={handleMarkReceiptSent}
      />
      <OrcamentoPreviewModal
        isOpen={budgetPreviewOpen}
        onClose={() => {
          setBudgetPreviewOpen(false);
          setBudgetPreviewService(null);
          setBudgetPreviewClient(null);
        }}
        budget={budgetPreviewService}
        client={budgetPreviewClient}
        onBudgetSent={handleMarkBudgetSent}
      />
 </motion.div>
 );
}
