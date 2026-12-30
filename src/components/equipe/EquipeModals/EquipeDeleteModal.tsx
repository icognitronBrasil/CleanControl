import React from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Archive } from 'lucide-react';
import { TeamMember } from '../../../types';

interface EquipeDeleteModalProps {
  memberToDelete: number | null;
  setMemberToDelete: (id: number | null) => void;
  deleteConfirmationText: string;
  setDeleteConfirmationText: (text: string) => void;
  team: TeamMember[];
  confirmDelete: () => void;
}

export function EquipeDeleteModal({
  memberToDelete,
  setMemberToDelete,
  deleteConfirmationText,
  setDeleteConfirmationText,
  team,
  confirmDelete
}: EquipeDeleteModalProps) {
  const member = team.find(m => m.id === memberToDelete);

  return (
    <Modal
      isOpen={memberToDelete !== null}
      onClose={() => {
        setMemberToDelete(null);
        setDeleteConfirmationText("");
      }}
      title={member?.active ? "Confirmar Desativação" : "Confirmar Reativação"}
      size="md"
    >
      <div className="p-6 md:p-8 text-center space-y-6">
        <div className="w-20 h-20 bg-white/10 text-slate-700 dark:text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-white/20">
          <Archive size={40} strokeWidth={1.5} />
        </div>
        <div className="space-y-2">
          <p className="text-lg font-black text-white uppercase italic tracking-tight">
            {member?.active ? "Quer realmente deixar esse registro inativo?" : "Quer reativar esse registro?"}
          </p>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 italic">
            {member?.active ? "O membro não aparecerá na tela inicial, mas o histórico será mantido." : "O membro voltará a aparecer na lista ativa."}
          </p>
        </div>
        
        <div className="space-y-3 mt-4 text-left">
          <label className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest italic ml-1 select-none">
            Para confirmar, digite <span className="text-slate-700 dark:text-slate-300">SIM</span> abaixo:
          </label>
          <Input 
            value={deleteConfirmationText}
            onChange={(e) => setDeleteConfirmationText(e.target.value)}
            placeholder="Digite SIM"
            className="text-center font-black uppercase text-lg tracking-widest border-2 focus:border-slate-500 focus:ring-slate-500 transition-all rounded-xl py-3"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Button
            onClick={() => {
              setMemberToDelete(null);
              setDeleteConfirmationText("");
            }}
            className="w-full sm:w-auto px-8 rounded-xl font-black uppercase text-sm italic bg-white/10 hover:bg-white/10 text-slate-800 dark:text-slate-200 transition-all active:scale-95 border border-white/20"
          >
            Voltar
          </Button>
          <Button
            onClick={confirmDelete}
            disabled={deleteConfirmationText.trim().toUpperCase() !== 'SIM'}
            className="w-full sm:w-auto px-8 rounded-xl font-black uppercase text-sm italic bg-slate-800 hover:bg-slate-900 disabled:opacity-50 disabled:hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20 hover:shadow-slate-900/30 transition-all active:scale-95"
          >
            Sim
          </Button>
        </div>
      </div>
    </Modal>
  );
}
