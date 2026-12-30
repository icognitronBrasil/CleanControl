import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { TeamMember } from '../types';
import { capitalizeName } from '../utils/stringUtils';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { logActivity } from '../utils/activityLogger';

export function useTeam() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTeam = async () => {
    try {
      const allMembers = await db.team.toArray();
      setTeam(allMembers.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
      toast.error("Erro ao buscar equipe:");
      console.error("Erro ao buscar equipe:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
    return subscribeToDbUpdates(fetchTeam);
  }, []);

  const addMember = async (member: Omit<TeamMember, 'id'>) => {
    try {
      const normalizedMember = {
        ...member,
        name: capitalizeName(member.name)
      } as TeamMember;
      const id = await db.team.add(normalizedMember);
      await logActivity('Novo Membro da Equipe', 'equipe', Number(id), `Cadastrou "${normalizedMember.name}" (${normalizedMember.role})`);
      triggerDbUpdate();
      toast.success("Membro da equipe adicionado!");
      return id;
    } catch (error) {
      console.error("Erro ao adicionar membro:", error);
      toast.error("Erro ao adicionar membro.");
      throw error;
    }
  };

  const updateMember = async (id: number, data: Partial<TeamMember>) => {
    try {
      const old = await db.team.get(id);
      const updatedData = { ...data };
      if (updatedData.name) {
        updatedData.name = capitalizeName(updatedData.name);
      }
      await db.team.update(id, updatedData);
      await logActivity('Atualização de Equipe', 'equipe', id, `Atualizou membro "${updatedData.name || old?.name || `#${id}`}"`);
      triggerDbUpdate();
      toast.success("Membro da equipe atualizado!");
    } catch (error) {
      console.error("Erro ao atualizar membro:", error);
      toast.error("Erro ao atualizar membro.");
      throw error;
    }
  };

  const deleteMember = async (id: number) => {
    try {
      const old = await db.team.get(id);
      const now = new Date();
      const futureServices = await db.services
        .filter(s => s.team_member_id === id && s.status !== 'concluido' && s.status !== 'cancelado' && new Date(s.scheduled_at) >= now)
        .count();
      const assignedVehicles = await db.vehicles.where('assignee_id').equals(id).count();
      const assignedEquipments = await db.equipments.where('assignee_id').equals(id).count();
      await db.team.update(id, { active: false });
      const warnings: string[] = [];
      if (futureServices > 0) warnings.push(`${futureServices} agendamento(s) futuro(s)`);
      if (assignedVehicles > 0) warnings.push(`${assignedVehicles} veículo(s)`);
      if (assignedEquipments > 0) warnings.push(`${assignedEquipments} equipamento(s)`);
      await logActivity('Inativação de Equipe', 'equipe', id, `Inativou membro "${old?.name || `#${id}`}"${warnings.length > 0 ? ` (pendente de realocação: ${warnings.join(', ')})` : ''}`);
      triggerDbUpdate();
      if (warnings.length > 0) {
        toast.success(`Membro inativado! Atenção: existem ${warnings.join(', ')} vinculados a ele.`);
      } else {
        toast.success("Membro inativado!");
      }
    } catch (error) {
      console.error("Erro ao inativar membro:", error);
      toast.error("Erro ao inativar membro.");
      throw error;
    }
  };

  return { team, loading, addMember, updateMember, deleteMember, refresh: fetchTeam };
}
