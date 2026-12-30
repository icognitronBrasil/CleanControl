import React from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { UserCog } from 'lucide-react';
import { Client } from '../../../types';
import { NavigateFunction } from 'react-router-dom';

interface EditClientConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  idToEditClient: number | null;
  clients: Client[];
  setInitialClientForNewOrcamento: (client: Client) => void;
  setIsNewOrcamentoOpen: (open: boolean) => void;
  setIdToEditClient: (id: number | null) => void;
  navigate: NavigateFunction;
}

export function EditClientConfirmationModal({
  isOpen,
  onClose,
  idToEditClient,
  clients,
  setInitialClientForNewOrcamento,
  setIsNewOrcamentoOpen,
  setIdToEditClient,
  navigate
}: EditClientConfirmationModalProps) {
  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose}
      title="Selecione a Ação"
    >
      <div className="p-6 md:p-8 text-center space-y-6">
        <div className="w-16 h-16 md:w-20 md:h-20 bg-blue-900/40 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center mx-auto text-blue-900 shadow-inner">
          <UserCog size={32} className="md:size-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl md:text-2xl font-black italic uppercase tracking-tighter">Gerenciar Cliente</h2>
          <p className="text-slate-700 dark:text-slate-300 font-medium text-sm md:text-base">
            O que você deseja fazer para este cliente? Você pode gerar um novo agendamento ou editar as informações de cadastro.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button 
            onClick={() => {
              const foundClient = clients.find(c => c.id === idToEditClient);
              if (foundClient) {
                setInitialClientForNewOrcamento(foundClient);
              }
              setIsNewOrcamentoOpen(true);
              setIdToEditClient(null);
            }}
            className="w-full py-4 font-black uppercase tracking-widest text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
          >
            🧾 Gerar Novo Orçamento
          </Button>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button 
              variant="ghost" 
              onClick={() => setIdToEditClient(null)} 
              className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] border border-white/20"
            >
              Cancelar
            </Button>
            <Button 
              onClick={() => {
                navigate(`/clientes?edit=${idToEditClient}&from=agenda`);
                setIdToEditClient(null);
              }} 
              className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] bg-blue-900 text-white shadow-lg shadow-blue-500/20"
            >
              📝 Alterar Cadastro
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
