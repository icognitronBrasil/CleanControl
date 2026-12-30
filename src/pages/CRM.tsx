import React, { useState, useEffect } from 'react';
import { Target, Plus, Search, Edit2, Trash2, ChevronDown, ChevronUp, AtSign } from 'lucide-react';
import { useLeads } from '../hooks/useLeads';
import { Lead, LeadStatus } from '../types';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { CurrencyInput } from '../components/ui/Input';
import { formatPhone, formatCEP, formatDocument } from '../utils/formatters';

const COLUMNS: { id: LeadStatus | 'lixeira'; label: string; color: string }[] = [
  { id: 'novo', label: 'Novo Contato', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  { id: 'em_negociacao', label: 'Em Negociação', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  { id: 'orcamento_enviado', label: 'Orçamento Enviado', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  { id: 'ganho', label: 'Ganho', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { id: 'perdido', label: 'Perdido', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  { id: 'lixeira', label: 'Lixeira', color: 'bg-red-950/30 text-red-500/50 border-red-500/20 border-dashed' },
];

export default function CRM() {
  const { leads, addLead, updateLead, deleteLead } = useLeads();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Lead | null>(null);

  const [formData, setFormData] = useState<Partial<Lead>>({
    name: '', phone: '', social_handle: '', source: '', estimated_value: 0, status: 'novo', notes: '',
    cpf_cnpj: '', email: '', cep: '', address: '', address_number: '', address_complement: '', bairro: '', cidade: '', property_type: 'Residencial', access_notes: '', preferences: '', payment_pref: 'Ainda não definido', trust_limit: 0
  });
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);

  const [headerHeight, setHeaderHeight] = useState(96);

  useEffect(() => {
    const updateHeaderHeight = () => {
      const header = document.querySelector('header');
      if (header) {
        setHeaderHeight(header.offsetHeight);
      }
    };
    updateHeaderHeight();
    const timeoutId = setTimeout(updateHeaderHeight, 100);
    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      window.removeEventListener('resize', updateHeaderHeight);
      clearTimeout(timeoutId);
    };
  }, []);

  const filteredLeads = leads.filter(l => {
    const term = searchTerm.toLowerCase();
    return (
      l.name.toLowerCase().includes(term) ||
      (l.phone || '').includes(searchTerm) ||
      (l.social_handle || '').toLowerCase().includes(term) ||
      (l.source || '').toLowerCase().includes(term)
    );
  });

  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name?.trim()) {
      setFormError("O Nome do Cliente é obrigatório.");
      setTimeout(() => setFormError(null), 4000);
      return;
    }
    
    setFormError(null);
    
    if (editingItem && editingItem.id) {
      await updateLead(editingItem.id, formData as Lead);
    } else {
      await addLead(formData as Omit<Lead, 'id' | 'created_at'>);
    }
    setIsModalOpen(false);
  };

  const openEdit = (item: Lead) => {
    setEditingItem(item);
    setFormData(item);
    setShowAdvancedFields(false);
    setIsModalOpen(true);
  };

  const handleDragStart = (e: React.DragEvent, leadId: number) => {
    e.dataTransfer.setData('leadId', leadId.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, statusId: LeadStatus | 'lixeira') => {
    e.preventDefault();
    const leadIdStr = e.dataTransfer.getData('leadId');
    if (leadIdStr) {
      const leadId = Number(leadIdStr);
      
      if (statusId === 'lixeira') {
        if (window.confirm('Apagar Registro?')) {
          await deleteLead(leadId);
        }
        return;
      }

      const lead = leads.find(l => l.id === leadId);
      if (lead && lead.status !== statusId) {
        await updateLead(leadId, { ...lead, status: statusId });
      }
    }
  };

  return (
    <div
      className="fixed left-0 right-0 bottom-0 lg:left-[186px] p-4 lg:p-6 flex flex-col gap-4 overflow-hidden z-20"
      style={{ top: `${headerHeight}px` }}
    >
      <div className="bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-6 pt-4 lg:pt-6 pb-4 -mx-4 lg:-mx-6 px-4 lg:px-6 border-b border-white/20 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] shrink-0 z-30">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <Target size={24} className="text-pink-500 filter drop-shadow-[0_2px_4px_rgba(236,72,153,0.15)]" />
            <div>
              <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
                CRM <span className="text-pink-600">Vendas</span>
              </h1>
              <p className="text-slate-700 dark:text-slate-300 font-medium text-xs mt-0.5 hidden lg:block italic">Acompanhe seus leads e oportunidades de venda.</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {(() => {
              const activeLeads = leads.filter(l => l.status !== 'perdido' && l.status !== 'ganho');
              const totalPipeline = activeLeads.reduce((sum, l) => sum + (Number(l.estimated_value) || 0), 0);
              const wonCount = leads.filter(l => l.status === 'ganho').length;
              const conversionRate = leads.length > 0 ? Math.round((wonCount / leads.length) * 100) : 0;
              return (
                <div className="hidden lg:flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-black text-emerald-300">
                    Em Negociação: R$ {totalPipeline.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </span>
                  <span className="px-2.5 py-1.5 rounded-xl bg-pink-500/15 border border-pink-500/30 text-[11px] font-black text-pink-300">
                    Conversão: {conversionRate}%
                  </span>
                </div>
              );
            })()}
            <div className="relative flex-1 md:w-64 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300" size={16} />
              <input 
                type="text" placeholder="Buscar lead..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 py-2.5 text-xs font-bold italic rounded-xl border border-white/20 shadow-inner bg-slate-800/50 text-white focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all"
              />
            </div>
            <Button onClick={() => { setEditingItem(null); setFormData({ name: '', phone: '', social_handle: '', source: '', estimated_value: 0, status: 'novo', notes: '', cpf_cnpj: '', email: '', cep: '', address: '', address_number: '', address_complement: '', bairro: '', cidade: '', property_type: 'Residencial', access_notes: '', preferences: '', payment_pref: 'Ainda não definido', trust_limit: 0 }); setShowAdvancedFields(false); setIsModalOpen(true); }} className="w-full sm:w-auto py-2.5 px-5 text-xs font-black uppercase tracking-widest italic rounded-xl shadow-md active:scale-95 transition-all bg-pink-600 hover:bg-pink-700 text-white shrink-0">
              <Plus size={16} className="mr-1.5" /> <span className="inline">Novo Lead</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto pb-4 min-h-0">
        <div className="flex gap-3 md:gap-4 h-full min-w-max xl:min-w-0 w-full min-h-0">
          {COLUMNS.map(col => (
            <div 
              key={col.id} 
              className={col.id === 'lixeira' ? "w-24 xl:w-32 shrink-0 bg-red-950/10 border-2 border-dashed border-red-500/20 rounded-2xl flex flex-col opacity-60 hover:opacity-100 hover:border-red-500/50 transition-all" : "flex-1 w-64 xl:w-auto min-w-[220px] xl:min-w-0 bg-slate-800/30 border border-white/20 rounded-2xl flex flex-col"}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              <div className={`p-3 font-bold text-sm border-b rounded-t-2xl flex justify-between items-center ${col.color}`}>
                <div className="flex items-center gap-2">
                  {col.id === 'lixeira' && <Trash2 size={16} />}
                  {col.label}
                </div>
                {col.id !== 'lixeira' && (() => {
                  const colLeads = filteredLeads.filter(l => l.status === col.id);
                  const colTotal = colLeads.reduce((sum, l) => sum + (Number(l.estimated_value) || 0), 0);
                  return (
                    <div className="flex items-center gap-1.5 text-xs">
                      {colTotal > 0 && (
                        <span className="text-[10px] font-black text-emerald-300 bg-emerald-500/15 px-1.5 py-0.5 rounded">
                          R$ {colTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </span>
                      )}
                      <span>({colLeads.length})</span>
                    </div>
                  );
                })()}
              </div>
              <div className={col.id === 'lixeira' ? "p-3 flex-1 flex flex-col items-center justify-center text-red-500/40 text-xs text-center min-h-0" : "p-3 flex-1 overflow-y-auto space-y-3 custom-scrollbar min-h-0"}>
                {col.id === 'lixeira' ? (
                  <>
                    <Trash2 size={32} className="mb-2 opacity-30" />
                    Arraste para apagar
                  </>
                ) : (
                  filteredLeads.filter(l => l.status === col.id).map(lead => (
                  <div 
                    key={lead.id} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, lead.id!)}
                    className="bg-slate-800 border border-white/20 p-4 rounded-xl shadow-lg cursor-grab active:cursor-grabbing hover:border-pink-500/30 transition-colors" 
                    onClick={() => openEdit(lead)}
                  >
                    <div className="font-bold text-white mb-1 truncate max-w-full" title={lead.name}>{lead.name}</div>
                    {lead.phone && (
                      <div className="text-xs text-slate-700 dark:text-slate-300 mb-1 truncate max-w-full">{lead.phone}</div>
                    )}
                    {lead.social_handle && (
                      <div className="text-xs text-pink-400 font-semibold mb-2 truncate max-w-full flex items-center gap-1" title={lead.social_handle}>
                        <AtSign size={12} className="shrink-0" />
                        <span className="truncate">{lead.social_handle.startsWith('@') ? lead.social_handle.slice(1) : lead.social_handle}</span>
                      </div>
                    )}
                    {!lead.phone && !lead.social_handle && (
                      <div className="text-xs text-slate-400 mb-2 italic">Sem contato</div>
                    )}
                    
                    {lead.estimated_value ? (
                      <div className="text-sm font-semibold text-emerald-400 mb-2 truncate max-w-full">
                        R$ {lead.estimated_value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    ) : null}
                    
                    <div className="flex flex-wrap gap-2 mb-2 w-full">
                      <div 
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="text-[10px] text-pink-400 uppercase font-bold bg-pink-500/10 border border-pink-500/20 px-2 py-1 rounded w-full h-8 overflow-y-auto break-words cursor-text custom-scrollbar"
                      >
                        Origem: {lead.source || 'Não informada'}
                      </div>
                    </div>
                    
                    {lead.notes && (
                      <div 
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="text-[10px] text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800/80 p-1.5 rounded-lg border border-white/20 h-14 overflow-y-auto italic mt-2 break-words cursor-text custom-scrollbar"
                      >
                        {lead.notes}
                      </div>
                    )}

                    <div
                      className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        aria-label="Mover etapa do lead"
                        value={lead.status}
                        onChange={(e) => updateLead(lead.id!, { status: e.target.value as LeadStatus })}
                        className="w-full text-[11px] font-bold bg-slate-900/90 text-white border border-white/20 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-pink-500"
                      >
                        {COLUMNS.filter(c => c.id !== 'lixeira').map(c => (
                          <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                            Etapa: {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Editar Lead" : "Novo Lead"}>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          {formError && (
            <div className="p-3 bg-red-900/20 text-red-500 text-sm font-bold border-2 border-red-500/20 rounded-xl">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome do Cliente *</label>
              <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className={`w-full bg-slate-900 border ${formError ? 'border-red-500' : 'border-white/20'} rounded-xl px-4 py-2 text-white`} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Telefone</label>
              <input type="text" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: formatPhone(e.target.value)})} maxLength={15} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                <AtSign size={14} className="text-pink-400" />
                <span>@ do Lead (Redes Sociais)</span>
              </label>
              <input type="text" placeholder="Ex: @cliente ou @perfil" value={formData.social_handle || ''} onChange={e => setFormData({...formData, social_handle: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white placeholder-slate-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Origem (Instagram, Google...)</label>
              <input type="text" value={formData.source || ''} onChange={e => setFormData({...formData, source: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Valor Estimado (R$)</label>
              <CurrencyInput 
                value={formData.estimated_value || 0} 
                onChange={(val) => setFormData({...formData, estimated_value: val})} 
                className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status (Funil)</label>
              <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white">
                <option value="novo">Novo Contato</option>
                <option value="em_negociacao">Em Negociação</option>
                <option value="orcamento_enviado">Orçamento Enviado</option>
                <option value="ganho">Ganho (Fechou)</option>
                <option value="perdido">Perdido</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Observações do Lead</label>
              <textarea value={formData.notes || ''} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white h-20" />
            </div>

            <div className="col-span-2 border-t border-white/20 pt-4 mt-2">
              <button 
                type="button" 
                onClick={() => setShowAdvancedFields(!showAdvancedFields)}
                className="flex items-center gap-2 text-pink-500 hover:text-pink-400 font-bold italic mb-2 uppercase tracking-widest text-xs transition-colors"
              >
                {showAdvancedFields ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                Dados Adicionais (Opcionais)
              </button>
            </div>
            
            {showAdvancedFields && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">CPF / CNPJ</label>
                  <input type="text" value={formData.cpf_cnpj || ''} onChange={e => setFormData({...formData, cpf_cnpj: formatDocument(e.target.value)})} maxLength={18} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">E-mail</label>
                  <input type="email" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">CEP</label>
                  <input type="text" value={formData.cep || ''} onChange={e => setFormData({...formData, cep: formatCEP(e.target.value)})} maxLength={9} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bairro</label>
                  <input type="text" value={formData.bairro || ''} onChange={e => setFormData({...formData, bairro: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Cidade</label>
                  <input type="text" value={formData.cidade || ''} onChange={e => setFormData({...formData, cidade: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tipo de Imóvel</label>
                  <select value={formData.property_type || 'Residencial'} onChange={e => setFormData({...formData, property_type: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white">
                    <option value="Residencial">Residencial</option>
                    <option value="Apartamento">Apartamento</option>
                    <option value="Comercial">Comercial</option>
                  </select>
                </div>
                <div className="col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
  <div className="flex-[2] w-full space-y-1">
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Rua / Logradouro</label>
    <input type="text" placeholder="Ex: Av Paulista" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
  <div className="flex-1 w-full space-y-1">
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Número</label>
    <input type="text" placeholder="Nº" value={formData.address_number || ''} onChange={e => setFormData({...formData, address_number: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
  <div className="flex-[1.5] w-full space-y-1">
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Complemento</label>
    <input type="text" placeholder="Ex: Sala 1" value={formData.address_complement || ''} onChange={e => setFormData({...formData, address_complement: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
</div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Observações de Acesso</label>
                  <textarea value={formData.access_notes || ''} onChange={e => setFormData({...formData, access_notes: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white h-16" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Preferências / Restrições</label>
                  <textarea value={formData.preferences || ''} onChange={e => setFormData({...formData, preferences: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white h-16" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Pagamento Preferido</label>
                  <select value={formData.payment_pref || 'Ainda não definido'} onChange={e => setFormData({...formData, payment_pref: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white">
                    <option value="PIX">PIX</option>
                    <option value="Cartão">Cartão</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Boleto">Boleto</option>
                    <option value="Link de Pagamento">Link de Pagamento</option>
                    <option value="Ainda não definido">Ainda não definido</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Limite de Confiança</label>
                  <CurrencyInput 
                    value={formData.trust_limit || 0} 
                    onChange={(val) => setFormData({...formData, trust_limit: val})} 
                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" 
                  />
                </div>
              </>
            )}
          </div>
          <div className="flex justify-between items-center pt-4">
            {editingItem ? (
              <Button type="button" onClick={() => { if(confirm('Remover lead?')){ deleteLead(editingItem.id!); setIsModalOpen(false); } }} className="bg-red-500/10 hover:bg-red-500/20 text-red-400">
                <Trash2 size={18} />
              </Button>
            ) : <div></div>}
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-pink-600 hover:bg-pink-700 text-white">Salvar</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
