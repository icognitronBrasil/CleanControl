const fs = require('fs');
let modalJsx = fs.readFileSync('form_dump_clientes.txt', 'utf8');

// replace handleCloseModal
modalJsx = modalJsx.replace(/onClose=\{handleCloseModal\}/g, 'onClose={onClose}');
modalJsx = modalJsx.replace(/onClick=\{handleCloseModal\}/g, 'onClick={onClose}');

const importsAndHooks = `import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { UserPlus, AlertCircle, Building2, Wallet } from 'lucide-react';
import { Client, Lead } from '../../../types';
import { formatPhone, formatCpfCnpj, formatCEP } from '../../../utils/formatters';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';

const clientSchema = z.object({
  name: z.string().min(3, 'Nome muito curto'),
  phone: z.string().min(14, 'Telefone incompleto'),
  cpf_cnpj: z.string().optional().or(z.literal('')),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  address_number: z.string().optional().or(z.literal('')),
  address_complement: z.string().optional().or(z.literal('')),
  bairro: z.string().optional().or(z.literal('')),
  cidade: z.string().optional().or(z.literal('')),
  cep: z.string().optional().or(z.literal('')),
  property_type: z.string(),
  access_notes: z.string().optional(),
  preferences: z.string().optional(),
  payment_pref: z.string(),
  trust_limit: z.number(),
});

type ClientFormData = z.infer<typeof clientSchema>;

interface ClienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingClient: Client | null;
  addClient: (c: Omit<Client, 'id'>) => Promise<void>;
  updateClient: (id: number, c: Partial<Client>) => Promise<void>;
  leads: Lead[];
  clients: Client[];
}

export function ClienteFormModal({ isOpen, onClose, editingClient, addClient, updateClient, leads, clients }: ClienteFormModalProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedImportedLeadId, setSelectedImportedLeadId] = useState<number | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      property_type: 'Residencial',
      payment_pref: 'Ainda não definido',
      trust_limit: 0,
      address: '',
      address_number: '',
      address_complement: '',
      bairro: '',
      cidade: '',
      cep: '',
    }
  });

  const watchAddress = watch('address');
  const watchAddressNumber = watch('address_number');
  const watchBairro = watch('bairro');
  const watchCidade = watch('cidade');

  const queryParts = useMemo(() => {
    return [watchAddress, watchAddressNumber, watchBairro, watchCidade].filter(p => p && p.trim() !== '');
  }, [watchAddress, watchAddressNumber, watchBairro, watchCidade]);

  const mapsUrl = useMemo(() => {
    return queryParts.length > 0 
      ? \`https://www.google.com/maps/search/?api=1&query=\${encodeURIComponent(queryParts.join(', '))}\`
      : '#';
  }, [queryParts]);

  useEffect(() => {
    if (isOpen) {
      setFormError(null);
      setSelectedImportedLeadId(null);
      if (editingClient) {
        reset({
          name: editingClient.name,
          phone: editingClient.phone,
          cpf_cnpj: editingClient.cpf_cnpj || '',
          email: editingClient.email || '',
          address: editingClient.address || '',
          address_number: editingClient.address_number || '',
          address_complement: editingClient.address_complement || '',
          bairro: editingClient.bairro || '',
          cidade: editingClient.cidade || '',
          cep: editingClient.cep || '',
          property_type: editingClient.property_type || 'Residencial',
          access_notes: editingClient.access_notes || '',
          preferences: editingClient.preferences || '',
          payment_pref: editingClient.payment_pref || 'Ainda não definido',
          trust_limit: editingClient.trust_limit || 0,
        });
      } else {
        reset({
          name: '',
          phone: '',
          cpf_cnpj: '',
          email: '',
          address: '',
          address_number: '',
          address_complement: '',
          bairro: '',
          cidade: '',
          cep: '',
          property_type: 'Residencial',
          access_notes: '',
          preferences: '',
          payment_pref: 'Ainda não definido',
          trust_limit: 0,
        });
      }
    }
  }, [isOpen, editingClient, reset]);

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
          setValue('bairro', data.bairro || '');
          setValue('cidade', data.localidade || '');
        }
      } catch (err) {
        console.error('Error fetching CEP:', err);
      }
    }
  };

  const onSubmit = async (data: ClientFormData) => {
    setFormError(null);
    try {
      if (editingClient?.id) {
        await updateClient(editingClient.id, data);
        toast.success('Cliente atualizado com sucesso!');
      } else {
        const payload: any = { ...data };
        if (selectedImportedLeadId) {
          payload.imported_lead_id = selectedImportedLeadId;
        }
        await addClient(payload);
        toast.success('Cliente cadastrado com sucesso!');
      }
      onClose();
    } catch (error) {
      console.error('Error saving client:', error);
      toast.error('Erro ao salvar cliente.');
    }
  };

  const onInvalid = () => {
    setFormError('Por favor, preencha corretamente os campos destacados em vermelho.');
    setTimeout(() => setFormError(null), 5000);
  };

  return (
`;

fs.writeFileSync('./src/components/clientes/ClienteModals/ClienteFormModal.tsx', importsAndHooks + modalJsx.substring(modalJsx.indexOf('<form')) + '\n  );\n}\n');
console.log('ClienteFormModal.tsx written successfully');
