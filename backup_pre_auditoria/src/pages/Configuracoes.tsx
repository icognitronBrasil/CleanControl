import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useSettings } from '../contexts/SettingsContext';
import { Button } from '../components/ui/Button';
import { Input, CurrencyInput, NumericInput } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { 
 Building2, Palmtree, MapPin, BadgeDollarSign, 
 Palette, Database, ShieldCheck, AlertTriangle,
 Smartphone, Bell, Download, Upload, Trash2, X,
 MessageSquare, Plus, Save, RotateCcw, Sparkles, Check, Settings, Package
} from 'lucide-react';
import { db } from '../lib/db';
import { shareOrSaveFile } from '../utils/fileUtils';
import { cn } from '../lib/utils';
import { WhatsAppTemplate } from '../types';
import { formatWhatsAppMessageRaw } from '../utils/whatsapp';
import { simulateMonthData } from '../utils/simulateMonth';



const formatCEP = (value: string) => {
 if (!value) return '';
 const cleanValue = value.replace(/\D/g, '');
 if (cleanValue.length === 0) return '';
 if (cleanValue.length <= 5) {
 return cleanValue;
 }
 return `${cleanValue.slice(0, 5)}-${cleanValue.slice(5, 8)}`;
};

export default function Configuracoes() {
 const { settings, updateSettings } = useSettings();
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetValue, setResetValue] = useState('');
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
  
  // Tab control
  const [activeTab, setActiveTab] = useState<'geral' | 'whatsapp' | 'tapetes'>('geral');
 
 // Rug pricing states
 const [newRugName, setNewRugName] = useState('');
 const [newRugPrice, setNewRugPrice] = useState('');
 const [editingRugId, setEditingRugId] = useState<string | null>(null);
 
 // WhatsApp Template editor states
 const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
 const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
 const [templateName, setTemplateName] = useState('');
 const [templateContent, setTemplateContent] = useState('');
 const [isNewTemplate, setIsNewTemplate] = useState(false);
 const [toastMessage, setToastMessage] = useState('');

 const loadTemplates = async () => {
 try {
 const list = await db.templates.toArray();
 setTemplates(list);
 if (list.length > 0) {
 if (!selectedTemplate) {
 setSelectedTemplate(list[0]);
 setTemplateName(list[0].name);
 setTemplateContent(list[0].content);
 setIsNewTemplate(false);
 } else {
 // preserve selected id if it still exists
 const currentlySelected = list.find(t => t.id === selectedTemplate.id);
 if (currentlySelected) {
 setSelectedTemplate(currentlySelected);
 setTemplateName(currentlySelected.name);
 setTemplateContent(currentlySelected.content);
 } else {
 setSelectedTemplate(list[0]);
 setTemplateName(list[0].name);
 setTemplateContent(list[0].content);
 setIsNewTemplate(false);
 }
 }
 } else {
 setSelectedTemplate(null);
 setTemplateName('');
 setTemplateContent('');
 setIsNewTemplate(false);
 }
 } catch (e) {
 console.error('Error loading templates:', e);
 }
 };

 useEffect(() => {
 if (activeTab === 'whatsapp') {
 loadTemplates();
 }
 }, [activeTab]);

 const handleSelectTemplate = (template: WhatsAppTemplate) => {
 setSelectedTemplate(template);
 setTemplateName(template.name);
 setTemplateContent(template.content);
 setIsNewTemplate(false);
 };

 const handleNewTemplate = () => {
 setSelectedTemplate(null);
 setTemplateName('Novo Modelo');
 setTemplateContent('Olá, {nome_cliente}! Gostamos de agradecer o serviço de {itens_servico}. Atenciosamente, {nome_empresa}.');
 setIsNewTemplate(true);
 };

 const handleSaveTemplate = async () => {
    if (!templateName.trim() || !templateContent.trim()) {
      toast.error('Por favor, defina um nome e conteúdo para o template.');
      return;
 }

 const regex = /\{([a-zA-Z0-9_]+)\}/g;
 const matches: string[] = [];
 let match;
 while ((match = regex.exec(templateContent)) !== null) {
 if (!matches.includes(match[1])) {
 matches.push(match[1]);
 }
 }

 try {
 if (isNewTemplate) {
 const newId = await db.templates.add({
 name: templateName,
 content: templateContent,
 variables: matches
 });
 const created: WhatsAppTemplate = {
 id: Number(newId),
 name: templateName,
 content: templateContent,
 variables: matches
 };
 setSelectedTemplate(created);
 setIsNewTemplate(false);
 } else if (selectedTemplate?.id) {
 await db.templates.update(selectedTemplate.id, {
 name: templateName,
 content: templateContent,
 variables: matches
 });
 setSelectedTemplate({
 ...selectedTemplate,
 name: templateName,
 content: templateContent,
 variables: matches
 });
 }
 
 setToastMessage('Template salvo com sucesso!');
 setTimeout(() => setToastMessage(''), 3000);
 await loadTemplates();
    } catch (e) {
      console.error(e);
      toast.error('Erro ao salvar template.');
    }
 };

 const handleDeleteTemplate = async () => {
 if (isNewTemplate) {
 setIsNewTemplate(false);
 if (templates.length > 0) {
 handleSelectTemplate(templates[0]);
 }
 return;
 }

 if (!selectedTemplate?.id) return;
 if (!confirm(`Deseja mesmo excluir o template "${selectedTemplate.name}"?`)) return;

 try {
 await db.templates.delete(selectedTemplate.id);
 setSelectedTemplate(null);
 setToastMessage('Template excluído!');
 setTimeout(() => setToastMessage(''), 3000);
 await loadTemplates();
    } catch (e) {
      console.error(e);
      toast.error('Erro ao excluir template.');
    }
 };

 const handleRestoreDefaults = async () => {
 if (!confirm('Esta ação substituirá os templates atuais do WhatsApp pelos de fábrica. Continuar?')) return;
 try {
 await db.templates.clear();
 await db.templates.bulkAdd([
 {
 name: 'Confirmação de Agendamento',
 content: 'Olá, {nome_cliente}! Tudo bem? Gostaríamos de confirmar seu agendamento para o dia {data_servico} às {hora_servico}. O técnico responsável pelo serviço será {tecnico_responsavel}. Nos vemos em breve!',
 variables: ['nome_cliente', 'data_servico', 'hora_servico', 'tecnico_responsavel']
 },
 {
 name: 'Envio de Orçamento',
 content: 'Olá, {nome_cliente}! Segue o orçamento para o serviço de {itens_servico}. Valor total: {valor_total}. Ficamos no aguardo de sua confirmação para prosseguirmos com o agendamento! Atenciosamente, {nome_empresa}.',
 variables: ['nome_cliente', 'itens_servico', 'valor_total', 'nome_empresa']
 },
 {
 name: 'Agradecimento & Avaliação',
 content: 'Olá, {nome_cliente}! Gostou do nosso serviço de {itens_servico}? Agradecemos a confiança na {nome_empresa}! Se puder, avalie nosso atendimento. Sua opinião é muito importante para nós!',
 variables: ['nome_cliente', 'itens_servico', 'nome_empresa']
 },
 {
 name: 'Lembrete de Serviço',
 content: 'Olá, {nome_cliente}! Passando para lembrar que seu serviço está agendado para amanhã, {data_servico}, às {hora_servico}. Caso precise reagendar, por favor nos avise com antecedência. Obrigado!',
 variables: ['nome_cliente', 'data_servico', 'hora_servico']
 }
 ]);
 setSelectedTemplate(null);
 setToastMessage('Templates de fábrica restaurados!');
 setTimeout(() => setToastMessage(''), 3000);
 await loadTemplates();
    } catch (e) {
      console.error(e);
      toast.error('Erro ao restaurar padrões.');
    }
 };

 const insertTagAtCursor = (tag: string) => {
 const textarea = document.getElementById('template-content-textarea') as HTMLTextAreaElement;
 if (!textarea) return;

 const start = textarea.selectionStart;
 const end = textarea.selectionEnd;
 const text = textarea.value;
 const before = text.substring(0, start);
 const after = text.substring(end, text.length);

 const newContent = before + tag + after;
 setTemplateContent(newContent);
 
 // Set focus back and move cursor
 setTimeout(() => {
 textarea.focus();
 textarea.selectionStart = textarea.selectionEnd = start + tag.length;
 }, 0);
 };

 const AVAILABLE_TAGS = [
 { tag: '{nome_cliente}', label: 'Cliente', desc: 'Nome do cliente' },
 { tag: '{data_servico}', label: 'Data', desc: 'Data agendada' },
 { tag: '{hora_servico}', label: 'Horário', desc: 'Hora agendada' },
 { tag: '{tecnico_responsavel}', label: 'Técnico', desc: 'Técnico designado' },
 { tag: '{itens_servico}', label: 'Serviços', desc: 'Lista de serviços' },
 { tag: '{valor_total}', label: 'Valor', desc: 'Valor total do serviço' },
 { tag: '{nome_empresa}', label: 'Empresa', desc: 'Nome da empresa' },
 { tag: '{endereco_cliente}', label: 'Endereço', desc: 'Rua e CEP' }
 ];

 const dummyClientForPreview = {
 name: 'Ana Silva',
 phone: '(11) 98888-7777',
 address: 'Rua das Palmeiras, 456, Bairro Centro',
 cep: '04523-010',
 property_type: 'Residencial',
 access_notes: '',
 preferences: '',
 payment_pref: '',
 trust_limit: 0,
 tags: [],
 created_at: new Date(),
 archived: false
 };

 const dummyServiceForPreview = {
 client_id: 1,
 type: 'limpeza' as const,
 items: [{ id: '1', description: 'Lavagem de Sofá 3 Lugares', type: 'estofado', dirt_level: 'medio' as const, price: 250 }],
 total_price: 250,
 discount: 0,
 extra_fees: [],
 status: 'agendado' as const,
 scheduled_at: new Date(),
 technician_notes: '',
 internal_notes: '',
 created_at: new Date()
 };

 const previewText = formatWhatsAppMessageRaw(dummyClientForPreview, dummyServiceForPreview, templateContent, {
 technicianName: 'João Técnico',
 companyName: settings.companyName
 });

 const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (file) {
 const reader = new FileReader();
 reader.onloadend = () => {
 updateSettings({ logoUrl: reader.result as string });
 };
 reader.readAsDataURL(file);
 }
 };

 const handleExportBackup = async () => {
 try {
 const data: Record<string, any[]> = {};
 for (const table of db.tables) {
 data[table.name] = await table.toArray();
 }
 
 const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
 await shareOrSaveFile(
 blob, 
 `backup-cleancontrol-${new Date().toISOString().split('T')[0]}.json`,
 "Backup CleanControl"
 );
    } catch (error) {
      console.error('Erro ao exportar backup:', error);
      toast.error('Erro ao gerar arquivo de backup.');
    }
 };

 const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (!file) return;

 if (!confirm('ATENÇÃO: Esta ação substituirá TODOS os dados atuais pelos dados do backup. Recomendamos baixar um backup dos dados atuais antes. Continuar?')) {
 e.target.value = '';
 return;
 }

 const reader = new FileReader();
 reader.onload = async (event) => {
 try {
 const rawData = JSON.parse(event.target?.result as string);
 
 // Helper to restore dates recursive
 const restoreDates = (obj: any): any => {
 if (obj === null || typeof obj !== 'object') return obj;
 if (Array.isArray(obj)) return obj.map(restoreDates);
 
 const newObj: any = {};
 for (const [key, value] of Object.entries(obj)) {
 // Check if string is an ISO date
 if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
 const date = new Date(value);
 newObj[key] = isNaN(date.getTime()) ? value : date;
 } else if (typeof value === 'object') {
 newObj[key] = restoreDates(value);
 } else {
 newObj[key] = value;
 }
 }
 return newObj;
 };

 const data = restoreDates(rawData);
 
 await db.transaction('rw', db.tables, async () => {
 for (const table of db.tables) {
 if (data[table.name]) {
 await table.clear();
 await table.bulkAdd(data[table.name]);
 }
 }
 });

      toast.success('Backup restaurado com sucesso! O sistema será reiniciado.');
      setTimeout(() => window.location.reload(), 2000);
    } catch (error) {
      console.error('Erro ao importar backup:', error);
      toast.error('Erro ao processar arquivo de backup. Verifique se o arquivo é um backup válido do CleanControl.');
    } finally {
 e.target.value = '';
 }
 };
 reader.readAsText(file);
 };

 const handleReset = async () => {
 setIsResetModalOpen(true);
 };

 const confirmReset = async () => {
 if (resetValue.toLowerCase() === 'sim') {
 await db.delete();
 window.location.reload();
 }
 };

 const handleSimulateData = async () => {
    if (!confirm('Isso irá gerar dados fictícios para um mês inteiro (clientes, serviços, etc). Todos os orçamentos e agendamentos gerados terão no mínimo 3 itens. Deseja continuar?')) return;
    try {
      await simulateMonthData();
      toast.success('Mês simulado com sucesso! Atualizando página...');
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao simular mês');
    }
  };

 return (
 <div className="p-4 lg:p-8 space-y-6 max-w-4xl mx-auto">
  <div 
    className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-4 lg:pt-8 pb-0 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-4 -ml-4 lg:-ml-8 -mr-4 lg:-mr-8"
    style={{ top: `${headerHeight}px` }}
  >
   <div className="space-y-3">
   <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
   <div>
   <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-3">
   <Settings className="size-5 md:size-[24px] text-slate-300 filter drop-shadow-[0_2px_4px_rgba(71,85,105,0.15)] animate-spin-slow" /> Configurações
   </h1>
   <p className="text-slate-300 text-xs md:text-sm mt-0.5">Personalize o CleanControl para o seu negócio.</p>
   </div>
   </div>

  {/* Elegant Nav Tabs */}
  <div className="flex border-b border-white/20 ">
  <button
  onClick={() => setActiveTab('geral')}
  className={cn(
  "px-5 py-3 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer",
  activeTab === 'geral'
  ? "border-blue-900 text-blue-900 "
  : "border-transparent text-slate-300 hover:text-slate-300"
  )}
  >
  <Building2 size={16} />
  <span>Configurações Gerais</span>
  </button>
  <button
  onClick={() => setActiveTab('whatsapp')}
  className={cn(
  "px-5 py-3 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer",
  activeTab === 'whatsapp'
  ? "border-blue-900 text-blue-900 "
  : "border-transparent text-slate-300 hover:text-slate-300"
  )}
  >
  <MessageSquare size={16} />
  <span>Templates do WhatsApp</span>
  </button>
  <button
  onClick={() => setActiveTab('tapetes')}
  className={cn(
  "px-5 py-3 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer",
  activeTab === 'tapetes'
  ? "border-pink-500 text-pink-600 "
  : "border-transparent text-slate-300 hover:text-slate-300"
  )}
  >
  <Package size={16} />
  <span>Tapetes & Preços</span>
  </button>
  </div>
  </div>
 </div>

 {activeTab === 'geral' && (
 <div className="space-y-8">

 {/* White-Label Section */}
 <section className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-white/20 shadow-sm overflow-hidden">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <Building2 size={20} className="text-blue-900" />
 <h2 className="font-bold">Empresa & White-Label</h2>
 </div>
 <div className="p-6 space-y-6">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 <Input 
 label="Nome da Empresa" 
 value={settings.companyName} 
 onChange={e => updateSettings({ companyName: e.target.value })}
 />
 <div className="space-y-1.5">
 <label className="text-sm font-medium text-slate-200 ">Logo da Empresa</label>
 <div className="flex items-center gap-4">
 <div className="w-16 h-16 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
 {settings.logoUrl ? (
 <img src={settings.logoUrl} alt="Preview" className="w-full h-full object-contain" />
 ) : (
 <Smartphone size={24} className="text-slate-300" />
 )}
 </div>
 <div className="space-y-2">
 <input type="file" onChange={handleFileChange} className="hidden" id="logo-upload" />
 <label 
 htmlFor="logo-upload" 
 className="inline-flex items-center px-3 py-1.5 bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg text-xs font-medium cursor-pointer hover:bg-slate-700/60 backdrop-blur-md "
 >
 Alterar Logo
 </label>
 {settings.logoUrl && (
 <button 
 onClick={() => updateSettings({ logoUrl: undefined })}
 className="block text-[10px] text-red-500 hover:underline"
 >
 Remover logo
 </button>
 )}
 </div>
 </div>
 </div>
 </div>
 </div>
 </section>

 {/* Business Rules Section */}
 <section className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-white/20 shadow-sm overflow-hidden">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <BadgeDollarSign size={20} className="text-blue-900" />
 <h2 className="font-bold">Regras de Negócio & Taxas</h2>
 </div>
 <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
 <Input 
 label="CEP Base da Empresa" 
 value={settings.baseCep} 
 maxLength={9}
 onChange={e => updateSettings({ baseCep: formatCEP(e.target.value) })}
 />
 <NumericInput 
 label="Raio Grátis (km)" 
 value={settings.freeRadiusKm} 
 onChange={e => updateSettings({ freeRadiusKm: Number(e.target.value) })}
 />
 <CurrencyInput 
 label="Taxa de Deslocamento (R$)" 
 value={settings.travelFee || 0} 
 onChange={val => updateSettings({ travelFee: val })}
 />
 <CurrencyInput 
 label="Taxa de Estacionamento (R$)" 
 value={settings.parkingFee || 0} 
 onChange={val => updateSettings({ parkingFee: val })}
 />
 <NumericInput 
 label="Dias Validade Orçamento" 
 value={settings.budgetExpirationDays ?? 15} 
 onChange={e => updateSettings({ budgetExpirationDays: Number(e.target.value) })}
 />
 <NumericInput 
 label="Cancelamento < X horas" 
 value={settings.cancellationThresholdHours} 
 onChange={e => updateSettings({ cancellationThresholdHours: Number(e.target.value) })}
 />
 <CurrencyInput 
 label="Taxa de Cancelamento (%)" 
 icon={<span className="text-slate-300 font-bold text-[10px] select-none">%</span>}
 value={settings.cancellationFeePercent || 0} 
 onChange={val => updateSettings({ cancellationFeePercent: val })}
 />
 </div>
 </section>

 {/* Appearance & UI Section */}
 <section className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-white/20 shadow-sm overflow-hidden">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <Palette size={20} className="text-blue-900" />
 <h2 className="font-bold">Aparência</h2>
 </div>
 <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
 <div className="space-y-4">
 <label className="text-sm font-medium">Tamanho da Fonte</label>
 <div className="flex gap-2">
 {['small', 'medium', 'large'].map(s => (
 <button
 key={s}
 onClick={() => updateSettings({ fontSize: s as any })}
 className={cn(
 "flex-1 py-2 rounded-lg border text-sm capitalize transition-all",
 settings.fontSize === s 
 ? "bg-blue-900 text-white border-blue-900" 
 : "bg-slate-800/80 backdrop-blur-md border-white/20 "
 )}
 >
 {s === 'small' ? 'Pequena' : s === 'medium' ? 'Média' : 'Grande'}
 </button>
 ))}
 </div>
 </div>
 </div>
 </section>

 {/* Data & Backup Section */}
 <section className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-white/20 shadow-sm overflow-hidden">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <Database size={20} className="text-blue-900" />
 <h2 className="font-bold">Dados & Segurança</h2>
 </div>
 <div className="p-6 space-y-6">
 <div className="flex flex-wrap gap-4">
 <Button 
 variant="outline" 
 onClick={handleExportBackup}
 className="bg-emerald-900/20 backdrop-blur-md text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800 transition-colors"
 >
 <Download size={18} className="mr-2" />
 Exportar Backup (.json)
 </Button>
 <Button 
 variant="outline" 
 onClick={() => document.getElementById('backup-upload')?.click()}
 className="bg-blue-900/30 backdrop-blur-md text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800 transition-colors"
 >
 <Upload size={18} className="mr-2" />
 Restaurar Backup
 <input 
 type="file" 
 id="backup-upload" 
 className="hidden" 
 accept=".json" 
 onChange={handleImportBackup}
 />
 </Button>
 <Button 
 variant="danger" 
 onClick={handleReset}
 className="shadow-sm hover:shadow-md transition-all"
 >
 <Trash2 size={18} className="mr-2" />
 Resetar App (Limpar Tudo)
 </Button>
 <Button 
 variant="outline" 
 onClick={handleSimulateData}
 className="bg-purple-900/30 backdrop-blur-md text-purple-700 border-purple-200 hover:bg-purple-100 hover:text-purple-800 transition-colors"
 >
 <Sparkles size={18} className="mr-2" />
 Simular 1 Mês
 </Button>
 </div>
 
 <div className="p-4 bg-blue-900/30 backdrop-blur-md rounded-xl flex items-start gap-3">
 <ShieldCheck size={20} className="text-blue-900 mt-1 shrink-0" />
 <div className="text-xs text-blue-900 ">
 <p className="font-bold mb-1">Nota sobre privacidade:</p>
 <p>Seus dados são armazenados localmente no seu navegador (IndexedDB). Para garantir que nada seja perdido, recomendamos realizar backups semanais clicando no botão acima.</p>
 </div>
 </div>
 </div>
 </section>
 </div>
 )}

 {activeTab === 'whatsapp' && (
 <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-fade-in">
 {/* Left Column: Sidebar with lists */}
 <div className="md:col-span-1 space-y-4">
 <div className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-white/20 shadow-xs overflow-hidden">
 <div className="p-4 border-b border-white/20 bg-slate-50/50 flex items-center justify-between">
 <span className="font-bold text-xs text-white uppercase tracking-wider">Seus Modelos</span>
 <button
 onClick={handleNewTemplate}
 title="Criar novo template"
 className="p-1 px-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
 >
 <Plus size={12} />
 <span>Novo</span>
 </button>
 </div>
 <div className="p-2 divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
 {templates.length === 0 ? (
 <div className="p-6 text-center text-xs text-slate-300">
 Nenhum template cadastrado.
 </div>
 ) : (
 templates.map(t => (
 <button
 key={t.id}
 onClick={() => handleSelectTemplate(t)}
 className={cn(
 "w-full text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border border-transparent",
 selectedTemplate?.id === t.id && !isNewTemplate
 ? "bg-blue-900/30 backdrop-blur-md border-blue-100 "
 : "hover:bg-slate-700/60 backdrop-blur-md"
 )}
 >
 <span className="font-bold text-xs text-slate-850 uppercase tracking-tight truncate">
 {t.name}
 </span>
 <span className="text-[10px] text-slate-300 line-clamp-1 truncate w-full">
 {t.content}
 </span>
 </button>
 ))
 )}
 </div>
 </div>

 <div className="p-4 bg-slate-700/60 backdrop-blur-md border border-white/20 rounded-xl space-y-3">
 <div className="text-[10px] uppercase font-black tracking-widest text-slate-300">Restaurar de Fábrica</div>
 <p className="text-[11px] text-slate-300 leading-normal">
 Deseja redefinir os templates do WhatsApp para os textos originais de fábrica?
 </p>
 <Button
 variant="outline"
 size="sm"
 onClick={handleRestoreDefaults}
 className="w-full text-xs text-slate-650 border-white/20 hover:bg-white/10 transition font-bold"
 >
 <RotateCcw size={12} className="mr-1.5" />
 Carregar Originais
 </Button>
 </div>
 </div>

 {/* Right Column: Visual templates Editor */}
 <div className="md:col-span-2 space-y-6">
 <div className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-slate-150 shadow-sm overflow-hidden p-5 sm:p-6 space-y-6">
 <div className="flex items-center justify-between border-b border-white/20 pb-4">
 <div className="flex items-center gap-2.5">
 <span className="p-2 bg-blue-900/30 backdrop-blur-md text-blue-900 rounded-xl">
 <MessageSquare size={18} />
 </span>
 <div>
 <h3 className="font-bold text-white ">
 {isNewTemplate ? 'Novo Modelo' : 'Editar Modelo'}
 </h3>
 <p className="text-xs text-slate-300 ">
 Personalize textos e use tags inteligentes.
 </p>
 </div>
 </div>
 {toastMessage && (
 <span className="text-xs font-bold text-emerald-600 bg-emerald-900/20 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1">
 <Check size={12} /> {toastMessage}
 </span>
 )}
 </div>

 {/* Name field */}
 <div className="space-y-1.5">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300 block">Nome do Modelo</label>
 <input
 type="text"
 value={templateName}
 onChange={(e) => setTemplateName(e.target.value)}
 placeholder="Ex: Confirmação de Visita"
 className="w-full px-4 py-2.5 bg-slate-800/80 backdrop-blur-md border-2 border-white/20 focus:border-blue-900 text-white rounded-xl outline-none font-medium text-xs sm:text-sm transition-all"
 />
 </div>

 {/* Tags panel */}
 <div className="space-y-2 border-t border-slate-50 pt-4">
 <div className="flex justify-between items-center">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300 block">
 Tags Inteligentes (Clique para Inserir)
 </label>
 <span className="text-[9px] text-slate-300 font-medium font-mono">Cursor</span>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 {AVAILABLE_TAGS.map((tagItem) => (
 <button
 key={tagItem.tag}
 type="button"
 onClick={() => insertTagAtCursor(tagItem.tag)}
 title={tagItem.desc}
 className="text-left p-2 bg-slate-700/60 backdrop-blur-md border border-slate-150 hover:bg-white/10 text-slate-200 rounded-lg cursor-pointer transition-colors"
 >
 <span className="block font-mono text-blue-900 font-bold text-[10px] tracking-tighter">
 {tagItem.tag}
 </span>
 <span className="block text-[8px] text-slate-300 truncate mt-0.5">
 {tagItem.label}
 </span>
 </button>
 ))}
 </div>
 </div>

 {/* Textarea for editor */}
 <div className="space-y-1.5 border-t border-slate-50 pt-4">
 <div className="flex justify-between items-center">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300 block">Texto da Mensagem</label>
 <span className="text-[9px] text-slate-300 font-mono">{templateContent.length} caracteres</span>
 </div>
 <textarea
 id="template-content-textarea"
 value={templateContent}
 onChange={(e) => setTemplateContent(e.target.value)}
 rows={4}
 placeholder="Escreva a estrutura da mensagem aqui..."
 className="w-full px-4 py-3 bg-slate-800/80 backdrop-blur-md border-2 border-white/20 focus:border-blue-900 text-slate-850 rounded-xl outline-none text-xs sm:text-sm font-sans leading-relaxed"
 />
 </div>

 {/* Dynamic Live Chat bubble section */}
 <div className="space-y-2 border-t border-slate-50 pt-4">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300 block flex items-center gap-1">
 <Sparkles size={11} className="text-amber-500" /> Live Preview (Visualização de Teste)
 </label>
 <div className="bg-[#efeae2] p-4 rounded-xl border border-white/20 relative overflow-hidden flex flex-col justify-start min-h-[90px] max-h-[150px] overflow-y-auto w-full">
 <div className="bg-[#e2f9cb] self-end rounded-l-xl rounded-br-xl p-3 max-w-[85%] text-slate-855 relative shadow-xs border border-[#d2edd0] z-10">
 <p className="whitespace-pre-wrap break-words leading-relaxed text-[11px] font-normal">
 {previewText || 'Sem conteúdo de mensagem...'}
 </p>
 <div className="flex items-center justify-end gap-1 mt-1 text-[8px] text-slate-300 select-none">
 <span>14:30</span>
 <span className="text-emerald-500">✓✓</span>
 </div>
 </div>
 </div>
 </div>

 {/* Footer action buttons */}
 <div className="flex items-center justify-end gap-3 border-t border-slate-50 pt-4 font-sans">
 {(!isNewTemplate && selectedTemplate) && (
 <button
 onClick={handleDeleteTemplate}
 className="mr-auto font-bold text-xs h-10 px-4 active:scale-95 transition-all text-slate-300 hover:text-red-500 rounded-xl hover:bg-slate-700/60 backdrop-blur-md cursor-pointer"
 >
 Excluir
 </button>
 )}
 {isNewTemplate && (
 <Button
 variant="outline"
 size="sm"
 onClick={() => {
 setIsNewTemplate(false);
 if (templates.length > 0) handleSelectTemplate(templates[0]);
 }}
 className="font-bold text-xs h-10 border-2 active:scale-95 text-slate-300 bg-slate-800/80 backdrop-blur-md"
 >
 Cancelar
 </Button>
 )}
 <Button
 variant="primary"
 size="sm"
 onClick={handleSaveTemplate}
 className="font-black text-xs uppercase tracking-wider flex items-center gap-1.5 h-10 px-5 bg-blue-900 hover:bg-blue-800 text-white"
 >
 <Save size={14} />
 <span>Salvar Modelo</span>
 </Button>
 </div>
 </div>
 </div>
 </div>
 )}

 {activeTab === 'tapetes' && (
 <div className="space-y-8 animate-fade-in">
 <section className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-white/20 shadow-sm overflow-hidden">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <Package size={20} className="text-pink-600" />
 <h2 className="font-bold text-white">Preços de Tapetes por Metro Quadrado (m²)</h2>
 </div>
 <div className="p-6 space-y-6">
 <p className="text-xs text-slate-300">Cadastre os tipos de tecido que você trabalha e o preço base cobrado por metro quadrado. Esses valores serão usados para calcular os orçamentos de tapetes automaticamente.</p>
 
 <div className="flex gap-3 items-end bg-slate-700/60 backdrop-blur-md p-4 rounded-xl border border-white/20">
 <div className="flex-1 space-y-1">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Nome do Tecido</label>
 <input 
 type="text"
 value={newRugName}
 onChange={e => setNewRugName(e.target.value)}
 placeholder="Ex: Pelo Curto, Persa..."
 className="w-full px-3 py-2 bg-slate-800/80 backdrop-blur-md border border-slate-300 focus:border-pink-500 rounded-lg outline-none text-sm font-bold"
 />
 </div>
 <div className="w-32 space-y-1">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Valor / m²</label>
 <CurrencyInput 
 className="font-black text-white h-[38px] text-sm"
 value={parseFloat(newRugPrice.replace(/\./g, '').replace(',', '.')) || 0}
 onChange={val => {
 setNewRugPrice(val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
 }}
 />
 </div>
 <Button 
 onClick={() => {
 if(!newRugName.trim() || !newRugPrice) return toast.error('Preencha os campos!');
 const price = parseFloat(newRugPrice.replace(/\./g, '').replace(',', '.'));
 
 if (editingRugId) {
 const updated = (settings.rugPricing || []).map(r => 
 r.id === editingRugId ? { ...r, name: newRugName, pricePerSqm: price } : r
 );
 updateSettings({ rugPricing: updated });
 toast.success('Tecido atualizado!');
 setEditingRugId(null);
 } else {
 const updated = [...(settings.rugPricing || []), { id: Date.now().toString(), name: newRugName, pricePerSqm: price }];
 updateSettings({ rugPricing: updated });
 toast.success('Tecido adicionado!');
 }
 
 setNewRugName('');
 setNewRugPrice('');
 }}
 className={cn("h-[38px] text-white font-bold", editingRugId ? "bg-blue-600 hover:bg-blue-700" : "bg-pink-600 hover:bg-pink-700")}
 >
 {editingRugId ? 'Salvar Alteração' : 'Adicionar'}
 </Button>
 {editingRugId && (
 <Button
 variant="ghost"
 onClick={() => {
 setEditingRugId(null);
 setNewRugName('');
 setNewRugPrice('');
 }}
 className="h-[38px]"
 >
 Cancelar
 </Button>
 )}
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
 {(settings.rugPricing || []).map(rug => (
 <div key={rug.id} className="flex justify-between items-center p-4 rounded-xl border border-white/20 hover:border-pink-300 transition-colors bg-slate-800/80 backdrop-blur-md">
 <div className="flex flex-col">
 <span className="font-bold text-white">{rug.name}</span>
 <span className="text-xs text-slate-300 mt-1 uppercase tracking-widest">Preço Base M²</span>
 </div>
 <div className="flex items-center gap-2 sm:gap-4">
 <span className="font-black text-lg text-pink-700">R$ {rug.pricePerSqm.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
 <div className="flex gap-1">
 <button 
 onClick={() => {
 setEditingRugId(rug.id);
 setNewRugName(rug.name);
 setNewRugPrice(rug.pricePerSqm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
 // Scroll to top if needed
 window.scrollTo({ top: 0, behavior: 'smooth' });
 }}
 className="p-2 text-slate-300 hover:bg-blue-900/30 backdrop-blur-md hover:text-blue-600 rounded-lg transition-colors"
 title="Editar"
 >
 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
 </button>
 <button 
 onClick={() => {
 const updated = (settings.rugPricing || []).filter(r => r.id !== rug.id);
 updateSettings({ rugPricing: updated });
 }}
 className="p-2 text-slate-300 hover:bg-red-900/20 backdrop-blur-md hover:text-red-600 rounded-lg transition-colors"
 title="Excluir"
 >
 <Trash2 size={16} />
 </button>
 </div>
 </div>
 </div>
 ))}
 {(settings.rugPricing || []).length === 0 && (
 <div className="col-span-2 text-center p-6 text-slate-300 text-sm italic border-2 border-dashed rounded-xl">
 Nenhum tecido cadastrado ainda.
 </div>
 )}
 </div>
 </div>
 </section>
 </div>
 )}

 {/* Reset Confirmation Modal */}
 <Modal 
 isOpen={isResetModalOpen} 
 onClose={() => {
 setIsResetModalOpen(false);
 setResetValue('');
 }}
 title="⚠️ AVISO DE EXCLUSÃO"
 >
 <div className="space-y-6 py-4">
 <div className="flex flex-col items-center text-center space-y-4">
 <div className="p-4 bg-red-100 text-red-600 rounded-full animate-bounce">
 <AlertTriangle size={48} />
 </div>
 <div className="space-y-2">
 <h3 className="text-xl font-black text-red-600">Voçe está prestes a apagar todos os dados!!</h3>
 <p className="text-slate-300 text-sm">Esta ação é irreversível. Clientes, serviços, orçamentos e configurações serão perdidos para sempre.</p>
 </div>
 </div>

 <div className="bg-red-900/20 backdrop-blur-md p-4 rounded-xl border border-red-100 ">
 <label className="block text-sm font-bold text-red-900 mb-2">
 Quer mesmo excluir? Digite "sim" para confirmar:
 </label>
 <input 
 type="text"
 value={resetValue}
 onChange={(e) => setResetValue(e.target.value)}
 placeholder="Digite sim..."
 className="w-full px-4 py-3 rounded-lg border-2 border-red-200 focus:border-red-500 focus:ring-0 outline-none text-center font-bold text-lg uppercase transition-all"
 />
 </div>

 <div className="flex gap-3">
 <Button 
 variant="outline" 
 className="flex-1" 
 onClick={() => {
 setIsResetModalOpen(false);
 setResetValue('');
 }}
 >
 Cancelar
 </Button>
 <Button 
 variant="danger" 
 className="flex-1 font-black"
 disabled={resetValue.toLowerCase() !== 'sim'}
 onClick={confirmReset}
 >
 EXCLUIR TUDO
 </Button>
 </div>
 </div>
 </Modal>
 </div>
 );
}

