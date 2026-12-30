import { db } from './db';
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
    

    const targetNames = [
 'Rodrigo Antunes de Souza',
 'Gabriel Mendes Lima',
 'Rafael Ferreira Costa',
 'Marcelo Pereira Alves',
 'Luciana Dias Ramos',
 'Thiago Augusto Santos',
 'Camila Vieira Rocha',
 'Beatriz Nogueira Souza',
 'Eduardo Koji Tanaka'
 ];
 let addedAny = false;
 
 for (const name of targetNames) {
 const exists = allMembers.some(m => m.name.toLowerCase().trim() === name.toLowerCase().trim());
 if (!exists) {
 let newMember: Omit<TeamMember, 'id'> & { stats?: { completed: number; rating: number } };
 if (name === 'Rodrigo Antunes de Souza') {
 newMember = {
 name: 'Rodrigo Antunes de Souza',
 role: 'tecnico',
 phone: '(11) 98122-3456',
 email: 'rodrigo.souza@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 12,
 cpf: '234.567.891-23',
 rg: '45.678.901-2',
 vehicle: 'Fiorino',
 vehicle_color: 'Prata',
 vehicle_plate: 'ROD-4D21',
 last_service: new Date().toISOString(),
 stats: { completed: 18, rating: 4.9 }
 };
 } else if (name === 'Gabriel Mendes Lima') {
 newMember = {
 name: 'Gabriel Mendes Lima',
 role: 'tecnico',
 phone: '(11) 97455-1212',
 email: 'gabriel.lima@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 10,
 cpf: '345.678.901-34',
 rg: '56.789.012-3',
 vehicle: 'Kwid',
 vehicle_color: 'Branco',
 vehicle_plate: 'GAB-7B14',
 last_service: new Date().toISOString(),
 stats: { completed: 24, rating: 4.8 }
 };
 } else if (name === 'Rafael Ferreira Costa') {
 newMember = {
 name: 'Rafael Ferreira Costa',
 role: 'tecnico',
 phone: '(11) 96199-8800',
 email: 'rafael.costa@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 10,
 cpf: '456.789.012-45',
 rg: '67.890.123-4',
 vehicle: 'Doblo',
 vehicle_color: 'Cinza',
 vehicle_plate: 'RAF-8C92',
 last_service: new Date().toISOString(),
 stats: { completed: 31, rating: 4.7 }
 };
 } else if (name === 'Marcelo Pereira Alves') {
 newMember = {
 name: 'Marcelo Pereira Alves',
 role: 'tecnico',
 phone: '(11) 98511-2233',
 email: 'marcelo.alves@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 11,
 cpf: '567.890.123-56',
 rg: '78.901.234-5',
 vehicle: 'Montana',
 vehicle_color: 'Preta',
 vehicle_plate: 'MAR-9E54',
 last_service: new Date().toISOString(),
 stats: { completed: 15, rating: 4.9 }
 };
 } else if (name === 'Luciana Dias Ramos') {
 newMember = {
 name: 'Luciana Dias Ramos',
 role: 'vendedor',
 phone: '(11) 98344-7766',
 email: 'luciana.ramos@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 8,
 cpf: '678.901.234-78',
 rg: '89.012.345-6',
 vehicle: 'Fiat Mobi',
 vehicle_color: 'Verde',
 vehicle_plate: 'LUC-3F88',
 last_service: new Date().toISOString(),
 stats: { completed: 42, rating: 4.8 }
 };
 } else if (name === 'Thiago Augusto Santos') {
 newMember = {
 name: 'Thiago Augusto Santos',
 role: 'vendedor',
 phone: '(11) 97111-2244',
 email: 'thiago.santos@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 7,
 cpf: '789.012.345-89',
 rg: '90.123.456-7',
 vehicle: 'Chevrolet Onix',
 vehicle_color: 'Preto',
 vehicle_plate: 'THI-5G99',
 last_service: new Date().toISOString(),
 stats: { completed: 35, rating: 4.9 }
 };
 } else if (name === 'Camila Vieira Rocha') {
 newMember = {
 name: 'Camila Vieira Rocha',
 role: 'vendedor',
 phone: '(11) 96233-5566',
 email: 'camila.rocha@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
 active: true,
 commission_rate: 8,
 cpf: '890.123.456-90',
 rg: '01.234.567-8',
 vehicle: 'Hyundai HB20',
 vehicle_color: 'Branco',
 vehicle_plate: 'CAM-2H77',
 last_service: new Date().toISOString(),
 stats: { completed: 50, rating: 4.7 }
 };
 } else if (name === 'Beatriz Nogueira Souza') {
 newMember = {
 name: 'Beatriz Nogueira Souza',
 role: 'admin',
 phone: '(11) 99344-8899',
 email: 'beatriz.souza@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&h=100&fit=crop',
 active: true,
 cpf: '901.234.567-01',
 rg: '12.345.678-9',
 vehicle: 'Jeep Renegade',
 vehicle_color: 'Cinza Escuro',
 vehicle_plate: 'BEA-9J33',
 last_service: new Date().toISOString(),
 stats: { completed: 12, rating: 5.0 }
 };
 } else { // Eduardo Koji Tanaka
 newMember = {
 name: 'Eduardo Koji Tanaka',
 role: 'admin',
 phone: '(11) 98822-1133',
 email: 'eduardo.tanaka@cleancontrol.com',
 avatar: 'https://images.unsplash.com/photo-1500048993953-d23a436266cf?w=100&h=100&fit=crop',
 active: true,
 cpf: '012.345.678-12',
 rg: '23.456.789-0',
 vehicle: 'Honda Civic',
 vehicle_color: 'Azul',
 vehicle_plate: 'EDU-8K44',
 last_service: new Date().toISOString(),
 stats: { completed: 8, rating: 4.9 }
 };
 }
 await db.team.add(newMember as TeamMember);
 addedAny = true;
 }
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
