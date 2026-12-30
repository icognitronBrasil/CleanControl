import React, { useState, useEffect, useMemo } from 'react';
import { useClients } from '../hooks/useClients';
import { useLeads } from '../hooks/useLeads';
import { db } from '../lib/db';
import { useServices } from '../hooks/useServices';
import { Button } from '../components/ui/Button';
import { Input, TextArea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import NovoOrcamento from '../components/NovoOrcamento';
import ClientAdvancedTable from '../components/ClientAdvancedTable';
import { Search, UserPlus, Phone, MapPin, MoreVertical, Edit, Trash2, Archive, Users, HelpCircle, History, Clock, CheckCircle2, AlertCircle, XCircle, Sparkles, ChevronDown, ChevronUp, ListFilter, LayoutGrid, FileText } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Client } from '../types';
import { useUI } from '../contexts/UIContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { FIFTEEN_COMPLETE_CLIENTS } from '../utils/generate15Clients';
import { generateHistoryPDFDoc } from '../utils/pdfGenerator';
import PdfLayoutConfigurator, { PdfConfig } from '../components/ui/PdfLayoutConfigurator';
import { jsPDF } from 'jspdf';
import { BudgetCountdown } from '../components/BudgetCountdown';
import { formatPhone, formatCEP, formatCurrency } from '../utils/formatters';
import { ClientHistoryModal } from '../components/ClientHistoryModal';

const clientSchema = z.object({
  name: z.string().min(3, 'Nome muito curto'),
  phone: z.string().min(14, 'Telefone incompleto'),
  cpf_cnpj: z.string().optional().or(z.literal('')),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  address_number: z.string().optional().or(z.literal('')),
  address_complement: z.string().optional().or(z.literal('')),
  bairro: z.string().optional().or(z.literal('')),
  cidade: z.string().optional().or(z.literal('')),
  cep: z.string().optional().or(z.literal('')),
  property_type: z.string(),
  access_notes: z.string().optional(),
  preferences: z.string().optional(),
  payment_pref: z.string(),
  trust_limit: z.number(),
}).refine(data => !data.cep || data.cep.length >= 9, {
  message: 'CEP incompleto',
  path: ['cep']
});

type ClientFormData = z.infer<typeof clientSchema>;

const formatCpfCnpj = (value: string) => {
  if (!value) return '';
  const clean = value.replace(/\D/g, '').slice(0, 14);
  if (clean.length <= 11) {
    return clean.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return clean.replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
};

// ... imports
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

export default function Clientes() {
 const { clients, loading, addClient, updateClient, deleteClient, deduplicateClients } = useClients();
 const { leads } = useLeads();
 const { services, refresh } = useServices();
 const { state, setClientesSearch } = useUI();
 const [searchParams] = useSearchParams();
 const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'cards' | 'table'>('cards');
  const [showArchived, setShowArchived] = useState(false);

 const [activityLogs, setActivityLogs] = useState<any[]>([]);
 const [isDeduplicating, setIsDeduplicating] = useState(false);
 const [dedupResult, setDedupResult] = useState<{ dupId: number; keptId: number; dupName: string }[] | null>(null);

 const detectedDuplicatesCount = useMemo(() => {
 const seen = new Set<string>();
 const seenPhone = new Set<string>();
 let count = 0;
 
 const normalizeName = (name: string) => (name || '').toLowerCase().trim().replace(/\s+/g, ' ');
 const normalizePhone = (phone: string) => {
 const clean = (phone || '').replace(/\D/g, '');
 return clean.length >= 8 ? clean : '';
 };

 const sorted = [...clients].sort((a, b) => (a.id || 0) - (b.id || 0));
 
 for (const c of sorted) {
 const n = normalizeName(c.name);
 const p = normalizePhone(c.phone);
 let isDup = false;
 if (n !== '' && seen.has(n)) {
 isDup = true;
 }
 if (p !== '' && seenPhone.has(p)) {
 isDup = true;
 }
 
 if (isDup) {
 count++;
 } else {
 if (n !== '') seen.add(n);
 if (p !== '') seenPhone.add(p);
 }
 }
 return count;
 }, [clients]);

 const handleDeduplicate = async () => {
 setIsDeduplicating(true);
 try {
 const removed = await deduplicateClients();
 setDedupResult(removed);
 setTimeout(() => setDedupResult(null), 8000);
 } catch (err) {
 console.error("Erro ao remover duplicados:", err);
 } finally {
 setIsDeduplicating(false);
 }
 };

 useEffect(() => {
 const fetchLogs = async () => {
 const logs = await db.activityLog.toArray();
 setActivityLogs(logs);
 };
 fetchLogs();

 const handleDbUpdate = () => {
 fetchLogs();
 };

 window.addEventListener('cleancontrol-db-updated', handleDbUpdate);
 return () => {
 window.removeEventListener('cleancontrol-db-updated', handleDbUpdate);
 };
 }, []);
 
 const searchTerm = state.clientesSearch;
 const [isModalOpen, setIsModalOpen] = useState(false);
 const [editingClient, setEditingClient] = useState<Client | null>(null);
 const [historyClient, setHistoryClient] = useState<Client | null>(null);
 const [viewingCancelledService, setViewingCancelledService] = useState<any | null>(null);
 const [showTrustLimitHelp, setShowTrustLimitHelp] = useState(false);
 const [clientToDelete, setClientToDelete] = useState<number | null>(null);
 const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
 const [showAll, setShowAll] = useState(false);
 const [headerHeight, setHeaderHeight] = useState(96);
 const [selectedImportedLeadId, setSelectedImportedLeadId] = useState<number | null>(null);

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

 const [isGenerating, setIsGenerating] = useState(false);
 const [generationSuccess, setGenerationSuccess] = useState(false);
 const [formError, setFormError] = useState<string | null>(null);

  const [pdfConfigState, setPdfConfigState] = useState<{
    isOpen: boolean;
    title: string;
    filename: string;
    generateDoc: (config: PdfConfig) => Promise<jsPDF> | jsPDF;
  }>({
    isOpen: false,
    title: '',
    filename: '',
    generateDoc: () => new jsPDF()
  });

 const handleGenerate15Clients = async () => {
 setIsGenerating(true);
 setGenerationSuccess(false);
 try {
 const newClientsArray = FIFTEEN_COMPLETE_CLIENTS.map((c, i) => ({
 ...c,
 created_at: new Date(Date.now() - i * 1000 * 60 * 15),
 archived: false,
 }));
 
 for (const clientData of newClientsArray) {
 await db.clients.add(clientData as any);
 }
 
 await db.activityLog.add({
 timestamp: new Date(),
 action: 'Cadastro Lote',
 entity_type: 'cliente',
 details: 'Cadastrou lote de 15 clientes de teste completos programaticamente.'
 });

 window.dispatchEvent(new CustomEvent('cleancontrol-db-updated'));
 
 setGenerationSuccess(true);
 setTimeout(() => setGenerationSuccess(false), 5000);
 } catch (err) {
 console.error("Erro ao gerar clientes em lote:", err);
 } finally {
 setIsGenerating(false);
 }
 };

 const { register, handleSubmit, reset, setValue, watch, control, formState: { errors } } = useForm<ClientFormData>({
 resolver: zodResolver(clientSchema),
 defaultValues: {
 property_type: 'Residencial',
 payment_pref: 'Ainda não definido',
 trust_limit: 0,
 address: '',
      address_number: '',
      address_complement: '',
 bairro: '',
 cidade: '',
 cep: '',
 }
 });

 const watchAddress = watch('address');
  const watchAddressNumber = watch('address_number');
 const watchBairro = watch('bairro');
 const watchCidade = watch('cidade');

 const queryParts = useMemo(() => {
 return [watchAddress, watchAddressNumber, watchBairro, watchCidade].filter(p => p && p.trim() !== '');
 }, [watchAddress, watchAddressNumber, watchBairro, watchCidade]);

 const mapsUrl = useMemo(() => {
 return queryParts.length > 0 
 ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryParts.join(', '))}`
 : '#';
 }, [queryParts]);

  const filteredClients = useMemo(() => {
    const term = searchTerm.toLowerCase();
    let result = clients.filter(c => showArchived ? c.archived : !c.archived);
    
    // Sort descending by created_at to always have newest first
    result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

 if (term) {
 result = result.filter(c => 
 c.name.toLowerCase().includes(term) || 
 c.phone.includes(searchTerm) ||
 (c.cep || '').includes(searchTerm)
 );
 }
 return result;
  }, [clients, searchTerm, showArchived]);

 const displayedClients = useMemo(() => {
 const isFilterActive = searchTerm.trim() !== '';
 if (isFilterActive) {
 return filteredClients;
 }
 return showAll ? filteredClients : filteredClients.slice(0, 12);
 }, [filteredClients, showAll, searchTerm]);

 const onSubmit = async (data: ClientFormData) => {
    setFormError(null);
 const clientData = {
 ...data,
 cpf_cnpj: data.cpf_cnpj || '',
 email: data.email || '',
 address: data.address || '',
 bairro: data.bairro || '',
 cidade: data.cidade || '',
 cep: data.cep || '',
 access_notes: data.access_notes || '',
 preferences: data.preferences || '',
 tags: [],
 imported_lead_id: selectedImportedLeadId || undefined,
 };
 if (editingClient?.id) {
 await updateClient(editingClient.id, clientData);
 } else {
 await addClient(clientData);
 }
 handleCloseModal();
 };

  const onInvalid = () => {
    setFormError("Por favor, preencha corretamente os campos destacados em vermelho.");
    setTimeout(() => setFormError(null), 5000);
  };

 const handleEdit = (client: Client) => {
 setEditingClient(client);
 setValue('name', client.name);
 setValue('phone', client.phone);
 setValue('cpf_cnpj', client.cpf_cnpj || '');
 setValue('email', client.email || '');
 setValue('address', client.address || '');
      setValue('address_number', client.address_number || '');
      setValue('address_complement', client.address_complement || '');
 setValue('bairro', client.bairro || '');
 setValue('cidade', client.cidade || '');
 setValue('cep', client.cep);
 setValue('property_type', client.property_type);
 setValue('access_notes', client.access_notes);
 setValue('preferences', client.preferences);
 setValue('payment_pref', client.payment_pref);
 setValue('trust_limit', client.trust_limit as any);
 // Force format for input display
 setTimeout(() => {
 const input = document.querySelector('input[name="trust_limit"]') as HTMLInputElement;
 if (input && client.trust_limit !== undefined) {
 input.value = client.trust_limit.toLocaleString('pt-BR', {
 minimumFractionDigits: 2,
 maximumFractionDigits: 2
 });
 }
 }, 0);
 setIsModalOpen(true);
 };

 useEffect(() => {
 const editId = searchParams.get('edit');
 if (editId && clients.length > 0 && !editingClient && !isModalOpen) {
 const client = clients.find(c => c.id === parseInt(editId));
 if (client) {
 handleEdit(client);
 }
 }
 }, [searchParams, clients, editingClient, isModalOpen]);

 const handleCloseModal = () => {
 setIsModalOpen(false);
  setEditingClient(null);
  setShowTrustLimitHelp(false);
  setSelectedImportedLeadId(null);
  reset();

 const from = searchParams.get('from');
 if (from === 'agenda') {
 navigate('/agenda');
 } else if (from === 'dashboard') {
 navigate('/');
 } else if (searchParams.get('edit')) {
 navigate('/clientes', { replace: true });
 }
 };
const handleDelete = (id: number) => {
 setClientToDelete(id);
 };

  const confirmDelete = async () => {
    if (clientToDelete !== null) {
      const targetClient = clients.find(c => c.id === clientToDelete);
      if (targetClient && targetClient.archived) {
        await updateClient(clientToDelete, { archived: false });
      } else {
        await deleteClient(clientToDelete);
      }
      setClientToDelete(null);
      setDeleteConfirmationText("");
    }
  };

 return (
 <motion.div 
 variants={container}
 initial="hidden"
 animate="show"
 className="p-4 lg:p-6 space-y-6 lg:h-[calc(100vh-120px)] lg:flex lg:flex-col lg:overflow-hidden"
 >
 <PdfLayoutConfigurator
    isOpen={pdfConfigState.isOpen}
    onClose={() => setPdfConfigState(s => ({ ...s, isOpen: false }))}
    title={pdfConfigState.title}
    filename={pdfConfigState.filename}
    generateDoc={pdfConfigState.generateDoc}
  /> <div 
    className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-6 pt-4 lg:pt-6 pb-4 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-4"
    style={{ top: `${headerHeight}px` }}
  >
   <div className="space-y-4">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
     <div className="flex items-center gap-3 shrink-0">
       <Users size={24} className="text-blue-500 filter drop-shadow-[0_2px_4px_rgba(59,130,246,0.15)]" />
       <div>
         <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
           Clientes <span className="text-blue-600">Database</span>
         </h1>
         <p className="text-slate-300 font-medium text-xs mt-0.5 hidden lg:block italic">Gerencie sua base de clientes e histórico.</p>
       </div>
     </div>
     
     <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
       <Button 
         onClick={handleGenerate15Clients} 
         disabled={isGenerating}
         className="w-full sm:w-auto py-2.5 px-4 text-xs font-black uppercase tracking-widest italic rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0"
       >
         <Sparkles size={16} className={isGenerating ? "animate-spin text-white" : "text-white"} />
         {isGenerating ? "Cadastrando..." : "Gerar 15 Testes"}
       </Button>
       <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-md active:scale-95 transition-all bg-blue-900 text-white shrink-0">
         <UserPlus size={16} className="mr-1.5" />
         Novo Cliente
       </Button>
     </div>
    </div>

    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-t border-white/20 pt-4">
      <motion.div variants={item} className="flex gap-4 border-b border-white/20 md:border-b-0 pb-2 md:pb-0 w-full md:w-auto">
        <button 
          onClick={() => setActiveTab('cards')}
          className={cn("pb-2 md:pb-0 px-2 md:px-4 uppercase font-black text-[11px] md:text-sm tracking-wider transition-all cursor-pointer flex items-center gap-2", activeTab === 'cards' ? "border-b-2 border-blue-900 text-blue-900" : "text-slate-300 hover:text-slate-300 border-b-2 border-transparent md:border-b-0")}
        >
          <LayoutGrid size={16} /> Visão Cards
        </button>
        <button 
          onClick={() => setActiveTab('table')}
          className={cn("pb-2 md:pb-0 px-2 md:px-4 uppercase font-black text-[11px] md:text-sm tracking-wider transition-all cursor-pointer flex items-center gap-2", activeTab === 'table' ? "border-b-2 border-blue-900 text-blue-900" : "text-slate-300 hover:text-slate-300 border-b-2 border-transparent md:border-b-0")}
        >
          <ListFilter size={16} /> Relatório Avançado
        </button>
      </motion.div>

      {activeTab === 'cards' && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full md:w-auto">
          <motion.div variants={item} className="relative group w-full sm:w-64 lg:w-80">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-900">
              <Search size={16} className="text-slate-300" />
            </div>
            <Input 
              placeholder="Busca rápida..." 
              className="pl-9 py-2 text-xs font-bold italic rounded-xl border-white/20 shadow-inner focus:ring-4 focus:ring-blue-900/5 transition-all w-full"
              value={searchTerm}
              onChange={(e) => setClientesSearch(e.target.value)}
            />
          </motion.div>
          
          <div className="flex items-center gap-3 sm:ml-auto">
            <label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-300 italic cursor-pointer group whitespace-nowrap">
              <div className="relative flex items-center">
                <input type="checkbox" className="peer sr-only" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
                <div className="w-8 md:w-10 h-4 md:h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 md:after:h-4 after:w-3 md:after:w-4 after:transition-all peer-checked:bg-blue-900 shadow-inner"></div>
              </div>
              Mostrar Desativados
            </label>
          </div>
        </div>
      )}
    </div>
   </div>
  </div>

  {generationSuccess && (
  <motion.div 
  initial={{ opacity: 0, y: -10 }}
  animate={{ opacity: 1, y: 0 }}
  className="p-5 bg-emerald-600 border border-emerald-500/20 text-white rounded-2xl flex items-center gap-3 font-bold italic shadow-sm"
  >
  <CheckCircle2 size={24} className="shrink-0 text-white " />
  <div>
  <p className="text-sm md:text-base text-white">Cadastro em Lote Concluído!</p>
  <p className="text-xs text-white/90 font-normal">Foram registrados 15 perfis com informações 100% completas na sua base de dados com endereços detalhados, preferências, limites de crédito e contatos válidos.</p>
  </div>
  </motion.div>
  )}

  {detectedDuplicatesCount > 0 && (
  <motion.div 
  initial={{ opacity: 0, y: -10 }}
  animate={{ opacity: 1, y: 0 }}
  className="p-5 bg-amber-600 border border-amber-500/20 text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-bold italic shadow-sm border-dashed"
  >
  <div className="flex items-start gap-3">
  <AlertCircle size={24} className="shrink-0 text-white mt-0.5 animate-pulse" />
  <div>
  <p className="text-sm md:text-base text-white">Cadastros Duplicados Detectados!</p>
  <p className="text-xs text-white/95 font-normal">
  Encontramos <span className="font-bold underline text-white">{detectedDuplicatesCount}</span> cadastro(s) duplicado(s) com o mesmo nome ou telefone na sua base.
  </p>
  </div>
  </div>
  <Button
  onClick={handleDeduplicate}
  disabled={isDeduplicating}
  className="w-full sm:w-auto py-3 px-6 text-xs font-black uppercase tracking-widest italic rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md active:scale-[1.02] active:scale-95 transition-all text-center self-stretch sm:self-center border border-amber-400"
  >
  {isDeduplicating ? 'Mesclando...' : 'Mesclar & Remover Duplicados'}
  </Button>
  </motion.div>
  )}

  {dedupResult && (
  <motion.div 
  initial={{ opacity: 0, y: -10 }}
  animate={{ opacity: 1, y: 0 }}
  className="p-5 bg-emerald-600 border border-emerald-500/20 text-white rounded-2xl flex items-center gap-3 font-bold italic shadow-sm"
  >
  <CheckCircle2 size={24} className="shrink-0 text-white " />
  <div>
  <p className="text-sm md:text-base text-white">Deduplicação Concluída com Sucesso!</p>
  <p className="text-xs text-white/90 font-normal">
  Foram limpos e unificados <span className="font-bold underline text-white">{dedupResult.length}</span> cadastro(s) duplicado(s). O histórico de serviços correspondente foi transferido com segurança para o cadastro principal de cada cliente.
  </p>
  </div>
  </motion.div>
  )}


  {activeTab === 'cards' ? (
      <div className="lg:flex-grow lg:overflow-y-auto lg:pr-2 min-h-0 space-y-6 pb-6 custom-scrollbar">
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">
          <div className="contents">
            {displayedClients.map(client => (
              <motion.div 
                key={client.id} 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={`client-card-item p-4 md:p-5 rounded-xl md:rounded-2xl border border-white/20 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden ${client.archived ? 'bg-slate-200/70 grayscale-[0.5]' : 'bg-slate-800/80 backdrop-blur-md'}`}
              >
                {client.archived && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none z-0">
                    <span className="text-6xl md:text-8xl font-black italic uppercase text-slate-300/20 -rotate-12 tracking-tighter">
                      Inativo
                    </span>
                  </div>
                )}
                <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-slate-50/50 rounded-bl-[4rem] -z-0 translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500" />
                
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                      <div className="w-10 h-10 md:size-12 rounded-lg md:rounded-xl bg-blue-900 text-white flex items-center justify-center text-xl font-black italic shadow-lg shrink-0">
                        {client.name?.charAt(0).toUpperCase() || 'C'}
                      </div>
                      <div className="truncate">
                        <h3 className="text-base md:text-lg font-black text-white italic tracking-tight truncate">{client.name}</h3>
                        <span className="text-[8px] md:text-[10px] px-2 py-0.5 md:py-1 rounded-full bg-white/10 text-slate-300 font-black uppercase tracking-widest mt-1 inline-block">
                          {client.property_type}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1.5 md:gap-2 shrink-0">
                      <button onClick={() => handleEdit(client)} className="p-2 bg-slate-700/60 backdrop-blur-md hover:bg-blue-900 hover:text-white text-slate-300 rounded-xl md:rounded-2xl transition-all shadow-sm">
                        <Edit size={16} className="md:size-[18px]" />
                      </button>
                      <button onClick={() => handleDelete(client.id!)} className="p-2 bg-slate-700/60 backdrop-blur-md hover:bg-slate-600 hover:text-white text-slate-300 rounded-xl md:rounded-2xl transition-all shadow-sm" title={client.archived ? "Reativar Cliente" : "Desativar Cliente"}>
                        <Archive size={16} className="md:size-[18px]" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 font-medium italic text-slate-300 ">
                    <div className="flex items-center gap-3">
                      <div className="client-icon-badge w-7 h-7 rounded-full bg-[#878787] flex items-center justify-center text-white shadow-sm shrink-0">
                        <Phone size={12} className="text-white " />
                      </div>
                      <span className="text-sm md:text-base font-bold truncate">{formatPhone(client.phone)}</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="client-icon-badge w-7 h-7 rounded-full bg-[#878787] flex items-center justify-center text-white shrink-0 shadow-sm">
                        <MapPin size={12} className="text-white " />
                      </div>
                      <span className="line-clamp-2 text-xs md:text-sm font-bold leading-tight">
                        {client.address}{client.address_number ? ', ' + client.address_number : ''}{client.address_complement ? ' - ' + client.address_complement : ''}
                        {client.bairro && <span className="text-slate-300 font-medium"> • {client.bairro}</span>}
                        {client.cidade && <span className="text-slate-300 font-medium"> • {client.cidade}</span>}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 md:mt-5 pt-3 md:pt-4 border-t border-slate-50 flex justify-between items-center gap-1.5 md:gap-2">
                    <div className="flex flex-col truncate mr-1">
                      <span className="text-[8px] font-black uppercase text-slate-300 tracking-tighter">Desde</span>
                      <span className="text-[10px] md:text-xs font-bold text-white ">{new Date(client.created_at).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div className="flex gap-1.5 md:gap-2 shrink-0">
                      <Button 
                        variant="primary" 
                        size="sm" 
                        className="rounded-lg md:rounded-xl px-2.5 py-1.5 font-black uppercase text-[9px] md:text-[10px] italic text-white bg-emerald-600 hover:bg-emerald-500 hover:scale-[1.02] transition-transform shrink-0"
                        onClick={() => navigate(`/orcamentos?new=true&client_id=${client.id}`)}
                      >
                        🧾 Gerar Novo Orçamento
                      </Button>
                      <Button 
                        variant="primary" 
                        size="sm" 
                        className="rounded-lg md:rounded-xl px-2.5 py-1.5 font-black uppercase text-[9px] md:text-[10px] italic shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 text-white bg-blue-900 shrink-0 select-none"
                        onClick={() => setHistoryClient(client)}
                      >
                        Histórico
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          
          {filteredClients.length === 0 && !loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full py-32 flex flex-col items-center justify-center text-slate-300 gap-6 bg-slate-700/60 backdrop-blur-md rounded-[3rem] border-4 border-dashed border-white/20 ">
              <Users size={80} className="opacity-10" />
              <div className="text-center">
                <p className="text-2xl font-black italic text-white ">Nenhum cliente encontrado</p>
                <p className="text-slate-300 font-medium">Tente ajustar seus termos de busca.</p>
              </div>
              <Button onClick={() => setClientesSearch('')} variant="outline" className="rounded-2xl px-8 font-black uppercase italic">Limpar Filtros</Button>
            </motion.div>
          )}
        </motion.div>

        {filteredClients.length > 12 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center mt-10"
          >
            <Button
              onClick={() => setShowAll(!showAll)}
              variant={showAll ? "outline" : "primary"}
              className={cn(
                "py-5 px-12 text-sm md:text-base font-black uppercase tracking-widest italic rounded-xl md:rounded-2xl transition-all active:scale-95 flex items-center gap-2 shadow-lg hover:shadow-xl hover:scale-[1.02]",
                showAll ? "bg-white/10 text-slate-200 border-white/20 hover:bg-white/10" : ""
              )}
            >
              {showAll ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              {showAll ? 'Mostrar apenas os 12 últimos cadastrados' : `Carregar Todos os Clientes (${filteredClients.length})`}
            </Button>
          </motion.div>
        )}
      </div>
  ) : (
    <motion.div variants={item} className="w-full flex-grow flex flex-col min-h-0">
      <ClientAdvancedTable 
        clients={clients} 
        services={services} 
        onViewHistory={(client) => setHistoryClient(client)}
        onEditClient={handleEdit}
      />
    </motion.div>
  )}

  <ClientHistoryModal 
    isOpen={!!historyClient}
    onClose={() => setHistoryClient(null)}
    client={historyClient}
    services={services}
    onViewCancelledService={(service) => setViewingCancelledService(service)}
    onNavigateToAgenda={(id) => {
      setHistoryClient(null);
      navigate(`/agenda?service=${id}`);
    }}
  />

  <Modal isOpen={viewingCancelledService !== null} onClose={() => setViewingCancelledService(null)} title="Detalhes do Serviço Cancelado" size="lg">
  {viewingCancelledService && (
  <div className="p-4 space-y-4">
  <div className="bg-amber-900/20 backdrop-blur-md border-2 border-amber-150 rounded-2xl p-4 text-xs font-bold text-amber-900 ">
  ⚠️ OBSERVAÇÃO: Este item foi cancelado. Você está visualizando os dados dele. Se salvar alterações, um NOVO serviço/orçamento será gerado mantendo o histórico original intacto.
  </div>
  <NovoOrcamento
  onSuccess={() => {
  setViewingCancelledService(null);
  setHistoryClient(null);
  refresh();
  }}
  onCancel={() => setViewingCancelledService(null)}
  initialService={viewingCancelledService}
  duplicateAsNew={true}
  onlyOrcamento={true}
  />
  </div>
  )}
  </Modal>

  <Modal 
  isOpen={isModalOpen} 
  onClose={handleCloseModal} 
  title={editingClient ? 'Editar Cliente' : 'Novo Cliente'}
  size="lg"
  >
  <form onSubmit={handleSubmit(onSubmit as any, onInvalid)} className="space-y-8 p-4">
  {formError && (
   <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-red-900/20 backdrop-blur-md text-red-600 rounded-2xl border-2 border-red-100 flex items-center gap-3 shadow-sm">
     <AlertCircle size={20} className="flex-shrink-0" />
     <span className="text-sm font-bold uppercase tracking-widest italic">{formError}</span>
   </motion.div>
  )}

  {!editingClient && (
    <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-800/20 p-2.5 px-4 rounded-xl border border-white/20">
      <label className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic flex items-center gap-2">
        <UserPlus size={12} className="text-pink-500" /> Importar de Lead
      </label>
      <select 
        onChange={(e) => {
          const id = e.target.value;
          if (id) {
            const leadIdNum = parseInt(id);
            setSelectedImportedLeadId(leadIdNum);
            const lead = leads.find(l => l.id === leadIdNum);
            if (lead) {
              setValue('name', lead.name || '');
              setValue('phone', lead.phone || '');
              if (lead.cpf_cnpj) setValue('cpf_cnpj', lead.cpf_cnpj);
              if (lead.email) setValue('email', lead.email);
              if (lead.cep) setValue('cep', lead.cep);
              if (lead.bairro) setValue('bairro', lead.bairro);
              if (lead.cidade) setValue('cidade', lead.cidade);
              if (lead.address) setValue('address', lead.address);
            if (lead.address_number) setValue('address_number', lead.address_number);
            if (lead.address_complement) setValue('address_complement', lead.address_complement);
              if (lead.property_type) setValue('property_type', lead.property_type as any);
              if (lead.access_notes) setValue('access_notes', lead.access_notes);
              if (lead.preferences) setValue('preferences', lead.preferences);
              if (lead.payment_pref) setValue('payment_pref', lead.payment_pref as any);
              if (lead.trust_limit) setValue('trust_limit', lead.trust_limit);
            }
          } else {
            setSelectedImportedLeadId(null);
          }
        }}
        className="w-full sm:w-64 rounded-lg border border-white/20 bg-slate-800/80 backdrop-blur-md px-3 py-1.5 text-xs font-medium italic focus:border-pink-500 focus:ring-1 focus:ring-pink-500/30 focus:outline-none transition-all shadow-sm text-slate-300 cursor-pointer"
      >
        <option value="">-- Opcional: Selecione --</option>
        {leads.filter(l => l.status !== 'perdido' && !clients.some(c => c.imported_lead_id === l.id)).map(lead => (
          <option key={lead.id} value={lead.id?.toString()}>
            {lead.name} {lead.phone ? `(${lead.phone})` : ''}
          </option>
        ))}
      </select>
    </div>
  )}

  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
  <div className="space-y-2">
  <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Nome Completo *</label>
  <Input {...register('name')} error={errors.name?.message} className="py-6 rounded-2xl font-bold italic" placeholder="Ex: João Silva" />
  </div>
  <div className="space-y-2">
  <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">WhatsApp / Telefone *</label>
  <Input 
  {...register('phone', {
  onChange: (e) => {
  const formatted = formatPhone(e.target.value);
  e.target.value = formatted;
  }
  })} 
  maxLength={15}
  error={errors.phone?.message} 
  className="py-6 rounded-2xl font-bold italic" 
  placeholder="(00) 00000-0000" 
  />
  </div>
  <div className="space-y-2">
  <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">CPF / CNPJ</label>
  <Input 
  {...register('cpf_cnpj', {
  onChange: (e) => {
 const formatted = formatCpfCnpj(e.target.value);
 e.target.value = formatted;
 }
 })}
  maxLength={18}
  error={errors.cpf_cnpj?.message} 
  className="py-6 rounded-2xl font-bold italic" 
  placeholder="000.000.000-00" 
  />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">E-mail</label>
 <Input {...register('email')} error={errors.email?.message} className="py-6 rounded-2xl font-bold italic" placeholder="cliente@email.com" />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">CEP</label>
 <Input 
 {...register('cep', {
 onChange: (e) => {
 const formatted = formatCEP(e.target.value);
 e.target.value = formatted;
 }
 })} 
 maxLength={9}
 error={errors.cep?.message} 
 className="py-6 rounded-2xl font-bold italic" 
 placeholder="00000-000" 
 />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Bairro</label>
 <Input {...register('bairro')} error={errors.bairro?.message} className="py-6 rounded-2xl font-bold italic" placeholder="Ex: Centro" />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Cidade</label>
 <Input {...register('cidade')} error={errors.cidade?.message} className="py-6 rounded-2xl font-bold italic" placeholder="Ex: São Paulo" />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Tipo de Imóvel</label>
 <select 
 {...register('property_type')} 
 className="w-full rounded-2xl border border-white/20 bg-slate-800/80 backdrop-blur-md px-5 py-4 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm"
 >
 <option value="Residencial">Residencial</option>
 <option value="Apartamento">Apartamento</option>
 <option value="Comercial">Comercial</option>
 </select>
 </div>
 <div className="md:col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
 <div className="flex-[2] w-full space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Rua / Logradouro</label>
 <Input {...register('address')} error={errors.address?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Ex: Av Paulista" />
 </div>
 <div className="flex-1 w-full space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Número</label>
 <Input id="address_number_input" {...register('address_number')} error={errors.address_number?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Nº" />
 </div>
 <div className="flex-1 w-full space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Complemento</label>
 <Input {...register('address_complement')} error={errors.address_complement?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Ex: Apto 10" />
 </div>
 <div className="w-full sm:w-auto space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic invisible hidden sm:block">&nbsp;</label>
 <a
 href={mapsUrl}
 target="_blank"
 rel="noopener noreferrer"
 onClick={(e) => {
 if (queryParts.length === 0) {
 e.preventDefault();
 }
 }}
 className={cn(
 "flex items-center justify-center gap-2 px-5 h-[48px] rounded-2xl font-black uppercase text-[11px] tracking-wider italic transition-all duration-200 border shrink-0 sm:mt-1.5 w-full sm:w-auto",
 queryParts.length > 0
 ? "bg-blue-900/30 backdrop-blur-md text-blue-600 border-blue-100 hover:bg-blue-100 hover:scale-[1.02] cursor-pointer"
 : "bg-slate-700/60 backdrop-blur-md text-slate-300 border-white/20 cursor-not-allowed"
 )}
 title={queryParts.length > 0 ? "Buscar no Google Maps" : "Digite um endereço para buscar no Google Maps"}
 >
 <MapPin size={16} />
 <span>Google Maps</span>
 </a>
 </div>
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Observações de Acesso</label>
 <TextArea {...register('access_notes')} placeholder="Ex: Próximo à padaria, interfone 202..." className="rounded-2xl font-medium italic min-h-[100px]" />
 </div>
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Preferências / Restrições</label>
 <TextArea {...register('preferences')} placeholder="Ex: Tem pets, prefere horário da manhã..." className="rounded-2xl font-medium italic min-h-[100px]" />
 </div>
 
 <div className="space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Forma de Pagamento Preferida</label>
 <select 
 {...register('payment_pref')} 
 className="w-full rounded-2xl border border-white/20 bg-slate-800/80 backdrop-blur-md px-5 py-4 text-sm font-bold italic focus:border-blue-900 focus:outline-none transition-all shadow-sm"
 >
 <option value="PIX">PIX</option>
 <option value="Cartão">Cartão</option>
 <option value="Dinheiro">Dinheiro</option>
 <option value="Boleto">Boleto</option>
 <option value="Link de Pagamento">Link de Pagamento</option>
 <option value="Ainda não definido">Ainda não definido</option>
 </select>
 </div>

 <div className="space-y-2 relative">
 <div className="flex items-center gap-2 ml-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 italic">Limite de Confiança</label>
 <div className="relative">
 <button 
 type="button"
 onMouseEnter={() => setShowTrustLimitHelp(true)}
 onMouseLeave={() => setShowTrustLimitHelp(false)}
              className="text-slate-300 hover:text-blue-900 transition-colors shadow-sm rounded-full p-1"
            >
              <HelpCircle size={14} />
            </button>
 {showTrustLimitHelp && (
 <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-slate-900 text-white text-[10px] p-2 rounded-lg z-50 font-medium shadow-lg leading-tight text-center pointer-events-none">
 Valor máximo permitido para serviços fiados ou pendentes.
 </div>
 )}
 </div>
 </div>
 
 <div className="w-full">
    <div className={cn(
      "flex items-center gap-4 bg-slate-700/60 backdrop-blur-md p-2 rounded-2xl border transition-all",
      errors.trust_limit ? "border-red-500 bg-red-50/50" : "border-white/20"
    )}>
      <span className={cn(
        "font-black text-xl italic ml-4",
        errors.trust_limit ? "text-red-500" : "text-blue-900"
      )}>R$</span>
      <Controller
        control={control}
        name="trust_limit"
        render={({ field: { onChange, value } }) => {
          const currentVal = typeof value === 'number' ? value : 0;
          const displayValue = currentVal.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          });

          return (
            <input 
              type="text"
              placeholder="0,00"
              value={displayValue}
              onChange={(e) => {
                const raw = e.target.value;
                const digits = raw.replace(/\D/g, '');
                const numericVal = digits === '' ? 0 : parseFloat(digits) / 100;
                onChange(numericVal);
              }}
              className="border-none bg-transparent shadow-none py-4 text-xl font-black italic focus:ring-0 w-full outline-none"
            />
          );
        }}
      />
    </div>
    {errors.trust_limit?.message && (
      <p className="text-xs text-red-500 mt-1.5 ml-2 font-bold">{errors.trust_limit.message}</p>
    )}
  </div>
 </div>
 </div>

 <div className="flex justify-end gap-4 border-t border-white/20 pt-8 mt-4">
 <Button type="button" variant="ghost" onClick={handleCloseModal} className="px-8 py-6 rounded-2xl font-black uppercase italic">Cancelar</Button>
 <Button type="submit" className="px-12 py-6 rounded-2xl font-black uppercase italic bg-blue-900 text-white shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
 {editingClient ? 'Salvar Alterações' : 'Cadastrar Cliente'}
 </Button>
 </div>
 </form>
 </Modal>

 </motion.div>
 );
}
