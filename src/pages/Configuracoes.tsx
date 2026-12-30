import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useSettings, DEFAULT_ITEM_TYPE_PRICING, DEFAULT_SERVICE_TYPES } from '../contexts/SettingsContext';
import { Button } from '../components/ui/Button';
import { Input, CurrencyInput, NumericInput } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { TabelaPrecosPreviewModal, PriceTableScope } from '../components/configuracoes/TabelaPrecosPreviewModal';
import { 
 Building2, Palmtree, MapPin, BadgeDollarSign, 
 Palette, Database, ShieldCheck, AlertTriangle,
 Smartphone, Bell, Download, Upload, Trash2, X, ChevronDown,
 MessageSquare, Plus, Save, RotateCcw, Sparkles, Check, Settings, Package, User, Wrench, Search
} from 'lucide-react';
import { db } from '../lib/db';
import { shareOrSaveFile } from '../utils/fileUtils';
import { cn } from '../lib/utils';
import { WhatsAppTemplate, WhatsAppTemplateRecipient, ItemTypePricing, ItemPricingMode } from '../types';
import { formatWhatsAppMessageRaw } from '../utils/whatsapp';
import {
  inferTemplateRecipient,
  restoreDefaultWhatsAppTemplates,
  syncAndDeduplicateWhatsAppTemplates,
} from '../utils/whatsappTemplates';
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
 const { settings, updateSettings, isLoading } = useSettings();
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

 // Item type pricing states (Tabela de Preços -> Tipos de Serviço e Itens do Orçamento)
 const [newServiceType, setNewServiceType] = useState('');
 const [showServiceTypeDropdown, setShowServiceTypeDropdown] = useState(false);
 const [highlightedServiceTypeIndex, setHighlightedServiceTypeIndex] = useState(-1);
 const serviceTypeContainerRef = useRef<HTMLDivElement>(null);
 const serviceTypeDropdownRef = useRef<HTMLDivElement>(null);
 const [newTypeName, setNewTypeName] = useState('');
 const [newTypePricingMode, setNewTypePricingMode] = useState<ItemPricingMode>('unitario');
 const [newTypeUnitPrice, setNewTypeUnitPrice] = useState<number>(0);
 const [editingTypeId, setEditingTypeId] = useState<string | null>(null);

 const normalizeText = (val: string) =>
   val
     .normalize('NFD')
     .replace(/[\u0300-\u036f]/g, '')
     .toLowerCase()
     .trim();

 const isTapeteCatalogEntry = (entry: { value?: string; name?: string }) => {
   const normName = normalizeText(entry.name || '');
   const normVal = (entry.value || '').toLowerCase().trim();
   return normVal === 'tapete' || normName === 'tapete' || normName === 'tapetes';
 };

 const rawItemTypePricingList: ItemTypePricing[] =
   Array.isArray(settings.itemTypePricing)
     ? settings.itemTypePricing
     : DEFAULT_ITEM_TYPE_PRICING;

 const itemTypePricingList: ItemTypePricing[] = useMemo(
   () => rawItemTypePricingList.filter(item => !isTapeteCatalogEntry(item)),
   [rawItemTypePricingList]
 );

 const [pricingSortBy, setPricingSortBy] = useState<'serviceType' | 'name' | 'pricingMode' | 'price'>('serviceType');
 const [pricingSortDir, setPricingSortDir] = useState<'asc' | 'desc'>('asc');

 const handlePricingSort = (col: 'serviceType' | 'name' | 'pricingMode' | 'price') => {
   if (pricingSortBy === col) {
     setPricingSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
   } else {
     setPricingSortBy(col);
     setPricingSortDir('asc');
   }
 };

 const [rugSortBy, setRugSortBy] = useState<'name' | 'pricePerM2'>('name');
 const [rugSortDir, setRugSortDir] = useState<'asc' | 'desc'>('asc');
 const [pricingItemToDelete, setPricingItemToDelete] = useState<ItemTypePricing | null>(null);
 const [rugToDelete, setRugToDelete] = useState<{ id: string; name: string } | null>(null);
 const [priceTablePreviewScope, setPriceTablePreviewScope] = useState<PriceTableScope | null>(null);
 const [pricingSearch, setPricingSearch] = useState('');
 const [rugSearch, setRugSearch] = useState('');

 const handleRugSort = (col: 'name' | 'pricePerM2') => {
   if (rugSortBy === col) {
     setRugSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
   } else {
     setRugSortBy(col);
     setRugSortDir('asc');
   }
 };

 const savedServiceTypes: string[] = useMemo(() => {
   const baseList = Array.isArray(settings.serviceTypes)
     ? settings.serviceTypes
     : DEFAULT_SERVICE_TYPES;
   const map = new Map<string, string>();
   baseList.forEach(raw => {
     const trimmed = (raw || '').trim();
     if (!trimmed) return;
     const key = normalizeText(trimmed);
     if (!map.has(key)) {
       map.set(key, trimmed);
     }
   });
   return Array.from(map.values()).sort((a, b) =>
     a.localeCompare(b, 'pt-BR', { sensitivity: 'base', numeric: true })
   );
 }, [settings.serviceTypes]);

 const filteredServiceTypes: string[] = useMemo(() => {
   const term = normalizeText(newServiceType);
   if (!term) return savedServiceTypes;
   return savedServiceTypes.filter(st => normalizeText(st).includes(term));
 }, [savedServiceTypes, newServiceType]);

 const isNewServiceTypeText = useMemo(() => {
   const term = normalizeText(newServiceType);
   if (!term) return false;
   return !savedServiceTypes.some(st => normalizeText(st) === term);
 }, [savedServiceTypes, newServiceType]);

 useEffect(() => {
   const handleClickOutside = (event: MouseEvent) => {
     if (
       serviceTypeContainerRef.current &&
       !serviceTypeContainerRef.current.contains(event.target as Node)
     ) {
       setShowServiceTypeDropdown(false);
       setHighlightedServiceTypeIndex(-1);
     }
   };
   document.addEventListener('mousedown', handleClickOutside);
   return () => document.removeEventListener('mousedown', handleClickOutside);
 }, []);

 useEffect(() => {
   if (highlightedServiceTypeIndex >= 0 && serviceTypeDropdownRef.current) {
     const el = serviceTypeDropdownRef.current.querySelector<HTMLElement>(
       `[data-service-type-option-index="${highlightedServiceTypeIndex}"]`
     );
     el?.scrollIntoView({ block: 'nearest' });
   }
 }, [highlightedServiceTypeIndex]);

 const handleSelectServiceTypeOption = (option: string) => {
   setNewServiceType(option);
   setShowServiceTypeDropdown(false);
   setHighlightedServiceTypeIndex(-1);
 };

 const handleServiceTypeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
   if (e.key === 'ArrowDown') {
     e.preventDefault();
     if (!showServiceTypeDropdown) {
       setShowServiceTypeDropdown(true);
       setHighlightedServiceTypeIndex(filteredServiceTypes.length > 0 ? 0 : -1);
     } else if (filteredServiceTypes.length > 0) {
       setHighlightedServiceTypeIndex(prev => (prev < filteredServiceTypes.length - 1 ? prev + 1 : 0));
     }
   } else if (e.key === 'ArrowUp') {
     if (showServiceTypeDropdown && filteredServiceTypes.length > 0) {
       e.preventDefault();
       setHighlightedServiceTypeIndex(prev => (prev > 0 ? prev - 1 : filteredServiceTypes.length - 1));
     }
   } else if (e.key === 'Enter') {
     if (showServiceTypeDropdown && highlightedServiceTypeIndex >= 0 && filteredServiceTypes[highlightedServiceTypeIndex]) {
       e.preventDefault();
       handleSelectServiceTypeOption(filteredServiceTypes[highlightedServiceTypeIndex]);
     }
   } else if (e.key === 'Escape') {
     if (showServiceTypeDropdown) {
       e.preventDefault();
       setShowServiceTypeDropdown(false);
       setHighlightedServiceTypeIndex(-1);
     }
   }
 };

 const slugifyTypeName = (name: string) =>
   name
     .normalize('NFD')
     .replace(/[\u0300-\u036f]/g, '')
     .toLowerCase()
     .trim()
     .replace(/[^a-z0-9]+/g, '_')
     .replace(/^_+|_+$/g, '') || `tipo_${Date.now()}`;

 const handleSaveItemType = () => {
   const trimmedServiceType = newServiceType.trim();
   const trimmedName = newTypeName.trim();

   if (!trimmedServiceType) {
     toast.error('Informe ou selecione o Tipo de Serviço!');
     return;
   }
   if (!trimmedName) {
     toast.error('Informe a Descrição do Tipo de Item!');
     return;
   }
   if (isTapeteCatalogEntry({ name: trimmedName, value: slugifyTypeName(trimmedName) })) {
     toast.error('Tapetes não entram neste cadastro! Utilize a seção "Preços de Tapetes por Metro Quadrado (m²)" abaixo.');
     return;
   }

   const unitPrice = Number(newTypeUnitPrice) || 0;
   if (unitPrice <= 0) {
     toast.error('Informe um valor maior que R$ 0,00!');
     return;
   }

   const duplicateItem = itemTypePricingList.some(
     item =>
       item.id !== editingTypeId &&
       normalizeText(item.serviceType || 'Limpeza') === normalizeText(trimmedServiceType) &&
       normalizeText(item.name || '') === normalizeText(trimmedName)
   );
   if (duplicateItem) {
     toast.error('Já existe um item cadastrado com este Tipo de Serviço e Descrição!');
     return;
   }

   const alreadyExistsServiceType = savedServiceTypes.some(
     st => normalizeText(st) === normalizeText(trimmedServiceType)
   );
   const nextServiceTypes = alreadyExistsServiceType
     ? savedServiceTypes
     : [...savedServiceTypes, trimmedServiceType].sort((a, b) =>
         a.localeCompare(b, 'pt-BR', { sensitivity: 'base', numeric: true })
       );

   if (editingTypeId) {
     const updated = itemTypePricingList.map(item =>
       item.id === editingTypeId
         ? {
             ...item,
             serviceType: trimmedServiceType,
             name: trimmedName,
             pricingMode: newTypePricingMode,
             unitPrice,
           }
         : item
     );
     updateSettings({ itemTypePricing: updated, serviceTypes: nextServiceTypes });
     toast.success('Item atualizado na Tabela de Preços!');
     setEditingTypeId(null);
   } else {
     const baseSlug = slugifyTypeName(`${trimmedServiceType}_${trimmedName}`);
     const slugExists = itemTypePricingList.some(i => i.value === baseSlug);
     const newEntry: ItemTypePricing = {
       id: Date.now().toString(),
       value: slugExists ? `${baseSlug}_${Date.now()}` : baseSlug,
       serviceType: trimmedServiceType,
       name: trimmedName,
       pricingMode: newTypePricingMode,
       unitPrice,
     };
     updateSettings({
       itemTypePricing: [...itemTypePricingList, newEntry],
       serviceTypes: nextServiceTypes,
     });
     toast.success(
       alreadyExistsServiceType
         ? 'Item adicionado à Tabela de Preços!'
         : `Item adicionado e novo Tipo de Serviço "${trimmedServiceType}" gravado!`
     );
   }

   setNewServiceType('');
   setShowServiceTypeDropdown(false);
   setHighlightedServiceTypeIndex(-1);
   setNewTypeName('');
   setNewTypePricingMode('unitario');
   setNewTypeUnitPrice(0);
 };
 
 // WhatsApp Template editor states
 const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
 const [templateFilter, setTemplateFilter] = useState<'todos' | WhatsAppTemplateRecipient>('todos');
 const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
 const [templateName, setTemplateName] = useState('');
 const [templateContent, setTemplateContent] = useState('');
 const [templateRecipient, setTemplateRecipient] = useState<WhatsAppTemplateRecipient>('cliente');
 const [isNewTemplate, setIsNewTemplate] = useState(false);
 const [toastMessage, setToastMessage] = useState('');

 const loadTemplates = async () => {
 try {
 const list = await syncAndDeduplicateWhatsAppTemplates();
 setTemplates(list);
 if (list.length > 0) {
 if (!selectedTemplate) {
 setSelectedTemplate(list[0]);
 setTemplateName(list[0].name);
 setTemplateContent(list[0].content);
 setTemplateRecipient(inferTemplateRecipient(list[0]));
 setIsNewTemplate(false);
 } else {
 // preserve selected id if it still exists
 const currentlySelected = list.find(t => t.id === selectedTemplate.id);
 if (currentlySelected) {
 setSelectedTemplate(currentlySelected);
 setTemplateName(currentlySelected.name);
 setTemplateContent(currentlySelected.content);
 setTemplateRecipient(inferTemplateRecipient(currentlySelected));
 } else {
 setSelectedTemplate(list[0]);
 setTemplateName(list[0].name);
 setTemplateContent(list[0].content);
 setTemplateRecipient(inferTemplateRecipient(list[0]));
 setIsNewTemplate(false);
 }
 }
 } else {
 setSelectedTemplate(null);
 setTemplateName('');
 setTemplateContent('');
 setTemplateRecipient('cliente');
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
 setTemplateRecipient(inferTemplateRecipient(template));
 setIsNewTemplate(false);
 };

 const handleNewTemplate = () => {
 const targetRecipient: WhatsAppTemplateRecipient = templateFilter === 'tecnico' ? 'tecnico' : 'cliente';
 setSelectedTemplate(null);
 setTemplateRecipient(targetRecipient);
 setTemplateName(targetRecipient === 'tecnico' ? 'Novo Modelo (Técnico)' : 'Novo Modelo');
 setTemplateContent(
   targetRecipient === 'tecnico'
     ? 'Olá, {tecnico_responsavel}! Serviço agendado para {data_servico} às {hora_servico}.\nCliente: {nome_cliente} ({telefone_cliente})\nEndereço: {endereco_cliente}\nServiços: {itens_servico}'
     : 'Olá, {nome_cliente}! Agradecemos o contato para o serviço de {itens_servico}. Atenciosamente, {nome_empresa}.'
 );
 setIsNewTemplate(true);
 };

 const handleSaveTemplate = async () => {
    const trimmedName = templateName.trim();
    const trimmedContent = templateContent.trim();
    if (!trimmedName || !trimmedContent) {
      toast.error('Por favor, defina um nome e conteúdo para o template.');
      return;
 }

 const normalizedTarget = trimmedName.toLowerCase().replace(/\s+/g, ' ');
 const duplicateExists = templates.some(t => {
   if (!isNewTemplate && selectedTemplate?.id && t.id === selectedTemplate.id) return false;
   const tRecipient = inferTemplateRecipient(t);
   const tName = (t.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
   return tRecipient === templateRecipient && tName === normalizedTarget;
 });
 if (duplicateExists) {
   toast.error('Já existe um modelo com esse nome para este destinatário.');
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
 name: trimmedName,
 content: templateContent,
 variables: matches,
 recipient: templateRecipient,
 });
 const created: WhatsAppTemplate = {
 id: Number(newId),
 name: trimmedName,
 content: templateContent,
 variables: matches,
 recipient: templateRecipient,
 };
 setSelectedTemplate(created);
 setIsNewTemplate(false);
 } else if (selectedTemplate?.id) {
 await db.templates.update(selectedTemplate.id, {
 name: trimmedName,
 content: templateContent,
 variables: matches,
 recipient: templateRecipient,
 });
 setSelectedTemplate({
 ...selectedTemplate,
 name: trimmedName,
 content: templateContent,
 variables: matches,
 recipient: templateRecipient,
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
 if (!confirm('Esta ação substituirá os templates atuais do WhatsApp pelos de fábrica (Cliente e Técnico). Continuar?')) return;
 try {
 await restoreDefaultWhatsAppTemplates();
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
 { tag: '{telefone_cliente}', label: 'Contato', desc: 'WhatsApp / @ do cliente' },
 { tag: '{data_servico}', label: 'Data', desc: 'Data agendada' },
 { tag: '{hora_servico}', label: 'Horário', desc: 'Hora agendada' },
 { tag: '{tecnico_responsavel}', label: 'Técnico', desc: 'Técnico designado' },
 { tag: '{itens_servico}', label: 'Serviços', desc: 'Lista de serviços' },
 { tag: '{valor_total}', label: 'Valor', desc: 'Valor total do serviço' },
 { tag: '{forma_pagamento}', label: 'Pagamento', desc: 'Forma de pagamento' },
 { tag: '{endereco_cliente}', label: 'Endereço', desc: 'Endereço completo e CEP' },
 { tag: '{link_maps}', label: 'Google Maps', desc: 'Link de rota no Maps' },
 { tag: '{observacoes_acesso}', label: 'Acesso', desc: 'Observações de acesso / portaria' },
 { tag: '{observacoes_servico}', label: 'Observações', desc: 'Notas do serviço e itens' },
 { tag: '{nome_empresa}', label: 'Empresa', desc: 'Nome da empresa' },
 { tag: '{validade_orcamento}', label: 'Validade', desc: 'Data limite de validade do orçamento' }
 ];

 const filteredTemplates = templates.filter(t => {
   if (templateFilter === 'todos') return true;
   return inferTemplateRecipient(t) === templateFilter;
 });
 const clientTemplatesCount = templates.filter(t => inferTemplateRecipient(t) === 'cliente').length;
 const techTemplatesCount = templates.filter(t => inferTemplateRecipient(t) === 'tecnico').length;

 const dummyClientForPreview = {
 name: 'Ana Silva',
 phone: '(11) 98888-7777',
 address: 'Rua das Palmeiras',
 address_number: '456',
 bairro: 'Centro',
 cidade: 'São Paulo',
 estado: 'SP',
 cep: '04523-010',
 property_type: 'Residencial',
 access_notes: 'Portaria 24h, informar bloco B apto 42',
 preferences: '',
 payment_pref: 'PIX',
 trust_limit: 0,
 tags: [],
 created_at: new Date(),
 archived: false
 };

 const dummyServiceForPreview = {
 client_id: 1,
 type: 'limpeza' as const,
 items: [{ id: '1', description: 'Lavagem de Sofá 3 Lugares', type: 'estofado', dirt_level: 'medio' as const, price: 250, observations: 'Mancha leve no braço direito' }],
 total_price: 250,
 discount: 0,
 extra_fees: [],
 status: 'agendado' as const,
 scheduled_at: new Date(),
 technician_notes: 'Levar extratora e produto tira-manchas',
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
 const tablesData: Record<string, any[]> = {};
 for (const table of db.tables) {
 tablesData[table.name] = await table.toArray();
 }
 const payload = {
   _meta: { app: 'cleancontrol', schemaVersion: db.verno, exportedAt: new Date().toISOString() },
   ...tablesData,
 };
 
 const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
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
 if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
   throw new Error('Estrutura de backup inválida.');
 }
 const knownTableNames = new Set(db.tables.map(t => t.name));
 const matchedTables = Object.keys(rawData).filter(k => knownTableNames.has(k) && Array.isArray(rawData[k]));
 if (matchedTables.length === 0) {
   throw new Error('Arquivo não contém tabelas válidas do CleanControl.');
 }
 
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
 await table.clear();
 if (Array.isArray(data[table.name]) && data[table.name].length > 0) {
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
 localStorage.clear();
 window.location.reload();
 }
 };

  const handleSimulateData = async () => {
    if (!confirm('Isso irá gerar dados fictícios para um mês inteiro (clientes, serviços, informações da empresa, etc). Todos os orçamentos e agendamentos gerados terão no mínimo 3 itens. Deseja continuar?')) return;
    try {
      await simulateMonthData();
      await updateSettings({
        companyName: 'CleanControl Higienização & Estofados',
        companySlogan: 'Excelência e Cuidado com seu Lar',
        companyCnpj: '12.345.678/0001-90',
        companyPhone: '(11) 3333-4444',
        companyWhatsapp: '(11) 98888-7777',
        companyEmail: 'contato@cleancontrol.com.br',
        companyAddress: 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP',
        companyCity: 'São Paulo - SP',
        baseCep: '01310-100',
      });
      toast.success('Mês e dados da empresa simulados com sucesso! Atualizando página...');
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao simular mês');
    }
  };

 return (
 <div className="p-4 lg:p-8 space-y-6 w-full max-w-[1600px] mx-auto">
  <div 
    className="sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-8 pt-2.5 lg:pt-3 pb-0 -mx-4 lg:-mx-8 px-4 lg:px-8 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 mb-3 -ml-4 lg:-ml-8 -mr-4 lg:-mr-8"
    style={{ top: `${headerHeight}px` }}
  >
   <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-2">
   <div className="pb-1.5">
   <h1 className="text-lg md:text-xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
   <Settings className="size-4 md:size-5 text-slate-300 animate-spin-slow" /> Configurações
   </h1>
   <p className="text-slate-400 text-[11px] leading-tight">Personalize o CleanControl para o seu negócio.</p>
   </div>

  {/* Elegant Nav Tabs */}
  <div className="flex border-b border-white/10 lg:border-b-0 overflow-x-auto">
  <button
  onClick={() => setActiveTab('geral')}
  className={cn(
  "px-3.5 py-2 font-bold text-[11px] uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
  activeTab === 'geral'
  ? "border-blue-500 text-blue-400"
  : "border-transparent text-slate-300 hover:text-white"
  )}
  >
  <Building2 size={14} />
  <span>Configurações Gerais</span>
  </button>
  <button
  onClick={() => setActiveTab('whatsapp')}
  className={cn(
  "px-3.5 py-2 font-bold text-[11px] uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
  activeTab === 'whatsapp'
  ? "border-blue-500 text-blue-400"
  : "border-transparent text-slate-300 hover:text-white"
  )}
  >
  <MessageSquare size={14} />
  <span>Templates do WhatsApp</span>
  </button>
  <button
  onClick={() => setActiveTab('tapetes')}
  className={cn(
  "px-3.5 py-2 font-bold text-[11px] uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
  activeTab === 'tapetes'
  ? "border-pink-500 text-pink-400"
  : "border-transparent text-slate-700 dark:text-slate-300 hover:text-slate-700 dark:text-slate-300"
  )}
  >
  <BadgeDollarSign size={16} />
  <span>Tabela de Preços</span>
  </button>
  </div>
  </div>
 </div>

 {activeTab === 'geral' && (
 <div className="space-y-8">

 {/* White-Label Section */}
 <section className="card-base shadow-sm overflow-hidden">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <Building2 size={20} className="text-blue-900" />
 <h2 className="font-bold">Empresa & White-Label</h2>
 </div>
 <div className="p-6 space-y-6">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 <div className="space-y-4">
 <Input 
 label="Nome da Empresa" 
 value={settings.companyName} 
 onChange={e => updateSettings({ companyName: e.target.value })}
 />
 <Input 
 label="Lema" 
 placeholder="ex: Higienização e Limpeza Especializada"
 value={settings.companySlogan ?? ''} 
 onChange={e => updateSettings({ companySlogan: e.target.value })}
 />
 </div>
 <div className="space-y-1.5">
 <label className="text-sm font-medium text-slate-800 dark:text-slate-200 ">Logo da Empresa</label>
 <div className="flex items-center gap-4">
 <div className="w-16 h-16 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
 {settings.logoUrl ? (
 <img src={settings.logoUrl} alt="Preview" className="w-full h-full object-contain" />
 ) : (
 <Smartphone size={24} className="text-slate-700 dark:text-slate-300" />
 )}
 </div>
 <div className="space-y-2">
 <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" id="logo-upload" />
 <label 
 htmlFor="logo-upload" 
 className="inline-flex items-center px-3 py-1.5 bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg text-xs font-medium cursor-pointer hover:bg-slate-700/60 backdrop-blur-md "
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
            {/* Dados para Emissão de Recibos e Documentos */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              <div>
                <h3 className="text-xs font-black uppercase text-slate-300 tracking-wider">
                  Dados de Emissão (Recibos & Orçamentos)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Estes dados serão impressos automaticamente no cabeçalho dos recibos e compartilhados no WhatsApp.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input 
                  label="CNPJ / CPF da Empresa" 
                  placeholder="00.000.000/0001-00"
                  value={settings.companyCnpj || ''} 
                  onChange={e => updateSettings({ companyCnpj: e.target.value })}
                />
                <Input 
                  label="Telefone Comercial" 
                  placeholder="(11) 3333-3333"
                  value={settings.companyPhone || ''} 
                  onChange={e => updateSettings({ companyPhone: e.target.value })}
                />
                <Input 
                  label="WhatsApp Comercial" 
                  placeholder="(11) 99999-9999"
                  value={settings.companyWhatsapp || ''} 
                  onChange={e => updateSettings({ companyWhatsapp: e.target.value })}
                />
                <Input 
                  label="E-mail de Contato" 
                  placeholder="contato@empresa.com"
                  value={settings.companyEmail || ''} 
                  onChange={e => updateSettings({ companyEmail: e.target.value })}
                />
                <Input 
                  label="Endereço / Cidade da Sede" 
                  placeholder="São Paulo - SP"
                  value={settings.companyAddress || ''} 
                  onChange={e => updateSettings({ companyAddress: e.target.value })}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Business Rules Section */}
 <section className="card-base shadow-sm overflow-hidden" data-testid="business-rules-section">
 <div className="p-5 border-b border-white/20 bg-slate-50/50 flex items-center gap-3">
 <BadgeDollarSign size={20} className="text-blue-900" />
 <h2 className="font-bold">Regras de Negócio & Taxas</h2>
 </div>
 <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-base-cep" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 CEP Base da Empresa
 </label>
 <div className="w-32 shrink-0">
 <Input 
 id="settings-base-cep"
 value={settings.baseCep} 
 maxLength={9}
 placeholder="00000-000"
 onChange={e => updateSettings({ baseCep: formatCEP(e.target.value) })}
 className="text-center font-mono font-semibold"
 data-testid="settings-base-cep"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-free-radius-km" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Raio Grátis (km)
 </label>
 <div className="w-24 shrink-0">
 <NumericInput 
 id="settings-free-radius-km"
 type="number"
 min={0}
 value={settings.freeRadiusKm} 
 onChange={e => updateSettings({ freeRadiusKm: Math.max(0, Number(e.target.value)) })}
 className="text-center font-bold"
 data-testid="settings-free-radius-km"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-travel-price-per-km" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Valor por KM (Deslocamento)
 </label>
 <div className="w-32 shrink-0">
 <CurrencyInput 
 id="settings-travel-price-per-km"
 icon={<span className="text-white font-bold text-xs sm:text-sm select-none">R$</span>}
 value={settings.travelPricePerKm ?? 0} 
 onChange={val => updateSettings({ travelPricePerKm: val })}
 className="text-right font-bold"
 data-testid="settings-travel-price-per-km"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-travel-fee" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Taxa de Deslocamento (R$)
 </label>
 <div className="w-32 shrink-0">
 <CurrencyInput 
 id="settings-travel-fee"
 icon={<span className="text-white font-bold text-xs sm:text-sm select-none">R$</span>}
 value={settings.travelFee || 0} 
 onChange={val => updateSettings({ travelFee: val })}
 className="text-right font-bold"
 data-testid="settings-travel-fee"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-parking-fee" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Taxa de Estacionamento (R$)
 </label>
 <div className="w-32 shrink-0">
 <CurrencyInput 
 id="settings-parking-fee"
 icon={<span className="text-white font-bold text-xs sm:text-sm select-none">R$</span>}
 value={settings.parkingFee || 0} 
 onChange={val => updateSettings({ parkingFee: val })}
 className="text-right font-bold"
 data-testid="settings-parking-fee"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-budget-expiration-days" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Dias Validade Orçamento
 </label>
 <div className="w-24 shrink-0">
 <NumericInput 
 id="settings-budget-expiration-days"
 type="number"
 min={1}
 value={settings.budgetExpirationDays ?? 15} 
 onChange={e => updateSettings({ budgetExpirationDays: Math.max(1, Number(e.target.value) || 1) })}
 className="text-center font-bold"
 data-testid="settings-budget-expiration-days"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-technical-warranty-days" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Garantia Técnica (dias)
 </label>
 <div className="w-24 shrink-0">
 <NumericInput 
 id="settings-technical-warranty-days"
 type="number"
 min={0}
 value={settings.technicalWarrantyDays ?? 7} 
 onChange={e => updateSettings({ technicalWarrantyDays: Math.max(0, Number(e.target.value)) })}
 className="text-center font-bold"
 data-testid="settings-technical-warranty-days"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-min-margin-percent" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Meta de Margem de Lucro (%)
 </label>
 <div className="w-24 shrink-0">
 <NumericInput 
 id="settings-min-margin-percent"
 type="number"
 min={0}
 max={100}
 value={settings.minMarginPercent ?? 40} 
 onChange={e => updateSettings({ minMarginPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
 className="text-center font-bold"
 data-testid="settings-min-margin-percent"
 />
 </div>
 </div>

 <div className="flex flex-col items-start gap-2 px-4 py-3 rounded-xl bg-slate-900/35 border border-white/10 hover:border-white/20 transition-colors">
 <label htmlFor="settings-drying-ventilation-hours" className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
 Tempo ideal de ventilação (horas)
 </label>
 <div className="w-24 shrink-0">
 <NumericInput 
 id="settings-drying-ventilation-hours"
 type="number"
 min={0}
 value={settings.dryingVentilationHours ?? 6} 
 onChange={e => updateSettings({ dryingVentilationHours: Math.max(0, Number(e.target.value)) })}
 className="text-center font-bold"
 data-testid="settings-drying-ventilation-hours"
 />
 </div>
 </div>
 </div>
 </section>

 {/* Appearance & UI Section */}
 <section className="card-base shadow-sm overflow-hidden">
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
 : "bg-white dark:bg-slate-800/80 backdrop-blur-md border-white/20 "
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
 <section className="card-base shadow-sm overflow-hidden">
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
 <Button aria-label="Excluir"  
 variant="danger" 
 onClick={handleReset}
 className="shadow-sm hover:shadow-md transition-all"
 > <Trash2 size={18} className="mr-2" />
 Resetar App (Limpar Tudo)
 </Button>
 <Link
 to="/auditoria"
 className="inline-flex items-center justify-center rounded-lg font-medium px-4 py-2 text-sm bg-purple-900/40 border border-purple-400/40 text-white hover:bg-purple-800/60 transition-colors"
 >
 <ShieldCheck size={18} className="mr-2 text-purple-300" />
 Abrir Auditoria Global
 </Link>
 </div>
 
 <div className="p-4 bg-blue-900/30 backdrop-blur-md rounded-xl flex items-start gap-3 border border-blue-500/20">
 <ShieldCheck size={20} className="text-blue-400 mt-1 shrink-0" />
 <div className="text-xs text-white">
 <p className="font-bold mb-1 text-white">Nota sobre privacidade:</p>
 <p className="text-white">Seus dados são armazenados localmente no seu navegador (IndexedDB). Para garantir que nada seja perdido, recomendamos realizar backups semanais clicando no botão acima.</p>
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
 <div className="card-base shadow-xs overflow-hidden">
 <div className="p-4 border-b border-white/20 bg-slate-50/50 space-y-3">
 <div className="flex items-center justify-between">
 <span className="font-bold text-xs text-white uppercase tracking-wider">Seus Modelos ({templates.length})</span>
 <button aria-label="Adicionar" 
 onClick={handleNewTemplate}
 title="Criar novo template"
 className="p-1 px-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
 > <Plus size={12} />
 <span>Novo</span>
 </button>
 </div>
 <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-1 rounded-lg border border-white/10">
 <button
 type="button"
 onClick={() => setTemplateFilter('todos')}
 className={cn(
 "py-1 px-2 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer",
 templateFilter === 'todos' ? "bg-blue-600 text-white shadow-sm" : "text-slate-300 hover:text-white"
 )}
 >
 Todos ({templates.length})
 </button>
 <button
 type="button"
 onClick={() => setTemplateFilter('cliente')}
 className={cn(
 "py-1 px-2 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer",
 templateFilter === 'cliente' ? "bg-emerald-600 text-white shadow-sm" : "text-slate-300 hover:text-white"
 )}
 >
 Cliente ({clientTemplatesCount})
 </button>
 <button
 type="button"
 onClick={() => setTemplateFilter('tecnico')}
 className={cn(
 "py-1 px-2 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer",
 templateFilter === 'tecnico' ? "bg-amber-600 text-white shadow-sm" : "text-slate-300 hover:text-white"
 )}
 >
 Técnico ({techTemplatesCount})
 </button>
 </div>
 </div>
 <div className="p-2 divide-y divide-white/10 max-h-[420px] overflow-y-auto">
 {filteredTemplates.length === 0 ? (
 <div className="p-6 text-center text-xs text-slate-300">
 Nenhum template cadastrado nesta categoria.
 </div>
 ) : (
 filteredTemplates.map(t => {
 const rec = inferTemplateRecipient(t);
 return (
 <button
 key={t.id}
 onClick={() => handleSelectTemplate(t)}
 className={cn(
 "w-full text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border border-transparent",
 selectedTemplate?.id === t.id && !isNewTemplate
 ? "bg-blue-900/40 backdrop-blur-md border-blue-400/50"
 : "hover:bg-slate-700/60 backdrop-blur-md"
 )}
 >
 <div className="flex items-center justify-between gap-2 w-full">
 <span className="font-bold text-xs text-white uppercase tracking-tight truncate">
 {t.name}
 </span>
 <span
 className={cn(
 "shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider",
 rec === 'tecnico'
 ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
 : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
 )}
 >
 {rec === 'tecnico' ? 'Técnico' : 'Cliente'}
 </span>
 </div>
 <span className="text-[10px] text-slate-300 line-clamp-1 truncate w-full">
 {t.content}
 </span>
 </button>
 );
 })
 )}
 </div>
 </div>

 <div className="p-4 bg-slate-700/60 backdrop-blur-md border border-white/20 rounded-xl space-y-3">
 <div className="text-[10px] uppercase font-black tracking-widest text-slate-700 dark:text-slate-300">Restaurar de Fábrica</div>
 <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-normal">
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
 <div className="card-base shadow-sm overflow-hidden p-5 sm:p-6 space-y-6">
 <div className="flex items-center justify-between border-b border-white/20 pb-4">
 <div className="flex items-center gap-2.5">
 <span className="p-2 bg-blue-900/30 backdrop-blur-md text-blue-900 rounded-xl">
 <MessageSquare size={18} />
 </span>
 <div>
 <h3 className="font-bold text-white ">
 {isNewTemplate ? 'Novo Modelo' : 'Editar Modelo'}
 </h3>
 <p className="text-xs text-slate-700 dark:text-slate-300 ">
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

 {/* Name & Recipient fields */}
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
 <div className="sm:col-span-2 space-y-1.5">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300 block">Nome do Modelo</label>
 <input
 type="text"
 value={templateName}
 onChange={(e) => setTemplateName(e.target.value)}
 placeholder="Ex: Confirmação de Visita ou Ordem de Serviço (Técnico)"
 className="w-full px-4 py-2.5 bg-white dark:bg-slate-800/80 backdrop-blur-md border-2 border-white/20 focus:border-blue-900 text-white rounded-xl outline-none font-medium text-xs sm:text-sm transition-all"
 />
 </div>
 <div className="space-y-1.5">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300 block">Destinatário</label>
 <div className="grid grid-cols-2 gap-1.5 h-[44px]">
 <button
 type="button"
 onClick={() => setTemplateRecipient('cliente')}
 className={cn(
 "flex items-center justify-center gap-1.5 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer",
 templateRecipient === 'cliente'
 ? "bg-emerald-600/30 border-emerald-500 text-emerald-200"
 : "bg-slate-800/60 border-white/15 text-slate-300 hover:border-white/30"
 )}
 >
 <User size={13} />
 <span>Cliente</span>
 </button>
 <button
 type="button"
 onClick={() => setTemplateRecipient('tecnico')}
 className={cn(
 "flex items-center justify-center gap-1.5 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer",
 templateRecipient === 'tecnico'
 ? "bg-amber-600/30 border-amber-500 text-amber-200"
 : "bg-slate-800/60 border-white/15 text-slate-300 hover:border-white/30"
 )}
 >
 <Wrench size={13} />
 <span>Técnico</span>
 </button>
 </div>
 </div>
 </div>

 {/* Tags panel */}
 <div className="space-y-2 border-t border-slate-50 pt-4">
 <div className="flex justify-between items-center">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300 block">
 Tags Inteligentes (Clique para Inserir)
 </label>
 <span className="text-[10px] text-slate-700 dark:text-slate-300 font-medium font-mono">Cursor</span>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 {AVAILABLE_TAGS.map((tagItem) => (
 <button
 key={tagItem.tag}
 type="button"
 onClick={() => insertTagAtCursor(tagItem.tag)}
 title={tagItem.desc}
 className="text-left p-2 bg-slate-700/60 backdrop-blur-md border border-slate-150 hover:bg-white/10 text-slate-800 dark:text-slate-200 rounded-lg cursor-pointer transition-colors"
 >
 <span className="block font-mono text-sky-300 font-bold text-[10px] tracking-tighter">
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
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300 block">Texto da Mensagem</label>
 <span className="text-[10px] text-slate-700 dark:text-slate-300 font-mono">{templateContent.length} caracteres</span>
 </div>
 <textarea
 id="template-content-textarea"
 value={templateContent}
 onChange={(e) => setTemplateContent(e.target.value)}
 rows={6}
 placeholder="Escreva a estrutura da mensagem aqui..."
 className="w-full px-4 py-3 bg-white dark:bg-slate-800/80 backdrop-blur-md border-2 border-white/20 focus:border-blue-500 text-slate-900 dark:text-white rounded-xl outline-none text-xs sm:text-sm font-sans leading-relaxed"
 />
 </div>

 {/* Dynamic Live Chat bubble section */}
 <div className="space-y-2 border-t border-slate-50 pt-4">
 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300 block flex items-center gap-1">
 <Sparkles size={11} className="text-amber-500" /> Live Preview (Visualização de Teste)
 </label>
 <div className="bg-[#efeae2] dark:bg-[#0b141a] p-4 rounded-xl border border-white/20 dark:border-white/10 relative overflow-hidden flex flex-col justify-start min-h-[90px] max-h-[150px] overflow-y-auto w-full">
 <div className="bg-[#e2f9cb] dark:bg-[#005c4b] self-end rounded-l-xl rounded-br-xl p-3 max-w-[85%] text-slate-800 dark:text-slate-200 relative shadow-sm border border-[#d2edd0] dark:border-[#005c4b] z-10">
 <p className="whitespace-pre-wrap break-words leading-relaxed text-[11px] font-normal text-slate-800 dark:text-slate-200">
 {previewText || 'Sem conteúdo de mensagem...'}
 </p>
 <div className="flex items-center justify-end gap-1 mt-1 text-[8px] text-slate-600 dark:text-slate-300 select-none">
 <span>14:30</span>
 <span className="text-emerald-500 dark:text-sky-400">✓✓</span>
 </div>
 </div>
 </div>
 </div>

 {/* Footer action buttons */}
 <div className="flex items-center justify-end gap-3 border-t border-slate-50 pt-4 font-sans">
 {(!isNewTemplate && selectedTemplate) && (
 <button
 onClick={handleDeleteTemplate}
 className="mr-auto font-bold text-xs h-10 px-4 active:scale-95 transition-all text-slate-700 dark:text-slate-300 hover:text-red-500 rounded-xl hover:bg-slate-700/60 backdrop-blur-md cursor-pointer"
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
 className="font-bold text-xs h-10 border-2 active:scale-95 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800/80 backdrop-blur-md"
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
 <div className="space-y-6 animate-fade-in">
 {/* Cadastro de Tipos de Serviço e Itens (Itens do Orçamento) */}
 <section id="item-type-pricing-section" className="card-base shadow-md overflow-visible border border-white/15">
 <div className="px-6 py-4 border-b border-white/15 bg-slate-900/70 rounded-t-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-3">
 <div className="flex items-center gap-3 min-w-0">
 <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 shrink-0">
 <BadgeDollarSign size={20} />
 </div>
 <div>
 <h2 className="text-base font-extrabold text-white tracking-tight">Cadastro de Tipos de Serviço e Itens (Itens do Orçamento)</h2>
 <p className="text-xs text-slate-300 mt-0.5">
 Informe o <strong className="text-indigo-300">Tipo de Serviço</strong> (digite um novo ou pressione <strong className="text-white">↓</strong> para escolher existentes) e a <strong className="text-white">Descrição do Tipo de Item</strong>. Tapetes são cadastrados exclusivamente na seção abaixo.
 </p>
 </div>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <button
   type="button"
   onClick={() => setPriceTablePreviewScope('itens')}
   className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
 >
   <Download size={13} className="text-sky-400" /> Pré-visualizar / PDF
 </button>
 <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 whitespace-nowrap">
 {itemTypePricingList.length} {itemTypePricingList.length === 1 ? 'item cadastrado' : 'itens cadastrados'}
 </span>
 </div>
 </div>
 <div className="p-5 lg:p-6 space-y-5">
 <div className="relative z-30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end bg-slate-900/60 backdrop-blur-md p-4 rounded-xl border border-white/15">
 <div ref={serviceTypeContainerRef} className="lg:col-span-3 space-y-1.5 relative">
 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block whitespace-nowrap">Tipo de Serviço *</label>
 <div className="relative">
 <input
 type="text"
 value={newServiceType}
 onKeyDown={handleServiceTypeKeyDown}
 onChange={e => {
 const val = e.target.value;
 setNewServiceType(val);
 if (val.trim().length > 0) {
 setShowServiceTypeDropdown(true);
 setHighlightedServiceTypeIndex(0);
 } else {
 setShowServiceTypeDropdown(false);
 setHighlightedServiceTypeIndex(-1);
 }
 }}
 placeholder="Ex: Lavagem, Impermeabilização... (↓)"
 autoComplete="off"
 data-service-type-input="true"
 className="w-full pl-3.5 pr-9 py-2 bg-slate-800/90 border border-slate-500/70 focus:border-sky-400 rounded-lg outline-none text-sm font-bold text-white placeholder:text-slate-400 h-[40px]"
 />
 <button
 type="button"
 tabIndex={-1}
 onClick={() => {
 setShowServiceTypeDropdown(prev => {
 const next = !prev;
 setHighlightedServiceTypeIndex(next && filteredServiceTypes.length > 0 ? 0 : -1);
 return next;
 });
 }}
 title="Ver tipos de serviço cadastrados"
 className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-300 hover:text-white cursor-pointer"
 >
 <ChevronDown size={15} className={cn("transition-transform", showServiceTypeDropdown && "rotate-180")} />
 </button>
 </div>
 {showServiceTypeDropdown && (
 <div
 ref={serviceTypeDropdownRef}
 data-service-type-dropdown="true"
 className="absolute top-full left-0 min-w-[230px] w-full z-40 mt-1.5 bg-slate-900/95 backdrop-blur-md border border-white/20 rounded-xl shadow-2xl max-h-56 overflow-y-auto"
 >
 {filteredServiceTypes.map((option, idx) => (
 <div
 key={option}
 data-service-type-option-index={idx}
 onMouseEnter={() => setHighlightedServiceTypeIndex(idx)}
 className={cn(
 "w-full text-left px-3 py-2 text-sm font-bold text-white border-b border-white/10 last:border-none transition-colors flex items-center justify-between gap-2",
 highlightedServiceTypeIndex === idx
 ? "bg-sky-600/35 ring-1 ring-inset ring-sky-400/50"
 : "hover:bg-white/10"
 )}
 >
 <button
 type="button"
 onMouseDown={(e) => {
 e.preventDefault();
 handleSelectServiceTypeOption(option);
 }}
 className="flex-1 text-left truncate cursor-pointer"
 >
 {option}
 </button>
 <button
 type="button"
 title={`Excluir "${option}"`}
 data-remove-service-type={option}
 onMouseDown={(e) => {
 e.preventDefault();
 e.stopPropagation();
 const nextServiceTypes = savedServiceTypes.filter(
 st => normalizeText(st) !== normalizeText(option)
 );
 updateSettings({ serviceTypes: nextServiceTypes });
 if (normalizeText(newServiceType) === normalizeText(option)) {
 setNewServiceType('');
 }
 toast.success(`Tipo de Serviço "${option}" excluído da lista.`);
 }}
 className="p-1 text-slate-400 hover:text-red-400 hover:bg-red-500/20 rounded transition-colors shrink-0 cursor-pointer"
 >
 <X size={13} />
 </button>
 </div>
 ))}
 {isNewServiceTypeText && (
 <div className="px-3.5 py-2 text-xs font-bold text-emerald-300 bg-emerald-950/50 border-t border-emerald-500/20">
 + Novo tipo de serviço: &quot;{newServiceType.trim()}&quot; (será gravado ao adicionar)
 </div>
 )}
 {filteredServiceTypes.length === 0 && !isNewServiceTypeText && (
 <div className="p-3 text-center text-xs text-slate-400">
 Digite um tipo de serviço para gravar.
 </div>
 )}
 </div>
 )}
 </div>
 <div className="lg:col-span-3 space-y-1.5">
 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block whitespace-nowrap">Descrição do Tipo de Item *</label>
 <input
 type="text"
 value={newTypeName}
 onChange={e => setNewTypeName(e.target.value)}
 placeholder="Ex: Sofá 3 Lugares, Poltrona, Carpete..."
 data-item-description-input="true"
 className="w-full px-3.5 py-2 bg-slate-800/90 border border-slate-500/70 focus:border-sky-400 rounded-lg outline-none text-sm font-bold text-white placeholder:text-slate-400 h-[40px]"
 />
 </div>
 <div className="lg:col-span-2 space-y-1.5">
 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block whitespace-nowrap">Forma de Valor</label>
 <select
 value={newTypePricingMode}
 onChange={e => setNewTypePricingMode(e.target.value as ItemPricingMode)}
 className="w-full px-3 py-2 bg-slate-800/90 border border-slate-500/70 focus:border-sky-400 rounded-lg outline-none text-sm font-bold text-white h-[40px] cursor-pointer"
 >
 <option value="unitario">Valor Unitário</option>
 <option value="m2">Metro Quadrado (m²)</option>
 </select>
 </div>
 <div className="lg:col-span-2 space-y-1.5">
 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block whitespace-nowrap">
 {newTypePricingMode === 'm2' ? 'Valor / m²' : 'Valor Unitário'}
 </label>
 <CurrencyInput
 className="font-black text-white h-[40px] text-sm"
 value={newTypeUnitPrice}
 onChange={val => setNewTypeUnitPrice(val)}
 />
 </div>
 <div className="sm:col-span-2 lg:col-span-2 flex gap-2">
 <Button
 type="button"
 onClick={handleSaveItemType}
 className={cn("h-[40px] flex-1 text-white font-bold", editingTypeId ? "bg-blue-600 hover:bg-blue-700" : "bg-sky-600 hover:bg-sky-700")}
 >
 {editingTypeId ? 'Salvar' : 'Adicionar'}
 </Button>
 {editingTypeId && (
 <Button
 type="button"
 variant="ghost"
 onClick={() => {
 setEditingTypeId(null);
 setNewServiceType('');
 setShowServiceTypeDropdown(false);
 setHighlightedServiceTypeIndex(-1);
 setNewTypeName('');
 setNewTypePricingMode('unitario');
 setNewTypeUnitPrice(0);
 }}
 className="h-[40px] px-2.5 border border-white/15"
 title="Cancelar edição"
 >
 <X size={16} />
 </Button>
 )}
 </div>
 </div>

 {itemTypePricingList.length === 0 ? (
 <div className="text-center p-8 text-slate-300 text-sm border-2 border-dashed border-white/15 rounded-xl bg-slate-900/40">
 Nenhum item cadastrado ainda.
 </div>
 ) : (
 <>
 <div className="relative max-w-sm">
   <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
   <input
     type="text"
     value={pricingSearch}
     onChange={e => setPricingSearch(e.target.value)}
     placeholder="Buscar item ou tipo de serviço..."
     className="w-full pl-9 pr-3 py-2 bg-slate-900/80 border border-white/15 rounded-lg text-xs text-white placeholder:text-slate-400 focus:border-sky-400 outline-none"
   />
 </div>
 <div className="rounded-xl border border-white/15 bg-slate-900/80 overflow-hidden shadow-lg shadow-black/20">
 <div className="overflow-x-auto">
 <table className="w-full text-left border-collapse table-fixed" data-testid="item-type-pricing-list">
 <thead>
 <tr className="border-b border-white/15 bg-slate-950/60 text-[11px] font-black uppercase tracking-wider text-slate-300">
 <th className="py-3 px-4 w-[34%]">
   <button type="button" onClick={() => handlePricingSort('name')} className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer uppercase">
     Descrição do Tipo de Item
     <span className="text-[10px] opacity-80 w-3 inline-block text-center">{pricingSortBy === 'name' ? (pricingSortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
   </button>
 </th>
 <th className="py-3 px-4 w-[22%]">
   <button type="button" onClick={() => handlePricingSort('serviceType')} className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer uppercase">
     Tipo de Serviço
     <span className="text-[10px] opacity-80 w-3 inline-block text-center">{pricingSortBy === 'serviceType' ? (pricingSortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
   </button>
 </th>
 <th className="py-3 px-4 w-[20%]">
   <button type="button" onClick={() => handlePricingSort('pricingMode')} className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer uppercase">
     Forma de Valor
     <span className="text-[10px] opacity-80 w-3 inline-block text-center">{pricingSortBy === 'pricingMode' ? (pricingSortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
   </button>
 </th>
 <th className="py-3 px-4 text-right w-[14%]">
   <button type="button" onClick={() => handlePricingSort('price')} className="inline-flex items-center gap-1 justify-end ml-auto hover:text-white transition-colors cursor-pointer uppercase">
     Valor
     <span className="text-[10px] opacity-80 w-3 inline-block text-center">{pricingSortBy === 'price' ? (pricingSortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
   </button>
 </th>
 <th className="py-3 px-4 text-right w-[10%]">Ações</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-white/10">
 {[...itemTypePricingList]
 .filter(item => {
   const q = normalizeText(pricingSearch);
   if (!q) return true;
   return normalizeText(item.name || '').includes(q) || normalizeText(item.serviceType || 'Limpeza').includes(q);
 })
 .sort((a, b) => {
   const dir = pricingSortDir === 'asc' ? 1 : -1;
   let cmp = 0;
   if (pricingSortBy === 'serviceType') {
     cmp = (a.serviceType || 'Limpeza').localeCompare(b.serviceType || 'Limpeza', 'pt-BR', { sensitivity: 'base', numeric: true });
   } else if (pricingSortBy === 'name') {
     cmp = (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
   } else if (pricingSortBy === 'pricingMode') {
     const modeA = (a.pricingMode || (a.value === 'carpete' ? 'm2' : 'unitario')) === 'm2' ? 'm²' : 'Unitário';
     const modeB = (b.pricingMode || (b.value === 'carpete' ? 'm2' : 'unitario')) === 'm2' ? 'm²' : 'Unitário';
     cmp = modeA.localeCompare(modeB, 'pt-BR', { sensitivity: 'base' });
   } else if (pricingSortBy === 'price') {
     cmp = (Number(a.unitPrice) || 0) - (Number(b.unitPrice) || 0);
   }
   if (cmp !== 0) return cmp * dir;
   return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
 })
 .map(item => {
 const mode: ItemPricingMode = item.pricingMode || (item.value === 'carpete' ? 'm2' : 'unitario');
 const serviceTypeLabel = item.serviceType || 'Limpeza';
 const isEditing = editingTypeId === item.id;
 return (
 <tr
 key={item.id}
 data-item-type-row={item.name}
 data-item-service-type={serviceTypeLabel}
 className={cn(
 isEditing
 ? "bg-blue-600/20 ring-1 ring-inset ring-blue-400/60"
 : "hover:bg-white/[0.04]"
 )}
 >
 <td className="py-3 px-4">
 <span className="text-sm font-bold text-white break-words">
 {item.name}
 </span>
 </td>
 <td className="py-3 px-4 whitespace-nowrap">
 <span className="inline-flex items-center text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border bg-indigo-500/20 text-indigo-300 border-indigo-500/35">
 {serviceTypeLabel}
 </span>
 </td>
 <td className="py-3 px-4 whitespace-nowrap">
 <span
 className={cn(
 "inline-flex items-center text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border",
 mode === 'm2'
 ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/35"
 : "bg-sky-500/20 text-sky-300 border-sky-500/35"
 )}
 >
 {mode === 'm2' ? 'Metro Quadrado (m²)' : 'Valor Unitário'}
 </span>
 </td>
 <td className="py-3 px-4 text-right whitespace-nowrap">
 <span className="font-black text-base text-sky-300 tabular-nums">
 R$ {(item.unitPrice || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 <span className="text-[11px] font-bold text-slate-400 ml-1">
 {mode === 'm2' ? '/m²' : '/un'}
 </span>
 </span>
 </td>
 <td className="py-3 px-4 text-right whitespace-nowrap">
 <div className="inline-flex items-center justify-end gap-1.5">
 <button
 type="button"
 onClick={() => {
 setEditingTypeId(item.id);
 setNewServiceType(serviceTypeLabel);
 setShowServiceTypeDropdown(false);
 setNewTypeName(item.name);
 setNewTypePricingMode(mode);
 setNewTypeUnitPrice(item.unitPrice || 0);
 document.getElementById('item-type-pricing-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
 }}
 className="p-1.5 bg-slate-800/90 border border-white/10 text-slate-200 hover:bg-blue-600/30 hover:border-blue-400/50 hover:text-blue-300 rounded-lg transition-colors cursor-pointer"
 title="Editar"
 >
 <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
 </button>
 <button
 type="button"
 onClick={() => setPricingItemToDelete(item)}
 className="p-1.5 bg-slate-800/90 border border-white/10 text-slate-200 hover:bg-red-600/30 hover:border-red-400/50 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
 title="Excluir"
 >
 <Trash2 size={14} />
 </button>
 </div>
 </td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>
 </div>
 </>
 )}
 </div>
 </section>

 <section id="rug-pricing-section" className="card-base shadow-md overflow-hidden border border-white/15">
 <div className="px-6 py-4 border-b border-white/15 bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-3">
 <div className="p-2 rounded-xl bg-pink-500/15 border border-pink-500/30 text-pink-400 shrink-0">
 <Package size={20} />
 </div>
 <div>
 <h2 className="text-base font-extrabold text-white tracking-tight">Preços de Tapetes por Metro Quadrado (m²)</h2>
 <p className="text-xs text-slate-300 mt-0.5">
 Cadastre os tipos de tecido que você trabalha e o preço base por metro quadrado para cálculo automático nos orçamentos de tapetes.
 </p>
 </div>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <button
   type="button"
   onClick={() => setPriceTablePreviewScope('tapetes')}
   className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
 >
   <Download size={13} className="text-pink-400" /> Pré-visualizar / PDF
 </button>
 <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-pink-500/15 text-pink-300 border border-pink-500/30 whitespace-nowrap">
 {(settings.rugPricing || []).length} {(settings.rugPricing || []).length === 1 ? 'tecido cadastrado' : 'tecidos cadastrados'}
 </span>
 </div>
 </div>
 <div className="p-5 lg:p-6 space-y-5">
 <div className="relative z-30 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end bg-slate-900/60 backdrop-blur-md p-4 rounded-xl border border-white/15">
 <div className="md:col-span-6 space-y-1.5">
 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block">Nome do Tecido</label>
 <input 
 type="text"
 value={newRugName}
 onChange={e => setNewRugName(e.target.value)}
 placeholder="Ex: Pelo Curto, Pelo Longo / Shaggy, Persa..."
 className="w-full px-3.5 py-2 bg-slate-800/90 border border-slate-500/70 focus:border-pink-400 rounded-lg outline-none text-sm font-bold text-white placeholder:text-slate-400 h-[40px]"
 />
 </div>
 <div className="md:col-span-3 space-y-1.5">
 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block">Valor / m²</label>
 <CurrencyInput 
 className="font-black text-white h-[40px] text-sm"
 value={parseFloat(newRugPrice.replace(/\./g, '').replace(',', '.')) || 0}
 onChange={val => {
 setNewRugPrice(val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
 }}
 />
 </div>
 <div className="md:col-span-3 flex gap-2">
 <Button 
 onClick={() => {
 const trimmedRugName = newRugName.trim();
 if (!trimmedRugName || !newRugPrice) return toast.error('Preencha os campos!');
 const price = parseFloat(newRugPrice.replace(/\./g, '').replace(',', '.'));
 if (isNaN(price) || price <= 0) {
   return toast.error('Informe um valor / m² maior que R$ 0,00!');
 }
 const duplicateRug = (settings.rugPricing || []).some(
   r => r.id !== editingRugId && normalizeText(r.name || '') === normalizeText(trimmedRugName)
 );
 if (duplicateRug) {
   return toast.error('Já existe um tecido cadastrado com este nome!');
 }
 
 if (editingRugId) {
 const updated = (settings.rugPricing || []).map(r => 
 r.id === editingRugId ? { ...r, name: trimmedRugName, pricePerSqm: price } : r
 );
 updateSettings({ rugPricing: updated });
 toast.success('Tecido atualizado!');
 setEditingRugId(null);
 } else {
 const updated = [...(settings.rugPricing || []), { id: Date.now().toString(), name: trimmedRugName, pricePerSqm: price }];
 updateSettings({ rugPricing: updated });
 toast.success('Tecido adicionado!');
 }
 
 setNewRugName('');
 setNewRugPrice('');
 }}
 className={cn("h-[40px] flex-1 text-white font-bold", editingRugId ? "bg-blue-600 hover:bg-blue-700" : "bg-pink-600 hover:bg-pink-700")}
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
 className="h-[40px] border border-white/15"
 >
 Cancelar
 </Button>
 )}
 </div>
 </div>

 {(settings.rugPricing || []).length === 0 ? (
 <div className="text-center p-8 text-slate-300 text-sm border-2 border-dashed border-white/15 rounded-xl bg-slate-900/40">
 Nenhum tecido cadastrado ainda.
 </div>
 ) : (
 <>
 <div className="relative max-w-sm">
   <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
   <input
     type="text"
     value={pricingSearch}
     onChange={e => setPricingSearch(e.target.value)}
     placeholder="Buscar item ou tipo de serviço..."
     className="w-full pl-9 pr-3 py-2 bg-slate-900/80 border border-white/15 rounded-lg text-xs text-white placeholder:text-slate-400 focus:border-sky-400 outline-none"
   />
 </div>
 <div className="rounded-xl border border-white/15 bg-slate-900/80 overflow-hidden shadow-lg shadow-black/20">
 <div className="overflow-x-auto">
 <table className="w-full text-left border-collapse table-fixed" data-testid="rug-pricing-list">
 <thead>
 <tr className="border-b border-white/15 bg-slate-950/60 text-[11px] font-black uppercase tracking-wider text-slate-300">
 <th className="py-3 px-4 w-[44%]">
   <button type="button" onClick={() => handleRugSort('name')} className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer uppercase">
     Descrição do Tipo de Item
     <span className="text-[10px] opacity-80 w-3 inline-block text-center">{rugSortBy === 'name' ? (rugSortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
   </button>
 </th>
 <th className="py-3 px-4 w-[26%]">Forma de Valor</th>
 <th className="py-3 px-4 text-right w-[18%]">
   <button type="button" onClick={() => handleRugSort('pricePerM2')} className="inline-flex items-center gap-1 justify-end ml-auto hover:text-white transition-colors cursor-pointer uppercase">
     Valor
     <span className="text-[10px] opacity-80 w-3 inline-block text-center">{rugSortBy === 'pricePerM2' ? (rugSortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
   </button>
 </th>
 <th className="py-3 px-4 text-right w-[12%]">Ações</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-white/10">
 {[...(settings.rugPricing || [])]
 .filter(rug => {
   const q = normalizeText(rugSearch);
   if (!q) return true;
   return normalizeText(rug.name || '').includes(q);
 })
 .sort((a, b) => {
   const dir = rugSortDir === 'asc' ? 1 : -1;
   let cmp = 0;
   if (rugSortBy === 'name') {
     cmp = (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
   } else if (rugSortBy === 'pricePerM2') {
     cmp = (Number(a.pricePerSqm) || 0) - (Number(b.pricePerSqm) || 0);
   }
   if (cmp !== 0) return cmp * dir;
   return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
 })
 .map(rug => {
 const isEditing = editingRugId === rug.id;
 return (
 <tr
 key={rug.id}
 data-rug-pricing-row={rug.name}
 className={cn(
 isEditing
 ? "bg-blue-600/20 ring-1 ring-inset ring-blue-400/60"
 : "hover:bg-white/[0.04]"
 )}
 >
 <td className="py-3 px-4">
 <span className="text-sm font-bold text-white break-words">
 {rug.name}
 </span>
 </td>
 <td className="py-3 px-4 whitespace-nowrap">
 <span className="inline-flex items-center text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border bg-pink-500/20 text-pink-300 border-pink-500/35">
 Metro Quadrado (m²)
 </span>
 </td>
 <td className="py-3 px-4 text-right whitespace-nowrap">
 <span className="font-black text-base text-pink-400 tabular-nums">
 R$ {rug.pricePerSqm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
 <span className="text-[11px] font-bold text-slate-400 ml-1">/m²</span>
 </span>
 </td>
 <td className="py-3 px-4 text-right whitespace-nowrap">
 <div className="inline-flex items-center justify-end gap-1.5">
 <button
 type="button"
 onClick={() => {
 setEditingRugId(rug.id);
 setNewRugName(rug.name);
 setNewRugPrice(rug.pricePerSqm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
 document.getElementById('rug-pricing-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
 }}
 className="p-1.5 bg-slate-800/90 border border-white/10 text-slate-200 hover:bg-blue-600/30 hover:border-blue-400/50 hover:text-blue-300 rounded-lg transition-colors cursor-pointer"
 title="Editar"
 >
 <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
 </button>
 <button
 type="button"
 onClick={() => setRugToDelete({ id: rug.id, name: rug.name })}
 className="p-1.5 bg-slate-800/90 border border-white/10 text-slate-200 hover:bg-red-600/30 hover:border-red-400/50 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
 title="Excluir"
 >
 <Trash2 size={14} />
 </button>
 </div>
 </td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>
 </div>
 </>
 )}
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
 disableEmergency
 >
 <div className="space-y-6 py-4">
 <div className="flex flex-col items-center text-center space-y-4">
 <div className="p-4 bg-red-100 text-red-600 rounded-full animate-bounce">
 <AlertTriangle size={48} />
 </div>
 <div className="space-y-2">
 <h3 className="text-xl font-black text-red-400">Você está prestes a apagar todos os dados!</h3>
 <p className="text-slate-700 dark:text-slate-300 text-sm">Esta ação é irreversível. Clientes, serviços, orçamentos e configurações serão perdidos para sempre.</p>
 </div>
 </div>

 <div className="bg-red-900/30 backdrop-blur-md p-4 rounded-xl border border-red-400/40">
 <label className="block text-sm font-bold text-white mb-2">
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
 <Modal
   isOpen={!!pricingItemToDelete}
   onClose={() => setPricingItemToDelete(null)}
   title="Confirmar Exclusão"
   size="sm"
 >
   {pricingItemToDelete && (
     <div className="space-y-4">
       <p className="text-sm text-slate-200">
         Deseja realmente excluir permanentemente o item <strong className="text-white">{pricingItemToDelete.name}</strong> ({pricingItemToDelete.serviceType || 'Limpeza'}) da Tabela de Preços?
       </p>
       <div className="flex gap-3 pt-2">
         <Button
           variant="outline"
           className="flex-1"
           onClick={() => setPricingItemToDelete(null)}
         >
           Cancelar
         </Button>
         <Button
           variant="danger"
           className="flex-1 font-bold"
           onClick={() => {
             const updated = itemTypePricingList.filter(t => t.id !== pricingItemToDelete.id);
             updateSettings({ itemTypePricing: updated });
             if (editingTypeId === pricingItemToDelete.id) {
               setEditingTypeId(null);
               setNewServiceType('');
               setNewTypeName('');
               setNewTypePricingMode('unitario');
               setNewTypeUnitPrice(0);
             }
             setPricingItemToDelete(null);
             toast.success('Item removido da Tabela de Preços!');
           }}
         >
           Sim, excluir
         </Button>
       </div>
     </div>
   )}
 </Modal>
 <Modal
   isOpen={!!rugToDelete}
   onClose={() => setRugToDelete(null)}
   title="Confirmar Exclusão"
   size="sm"
 >
   {rugToDelete && (
     <div className="space-y-4">
       <p className="text-sm text-slate-200">
         Deseja realmente excluir permanentemente o tecido <strong className="text-white">{rugToDelete.name}</strong> da Tabela de Preços de Tapetes?
       </p>
       <div className="flex gap-3 pt-2">
         <Button
           variant="outline"
           className="flex-1"
           onClick={() => setRugToDelete(null)}
         >
           Cancelar
         </Button>
         <Button
           variant="danger"
           className="flex-1 font-bold"
           onClick={() => {
             const updated = (settings.rugPricing || []).filter(r => r.id !== rugToDelete.id);
             updateSettings({ rugPricing: updated });
             if (editingRugId === rugToDelete.id) {
               setEditingRugId(null);
               setNewRugName('');
               setNewRugPrice('');
             }
             setRugToDelete(null);
             toast.success('Tecido removido da Tabela de Preços!');
           }}
         >
           Sim, excluir
         </Button>
       </div>
     </div>
   )}
 </Modal>
 <TabelaPrecosPreviewModal
   isOpen={!!priceTablePreviewScope}
   onClose={() => setPriceTablePreviewScope(null)}
   initialScope={priceTablePreviewScope || 'ambos'}
   items={[...itemTypePricingList].sort((a, b) => {
     const dir = pricingSortDir === 'asc' ? 1 : -1;
     let cmp = 0;
     if (pricingSortBy === 'serviceType') {
       cmp = (a.serviceType || 'Limpeza').localeCompare(b.serviceType || 'Limpeza', 'pt-BR', { sensitivity: 'base', numeric: true });
     } else if (pricingSortBy === 'name') {
       cmp = (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
     } else if (pricingSortBy === 'pricingMode') {
       const modeA = (a.pricingMode || (a.value === 'carpete' ? 'm2' : 'unitario')) === 'm2' ? 'm²' : 'Unitário';
       const modeB = (b.pricingMode || (b.value === 'carpete' ? 'm2' : 'unitario')) === 'm2' ? 'm²' : 'Unitário';
       cmp = modeA.localeCompare(modeB, 'pt-BR', { sensitivity: 'base' });
     } else if (pricingSortBy === 'price') {
       cmp = (Number(a.unitPrice) || 0) - (Number(b.unitPrice) || 0);
     }
     if (cmp !== 0) return cmp * dir;
     return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
   })}
   rugs={[...(settings.rugPricing || [])].sort((a, b) => {
     const dir = rugSortDir === 'asc' ? 1 : -1;
     let cmp = 0;
     if (rugSortBy === 'name') {
       cmp = (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
     } else if (rugSortBy === 'pricePerM2') {
       cmp = (Number(a.pricePerSqm) || 0) - (Number(b.pricePerSqm) || 0);
     }
     if (cmp !== 0) return cmp * dir;
     return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
   })}
   settings={settings}
 />
 </div>
 );
}

