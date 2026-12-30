import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, AtSign } from 'lucide-react';
import { useLeads } from '../hooks/useLeads';
import { Lead } from '../types';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { CurrencyInput } from './ui/Input';
import { formatPhone, formatCEP, formatDocument } from '../utils/formatters';

interface NovoLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (leadId?: number) => void;
}

const INITIAL_FORM: Partial<Lead> = {
  name: '',
  phone: '',
  social_handle: '',
  source: '',
  estimated_value: 0,
  status: 'novo',
  notes: '',
  cpf_cnpj: '',
  email: '',
  cep: '',
  address: '',
  address_number: '',
  address_complement: '',
  bairro: '',
  cidade: '',
  property_type: 'Residencial',
  access_notes: '',
  preferences: '',
  payment_pref: 'Ainda não definido',
  trust_limit: 0,
};

export function NovoLeadModal({ isOpen, onClose, onSuccess }: NovoLeadModalProps) {
  const navigate = useNavigate();
  const { addLead } = useLeads();
  const [formData, setFormData] = useState<Partial<Lead>>(INITIAL_FORM);
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setFormData(INITIAL_FORM);
    setShowAdvancedFields(false);
    setFormError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name?.trim()) {
      setFormError("O Nome do Cliente é obrigatório.");
      setTimeout(() => setFormError(null), 4000);
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const newId = await addLead(formData as Omit<Lead, 'id' | 'created_at'>);
      resetForm();
      onClose();
      onSuccess?.(newId);
      navigate('/crm');
    } catch (err) {
      console.error("Erro ao cadastrar lead:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Novo Lead" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4 p-2 sm:p-4">
        {formError && (
          <div className="p-3 bg-red-900/20 text-red-500 text-sm font-bold border-2 border-red-500/20 rounded-xl">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Nome do Cliente *
            </label>
            <input
              required
              type="text"
              placeholder="Nome completo do lead"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full bg-slate-900 border ${
                formError ? 'border-red-500' : 'border-white/20'
              } rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-pink-500`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Telefone / WhatsApp
            </label>
            <input
              type="text"
              placeholder="(00) 00000-0000"
              value={formData.phone || ''}
              onChange={(e) =>
                setFormData({ ...formData, phone: formatPhone(e.target.value) })
              }
              maxLength={15}
              className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-slate-300 mb-1">
              <AtSign size={14} className="text-pink-400" />
              <span>@ do Lead (Redes Sociais)</span>
            </label>
            <input
              type="text"
              placeholder="Ex: @cliente ou @perfil"
              value={formData.social_handle || ''}
              onChange={(e) => setFormData({ ...formData, social_handle: e.target.value })}
              className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Origem (Instagram, Google, Indicação...)
            </label>
            <input
              type="text"
              placeholder="Ex: Instagram"
              value={formData.source || ''}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Valor Estimado (R$)
            </label>
            <CurrencyInput
              value={formData.estimated_value || 0}
              onChange={(val) => setFormData({ ...formData, estimated_value: val })}
              className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Status (Funil)
            </label>
            <select
              value={formData.status || 'novo'}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
            >
              <option value="novo">Novo Contato</option>
              <option value="em_negociacao">Em Negociação</option>
              <option value="orcamento_enviado">Orçamento Enviado</option>
              <option value="ganho">Ganho (Fechou)</option>
              <option value="perdido">Perdido</option>
            </select>
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Observações do Lead
            </label>
            <textarea
              placeholder="Detalhes da solicitação, sofás ou tapetes de interesse, etc."
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 h-20 focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="col-span-1 sm:col-span-2 border-t border-white/20 pt-4 mt-2">
            <button
              type="button"
              onClick={() => setShowAdvancedFields(!showAdvancedFields)}
              className="flex items-center gap-2 text-pink-400 hover:text-pink-300 font-bold italic mb-2 uppercase tracking-widest text-xs transition-colors cursor-pointer"
            >
              {showAdvancedFields ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              Dados Adicionais (Opcionais)
            </button>
          </div>

          {showAdvancedFields && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  CPF / CNPJ
                </label>
                <input
                  type="text"
                  placeholder="000.000.000-00"
                  value={formData.cpf_cnpj || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, cpf_cnpj: formatDocument(e.target.value) })
                  }
                  maxLength={18}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  placeholder="cliente@exemplo.com"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  CEP
                </label>
                <input
                  type="text"
                  placeholder="00000-000"
                  value={formData.cep || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, cep: formatCEP(e.target.value) })
                  }
                  maxLength={9}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Bairro
                </label>
                <input
                  type="text"
                  value={formData.bairro || ''}
                  onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Cidade
                </label>
                <input
                  type="text"
                  value={formData.cidade || ''}
                  onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Tipo de Imóvel
                </label>
                <select
                  value={formData.property_type || 'Residencial'}
                  onChange={(e) => setFormData({ ...formData, property_type: e.target.value })}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                >
                  <option value="Residencial">Residencial</option>
                  <option value="Apartamento">Apartamento</option>
                  <option value="Comercial">Comercial</option>
                </select>
              </div>

              <div className="col-span-1 sm:col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
                <div className="flex-[2] w-full space-y-1">
                  <label className="block text-sm font-medium text-slate-300">
                    Rua / Logradouro
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Av Paulista"
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                  />
                </div>
                <div className="flex-1 w-full space-y-1">
                  <label className="block text-sm font-medium text-slate-300">
                    Número
                  </label>
                  <input
                    type="text"
                    placeholder="Nº"
                    value={formData.address_number || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, address_number: e.target.value })
                    }
                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                  />
                </div>
                <div className="flex-[1.5] w-full space-y-1">
                  <label className="block text-sm font-medium text-slate-300">
                    Complemento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Apt 42"
                    value={formData.address_complement || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, address_complement: e.target.value })
                    }
                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                  />
                </div>
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Observações de Acesso
                </label>
                <textarea
                  value={formData.access_notes || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, access_notes: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white h-16"
                />
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Preferências / Restrições
                </label>
                <textarea
                  value={formData.preferences || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, preferences: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white h-16"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Pagamento Preferido
                </label>
                <select
                  value={formData.payment_pref || 'Ainda não definido'}
                  onChange={(e) =>
                    setFormData({ ...formData, payment_pref: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                >
                  <option value="PIX">PIX</option>
                  <option value="Cartão">Cartão</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Boleto">Boleto</option>
                  <option value="Link de Pagamento">Link de Pagamento</option>
                  <option value="Ainda não definido">Ainda não definido</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Limite de Confiança (R$)
                </label>
                <CurrencyInput
                  value={formData.trust_limit || 0}
                  onChange={(val) => setFormData({ ...formData, trust_limit: val })}
                  className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white"
                />
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end items-center gap-3 pt-4 border-t border-white/20">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-pink-600 hover:bg-pink-500 text-white font-bold"
          >
            {isSubmitting ? "Salvando..." : "Cadastrar Lead"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
