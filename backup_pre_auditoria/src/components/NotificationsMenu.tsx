import React, { useState, useRef, useEffect } from 'react';
import { Bell, MessageSquare, Clock, User, X, AlertTriangle, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUI } from '../contexts/UIContext';
import { useServices } from '../hooks/useServices';
import { useClients } from '../hooks/useClients';
import { isTomorrow, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getWhatsAppLink } from '../utils/whatsapp';
import { Button } from './ui/Button';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

export const NotificationsMenu = () => {
 const { services } = useServices();
 const { clients } = useClients();
 const [isOpen, setIsOpen] = useState(false);
 const menuRef = useRef<HTMLDivElement>(null);
 const navigate = useNavigate();
 const { setAgendaView, setAgendaDate } = useUI();

 const tomorrowServices = services.filter(s => 
 isTomorrow(new Date(s.scheduled_at)) && s.status === 'agendado'
 );

 const reworkServices = services.filter(s => s.rework_reason && s.status !== 'cancelado' && s.status !== 'concluido');

 const totalNotifications = tomorrowServices.length + reworkServices.length;

 useEffect(() => {
 const handleClickOutside = (event: MouseEvent) => {
 if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
 setIsOpen(false);
 }
 };
 document.addEventListener('mousedown', handleClickOutside);
 return () => document.removeEventListener('mousedown', handleClickOutside);
 }, []);

 const handleConfirm = (service: any) => {
 const client = clients.find(c => c.id === service.client_id);
 if (!client) return;
 
 // Abrir apenas o chat com o cliente, sem mensagem pré-definida
 window.open(getWhatsAppLink(client.phone, ''), '_blank');
 };

 return (
 <div className="relative" ref={menuRef}>
 <button 
 onClick={() => setIsOpen(!isOpen)}
 className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
 >
 <Bell size={20} />
 {totalNotifications > 0 && (
 <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full animate-pulse font-bold">
 {totalNotifications}
 </span>
 )}
 </button>

 <AnimatePresence>
 {isOpen && (
 <motion.div
 initial={{ opacity: 0, y: 10, scale: 0.95 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: 10, scale: 0.95 }}
 className="classic-floating-menu absolute right-0 mt-2 w-80 bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 overflow-hidden z-50"
 >
 <div className="p-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/50 ">
 <h3 className="font-bold text-sm">Alertas e Pendências</h3>
 <button onClick={() => setIsOpen(false)} className="text-slate-300 hover:text-slate-300"><X size={16} /></button>
 </div>

 <div className="max-h-96 overflow-y-auto">
 {reworkServices.length > 0 && (
 <div className="bg-red-50/50 ">
 <div className="px-4 py-2 text-[10px] font-black uppercase text-red-600 tracking-widest italic border-b border-red-100/50">
 ⚠️ Retrabalhos Críticos
 </div>
 {reworkServices.map(service => {
 const client = clients.find(c => c.id === service.client_id);
 return (
 <div 
 key={service.id} 
 onClick={() => {
 setAgendaView('day');
 setAgendaDate(new Date(service.scheduled_at));
 setIsOpen(false);
 navigate('/agenda');
 }}
 className="p-4 border-b border-slate-50 hover:bg-red-50/80 cursor-pointer transition-colors"
 >
 <div className="flex items-start gap-3">
 <div className="bg-red-100 p-2 rounded-lg text-red-600">
 <AlertTriangle size={16} />
 </div>
 <div>
 <p className="text-sm font-bold">{client?.name || 'Cliente'}</p>
 <p className="text-[10px] text-red-500 font-medium italic mt-0.5 line-clamp-1">{service.rework_reason}</p>
 <div className="flex items-center gap-1 text-[9px] text-slate-300 mt-1">
 <span className={cn("px-1.5 py-0.5 rounded-full font-black uppercase", 
 service.status === 'concluido' ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
 )}>
 {service.status}
 </span>
 </div>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 )}

 {tomorrowServices.length > 0 && (
 <div>
 <div className="px-4 py-2 text-[10px] font-black uppercase text-blue-900 tracking-widest italic border-b border-white/20 ">
 📅 Agenda Amanhã
 </div>
 {tomorrowServices.map(service => {
 const client = clients.find(c => c.id === service.client_id);
 return (
 <div key={service.id} className="p-4 border-b border-slate-50 last:border-none hover:bg-slate-700/60 backdrop-blur-md transition-colors">
 <div className="flex items-start gap-3 mb-3">
 <div className="bg-blue-100 p-2 rounded-lg text-blue-900 ">
 <User size={16} />
 </div>
 <div>
 <p className="text-sm font-bold">{client?.name || 'Cliente'}</p>
 <div className="flex items-center gap-1 text-[10px] text-slate-300">
 <Clock size={12} />
 {format(new Date(service.scheduled_at), 'HH:mm')} • {service.items[0]?.description}
 </div>
 </div>
 </div>
 <Button 
 size="sm" 
 variant="primary" 
 className="w-full text-[11px] h-8 bg-sky-600 hover:bg-sky-500 text-white font-bold tracking-wider"
 onClick={() => {
 setAgendaView('day');
 setAgendaDate(new Date(service.scheduled_at));
 setIsOpen(false);
 navigate('/agenda');
 }}
 >
 <Calendar size={14} className="mr-2" />
 VISITAR NA AGENDA
 </Button>
 </div>
 );
 })}
 </div>
 )}

 {totalNotifications === 0 && (
 <div className="p-8 text-center text-slate-300">
 <Clock size={32} className="mx-auto mb-2 opacity-20" />
 <p className="text-xs">Nenhum alerta ou pendência no momento.</p>
 </div>
 )}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 );
};
