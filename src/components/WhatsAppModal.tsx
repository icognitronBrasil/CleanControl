import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Client, Service, TeamMember, WhatsAppTemplate, WhatsAppTemplateRecipient } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { useTeam } from '../hooks/useTeam';
import { formatWhatsAppMessageRaw, getWhatsAppLink } from '../utils/whatsapp';
import { inferTemplateRecipient, syncAndDeduplicateWhatsAppTemplates } from '../utils/whatsappTemplates';
import { formatPhone } from '../utils/formatters';
import { MessageSquare, Copy, Check, User, Wrench, AlertCircle } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: Service | null;
  client: Client | null;
  teamMember: TeamMember | null;
}

export default function WhatsAppModal({ isOpen, onClose, service, client, teamMember }: WhatsAppModalProps) {
  const { settings } = useSettings();
  const { team } = useTeam();

  const [recipientMode, setRecipientMode] = useState<WhatsAppTemplateRecipient>('cliente');
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<number | ''>('');
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
  const [editedMessage, setEditedMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const activeTeam = useMemo(() => team.filter(t => t.active !== false), [team]);

  const activeTechnician = useMemo<TeamMember | null>(() => {
    if (selectedTechnicianId !== '') {
      const found = team.find(t => t.id === Number(selectedTechnicianId));
      if (found) return found;
    }
    return teamMember || null;
  }, [selectedTechnicianId, team, teamMember]);

  // Reset modal state whenever opened for a new service
  useEffect(() => {
    if (isOpen) {
      setRecipientMode('cliente');
      setSelectedTechnicianId(teamMember?.id ?? '');
      setCopied(false);

      const fetchTemplates = async () => {
        setLoading(true);
        try {
          const list = await syncAndDeduplicateWhatsAppTemplates();
          setTemplates(list);
        } catch (e) {
          console.error('Error fetching templates in WhatsAppModal:', e);
        } finally {
          setLoading(false);
        }
      };
      fetchTemplates();
    }
  }, [isOpen, service?.id, teamMember?.id]);

  // Filter templates for the active recipient mode (Cliente vs Técnico)
  const filteredTemplates = useMemo(() => {
    const byRecipient = templates.filter(t => inferTemplateRecipient(t) === recipientMode);
    return byRecipient.length > 0 ? byRecipient : templates;
  }, [templates, recipientMode]);

  // Pick the most appropriate default template when recipientMode or template list changes
  useEffect(() => {
    if (!isOpen || filteredTemplates.length === 0) {
      setSelectedTemplate(null);
      return;
    }

    let initial = filteredTemplates[0];
    if (recipientMode === 'tecnico') {
      if (service?.type === 'coleta_entrega' || service?.is_delivery) {
        initial =
          filteredTemplates.find(t => t.name.toLowerCase().includes('rota') || t.name.toLowerCase().includes('coleta')) ||
          filteredTemplates[0];
      } else {
        initial =
          filteredTemplates.find(t => t.name.toLowerCase().includes('ordem de serviço') || t.name.toLowerCase().includes('ordem de servico')) ||
          filteredTemplates[0];
      }
    } else {
      if (service?.status === 'orcamento') {
        initial = filteredTemplates.find(t => t.name.toLowerCase().includes('orçamento')) || filteredTemplates[0];
      } else if (service?.status === 'concluido') {
        initial =
          filteredTemplates.find(t => t.name.toLowerCase().includes('agradecimento') || t.name.toLowerCase().includes('avaliação')) ||
          filteredTemplates[0];
      } else if (service?.status === 'agendado') {
        initial = filteredTemplates.find(t => t.name.toLowerCase().includes('confirmação')) || filteredTemplates[0];
      }
    }

    setSelectedTemplate(initial);
  }, [isOpen, recipientMode, filteredTemplates, service?.status, service?.type, service?.is_delivery]);

  // Format message whenever template, recipient, technician, or service changes
  useEffect(() => {
    if (client && service && selectedTemplate) {
      const validade = service.expires_at
        ? new Date(service.expires_at)
        : addDays(new Date(service.created_at || new Date()), settings.budgetExpirationDays ?? 15);
      const validadeFormatada = format(validade, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });

      const formatted = formatWhatsAppMessageRaw(client, service, selectedTemplate.content, {
        technicianName: activeTechnician?.name || 'ainda a definir',
        companyName: settings.companyName,
        validadeOrcamentoFormatada: validadeFormatada,
        recipientMode,
      });
      setEditedMessage(formatted);
    }
  }, [selectedTemplate, client, service, activeTechnician, settings.companyName, settings.budgetExpirationDays]);

  if (!isOpen || !client || !service) return null;

  const targetPhone = recipientMode === 'tecnico' ? activeTechnician?.phone || '' : client.phone || '';
  const hasValidTargetPhone = targetPhone.replace(/\D/g, '').length >= 8;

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
    if (!hasValidTargetPhone) {
      toast.error(
        recipientMode === 'tecnico'
          ? 'Selecione um técnico com telefone cadastrado para enviar pelo WhatsApp.'
          : 'Este cliente não possui telefone/WhatsApp cadastrado.'
      );
      return;
    }
    const link = getWhatsAppLink(targetPhone, encodeURIComponent(editedMessage));
    if (!link) return;
    window.open(link, '_blank');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Enviar Mensagem por WhatsApp" size="lg">
      <div className="p-4 sm:p-6 space-y-5">
        {/* Recipient Mode Switcher: Cliente vs Técnico */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest">
            Enviar Mensagem Para
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              id="whatsapp-recipient-cliente"
              onClick={() => setRecipientMode('cliente')}
              className={cn(
                'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer',
                recipientMode === 'cliente'
                  ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200 shadow-md shadow-emerald-500/10'
                  : 'bg-slate-800/60 border-white/15 text-slate-300 hover:border-white/30 hover:text-white'
              )}
            >
              <User size={15} />
              <span>Cliente</span>
            </button>
            <button
              type="button"
              id="whatsapp-recipient-tecnico"
              onClick={() => setRecipientMode('tecnico')}
              className={cn(
                'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer',
                recipientMode === 'tecnico'
                  ? 'bg-amber-600/25 border-amber-500 text-amber-200 shadow-md shadow-amber-500/10'
                  : 'bg-slate-800/60 border-white/15 text-slate-300 hover:border-white/30 hover:text-white'
              )}
            >
              <Wrench size={15} />
              <span>Técnico</span>
            </button>
          </div>
        </div>

        {/* Recipient info banner */}
        {recipientMode === 'cliente' ? (
          <div className="bg-slate-100 dark:bg-slate-800/80 backdrop-blur-md p-4 rounded-xl space-y-2 border border-slate-200 dark:border-white/10">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block tracking-widest">
                  Cliente
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate block">
                  {client.name}
                </span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-black tracking-widest block mb-0.5">
                  Telefone / WhatsApp
                </span>
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  {client.phone ? formatPhone(client.phone) : 'Não informado'}
                </span>
              </div>
            </div>
            {!hasValidTargetPhone && (
              <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                <AlertCircle size={14} className="shrink-0" />
                <span>Cliente sem telefone cadastrado. Você ainda pode copiar a mensagem abaixo.</span>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-100 dark:bg-slate-800/80 backdrop-blur-md p-4 rounded-xl space-y-3 border border-amber-500/30">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-center">
              <div>
                <label className="text-[10px] font-black uppercase text-amber-400 block tracking-widest mb-1">
                  Técnico Destinatário
                </label>
                {activeTeam.length > 0 ? (
                  <select
                    id="whatsapp-technician-select"
                    value={activeTechnician?.id ?? ''}
                    onChange={(e) => setSelectedTechnicianId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-xs sm:text-sm font-bold text-white outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="">-- Selecione o técnico --</option>
                    {activeTeam.map(member => (
                      <option key={member.id} value={member.id}>
                        {member.name} {member.phone ? `(${formatPhone(member.phone)})` : '(Sem telefone)'}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white block">
                    {activeTechnician?.name || 'Nenhum técnico cadastrado'}
                  </span>
                )}
              </div>
              <div>
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-black tracking-widest block mb-0.5">
                  WhatsApp do Técnico
                </span>
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  {activeTechnician?.phone ? formatPhone(activeTechnician.phone) : 'Não informado'}
                </span>
              </div>
            </div>
            {!hasValidTargetPhone && (
              <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                <AlertCircle size={14} className="shrink-0" />
                <span>
                  {activeTechnician
                    ? 'Este técnico não possui telefone cadastrado na aba Equipe.'
                    : 'Nenhum técnico atribuído a este serviço. Selecione um técnico acima ou copie a mensagem.'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Template selector */}
        <div className="space-y-1.5 border-t border-white/20 pt-4">
          <label className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest">
            {recipientMode === 'tecnico'
              ? 'Selecione o Modelo de Mensagem para o Técnico'
              : 'Selecione o Modelo de Mensagem para o Cliente'}
          </label>
          {loading ? (
            <div className="h-10 bg-white/10 animate-pulse rounded-lg" />
          ) : (
            <select
              id="whatsapp-template-select"
              value={selectedTemplate?.id || ''}
              onChange={(e) => {
                const found = filteredTemplates.find(t => t.id === Number(e.target.value));
                if (found) setSelectedTemplate(found);
              }}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-800/80 backdrop-blur-md border-2 border-white/20 rounded-xl font-medium focus:border-blue-500 text-slate-900 dark:text-white outline-none transition-all text-xs sm:text-sm shadow-xs cursor-pointer"
            >
              {filteredTemplates.length === 0 ? (
                <option value="">Sem templates de WhatsApp cadastrados</option>
              ) : (
                filteredTemplates.map(t => (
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
            <label className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest">
              Editar Mensagem antes de enviar
            </label>
            <span className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-200/60 dark:bg-white/10 px-2 py-0.5 rounded-full font-mono">
              {editedMessage.length} caracteres
            </span>
          </div>
          <textarea
            value={editedMessage}
            onChange={(e) => setEditedMessage(e.target.value)}
            rows={recipientMode === 'tecnico' ? 6 : 4}
            className="w-full px-4 py-3 bg-white dark:bg-slate-800/80 backdrop-blur-md border-2 border-white/20 focus:border-blue-500 text-slate-900 dark:text-white outline-none transition-all text-xs sm:text-sm font-sans resize-y"
            placeholder="Digite o conteúdo da mensagem..."
          />
        </div>

        {/* Preview Frame */}
        <div className="space-y-2">
          <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 block tracking-widest">
            Visualização de Envio (Prévia no Chat)
          </span>
          <div className="bg-[#efeae2] dark:bg-[#0b141a] p-4 rounded-xl border border-slate-300 dark:border-white/10 font-sans text-xs relative overflow-hidden flex flex-col justify-start min-h-[110px] max-h-[190px] overflow-y-auto">
            <div className="bg-[#e2f9cb] dark:bg-[#005c4b] self-end rounded-l-xl rounded-br-xl p-3 max-w-[85%] text-slate-800 dark:text-slate-100 relative shadow-sm border border-[#d2edd0] dark:border-[#005c4b] z-10">
              <p className="whitespace-pre-wrap break-words leading-relaxed text-[11px] font-normal text-slate-800 dark:text-slate-100">
                {editedMessage || 'Sem conteúdo de mensagem...'}
              </p>
              <div className="flex items-center justify-end gap-1 mt-1 text-[8px] text-slate-600 dark:text-slate-300 select-none">
                <span>12:00</span>
                <span className="text-emerald-600 dark:text-sky-400">✓✓</span>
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
            className="font-bold text-[11px] sm:text-xs flex items-center justify-center gap-2 h-11 border-2 active:scale-95 transition-all bg-white dark:bg-slate-800/80 backdrop-blur-md"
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
            disabled={!hasValidTargetPhone}
            onClick={handleSend}
            className={cn(
              'font-black text-[11px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 h-11 border-none text-white transition-all',
              recipientMode === 'tecnico'
                ? 'bg-amber-600 hover:bg-amber-500 shadow-[3px_3px_0px_#78350f] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]'
                : 'bg-emerald-500 hover:bg-emerald-400 shadow-[3px_3px_0px_#064e3b] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]',
              !hasValidTargetPhone && 'opacity-50 cursor-not-allowed shadow-none'
            )}
          >
            <MessageSquare size={14} />
            <span>{recipientMode === 'tecnico' ? 'Enviar p/ Técnico' : 'Enviar p/ Cliente'}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
