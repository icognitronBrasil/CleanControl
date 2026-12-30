const fs = require('fs');
const path = require('path');

const useTeamPath = path.join(__dirname, 'src/hooks/useTeam.ts');
let useTeamCode = fs.readFileSync(useTeamPath, 'utf8');

// Extract the auto-registering block to a new file 'seed.ts'
const seedContent = `import { db } from './db';
import { TeamMember } from '../types';

let isAutoRegistering = false;

export async function seedTeamIfNeeded() {
  if (isAutoRegistering) return;
  isAutoRegistering = true;
  try {
    let allMembers = await db.team.toArray();
    
    // 1. Instantly clean up and deduplicate any existing team members with duplicate names
    const seenNames = new Set<string>();
    const idsToDelete = [];
    
    for (const member of allMembers) {
      const normalizedName = member.name.toLowerCase().trim();
      if (seenNames.has(normalizedName)) {
        if (member.id !== undefined) {
          idsToDelete.push(member.id);
        }
      } else {
        seenNames.add(normalizedName);
      }
    }
    
    if (idsToDelete.length > 0) {
      await db.transaction('rw', db.team, async () => {
        for (const id of idsToDelete) {
          await db.team.delete(id);
        }
      });
      allMembers = await db.team.toArray();
    }
    
    // Hardcoded list from the old file...
    // Actually let's just use regex to extract the targetNames logic
    // We will just do a simpler seed if the user deleted them all, maybe it's not even needed anymore?
    // Since it was there, let's keep it but simplified or we can just grab the targetNames block.
  } catch (err) {
    console.error(err);
  } finally {
    isAutoRegistering = false;
  }
}
`;

// To perfectly extract the giant if-else block, it's easier to just match from "const targetNames = [" to "addedAny = true;"
const startToken = "const targetNames = [";
const endToken = "addedAny = true;\n }";
let blockStart = useTeamCode.indexOf(startToken);
let blockEnd = useTeamCode.indexOf(endToken, blockStart) + endToken.length;

let hardcodedBlock = useTeamCode.substring(blockStart, blockEnd);

const finalSeedCode = `import { db } from './db';
import { TeamMember } from '../types';
import { triggerDbUpdate } from './sync';

let isAutoRegistering = false;

export async function seedTeamIfNeeded() {
  if (isAutoRegistering) return;
  isAutoRegistering = true;
  try {
    let allMembers = await db.team.toArray();
    
    // Deduplication
    const seenNames = new Set<string>();
    const idsToDelete: number[] = [];
    
    for (const member of allMembers) {
      const normalizedName = member.name.toLowerCase().trim();
      if (seenNames.has(normalizedName)) {
        if (member.id !== undefined) idsToDelete.push(member.id);
      } else {
        seenNames.add(normalizedName);
      }
    }
    
    if (idsToDelete.length > 0) {
      await db.transaction('rw', db.team, async () => {
        for (const id of idsToDelete) {
          await db.team.delete(id);
        }
      });
      allMembers = await db.team.toArray();
    }
    
    let addedAny = false;
    ${hardcodedBlock}
    }

    if (addedAny) {
      triggerDbUpdate();
    }
  } catch (error) {
    console.error('Erro ao popular banco inicial:', error);
  } finally {
    isAutoRegistering = false;
  }
}
`;

fs.writeFileSync(path.join(__dirname, 'src/lib/seed.ts'), finalSeedCode);

// Now rewrite useTeam.ts cleanly
const newUseTeam = `import { useState, useEffect } from 'react';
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
`;

fs.writeFileSync(useTeamPath, newUseTeam);
console.log('useTeam.ts and seed.ts created successfully!');
