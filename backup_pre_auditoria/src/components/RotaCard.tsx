import React from 'react';
import { format } from 'date-fns';
import { Service, Client, TeamMember } from '../types';
import { Button } from './ui/Button';
import { 
  MapPin, Phone, MessageSquare, 
  User, Plus, Truck
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
import { formatPhone } from '../utils/formatters';

interface RotaCardProps {
  type: 'coleta' | 'entrega';
  services: Service[];
  clients: Client[];
  teamMembers: TeamMember[];
  onChangeTeam: (services: Service[]) => void;
  onWhatsApp: (phone: string, text: string) => void;
  highlighted?: boolean;
}

export const RotaCard: React.FC<RotaCardProps> = ({
  type,
  services,
  clients,
  teamMembers,
  onChangeTeam,
  onWhatsApp,
  highlighted
}) => {
  if (services.length === 0) return null;

  // Assume o técnico do primeiro serviço como o técnico da rota (eles devem ser sincronizados)
  const firstService = services[0];
  const teamMember = teamMembers.find(t => t.id === firstService.team_member_id);

  const isColeta = type === 'coleta';
  const Icon = isColeta ? MapPin : Truck;
  
  const allConcluido = services.length > 0 && services.every(s => s.status === 'concluido' || (!s.is_delivery && s.status === 'na_lavanderia'));
  const title = isColeta 
    ? (allConcluido ? 'Coletas Realizadas' : 'Rota de Coletas')
    : (allConcluido ? 'Entregas Realizadas' : 'Rota de Entregas');
  
  const bgColor = allConcluido 
    ? 'bg-emerald-900/20 border-emerald-500/30' 
    : isColeta ? 'bg-blue-900/40 border-blue-500/30' : 'bg-amber-900/40 border-amber-500/30';
  const headerColor = allConcluido
    ? 'text-emerald-200 bg-emerald-900/50'
    : isColeta ? 'text-blue-200 bg-blue-900/50' : 'text-amber-200 bg-amber-900/50';

  return (
    <div className={cn(
      "w-full rounded-[2rem] p-6 shadow-2xl relative overflow-hidden transition-all duration-300 border backdrop-blur-xl group",
      bgColor,
      highlighted && "ring-4 ring-white/30 scale-[1.02] z-10"
    )}>
      {/* Header da Rota */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className={cn("flex items-center gap-3 px-4 py-2 rounded-2xl", headerColor)}>
          <Icon size={24} className={isColeta ? "text-blue-400" : "text-amber-400"} />
          <h3 className="font-black text-lg md:text-xl uppercase italic tracking-wider">
            {title} ({services.length} locais)
          </h3>
        </div>

        <div className="flex gap-2">
          {/* Técnico */}
          <div 
            onClick={(e) => {
              e.stopPropagation();
              onChangeTeam(services);
            }}
            className={cn(
              "text-xs lg:text-sm font-black flex items-center gap-2 italic uppercase tracking-wider w-fit px-4 py-2 rounded-xl transition-colors cursor-pointer",
              teamMember 
                ? "bg-white/10 text-white hover:bg-white/20 border border-white/20" 
                : "bg-slate-700/60 text-slate-300 hover:bg-white/10 border border-dashed border-slate-500"
            )}
          >
            {teamMember ? (
              <div className="flex flex-col items-start gap-0.5">
                <div className="flex items-center gap-2">
                  <User size={16} /> {teamMember.name}
                </div>
                {teamMember.phone && (
                  <span className="text-[10px] text-slate-300 font-medium normal-case not-italic flex items-center gap-1 opacity-80">
                    <Phone size={10} /> {formatPhone(teamMember.phone)}
                  </span>
                )}
              </div>
            ) : (
              <>
                <Plus size={16} /> Definir Técnico da Rota
              </>
            )}
          </div>

          {/* WhatsApp do Técnico */}
          {teamMember && teamMember.phone && (
            <Button 
              variant="primary" 
              className="bg-[#25D366] hover:bg-[#128C7E] border-none text-white shadow-lg h-full px-3 p-0 rounded-xl flex items-center justify-center shrink-0 transition-transform hover:scale-105 active:scale-95"
              onClick={(e) => {
                e.stopPropagation();
                
                const clientNames = services.map(s => {
                  const c = clients.find(cl => cl.id === s.client_id);
                  return c ? c.name : 'Cliente';
                }).join(', ');

                onWhatsApp(
                  teamMember.phone, 
                  `Olá ${teamMember.name}! Você tem uma nova rota de ${isColeta ? 'coleta' : 'entrega'} com ${services.length} locais.\n\nClientes: ${clientNames}`
                );
              }}
              title="Avisar Técnico no WhatsApp"
            >
              <MessageSquare size={18} />
            </Button>
          )}
        </div>
      </div>

      {/* Lista de Clientes */}
      <div className="space-y-3">
        {services.map(service => {
          const client = clients.find(c => c.id === service.client_id);
          if (!client) return null;

          const tapetes = service.items.filter(i => i.type === 'tapete' || i.type === 'carpete');

          return (
            <div key={service.id} className="bg-slate-800/80 rounded-2xl p-4 border border-white/20 flex flex-col md:flex-row gap-4 items-start md:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-white text-base md:text-lg">{client.name}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-slate-300">
                  {client.address && (
                    <span className="flex items-center gap-1.5 bg-black/20 px-2 py-1 rounded-lg">
                      <MapPin size={14} className="text-slate-300" />
                      {client.address}
                    </span>
                  )}
                  {client.phone && (
                    <span className="flex items-center gap-1.5 bg-black/20 px-2 py-1 rounded-lg">
                      <Phone size={14} className="text-slate-300" />
                      {formatPhone(client.phone)}
                    </span>
                  )}
                </div>
                
                {/* Lista de Tapetes */}
                <div className="mt-3 space-y-1 pl-2 border-l-2 border-white/20">
                  {tapetes.map((item, idx) => (
                    <div key={idx} className="text-sm font-medium text-slate-300 flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                      {item.description} ({item.dirt_level})
                    </div>
                  ))}
                </div>
              </div>

              {/* Ações */}
              </div>
          );
        })}
      </div>
      
      <div className="mt-4 pt-4 border-t border-white/20 text-center text-xs text-slate-300 italic">
        A Baixa {isColeta ? 'das Coletas' : 'das Entregas'} deve ser feita no Kanban.
      </div>
    </div>
  );
};
