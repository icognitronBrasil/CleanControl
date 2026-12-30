import { isFiadoPayment } from '../utils/financialCompetence';
import React from 'react';
import { format } from 'date-fns';
import { Service, Client, TeamMember } from '../types';
import { Button } from './ui/Button';
import { 
  MapPin, Phone, MessageSquare, 
  User, Plus, Truck, CheckCircle2, Tag
} from 'lucide-react';
import { openRugLabelsPDF } from '../utils/rugLabelsGenerator';
import { useSettings } from '../contexts/SettingsContext';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
import { formatPhone, formatCurrency } from '../utils/formatters';
import { isTapeteItem, getClientInitials } from '../utils/itemRules';

interface RotaCardProps {
  type: 'coleta' | 'entrega';
  services: Service[];
  allServices?: Service[];
  clients: Client[];
  teamMembers: TeamMember[];
  onChangeTeam: (services: Service[]) => void;
  onWhatsApp: (phone: string, text: string) => void;
  onFinishRoute?: (services: Service[]) => void;
  highlighted?: boolean;
}

export const RotaCard: React.FC<RotaCardProps> = ({
  type,
  services,
  allServices = [],
  clients,
  teamMembers,
  onChangeTeam,
  onWhatsApp,
  onFinishRoute,
  highlighted
}) => {
  const { settings } = useSettings();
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
            {title} ({services.length} {services.length === 1 ? 'local' : 'locais'})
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
                : "bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-white/10 border border-dashed border-slate-500"
            )}
          >
            {teamMember ? (
              <div className="flex flex-col items-start gap-0.5">
                <div className="flex items-center gap-2">
                  <User size={16} /> {teamMember.name}
                </div>
                {teamMember.phone && (
                  <span className="text-[10px] text-slate-700 dark:text-slate-300 font-medium normal-case not-italic flex items-center gap-1 opacity-80">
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
                const routeTime = firstService.scheduled_at
                  ? format(new Date(firstService.scheduled_at), 'dd/MM/yyyy HH:mm')
                  : '';
                const stopsText = services.map((s, idx) => {
                  const c = clients.find(cl => String(cl.id) === String(s.client_id));
                  const name = c?.name || 'Cliente';
                  const addr = c?.address ? `\n   Endereço: ${c.address}${c.address_number ? `, ${c.address_number}` : ''}${c.bairro ? ` - ${c.bairro}` : ''}` : '';
                  const phone = c?.phone ? `\n   Tel: ${formatPhone(c.phone)}` : '';
                  const rugs = (s.items || []).filter(i => isTapeteItem(i)).map(i => i.rug_code ? `[${i.rug_code}] ${i.description}` : i.description).join(', ');
                  const rugsLine = rugs ? `\n   Tapetes: ${rugs}` : '';
                  return `${idx + 1}. *${name}*${addr}${phone}${rugsLine}`;
                }).join('\n\n');

                onWhatsApp(
                  teamMember.phone, 
                  `Olá ${teamMember.name}! Segue sua rota de *${isColeta ? 'COLETA' : 'ENTREGA'}* (${services.length} ${services.length === 1 ? 'local' : 'locais'})${routeTime ? ` a partir de ${routeTime}` : ''}:\n\n${stopsText}`
                );
              }}
              title="Enviar Rota Completa para o Técnico no WhatsApp"
            >
              <MessageSquare size={18} />
            </Button>
          )}

          {/* Etiquetas PDF (Coletas) */}
          {isColeta && (
            <Button
              variant="primary"
              className="bg-violet-600 hover:bg-violet-500 border-none text-white shadow-lg px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-black uppercase tracking-wider shrink-0 transition-transform hover:scale-105 active:scale-95"
              onClick={(e) => {
                e.stopPropagation();
                openRugLabelsPDF(services, clients, settings?.companyName);
              }}
              title="Abrir e baixar PDF com etiquetas dos códigos de cada tapete para imprimir ou enviar ao técnico"
            >
              <Tag size={15} />
              Etiquetas PDF
            </Button>
          )}

          {/* Finalizar Rota / Rota Concluída */}
          {allConcluido ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.25)] text-[11px] font-black uppercase tracking-widest shrink-0">
              <CheckCircle2 size={13} />
              Rota Concluída
            </span>
          ) : onFinishRoute ? (
            <Button
              variant="primary"
              className="bg-emerald-600 hover:bg-emerald-500 border-none text-white shadow-lg px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-black uppercase tracking-wider shrink-0 transition-transform hover:scale-105 active:scale-95"
              onClick={(e) => {
                e.stopPropagation();
                onFinishRoute(services);
              }}
              title={isColeta ? 'Dar baixa em todas as coletas desta rota' : 'Concluir todas as entregas desta rota'}
            >
              <CheckCircle2 size={15} />
              Finalizar Rota
            </Button>
          ) : null}
        </div>
      </div>

      {/* Lista de Clientes */}
      <div className="space-y-3">
        {services.map(service => {
          const client = clients.find(c => String(c.id) === String(service.client_id));
          const clientName = client?.name || 'Cliente Desconhecido';

          const tapetes = service.items.filter(i => isTapeteItem(i));

          return (
            <div key={service.id} id={`service-card-${service.id}`} className="bg-white dark:bg-slate-800/80 rounded-2xl p-4 border border-white/20 flex flex-col md:flex-row gap-4 items-start md:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-bold text-white text-base md:text-lg">{clientName}</span>
                  <span className={cn(
                    "text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                    isColeta
                      ? "bg-blue-500/20 text-blue-200 border-blue-400/40"
                      : "bg-amber-500/20 text-amber-200 border-amber-400/40"
                  )}>
                    {tapetes.length} {tapetes.length === 1 ? 'tapete' : 'tapetes'}
                  </span>
                  {!isColeta && service.original_service_id && (() => {
                    const orig = allServices.find(s => s.id === service.original_service_id);
                    if (!orig) return null;
                    const isPaid = Boolean(orig.prepaid) || (Boolean(orig.payment_method) && !isFiadoPayment(orig.payment_method));
                    return isPaid ? (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        Pago Antecipado
                      </span>
                    ) : (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
                        A Cobrar: R$ {formatCurrency(orig.total_price)}
                      </span>
                    );
                  })()}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-slate-700 dark:text-slate-300">
                  {client?.address && (
                    <span className="flex items-center gap-1.5 bg-black/20 px-2 py-1 rounded-lg">
                      <MapPin size={14} className="text-slate-700 dark:text-slate-300" />
                      {client.address}
                    </span>
                  )}
                  {client?.phone && (
                    <span className="flex items-center gap-1.5 bg-black/20 px-2 py-1 rounded-lg">
                      <Phone size={14} className="text-slate-700 dark:text-slate-300" />
                      {formatPhone(client.phone)}
                    </span>
                  )}
                </div>
                
                {/* Lista de Tapetes */}
                <div className="mt-3 space-y-1.5 pl-2 border-l-2 border-white/20">
                  {tapetes.map((item, idx) => {
                    const displayCode = item.rug_code || `${getClientInitials(client?.name)}-${String(service.linked_upholstery_service_id || service.id || 0).padStart(3, '0')}-${idx + 1}`;
                    const isNotCollected = isColeta && Boolean(item.return_reason) && (!item.rug_status || item.rug_status === 'coletado');
                    const isCollected = isColeta && Boolean(item.rug_status && item.rug_status !== 'coletado');
                    const isNotDelivered = !isColeta && (item.rug_status === 'retorno' || Boolean(item.return_reason));
                    const isDelivered = !isColeta && item.rug_status === 'entregue';
                    const isFailed = isNotCollected || isNotDelivered;
                    const isDone = isCollected || isDelivered;
                    return (
                      <div key={idx} className="text-sm font-medium text-slate-700 dark:text-slate-300 flex flex-col gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", isFailed ? "bg-red-400" : isDone ? "bg-emerald-400" : "bg-slate-500")} />
                          <span className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-200 border border-violet-400/40 whitespace-nowrap">
                            {displayCode}
                          </span>
                          <span className={cn(isFailed && "line-through text-slate-400")}>{item.description} ({item.dirt_level})</span>
                          {isNotCollected && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40">
                              Não Coletado
                            </span>
                          )}
                          {isCollected && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              Coletado
                            </span>
                          )}
                          {isNotDelivered && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40">
                              Não Entregue (Retorno)
                            </span>
                          )}
                          {isDelivered && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              Entregue
                            </span>
                          )}
                        </div>
                        {isFailed && item.return_reason && (
                          <div className="ml-3.5 text-xs text-red-200 bg-red-950/45 border border-red-500/35 rounded-lg px-2.5 py-1 w-fit">
                            <span className="font-black uppercase text-[10px] text-red-300 mr-1">Motivo:</span>
                            <span>{item.return_reason}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ações */}
              </div>
          );
        })}
      </div>
      
      <div className="mt-4 pt-4 border-t border-white/20 text-center text-xs text-slate-300 italic">
        Use o botão <strong>Finalizar Rota</strong> acima ou acesse o Kanban de Tapetes para dar baixa item a item.
      </div>
    </div>
  );
};
