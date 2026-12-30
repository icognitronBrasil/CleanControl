import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useClients } from '../hooks/useClients';
import { useServices } from '../hooks/useServices';
import { useTeam } from '../hooks/useTeam';
import { Service } from '../types';
import { Button } from '../components/ui/Button';
import { Input, CurrencyInput, NumericInput } from '../components/ui/Input';
import { useSettings } from '../contexts/SettingsContext';
import { formatPhone, formatCEP, formatCurrency } from '../utils/formatters';
import { calculateTravelFee, suggestPrice } from '../utils/calculators';
import { Search, Plus, Trash2, Calendar as CalendarIcon, Clock, BadgeDollarSign, MapPin } from 'lucide-react';
import { format, addDays, differenceInHours } from 'date-fns';
import { cn } from '../lib/utils';

const serviceSchema = z.object({
 client_id: z.number().min(1, 'Selecione um cliente'),
 team_member_id: z.string().nullable().optional(),
 type: z.enum(['limpeza', 'lavagem', 'coleta_entrega', 'impermeabilizacao']),
 scheduled_at_date: z.string().optional(),
 scheduled_at_time: z.string().optional(),
 duration: z.number().min(1, 'A duração mínima é 1 hora').optional(),
 save_as_orcamento: z.boolean(),
 items: z.array(z.object({
 description: z.string().min(1, 'Descrição obrigatória'),
 type: z.string().min(1, 'Tipo obrigatório'),
 fabric_type: z.string().optional(),
 width: z.union([z.string(), z.number()]).optional(),
 length: z.union([z.string(), z.number()]).optional(),
 dirt_level: z.enum(['baixo', 'medio', 'alto']),
 price: z.number().min(0, 'Valor deve ser zero ou maior'),
 observations: z.string().optional()
 })).min(1, 'Adicione ao menos um item'),
 discount: z.number().nullable().optional(),
 travel_fee: z.number().min(0, 'Taxa de deslocamento deve ser zero ou maior').nullable().optional(),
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
 const { settings } = useSettings();
 const [selectedClient, setSelectedClient] = useState<any>(initialClient || null);
 const [clientSearch, setClientSearch] = useState('');

 const todayStr = format(new Date(), 'yyyy-MM-dd');
 const initialDateStr = initialService 
 ? format(new Date(initialService.scheduled_at), 'yyyy-MM-dd') 
 : (initialDate 
 ? (format(initialDate, 'yyyy-MM-dd') < todayStr ? todayStr : format(initialDate, 'yyyy-MM-dd')) 
 : todayStr);

 const isTapeteMode = initialItemType === 'tapete' || 
 (!!initialService && initialService.type === 'lavagem' && initialService.items.length > 0 && initialService.items.every(i => i.type === 'tapete'));

 const { register, control, handleSubmit, watch, setValue, getValues, setError, formState: { errors } } = useForm<ServiceFormData>({
 resolver: zodResolver(serviceSchema),
 defaultValues: {
 client_id: initialClient?.id || initialService?.client_id || undefined,
 type: initialService?.type || (isTapeteMode ? 'lavagem' : 'limpeza'),
 items: initialService?.items || [{ description: '', type: isTapeteMode ? 'tapete' : 'estofado', dirt_level: 'medio', price: 0, width: '', length: '', fabric_type: '', observations: '' }],
 discount: initialService?.discount || 0,
 travel_fee: initialService?.extra_fees?.find(f => f.name === 'Deslocamento')?.value ?? (
 initialClient 
 ? calculateTravelFee(initialClient.cep, settings.baseCep, settings.freeRadiusKm, settings.travelFee) 
 : 0
 ),
 scheduled_at_date: initialDateStr,
 scheduled_at_time: initialService ? format(new Date(initialService.scheduled_at), 'HH:mm') : (preSelectedTime || (initialDate ? '09:05' : '09:00')),
 duration: initialService?.duration || 2,
 save_as_orcamento: onlyOrcamento ? true : (initialService ? (initialService.status === 'orcamento') : false),
 team_member_id: initialService?.team_member_id ? String(initialService.team_member_id) : "",
 internal_notes: initialService?.internal_notes || '',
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
    if (watchedType === 'coleta_entrega' || watchedType === 'lavagem') {
      const currentItems = getValues('items');
      currentItems.forEach((item, index) => {
        if (item.type !== 'tapete') {
          setValue(`items.${index}.type`, 'tapete');
        }
      });
    }
  }, [watchedType, getValues, setValue]);

 useEffect(() => {
 if (initialClient) {
 setSelectedClient(initialClient);
 setValue('client_id', initialClient.id);
 const fee = calculateTravelFee(initialClient.cep, settings.baseCep, settings.freeRadiusKm, settings.travelFee);
 setValue('travel_fee', fee);
 } else if (initialService && clients.length > 0) {
 const client = clients.find(c => String(c.id) === String(initialService.client_id));
 if (client) {
 setSelectedClient(client);
 setValue('client_id', client.id!);
 const savedTravelFee = initialService.extra_fees?.find(f => f.name === 'Deslocamento')?.value ?? 
 calculateTravelFee(client.cep, settings.baseCep, settings.freeRadiusKm, settings.travelFee);
 setValue('travel_fee', savedTravelFee);
 }
 }
 }, [initialClient, initialService, clients, setValue, settings]);

 const { fields, append, remove } = useFieldArray({
 control,
 name: 'items'
 });

 const watchedItems = watch('items') || [];
 const watchedDiscount = watch('discount') || 0;
 const watchedTravelFee = watch('travel_fee') ?? 0;

 const handleRugCalc = (index: number, fieldName: 'width' | 'length' | 'fabric_type', val: string) => {
 const item = { ...getValues(`items.${index}`) };
 (item as any)[fieldName] = val;

 if (item.type === 'tapete' && item.width && item.length && item.fabric_type) {
 const pricingObj = (settings.rugPricing || []).find(r => r.name === item.fabric_type);
 if (pricingObj) {
 const w = parseFloat(String(item.width).replace(',', '.'));
 const l = parseFloat(String(item.length).replace(',', '.'));
 if (!isNaN(w) && !isNaN(l) && w > 0 && l > 0) {
 const area = w * l;
 const calculatedPrice = area * pricingObj.pricePerSqm;
 setValue(`items.${index}.price`, calculatedPrice, { shouldDirty: true, shouldValidate: true });
 const newDesc = `Tapete ${pricingObj.name} - ${w}x${l}m`;
 setValue(`items.${index}.description`, newDesc, { shouldDirty: true, shouldValidate: true });
 }
 }
 }
 };

 const filteredClients = clients.filter(c => 
 c.name.toLowerCase().includes(clientSearch.toLowerCase()) || 
 c.phone.includes(clientSearch)
 );

 const calculateTotals = () => {
 const subtotal = watchedItems.reduce((acc, item) => acc + (item?.price || 0), 0);
 const travelFee = typeof watchedTravelFee === 'number' ? watchedTravelFee : 0;
 const total = subtotal + travelFee - watchedDiscount;
 return { subtotal, travelFee, total };
 };

 const totals = calculateTotals();
 const isEditingScheduled = initialService && !duplicateAsNew && initialService.status !== 'orcamento';

 const handleSelectClient = (client: any) => {
 setSelectedClient(client);
 setValue('client_id', client.id);
 setClientSearch('');
 const fee = calculateTravelFee(client.cep, settings.baseCep, settings.freeRadiusKm, settings.travelFee);
 setValue('travel_fee', fee);
 };

 const onSubmit = async (data: ServiceFormData) => {
 try {
 const isOrcamento = onlyOrcamento || data.save_as_orcamento;
 let scheduledAt = isOrcamento ? new Date() : (initialService ? new Date(initialService.scheduled_at) : new Date());
 
 if (!isOrcamento && data.scheduled_at_date && data.scheduled_at_time) {
 const [year, month, day] = data.scheduled_at_date.split('-').map(Number);
 const [hours, minutes] = data.scheduled_at_time.split(':').map(Number);
 scheduledAt = new Date(year, month - 1, day, hours, minutes);

 if (!isEditingScheduled && scheduledAt.getTime() <= Date.now()) {
 setError('scheduled_at_date', { type: 'manual', message: 'Agendar uma data e hora válida' });
 setError('scheduled_at_time', { type: 'manual', message: 'Agendar uma data e hora válida' });
 return;
 }

 if (data.team_member_id) {
 const techId = Number(data.team_member_id);
 const conflict = services.find(s => 
 (!initialService || s.id !== initialService.id) &&
 s.status !== 'orcamento' && 
 s.status !== 'cancelado' &&
 !s.is_delivery &&
 s.team_member_id === techId &&
 Math.abs(differenceInHours(new Date(s.scheduled_at), scheduledAt)) < Math.max(data.duration || 2, s.duration || 2)
 );

 if (conflict && !isEditingScheduled) {
 const confirmText = `⚠️ CONFLITO DE AGENDA: Este técnico já possui um serviço em ${format(new Date(conflict.scheduled_at), 'HH:mm')} do dia ${format(new Date(conflict.scheduled_at), 'dd/MM')}.\n\nIsso pode comprometer a pontualidade. Deseja agendar mesmo assim?`;
 if (!window.confirm(confirmText)) return;
 }
 }
 }

 const mappedItems = data.items.map(i => ({
 id: (i as any).id || Math.random().toString(36).substr(2, 9),
 description: i.description || 'Serviço de limpeza padrão',
 type: i.type,
 fabric_type: i.fabric_type || 'Geral',
 dirt_level: i.dirt_level,
 price: Number(i.price || 0),
 width: i.width ? parseFloat(String(i.width).replace(',', '.')) : undefined,
 length: i.length ? parseFloat(String(i.length).replace(',', '.')) : undefined,
 observations: i.observations || ''
 }));

 if (initialService && !duplicateAsNew) {
 await updateService(Number(initialService.id), {
 client_id: data.client_id,
 team_member_id: !isOrcamento && data.team_member_id ? Number(data.team_member_id) : (initialService ? null as any : undefined),
 type: data.type,
 items: mappedItems,
 total_price: totals.total,
 discount: data.discount || 0,
 duration: data.duration || 2,
 extra_fees: totals.travelFee > 0 ? [{ name: 'Deslocamento', value: totals.travelFee }] : [],
 status: isOrcamento ? 'orcamento' : (initialService.status === 'orcamento' ? 'agendado' : initialService.status),
 scheduled_at: scheduledAt,
 has_conflict: !isOrcamento && !!data.team_member_id && services.some(s => 
 s.id !== initialService.id &&
 s.status !== 'orcamento' && 
 s.status !== 'cancelado' &&
 !s.is_delivery &&
 s.team_member_id === Number(data.team_member_id) &&
 Math.abs(differenceInHours(new Date(s.scheduled_at), scheduledAt)) < Math.max(data.duration || 2, s.duration || 2)
 ),
 expires_at: isOrcamento ? addDays(new Date(), settings.budgetExpirationDays ?? 15) : undefined,
 internal_notes: data.internal_notes || '',
 technician_notes: !isOrcamento ? (data.technician_notes || '') : 'Não disponível para orçamentos',
 });
 } else {
 await addService({
 client_id: data.client_id,
 team_member_id: !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined,
 type: data.type,
 items: mappedItems,
 total_price: totals.total,
 discount: data.discount || 0,
 duration: data.duration || 2,
 extra_fees: totals.travelFee > 0 ? [{ name: 'Deslocamento', value: totals.travelFee }] : [],
 status: isOrcamento ? 'orcamento' : 'agendado',
 scheduled_at: scheduledAt,
 has_conflict: !isOrcamento && !!data.team_member_id && services.some(s => 
 s.status !== 'orcamento' && 
 s.status !== 'cancelado' &&
 !s.is_delivery &&
 s.team_member_id === Number(data.team_member_id) &&
 Math.abs(differenceInHours(new Date(s.scheduled_at), scheduledAt)) < Math.max(data.duration || 2, s.duration || 2)
 ),
 expires_at: isOrcamento ? addDays(new Date(), settings.budgetExpirationDays ?? 15) : undefined,
 internal_notes: data.internal_notes || '',
 technician_notes: !isOrcamento ? (data.technician_notes || '') : 'Não disponível para orçamentos',
 });
 }
 onSuccess();
    } catch (error) {
      console.error("Erro ao salvar serviço no banco de dados:", error);
      toast.error("Houve um erro técnico ao salvar no banco de dados. Detalhes: " + (error as any).message);
    }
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

 const getPriceSuggestion = (index: number) => {
 const item = watchedItems[index];
 const history = services.flatMap(s => s.items);
 const suggestion = suggestPrice(history, item.type, item.dirt_level);
 if (suggestion.avg > 0) {
 setValue(`items.${index}.price`, suggestion.avg);
 }
 };

 return (
 <form onSubmit={handleSubmit(onSubmit as any, onInvalid)} className="space-y-3 sm:space-y-4 max-w-full overflow-hidden">
 {/* Client Selection */}
 <div className="space-y-1.5 sm:space-y-2">
 <label className="text-xs sm:text-sm font-semibold text-slate-200 ">Cliente *</label>
 {selectedClient ? (
 <div className="flex items-center justify-between p-2 sm:p-3 bg-blue-900/30 backdrop-blur-md border border-blue-200 rounded-xl">
 <div className="flex items-center gap-2 sm:gap-3">
 <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
 {selectedClient.name?.charAt(0).toUpperCase() || 'C'}
 </div>
 <div className="min-w-0">
 <p className="font-black text-white text-sm italic">{selectedClient.name}</p>
 <p className="text-xs sm:text-xs text-slate-300 truncate">{formatPhone(selectedClient.phone)} • {formatCEP(selectedClient.cep)}</p>
 </div>
 </div>
 <Button variant="ghost" size="sm" onClick={() => setSelectedClient(null)} className="h-8 text-xs shrink-0">Trocar</Button>
 </div>
 ) : (
 <div className="relative">
 <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
 <Input 
 placeholder="Buscar cliente por nome ou telefone..." 
 className="pl-8 sm:pl-10 text-xs sm:text-sm"
 value={clientSearch}
 onChange={(e) => setClientSearch(e.target.value)}
 />
 {clientSearch.length > 0 && (
 <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-xl shadow-xl max-h-60 overflow-y-auto">
 {filteredClients.map(client => (
 <button
 key={client.id}
 type="button"
 onClick={() => handleSelectClient(client)}
 className="w-full text-left px-3 py-2 hover:bg-white/10 backdrop-blur-md border-b border-slate-50 last:border-none"
 >
 <p className="font-black text-white text-sm italic">{client.name}</p>
 <p className="text-xs sm:text-xs text-slate-300 truncate">{formatPhone(client.phone)} • {client.address}{client.bairro ? ` • ${client.bairro}` : ''}{client.cidade ? ` • ${client.cidade}` : ''}</p>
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

 <div className={cn("grid gap-2.5 sm:gap-4", isTapeteMode ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2")}>
 {!isTapeteMode && (
 <div className="space-y-1">
 <label className="text-xs sm:text-sm font-semibold text-slate-200 ">Tipo de Serviço</label>
 <select 
 {...register('type')} 
 className="w-full rounded-lg border border-white/10 bg-slate-900/40 backdrop-blur-md px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm focus:border-blue-900 focus:ring-2 focus:ring-blue-900/20 "
 >
 <option value="limpeza">Limpeza</option>
 <option value="lavagem">Lavagem de Tapete</option>
 <option value="coleta_entrega">Coleta/Entrega</option>
 <option value="impermeabilizacao">Impermeabilização (Blindagem)</option>
 </select>
 </div>
 )}
 
 <div className="flex flex-col gap-1.5 justify-end">
   {!onlyOrcamento && !watch('save_as_orcamento') && (
   <div className="flex gap-2 items-end">
     <div className={cn("flex flex-1 gap-2", isEditingScheduled && "hidden")}>
       <Input label="Data" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('scheduled_at_date')} error={errors.scheduled_at_date?.message} />
       <Input label="Hora" type="time" {...register('scheduled_at_time')} error={errors.scheduled_at_time?.message} />
     </div>
     {isEditingScheduled && (
       <div className="flex-1 flex flex-col justify-center px-3 py-1.5 bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-xl h-[42px] sm:h-[46px]">
         <span className="text-xs font-black text-blue-300 uppercase tracking-widest leading-none">Agendamento Mantido</span>
         <span className="text-xs sm:text-sm font-black text-white leading-tight">{format(new Date(initialService!.scheduled_at), "dd/MM 'às' HH:mm")}</span>
       </div>
     )}
     <div className={cn("w-20", isEditingScheduled && "w-24")}>
        <NumericInput label="Duração (h)" inputMode="numeric" {...register('duration', { valueAsNumber: true })} error={errors.duration?.message} />
     </div>
   </div>
   )}
 </div>
 </div>

 {!onlyOrcamento && !watch('save_as_orcamento') && (
 <div className="space-y-1">
 <label className="text-xs sm:text-sm font-semibold text-slate-200 ">Técnico Responsável</label>
 <select 
 {...register('team_member_id')} 
 className="w-full rounded-lg border border-white/10 bg-slate-900/40 backdrop-blur-md px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm focus:border-blue-900 focus:ring-2 focus:ring-blue-900/20 "
 >
 <option value="">Ainda não definido</option>
 {team && team.filter(m => m.role === 'tecnico' && m.active).map(m => (
 <option key={m.id} value={m.id}>{m.name}</option>
 ))}
 </select>
 </div>
 )}

 {/* Items List */}
 <div className="space-y-2.5 sm:space-y-3">
 <div className="flex justify-between items-center">
 <h3 className="font-extrabold text-xs sm:text-sm text-slate-950 uppercase tracking-wider">Itens do Orçamento</h3>
 <Button type="button" variant="outline" size="sm" onClick={() => append({ description: '', type: (isTapeteMode || watchedType === 'coleta_entrega' || watchedType === 'lavagem') ? 'tapete' : 'estofado', dirt_level: 'medio', price: 0, observations: '', width: '', length: '', fabric_type: '' })} className="h-8 text-xs py-1">
 <Plus size={14} className="mr-1" /> Add Item
 </Button>
 </div>
 
 <div className="space-y-2 max-h-[400px] md:max-h-[50vh] overflow-y-auto pr-1">
 {fields.map((field, index) => (
 <div key={field.id} className="p-2.5 sm:p-3 bg-white/10 backdrop-blur-md rounded-xl space-y-2 border border-white/10 ">
 <div className="flex justify-between items-start gap-2">
 {watchedItems[index]?.type !== 'tapete' && (
 <Input 
 placeholder="ex: Sofá 2 lugares" 
 {...register(`items.${index}.description` as const)} 
 error={errors.items?.[index]?.description?.message}
 className="h-8"
 />
 )}
 {fields.length > 1 && (
 <button onClick={() => remove(index)} className="p-1.5 text-red-500 hover:bg-red-900/20 backdrop-blur-md rounded-lg shrink-0 mt-1 ml-auto"><Trash2 size={16} /></button>
 )}
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 {watchedItems[index]?.type !== 'tapete' && (
 <div className="space-y-0.5">
 <label className="text-xs uppercase font-bold text-slate-300">Tipo</label>
 <select 
 {...register(`items.${index}.type` as const)} 
 className="w-full text-xs bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-lg p-1"
 >
 <option value="estofado">Estofado</option>
 <option value="carpete">Carpete</option>
 <option value="tapete">Tapete</option>
 <option value="colchao">Colchão</option>
 </select>
 </div>
 )}

 {watchedItems[index]?.type === 'tapete' ? (
 <>
 <div className="space-y-0.5">
 <label className="text-xs uppercase font-bold text-slate-300">Tecido</label>
 <select 
 {...register(`items.${index}.fabric_type` as const, {
 onChange: (e) => handleRugCalc(index, 'fabric_type', e.target.value)
 })} 
 className="w-full text-xs bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-lg p-1"
 >
 <option value="">Selecione...</option>
 {(settings.rugPricing || []).map(r => (
 <option key={r.id} value={r.name}>{r.name} (R$ {formatCurrency(r.pricePerSqm)}/m²)</option>
 ))}
 </select>
 </div>
 <div className="space-y-0.5">
 <label className="text-xs uppercase font-bold text-slate-300">Larg.(m)</label>
 <NumericInput 
 
 inputMode="decimal"
 placeholder="ex: 2,5"
 className="h-7 text-xs"
 {...register(`items.${index}.width` as const, {
 onChange: (e) => handleRugCalc(index, 'width', e.target.value)
 })}
 />
 </div>
 <div className="space-y-0.5">
 <label className="text-xs uppercase font-bold text-slate-300">Comp.(m)</label>
 <NumericInput 
 
 inputMode="decimal"
 placeholder="ex: 2"
 className="h-7 text-xs"
 {...register(`items.${index}.length` as const, {
 onChange: (e) => handleRugCalc(index, 'length', e.target.value)
 })}
 />
 </div>
 </>
 ) : (
 <>
   <div className="space-y-0.5">
   <label className="text-xs uppercase font-bold text-slate-300">Sujeira</label>
   <select 
   {...register(`items.${index}.dirt_level` as const)} 
   className="w-full text-xs bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-lg p-1"
   >
   <option value="baixo">Baixo</option>
   <option value="medio">Médio</option>
   <option value="alto">Alto</option>
   </select>
   </div>
   <div className="space-y-0.5">
   <label className="text-xs uppercase font-bold text-slate-300 block sm:hidden">&nbsp;</label>
   <button 
   type="button"
   onClick={() => getPriceSuggestion(index)}
   className="w-full text-xs sm:text-xs py-1.5 bg-blue-900/30 backdrop-blur-md text-blue-700 rounded-lg hover:bg-blue-100 font-semibold h-7 sm:h-8 leading-none"
   >
   Sugerir
   </button>
   </div>
 </>
 )}

 <div className="space-y-0.5">
 <Controller
 control={control}
 name={`items.${index}.price`}
 render={({ field: { onChange, value } }) => {
 return (
 <CurrencyInput 
 label="Valor Final" 
 className={cn("font-black text-white h-7 text-xs", watchedItems[index]?.type === 'tapete' ? "bg-amber-900/20 backdrop-blur-md" : "")}
 value={value as number}
 onChange={onChange}
 error={errors.items?.[index]?.price?.message}
 />
 );
 }}
 />
 </div>
 </div>
 <div className="mt-2 space-y-0.5">
 <label className="text-xs uppercase font-bold text-slate-300">Observações do Item</label>
 <Input 
 placeholder="ex: xixi, manchas existentes, rasgos..." 
 {...register(`items.${index}.observations` as const)} 
 className="h-7 text-xs bg-white/50"
 />
 </div>
 {watchedType === 'impermeabilizacao' && watchedItems[index]?.type === 'carpete' && (
 <p className="text-xs text-amber-600 font-medium">⚠️ Impermeabilização indisponível para carpetes.</p>
 )}
 </div>
 ))}
 </div>
 </div>

 {/* Summary */}
 <div className="flex justify-between text-xs sm:text-sm text-slate-300 mb-2 font-bold px-1 lg:px-2">
                <span>Subtotal Itens</span>
                <span className="font-medium">R$ {formatCurrency(totals.subtotal)}</span>
              </div>
 <div className="flex justify-between items-center text-xs">
 <span className="text-slate-300 flex items-center gap-1"><MapPin size={10} /> Deslocamento:</span>
 <Controller
 control={control}
 name="travel_fee"
 render={({ field: { onChange, value } }) => {
 return (
 <div className="flex items-center gap-1 group">
 <CurrencyInput
 className="w-24 bg-slate-800 text-amber-300 text-right font-bold focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 py-0.5 border border-slate-700 font-mono text-xs shadow-inner transition-all hover:border-slate-600 focus:border-amber-400"
 value={value as number ?? 0}
 onChange={onChange}
 />
 </div>
 );
 }}
 />
 </div>
 <div className="flex justify-between items-center bg-blue-900 text-white p-3 sm:p-4 rounded-xl shadow-inner border border-blue-800">
                <span className="font-black text-sm sm:text-base uppercase tracking-widest text-blue-100">Total do Pedido</span>
                <span className="text-sm sm:text-lg font-black text-blue-400">R$ {formatCurrency(totals.total)}</span>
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
 Item {idx + 1}: {Object.entries(itemErr).map(([k, e]: [string, any]) => `${k === 'price' ? 'Preço' : k === 'description' ? 'Descrição' : k}: ${e?.message}`).join(', ')}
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

 <div className="flex flex-col items-end gap-2 pt-3 border-t border-white/10 ">
 <div className="flex justify-end gap-2 sm:gap-3 w-full">
 <Button type="button" variant="ghost" onClick={onCancel} className="h-9 sm:h-11 font-bold uppercase tracking-wider text-xs sm:text-xs px-3 sm:px-6">Cancelar</Button>
 <Button 
 type="submit" 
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
 );
}
