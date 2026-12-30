import React, { useState, useMemo, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useServices } from '../hooks/useServices';
import { useClients } from '../hooks/useClients';
import { useTeam } from '../hooks/useTeam';
import { useSettings } from '../contexts/SettingsContext';
import { useUI } from '../contexts/UIContext';
import { Service, Client, TeamMember } from '../types';
import { db } from '../lib/db';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import NovoOrcamento from '../components/NovoOrcamento';
import RetrabalhoModal from '../components/RetrabalhoModal';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, addDays, subDays, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
 ChevronLeft, ChevronRight, Plus, MapPin, 
 Clock, CheckCircle2, AlertCircle, Phone, 
 MessageSquare, Calendar as CalendarIcon, ThumbsUp,
 RotateCcw, User, Copy, CreditCard, UserCog, AlertTriangle, Trash2, Edit, FileText, Menu, AlignLeft, MoveRight, ExternalLink, Info, Truck
} from 'lucide-react';
import { calculateTravelFee } from '../utils/calculators';
import { formatPhone, formatCurrency } from '../utils/formatters';
import { isTapeteItem, isApprovedRugBudgetForCollection } from '../utils/itemRules';
import { computeConflictServiceIds } from '../utils/scheduleConflicts';
import { getWhatsAppLink } from '../utils/whatsapp';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { cn } from '../lib/utils';



import { motion, AnimatePresence } from 'motion/react';

const container = {
 hidden: { opacity: 0 },
 show: {
 opacity: 1,
 transition: {
 staggerChildren: 0.05
 }
 }
};

const item = {
 hidden: { opacity: 0, scale: 0.95 },
 show: { opacity: 1, scale: 1 }
};

import { EmptyState } from '../components/agenda/EmptyState';
import { EditClientConfirmationModal } from '../components/agenda/AgendaModals/EditClientConfirmationModal';

import { AgendaProvider, useAgenda } from '../contexts/AgendaContext';
import AgendaSelectionModal from '../components/AgendaSelectionModal';
import { ServiceCard } from '../components/ServiceCard';
import { ReciboModal } from '../components/recibo/ReciboModal';
import WhatsAppModal from '../components/WhatsAppModal';
import BatchScheduleModal from '../components/BatchScheduleModal';
import LavanderiaModal from '../components/LavanderiaModal';
import { RotaCard } from '../components/RotaCard';
import BaixaRotasModal from '../components/BaixaRotasModal';

function AgendaContent() {
 const { services, loading, refresh, updateService, addService } = useServices();
 const { clients } = useClients();
 const { team } = useTeam();
 const { settings } = useSettings();
 const { state, setAgendaView, setAgendaDate } = useUI();
 const navigate = useNavigate();

  const {
    isFilaColetasOpen, setIsFilaColetasOpen,
    isLavanderiaOpen, setIsLavanderiaOpen,
    isNewOrcamentoOpen, setIsNewOrcamentoOpen,
    isSelectionModalOpen, setIsSelectionModalOpen,
    isPastDateBlockedModalOpen, setIsPastDateBlockedModalOpen,
    isReportModalOpen, setIsReportModalOpen,
    isOpenReportModalOpen, setIsOpenReportModalOpen,
    isPhotoGalleryOpen, setIsPhotoGalleryOpen,
    whatsAppModalOpen, setWhatsAppModalOpen,
    idToEditClient, setIdToEditClient,
    copiedServiceId, setCopiedServiceId,
    finishingServiceId, setFinishingServiceId,
    showFinishSuccess, setShowFinishSuccess,
    initialClientForNewOrcamento, setInitialClientForNewOrcamento,
    serviceToChangeTeam, setServiceToChangeTeam,
    servicesToChangeTeam, setServicesToChangeTeam,
    tempSelectedTeamId, setTempSelectedTeamId,
    whatsAppModalService, setWhatsAppModalService,
    whatsAppModalClient, setWhatsAppModalClient,
    whatsAppModalTechnician, setWhatsAppModalTechnician,
    serviceToEdit, setServiceToEdit,
    serviceActionChoice, setServiceActionChoice,
    cancelStep, setCancelStep,
    cancelReason, setCancelReason,
    preSelectedDate, setPreSelectedDate,
    selectedServiceForRework, setSelectedServiceForRework,
    photoGalleryService, setPhotoGalleryService,
    selectedServiceToFinish, setSelectedServiceToFinish,
    paymentMethod, setPaymentMethod,
    installments, setInstallments,
    highlightedServiceId, setHighlightedServiceId,
    highlightedDate, setHighlightedDate,
    selectedSlot, setSelectedSlot,
    showAllHours, setShowAllHours,
    headerHeight, setHeaderHeight
  } = useAgenda();

  const [reciboModalOpen, setReciboModalOpen] = useState(false);
  const [reciboModalService, setReciboModalService] = useState<Service | null>(null);
  const [reciboModalClient, setReciboModalClient] = useState<Client | null>(null);
  const [reciboModalTech, setReciboModalTech] = useState<TeamMember | null>(null);
  const [isScheduledColetasPickerOpen, setIsScheduledColetasPickerOpen] = useState(false);
  const [routeToBaixa, setRouteToBaixa] = useState<{ type: 'coleta' | 'entrega'; routeKey: string } | null>(null);

  const handleOpenReceipt = (service: Service) => {
    const cl = clients.find(c => c.id === service.client_id) || null;
    const tc = service.team_member_id ? team.find(t => t.id === service.team_member_id) : null;
    setReciboModalService(service);
    setReciboModalClient(cl);
    setReciboModalTech(tc || null);
    setReciboModalOpen(true);
  };
  const [searchParams] = useSearchParams();
 const pendingColetas = services.filter(
   s => s.status === 'aguardando_coleta' || isApprovedRugBudgetForCollection(s)
 );

 const scheduledColetas = useMemo(() => {
   return services.filter(
     s =>
       s.status === 'agendado' &&
       !s.is_delivery &&
       Boolean(s.scheduled_at) &&
       (s.type === 'coleta_entrega' ||
         (s.type === 'lavagem' && Array.isArray(s.items) && s.items.length > 0 && s.items.every(it => isTapeteItem(it))))
   );
 }, [services]);

 const scheduledColetasRugsCount = useMemo(() => {
   return scheduledColetas.reduce(
     (sum, s) => sum + (s.items || []).filter(it => isTapeteItem(it)).length,
     0
   );
 }, [scheduledColetas]);

 const scheduledColetaRoutes = useMemo(() => {
   const map = new Map<string, { key: string; date: Date; services: Service[]; totalRugs: number }>();
   scheduledColetas.forEach(s => {
     const dt = new Date(s.scheduled_at);
     if (isNaN(dt.getTime())) return;
     const key = format(dt, 'yyyy-MM-dd HH:mm');
     const rugCount = (s.items || []).filter(it => isTapeteItem(it)).length;
     const existing = map.get(key);
     if (existing) {
       existing.services.push(s);
       existing.totalRugs += rugCount;
     } else {
       map.set(key, { key, date: dt, services: [s], totalRugs: rugCount });
     }
   });
   return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
 }, [scheduledColetas]);

 const navigateToColetaRoute = (route: { date: Date; services: Service[] }) => {
   setIsScheduledColetasPickerOpen(false);
   setAgendaView('day');
   setAgendaDate(route.date);
   const firstId = route.services[0]?.id;
   if (firstId) {
     setHighlightedServiceId(firstId);
     setTimeout(() => {
       const el = document.getElementById(`service-card-${firstId}`);
       if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
     }, 150);
   }
 };

 const handleFilaColetasClick = () => {
   if (scheduledColetaRoutes.length === 0) {
     toast('Nenhuma rota de coleta agendada na Agenda no momento.', { icon: 'ℹ️' });
     return;
   }
   if (scheduledColetaRoutes.length === 1) {
     navigateToColetaRoute(scheduledColetaRoutes[0]);
     return;
   }
   setIsScheduledColetasPickerOpen(true);
 };
 const conflictServiceIds = useMemo(() => computeConflictServiceIds(services), [services]);
  const laundryServices = services.filter(s => 
    !s.is_delivery &&
    !['orcamento', 'cancelado', 'concluido'].includes(s.status) &&
    s.items.some((i: any) => i.rug_status === 'pronto' || i.rug_status === 'retorno')
  );

  const handleBatchSchedule = async (serviceIds: number[], date: Date) => {
    for (const id of serviceIds) {
      const target = services.find(s => s.id === id);
      const isFromBudget = target?.status === 'orcamento' || Boolean(target?.originated_from_budget);
      await updateService(id, {
        type: 'coleta_entrega',
        status: 'agendado',
        scheduled_at: date,
        ...(isFromBudget ? { originated_from_budget: true, budget_stage: 'agendado' as const } : {})
      });
    }
    refresh();
  };

  const handleScheduleDelivery = async (serviceIds: number[], date: Date) => {
    for (const id of serviceIds) {
      const service = services.find(s => s.id === id);
      if (!service) continue;

      const prontoRugs = service.items.filter((i: any) => i.rug_status === 'pronto' || i.rug_status === 'retorno');
      if (prontoRugs.length === 0) continue;

      const deliveryService: Service = {
        client_id: service.client_id,
        team_member_id: undefined,
        type: 'coleta_entrega',
        items: prontoRugs,
        total_price: 0,
        discount: 0,
        extra_fees: [],
        status: 'agendado',
        scheduled_at: date,
        technician_notes: 'Entrega de tapete. Cobrar saldo do pedido original se houver.',
        internal_notes: `[Entrega vinculada ao serviço original #${service.id}]`,
        created_at: new Date(),
        is_delivery: true,
        original_service_id: service.id
      };
      await addService(deliveryService);

      const newItems = [...service.items];
      newItems.forEach((i: any) => {
        if (i.rug_status === 'pronto' || i.rug_status === 'retorno') {
          i.rug_status = 'entrega_agendada';
        }
      });

      const allScheduled = newItems.every((i: any) => 
        i.rug_status === 'entrega_agendada' || 
        i.rug_status === 'entregue' || 
        !isTapeteItem(i)
      );

      await updateService(id, {
        items: newItems,
        ...(allScheduled ? { status: 'agendado_entrega' } : {})
      });
    }
    refresh();
  };

 // Clear highlighted date after 5 seconds
 useEffect(() => {
 if (highlightedDate) {
 const timer = setTimeout(() => {
 setHighlightedDate(null);
 }, 5000);
 return () => clearTimeout(timer);
 }
 }, [highlightedDate]);

 // Handle navigating & scroll-to-view of a specific service
 useEffect(() => {
 const serviceId = searchParams.get('service');
 if (serviceId && services.length > 0) {
 const found = services.find(s => s.id === Number(serviceId));
 if (found) {
 const foundDate = new Date(found.scheduled_at);
 // Only update view if not already 'day' or date if not same day
 if (state.agendaView !== 'day') {
 setAgendaView('day');
 }
 if (!isSameDay(new Date(state.agendaDate), foundDate)) {
 setAgendaDate(foundDate);
 }
 
 setHighlightedServiceId(Number(serviceId));

 // Scroll element to view
 setTimeout(() => {
          const element = document.getElementById(`service-card-${serviceId}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 500);

        // Clear highlight after 5 seconds
        setTimeout(() => {
          setHighlightedServiceId(null);
        }, 5000);

        // Clear search parameters to prevent locking the calendar view
        const nextParams = new URLSearchParams(searchParams.toString());
        nextParams.delete('service');
        navigate(`/agenda?${nextParams.toString()}`, { replace: true });
 }
 }
 }, [searchParams, services, state.agendaView, state.agendaDate, setAgendaView, setAgendaDate, navigate]);

 // Handle URL query parameters for scheduling a new service directly (e.g., from Dashboard or Clientes page)
 useEffect(() => {
 const isNew = searchParams.get('new') === 'true';
 const clientIdParam = searchParams.get('client_id') || searchParams.get('clientId');
 if (isNew && clients.length > 0) {
 if (clientIdParam) {
 const foundClient = clients.find(c => c.id === Number(clientIdParam));
 if (foundClient) {
 setInitialClientForNewOrcamento(foundClient);
 }
 }
 setIsNewOrcamentoOpen(true);

 // Clear search params
 const nextParams = new URLSearchParams(searchParams.toString());
 nextParams.delete('new');
 nextParams.delete('client_id');
 nextParams.delete('clientId');
 navigate(`/agenda?${nextParams.toString()}`, { replace: true });
 }
 }, [searchParams, clients, navigate]);

 // Handle URL query parameters for setting specific view and date
 useEffect(() => {
 const viewParam = searchParams.get('view');
 const dateParam = searchParams.get('date');
 let changed = false;

 if (viewParam) {
 if (state.agendaView !== viewParam) {
 setAgendaView(viewParam as any);
 changed = true;
 }
 }
 if (dateParam) {
 const parsedDate = new Date(dateParam + 'T00:00:00');
 if (!isNaN(parsedDate.getTime())) {
 if (!isSameDay(new Date(state.agendaDate), parsedDate)) {
 setAgendaDate(parsedDate);
 changed = true;
 }
 setHighlightedDate(parsedDate);
 }
 }

 if (changed || viewParam || dateParam) {
 const nextParams = new URLSearchParams(searchParams.toString());
 nextParams.delete('view');
 nextParams.delete('date');
 navigate(`/agenda?${nextParams.toString()}`, { replace: true });
 }
 }, [searchParams, state.agendaView, state.agendaDate, setAgendaView, setAgendaDate, navigate]);
 
 const isPastDate = (date: Date) => {
 const today = new Date();
 today.setHours(0, 0, 0, 0);
 const checkDate = new Date(date);
 checkDate.setHours(0, 0, 0, 0);
 return checkDate < today;
 };

 const currentDate = new Date(state.agendaDate);
 const view = state.agendaView;
 
 // WhatsApp helper modal states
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

 const originalServiceObj = useMemo(() => {
 if (!selectedServiceToFinish?.original_service_id) return null;
 return services.find(s => s.id === selectedServiceToFinish.original_service_id) || null;
 }, [selectedServiceToFinish, services]);

 const isOriginalPaid = !!(originalServiceObj?.payment_method);

 useEffect(() => {
 if (finishingServiceId || selectedServiceToFinish) {
 setPaymentMethod('');
 setInstallments(1);
 }
 }, [finishingServiceId, selectedServiceToFinish]);

 const handleFinishRework = async () => {
 if (selectedServiceToFinish) {
 const pm = originalServiceObj?.payment_method 
 ? `Garantia (${originalServiceObj.payment_method})` 
 : 'Garantia (Sem Custo)';
 await updateService(selectedServiceToFinish.id, { 
 status: 'concluido',
 payment_method: pm,
 payment_date: new Date()
 });
 setSelectedServiceToFinish(null);
 refresh();
 }
 };

 const handleInitiateServiceAction = (service: any) => {
 setServiceActionChoice(service);
 setCancelStep('decision');
 setCancelReason('');
 };

  const confirmTeamSwap = async () => {
    if (tempSelectedTeamId) {
      if (serviceToChangeTeam) {
        await updateService(serviceToChangeTeam.id, { team_member_id: tempSelectedTeamId });
      }
      if (servicesToChangeTeam) {
        for (const s of servicesToChangeTeam) {
          await updateService(s.id, { team_member_id: tempSelectedTeamId });
        }
      }
      setServiceToChangeTeam(null);
      setServicesToChangeTeam(null);
      setTempSelectedTeamId(null);
      refresh();
    }
  };

 const isColetaService = (s: any) =>
   !s.is_delivery &&
   (s.type === 'coleta_entrega' ||
     (s.type === 'lavagem' && Array.isArray(s.items) && s.items.length > 0 && s.items.every((it: any) => isTapeteItem(it))));

 const isVisibleOnAgenda = (s: Service) => {
   const isAttemptedFailedColeta =
     s.status === 'aguardando_coleta' &&
     !s.is_delivery &&
     Array.isArray(s.items) &&
     s.items.some((it: any) => Boolean(it.return_reason));
   if (isAttemptedFailedColeta) return true;
   // Mantém serviços/entregas cancelados visíveis na Agenda (exceto orçamentos excluídos sem data)
   if (s.status === 'cancelado') {
     return Boolean(s.scheduled_at && s.budget_stage !== 'orcamento_por_enviar');
   }
   return !['orcamento', 'aguardando_coleta', 'retrabalho'].includes(s.status);
 };

 const getDayServices = (date: Date) => {
   return services.filter(s => isVisibleOnAgenda(s) && isSameDay(new Date(s.scheduled_at), date));
 };

 const getWeekServices = (date: Date) => {
   const start = startOfWeek(date, { locale: ptBR });
   const end = endOfWeek(date, { locale: ptBR });
   return services.filter(s => isVisibleOnAgenda(s) && isWithinInterval(new Date(s.scheduled_at), { start, end }));
 };

 const getMonthServices = (date: Date) => {
   const start = startOfMonth(date);
   const end = endOfMonth(date);
   return services.filter(s => isVisibleOnAgenda(s) && isWithinInterval(new Date(s.scheduled_at), { start, end }));
 };

 const currentServices = useMemo(() => {
   return view === 'day'
     ? getDayServices(currentDate)
     : view === 'week'
       ? getWeekServices(currentDate)
       : getMonthServices(currentDate);
 }, [view, currentDate, services]);

 const stats = React.useMemo(() => {
 const monthInterval = { start: startOfMonth(currentDate), end: endOfMonth(currentDate) };
 const monthServices = services.filter(s => s.status !== 'orcamento' && isWithinInterval(new Date(s.scheduled_at), monthInterval));
 
 const completedServices = monthServices.filter(s => s.status === 'concluido');
 const totalCompleted = completedServices.reduce((acc, s) => acc + s.total_price, 0);
 
 const openServices = monthServices.filter(s => s.status === 'agendado' || s.status === 'retrabalho_agendado');
 const totalOpen = openServices.reduce((acc, s) => acc + s.total_price, 0);
 
 const avg = completedServices.length > 0 ? totalCompleted / completedServices.length : 0;
 
 return { 
 total: totalCompleted, 
 totalOpen, 
 avg, 
 count: monthServices.length 
 };
 }, [services, currentDate]);

 const reportData = useMemo(() => {
 const monthInterval = { start: startOfMonth(currentDate), end: endOfMonth(currentDate) };
 // filter for completed services ('concluido') in the selected month
 const monthCompletedServices = services.filter(s => 
 s.status === 'concluido' && 
 isWithinInterval(new Date(s.scheduled_at), monthInterval)
 );
 
 const grouped: { [clientId: number]: { client: any; services: any[]; total: number } } = {};
 
 monthCompletedServices.forEach(s => {
 const clientId = s.client_id;
 if (!grouped[clientId]) {
 const client = clients.find(c => c.id === clientId) || { name: 'Cliente Desconhecido', phone: '', email: '' };
 grouped[clientId] = {
 client,
 services: [],
 total: 0
 };
 }
 grouped[clientId].services.push(s);
 grouped[clientId].total += s.total_price || 0;
 });
 
 const clientReports = Object.values(grouped).sort((a, b) => b.total - a.total);
 const grandTotal = monthCompletedServices.reduce((acc, s) => acc + (s.total_price || 0), 0);
 
 return {
 clientReports,
 grandTotal,
 serviceCount: monthCompletedServices.length,
 clientCount: clientReports.length
 };
 }, [services, clients, currentDate]);

 const openServicesReportData = useMemo(() => {
 const monthInterval = { start: startOfMonth(currentDate), end: endOfMonth(currentDate) };
 const monthOpenServices = services.filter(s => 
 (s.status === 'agendado' || s.status === 'retrabalho_agendado') && 
 isWithinInterval(new Date(s.scheduled_at), monthInterval)
 );
 
 const grouped: { [clientId: number]: { client: any; services: any[]; total: number } } = {};
 
 monthOpenServices.forEach(s => {
 const clientId = s.client_id;
 if (!grouped[clientId]) {
 const client = clients.find(c => c.id === clientId) || { name: 'Cliente Desconhecido', phone: '', email: '' };
 grouped[clientId] = {
 client,
 services: [],
 total: 0
 };
 }
 grouped[clientId].services.push(s);
 grouped[clientId].total += s.total_price || 0;
 });
 
 const clientReports = Object.values(grouped).sort((a, b) => b.total - a.total);
 const grandTotal = monthOpenServices.reduce((acc, s) => acc + (s.total_price || 0), 0);
 
   return {
 clientReports,
 grandTotal,
 serviceCount: monthOpenServices.length,
 clientCount: clientReports.length
}
 }, [services, clients, currentDate]);

  const handleStartComplete = async (id: number) => {
    const service = services.find(s => s.id === id);
    if (!service) return;

    const isOnlyTapetes = service.items.length > 0 && service.items.every(item => isTapeteItem(item));
    
    // If it's a rug collection (agendado, not delivery, and only rugs), we just mark it as 'na_lavanderia' directly
    if (service.status === 'agendado' && !service.is_delivery && isOnlyTapetes) {
      const updatedItems = service.items.map(item => ({
        ...item,
        rug_status: (!item.rug_status || item.rug_status === 'coletado') ? ('ja_coletado' as const) : item.rug_status,
      }));
      await updateService(id, { status: 'na_lavanderia', items: updatedItems });
      setShowFinishSuccess(true);
      setTimeout(() => setShowFinishSuccess(false), 2000);
      refresh();
      return;
    }

    setFinishingServiceId(id);
  };

 const confirmFinish = async () => {
 if (!finishingServiceId || !paymentMethod) return;
 const targetId = finishingServiceId;
 const now = new Date();
 const targetService = await db.services.get(targetId);

 const serviceUpdate: Partial<Service> = {
 status: 'concluido',
 ...(targetService?.originated_from_budget || targetService?.budget_stage ? { budget_stage: 'finalizado' as const } : {}),
 payment_method: paymentMethod,
 payment_installments: paymentMethod === 'CRÉDITO' ? installments : undefined,
 payment_date: now,
 finished_at: now
 };

 if (targetService && !targetService.is_delivery && targetService.items.some(i => isTapeteItem(i))) {
 serviceUpdate.items = targetService.items.map(it =>
 isTapeteItem(it)
 ? {
 ...it,
 rug_status: 'entregue' as const,
 rug_delivered_at: it.rug_status === 'entregue' && it.rug_delivered_at ? it.rug_delivered_at : now,
 }
 : it
 );
 }

 await updateService(targetId, serviceUpdate);

 // Se for rota de entrega de tapetes, marcar os tapetes no pedido original como 'entregue' com timestamp para o contador de 24h
 if (targetService?.is_delivery && targetService.original_service_id) {
 const origService = await db.services.get(targetService.original_service_id);
 if (origService) {
 const deliveredIds = new Set(
 (targetService.delivered_items && targetService.delivered_items.length > 0
 ? targetService.delivered_items
 : targetService.items.map(i => i.id)
 ).filter(Boolean)
 );
 const deliveredDescs = new Set(targetService.items.map(i => i.description).filter(Boolean));
 const updatedOrigItems = origService.items.map(it => {
 if (!isTapeteItem(it)) return it;
 const matches = (it.id && deliveredIds.has(it.id)) || (!it.id && deliveredDescs.has(it.description));
 if (!matches) return it;
 return {
 ...it,
 rug_status: 'entregue' as const,
 rug_delivered_at: it.rug_status === 'entregue' && it.rug_delivered_at ? it.rug_delivered_at : now,
 return_reason: undefined,
 };
 });
 const allCompleted = updatedOrigItems.every(i => !isTapeteItem(i) || i.rug_status === 'entregue');
 await updateService(origService.id!, {
 items: updatedOrigItems,
 ...(allCompleted
   ? {
       status: 'concluido',
       ...(origService.originated_from_budget || origService.budget_stage ? { budget_stage: 'finalizado' as const } : {}),
       finished_at: now,
       ...(!origService.payment_method
         ? {
             payment_method: paymentMethod,
             payment_installments: paymentMethod === 'CRÉDITO' ? installments : undefined,
             payment_date: now,
           }
         : {}),
     }
   : {}),
 });
 }
 }

 setFinishingServiceId(null);
 setShowFinishSuccess(true);
 setTimeout(() => setShowFinishSuccess(false), 2000);
 await refresh();

 
 };

 const getConfirmationMessage = (service: any) => {
 const client = clients.find(c => c.id === service.client_id);
 if (!client) return '';
 
 const technician = team.find(t => t.id === service.team_member_id);
 const date = new Date(service.scheduled_at);
 const dateStr = format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
 const timeStr = format(date, "HH:mm");
 
 return `Olá, ${client.name}! Tudo bem? Gostaríamos de confirmar seu agendamento para o dia ${dateStr} às ${timeStr}. O técnico responsável pelo serviço será o ${technician?.name || 'ainda a definir'}. Nos vemos em breve!`;
 };

 const handleSendWhatsApp = (service: any) => {
 const client = clients.find(c => c.id === service.client_id);
 if (!client) return;
 const technician = team.find(t => t.id === service.team_member_id) || null;
 setWhatsAppModalService(service);
 setWhatsAppModalClient(client);
 setWhatsAppModalTechnician(technician);
 setWhatsAppModalOpen(true);
 };

 const handleCopyMessage = (service: any) => {
 const message = getConfirmationMessage(service);
 navigator.clipboard.writeText(message);
 setCopiedServiceId(service.id);
 setTimeout(() => setCopiedServiceId(null), 2000);
 };

 return (
 <motion.div 
 variants={container}
 initial="hidden"
 animate="show"
 className="fixed left-0 right-0 bottom-0 lg:left-[186px] p-4 lg:p-6 flex flex-col overflow-hidden z-20"
 style={{ top: `${headerHeight}px` }}
 >
 <style>{`
 @keyframes blink-accent {
 0%, 50%, 100% {
 background-color: rgba(59, 130, 246, 0.08);
 box-shadow: 0 0 12px 2px rgba(59, 130, 246, 0.2);
 border-color: #3b82f6;
 }
 }
 .animate-blink-day {
 animation: blink-accent 1s ease-in-out infinite;
 }
 `}</style>

 {/* Fixed Header Container (Header + Controls) */}
 <div 
   className={cn(
     "bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-6 pt-4 lg:pt-6 pb-2 -mx-4 lg:-mx-6 px-4 lg:px-6 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] shrink-0 z-30",
     view === 'month' ? "mb-2 md:mb-3" : "mb-3 md:mb-4"
   )}
 >
  <div className="space-y-2">
   {/* Page Header */}
   <motion.div 
    variants={item} 
    className={cn(
    "flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/20",
    view === 'month' ? "pb-2" : "pb-3"
    )}
    >
    <div className="flex items-center gap-3 shrink-0">
      <div className="p-2 bg-gradient-to-br from-emerald-400 to-blue-600 rounded-xl shadow-lg shadow-emerald-500/30">
        <CalendarIcon className="size-5 md:size-6 text-white" strokeWidth={2.5} />
      </div>
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
          Agenda <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-blue-600">Flow</span>
        </h1>
        <p className="text-slate-700 dark:text-slate-300 font-bold text-xs mt-0.5 hidden lg:block italic">Controle total dos seus compromissos e serviços.</p>
      </div>
    </div>
    
    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto z-10">
      <Button 
        variant="primary" 
        className="w-full sm:w-auto bg-blue-900 shadow-xl shadow-blue-900/20 active:scale-95 transition-all py-2.5 px-4 text-xs uppercase italic font-black relative overflow-visible shrink-0"
        onClick={handleFilaColetasClick}
      >
        <MapPin size={16} className="mr-1.5" />
        Fila de Coletas
        {scheduledColetasRugsCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] font-black min-w-5 h-5 px-1 flex items-center justify-center rounded-full animate-pulse shadow-sm z-20">
            {scheduledColetasRugsCount}
          </span>
        )}
      </Button>
      <Button 
        variant="primary" 
        className="w-full sm:w-auto bg-amber-600 shadow-xl shadow-amber-600/20 active:scale-95 transition-all py-2.5 px-4 text-xs uppercase italic font-black relative overflow-visible shrink-0"
        onClick={() => setIsLavanderiaOpen(true)}
      >
        <Truck size={16} className="mr-1.5" />
        Fila de Entrega
        {laundryServices.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full animate-pulse shadow-sm z-20">
            {laundryServices.length}
          </span>
        )}
      </Button>
      <Button 
        variant="primary" 
        className="w-full sm:w-auto bg-emerald-600 shadow-xl shadow-emerald-600/20 active:scale-95 transition-all py-2.5 px-4 text-xs uppercase italic font-black relative overflow-visible shrink-0"
        onClick={() => navigate('/tapetes')}
      >
        <Clock size={16} className="mr-1.5" />
        Na Lavanderia
        {services.filter(s => s.status === 'na_lavanderia').length > 0 && (
          <span className="absolute -top-2 -right-2 bg-emerald-900 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full shadow-sm z-20">
            {services.filter(s => s.status === 'na_lavanderia').length}
          </span>
        )}
      </Button>
    </div>
    </motion.div>

  {/* Calendar Controls */}
  <motion.div variants={item} className="bg-white dark:bg-slate-800/80 backdrop-blur-md p-2 md:p-3 rounded-xl md:rounded-2xl border border-white/20 flex flex-col lg:flex-row justify-between items-center gap-4 shadow-sm">
  <div className="flex items-center gap-2 md:gap-4 w-full lg:w-auto justify-between lg:justify-start">
  <button 
  onClick={() => {
  if (view === 'day') setAgendaDate(subDays(currentDate, 1));
  else if (view === 'week') setAgendaDate(subDays(currentDate, 7));
  else setAgendaDate(subDays(startOfMonth(currentDate), 1));
  }} 
  className="p-2 md:p-3 bg-white dark:bg-slate-800/80 backdrop-blur-md hover:bg-white/10 hover:text-white rounded-xl md:rounded-2xl transition-all shadow-[0_4px_10px_rgba(0,0,0,0.05)] active:scale-95 text-slate-800 dark:text-slate-200 border border-white/20 group"
  >
  <ChevronLeft className="size-5 md:size-7 group-hover:-translate-x-1 transition-transform" />
  </button>
  <div className={cn(
  "flex flex-col items-center min-w-0 flex-1 lg:min-w-[300px] p-2 md:p-3 rounded-xl bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all",
  highlightedDate && isSameDay(currentDate, highlightedDate) && view === 'day' && "animate-blink-day ring-2 ring-blue-500/50"
  )}>
  <span id="agenda-date-text" className="text-lg md:text-[1.35rem] font-black capitalize italic text-white tracking-tight truncate w-full text-center mb-1">
  {view === 'day' 
  ? format(currentDate, "EEEE, d 'de' MMMM", { locale: ptBR })
  : view === 'week'
  ? `${format(startOfWeek(currentDate, { locale: ptBR }), "d")} - ${format(endOfWeek(currentDate, { locale: ptBR }), "d 'de' MMMM", { locale: ptBR })}`
  : format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })
  }
  </span>
  <span className={cn(
    "text-[10px] md:text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full",
    currentServices.length > 0 ? "bg-emerald-900/40 text-emerald-300 border border-emerald-500/30" : "bg-white/10 text-slate-700 dark:text-slate-300 border border-white/20"
  )}>
    {currentServices.length} ordens encontradas
  </span>
  </div>
  <button 
  onClick={() => {
  if (view === 'day') setAgendaDate(addDays(currentDate, 1));
  else if (view === 'week') setAgendaDate(addDays(currentDate, 7));
  else setAgendaDate(addDays(endOfMonth(currentDate), 1));
  }} 
  className="p-2 md:p-3 bg-white dark:bg-slate-800/80 backdrop-blur-md hover:bg-white/10 hover:text-white rounded-xl md:rounded-2xl transition-all shadow-[0_4px_10px_rgba(0,0,0,0.05)] active:scale-95 text-slate-800 dark:text-slate-200 border border-white/20 group"
  >
  <ChevronRight className="size-5 md:size-7 group-hover:translate-x-1 transition-transform" />
  </button>
  </div>
  
  <div className="flex bg-slate-800/50 p-1.5 md:p-2 rounded-xl md:rounded-2xl shadow-inner border border-white/20 w-full lg:w-auto gap-1">
  <button 
  onClick={() => setAgendaView('day')}
  className={cn("flex-1 lg:px-8 py-2.5 md:py-3 text-[11px] md:text-xs font-black uppercase tracking-widest italic rounded-lg md:rounded-xl transition-all", view === 'day' ? "bg-white dark:bg-slate-800/80 backdrop-blur-md text-blue-300 shadow-md border-b-2 border-blue-600" : "hover:bg-white/10 text-slate-700 dark:text-slate-300 ")}
  >Dia</button>
  <button 
  onClick={() => setAgendaView('week')}
  className={cn("flex-1 lg:px-8 py-2.5 md:py-3 text-[11px] md:text-xs font-black uppercase tracking-widest italic rounded-lg md:rounded-xl transition-all", view === 'week' ? "bg-white dark:bg-slate-800/80 backdrop-blur-md text-blue-300 shadow-md border-b-2 border-blue-600" : "hover:bg-white/10 text-slate-700 dark:text-slate-300 ")}
  >Semana</button>
  <button 
  onClick={() => setAgendaView('month')}
  className={cn("flex-1 lg:px-8 py-2.5 md:py-3 text-[11px] md:text-xs font-black uppercase tracking-widest italic rounded-lg md:rounded-xl transition-all", view === 'month' ? "bg-white dark:bg-slate-800/80 backdrop-blur-md text-blue-300 shadow-md border-b-2 border-blue-600" : "hover:bg-white/10 text-slate-700 dark:text-slate-300 ")}
  >Mês</button>
  </div>
  </motion.div>
  </div>
 </div>
 {/* Services List / Timeline */}
 <div className={cn(
 "space-y-4",
 (view === 'month' || view === 'day') ? "lg:flex-grow lg:flex lg:flex-col lg:overflow-hidden min-h-0 lg:space-y-0" : ""
 )}>
 {view === 'day' ? (
  <div className="bg-white dark:bg-slate-800/80 backdrop-blur-md lg:rounded-[2rem] rounded-2xl border border-white/20 shadow-2xl shadow-black/50 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col lg:flex-grow lg:min-h-0">
  {/* Header com Toggle para Horários Especiais */}
  <div className="bg-slate-800/40 px-4 py-3 border-b border-white/20 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
  <div className="flex items-center gap-3">
  <div className="p-2 bg-blue-900/40 rounded-lg">
    <Clock className="text-blue-300 size-5" strokeWidth={2.5} />
  </div>
  <h3 className="font-black text-[13px] uppercase tracking-widest text-slate-800 dark:text-slate-200 ">Cronograma de Atendimentos</h3>
  </div>
  
  <label className="relative inline-flex items-center cursor-pointer group">
  <input 
  type="checkbox" 
  className="sr-only peer"
  checked={showAllHours}
  onChange={(e) => setShowAllHours(e.target.checked)}
  />
  <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-slate-800/80 backdrop-blur-md after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
  <span className="ml-3 text-[11px] font-black uppercase text-slate-700 dark:text-slate-300 group-hover:text-blue-300 transition-colors cursor-pointer select-none">
  Exibir Horários Especiais
  </span>
  </label>
  </div>
  <div className="flex flex-col relative pb-4 max-w-5xl mx-auto w-full overflow-y-auto custom-scrollbar flex-grow">
  {(() => {
  const standardHours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  const activeSpecialHours = currentServices
  .map(s => {
  const d = new Date(s.scheduled_at);
  return d.getHours();
  })
  .filter(h => h < 8 || h > 18);
  const extendedHours = showAllHours ? [5, 6, 7, 19, 20, 21, 22, 23] : [];
  const mergedHours = Array.from(new Set([...standardHours, ...activeSpecialHours, ...extendedHours])).sort((a, b) => a - b);
  
  return mergedHours.map((hour) => {
  const hourServices = currentServices.filter(s => {
  const sDate = new Date(s.scheduled_at);
  return sDate.getHours() === hour;
  });
  const isSpecialHour = hour < 8 || hour > 18;

  return (
  <div key={hour} className="relative w-full group transition-colors hover:bg-white/[0.02]">
    <div className={cn(
      "grid grid-cols-[60px_1fr] sm:grid-cols-[70px_1fr] w-full min-h-[40px]",
      isSpecialHour && "bg-amber-900/5",
      hourServices.length > 0 && "min-h-[100px]"
    )}>
      
      {/* Time Column (with built-in vertical timeline border) */}
      <div 
        onClick={() => {
          const isSlotPast = isPastDate(currentDate) || (isSameDay(currentDate, new Date()) && hour < new Date().getHours());
          if (isSlotPast) return;
          setSelectedSlot({ hour, date: currentDate });
          setIsSelectionModalOpen(true);
        }}
        className={cn(
          "flex flex-col items-center justify-start border-r-2 border-white/20 pt-4 pb-2 relative",
          (isPastDate(currentDate) || (isSameDay(currentDate, new Date()) && hour < new Date().getHours()))
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer"
        )}
      >
        <div className={cn(
          "sticky top-4 z-10 flex flex-col items-center justify-center p-1.5 rounded-lg shadow-sm font-black italic w-11 sm:w-12 text-center transition-all",
          hourServices.length > 0 
            ? (isSpecialHour ? "bg-amber-900/40 text-amber-500 border border-amber-500/30 text-[10px] md:text-xs" : "bg-blue-600 text-white shadow-blue-500/30 text-[10px] md:text-xs") 
            : (isSpecialHour ? "bg-amber-900/10 text-amber-600/60 border border-amber-500/20 text-xs" : "bg-white dark:bg-slate-800/80 backdrop-blur-md text-slate-700 dark:text-slate-300 border border-white/20 group-hover:border-blue-400/50 group-hover:text-blue-400 text-[10px] md:text-xs")
        )}>
          {String(hour).padStart(2, '0')}:00
        </div>
        {isSpecialHour && (
          <span className="text-[8px] font-extrabold uppercase bg-amber-900/30 text-amber-400 px-1.5 py-0.5 rounded-full mt-2 tracking-tighter whitespace-nowrap">
            Especial
          </span>
        )}
      </div>

      {/* Cards Column */}
      <div className={cn(
        "flex flex-col min-w-0 px-2 sm:px-4 transition-all h-full border-b border-white/20",
        hourServices.length > 0 ? "py-4 gap-3" : "py-0 justify-center"
      )}>
        {hourServices.length > 0 ? (
          <>
            <div className="flex flex-col gap-3 w-full">
              {(() => {
                const isColetaFn = isColetaService;
                const isEntregaFn = (s: any) => s.type === 'coleta_entrega' && s.is_delivery;

                const coletas = hourServices.filter(isColetaFn);
                const entregas = hourServices.filter(isEntregaFn);
                const others = hourServices.filter(s => !isColetaFn(s) && !isEntregaFn(s));

                return (
                  <>
                    {coletas.length > 0 && (
                      <RotaCard
                        type="coleta"
                        services={coletas}
                        allServices={services}
                        clients={clients}
                        teamMembers={team}
                        onChangeTeam={(groupedServices) => {
                          setServicesToChangeTeam(groupedServices);
                          setTempSelectedTeamId(groupedServices[0].team_member_id || null);
                        }}
                        onWhatsApp={(phone: string, message: string) => {
                          const link = getWhatsAppLink(phone, encodeURIComponent(message));
                          if (!link) {
                            toast.error('Técnico/Motorista sem telefone cadastrado.');
                            return;
                          }
                          window.open(link, '_blank');
                        }}
                        onFinishRoute={(groupedServices) => {
                          const firstDt = groupedServices[0]?.scheduled_at ? new Date(groupedServices[0].scheduled_at) : new Date();
                          setRouteToBaixa({ type: 'coleta', routeKey: format(firstDt, 'yyyy-MM-dd HH:mm') });
                        }}
                        highlighted={coletas.some(s => highlightedServiceId === s.id)}
                      />
                    )}
                    {entregas.length > 0 && (
                      <RotaCard
                        type="entrega"
                        services={entregas}
                        allServices={services}
                        clients={clients}
                        teamMembers={team}
                        onChangeTeam={(groupedServices) => {
                          setServicesToChangeTeam(groupedServices);
                          setTempSelectedTeamId(groupedServices[0].team_member_id || null);
                        }}
                        onWhatsApp={(phone: string, message: string) => {
                          const link = getWhatsAppLink(phone, encodeURIComponent(message));
                          if (!link) {
                            toast.error('Técnico/Motorista sem telefone cadastrado.');
                            return;
                          }
                          window.open(link, '_blank');
                        }}
                        onFinishRoute={(groupedServices) => {
                          const firstDt = groupedServices[0]?.scheduled_at ? new Date(groupedServices[0].scheduled_at) : new Date();
                          setRouteToBaixa({ type: 'entrega', routeKey: format(firstDt, 'yyyy-MM-dd HH:mm') });
                        }}
                        highlighted={entregas.some(s => highlightedServiceId === s.id)}
                      />
                    )}
                    {others.map(service => {
                      const client = clients.find(c => c.id === service.client_id);
                      const teamMember = team.find(t => t.id === service.team_member_id);
                      return (
                        <ServiceCard
                          key={service.id}
                          service={{ ...service, has_conflict: service.id !== undefined ? conflictServiceIds.has(service.id) : false }}
                          client={client}
                          teamMember={teamMember}
                          isCopied={copiedServiceId === service.id}
                          highlighted={highlightedServiceId === service.id || searchParams.get('service') === String(service.id)}
                          onWhatsApp={handleSendWhatsApp}
                          onCopy={handleCopyMessage}
                          onFinish={handleStartComplete}
                          onReceipt={handleOpenReceipt}
                          onEditClient={setIdToEditClient}
                          onEditService={handleInitiateServiceAction}
                          onChangeTeam={(s) => {
                            setServiceToChangeTeam(s);
                            setTempSelectedTeamId(s.team_member_id || null);
                          }}
                          onReschedule={refresh}
                          onRework={setSelectedServiceForRework}
                          onFinishRework={setSelectedServiceToFinish}
                        />
                      );
                    })}
                  </>
                );
              })()}
            </div>
            <div 
              onClick={() => {
                if (isPastDate(currentDate)) {
                  setIsPastDateBlockedModalOpen(true);
                } else {
                  setSelectedSlot({ hour, date: currentDate });
                  setIsSelectionModalOpen(true);
                }
              }}
              className="flex items-center justify-center sm:justify-start w-full cursor-pointer mt-1 opacity-60 hover:opacity-100 transition-opacity"
            >
              <div className="border-2 border-dashed border-white/20 hover:border-blue-500/50 rounded-xl px-4 py-2.5 text-slate-700 dark:text-slate-300 hover:text-blue-400 italic font-bold text-[10px] uppercase tracking-widest flex items-center gap-2 transition-colors">
                <Plus size={14} /> Adicionar outro neste horário
              </div>
            </div>
          </>
        ) : (() => {
          const isSlotPast = isPastDate(currentDate) || (isSameDay(currentDate, new Date()) && hour < new Date().getHours());
          return (
          <div 
            onClick={() => {
              if (isSlotPast) return;
              setSelectedSlot({ hour, date: currentDate });
              setIsSelectionModalOpen(true);
            }}
            title={isSlotPast ? 'Horário já encerrado' : 'Agendar neste horário'}
            className={cn(
              "flex items-center justify-center sm:justify-start w-full h-full py-2",
              isSlotPast ? "opacity-40 cursor-not-allowed" : "cursor-pointer group/empty"
            )}
          >
            <div className={cn(
              "border border-transparent rounded-xl px-4 py-2 text-slate-700 dark:text-slate-300 italic font-bold text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all w-full sm:w-auto",
              !isSlotPast && "group-hover/empty:border-white/20 group-hover/empty:bg-slate-700/60"
            )}>
              <CalendarIcon size={12} className={isSlotPast ? "text-slate-500" : "group-hover/empty:text-blue-400"} />
              <span className={isSlotPast ? "text-slate-500 line-through" : "group-hover/empty:text-slate-700 dark:text-slate-300"}>
                {isSlotPast ? 'Horário Encerrado' : 'Horário Livre'}
              </span>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  </div>
  );
  });
  })()}
  </div>
  </div>
 ) : view === 'week' ? (
 /* Weekly Grid View */
 <div className="flex-1 min-h-0 overflow-y-auto pr-1 custom-scrollbar grid grid-cols-1 md:grid-cols-7 gap-2">
 {eachDayOfInterval({
 start: startOfWeek(currentDate, { locale: ptBR }),
 end: endOfWeek(currentDate, { locale: ptBR })
 }).map((day, idx) => {
 const dayServices = getDayServices(day).sort((a,b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
 const isToday = isSameDay(day, new Date());
 
 return (
 <div key={idx} className={cn(
 "flex flex-col gap-2 p-1 md:p-2 rounded-xl border transition-all min-w-0",
 isToday ? "bg-blue-900/40 border-blue-500/30 " : "bg-white dark:bg-slate-800/80 backdrop-blur-md border-white/20 ",
 highlightedDate && isSameDay(day, highlightedDate) && "animate-blink-day ring-4 ring-blue-500 rounded-2xl z-10"
 )}>
 <div className="text-center py-2 border-b border-white/20 ">
 <p className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-tighter">{format(day, 'EEEE', { locale: ptBR })}</p>
 <p className={cn("text-xl font-black", isToday ? "text-blue-600" : "text-white ")}>{format(day, 'd')}</p>
 </div>
 
 <div className="flex-1 space-y-2 overflow-y-auto max-h-[600px] custom-scrollbar">
 {dayServices.length > 0 ? (
 (() => {
   const groupedWeekServices = dayServices.reduce((acc: any[], curr) => {
     const isColeta = curr.type === 'coleta_entrega' && !curr.is_delivery;
     const isEntrega = curr.type === 'coleta_entrega' && curr.is_delivery;
     const time = format(new Date(curr.scheduled_at), 'HH:mm');
     const isDone = curr.status === 'concluido' || (!curr.is_delivery && curr.status === 'na_lavanderia');

     if (isColeta || isEntrega) {
       const existingGroup = acc.find(g => g.time === time && g.isColeta === isColeta && g.isEntrega === isEntrega);
       if (existingGroup) {
         existingGroup.count++;
         existingGroup.allConcluido = existingGroup.allConcluido && isDone;
         return acc;
       }
       acc.push({ ...curr, isGroup: true, count: 1, isColeta, isEntrega, time, originalId: curr.id, allConcluido: isDone });
     } else {
       acc.push({ ...curr, isGroup: false });
     }
     return acc;
   }, []);

   return groupedWeekServices.map(service => {
   const client = clients.find(c => c.id === service.client_id);
   const isRework = !!service.rework_reason;
   
   if (service.isGroup) {
     return (
       <div id={`service-card-${service.originalId}`}
       key={`group-${service.originalId}`} 
       onClick={() => {
         setAgendaDate(day);
         setAgendaView('day');
       }}
       className={cn(
        "text-[10px] px-2 py-1.5 rounded-lg border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md shadow-[0_2px_4px_rgba(0,0,0,0.02)] font-black truncate transition-transform hover:scale-[1.02] cursor-pointer",
        service.allConcluido ? "text-emerald-500 bg-emerald-900/20 border-emerald-500/30" :
        service.isColeta ? "text-teal-400 bg-teal-900/20 border-teal-500/30" :
        "text-fuchsia-400 bg-fuchsia-900/20 border-fuchsia-500/30"
        )}
        >
       {service.time} {service.isColeta ? (service.allConcluido ? 'COLETAS REALIZADAS' : 'COLETAS AGENDADAS') : (service.allConcluido ? 'ENTREGAS REALIZADAS' : 'ENTREGAS AGENDADAS')}
       {service.count > 1 && <span className="ml-1 opacity-70">({service.count})</span>}
       </div>
     );
   }
   
   return (
   <div id={`service-card-${service.id}`}
                                  key={service.id} 
                                  onClick={() => {
                                    setAgendaDate(day);
                                    setAgendaView('day');
                                  }}
                                  className={cn(
   "p-3 rounded-xl border text-left cursor-pointer hover:shadow-md transition-all group relative min-w-0 flex flex-col",
   (service.status === 'concluido' && isRework) ? "bg-amber-500/10 border-amber-300 animate-pulse ring-[1.5px] ring-amber-400 ring-offset-1 " :
   service.status === 'concluido' ? "bg-slate-700/60 backdrop-blur-md border-white/20 " : 
   (service.status === 'retrabalho_agendado') ? "bg-red-900/20 border-red-500/30 animate-pulse ring-1 ring-red-300" :
   "bg-white/10 border-slate-300 "
   )}
   title={
      (service.status === 'concluido' && isRework) ? "Retrabalho Concluído" :
      service.status === 'concluido' ? "Concluído" :
      (service.status === 'retrabalho_agendado') ? "Retrabalho Pendente" :
      "Agendado"
    }
   >
   <div className="flex justify-between items-start mb-1 flex-wrap gap-1">
   <span className={cn(
   "text-[10px] font-black whitespace-nowrap",
   (service.status === 'retrabalho_agendado') ? "text-red-600" : 
   (service.status === 'concluido' && isRework) ? "text-amber-600 " :
   "text-blue-600 "
   )}>{format(new Date(service.scheduled_at), 'HH:mm')}
   {service.id !== undefined && conflictServiceIds.has(service.id) && <span className="ml-1 w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse inline-block" />}
   </span>
   <div className="flex gap-1 shrink-0">
   {service.status === 'concluido' && !isRework && <ThumbsUp size={12} className="text-emerald-500" />}
   {(service.status === 'concluido' && isRework) && <RotateCcw size={12} className="text-amber-500 animate-pulse" />}
   {(service.status === 'retrabalho_agendado') && <RotateCcw size={12} className="text-red-500" />}
   </div>
   </div>
   <p className={cn(
   "text-xs font-bold break-words",
   (service.status === 'concluido' && isRework) ? "text-amber-950 font-extrabold" : "text-white "
   )}>{client?.name || 'Cliente'}</p>
   {isRework && (
   <div className={cn(
   "my-2 p-2 rounded-lg border",
   (service.status === 'retrabalho_agendado') ? "bg-red-900/20/50 border-red-100 " : 
   (service.status === 'concluido' && isRework) ? "bg-amber-900/20/50 border-amber-500/30 " :
   "bg-white/10 border-slate-400 "
   )}>
   <p className={cn("text-[10px] font-black uppercase italic mb-1", 
   (service.status === 'retrabalho_agendado') ? "text-red-700" : 
   (service.status === 'concluido' && isRework) ? "text-amber-700 " : 
   "text-slate-800 dark:text-slate-200 "
   )}>Itens & Motivo</p>
   <div className="flex flex-wrap gap-1 mb-1.5">
   {service.items.map(item => (
   <span key={item.id} className={cn(
   "text-[8px] px-1 py-0.5 rounded font-black italic break-words max-w-full text-center",
   (service.status === 'retrabalho_agendado') ? "bg-white dark:bg-slate-800/80 backdrop-blur-md text-red-600" : 
   (service.status === 'concluido' && isRework) ? "bg-amber-900/200 text-white border border-amber-300" : 
   "bg-slate-400 text-white"
   )}>
   {item.description}
   </span>
   ))}
   </div>
   <p className={cn("text-[11px] font-bold leading-tight italic break-words", (service.status === 'retrabalho_agendado') ? "text-red-900 " : (service.status === 'concluido' && isRework) ? "text-amber-950 " : "text-white ")}>
   "{service.rework_reason}"
   </p>
   </div>
   )}
   <p className="text-[10px] text-slate-700 dark:text-slate-300 uppercase font-black truncate break-words">{service.type}</p>
   <div className="mt-2 flex flex-col justify-between items-start sm:flex-row sm:items-center text-[10px] font-black gap-1">
   <span className={cn(
   "whitespace-nowrap",
   (service.status === 'concluido' && isRework) ? "text-amber-800 font-extrabold" : "text-white "
   )}>R$ {formatCurrency(service.total_price)}</span>
   {service.team_member_id ? (
   <span 
   onClick={(e) => {
   e.stopPropagation();
   if (service.status !== 'concluido') {
   setServiceToChangeTeam(service);
   setTempSelectedTeamId(service.team_member_id);
   }
   }}
   className={cn(
   service.status !== 'concluido' ? "cursor-pointer hover:underline decoration-dotted" : "opacity-60 cursor-default",
   (service.status === 'retrabalho_agendado') ? "text-red-600" : 
   (service.status === 'concluido' && isRework) ? "text-amber-600 font-extrabold animate-pulse" :
   "text-blue-600 "
   )}
   >
   👤 {team.find(t => t.id === service.team_member_id)?.name.split(' ')[0]}
   </span>
   ) : (
   <span 
   onClick={(e) => {
   e.stopPropagation();
   if (service.status !== 'concluido') {
   setServiceToChangeTeam(service);
   setTempSelectedTeamId(null);
   }
   }}
   className={cn(
   "text-slate-700 dark:text-slate-300 font-bold",
   service.status !== 'concluido' ? "cursor-pointer hover:text-blue-600 transition-colors" : "opacity-50 cursor-default"
   )}
   >
   👤 +
   </span>
   )}
   </div>
   {(service.status === 'retrabalho_agendado') && (
   <div className="absolute top-1 right-1">
   <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping" />
   </div>
   )}
   </div>
   );
   });
 })()
  ) : (
  <div className="h-full flex items-center justify-center opacity-20 py-10">
  <CalendarIcon size={24} />
  </div>
  )}
  </div>
  
  <button 
  onClick={() => {
  setAgendaDate(day);
  setAgendaView('day');
  }}
  className="text-[10px] font-bold text-center py-2 text-slate-700 dark:text-slate-300 hover:text-blue-600 uppercase tracking-widest"
  >
  Ver Detalhes
  </button>
  </div>
  );
  })}
  </div>
  ) : (
  <>
  {/* Monthly Grid View - Responsive Optimization */}
  <div className={cn(
  "bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-2xl md:rounded-[2.5rem] overflow-hidden shadow-sm",
  view === 'month' ? "lg:flex-grow lg:flex lg:flex-col lg:overflow-hidden min-h-0" : ""
  )}>
  <div className="grid grid-cols-7 bg-slate-700/60 backdrop-blur-md border-b border-white/20 shrink-0">
  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, i) => (
  <div key={i} className="p-2 md:p-3 text-center text-[8px] md:text-[10px] font-black uppercase text-slate-700 dark:text-slate-300">
  <span className="hidden md:inline">{day}</span>
  <span className="md:hidden">{day.charAt(0)}</span>
  </div>
  ))}
  </div>
  <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 border-l border-t border-transparent lg:flex-grow lg:auto-rows-[minmax(90px,auto)]">
  {eachDayOfInterval({
  start: startOfWeek(startOfMonth(currentDate), { locale: ptBR }),
  end: endOfWeek(endOfMonth(currentDate), { locale: ptBR })
  }).map((day, idx) => {
  const dayServices = getDayServices(day);
  const isToday = isSameDay(day, new Date());
  const isCurrentMonth = day.getMonth() === currentDate.getMonth();
  
  return (
  <div 
  key={idx} 
  className={cn(
  "min-h-[70px] md:min-h-[90px] lg:min-h-[90px] lg:h-auto p-1 md:p-2 bg-white dark:bg-slate-800/80 backdrop-blur-md flex flex-col gap-1 transition-all hover:bg-slate-700/60 backdrop-blur-md group relative cursor-pointer min-w-0",
  !isCurrentMonth && "opacity-20 grayscale",
  isToday && "bg-blue-900/40/30 ",
  highlightedDate && isSameDay(day, highlightedDate) && "animate-blink-day ring-4 ring-blue-500 rounded-2xl z-10"
  )}
  onClick={() => {
  setAgendaDate(day);
  setAgendaView('day');
  }}
  >
  <div className="flex justify-between items-center mb-0.5 md:mb-1">
  <span className={cn(
  "text-xs md:text-sm font-black w-5 h-5 md:w-7 md:h-7 flex items-center justify-center rounded-lg",
  isCurrentMonth ? "text-white " : "text-slate-700 dark:text-slate-300 ",
  isToday && "bg-blue-900 text-white shadow-lg shadow-blue-500/20"
  )}>
  {format(day, 'd')}
  </span>
  {dayServices.length > 0 && (
  <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-blue-900 md:hidden" />
  )}
  </div>
 <div className="hidden md:flex flex-1 flex-col gap-1.5 min-w-0">
 {(() => {
   const groupedMonthServices = dayServices.reduce((acc: any[], curr) => {
     const isColeta = curr.type === 'coleta_entrega' && !curr.is_delivery;
     const isEntrega = curr.type === 'coleta_entrega' && curr.is_delivery;
     const time = format(new Date(curr.scheduled_at), 'HH:mm');
     const isDone = curr.status === 'concluido' || (!curr.is_delivery && curr.status === 'na_lavanderia');

     if (isColeta || isEntrega) {
       const existingGroup = acc.find(g => g.time === time && g.isColeta === isColeta && g.isEntrega === isEntrega);
       if (existingGroup) {
         existingGroup.count++;
         existingGroup.allConcluido = existingGroup.allConcluido && isDone;
         return acc;
       }
       acc.push({ ...curr, count: 1, isColeta, isEntrega, time, originalId: curr.id, allConcluido: isDone });
     } else {
       acc.push({ ...curr, count: 1, isColeta: false, isEntrega: false, time, originalId: curr.id, allConcluido: isDone });
     }
     return acc;
   }, []);

   return groupedMonthServices.map(service => {
     const client = clients.find(c => c.id === service.client_id);
     const isRework = !!service.rework_reason;
     return (
     <div id={`service-card-${service.originalId}`}
     key={service.originalId} 
     className={cn(
      "text-[10px] px-2 py-1.5 rounded-lg border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md shadow-[0_2px_4px_rgba(0,0,0,0.02)] font-black truncate transition-transform hover:scale-[1.02]",
      (service.status === 'concluido' && isRework) ? "text-amber-600 animate-pulse" :
      service.allConcluido ? "text-emerald-500 bg-emerald-900/20 border-emerald-500/30" :
      service.status === 'concluido' && !service.isColeta && !service.isEntrega ? "text-emerald-600" : 
      (service.status === 'retrabalho_agendado') ? "text-red-600 animate-pulse" :
      service.isColeta ? "text-teal-400 bg-teal-900/20 border-teal-500/30" :
      service.isEntrega ? "text-fuchsia-400 bg-fuchsia-900/20 border-fuchsia-500/30" :
      "text-blue-600"
      )}
      title={
        (service.status === 'concluido' && isRework) ? "Retrabalho Concluído" :
        service.allConcluido ? "Concluído" :
        (service.status === 'retrabalho_agendado') ? "Retrabalho Pendente" :
        service.isColeta ? "Coletas Agendadas" :
        service.isEntrega ? "Entregas Agendadas" :
        "Agendado"
      }
      >
     {service.time} {service.isColeta ? (service.allConcluido ? 'COLETAS REALIZADAS' : 'COLETAS AGENDADAS') : service.isEntrega ? (service.allConcluido ? 'ENTREGAS REALIZADAS' : 'ENTREGAS AGENDADAS') : client?.name}
     {service.count > 1 && <span className="ml-1 opacity-70">({service.count})</span>}
     {service.originalId !== undefined && conflictServiceIds.has(service.originalId) && (
     <span className="ml-1 inline-block w-1 h-1 bg-red-600 rounded-full animate-pulse" />
     )}
     </div>
     );
   });
 })()}
 </div>

 {/* Mobile View Indicators (Simplified to avoid cutting/overlap) */}
 <div className="md:hidden flex flex-col gap-0.5 mt-auto">
 <div className="flex gap-0.5 flex-wrap">
 {dayServices.map((s, i) => {
 const isRwk = !!s.rework_reason;
 return (
 <div key={i} className={cn(
 "w-1.5 h-1.5 rounded-full shadow-sm shrink-0",
 (s.status === 'concluido' && isRwk) ? "bg-amber-400 animate-pulse" : s.status === 'concluido' ? "bg-emerald-500" : (s.status === 'retrabalho_agendado') ? "bg-red-600" : "bg-blue-500"
 )} />
 );
 })}
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </div>

 {/* Legenda de bolinhas no celular */}
 <div className="md:hidden mt-4 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 p-4 rounded-2xl shadow-sm flex flex-col gap-2">
 <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 ">
 Legenda de Status (Bolinhas)
 </h4>
 <div className="grid grid-cols-2 gap-2">
 <div className="flex items-center gap-1.5">
 <span className="w-2 h-2 rounded-full bg-blue-500 shadow-sm" />
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-tight">Agendado</span>
 </div>
 <div className="flex items-center gap-1.5">
 <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm" />
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-tight">Concluído</span>
 </div>
 <div className="flex items-center gap-1.5">
 <span className="w-2 h-2 rounded-full bg-red-600 shadow-sm" />
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-tight">Retrabalho</span>
 </div>
 <div className="flex items-center gap-1.5">
 <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-sm" />
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-tight">Retr. Concl.</span>
 </div>
 </div>
 </div>
 </>
 )}
 </div>

      <EditClientConfirmationModal
        isOpen={!!idToEditClient}
        onClose={() => setIdToEditClient(null)}
        idToEditClient={idToEditClient}
        clients={clients}
        setInitialClientForNewOrcamento={setInitialClientForNewOrcamento}
        setIsNewOrcamentoOpen={setIsNewOrcamentoOpen}
        setIdToEditClient={setIdToEditClient}
        navigate={navigate}
      />

 {/* Team Change Modal */}
 <Modal 
 isOpen={!!serviceToChangeTeam || !!servicesToChangeTeam} 
 onClose={() => {
   setServiceToChangeTeam(null);
   setServicesToChangeTeam(null);
 }}
 title={servicesToChangeTeam ? "Definir Técnico da Rota" : "Definir Técnico"}
 >
 <div className="p-6 md:p-8 space-y-6">
 <p className="text-slate-700 dark:text-slate-300 text-sm italic font-medium leading-relaxed">
   {servicesToChangeTeam 
     ? "Selecione o membro da equipe que será responsável por TODOS os serviços desta Rota."
     : "Selecione o membro da equipe responsável por este serviço."}
 </p>
 <div className="space-y-4">
 <p className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest italic">Selecione o novo técnico:</p>
 <div className="grid grid-cols-1 gap-2 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
 {team.filter(m => m.role === 'tecnico' && m.active).map(member => (
 <button
 key={member.id}
 onClick={() => setTempSelectedTeamId(member.id!)}
 className={cn(
 "flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left w-full",
 tempSelectedTeamId === member.id 
 ? "border-blue-900 bg-blue-900/40 text-blue-900 font-bold" 
 : "border-white/20 hover:border-blue-500/30 text-slate-700 dark:text-slate-300 "
 )}
 >
 <div className="flex items-center gap-3">
 <div className={cn(
 "w-10 h-10 rounded-full flex items-center justify-center font-black",
 tempSelectedTeamId === member.id ? "bg-blue-900 text-white" : "bg-white/10 text-slate-700 dark:text-slate-300"
 )}>
 {member.name.charAt(0)}
 </div>
 <span>{member.name}</span>
 </div>
 {tempSelectedTeamId === member.id && <CheckCircle2 size={20} />}
 </button>
 ))}
 </div>
 </div>

 <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/20 ">
 <Button 
 variant="ghost" 
 onClick={() => {
   setServiceToChangeTeam(null);
   setServicesToChangeTeam(null);
 }} 
 className="flex-1 py-4 font-black uppercase tracking-widest text-[10px]"
 >
 Cancelar
 </Button>
 <Button 
 onClick={confirmTeamSwap}
 disabled={!tempSelectedTeamId}
 className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] bg-blue-900 text-white shadow-lg shadow-blue-500/20 disabled:opacity-50"
 >
 Definir Técnico
 </Button>
 </div>
 </div>
 </Modal>

 {/* Centered Copied Message Overlay */}
 <AnimatePresence>
 {copiedServiceId && (
 <motion.div 
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[100] flex items-center justify-center bg-white dark:bg-slate-800/80 backdrop-blur-sm p-4"
 >
 <motion.div 
 initial={{ scale: 0.5, y: 40 }}
 animate={{ scale: 1, y: 0 }}
 exit={{ scale: 0.5, y: -40 }}
 className="bg-white dark:bg-slate-800/80 backdrop-blur-md text-white px-8 md:px-16 py-10 md:py-12 rounded-[2rem] md:rounded-[3rem] shadow-[0_32px_64px_-15px_rgba(0,0,0,0.3)] border border-white/50 flex flex-col items-center gap-6 relative overflow-hidden"
 >
 <div className="absolute top-0 left-0 right-0 h-24 md:h-32 bg-linear-to-b from-blue-50/50 to-transparent pointer-events-none" />
 
 <div className="w-20 h-20 md:w-24 md:h-24 bg-blue-900 text-white rounded-full flex items-center justify-center shadow-2xl relative">
 <motion.div 
 initial={{ scale: 0 }}
 animate={{ scale: 1.5, opacity: 0 }}
 transition={{ repeat: Infinity, duration: 1.5 }}
 className="absolute inset-0 bg-blue-900 rounded-full"
 />
 <Copy size={32} className="md:size-10 relative z-10" />
 </div>
 
 <div className="text-center space-y-1">
 <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter italic">Copiado!</h2>
 <p className="text-slate-700 dark:text-slate-300 font-bold text-base md:text-lg">Texto pronto para envio.</p>
 </div>
 
 <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
 <motion.div 
 initial={{ width: "100%" }}
 animate={{ width: "0%" }}
 transition={{ duration: 2, ease: "linear" }}
 className="h-full bg-blue-900"
 />
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>

 {/* Service Finish Confirmation Overlay */}
 <AnimatePresence>
 {finishingServiceId && (
 <motion.div 
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[110] flex items-center justify-center bg-white dark:bg-slate-800/80 backdrop-blur-md p-4"
 >
 <motion.div 
 initial={{ scale: 0.8, y: 20 }}
 animate={{ scale: 1, y: 0 }}
 exit={{ scale: 0.8, y: 20 }}
 className="bg-white dark:bg-slate-800/80 backdrop-blur-md p-6 md:p-12 rounded-[2rem] md:rounded-[3.5rem] shadow-2xl border border-white/20 max-w-lg w-full text-center relative overflow-hidden mx-4"
 >
 <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-transparent via-blue-500 to-transparent opacity-50" />
 
 <div className="w-16 h-16 md:w-20 md:h-20 bg-blue-900/40 text-blue-600 rounded-2xl md:rounded-3xl flex items-center justify-center mx-auto mb-6 md:mb-8 shadow-inner">
 <CheckCircle2 size={32} className="md:size-10" />
 </div>

 <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter italic mb-3">
 Finalizar serviço?
 </h2>
 {(() => {
   const finSvc = services.find(s => s.id === finishingServiceId);
   const finClient = finSvc ? clients.find(c => String(c.id) === String(finSvc.client_id)) : null;
   if (!finSvc) return null;
   return (
     <div className="mb-5 p-3.5 rounded-2xl bg-slate-900/60 border border-white/15 text-left space-y-1.5">
       <div className="flex items-center justify-between gap-2">
         <span className="font-black text-white text-sm">{finClient?.name || 'Cliente'}</span>
         <span className="font-black text-sky-300 text-sm tabular-nums">R$ {formatCurrency(finSvc.total_price)}</span>
       </div>
       {finSvc.items && finSvc.items.length > 0 && (
         <p className="text-xs text-slate-300 line-clamp-2">
           {finSvc.items.map(it => it.description || it.type).join(' • ')}
         </p>
       )}
     </div>
   );
 })()}
 <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mb-5 px-2 md:px-4">
 Esta ação marcará o serviço como concluído e não poderá ser desfeita.
 </p>

 {/* Payment selection fields */}
 <div className="mb-8 text-left border-t border-white/20 pt-6">
 <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-3">
 Forma de Pagamento Final *
 </label>
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
 className={cn(
 "py-3 px-3 rounded-xl text-[11px] font-black uppercase tracking-wide border-2 transition-all flex items-center justify-center gap-2 cursor-pointer",
 paymentMethod === method.value
 ? method.value === 'fiado'
   ? "border-amber-400 bg-amber-600/30 text-amber-200"
   : "border-blue-400 bg-blue-600/30 text-white"
 : "border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md text-slate-700 dark:text-slate-300 hover:border-slate-300"
 )}
 onClick={() => {
 setPaymentMethod(method.value);
 if (method.value !== 'CRÉDITO') {
 setInstallments(1);
 }
 }}
 >
 {method.label}
 </button>
 ))}
 </div>

 {paymentMethod === 'CRÉDITO' && (
 <div className="mt-4 animate-in fade-in slide-in-from-top-1 duration-250">
 <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-2">
 Número de Parcelas (Vezes) *
 </label>
 <select
 value={installments}
 onChange={(e) => setInstallments(Number(e.target.value))}
 className="w-full p-3 bg-white dark:bg-slate-800/80 backdrop-blur-md border-2 border-white/20 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-blue-900"
 >
 {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
 <option key={n} value={n}>
 {n}x {n === 1 ? 'sem juros' : 'vez(es)'}
 </option>
 ))}
 </select>
 </div>
 )}
               {!paymentMethod && (
 <p className="text-[10px] text-red-500 font-bold mt-2 animate-pulse">
 * Selecione a forma de pagamento para poder finalizar.
 </p>
 )}
 </div>

 <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
 <Button 
 variant="outline" 
 className="flex-1 h-12 md:h-14 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest border-2"
 onClick={() => setFinishingServiceId(null)}
 >
 Cancelar
 </Button>
 <Button 
 className="flex-1 h-12 md:h-14 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest bg-blue-900 shadow-[0_8px_20px_-5px_rgba(30,27,75,0.5)] hover:shadow-[0_12px_25px_-5px_rgba(30,27,75,0.6)] active:scale-95 transition-all text-white disabled:opacity-40 disabled:pointer-events-none"
 onClick={confirmFinish}
 disabled={!paymentMethod}
 >
 Sim, Finalizar
 </Button>
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>

 {/* Service Finish Success Overlay */}
 <AnimatePresence>
 {showFinishSuccess && (
 <motion.div 
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[120] flex items-center justify-center bg-blue-900/40 backdrop-blur-xl"
 >
 <motion.div 
 initial={{ scale: 0.5, rotate: -5 }}
 animate={{ scale: 1, rotate: 0 }}
 exit={{ scale: 0.5, rotate: 5 }}
 className="bg-white dark:bg-slate-800/80 backdrop-blur-md p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] shadow-[0_40px_80px_-15px_rgba(0,0,0,0.5)] border border-white/30 flex flex-col items-center gap-6 md:gap-8 text-center max-w-sm mx-4"
 >
 <div className="relative">
 <motion.div 
 initial={{ scale: 0.5, opacity: 0 }}
 animate={{ scale: 1.5, opacity: 1 }}
 transition={{ repeat: Infinity, duration: 2, ease: "easeOut" }}
 className="absolute inset-0 bg-emerald-100 rounded-full"
 />
 <div className="w-20 h-20 md:w-24 md:h-24 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-xl relative z-10">
 <CheckCircle2 size={40} className="md:size-48" />
 </div>
 </div>
 
 <div className="space-y-2 md:space-y-3">
 <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter italic">
 Serviço Finalizado
 </h2>
 <p className="text-emerald-600 text-lg md:text-xl font-black italic tracking-widest uppercase">
 Obrigado!
 </p>
 </div>

 <div className="w-16 h-1 bg-white/10 rounded-full" />
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>

 <Modal
 isOpen={isSelectionModalOpen}
 onClose={() => setIsSelectionModalOpen(false)}
 title="Agendar Serviço"
 size="md"
 >
 {selectedSlot && (
 <AgendaSelectionModal 
 selectedDate={selectedSlot.date}
 selectedHour={selectedSlot.hour}
 onSuccess={() => {
 setIsSelectionModalOpen(false);
 refresh();
 }}
 onCancel={() => setIsSelectionModalOpen(false)}
 onOpenNewClient={(client) => {
 setIsSelectionModalOpen(false);
 setPreSelectedDate(selectedSlot.date);
 if (client) setInitialClientForNewOrcamento(client);
 setIsNewOrcamentoOpen(true);
 }}
 />
 )}
 </Modal>
 
 <Modal 
 isOpen={isNewOrcamentoOpen} 
 onClose={() => {
 setIsNewOrcamentoOpen(false);
 setPreSelectedDate(null);
 setInitialClientForNewOrcamento(null);
 }} 
 title="Novo Orçamento de Limpeza de Estofados"
 size="2xl"
 >
 <NovoOrcamento 
 initialDate={preSelectedDate || undefined}
 preSelectedTime={selectedSlot?.hour ? `${String(selectedSlot.hour).padStart(2, '0')}:00` : undefined}
 initialClient={initialClientForNewOrcamento}
 onSuccess={() => { 
 setIsNewOrcamentoOpen(false); 
 setPreSelectedDate(null);
 setInitialClientForNewOrcamento(null);
 refresh(); 
 }}
 onCancel={() => {
 setIsNewOrcamentoOpen(false);
 setPreSelectedDate(null);
 setInitialClientForNewOrcamento(null);
 }}
 />
 </Modal>
 
 <Modal 
 isOpen={!!serviceToEdit} 
 onClose={() => {
 setServiceToEdit(null);
 }} 
 title={serviceToEdit?.status === 'orcamento' 
 ? `Editar Orçamento de ${serviceToEdit.type === 'lavagem' && serviceToEdit.items?.length > 0 && serviceToEdit.items.every((i: any) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}` 
 : `Editar Serviço de ${serviceToEdit?.type === 'lavagem' && serviceToEdit?.items?.length > 0 && serviceToEdit?.items.every((i: any) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}`
 }
 size="2xl"
 >
 {serviceToEdit && (
 <NovoOrcamento 
 initialService={serviceToEdit}
 onSuccess={() => { 
 setServiceToEdit(null);
 refresh(); 
 }}
 onCancel={() => {
 setServiceToEdit(null);
 }}
 />
 )}
 </Modal>
 
 <Modal
 isOpen={!!serviceActionChoice}
 onClose={() => setServiceActionChoice(null)}
 title={
 cancelStep === 'confirmation' 
 ? "Confirmar Cancelamento" 
 : cancelStep === 'reason' 
 ? "Motivo do Cancelamento" 
 : "Gerenciar Agendamento"
 }
 size="md"
 >
 {serviceActionChoice && (
 <div className="flex flex-col gap-5 p-2 font-sans">
 {/* Step 1: Decision */}
 {cancelStep === 'decision' && (
 <div className="flex flex-col gap-4 text-white ">
 <p className="text-sm font-medium leading-relaxed">
 O que você deseja fazer com este agendamento do cliente <strong className="text-blue-900 ">
 {clients.find(c => c.id === serviceActionChoice.client_id)?.name || 'Cliente'}
 </strong>?
 </p>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
 <button
 onClick={() => {
 setServiceToEdit(serviceActionChoice);
 setServiceActionChoice(null);
 }}
 className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border-2 border-indigo-200 bg-linear-to-b from-indigo-50/50 to-indigo-50/10 hover:border-indigo-500 transition-all text-left text-indigo-700 group shadow-sm active:scale-[0.98] cursor-pointer"
 >
 <div className="p-3 rounded-full bg-indigo-100 text-indigo-600 group-hover:scale-110 transition-transform">
 <Clock size={24} />
 </div>
 <div className="text-center">
 <span className="font-bold text-base block mb-1">Editar Pedido</span>
 <span className="text-xs text-slate-700 dark:text-slate-300 ">Modificar itens, preços, descontos ou data</span>
 </div>
 </button>

 <button
 onClick={() => {
 setCancelStep('reason');
 }}
 className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border-2 border-red-500/30 bg-linear-to-b from-red-50/50 to-red-50/10 hover:border-red-500 transition-all text-left text-red-700 group shadow-sm active:scale-[0.98] cursor-pointer"
 >
 <div className="p-3 rounded-full bg-red-100 text-red-600 group-hover:scale-110 transition-transform">
 <Trash2 size={24} />
 </div>
 <div className="text-center">
 <span className="font-bold text-base block mb-1 text-red-800 ">Cancelar Agendamento</span>
 <span className="text-xs text-slate-700 dark:text-slate-300 ">Marcar como cancelado (obrigatório justificar)</span>
 </div>
 </button>
 </div>
 <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-white/20 ">
 <Button
 variant="outline"
 onClick={() => setServiceActionChoice(null)}
 className="h-10 text-xs font-semibold px-4 text-slate-700 dark:text-slate-300 "
 >
 Sair
 </Button>
 </div>
 </div>
 )}

 {/* Step 2: Input Cancel Reason */}
 {cancelStep === 'reason' && (
 <div className="flex flex-col gap-4">
 <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200 ">
 Por favor, informe o <strong>motivo do cancelamento</strong>. Esta informação é obrigatória para fins de auditoria e histórico do cliente:
 </p>
 <div className="flex flex-col gap-1.5">
 <label htmlFor="cancel-reason-input-agenda" className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
 Motivo do Cancelamento <span className="text-red-500">*</span>
 </label>
 <textarea
 id="cancel-reason-input-agenda"
 rows={4}
 value={cancelReason}
 onChange={(e) => setCancelReason(e.target.value)}
 placeholder="Ex: Cliente solicitou reagendamento para outra data / Desistiu do serviço / Orçamento ficou acima do esperado..."
 className="w-full p-3 text-sm rounded-lg border border-slate-300 bg-white dark:bg-slate-800/80 backdrop-blur-md text-slate-850 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all resize-none shadow-inner"
 />
 <span className="text-[10px] text-slate-700 dark:text-slate-300 self-end">
 {cancelReason.trim().length} caracteres (mínimo de 5 caracteres)
 </span>
 </div>

 <div className="flex justify-between gap-2 mt-2 pt-4 border-t border-white/20 ">
 <Button
 variant="outline"
 onClick={() => {
 setCancelStep('decision');
 }}
 className="h-10 text-xs font-bold px-4 border border-slate-300"
 >
 Voltar
 </Button>
 <Button
 variant="primary"
 disabled={cancelReason.trim().length < 5}
 onClick={() => {
 setCancelStep('confirmation');
 }}
 className="h-10 text-xs font-bold px-4 bg-red-600 hover:bg-red-600 text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_2px_4px_rgba(220,38,38,0.2)]"
 >
 Continuar
 </Button>
 </div>
 </div>
 )}

 {/* Step 3: Final Cancel Confirmation */}
 {cancelStep === 'confirmation' && (
 <div className="flex flex-col gap-4">
 <div className="flex items-center gap-3 p-4 rounded-xl bg-red-900/20 border border-red-100 ">
 <div className="p-2 rounded-full bg-red-100 text-red-600 shrink-0">
 <AlertTriangle size={24} className="animate-pulse" />
 </div>
 <div>
 <h3 className="text-sm font-bold text-red-800 ">Cancelar realmente o pedido?</h3>
 <p className="text-xs text-red-700 mt-0.5">
 Esta ação atualizará o status do agendamento para <strong className="uppercase">Cancelado</strong>.
 </p>
 </div>
 </div>

 <div className="p-3.5 rounded-lg bg-slate-700/60 backdrop-blur-md border border-white/20 text-xs leading-relaxed text-slate-700 dark:text-slate-300 ">
 <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">Motivo inserido:</span>
 <p className="italic bg-white dark:bg-slate-800/80 backdrop-blur-md p-2.5 rounded border border-white/20 font-mono text-white ">
 "{cancelReason}"
 </p>
 </div>

 <div className="flex justify-between gap-2 mt-2 pt-4 border-t border-white/20 ">
 <Button
 variant="outline"
 onClick={() => {
 setCancelStep('reason');
 }}
 className="h-10 text-xs font-bold px-4 border border-slate-300"
 >
 Não, Voltar
 </Button>
 <Button
 variant="primary"
 onClick={async () => {
 if (serviceActionChoice && cancelReason.trim()) {
 await updateService(serviceActionChoice.id, {
 status: 'cancelado',
 cancel_reason: cancelReason.trim(),
 internal_notes: serviceActionChoice.internal_notes 
 ? `${serviceActionChoice.internal_notes}\n[Cancelamento em ${format(new Date(), 'dd/MM/yyyy HH:mm')}]: ${cancelReason.trim()}`
 : `[Cancelamento em ${format(new Date(), 'dd/MM/yyyy HH:mm')}]: ${cancelReason.trim()}`
 });
 setServiceActionChoice(null);
 setCancelReason('');
 refresh();
 }
 }}
 className="h-10 text-xs font-bold px-4 bg-red-600 hover:bg-red-700 text-white shadow-[0_3px_5px_rgba(220,38,38,0.3)] hover:scale-[1.01] transition-transform"
 >
 Sim, Cancelar o Pedido
 </Button>
 </div>
 </div>
 )}
 </div>
 )}
 </Modal>

 <Modal
 isOpen={selectedServiceForRework !== null}
 onClose={() => setSelectedServiceForRework(null)}
 title="Solicitação de Retrabalho"
 size="md"
 disableEmergency
 >
 {selectedServiceForRework && (
 <RetrabalhoModal
 service={selectedServiceForRework}
 clientName={clients.find(c => c.id === selectedServiceForRework.client_id)?.name || 'Cliente'}
 technicianName={team.find(t => t.id === selectedServiceForRework.team_member_id)?.name || 'Não atribuído'}
 onSuccess={() => {
 setSelectedServiceForRework(null);
 refresh();
 }}
 onCancel={() => setSelectedServiceForRework(null)}
 />
 )}
 </Modal>

 <Modal
 isOpen={selectedServiceToFinish !== null}
 onClose={() => setSelectedServiceToFinish(null)}
 title="Finalizar Retrabalho?"
 size="md"
 disableEmergency
 >
 <div className="relative overflow-hidden text-white" data-testid="finish-rework-modal-content">
 {/* Black Stripe / Ribbon */}
 <div className="absolute -top-6 -left-10 w-24 h-24 flex items-center justify-center">
 <div className="bg-slate-900 text-white text-[8px] font-black px-10 py-1 -rotate-45 shadow-lg uppercase tracking-widest">
 CORRETIVO
 </div>
 </div>

 <div className="p-8 text-center space-y-6 text-white">
 <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
 <ThumbsUp size={40} />
 </div>
 <div className="space-y-4">
 <h3 className="text-2xl font-black text-white uppercase tracking-tight">Finalizar retrabalho?</h3>
 
 <div className="text-left space-y-3">
 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-2xl border border-white/20 flex items-center gap-4">
 <div className="w-10 h-10 bg-blue-900/40 text-white rounded-xl flex items-center justify-center shrink-0">
 <User size={20} />
 </div>
 <div>
 <p className="text-[10px] font-black uppercase text-white leading-none mb-1">Técnico Responsável</p>
 <p className="text-base font-bold text-white">
 {team.find(t => t.id === selectedServiceToFinish?.team_member_id)?.name || 'Não atribuído'}
 </p>
 </div>
 </div>

 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-2xl border border-white/20">
 <p className="text-[10px] font-black uppercase text-white mb-2">Itens em Retrabalho</p>
 <div className="flex flex-wrap gap-1.5">
 {selectedServiceToFinish?.items.map((item: any) => (
 <span key={item.id} className="text-xs bg-slate-800/80 backdrop-blur-md border border-white/20 px-3 py-1 rounded-lg text-white font-bold shadow-sm">
 {item.description}
 </span>
 ))}
 </div>
 </div>

 <div className="p-4 bg-red-600 rounded-2xl border border-red-500 shadow-sm">
 <p className="text-[10px] font-black uppercase text-white mb-1">Motivo do Cliente</p>
 <p className="text-sm text-white italic font-bold leading-relaxed">
 "{selectedServiceToFinish?.rework_reason}"
 </p>
 </div>

 <div className="mt-4 p-4 bg-emerald-900/40 backdrop-blur-md border border-emerald-400/40 rounded-2xl flex flex-col gap-1.5 text-left animate-in fade-in duration-250">
 <p className="text-xs font-black uppercase text-white">
 Retrabalho de Garantia (Sem Custos) ✓
 </p>
 <p className="text-xs font-bold text-white leading-relaxed">
 Este é um agendamento corretivo em garantia. A finalização deste retrabalho não gera nova cobrança ao cliente e será encerrado sem custo adicional.
 </p>
 </div>
 </div>
 </div>
 <div className="flex gap-4 pt-4">
 <Button variant="outline" className="flex-1 py-4 text-sm font-bold text-white dark:text-white rounded-2xl" onClick={() => setSelectedServiceToFinish(null)}>Voltar</Button>
 <Button aria-label="Concluir"  
 variant="primary" 
 className="flex-1 py-4 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 border-none rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2" 
 onClick={handleFinishRework}
 > <CheckCircle2 size={18} /> Sim, concluir
 </Button>
 </div>
 </div>
 </div>
 </Modal>

 <Modal
 isOpen={isPastDateBlockedModalOpen}
 onClose={() => setIsPastDateBlockedModalOpen(false)}
 title="Operação Bloqueada"
 size="md"
 backdropClassName="blocked-operation-backdrop"
 >
 <div className="p-8 text-center space-y-6">
 <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
 <CalendarIcon size={40} className="stroke-[2.5]" />
 </div>
 
 <div className="space-y-4">
 <h3 className="text-2xl font-black text-white uppercase tracking-tight italic">
 🚫 Agendamento Bloqueado
 </h3>
 
 <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
 Não é possível fazer novos agendamentos em datas retroativas. Veja os motivos de consistência do sistema:
 </p>

 <div className="text-left space-y-3 mt-4">
 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-xl border border-white/20 flex gap-3">
 <span className="text-xl">📊</span>
 <div>
 <h4 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 ">Integridade dos Relatórios</h4>
 <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-normal">
 Lançar serviços retroativos altera os gráficos históricos de produtividade e distorce as estatísticas operacionais da equipe.
 </p>
 </div>
 </div>

 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-xl border border-white/20 flex gap-3">
 <span className="text-xl">💰</span>
 <div>
 <h4 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 ">Apuração de Faturamento</h4>
 <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-normal">
 Os fechamentos mensais e relatórios fiscais consideram as datas de execução reais de cada serviço já finalizado.
 </p>
 </div>
 </div>

 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-xl border border-white/20 flex gap-3">
 <span className="text-xl">🎯</span>
 <div>
 <h4 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 ">Prevenção de Erros</h4>
 <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-normal">
 Evita erros involuntários de digitação de data por parte da sua equipe na hora de agendar uma nova visita.
 </p>
 </div>
 </div>
 </div>
 </div>

 <div className="flex flex-col gap-3 pt-2">
 <Button 
 variant="outline" 
 className="w-full py-4 text-xs font-black uppercase tracking-wider italic rounded-xl" 
 onClick={() => setIsPastDateBlockedModalOpen(false)}
 >
 Voltar à Agenda
 </Button>
 </div>
 </div>
 </Modal>

 <Modal
 isOpen={isReportModalOpen}
 onClose={() => setIsReportModalOpen(false)}
 title={`Relatório de Faturamento - ${format(currentDate, 'MMMM/yyyy', { locale: ptBR })}`}
 size="xl"
 >
 <div className="p-6 md:p-8 space-y-6">
 <div className="flex flex-col md:flex-row gap-4 items-stretch justify-between">
 <div className="bg-blue-900/40 rounded-2xl p-4 flex-1 flex flex-col justify-between border border-blue-100 ">
 <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 italic mb-1">Somatório Final do Período</span>
 <h4 className="text-2xl md:text-3xl font-black italic tracking-tighter text-blue-900 ">
 R$ {reportData.grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 </h4>
 </div>

 <div className="bg-slate-700/60 backdrop-blur-md rounded-2xl p-4 flex-1 flex flex-col justify-between border border-white/20 ">
 <span className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic mb-1">Total de Clientes Atendidos</span>
 <h4 className="text-2xl md:text-3xl font-black italic tracking-tighter text-white ">
 {reportData.clientCount} {reportData.clientCount === 1 ? 'Cliente' : 'Clientes'}
 </h4>
 </div>

 <div className="bg-slate-700/60 backdrop-blur-md rounded-2xl p-4 flex-1 flex flex-col justify-between border border-white/20 ">
 <span className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic mb-1">Serviços Concluídos</span>
 <h4 className="text-2xl md:text-3xl font-black italic tracking-tighter text-white ">
 {reportData.serviceCount} {reportData.serviceCount === 1 ? 'Serviço' : 'Serviços'}
 </h4>
 </div>
 </div>

 <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
 {reportData.clientReports.length === 0 ? (
 <div className="text-center py-12 text-slate-700 dark:text-slate-300 ">
 <CalendarIcon size={48} className="mx-auto opacity-10 mb-4" />
 <p className="font-bold text-lg italic uppercase tracking-wider">Nenhum serviço concluído</p>
 <p className="text-xs font-medium mt-1">Não há faturamento faturado com status "concluido" no período selecionado.</p>
 </div>
 ) : (
 reportData.clientReports.map(({ client, services, total }) => (
 <div 
 key={client.id || client.name} 
 className="card-base p-5 hover:border-blue-500/30 transition-all shadow-sm"
 >
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/20 pb-3 mb-4">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 bg-blue-900/40 text-blue-900 rounded-xl flex items-center justify-center font-black italic">
 {client.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div>
 <h4 className="text-base font-black text-white italic tracking-tight uppercase leading-none">{client.name}</h4>
 <p className="text-[10px] font-medium text-slate-700 dark:text-slate-300 mt-1">{formatPhone(client.phone) || 'Sem telefone cadastrado'}</p>
 </div>
 </div>
 <div className="text-left sm:text-right">
 <p className="text-[8px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic mb-0.5">Faturamento Total do Cliente</p>
 <span className="text-lg font-black text-emerald-600 italic">
 R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 </span>
 </div>
 </div>

 <div className="space-y-2">
 {services.map((service) => (
 <div 
 key={service.id} 
 className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 bg-slate-700/60 backdrop-blur-md rounded-xl border border-white/20 gap-2 sm:gap-4 hover:bg-white/10/50 transition-colors"
 >
 <div className="flex-1 min-w-0">
 <p className="text-xs font-bold text-white truncate">
 {service.items && service.items.length > 0 
 ? service.items.map((i: any) => i.description).join(', ') 
 : 'Sem itens listados'}
 </p>
 <p className="text-[10px] font-mono text-slate-700 dark:text-slate-300 mt-1 flex items-center gap-2">
 <span>📅 Concluído em: {format(new Date(service.scheduled_at), 'dd/MM/yyyy HH:mm')}</span>
 </p>
 </div>
 <div className="shrink-0 font-bold text-xs text-white ">
 R$ {service.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 </div>
 </div>
 ))}
 </div>
 </div>
 ))
 )}
 </div>

 <div className="flex justify-end pt-4 border-t border-white/20 ">
 <Button 
 className="py-4 px-8 text-xs font-black uppercase tracking-wider italic rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-md"
 onClick={() => setIsReportModalOpen(false)}
 >
 Fechar Relatório
 </Button>
 </div>
 </div>
 </Modal>

 <Modal
 isOpen={isOpenReportModalOpen}
 onClose={() => setIsOpenReportModalOpen(false)}
 title={`Serviços em Aberto - ${format(currentDate, 'MMMM/yyyy', { locale: ptBR })}`}
 size="xl"
 >
 <div className="p-6 md:p-8 space-y-6">
 <div className="flex flex-col md:flex-row gap-4 items-stretch justify-between">
 <div className="bg-amber-900/20 rounded-2xl p-4 flex-1 flex flex-col justify-between border border-amber-500/20 ">
 <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 italic mb-1">Previsão em Aberto</span>
 <h4 className="text-2xl md:text-3xl font-black italic tracking-tighter text-amber-900 ">
 R$ {openServicesReportData.grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 </h4>
 </div>

 <div className="bg-slate-700/60 backdrop-blur-md rounded-2xl p-4 flex-1 flex flex-col justify-between border border-white/20 ">
 <span className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic mb-1">Clientes Pendentes</span>
 <h4 className="text-2xl md:text-3xl font-black italic tracking-tighter text-white ">
 {openServicesReportData.clientCount} {openServicesReportData.clientCount === 1 ? 'Cliente' : 'Clientes'}
 </h4>
 </div>

 <div className="bg-slate-700/60 backdrop-blur-md rounded-2xl p-4 flex-1 flex flex-col justify-between border border-white/20 ">
 <span className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic mb-1">Serviços Pendentes</span>
 <h4 className="text-2xl md:text-3xl font-black italic tracking-tighter text-white ">
 {openServicesReportData.serviceCount} {openServicesReportData.serviceCount === 1 ? 'Serviço' : 'Serviços'}
 </h4>
 </div>
 </div>

 <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
 {openServicesReportData.clientReports.length === 0 ? (
 <div className="text-center py-12 text-slate-700 dark:text-slate-300 ">
 <CheckCircle2 size={48} className="mx-auto text-emerald-500 opacity-20 mb-4" />
 <p className="font-bold text-lg italic uppercase tracking-wider">Tudo concluído!</p>
 <p className="text-xs font-medium mt-1">Nenhum serviço em aberto para o período selecionado.</p>
 </div>
 ) : (
 openServicesReportData.clientReports.map(({ client, services: clientServices, total }) => (
 <div 
 key={client.id || client.name} 
 className="card-base p-5 hover:border-amber-500/30 transition-all shadow-sm"
 >
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/20 pb-3 mb-4">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 bg-amber-900/40 text-amber-900 rounded-xl flex items-center justify-center font-black italic">
 {client.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div>
 <h4 className="text-base font-black text-white italic tracking-tight uppercase leading-none">{client.name}</h4>
 <p className="text-[10px] font-medium text-slate-700 dark:text-slate-300 mt-1">{formatPhone(client.phone) || 'Sem telefone cadastrado'}</p>
 </div>
 </div>
 <div className="text-left sm:text-right">
 <p className="text-[8px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 italic mb-0.5">Valor em Aberto</p>
 <span className="text-lg font-black text-amber-600 italic">
 R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 </span>
 </div>
 </div>

 <div className="space-y-2">
 {clientServices.map((service) => (
 <div 
 key={service.id} 
 className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 bg-slate-700/60 backdrop-blur-md rounded-xl border border-white/20 gap-3 hover:bg-white/10/50 transition-colors"
 >
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-2">
 <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-900/40 text-amber-800 rounded-md">
 {service.status === 'retrabalho_agendado' ? 'Retrabalho' : 'Agendado'}
 </span>
 <span className="text-[10px] font-mono text-slate-700 dark:text-slate-300">📅 {format(new Date(service.scheduled_at), 'dd/MM/yyyy HH:mm')}</span>
 </div>
 <p className="text-xs font-bold text-white truncate mt-1.5">
 {service.items && service.items.length > 0 
 ? service.items.map((i: any) => i.description).join(', ') 
 : 'Sem itens listados'}
 </p>
 </div>
 <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
 <span className="font-bold text-xs text-white ">
 R$ {service.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 </span>
 <Button 
 className="py-2 px-3 text-[10px] font-black uppercase tracking-wider italic bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1 shadow-md hover:shadow-emerald-600/15 duration-300 active:scale-95 transition-all text-white border-none shrink-0"
 onClick={() => {
 setFinishingServiceId(service.id);
 }}
 >
 <CheckCircle2 size={12} /> Concluir
 </Button>
 </div>
 </div>
 ))}
 </div>
 </div>
 ))
 )}
 </div>

 <div className="flex justify-end pt-4 border-t border-white/20 ">
 <Button 
 className="py-4 px-8 text-xs font-black uppercase tracking-wider italic rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-md"
 onClick={() => setIsOpenReportModalOpen(false)}
 >
 Fechar
 </Button>
 </div>
 </div>
 </Modal>

 <WhatsAppModal
 isOpen={whatsAppModalOpen}
 onClose={() => {
 setWhatsAppModalOpen(false);
 setWhatsAppModalService(null);
 setWhatsAppModalClient(null);
 setWhatsAppModalTechnician(null);
 }}
 service={whatsAppModalService}
 client={whatsAppModalClient}
 teamMember={whatsAppModalTechnician}
 />

 <BatchScheduleModal
   isOpen={isFilaColetasOpen}
   onClose={() => setIsFilaColetasOpen(false)}
   pendingServices={pendingColetas}
   onSchedule={handleBatchSchedule}
   selectedDate={highlightedDate || currentDate}
 />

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
        onReceiptSent={async () => {
          if (reciboModalService?.id) {
            await updateService(reciboModalService.id, {
              receipt_sent: true,
              receipt_sent_at: new Date(),
            });
          }
        }}
      />

  <LavanderiaModal
   isOpen={isLavanderiaOpen}
   onClose={() => setIsLavanderiaOpen(false)}
   laundryServices={laundryServices}
   onScheduleDelivery={handleScheduleDelivery}
 />

 {routeToBaixa && (
   <BaixaRotasModal
     isOpen={!!routeToBaixa}
     onClose={() => {
       setRouteToBaixa(null);
       refresh();
     }}
     type={routeToBaixa.type}
     initialRouteKey={routeToBaixa.routeKey}
   />
 )}

 <Modal
   isOpen={isScheduledColetasPickerOpen}
   onClose={() => setIsScheduledColetasPickerOpen(false)}
   title="Selecionar Rota de Coletas Agendada"
   size="lg"
 >
   <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">
     <p className="text-xs text-slate-300">
       Existem <strong className="text-white">{scheduledColetaRoutes.length} rotas de coleta</strong> agendadas. Clique na rota desejada para ir diretamente ao dia na Agenda:
     </p>
     {scheduledColetaRoutes.map((route) => (
       <button
         key={route.key}
         type="button"
         onClick={() => navigateToColetaRoute(route)}
         className="w-full text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-blue-950/60 border border-white/15 hover:border-blue-400/50 transition-all cursor-pointer space-y-3"
       >
         <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
           <div className="flex items-center gap-2">
             <CalendarIcon size={16} className="text-blue-400 shrink-0" />
             <span className="font-black text-white text-sm uppercase italic">
               {format(route.date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
             </span>
           </div>
           <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/40">
             {route.totalRugs} {route.totalRugs === 1 ? 'tapete' : 'tapetes'} • {route.services.length} {route.services.length === 1 ? 'cliente' : 'clientes'}
           </span>
         </div>
         <div className="space-y-2">
           {route.services.map((svc) => {
             const cl = clients.find(c => String(c.id) === String(svc.client_id));
             const rugs = (svc.items || []).filter(it => isTapeteItem(it));
             return (
               <div key={svc.id} className="p-2.5 rounded-xl bg-slate-900/60 border border-white/10 space-y-1.5">
                 <div className="flex items-center justify-between gap-2">
                   <span className="font-bold text-white text-xs">{cl?.name || 'Cliente'}</span>
                   <span className="text-[10px] font-bold text-slate-300">
                     {rugs.length} {rugs.length === 1 ? 'tapete' : 'tapetes'}
                   </span>
                 </div>
                 <div className="flex flex-wrap gap-1.5">
                   {rugs.map((r, rIdx) => {
                     const w = Number(r.width) || 0;
                     const l = Number(r.length) || 0;
                     const dims = w > 0 && l > 0 ? `${w.toFixed(2).replace('.', ',')}m × ${l.toFixed(2).replace('.', ',')}m (${(w * l).toFixed(2).replace('.', ',')}m²)` : '';
                     return (
                       <span
                         key={`${svc.id}-${r.id || rIdx}`}
                         className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-lg bg-white/[0.06] text-slate-200 border border-white/10"
                       >
                         {r.rug_code && (
                           <span className="font-mono font-black text-[10px] text-violet-300">{r.rug_code}</span>
                         )}
                         <span className="font-semibold">{r.fabric_type || r.description || 'Tapete'}</span>
                         {dims && <span className="text-sky-300 font-mono text-[10px]">({dims})</span>}
                       </span>
                     );
                   })}
                 </div>
               </div>
             );
           })}
         </div>
       </button>
     ))}
   </div>
 </Modal>
 </motion.div>
 );
}


export default function Agenda() {
  return (
    <AgendaProvider>
      <AgendaContent />
    </AgendaProvider>
  );
}
