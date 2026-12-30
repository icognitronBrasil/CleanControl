import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, FileText } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import { PaymentMethod } from '../../types';

interface FinishServiceModalProps {
  serviceId: number | null;
  onClose: () => void;
  onConfirm: (paymentMethod: PaymentMethod | string, installments?: number, openReceipt?: boolean) => Promise<void>;
}

export function FinishServiceModal({ serviceId, onClose, onConfirm }: FinishServiceModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | string>('');
  const [installments, setInstallments] = useState<number>(1);
  const [generateReceipt, setGenerateReceipt] = useState<boolean>(true);

  React.useEffect(() => {
    if (!serviceId) {
      setPaymentMethod('');
      setInstallments(1);
      setGenerateReceipt(true);
    }
  }, [serviceId]);

  const handleConfirm = async () => {
    if (!paymentMethod) return;
    await onConfirm(
      paymentMethod,
      paymentMethod === 'CRÉDITO' ? installments : undefined,
      generateReceipt
    );
    setPaymentMethod('');
    setInstallments(1);
    setGenerateReceipt(true);
  };

  const methods = [
    { label: 'PIX', value: 'PIX' },
    { label: 'DINHEIRO', value: 'DINHEIRO' },
    { label: 'DÉBITO', value: 'DÉBITO' },
    { label: 'CRÉDITO', value: 'CRÉDITO' },
    { label: 'FIADO (A RECEBER)', value: 'fiado' },
  ];

  return (
    <AnimatePresence>
      {serviceId && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
        >
          <motion.div 
            initial={{ scale: 0.8, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, y: 20 }}
            className="bg-slate-900 border border-white/20 p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] shadow-2xl max-w-lg w-full text-center relative overflow-hidden mx-4"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50" />
            
            <div className="w-16 h-16 md:w-20 md:h-20 bg-blue-900/40 text-blue-400 rounded-2xl md:rounded-3xl flex items-center justify-center mx-auto mb-5 md:mb-6 shadow-inner border border-blue-500/30">
              <CheckCircle2 size={32} className="md:size-10" />
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter italic mb-2">
              Finalizar serviço?
            </h2>
            <p className="text-sm text-slate-300 font-medium mb-6 px-2">
              Esta ação marcará o serviço como concluído e registrará a quitação.
            </p>

            <div className="mb-6 text-left border-t border-white/10 pt-5">
              <label className="block text-xs font-black uppercase tracking-widest text-slate-300 mb-3">
                Forma de Pagamento Final *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {methods.map((method) => (
                  <button
                    key={method.value}
                    type="button"
                    onClick={() => setPaymentMethod(method.value)}
                    className={cn(
                      "py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wide border-2 transition-all flex items-center justify-center gap-2",
                      paymentMethod === method.value
                        ? "border-blue-500 bg-blue-600/30 text-white shadow-md shadow-blue-900/50"
                        : "border-white/15 bg-white/5 text-slate-300 hover:border-slate-500"
                    )}
                  >
                    {method.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'CRÉDITO' && (
                <div className="mt-4 animate-in fade-in slide-in-from-top-1 duration-250">
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-300 mb-2">
                    Número de Parcelas (Vezes) *
                  </label>
                  <select
                    value={installments}
                    onChange={(e) => setInstallments(Number(e.target.value))}
                    className="w-full p-3 bg-slate-800 border-2 border-white/20 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-blue-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                      <option key={n} value={n}>
                        {n}x {n === 1 ? 'sem juros' : 'vez(es)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Opção de gerar recibo */}
              <div 
                className="mt-4 p-3 bg-blue-950/40 border border-blue-500/30 rounded-xl flex items-center justify-between cursor-pointer hover:bg-blue-950/60 transition-colors"
                onClick={() => setGenerateReceipt(!generateReceipt)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center">
                    <FileText size={16} />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-white leading-tight">Visualizar Recibo em PDF</p>
                    <p className="text-[10px] text-slate-400">Pré-visualizar, imprimir ou enviar via WhatsApp</p>
                  </div>
                </div>
                <input 
                  type="checkbox" 
                  checked={generateReceipt} 
                  onChange={(e) => setGenerateReceipt(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600" 
                />
              </div>

              {!paymentMethod && (
                <p className="text-[11px] text-amber-400 font-bold mt-2.5">
                  * Selecione a forma de pagamento para poder finalizar.
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                variant="outline" 
                className="flex-1 h-12 rounded-xl text-xs font-black uppercase tracking-widest border-white/20 hover:bg-white/10"
                onClick={onClose}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 h-12 rounded-xl text-xs font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 text-white disabled:opacity-40"
                onClick={handleConfirm}
                disabled={!paymentMethod}
              >
                Sim, Finalizar
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
