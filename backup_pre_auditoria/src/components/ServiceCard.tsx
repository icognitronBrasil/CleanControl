import React from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useUI } from '../contexts/UIContext';
import { Service, Client, TeamMember, ActivityLog } from '../types';
import { formatPhone, formatCurrency } from '../utils/formatters';
import { Button } from './ui/Button';
import { 
 MapPin, Phone, MessageSquare, CheckCircle2, 
 RotateCcw, User, Copy, CreditCard, UserCog, Plus, Edit, History, CalendarDays, ThumbsUp,
 Clock, Camera, Truck, ChevronRight, CheckCircle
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
 highlighted
}) => {
 const navigate = useNavigate();
 const { setAgendaView, setAgendaDate } = useUI();
 const isRework = !!service.rework_reason;
 const hasRugs = service.items.some(item => item.description.toLowerCase().includes('tapete') || item.description.toLowerCase().includes('carpete') || item.type?.toLowerCase().includes('carpete'));
 const isOnlyRugs = service.items.length > 0 && service.items.every(item => item.description.toLowerCase().includes('tapete') || item.description.toLowerCase().includes('carpete') || item.type?.toLowerCase().includes('carpete'));
 const rugsList = service.items.filter(item => item.description.toLowerCase().includes('tapete') || item.description.toLowerCase().includes('carpete') || item.type?.toLowerCase().includes('carpete'));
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
         const payments = await db.payments.where('service_id').equals(originalService.id!).toArray();
         const totalPaid = payments.reduce((acc, p) => acc + p.amount, 0);
         setParentBalance(originalService.total_price - totalPaid);
      };
      calcBalance();
    }
  }, [service, originalService]);

  React.useEffect(() => {
     db.team.where('active').equals('true').toArray().then(setAllTeamMembers);
  }, []);

 const fetchRework = async () => {
 if (!service.id) return;
 try {
 const reworksForThis = await db.services
 .filter(s => s.original_service_id === service.id)
 .toArray();
 reworksForThis.sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
 setCardReworks(reworksForThis);
 } catch (err) {
 console.error(err);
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

 const handleDbUpdate = () => {
 fetchRework();
 fetchOriginal();
 if (isAuditModalOpen) {
 fetchAuditLogs();
 fetchHistoryData();
 }
 };

 window.addEventListener('cleancontrol-db-updated', handleDbUpdate);
 return () => {
 window.removeEventListener('cleancontrol-db-updated', handleDbUpdate);
 };
 }, [service.id, service.original_service_id, isAuditModalOpen]);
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

 // Save to Database
 await db.services.update(service.id!, { scheduled_at: targetDate });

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
 <p className="text-xs lg:text-sm text-slate-300 flex items-center gap-2 font-bold">
 <MapPin size={16} className="text-slate-300" /> {client?.address}{client?.bairro ? ` • ${client.bairro}` : ''}{client?.cidade ? ` • ${client.cidade}` : ''}
 </p>
 {client?.phone && (
 <div className="flex items-center gap-2 text-sm text-slate-300  font-mono">
 <Phone size={16} className="text-slate-300" /> {formatPhone(client.phone)}
 </div>
 )}
 {service.status === 'concluido' && isRework && originalService && (
 <div className="mt-2 lg:mt-3 text-xs lg:text-xs font-black text-amber-800 bg-amber-900/20 backdrop-blur-md px-3 lg:px-4 py-2 lg:py-3 border border-amber-200 rounded-xl flex items-center gap-2 w-fit shadow-xs">
 <CalendarDays size={14} className="text-amber-600 shrink-0" />
 <span>Data original: <span className="font-black italic text-amber-950 ">{format(new Date(originalService.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}</span></span>
 </div>
 )}
 </div>
 
 <div className="mt-2 lg:mt-5 mb-1.5 flex flex-wrap items-center gap-2 lg:gap-3">
          {service.is_delivery ? (
             <span className="text-xs lg:text-xs font-black text-blue-900 bg-blue-900/30 backdrop-blur-md px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-blue-100 shadow-sm whitespace-nowrap flex items-center gap-2">
               <Truck size={16} /> Entrega {!isRework && "(R$ 0,00)"}
             </span>
           ) : (
             !isRework && (
               <span className="text-xs lg:text-xs font-black text-blue-900 bg-blue-900/30 backdrop-blur-md px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-blue-100 shadow-sm whitespace-nowrap">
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
 <span className="text-xs lg:text-xs font-black text-emerald-800 bg-emerald-900/20 backdrop-blur-md px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-emerald-100 shadow-xs flex items-center gap-2 whitespace-nowrap">
 <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
 <span className="hidden sm:inline">Pago via: </span><span className="underline decoration-wavy decoration-emerald-500/30">{service.payment_method}</span>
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
 {item.description}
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
 "text-xs lg:text-sm text-blue-600 font-black flex items-center gap-2 italic uppercase tracking-wider bg-blue-50/50 w-fit px-3 py-1 lg:py-1.5 rounded-xl transition-colors",
 service.status !== 'concluido' ? "cursor-pointer hover:bg-blue-100" : "opacity-60 cursor-default"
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
 "text-xs lg:text-sm text-slate-300 font-black flex items-center gap-2 italic uppercase tracking-wider bg-white/10 backdrop-blur-md w-fit px-3 py-1 lg:py-1.5 rounded-xl transition-colors border border-dashed border-slate-300 ",
 service.status !== 'concluido' ? "cursor-pointer hover:bg-white/10" : "opacity-50 cursor-default"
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
  (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? "bg-red-100 text-red-700 border border-red-200" :
  service.status === 'agendado' ? "bg-blue-100 text-blue-700 border border-blue-200" :
  (service.status === 'concluido' && isRework) ? "bg-amber-100 text-amber-700 border border-amber-300 " :
  service.status === 'concluido' ? "bg-white/10 text-slate-300 border border-white/20 " :
  "bg-emerald-100 text-emerald-700 border border-emerald-200"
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
  ? "bg-emerald-900/20 backdrop-blur-md text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
  : "bg-red-900/20 backdrop-blur-md text-red-700 border border-red-200 hover:bg-red-100"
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
 <span className="text-xs lg:text-xs font-black uppercase text-slate-300 tracking-widest pl-1 lg:pl-0">
   {service.is_delivery ? 'Turno' : 'Horário'}
 </span>
 <span className="text-lg lg:text-xl font-mono font-black text-blue-900 bg-blue-50/50 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-xl border border-blue-100 flex items-center gap-2 shadow-sm">
 <Clock size={16} className="text-blue-600 animate-pulse lg:w-5 lg:h-5" />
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
 : "bg-white/10 text-slate-300 border-slate-300 hover:bg-white/10"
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
 const CARD_BTN_CLASS = "w-full h-8 lg:h-9 text-xs sm:text-xs lg:text-xs font-black uppercase tracking-tight px-1 lg:px-2 flex items-center justify-center border-none transition-all active:scale-95 disabled:!bg-white/10 disabled:!text-slate-300 disabled:!shadow-none disabled:opacity-70 disabled:cursor-not-allowed disabled:active:!transform-none relative overflow-hidden group/btn rounded-lg";
 return (
 <>
 {service.status !== 'retrabalho' && (
 <>
 <Button 
 variant="primary" 
 size="sm" 
 disabled={service.status === 'concluido'}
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
 disabled={service.status === 'concluido'}
 className={cn(CARD_BTN_CLASS, "bg-amber-500 hover:bg-amber-400 text-white shadow-[2px_2px_0px_#92400e] lg:shadow-[3px_3px_0px_#92400e] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Copiar mensagem"
 onClick={(e) => {
 e.stopPropagation();
 onCopy(service);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/20 via-transparent to-transparent opacity-50" />
 <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/30" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <Copy size={12} className={cn("sm:size-[14px]", isCopied && "animate-bounce")} />
 <span>{isCopied ? 'Copiado' : 'Copiar'}</span>
 </span>
 </Button>
 <Button 
 variant="primary" 
 size="sm" 
 disabled={service.status === 'concluido'}
 className={cn(CARD_BTN_CLASS, "bg-blue-900 hover:bg-blue-800 text-white shadow-[2px_2px_0px_#1e1b4b] lg:shadow-[3px_3px_0px_#1e1b4b] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 onClick={(e) => {
 e.stopPropagation();
 onFinish(service.id!);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/10 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/20" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <CheckCircle2 size={12} className="sm:size-[13px]" /> 
 <span>{service.status === 'agendado_entrega' ? 'Entregue' : (hasRugs && service.items.every(i => i.type === 'tapete' || i.type === 'carpete') ? 'Coletado' : 'Finalizar')}</span>
 </span>
 </Button>
 {onEditService && (
 <Button 
 variant="primary" 
 size="sm" 
 disabled={service.status === 'concluido'}
 className={cn(CARD_BTN_CLASS, "bg-indigo-600 hover:bg-indigo-500 text-white shadow-[2px_2px_0px_#4338ca] lg:shadow-[3px_3px_0px_#4338ca] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
 title="Editar Orçamento / Pedido"
 onClick={(e) => {
 e.stopPropagation();
 onEditService(service);
 }}
 >
 <div className="absolute inset-0 bg-linear-to-tr from-white/10 via-transparent to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity" />
 <span className="relative z-10 flex flex-col lg:flex-row items-center gap-1 sm:gap-1.5 font-extrabold pb-[1px] leading-none">
 <Edit size={12} className="sm:size-[13px]" /> 
 <span>Pedido</span>
 </span>
 </Button>
 )}
 <Button 
 variant="primary" 
 size="sm" 
 disabled={service.status === 'concluido'}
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
 <span>Retraba-<span className="lg:hidden">...</span><span className="hidden lg:inline">lho</span></span>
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
 className={cn(CARD_BTN_CLASS, "bg-white/10 hover:bg-white/10 text-blue-900 shadow-[2px_2px_0px_#94a3b8] lg:shadow-[3px_3px_0px_#94a3b8] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]")}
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
 {!service.is_delivery && hasRugs && service.status !== 'orcamento' && service.status !== 'cancelado' && (
   <div className="mt-4 p-4 bg-gradient-to-r from-slate-100 to-slate-50 rounded-2xl border border-white/20 shadow-sm" onClick={(e) => e.stopPropagation()}>
     <div className="flex items-center gap-2 mb-3">
       <Truck size={16} className="text-slate-300" />
       <h4 className="text-xs font-black uppercase text-slate-200 tracking-widest">Fluxo de Tapetes</h4>
     </div>
     <div className="space-y-2">
       {rugsList.map((rug, idx) => {
         const currentStatus = rug.rug_status || 'coletado';
         return (
           <div key={rug.id || idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-800/80 backdrop-blur-md p-2.5 rounded-xl border border-white/20">
             <span className="text-sm font-bold text-white">{rug.description}</span>
             <div className="flex flex-wrap items-center gap-1.5">
               {['coletado', 'em_lavagem', 'pronto', 'entrega_agendada', 'entregue'].map(st => (
                 <button
                   key={st}
                   disabled={service.status === 'concluido' && st !== currentStatus && st !== 'entrega_agendada' && st !== 'entregue'}
                   onClick={async (e) => {
                      e.stopPropagation();
                      const newItems = [...service.items];
                      const itemIndex = newItems.findIndex(i => i.id === rug.id);
                      if (itemIndex > -1) {
                         newItems[itemIndex].rug_status = st as any;
                         await db.services.update(service.id!, { items: newItems });
                         window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));
                      }
                   }}
                   className={cn(
                     "text-xs font-bold px-2 py-1 rounded-md uppercase tracking-wider transition-all",
                     currentStatus === st 
                       ? (st === 'pronto' ? "bg-emerald-500 text-white" : st === 'em_lavagem' ? "bg-blue-500 text-white" : "bg-slate-700 text-white")
                       : "bg-white/10 text-slate-300 hover:bg-white/10"
                   )}
                 >
                   {st.replace('_', ' ')}
                 </button>
               ))}
             </div>
           </div>
         );
       })}
     </div>
     
     {rugsList.some(r => r.rug_status === 'pronto') && (
       <Button 
         variant="primary" 
         size="sm"
         className="mt-3 w-full bg-blue-900 hover:bg-blue-800 text-white border-none"
         onClick={(e) => {
            e.stopPropagation();
            setSelectedRugsForDelivery(rugsList.filter(r => r.rug_status === 'pronto').map(r => r.id));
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
 onClick={rootService ? (e) => {
 e.stopPropagation();
 setIsAuditModalOpen(false);
 navigate(`/agenda?service=${rootService.id}`);
 } : undefined}
 className={cn(
 "p-4 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all",
 rootService 
 ? "bg-gradient-to-r from-blue-900/40 to-slate-800/60 border-blue-100 hover:border-blue-300 cursor-pointer active:scale-[0.99] group/header" 
 : "bg-gradient-to-r from-slate-700/60 to-slate-800/60 border-white/20 "
 )}
 title={rootService ? "Ir para o agendamento original na agenda" : ""}
 >
 <div className="space-y-3">
 <div>
 <p className="text-xs font-black uppercase text-blue-600 tracking-wider mb-1">Cliente</p>
 <h3 className="text-lg font-bold text-white capitalize">
 {client?.name || 'Cliente Desconhecido'}
 </h3>
 </div>
 <div>
 <p className="text-xs font-black uppercase text-slate-300 tracking-wider mb-1">Itens do Pedido Original</p>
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
 onClick={hasRework ? (e) => {
 e.stopPropagation();
 setIsAuditModalOpen(false);
 navigate(`/agenda?service=${targetRework.id}`);
 } : undefined}
 className={cn(
 "text-xs font-bold px-2.5 py-1 rounded-md border shadow-xs transition-all",
 hasRework
 ? "bg-red-600 text-white border-red-700 animate-pulse font-black cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
 : "bg-slate-800/80 backdrop-blur-md border-white/20 text-slate-200 "
 )}
 title={hasRework ? "Clique para ir ao agendamento deste retrabalho na agenda" : undefined}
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
 <p className="text-xs font-black uppercase text-slate-300 tracking-wider mb-1">Data Original do Primeiro Agendamento (Clique para ver)</p>
 <p className="text-xs lg:text-xs font-black text-slate-200 font-mono flex items-center gap-1.5 sm:justify-end group-hover/header:text-blue-600 transition-colors">
 <CalendarDays size={14} className="text-blue-500 animate-pulse" />
 {format(new Date(rootService.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}
 </p>
 </div>
 )}
 </div>
 )}

 {/* Operator identification field */}
 <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-inner">
 <label className="block text-xs font-black uppercase text-slate-300 tracking-wider mb-2 italic">
 Seu Nome de Atendente (Gravado nas alterações)
 </label>
 <input 
 type="text"
 value={operatorName}
 onChange={(e) => handleSaveOperatorName(e.target.value)}
 className="w-full bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
 placeholder="Digite seu nome..."
 />
 </div>

 {/* Related Reworks History List */}
 <div className="space-y-3">
 <h4 className="text-xs font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5 italic">
 <RotateCcw size={14} className="text-amber-500 animate-spin-slow" /> Histórico de Retrabalhos Relacionados
 </h4>

 {relatedReworks.length === 0 ? (
 <div className="p-6 text-center bg-slate-700/60 rounded-2xl border border-dashed border-white/20 ">
 <p className="text-xs text-slate-300 font-bold italic">Nenhum retrabalho associado a este serviço.</p>
 </div>
 ) : (
 <div className="grid gap-4">
 {relatedReworks.map((rework, index) => (
 <div 
 key={rework.id || index} 
 onClick={(e) => {
 e.stopPropagation();
 setIsAuditModalOpen(false);
 navigate(`/agenda?service=${rework.id}`);
 }}
 className={cn(
 "p-4 rounded-xl border relative overflow-hidden transition-all shadow-sm cursor-pointer hover:shadow-md active:scale-[0.99] group/rework",
 (rework.status === 'retrabalho' || rework.status === 'retrabalho_agendado') 
 ? "bg-red-900/40 border-red-200 hover:border-red-400" 
 : "bg-amber-900/40 border-amber-200 hover:border-amber-400"
 )}
 title="Clique para ir até este agendamento na agenda"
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
 <span className="text-xs font-black font-mono text-slate-300 ">
 #{index + 1}
 </span>
 </div>

 <div className="space-y-3">
 {/* Technician & Date of Execution */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
 <div>
 <p className="text-xs font-black uppercase text-slate-300 tracking-wider mb-0.5">Técnico Responsável</p>
 <p className="font-bold text-white flex items-center gap-1.5 capitalize">
 <User size={13} className="text-slate-300 " />
 {rework.technicianName}
 </p>
 </div>
 <div>
 <p className="text-xs font-black uppercase text-slate-300 tracking-wider mb-0.5">Execução do Retrabalho (Clique para ver)</p>
 <p className="font-bold text-white font-mono flex items-center gap-1.5 group-hover/rework:text-blue-600 transition-colors">
 <CalendarDays size={13} className="text-slate-300 group-hover/rework:scale-110 transition-transform" />
 {format(new Date(rework.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}
 </p>
 </div>
 </div>

 {/* Items affected during the rework */}
 <div>
 <p className="text-xs font-black uppercase text-slate-300 tracking-wider mb-1">Itens afetados no retrabalho</p>
 <div className="flex flex-wrap gap-1">
 {rework.items.map((item, idx) => (
 <span 
 key={item.id || idx} 
 className="text-xs sm:text-sm px-2.5 py-1 rounded-md font-black italic bg-slate-800/80 backdrop-blur-md border border-white/20 text-white shadow-sm"
 >
 {item.description}
 </span>
 ))}
 </div>
 </div>

 {/* Rework Reason */}
 <div>
 <p className="text-xs font-black uppercase text-slate-300 tracking-wider mb-0.5">Motivo do Retrabalho</p>
 <p className="text-xs font-bold text-slate-200 italic bg-slate-700/80 p-2.5 rounded-lg border border-white/20 leading-relaxed group-hover/rework:bg-slate-800/80 backdrop-blur-md transition-colors">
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
 <h4 className="text-xs font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5 italic">
 <History size={14} className="text-blue-900 " /> Linha do Tempo de Ações
 </h4>
 
 {auditLogs.length === 0 ? (
 <div className="p-8 text-center bg-slate-700/60 rounded-2xl border border-dashed border-white/20 ">
 <p className="text-sm text-slate-300 font-bold italic">Sem alterações ou registros recentes gravados para este serviço.</p>
 <p className="text-xs text-slate-300 mt-1 uppercase font-semibold">Os registros de auditoria aparecem conforme o serviço for atualizado.</p>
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
 
 <div className="bg-slate-800/80 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 shadow-sm hover:border-white/20 transition-all">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
 <span className="text-xs font-black uppercase tracking-wider text-blue-900 italic">
 {log.action}
 </span>
 <span className="text-xs text-slate-300 font-bold font-mono">
 {new Date(log.timestamp).toLocaleString('pt-BR')}
 </span>
 </div>
 
 <p className="text-xs text-slate-200 font-medium leading-relaxed mt-1">
 {detailsText}
 </p>
 
 <div className="mt-2 text-xs font-black uppercase tracking-widest text-slate-300 bg-white/10 backdrop-blur-md px-2 py-0.5 rounded w-fit italic">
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
          {rugsList.filter(r => r.rug_status === 'pronto').map(rug => (
             <label key={rug.id} className={cn("flex items-center gap-2 p-2 rounded-lg border cursor-pointer", selectedRugsForDelivery.includes(rug.id) ? "bg-slate-800/80 backdrop-blur-md border-blue-200" : "bg-white/50 border-transparent opacity-50")}>
               <input 
                 type="checkbox" 
                 checked={selectedRugsForDelivery.includes(rug.id)}
                 onChange={(e) => {
                    if (e.target.checked) setSelectedRugsForDelivery(prev => [...prev, rug.id]);
                    else setSelectedRugsForDelivery(prev => prev.filter(id => id !== rug.id));
                 }}
                 className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
               />
               <span className="text-sm font-bold text-slate-200">{rug.description}</span>
             </label>
          ))}
        </div>
      </div>
      
      <div className="space-y-4">
        <div>
           <label className="block text-xs font-black uppercase text-slate-300 tracking-wider mb-2 italic">Data da Entrega</label>
           <input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
           <label className="block text-xs font-black uppercase text-slate-300 tracking-wider mb-2 italic">Turno</label>
           <select value={deliveryTurn} onChange={e => setDeliveryTurn(e.target.value as any)} className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500">
             <option value="manha">Manhã (08:00 - 12:00)</option>
             <option value="tarde">Tarde (13:00 - 18:00)</option>
             <option value="integral">Integral (Qualquer horário)</option>
           </select>
        </div>
        <div>
           <label className="block text-xs font-black uppercase text-slate-300 tracking-wider mb-2 italic">Técnico Entregador</label>
           <select value={deliveryTechnicianId} onChange={e => setDeliveryTechnicianId(Number(e.target.value))} className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500">
             <option value="">Selecione o técnico...</option>
             {allTeamMembers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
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
           
           const deliveryService: Service = {
              client_id: service.client_id,
              team_member_id: deliveryTechnicianId ? Number(deliveryTechnicianId) : undefined,
              type: 'coleta_entrega',
              items: service.items.filter(i => selectedRugsForDelivery.includes(i.id)),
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
              delivered_items: selectedRugsForDelivery,
              original_service_id: service.id
           };
           await db.services.add(deliveryService);
           
           // Update rug status in original to 'entrega_agendada'
           const newItems = [...service.items];
           newItems.forEach(i => {
             if (selectedRugsForDelivery.includes(i.id)) {
                i.rug_status = 'entrega_agendada';
             }
           });
           await db.services.update(service.id!, { items: newItems });
           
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
 <p className="text-xs font-bold text-slate-300 uppercase tracking-widest italic">
 Insira a nova data e horário para este serviço:
 </p>

 <div className="space-y-4">
 <div>
 <label className="block text-xs font-black uppercase text-slate-300 tracking-wider mb-2 italic">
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
 <label className="block text-xs font-black uppercase text-slate-300 tracking-wider mb-2 italic">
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
