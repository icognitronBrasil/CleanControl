import React, { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { StockItem } from '../types';
import { useStock } from '../hooks/useStock';
import { Button } from '../components/ui/Button';
import { Input, CurrencyInput, NumericInput } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { 
  Package, Plus, Search, Trash2, Edit, AlertTriangle, 
  ArrowDownCircle, ArrowUpCircle, History, Calendar, 
  Filter, RotateCcw, Clock, Layers, ArrowRightLeft
} from 'lucide-react';
import { useTeam } from '../hooks/useTeam';
import { useSuppliers } from '../hooks/useSuppliers';
import { 
  RequisitionModal, 
  PurchaseModal, 
  MovementsTable, 
  ItemHistoryModal,
  printRequisitionReceipt, 
  destinationLabel 
} from '../components/estoque/StockMovementModals';
import {
  PeriodType,
  PERIOD_OPTIONS,
  getPeriodInterval,
  isDateInInterval,
  formatIntervalDescription
} from '../components/estoque/stockDateUtils';
import { useForm, Controller } from 'react-hook-form';
import { motion } from 'motion/react';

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
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default function Estoque() {
  const { stock, movements, loading, addStockItem, updateStockItem, deleteStockItem, registerRequisition, registerPurchase } = useStock();
  const { team } = useTeam();
  const { suppliers } = useSuppliers();

  // Modais de ação
  const [reqOpen, setReqOpen] = useState(false);
  const [purOpen, setPurOpen] = useState(false);
  const [preselectId, setPreselectId] = useState<number | undefined>();
  const [historyItem, setHistoryItem] = useState<StockItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);

  // Busca e layout
  const [searchTerm, setSearchTerm] = useState('');
  const [headerHeight, setHeaderHeight] = useState(96);

  // -------------------------------------------------------------
  // FILTROS DE DATA / PERÍODO PARA O ESTOQUE (INSUMOS)
  // -------------------------------------------------------------
  const [stockPeriodType, setStockPeriodType] = useState<PeriodType>('all');
  const [stockCustomStart, setStockCustomStart] = useState('');
  const [stockCustomEnd, setStockCustomEnd] = useState('');
  const [stockCategoryFilter, setStockCategoryFilter] = useState<string>('all');
  const [stockModeFilter, setStockModeFilter] = useState<'all' | 'critical' | 'moved' | 'restocked'>('all');

  const stockInterval = useMemo(() => 
    getPeriodInterval(stockPeriodType, stockCustomStart, stockCustomEnd),
    [stockPeriodType, stockCustomStart, stockCustomEnd]
  );

  // Categorias disponíveis no estoque
  const stockCategories = useMemo(() => {
    const set = new Set<string>();
    stock.forEach(s => {
      if (s.category && s.category.trim()) set.add(s.category.trim());
    });
    return Array.from(set).sort();
  }, [stock]);

  // Estatísticas de movimentações por produto no período do estoque
  const stockPeriodStats = useMemo(() => {
    const map = new Map<number, { saidasQtd: number; saidasVal: number; entradasQtd: number; entradasVal: number; totalMoves: number }>();
    movements.forEach(m => {
      if (isDateInInterval(m.date, stockInterval)) {
        const cur = map.get(m.stock_id) || { saidasQtd: 0, saidasVal: 0, entradasQtd: 0, entradasVal: 0, totalMoves: 0 };
        if (m.type === 'saida') {
          cur.saidasQtd += m.quantity;
          cur.saidasVal += m.unit_cost * m.quantity;
        } else if (m.type === 'entrada') {
          cur.entradasQtd += m.quantity;
          cur.entradasVal += m.unit_cost * m.quantity;
        }
        cur.totalMoves += 1;
        map.set(m.stock_id, cur);
      }
    });
    return map;
  }, [movements, stockInterval]);

  // Lista filtrada de itens de estoque
  const filteredStock = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return stock.filter(stockItem => {
      // Busca por nome ou categoria
      const matchesSearch = !term ||
        stockItem.name.toLowerCase().includes(term) ||
        stockItem.category.toLowerCase().includes(term);
      if (!matchesSearch) return false;

      // Filtro de categoria
      if (stockCategoryFilter !== 'all' && stockItem.category !== stockCategoryFilter) {
        return false;
      }

      // Filtro de status / modo
      const stats = stockPeriodStats.get(stockItem.id!) || { saidasQtd: 0, saidasVal: 0, entradasQtd: 0, entradasVal: 0, totalMoves: 0 };

      if (stockModeFilter === 'critical') {
        return stockItem.quantity <= stockItem.min_quantity;
      }
      if (stockModeFilter === 'moved') {
        return stats.totalMoves > 0;
      }
      if (stockModeFilter === 'restocked') {
        return stats.entradasQtd > 0 || isDateInInterval(stockItem.last_restocked, stockInterval);
      }

      return true;
    });
  }, [stock, searchTerm, stockCategoryFilter, stockModeFilter, stockPeriodStats, stockInterval]);

  const criticalCount = useMemo(() => 
    stock.filter(s => s.quantity <= s.min_quantity).length,
    [stock]
  );

  // -------------------------------------------------------------
  // FILTROS DE DATA / PERÍODO PARA AS MOVIMENTAÇÕES
  // -------------------------------------------------------------
  // Padrão: 'month' (Este Mês) para não sobrecarregar a tela
  const [movPeriodType, setMovPeriodType] = useState<PeriodType>('month');
  const [movCustomStart, setMovCustomStart] = useState('');
  const [movCustomEnd, setMovCustomEnd] = useState('');
  const [movFilter, setMovFilter] = useState<'todos' | 'saida' | 'entrada'>('todos');
  const [memberFilter, setMemberFilter] = useState<number>(0);
  const [destFilter, setDestFilter] = useState<string>('');
  const [movSearchTerm, setMovSearchTerm] = useState('');

  const movInterval = useMemo(() => 
    getPeriodInterval(movPeriodType, movCustomStart, movCustomEnd),
    [movPeriodType, movCustomStart, movCustomEnd]
  );

  // Movimentações filtradas
  const filteredMovements = useMemo(() => {
    const term = movSearchTerm.toLowerCase().trim();
    return movements.filter(m => {
      // Filtro de período
      if (!isDateInInterval(m.date, movInterval)) return false;

      // Filtro de tipo
      if (movFilter !== 'todos' && m.type !== movFilter) return false;

      // Filtro de prestador
      if (memberFilter && m.team_member_id !== memberFilter) return false;

      // Filtro de destino
      if (destFilter && m.destination !== destFilter) return false;

      // Busca textual
      if (term) {
        const matchName = m.stock_name.toLowerCase().includes(term);
        const matchMember = m.team_member_name ? m.team_member_name.toLowerCase().includes(term) : false;
        const matchSupplier = m.supplier_name ? m.supplier_name.toLowerCase().includes(term) : false;
        const matchNotes = m.notes ? m.notes.toLowerCase().includes(term) : false;
        if (!matchName && !matchMember && !matchSupplier && !matchNotes) return false;
      }

      return true;
    });
  }, [movements, movInterval, movFilter, memberFilter, destFilter, movSearchTerm]);

  // Resumo de consumo no período filtrado
  const consumptionSummary = useMemo(() => {
    const map = new Map<string, number>();
    filteredMovements.filter(m => m.type === 'saida').forEach(m => {
      const k = `${m.team_member_name || 'Geral'} • ${destinationLabel(m.destination)}`;
      map.set(k, (map.get(k) || 0) + m.unit_cost * m.quantity);
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [filteredMovements]);

  // Métricas consolidadas do período de movimentações
  const movStats = useMemo(() => {
    let saidasCount = 0;
    let saidasVal = 0;
    let saidasUnits = 0;
    let entradasCount = 0;
    let entradasVal = 0;
    let entradasUnits = 0;

    filteredMovements.forEach(m => {
      if (m.type === 'saida') {
        saidasCount += 1;
        saidasVal += m.unit_cost * m.quantity;
        saidasUnits += m.quantity;
      } else if (m.type === 'entrada') {
        entradasCount += 1;
        entradasVal += m.unit_cost * m.quantity;
        entradasUnits += m.quantity;
      }
    });

    return {
      saidasCount,
      saidasVal,
      saidasUnits,
      entradasCount,
      entradasVal,
      entradasUnits,
      saldoLiquido: entradasVal - saidasVal,
    };
  }, [filteredMovements]);

  // Ações de sincronização e reset
  const syncMovPeriodToStock = () => {
    setStockPeriodType(movPeriodType);
    setStockCustomStart(movCustomStart);
    setStockCustomEnd(movCustomEnd);
    toast.success('Período das movimentações aplicado ao catálogo do estoque!');
  };

  const resetStockFilters = () => {
    setStockPeriodType('all');
    setStockCustomStart('');
    setStockCustomEnd('');
    setStockCategoryFilter('all');
    setStockModeFilter('all');
    setSearchTerm('');
  };

  const resetMovFilters = () => {
    setMovPeriodType('month');
    setMovCustomStart('');
    setMovCustomEnd('');
    setMovFilter('todos');
    setMemberFilter(0);
    setDestFilter('');
    setMovSearchTerm('');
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

  const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();

  const onSubmit = async (data: any) => {
    const itemData = {
      name: data.name,
      category: data.category || 'Geral',
      unit: data.unit || 'Unidades',
      quantity: Number(data.quantity) || 0,
      min_quantity: Number(data.min_quantity) || 0,
      price_per_unit: Number(data.price_per_unit) || 0,
      last_restocked: editingItem?.last_restocked || new Date(),
    };

    if (editingItem?.id) {
      await updateStockItem(editingItem.id, itemData);
    } else {
      const sup = suppliers.find(s => s.id === Number(data.initialSupplierId));
      await addStockItem(itemData, {
        generateInitialExpense: data.generateInitialExpense !== false,
        supplier_id: sup?.id,
        supplier_name: sup?.name,
        paid: true,
      });
    }
    handleCloseModal();
  };

  const handleEdit = (stockItem: StockItem) => {
    setEditingItem(stockItem);
    setValue('name', stockItem.name);
    setValue('category', stockItem.category);
    setValue('quantity', stockItem.quantity);
    setValue('unit', stockItem.unit);
    setValue('min_quantity', stockItem.min_quantity);
    setValue('price_per_unit', stockItem.price_per_unit);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    reset();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Deseja excluir este item do estoque?')) {
      await deleteStockItem(id);
    }
  };

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 lg:p-8 space-y-10"
    >
      {/* ---------------- BARRA SUPERIOR FIXA ---------------- */}
      <div 
        className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 overflow-hidden"
        style={{ top: `${headerHeight}px` }}
      >
        <div className="flex items-center gap-3 shrink-0">
          <Package size={24} className="text-orange-500 filter drop-shadow-[0_2px_4px_rgba(234,88,12,0.15)]" />
          <div>
            <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
              Estoque <span className="text-orange-600">Control</span>
            </h1>
            <p className="text-slate-400 font-medium text-xs mt-0.5 italic hidden lg:block">
              Controle de insumos, requisições por técnico e histórico de movimentações.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full xl:w-auto justify-start xl:justify-end">
          <div className="relative group flex-1 min-w-[200px] sm:min-w-[240px] max-w-full">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none transition-colors group-focus-within:text-orange-500">
              <Search size={16} className="text-slate-400" />
            </div>
            <Input 
              placeholder="Buscar por produto ou categoria..." 
              className="pl-9 py-2 text-xs font-bold italic rounded-xl border-white/20 shadow-inner focus:ring-4 focus:ring-orange-500/10 transition-all w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button onClick={() => setIsModalOpen(true)} className="py-2 px-3 sm:px-4 text-xs font-black uppercase tracking-wider italic rounded-xl shadow-xl shadow-blue-900/20 active:scale-95 transition-all text-white bg-blue-900 shrink-0">
              <Plus size={15} className="mr-1" />
              Novo Item
            </Button>
            <Button id="btn-requisicao" onClick={() => { setPreselectId(undefined); setReqOpen(true); }} className="py-2 px-3 sm:px-4 text-xs font-black uppercase tracking-wider italic rounded-xl shadow-xl shadow-orange-600/20 active:scale-95 transition-all text-white bg-orange-600 shrink-0">
              <ArrowDownCircle size={15} className="mr-1" />
              Requisição
            </Button>
            <Button id="btn-entrada" onClick={() => { setPreselectId(undefined); setPurOpen(true); }} className="py-2 px-3 sm:px-4 text-xs font-black uppercase tracking-wider italic rounded-xl shadow-xl shadow-emerald-600/20 active:scale-95 transition-all text-white bg-emerald-600 shrink-0">
              <ArrowUpCircle size={15} className="mr-1" />
              Entrada
            </Button>
          </div>
        </div>
      </div>

      {/* ---------------- SEÇÃO DO ESTOQUE COM FILTRO DE PERÍODO ---------------- */}
      <section className="space-y-4">
        {/* Barra de Filtros Dedicada ao Estoque */}
        <div className="bg-white/5 dark:bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 mr-2">
              <Layers size={18} className="text-orange-500" />
              <span className="text-xs font-black uppercase tracking-wider text-white italic">
                Catálogo ({filteredStock.length} de {stock.length})
              </span>
            </div>

            {/* Filtro de Categoria */}
            {stockCategories.length > 0 && (
              <select
                value={stockCategoryFilter}
                onChange={e => setStockCategoryFilter(e.target.value)}
                className="bg-slate-900/80 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white font-bold"
              >
                <option value="all">Todas Categorias</option>
                {stockCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            )}

            {/* Filtro de Modo/Status */}
            <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setStockModeFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all ${stockModeFilter === 'all' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setStockModeFilter('critical')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all flex items-center gap-1 ${stockModeFilter === 'critical' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Críticos {criticalCount > 0 && <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">{criticalCount}</span>}
              </button>
              <button
                type="button"
                onClick={() => setStockModeFilter('moved')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all ${stockModeFilter === 'moved' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                title="Itens que tiveram saídas ou entradas no período selecionado"
              >
                Movimentados
              </button>
              <button
                type="button"
                onClick={() => setStockModeFilter('restocked')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all ${stockModeFilter === 'restocked' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
                title="Itens repostos ou comprados no período selecionado"
              >
                Repostos
              </button>
            </div>
          </div>

          {/* Filtro de Data / Período do Estoque */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="flex items-center gap-1.5 bg-slate-900/60 border border-white/15 px-3 py-1.5 rounded-xl">
              <Calendar size={14} className="text-orange-500" />
              <span className="text-[11px] font-bold text-slate-300 uppercase">Período:</span>
              <select
                value={stockPeriodType}
                onChange={e => setStockPeriodType(e.target.value as PeriodType)}
                className="bg-transparent text-xs text-white font-bold focus:outline-none cursor-pointer"
              >
                {PERIOD_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {stockPeriodType === 'custom' && (
              <div className="flex items-center gap-1.5 bg-slate-900/60 border border-white/15 px-2 py-1 rounded-xl">
                <input
                  type="date"
                  value={stockCustomStart}
                  onChange={e => setStockCustomStart(e.target.value)}
                  className="bg-transparent text-xs text-white px-1 focus:outline-none"
                  title="Data Inicial"
                />
                <span className="text-slate-500 text-xs">até</span>
                <input
                  type="date"
                  value={stockCustomEnd}
                  onChange={e => setStockCustomEnd(e.target.value)}
                  className="bg-transparent text-xs text-white px-1 focus:outline-none"
                  title="Data Final"
                />
              </div>
            )}

            {(stockPeriodType !== 'all' || stockModeFilter !== 'all' || stockCategoryFilter !== 'all' || searchTerm) && (
              <button
                type="button"
                onClick={resetStockFilters}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                title="Limpar filtros do estoque"
              >
                <RotateCcw size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Indicador de Período Ativo no Estoque */}
        {stockPeriodType !== 'all' && (
          <div className="flex items-center justify-between text-xs text-slate-400 bg-orange-600/10 border border-orange-500/20 px-4 py-2 rounded-xl">
            <span className="flex items-center gap-2">
              <Clock size={14} className="text-orange-400" />
              <span>
                Visualizando consumo e reposição do período: <strong className="text-white">{formatIntervalDescription(stockPeriodType, stockCustomStart, stockCustomEnd)}</strong>
              </span>
            </span>
            <button
              onClick={() => setStockPeriodType('all')}
              className="text-orange-400 hover:underline font-semibold text-[11px]"
            >
              Exibir todo o histórico
            </button>
          </div>
        )}

        {/* Grid de Cards de Estoque */}
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <div className="contents">
            {filteredStock.map(stockItem => {
              const stats = stockPeriodStats.get(stockItem.id!) || { saidasQtd: 0, saidasVal: 0, entradasQtd: 0, entradasVal: 0, totalMoves: 0 };
              const hasPeriodActivity = stats.totalMoves > 0;

              return (
                <motion.div 
                  layout
                  key={stockItem.id} 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white dark:bg-slate-800/80 backdrop-blur-md p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-white/20 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-slate-700/60 backdrop-blur-md rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500" />
                  
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-5">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-2xl bg-blue-900 text-white flex items-center justify-center text-xl font-black italic shadow-lg shadow-blue-900/30 shrink-0">
                          <Package size={24} />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white italic tracking-tight">{stockItem.name}</h3>
                          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 font-black uppercase tracking-widest mt-1 inline-block italic">
                            {stockItem.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button title="Baixa (requisição)" onClick={() => { setPreselectId(stockItem.id); setReqOpen(true); }} className="p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-orange-600 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm">
                          <ArrowDownCircle size={16} />
                        </button>
                        <button title="Entrada (compra)" onClick={() => { setPreselectId(stockItem.id); setPurOpen(true); }} className="p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-emerald-600 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm">
                          <ArrowUpCircle size={16} />
                        </button>
                        <button title="Histórico" onClick={() => setHistoryItem(stockItem)} className="p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-slate-500 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm">
                          <History size={16} />
                        </button>
                        <button title="Editar" onClick={() => handleEdit(stockItem)} className="p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-blue-900 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm">
                          <Edit size={16} />
                        </button>
                        <button title="Excluir" onClick={() => handleDelete(stockItem.id!)} className="p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-red-600 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest italic ml-1">Quantidade Atual</p>
                        <div className={cn(
                          "bg-slate-700/60 backdrop-blur-md rounded-xl p-3 text-center border-2",
                          stockItem.quantity <= stockItem.min_quantity ? "border-red-500/30 ring-2 ring-red-500/10" : "border-transparent"
                        )}>
                          <span className={cn(
                            "text-xl font-black italic tracking-tighter",
                            stockItem.quantity <= stockItem.min_quantity ? "text-red-500" : "text-blue-400"
                          )}>
                            {stockItem.quantity} {stockItem.unit}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest italic ml-1">Preço Unitário</p>
                        <div className="bg-slate-700/60 backdrop-blur-md rounded-xl p-3 text-center">
                          <span className="text-xl font-black text-white italic tracking-tighter">
                            R$ {stockItem.price_per_unit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Atividade do Item no Período Selecionado */}
                    {stockPeriodType !== 'all' && (
                      <div className="mt-4 p-3 rounded-xl bg-slate-900/80 border border-white/10 text-xs space-y-1">
                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          <span>Movimentação no Período:</span>
                          {hasPeriodActivity && <span className="text-orange-400">{stats.totalMoves} registro(s)</span>}
                        </div>
                        {hasPeriodActivity ? (
                          <div className="flex items-center justify-between pt-1">
                            {stats.saidasQtd > 0 && (
                              <span className="text-orange-400 font-bold text-xs">
                                -{stats.saidasQtd} {stockItem.unit} (R$ {stats.saidasVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                              </span>
                            )}
                            {stats.entradasQtd > 0 && (
                              <span className="text-emerald-400 font-bold text-xs">
                                +{stats.entradasQtd} {stockItem.unit}
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="text-slate-500 italic text-[11px] pt-0.5">Sem saídas ou entradas no período selecionado</p>
                        )}
                      </div>
                    )}

                    {stockItem.quantity <= stockItem.min_quantity && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-4 flex items-center justify-center gap-2 text-white text-[10px] font-black bg-red-600/90 p-2.5 rounded-xl border border-red-500 uppercase tracking-widest italic animate-pulse shadow-lg shadow-red-500/20"
                      >
                        <AlertTriangle size={14} />
                        Reposição Urgente (Mín: {stockItem.min_quantity} {stockItem.unit})
                      </motion.div>
                    )}

                    <div className="mt-4 pt-3 border-t border-white/10 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400 italic">
                      <span>Última Reposição</span>
                      <span className="text-white not-italic">{new Date(stockItem.last_restocked).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {filteredStock.length === 0 && (
          <div className="text-center py-12 px-4 rounded-2xl bg-white/5 border border-dashed border-white/20">
            <Package size={36} className="mx-auto text-slate-500 mb-2 opacity-50" />
            <p className="text-slate-300 font-bold text-sm">Nenhum item de estoque encontrado</p>
            <p className="text-slate-500 text-xs mt-1 italic">
              Verifique os termos de busca, categoria ou o período selecionado.
            </p>
            <Button variant="ghost" onClick={resetStockFilters} className="mt-3 text-xs text-orange-400 font-bold">
              Limpar Filtros
            </Button>
          </div>
        )}
      </section>

      {/* ---------------- SEÇÃO DE MOVIMENTAÇÕES (COM FILTRO DE DATA ANTI-AMONTOAMENTO) ---------------- */}
      <motion.section 
        variants={item} 
        className="bg-white dark:bg-slate-800/80 backdrop-blur-md p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-white/20 shadow-sm space-y-6"
      >
        {/* Cabeçalho da Seção de Movimentações */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/10">
          <div>
            <h2 className="text-xl font-black text-white uppercase italic flex items-center gap-2">
              <History size={22} className="text-orange-500" /> Movimentações de Estoque
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Filtrado por período para organização eficiente do histórico de saídas e compras.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={syncMovPeriodToStock}
              className="px-3 py-1.5 rounded-xl border border-white/15 text-slate-300 hover:text-white hover:bg-white/10 text-xs font-bold flex items-center gap-1.5 transition-all"
              title="Aplica o período das movimentações aos itens do catálogo acima"
            >
              <ArrowRightLeft size={14} className="text-orange-400" />
              Sincronizar c/ Catálogo
            </button>
          </div>
        </div>

        {/* Barra de Filtro de Período (Destaque Principal) */}
        <div className="bg-slate-900/80 border border-white/10 p-4 rounded-2xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-orange-500" />
              <span className="text-xs font-black uppercase tracking-wider text-white italic">
                Período das Movimentações:
              </span>
              <span className="text-xs font-bold text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-full border border-orange-500/20">
                {formatIntervalDescription(movPeriodType, movCustomStart, movCustomEnd)}
              </span>
            </div>

            {/* Presets Rápidos de Período */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-950/60 p-1 rounded-xl border border-white/10">
              {PERIOD_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMovPeriodType(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    movPeriodType === opt.id
                      ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Seletores de Data Personalizada */}
          {movPeriodType === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">De:</span>
                <input
                  type="date"
                  value={movCustomStart}
                  onChange={e => setMovCustomStart(e.target.value)}
                  className="bg-slate-950 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white font-semibold focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">Até:</span>
                <input
                  type="date"
                  value={movCustomEnd}
                  onChange={e => setMovCustomEnd(e.target.value)}
                  className="bg-slate-950 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white font-semibold focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Cards de Resumo e Métricas do Período */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900/60 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-black block">Saídas (Consumo)</span>
              <span className="text-2xl font-black text-orange-400 italic">
                R$ {movStats.saidasVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                {movStats.saidasCount} retirada(s) • {movStats.saidasUnits.toFixed(1)} itens
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-orange-600/20 text-orange-400 flex items-center justify-center shrink-0">
              <ArrowDownCircle size={24} />
            </div>
          </div>

          <div className="bg-slate-900/60 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-black block">Entradas (Compras)</span>
              <span className="text-2xl font-black text-emerald-400 italic">
                R$ {movStats.entradasVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                {movStats.entradasCount} compra(s) • {movStats.entradasUnits.toFixed(1)} itens
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowUpCircle size={24} />
            </div>
          </div>

          <div className="bg-slate-900/60 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-black block">Balanço Líquido (R$)</span>
              <span className={cn(
                "text-2xl font-black italic",
                movStats.saldoLiquido >= 0 ? "text-emerald-400" : "text-amber-400"
              )}>
                {movStats.saldoLiquido >= 0 ? '+' : ''}R$ {movStats.saldoLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                {filteredMovements.length} movimentação(ões) no total
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
              <Clock size={24} />
            </div>
          </div>
        </div>

        {/* Linha de Filtros Complementares das Movimentações */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2">
          <div className="relative group flex-1 max-w-md">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <Search size={14} />
            </div>
            <input
              type="text"
              placeholder="Buscar no histórico (produto, prestador, fornecedor)..."
              value={movSearchTerm}
              onChange={e => setMovSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-900/80 border border-white/20 rounded-xl text-xs text-white placeholder-slate-500 font-medium focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              id="mov-type"
              value={movFilter}
              onChange={e => setMovFilter(e.target.value as any)}
              className="bg-slate-900/80 border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
            >
              <option value="todos">Todos os tipos</option>
              <option value="saida">Apenas Saídas</option>
              <option value="entrada">Apenas Entradas</option>
            </select>

            <select
              id="mov-member"
              value={memberFilter || ''}
              onChange={e => setMemberFilter(Number(e.target.value))}
              className="bg-slate-900/80 border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
            >
              <option value="">Todos os prestadores</option>
              {team.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>

            <select
              id="mov-dest"
              value={destFilter}
              onChange={e => setDestFilter(e.target.value)}
              className="bg-slate-900/80 border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
            >
              <option value="">Todos os destinos</option>
              <option value="externo">Serviço externo</option>
              <option value="tapetes">Tapetes (empresa)</option>
            </select>

            {(movFilter !== 'todos' || memberFilter !== 0 || destFilter !== '' || movSearchTerm !== '' || movPeriodType !== 'month') && (
              <button
                type="button"
                onClick={resetMovFilters}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-white/10 flex items-center gap-1.5 transition-all"
                title="Limpar filtros das movimentações"
              >
                <RotateCcw size={14} />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Consumo por Prestador / Destino no Período Selecionado */}
        {consumptionSummary.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 italic block">
              Consumo por prestador e destino no período:
            </span>
            <div className="flex flex-wrap gap-2">
              {consumptionSummary.map(([k, v]) => (
                <span key={k} className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-orange-600/15 text-orange-200 border border-orange-500/20">
                  {k}: {v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tabela Paginada de Movimentações */}
        <MovementsTable 
          movements={filteredMovements} 
          onPrint={printRequisitionReceipt}
          defaultPageSize={10}
        />
      </motion.section>

      {/* ---------------- MODAIS DE APOIO ---------------- */}
      <RequisitionModal 
        isOpen={reqOpen} 
        onClose={() => setReqOpen(false)} 
        stock={stock} 
        team={team} 
        preselectId={preselectId} 
        onSubmit={registerRequisition} 
      />

      <PurchaseModal 
        isOpen={purOpen} 
        onClose={() => setPurOpen(false)} 
        stock={stock} 
        suppliers={suppliers} 
        preselectId={preselectId} 
        onSubmit={registerPurchase} 
      />

      <ItemHistoryModal 
        isOpen={!!historyItem} 
        onClose={() => setHistoryItem(null)} 
        item={historyItem} 
        movements={movements} 
        onPrint={printRequisitionReceipt} 
      />

      {/* Modal de Cadastro / Edição de Produto */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        title={editingItem ? 'Editar Item' : 'Novo Item no Estoque'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 p-4">
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1 italic">
              Nome do Produto *
            </label>
            <Input 
              {...register('name', { required: true })} 
              className="py-4 rounded-xl font-bold italic shadow-sm" 
              placeholder="Ex: Detergente Neutro 5L" 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1 italic">
                Categoria
              </label>
              <Input 
                {...register('category')} 
                placeholder="Ex: Lavagem" 
                className="py-4 rounded-xl font-bold italic shadow-sm" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1 italic">
                Unidade
              </label>
              <Input 
                {...register('unit')} 
                placeholder="Ex: Litros, Unidades" 
                className="py-4 rounded-xl font-bold italic shadow-sm" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1 italic">
                Qtd. Atual
              </label>
              <NumericInput 
                {...register('quantity', { required: true })} 
                className="py-4 rounded-xl font-bold italic shadow-sm" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1 italic">
                Qtd. Mínima
              </label>
              <NumericInput 
                {...register('min_quantity', { required: true })} 
                className="py-4 rounded-xl font-bold italic shadow-sm" 
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1 italic">
              Preço Unitário (R$)
            </label>
            <Controller
              control={control}
              name="price_per_unit"
              render={({ field: { onChange, value } }) => (
                <div className="flex items-center gap-3 bg-slate-900/60 border border-white/20 rounded-xl p-3">
                  <span className="text-orange-500 font-black text-lg italic ml-2">R$</span>
                  <CurrencyInput 
                    className="py-1 border-none shadow-none text-lg font-black text-white focus:outline-none"
                    value={value as number}
                    onChange={onChange}
                  />
                </div>
              )}
            />
          </div>

          {!editingItem && (
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register('generateInitialExpense')}
                  defaultChecked={true}
                  className="w-4 h-4 rounded text-orange-500 focus:ring-orange-500 bg-slate-950 border-white/20"
                />
                <span className="text-xs font-bold text-slate-200">
                  Lançar despesa de compra inicial no Financeiro
                </span>
              </label>
              <div className="space-y-1 pl-6">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Fornecedor da Compra Inicial (Opcional)
                </label>
                <select
                  {...register('initialSupplierId')}
                  className="w-full px-3 py-2 bg-slate-950 border border-white/15 rounded-xl text-xs text-white outline-none"
                >
                  <option value="">Nenhum / Aquisição Própria</option>
                  {suppliers.filter(s => !s.archived).map(s => (
                    <option key={s.id} value={s.id}>{s.name}{s.category ? ` (${s.category})` : ''}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          
          <div className="flex justify-end gap-3 border-t border-white/20 pt-6 mt-2">
            <Button type="button" variant="ghost" onClick={handleCloseModal} className="px-6 py-3 rounded-xl font-black uppercase italic">
              Cancelar
            </Button>
            <Button type="submit" className="px-8 py-3 rounded-xl font-black uppercase italic bg-blue-900 text-white shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
              {editingItem ? 'Salvar Alterações' : 'Adicionar ao Estoque'}
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
