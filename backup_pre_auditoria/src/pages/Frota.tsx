import React, { useState } from 'react';
import { Truck, Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { useVehicles } from '../hooks/useVehicles';
import { Vehicle } from '../types';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';

export default function Frota() {
  const { vehicles, addVehicle, updateVehicle, deleteVehicle } = useVehicles();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Vehicle | null>(null);

  const [formData, setFormData] = useState<Partial<Vehicle>>({
    plate: '', model: '', brand: '', year: '', current_km: 0, notes: ''
  });

  const filteredVehicles = vehicles.filter(v => 
    v.plate.toLowerCase().includes(searchTerm.toLowerCase()) || 
    v.model.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem && editingItem.id) {
      await updateVehicle(editingItem.id, formData as Vehicle);
    } else {
      await addVehicle(formData as Omit<Vehicle, 'id'>);
    }
    setIsModalOpen(false);
  };

  const openEdit = (item: Vehicle) => {
    setEditingItem(item);
    setFormData(item);
    setIsModalOpen(true);
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Truck className="text-sky-400" />
            Frota
          </h1>
          <p className="text-slate-300 text-sm">Gerencie os veículos da empresa.</p>
        </div>
        <Button onClick={() => { setEditingItem(null); setFormData({ plate: '', model: '', brand: '', year: '', current_km: 0, notes: '' }); setIsModalOpen(true); }} className="bg-sky-600 hover:bg-sky-700 text-white">
          <Plus size={20} className="mr-2" /> Novo Veículo
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
        <input 
          type="text" placeholder="Buscar por placa ou modelo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-800/50 border border-white/20 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVehicles.map(item => (
          <div key={item.id} className="bg-slate-800/40 border border-white/20 rounded-2xl p-5 hover:border-white/20 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-xl text-white">{item.plate.toUpperCase()}</h3>
              <span className="bg-sky-500/20 text-sky-400 px-3 py-1 rounded-full text-xs font-bold">{item.brand} {item.model}</span>
            </div>
            <div className="space-y-2 text-sm text-slate-300">
              <p><span className="text-slate-300">Ano:</span> {item.year || '-'}</p>
              <p><span className="text-slate-300">KM Atual:</span> {item.current_km?.toLocaleString('pt-BR') || '0'} km</p>
            </div>
            <div className="flex gap-2 mt-6 pt-4 border-t border-white/20">
              <button onClick={() => openEdit(item)} className="flex-1 bg-slate-700/50 hover:bg-slate-700 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Edit2 size={16} /> Editar</button>
              <button onClick={() => { if (confirm('Remover veículo?')) deleteVehicle(item.id!); }} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Trash2 size={16} /> Remover</button>
            </div>
          </div>
        ))}
        {filteredVehicles.length === 0 && <div className="col-span-full py-12 text-center text-slate-300">Nenhum veículo encontrado.</div>}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Editar Veículo" : "Novo Veículo"}>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Placa *</label>
              <input required type="text" value={formData.plate} onChange={e => setFormData({...formData, plate: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Marca</label>
              <input type="text" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Modelo *</label>
              <input required type="text" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Ano</label>
              <input type="text" value={formData.year} onChange={e => setFormData({...formData, year: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-1">KM Atual</label>
              <input type="number" value={formData.current_km} onChange={e => setFormData({...formData, current_km: Number(e.target.value)})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button type="submit" className="bg-sky-600 hover:bg-sky-700 text-white">Salvar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
