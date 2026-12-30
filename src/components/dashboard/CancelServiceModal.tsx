import React, { useState, useEffect } from 'react';
import { Clock, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Client } from '../../types';
import { format } from 'date-fns';

interface CancelServiceModalProps {
  service: any | null;
  clients: Client[];
  onClose: () => void;
  onEdit: (service: any) => void;
  onCancelConfirm: (serviceId: number, reason: string, newNotes: string) => Promise<void>;
}

export function CancelServiceModal({ service, clients, onClose, onEdit, onCancelConfirm }: CancelServiceModalProps) {
  const [cancelStep, setCancelStep] = useState<'decision' | 'reason' | 'confirmation'>('decision');
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    if (service) {
      setCancelStep('decision');
      setCancelReason('');
    }
  }, [service]);

  if (!service) return null;

  const handleConfirm = async () => {
    if (cancelReason.trim()) {
      const notes = service.internal_notes 
        ? `${service.internal_notes}\n[Cancelamento em ${format(new Date(), 'dd/MM/yyyy HH:mm')}]: ${cancelReason.trim()}`
        : `[Cancelamento em ${format(new Date(), 'dd/MM/yyyy HH:mm')}]: ${cancelReason.trim()}`;
        
      await onCancelConfirm(service.id, cancelReason.trim(), notes);
    }
  };

  return (
    <Modal
      isOpen={!!service}
      onClose={onClose}
      title={
        cancelStep === 'confirmation' 
          ? "Confirmar Cancelamento" 
          : cancelStep === 'reason' 
          ? "Motivo do Cancelamento" 
          : "Gerenciar Agendamento"
      }
      size="md"
    >
      <div className="flex flex-col gap-5 p-2 font-sans">
        {/* Step 1: Decision */}
        {cancelStep === 'decision' && (
          <div className="flex flex-col gap-4 text-white">
            <p className="text-sm font-medium leading-relaxed">
              O que você deseja fazer com este agendamento do cliente <strong className="text-blue-900">
                {clients.find(c => c.id === service.client_id)?.name || 'Cliente'}
              </strong>?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              <button
                onClick={() => {
                  onEdit(service);
                  onClose();
                }}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border-2 border-indigo-200 bg-gradient-to-b from-indigo-50/50 to-indigo-50/10 hover:border-indigo-500 transition-all text-left text-indigo-700 group shadow-sm active:scale-[0.98] cursor-pointer"
              >
                <div className="p-3 rounded-full bg-indigo-100 text-indigo-600 group-hover:scale-110 transition-transform">
                  <Clock size={24} />
                </div>
                <div className="text-center">
                  <span className="font-bold text-base block mb-1">Editar Pedido</span>
                  <span className="text-xs text-slate-700 dark:text-slate-300">Modificar itens, preços, descontos ou data</span>
                </div>
              </button>

              <button
                onClick={() => setCancelStep('reason')}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border-2 border-red-200 bg-gradient-to-b from-red-50/50 to-red-50/10 hover:border-red-500 transition-all text-left text-red-700 group shadow-sm active:scale-[0.98] cursor-pointer"
              >
                <div className="p-3 rounded-full bg-red-100 text-red-600 group-hover:scale-110 transition-transform">
                  <Trash2 size={24} />
                </div>
                <div className="text-center">
                  <span className="font-bold text-base block mb-1 text-red-800">Cancelar Agendamento</span>
                  <span className="text-xs text-slate-700 dark:text-slate-300">Marcar como cancelado (obrigatório justificar)</span>
                </div>
              </button>
            </div>
            <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-white/20">
              <Button
                variant="outline"
                onClick={onClose}
                className="h-10 text-xs font-semibold px-4 text-slate-700 dark:text-slate-300"
              >
                Sair
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Input Cancel Reason */}
        {cancelStep === 'reason' && (
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200">
              Por favor, informe o <strong>motivo do cancelamento</strong>. Esta informação é obrigatória para fins de auditoria e histórico do cliente:
            </p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cancel-reason-input" className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Motivo do Cancelamento <span className="text-red-500">*</span>
              </label>
              <textarea
                id="cancel-reason-input"
                rows={4}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ex: Cliente solicitou reagendamento para outra data / Desistiu do serviço / Orçamento ficou acima do esperado..."
                className="w-full p-3 text-sm rounded-lg border border-slate-300 bg-white dark:bg-slate-800/80 backdrop-blur-md focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all resize-none shadow-inner"
              />
              <span className="text-[10px] text-slate-700 dark:text-slate-300 self-end">
                {cancelReason.trim().length} caracteres (mínimo de 5 caracteres)
              </span>
            </div>

            <div className="flex justify-between gap-2 mt-2 pt-4 border-t border-white/20">
              <Button
                variant="outline"
                onClick={() => setCancelStep('decision')}
                className="h-10 text-xs font-bold px-4 border border-slate-300"
              >
                Voltar
              </Button>
              <Button
                variant="primary"
                disabled={cancelReason.trim().length < 5}
                onClick={() => setCancelStep('confirmation')}
                className="h-10 text-xs font-bold px-4 bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_2px_4px_rgba(220,38,38,0.2)]"
              >
                Continuar
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Final Cancel Confirmation */}
        {cancelStep === 'confirmation' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-900/20 backdrop-blur-md border border-red-100">
              <div className="p-2 rounded-full bg-red-100 text-red-600 shrink-0">
                <AlertTriangle size={24} className="animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-red-800">Cancelar realmente o pedido?</h3>
                <p className="text-xs text-red-700 mt-0.5">
                  Esta ação atualizará o status do agendamento para <strong className="uppercase">Cancelado</strong>.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-700/60 backdrop-blur-md border border-white/20 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">Motivo inserido:</span>
              <p className="italic bg-white dark:bg-slate-800/80 backdrop-blur-md p-2.5 rounded border border-white/20 font-mono text-white">
                "{cancelReason}"
              </p>
            </div>

            <div className="flex justify-between gap-2 mt-2 pt-4 border-t border-white/20">
              <Button
                variant="outline"
                onClick={() => setCancelStep('reason')}
                className="h-10 text-xs font-bold px-4 border border-slate-300"
              >
                Não, Voltar
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirm}
                className="h-10 text-xs font-bold px-4 bg-red-600 hover:bg-red-700 text-white shadow-[0_3px_5px_rgba(220,38,38,0.3)] hover:scale-[1.01] transition-transform"
              >
                Sim, Cancelar o Pedido
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
