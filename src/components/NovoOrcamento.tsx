import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { isTapeteItem } from '../utils/itemRules';
import { db } from '../lib/db';
import { useClients } from '../hooks/useClients';
import { useServices } from '../hooks/useServices';
import { useTeam } from '../hooks/useTeam';
import { Service, ServiceType, ItemTypePricing } from '../types';
import { Button } from '../components/ui/Button';
import { Input, CurrencyInput, NumericInput } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { SearchableSelect } from '../components/ui/SearchableSelect';
import { useSettings, DEFAULT_ITEM_TYPE_PRICING, DEFAULT_SERVICE_TYPES } from '../contexts/SettingsContext';
import { formatPhone, formatCEP, formatCurrency } from '../utils/formatters';
import { calculateTravelEstimate, calculateTravelEstimateSync, TravelEstimateResult } from '../utils/calculators';
import { servicesHaveTimeConflict } from '../utils/scheduleConflicts';
import { generateRugCode } from '../utils/itemRules';
import { Search, Plus, Trash2, Calendar as CalendarIcon, Clock, BadgeDollarSign, MapPin, Percent, Sparkles, CheckCircle2 } from 'lucide-react';
import { format, addDays, differenceInHours } from 'date-fns';
import { cn } from '../lib/utils';

const serviceSchema = z.object({
  client_id: z.union([z.number(), z.string()]).transform(v => Number(v)).refine(v => !isNaN(v) && v > 0, 'Selecione um cliente'),
  team_member_id: z.string().nullable().optional(),
  type: z.string().optional(),
  scheduled_at_date: z.string().optional(),
  scheduled_at_time: z.string().optional(),
  duration: z.union([z.number(), z.string()]).transform(v => Number(v) || 2).optional(),
  save_as_orcamento: z.boolean().optional().default(false),
  items: z.array(z.object({
    _rowId: z.string().optional(),
    description: z.string().optional(),
    type: z.string().min(1, 'Selecione a Descrição do Tipo de Item'),
    quantity: z.union([z.number(), z.string()]).transform(v => {
      const parsed = typeof v === 'number' ? v : parseInt(String(v), 10);
      return !isNaN(parsed) && parsed > 0 ? parsed : 1;
    }).optional(),
    pricing_mode: z.enum(['unitario', 'm2']).optional(),
    unit_price: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : (parseFloat(String(v).replace(',', '.')) || 0)).optional(),
    service_type: z.string().min(1, 'Selecione o Tipo de Serviço'),
    fabric_type: z.string().optional(),
    width: z.union([z.string(), z.number()]).optional(),
    length: z.union([z.string(), z.number()]).optional(),
    dirt_level: z.string().optional(),
    price: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : (parseFloat(String(v).replace(',', '.')) || 0)).optional(),
    observations: z.string().optional(),
    on_site_wash: z.boolean().optional()
  }).superRefine((item, ctx) => {
    if (item.type === 'tapete' && !(item.fabric_type || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fabric_type'],
        message: 'Selecione a Descrição do Tipo de Item (Tecido)',
      });
    }
  })).min(1, 'Adicione ao menos um item'),
  discount: z.union([z.number(), z.string()]).transform(v => Number(v) || 0).nullable().optional(),
  discount_percent: z.union([z.number(), z.string()]).transform(v => {
    const parsed = typeof v === 'number' ? v : parseFloat(String(v || '').replace(',', '.'));
    if (isNaN(parsed) || parsed < 0) return 0;
    return Math.min(100, parsed);
  }).nullable().optional(),
  travel_fee: z.union([z.number(), z.string()]).transform(v => Number(v) || 0).nullable().optional(),
  include_parking_fee: z.boolean().optional().default(false),
  internal_notes: z.string().optional(),
  technician_notes: z.string().optional(),
});

type ServiceFormData = z.infer<typeof serviceSchema>;

interface NovoOrcamentoProps {
 onSuccess: () => void;
 onCancel: () => void;
 initialDate?: Date;
 initialClient?: any;
 preSelectedTime?: string;
 initialService?: Service;
 onlyOrcamento?: boolean;
 duplicateAsNew?: boolean;
 initialItemType?: string;
}

export default function NovoOrcamento({ onSuccess, onCancel, initialDate, initialClient, preSelectedTime, initialService, onlyOrcamento = false, duplicateAsNew = false, initialItemType }: NovoOrcamentoProps) {
 const { clients } = useClients();
 const { addService, updateService, services } = useServices();
 const { team } = useTeam();
 const { settings, updateSettings } = useSettings();
 const [selectedClient, setSelectedClient] = useState<any>(initialClient || null);
 const [clientSearch, setClientSearch] = useState('');
 const [showAllClientsDropdown, setShowAllClientsDropdown] = useState(false);
 const [highlightedClientIndex, setHighlightedClientIndex] = useState(-1);
 const [isChangingDate, setIsChangingDate] = useState(false);
 const [pendingSaveData, setPendingSaveData] = useState<ServiceFormData | null>(null);
 const [pendingNewCatalogEntries, setPendingNewCatalogEntries] = useState<{
   serviceTypes: string[];
   items: ItemTypePricing[];
   rugFabrics: { id: string; name: string; pricePerSqm: number }[];
 } | null>(null);
 const [isPersistingBudget, setIsPersistingBudget] = useState(false);
 const [travelEstimate, setTravelEstimate] = useState<TravelEstimateResult | null>(null);
 const itemsListRef = useRef<HTMLDivElement>(null);
 const clientSearchInputRef = useRef<HTMLInputElement>(null);
 const clientSearchContainerRef = useRef<HTMLDivElement>(null);
 const clientDropdownRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
   if (!selectedClient && !initialClient && !initialService) {
     const timer = setTimeout(() => {
       const formEl = clientSearchInputRef.current?.closest('form');
       const activeEl = document.activeElement;
       if (!formEl || !activeEl || !formEl.contains(activeEl)) {
         clientSearchInputRef.current?.focus();
       }
     }, 60);
     return () => clearTimeout(timer);
   }
 }, [selectedClient, initialClient, initialService]);

 useEffect(() => {
   const handleClickOutside = (event: MouseEvent) => {
     if (
       clientSearchContainerRef.current &&
       !clientSearchContainerRef.current.contains(event.target as Node)
     ) {
       setShowAllClientsDropdown(false);
       setHighlightedClientIndex(-1);
     }
   };
   document.addEventListener('mousedown', handleClickOutside);
   return () => document.removeEventListener('mousedown', handleClickOutside);
 }, []);

 const todayStr = format(new Date(), 'yyyy-MM-dd');
 const initialDateStr = initialService 
 ? format(new Date(initialService.scheduled_at), 'yyyy-MM-dd') 
 : (initialDate 
 ? (format(initialDate, 'yyyy-MM-dd') < todayStr ? todayStr : format(initialDate, 'yyyy-MM-dd')) 
 : todayStr);

 const isTapeteMode = initialItemType === 'tapete' && !initialService;

 const normalizeText = (val?: string) =>
   (val || '')
     .normalize('NFD')
     .replace(/[\u0300-\u036f]/g, '')
     .toLowerCase()
     .trim();

 const isLavagemTapeteService = (raw?: string) => {
   const norm = normalizeText(raw);
   return norm === 'lavagem_tapete' || norm === 'lavagem de tapete';
 };

 const slugifyTypeName = (name: string) =>
   name
     .normalize('NFD')
     .replace(/[\u0300-\u036f]/g, '')
     .toLowerCase()
     .trim()
     .replace(/[^a-z0-9]+/g, '_')
     .replace(/^_+|_+$/g, '') || `tipo_${Date.now()}`;

 const isTapeteCatalogEntry = (entry: { value?: string; name?: string }) => {
   const normName = normalizeText(entry.name || '');
   const normVal = (entry.value || '').toLowerCase().trim();
   return normVal === 'tapete' || normName === 'tapete' || normName === 'tapetes';
 };

 const itemTypeOptions = React.useMemo(() => {
   const raw = Array.isArray(settings.itemTypePricing)
     ? settings.itemTypePricing
     : DEFAULT_ITEM_TYPE_PRICING;
   return raw.filter(t => !isTapeteCatalogEntry(t));
 }, [settings.itemTypePricing]);

 // Tipos de Serviço disponíveis para seleção no orçamento: todos os cadastrados na Tabela de Preços
 // (serviceTypes + Cadastro de Tipos de Serviço e Itens) + Lavagem de Tapete (Preços de Tapetes por m²)
 const serviceTypeSelectOptions = React.useMemo(() => {
   const map = new Map<string, string>();
   const configuredTypes = Array.isArray(settings.serviceTypes)
     ? settings.serviceTypes
     : DEFAULT_SERVICE_TYPES;
   configuredTypes.forEach(raw => {
     const trimmed = (raw || '').trim();
     const key = normalizeText(trimmed);
     if (key && !map.has(key)) {
       map.set(key, trimmed);
     }
   });
   itemTypeOptions.forEach(item => {
     const label = (item.serviceType || 'Limpeza').trim();
     const key = normalizeText(label);
     if (key && !map.has(key)) {
       map.set(key, label);
     }
   });
   const catalogTypes = Array.from(map.values())
     .map(label => ({ value: label, label }));

   return [
     ...catalogTypes,
     { value: 'lavagem_tapete', label: 'Lavagem de Tapete (Tapetes m²)' },
   ].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base', numeric: true }));
 }, [itemTypeOptions, settings.serviceTypes]);

 const getItemsForServiceType = (serviceTypeVal?: string) => {
   const normTarget = normalizeText(serviceTypeVal);
   const list = !normTarget
     ? itemTypeOptions
     : itemTypeOptions.filter(
         item => normalizeText(item.serviceType || 'Limpeza') === normTarget
       );
   return [...list].sort((a, b) =>
     a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base', numeric: true })
   );
 };

 const getItemTypeConfig = (typeValue?: string) =>
   itemTypeOptions.find(t => t.value === typeValue);

 const getItemPricingMode = (typeValue?: string, explicitMode?: string): 'unitario' | 'm2' => {
   if (typeValue === 'tapete') return 'm2';
   if (explicitMode === 'm2' || explicitMode === 'unitario') return explicitMode;
   const cfg = getItemTypeConfig(typeValue);
   if (cfg?.pricingMode) return cfg.pricingMode;
   return typeValue === 'carpete' ? 'm2' : 'unitario';
 };

 const getDefaultItemFromCatalog = (preferTapete: boolean) => {
   const rowId = `row_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
   if (preferTapete) {
     return {
       _rowId: rowId,
       description: '',
       type: 'tapete',
       quantity: 1,
       pricing_mode: 'm2' as const,
       unit_price: 0,
       service_type: 'lavagem_tapete',
       dirt_level: 'medio',
       price: 0,
       width: '',
       length: '',
       fabric_type: '',
       observations: ''
     };
   }

   return {
     _rowId: rowId,
     description: '',
     type: '',
     quantity: 1,
     pricing_mode: 'unitario' as const,
     unit_price: 0,
     service_type: '',
     dirt_level: 'medio',
     price: 0,
     width: '',
     length: '',
     fabric_type: '',
     observations: ''
   };
 };

 const mapExistingServiceItemToForm = (it: any, idx = 0) => {
   const isTapete = it.type === 'tapete';
   const matchedCfg = !isTapete ? getItemTypeConfig(it.type) : undefined;
   const matchedRug = isTapete && it.fabric_type
     ? (settings.rugPricing || []).find(r => r.name === it.fabric_type)
     : undefined;

   const mode: 'unitario' | 'm2' = isTapete
     ? 'm2'
     : (matchedCfg?.pricingMode || (it.width && it.length ? 'm2' : (it.type === 'carpete' ? 'm2' : 'unitario')));

   const resolvedServiceType = isTapete
     ? 'lavagem_tapete'
     : (matchedCfg?.serviceType || (
         normalizeText(it.service_type) === 'limpeza'
           ? 'Limpeza'
           : normalizeText(it.service_type) === 'impermeabilizacao'
             ? 'Impermeabilização'
             : (it.service_type || initialService?.type || 'Limpeza')
       ));

   const resolvedUnitPrice = it.unit_price !== undefined
     ? Number(it.unit_price)
     : isTapete
       ? (matchedRug?.pricePerSqm || 0)
       : (matchedCfg?.unitPrice ?? (Number(it.price) || 0));

   return {
     _rowId: it.id ? `existing_${String(it.id)}` : `existing_${idx}_${Date.now()}`,
     id: it.id,
     rug_status: it.rug_status,
     rug_delivered_at: it.rug_delivered_at,
     return_reason: it.return_reason,
     description: it.description || matchedCfg?.name || '',
     type: it.type || (isTapeteMode ? 'tapete' : (itemTypeOptions[0]?.value || 'estofado')),
     quantity: it.quantity && it.quantity > 0 ? it.quantity : 1,
     pricing_mode: mode,
     unit_price: resolvedUnitPrice,
     service_type: resolvedServiceType,
     dirt_level: it.dirt_level || 'medio',
     price: it.price || 0,
     width: it.width !== undefined ? String(it.width) : '',
     length: it.length !== undefined ? String(it.length) : '',
     fabric_type: it.fabric_type || '',
     observations: it.observations || '',
     on_site_wash: Boolean((it as any).on_site_wash)
   };
 };

 const initialTravelFeeValue = initialService?.extra_fees?.find(f => f.name === 'Deslocamento')?.value ?? 0;
 const initialParkingFeeEntry = initialService?.extra_fees?.find(f => f.name?.toLowerCase().includes('estacionamento'));
 const initialParkingFeeValue = Number(initialParkingFeeEntry?.value ?? 0) || 0;
 const initialIncludeParkingFee = initialParkingFeeValue > 0;
 const configuredParkingFee = Math.max(0, Number(settings.parkingFee) || 0);
 const effectiveParkingFee = (!duplicateAsNew && initialParkingFeeValue > 0) ? initialParkingFeeValue : configuredParkingFee;

 const initialDiscountPercentValue = (() => {
   if (initialService?.discount_percent !== undefined && initialService.discount_percent !== null) {
     return initialService.discount_percent;
   }
   if (initialService && initialService.discount > 0) {
     const itemsSub = (initialService.items || []).reduce((acc, it) => acc + (Number(it.price) || 0), 0);
     if (itemsSub > 0) {
       return Math.min(100, Number(((initialService.discount / itemsSub) * 100).toFixed(2)));
     }
   }
   return 0;
 })();

 const { register, control, handleSubmit, watch, setValue, getValues, setError, clearErrors, setFocus, formState: { errors } } = useForm<ServiceFormData>({
 resolver: zodResolver(serviceSchema) as any,
 defaultValues: {
 client_id: initialClient?.id || initialService?.client_id || undefined,
 type: initialService?.type || (isTapeteMode ? 'lavagem' : 'limpeza'),
 items: initialService?.items?.map(mapExistingServiceItemToForm) || [getDefaultItemFromCatalog(isTapeteMode)],
 discount: initialService?.discount || 0,
 discount_percent: initialDiscountPercentValue,
 travel_fee: initialTravelFeeValue,
 include_parking_fee: initialIncludeParkingFee,
 scheduled_at_date: initialDateStr,
 scheduled_at_time: initialService ? format(new Date(initialService.scheduled_at), 'HH:mm') : (preSelectedTime || (initialDate ? '09:05' : '09:00')),
 duration: initialService?.duration || 2,
 save_as_orcamento: onlyOrcamento ? true : (initialService ? (initialService.status === 'orcamento') : false),
 team_member_id: initialService?.team_member_id ? String(initialService.team_member_id) : "",
 internal_notes: duplicateAsNew
   ? (initialService?.internal_notes || '')
       .split('\n')
       .filter(line => !/^\[(Confirmado|Originado|Desmembr|ITENS|SERVIÇO CANCELADO|OBSERVAÇÕES|Tapetes confirmados|Itens confirmados)/i.test(line.trim()))
       .join('\n')
       .trim()
   : (initialService?.internal_notes || ''),
 technician_notes: initialService?.technician_notes || '',
 }
 });

 useEffect(() => {
 if (onlyOrcamento) {
 setValue('save_as_orcamento', true);
 }
 }, [onlyOrcamento, setValue]);

 useEffect(() => {
 if (isTapeteMode) {
 setValue('type', 'lavagem');
 }
 }, [isTapeteMode, setValue]);

  const watchedType = watch('type');

 useEffect(() => {
 if (initialClient) {
 setSelectedClient(initialClient);
 setValue('client_id', initialClient.id);
 } else if (initialService && clients.length > 0) {
 const client = clients.find(c => String(c.id) === String(initialService.client_id));
 if (client) {
 setSelectedClient(client);
 setValue('client_id', client.id!);
 const savedTravelFee = initialService.extra_fees?.find(f => f.name === 'Deslocamento')?.value ?? 0;
 setValue('travel_fee', savedTravelFee);
 const savedParkingFee = initialService.extra_fees?.find(f => f.name?.toLowerCase().includes('estacionamento'))?.value ?? 0;
 setValue('include_parking_fee', Number(savedParkingFee) > 0);
 }
 }
 }, [initialClient, initialService, clients, setValue]);

 const { fields, prepend, remove } = useFieldArray({
 control,
 name: 'items'
 });

 const recalcItemFinalPrice = (
   index: number,
   overrides?: {
     pricing_mode?: 'unitario' | 'm2';
     unit_price?: number;
     quantity?: number;
     width?: string | number;
     length?: string | number;
     type?: string;
     fabric_type?: string;
   }
 ) => {
   const current = getValues(`items.${index}`);
   if (!current) return;

   const itemType = overrides?.type ?? current.type;
   const mode = overrides?.pricing_mode ?? getItemPricingMode(itemType, current.pricing_mode);
   const rate = overrides?.unit_price !== undefined ? overrides.unit_price : (Number(current.unit_price) || 0);

   if (mode === 'unitario') {
     const qty = Math.max(1, Number(overrides?.quantity ?? current.quantity) || 1);
     const nextPrice = rate > 0 ? Number((qty * rate).toFixed(2)) : 0;
     setValue(`items.${index}.price`, nextPrice, { shouldDirty: true });
     return;
   }

   const wRaw = overrides?.width !== undefined ? overrides.width : current.width;
   const lRaw = overrides?.length !== undefined ? overrides.length : current.length;
   const w = parseFloat(String(wRaw || '').replace(',', '.'));
   const l = parseFloat(String(lRaw || '').replace(',', '.'));
   const hasDims = !isNaN(w) && !isNaN(l) && w > 0 && l > 0;

   if (hasDims && rate > 0) {
     setValue(`items.${index}.price`, Number((w * l * rate).toFixed(2)), { shouldDirty: true });
   } else {
     setValue(`items.${index}.price`, 0, { shouldDirty: true });
   }

   if (itemType === 'tapete') {
     const fab = (overrides?.fabric_type !== undefined ? overrides.fabric_type : current.fabric_type || '').trim();
     const fabDisplay = fab ? (/^tapete\b/i.test(fab) ? fab : `Tapete ${fab}`) : '';
     if (fabDisplay && hasDims) {
       setValue(`items.${index}.description`, `${fabDisplay} - ${w}x${l}m`, { shouldDirty: true });
     } else if (fabDisplay) {
       setValue(`items.${index}.description`, fabDisplay, { shouldDirty: true });
     }
   }
 };

 const handleServiceTypeChange = (index: number, newServiceType: string, committed = false) => {
   const prevServiceType = getValues(`items.${index}.service_type`) || '';
   const prevWasTapete = isLavagemTapeteService(prevServiceType);
   const nextIsTapete = isLavagemTapeteService(newServiceType);

   setValue(`items.${index}.service_type`, newServiceType, { shouldDirty: true });
   if (newServiceType.trim()) clearErrors(`items.${index}.service_type`);

   if (!newServiceType.trim()) {
     setValue(`items.${index}.type`, '', { shouldDirty: true });
     setValue(`items.${index}.description`, '', { shouldDirty: true });
     setValue(`items.${index}.fabric_type`, '', { shouldDirty: true });
     setValue(`items.${index}.pricing_mode`, 'unitario', { shouldDirty: true });
     setValue(`items.${index}.unit_price`, 0, { shouldDirty: true });
     setValue(`items.${index}.price`, 0, { shouldDirty: true });
     return;
   }

   if (nextIsTapete) {
     setValue(`items.${index}.type`, 'tapete', { shouldDirty: true });
     setValue(`items.${index}.description`, '', { shouldDirty: true });
     setValue(`items.${index}.pricing_mode`, 'm2', { shouldDirty: true });
     setValue(`items.${index}.fabric_type`, '', { shouldDirty: true });
     setValue(`items.${index}.unit_price`, 0, { shouldDirty: true });
     setValue(`items.${index}.price`, 0, { shouldDirty: true });
     if (committed) {
       setTimeout(() => {
         const nextInput = itemsListRef.current?.querySelector<HTMLElement>(`[name="items.${index}.fabric_type"]`);
         nextInput?.focus();
       }, 20);
     }
     return;
   }

   if (prevWasTapete) {
     setValue(`items.${index}.type`, '', { shouldDirty: true });
     setValue(`items.${index}.description`, '', { shouldDirty: true });
     setValue(`items.${index}.fabric_type`, '', { shouldDirty: true });
     setValue(`items.${index}.pricing_mode`, 'unitario', { shouldDirty: true });
     setValue(`items.${index}.unit_price`, 0, { shouldDirty: true });
     setValue(`items.${index}.price`, 0, { shouldDirty: true });
   } else {
     const currentTypeVal = getValues(`items.${index}.type`) || '';
     const currentCatalogCfg = getItemTypeConfig(currentTypeVal);
     if (
       currentCatalogCfg &&
       normalizeText(currentCatalogCfg.serviceType || 'Limpeza') !== normalizeText(newServiceType)
     ) {
       setValue(`items.${index}.type`, '', { shouldDirty: true });
       setValue(`items.${index}.description`, '', { shouldDirty: true });
       setValue(`items.${index}.pricing_mode`, 'unitario', { shouldDirty: true });
       setValue(`items.${index}.unit_price`, 0, { shouldDirty: true });
       setValue(`items.${index}.price`, 0, { shouldDirty: true });
     }
   }

   if (committed) {
     setTimeout(() => {
       const nextInput = itemsListRef.current?.querySelector<HTMLElement>(`[name="items.${index}.type"]`);
       nextInput?.focus();
     }, 20);
   }
 };

 const handleItemTypeChange = (index: number, newTypeValue: string) => {
   if (!newTypeValue.trim()) {
     setValue(`items.${index}.type`, '', { shouldDirty: true });
     setValue(`items.${index}.description`, '', { shouldDirty: true });
     setValue(`items.${index}.unit_price`, 0, { shouldDirty: true });
     setValue(`items.${index}.price`, 0, { shouldDirty: true });
     return;
   }

   const currentServiceType = (getValues(`items.${index}.service_type`) || '').trim();
   const matched =
     getItemTypeConfig(newTypeValue) ||
     itemTypeOptions.find(t => {
       const sameName = normalizeText(t.name) === normalizeText(newTypeValue);
       if (!sameName) return false;
       if (!currentServiceType) return true;
       return normalizeText(t.serviceType || 'Limpeza') === normalizeText(currentServiceType);
     });

   if (matched) {
     const mode: 'unitario' | 'm2' = matched.pricingMode || (matched.value === 'carpete' ? 'm2' : 'unitario');
     const rate = matched.unitPrice || 0;

     setValue(`items.${index}.type`, matched.value, { shouldDirty: true });
     clearErrors(`items.${index}.type`);
     setValue(`items.${index}.description`, matched.name, { shouldDirty: true });
     if (matched.serviceType) {
       setValue(`items.${index}.service_type`, matched.serviceType, { shouldDirty: true });
       clearErrors(`items.${index}.service_type`);
     }
     setValue(`items.${index}.pricing_mode`, mode, { shouldDirty: true });
     setValue(`items.${index}.unit_price`, rate, { shouldDirty: true });
     recalcItemFinalPrice(index, {
       type: matched.value,
       pricing_mode: mode,
       unit_price: rate,
     });
     return;
   }

   // Novo item digitado livremente (ainda não existe na Tabela de Preços)
   setValue(`items.${index}.type`, newTypeValue, { shouldDirty: true });
   clearErrors(`items.${index}.type`);
   setValue(`items.${index}.description`, newTypeValue, { shouldDirty: true });
 };

 const handlePricingModeChange = (index: number, newMode: 'unitario' | 'm2') => {
   setValue(`items.${index}.pricing_mode`, newMode, { shouldDirty: true });
   recalcItemFinalPrice(index, { pricing_mode: newMode });
 };

 const handleUnitPriceChange = (index: number, newUnitPrice: number) => {
   setValue(`items.${index}.unit_price`, newUnitPrice, { shouldDirty: true });
   recalcItemFinalPrice(index, { unit_price: newUnitPrice });
 };

 const handleQuantityChange = (index: number, rawVal: string) => {
   const parsed = parseInt(rawVal, 10);
   const qty = !isNaN(parsed) && parsed > 0 ? parsed : 1;
   recalcItemFinalPrice(index, { quantity: qty });
 };

 const handleAddItem = () => {
   const baseItem = getDefaultItemFromCatalog(isTapeteMode);

   prepend(baseItem, { shouldFocus: false });

   setTimeout(() => {
     if (itemsListRef.current) {
       itemsListRef.current.scrollTop = 0;
     }
     const targetFieldName = isTapeteMode ? 'items.0.fabric_type' : 'items.0.service_type';
     setFocus(targetFieldName as any);
     const nextField = itemsListRef.current?.querySelector<HTMLElement>(`[name="${targetFieldName}"]`);
     if (nextField && document.activeElement !== nextField) {
       nextField.focus();
     }
   }, 30);
 };

 const watchedItems = watch('items') || [];
 const watchedDiscountPercent = watch('discount_percent') ?? 0;
 const watchedTravelFee = watch('travel_fee') ?? 0;
 const watchedIncludeParkingFee = watch('include_parking_fee') ?? false;

  const handleRugCalc = (index: number, fieldName: 'width' | 'length' | 'fabric_type', val: string) => {
    if (fieldName === 'fabric_type') {
      const pricingObj = (settings.rugPricing || []).find(
        r => normalizeText(r.name) === normalizeText(val)
      );
      const resolvedFabric = pricingObj ? pricingObj.name : val;
      setValue(`items.${index}.fabric_type`, resolvedFabric, { shouldDirty: true });
      if (resolvedFabric.trim()) clearErrors(`items.${index}.fabric_type`);
      if (pricingObj) {
        const rate = pricingObj.pricePerSqm;
        setValue(`items.${index}.unit_price`, rate, { shouldDirty: true });
        recalcItemFinalPrice(index, {
          type: 'tapete',
          pricing_mode: 'm2',
          fabric_type: resolvedFabric,
          unit_price: rate,
        });
      } else {
        const existingRate = Number(getValues(`items.${index}.unit_price`)) || 0;
        recalcItemFinalPrice(index, {
          type: 'tapete',
          pricing_mode: 'm2',
          fabric_type: resolvedFabric,
          unit_price: existingRate,
        });
      }
      return;
    }

    recalcItemFinalPrice(index, {
      [fieldName]: val,
    });
  };

 const filteredClients = clients
   .filter(c => {
     if (c.archived === true) return false;
     const term = clientSearch.trim().toLowerCase();
     if (!term) return true;
     return (
       c.name.toLowerCase().includes(term) ||
       (c.phone || '').includes(clientSearch.trim()) ||
       (c.social_handle || '').toLowerCase().includes(term)
     );
   })
   .sort((a, b) =>
     (a.name || '').localeCompare(b.name || '', 'pt-BR', {
       sensitivity: 'base',
       numeric: true,
     })
   );

 const isClientDropdownOpen = clientSearch.length > 0 || showAllClientsDropdown;

 useEffect(() => {
   if (highlightedClientIndex >= 0 && clientDropdownRef.current) {
     const highlightedEl = clientDropdownRef.current.querySelector<HTMLElement>(
       `[data-client-option-index="${highlightedClientIndex}"]`
     );
     highlightedEl?.scrollIntoView({ block: 'nearest' });
   }
 }, [highlightedClientIndex]);

 const handleClientInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
   if (e.key === 'ArrowDown') {
     e.preventDefault();
     if (!isClientDropdownOpen) {
       setShowAllClientsDropdown(true);
       setHighlightedClientIndex(filteredClients.length > 0 ? 0 : -1);
     } else if (filteredClients.length > 0) {
       setHighlightedClientIndex(prev => (prev < filteredClients.length - 1 ? prev + 1 : 0));
     }
   } else if (e.key === 'ArrowUp') {
     if (isClientDropdownOpen && filteredClients.length > 0) {
       e.preventDefault();
       setHighlightedClientIndex(prev => (prev > 0 ? prev - 1 : filteredClients.length - 1));
     }
   } else if (e.key === 'Enter') {
     if (isClientDropdownOpen && filteredClients.length > 0) {
       const targetIdx = highlightedClientIndex >= 0 ? highlightedClientIndex : 0;
       const targetClient = filteredClients[targetIdx];
       if (targetClient) {
         e.preventDefault();
         handleSelectClient(targetClient);
       }
     }
   } else if (e.key === 'Escape') {
     if (isClientDropdownOpen) {
       e.preventDefault();
       e.stopPropagation();
       setShowAllClientsDropdown(false);
       setHighlightedClientIndex(-1);
     }
   }
 };

 const calculateTotals = () => {
 const subtotal = watchedItems.reduce((acc, item) => acc + (Number(item?.price) || 0), 0);
 const travelFee = typeof watchedTravelFee === 'number' ? watchedTravelFee : (Number(watchedTravelFee) || 0);
 const parkingFee = watchedIncludeParkingFee ? effectiveParkingFee : 0;
 const otherFeesTotal = !duplicateAsNew && Array.isArray(initialService?.extra_fees)
   ? initialService.extra_fees
       .filter(f => f?.name && !f.name.toLowerCase().includes('deslocamento') && !f.name.toLowerCase().includes('estacionamento'))
       .reduce((acc, f: any) => acc + Number(f.value ?? f.amount ?? 0), 0)
   : 0;
 const grossTotal = subtotal + travelFee + parkingFee + otherFeesTotal;
 const parsedPercent = typeof watchedDiscountPercent === 'number'
 ? watchedDiscountPercent
 : (parseFloat(String(watchedDiscountPercent || '').replace(',', '.')) || 0);
 const discountPercent = Math.min(100, Math.max(0, isNaN(parsedPercent) ? 0 : parsedPercent));
 const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2));
 const total = Number((Math.max(0, subtotal - discountAmount) + travelFee + parkingFee + otherFeesTotal).toFixed(2));
 return { subtotal, travelFee, parkingFee, otherFeesTotal, grossTotal, discountPercent, discountAmount, total };
 };

 const totals = calculateTotals();
 const isEditingScheduled = initialService && !duplicateAsNew && initialService.status !== 'orcamento';

 useEffect(() => {
   let cancelled = false;
   const clientCep = selectedClient?.cep || '';
   const baseCep = settings.baseCep || '';
   if (!clientCep || !baseCep) {
     setTravelEstimate(null);
     return;
   }

   // Exibe imediatamente ao selecionar o cliente (síncrono, sem atraso)
   const immediateEstimate = calculateTravelEstimateSync(
     clientCep,
     baseCep,
     settings.freeRadiusKm,
     settings.travelFee,
     settings.travelPricePerKm ?? 0
   );
   setTravelEstimate(immediateEstimate);

   // Refina silenciosamente com coordenadas oficiais se disponíveis (sem alterar o campo Deslocamento)
   calculateTravelEstimate(
     clientCep,
     baseCep,
     settings.freeRadiusKm,
     settings.travelFee,
     settings.travelPricePerKm ?? 0
   ).then(result => {
     if (cancelled) return;
     setTravelEstimate(result);
   });

   return () => {
     cancelled = true;
   };
 }, [selectedClient?.cep, settings.baseCep, settings.freeRadiusKm, settings.travelFee, settings.travelPricePerKm]);

 const handleSelectClient = (client: any) => {
 setSelectedClient(client);
 setValue('client_id', client.id);
 setClientSearch('');
 setShowAllClientsDropdown(false);
 setHighlightedClientIndex(-1);
 const immediateEstimate = calculateTravelEstimateSync(
   client?.cep || '',
   settings.baseCep || '',
   settings.freeRadiusKm,
   settings.travelFee,
   settings.travelPricePerKm ?? 0
 );
 setTravelEstimate(immediateEstimate);
 };

 const detectNewCatalogEntries = (data: ServiceFormData) => {
   const baseServiceTypes = Array.isArray(settings.serviceTypes)
     ? settings.serviceTypes
     : DEFAULT_SERVICE_TYPES;
   const existingServiceTypeKeys = new Set<string>([
     ...baseServiceTypes.map(st => normalizeText(st)),
     ...itemTypeOptions.map(it => normalizeText(it.serviceType || 'Limpeza')),
   ].filter(Boolean));
   const existingItemSlugs = new Set<string>(itemTypeOptions.map(it => it.value));
   const existingRugNames = new Set<string>(
     (settings.rugPricing || []).map(r => normalizeText(r.name)).filter(Boolean)
   );

   const newServiceTypes: string[] = [];
   const addedServiceTypeKeys = new Set<string>();
   const newItems: ItemTypePricing[] = [];
   const addedItemCompositeKeys = new Set<string>();
   const newRugFabrics: { id: string; name: string; pricePerSqm: number }[] = [];
   const addedRugKeys = new Set<string>();

   const nowTs = Date.now();

   data.items.forEach((item, idx) => {
     const rawServiceType = (item.service_type || '').trim();
     const rawType = (item.type || '').trim();
     const rawFabric = (item.fabric_type || '').trim();
     const isTapete = rawType === 'tapete' || isLavagemTapeteService(rawServiceType);
     const mode = getItemPricingMode(rawType, item.pricing_mode);
     const qty = mode === 'unitario' ? Math.max(1, Number(item.quantity) || 1) : 1;
     const w = item.width ? parseFloat(String(item.width).replace(',', '.')) : 0;
     const l = item.length ? parseFloat(String(item.length).replace(',', '.')) : 0;
     const explicitUnitPrice = Number(item.unit_price) || 0;
     const finalPrice = Number(item.price) || 0;

     let inferredUnitPrice = explicitUnitPrice;
     if (inferredUnitPrice <= 0 && finalPrice > 0) {
       if (mode === 'm2' && !isNaN(w) && !isNaN(l) && w > 0 && l > 0) {
         inferredUnitPrice = Number((finalPrice / (w * l)).toFixed(2));
       } else if (mode === 'unitario') {
         inferredUnitPrice = Number((finalPrice / qty).toFixed(2));
       }
     }

     if (isTapete) {
       if (rawFabric) {
         const fabKey = normalizeText(rawFabric);
         if (fabKey && !existingRugNames.has(fabKey) && !addedRugKeys.has(fabKey)) {
           addedRugKeys.add(fabKey);
           newRugFabrics.push({
             id: `${nowTs}_rug_${idx}`,
             name: rawFabric,
             pricePerSqm: inferredUnitPrice,
           });
         }
       }
       return;
     }

     const normServiceKey = normalizeText(rawServiceType);
     if (
       rawServiceType &&
       normServiceKey &&
       !existingServiceTypeKeys.has(normServiceKey) &&
       !addedServiceTypeKeys.has(normServiceKey)
     ) {
       addedServiceTypeKeys.add(normServiceKey);
       newServiceTypes.push(rawServiceType);
     }

     if (!rawType) return;

     // Se corresponde a um item já cadastrado pelo slug ou pelo par (Tipo de Serviço + Descrição do Item), não é novo
     const matchedBySlug = getItemTypeConfig(rawType);
     const matchedByNameAndService = itemTypeOptions.find(
       existing =>
         normalizeText(existing.name) === normalizeText(rawType) &&
         normalizeText(existing.serviceType || 'Limpeza') === normServiceKey
     );

     if (
       !matchedBySlug &&
       !matchedByNameAndService &&
       !isTapeteCatalogEntry({ name: rawType, value: slugifyTypeName(rawType) })
     ) {
       const compositeKey = `${normServiceKey}::${normalizeText(rawType)}`;
       if (!addedItemCompositeKeys.has(compositeKey)) {
         addedItemCompositeKeys.add(compositeKey);
         const resolvedServiceType = rawServiceType || 'Limpeza';
         const baseSlug = slugifyTypeName(`${resolvedServiceType}_${rawType}`);
         let uniqueSlug = baseSlug;
         if (existingItemSlugs.has(uniqueSlug)) {
           uniqueSlug = `${baseSlug}_${nowTs}_${idx}`;
         }
         existingItemSlugs.add(uniqueSlug);
         newItems.push({
           id: `${nowTs}_item_${idx}`,
           value: uniqueSlug,
           serviceType: resolvedServiceType,
           name: rawType,
           pricingMode: mode,
           unitPrice: inferredUnitPrice,
         });
       }
     }
   });

   return {
     serviceTypes: newServiceTypes,
     items: newItems,
     rugFabrics: newRugFabrics,
   };
 };

 const persistBudget = async (
   data: ServiceFormData,
   catalogToRegister: {
     serviceTypes: string[];
     items: ItemTypePricing[];
     rugFabrics: { id: string; name: string; pricePerSqm: number }[];
   } | null
 ) => {
   setIsPersistingBudget(true);
   try {
     const registeredSlugLookup = new Map<string, ItemTypePricing>();
     if (catalogToRegister) {
       const hasNewTypes = catalogToRegister.serviceTypes.length > 0;
       const hasNewItems = catalogToRegister.items.length > 0;
       const hasNewRugs = catalogToRegister.rugFabrics.length > 0;

       if (hasNewTypes || hasNewItems || hasNewRugs) {
         const patch: Partial<typeof settings> = {};

         if (hasNewTypes) {
           const baseServiceTypes = Array.isArray(settings.serviceTypes)
             ? settings.serviceTypes
             : DEFAULT_SERVICE_TYPES;
           const mergedMap = new Map<string, string>();
           [...baseServiceTypes, ...catalogToRegister.serviceTypes].forEach(st => {
             const trimmed = (st || '').trim();
             const key = normalizeText(trimmed);
             if (key && !mergedMap.has(key)) {
               mergedMap.set(key, trimmed);
             }
           });
           patch.serviceTypes = Array.from(mergedMap.values()).sort((a, b) =>
             a.localeCompare(b, 'pt-BR', { sensitivity: 'base', numeric: true })
           );
         }

         if (hasNewItems) {
           patch.itemTypePricing = [...itemTypeOptions, ...catalogToRegister.items];
           catalogToRegister.items.forEach(entry => {
             const key = `${normalizeText(entry.serviceType || 'Limpeza')}::${normalizeText(entry.name)}`;
             registeredSlugLookup.set(key, entry);
           });
         }

         if (hasNewRugs) {
           patch.rugPricing = [...(settings.rugPricing || []), ...catalogToRegister.rugFabrics];
         }

         await updateSettings(patch);
         toast.success('Novo(s) cadastro(s) salvo(s) na Tabela de Preços!');
       }
     }

     const isOrcamento = onlyOrcamento || data.save_as_orcamento;
     let scheduledAt = isOrcamento ? new Date() : (initialService ? new Date(initialService.scheduled_at) : new Date());
     const shouldUpdateDate = !isOrcamento && (!isEditingScheduled || isChangingDate);
     if (shouldUpdateDate && data.scheduled_at_date && data.scheduled_at_time) {
       const [year, month, day] = data.scheduled_at_date.split('-').map(Number);
       const [hours, minutes] = data.scheduled_at_time.split(':').map(Number);
       scheduledAt = new Date(year, month - 1, day, hours, minutes);
     }

     const rawPrimaryType = data.items.find(i => i.service_type)?.service_type || data.items[0]?.service_type || (isTapeteMode ? 'lavagem_tapete' : 'Limpeza');
     const normPrimary = normalizeText(rawPrimaryType);
     const primaryServiceType: ServiceType =
       isTapeteMode || isLavagemTapeteService(rawPrimaryType) || data.items.every(i => i.type === 'tapete')
         ? 'lavagem'
         : normPrimary === 'impermeabilizacao' || normPrimary === 'impermeabilizacao (blindagem)'
           ? 'impermeabilizacao'
           : 'limpeza';

     const allRugs = [
       ...(settings.rugPricing || []),
       ...(catalogToRegister?.rugFabrics || []),
     ];

     const existingRugCodes = new Set<string>(
       services
         .filter(s => duplicateAsNew || s.id !== initialService?.id)
         .flatMap(s => (s.items || []).map(it => it.rug_code).filter(Boolean) as string[])
     );
     let rugSeq = 1;

     const mappedItems = data.items.map((i, idx) => {
       const trimmedServiceType = (i.service_type || '').trim();
       const trimmedType = (i.type || '').trim();
       const isTapete = trimmedType === 'tapete' || isLavagemTapeteService(trimmedServiceType);
       const newlyRegisteredCfg = !isTapete
         ? registeredSlugLookup.get(`${normalizeText(trimmedServiceType || 'Limpeza')}::${normalizeText(trimmedType)}`)
         : undefined;
       const cfg = !isTapete ? (getItemTypeConfig(trimmedType) || newlyRegisteredCfg) : undefined;
       const mode = getItemPricingMode(trimmedType, i.pricing_mode);
       const qty = mode === 'unitario' ? Math.max(1, Number(i.quantity) || 1) : 1;
       const w = i.width ? parseFloat(String(i.width).replace(',', '.')) : undefined;
       const l = i.length ? parseFloat(String(i.length).replace(',', '.')) : undefined;
       const trimmedFabric = (i.fabric_type || '').trim();
       const rugObj = isTapete && trimmedFabric
         ? allRugs.find(r => normalizeText(r.name) === normalizeText(trimmedFabric))
         : undefined;
       const formUnitPrice = Number(i.unit_price);
       const baseUnitPrice = !isNaN(formUnitPrice) && formUnitPrice > 0
         ? formUnitPrice
         : (rugObj ? rugObj.pricePerSqm : (cfg?.unitPrice || undefined));
       const typeLabel = cfg?.name || trimmedType || 'Item';
       const fabricLabel = rugObj?.name || trimmedFabric;
       const fabricDisplay = fabricLabel
         ? (/^tapete\b/i.test(fabricLabel.trim()) ? fabricLabel.trim() : `Tapete ${fabricLabel.trim()}`)
         : 'Tapete';
       const autoDescription = isTapete
         ? (fabricLabel && w && l ? `${fabricDisplay} - ${w}x${l}m` : fabricDisplay)
         : mode === 'm2'
           ? (w && l ? `${typeLabel} - ${w}x${l}m` : typeLabel)
           : (qty > 1 ? `${qty}x ${typeLabel}` : typeLabel);
       const savedServiceType = isTapete
         ? 'lavagem'
         : ((trimmedServiceType || cfg?.serviceType || 'Limpeza').trim());

       const isOnSite = isTapete ? Boolean((i as any).on_site_wash) : undefined;
       const rawExistingCode = !duplicateAsNew && (i as any).rug_code ? String((i as any).rug_code) : undefined;
       const existingCode = rawExistingCode && !existingRugCodes.has(rawExistingCode) ? rawExistingCode : undefined;
       if (existingCode) existingRugCodes.add(existingCode);
       const orderRef = !duplicateAsNew && initialService?.id
         ? initialService.id
         : (services.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) + 1);
       const rugCode = isTapete && !isOnSite
         ? (existingCode || generateRugCode(existingRugCodes, { clientName: selectedClient?.name, orderNumber: orderRef, sequence: rugSeq++ }))
         : undefined;

       return {
         id: (!duplicateAsNew && (i as any).id) ? (i as any).id : Math.random().toString(36).substr(2, 9),
         description: autoDescription,
         type: isTapete ? 'tapete' : (cfg?.value || trimmedType),
         quantity: qty,
         unit_price: baseUnitPrice,
         service_type: savedServiceType,
         fabric_type: fabricLabel || 'Geral',
         dirt_level: (i.dirt_level as any) || 'medio',
         on_site_wash: isOnSite,
         rug_code: rugCode,
         price: Number(i.price || 0),
         width: w && !isNaN(w) ? w : undefined,
         length: l && !isNaN(l) ? l : undefined,
         observations: i.observations || '',
         ...(!duplicateAsNew && (i as any).rug_status ? { rug_status: (i as any).rug_status } : {}),
         ...(!duplicateAsNew && (i as any).rug_delivered_at ? { rug_delivered_at: (i as any).rug_delivered_at } : {}),
         ...(!duplicateAsNew && (i as any).return_reason ? { return_reason: (i as any).return_reason } : {}),
       };
     });

     const preservedOtherFees =
       !duplicateAsNew && Array.isArray(initialService?.extra_fees)
         ? initialService.extra_fees.filter(
             f =>
               f?.name &&
               !f.name.toLowerCase().includes('deslocamento') &&
               !f.name.toLowerCase().includes('estacionamento')
           )
         : [];
     const extraFees: { name: string; value: number }[] = [...preservedOtherFees];
     if (totals.travelFee > 0) {
       extraFees.push({ name: 'Deslocamento', value: totals.travelFee });
     }
     if (totals.parkingFee > 0) {
       extraFees.push({ name: 'Taxa de Estacionamento', value: totals.parkingFee });
     }

     if (initialService && !duplicateAsNew) {
       const nextStatus: Service['status'] = isOrcamento
         ? 'orcamento'
         : (initialService.status === 'orcamento' ? 'agendado' : initialService.status);
       const nextTeamMemberId = !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined;
       const candidateService = {
         id: Number(initialService.id),
         status: nextStatus,
         is_delivery: initialService.is_delivery,
         team_member_id: nextTeamMemberId,
         scheduled_at: scheduledAt,
         duration: data.duration || 2,
       };
       const hasConflict = !isOrcamento && Boolean(nextTeamMemberId) && services.some(s =>
         servicesHaveTimeConflict(candidateService, s)
       );

       await updateService(Number(initialService.id), {
         client_id: Number(data.client_id),
         team_member_id: nextTeamMemberId,
         type: primaryServiceType,
         items: mappedItems,
         total_price: totals.total,
         discount: totals.discountAmount,
         discount_percent: totals.discountPercent,
         duration: data.duration || 2,
         extra_fees: extraFees,
         travel_fee: totals.travelFee > 0 ? totals.travelFee : 0,
         status: nextStatus,
         scheduled_at: scheduledAt,
         has_conflict: hasConflict,
         expires_at: isOrcamento ? addDays(new Date(), settings.budgetExpirationDays ?? 15) : initialService.expires_at,
         originated_from_budget: initialService.originated_from_budget || isOrcamento || initialService.status === 'orcamento' ? true : undefined,
         budget_stage: isOrcamento
           ? (initialService.budget_stage === 'ja_aprovado' || initialService.budget_stage === 'liberado_agendamento' || initialService.budget_stage === 'orcamento_enviado'
               ? initialService.budget_stage
               : 'orcamento_por_enviar')
           : initialService.budget_stage,
         budget_sent_at: initialService.budget_sent_at,
         budget_edited: true,
         budget_edited_at: new Date(),
         internal_notes: data.internal_notes || '',
         technician_notes: !isOrcamento ? (data.technician_notes || '') : 'Não disponível para orçamentos',
       });

       // Remove apenas registros filhos ainda em orçamento ou aguardando coleta; preserva tapetes já em lavanderia/entrega/concluído
       let preservedActiveCount = 0;
       await db.transaction('rw', db.services, async () => {
         const oldLinkedChildren = await db.services
           .where('linked_upholstery_service_id')
           .equals(Number(initialService.id))
           .toArray();
         for (const child of oldLinkedChildren) {
           if (child.id) {
             if (child.status === 'orcamento' || child.status === 'aguardando_coleta') {
               await db.services.delete(child.id);
             } else {
               preservedActiveCount++;
             }
           }
         }
       });
       if (preservedActiveCount > 0) {
         toast('Tapetes já em lavanderia/entrega foram mantidos intactos no Kanban.', { icon: 'ℹ️' });
       }
     } else {
       const nextTeamMemberId = !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined;
       const candidateNew = {
         status: isOrcamento ? ('orcamento' as const) : ('agendado' as const),
         is_delivery: false,
         team_member_id: nextTeamMemberId,
         scheduled_at: scheduledAt,
         duration: data.duration || 2,
       };
       const onSiteItems = mappedItems.filter(i => !isTapeteItem(i) || i.on_site_wash === true);
       const laundryRugItems = mappedItems.filter(i => isTapeteItem(i) && !i.on_site_wash);
       const shouldSplitMixedBudget = isOrcamento && onSiteItems.length > 0 && laundryRugItems.length > 0;

       if (shouldSplitMixedBudget) {
         const onSiteRaw = onSiteItems.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
         const laundryRaw = laundryRugItems.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
         const totalRaw = onSiteRaw + laundryRaw;
         const onSiteDiscount = totalRaw > 0 ? Number(((totals.discountAmount || 0) * (onSiteRaw / totalRaw)).toFixed(2)) : 0;
         const laundryDiscount = Number(((totals.discountAmount || 0) - onSiteDiscount).toFixed(2));
         const extraFeesSum = extraFees.reduce((acc, f) => acc + (Number(f.value) || 0), 0);
         const travelFeeVal = totals.travelFee > 0 ? totals.travelFee : 0;
         const onSiteTotal = Math.max(0, Number((onSiteRaw - onSiteDiscount + travelFeeVal + extraFeesSum).toFixed(2)));
         const laundryTotal = Math.max(0, Number((laundryRaw - laundryDiscount).toFixed(2)));
         const onSiteType = (onSiteItems[0]?.service_type || primaryServiceType) as any;
         const expiresAtDate = addDays(new Date(), settings.budgetExpirationDays ?? 15);

         const parentId = await addService({
           client_id: Number(data.client_id),
           team_member_id: nextTeamMemberId,
           type: onSiteType,
           items: onSiteItems,
           total_price: onSiteTotal,
           discount: onSiteDiscount,
           discount_percent: totals.discountPercent,
           duration: data.duration || 2,
           extra_fees: extraFees,
           travel_fee: travelFeeVal,
           status: 'orcamento',
           scheduled_at: scheduledAt,
           has_conflict: false,
           expires_at: expiresAtDate,
           originated_from_budget: true,
           budget_stage: 'orcamento_por_enviar',
           internal_notes: data.internal_notes || '',
           technician_notes: 'Não disponível para orçamentos',
         });

         await addService({
           client_id: Number(data.client_id),
           team_member_id: undefined,
           type: 'Lavagem de Tapete' as any,
           items: laundryRugItems,
           total_price: laundryTotal,
           discount: laundryDiscount,
           discount_percent: totals.discountPercent,
           duration: 1,
           extra_fees: [],
           travel_fee: 0,
           status: 'orcamento',
           scheduled_at: scheduledAt,
           has_conflict: false,
           expires_at: expiresAtDate,
           originated_from_budget: true,
           budget_stage: 'orcamento_por_enviar',
           linked_upholstery_service_id: Number(parentId),
           internal_notes: data.internal_notes || '',
           technician_notes: 'Não disponível para orçamentos',
         });

         toast.success('Orçamento misto desmembrado em 2 orçamentos vinculados (No Local + Coleta Lavanderia)!');
       } else {
         await addService({
           client_id: Number(data.client_id),
           team_member_id: nextTeamMemberId,
           type: primaryServiceType,
           items: mappedItems,
           total_price: totals.total,
           discount: totals.discountAmount,
           discount_percent: totals.discountPercent,
           duration: data.duration || 2,
           extra_fees: extraFees,
           travel_fee: totals.travelFee > 0 ? totals.travelFee : 0,
           status: isOrcamento ? 'orcamento' : 'agendado',
           scheduled_at: scheduledAt,
           has_conflict: !isOrcamento && Boolean(nextTeamMemberId) && services.some(s =>
             servicesHaveTimeConflict(candidateNew, s)
           ),
           expires_at: isOrcamento ? addDays(new Date(), settings.budgetExpirationDays ?? 15) : undefined,
           originated_from_budget: isOrcamento ? true : undefined,
           budget_stage: isOrcamento ? 'orcamento_por_enviar' : undefined,
           internal_notes: data.internal_notes || '',
           technician_notes: !isOrcamento ? (data.technician_notes || '') : 'Não disponível para orçamentos',
         });
       }
     }

     setPendingSaveData(null);
     setPendingNewCatalogEntries(null);
     onSuccess();
   } catch (error) {
     console.error("Erro ao salvar serviço no banco de dados:", error);
     toast.error("Houve um erro técnico ao salvar no banco de dados. Detalhes: " + (error as any).message);
   } finally {
     setIsPersistingBudget(false);
   }
 };

 const onSubmit = async (data: ServiceFormData) => {
   const isOrcamento = onlyOrcamento || data.save_as_orcamento;
   let scheduledAt = isOrcamento ? new Date() : (initialService ? new Date(initialService.scheduled_at) : new Date());

   const shouldUpdateDate = !isOrcamento && (!isEditingScheduled || isChangingDate);
   if (shouldUpdateDate && data.scheduled_at_date && data.scheduled_at_time) {
     const [year, month, day] = data.scheduled_at_date.split('-').map(Number);
     const [hours, minutes] = data.scheduled_at_time.split(':').map(Number);
     scheduledAt = new Date(year, month - 1, day, hours, minutes);

     if (!isEditingScheduled && scheduledAt.getTime() <= Date.now()) {
       setError('scheduled_at_date', { type: 'manual', message: 'Agendar uma data e hora válida' });
       setError('scheduled_at_time', { type: 'manual', message: 'Agendar uma data e hora válida' });
       return;
     }

     if (data.team_member_id) {
       const candidateCheck = {
         id: initialService && !duplicateAsNew ? Number(initialService.id) : undefined,
         status: 'agendado' as const,
         is_delivery: false,
         team_member_id: Number(data.team_member_id),
         scheduled_at: scheduledAt,
         duration: data.duration || 2,
       };
       const conflict = services.find(s => servicesHaveTimeConflict(candidateCheck, s));

       if (conflict && (!isEditingScheduled || isChangingDate)) {
         const confirmText = `⚠️ CONFLITO DE AGENDA: Este técnico já possui um serviço em ${format(new Date(conflict.scheduled_at), 'HH:mm')} do dia ${format(new Date(conflict.scheduled_at), 'dd/MM')}.\n\nIsso pode comprometer a pontualidade. Deseja agendar mesmo assim?`;
         if (!window.confirm(confirmText)) return;
       }
     }
   }

   const detectedNew = detectNewCatalogEntries(data);
   if (
     detectedNew.serviceTypes.length > 0 ||
     detectedNew.items.length > 0 ||
     detectedNew.rugFabrics.length > 0
   ) {
     setPendingSaveData(data);
     setPendingNewCatalogEntries(detectedNew);
     return;
   }

   await persistBudget(data, null);
 };

 const onInvalid = (formErrors: any) => {
 try {
 const messages = Object.entries(formErrors).map(([key, val]: [string, any]) => {
 if (key === 'items' && Array.isArray(val)) {
 return `items: ${val.map((item, idx) => item ? `[index ${idx}: ${Object.entries(item).map(([k, v]: [string, any]) => `${k}=${v?.message || 'erro'}`).join(', ')}]` : '').join(', ')}`;
 }
 return `${key}: ${val?.message || val?.type || 'erro'}`;
 });
 console.warn("Validação do formulário falhou:", messages.join(" | "));
 } catch (e) {
 console.warn("Validação do formulário falhou (erros contendo referências circulares de DOM)");
 }
 };

 return (
 <>
 <form
 noValidate
 onSubmit={(e) => e.preventDefault()}
 onKeyDown={(e) => {
 if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName === 'INPUT') {
 e.preventDefault();
 }
 }}
 className="space-y-3 max-w-full overflow-hidden"
 >
 {/* Top Row: Client Selection + General Observations side by side on desktop */}
 <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
 <div className="lg:col-span-6 space-y-1">
 <label className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 block">Cliente</label>
 {selectedClient ? (
 <div className="flex items-center justify-between px-3 py-1.5 bg-blue-900/30 backdrop-blur-md border border-blue-200 rounded-xl min-h-[40px]">
 <div className="flex items-center gap-2.5 min-w-0">
 <div className="w-8 h-8 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
 {selectedClient.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div className="min-w-0">
 <p className="font-black text-white text-xs sm:text-sm italic truncate">{selectedClient.name}</p>
 <p className="text-[11px] text-slate-300 truncate">{formatPhone(selectedClient.phone)} • {formatCEP(selectedClient.cep)}</p>
 </div>
 </div>
 <Button type="button" variant="ghost" size="sm" onClick={() => { setSelectedClient(null); setTravelEstimate(null); setValue('client_id', undefined as any, { shouldValidate: true }); }} className="h-7 text-xs shrink-0">Trocar</Button>
 </div>
 ) : (
 <div ref={clientSearchContainerRef} className="relative">
 <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300 z-10 pointer-events-none" size={16} />
 <Input 
 ref={clientSearchInputRef}
 autoFocus
 placeholder="Buscar cliente por nome ou telefone... (↓ ver todos)" 
 className="pl-8 sm:pl-10 text-xs sm:text-sm h-10"
 value={clientSearch}
 onKeyDown={handleClientInputKeyDown}
 onChange={(e) => {
   const val = e.target.value;
   setClientSearch(val);
   if (val.length === 0) {
     setShowAllClientsDropdown(false);
     setHighlightedClientIndex(-1);
   } else {
     setHighlightedClientIndex(0);
   }
 }}
 />
 {isClientDropdownOpen && (
 <div
   ref={clientDropdownRef}
   className="absolute top-full left-0 right-0 z-30 mt-1 bg-slate-900/95 backdrop-blur-md border border-white/20 rounded-xl shadow-2xl max-h-60 overflow-y-auto"
 >
 {filteredClients.map((client, idx) => (
 <button
 key={client.id}
 type="button"
 data-client-option-index={idx}
 onMouseEnter={() => setHighlightedClientIndex(idx)}
 onClick={() => handleSelectClient(client)}
 className={cn(
   "w-full text-left px-3 py-2 backdrop-blur-md border-b border-white/10 last:border-none transition-colors cursor-pointer",
   highlightedClientIndex === idx
     ? "bg-blue-600/35 ring-1 ring-inset ring-blue-400/50"
     : "hover:bg-white/10"
 )}
 >
 <p className="font-black text-white text-sm italic">{client.name}</p>
 <p className="text-xs sm:text-xs text-slate-300 truncate">
   {client.phone ? formatPhone(client.phone) : (client.social_handle ? (client.social_handle.startsWith('@') ? client.social_handle : `@${client.social_handle}`) : 'Sem telefone')}
   {client.address ? ` • ${client.address}` : ''}{client.bairro ? ` • ${client.bairro}` : ''}{client.cidade ? ` • ${client.cidade}` : ''}
 </p>
 </button>
 ))}
 {filteredClients.length === 0 && (
 <div className="p-3 text-center text-xs text-slate-300">Nenhum cliente encontrado.</div>
 )}
 </div>
 )}
 {errors.client_id && <p className="text-xs text-red-500 mt-1">{errors.client_id.message}</p>}
 </div>
 )}
 </div>

 <div className="lg:col-span-6 space-y-1">
 <label className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 block">Observações (Opcional)</label>
 <textarea 
 {...register('internal_notes')} 
 rows={1}
 placeholder="Observações gerais sobre o orçamento ou serviço..."
 className="w-full rounded-lg border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md px-3 py-2 text-xs sm:text-sm focus:border-blue-900 focus:ring-2 focus:ring-blue-900/20 min-h-[40px] h-[40px] resize-y"
 />
 </div>
 </div>

   {!onlyOrcamento && !watch('save_as_orcamento') && (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
      <div className="lg:col-span-7 flex gap-2 items-end">
        {(!isEditingScheduled || isChangingDate) ? (
          <div className="flex flex-1 gap-2">
            <Input 
              label="Data" 
              type="date" 
              min={isEditingScheduled ? undefined : format(new Date(), 'yyyy-MM-dd')} 
              {...register('scheduled_at_date')} 
              error={errors.scheduled_at_date?.message} 
            />
            <Input 
              label="Hora" 
              type="time" 
              {...register('scheduled_at_time')} 
              error={errors.scheduled_at_time?.message} 
            />
            {isEditingScheduled && (
              <Button 
                type="button" 
                variant="ghost" 
                size="sm" 
                onClick={() => setIsChangingDate(false)}
                className="h-9 text-xs text-slate-400 hover:text-white px-1 self-end"
              >
                Cancelar
              </Button>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-between px-3 py-1.5 bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-xl h-[42px] sm:h-[46px]">
            <div className="flex flex-col justify-center">
              <span className="text-xs font-black text-blue-300 uppercase tracking-widest leading-none">Agendamento Mantido</span>
              <span className="text-xs sm:text-sm font-black text-white leading-tight">{format(new Date(initialService!.scheduled_at), "dd/MM 'às' HH:mm")}</span>
            </div>
            <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsChangingDate(true)}
              className="h-7 text-xs text-blue-300 hover:text-white hover:bg-blue-800/40 px-2"
            >
              Alterar
            </Button>
          </div>
        )}
        <div className={cn("w-20", isEditingScheduled && !isChangingDate && "w-24")}>
          <NumericInput label="Duração (h)" inputMode="numeric" {...register('duration', { valueAsNumber: true })} error={errors.duration?.message} />
        </div>
      </div>

      <div className="lg:col-span-5 space-y-1">
        <label className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 block">Técnico Responsável</label>
        <select 
          {...register('team_member_id')} 
          className="w-full rounded-lg border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm focus:border-blue-900 focus:ring-2 focus:ring-blue-900/20 h-10"
        >
          <option value="">Ainda não definido</option>
          {team && team.filter(m => m.role === 'tecnico' && m.active).map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>
    </div>
  )}

 {/* Items List */}
 <div className="space-y-2.5 sm:space-y-3">
 <div className="flex justify-between items-center gap-2">
 <div className="flex items-center gap-2">
 <h3 className="font-extrabold text-xs sm:text-sm text-white uppercase tracking-wider">Itens do Orçamento</h3>
 <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
 <BadgeDollarSign size={11} /> Tabela de Preços
 </span>
 </div>
 <Button type="button" variant="outline" size="sm" onClick={handleAddItem} className="h-8 text-xs py-1">
 <Plus size={14} className="mr-1" /> Add Item
 </Button>
 </div>
 
 <div ref={itemsListRef} className="space-y-2.5 max-h-[44vh] overflow-y-auto pr-1">
 {fields.map((field, index) => {
   const currentItem = watchedItems[index];
   const itemType = currentItem?.type;
   const currentServiceType = currentItem?.service_type || '';
   const isTapeteItem = itemType === 'tapete' || isLavagemTapeteService(currentServiceType);
   const mode = getItemPricingMode(itemType, currentItem?.pricing_mode);
   const isM2Mode = mode === 'm2';
   const filteredCatalogItems = !isTapeteItem ? getItemsForServiceType(currentServiceType) : [];
   const qty = Math.max(1, Number(currentItem?.quantity) || 1);
   const unitPriceVal = Number(currentItem?.unit_price) || 0;
   const wVal = parseFloat(String(currentItem?.width || '').replace(',', '.'));
   const lVal = parseFloat(String(currentItem?.length || '').replace(',', '.'));
   const computedArea = !isNaN(wVal) && !isNaN(lVal) && wVal > 0 && lVal > 0 ? wVal * lVal : 0;

   return (
 <div key={field._rowId || index} data-budget-item-index={index} className="p-3 sm:p-3.5 bg-slate-900/75 backdrop-blur-md rounded-xl space-y-2.5 border border-white/15 shadow-sm">
 {/* Item Header with Pricing Mode Badge */}
 <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
 <div className="flex flex-wrap items-center gap-2 min-w-0">
 <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
 Item #{index + 1}
 </span>
 {isTapeteItem ? (
 <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border bg-pink-500/20 text-pink-300 border-pink-500/35">
 Lavagem de Tapete (m²)
 {currentItem?.fabric_type ? ` • ${currentItem.fabric_type}` : ''}
 {unitPriceVal > 0 ? ` • R$ ${formatCurrency(unitPriceVal)}/m²` : ''}
 {computedArea > 0 ? ` • ${computedArea.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²` : ''}
 </span>
 ) : isM2Mode ? (
 <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border bg-emerald-500/20 text-emerald-300 border-emerald-500/35">
 {currentServiceType || 'Serviço'} • Metro Quadrado (m²)
 {unitPriceVal > 0 ? ` • R$ ${formatCurrency(unitPriceVal)}/m²` : ''}
 {computedArea > 0 ? ` • ${computedArea.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²` : ''}
 </span>
 ) : (
 <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border bg-sky-500/20 text-sky-300 border-sky-500/35">
 {currentServiceType || 'Serviço'} • Valor Unitário
 {unitPriceVal > 0 ? ` • R$ ${formatCurrency(unitPriceVal)}/un${qty > 1 ? ` × ${qty}` : ''}` : ''}
 </span>
 )}
 </div>
 {fields.length > 1 && (
 <button type="button" onClick={() => remove(index)} title="Remover item" className="p-1.5 text-red-400 hover:bg-red-900/30 hover:text-red-300 rounded-lg shrink-0 transition-colors cursor-pointer"><Trash2 size={15} /></button>
 )}
 </div>

 {/* Row 1: Tipo de Serviço * + Descrição do Tipo de Item * (Tabela de Preços) */}
 <div className="grid grid-cols-12 gap-2.5 items-end">
 {!isTapeteMode && (
 <div className="col-span-12 sm:col-span-5 space-y-1">
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">Tipo de Serviço *</label>
 {(() => {
 const matchedOptVal = currentServiceType
 ? (serviceTypeSelectOptions.find(
 opt => normalizeText(opt.value) === normalizeText(currentServiceType)
 )?.value ?? currentServiceType)
 : '';
 return (
 <SearchableSelect
 name={`items.${index}.service_type`}
 dataTestId={`item-service-type-${index}`}
 options={serviceTypeSelectOptions}
 value={matchedOptVal}
 allowCustomValue
 customOptionLabel={(txt) => `+ Novo tipo de serviço: "${txt}"`}
 onChange={(val, meta) => handleServiceTypeChange(index, val, Boolean(meta?.committed))}
 placeholder="Digite novo ou pressione ↓..."
 emptyMessage="Nenhum tipo de serviço encontrado."
 error={errors.items?.[index]?.service_type?.message}
 />
 );
 })()}
 </div>
 )}

 <div className={cn("space-y-1", isTapeteMode ? "col-span-12 sm:col-span-6" : "col-span-12 sm:col-span-7")}>
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">
 {isTapeteItem ? 'Descrição do Tipo de Item (Tecido) *' : 'Descrição do Tipo de Item *'}
 </label>
 {isTapeteItem ? (
 (() => {
 const currentFabric = currentItem?.fabric_type || '';
 const baseRugOptions = (settings.rugPricing || []).map(r => ({ value: r.name, label: r.name }));
 return (
 <SearchableSelect
 name={`items.${index}.fabric_type`}
 dataTestId={`item-description-${index}`}
 accentColor="pink"
 options={baseRugOptions}
 value={currentFabric}
 allowCustomValue
 customOptionLabel={(txt) => `+ Novo tecido de tapete: "${txt}"`}
 onChange={(val) => handleRugCalc(index, 'fabric_type', val)}
 placeholder="Digite o tecido ou pressione ↓..."
 emptyMessage="Nenhum tecido cadastrado."
 error={errors.items?.[index]?.fabric_type?.message}
 />
 );
 })()
 ) : (
 (() => {
 const currentVal = itemType || '';
 const optionsForList = currentServiceType
 ? filteredCatalogItems
 : itemTypeOptions;
 const baseItemOptions = optionsForList.map(opt => ({ value: opt.value, label: opt.name }));
 return (
 <SearchableSelect
 name={`items.${index}.type`}
 dataTestId={`item-description-${index}`}
 options={baseItemOptions}
 value={currentVal}
 allowCustomValue
 customOptionLabel={(txt) => `+ Novo item: "${txt}"`}
 onChange={(val) => handleItemTypeChange(index, val)}
 placeholder="Digite novo item ou pressione ↓..."
 emptyMessage="Nenhum item cadastrado para este serviço."
 error={errors.items?.[index]?.type?.message}
 />
 );
 })()
 )}
 </div>

 {(isTapeteMode || isTapeteItem) && (
 <div className="col-span-12 sm:col-span-6 space-y-1">
 <label className="text-[11px] uppercase font-bold text-amber-300 block truncate h-4 leading-4">Execução do Tapete</label>
 <select
 value={watch(`items.${index}.on_site_wash`) ? 'local' : 'coleta'}
 onChange={(e) => setValue(`items.${index}.on_site_wash`, e.target.value === 'local', { shouldDirty: true })}
 data-testid={`item-rug-disposition-${index}`}
 className="w-full text-xs font-bold bg-slate-800/90 border border-amber-500/40 rounded-lg h-9 px-2.5 text-white outline-none focus:border-amber-400 cursor-pointer"
 >
 <option value="coleta" className="bg-slate-900 text-white">Coletar (Fila de Coletas / Lavanderia)</option>
 <option value="local" className="bg-slate-900 text-white">Lavado no Local</option>
 </select>
 </div>
 )}
 </div>

 {/* Row 2: Forma de Valor + Valor Unitário / Valor / m² + Qtd (ou Larg./Comp. + Metragem Total) + Valor Final */}
 <div
 className={cn(
 "grid gap-2.5 items-end",
 isM2Mode
 ? (isTapeteMode
 ? "grid-cols-2 sm:grid-cols-5"
 : "grid-cols-2 sm:grid-cols-[1.35fr_0.95fr_0.8fr_0.8fr_1fr_1.1fr]")
 : "grid-cols-12"
 )}
 >
 {!isTapeteMode && (
 <div className={cn("space-y-1", !isM2Mode && "col-span-6 sm:col-span-3")}>
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">Forma de Valor</label>
 <select
 value={mode}
 disabled={isTapeteItem}
 onChange={(e) => handlePricingModeChange(index, e.target.value as 'unitario' | 'm2')}
 data-item-pricing-mode={index}
 className={cn(
 "w-full text-xs font-bold bg-slate-800/90 border border-white/20 rounded-lg h-9 px-2.5 text-white outline-none focus:border-sky-400 transition-all",
 isTapeteItem ? "opacity-75 cursor-not-allowed" : "cursor-pointer"
 )}
 >
 <option value="unitario">Valor Unitário</option>
 <option value="m2">Metro Quadrado (m²)</option>
 </select>
 </div>
 )}

 <div className={cn("space-y-1", !isM2Mode && "col-span-6 sm:col-span-3")}>
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">
 {isM2Mode ? 'Valor / m²' : 'Valor Unitário'}
 </label>
 <Controller
 control={control}
 name={`items.${index}.unit_price`}
 render={({ field: { value } }) => (
 <CurrencyInput
 data-item-unit-price={index}
 className="font-bold text-sky-200 h-9 text-xs bg-slate-800/90 border-white/20"
 value={Number(value) || 0}
 onChange={(val) => handleUnitPriceChange(index, val)}
 />
 )}
 />
 </div>

 {isM2Mode ? (
 (() => {
 const widthReg = register(`items.${index}.width` as const);
 const lengthReg = register(`items.${index}.length` as const);
 const formattedArea = `${computedArea.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²`;
 return (
 <>
 <div className="space-y-1">
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">Larg.(m)</label>
 <NumericInput
 inputMode="decimal"
 placeholder="ex: 2,5"
 className="h-9 text-xs font-bold text-white"
 defaultValue={field.width}
 {...widthReg}
 onChange={(e) => {
 widthReg.onChange(e);
 handleRugCalc(index, 'width', e.target.value);
 }}
 onBlur={(e) => {
 widthReg.onBlur(e);
 handleRugCalc(index, 'width', e.target.value);
 }}
 />
 </div>
 <div className="space-y-1">
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">Comp.(m)</label>
 <NumericInput
 inputMode="decimal"
 placeholder="ex: 2"
 className="h-9 text-xs font-bold text-white"
 defaultValue={field.length}
 {...lengthReg}
 onChange={(e) => {
 lengthReg.onChange(e);
 handleRugCalc(index, 'length', e.target.value);
 }}
 onBlur={(e) => {
 lengthReg.onBlur(e);
 handleRugCalc(index, 'length', e.target.value);
 }}
 />
 </div>
 <div className="space-y-1">
 <label className="text-[11px] uppercase font-bold text-emerald-300 block truncate h-4 leading-4">Metragem Total</label>
 <input
 type="text"
 readOnly
 tabIndex={-1}
 data-item-total-area={index}
 value={formattedArea}
 className="w-full h-9 px-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/35 text-emerald-300 font-black text-xs text-center tabular-nums outline-none cursor-default"
 />
 </div>
 </>
 );
 })()
 ) : (
 (() => {
 const qtyReg = register(`items.${index}.quantity` as const);
 return (
 <div className="col-span-4 sm:col-span-2 space-y-1">
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">Qtd</label>
 <NumericInput
 type="number"
 inputMode="numeric"
 min={1}
 placeholder="1"
 className="h-9 text-xs font-black text-center text-white"
 defaultValue={field.quantity || 1}
 {...qtyReg}
 onChange={(e) => {
 qtyReg.onChange(e);
 handleQuantityChange(index, e.target.value);
 }}
 onBlur={(e) => {
 qtyReg.onBlur(e);
 handleQuantityChange(index, e.target.value);
 }}
 />
 </div>
 );
 })()
 )}

 <div className={cn("space-y-1", !isM2Mode && "col-span-8 sm:col-span-4", isTapeteMode && "col-span-2 sm:col-span-1")}>
 <label className="text-[11px] uppercase font-bold text-slate-300 block truncate h-4 leading-4">Valor Final</label>
 <Controller
 control={control}
 name={`items.${index}.price`}
 render={({ field: { onChange, value } }) => {
 return (
 <CurrencyInput
 data-item-final-price={index}
 className={cn("font-black text-white h-9 text-xs", isM2Mode ? "bg-amber-900/25 border-amber-400/30" : "bg-sky-950/40 border-sky-400/30")}
 value={value as number}
 onChange={onChange}
 error={errors.items?.[index]?.price?.message}
 />
 );
 }}
 />
 </div>
 </div>

 <div className="space-y-1">
 <label className="text-[10px] uppercase font-bold text-slate-300">Observações do Item</label>
 <Input 
 placeholder="ex: xixi, manchas existentes, rasgos..." 
 {...register(`items.${index}.observations` as const)} 
 className="h-8 text-xs bg-slate-800/70 border-white/15 text-white placeholder:text-slate-400"
 />
 </div>
 {normalizeText(currentServiceType) === 'impermeabilizacao' && currentItem?.type === 'carpete' && (
 <p className="text-xs text-amber-400 font-medium">⚠️ Impermeabilização indisponível para carpetes.</p>
 )}
 </div>
   );
 })}
 </div>
 </div>

 {/* Summary & Total Bar */}
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-stretch">
 <div className="lg:col-span-2 flex flex-col justify-center px-3 py-1.5 bg-slate-900/70 border border-white/15 rounded-xl min-h-[58px]">
 <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap">Subtotal Itens</span>
 <span className="text-sm font-black text-white tabular-nums whitespace-nowrap">R$ {formatCurrency(totals.subtotal)}</span>
 </div>

 <div className="lg:col-span-3 flex flex-col justify-center px-3 py-1.5 bg-slate-900/70 border border-white/15 rounded-xl min-h-[58px]">
 <div className="h-4 flex items-center justify-end mb-0.5">
 {travelEstimate?.exceedsFreeRadius && (
 <button
 type="button"
 data-testid="travel-distance-warning"
 title="Clique para aplicar o valor sugerido"
 onClick={() => setValue('travel_fee', travelEstimate.suggestedFee, { shouldDirty: true })}
 className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[10px] font-black text-amber-300 hover:text-amber-100 leading-none tabular-nums whitespace-nowrap cursor-pointer transition-colors"
 >
 <span>{travelEstimate.distanceKm.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km</span>
 <span className="text-amber-400/60">•</span>
 <span>R$ {formatCurrency(travelEstimate.suggestedFee)}</span>
 </button>
 )}
 </div>
 <div className="flex items-center justify-between gap-2">
 <span className="text-xs font-semibold text-slate-300 flex items-center gap-1 whitespace-nowrap">
 <MapPin size={11} className="text-amber-400" /> Deslocamento
 </span>
 <Controller
 control={control}
 name="travel_fee"
 render={({ field: { onChange, value } }) => (
 <CurrencyInput
 className="w-24 bg-slate-800 text-amber-300 text-right font-bold focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1.5 py-1 border border-slate-700 font-mono text-xs shadow-inner transition-all hover:border-slate-600 focus:border-amber-400"
 value={value as number ?? 0}
 onChange={onChange}
 />
 )}
 />
 </div>
 </div>

 <label
 data-testid="parking-fee-card"
 className={cn(
 "lg:col-span-3 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl min-h-[58px] border transition-colors cursor-pointer select-none",
 watchedIncludeParkingFee
 ? "bg-slate-900/80 border-amber-400/50"
 : "bg-slate-900/70 border-white/15 hover:border-white/25"
 )}
 >
 <div className="flex items-center gap-2 min-w-0">
 <input
 type="checkbox"
 data-testid="parking-fee-checkbox"
 checked={!!watchedIncludeParkingFee}
 onChange={(e) => setValue('include_parking_fee', e.target.checked, { shouldDirty: true })}
 className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-amber-400 accent-amber-400 focus:ring-amber-400/50 cursor-pointer shrink-0"
 />
 <span className="text-xs font-semibold text-slate-300 leading-tight">
 Taxa de Estacionamento
 </span>
 </div>
 <span
 data-testid="parking-fee-value"
 title="Valor definido em Regras de Negócio & Taxas (não editável)"
 className={cn(
 "px-2 py-1 rounded border font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0",
 watchedIncludeParkingFee
 ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
 : "bg-slate-800/70 border-slate-700 text-slate-400"
 )}
 >
 R$ {formatCurrency(effectiveParkingFee)}
 </span>
 </label>

 <div
 title="Desconto aplicado somente sobre o valor dos itens (não incide sobre deslocamento e estacionamento)"
 className="lg:col-span-2 flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/70 border border-white/15 rounded-xl min-h-[58px]"
 >
 <div className="flex flex-col min-w-0">
 <span className="text-xs font-semibold text-slate-300 flex items-center gap-1 whitespace-nowrap">
 <Percent size={11} className="text-emerald-400" /> Desconto
 </span>
 {totals.discountAmount > 0 && (
 <span data-testid="budget-discount-amount" className="text-emerald-400 font-bold font-mono text-[11px] tabular-nums leading-tight">
 - R$ {formatCurrency(totals.discountAmount)}
 </span>
 )}
 </div>
 <Controller
 control={control}
 name="discount_percent"
 render={({ field: { onChange, value } }) => {
 const displayVal = value === 0 || value === null || value === undefined ? '' : String(value).replace('.', ',');
 return (
 <div className="relative w-16 shrink-0">
 <input
 type="text"
 inputMode="decimal"
 placeholder="0"
 data-testid="budget-discount-percent"
 value={displayVal}
 onChange={(e) => {
 const raw = e.target.value.replace(/[^\d.,]/g, '');
 const normalized = raw.replace(',', '.');
 if (raw === '') {
 onChange(0);
 return;
 }
 const num = parseFloat(normalized);
 if (!isNaN(num)) {
 if (num > 100) {
 onChange(100);
 } else {
 onChange(raw.endsWith(',') || raw.endsWith('.') ? raw : num);
 }
 }
 }}
 onBlur={() => {
 const num = parseFloat(String(value || '').replace(',', '.'));
 onChange(isNaN(num) || num < 0 ? 0 : Math.min(100, Number(num.toFixed(2))));
 }}
 className="w-full bg-slate-800 text-emerald-300 text-right font-bold focus:outline-none focus:ring-1 focus:ring-emerald-400 rounded pl-1.5 pr-5 py-1 border border-slate-700 font-mono text-xs shadow-inner transition-all hover:border-slate-600 focus:border-emerald-400 placeholder:text-slate-500"
 />
 <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] font-black text-emerald-400 pointer-events-none select-none">%</span>
 </div>
 );
 }}
 />
 </div>

 <div className="lg:col-span-2 flex flex-col justify-center items-end bg-blue-900 text-white px-3.5 py-1.5 rounded-xl shadow-inner border border-blue-700 min-h-[58px]">
 <span className="font-black text-[10px] uppercase tracking-wider text-blue-200 whitespace-nowrap">Total do Pedido</span>
 <span data-testid="budget-total-price" className="text-base font-black text-blue-300 tabular-nums whitespace-nowrap">R$ {formatCurrency(totals.total)}</span>
 </div>
 </div>

 {Object.keys(errors).length > 0 && (
 <div className="p-4 bg-red-900/20 backdrop-blur-md border border-red-200 rounded-xl text-red-600 text-xs font-bold leading-relaxed space-y-2">
 <p className="uppercase tracking-widest font-black text-sm">⚠️ Erros de Validação no Formulário:</p>
 <ul className="list-disc pl-4 space-y-1">
 {Object.entries(errors).map(([field, error]: [string, any]) => {
 if (field === 'items' && Array.isArray(error)) {
 return error.map((itemErr: any, idx: number) => {
 if (itemErr) {
 return (
 <li key={`item-${idx}`}>
 Item {idx + 1}: {Object.entries(itemErr).map(([k, e]: [string, any]) => `${k === 'price' ? 'Preço' : k === 'description' ? 'Descrição' : k === 'service_type' ? 'Tipo de Serviço' : k === 'type' ? 'Descrição do Tipo de Item' : k === 'fabric_type' ? 'Tecido' : k}: ${e?.message}`).join(', ')}
 </li>
 );
 }
 return null;
 });
 }
 return (
 <li key={field}>
 <span className="capitalize font-black">
 {field === 'client_id' ? 'Cliente' : field === 'scheduled_at_date' ? 'Data' : field === 'scheduled_at_time' ? 'Hora' : field === 'team_member_id' ? 'Técnico' : field}:
 </span> {error?.message || 'Valor inválido'}
 </li>
 );
 })}
 </ul>
 </div>
 )}

 <div className="flex flex-col items-end gap-2 pt-3 border-t border-white/20 ">
 <div className="flex justify-end gap-2 sm:gap-3 w-full">
 <Button type="button" variant="ghost" onClick={onCancel} className="h-9 sm:h-11 font-bold uppercase tracking-wider text-xs sm:text-xs px-3 sm:px-6">Cancelar</Button>
 <Button 
 type="button" 
 onClick={handleSubmit(onSubmit as any, onInvalid)}
 size="lg" 
 variant={initialService && !duplicateAsNew ? 'primary' : 'success'}
 className={cn(
 "px-3 sm:px-8 font-black uppercase tracking-wider text-xs sm:text-xs h-9 sm:h-11 shadow-lg transition-all active:scale-[0.98] hover:scale-[1.01] border flex-1 sm:flex-none justify-center",
 initialService && !duplicateAsNew 
 ? "bg-blue-900 hover:bg-blue-800 text-white border-blue-950 shadow-blue-900/20 hover:shadow-blue-900/30" 
 : "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-700 shadow-emerald-500/20 hover:shadow-emerald-500/30"
 )}
 >
 {initialService && !duplicateAsNew
 ? (onlyOrcamento || watch('save_as_orcamento') ? '🔄 Atualizar Orçamento' : '🔄 Atualizar Serviço')
 : (onlyOrcamento || watch('save_as_orcamento') ? '✨ Salvar Novo Orçamento' : '✨ Agendar Novo Serviço')
 }
 </Button>
 </div>
 {initialService && !duplicateAsNew && !onlyOrcamento && !watch('save_as_orcamento') && (
 <p className="text-xs uppercase font-black tracking-widest text-amber-600 bg-amber-900/20 backdrop-blur-md border border-amber-200 px-3 py-1.5 rounded-lg mr-1 shadow-xs font-mono">
 ⚠️ Atenção: Esta ação irá sobrescrever o agendamento atual
 </p>
 )}
 {initialService && !duplicateAsNew && (onlyOrcamento || watch('save_as_orcamento')) && initialService.status !== 'orcamento' && (
 <p className="text-xs uppercase font-black tracking-widest text-amber-600 bg-amber-900/20 backdrop-blur-md border border-amber-200 px-3 py-1.5 rounded-lg mr-1 shadow-xs font-mono">
 ⚠️ Atenção: Este serviço deixará de ser agendado e voltará a ser Orçamento
 </p>
 )}
 </div>
 </form>

 <Modal
   isOpen={Boolean(pendingSaveData && pendingNewCatalogEntries)}
   onClose={() => {
     if (isPersistingBudget) return;
     setPendingSaveData(null);
     setPendingNewCatalogEntries(null);
   }}
   title="Cadastrar na Tabela de Preços?"
   size="lg"
   disableEmergency
 >
   {pendingSaveData && pendingNewCatalogEntries && (
     <div className="space-y-4" data-testid="register-price-table-modal">
       <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
         <Sparkles size={20} className="text-emerald-400 shrink-0 mt-0.5" />
         <div className="space-y-1 text-xs sm:text-sm text-slate-200">
           <p className="font-bold text-white">
             Detectamos novo(s) cadastro(s) que ainda não existem na Tabela de Preços:
           </p>
           <p className="text-slate-300 text-xs">
             Deseja salvar automaticamente estes dados na <strong className="text-emerald-300">Tabela de Preços</strong> (com todos os campos compatíveis) para já ficarem disponíveis nos próximos orçamentos?
           </p>
         </div>
       </div>

       {pendingNewCatalogEntries.serviceTypes.length > 0 && (
         <div className="space-y-2">
           <p className="text-[11px] font-black uppercase tracking-wider text-sky-300">
             Novo(s) Tipo(s) de Serviço ({pendingNewCatalogEntries.serviceTypes.length})
           </p>
           <div className="flex flex-wrap gap-2">
             {pendingNewCatalogEntries.serviceTypes.map(st => (
               <span
                 key={st}
                 className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold text-xs"
               >
                 <CheckCircle2 size={13} className="text-sky-400" />
                 {st}
               </span>
             ))}
           </div>
         </div>
       )}

       {pendingNewCatalogEntries.items.length > 0 && (
         <div className="space-y-2">
           <p className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
             Novo(s) Item(ns) — Cadastro de Tipos de Serviço e Itens ({pendingNewCatalogEntries.items.length})
           </p>
           <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
             {pendingNewCatalogEntries.items.map(entry => (
               <div
                 key={entry.id}
                 className="p-3 rounded-xl bg-slate-900/80 border border-white/15 flex flex-wrap items-center justify-between gap-2"
               >
                 <div className="min-w-0 space-y-0.5">
                   <div className="flex flex-wrap items-center gap-1.5">
                     <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                       {entry.serviceType || 'Limpeza'}
                     </span>
                     <span className="text-sm font-black text-white">{entry.name}</span>
                   </div>
                   <p className="text-[11px] text-slate-400">
                     Forma de Valor: <strong className="text-slate-200">{entry.pricingMode === 'm2' ? 'Metro Quadrado (m²)' : 'Valor Unitário'}</strong>
                   </p>
                 </div>
                 <div className="text-right shrink-0">
                   <span className="text-[10px] uppercase font-bold text-slate-400 block">
                     {entry.pricingMode === 'm2' ? 'Valor / m²' : 'Valor Unitário'}
                   </span>
                   <span className="text-sm font-black text-emerald-300 tabular-nums">
                     R$ {formatCurrency(entry.unitPrice || 0)}
                   </span>
                 </div>
               </div>
             ))}
           </div>
         </div>
       )}

       {pendingNewCatalogEntries.rugFabrics.length > 0 && (
         <div className="space-y-2">
           <p className="text-[11px] font-black uppercase tracking-wider text-pink-300">
             Novo(s) Tecido(s) de Tapete — Preços por m² ({pendingNewCatalogEntries.rugFabrics.length})
           </p>
           <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
             {pendingNewCatalogEntries.rugFabrics.map(rug => (
               <div
                 key={rug.id}
                 className="p-3 rounded-xl bg-slate-900/80 border border-pink-500/25 flex items-center justify-between gap-2"
               >
                 <div>
                   <span className="text-sm font-black text-white">{rug.name}</span>
                   <p className="text-[11px] text-slate-400">Preços de Tapetes por Metro Quadrado (m²)</p>
                 </div>
                 <div className="text-right shrink-0">
                   <span className="text-[10px] uppercase font-bold text-slate-400 block">Valor / m²</span>
                   <span className="text-sm font-black text-pink-300 tabular-nums">
                     R$ {formatCurrency(rug.pricePerSqm || 0)}
                   </span>
                 </div>
               </div>
             ))}
           </div>
         </div>
       )}

       <div className="flex flex-col sm:flex-row justify-end gap-2 pt-3 border-t border-white/15">
         <Button
           type="button"
           variant="ghost"
           disabled={isPersistingBudget}
           onClick={() => {
             setPendingSaveData(null);
             setPendingNewCatalogEntries(null);
           }}
           className="text-xs font-bold uppercase tracking-wider"
         >
           Voltar
         </Button>
         <Button
           type="button"
           variant="outline"
           disabled={isPersistingBudget}
           data-testid="confirm-save-budget-only"
           onClick={() => persistBudget(pendingSaveData, null)}
           className="text-xs font-bold uppercase tracking-wider border-white/25 text-slate-200 hover:bg-white/10"
         >
           Salvar Só o Orçamento
         </Button>
         <Button
           type="button"
           variant="success"
           disabled={isPersistingBudget}
           data-testid="confirm-register-and-save"
           onClick={() => persistBudget(pendingSaveData, pendingNewCatalogEntries)}
           className="text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-700 shadow-lg shadow-emerald-500/20"
         >
           ✨ Sim, Cadastrar e Salvar
         </Button>
       </div>
     </div>
   )}
 </Modal>
 </>
 );
}
