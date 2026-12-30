import React, { useState } from 'react';
import { Service, ServiceItem } from '../types';
import { Button } from './ui/Button';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertCircle, Calendar, User } from 'lucide-react';
import { useServices } from '../hooks/useServices';

interface RetrabalhoModalProps {
 service: Service;
 clientName: string;
 technicianName: string;
 onSuccess: () => void;
 onCancel: () => void;
}

export default function RetrabalhoModal({ service, clientName, technicianName, onSuccess, onCancel }: RetrabalhoModalProps) {
 const [selectedItems, setSelectedItems] = useState<string[]>([]);
 const [reason, setReason] = useState('');
 const [reworkError, setReworkError] = useState('');
 const { addService } = useServices();

 const handleCreateRework = async () => {
 if (selectedItems.length === 0 || !reason) return;

 setReworkError('');

 const itemsToRework = service.items.filter(item => selectedItems.includes(item.id));
 const reworkItemsLabel = itemsToRework
 .map(item => item.description?.trim() || item.type)
 .filter(Boolean)
 .join(', ');
 
 // Create new service with status 'retrabalho' and price 0
 const newService: Omit<Service, 'id' | 'created_at'> = {
 client_id: service.client_id,
 team_member_id: undefined,
 type: service.type,
 items: itemsToRework.map(item => ({
   ...item,
   price: 0,
   rug_status: undefined,
   rug_delivered_at: undefined,
   return_reason: undefined,
 })),
 total_price: 0,
 discount: 0,
 extra_fees: [],
 status: 'retrabalho',
 scheduled_at: new Date(),
 technician_notes: `RETRABALHO — Item(ns): ${reworkItemsLabel}. Motivo: ${reason}`,
 internal_notes: `Retrabalho referente ao(s) item(ns): ${reworkItemsLabel}`,
 rework_reason: reason,
 original_service_id: service.id
 };

 await addService(newService as any);
 onSuccess();
 };

 return (
 <div className="p-6 space-y-6">
 <div className="bg-slate-700/60 backdrop-blur-md p-4 rounded-xl space-y-3 border border-white/20 shadow-inner">
 <div className="flex justify-between items-center">
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">Cliente</span>
 <span className="text-sm font-black text-white uppercase italic">{clientName}</span>
 </div>
 <div className="flex justify-between items-center">
 <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">Técnico Responsável</span>
 <span className="text-xs font-black uppercase px-3 py-1 bg-blue-950 text-blue-400 rounded-full flex items-center gap-1.5 shadow-sm border border-blue-800">
 <User size={13} className="text-blue-500 animate-pulse" /> {technicianName}
 </span>
 </div>
 </div>

 <div className="space-y-3">
 <label className="text-xs font-black uppercase text-sky-400 flex items-center gap-2 tracking-wider">
 <span className="h-2.5 w-2.5 rounded-full bg-sky-400 animate-pulse" />
 Selecione os itens para retrabalho
 </label>
 <div className="grid grid-cols-1 gap-2">
 {service.items.map(item => {
 const isSelected = selectedItems.includes(item.id);
 return (
 <button
 key={item.id}
 onClick={() => {
 if (isSelected) {
 setSelectedItems(selectedItems.filter(id => id !== item.id));
 } else {
 setSelectedItems([...selectedItems, item.id]);
 }
 }}
 className={`p-4 rounded-xl border text-left transition-all flex justify-between items-center relative overflow-hidden group ${
 isSelected 
 ? "bg-sky-950/60 border-sky-500/50 shadow-md scale-[1.01]" 
 : "bg-white dark:bg-slate-800/80 backdrop-blur-md border-white/20 hover:border-blue-400 hover:scale-[1.005]"
 }`}
 >
 {isSelected && (
 <div className="absolute left-0 top-0 bottom-0 w-1 bg-sky-400 " />
 )}
 <div>
 <p className={`text-sm font-black uppercase transition-colors ${isSelected ? "text-sky-300 " : "text-white "}`}>{item.description}</p>
 <p className="text-[10px] text-slate-700 dark:text-slate-300 font-extrabold uppercase italic tracking-widest mt-0.5">{item.type}</p>
 </div>
 {isSelected ? (
 <div className="w-5 h-5 bg-sky-500 rounded-full flex items-center justify-center text-white font-black text-xs shadow-sm">
 ✓
 </div>
 ) : (
 <div className="w-5 h-5 rounded-full border border-slate-300 transition-all group-hover:border-blue-400" />
 )}
 </button>
 );
 })}
 </div>
 </div>

 <div className="space-y-3">
 <label className="text-xs font-black uppercase text-sky-400 flex items-center gap-2 tracking-wider">
 <span className="h-2.5 w-2.5 rounded-full bg-sky-400 animate-pulse" />
 Motivo do Retrabalho
 </label>
 <textarea
 value={reason}
 onChange={(e) => setReason(e.target.value)}
 placeholder="Ex: Ficou uma mancha, cheiro forte, canto sem limpar..."
 className="w-full p-4 rounded-xl border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none min-h-[90px] shadow-sm font-medium placeholder:text-slate-700 dark:text-slate-300"
 />
 </div>

 {reworkError && (
 <p className="text-xs text-red-650 font-bold bg-red-900/20 backdrop-blur-md p-3 rounded-xl border border-red-200">
 {reworkError}
 </p>
 )}

 <div className="flex gap-3 pt-4">
 <Button variant="outline" className="flex-1" onClick={onCancel}>Cancelar</Button>
 <Button 
 variant="primary" 
 className="flex-1 shadow-lg shadow-blue-500/20" 
 disabled={selectedItems.length === 0 || !reason}
 onClick={handleCreateRework}
 >
 Criar Retrabalho
 </Button>
 </div>
 </div>
 );
}
