import React from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useUI } from '../contexts/UIContext';
import { Service, Client, TeamMember, ActivityLog } from '../types';
import { formatPhone, formatCurrency } from '../utils/formatters';
import { isTapeteItem } from '../utils/itemRules';
import { recalculateAllServiceConflicts } from '../utils/scheduleConflicts';
import { Button } from './ui/Button';
import { 
 MapPin, Phone, MessageSquare, CheckCircle2, 
 RotateCcw, User, Copy, CreditCard, UserCog, Plus, Edit, History, CalendarDays, ThumbsUp,
 Clock, Camera, Truck, ChevronRight, CheckCircle, FileText
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { db } from '../lib/db';
import { Modal } from './ui/Modal';

function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

interface ServiceCardProps {
 service: Service;
 client?: Client;
 teamMember?: TeamMember;
 onWhatsApp: (service: Service) => void;
 onCopy: (service: Service) => void;
 onFinish: (id: number) => void;
 onPhotos?: (service: Service) => void;
 onEditClient: (id: number) => void;
 onEditService?: (service: Service) => void;
 onChangeTeam: (service: Service) => void;
 onReschedule?: () => void;
 onRework?: (service: Service) => void;
 onFinishRework?: (service: Service) => void;
 onClick?: () => void;
 isCopied?: boolean;
 highlighted?: boolean;
  onReceipt?: (service: Service) => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
 service,
 client,
 teamMember,
 onWhatsApp,
 onCopy,
 onFinish,
 onPhotos,
 onEditClient,
 onEditService,
 onChangeTeam,
 onReschedule,
 onRework,
 onFinishRework,
 onClick,
 isCopied,
 highlighted,
  onReceipt
}) => {
 const navigate = useNavigate();
 const { setAgendaView, setAgendaDate } = useUI();
 const isRework = !!service.rework_reason;
 const isRugItem = React.useCallback((item: { description?: string; type?: string; service_type?: string }) => {
   return isTapeteItem(item);
 }, []);
 const hasRugs = service.items.some(isRugItem);
 const isOnlyRugs = service.items.length > 0 && service.items.every(isRugItem);
 const rugsList = service.items.filter(isRugItem);
 const [linkedRugServices, setLinkedRugServices] = React.useState<Service[]>([]);
 const [isAuditModalOpen, setIsAuditModalOpen] = React.useState(false);
 const [auditLogs, setAuditLogs] = React.useState<ActivityLog[]>([]);
 const [cardReworks, setCardReworks] = React.useState<Service[]>([]);
 const [originalService, setOriginalService] = React.useState<Service | null>(null);
 const [showReworkTooltip, setShowReworkTooltip] = React.useState(false);
 const [relatedReworks, setRelatedReworks] = React.useState<(Service & { technicianName?: string })[]>([]);
 const [rootService, setRootService] = React.useState<Service | null>(null);

  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = React.useState(false);
  const [deliveryDate, setDeliveryDate] = React.useState('');
  const [deliveryTurn, setDeliveryTurn] = React.useState<'manha'|'tarde'|'integral'>('integral');
  const [selectedRugsForDelivery, setSelectedRugsForDelivery] = React.useState<string[]>([]);
  const [deliveryTechnicianId, setDeliveryTechnicianId] = React.useState<number | ''>('');
  const [allTeamMembers, setAllTeamMembers] = React.useState<TeamMember[]>([]);
  const [parentBalance, setParentBalance] = React.useState(0);
  
  React.useEffect(() => {
    if (service.is_delivery && originalService) {
      const calcBalance = async () => {
         const isAlreadyPaid =
           originalService.status === 'concluido' &&
           Boolean(originalService.payment_method) &&
           String(originalService.payment_method).toLowerCase() !== 'fiado';
         if (isAlreadyPaid) {
           setParentBalance(0);
           return;
         }
         const payments = await db.payments.where('service_id').equals(originalService.id!).toArray();
         const totalPaid = payments.reduce((acc, p) => acc + p.amount, 0);
         setParentBalance(Math.max(0, originalService.total_price - totalPaid));
      };
      calcBalance();
    }
  }, [service, originalService]);

  React.useEffect(() => {
     db.team.toArray().then(list => setAllTeamMembers(list.filter(t => t.active && t.role === 'tecnico')));
  }, []);

 const fetchRework = async () => {
 if (!service.id) return;
 try {
 const reworksForThis = await db.services
 .filter(s => s.original_service_id === service.id && (!!s.rework_reason || s.status === 'retrabalho' || s.status === 'retrabalho_agendado'))
 .toArray();
 reworksForThis.sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
 setCardReworks(reworksForThis);
 } catch (err) {
 console.error(err);
 }
 };

 const fetchLinkedRugServices = async () => {
 if (!service.id || !service.client_id || service.is_delivery || isOnlyRugs || service.status === 'orcamento' || service.status === 'cancelado') {
 setLinkedRugServices([]);
 return;
 }
 try {
 const serviceTime = new Date(service.scheduled_at || service.created_at).getTime();
 const serviceCreatedTime = new Date(service.created_at || service.scheduled_at).getTime();
 const isSplitUpholstery = (service.internal_notes || '').includes('Desmembrado');

 const candidates = await db.services
 .filter(s =>
 s.id !== service.id &&
 s.client_id === service.client_id &&
 !s.is_delivery &&
 s.status !== 'orcamento' &&
 s.status !== 'cancelado' &&
 Array.isArray(s.items) &&
 s.items.some(isRugItem)
 )
 .toArray();

 const matched = candidates.filter(s => {
 // Explicit link created when splitting a mixed budget
 if (s.linked_upholstery_service_id === service.id) {
 return true;
 }
 // Already linked to a different upholstery service
 if (s.linked_upholstery_service_id && s.linked_upholstery_service_id !== service.id) {
 return false;
 }

 const isRugOnlyCandidate = s.items.length > 0 && s.items.every(isRugItem);
 const candTime = new Date(s.scheduled_at || s.created_at).getTime();
 const candCreatedTime = new Date(s.created_at || s.scheduled_at).getTime();
 const isDifferentDateTime = Math.abs(candTime - serviceTime) > 60_000;
 const isLegacySplitPair =
 isSplitUpholstery &&
 (s.internal_notes || '').includes('Originado do orçamento misto') &&
 Math.abs(candCreatedTime - serviceCreatedTime) <= 1000 * 60 * 60 * 24 * 7;

 if (isLegacySplitPair) return true;

 // Active separate rug collection for the same client (different day/time or in collection queue / laundry)
 if (service.status !== 'concluido') {
 if (s.status === 'aguardando_coleta' || s.status === 'na_lavanderia') return true;
 if (s.status === 'agendado' && isRugOnlyCandidate && isDifferentDateTime) return true;
 }

 return false;
 });

 matched.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
 setLinkedRugServices(matched);
 } catch (err) {
 console.error('Erro ao buscar tapetes vinculados:', err);
 }
 };

 const fetchOriginal = async () => {
 if (!service.original_service_id) {
 setOriginalService(null);
 return;
 }
 try {
 const orig = await db.services.get(service.original_service_id);
 setOriginalService(orig || null);
 } catch (err) {
 console.error(err);
 }
 };

 React.useEffect(() => {
 fetchRework();
 fetchOriginal();
 fetchLinkedRugServices();

 const handleDbUpdate = () => {
 fetchRework();
 fetchOriginal();
 fetchLinkedRugServices();
 if (isAuditModalOpen) {
 fetchAuditLogs();
 fetchHistoryData();
 }
 };

 window.addEventListener('cleancontrol-db-updated', handleDbUpdate);
 return () => {
 window.removeEventListener('cleancontrol-db-updated', handleDbUpdate);
 };
 }, [service.id, service.client_id, service.status, service.original_service_id, isOnlyRugs, isAuditModalOpen]);

 const allRugsForFlow = React.useMemo(() => {
 const entries: {
 key: string;
 rug: Service['items'][number];
 ownerService: Service;
 isSeparateCollection: boolean;
 scheduleHint?: string;
 }[] = [];

 rugsList.forEach((rug, idx) => {
 entries.push({
 key: `${service.id}-${rug.id || idx}`,
 rug,
 ownerService: service,
 isSeparateCollection: false,
 });
 });

 if (!isOnlyRugs) {
 const mainServiceTime = new Date(service.scheduled_at || service.created_at).getTime();
 linkedRugServices.forEach(ls => {
 const lsRugs = (ls.items || []).filter(isRugItem);
 const lsTime = new Date(ls.scheduled_at || ls.created_at).getTime();
 const isDifferentSchedule = ls.status === 'aguardando_coleta' || Math.abs(lsTime - mainServiceTime) > 60_000;
 let scheduleHint = isDifferentSchedule ? 'Coleta em outro dia/horário' : 'Coleta no dia do serviço';
 if (ls.status === 'agendado' && ls.scheduled_at && isDifferentSchedule) {
 try {
 scheduleHint = `Coleta agendada: ${format(new Date(ls.scheduled_at), "dd/MM 'às' HH:mm")}`;
 } catch {
 scheduleHint = 'Coleta agendada em outro horário';
 }
 } else if (ls.status === 'na_lavanderia') {
 scheduleHint = isDifferentSchedule ? 'Coleta separada • Na lavanderia' : 'Na lavanderia';
 } else if (ls.status === 'concluido') {
 scheduleHint = isDifferentSchedule ? 'Coleta separada • Concluída' : 'Concluída';
 }

 lsRugs.forEach((rug, idx) => {
 entries.push({
 key: `${ls.id}-${rug.id || idx}`,
 rug,
 ownerService: ls,
 isSeparateCollection: isDifferentSchedule,
 scheduleHint,
 });
 });
 });
 }

 return entries;
 }, [rugsList, service, isOnlyRugs, linkedRugServices, isRugItem]);

 const readyRugsForDelivery = React.useMemo(
 () => allRugsForFlow.filter(entry => entry.rug.rug_status === 'pronto' || entry.rug.rug_status === 'retorno'),
 [allRugsForFlow]
 );
 const [operatorName, setOperatorName] = React.useState(localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal');

 const [isRescheduleModalOpen, setIsRescheduleModalOpen] = React.useState(false);
 const [rescheduleDate, setRescheduleDate] = React.useState('');
 const [rescheduleTime, setRescheduleTime] = React.useState('');
 const [rescheduleError, setRescheduleError] = React.useState('');
 const [isSubmitting, setIsSubmitting] = React.useState(false);

 React.useEffect(() => {
 if (isRescheduleModalOpen) {
 const sDate = new Date(service.scheduled_at);
 const sPad = (num: number) => String(num).padStart(2, '0');
 setRescheduleDate(`${sDate.getFullYear()}-${sPad(sDate.getMonth() + 1)}-${sPad(sDate.getDate())}`);
 setRescheduleTime(`${sPad(sDate.getHours())}:${sPad(sDate.getMinutes())}`);
 setRescheduleError('');
 }
 }, [isRescheduleModalOpen, service.scheduled_at]);

 const handleConfirmReschedule = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!rescheduleDate || !rescheduleTime) {
 setRescheduleError('Por favor preencha data e hora.');
 return;
 }
 setIsSubmitting(true);
 setRescheduleError('');
 try {
 const [year, month, day] = rescheduleDate.split('-').map(Number);
 const [hours, minutes] = rescheduleTime.split(':').map(Number);
 const targetDate = new Date(year, month - 1, day, hours, minutes);

 if (targetDate.getTime() <= Date.now()) {
 setRescheduleError('Agendar uma data e hora válida');
 setIsSubmitting(false);
 return;
 }

 // Save to Database and immediately recalculate schedule conflicts across all services
 await db.services.update(service.id!, { scheduled_at: targetDate });
 await recalculateAllServiceConflicts();

 // Log in Activity/Audit logs
 const op = localStorage.getItem('cleancontrol_operator_name') || 'Atendente Principal';
 const oldDStr = new Date(service.scheduled_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
 const newDStr = targetDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

 await db.activityLog.add({
 timestamp: new Date(),
 action: 'Reagendamento de Serviço',
 entity_type: 'service',
 entity_id: service.id!,
 details: `${op};;Reagendou o serviço de ${oldDStr} para ${newDStr}`
 });

 setIsRescheduleModalOpen(false);
 window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));

 if (onReschedule) {
 onReschedule();
 }
 } catch (err) {
 console.error(err);
 setRescheduleError('Erro ao salvar o reagendamento.');
 } finally {
 setIsSubmitting(false);
 }
 };

 const fetchAuditLogs = async () => {
 if (!service.id) return;
 try {
 const allLogs = await db.activityLog.toArray();
 const relevantLogs = allLogs
 .filter(log => log.entity_type === 'service' && log.entity_id === service.id)
 .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
 setAuditLogs(relevantLogs);
 } catch (err) {
 console.error('Error fetching audit logs:', err);
 }
 };

 const fetchHistoryData = async () => {
 if (!service.id) return;
 try {
 const rootId = service.original_service_id || service.id;
 
 // Fetch original/root service
 const root = await db.services.get(rootId);
 setRootService(root || null);

 // Fetch all services (reworks) relative to rootId
 const reworks = await db.services
 .filter(s => s.original_service_id === rootId)
 .toArray();

 // Fetch team members to attach names
 const teamMembers = await db.team.toArray();
 const teamMap = new Map(teamMembers.map(t => [t.id, t.name]));

 const reworksWithTech = reworks.map(r => ({
 ...r,
 technicianName: r.team_member_id ? teamMap.get(r.team_member_id) : 'Não atribuído'
 }));

 // Sort by scheduled_at ascending
 reworksWithTech.sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());

 setRelatedReworks(reworksWithTech);
 } catch (err) {
 console.error('Error fetching history data:', err);
 }
 };

 React.useEffect(() => {
 if (isAuditModalOpen) {
 fetchAuditLogs();
 fetchHistoryData();
 }
 }, [isAuditModalOpen, service.id, service.original_service_id]);

 const handleSaveOperatorName = (name: string) => {
 setOperatorName(name);
 localStorage.setItem('cleancontrol_operator_name', name);
 };

 return (
 <div 
 onClick={onClick}
 id={`service-card-${service.id}`}
 data-status={service.status}
 data-is-rework={isRework ? "true" : "false"}
 className={cn(
 "shrink-0 flex flex-col h-auto w-full p-2.5 lg:p-3 rounded-[1rem] border border-slate-300/30 shadow-lg shadow-black/20 hover:shadow-xl transition-all cursor-pointer relative group/card z-20 ",
 isOnlyRugs ? "bg-teal-950 border-teal-500/30" : "bg-slate-800",
 (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') && "ring-2 ring-red-500 ring-offset-2 ",
 (service.status === 'concluido' && isRework) && "ring-2 ring-amber-400 ring-offset-2 ",
 service.status === 'concluido' && "opacity-90",
 service.has_conflict && "ring-2 ring-red-600/50 ring-offset-1 ",
 highlighted && "ring-[3px] ring-blue-600/80 ring-offset-2 border-blue-500 shadow-lg animate-blink-service"
 )}
 >
 {(service.status === 'retrabalho' || service.status === 'retrabalho_agendado') && (
 <div className="absolute top-0 right-0 p-2 opacity-10 group-hover/card:opacity-20 transition-opacity">
 <RotateCcw size={40} className="text-red-600" />
 </div>
 )}
 {service.status === 'concluido' && (
 <div className={cn(
 "absolute top-3 right-3 opacity-60 pointer-events-none p-2 rounded-full border shadow-xs z-10",
 isRework 
 ? "text-amber-500 bg-amber-900/20 backdrop-blur-md border-amber-200 " 
 : "text-emerald-500 bg-emerald-900/20 backdrop-blur-md border-emerald-100 "
 )}>
 <ThumbsUp size={48} className="fill-current" />
 </div>
 )}
 {service.has_conflict && (
 <div className="absolute top-2 right-2 flex items-center gap-1.5 z-20">
 <span className="relative flex h-3 w-3">
 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
 <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
 </span>
 <span className="text-xs sm:text-xs font-black text-red-600 uppercase tracking-tight bg-red-900/20 backdrop-blur-md px-2 py-0.5 rounded border border-red-100 mt-0.5 whitespace-nowrap">Conflito de Horário!</span>
 </div>
 )}
 
 <div className="flex flex-col lg:flex-row justify-between gap-3 lg:gap-6">
 <div className="flex-1 flex flex-col space-y-2 lg:space-y-3">
 <div className="flex flex-col sm:flex-row sm:items-center gap-2 lg:gap-3 mb-1">
 <h3 className="text-lg lg:text-xl font-black text-white capitalize">
 {client?.name || 'Cliente Desconhecido'}
 </h3>
 </div>
 <div className="space-y-1 lg:space-y-3 mt-1 lg:mt-2">
 <p className="text-xs lg:text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2 font-bold">
 <MapPin size={16} className="text-slate-700 dark:text-slate-300" /> {client?.address}{client?.bairro ? ` • ${client.bairro}` : ''}{client?.cidade ? ` • ${client.cidade}` : ''}
 </p>
 {client?.phone && (
 <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300  font-mono">
 <Phone size={16} className="text-slate-700 dark:text-slate-300" /> {formatPhone(client.phone)}
 </div>
 )}
 {service.status === 'concluido' && isRework && originalService && (
 <div className="mt-2 lg:mt-3 text-xs lg:text-xs font-black text-amber-300 bg-amber-500/20 backdrop-blur-md px-3 lg:px-4 py-2 lg:py-3 border border-amber-500/30 rounded-xl flex items-center gap-2 w-fit shadow-xs">
 <CalendarDays size={14} className="text-amber-400 shrink-0" />
 <span>Data original: <span className="font-black italic text-amber-200">{format(new Date(originalService.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}</span></span>
 </div>
 )}
 </div>
 
 <div className="mt-2 lg:mt-5 mb-1.5 flex flex-wrap items-center gap-2 lg:gap-3">
          {service.is_delivery ? (
             <span className="text-xs lg:text-xs font-black text-blue-300 bg-blue-500/20 backdrop-blur-md px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-blue-500/30 shadow-sm whitespace-nowrap flex items-center gap-2">
               <Truck size={16} /> Entrega {!isRework && "(R$ 0,00)"}
             </span>
           ) : (
             !isRework && (
               <span className="text-xs lg:text-xs font-black text-blue-300 bg-blue-500/20 backdrop-blur-md px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-blue-500/30 shadow-sm whitespace-nowrap">
                 Total: R$ {formatCurrency(service.total_price)}
               </span>
             )
           )}
           {service.is_delivery && parentBalance > 0 && (
             <span className="text-xs lg:text-xs font-black text-white bg-red-600 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-red-700 shadow-sm whitespace-nowrap animate-pulse">
               ⚠️ SALDO RESTANTE DO PEDIDO ORIGINAL: R$ {formatCurrency(parentBalance)}
             </span>
           )}
 {!isRework && (service.payment_method ? (
 <span className="text-xs lg:text-xs font-black text-emerald-300 bg-emerald-500/20 backdrop-blur-md px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-emerald-500/30 shadow-xs flex items-center gap-2 whitespace-nowrap">
 <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
 <span className="hidden sm:inline text-emerald-200">Pago via: </span><span className="underline decoration-wavy decoration-emerald-500/50">{service.payment_method}</span>
 {service.payment_method === 'CRÉDITO' && service.payment_installments && ` (${service.payment_installments}x)`}
 </span>
 ) : (
 <span className="text-sm font-bold text-slate-300 bg-white/10 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-white/20 flex items-center gap-2 whitespace-nowrap">
 <CreditCard size={16} className="text-slate-300" /> {(client?.payment_pref && client.payment_pref !== 'Ainda não definido') ? client.payment_pref : 'Por definir'}
 </span>
 ))}
 <div className="flex flex-wrap gap-1.5 lg:mt-2 w-full">
 {service.items.map((item, i) => (
 <span key={i} className="text-[11px] sm:text-xs px-2 lg:px-3 py-1 lg:py-1.5 rounded-lg bg-white/10 font-bold uppercase tracking-wider text-slate-200 border border-white/20 shadow-sm">
 {item.description}{item.service_type ? ` • ${item.service_type}` : ''}
 </span>
 ))}
 </div>
 </div>

 <div className="pt-1.5 lg:pt-3 mt-auto">
 {service.team_member_id ? (
 <p 
 onClick={(e) => {
 e.stopPropagation();
 if (service.status !== 'concluido') {
 onChangeTeam(service);
 }
 }}
 className={cn(
 "text-xs lg:text-sm text-blue-300 font-black flex items-center gap-2 italic uppercase tracking-wider bg-blue-500/20 w-fit px-3 py-1 lg:py-1.5 rounded-xl transition-colors",
 service.status !== 'concluido' ? "cursor-pointer hover:bg-blue-500/30" : "opacity-60 cursor-default"
 )}
 >
 <User size={16} /> {teamMember?.name || 'N/A'}
 </p>
 ) : (
 <p 
 onClick={(e) => {
 e.stopPropagation();
 if (service.status !== 'concluido') {
 onChangeTeam(service);
 }
 }}
 className={cn(
 "text-xs lg:text-sm text-slate-300 font-black flex items-center gap-2 italic uppercase tracking-wider bg-white/10 backdrop-blur-md w-fit px-3 py-1 lg:py-1.5 rounded-xl transition-colors border border-dashed border-slate-400/50 ",
 service.status !== 'concluido' ? "cursor-pointer hover:bg-white/20" : "opacity-50 cursor-default"
 )}
 >
 <Plus size={14} /> Definir Técnico
 </p>
 )}
 </div>
 </div>

 <div className="flex flex-col gap-2.5 lg:gap-4 shrink pt-4 lg:pt-0 border-t lg:border-none border-white/20 w-full lg:w-auto lg:items-end justify-between min-w-0">
 <div className="flex flex-col items-start lg:items-end gap-1.5 lg:gap-2 w-full min-w-0">
 <div className="flex flex-wrap gap-1.5 items-center lg:justify-end w-full">
 <span className={cn(
 "px-2 lg:px-3 py-1 lg:py-1.5 rounded-full text-xs lg:text-xs font-black uppercase tracking-wider flex items-center flex-wrap gap-1.5 max-w-full break-words text-center",
  (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? "bg-red-500/20 text-red-300 border border-red-500/30" :
  service.status === 'agendado' ? "bg-blue-500/20 text-blue-300 border border-blue-500/30" :
  (service.status === 'concluido' && isRework) ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
  service.status === 'concluido' ? "bg-slate-500/20 text-slate-300 border border-slate-500/30" :
  "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
  )}>
  {(((service.status === 'retrabalho' || service.status === 'retrabalho_agendado')) || (service.status === 'agendado' && isRework)) && <RotateCcw size={10} />}
  {(service.status === 'concluido' && isRework) ? (
  <>
  <RotateCcw size={10} className="animate-spin-slow lg:w-3 lg:h-3" />
  RETRABALHO CONCLUÍDO
  </>
  ) : service.status === 'concluido' ? "CONCLUÍDO (LEITURA)" : service.status.replace('_', ' ')}
  </span>
  </div>

  {/* Reworks List */}
  {cardReworks.length > 0 && (
  <div className="flex flex-col gap-1.5 w-full mt-1 items-start lg:items-end">
  {cardReworks.map((rw, index) => {
  const isRwConcluido = rw.status === 'concluido';
  return (
  <span 
  key={rw.id}
  onClick={(e) => {
  e.stopPropagation();
  navigate(`/agenda?service=${rw.id}`);
  }}
  className={cn("px-2 lg:px-3 py-1 lg:py-1.5 rounded-xl text-xs lg:text-xs font-black uppercase tracking-wider flex flex-row flex-wrap items-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-95 w-full max-w-full lg:w-fit break-words",
  isRwConcluido 
  ? "bg-emerald-500/20 backdrop-blur-md text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30"
  : "bg-red-500/20 backdrop-blur-md text-red-300 border border-red-500/30 hover:bg-red-500/30"
  )}
  title={`Ir para o dia deste retrabalho${isRwConcluido ? ' concluído' : ''}`}
  >
  {isRwConcluido ? <CheckCircle2 size={12} className="shrink-0" /> : <RotateCcw size={12} className="shrink-0" />}
  <span>Retrabalho{isRwConcluido ? ' Concluído' : ''} {cardReworks.length > 1 ? `#${index + 1}` : ''}: <span className="font-bold tracking-normal">{format(new Date(rw.scheduled_at), "dd/MM 'às' HH:mm")}</span></span>
  </span>
  );
  })}
  </div>
  )}
 
 {/* Exact scheduled hour perfectly structured and extremely visible */}
 <div className="flex flex-col items-start lg:items-end gap-0.5 lg:gap-1 mt-1 lg:mt-2 pt-1.5 lg:pt-2 border-t border-white/20 w-full lg:w-auto">
 <span className="text-xs lg:text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-widest pl-1 lg:pl-0">
   {service.is_delivery ? 'Turno' : 'Horário'}
 </span>
 <span className="text-lg lg:text-xl font-mono font-black text-white bg-sky-950/60 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-sky-500/40 flex items-center gap-2 shadow-sm">
 <Clock size={16} className="text-sky-400 animate-pulse lg:w-5 lg:h-5" />
 {(() => {
   if (service.is_delivery && service.delivery_turn) {
     const turns = { 'manha': 'Manhã', 'tarde': 'Tarde', 'integral': 'Integral' };
     return turns[service.delivery_turn] || 'Integral';
   }
   try {
     return format(new Date(service.scheduled_at), 'HH:mm');
   } catch (e) {
     return '--:--';
   }
 })()}
 </span>
 </div>
 {originalService && (
 <span 
 onClick={(e) => {
 e.stopPropagation();
 navigate(`/agenda?service=${originalService.id}`);
 }}
 className={cn(
 "px-2 lg:px-3 py-1 lg:py-1.5 rounded-xl text-xs lg:text-xs font-black uppercase tracking-wider flex flex-wrap items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all w-full max-w-full lg:w-fit border mt-1",
 (service.status === 'concluido' && isRework)
 ? "bg-amber-900/20 backdrop-blur-md text-amber-700 border-amber-300 "
 : "bg-white/10 text-slate-700 dark:text-slate-300 border-slate-300 hover:bg-white/10"
 )}
 title="Ir para o dia do agendamento original"
 >
 <CalendarDays size={12} />
 Original: {format(new Date(originalService.scheduled_at), "dd/MM/yyyy HH:mm")}
 </span>
 )}
 </div>
 <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-4 gap-1.5 lg:gap-2 w-full lg:w-auto mt-auto pt-3 lg:pt-4 empty:hidden">
 {(() => {
 const CARD_BTN_CLASS = "w-full h-8 lg:h-9 text-xs sm:text-xs lg:text-xs font-black uppercase tracking-tight px-1 lg:px-2 flex items-center justify-center border-none transition-all active:scale-95 disabled:!bg-white/10 disabled:!text-slate-700 dark:text-slate-300 disabled:!shadow-none disabled:opacity-70 disabled:cursor-not-allowed disabled:active:!transform-none relative overflow-hidden group/btn rounded-lg";
 return (
 <>
 {service.status !== 'retrabalho' && (
 <>
 {service.status !== 'concluido' && (
 <>
 <Button 
 variant="primary" 
 size="sm" 
 className={cn(CARD_BTN_CLASS, "bg-emerald-500 hover:bg-emerald-400 text-white shadow-[2px_2px_0px_#064e3b] lg:shadow-[3px_3px_0px_#064e3b] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 onClick={(e) => {
 e.stopPropagation();
 onWhatsApp(service);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/20 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/30" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <MessageSquare size={12} className="sm:size-[14px]" /> 
 <span>Chat</span>
 </span>
 </Button>
 <Button 
 variant="primary" 
 size="sm" 
 className={cn(CARD_BTN_CLASS, "bg-slate-800 hover:bg-slate-700 text-white shadow-[2px_2px_0px_#1e293b] lg:shadow-[3px_3px_0px_#1e293b] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 onClick={(e) => {
 e.stopPropagation();
 onEditClient(service.client_id);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-blue-900/10 via-transparent to-transparent opacity-50" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <UserCog size={12} className="sm:size-[14px]" /> 
 <span>Cadastro</span>
 </span>
 </Button>
 </>
 )}
 </>
 )}
 {onRework && !(isRework || service.status === 'orcamento' || service.status === 'cancelado') && (
 <Button 
 variant="primary" 
 size="sm" 
 disabled={false}
 className={cn(CARD_BTN_CLASS, "w-full min-w-0 bg-red-600 hover:bg-red-500 text-white shadow-[2px_2px_0px_#7f1d1d] lg:shadow-[3px_3px_0px_#7f1d1d] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Novo Retrabalho"
 onClick={(e) => {
 e.stopPropagation();
 onRework(service);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/10 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <RotateCcw size={12} className="animate-spin-slow sm:size-[13px]" />
 <span>Retrabalho</span>
 </span>
 </Button>
 )}
 {(service.status === 'retrabalho' || service.status === 'retrabalho_agendado') && onFinishRework && (
 <Button 
 variant="primary" 
 size="sm" 
 className={cn(CARD_BTN_CLASS, "bg-rose-600 hover:bg-rose-500 text-white shadow-[2px_2px_0px_#4c0519] lg:shadow-[3px_3px_0px_#4c0519] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Finalizar Retrabalho"
 onClick={(e) => {
 e.stopPropagation();
 onFinishRework(service);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/10 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <CheckCircle2 size={12} className="sm:size-[13px]" /> 
 <span>Fim Retrabalho</span>
 </span>
 </Button>
 )}
 {service.status !== 'concluido' && (
 <Button 
 variant="primary" 
 size="sm" 
 className={cn(CARD_BTN_CLASS, "bg-sky-500 hover:bg-sky-400 text-white shadow-[2px_2px_0px_#0369a1] lg:shadow-[3px_3px_0px_#0369a1] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Reagendar este serviço"
 onClick={(e) => {
 e.stopPropagation();
 setIsRescheduleModalOpen(true);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/10 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <CalendarDays size={12} className="sm:size-[13px]" /> 
 <span>Reagendar</span>
 </span>
 </Button>
 )}
 <Button 
 variant="primary" 
 size="sm" 
 className={cn(CARD_BTN_CLASS, "bg-sky-600/30 hover:bg-sky-600/50 text-white border border-sky-400/30 shadow-[2px_2px_0px_#0369a1] lg:shadow-[3px_3px_0px_#0369a1] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Histórico de Auditoria do Serviço"
 onClick={(e) => {
 e.stopPropagation();
 setIsAuditModalOpen(true);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-blue-900/10 via-transparent to-transparent opacity-50" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <History size={12} className="sm:size-[14px]" /> 
 <span>Histórico</span>
 </span>
 </Button>
 {onPhotos && (
 <Button 
 variant="primary" 
 size="sm" 
 className={cn(CARD_BTN_CLASS, "bg-teal-600 hover:bg-teal-500 text-white shadow-[2px_2px_0px_#134e4a] lg:shadow-[3px_3px_0px_#134e4a] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Galeria de Fotos"
 onClick={(e) => {
 e.stopPropagation();
 onPhotos(service);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/10 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <Camera size={12} className="sm:size-[14px]" /> 
 <span>Fotos</span>
 </span>
 </Button>
 )}
 </>
 );
 })()}
 </div>
 </div>
 </div>

 {/* Fluxo do Tapete Panel */}
 {!service.is_delivery && allRugsForFlow.length > 0 && service.status !== 'orcamento' && service.status !== 'cancelado' && (
   <div className="mt-4 p-4 bg-slate-900/40 backdrop-blur-md rounded-2xl border border-white/15 shadow-inner" onClick={(e) => e.stopPropagation()}>
     <div className="flex items-center justify-between gap-2 mb-3">
       <div className="flex items-center gap-2">
         <Truck size={16} className="text-pink-400" />
         <h4 className="text-xs font-black uppercase text-white tracking-widest">Fluxo de Tapetes</h4>
       </div>
       {allRugsForFlow.some(e => e.isSeparateCollection) && (() => {
         const sepOwner = allRugsForFlow.find(e => e.isSeparateCollection)?.ownerService;
         const sepDate = sepOwner?.scheduled_at ? new Date(sepOwner.scheduled_at) : null;
         const canJump = Boolean(sepOwner?.id && sepDate && !isNaN(sepDate.getTime()));
         return (
           <button
             type="button"
             onClick={(e) => {
               e.stopPropagation();
               if (canJump && sepOwner && sepDate) {
                 navigate(`/agenda?service=${sepOwner.id}&view=day&date=${format(sepDate, 'yyyy-MM-dd')}`);
               }
             }}
             title={canJump ? 'Clique para ir para a rota de coleta na Agenda' : undefined}
             className={cn(
               "text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40",
               canJump && "cursor-pointer hover:bg-amber-500/35 transition-colors"
             )}
           >
             Coleta em outro dia/horário
           </button>
         );
       })()}
     </div>
     <div className="space-y-2.5">
       {allRugsForFlow.map(({ key, rug, ownerService, isSeparateCollection, scheduleHint }) => {
         const currentStatus = rug.rug_status || (ownerService.status === 'na_lavanderia' ? 'ja_coletado' : 'coletado');
         const RUG_FLOW_STEPS = [
           {
             id: 'coletado',
             label: 'Fila de Coleta',
             activeClass: 'bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.45)] ring-2 ring-amber-400/50',
           },
           {
             id: 'ja_coletado',
             label: 'Já Coletado',
             activeClass: 'bg-indigo-500 text-white border-indigo-300 shadow-[0_0_12px_rgba(99,102,241,0.45)] ring-2 ring-indigo-400/50',
           },
           {
             id: 'em_lavagem',
             label: 'Em Lavagem',
             activeClass: 'bg-blue-500 text-white border-blue-300 shadow-[0_0_12px_rgba(59,130,246,0.45)] ring-2 ring-blue-400/50',
           },
           {
             id: 'pronto',
             label: 'Pronto / Seco',
             activeClass: 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.45)] ring-2 ring-emerald-400/50',
           },
           {
             id: 'entrega_agendada',
             label: 'Entrega Agend.',
             activeClass: 'bg-purple-500 text-white border-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.45)] ring-2 ring-purple-400/50',
           },
           {
             id: 'retorno',
             label: 'Retorno',
             activeClass: 'bg-red-500 text-white border-red-300 shadow-[0_0_12px_rgba(239,68,68,0.45)] ring-2 ring-red-400/50',
           },
           {
             id: 'entregue',
             label: 'Entregue',
             activeClass: 'bg-teal-500 text-slate-950 border-teal-300 shadow-[0_0_12px_rgba(20,184,166,0.45)] ring-2 ring-teal-400/50',
           },
         ] as const;

         return (
           <div key={key} data-rug-flow-item={rug.description} data-rug-current-status={currentStatus} className="flex flex-col gap-2 bg-white/5 backdrop-blur-md p-3 rounded-xl border border-white/10">
             <div className="flex flex-wrap items-center justify-between gap-2">
               <span className="text-sm font-bold text-white">{rug.description}</span>
               {isSeparateCollection && scheduleHint && (
                 <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-md">
                   {scheduleHint}
                 </span>
               )}
             </div>
             <div className="flex flex-wrap items-center gap-1.5">
               {RUG_FLOW_STEPS.map(st => {
                 const isActiveStep = currentStatus === st.id;
                 return (
                   <span
                     key={st.id}
                     data-rug-step={st.id}
                     data-active={isActiveStep ? 'true' : 'false'}
                     className={cn(
                       "text-[11px] px-2.5 py-1 rounded-lg uppercase tracking-wider border transition-all duration-200 inline-flex items-center gap-1.5",
                       isActiveStep
                         ? cn("font-black scale-[1.03]", st.activeClass)
                         : "bg-white/5 text-slate-500 border-white/10 opacity-45 font-semibold"
                     )}
                   >
                     {isActiveStep && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />}
                     <span>{st.label}</span>
                   </span>
                 );
               })}
             </div>
           </div>
         );
       })}
     </div>
     
     {readyRugsForDelivery.length > 0 && (
       <Button 
         variant="primary" 
         size="sm"
         className="mt-3 w-full bg-blue-900 hover:bg-blue-800 text-white border-none"
         onClick={(e) => {
            e.stopPropagation();
            setSelectedRugsForDelivery(readyRugsForDelivery.map(r => r.key));
            setIsDeliveryModalOpen(true);
         }}
       >
         <Truck size={14} className="mr-2" /> Agendar Entrega
       </Button>
     )}
   </div>
 )}

 {isRework && (
 <div className="mt-4 p-4 bg-red-50/50 rounded-2xl border border-red-100 shadow-inner">
 <div className="flex items-center gap-2 mb-2">
 <RotateCcw size={12} className="text-red-500 animate-spin-slow" />
 <p className="text-xs font-black uppercase text-red-600 italic tracking-widest">Observação do Retrabalho</p>
 </div>
 <p className="text-sm text-red-900 font-bold italic leading-relaxed">"{service.rework_reason}"</p>
 </div>
 )}

 <Modal
 isOpen={isAuditModalOpen}
 onClose={() => setIsAuditModalOpen(false)}
 title={`Histórico de Auditoria - Serviço #${service.id}`}
 size="lg"
 >
 <div className="space-y-6" onClick={(e) => e.stopPropagation()}>
 {/* Top Info Header with Customer Name & Original Date */}
 {!(service.status === 'concluido' && isRework) && (
 <div 
 
 className={cn(
 "p-4 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all",
 rootService 
 ? "bg-gradient-to-r from-blue-900/40 to-slate-800/60 border-blue-100 hover:border-blue-300 " 
 : "bg-gradient-to-r from-slate-700/60 to-slate-800/60 border-white/20 "
 )}
 
 >
 <div className="space-y-3">
 <div>
 <p className="text-xs font-black uppercase text-blue-600 tracking-wider mb-1">Cliente</p>
 <h3 className="text-lg font-bold text-white capitalize">
 {client?.name || 'Cliente Desconhecido'}
 </h3>
 </div>
 <div>
 <p className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1">Itens do Pedido Original</p>
 <div className="flex flex-wrap gap-1.5 mt-1">
 {service.items.map((item, idx) => {
 const targetRework = relatedReworks.find(rework => 
 rework.status !== 'concluido' && rework.status !== 'cancelado' &&
 rework.items.some(restoreItem => restoreItem.description?.toLowerCase() === item.description?.toLowerCase())
 );
 const hasRework = !!targetRework;
 return (
 <span 
 key={item.id || idx}
 
 className={cn(
 "text-xs font-bold px-2.5 py-1 rounded-md border shadow-xs transition-all",
 hasRework
 ? "bg-red-600 text-white border-red-700 font-black "
 : "bg-white dark:bg-slate-800/80 backdrop-blur-md border-white/20 text-slate-800 dark:text-slate-200 "
 )}
 
 >
 {item.description} {hasRework && "⚠️ (Retrabalho)"}
 </span>
 );
 })}
 </div>
 </div>
 </div>
 {rootService && (
 <div className="shrink-0 sm:text-right">
 <p className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1">Data Original do Primeiro Agendamento</p>
 <p className="text-xs lg:text-xs font-black text-slate-800 dark:text-slate-200 font-mono flex items-center gap-1.5 sm:justify-end group-hover/header:text-blue-600 transition-colors">
 <CalendarDays size={14} className="text-blue-500 animate-pulse" />
 {format(new Date(rootService.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}
 </p>
 </div>
 )}
 </div>
 )}

 {/* Related Reworks History List */}
 <div className="space-y-3">
 <h4 className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 flex items-center gap-1.5 italic">
 <RotateCcw size={14} className="text-amber-500 animate-spin-slow" /> Histórico de Retrabalhos Relacionados
 </h4>

 {relatedReworks.length === 0 ? (
 <div className="p-6 text-center bg-slate-700/60 rounded-2xl border border-dashed border-white/20 ">
 <p className="text-xs text-slate-700 dark:text-slate-300 font-bold italic">Nenhum retrabalho associado a este serviço.</p>
 </div>
 ) : (
 <div className="grid gap-4">
 {relatedReworks.map((rework, index) => (
 <div 
 key={rework.id || index} 
 
 className={cn(
 "p-4 rounded-xl border relative overflow-hidden transition-all shadow-sm ",
 (rework.status === 'retrabalho' || rework.status === 'retrabalho_agendado') 
 ? "bg-red-900/40 border-red-200 " 
 : "bg-amber-900/40 border-amber-200 "
 )}
 
 >
 {/* Status badges */}
 <div className="absolute top-3 right-3 flex items-center gap-2">
 <span className={cn(
 "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
 (rework.status === 'retrabalho' || rework.status === 'retrabalho_agendado') 
 ? "bg-red-600 text-white animate-pulse" 
 : "bg-amber-500 text-white"
 )}>
 {(rework.status === 'retrabalho' || rework.status === 'retrabalho_agendado') ? 'Em andamento' : 'Concluído'}
 </span>
 <span className="text-xs font-black font-mono text-slate-700 dark:text-slate-300 ">
 #{index + 1}
 </span>
 </div>

 <div className="space-y-3">
 {/* Technician & Date of Execution */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
 <div>
 <p className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-0.5">Técnico Responsável</p>
 <p className="font-bold text-white flex items-center gap-1.5 capitalize">
 <User size={13} className="text-slate-700 dark:text-slate-300 " />
 {rework.technicianName}
 </p>
 </div>
 <div>
 <p className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-0.5">Execução do Retrabalho</p>
 <p className="font-bold text-white font-mono flex items-center gap-1.5 group-hover/rework:text-blue-600 transition-colors">
 <CalendarDays size={13} className="text-slate-700 dark:text-slate-300 group-hover/rework:scale-110 transition-transform" />
 {format(new Date(rework.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}
 </p>
 </div>
 </div>

 {/* Items affected during the rework */}
 <div>
 <p className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1">Itens afetados no retrabalho</p>
 <div className="flex flex-wrap gap-1">
 {rework.items.map((item, idx) => (
 <span 
 key={item.id || idx} 
 className="text-xs sm:text-sm px-2.5 py-1 rounded-md font-black italic bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 text-white shadow-sm"
 >
 {item.description}
 </span>
 ))}
 </div>
 </div>

 {/* Rework Reason */}
 <div>
 <p className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-0.5">Motivo do Retrabalho</p>
 <p className="text-xs font-bold text-slate-800 dark:text-slate-200 italic bg-slate-700/80 p-2.5 rounded-lg border border-white/20 leading-relaxed group-hover/rework:bg-white dark:bg-slate-800/80 backdrop-blur-md transition-colors">
 "{rework.rework_reason || 'Não informado.'}"
 </p>
 </div>
 </div>
 </div>
 ))}
 </div>
 )}
 </div>

 {/* Audit Action Timeline */}
 <div className="space-y-4 pt-4 border-t border-white/20 ">
 <h4 className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 flex items-center gap-1.5 italic">
 <History size={14} className="text-blue-900 " /> Linha do Tempo de Ações
 </h4>
 
 {auditLogs.length === 0 ? (
 <div className="p-8 text-center bg-slate-700/60 rounded-2xl border border-dashed border-white/20 ">
 <p className="text-sm text-slate-700 dark:text-slate-300 font-bold italic">Sem alterações ou registros recentes gravados para este serviço.</p>
 <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 uppercase font-semibold">Os registros de auditoria aparecem conforme o serviço for atualizado.</p>
 </div>
 ) : (
 <div className="relative pl-6 border-l-2 border-white/20 ml-3 space-y-6">
 {auditLogs.map((log) => {
 const parts = log.details.split(';;');
 const operator = parts.length > 1 ? parts[0] : 'Operador';
 const detailsText = parts.length > 1 ? parts[1] : log.details;
 
 return (
 <div key={log.id} className="relative group/log">
 {/* Timeline dot */}
 <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-blue-500 group-hover/log:scale-110 transition-transform shadow-sm" />
 
 <div className="card-base p-4 shadow-sm hover:border-white/20 transition-all">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
 <span className="text-xs font-black uppercase tracking-wider text-blue-900 italic">
 {log.action}
 </span>
 <span className="text-xs text-slate-700 dark:text-slate-300 font-bold font-mono">
 {new Date(log.timestamp).toLocaleString('pt-BR')}
 </span>
 </div>
 
 <p className="text-xs text-slate-800 dark:text-slate-200 font-medium leading-relaxed mt-1">
 {detailsText}
 </p>
 
 <div className="mt-2 text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 bg-white/10 backdrop-blur-md px-2 py-0.5 rounded w-fit italic">
 Por: {operator}
 </div>
 </div>
 </div>
 );
 })}
 </div>
 )}
 </div>
 </div>
 </Modal>

 <Modal
    isOpen={isDeliveryModalOpen}
    onClose={() => setIsDeliveryModalOpen(false)}
    title="Agendar Rota de Entrega"
    size="md"
  >
    <div className="p-6 space-y-6" onClick={e => e.stopPropagation()}>
      <div className="bg-blue-900/30 backdrop-blur-md p-4 rounded-xl border border-blue-100">
        <p className="text-xs font-black uppercase text-blue-600 mb-2">Tapetes Selecionados para Entrega</p>
        <div className="flex flex-col gap-1">
          {readyRugsForDelivery.map(entry => (
             <label key={entry.key} className={cn("flex items-center gap-2 p-2 rounded-lg border cursor-pointer", selectedRugsForDelivery.includes(entry.key) ? "bg-white dark:bg-slate-800/80 backdrop-blur-md border-blue-200" : "bg-slate-100 dark:bg-white/50 border-transparent opacity-50")}>
               <input 
                 type="checkbox" 
                 checked={selectedRugsForDelivery.includes(entry.key)}
                 onChange={(e) => {
                    if (e.target.checked) setSelectedRugsForDelivery(prev => [...prev, entry.key]);
                    else setSelectedRugsForDelivery(prev => prev.filter(id => id !== entry.key));
                 }}
                 className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
               />
               <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{entry.rug.description}</span>
             </label>
          ))}
        </div>
      </div>
      
      <div className="space-y-4">
        <div>
           <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-2 italic">Data da Entrega</label>
           <input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
           <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-2 italic">Turno</label>
           <select value={deliveryTurn} onChange={e => setDeliveryTurn(e.target.value as any)} className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500">
             <option value="manha">Manhã (08:00 - 12:00)</option>
             <option value="tarde">Tarde (13:00 - 18:00)</option>
             <option value="integral">Integral (Qualquer horário)</option>
           </select>
        </div>
        <div>
           <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-2 italic">Técnico/Motorista</label>
           <select value={deliveryTechnicianId} onChange={e => setDeliveryTechnicianId(Number(e.target.value))} className="w-full bg-slate-800 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold text-white focus:ring-2 focus:ring-blue-500">
             <option value="" className="bg-slate-900 text-white">Selecione o Técnico/Motorista...</option>
             {allTeamMembers.map(t => <option key={t.id} value={t.id} className="bg-slate-900 text-white">{t.name}</option>)}
           </select>
        </div>
      </div>
      
      <Button 
        variant="primary" 
        className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-black uppercase py-3 border-none"
        disabled={!deliveryDate || selectedRugsForDelivery.length === 0}
        onClick={async () => {
           if (!deliveryDate || selectedRugsForDelivery.length === 0) return;
           const [y, m, d] = deliveryDate.split('-');
           const dt = new Date(Number(y), Number(m)-1, Number(d), 8, 0); // default to 8am
           
           const selectedEntries = readyRugsForDelivery.filter(e => selectedRugsForDelivery.includes(e.key));
           const entriesByOwner = new Map<number, typeof selectedEntries>();
           selectedEntries.forEach(entry => {
             const ownerId = entry.ownerService.id!;
             const group = entriesByOwner.get(ownerId) || [];
             group.push(entry);
             entriesByOwner.set(ownerId, group);
           });

           for (const [ownerId, group] of entriesByOwner.entries()) {
             const owner = group[0].ownerService;
             const itemIds = group.map(g => g.rug.id);

             const deliveryService: Service = {
               client_id: owner.client_id,
               team_member_id: deliveryTechnicianId ? Number(deliveryTechnicianId) : undefined,
               type: 'coleta_entrega',
               items: owner.items.filter(i => itemIds.includes(i.id)),
               total_price: 0, // Logistics only
               discount: 0,
               extra_fees: [],
               status: 'agendado',
               scheduled_at: dt,
               technician_notes: 'Entrega de tapete. Cobrar saldo do pedido original se houver.',
               internal_notes: '',
               created_at: new Date(),
               is_delivery: true,
               delivery_turn: deliveryTurn,
               delivered_items: itemIds,
               original_service_id: ownerId
             };
             await db.services.add(deliveryService);

             const newItems = owner.items.map(i =>
               itemIds.includes(i.id) ? { ...i, rug_status: 'entrega_agendada' as const } : i
             );
             await db.services.update(ownerId, { items: newItems });
           }
           
           setIsDeliveryModalOpen(false);
           window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));
        }}
      >
        Confirmar Agendamento
      </Button>
    </div>
  </Modal>

  <Modal
 isOpen={isRescheduleModalOpen}
 onClose={() => setIsRescheduleModalOpen(false)}
 title="Reagendar Serviço"
 size="sm"
 >
 <form onSubmit={handleConfirmReschedule} className="p-6 space-y-6" onClick={(e) => e.stopPropagation()}>
 <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest italic">
 Insira a nova data e horário para este serviço:
 </p>

 <div className="space-y-4">
 <div>
 <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-2 italic">
 Nova Data
 </label>
 <input
 type="date"
 required
 min={format(new Date(), 'yyyy-MM-dd')}
 value={rescheduleDate}
 onChange={(e) => setRescheduleDate(e.target.value)}
 className="w-full bg-white/10 backdrop-blur-md border border-slate-205 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-850 focus:outline-hidden focus:ring-2 focus:ring-blue-500 transition-all font-mono shadow-inner"
 />
 </div>

 <div>
 <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-2 italic">
 Novo Horário
 </label>
 <input
 type="time"
 required
 value={rescheduleTime}
 onChange={(e) => setRescheduleTime(e.target.value)}
 className="w-full bg-white/10 backdrop-blur-md border border-slate-205 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-850 focus:outline-hidden focus:ring-2 focus:ring-blue-500 transition-all font-mono shadow-inner"
 />
 </div>

 {rescheduleError && (
 <p className="text-xs text-red-600 font-bold bg-red-50/10 p-2.5 rounded-lg border border-red-200/50">
 {rescheduleError}
 </p>
 )}
 </div>

 <div className="flex gap-4 pt-4">
 <Button
 type="button"
 variant="outline"
 className="flex-1 py-3 font-black uppercase tracking-widest text-xs border-white/20"
 onClick={() => setIsRescheduleModalOpen(false)}
 disabled={isSubmitting}
 >
 Cancelar
 </Button>
 <Button
 type="submit"
 variant="primary"
 className="flex-1 py-3 font-black uppercase tracking-widest text-xs bg-blue-900 text-white border-none transition-all"
 disabled={isSubmitting}
 >
 {isSubmitting ? 'Salvando...' : 'Reagendar'}
 </Button>
 </div>
 </form>
 </Modal>
 </div>
 );
};
