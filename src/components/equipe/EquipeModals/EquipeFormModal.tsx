import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Briefcase, Car, MapPin, Landmark, FileText, AlertCircle } from 'lucide-react';
import { TeamMember } from '../../../types';
import { cn } from '../../../lib/utils';
import { formatPhone, formatDocument, formatCEP } from '../../../utils/formatters';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';

const formatCurrencyInput = (value: string) => { if (!value) return ''; const cleanValue = value.replace(/\D/g, ''); if (cleanValue.length === 0) return ''; const numValue = (parseInt(cleanValue, 10) / 100).toFixed(2); return `R$ ${numValue.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`; };
const parseCurrency = (value: any) => { if (!value) return 0; const cleaned = String(value).replace(/\D/g, ''); return Number(cleaned) / 100; };
const formatPercent = (value: string) => { if (!value) return ''; let cleanValue = value.replace(/[^\d.,]/g, ''); if (cleanValue.length === 0) return ''; cleanValue = cleanValue.replace(',', '.'); const dotIndex = cleanValue.indexOf('.'); if (dotIndex !== -1) { const beforeDot = cleanValue.slice(0, dotIndex); const afterDot = cleanValue.slice(dotIndex + 1).replace(/\./g, ''); cleanValue = `${beforeDot}.${afterDot}`; } return `${cleanValue}%`; };
const parsePercent = (value: any) => { if (!value) return 0; const clean = String(value).replace(/[^0-9.-]+/g, ''); return Number(clean) || 0; };

interface EquipeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingMember: TeamMember | null;
  addMember: (m: Omit<TeamMember, 'id'>) => Promise<void>;
  updateMember: (id: number, m: Partial<TeamMember>) => Promise<void>;
}

export function EquipeFormModal({ isOpen, onClose, editingMember, addMember, updateMember }: EquipeFormModalProps) {
  const [activeTab, setActiveTab] = useState<'id' | 'logistic' | 'address' | 'financial' | 'notes'>('id');
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();

  useEffect(() => {
    if (isOpen) {
      setActiveTab('id');
      setFormError(null);
      if (editingMember) {
        setValue('name', editingMember.name);
        setValue('role', editingMember.role);
        setValue('phone', editingMember.phone);
        setValue('email', editingMember.email || '');
        setValue('active', String(editingMember.active));
        setValue('remuneration_type', editingMember.remuneration_type || 'commission');
        setValue('base_salary', editingMember.base_salary != null ? formatCurrencyInput(String(editingMember.base_salary.toFixed(2).replace('.', ''))) : '');
        setValue('commission_rate', formatPercent(String(editingMember.commission_rate || 0)));
        setValue('vehicle', editingMember.vehicle || '');
        setValue('vehicle_color', editingMember.vehicle_color || '');
        setValue('vehicle_plate', editingMember.vehicle_plate || '');
        setValue('cpf', editingMember.cpf || '');
        setValue('rg', editingMember.rg || '');
        setValue('address', editingMember.address || '');
        setValue('address_number', editingMember.address_number || '');
        setValue('address_complement', editingMember.address_complement || '');
        setValue('neighborhood', editingMember.neighborhood || '');
        setValue('city', editingMember.city || '');
        setValue('state', editingMember.state || '');
        setValue('cep', editingMember.cep || '');
        setValue('bank_account', editingMember.bank_account || '');
        setValue('bank_name', editingMember.bank_name || '');
        setValue('pix_key', editingMember.pix_key || '');
        setValue('notes', editingMember.notes || '');
      } else {
        reset();
      }
    }
  }, [isOpen, editingMember, setValue, reset]);

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = formatCEP(e.target.value);
    e.target.value = value;
    const cleanCep = value.replace(/\D/g, '');
    if (cleanCep.length === 8) {
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = await response.json();
        if (!data.erro) {
          setValue('address', data.logradouro || '');
          setValue('address_complement', data.complemento || '');
          setValue('neighborhood', data.bairro || '');
          setValue('city', data.localidade || '');
          setValue('state', data.uf || '');
        }
      } catch (err) {
        console.error('Error fetching CEP:', err);
      }
    }
  };

  const onSubmit = async (data: any) => {
    setFormError(null);
    try {
      const memberData = {
        name: data.name,
        phone: data.phone,
        role: data.role,
        active: data.active === 'true' || data.active === true,
        remuneration_type: data.remuneration_type || 'commission',
        base_salary: parseCurrency(data.base_salary),
        commission_rate: parsePercent(data.commission_rate),
        email: data.email || 'Não cadastrado',
        cpf: data.cpf || 'Não cadastrado',
        rg: data.rg || 'Não cadastrado',
        vehicle: data.vehicle || 'Nenhum',
        vehicle_color: data.vehicle_color || 'Nenhum',
        vehicle_plate: data.vehicle_plate || 'Nenhum',
        address: data.address || '',
        address_number: data.address_number || '',
        address_complement: data.address_complement || '',
        neighborhood: data.neighborhood || '',
        city: data.city || '',
        state: data.state || '',
        cep: data.cep || '',
        bank_account: data.bank_account || '',
        bank_name: data.bank_name || '',
        pix_key: data.pix_key || '',
        notes: data.notes || '',
      };
      if (editingMember?.id) {
        await updateMember(editingMember.id, memberData);
        toast.success('Membro atualizado com sucesso!');
      } else {
        await addMember(memberData);
        toast.success('Membro cadastrado com sucesso!');
      }
      onClose();
    } catch (error) {
      console.error('Error saving member:', error);
      toast.error('Erro ao salvar membro da equipe.');
    }
  };

  const onInvalid = () => {
    setFormError('Por favor, preencha todos os campos obrigatórios.');
  };

  return (
 <Modal 
 isOpen={isOpen} 
 onClose={onClose} 
 title={editingMember ? 'Editar Membro' : 'Novo Membro na Equipe'}
 size="lg"
 >
 <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6 p-6">
    {formError && (
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-red-900/20 backdrop-blur-md text-red-600 rounded-2xl border-2 border-red-100 flex items-center gap-3 shadow-sm mb-4">
        <AlertCircle size={20} className="flex-shrink-0" />
        <span className="text-sm font-bold uppercase tracking-widest italic">{formError}</span>
      </motion.div>
    )}
 {/* Tabs Navigation */}
 <div className="flex flex-wrap gap-1 bg-white/10 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner">
 <button
 type="button"
 onClick={() => setActiveTab('id')}
 className={cn(
 "flex-1 min-w-[110px] sm:min-w-0 flex items-center justify-center gap-1.5 py-2.5 px-3 text-[10px] font-black uppercase tracking-wider italic rounded-xl transition-all cursor-pointer",
 activeTab === 'id'
 ? "bg-blue-900 text-white shadow-md shadow-blue-900/20"
 : "text-slate-700 dark:text-slate-300 hover:text-white"
 )}
 >
 <Briefcase size={12} /> Geral
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('logistic')}
 className={cn(
 "flex-1 min-w-[110px] sm:min-w-0 flex items-center justify-center gap-1.5 py-2.5 px-3 text-[10px] font-black uppercase tracking-wider italic rounded-xl transition-all cursor-pointer",
 activeTab === 'logistic'
 ? "bg-blue-900 text-white shadow-md shadow-blue-900/20"
 : "text-slate-700 dark:text-slate-300 hover:text-white"
 )}
 >
 <Car size={12} /> Logística
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('address')}
 className={cn(
 "flex-1 min-w-[110px] sm:min-w-0 flex items-center justify-center gap-1.5 py-2.5 px-3 text-[10px] font-black uppercase tracking-wider italic rounded-xl transition-all cursor-pointer",
 activeTab === 'address'
 ? "bg-blue-900 text-white shadow-md shadow-blue-900/20"
 : "text-slate-700 dark:text-slate-300 hover:text-white"
 )}
 >
 <MapPin size={12} /> Endereço
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('financial')}
 className={cn(
 "flex-1 min-w-[110px] sm:min-w-0 flex items-center justify-center gap-1.5 py-2.5 px-3 text-[10px] font-black uppercase tracking-wider italic rounded-xl transition-all cursor-pointer",
 activeTab === 'financial'
 ? "bg-blue-900 text-white shadow-md shadow-blue-900/20"
 : "text-slate-700 dark:text-slate-300 hover:text-white"
 )}
 >
 <Landmark size={12} /> Pagamento
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('notes')}
 className={cn(
 "flex-1 min-w-[110px] sm:min-w-0 flex items-center justify-center gap-1.5 py-2.5 px-3 text-[10px] font-black uppercase tracking-wider italic rounded-xl transition-all cursor-pointer",
 activeTab === 'notes'
 ? "bg-blue-900 text-white shadow-md shadow-blue-900/20"
 : "text-slate-700 dark:text-slate-300 hover:text-white"
 )}
 >
 <FileText size={12} /> Notas
 </button>
 </div>

 {/* TAB 1: IDENTIFICAÇÃO (GERAL) */}
 {activeTab === 'id' && (
 <motion.div 
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="space-y-4"
 >
 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
  <div className="space-y-1.5 md:col-span-3">
  <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Nome Completo *</label>
  <Input {...register('name', { required: true })} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Lucas Técnico" />
  </div>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  <div className="space-y-1.5 md:col-span-1">
    <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Remuneração</label>
    <select {...register('remuneration_type')} className="w-full py-2.5 px-3 bg-slate-900 border border-white/20 rounded-xl font-bold italic text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none">
      <option value="commission">Apenas Comissão</option>
      <option value="salary">Apenas Salário</option>
      <option value="both">Salário + Comissão</option>
    </select>
  </div>
  <div className="space-y-1.5 md:col-span-1">
    <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Salário Base</label>
    <Input 
      type="text" 
      {...register('base_salary', {
        onChange: (e) => {
          e.target.value = e.target.value;
        }
      })} 
      className="py-2.5 rounded-xl font-bold italic shadow-sm text-green-500 " 
      placeholder="R$ 0,00" 
    />
  </div>
  <div className="space-y-1.5 md:col-span-1">
  <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Comissão</label>
  <Input 
  type="text" 
  {...register('commission_rate', {
  onChange: (e) => {
  e.target.value = e.target.value;
  }
  })} 
  className="py-2.5 rounded-xl font-bold italic shadow-sm text-blue-400 " 
  placeholder="Ex: 10%" 
  />
  </div>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">WhatsApp / Telefone *</label>
 <Input 
 {...register('phone', { 
 required: true,
 onChange: (e) => {
 const formatted = formatPhone(e.target.value);
 e.target.value = formatted;
 }
 })} 
 maxLength={15}
 className="py-2.5 rounded-xl font-bold italic shadow-sm" 
 placeholder="(00) 00000-0000" 
 />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">E-mail</label>
 <Input type="email" {...register('email')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="email@empresa.com" />
 </div>
 </div>
 
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Cargo</label>
 <select 
 {...register('role', { required: true })} 
 className="w-full rounded-xl border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md px-4 py-2.5 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm"
 >
 <option value="tecnico">Técnico</option>
 <option value="vendedor">Vendedor</option>
 <option value="admin">Administrador</option>
 </select>
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Status</label>
 <select 
 {...register('active', { required: true })} 
 className="w-full rounded-xl border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md px-4 py-2.5 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm"
 >
 <option value="true">Ativo</option>
 <option value="false">Inativo</option>
 </select>
 </div>
 </div>
 </motion.div>
 )}

 {/* TAB 2: LOGÍSTICA (VEÍCULOS & DOCUMENTAÇÃO) */}
 {activeTab === 'logistic' && (
 <motion.div 
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="space-y-4"
 >
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">CPF *</label>
 <Input 
 {...register('cpf', { 
 required: true,
 onChange: (e) => {
 e.target.value = formatPhone(e.target.value);
 }
 })} 
 className="py-2.5 rounded-xl font-bold italic shadow-sm" 
 placeholder="000.000.000-00"
 />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">RG *</label>
 <Input 
 {...register('rg', { 
 required: true,
 onChange: (e) => {
 e.target.value = String(e.target.value);
 }
 })} 
 className="py-2.5 rounded-xl font-bold italic shadow-sm" 
 placeholder="Apenas números" 
 />
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Veículo</label>
 <Input {...register('vehicle')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Corolla" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Cor</label>
 <Input {...register('vehicle_color')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Prata" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Placa</label>
 <Input 
 {...register('vehicle_plate')} 
 className="py-2.5 rounded-xl font-bold italic uppercase shadow-sm" 
 placeholder="ABC-1234"
 onInput={(e: any) => {
 e.target.value = e.target.value.toUpperCase();
 }}
 />
 </div>
 </div>
 </motion.div>
 )}

 {/* TAB 3: ENDEREÇO (OPCIONAL) */}
 {activeTab === 'address' && (
 <motion.div 
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="space-y-4"
 >
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="md:col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
 <div className="flex-[2] w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Rua / Logradouro</label>
 <Input {...register('address')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Logradouro" />
 </div>
 <div className="flex-1 w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Número</label>
 <Input {...register('address_number')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Nº" />
 </div>
 <div className="flex-1 w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Complemento</label>
 <Input {...register('address_complement')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Comp." />
 </div>
</div>
 <div className="space-y-1.5 md:col-span-1">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">CEP</label>
 <Input 
 {...register('cep', { 
 onChange: handleCepChange
 })} 
 maxLength={9}
 className="py-2.5 rounded-xl font-bold italic shadow-sm" 
 placeholder="00000-000" 
 />
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Bairro</label>
 <Input {...register('neighborhood')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Centro" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Cidade</label>
 <Input {...register('city')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: São Paulo" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Estado (UF)</label>
 <Input {...register('state')} maxLength={2} className="py-2.5 rounded-xl font-bold italic uppercase shadow-sm" placeholder="Ex: SP" />
 </div>
 </div>
 <p className="text-[10px] text-slate-700 dark:text-slate-300 italic font-medium ml-1">Preenchimento automático do endereço ao digitar um CEP válido.</p>
 </motion.div>
 )}

 {/* TAB 4: FINANCEIRO (OPCIONAL) */}
 {activeTab === 'financial' && (
 <motion.div 
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="space-y-4"
 >
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Banco para Pagamento</label>
 <Input {...register('bank_name')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Itaú, Nubank, BB" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Conta Bancária</label>
 <Input {...register('bank_account')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Agência + Número e Conta (Ex: Ag 1234 CC 12345-6)" />
 </div>
 </div>

 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Chave PIX</label>
 <Input {...register('pix_key')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Telefone, e-mail, CPF ou chave aleatória" />
 <p className="text-[10px] text-slate-700 dark:text-slate-300 italic font-medium ml-1">Utilizado para liquidação direta de comissões e reembolsos operacionais.</p>
 </div>
 </motion.div>
 )}

 {/* TAB 5: OBSERVAÇÕES (OPCIONAL) */}
 {activeTab === 'notes' && (
 <motion.div 
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="space-y-4"
 >
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 ml-1.5 italic">Observações e Notas Internas</label>
 <textarea 
 {...register('notes')} 
 rows={6}
 className="w-full rounded-2xl border border-white/20 focus:border-blue-900 bg-white dark:bg-slate-800/80 backdrop-blur-md px-4 py-3 text-sm font-bold italic focus:outline-none transition-all shadow-sm resize-none text-white placeholder-slate-400 " 
 placeholder="Insira notas operacionais, histórico profissional do colaborador, observações contratuais ou outros detalhes relevantes para gerenciamento da equipe..."
 />
 </div>
 </motion.div>
 )}

 {/* Action buttons footer */}
 <div className="flex justify-center gap-3 border-t border-white/20 pt-5 mt-4">
 <Button type="button" variant="ghost" onClick={onClose} className="px-6 py-2.5 h-11 rounded-xl font-black uppercase italic text-sm hover:bg-transparent text-slate-700 dark:text-slate-300 hover:text-white">Cancelar</Button>
 <Button type="submit" className="px-8 py-2.5 h-11 rounded-xl font-black uppercase italic text-sm bg-blue-900 text-white shadow-lg shadow-blue-500/10 active:scale-95 transition-all">
 {editingMember ? 'Salvar Alterações' : 'Cadastrar Membro'}
 </Button>
 </div>
 </form>
 </Modal>
  );
}
