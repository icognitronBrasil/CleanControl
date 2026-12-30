import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTeam } from '../hooks/useTeam';
import { useClients } from '../hooks/useClients';
import { useServices } from '../hooks/useServices';
import { subMonths, addMonths, startOfMonth, endOfMonth, isWithinInterval, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '../utils/formatters';
import { useUI } from '../contexts/UIContext';
import { 
 DollarSign, TrendingUp, TrendingDown, Clock, 
 CreditCard, Wallet, Banknote, HelpCircle,
 BarChart, PieChart as PieChartIcon, ArrowUpRight, ArrowDownRight,
 ChevronLeft, ChevronRight, CheckCircle2, AlertCircle, Edit2, List
} from 'lucide-react';
import { 
 BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area, Legend, 
 Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';
import { motion } from 'motion/react';
import { useExpenses } from '../hooks/useExpenses';
import { ExpenseModal } from '../components/financeiro/ExpenseModal';
import { Plus, Trash2 } from 'lucide-react';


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

export default function Financeiro() {
  const { services } = useServices();
  const { clients } = useClients();
  const { expenses, addExpense, deleteExpense, updateExpense } = useExpenses();
  const { team } = useTeam();
  const [isExpenseModalOpen, setIsExpenseModalOpen] = React.useState(false);
  const [expenseToEdit, setExpenseToEdit] = React.useState<any>(null);
  const [activeTab, setActiveTab] = React.useState<'dashboard' | 'payables' | 'ledger'>('dashboard');
  const [activePayablesTab, setActivePayablesTab] = React.useState<'all' | 'employee' | 'supplier' | 'prolabore'>('all');
 const { state, setFinanceiroDate, setAgendaDate } = useUI();
 const navigate = useNavigate();
 const [isMounted, setIsMounted] = React.useState(false);
  const barContainerRef = React.useRef<HTMLDivElement>(null);
  const pieContainerRef = React.useRef<HTMLDivElement>(null);
  const [barWidth, setBarWidth] = React.useState(0);
  const [pieWidth, setPieWidth] = React.useState(0);
  const [headerHeight, setHeaderHeight] = React.useState(96);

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

 React.useEffect(() => {
 const timer = setTimeout(() => {
 setIsMounted(true);
 }, 250);
 return () => clearTimeout(timer);
 }, []);

 React.useEffect(() => {
 if (!isMounted) return;

 const observer = new ResizeObserver((entries) => {
 for (const entry of entries) {
 if (entry.target === barContainerRef.current) {
 setBarWidth(entry.contentRect.width);
 } else if (entry.target === pieContainerRef.current) {
 setPieWidth(entry.contentRect.width);
 }
 }
 });

 if (barContainerRef.current) observer.observe(barContainerRef.current);
 if (pieContainerRef.current) observer.observe(pieContainerRef.current);

 return () => {
 observer.disconnect();
 };
 }, [isMounted]);
 
 const currentMonth = useMemo(() => new Date(state.financeiroDate), [state.financeiroDate]);
 
 const monthInterval = useMemo(() => {
 return { start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) };
 }, [currentMonth]);

 const monthServices = useMemo(() => {
 return services.filter(s => 
   isWithinInterval(new Date(s.scheduled_at), monthInterval) &&
   s.status !== 'orcamento' && 
   s.status !== 'cancelado'
 );
 }, [services, monthInterval]);
 
 
  const monthExpenses = useMemo(() => {
    return expenses.filter(e => isWithinInterval(new Date(e.date), monthInterval));
  }, [expenses, monthInterval]);

  const monthPaidExpenses = useMemo(() => {
    return monthExpenses.filter(e => e.status === 'pago');
  }, [monthExpenses]);

  const totalDespesas = useMemo(() => {
    return monthPaidExpenses.reduce((acc, e) => acc + e.amount, 0);
  }, [monthPaidExpenses]);

  const totalFaturamento = useMemo(() => {
    return monthServices.filter(s => s.status === 'concluido').reduce((acc, s) => acc + s.total_price, 0);
  }, [monthServices]);

  const lucroLiquido = totalFaturamento - totalDespesas;
  const margemLucro = totalFaturamento > 0 ? (lucroLiquido / totalFaturamento) * 100 : 0;

  const last6MonthsData = useMemo(() => {
    return Array.from({ length: 6 }).map((_, i) => {
      const d = subMonths(new Date(), 5 - i);
      const interval = { start: startOfMonth(d), end: endOfMonth(d) };
      
      const monthReceita = services
        .filter(s => isWithinInterval(new Date(s.scheduled_at), interval) && s.status === 'concluido')
        .reduce((acc, s) => acc + s.total_price, 0);

      const monthDespesas = expenses.filter(e => e.status === 'pago' && isWithinInterval(new Date(e.date), interval));
      
      const custoFixo = monthDespesas
        .filter(e => ['Folha de Pagamento', 'Marketing', 'Outros'].includes(e.category))
        .reduce((acc, e) => acc + e.amount, 0);
        
      const custoVariavel = monthDespesas
        .filter(e => ['Combustível', 'Produtos', 'Manutenção'].includes(e.category))
        .reduce((acc, e) => acc + e.amount, 0);
        
      const despesaTotal = custoFixo + custoVariavel;
      const lucroLiquido = monthReceita - despesaTotal;
      
      return {
        name: format(d, 'MMM', { locale: ptBR }),
        receita: monthReceita,
        lucro: lucroLiquido,
        custoFixo,
        custoVariavel,
      };
    });
  }, [services, expenses]);

  const gerarFolhaDoMes = async () => {
    const monthServicesConcluido = services.filter(s => 
      s.status === 'concluido' && 
      isWithinInterval(new Date(s.scheduled_at), monthInterval)
    );

    const pendingFolhas = expenses.filter(e => 
      e.category === 'Folha de Pagamento' && 
      e.status === 'pendente' && 
      e.due_date && 
      isWithinInterval(new Date(e.due_date), monthInterval)
    );
    for (const f of pendingFolhas) {
      if (f.id) await deleteExpense(f.id);
    }

    let generated = 0;
    for (const member of team) {
      if (!member.active) continue;
      
      let amount = 0;
      
      if (member.remuneration_type === 'salary' || member.remuneration_type === 'both') {
        amount += (member.base_salary || 0);
      }
      
      if (member.remuneration_type === 'commission' || member.remuneration_type === 'both') {
        const memberServices = monthServicesConcluido.filter(s => s.team_member_id === member.id);
        const totalVendas = memberServices.reduce((acc, s) => acc + s.total_price, 0);
        const commissionRate = member.commission_rate || 0;
        amount += (totalVendas * commissionRate) / 100;
      }

      if (amount > 0) {
        await addExpense({
          description: `Folha: ${member.name} (${format(currentMonth, 'MMM/yy', { locale: ptBR })})`,
          amount: amount,
          category: 'Folha de Pagamento',
          date: endOfMonth(currentMonth),
          status: 'pendente',
          due_date: endOfMonth(currentMonth),
          expense_type: 'employee',
          recipient_id: member.id
        });
        generated++;
      }
    }

    if (generated > 0) {
      alert(`${generated} despesas de folha geradas com sucesso!`);
    } else {
      alert('Nenhuma folha a gerar ou valores zerados neste mês.');
    }
  };

  const filteredPayables = monthExpenses.filter(e => {
    if (e.status !== 'pendente') return false;
    if (activePayablesTab === 'all') return true;
    return e.expense_type === activePayablesTab;
  }).sort((a,b) => {
    const aDate = a.due_date ? new Date(a.due_date).getTime() : new Date(a.date).getTime();
    const bDate = b.due_date ? new Date(b.due_date).getTime() : new Date(b.date).getTime();
    return aDate - bDate;
  });

  const ledgerItems = useMemo(() => {
    const items: { id: string; date: Date; type: 'in' | 'out'; description: string; category: string; amount: number; member?: string; service_id?: number }[] = [];
    
    monthServices.filter(s => s.status === 'concluido').forEach(s => {
      const client = clients.find(c => c.id === s.client_id);
      const clientName = client ? client.name : 'Cliente Desconhecido';
      const totalItems = s.items?.length || 0;
      
      items.push({
        id: `in-${s.id}`,
        service_id: s.id,
        date: new Date(s.scheduled_at),
        type: 'in',
        description: `${clientName} (${totalItems} item${totalItems !== 1 ? 's' : ''})`,
        category: s.type,
        amount: s.total_price
      });
    });

    monthExpenses.filter(e => e.status === 'pago').forEach(e => {
      items.push({
        id: `out-${e.id}`,
        date: new Date(e.date),
        type: 'out',
        description: e.description,
        category: e.category,
        amount: e.amount,
        member: e.recipient_id ? team.find(t => t.id === e.recipient_id)?.name : undefined
      });
    });

    return items.sort((a,b) => b.date.getTime() - a.date.getTime());
  }, [monthServices, monthExpenses, team, clients]);

  return (
  <>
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
        <DollarSign size={24} className="text-green-500 filter drop-shadow-[0_2px_4px_rgba(34,197,94,0.15)]" />
        <div>
          <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
            Financeiro <span className="text-green-600">Pro</span>
          </h1>
          <p className="text-slate-300 font-medium text-xs mt-0.5 hidden lg:block">Controle de faturamento e fluxo de caixa.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
        <div className="flex w-full sm:w-auto items-center justify-between gap-3 bg-white/10 p-1 rounded-xl border border-white/20 shadow-inner">
          <button 
          onClick={() => setFinanceiroDate(subMonths(currentMonth, 1))}
          className="p-1.5 hover:bg-slate-800/80 backdrop-blur-md rounded-lg transition-all shadow-sm active:scale-95 text-white"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="text-center min-w-[120px] px-2">
            <p className="text-[8px] font-black uppercase text-slate-300 tracking-widest leading-none">Período Fiscal</p>
            <span className="text-xs font-black capitalize text-white leading-tight">
              {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
            </span>
          </div>
          <button 
          onClick={() => setFinanceiroDate(addMonths(currentMonth, 1))}
          className="p-1.5 hover:bg-slate-800/80 backdrop-blur-md rounded-lg transition-all shadow-sm active:scale-95 text-white"
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <button 
        onClick={() => { setExpenseToEdit(null); setIsExpenseModalOpen(true); }}
        className="w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-lg active:scale-95 transition-all text-white bg-red-600 hover:bg-red-700 shrink-0"
        >
          Nova Despesa
        </button>
        <button 
        onClick={gerarFolhaDoMes}
        className="w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-lg active:scale-95 transition-all text-white bg-blue-900 hover:bg-blue-800 shrink-0"
        >
          Fechar Folha
        </button>
      </div>
    </div>

    {/* Top Level Tabs */}
    <div className="flex bg-slate-700/60 rounded-xl p-1 border border-white/20 overflow-x-auto w-full md:w-auto mt-4">
      {[
        { id: 'dashboard', label: 'Dashboard', icon: BarChart },
        { id: 'payables', label: 'Contas a Pagar', icon: Wallet },
        { id: 'ledger', label: 'Extrato', icon: List }
      ].map(tab => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 flex-1 md:flex-none flex items-center justify-center gap-2 text-[10px] sm:text-xs font-black uppercase tracking-widest rounded-lg transition-all shrink-0 ${activeTab === tab.id ? 'bg-blue-900 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-slate-700/60'}`}
          >
            <Icon size={14} /> {tab.label}
          </button>
        );
      })}
    </div>

  {activeTab === 'dashboard' && (
    <>
    {/* Stats Cards (Compacto no Cabeçalho) */}
    <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
      <div className="bg-slate-800/80 backdrop-blur-md p-3 rounded-xl border border-white/20 shadow-sm relative overflow-hidden">
        <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Receita Total</p>
        <h2 className="text-base sm:text-lg font-black text-blue-900 leading-none">{formatCurrency(totalFaturamento)}</h2>
      </div>
      <div className="bg-slate-800/80 backdrop-blur-md p-3 rounded-xl border border-blue-100/20 shadow-sm relative overflow-hidden">
        <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest mb-1">Margem de Lucro</p>
        <h2 className="text-base sm:text-lg font-black text-blue-400 leading-none">{margemLucro.toFixed(1)}%</h2>
      </div>
      <div className="bg-slate-800/80 backdrop-blur-md p-3 rounded-xl border border-red-100 shadow-sm relative overflow-hidden">
        <p className="text-[8px] font-black text-red-600 uppercase tracking-widest mb-1">Despesas</p>
        <h2 className="text-base sm:text-lg font-black text-red-600 leading-none">{formatCurrency(totalDespesas)}</h2>
      </div>
      <div className="p-3 rounded-xl border border-white/20 shadow-sm relative overflow-hidden bg-slate-900 text-white">
        <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Lucro Líquido</p>
        <h2 className="text-base sm:text-lg font-black text-white leading-none">{formatCurrency(lucroLiquido)}</h2>
      </div>
    </motion.div>
    </>
  )}

  {activeTab === 'payables' && (
  <motion.div variants={item} className="bg-slate-800/80 backdrop-blur-md p-6 rounded-[2rem] border border-white/20 shadow-sm mt-6">
    {/* CONTAS A PAGAR SECTION */}
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
      <h3 className="font-black text-xl flex items-center gap-3 tracking-tighter uppercase text-slate-200">
        <Wallet size={24} className="text-orange-500" /> Contas a Pagar / Despesas
      </h3>
      <div className="flex bg-slate-700/60 rounded-xl p-1 border border-white/20 overflow-x-auto w-full md:w-auto">
        {[
          { id: 'all', label: 'Todas' },
          { id: 'employee', label: 'Folha' },
          { id: 'supplier', label: 'Fornecedores' },
          { id: 'prolabore', label: 'Pró-labore' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActivePayablesTab(tab.id as any)}
            className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all shrink-0 ${activePayablesTab === tab.id ? 'bg-blue-900 text-white shadow-md' : 'text-slate-300 hover:text-white'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-white/20 text-slate-300 text-[10px] font-black uppercase tracking-wider italic">
            <th className="py-2 px-3">Vencimento</th>
            <th className="py-2 px-3">Descrição / Pessoa</th>
            <th className="py-2 px-3">Categoria</th>
            <th className="py-2 px-3 text-right">Valor</th>
            <th className="py-2 px-3 text-center">Status</th>
            <th className="py-2 px-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {filteredPayables.length > 0 ? filteredPayables.map(e => (
            <tr key={e.id} className="hover:bg-slate-700/60 transition-colors group">
              <td className="py-2.5 px-3 text-xs font-bold text-slate-300">
                {e.due_date ? format(new Date(e.due_date), 'dd/MM/yyyy') : format(new Date(e.date), 'dd/MM/yyyy')}
              </td>
              <td className="py-2.5 px-3">
                <p className="text-xs font-black text-white italic truncate max-w-[200px]">{e.description}</p>
                {e.recipient_id && (
                  <p className="text-[10px] text-slate-300 truncate mt-0.5">{team.find(t => t.id === e.recipient_id)?.name}</p>
                )}
              </td>
              <td className="py-2.5 px-3">
                <span className="text-[10px] font-bold text-slate-300 bg-slate-700/60 px-2 py-0.5 rounded-md">{e.category}</span>
              </td>
              <td className="py-2.5 px-3 text-right text-xs font-black text-red-500 italic">
                R$ {formatCurrency(e.amount)}
              </td>
              <td className="py-2.5 px-3 text-center">
                {e.status === 'pago' ? (
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full"><CheckCircle2 size={10} /> Pago</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-orange-500 bg-orange-500/10 px-2 py-1 rounded-full"><AlertCircle size={10} /> Pendente</span>
                )}
              </td>
              <td className="py-2.5 px-3 text-right">
                <div className="flex items-center justify-end gap-2">
                  <button onClick={() => { setExpenseToEdit(e); setIsExpenseModalOpen(true); }} className="p-1.5 text-blue-400 hover:bg-blue-400/20 rounded transition-all" title="Editar">
                    <Edit2 size={14} />
                  </button>
                  {e.status === 'pendente' && (
                    <button onClick={() => updateExpense(e.id!, { status: 'pago' })} className="p-1.5 text-emerald-500 hover:bg-emerald-500/20 rounded transition-all" title="Marcar como Pago">
                      <CheckCircle2 size={14} />
                    </button>
                  )}
                  <button onClick={() => deleteExpense(e.id!)} className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-500/20 rounded transition-all" title="Excluir">
                    <Trash2 size={14} />
                  </button>
                </div>
              </td>
            </tr>
          )) : (
            <tr>
              <td colSpan={6} className="py-8 text-center text-slate-300 font-bold italic text-sm">
                Nenhuma despesa encontrada para esta categoria neste mês.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </motion.div>
  )}

  {activeTab === 'ledger' && (
  <motion.div variants={item} className="bg-slate-800/80 backdrop-blur-md p-6 rounded-[2rem] border border-white/20 shadow-sm mt-6">
    <div className="flex items-center mb-6 gap-3">
      <List size={24} className="text-blue-500" /> 
      <h3 className="font-black text-xl tracking-tighter uppercase text-slate-200">
        Extrato de Caixa
      </h3>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-white/20 text-slate-300 text-[10px] font-black uppercase tracking-wider italic">
            <th className="py-2 px-3">Data</th>
            <th className="py-2 px-3">Descrição</th>
            <th className="py-2 px-3">Categoria</th>
            <th className="py-2 px-3 text-right">Valor</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {ledgerItems.length > 0 ? ledgerItems.map(item => (
            <tr key={item.id} className="hover:bg-slate-700/60 transition-colors group">
              <td className="py-2.5 px-3 text-xs font-bold text-slate-300">
                {format(item.date, 'dd/MM/yyyy')}
              </td>
              <td className="py-2.5 px-3">
                {item.type === 'in' ? (
                  <button 
                    onClick={() => {
                      setAgendaDate(item.date);
                      navigate(`/agenda?service=${item.service_id}`);
                    }}
                    className="text-left group cursor-pointer"
                    title="Ver serviço na agenda"
                  >
                    <p className="text-xs font-black text-white italic truncate max-w-[200px] group-hover:text-sky-400 group-hover:underline transition-colors">{item.description}</p>
                  </button>
                ) : (
                  <p className="text-xs font-black text-white italic truncate max-w-[200px]">{item.description}</p>
                )}
                {item.member && (
                  <p className="text-[10px] text-slate-300 truncate mt-0.5">{item.member}</p>
                )}
              </td>
              <td className="py-2.5 px-3">
                <span className="text-[10px] font-bold text-slate-300 bg-slate-700/60 px-2 py-0.5 rounded-md capitalize">{item.category}</span>
              </td>
              <td className={`py-2.5 px-3 text-right text-xs font-black italic ${item.type === 'in' ? 'text-emerald-500' : 'text-red-500'}`}>
                {item.type === 'in' ? '+' : '-'} R$ {formatCurrency(item.amount)}
              </td>
            </tr>
          )) : (
            <tr>
              <td colSpan={4} className="py-8 text-center text-slate-300 font-bold italic text-sm">
                Nenhum movimento registrado neste período.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </motion.div>
  )}

  </div>
 </div>

 {activeTab === 'dashboard' && (
 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
 {/* Receita vs Lucro (Area Chart) */}
 <motion.div variants={item} className="lg:col-span-2 bg-slate-800/80 backdrop-blur-md p-6 rounded-[2rem] border border-white/20 shadow-sm">
 <div className="flex justify-between items-center mb-8">
 <h3 className="font-black text-xl flex items-center gap-3 tracking-tighter uppercase text-slate-200">
 <TrendingUp size={24} className="text-emerald-500" /> Evolução Bruta x Lucro
 </h3>
 <span className="bg-white/10 px-3 py-1 rounded-full text-[10px] font-black uppercase text-slate-300">Últimos 6 meses</span>
 </div>
 <div className="h-72 w-full" ref={barContainerRef}>
 {isMounted && barWidth > 0 && (
 <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
 <AreaChart data={last6MonthsData}>
 <defs>
   <linearGradient id="colorReceita" x1="0" y1="0" x2="0" y2="1">
     <stop offset="5%" stopColor="#059669" stopOpacity={0.3}/>
     <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
   </linearGradient>
   <linearGradient id="colorLucro" x1="0" y1="0" x2="0" y2="1">
     <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
     <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
   </linearGradient>
 </defs>
 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff10" />
 <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 900 }} />
 <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 900 }} tickFormatter={(val) => val === 0 ? 'R$ 0' : `R$ ${(val/1000).toFixed(1).replace('.0', '')}k`} />
 <Tooltip 
 formatter={(value: number) => `R$ ${formatCurrency(value)}`}
 cursor={{ stroke: '#ffffff20', strokeWidth: 1, strokeDasharray: '5 5' }}
 contentStyle={{ backgroundColor: '#0f172a', borderRadius: '1rem', border: '1px solid #ffffff20', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.5)', fontWeight: 900, fontSize: '12px', color: '#f1f5f9' }}
 itemStyle={{ fontWeight: 900, textTransform: 'uppercase' }}
 />
 <Legend 
 iconType="circle" 
 wrapperStyle={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }} 
 formatter={(value, entry) => <span style={{ color: entry.color }}>{value}</span>}
 />
 <Area type="monotone" dataKey="receita" name="Receita Bruta" stroke="#059669" strokeWidth={3} fillOpacity={1} fill="url(#colorReceita)" />
 <Area type="monotone" dataKey="lucro" name="Lucro Líquido" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorLucro)" />
 </AreaChart>
 </ResponsiveContainer>
 )}
 </div>
 </motion.div>

 {/* Velocímetro (Margem de Lucro) */}
 <motion.div variants={item} className="lg:col-span-1 bg-slate-800/80 backdrop-blur-md p-6 rounded-[2rem] border border-white/20 shadow-sm flex flex-col">
 <div className="flex justify-between items-center mb-4">
 <h3 className="font-black text-xl flex items-center gap-3 tracking-tighter uppercase text-slate-200">
 <PieChartIcon size={24} className="text-blue-500" /> Saúde Financeira
 </h3>
 </div>
 <div className="flex-1 flex flex-col items-center justify-center relative w-full h-full min-h-[200px]" ref={pieContainerRef}>
 {isMounted && pieWidth > 0 && (
 <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
 <PieChart>
 <Pie
 data={[
   { name: 'Margem', value: margemLucro },
   { name: 'Faltante', value: Math.max(0, 100 - margemLucro) }
 ]}
 cx="50%"
 cy="75%"
 startAngle={180}
 endAngle={0}
 innerRadius={80}
 outerRadius={110}
 paddingAngle={0}
 dataKey="value"
 stroke="none"
 animationBegin={0}
 animationDuration={1500}
 >
 <Cell fill={margemLucro >= 40 ? '#10b981' : margemLucro >= 15 ? '#eab308' : '#ef4444'} />
 <Cell fill="#ffffff10" />
 </Pie>
 </PieChart>
 </ResponsiveContainer>
 )}
 <div className="absolute bottom-[15%] left-1/2 -translate-x-1/2 flex flex-col items-center">
 <span className="text-4xl font-black text-white tracking-tighter leading-none italic">{margemLucro.toFixed(1)}%</span>
 <span className="text-[10px] text-slate-300 uppercase font-black tracking-widest leading-none mt-2">Margem de Lucro</span>
 </div>
 </div>
 <div className="mt-4 flex justify-between w-full px-4 text-[10px] font-black uppercase text-slate-300 tracking-widest">
 <span>0%</span>
 <span className="text-blue-400">Meta: 40%</span>
 <span>100%</span>
 </div>
 </motion.div>

 {/* Custos Fixos vs Variáveis (Bar Chart) */}
 <motion.div variants={item} className="lg:col-span-3 bg-slate-800/80 backdrop-blur-md p-6 rounded-[2rem] border border-white/20 shadow-sm">
 <div className="flex justify-between items-center mb-8">
 <h3 className="font-black text-xl flex items-center gap-3 tracking-tighter uppercase text-slate-200">
 <BarChart size={24} className="text-red-500" /> Estrutura de Custos
 </h3>
 <span className="bg-white/10 px-3 py-1 rounded-full text-[10px] font-black uppercase text-slate-300">Fixos x Variáveis</span>
 </div>
 <div className="h-72 w-full">
 {isMounted && barWidth > 0 && (
 <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
 <ReBarChart data={last6MonthsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff10" />
 <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 900 }} />
 <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 900 }} tickFormatter={(val) => val === 0 ? 'R$ 0' : `R$ ${(val/1000).toFixed(1).replace('.0', '')}k`} />
 <Tooltip 
 formatter={(value: number) => `R$ ${formatCurrency(value)}`}
 cursor={{ fill: '#ffffff05' }}
 contentStyle={{ backgroundColor: '#0f172a', borderRadius: '1rem', border: '1px solid #ffffff20', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.5)', fontWeight: 900, fontSize: '12px', color: '#f1f5f9' }}
 itemStyle={{ fontWeight: 900, textTransform: 'uppercase' }}
 />
 <Legend 
 iconType="circle" 
 wrapperStyle={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }} 
 formatter={(value, entry) => <span style={{ color: entry.color }}>{value}</span>}
 />
 <Bar dataKey="custoFixo" name="Custos Fixos" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
 <Bar dataKey="custoVariavel" name="Custos Variáveis" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={40} />
 </ReBarChart>
 </ResponsiveContainer>
 )}
 </div>
 </motion.div>
 </div>
 )}
 </motion.div>

  <ExpenseModal 
    isOpen={isExpenseModalOpen}
    expenseToEdit={expenseToEdit}
    onClose={() => { setIsExpenseModalOpen(false); setExpenseToEdit(null); }}
    onSave={async (expense) => {
      if (expenseToEdit && expenseToEdit.id) {
        await updateExpense(expenseToEdit.id, expense);
      } else {
        await addExpense(expense);
      }
    }}
  />
  </>
  );
}
