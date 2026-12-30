import React, { useState, useMemo } from 'react';
import { Service, ServiceItem, Client, TeamMember, StockItem, Expense, Equipment, Vehicle } from '../types';
import toast from 'react-hot-toast';
import { useServices } from '../hooks/useServices';
import { useClients } from '../hooks/useClients';
import { useStock } from '../hooks/useStock';
import { useTeam } from '../hooks/useTeam';
import { 
 TrendingUp, Users, DollarSign, Package, 
 Calendar as CalendarIcon, ArrowRight, AlertCircle,
 BarChart, Wallet, Briefcase, FileText,
 CheckCircle2, Copy, Plus, RotateCcw, UserCog, User, ThumbsUp
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { format, isAfter, isSameMonth, subMonths, isToday, startOfDay, endOfDay, isWithinInterval, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatPhone } from '../utils/formatters';
import { motion, AnimatePresence } from 'motion/react';
import { ServiceCard } from '../components/ServiceCard';
import { getWhatsAppLink } from '../utils/whatsapp';
import { isTapeteItem } from '../utils/itemRules';
import { getServiceCompetenceDate, isFiadoPayment } from '../utils/financialCompetence';

const container = {
 hidden: { opacity: 0 },
 show: {
 opacity: 1,
 transition: {
 staggerChildren: 0.1
 }
 }
};

const item = {
 hidden: { opacity: 0, y: 20 },
 show: { opacity: 1, y: 0 }
};

import { simulateDatabase } from '../utils/seedDatabase';
import { db } from '../lib/db';
import { Button } from '../components/ui/Button';
import { Database, AlertTriangle, Terminal, Search, Trash2, Clock } from 'lucide-react';
import { FinishServiceModal } from '../components/dashboard/FinishServiceModal';
import { ReciboModal } from '../components/recibo/ReciboModal';
import { CancelServiceModal } from '../components/dashboard/CancelServiceModal';
import { TeamChangeModal } from '../components/dashboard/TeamChangeModal';
import { Modal } from '../components/ui/Modal';
import { useUI } from '../contexts/UIContext';
import NovoOrcamento from '../components/NovoOrcamento';
import RetrabalhoModal from '../components/RetrabalhoModal';
import WhatsAppModal from '../components/WhatsAppModal';
import { OpenServicesModal } from '../components/dashboard/OpenServicesModal';
import { MonthlyServicesModal } from '../components/dashboard/MonthlyServicesModal';

export default function Dashboard() {
 const { setAgendaView, setAgendaDate } = useUI();
 const [isSeeding, setIsSeeding] = useState(false);
 const [showSeedConfirm, setShowSeedConfirm] = useState(false);
 const { services, loading: loadingServices, updateService, refresh: refreshServices } = useServices();
 const { clients, refresh: refreshClients } = useClients();
 const { stock, refresh: refreshStock } = useStock();
 const { team, refresh: refreshTeam } = useTeam();
 const navigate = useNavigate();

 const clientMap = useMemo(() => new Map(clients.map(c => [c.id, c])), [clients]);
 const teamMap = useMemo(() => new Map(team.map(t => [t.id, t])), [team]);
 const [copiedServiceId, setCopiedServiceId] = useState<number | null>(null);
 const [finishingServiceId, setFinishingServiceId] = useState<number | null>(null);
  const [reciboModalOpen, setReciboModalOpen] = useState(false);
  const [reciboModalService, setReciboModalService] = useState<Service | null>(null);
  const [reciboModalClient, setReciboModalClient] = useState<Client | null>(null);
  const [reciboModalTech, setReciboModalTech] = useState<TeamMember | null>(null);

  const handleOpenReceipt = (service: Service) => {
    const cl = clientMap.get(service.client_id) || null;
    const tc = service.team_member_id ? teamMap.get(service.team_member_id) : null;
    setReciboModalService(service);
    setReciboModalClient(cl);
    setReciboModalTech(tc || null);
    setReciboModalOpen(true);
  };
 const [idToEditClient, setIdToEditClient] = useState<number | null>(null);
 const [showFinishSuccess, setShowFinishSuccess] = useState(false);
 const [headerHeight, setHeaderHeight] = useState(96); // Fallback inicial

 React.useEffect(() => {
   const updateHeaderHeight = () => {
     const header = document.querySelector('header');
     if (header) {
       setHeaderHeight(header.offsetHeight);
     }
   };
   
   // Atualiza imediatamente e adiciona listener
   updateHeaderHeight();
   
   // Pequeno delay para garantir que imagens (logo) carregaram e mudaram a altura
   const timeoutId = setTimeout(updateHeaderHeight, 100);
   
   window.addEventListener('resize', updateHeaderHeight);
   return () => {
     window.removeEventListener('resize', updateHeaderHeight);
     clearTimeout(timeoutId);
   };
 }, []);
 const [serviceToChangeTeam, setServiceToChangeTeam] = useState<Service | null>(null);
 const [showOpenServicesModal, setShowOpenServicesModal] = useState(false);
 const [showMonthlyServicesModal, setShowMonthlyServicesModal] = useState(false);
 const [serviceToEdit, setServiceToEdit] = useState<Service | null>(null);
 const [selectedServiceForRework, setSelectedServiceForRework] = useState<Service | null>(null);
 const [selectedServiceToFinish, setSelectedServiceToFinish] = useState<Service | null>(null);

 const originalServiceObj = useMemo(() => {
 if (!selectedServiceToFinish?.original_service_id) return null;
 return services.find(s => s.id === selectedServiceToFinish.original_service_id) || null;
 }, [selectedServiceToFinish, services]);

 const isOriginalPaid = !!(originalServiceObj?.payment_method);

 const [serviceActionChoice, setServiceActionChoice] = useState<Service | null>(null);
  
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [whatsAppModalService, setWhatsAppModalService] = useState<Service | null>(null);
  const [whatsAppModalClient, setWhatsAppModalClient] = useState<Client | null>(null);
  const [whatsAppModalTechnician, setWhatsAppModalTechnician] = useState<TeamMember | null>(null);

 const handleFinishRework = async () => {
 if (selectedServiceToFinish) {
 const pm = originalServiceObj?.payment_method 
 ? `Garantia (${originalServiceObj.payment_method})` 
 : 'Garantia (Sem Custo)';
 await updateService(selectedServiceToFinish.id, { 
 status: 'concluido',
 payment_method: pm,
 payment_date: new Date(),
 finished_at: new Date()
 });
 setSelectedServiceToFinish(null);
 refreshServices();
 }
 };

 const handleInitiateServiceAction = (service: Service) => {
 setServiceActionChoice(service);
 };

 const getConfirmationMessage = (service: Service) => {
 const client = clientMap.get(service.client_id);
 if (!client) return '';
 
 const technician = teamMap.get(service.team_member_id);
 const date = new Date(service.scheduled_at);
 const dateStr = format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
 const timeStr = format(date, "HH:mm");
 
 return `Olá, ${client.name}! Tudo bem? Gostaríamos de confirmar seu agendamento para o dia ${dateStr} às ${timeStr}. O técnico responsável pelo serviço será o ${technician?.name || 'ainda a definir'}. Nos vemos em breve!`;
 };

  const handleSendWhatsApp = (service: Service) => {
    const client = clientMap.get(service.client_id);
    if (!client) return;
    const technician = teamMap.get(service.team_member_id) || null;
    setWhatsAppModalService(service);
    setWhatsAppModalClient(client);
    setWhatsAppModalTechnician(technician);
    setWhatsAppModalOpen(true);
  };

 const handleCopyMessage = (service: Service) => {
 const message = getConfirmationMessage(service);
 navigator.clipboard.writeText(message);
 setCopiedServiceId(service.id);
 setTimeout(() => setCopiedServiceId(null), 2000);
 };

 const handleFinishConfirm = async (paymentMethod: string, installments?: number, openReceipt?: boolean) => {
    if (!finishingServiceId) return;
    const targetId = finishingServiceId;
    const now = new Date();
    const targetService = services.find(s => s.id === targetId);
    const updatedItems = targetService?.items?.some(i => isTapeteItem(i))
      ? targetService.items.map(it =>
          isTapeteItem(it)
            ? {
                ...it,
                rug_status: 'entregue' as const,
                rug_delivered_at: it.rug_status === 'entregue' && it.rug_delivered_at ? it.rug_delivered_at : now,
              }
            : it
        )
      : undefined;

    await updateService(targetId, {
      status: 'concluido',
      ...(targetService?.originated_from_budget || targetService?.budget_stage ? { budget_stage: 'finalizado' as const } : {}),
      ...(updatedItems ? { items: updatedItems } : {}),
      payment_method: paymentMethod as any,
      payment_installments: paymentMethod === 'CRÉDITO' ? installments : undefined,
      payment_date: now,
      finished_at: now,
    });
    setFinishingServiceId(null);
    setShowFinishSuccess(true);
    setTimeout(() => setShowFinishSuccess(false), 2000);
    refreshServices();
    if (openReceipt && targetService) {
      handleOpenReceipt({
        ...targetService,
        status: 'concluido',
        payment_method: paymentMethod as any,
        payment_installments: paymentMethod === 'CRÉDITO' ? installments : undefined,
        payment_date: now,
        finished_at: now,
      });
    }
  };

 const handleTeamSwapConfirm = async (serviceId: number, teamId: number) => {
    await updateService(serviceId, { team_member_id: teamId });
    setServiceToChangeTeam(null);
    refreshServices();
  };

  const handleSeed = async () => {
    setShowSeedConfirm(false);
    
    // Proteção V3 contra Morte de Cache do IndexedDB
    try {
      const currentCount = await db.services.count();
      if (currentCount > 200) {
        toast.error('Memória Local Cheia! Limpe os dados do app antes de simular novamente para evitar sobrecarga.', { duration: 6000 });
        return;
      }
    } catch (e) {
      console.error(e);
    }

    setIsSeeding(true);
    try {
      await simulateDatabase();
      // Force refresh all contexts
      await Promise.all([
        refreshServices(),
        refreshClients(),
        refreshStock(),
        refreshTeam()
      ]);
      window.location.reload();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao popular banco de dados.');
    } finally {
      setIsSeeding(false);
    }
  };

  const [today, setToday] = useState(() => new Date());

  React.useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      if (!isSameDay(now, today)) {
        setToday(now);
      }
    }, 1000 * 60 * 60);
    return () => clearInterval(interval);
  }, [today]);

 const activeServices = useMemo(() => {
 return services.filter(s => s.status !== 'orcamento' && s.status !== 'cancelado' && s.status !== 'concluido');
 }, [services]);

  const sortedOpenServices = useMemo(() => {
  return [...activeServices]
  .filter(s => s.total_price > 0)
  .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
  }, [activeServices]);

 const monthlyServices = useMemo(() => {
 const currentMonth = today.getMonth();
 const currentYear = today.getFullYear();
 return services.filter(s => {
 const date = getServiceCompetenceDate(s);
 return s.status === 'concluido' &&
 !isFiadoPayment(s.payment_method) &&
 s.total_price > 0 &&
 date.getMonth() === currentMonth && 
 date.getFullYear() === currentYear;
 }).sort((a, b) => getServiceCompetenceDate(a).getTime() - getServiceCompetenceDate(b).getTime());
 }, [services, today]);

 const todayServices = useMemo(() => {
 return activeServices.filter(s => isSameDay(new Date(s.scheduled_at), today));
 }, [activeServices, today]);

 const lowStock = useMemo(() => {
 return stock.filter(item => item.quantity <= item.min_quantity);
 }, [stock]);

 const pendingBudgets = useMemo(() => {
 return services.filter(s => s.status === 'orcamento');
 }, [services]);

 const activeBudgetsCount = useMemo(() => {
 return services.filter(s => {
 if (s.status !== 'orcamento') return false;
 if (!s.expires_at) return true;
 return !isAfter(today, new Date(s.expires_at));
 }).length;
 }, [services, today]);

 const expiredBudgetsCount = useMemo(() => {
 return services.filter(s => {
 if (s.status !== 'orcamento') return false;
 if (!s.expires_at) return false;
 const expDate = new Date(s.expires_at);
 const isExpired = isAfter(today, expDate);
 const inCurrentMonth = expDate.getMonth() === today.getMonth() && expDate.getFullYear() === today.getFullYear();
 return isExpired && inCurrentMonth;
 }).length;
 }, [services, today]);

 const reworkServices = useMemo(() => {
 return services.filter(s => s.rework_reason && (s.status === 'retrabalho' || s.status === 'retrabalho_agendado'));
 }, [services]);

 const [faturamentoMensal, setFaturamentoMensal] = useState<number>(() => {
 try {
 const cached = localStorage.getItem('cleancontrol_cached_faturamento_mensal');
 if (cached) {
 const parsed = JSON.parse(cached);
 const currentMonth = new Date().getMonth();
 const currentYear = new Date().getFullYear();
 if (parsed.month === currentMonth && parsed.year === currentYear) {
 return parsed.value;
 }
 }
 } catch (e) {
 console.error("Erro ao carregar cache do faturamento:", e);
 }
 return 0;
 });

 React.useEffect(() => {
 if (loadingServices) return;

 const timer = setTimeout(() => {
 const currentMonth = today.getMonth();
 const currentYear = today.getFullYear();
 const computed = services
 .filter(s => {
 const date = getServiceCompetenceDate(s);
 return s.status === 'concluido' && 
 !isFiadoPayment(s.payment_method) &&
 s.total_price > 0 &&
 date.getMonth() === currentMonth && 
 date.getFullYear() === currentYear;
 })
 .reduce((acc, s) => acc + s.total_price, 0);

 const cacheObj = {
 value: computed,
 month: currentMonth,
 year: currentYear,
 count: services.length,
 updatedAt: new Date().toISOString()
 };

 localStorage.setItem('cleancontrol_cached_faturamento_mensal', JSON.stringify(cacheObj));
 setFaturamentoMensal(computed);
 }, 0);

 return () => clearTimeout(timer);
 }, [services, today, loadingServices]);

 const valorEmAbertoMensal = useMemo(() => {
 return sortedOpenServices
  .filter(s => {
    const d = new Date(s.scheduled_at);
    return !isNaN(d.getTime()) && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  })
  .reduce((acc, s) => acc + s.total_price, 0);
 }, [sortedOpenServices, today]);

 const numeroDeServicosEmAberto = useMemo(() => {
 return sortedOpenServices.length;
 }, [sortedOpenServices]);

 const orcamentosConcluidosNomes = useMemo(() => {
 return services.filter(s => {
 const date = getServiceCompetenceDate(s);
 return s.status === 'concluido' && 
 !isFiadoPayment(s.payment_method) &&
 s.total_price > 0 &&
 date.getMonth() === today.getMonth() && 
 date.getFullYear() === today.getFullYear();
 }).length;
 }, [services, today]);

 const stats = [
  { 
    name: `Faturamento (${format(today, 'MM/yy', { locale: ptBR })})`, 
    value: faturamentoMensal, 
    customRender: () => (
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-baseline gap-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-black text-slate-400">
            R$
          </span>
          <span className="text-[13px] min-[360px]:text-[14px] sm:text-[15px] lg:text-[16px] xl:text-[15px] 2xl:text-[17px] font-black text-white tracking-tight leading-none truncate">
            {faturamentoMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-[11px] sm:text-xs font-black text-emerald-400 leading-none">
            {orcamentosConcluidosNomes}
          </span>
          <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Pagos
          </span>
        </div>
      </div>
    ),
    icon: DollarSign, 
    color: 'bg-emerald-600', 
    link: '/financeiro',
    isMonthlyClickableModal: true,
    description: 'Soma de todos os serviços concluídos e devidamente faturados neste mês.'
  },
  { 
    name: 'Em Aberto', 
    value: valorEmAbertoMensal, 
    customRender: () => (
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-baseline gap-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-black text-slate-400">
            R$
          </span>
          <span className="text-[13px] min-[360px]:text-[14px] sm:text-[15px] lg:text-[16px] xl:text-[15px] 2xl:text-[17px] font-black text-white tracking-tight leading-none truncate">
            {valorEmAbertoMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-[11px] sm:text-xs font-black text-sky-400 leading-none">
            {numeroDeServicosEmAberto}
          </span>
          <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Serviços
          </span>
        </div>
      </div>
    ),
    icon: Wallet, 
    color: 'bg-blue-900', 
    link: '/agenda', 
    isClickableModal: true,
    description: 'Soma total de todos os serviços agendados, em andamento ou em retrabalho que ainda não foram concluídos.'
  },
  { 
    name: 'Orçamentos (Mês)', 
    value: `${activeBudgetsCount} Ativos / ${expiredBudgetsCount} Exp.`, 
    customRender: () => (
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <div className="flex items-baseline gap-1">
            <span className="text-[13px] sm:text-[14px] lg:text-[15px] font-black leading-none text-emerald-400">
              {activeBudgetsCount}
            </span>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Ativos
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-[13px] sm:text-[14px] lg:text-[15px] font-black leading-none text-rose-400">
              {expiredBudgetsCount}
            </span>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Exp.
            </span>
          </div>
        </div>
      </div>
    ),
    icon: FileText, 
    color: 'bg-indigo-600', 
    link: '/orcamentos',
    description: 'Quantidade de orçamentos ativos (em validade) e orçamentos que expiraram no mês vigente.'
  },
  { 
    name: `Concluídos (${format(today, 'MM/yy', { locale: ptBR })})`, 
    value: orcamentosConcluidosNomes, 
    icon: CheckCircle2, 
    color: 'bg-teal-600', 
    link: '/financeiro',
    description: 'Quantidade total de orçamentos/serviços finalizados e concluídos neste mês.'
  },
  { 
    name: 'Serviços Hoje', 
    value: todayServices.length, 
    icon: CalendarIcon, 
    color: 'bg-blue-600', 
    link: `/agenda?view=day&date=${format(today, 'yyyy-MM-dd')}`,
    description: 'Soma total de visitas e execuções técnicas programadas na agenda do dia de hoje.'
  },
  { 
    name: 'Itens em Falta', 
    value: lowStock.length, 
    icon: Package, 
    color: 'bg-amber-600', 
    link: '/estoque',
    description: 'Quantidade de insumos e produtos no estoque abaixo do nível de alerta mínimo definido.'
  },
];

 return (
 <motion.div 
 variants={container}
 initial="hidden"
 animate="show"
 className="p-4 lg:p-8 space-y-10"
 >
 <div 
    className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-6"
    style={{ top: `${headerHeight}px` }}
  >
  <div className="space-y-4">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
          <span className="text-xl">👋</span>
        </div>
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight uppercase flex items-center gap-2">
            <span className="text-white">OLÁ, <span className="text-sky-400 font-black">{(localStorage.getItem('cleancontrol_operator_name') || 'ADMIN').toUpperCase()}!</span></span>
          </h1>
          <p className="text-slate-800 dark:text-slate-200 font-medium text-xs mt-0.5 hidden lg:block">Gerencie a CleanControl com eficiência.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
        <div className="glass-panel px-4 py-2.5 rounded-xl w-full md:w-auto text-center md:text-left flex items-center justify-center shrink-0">
          <p className="text-[10px] font-black text-slate-100 uppercase tracking-widest">{format(today, 'EEEE, d MMMM', { locale: ptBR })}</p>
        </div>
      </div>
    </div>

    {/* Grid de Stats (Compacto no Cabeçalho) */}
    <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3">
    {stats.map((stat) => (
    <Link 
      key={stat.name} 
      to={stat.link}
      onClick={(e) => {
        if (stat.isClickableModal) {
          e.preventDefault();
          setShowOpenServicesModal(true);
        } else if (stat.isMonthlyClickableModal) {
          e.preventDefault();
          setShowMonthlyServicesModal(true);
        }
      }}
      className="glass-panel glass-panel-hover p-2 sm:p-2.5 md:p-3 rounded-xl md:rounded-2xl transition-all group relative cursor-pointer flex flex-col justify-between min-h-[96px] sm:min-h-[102px] md:min-h-[108px] h-auto overflow-hidden"
    >
      <div className="absolute inset-0 overflow-hidden rounded-xl md:rounded-2xl pointer-events-none">
        <div className="absolute -right-4 -top-4 w-12 md:w-16 h-12 md:h-16 bg-white dark:bg-slate-800/80 backdrop-blur-md/5 rounded-full blur-xl opacity-50 group-hover:scale-150 transition-transform duration-500" />
      </div>
      
      {/* Linha Superior: Ícone e Seta */}
      <div className="relative z-10 flex justify-between items-center pointer-events-none mb-1">
        <div className="p-1 sm:p-1.5 rounded-lg border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md/10 text-white transition-all shrink-0">
          <stat.icon className="size-3.5 sm:size-4" />
        </div>
        <ArrowRight size={12} className="text-slate-400 group-hover:text-sky-300 transition-all shrink-0 group-hover:translate-x-0.5" />
      </div>

      {/* Título do Card em Largura Total */}
      <div className="relative z-10 min-w-0 mb-1">
        <p className="text-[9px] sm:text-[10px] text-slate-300 font-bold uppercase tracking-tight leading-tight line-clamp-2 min-h-[22px] flex items-center" title={stat.name}>
          {stat.name}
        </p>
      </div>

      {/* Valor e Subtítulo */}
      <div className="mt-auto relative z-10 w-full min-w-0 flex flex-col justify-end pointer-events-none">
        <h3 className={cn(
          "text-base sm:text-lg md:text-xl font-black text-white tracking-tight leading-none",
          !stat.customRender && "truncate"
        )} title={String(stat.value)}>
          {stat.customRender ? stat.customRender() : stat.value}
        </h3>
      </div>
    </Link>
    ))}
    </motion.div>
  </div>
 </div>

  <Modal 
  isOpen={showSeedConfirm} 
  onClose={() => setShowSeedConfirm(false)}
  title="Popular Banco de Dados"
  >
  <div className="space-y-6">
  <div className="flex flex-col items-center text-center gap-4">
  <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center text-amber-500">
  <AlertTriangle size={32} />
  </div>
  <div>
  <h4 className="text-xl font-black uppercase text-white tracking-widest">Atenção!</h4>
  <p className="text-slate-800 dark:text-slate-200 font-medium mt-2">
  Esta ação irá <span className="text-red-500 font-bold">APAGAR TODOS OS DADOS ATUAIS</span> e criar:
  </p>
  </div>
  </div>

  <div className="bg-[rgba(15,23,42,0.6)] p-4 rounded-2xl border border-white/20">
  <ul className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 space-y-2">
  <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-sky-400" /> Clientes, Estoque e Equipe Fictícios</li>
  <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-sky-400" /> ~35 Serviços e Orçamentos lógicos</li>
  <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-sky-400" /> Fluxo Financeiro preenchido</li>
  </ul>
  </div>

  <div className="flex gap-3 justify-end mt-4">
  <button className="flex-1 glass-button py-3 text-[10px] font-black tracking-widest text-white rounded-xl uppercase" onClick={() => setShowSeedConfirm(false)}>Cancelar</button>
  <button className="flex-1 bg-red-600/80 hover:bg-red-600 border border-red-500/50 text-white py-3 text-[10px] font-bold tracking-widest rounded-xl uppercase transition-all" onClick={handleSeed}>Confirmar e Popular</button>
  </div>
  </div>
  </Modal>


 <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
 {/* Próximos Serviços */}
 <motion.div variants={item} className="lg:col-span-2 space-y-8">
 <div className="flex justify-between items-center px-4">
 <h3 className="font-bold text-2xl text-slate-100 flex items-center gap-3 uppercase tracking-wider">
 <span className="w-2 h-10 bg-sky-400 rounded-full inline-block" />
 Serviços de <span className="text-sky-400 font-black">Hoje</span>
 </h3>
 <Link to="/agenda" className="text-[10px] text-sky-400 font-bold hover:bg-white dark:bg-slate-800/80 backdrop-blur-md/5 !pl-[20px] !pr-[16px] !pb-[5px] !pt-[7px] rounded-xl transition-all uppercase tracking-widest border border-white/20 hover:border-sky-500/50">VISUALIZAR TUDO</Link>
 </div>
 <div className="bg-transparent space-y-4 [&>div:nth-of-type(1)>div:nth-of-type(1)]:!bg-slate-800/50">
 {todayServices.length > 0 ? (
 <div className="grid grid-cols-1 gap-4">
 {todayServices.slice(0, 5).map(service => {
 const client = clientMap.get(service.client_id);
 const teamMember = teamMap.get(service.team_member_id);
 return (
 <ServiceCard
 key={service.id}
 service={service}
 client={client}
 teamMember={teamMember}
 isCopied={copiedServiceId === service.id}
 onWhatsApp={handleSendWhatsApp}
 onCopy={handleCopyMessage}
 onFinish={setFinishingServiceId}
              onReceipt={handleOpenReceipt}
 onEditClient={setIdToEditClient}
 onEditService={handleInitiateServiceAction}
 onChangeTeam={(s) => {
 setServiceToChangeTeam(s);
 }}
 onReschedule={refreshServices}
 onRework={setSelectedServiceForRework}
 onFinishRework={setSelectedServiceToFinish}
 onClick={() => {
 setAgendaView('day');
 setAgendaDate(new Date(service.scheduled_at));
 navigate(`/agenda?service=${service.id}`);
 }}
 />
 );
 })}
 </div>
 ) : (
 <div className="p-24 text-center space-y-6">
 <div className="w-24 h-24 bg-slate-700/60 backdrop-blur-md rounded-[2rem] flex items-center justify-center mx-auto text-slate-800 dark:text-slate-200 shadow-inner">
 <CalendarIcon size={48} />
 </div>
 <p className="text-slate-700 dark:text-slate-300 font-black italic text-xl tracking-tight uppercase">Nenhum serviço programado</p>
 </div>
 )}
 </div>
 </motion.div>

 {/* Alertas e Quick Actions */}
 <div className="space-y-12">
 <motion.div variants={item} className="space-y-8">
 <h3 className="font-black text-2xl text-white px-4 flex items-center gap-3 uppercase tracking-tighter italic">
 Alertas <AlertCircle size={24} className="text-red-700 animate-pulse" />
 </h3>
 <div className="space-y-4">
 {reworkServices.length > 0 && (
 <div className="bg-red-900/20 backdrop-blur-md p-6 rounded-[2.5rem] border-2 border-red-500/50 flex flex-col gap-4 shadow-xl shadow-red-500/10 hover:scale-[1.02] transition-all group overflow-hidden relative">
 <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
 <AlertTriangle size={80} />
 </div>
 <div className="flex items-center gap-4 relative z-10">
 <div className="w-14 h-14 bg-red-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/20 group-hover:rotate-12 transition-transform">
 <AlertTriangle size={24} />
 </div>
 <div className="flex-1">
 <p className="text-[10px] text-red-600 font-black uppercase tracking-widest italic leading-tight">Retrabalhos Pendentes</p>
 <h3 className="text-2xl font-black text-white uppercase leading-tight italic mt-1">{reworkServices.length} URGENTE</h3>
 </div>
 </div>
 <div className="bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl relative z-10 border border-red-500/30">
 <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bold italic leading-tight">Verifique os detalhes na aba de Relatórios para gerenciar a reexecução.</p>
 </div>
 <Link to="/relatorios" className="w-full py-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-center text-[10px] font-black uppercase tracking-widest italic transition-all shadow-lg active:scale-95 z-10">
 Ver Retrabalhos
 </Link>
 </div>
 )}
 {lowStock.map(item => (
 <div key={item.id} className="card-base rounded-[2rem] p-4 flex items-center gap-4 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group">
 <div className="w-14 h-14 bg-red-700 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-700/20 group-hover:scale-110 transition-transform">
 <Package size={24} />
 </div>
 <div className="flex-1">
 <p className="text-[10px] text-slate-700 dark:text-slate-300 font-black uppercase tracking-widest italic leading-tight">Reposição Necessária</p>
 <p className="text-lg font-black text-white uppercase leading-tight italic mt-1">{item.name}</p>
 <p className="text-[10px] text-red-600 font-black mt-1 uppercase tracking-widest italic">Qtd: {item.quantity} {item.unit}</p>
 </div>
 <Link to="/estoque" className="p-3 bg-slate-700/60 backdrop-blur-md rounded-2xl hover:bg-red-700 hover:text-white transition-all shadow-sm">
 <ArrowRight size={20} />
 </Link>
 </div>
 ))}
 {lowStock.length === 0 && (
 <div className="p-12 text-center text-[10px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-900/20 backdrop-blur-md rounded-[2.5rem] border-2 border-dashed border-emerald-100 italic">
 Equipamento e estoque em dia.
 </div>
 )}
 </div>
 </motion.div>

 <motion.div variants={item} className="p-10 bg-blue-900 rounded-[3rem] text-white space-y-10 relative overflow-hidden group shadow-2xl shadow-blue-900/40">
 <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white dark:bg-slate-800/80 backdrop-blur-md/5 rounded-full group-hover:scale-150 transition-transform duration-1000" />
 <div className="relative z-10">
 <h4 className="font-black text-3xl uppercase tracking-tighter italic">Clean Action</h4>
 <p className="text-[10px] text-blue-300 mt-1 font-black uppercase tracking-widest italic">Acesso rápido às ferramentas.</p>
 </div>
 <div className="grid grid-cols-2 gap-4 relative z-10">
 <Link to="/clientes" className="p-6 bg-white dark:bg-slate-800/80 backdrop-blur-md/10 hover:bg-white dark:bg-slate-800/80 backdrop-blur-md text-white hover:text-blue-900 rounded-[2rem] flex flex-col items-center gap-4 transition-all hover:-translate-y-2 group/btn shadow-lg">
 <Users size={32} className="group-hover/btn:scale-110 transition-transform" />
 <span className="text-[10px] font-black uppercase tracking-widest italic text-center">Cliente</span>
 </Link>
 <Link to="/orcamentos" className="p-6 bg-white dark:bg-slate-800/80 backdrop-blur-md/10 hover:bg-white dark:bg-slate-800/80 backdrop-blur-md text-white hover:text-blue-900 rounded-[2rem] flex flex-col items-center gap-4 transition-all hover:-translate-y-2 group/btn shadow-lg">
 <FileText size={32} className="group-hover/btn:scale-110 transition-transform" />
 <span className="text-[10px] font-black uppercase tracking-widest italic text-center">Orçamentos</span>
 </Link>
 </div>
 </motion.div>
 </div>
 </div>

 
  <TeamChangeModal
    serviceId={serviceToChangeTeam?.id || null}
    currentTeamMemberId={serviceToChangeTeam?.team_member_id}
    team={team}
    onClose={() => setServiceToChangeTeam(null)}
    onConfirm={handleTeamSwapConfirm}
  />
{/* Edit Client Confirmation Modal */}
 <Modal 
 isOpen={!!idToEditClient} 
 onClose={() => setIdToEditClient(null)}
 title="Selecione a Ação"
 >
 <div className="p-6 md:p-8 text-center space-y-6">
 <div className="w-16 h-16 md:w-20 md:h-20 bg-blue-900/30 backdrop-blur-md rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center mx-auto text-blue-900 shadow-inner">
 <UserCog size={32} className="md:size-10" />
 </div>
 <div className="space-y-2">
 <h2 className="text-xl md:text-2xl font-black italic uppercase tracking-tighter ">Gerenciar Cliente</h2>
 <p className="text-slate-700 dark:text-slate-300 font-medium text-sm md:text-base">
 O que você deseja fazer para este cliente? Você pode gerar um novo agendamento ou editar as informações de cadastro.
 </p>
 </div>
 <div className="flex flex-col gap-3">
 <Button 
 onClick={() => {
 navigate(`/orcamentos?new=true&client_id=${idToEditClient}`);
 setIdToEditClient(null);
 }}
 className="w-full py-4 font-black uppercase tracking-widest text-[10px] bg-emerald-600 hover:bg-emerald-900/20 backdrop-blur-md0 text-white shadow-lg shadow-emerald-500/20"
 >
 🧾 Novo Orçamento Padrão
 </Button>
 <div className="flex flex-col sm:flex-row gap-3">
 <Button 
 variant="ghost" 
 onClick={() => setIdToEditClient(null)} 
 className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] border border-white/20"
 >
 Cancelar
 </Button>
 <Button 
 onClick={() => {
 navigate(`/clientes?edit=${idToEditClient}&from=dashboard`);
 setIdToEditClient(null);
 }} 
 className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] bg-blue-900 text-white shadow-lg shadow-blue-500/20"
 >
 📝 Alterar Cadastro
 </Button>
 </div>
 </div>
 </div>
 </Modal>

 {/* Edit Service Modal */}
 <Modal 
 isOpen={!!serviceToEdit} 
 onClose={() => {
 setServiceToEdit(null);
 }} 
 title={serviceToEdit?.status === 'orcamento' 
 ? `Editar Orçamento de ${serviceToEdit.type === 'lavagem' && serviceToEdit.items?.length > 0 && serviceToEdit.items.every((i: ServiceItem) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}` 
 : `Editar Serviço de ${serviceToEdit?.type === 'lavagem' && serviceToEdit?.items?.length > 0 && serviceToEdit?.items.every((i: ServiceItem) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}`
 }
 size="2xl"
 >
 {serviceToEdit && (
 <NovoOrcamento 
 initialService={serviceToEdit}
 onSuccess={() => { 
 setServiceToEdit(null);
 refreshServices(); 
 }}
 onCancel={() => {
 setServiceToEdit(null);
 }}
 />
 )}
 </Modal>

 
  <CancelServiceModal
    service={serviceActionChoice}
    clients={clients}
    onClose={() => setServiceActionChoice(null)}
    onEdit={(service) => {
      setServiceToEdit(service);
    }}
    onCancelConfirm={async (id, reason, notes) => {
      await updateService(id, { status: 'cancelado', cancel_reason: reason, internal_notes: notes });
      setServiceActionChoice(null);
      refreshServices();
    }}
  />

  <OpenServicesModal
    isOpen={showOpenServicesModal}
    onClose={() => setShowOpenServicesModal(false)}
    sortedOpenServices={sortedOpenServices}
    clientMap={clientMap}
    teamMap={teamMap}
    onNavigateToAgenda={(serviceId, date) => {
      setAgendaView('day');
      setAgendaDate(date);
      navigate(`/agenda?service=${serviceId}`);
    }}
  />


  <MonthlyServicesModal
    isOpen={showMonthlyServicesModal}
    onClose={() => setShowMonthlyServicesModal(false)}
    monthlyServices={monthlyServices}
    clientMap={clientMap}
    onNavigateToAgenda={(serviceId, date) => {
      setAgendaView('day');
      setAgendaDate(date);
      navigate(`/agenda?service=${serviceId}`);
    }}
  />

 <Modal
 isOpen={selectedServiceForRework !== null}
 onClose={() => setSelectedServiceForRework(null)}
 title="Solicitação de Retrabalho"
 size="md"
 >
 {selectedServiceForRework && (
 <RetrabalhoModal
 service={selectedServiceForRework}
 clientName={clientMap.get(selectedServiceForRework.client_id)?.name || 'Cliente'}
 technicianName={teamMap.get(selectedServiceForRework.team_member_id)?.name || 'Não atribuído'}
 onSuccess={() => {
 setSelectedServiceForRework(null);
 refreshServices();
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
 >
 <div className="relative overflow-hidden text-white" data-testid="finish-rework-modal-content" onClick={(e) => e.stopPropagation()}>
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
 {teamMap.get(selectedServiceToFinish?.team_member_id)?.name || 'Não atribuído'}
 </p>
 </div>
 </div>

 <div className="p-4 bg-slate-700/60 backdrop-blur-md rounded-2xl border border-white/20">
 <p className="text-[10px] font-black uppercase text-white mb-2">Itens em Retrabalho</p>
 <div className="flex flex-wrap gap-1.5">
 {selectedServiceToFinish?.items.map((item: ServiceItem) => (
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

       <FinishServiceModal
        serviceId={finishingServiceId}
        onClose={() => setFinishingServiceId(null)}
        onConfirm={handleFinishConfirm}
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
      />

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
 </motion.div>
 );
}

function cn(...inputs: any[]) {
 return inputs.filter(Boolean).join(' ');
}
