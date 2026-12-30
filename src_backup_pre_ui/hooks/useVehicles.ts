import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { Vehicle } from '../types';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchVehicles = async () => {
    try {
      const allVehicles = await db.vehicles.reverse().toArray();
      setVehicles(allVehicles);
    } catch (error) {
      console.error("Erro ao buscar frota:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
    return subscribeToDbUpdates(fetchVehicles);
  }, []);

  const addVehicle = async (data: Omit<Vehicle, 'id'>) => {
    try {
      const id = await db.vehicles.add(data);
      triggerDbUpdate();
      toast.success("Veículo cadastrado com sucesso!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar veículo:", error);
      toast.error("Erro ao adicionar veículo.");
      throw error;
    }
  };

  const updateVehicle = async (id: number, data: Partial<Vehicle>) => {
    try {
      await db.vehicles.update(id, data);
      triggerDbUpdate();
      toast.success("Veículo atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar veículo:", error);
      toast.error("Erro ao atualizar veículo.");
      throw error;
    }
  };

  const deleteVehicle = async (id: number) => {
    try {
      await db.vehicles.delete(id);
      triggerDbUpdate();
      toast.success("Veículo removido com sucesso!");
    } catch (error) {
      console.error("Erro ao remover veículo:", error);
      toast.error("Erro ao remover veículo.");
      throw error;
    }
  };

  return { vehicles, loading, addVehicle, updateVehicle, deleteVehicle, refresh: fetchVehicles };
}
