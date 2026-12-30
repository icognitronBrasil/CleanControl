import { db } from './db';
import { triggerDbUpdate } from './sync';

let migrationsExecuted = false;

export const runDatabaseMigrations = async () => {
  if (migrationsExecuted) return;
  migrationsExecuted = true;

  // Database Migration: Split old addresses into new fields
  if (!localStorage.getItem('address_migrated_v1')) {
    try {
      let migratedAny = false;
      const clients = await db.clients.toArray();
      for (const client of clients) {
        if (client.address && !client.address_number) {
          const match = client.address.match(/^(.*?),\s*(\d+[A-Za-z]?)(?:\s*(?:-|–|,)\s*(.*))?$/);
          if (match) {
            await db.clients.update(client.id!, {
              address: match[1].trim(),
              address_number: match[2].trim(),
              address_complement: match[3] ? match[3].trim() : ''
            });
            migratedAny = true;
          }
        }
      }
      
      const team = await db.team.toArray();
      for (const member of team) {
        if (member.address && !member.address_number) {
          const match = member.address.match(/^(.*?),\s*(\d+[A-Za-z]?)(?:\s*(?:-|–|,)\s*(.*))?$/);
          if (match) {
            await db.team.update(member.id!, {
              address: match[1].trim(),
              address_number: match[2].trim(),
              address_complement: match[3] ? match[3].trim() : ''
            });
            migratedAny = true;
          }
        }
      }

      const leads = await db.leads.toArray();
      for (const lead of leads) {
        if (lead.address && !lead.address_number) {
          const match = lead.address.match(/^(.*?),\s*(\d+[A-Za-z]?)(?:\s*(?:-|–|,)\s*(.*))?$/);
          if (match) {
            await db.leads.update(lead.id!, {
              address: match[1].trim(),
              address_number: match[2].trim(),
              address_complement: match[3] ? match[3].trim() : ''
            });
            migratedAny = true;
          }
        }
      }

      localStorage.setItem('address_migrated_v1', 'true');
      if (migratedAny) {
        triggerDbUpdate();
      }
      console.log('Address migration completed.');
    } catch (e) {
      console.error('Migration failed:', e);
    }
  }
};
