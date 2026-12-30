import React, { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTeam } from '../hooks/useTeam';
import { formatPhone, formatCEP } from '../utils/formatters';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Users, Plus, Search, Mail, Phone, Shield, Edit, Trash2, CheckCircle2, XCircle, Car, ShieldCheck, Fingerprint, Briefcase, ChevronDown, ChevronUp, MapPin, Landmark, QrCode, FileText, Archive, AlertCircle, DollarSign } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { TeamMember } from '../types';

import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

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



const formatPercent = (value: string) => {
 if (!value) return '';
 let cleanValue = value.replace(/[^\d.,]/g, '');
 if (cleanValue.length === 0) return '';
 cleanValue = cleanValue.replace(',', '.');
 const dotIndex = cleanValue.indexOf('.');
 if (dotIndex !== -1) {
 const beforeDot = cleanValue.slice(0, dotIndex);
 const afterDot = cleanValue.slice(dotIndex + 1).replace(/\./g, '');
 cleanValue = `${beforeDot}.${afterDot}`;
 }
 return `${cleanValue}%`;
};

const formatCurrencyInput = (value: string) => {
  if (!value) return '';
  const cleanValue = value.replace(/\D/g, '');
  if (cleanValue.length === 0) return '';
  const numValue = (parseInt(cleanValue, 10) / 100).toFixed(2);
  return `R$ ${numValue.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
};

const parseCurrency = (value: any): number => {
  if (!value) return 0;
  const cleaned = String(value).replace(/\D/g, '');
  return Number(cleaned) / 100;
};

const parsePercent = (value: any): number => {
 if (!value) return 0;
 const cleaned = String(value).replace(/[^\d.,]/g, '').replace(',', '.');
 return Number(cleaned) || 0;
};

const formatCPF = (value: string) => {
 if (!value) return '';
 const cleanValue = value.replace(/\D/g, '').slice(0, 11);
 if (cleanValue.length === 0) return '';
 if (cleanValue.length <= 3) {
 return cleanValue;
 }
 if (cleanValue.length <= 6) {
 return `${cleanValue.slice(0, 3)}.${cleanValue.slice(3)}`;
 }
 if (cleanValue.length <= 9) {
 return `${cleanValue.slice(0, 3)}.${cleanValue.slice(3, 6)}.${cleanValue.slice(6)}`;
 }
 return `${cleanValue.slice(0, 3)}.${cleanValue.slice(3, 6)}.${cleanValue.slice(6, 9)}-${cleanValue.slice(9, 11)}`;
};

const formatRG = (value: string) => {
 if (!value) return '';
 return value.replace(/\D/g, '');
};

export default function Equipe() {
 const { team, loading, addMember, updateMember, deleteMember } = useTeam();
 const [searchTerm, setSearchTerm] = useState('');
 const [isModalOpen, setIsModalOpen] = useState(false);
 const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
 const [formError, setFormError] = useState<string | null>(null);
 const [memberToDelete, setMemberToDelete] = useState<number | null>(null);
 const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
 const [showAll, setShowAll] = useState(false);
 const [showInactive, setShowInactive] = useState(false);
 const [expandedMemberId, setExpandedMemberId] = useState<number | null>(null);
 const [activeTab, setActiveTab] = useState<'id' | 'logistic' | 'address' | 'financial' | 'notes'>('id');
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

 const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();

 const tecnicoCount = team.filter(member => member.role === 'tecnico').length;
 const vendedorCount = team.filter(member => member.role === 'vendedor').length;
 const adminCount = team.filter(member => member.role === 'admin').length;

 const sortedTeam = [...team].sort((a, b) => (b.id || 0) - (a.id || 0));

 const filteredTeam = sortedTeam.filter(member => {
 const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
 member.role.toLowerCase().includes(searchTerm.toLowerCase());
 if (!matchesSearch) return false;
    if (showInactive) {
      if (member.active) return false; // Show ONLY inactive
    } else {
      if (!member.active) return false; // Show ONLY active
    }
    return true;
 });

 const displayedTeam = showAll ? filteredTeam : filteredTeam.slice(0, 6);

 const toggleExpand = (id: number) => {
 setExpandedMemberId(expandedMemberId === id ? null : id);
 };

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
    handleCloseModal();
  } catch (error) {
    console.error('Error saving member:', error);
    toast.error('Erro ao salvar membro da equipe.');
  }
 };

 const handleEdit = (member: TeamMember) => {
 setEditingMember(member);
 setValue('name', member.name);
 setValue('role', member.role);
 setValue('phone', member.phone);
 setValue('email', member.email || '');
 setValue('active', String(member.active));
 setValue('remuneration_type', member.remuneration_type || 'commission');
 setValue('base_salary', member.base_salary != null ? formatCurrencyInput(String(member.base_salary.toFixed(2).replace('.', ''))) : '');
 setValue('commission_rate', formatPercent(String(member.commission_rate || 0)));
 setValue('vehicle', member.vehicle || '');
 setValue('vehicle_color', member.vehicle_color || '');
 setValue('vehicle_plate', member.vehicle_plate || '');
 setValue('cpf', member.cpf || '');
 setValue('rg', member.rg || '');
 setValue('address', member.address || '');
      setValue('address_number', member.address_number || '');
      setValue('address_complement', member.address_complement || '');
 setValue('neighborhood', member.neighborhood || '');
 setValue('city', member.city || '');
 setValue('state', member.state || '');
 setValue('cep', member.cep || '');
 setValue('bank_account', member.bank_account || '');
 setValue('bank_name', member.bank_name || '');
 setValue('pix_key', member.pix_key || '');
 setValue('notes', member.notes || '');
 setIsModalOpen(true);
 setActiveTab('id');
 };

 const onInvalid = () => {
    setFormError("Por favor, preencha corretamente os campos destacados em vermelho.");
    setTimeout(() => setFormError(null), 5000);
 };

 const handleCloseModal = () => {
 setIsModalOpen(false);
 setEditingMember(null);
 reset();
 setActiveTab('id');
 };

 const handleDelete = (id: number) => {
 setMemberToDelete(id);
 };

 const confirmDelete = async () => {
 if (memberToDelete !== null) {
 const targetMember = team.find(m => m.id === memberToDelete);
 if (targetMember && !targetMember.active) {
 await updateMember(memberToDelete, { active: true });
 } else {
 await deleteMember(memberToDelete);
 }
 setMemberToDelete(null);
 setDeleteConfirmationText("");
 }
 };

 return (
 <motion.div 
 variants={container}
 initial="hidden"
 animate="show"
 className="p-4 lg:py-5 lg:px-8 space-y-4 md:space-y-5"
 >
 <div 
   className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-5 pt-4 lg:pt-5 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
   style={{ top: `${headerHeight}px` }}
 >
  <div className="flex flex-col gap-1.5 shrink-0">
    <div className="flex items-center gap-2">
      <Briefcase size={24} className="text-teal-500 filter drop-shadow-[0_2px_4px_rgba(20,184,166,0.15)]" />
      <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
        Equipe <span className="text-teal-600">Team</span>
      </h1>
    </div>
    <div className="flex flex-wrap items-center gap-1.5 font-sans tracking-normal not-italic normal-case hidden sm:flex">
      <span className="text-[9px] font-black bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full flex items-center gap-1.5">
        Técnicos <span className="bg-blue-900 text-white px-1.5 rounded-md font-mono">{tecnicoCount}</span>
      </span>
      <span className="text-[9px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full flex items-center gap-1.5">
        Vendedores <span className="bg-amber-600 text-white px-1.5 rounded-md font-mono">{vendedorCount}</span>
      </span>
      <span className="text-[9px] font-black bg-purple-100 text-purple-900 px-2 py-0.5 rounded-full flex items-center gap-1.5">
        Admins <span className="bg-purple-900 text-white px-1.5 rounded-md font-mono">{adminCount}</span>
      </span>
    </div>
  </div>

  <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
    <div className="relative group w-full sm:w-64 lg:w-80">
      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-900">
        <Search size={16} className="text-slate-300" />
      </div>
      <Input 
        placeholder="Buscar por nome ou cargo..." 
        className="pl-9 py-2.5 text-xs font-bold italic rounded-xl border-white/20 shadow-inner focus:ring-4 focus:ring-blue-900/5 transition-all w-full"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </div>
    <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-md active:scale-95 transition-all text-white bg-blue-900 shrink-0">
      <Plus size={16} className="mr-1.5" />
      Novo Membro
    </Button>
  </div>
 </div>

 {/* Desktop List Mode - Highly Compact, Space-saving and Elegant */}
 <motion.div variants={item} className="hidden md:block overflow-x-auto rounded-xl border border-white/20 bg-slate-800/80 backdrop-blur-md shadow-sm">
 <table className="w-full text-left border-collapse">
 <thead>
 <tr className="border-b border-white/20 bg-slate-800/50 text-slate-200 text-[10px] font-black uppercase tracking-wider italic">
 <th className="py-2 px-3 font-black">Membro</th>
 <th className="py-2 px-3 font-black">WhatsApp / Telefone</th>
 <th className="py-2 px-3 font-black">E-mail e Documentos</th>
 <th className="py-2 px-3 font-black">Veículo</th>
 <th className="py-2 px-3 text-center font-black">Remuneração</th>
 <th className="py-2 px-3 text-right font-black">Ações</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-white/10 ">
 {displayedTeam.map(member => (
 <React.Fragment key={member.id}>
 <tr className="hover:bg-slate-700/60 transition-colors group">
 <td className="py-1.5 px-3">
 <div className="flex items-center gap-2.5">
 <div className="w-7 h-7 rounded bg-blue-900 text-white flex items-center justify-center text-[11px] font-black italic shadow-xs uppercase shrink-0">
 {member.name.charAt(0)}
 </div>
 <div>
 <h3 className="text-xs font-black text-white italic tracking-tight truncate max-w-[140px] lg:max-w-[180px]" title={member.name}>{member.name}</h3>
 <div className="flex items-center gap-1.5 mt-0.5">
 <span className={cn(
 "px-1 py-0.2 rounded-[3px] text-[8px] font-black uppercase tracking-wider italic shadow-sm",
 member.role === 'admin' ? 'bg-purple-900 text-white' :
 member.role === 'tecnico' ? 'bg-blue-900 text-white' :
 'bg-amber-500 text-white'
 )}>
 {member.role === 'vendedor' ? 'Vendas' : member.role}
 </span>
 {member.active ? (
 <span className="flex items-center gap-0.5 text-[8px] text-emerald-600 font-bold uppercase"><CheckCircle2 size={8} /> Ativo</span>
 ) : (
 <span className="flex items-center gap-0.5 text-[8px] text-slate-300 font-bold uppercase"><XCircle size={8} /> Inativo</span>
 )}
 </div>
 </div>
 </div>
 </td>
 <td className="py-1.5 px-3 font-mono text-xs font-bold text-slate-300 ">
 <div className="flex items-center gap-1">
 <Phone size={10} className="text-teal-500" />
 <span>{formatPhone(member.phone)}</span>
 </div>
 </td>
 <td className="py-1.5 px-3">
 <div className="space-y-0.5">
 <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1 truncate max-w-[170px]" title={member.email}>
 <Mail size={9} className="text-slate-300 shrink-0" />
 <span className="truncate">{member.email}</span>
 </div>
 <div className="flex flex-col gap-1">
 <span>CPF: {formatCPF(member.cpf)}</span>
 {member.rg && <span>RG: {member.rg}</span>}
 </div>
 </div>
 </td>
 <td className="py-1.5 px-3">
 {member.vehicle && member.vehicle !== 'Nenhum' ? (
 <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-300 ">
 <Car size={10} className="text-blue-900 shrink-0" />
 <span className="truncate max-w-[120px]" title={`${member.vehicle} ${member.vehicle_color ? `(${member.vehicle_color})` : ''} ${member.vehicle_plate ? `• ${member.vehicle_plate}` : ''}`}>
 {member.vehicle} {member.vehicle_color && member.vehicle_color !== 'Nenhum' && `(${member.vehicle_color})`}
 </span>
 </div>
 ) : (
 <span className="text-[9px] text-slate-300 italic">Nenhum</span>
 )}
 </td>
 <td className="py-1.5 px-3 text-center">
 <div className="flex flex-col items-center gap-1">
 {member.remuneration_type === 'salary' || member.remuneration_type === 'both' ? (
   <span className="inline-block px-1.5 py-0.5 bg-green-900/30 backdrop-blur-md text-green-500 text-[9px] font-black italic rounded">
     R$ {member.base_salary != null ? member.base_salary.toFixed(2).replace('.', ',') : '0,00'}
   </span>
 ) : null}
 {member.role !== 'admin' && (member.remuneration_type === 'commission' || member.remuneration_type === 'both') && member.commission_rate !== undefined ? (
 <span className="inline-block px-1.5 py-0.5 bg-blue-900/30 backdrop-blur-md text-blue-400 text-[9px] font-black italic rounded">
 {member.commission_rate}% Com.
 </span>
 ) : null}
 {(member.remuneration_type === undefined && member.commission_rate === undefined) ? (
 <span className="text-slate-300 font-mono">-</span>
 ) : null}
 </div>
 </td>
 <td className="py-1.5 px-3 text-right">
 <div className="flex items-center justify-end gap-1">
 <button 
 onClick={() => toggleExpand(member.id!)} 
 className={cn(
 "p-1 rounded transition-all active:scale-90",
 expandedMemberId === member.id 
 ? "bg-teal-500/10 text-teal-600 " 
 : "bg-slate-700/60 backdrop-blur-md hover:bg-white/10 text-slate-300"
 )}
 title="Ver Ficha / Detalhes"
 >
 {expandedMemberId === member.id ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
 </button>
 <button onClick={() => handleEdit(member)} className="p-1 bg-slate-700/60 backdrop-blur-md hover:bg-blue-900 hover:text-white text-slate-300 rounded transition-all active:scale-90" title="Editar">
 <Edit size={11} />
 </button>
 <button onClick={() => handleDelete(member.id!)} className="p-1 bg-slate-700/60 backdrop-blur-md hover:bg-red-600 hover:text-white text-slate-300 rounded transition-all active:scale-90" title={member.active ? "Desativar Membro" : "Reativar Membro"}>
 <Archive size={11} />
 </button>
 </div>
 </td>
 </tr>
 {expandedMemberId === member.id && (
 <tr className="bg-slate-800/80 ">
 <td colSpan={6} className="py-3 px-4">
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300 p-1 font-medium">
 {/* Endereço Column */}
 <div className="space-y-2 bg-slate-700/60 backdrop-blur-md p-3.5 rounded-xl border border-white/20 shadow-xs">
 <div className="flex items-center gap-1.5 font-black uppercase text-slate-300 text-[9px] italic border-b border-white/20 pb-1.5 mb-2">
 <MapPin size={11} className="text-teal-500" /> Endereço Residencial
 </div>
 {member.address || member.cep ? (
 <div className="space-y-1 text-[11px] leading-relaxed">
 {member.address && <p><span className="font-bold text-slate-300">Endereço:</span> {member.address}{member.address_number ? ', ' + member.address_number : ''}{member.address_complement ? ' - ' + member.address_complement : ''}</p>}
 {member.cep && <p><span className="font-bold text-slate-300">CEP:</span> {formatCEP(member.cep)}</p>}
 {member.neighborhood && <p><span className="font-bold text-slate-300">Bairro:</span> {member.neighborhood}</p>}
 {(member.city || member.state) && (
 <p><span className="font-bold text-slate-300">Cidade:</span> {member.city || ''}{member.state ? ` / ${member.state}` : ''}</p>
 )}
 </div>
 ) : (
 <p className="text-slate-300 italic text-[11px]">Nenhum endereço cadastrado.</p>
 )}
 </div>

 {/* Financeiro Column */}
 <div className="space-y-2 bg-slate-700/60 backdrop-blur-md p-3.5 rounded-xl border border-white/20 shadow-xs">
 <div className="flex items-center gap-1.5 font-black uppercase text-slate-300 text-[9px] italic border-b border-white/20 pb-1.5 mb-2">
 <Landmark size={11} className="text-blue-900 " /> Pagamento & PIX
 </div>
 {(member.bank_name || member.bank_account || member.pix_key) ? (
 <div className="space-y-1 text-[11px] leading-relaxed">
 {member.bank_name && <p><span className="font-bold text-slate-300">Banco:</span> {member.bank_name}</p>}
 {member.bank_account && <p><span className="font-bold text-slate-300">Conta:</span> {member.bank_account}</p>}
 {member.pix_key && (
 <div className="flex items-center gap-1 mt-1.5 pt-1.5 border-t border-dashed border-white/20 ">
 <QrCode size={11} className="text-amber-500 shrink-0" />
 <span className="font-bold text-slate-300">Chave PIX:</span>
 <span className="font-mono bg-amber-900/20 backdrop-blur-md text-amber-800 px-1 py-0.2 rounded font-bold">{member.pix_key}</span>
 </div>
 )}
 </div>
 ) : (
 <p className="text-slate-300 italic text-[11px]">Nenhum dado financeiro informado.</p>
 )}
 </div>

 {/* Observações Column */}
 <div className="space-y-2 bg-slate-700/60 backdrop-blur-md p-3.5 rounded-xl border border-white/20 shadow-xs">
 <div className="flex items-center gap-1.5 font-black uppercase text-slate-300 text-[9px] italic border-b border-white/20 pb-1.5 mb-2">
 <FileText size={11} className="text-purple-500" /> Observações
 </div>
 {member.notes ? (
 <p className="text-[11px] text-slate-300 italic leading-relaxed whitespace-pre-wrap">
 "{member.notes}"
 </p>
 ) : (
 <p className="text-slate-300 italic text-[11px]">Nenhuma observação informada.</p>
 )}
 </div>
 </div>
 </td>
 </tr>
 )}
 </React.Fragment>
 ))}
 </tbody>
 </table>
 </motion.div>

 {/* Mobile Card Grid View */}
 <motion.div variants={item} className="grid grid-cols-1 md:hidden gap-3">
 {displayedTeam.map(member => (
 <motion.div 
 key={member.id} 
 initial={{ opacity: 0, scale: 0.9 }}
 animate={{ opacity: 1, scale: 1 }}
 className={`p-4 md:p-5 rounded-2xl border border-white/20 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all group relative overflow-hidden ${member.active ? 'bg-slate-800/80 backdrop-blur-md' : 'bg-slate-800/70 grayscale-[0.5]'}`}
 >
 {!member.active && (
 <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none z-0">
 <span className="text-5xl lg:text-6xl font-black italic uppercase text-slate-300/20 -rotate-12 tracking-tighter">
 Inativo
 </span>
 </div>
 )}
 <div className="absolute top-0 right-0 w-32 h-32 bg-slate-800/50 rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500" />
 
 <div className="relative z-10">
 <div className="flex justify-between items-start mb-4 md:mb-3 lg:mb-5">
 <div className="flex items-center gap-3">
 <div className="w-12 h-12 md:w-11 lg:w-14 rounded-xl md:rounded-[1.25rem] bg-blue-900 text-white flex items-center justify-center text-xl md:text-lg lg:text-2xl font-black italic shadow-lg shadow-blue-900/30 uppercase shrink-0">
 {member.name.charAt(0)}
 </div>
 <div className="min-w-0">
 <h3 className="text-lg md:text-sm lg:text-base xl:text-lg font-black text-white italic tracking-tight truncate max-w-[130px] sm:max-w-[180px] md:max-w-[90px] lg:max-w-[120px] xl:max-w-[150px]" title={member.name}>{member.name}</h3>
 <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
 <span className={cn(
 "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider italic shadow-sm",
 member.role === 'admin' ? 'bg-purple-900 text-white' :
 member.role === 'tecnico' ? 'bg-blue-900 text-white' :
 'bg-amber-500 text-white'
 )}>
 {member.role === 'vendedor' ? 'Vendas' : member.role}
 </span>
 {member.active ? (
 <span className="flex items-center gap-0.5 text-[8px] text-emerald-600 font-black uppercase tracking-wider italic"><CheckCircle2 size={9} /> Ativo</span>
 ) : (
 <span className="flex items-center gap-0.5 text-[8px] text-slate-300 font-black uppercase tracking-wider italic"><XCircle size={9} /> Inativo</span>
 )}
 </div>
 </div>
 </div>
 <div className="flex gap-1.5 shrink-0">
 <button 
 onClick={() => toggleExpand(member.id!)} 
 className={cn(
 "p-2 lg:p-2.5 rounded-xl transition-all active:scale-90 shadow-sm",
 expandedMemberId === member.id 
 ? "bg-teal-500/10 text-teal-600 " 
 : "bg-slate-700/60 backdrop-blur-md hover:bg-white/10 text-slate-300"
 )} 
 title="Ver Ficha / Detalhes"
 >
 {expandedMemberId === member.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
 </button>
 <button onClick={() => handleEdit(member)} className="p-2 lg:p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-blue-900 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm" title="Editar">
 <Edit size={16} />
 </button>
 <button onClick={() => handleDelete(member.id!)} className="p-2 lg:p-2.5 bg-slate-700/60 backdrop-blur-md hover:bg-slate-600 hover:text-white text-slate-300 rounded-xl transition-all active:scale-90 shadow-sm" title={member.active ? "Desativar Membro" : "Reativar Membro"}>
 <Archive size={16} />
 </button>
 </div>
 </div>

 <div className="space-y-3 pt-3 md:space-y-2 md:pt-2">
 <div className="flex items-center gap-2.5 text-sm md:text-[11px] lg:text-xs xl:text-sm font-bold italic text-slate-300 ">
 <div className="w-7 h-7 md:w-6 md:h-6 lg:w-7 lg:h-7 rounded-full bg-slate-700/60 backdrop-blur-md flex items-center justify-center text-blue-900 shadow-sm shrink-0">
 <Phone size={12} />
 </div>
 <span>{formatPhone(member.phone)}</span>
 </div>
 <div className="flex items-center gap-3 text-base font-bold italic text-slate-300 ">
 <div className="w-8 h-8 rounded-full bg-slate-700/60 backdrop-blur-md flex items-center justify-center text-blue-900 shadow-sm shrink-0">
 <Mail size={14} />
 </div>
 <span className="truncate" title={member.email}>{member.email}</span>
 </div>
 
 <div className="space-y-2 pt-2 border-t border-slate-50 mt-2">
 {member.vehicle && (
 <div className="flex items-center gap-3">
 <div className="w-6 h-6 rounded-full bg-slate-700/60 backdrop-blur-md flex items-center justify-center text-blue-900 shrink-0 shadow-sm border border-white/20 ">
 <Car size={10} />
 </div>
 <span className="text-[10px] md:text-[9px] lg:text-[10px] font-bold italic text-slate-300 truncate" title={`${member.vehicle} ${member.vehicle_color ? `(${member.vehicle_color})` : ''} ${member.vehicle_plate ? `• ${member.vehicle_plate}` : ''}`}>
 {member.vehicle} {member.vehicle_color && `(${member.vehicle_color})`}
 {member.vehicle_plate && ` • ${member.vehicle_plate}`}
 </span>
 </div>
 )}
 <div className="flex flex-wrap gap-2 lg:gap-3 pt-0.5">
 <div className="flex items-center gap-1.5 mt-2.5 bg-slate-700/60 backdrop-blur-md p-1.5 md:p-1 lg:p-1.5 rounded-lg border border-white/20 ">
 <div className="w-5 h-5 rounded flex items-center justify-center bg-slate-800/80 backdrop-blur-md text-slate-300 shadow-sm shrink-0 border border-slate-150 ">
 <ShieldCheck size={10} className="md:w-2.5 md:h-2.5 lg:w-3 lg:h-3" />
 </div>
 <span className="text-[8px] md:text-[7.5px] lg:text-[8.5px] font-black italic text-slate-300 uppercase truncate max-w-[110px] md:max-w-[75px] lg:max-w-[95px] xl:max-w-[110px]" title={`CPF: ${formatCPF(member.cpf)}`}>CPF: {formatCPF(member.cpf)}</span>
 </div>
 <div className="flex items-center gap-2">
 <Fingerprint size={11} className="text-slate-300" />
 <span className="text-[8px] md:text-[7.5px] lg:text-[8.5px] font-black italic text-slate-300 uppercase truncate max-w-[90px] md:max-w-[65px] lg:max-w-[80px] xl:max-w-[90px]" title={`RG: ${member.rg}`}>RG: {member.rg}</span>
 </div>
 </div>
 </div>

 {member.role !== 'admin' && (
 <div className="flex flex-col gap-2 p-3 md:p-2 lg:p-2.5 rounded-xl md:rounded-2xl bg-slate-700/60 backdrop-blur-md mt-3 md:mt-2 lg:mt-3 border border-white/20 ">
 {(member.remuneration_type === 'salary' || member.remuneration_type === 'both') && (
   <div className="flex items-center justify-between">
     <div className="flex items-center gap-2">
       <DollarSign size={12} className="text-green-500" />
       <span className="text-[9px] md:text-[8px] lg:text-[9px] font-black uppercase text-slate-300 tracking-wider italic truncate">Salário Base</span>
     </div>
     <span className="text-sm font-black text-green-500 italic tracking-tighter">R$ {member.base_salary != null ? member.base_salary.toFixed(2).replace('.', ',') : '0,00'}</span>
   </div>
 )}
 {(member.remuneration_type === 'commission' || member.remuneration_type === 'both') && member.commission_rate !== undefined && (
   <div className="flex items-center justify-between">
     <div className="flex items-center gap-2">
       <Shield size={12} className="text-blue-500" />
       <span className="text-[9px] md:text-[8px] lg:text-[9px] font-black uppercase text-slate-300 tracking-wider italic truncate">Comissão</span>
     </div>
     <span className="text-sm font-black text-blue-400 italic tracking-tighter">{member.commission_rate}%</span>
   </div>
 )}
 </div>
 )}

 {/* Expanded Details on Mobile */}
 {expandedMemberId === member.id && (
 <div className="space-y-3 pt-3 mt-3 border-t border-white/20 ">
 {/* address block */}
 <div className="bg-slate-700/60 backdrop-blur-md p-3 rounded-xl border border-white/20 space-y-1.5">
 <div className="flex items-center gap-1 font-black uppercase text-slate-300 text-[9px] italic border-b border-white/20 pb-1 mb-1">
 <MapPin size={10} className="text-teal-500" /> Endereço residencial
 </div>
 {member.address || member.cep ? (
 <div className="text-[10px] text-slate-300 space-y-0.5 leading-relaxed">
 {member.address && <p><span className="font-bold">Endereço:</span> {member.address}{member.address_number ? ', ' + member.address_number : ''}{member.address_complement ? ' - ' + member.address_complement : ''}</p>}
 {member.cep && <p><span className="font-bold">CEP:</span> {formatCEP(member.cep)}</p>}
 {member.neighborhood && <p><span className="font-bold">Bairro:</span> {member.neighborhood}</p>}
 {(member.city || member.state) && (
 <p><span className="font-bold">Cidade:</span> {member.city || ''}{member.state ? ` / ${member.state}` : ''}</p>
 )}
 </div>
 ) : (
 <p className="text-[10px] text-slate-300 italic font-medium">Nenhum endereço cadastrado.</p>
 )}
 </div>

 {/* finance block */}
 <div className="bg-slate-700/60 backdrop-blur-md p-3 rounded-xl border border-white/20 space-y-1.5">
 <div className="flex items-center gap-1 font-black uppercase text-slate-300 text-[9px] italic border-b border-white/20 pb-1 mb-1">
 <Landmark size={10} className="text-blue-950 " /> Dados de Pagamento
 </div>
 {(member.bank_name || member.bank_account || member.pix_key) ? (
 <div className="text-[10px] text-slate-300 space-y-0.5 leading-relaxed">
 {member.bank_name && <p><span className="font-bold">Banco:</span> {member.bank_name}</p>}
 {member.bank_account && <p><span className="font-bold">Conta:</span> {member.bank_account}</p>}
 {member.pix_key && (
 <p className="font-mono bg-amber-900/20 backdrop-blur-md text-amber-800 p-1.5 rounded font-bold break-all mt-1 flex items-center gap-1">
 <QrCode size={11} className="text-amber-500 shrink-0" /> PIX: {member.pix_key}
 </p>
 )}
 </div>
 ) : (
 <p className="text-[10px] text-slate-300 italic font-medium">Nenhum dado financeiro informado.</p>
 )}
 </div>

 {/* notes block */}
 {member.notes && (
 <div className="bg-slate-700/60 backdrop-blur-md p-3 rounded-xl border border-white/20 space-y-1">
 <div className="flex items-center gap-1 font-black uppercase text-slate-300 text-[9px] italic border-b border-white/20 pb-1 mb-1">
 <FileText size={10} className="text-purple-500" /> Observações
 </div>
 <p className="text-[10px] text-slate-300 italic whitespace-pre-wrap leading-relaxed">
 "{member.notes}"
 </p>
 </div>
 )}
 </div>
 )}
 </div>
 </div>
 </motion.div>
 ))}

 {filteredTeam.length === 0 && !loading && (
 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full py-32 flex flex-col items-center justify-center text-slate-300 gap-6 bg-slate-700/60 backdrop-blur-md rounded-[3rem] border-4 border-dashed border-white/20 ">
 <Users size={80} className="opacity-10" />
 <div className="text-center">
 <p className="text-2xl font-black italic text-white ">Nenhum membro encontrado</p>
 <p className="text-slate-300 font-medium">Sua equipe está vazia ou os filtros são muito restritos.</p>
 </div>
 <Button onClick={() => setSearchTerm('')} variant="outline" className="rounded-2xl px-8 font-black uppercase italic">Limpar Filtros</Button>
 </motion.div>
 )}
 </motion.div>

 {/* Botão de expansão/colapso para mais de 6 membros e controle de inativos */}
 <motion.div variants={item} className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
 {filteredTeam.length > 6 && (
 <Button 
 onClick={() => setShowAll(!showAll)}
 className={cn(
 "py-4 px-10 text-sm font-black uppercase tracking-widest italic rounded-2xl shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-95 border",
 showAll 
 ? "bg-white/10 text-slate-200 border-white/20 hover:bg-white/10" 
 : "bg-teal-500 hover:bg-teal-600 text-white border-teal-600 shadow-teal-500/20"
 )}
 >
 {showAll ? 'Mostrar apenas os 6 últimos cadastrados' : `Ver todos os membros (${filteredTeam.length})`}
 </Button>
 )}

 <Button
 onClick={() => setShowInactive(!showInactive)}
 className={cn(
 "py-4 px-10 text-sm font-black uppercase tracking-widest italic rounded-2xl shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-95 border",
 showInactive
 ? "bg-white/10 text-slate-200 border-white/20 hover:bg-white/10"
 : "bg-teal-500 hover:bg-teal-600 text-white border-teal-600 shadow-teal-500/20"
 )}
 >
 {showInactive ? "Ocultar Membros Inativos" : "Exibir Membros Inativos"}
 </Button>
 </motion.div>

 <Modal 
 isOpen={isModalOpen} 
 onClose={handleCloseModal} 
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
 : "text-slate-300 hover:text-white"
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
 : "text-slate-300 hover:text-white"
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
 : "text-slate-300 hover:text-white"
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
 : "text-slate-300 hover:text-white"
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
 : "text-slate-300 hover:text-white"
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
  <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Nome Completo *</label>
  <Input {...register('name', { required: true })} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Lucas Técnico" />
  </div>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  <div className="space-y-1.5 md:col-span-1">
    <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Remuneração</label>
    <select {...register('remuneration_type')} className="w-full py-2.5 px-3 bg-slate-900 border border-white/20 rounded-xl font-bold italic text-sm text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none">
      <option value="commission">Apenas Comissão</option>
      <option value="salary">Apenas Salário</option>
      <option value="both">Salário + Comissão</option>
    </select>
  </div>
  <div className="space-y-1.5 md:col-span-1">
    <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Salário Base</label>
    <Input 
      type="text" 
      {...register('base_salary', {
        onChange: (e) => {
          e.target.value = formatCurrencyInput(e.target.value);
        }
      })} 
      className="py-2.5 rounded-xl font-bold italic shadow-sm text-green-500 " 
      placeholder="R$ 0,00" 
    />
  </div>
  <div className="space-y-1.5 md:col-span-1">
  <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Comissão</label>
  <Input 
  type="text" 
  {...register('commission_rate', {
  onChange: (e) => {
  e.target.value = formatPercent(e.target.value);
  }
  })} 
  className="py-2.5 rounded-xl font-bold italic shadow-sm text-blue-400 " 
  placeholder="Ex: 10%" 
  />
  </div>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">WhatsApp / Telefone *</label>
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
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">E-mail</label>
 <Input type="email" {...register('email')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="email@empresa.com" />
 </div>
 </div>
 
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Cargo</label>
 <select 
 {...register('role', { required: true })} 
 className="w-full rounded-xl border border-white/20 bg-slate-800/80 backdrop-blur-md px-4 py-2.5 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm"
 >
 <option value="tecnico">Técnico</option>
 <option value="vendedor">Vendedor</option>
 <option value="admin">Administrador</option>
 </select>
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Status</label>
 <select 
 {...register('active', { required: true })} 
 className="w-full rounded-xl border border-white/20 bg-slate-800/80 backdrop-blur-md px-4 py-2.5 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm"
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
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">CPF *</label>
 <Input 
 {...register('cpf', { 
 required: true,
 onChange: (e) => {
 e.target.value = formatCPF(e.target.value);
 }
 })} 
 className="py-2.5 rounded-xl font-bold italic shadow-sm" 
 placeholder="000.000.000-00"
 />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">RG *</label>
 <Input 
 {...register('rg', { 
 required: true,
 onChange: (e) => {
 e.target.value = formatRG(e.target.value);
 }
 })} 
 className="py-2.5 rounded-xl font-bold italic shadow-sm" 
 placeholder="Apenas números" 
 />
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Veículo</label>
 <Input {...register('vehicle')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Corolla" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Cor</label>
 <Input {...register('vehicle_color')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Prata" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Placa</label>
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
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Rua / Logradouro</label>
 <Input {...register('address')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Logradouro" />
 </div>
 <div className="flex-1 w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Número</label>
 <Input {...register('address_number')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Nº" />
 </div>
 <div className="flex-1 w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Complemento</label>
 <Input {...register('address_complement')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Comp." />
 </div>
</div>
 <div className="space-y-1.5 md:col-span-1">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">CEP</label>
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
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Bairro</label>
 <Input {...register('neighborhood')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Centro" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Cidade</label>
 <Input {...register('city')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: São Paulo" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Estado (UF)</label>
 <Input {...register('state')} maxLength={2} className="py-2.5 rounded-xl font-bold italic uppercase shadow-sm" placeholder="Ex: SP" />
 </div>
 </div>
 <p className="text-[10px] text-slate-300 italic font-medium ml-1">Preenchimento automático do endereço ao digitar um CEP válido.</p>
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
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Banco para Pagamento</label>
 <Input {...register('bank_name')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Ex: Itaú, Nubank, BB" />
 </div>
 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Conta Bancária</label>
 <Input {...register('bank_account')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Agência + Número e Conta (Ex: Ag 1234 CC 12345-6)" />
 </div>
 </div>

 <div className="space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Chave PIX</label>
 <Input {...register('pix_key')} className="py-2.5 rounded-xl font-bold italic shadow-sm" placeholder="Telefone, e-mail, CPF ou chave aleatória" />
 <p className="text-[10px] text-slate-300 italic font-medium ml-1">Utilizado para liquidação direta de comissões e reembolsos operacionais.</p>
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
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Observações e Notas Internas</label>
 <textarea 
 {...register('notes')} 
 rows={6}
 className="w-full rounded-2xl border border-white/20 focus:border-blue-900 bg-slate-800/80 backdrop-blur-md px-4 py-3 text-sm font-bold italic focus:outline-none transition-all shadow-sm resize-none text-white placeholder-slate-400 " 
 placeholder="Insira notas operacionais, histórico profissional do colaborador, observações contratuais ou outros detalhes relevantes para gerenciamento da equipe..."
 />
 </div>
 </motion.div>
 )}

 {/* Action buttons footer */}
 <div className="flex justify-center gap-3 border-t border-white/20 pt-5 mt-4">
 <Button type="button" variant="ghost" onClick={handleCloseModal} className="px-6 py-2.5 h-11 rounded-xl font-black uppercase italic text-sm hover:bg-transparent text-slate-300 hover:text-white">Cancelar</Button>
 <Button type="submit" className="px-8 py-2.5 h-11 rounded-xl font-black uppercase italic text-sm bg-blue-900 text-white shadow-lg shadow-blue-500/10 active:scale-95 transition-all">
 {editingMember ? 'Salvar Alterações' : 'Cadastrar Membro'}
 </Button>
 </div>
 </form>
 </Modal>

 {/* Delete Confirmation Modal */}
 <Modal
 isOpen={memberToDelete !== null}
 onClose={() => {
 setMemberToDelete(null);
 setDeleteConfirmationText("");
 }}
 title={team.find(m => m.id === memberToDelete)?.active ? "Confirmar Desativação" : "Confirmar Reativação"}
 size="md"
 >
 <div className="p-6 md:p-8 text-center space-y-6">
 <div className="w-20 h-20 bg-white/10 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-white/20 ">
 <Archive size={40} strokeWidth={1.5} />
 </div>
 <div className="space-y-2">
 <p className="text-lg font-black text-white uppercase italic tracking-tight">
 {team.find(m => m.id === memberToDelete)?.active ? "Quer realmente deixar esse registro inativo?" : "Quer reativar esse registro?"}
 </p>
 <p className="text-sm font-semibold text-slate-300 italic">
 {team.find(m => m.id === memberToDelete)?.active ? "O membro não aparecerá na tela inicial, mas o histórico será mantido." : "O membro voltará a aparecer na lista ativa."}
 </p>
 </div>
 
 <div className="space-y-3 mt-4 text-left">
 <label className="text-xs font-black text-slate-200 uppercase tracking-widest italic ml-1 select-none">
 Para confirmar, digite <span className="text-slate-300">SIM</span> abaixo:
 </label>
 <Input 
 value={deleteConfirmationText}
 onChange={(e) => setDeleteConfirmationText(e.target.value)}
 placeholder="Digite SIM"
 className="text-center font-black uppercase text-lg tracking-widest border-2 focus:border-slate-500 focus:ring-slate-500 transition-all rounded-xl py-3"
 />
 </div>

 <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
 <Button
 onClick={() => {
 setMemberToDelete(null);
 setDeleteConfirmationText("");
 }}
 className="w-full sm:w-auto px-8 rounded-xl font-black uppercase text-sm italic bg-white/10 hover:bg-white/10 text-slate-200 transition-all active:scale-95 border border-white/20 "
 >
 Voltar
 </Button>
 <Button
 onClick={confirmDelete}
 disabled={deleteConfirmationText.trim().toUpperCase() !== 'SIM'}
 className="w-full sm:w-auto px-8 rounded-xl font-black uppercase text-sm italic bg-slate-800 hover:bg-slate-900 disabled:opacity-50 disabled:hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20 hover:shadow-slate-900/30 transition-all active:scale-95"
 >
 Sim
 </Button>
 </div>
 </div>
 </Modal>
 </motion.div>
 );
}
