import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { db } from '../lib/db';
import { Client, Service, TeamMember, WhatsAppTemplate } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { formatWhatsAppMessageRaw, getWhatsAppLink } from '../utils/whatsapp';
import { formatPhone } from '../utils/formatters';
import { MessageSquare, Copy, Check, Calendar, User } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface WhatsAppModalProps {
 isOpen: boolean;
 onClose: () => void;
 service: Service | null;
 client: Client | null;
 teamMember: TeamMember | null;
}

export default function WhatsAppModal({ isOpen, onClose, service, client, teamMember }: WhatsAppModalProps) {
 const { settings } = useSettings();
 const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
 const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
 const [editedMessage, setEditedMessage] = useState('');
 const [copied, setCopied] = useState(false);
 const [loading, setLoading] = useState(false);

 useEffect(() => {
 if (isOpen) {
 const fetchTemplates = async () => {
 setLoading(true);
 try {
 const list = await db.templates.toArray();
 setTemplates(list);
 if (list.length > 0) {
 let initial = list[0];
 if (service?.status === 'orcamento') {
 initial = list.find(t => t.name.toLowerCase().includes('orçamento')) || list[0];
 } else if (service?.status === 'concluido') {
 initial = list.find(t => t.name.toLowerCase().includes('agradecimento') || t.name.toLowerCase().includes('avaliação')) || list[0];
 } else if (service?.status === 'agendado') {
 initial = list.find(t => t.name.toLowerCase().includes('confirmação')) || list[0];
 }
 setSelectedTemplate(initial);
 }
 } catch (e) {
 console.error('Error fetching templates in WhatsAppModal:', e);
 } finally {
 setLoading(false);
 }
 };
 fetchTemplates();
 }
 }, [isOpen, service?.status]);

 useEffect(() => {
  if (client && service && selectedTemplate) {
  const validade = addDays(new Date(service.created_at || new Date()), settings.budgetExpirationDays ?? 15);
  const validadeFormatada = format(validade, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });

  const formatted = formatWhatsAppMessageRaw(client, service, selectedTemplate.content, {
  technicianName: teamMember?.name || 'ainda a definir',
  companyName: settings.companyName,
  validadeOrcamentoFormatada: validadeFormatada
  });
  setEditedMessage(formatted);
  }
  }, [selectedTemplate, client, service, teamMember, settings.companyName, settings.budgetExpirationDays]);

 if (!isOpen || !client || !service) return null;

 const handleCopy = async () => {
 try {
 await navigator.clipboard.writeText(editedMessage);
 setCopied(true);
 setTimeout(() => setCopied(false), 2000);
 } catch (e) {
 console.error('Failed to copy text:', e);
 }
 };

 const handleSend = () => {
 const link = getWhatsAppLink(client.phone, encodeURIComponent(editedMessage));
 window.open(link, '_blank');
 onClose();
 };

 return (
 <Modal isOpen={isOpen} onClose={onClose} title="Enviar Mensagem por WhatsApp">
 <div className="p-4 sm:p-6 space-y-5">
 {/* Recipient info banner */}
 <div className="bg-slate-700/60 backdrop-blur-md p-4 rounded-xl space-y-1 border border-white/20 ">
 <div className="grid grid-cols-2 gap-4">
 <div>
 <span className="text-[9px] font-black uppercase text-slate-300 block tracking-widest">Cliente</span>
 <span className="text-xs sm:text-sm font-bold text-white truncate block">{client.name}</span>
 </div>
 <div>
 <span className="text-[10px] sm:text-xs text-slate-300 uppercase font-black tracking-widest block mb-0.5">Telefone</span>
 <span className="text-xs sm:text-sm font-semibold text-slate-200 block">{formatPhone(client.phone)}</span>
 </div>
 </div>
 </div>

 {/* Template selector */}
 <div className="space-y-1.5 border-t border-white/20 pt-4">
 <label className="text-[10px] font-black uppercase text-slate-300 block tracking-widest">
 Selecione o Modelo de Mensagem
 </label>
 {loading ? (
 <div className="h-10 bg-white/10 animate-pulse rounded-lg" />
 ) : (
 <select
 value={selectedTemplate?.id || ''}
 onChange={(e) => {
 const found = templates.find(t => t.id === Number(e.target.value));
 if (found) setSelectedTemplate(found);
 }}
 className="w-full px-4 py-2.5 bg-slate-800/80 backdrop-blur-md border-2 border-white/20 rounded-xl font-medium focus:border-blue-900 text-white outline-none transition-all text-xs sm:text-sm shadow-xs"
 >
 {templates.length === 0 ? (
 <option value="">Sem templates de WhatsApp cadastrados</option>
 ) : (
 templates.map(t => (
 <option key={t.id} value={t.id}>
 {t.name}
 </option>
 ))
 )}
 </select>
 )}
 </div>

 {/* Msg editor */}
 <div className="space-y-1.5">
 <div className="flex justify-between items-center">
 <label className="text-[10px] font-black uppercase text-slate-300 block tracking-widest">
 Editar Mensagem antes de enviar
 </label>
 <span className="text-[9px] text-slate-300 bg-white/10 px-2 py-0.5 rounded-full font-mono">
 {editedMessage.length} caracteres
 </span>
 </div>
 <textarea
 value={editedMessage}
 onChange={(e) => setEditedMessage(e.target.value)}
 rows={4}
 className="w-full px-4 py-3 bg-slate-800/80 backdrop-blur-md border-2 border-white/20 rounded-xl focus:border-blue-900 text-white outline-none transition-all text-xs sm:text-sm font-sans resize-none"
 placeholder="Digite o conteúdo da mensagem..."
 />
 </div>

 {/* Preview Frame */}
 <div className="space-y-2">
 <span className="text-[10px] font-black uppercase text-slate-300 block tracking-widest">
 Visualização de Envio (Prévia no Chat)
 </span>
 <div className="bg-[#efeae2] p-4 rounded-xl border border-white/20 font-sans text-xs relative overflow-hidden flex flex-col justify-start min-h-[120px] max-h-[180px] overflow-y-auto">
 <div className="bg-[#e2f9cb] self-end rounded-l-lg rounded-br-lg p-3 max-w-[85%] text-white relative shadow-sm border border-[#d2edd0] z-10">
 <p className="whitespace-pre-wrap break-words leading-relaxed text-[11px] font-normal">{editedMessage || 'Sem conteúdo de mensagem...'}</p>
 <div className="flex items-center justify-end gap-1 mt-1 text-[8px] text-slate-300 select-none">
 <span>12:00</span>
 <span className="text-emerald-500 ">✓✓</span>
 </div>
 </div>
 </div>
 </div>

 {/* Action button triggers */}
 <div className="grid grid-cols-2 gap-3 pt-2">
 <Button
 id="whatsapp-modal-copy-btn"
 variant="outline"
 onClick={handleCopy}
 className="font-bold text-[11px] sm:text-xs flex items-center justify-center gap-2 h-11 border-2 active:scale-95 transition-all bg-slate-800/80 backdrop-blur-md "
 >
 {copied ? (
 <>
 <Check size={14} className="text-emerald-500" />
 <span>Copiado!</span>
 </>
 ) : (
 <>
 <Copy size={14} />
 <span>Copiar Mensagem</span>
 </>
 )}
 </Button>
 <Button
 id="whatsapp-modal-send-btn"
 variant="primary"
 onClick={handleSend}
 className="font-black text-[11px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 h-11 bg-emerald-500 hover:bg-emerald-400 border-none shadow-[3px_3px_0px_#064e3b] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] active:scale-95 text-white"
 >
 <MessageSquare size={14} />
 <span>Enviar WhatsApp</span>
 </Button>
 </div>
 </div>
 </Modal>
 );
}
