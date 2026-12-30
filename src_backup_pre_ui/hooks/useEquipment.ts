import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Equipment } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useEquipment() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEquipment = async () => {
    try {
      const allEquipment = await db.equipments.reverse().toArray();
      setEquipment(allEquipment);
    } catch (error) {
      console.error("Erro ao buscar equipamentos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipment();
    return subscribeToDbUpdates(fetchEquipment);
  }, []);

  const addEquipment = async (data: Omit<Equipment, 'id'>) => {
    try {
      const id = await db.equipments.add(data);
      triggerDbUpdate();
      toast.success("Equipamento cadastrado com sucesso!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar equipamento:", error);
      toast.error("Erro ao adicionar equipamento.");
      throw error;
    }
  };

  const updateEquipment = async (id: number, data: Partial<Equipment>) => {
    try {
      await db.equipments.update(id, data);
      triggerDbUpdate();
      toast.success("Equipamento atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar equipamento:", error);
      toast.error("Erro ao atualizar equipamento.");
      throw error;
    }
  };

  const deleteEquipment = async (id: number) => {
    try {
      await db.equipments.delete(id);
      triggerDbUpdate();
      toast.success("Equipamento removido com sucesso!");
    } catch (error) {
      console.error("Erro ao remover equipamento:", error);
      toast.error("Erro ao remover equipamento.");
      throw error;
    }
  };

  return { equipment, loading, addEquipment, updateEquipment, deleteEquipment, refresh: fetchEquipment };
}
