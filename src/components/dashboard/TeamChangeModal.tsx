import React, { useState, useEffect } from 'react';
import { Users } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { TeamMember } from '../../types';

interface TeamChangeModalProps {
  serviceId: number | null;
  team: TeamMember[];
  currentTeamMemberId?: number;
  onClose: () => void;
  onConfirm: (serviceId: number, teamMemberId: number) => Promise<void>;
}

export function TeamChangeModal({ serviceId, team, currentTeamMemberId, onClose, onConfirm }: TeamChangeModalProps) {
  const [selectedTeamMember, setSelectedTeamMember] = useState<number | "">("");

  useEffect(() => {
    if (serviceId) {
      setSelectedTeamMember(currentTeamMemberId || "");
    }
  }, [serviceId, currentTeamMemberId]);

  if (!serviceId) return null;

  const handleConfirm = async () => {
    if (selectedTeamMember !== "") {
      await onConfirm(serviceId, Number(selectedTeamMember));
    }
  };

  return (
    <Modal 
      isOpen={!!serviceId} 
      onClose={onClose}
      title="Atribuir Técnico"
    >
      <div className="p-6 md:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 bg-blue-900/30 backdrop-blur-md text-blue-900 rounded-2xl flex items-center justify-center shadow-inner">
            <Users size={32} />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-tighter text-white">Selecione o Responsável</h2>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">Quem irá executar este serviço?</p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300">
            Técnico Disponível
          </label>
          <select
            value={selectedTeamMember}
            onChange={(e) => setSelectedTeamMember(e.target.value === "" ? "" : Number(e.target.value))}
            className="w-full p-4 bg-slate-700/60 backdrop-blur-md border-2 border-white/20 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-blue-900 focus:bg-white dark:bg-slate-800/80 backdrop-blur-md transition-all shadow-inner"
          >
            <option value="">Selecione um técnico...</option>
            {team.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/20">
          <Button 
            variant="outline" 
            onClick={onClose} 
            className="flex-1 py-4 font-black uppercase tracking-widest text-[10px]"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={selectedTeamMember === ""}
            className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] bg-blue-900 text-white shadow-lg shadow-blue-500/20 disabled:opacity-50"
          >
            Confirmar Atribuição
          </Button>
        </div>
      </div>
    </Modal>
  );
}
