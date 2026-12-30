import React, { useState, useMemo } from 'react';
import { useStock } from '../hooks/useStock';
import { Button } from '../components/ui/Button';
import { Input, CurrencyInput, NumericInput } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Package, Plus, Search, Trash2, Edit, AlertTriangle } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { StockItem } from '../types';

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
 hidden: { opacity: 0, y: 20 },
 show: { opacity: 1, y: 0 }
};

function cn(...inputs: any[]) {
 return inputs.filter(Boolean).join(' ');
}

export default function Estoque() {
 const { stock, loading, addStockItem, updateStockItem, deleteStockItem } = useStock();
 const [searchTerm, setSearchTerm] = useState('');
 const [isModalOpen, setIsModalOpen] = useState(false);
 const [editingItem, setEditingItem] = useState<StockItem | null>(null);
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

 const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();

 const filteredStock = useMemo(() => {
 const term = searchTerm.toLowerCase();
 return stock.filter(stockItem => 
 stockItem.name.toLowerCase().includes(term) ||
 stockItem.category.toLowerCase().includes(term)
 );
 }, [stock, searchTerm]);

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
 await addStockItem(itemData);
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
 <div 
   className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
   style={{ top: `${headerHeight}px` }}
 >
  <div className="flex items-center gap-3 shrink-0">
    <Package size={24} className="text-orange-500 filter drop-shadow-[0_2px_4px_rgba(234,88,12,0.15)]" />
    <div>
      <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
        Estoque <span className="text-orange-600">Control</span>
      </h1>
      <p className="text-slate-300 font-medium text-xs mt-0.5 italic hidden lg:block">Controle de insumos e produtos.</p>
    </div>
  </div>

  <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
    <div className="relative group w-full sm:w-64 lg:w-80">
      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-900">
        <Search size={16} className="text-slate-300" />
      </div>
      <Input 
        placeholder="Buscar por nome..." 
        className="pl-9 py-2.5 text-xs font-bold italic rounded-xl border-white/20 shadow-inner focus:ring-4 focus:ring-blue-900/5 transition-all w-full"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </div>
    <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-xl shadow-blue-900/20 active:scale-95 transition-all text-white bg-blue-900 shrink-0">
      <Plus size={16} className="mr-1.5" />
      Novo Item
    </Button>
  </div>
 </div>

 <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
 <div className="contents">
 {filteredStock.map(stockItem => (
 <motion.div 
 layout
 key={stockItem.id} 
 initial={{ opacity: 0, scale: 0.9 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.9 }}
 className="bg-slate-800/80 backdrop-blur-md p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-white/20 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all group relative overflow-hidden"
 >
 <div className="absolute top-0 right-0 w-32 h-32 bg-slate-700/60 backdrop-blur-md rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500" />
 
 <div className="relative z-10">
 <div className="flex justify-between items-start mb-6">
 <div className="flex items-center gap-4">
 <div className="w-16 h-16 rounded-[1.5rem] bg-blue-900 text-white flex items-center justify-center text-2xl font-black italic shadow-lg shadow-blue-900/30">
 <Package size={28} />
 </div>
 <div>
 <h3 className="text-xl font-black text-white italic tracking-tight">{stockItem.name}</h3>
 <span className="text-[10px] px-3 py-1 rounded-full bg-white/10 text-slate-300 font-black uppercase tracking-widest mt-1 inline-block italic">
 {stockItem.category}
 </span>
 </div>
 </div>
 <div className="flex gap-2">
 <button onClick={() => handleEdit(stockItem)} className="p-3 bg-slate-700/60 backdrop-blur-md hover:bg-blue-900 hover:text-white text-slate-300 rounded-2xl transition-all active:scale-90 shadow-sm">
 <Edit size={18} />
 </button>
 <button onClick={() => handleDelete(stockItem.id!)} className="p-3 bg-slate-700/60 backdrop-blur-md hover:bg-red-600 hover:text-white text-slate-300 rounded-2xl transition-all active:scale-90 shadow-sm">
 <Trash2 size={18} />
 </button>
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4 mt-8">
 <div className="space-y-2">
 <p className="text-[10px] text-slate-300 uppercase font-black tracking-widest italic ml-2">Quantidade Atual</p>
 <div className={cn(
 "bg-slate-700/60 backdrop-blur-md rounded-2xl p-4 text-center border-2",
 stockItem.quantity <= stockItem.min_quantity ? "border-red-500/20 ring-4 ring-red-500/5" : "border-transparent"
 )}>
 <span className={cn(
 "text-2xl font-black italic tracking-tighter",
 stockItem.quantity <= stockItem.min_quantity ? "text-red-600" : "text-blue-900 "
 )}>
 {stockItem.quantity} {stockItem.unit}
 </span>
 </div>
 </div>
 <div className="space-y-2">
 <p className="text-[10px] text-slate-300 uppercase font-black tracking-widest italic ml-2">Preço Unitário</p>
 <div className="bg-slate-700/60 backdrop-blur-md rounded-2xl p-4 text-center">
 <span className="text-2xl font-black text-white italic tracking-tighter">
 R$ {stockItem.price_per_unit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
 </span>
 </div>
 </div>
 </div>

 {stockItem.quantity <= stockItem.min_quantity && (
 <motion.div 
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="mt-6 flex items-center justify-center gap-2 text-white text-[10px] font-black bg-red-600 p-3 rounded-xl border border-red-500 uppercase tracking-widest italic animate-pulse shadow-lg shadow-red-500/20"
 >
 <AlertTriangle size={14} />
 Reposição Urgente
 </motion.div>
 )}

 <div className="mt-8 pt-6 border-t border-slate-50 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-300 italic">
 <span>Reposição</span>
 <span className="text-white not-italic">{new Date(stockItem.last_restocked).toLocaleDateString('pt-BR')}</span>
 </div>
 </div>
 </motion.div>
 ))}
  </div>
 </motion.div>

 <Modal 
 isOpen={isModalOpen} 
 onClose={handleCloseModal} 
 title={editingItem ? 'Editar Item' : 'Novo Item no Estoque'}
 size="md"
 >
 <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 p-4">
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Nome do Produto *</label>
 <Input {...register('name', { required: true })} className="py-6 rounded-2xl font-bold italic shadow-sm" placeholder="Ex: Detergente Neutro 5L" />
 </div>
 <div className="grid grid-cols-2 gap-6">
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Categoria</label>
 <Input {...register('category')} placeholder="Ex: Lavagem" className="py-6 rounded-2xl font-bold italic shadow-sm" />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Unidade</label>
 <Input {...register('unit')} placeholder="Ex: Litros" className="py-6 rounded-2xl font-bold italic shadow-sm" />
 </div>
 </div>
 <div className="grid grid-cols-2 gap-6">
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Qtd. Atual</label>
 <NumericInput {...register('quantity', { required: true })} className="py-6 rounded-2xl font-bold italic shadow-sm" />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Qtd. Mínima</label>
 <NumericInput {...register('min_quantity', { required: true })} className="py-6 rounded-2xl font-bold italic shadow-sm" />
 </div>
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Preço Unitário (R$)</label>
 <Controller
 control={control}
 name="price_per_unit"
 render={({ field: { onChange, value } }) => {
 return (
 <div className="flex items-center gap-4 bg-slate-800/80 backdrop-blur-md p-2 rounded-2xl border border-white/20 ">
 <span className="text-blue-900 font-black text-xl italic ml-4">R$</span>
 <CurrencyInput 
 className="py-4 border-none shadow-none text-xl font-black text-white "
 value={value as number}
 onChange={onChange}
 />
 </div>
 );
 }}
 />
 </div>
 
 <div className="flex justify-end gap-4 border-t border-white/20 pt-8 mt-4">
 <Button type="button" variant="ghost" onClick={handleCloseModal} className="px-8 py-6 rounded-2xl font-black uppercase italic">Cancelar</Button>
 <Button type="submit" className="px-12 py-6 rounded-2xl font-black uppercase italic bg-blue-900 text-white shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
 {editingItem ? 'Salvar Alterações' : 'Adicionar ao Estoque'}
 </Button>
 </div>
 </form>
 </Modal>
 </motion.div>
 );
}
