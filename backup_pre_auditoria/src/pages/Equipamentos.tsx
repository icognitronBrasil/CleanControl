import React, { useState } from 'react';
import { Settings, Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { useEquipment } from '../hooks/useEquipment';
import { Equipment } from '../types';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { format } from 'date-fns';

export default function Equipamentos() {
  const { equipment, addEquipment, updateEquipment, deleteEquipment } = useEquipment();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Equipment | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Equipment>>({
    name: '',
    serial_number: '',
    status: 'disponivel',
    notes: ''
  });

  const filteredEquipment = equipment.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (e.serial_number && e.serial_number.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem && editingItem.id) {
      await updateEquipment(editingItem.id, formData as Equipment);
    } else {
      await addEquipment(formData as Omit<Equipment, 'id'>);
    }
    setIsModalOpen(false);
    setEditingItem(null);
    setFormData({ name: '', serial_number: '', status: 'disponivel', notes: '' });
  };

  const openEdit = (item: Equipment) => {
    setEditingItem(item);
    setFormData(item);
    setIsModalOpen(true);
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="text-blue-400" />
            Equipamentos
          </h1>
          <p className="text-slate-300 text-sm">Gerencie extratoras, aspiradores e outros ativos.</p>
        </div>
        <Button 
          onClick={() => {
            setEditingItem(null);
            setFormData({ name: '', serial_number: '', status: 'disponivel', notes: '' });
            setIsModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus size={20} className="mr-2" /> Novo Equipamento
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
        <input 
          type="text"
          placeholder="Buscar por nome ou número de série..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-800/50 border border-white/20 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEquipment.map(item => (
          <div key={item.id} className="bg-slate-800/40 border border-white/20 rounded-2xl p-5 hover:border-white/20 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-lg text-white">{item.name}</h3>
              <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                item.status === 'disponivel' ? 'bg-emerald-500/20 text-emerald-400' :
                item.status === 'em_manutencao' ? 'bg-amber-500/20 text-amber-400' :
                'bg-red-500/20 text-red-400'
              }`}>
                {item.status.replace('_', ' ')}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-slate-300">
              <p><span className="text-slate-300">S/N:</span> {item.serial_number || '-'}</p>
              {item.purchase_date && <p><span className="text-slate-300">Comprado em:</span> {format(new Date(item.purchase_date), 'dd/MM/yyyy')}</p>}
              {item.notes && <p className="text-xs text-slate-300 mt-2 italic">{item.notes}</p>}
            </div>

            <div className="flex gap-2 mt-6 pt-4 border-t border-white/20">
              <button onClick={() => openEdit(item)} className="flex-1 bg-slate-700/50 hover:bg-slate-700 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                <Edit2 size={16} /> Editar
              </button>
              <button onClick={() => {
                if (confirm('Tem certeza que deseja remover este equipamento?')) {
                  deleteEquipment(item.id!);
                }
              }} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                <Trash2 size={16} /> Remover
              </button>
            </div>
          </div>
        ))}
        {filteredEquipment.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-300">
            Nenhum equipamento encontrado.
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Editar Equipamento" : "Novo Equipamento"}>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Nome/Modelo *</label>
            <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Número de Série</label>
            <input type="text" value={formData.serial_number} onChange={e => setFormData({...formData, serial_number: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
            <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white">
              <option value="disponivel">Disponível</option>
              <option value="em_manutencao">Em Manutenção</option>
              <option value="quebrado">Quebrado</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Observações</label>
            <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white h-24" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">Salvar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
