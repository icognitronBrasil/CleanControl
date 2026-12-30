import React, { useState } from 'react';
import { Users, Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { useSuppliers } from '../hooks/useSuppliers';
import { Supplier } from '../types';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';

export default function Fornecedores() {
  const { suppliers, addSupplier, updateSupplier, deleteSupplier } = useSuppliers();
  const [searchTerm, setSearchTerm] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Supplier | null>(null);

  const emptyForm: Partial<Supplier> = {
    name: '', cnpj_cpf: '', contact_name: '', phone: '', email: '', category: '', address: '', notes: ''
  };
  const [formData, setFormData] = useState<Partial<Supplier>>(emptyForm);

  const filteredSuppliers = suppliers.filter(s => {
    if (showArchived ? !s.archived : s.archived) return false;
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.category || '').toLowerCase().includes(q) ||
      (s.cnpj_cpf || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q) ||
      (s.contact_name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Omit<Supplier, 'id'> = {
        name: (formData.name || '').trim(),
        category: (formData.category || '').trim(),
        cnpj_cpf: (formData.cnpj_cpf || '').trim(),
        contact_name: (formData.contact_name || '').trim(),
        phone: (formData.phone || '').trim(),
        email: (formData.email || '').trim(),
        address: (formData.address || '').trim(),
        notes: (formData.notes || '').trim(),
      };
      if (editingItem && editingItem.id) {
        await updateSupplier(editingItem.id, payload);
      } else {
        await addSupplier(payload);
      }
      setEditingItem(null);
      setFormData(emptyForm);
      setIsModalOpen(false);
    } catch (err) {
      console.error('Erro ao salvar fornecedor:', err);
    }
  };

  const openEdit = (item: Supplier) => {
    setEditingItem(item);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="text-purple-400" />
            Fornecedores
          </h1>
          <p className="text-slate-700 dark:text-slate-300 text-sm">Gerencie fornecedores de insumos, gráfica e serviços.</p>
        </div>
        <Button onClick={() => { setEditingItem(null); setFormData(emptyForm); setIsModalOpen(true); }} className="bg-purple-600 hover:bg-purple-700 text-white">
          <Plus size={20} className="mr-2" /> Novo Fornecedor
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300" size={20} />
        <input 
          type="text" placeholder="Buscar por nome ou categoria..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-800/50 border border-white/20 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer w-fit">
        <input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} />
        Mostrar arquivados
      </label>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.map(item => (
          <div key={item.id} className="bg-slate-800/40 border border-white/20 rounded-2xl p-5 hover:border-white/20 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-lg text-white">{item.name}</h3>
              <span className="bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full text-xs font-bold">{item.category}</span>
            </div>
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <p><span className="text-slate-700 dark:text-slate-300">Contato:</span> {item.contact_name || '-'}</p>
              <p><span className="text-slate-700 dark:text-slate-300">Telefone:</span> {item.phone || '-'}</p>
              {item.cnpj_cpf && <p><span className="text-slate-700 dark:text-slate-300">CNPJ/CPF:</span> {item.cnpj_cpf}</p>}
              {item.email && <p><span className="text-slate-700 dark:text-slate-300">Email:</span> {item.email}</p>}
            </div>
            <div className="flex gap-2 mt-6 pt-4 border-t border-white/20">
              <button onClick={() => openEdit(item)} className="flex-1 bg-slate-700/50 hover:bg-slate-700 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Edit2 size={16} /> Editar</button>
              {item.archived ? (
                <button onClick={() => updateSupplier(item.id!, { archived: false })} className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2">Reativar</button>
              ) : (
                <button onClick={() => { if (confirm('Remover fornecedor?')) deleteSupplier(item.id!); }} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Trash2 size={16} /> Remover</button>
              )}
            </div>
          </div>
        ))}
        {filteredSuppliers.length === 0 && <div className="col-span-full py-12 text-center text-slate-700 dark:text-slate-300">Nenhum fornecedor encontrado.</div>}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Editar Fornecedor" : "Novo Fornecedor"}>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Razão Social / Nome *</label>
              <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Categoria *</label>
              <input required type="text" placeholder="Ex: Gráfica, Químicos" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">CNPJ/CPF</label>
              <input type="text" value={formData.cnpj_cpf} onChange={e => setFormData({...formData, cnpj_cpf: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome do Contato</label>
              <input type="text" value={formData.contact_name} onChange={e => setFormData({...formData, contact_name: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Telefone</label>
              <input type="text" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">E-mail</label>
              <input type="email" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Endereço</label>
              <input type="text" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Observações</label>
              <textarea rows={2} value={formData.notes || ''} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white">Salvar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
