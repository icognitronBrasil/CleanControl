import React, { useState, useMemo, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Client, Service, ActivityLog } from '../types';
import { db } from '../lib/db';
import { formatCurrency, formatPhone } from '../utils/formatters';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import { isTapeteItem } from '../utils/itemRules';
import { isFiadoPayment } from '../utils/financialCompetence';
import { 
  CheckCircle2, Clock, XCircle, AlertCircle, Sparkles, 
  FileText, Calendar, User, Users, Briefcase, DollarSign, Package, LayoutGrid
} from 'lucide-react';
import { Button } from './ui/Button';
import { generateHistoryPDFDoc } from '../utils/pdfGenerator';
import PdfLayoutConfigurator, { PdfConfig } from './ui/PdfLayoutConfigurator';
import { ReciboModal } from './recibo/ReciboModal';
import { BudgetCountdown } from './BudgetCountdown';
import { useTeam } from '../hooks/useTeam';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';

interface ClientHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client | null;
  services: Service[];
  onViewCancelledService?: (service: Service) => void;
  onNavigateToAgenda?: (serviceId: number) => void;
}

export function ClientHistoryModal({ 
  isOpen, 
  onClose, 
  client, 
  services,
  onViewCancelledService,
  onNavigateToAgenda
}: ClientHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<'servicos' | 'timeline'>('servicos');
  const [selectedReceiptService, setSelectedReceiptService] = useState<Service | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const { team } = useTeam();
  const navigate = useNavigate();

  const [pdfConfigState, setPdfConfigState] = useState<{
    isOpen: boolean;
    title: string;
    filename: string;
    generateDoc: (config: PdfConfig) => Promise<jsPDF> | jsPDF;
  }>({
    isOpen: false,
    title: '',
    filename: '',
    generateDoc: () => new jsPDF()
  });

  useEffect(() => {
    if (isOpen && client) {
      const fetchLogs = async () => {
        const serviceIds = services
          .filter(s => String(s.client_id) === String(client.id) && s.id !== undefined)
          .map(s => Number(s.id));
        const targetIds = Array.from(new Set([Number(client.id), ...serviceIds].filter(id => !isNaN(id))));
        const logs = targetIds.length > 0
          ? await db.activityLog.where('entity_id').anyOf(targetIds).toArray()
          : [];
        setActivityLogs(logs);
      };
      fetchLogs();
    }
  }, [isOpen, client]);

  const clientAllServices = useMemo(() => {
    if (!client) return [];
    return [...services]
      .filter(s => String(s.client_id) === String(client.id))
      .sort((a, b) => {
        const timeA = new Date(a.scheduled_at).getTime() || new Date(a.created_at).getTime() || 0;
        const timeB = new Date(b.scheduled_at).getTime() || new Date(b.created_at).getTime() || 0;
        return timeB - timeA;
      });
  }, [services, client]);

  const [historyFilter, setHistoryFilter] = useState<'todos' | 'concluidos' | 'orcamentos' | 'cancelados'>('todos');

  const clientCompletedServices = useMemo(() => {
    return clientAllServices.filter(s => s.status === 'concluido' && !s.is_delivery && !isFiadoPayment(s.payment_method));
  }, [clientAllServices]);

  const filteredHistoryServices = useMemo(() => {
    if (historyFilter === 'concluidos') return clientAllServices.filter(s => s.status === 'concluido');
    if (historyFilter === 'orcamentos') return clientAllServices.filter(s => s.status === 'orcamento');
    if (historyFilter === 'cancelados') return clientAllServices.filter(s => s.status === 'cancelado');
    return clientAllServices;
  }, [clientAllServices, historyFilter]);

  const clientTimeline = useMemo(() => {
    if (!client) return [];
    const clientServicesIds = clientAllServices.map(s => s.id);

    return activityLogs.filter(log => {
      if (log.entity_type === 'cliente' && Number(log.entity_id) === Number(client.id)) return true;
      if ((log.entity_type === 'service' || log.entity_type === 'tapetes') && clientServicesIds.includes(Number(log.entity_id))) return true;
      return false;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activityLogs, client, clientAllServices]);

  if (!client) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Dossiê do Cliente - ${client.name || ''}`}
        size="lg"
      >
        <div className="space-y-6">
          {/* Header Info */}
          <div className="bg-slate-700/60 backdrop-blur-md p-5 rounded-2xl border border-white/20 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider text-xs">Informações Básicas</h4>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-1">
                  {client.address}
                  {client.address_number && `, nº ${client.address_number}`}
                  {client.address_complement && ` (${client.address_complement})`}
                  {client.bairro && ` • ${client.bairro}`}
                  {client.cidade && ` • ${client.cidade}`}
                  {client.estado && ` - ${client.estado}`}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 ">
                  CEP: {client.cep || 'N/I'} • Imóvel: {client.property_type || 'N/I'}
                  {client.social_handle && ` • ${client.social_handle.startsWith('@') ? client.social_handle : `@${client.social_handle}`}`}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest block">Telefone</span>
                <span className="text-sm font-bold text-blue-400 ">{formatPhone(client.phone)}</span>
              </div>
            </div>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/20 text-center">
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ">
                <span className="text-[10px] font-black uppercase tracking-wider block">Serviços Concluídos</span>
                <span className="text-2xl font-black italic">{clientCompletedServices.length}</span>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/15 text-sky-300 border border-blue-500/30">
                <span className="text-[10px] font-black uppercase tracking-wider block">Total Faturado</span>
                <span className="text-2xl font-black italic col-span-1">
                  R$ {clientCompletedServices.reduce((sum, s) => sum + s.total_price, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Tabs Control */}
          <div className="flex bg-slate-700/60 rounded-xl p-1 border border-white/20 overflow-x-auto w-full gap-1">
            <button
              onClick={() => setActiveTab('servicos')}
              className={cn(
                "px-4 py-2 flex-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all",
                activeTab === 'servicos' ? 'bg-blue-500 text-blue-950 font-black text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-200'
              )}
            >
              <LayoutGrid size={14} /> Histórico de Serviços
            </button>
            <button
              onClick={() => setActiveTab('timeline')}
              className={cn(
                "px-4 py-2 flex-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all",
                activeTab === 'timeline' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-200'
              )}
            >
              <Clock size={14} /> Linha do Tempo
            </button>
          </div>

          {/* Tab Content: Serviços */}
          {activeTab === 'servicos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider text-sm flex items-center gap-2">
                  <Sparkles size={16} className="text-blue-400 " />
                  <span>Serviços ({clientAllServices.length})</span>
                </h4>
                <Button 
                  onClick={() => {
                    setPdfConfigState({
                      isOpen: true,
                      title: `Histórico de Serviços - ${client.name}`,
                      filename: `historico_${client.name?.toLowerCase().replace(/ /g, '_')}.pdf`,
                      generateDoc: (config) => generateHistoryPDFDoc(client, clientAllServices, config)
                    });
                  }}
                  className="flex items-center gap-2 bg-slate-900 border-none text-white hover:bg-slate-800"
                >
                  <FileText size={16} /> Gerar PDF
                </Button>
              </div>

              {clientAllServices.length === 0 ? (
                <div className="text-center p-8 bg-slate-700/60 backdrop-blur-md border border-white/20 rounded-2xl">
                  <CheckCircle2 size={32} className="mx-auto text-slate-700 dark:text-slate-300 mb-2" />
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-bold italic">Nenhum serviço ou orçamento associado a este cliente foi encontrado.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    {(
                      [
                        { id: 'todos', label: `Todos (${clientAllServices.length})` },
                        { id: 'concluidos', label: `Concluídos (${clientAllServices.filter(s => s.status === 'concluido').length})` },
                        { id: 'orcamentos', label: `Orçamentos (${clientAllServices.filter(s => s.status === 'orcamento').length})` },
                        { id: 'cancelados', label: `Cancelados (${clientAllServices.filter(s => s.status === 'cancelado').length})` },
                      ] as const
                    ).map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHistoryFilter(tab.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer',
                          historyFilter === tab.id
                            ? 'bg-blue-600 text-white border-blue-400'
                            : 'bg-slate-800/80 text-slate-300 border-white/10 hover:text-white'
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {filteredHistoryServices.map((service) => {
                    const technician = team.find(t => t.id === service.team_member_id);
                    const serviceDateString = service.scheduled_at || service.created_at;
                    const isOrcamento = service.status === 'orcamento';
                    const isDelivery = Boolean(service.is_delivery);
                    const isRugCollection =
                      !isDelivery &&
                      (service.items || []).some(i => isTapeteItem(i) && !i.on_site_wash) &&
                      (service.type === 'coleta_entrega' || (service.items || []).every(i => isTapeteItem(i) && !i.on_site_wash));
                    const isCollected = isRugCollection && (service.status === 'na_lavanderia' || service.status === 'concluido' || (service.items || []).some(i => i.rug_status && i.rug_status !== 'coletado'));
                    const isDelivered = isDelivery && service.status === 'concluido';
                    return (
                      <div 
                        key={service.id} 
                        onClick={() => {
                          if (!isOrcamento) {
                            if (service.status === 'cancelado' && onViewCancelledService) {
                              onViewCancelledService(service);
                            } else if (onNavigateToAgenda) {
                              onNavigateToAgenda(service.id!);
                            }
                          }
                        }}
                        className={cn(
                          "bg-slate-700/60 backdrop-blur-md rounded-2xl p-5 shadow-sm space-y-4 transition-all",
                          isOrcamento ? "animate-blink-orcamento border-2 cursor-default" : "border border-white/20 hover:border-blue-400/30 hover:shadow-md hover:scale-[1.01] cursor-pointer"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-50">
                          {isOrcamento ? (
                            <div className="text-left">
                              <span className="text-[10px] font-black uppercase text-amber-600 block tracking-wider flex items-center flex-wrap gap-1">
                                DATA DE CRIAÇÃO 
                                <span className="text-[8px] bg-amber-900/40 text-amber-300 border border-amber-500/30 font-extrabold px-1.5 py-0.5 rounded opacity-90 flex items-center gap-0.5">⚠️ Orçamento em Aberto</span>
                                {service.budget_stage !== 'ja_aprovado' && service.budget_stage !== 'liberado_agendamento' && service.budget_stage !== 'agendado' && service.budget_stage !== 'finalizado' && (
                                  <span className="text-[8px] bg-slate-700/60 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/20 flex items-center gap-0.5">
                                    <BudgetCountdown createdAt={service.created_at} expiresAt={service.expires_at} iconSize={8} />
                                  </span>
                                )}
                              </span>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {serviceDateString ? format(new Date(serviceDateString), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR }) : 'Sem data definida'}
                              </span>
                            </div>
                          ) : (
                            <div className="text-left group/date transition-all">
                              {(isDelivery || isRugCollection) && (
                                <div className="flex items-center flex-wrap gap-1.5 mb-1">
                                  {isDelivery ? (
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                                      {isDelivered ? '✅ Entrega de Tapete (Entregue neste dia)' : '🚚 Entrega de Tapete'}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-400/40">
                                      {isCollected ? '✅ Coleta de Tapete (Coletado neste dia)' : '📦 Coleta de Tapete'}
                                    </span>
                                  )}
                                </div>
                              )}
                              <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 group-hover/date:text-blue-400 block tracking-wider flex items-center gap-1">
                                DATA DO AGENDAMENTO 
                                {service.status === 'cancelado' ? (
                                  <span className="text-[8px] bg-red-900/40 text-red-300 border border-red-500/30 font-extrabold px-1.5 py-0.5 rounded opacity-80 group-hover/date:opacity-100 transition-all">🔍 Visualizar / Reabrir</span>
                                ) : (
                                  <span className="text-[8px] bg-blue-100 text-blue-400 font-extrabold px-1.5 py-0.5 rounded opacity-80 group-hover/date:opacity-100 transition-all">⏱ Ver na Agenda</span>
                                )}
                              </span>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover/date:text-blue-400">
                                {serviceDateString ? format(new Date(serviceDateString), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR }) : 'Sem data definida'}
                              </span>
                            </div>
                          )}
                          
                          <div className="flex items-center gap-2">
                            <span className={cn(
                              "text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider italic shadow-sm text-white",
                              service.status === 'concluido' ? "bg-emerald-500 text-emerald-950 font-black" :
                              service.status === 'agendado' ? "bg-blue-500 text-blue-950 font-black" :
                              service.status === 'cancelado' ? "bg-red-500 text-red-950 font-black" :
                              (service.status === 'retrabalho' || service.status === 'retrabalho_agendado') ? "bg-orange-400 text-orange-950 font-black" :
                              service.status === 'orcamento' ? "bg-amber-400 text-amber-950 font-black" : "bg-slate-700/60 backdrop-blur-md0"
                            )}>
                              {service.status}
                            </span>
                            {service.status === 'concluido' && (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-900 transition-colors cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedReceiptService(service);
                                }}
                              >
                                <FileText size={11} />
                                Recibo
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">ITENS E EXECUÇÕES</p>
                          <div className="space-y-1.5">
                            {service.items.map((item) => (
                              <div key={item.id} className="flex justify-between items-center text-xs text-slate-700 dark:text-slate-300 bg-slate-700/60 backdrop-blur-md/50 p-2 rounded-lg">
                                <span className="font-extrabold">{item.description}</span>
                                <span className="font-mono font-bold">R$ {formatCurrency(item.price)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-2">
                           <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">TOTAL</span>
                           <span className="text-base font-black text-blue-400 italic">R$ {formatCurrency(service.total_price)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab Content: Timeline */}
          {activeTab === 'timeline' && (
            <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-1">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider text-sm flex items-center gap-2">
                  <Clock size={16} className="text-purple-600" />
                  <span>Auditoria e Rastreabilidade</span>
                </h4>
              </div>

              {clientTimeline.length === 0 ? (
                <div className="text-center p-8 bg-slate-700/60 backdrop-blur-md border border-white/20 rounded-2xl">
                  <CheckCircle2 size={32} className="mx-auto text-slate-700 dark:text-slate-300 mb-2" />
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-bold italic">Nenhuma atividade registrada para este cliente ainda.</p>
                </div>
              ) : (
                <div className="space-y-3 relative pl-6">
                  <div className="absolute left-[7px] top-4 bottom-4 w-0.5 bg-white/10" />
                  {clientTimeline.map((log) => {
                    const parts = (log.details || '').split(';;');
                    const operator = log.operator || (parts.length > 1 ? parts[0] : 'Sistema');
                    const actionDetails = parts.length > 1 ? parts[1] : log.details;
                    
                    return (
                      <div key={log.id} className="relative group">
                        <div className="absolute -left-6 top-1.5 w-3 h-3 rounded-full bg-white border-2 border-purple-500 z-10" />
                        <div className="bg-slate-700/60 backdrop-blur-md rounded-xl p-3 border border-white/20 shadow-sm transition-all hover:border-purple-200">
                          <div className="flex justify-between items-center text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-tight mb-1">
                            <span className="flex items-center gap-1"><User size={10} /> {operator}</span>
                            <span>{format(new Date(log.timestamp), "dd/MM/yyyy 'às' HH:mm")}</span>
                          </div>
                          <p className="text-xs font-black text-slate-700 dark:text-slate-300 italic flex items-center gap-1.5 mb-1">
                            {log.entity_type === 'cliente' ? <Users size={12} className="text-amber-500"/> : <Briefcase size={12} className="text-blue-500"/>}
                            {log.action}
                          </p>
                          <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                            {actionDetails}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </Modal>
      
      <PdfLayoutConfigurator
        isOpen={pdfConfigState.isOpen}
        onClose={() => setPdfConfigState(s => ({ ...s, isOpen: false }))}
        title={pdfConfigState.title}
        filename={pdfConfigState.filename}
        generateDoc={pdfConfigState.generateDoc}
      />

      <ReciboModal
        isOpen={!!selectedReceiptService}
        onClose={() => setSelectedReceiptService(null)}
        service={selectedReceiptService}
        client={client}
        teamMember={selectedReceiptService?.team_member_id ? team.find(t => t.id === selectedReceiptService.team_member_id) : null}
      />
    </>
  );
}
