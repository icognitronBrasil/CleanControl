import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Service } from '../types';
import { useClients } from '../hooks/useClients';
import { formatCurrency } from '../utils/formatters';
import { format } from 'date-fns';

interface LavanderiaModalProps {
  isOpen: boolean;
  onClose: () => void;
  laundryServices: Service[];
  onScheduleDelivery: (serviceIds: number[], date: Date) => Promise<void>;
}

export default function LavanderiaModal({
  isOpen,
  onClose,
  laundryServices,
  onScheduleDelivery
}: LavanderiaModalProps) {
  const { clients } = useClients();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deliveryDate, setDeliveryDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [deliveryTime, setDeliveryTime] = useState('14:00');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleToggle = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (selectedIds.length === laundryServices.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(laundryServices.map(s => s.id!));
    }
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) return;
    setIsSubmitting(true);
    try {
      const [year, month, day] = deliveryDate.split('-').map(Number);
      const [hours, minutes] = deliveryTime.split(':').map(Number);
      const finalDate = new Date(year, month - 1, day, hours, minutes);
      if (finalDate.getTime() < Date.now() - 60000) {
        toast.error('Não é possível agendar entrega em data ou horário passado.');
        setIsSubmitting(false);
        return;
      }

      await onScheduleDelivery(selectedIds, finalDate);
      onClose();
      setSelectedIds([]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Fila de Entrega" size="lg">
      <div className="space-y-6">
        <div className="bg-emerald-900/20 backdrop-blur-md p-4 rounded-xl border border-emerald-100">
          <p className="text-emerald-800 font-medium text-sm">
            Selecione os tapetes que estão prontos para devolver. Você pode agendar a devolução de vários ao mesmo tempo.
          </p>
        </div>

        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
          <div className="flex justify-between items-center px-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={selectedIds.length > 0 && selectedIds.length === laundryServices.length}
                onChange={handleToggleAll}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Selecionar Todos</span>
            </label>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{selectedIds.length} selecionado(s)</span>
          </div>

          {laundryServices.length === 0 ? (
            <div className="text-center py-8 text-slate-700 dark:text-slate-300 italic font-medium">
              Nenhum tapete na lavanderia no momento.
            </div>
          ) : (
            laundryServices.map(service => {
              const client = clients.find(c => String(c.id) === String(service.client_id));
              const isSelected = selectedIds.includes(service.id!);
              return (
                <div 
                  key={service.id}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-4 ${isSelected ? 'border-emerald-500 bg-emerald-900/20 backdrop-blur-md' : 'border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md hover:border-emerald-200'}`}
                  onClick={() => handleToggle(service.id!)}
                >
                  <input 
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 mt-1 pointer-events-none"
                  />
                  <div className="flex-1">
                    <h4 className="font-bold text-white uppercase">{client?.name || 'Cliente'}</h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300">{client?.address} - {client?.bairro || ''}</p>
                    <div className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300 flex gap-2">
                      <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">{service.items.filter((i: any) => i.rug_status === 'pronto' || i.rug_status === 'retorno').length} tapete(s) liberado(s)</span>
                      <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">{formatCurrency(service.total_price)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-4 border-t border-white/20">
          <p className="text-xs font-black uppercase text-emerald-600 mb-3 tracking-widest italic">Data e Hora da Rota de Entrega</p>
          <div className="grid grid-cols-2 gap-3">
            <Input 
              type="date" 
              min={format(new Date(), 'yyyy-MM-dd')}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
            />
            <Input 
              type="time" 
              value={deliveryTime}
              onChange={(e) => setDeliveryTime(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button 
            variant="primary" 
            className="bg-emerald-600" 
            onClick={handleSubmit}
            disabled={selectedIds.length === 0 || isSubmitting}
          >
            Confirmar e Agendar Devolução {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
