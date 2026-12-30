import React, { useState } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useServices } from '../hooks/useServices';
import { useClients } from '../hooks/useClients';
import { useTeam } from '../hooks/useTeam';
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
 Package
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input, TextArea } from '../components/ui/Input';
import { cn } from '../lib/utils';
import { Modal } from '../components/ui/Modal';
import NovoOrcamento from '../components/NovoOrcamento';
import { BudgetCountdown } from '../components/BudgetCountdown';
import { getWhatsAppLink } from '../utils/whatsapp';
import { formatPhone, formatCurrency } from '../utils/formatters';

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
 const [searchParams] = useSearchParams();
 const navigate = useNavigate();
 const location = useLocation();
 const [searchTerm, setSearchTerm] = useState('');
 const [isNewOrcamentoOpen, setIsNewOrcamentoOpen] = useState(false);
 const [initialClientForNewOrcamento, setInitialClientForNewOrcamento] = useState<any>(null);
 const [initialItemTypeForNewOrcamento, setInitialItemTypeForNewOrcamento] = useState<string | undefined>();
 const [selectedOrcamento, setSelectedOrcamento] = useState<any>(null);
 const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
 const [selectedItemsToApprove, setSelectedItemsToApprove] = useState<string[]>([]);
 const [approvalDate, setApprovalDate] = useState(format(new Date(), 'yyyy-MM-dd'));
 const [approvalTime, setApprovalTime] = useState('09:00');
 const [collectRugsTogether, setCollectRugsTogether] = useState(false);
 const [budgetToDelete, setBudgetToDelete] = useState<any>(null);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  const [deleteReason, setDeleteReason] = useState('');
  const [approvalError, setApprovalError] = useState('');
  const [headerHeight, setHeaderHeight] = useState(96);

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

  const [budgetToEdit, setBudgetToEdit] = useState<any>(null);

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
 
 await updateService(budgetToDelete.id, {
 status: 'cancelado',
 internal_notes: finalReason
 });
 
 setBudgetToDelete(null);
 setDeleteReason('');
 setDeleteConfirmationText('');
 refresh();
 };

 const budgets = services.filter(s => s.status === 'orcamento');

 const filteredBudgets = budgets.filter(b => {
 const client = clients.find(c => String(c.id) === String(b.client_id));
 if (!client) return false; // Remove if client is deleted or doesn't exist
 const term = searchTerm.toLowerCase();
 
 // Clean up non-digits for a pure numeric phone search if a numeric search term is used
 const phoneClean = client.phone ? client.phone.replace(/\D/g, '') : '';
 const termClean = term.replace(/\D/g, '');
 
 const matchesPhone = client.phone?.toLowerCase().includes(term) || (termClean && phoneClean.includes(termClean));
 
 return client.name.toLowerCase().includes(term) ||
 b.type.toLowerCase().includes(term) ||
 matchesPhone;
 });

  const handleApprove = async () => {
    if (!selectedOrcamento) return;
    
    if (selectedItemsToApprove.length === 0) {
      setApprovalError('Selecione pelo menos um item para aprovar o serviço.');
      return;
    }

    const approvedItems = selectedOrcamento.items.filter((i: any) => selectedItemsToApprove.includes(i.id || i.description));
    const rejectedItems = selectedOrcamento.items.filter((i: any) => !selectedItemsToApprove.includes(i.id || i.description));
    
    let baseInternalNotes = selectedOrcamento.internal_notes || '';
    if (rejectedItems.length > 0) {
      const rejectedDesc = rejectedItems.map((i: any) => `- ${i.description}`).join('\n');
      baseInternalNotes += baseInternalNotes ? `\n\n[ITENS REJEITADOS NA APROVAÇÃO]\n${rejectedDesc}` : `[ITENS REJEITADOS NA APROVAÇÃO]\n${rejectedDesc}`;
    }

    const hasEstofados = approvedItems.some((i: any) => i.type !== 'tapete' && i.type !== 'carpete');
    const hasTapetes = approvedItems.some((i: any) => i.type === 'tapete' || i.type === 'carpete');
    
    const isOnlyTapetes = hasTapetes && !hasEstofados;
    const isMixed = hasTapetes && hasEstofados;

    const extraFeesTotal = selectedOrcamento.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
    const discount = selectedOrcamento.discount || 0;
    const approvedItemsPrice = approvedItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
    const novoTotal = Math.max(0, approvedItemsPrice + extraFeesTotal - discount);

    let scheduledAt = new Date();
    
    // Se não for só tapetes, valida data
    if (!isOnlyTapetes) {
      const [year, month, day] = approvalDate.split('-').map(Number);
      const [hours, minutes] = approvalTime.split(':').map(Number);
      scheduledAt = new Date(year, month - 1, day, hours, minutes);

      if (scheduledAt.getTime() <= Date.now()) {
        setApprovalError('Agendar uma data e hora válida');
        return;
      }
    }
    
    setApprovalError('');

    // Filter Check: Expiration
    if (selectedOrcamento.expires_at && isAfter(new Date(), new Date(selectedOrcamento.expires_at))) {
      if (!window.confirm("⚠️ ALERTA: Este orçamento está EXPIRADO. Deseja agendar mesmo assim?")) {
        return;
      }
    }

    // Conflict Check (só se não for apenas tapete)
    if (!isOnlyTapetes && selectedOrcamento.team_member_id) {
      const techId = selectedOrcamento.team_member_id;
      const conflict = services.find(s => 
        s.status !== 'orcamento' && 
        s.status !== 'cancelado' &&
        s.id !== selectedOrcamento.id &&
        s.team_member_id === techId &&
        Math.abs(differenceInHours(new Date(s.scheduled_at), scheduledAt)) < Math.max(selectedOrcamento.duration || 2, s.duration || 2)
      );

      if (conflict) {
        const techName = team.find(t => t.id === techId)?.name || 'Técnico';
        if (!window.confirm(`⚠️ CONFLITO DE AGENDA: ${techName} já possui um serviço em ${format(new Date(conflict.scheduled_at), 'HH:mm')} do dia ${format(new Date(conflict.scheduled_at), 'dd/MM')}.\n\nIsso pode comprometer a pontualidade. Deseja agendar mesmo assim?`)) {
          return;
        }
      }
    }

    if (isOnlyTapetes) {
      await updateService(selectedOrcamento.id, {
        items: approvedItems,
        total_price: novoTotal,
        status: 'aguardando_coleta',
        internal_notes: baseInternalNotes
      });
    } else if (isMixed) {
      if (collectRugsTogether) {
         // Desmembra, mas ambos agendados
         const upholsteryItems = approvedItems.filter((i: any) => i.type !== 'tapete' && i.type !== 'carpete');
         const rugItems = approvedItems.filter((i: any) => i.type === 'tapete' || i.type === 'carpete');
         
         const rugTotalPrice = rugItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
         const uphTotalPrice = Math.max(0, novoTotal - rugTotalPrice);

         // Service 1: Estofados (updates current)
         await updateService(selectedOrcamento.id, {
            items: upholsteryItems,
            total_price: uphTotalPrice,
            status: 'agendado',
            scheduled_at: scheduledAt,
            internal_notes: baseInternalNotes ? `${baseInternalNotes}\n[Desmembrado do orçamento misto. Tapetes em outro registro]` : '[Desmembrado do orçamento misto. Tapetes em outro registro]'
         });

         // Service 2: Tapetes (creates new)
         await addService({
            client_id: selectedOrcamento.client_id,
            team_member_id: selectedOrcamento.team_member_id,
            type: 'lavagem',
            items: rugItems,
            total_price: rugTotalPrice,
            discount: 0,
            extra_fees: [],
            status: 'agendado', // Agendado para coletar junto
            scheduled_at: scheduledAt,
            technician_notes: selectedOrcamento.technician_notes,
            internal_notes: '[Originado do orçamento misto. Coletar tapetes junto com a limpeza de estofados]'
         });
      } else {
         // Desmembra, Estofados agendados, Tapetes aguardando_coleta
         const upholsteryItems = approvedItems.filter((i: any) => i.type !== 'tapete' && i.type !== 'carpete');
         const rugItems = approvedItems.filter((i: any) => i.type === 'tapete' || i.type === 'carpete');
         
         const rugTotalPrice = rugItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
         const uphTotalPrice = Math.max(0, novoTotal - rugTotalPrice);

         await updateService(selectedOrcamento.id, {
            items: upholsteryItems,
            total_price: uphTotalPrice,
            status: 'agendado',
            scheduled_at: scheduledAt,
            internal_notes: baseInternalNotes ? `${baseInternalNotes}\n[Desmembrado. Tapetes enviados para fila de coleta]` : '[Desmembrado. Tapetes enviados para fila de coleta]'
         });

         await addService({
            client_id: selectedOrcamento.client_id,
            team_member_id: selectedOrcamento.team_member_id,
            type: 'lavagem',
            items: rugItems,
            total_price: rugTotalPrice,
            discount: 0,
            extra_fees: [],
            status: 'aguardando_coleta',
            scheduled_at: new Date(),
            technician_notes: selectedOrcamento.technician_notes,
            internal_notes: '[Originado do orçamento misto. Estofados agendados separadamente]'
         });
      }
    } else {
      // isOnlyEstofados
      await updateService(selectedOrcamento.id, {
        items: approvedItems,
        total_price: novoTotal,
        internal_notes: baseInternalNotes,
        status: 'agendado',
        scheduled_at: scheduledAt
      });
    }

    setIsApproveModalOpen(false);
    setSelectedOrcamento(null);
    setCollectRugsTogether(false);
    setSelectedItemsToApprove([]);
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
   className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
   style={{ top: `${headerHeight}px` }}
 >
  <div className="flex items-center gap-3 shrink-0">
    <FileText size={24} className="text-blue-600 filter drop-shadow-[0_2px_4px_rgba(37,99,235,0.2)]" />
    <div>
      <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
        Orçamentos
      </h1>
      <p className="text-slate-300 font-medium text-xs mt-0.5 italic hidden lg:block">Gerencie orçamentos enviados e converta em agendamentos.</p>
    </div>
  </div>

  <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
    <div className="relative group w-full sm:w-64 lg:w-80">
      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-900">
        <Search size={16} className="text-slate-300" />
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

 <motion.div variants={item} className="bg-slate-800/80 backdrop-blur-md rounded-2xl md:rounded-[2.5rem] border border-white/20 shadow-sm overflow-hidden">
 {/* Desktop View */}
 <div className="hidden md:block overflow-x-auto">
 <table className="w-full text-left border-collapse">
 <thead>
 <tr className="bg-slate-700/60 backdrop-blur-md border-b border-white/20 ">
 <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Cliente</th>
 <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Serviço</th>
 <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Valor</th>
 <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Criado em</th>
 <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-300 italic text-right">Ações</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-slate-50 ">
 {filteredBudgets.map((budget) => {
 const client = clients.find(c => String(c.id) === String(budget.client_id));
 return (
 <tr key={budget.id} className="hover:bg-slate-700/60 backdrop-blur-md transition-colors group">
 <td className="px-6 py-5">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 rounded-xl bg-blue-900/30 backdrop-blur-md flex items-center justify-center text-blue-900 font-bold italic">
 {client?.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div>
 <p className="font-black text-white italic">{client?.name || 'Cliente deletado'}</p>
 <p className="text-[10px] text-slate-300 font-bold uppercase">{formatPhone(client?.phone) || 'Não disponível'}</p>
 </div>
 </div>
 </td>
 <td className="px-6 py-5">
 <span className={cn("text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest italic border", 
   budget.type === 'lavagem' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 
   budget.type === 'limpeza' ? 'bg-sky-500/20 text-sky-400 border-sky-500/30' : 
   budget.type === 'impermeabilizacao' ? 'bg-purple-500/20 text-purple-400 border-purple-500/30' : 
   'bg-white/10 text-slate-300 border-white/20'
 )}>
   {budget.type === 'lavagem' ? 'Lavagem de Tapetes' : budget.type}
 </span>
 <p className="text-xs text-slate-300 mt-1 italic">{budget.items.length} itens inclusos</p>
 </td>
 <td className="px-6 py-5">
 <p className="font-black text-blue-900 italic">{formatCurrency(budget.total_price)}</p>
 </td>
 <td className="px-6 py-5">
 <p className="text-xs text-slate-300 font-bold">{format(new Date(budget.created_at), 'dd/MM/yyyy', { locale: ptBR })}</p>
 <div className="mt-1">
 <BudgetCountdown createdAt={budget.created_at} expiresAt={budget.expires_at} />
 </div>
 </td>
 <td className="px-6 py-5 text-right">
 <div className="flex justify-end items-center gap-2">
 <button 
 onClick={() => {
 setBudgetToDelete(budget);
 setDeleteReason('');
 }}
 className="p-2 text-slate-300 hover:text-red-500 transition-colors"
 title="Excluir Orçamento"
 >
 <XCircle size={18} />
 </button>
 <Button
 size="sm"
 variant="ghost"
 className="font-black italic uppercase text-[10px] px-3.5 rounded-xl border border-white/20 hover:bg-white/10 text-slate-200 active:scale-95 transition-all flex items-center gap-1.5"
 onClick={() => {
 setBudgetToEdit(budget);
 }}
 >
 <Pencil size={11} /> Editar
 </Button>
 <Button 
 size="sm" 
 variant="primary" 
 className="bg-emerald-600 hover:bg-emerald-700 text-white font-black italic uppercase text-[10px] px-4 rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
 onClick={() => {
 setSelectedOrcamento(budget);
 setSelectedItemsToApprove(budget.items.map((i: any) => i.id));
 setApprovalError('');
 setIsApproveModalOpen(true);
 }}
 >
 <CheckCircle2 size={14} className="mr-2" /> Aprovar
 </Button>
 </div>
 </td>
 </tr>
 );
 })}
 {filteredBudgets.length === 0 && (
 <tr>
 <td colSpan={5} className="px-6 py-20 text-center">
 <div className="flex flex-col items-center justify-center text-slate-300">
 <FileText size={48} className="mb-4 opacity-20" />
 <p className="font-bold italic">Nenhum orçamento pendente encontrado.</p>
 <Button variant="ghost" className="mt-4" onClick={() => setIsNewOrcamentoOpen(true)}>Criar primeiro orçamento</Button>
 </div>
 </td>
 </tr>
 )}
 </tbody>
 </table>
 </div>

 {/* Mobile Cards View */}
 <div className="block md:hidden space-y-4 p-4 min-h-[150px]">
 {filteredBudgets.length > 0 ? (
 filteredBudgets.map((budget) => {
 const client = clients.find(c => String(c.id) === String(budget.client_id));
 return (
 <div key={budget.id} className="p-4 rounded-xl border border-slate-150 bg-slate-800/80 backdrop-blur-md shadow-sm space-y-3">
 <div className="flex justify-between items-start gap-2">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 rounded-xl bg-blue-900/30 backdrop-blur-md flex items-center justify-center text-blue-900 font-bold italic shrink-0">
 {client?.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div>
 <div className="font-black text-white italic uppercase tracking-tight text-xs">
 {client?.name || 'Cliente deletado'}
 </div>
 <div className="text-[10px] text-slate-300 font-mono tracking-wider mt-0.5">
 {formatPhone(client?.phone) || 'Não disponível'}
 </div>
 </div>
 </div>
 </div>

 <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-700/60 backdrop-blur-md p-2.5 rounded-lg border border-white/20 ">
 <div>
 <span className="text-[8px] text-slate-300 uppercase font-black tracking-widest">Serviço</span>
 <div className={cn("font-black uppercase italic mt-0.5 text-[10px] md:text-xs",
   budget.type === 'lavagem' ? 'text-amber-400' :
   budget.type === 'limpeza' ? 'text-sky-400' :
   budget.type === 'impermeabilizacao' ? 'text-purple-400' :
   'text-slate-200'
 )}>
   {budget.type === 'lavagem' ? 'Lavagem de Tapetes' : budget.type}
 </div>
 <div className="text-[9px] text-slate-450 mt-0.5 italic">{budget.items.length} itens inclusos</div>
 </div>
 <div>
 <span className="text-[8px] text-slate-300 uppercase font-black tracking-widest">Valor</span>
 <div className="font-black text-blue-900 italic text-[11px] mt-0.5">
 {formatCurrency(budget.total_price)}
 </div>
 </div>
 <div>
 <span className="text-[8px] text-slate-300 uppercase font-black tracking-widest">Criado em</span>
 <div className="font-bold text-slate-200 mt-0.5">
 {format(new Date(budget.created_at), 'dd/MM/yyyy', { locale: ptBR })}
 </div>
 </div>
 <div>
 <span className="text-[8px] text-slate-300 uppercase font-black tracking-widest">Validade</span>
 <div className="mt-0.5">
 <BudgetCountdown createdAt={budget.created_at} expiresAt={budget.expires_at} />
 </div>
 </div>
 </div>

 <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/20 ">
 <button 
 onClick={() => {
 setBudgetToDelete(budget);
 setDeleteReason('');
 }}
 className="p-2 text-slate-300 hover:text-red-500 transition-colors rounded-lg hover:bg-red-900/20 backdrop-blur-md cursor-pointer"
 title="Excluir Orçamento"
 >
 <XCircle size={18} />
 </button>
 <Button
 size="sm"
 variant="ghost"
 className="font-black italic uppercase text-[9px] px-3.5 h-8 rounded-lg border border-white/20 hover:bg-white/10 text-slate-200 active:scale-95 transition-all flex items-center gap-1"
 onClick={() => {
 setBudgetToEdit(budget);
 }}
 >
 <Pencil size={11} /> Editar
 </Button>
 <Button 
 size="sm" 
 variant="primary" 
 className="bg-emerald-600 hover:bg-emerald-700 text-white font-black italic uppercase text-[9px] px-3.5 h-8 rounded-lg shadow-lg shadow-emerald-500/15 active:scale-95 transition-all flex items-center gap-1 pointer-events-auto"
 onClick={() => {
 setSelectedOrcamento(budget);
 setSelectedItemsToApprove(budget.items.map((i: any) => i.id));
 setApprovalError('');
 setIsApproveModalOpen(true);
 }}
 >
 <CheckCircle2 size={12} /> Aprovar
 </Button>
 </div>
 </div>
 );
 })
 ) : (
 <div className="flex flex-col items-center justify-center text-slate-300 py-12">
 <FileText size={36} className="mb-2 opacity-20" />
 <p className="font-bold italic text-xs">Nenhum orçamento pendente encontrado.</p>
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
 size="xl"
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
 ? `Editar Orçamento de ${budgetToEdit.type === 'lavagem' && budgetToEdit.items?.length > 0 && budgetToEdit.items.every((i: any) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}` 
 : `Editar Serviço de ${budgetToEdit?.type === 'lavagem' && budgetToEdit?.items?.length > 0 && budgetToEdit?.items.every((i: any) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}`
 }
 size="xl"
 >
 {budgetToEdit && (
 <NovoOrcamento 
 onSuccess={() => handleCloseEditOrcamento(true)}
 onCancel={() => handleCloseEditOrcamento(false)}
 onlyOrcamento={true}
 initialService={budgetToEdit}
 />
 )}
 </Modal>

 {/* Approval Modal */}
 <Modal
   isOpen={isApproveModalOpen}
   onClose={() => {
     setIsApproveModalOpen(false);
     setCollectRugsTogether(false);
     setSelectedItemsToApprove([]);
   }}
   title="Aprovar e Agendar Serviço"
 >
   {selectedOrcamento && (() => {
      const approvedItems = selectedOrcamento.items.filter((i: any) => selectedItemsToApprove.includes(i.id || i.description));
      
      const hasEstofados = approvedItems.some((i: any) => i.type !== 'tapete' && i.type !== 'carpete');
      const hasTapetes = approvedItems.some((i: any) => i.type === 'tapete' || i.type === 'carpete');
      const isOnlyTapetes = hasTapetes && !hasEstofados && approvedItems.length > 0;
      const isMixed = hasTapetes && hasEstofados;
      
      const approvedItemsPrice = approvedItems.reduce((acc: number, item: any) => acc + (item.price || 0), 0);
      const extraFeesTotal = selectedOrcamento.extra_fees?.reduce((acc: number, f: any) => acc + (f.amount || f.value || 0), 0) || 0;
      const novoTotal = Math.max(0, approvedItemsPrice + extraFeesTotal - (selectedOrcamento.discount || 0));

      return (
        <div className="space-y-6">
          <div className="bg-blue-900/30 backdrop-blur-md p-4 rounded-xl border border-blue-100 mb-6">
            <p className="text-slate-200 italic font-medium">Você está aprovando o orçamento para <span className="font-black">{clients.find(c => String(c.id) === String(selectedOrcamento?.client_id))?.name}</span>.</p>
          </div>
          
          <div className="space-y-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Selecione os itens aprovados pelo cliente:</p>
            <div className="space-y-2 bg-slate-700/60 backdrop-blur-md border border-white/20 p-3 rounded-xl max-h-48 overflow-y-auto">
              {selectedOrcamento.items.map((item: any, idx: number) => {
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
                      <span className={`text-xs font-bold ${isChecked ? 'text-white' : 'text-slate-300'}`}>{item.description}</span>
                    </div>
                    <span className={`text-xs font-black italic ${isChecked ? 'text-blue-400' : 'text-slate-300'}`}>{formatCurrency(item.price || 0)}</span>
                  </label>
                );
              })}
            </div>
            
            <div className="flex justify-between items-center bg-blue-900/10 p-3 rounded-lg border border-blue-500/20">
              <span className="text-xs font-black uppercase tracking-widest text-slate-300">Novo Total:</span>
              <span className="text-lg font-black text-blue-400">{formatCurrency(novoTotal)}</span>
            </div>
          </div>
         
         {isOnlyTapetes ? (
           <div className="p-4 bg-amber-900/20 backdrop-blur-md border border-amber-200 rounded-xl">
             <p className="text-sm font-bold text-amber-800 italic">Este orçamento contém apenas tapetes. Ao confirmar, ele será movido para a Fila de Coletas, onde você poderá agendá-lo em lote com outros clientes.</p>
           </div>
         ) : (
           <div className="space-y-4">
             <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic">Defina a data e hora do serviço:</p>
             <div className="grid grid-cols-2 gap-4">
               <Input 
                 label="Data" 
                 type="date" 
                 min={format(new Date(), 'yyyy-MM-dd')}
                 value={approvalDate}
                 onChange={(e) => setApprovalDate(e.target.value)}
               />
               <Input 
                 label="Hora" 
                 type="time" 
                 value={approvalTime}
                 onChange={(e) => setApprovalTime(e.target.value)}
               />
             </div>

             {isMixed && (
               <div className="mt-4 p-4 bg-slate-700/60 backdrop-blur-md border border-white/20 rounded-xl space-y-3">
                 <p className="text-sm font-bold text-slate-200">Orçamento Misto (Estofados + Tapetes)</p>
                 <label className="flex items-center gap-3 cursor-pointer">
                   <div className="relative">
                     <input 
                       type="checkbox" 
                       className="sr-only peer"
                       checked={collectRugsTogether}
                       onChange={(e) => setCollectRugsTogether(e.target.checked)}
                     />
                     <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-800/80 backdrop-blur-md after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                   </div>
                   <span className="text-xs font-semibold text-slate-300">Coletar tapetes no mesmo dia/hora da limpeza dos estofados.</span>
                 </label>
                 {!collectRugsTogether && (
                   <p className="text-[10px] text-slate-300 italic mt-1 ml-14">Os tapetes irão para a Fila de Coletas para serem agendados depois.</p>
                 )}
               </div>
             )}
           </div>
         )}

         {approvalError && (
           <p className="text-xs text-red-650 font-bold bg-red-900/20 backdrop-blur-md p-3 rounded-xl border border-red-200">
             {approvalError}
           </p>
         )}

         <div className="flex gap-3 pt-4">
           <Button variant="ghost" className="flex-1" onClick={() => { setIsApproveModalOpen(false); setCollectRugsTogether(false); }}>Cancelar</Button>
           <Button variant="primary" className="flex-1 bg-blue-900" onClick={handleApprove}>Confirmar{isOnlyTapetes ? '' : ' e Agendar'}</Button>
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
 <div className="mb-6 p-4 bg-slate-700/60 backdrop-blur-md rounded-2xl border border-white/20 shadow-inner">
 <p className="text-sm font-medium text-slate-200 leading-relaxed text-center">
 Quer realmente apagar esse registro? Você tem certeza de que realmente deseja excluir o orçamento de <span className="font-black text-white ">{clients.find(c => String(c.id) === String(budgetToDelete?.client_id))?.name}</span> no valor de <span className="font-black text-blue-950 ">{formatCurrency(budgetToDelete?.total_price)}</span>?
 </p>
 </div>
 <p className="text-sm font-semibold text-red-600 italic mt-2">
 Essa ação não poderá ser desfeita!!!
 </p>
 </div>
 </div>

 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 italic ml-1 block">
 Motivo da Exclusão / Cancelamento
 </label>
 <TextArea 
 placeholder="Digite aqui o motivo do cancelamento deste orçamento... (Opcional)"
 value={deleteReason}
 onChange={(e) => setDeleteReason(e.target.value)}
 className="py-3 px-4 rounded-xl font-medium text-white "
 />
 <p className="text-[10px] text-slate-300 font-bold uppercase italic mt-1 ml-1 leading-normal">
 * Caso não seja preenchido, será registrado no histórico como: <span className="text-amber-500 font-extrabold italic bg-white/10 px-1 py-0.5 rounded ml-0.5">"Não foi definido na hora da exclusão"</span>
 </p>
 </div>

 <div className="space-y-3 mt-4 text-left">
 <label className="text-xs font-black text-slate-200 uppercase tracking-widest italic ml-1 select-none">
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
 </motion.div>
 );
}
