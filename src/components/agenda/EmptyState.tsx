import React from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '../ui/Button';

export function EmptyState({ view, onNew }: { view: 'day' | 'week', onNew: () => void }) {
  return (
    <div className="py-20 flex flex-col items-center justify-center text-slate-700 dark:text-slate-300 gap-4 bg-slate-700/60 backdrop-blur-md rounded-3xl border-2 border-dashed border-white/20">
      <CalendarIcon size={64} className="opacity-10" />
      <p className="font-medium text-lg text-center px-4">
        {view === 'day' ? 'Folga! Nenhum serviço agendado para hoje.' : 'Nenhum serviço agendado para esta semana.'}
      </p>
      <Button onClick={onNew}>Agendar agora</Button>
    </div>
  );
}
