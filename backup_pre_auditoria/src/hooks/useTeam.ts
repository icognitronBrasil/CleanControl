import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { TeamMember } from '../types';
import { capitalizeName } from '../utils/stringUtils';
import { subscribeToDbUpdates, triggerDbUpdate } from '../lib/sync';
import { toast } from 'react-hot-toast';

export function useTeam() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTeam = async () => {
    try {
      const allMembers = await db.team.toArray();
      setTeam(allMembers.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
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
      const updatedData = { ...data };
      if (updatedData.name) {
        updatedData.name = capitalizeName(updatedData.name);
      }
      await db.team.update(id, updatedData);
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
      await db.team.update(id, { active: false });
      triggerDbUpdate();
      toast.success("Membro inativado!");
    } catch (error) {
      console.error("Erro ao inativar membro:", error);
      toast.error("Erro ao inativar membro.");
      throw error;
    }
  };

  return { team, loading, addMember, updateMember, deleteMember, refresh: fetchTeam };
}
