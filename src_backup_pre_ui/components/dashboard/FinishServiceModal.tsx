import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import { PaymentMethod } from '../../types';

interface FinishServiceModalProps {
  serviceId: number | null;
  onClose: () => void;
  onConfirm: (paymentMethod: PaymentMethod | string, installments?: number) => Promise<void>;
}

export function FinishServiceModal({ serviceId, onClose, onConfirm }: FinishServiceModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | string>('');
  const [installments, setInstallments] = useState<number>(1);

  const handleConfirm = async () => {
    if (!paymentMethod) return;
    await onConfirm(paymentMethod, paymentMethod === 'cartao_credito_2x' ? installments : undefined);
    setPaymentMethod('');
    setInstallments(1);
  };

  const methods = [
    { label: 'PIX', value: 'pix_5off' },
    { label: 'DINHEIRO', value: 'dinheiro' },
    { label: 'DÉBITO', value: 'cartao_debito' },
    { label: 'CRÉDITO', value: 'cartao_credito_2x' },
  ];

  return (
    <AnimatePresence>
      {serviceId && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4"
        >
          <motion.div 
            initial={{ scale: 0.8, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, y: 20 }}
            className="bg-slate-900/40 backdrop-blur-md p-6 md:p-12 rounded-[2rem] md:rounded-[3.5rem] shadow-2xl border border-white/20 max-w-lg w-full text-center relative overflow-hidden mx-4"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50" />
            
            <div className="w-16 h-16 md:w-20 md:h-20 bg-blue-900/30 backdrop-blur-md text-blue-600 rounded-2xl md:rounded-3xl flex items-center justify-center mx-auto mb-6 md:mb-8 shadow-inner">
              <CheckCircle2 size={32} className="md:size-10" />
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter italic mb-3">
              Finalizar serviço?
            </h2>
            <p className="text-sm text-slate-500 font-medium mb-6 px-2 md:px-4">
              Esta ação marcará o serviço como concluído e não poderá ser desfeita.
            </p>

            <div className="mb-8 text-left border-t border-white/10 pt-6">
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">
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
                        ? "border-blue-900 bg-blue-900/30 backdrop-blur-md text-blue-900 "
                        : "border-white/10 bg-slate-900/40 backdrop-blur-md text-slate-300 hover:border-slate-300 "
                    )}
                  >
                    {method.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'cartao_credito_2x' && (
                <div className="mt-4 animate-in fade-in slide-in-from-top-1 duration-250">
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
                    Número de Parcelas (Vezes) *
                  </label>
                  <select
                    value={installments}
                    onChange={(e) => setInstallments(Number(e.target.value))}
                    className="w-full p-3 bg-slate-900/40 backdrop-blur-md border-2 border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-blue-900"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                      <option key={n} value={n}>
                        {n}x {n === 1 ? 'sem juros' : 'vez(es)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {!paymentMethod && (
                <p className="text-[10px] text-red-500 font-bold mt-2 animate-pulse">
                  * Selecione a forma de pagamento para poder finalizar.
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
              <Button 
                variant="outline" 
                className="flex-1 h-12 md:h-14 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest border-2"
                onClick={onClose}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 h-12 md:h-14 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest bg-blue-900 shadow-[0_8px_20px_-5px_rgba(30,27,75,0.5)] hover:shadow-[0_12px_25px_-5px_rgba(30,27,75,0.6)] active:scale-95 transition-all text-white disabled:opacity-40 disabled:pointer-events-none"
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
