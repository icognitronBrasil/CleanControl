const fs = require('fs');
const file = './src/pages/Equipe.tsx';
let content = fs.readFileSync(file, 'utf8');

const startText = ' <Modal \r\n isOpen={isModalOpen}';
const startTextFallback = ' <Modal \n isOpen={isModalOpen}';
let startIdx = content.indexOf(startText);
if (startIdx === -1) startIdx = content.indexOf(startTextFallback);

const endText = ' </form>\r\n </Modal>';
const endTextFallback = ' </form>\n </Modal>';
let endIdx = content.indexOf(endText);
if (endIdx === -1) endIdx = content.indexOf(endTextFallback);

if (startIdx !== -1 && endIdx !== -1) {
  let modalJsx = content.substring(startIdx, endIdx + endTextFallback.length);
  
  // replace handleCloseModal
  modalJsx = modalJsx.replace(/onClose=\{handleCloseModal\}/g, 'onClose={onClose}');

  const imports = `import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Briefcase, Car, MapPin, Landmark, FileText, AlertCircle } from 'lucide-react';
import { TeamMember } from '../../../types';
import { cn } from '../../../lib/utils';
import { formatCEP } from '../../../utils/formatters';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';

const formatCurrencyInput = (value: string) => { if (!value) return ''; const cleanValue = value.replace(/\\D/g, ''); if (cleanValue.length === 0) return ''; const numValue = (parseInt(cleanValue, 10) / 100).toFixed(2); return \`R$ \${numValue.replace('.', ',').replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.')}\`; };
const parseCurrency = (value: any) => { if (!value) return 0; const cleaned = String(value).replace(/\\D/g, ''); return Number(cleaned) / 100; };
const formatPercent = (value: string) => { if (!value) return ''; let cleanValue = value.replace(/[^\\d.,]/g, ''); if (cleanValue.length === 0) return ''; cleanValue = cleanValue.replace(',', '.'); const dotIndex = cleanValue.indexOf('.'); if (dotIndex !== -1) { const beforeDot = cleanValue.slice(0, dotIndex); const afterDot = cleanValue.slice(dotIndex + 1).replace(/\\./g, ''); cleanValue = \`\${beforeDot}.\${afterDot}\`; } return \`\${cleanValue}%\`; };
const parsePercent = (value: any) => { if (!value) return 0; const clean = String(value).replace(/[^0-9.-]+/g, ''); return Number(clean) || 0; };

interface EquipeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingMember: TeamMember | null;
  addMember: (m: Omit<TeamMember, 'id'>) => Promise<void>;
  updateMember: (id: number, m: Partial<TeamMember>) => Promise<void>;
}

export function EquipeFormModal({ isOpen, onClose, editingMember, addMember, updateMember }: EquipeFormModalProps) {
  const [activeTab, setActiveTab] = useState<'id' | 'logistic' | 'address' | 'financial' | 'notes'>('id');
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();

  useEffect(() => {
    if (isOpen) {
      setActiveTab('id');
      setFormError(null);
      if (editingMember) {
        setValue('name', editingMember.name);
        setValue('role', editingMember.role);
        setValue('phone', editingMember.phone);
        setValue('email', editingMember.email || '');
        setValue('active', String(editingMember.active));
        setValue('remuneration_type', editingMember.remuneration_type || 'commission');
        setValue('base_salary', editingMember.base_salary != null ? formatCurrencyInput(String(editingMember.base_salary.toFixed(2).replace('.', ''))) : '');
        setValue('commission_rate', formatPercent(String(editingMember.commission_rate || 0)));
        setValue('vehicle', editingMember.vehicle || '');
        setValue('vehicle_color', editingMember.vehicle_color || '');
        setValue('vehicle_plate', editingMember.vehicle_plate || '');
        setValue('cpf', editingMember.cpf || '');
        setValue('rg', editingMember.rg || '');
        setValue('address', editingMember.address || '');
        setValue('address_number', editingMember.address_number || '');
        setValue('address_complement', editingMember.address_complement || '');
        setValue('neighborhood', editingMember.neighborhood || '');
        setValue('city', editingMember.city || '');
        setValue('state', editingMember.state || '');
        setValue('cep', editingMember.cep || '');
        setValue('bank_account', editingMember.bank_account || '');
        setValue('bank_name', editingMember.bank_name || '');
        setValue('pix_key', editingMember.pix_key || '');
        setValue('notes', editingMember.notes || '');
      } else {
        reset();
      }
    }
  }, [isOpen, editingMember, setValue, reset]);

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = formatCEP(e.target.value);
    e.target.value = value;
    const cleanCep = value.replace(/\\D/g, '');
    if (cleanCep.length === 8) {
      try {
        const response = await fetch(\`https://viacep.com.br/ws/\${cleanCep}/json/\`);
        const data = await response.json();
        if (!data.erro) {
          setValue('address', data.logradouro || '');
          setValue('address_complement', data.complemento || '');
          setValue('neighborhood', data.bairro || '');
          setValue('city', data.localidade || '');
          setValue('state', data.uf || '');
        }
      } catch (err) {
        console.error('Error fetching CEP:', err);
      }
    }
  };

  const onSubmit = async (data: any) => {
    setFormError(null);
    try {
      const memberData = {
        name: data.name,
        phone: data.phone,
        role: data.role,
        active: data.active === 'true' || data.active === true,
        remuneration_type: data.remuneration_type || 'commission',
        base_salary: parseCurrency(data.base_salary),
        commission_rate: parsePercent(data.commission_rate),
        email: data.email || 'Não cadastrado',
        cpf: data.cpf || 'Não cadastrado',
        rg: data.rg || 'Não cadastrado',
        vehicle: data.vehicle || 'Nenhum',
        vehicle_color: data.vehicle_color || 'Nenhum',
        vehicle_plate: data.vehicle_plate || 'Nenhum',
        address: data.address || '',
        address_number: data.address_number || '',
        address_complement: data.address_complement || '',
        neighborhood: data.neighborhood || '',
        city: data.city || '',
        state: data.state || '',
        cep: data.cep || '',
        bank_account: data.bank_account || '',
        bank_name: data.bank_name || '',
        pix_key: data.pix_key || '',
        notes: data.notes || '',
      };
      if (editingMember?.id) {
        await updateMember(editingMember.id, memberData);
        toast.success('Membro atualizado com sucesso!');
      } else {
        await addMember(memberData);
        toast.success('Membro cadastrado com sucesso!');
      }
      onClose();
    } catch (error) {
      console.error('Error saving member:', error);
      toast.error('Erro ao salvar membro da equipe.');
    }
  };

  const onInvalid = () => {
    setFormError('Por favor, preencha todos os campos obrigatórios.');
  };

  return (
`;
  fs.writeFileSync('./src/components/equipe/EquipeModals/EquipeFormModal.tsx', imports + modalJsx + '\n  );\n}\n');
  console.log('EquipeFormModal created successfully');
} else {
  console.log('Could not find modal start or end');
}
