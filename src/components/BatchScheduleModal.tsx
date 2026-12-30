import React, { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Service } from '../types';
import { useClients } from '../hooks/useClients';
import { formatCurrency } from '../utils/formatters';
import { isTapeteItem } from '../utils/itemRules';
import { format } from 'date-fns';

interface BatchScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingServices: Service[];
  onSchedule: (serviceIds: number[], date: Date) => Promise<void>;
  selectedDate: Date;
}

export default function BatchScheduleModal({
  isOpen,
  onClose,
  pendingServices,
  onSchedule,
  selectedDate
}: BatchScheduleModalProps) {
  const { clients } = useClients();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleToggle = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (selectedIds.length === pendingServices.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingServices.map(s => s.id!));
    }
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) return;
    setIsSubmitting(true);
    try {
      const [hours, minutes] = scheduleTime.split(':').map(Number);
      const finalDate = new Date(selectedDate);
      finalDate.setHours(hours, minutes, 0, 0);

      await onSchedule(selectedIds, finalDate);
      onClose();
      setSelectedIds([]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Agendar Lote de Coletas" size="lg">
      <div className="space-y-6">
        <div className="bg-blue-900/30 backdrop-blur-md p-4 rounded-xl border border-blue-100">
          <p className="text-slate-800 dark:text-slate-200 font-medium text-sm">
            Selecione os clientes que farão parte da rota de coleta para o dia <strong>{format(selectedDate, 'dd/MM/yyyy')}</strong>.
          </p>
        </div>

        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
          <div className="flex justify-between items-center px-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={selectedIds.length > 0 && selectedIds.length === pendingServices.length}
                onChange={handleToggleAll}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Selecionar Todos</span>
            </label>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{selectedIds.length} selecionado(s)</span>
          </div>

          {pendingServices.length === 0 ? (
            <div className="text-center py-8 text-slate-700 dark:text-slate-300 italic font-medium">
              Nenhuma coleta pendente no momento.
            </div>
          ) : (
            pendingServices.map(service => {
              const client = clients.find(c => String(c.id) === String(service.client_id));
              const isSelected = selectedIds.includes(service.id!);
              const rugItems = (service.items || []).filter((i: any) => isTapeteItem(i));
              const itemsToDisplay = rugItems.length > 0 ? rugItems : (service.items || []);
              return (
                <div 
                  key={service.id}
                  data-batch-coleta-id={service.id}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-4 ${isSelected ? 'border-blue-500 bg-blue-900/30 backdrop-blur-md' : 'border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md hover:border-blue-200'}`}
                  onClick={() => handleToggle(service.id!)}
                >
                  <input 
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-1 pointer-events-none"
                  />
                  <div className="flex-1">
                    <h4 className="font-bold text-white">{client?.name || 'Cliente'}</h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300">{client?.address}{client?.bairro ? ` - ${client.bairro}` : ''}</p>
                    {itemsToDisplay.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {itemsToDisplay.map((it: any, idx: number) => (
                          <span
                            key={`${it.id || idx}`}
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-pink-500/15 text-pink-200 border border-pink-500/30"
                          >
                            {it.description || 'Tapete'}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300 flex gap-2">
                      <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">{itemsToDisplay.length} tapete(s)</span>
                      <span className="bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1 rounded border border-white/20">R$ {formatCurrency(service.total_price)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-4 border-t border-white/20">
          <Input 
            label="Horário Base da Rota" 
            type="time" 
            value={scheduleTime}
            onChange={(e) => setScheduleTime(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button 
            variant="primary" 
            className="bg-blue-900" 
            onClick={handleSubmit}
            disabled={selectedIds.length === 0 || isSubmitting}
          >
            Confirmar e Agendar {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
