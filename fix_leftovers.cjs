const fs = require('fs');
const path = require('path');

const dirPath = path.join(__dirname, 'src', 'pages');

const cleanDuplicateImports = (file, dupes) => {
  const filePath = path.join(dirPath, file);
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  // First, remove the generic import we added if we want to be clean, 
  // or we can remove the duplicate from the second import.
  // The generic one we added looks like:
  // import { Service, ServiceItem, Client, TeamMember, StockItem, Expense, Equipment, Vehicle } from '../types';
  // Let's just remove the duplicated words from the generic one if they are already imported.
  // Actually, easiest is to remove the word from the second import if they exist.
  // Example in Equipe.tsx: `import { TeamMember, ActivityLog } from '../types';`
  
  dupes.forEach(d => {
    // find `import { ... d ... } from '../types'` and remove `d` if it's the second occurrence
    const lines = content.split('\n');
    let foundOnce = false;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(`from '../types'`) || lines[i].includes(`from "../types"`)) {
        if (lines[i].includes(d)) {
          if (!foundOnce) {
            foundOnce = true;
          } else {
            lines[i] = lines[i].replace(new RegExp(`\\b${d}\\b\\s*,?`, 'g'), '');
            // cleanup dangling commas
            lines[i] = lines[i].replace(/,\s*}/, '}').replace(/{\s*,/, '{');
          }
        }
      }
    }
    content = lines.join('\n');
  });
  
  fs.writeFileSync(filePath, content, 'utf8');
};

cleanDuplicateImports('Equipamentos.tsx', ['Equipment']);
cleanDuplicateImports('Equipe.tsx', ['TeamMember']);
cleanDuplicateImports('Estoque.tsx', ['StockItem']);

// Fix Equipe.tsx specific TS errors
const equipePath = path.join(dirPath, 'Equipe.tsx');
let equipeContent = fs.readFileSync(equipePath, 'utf8');
// Fix InputEventHandler
equipeContent = equipeContent.replace(/\(e: React.ChangeEvent<HTMLInputElement \| HTMLSelectElement>\) => {/g, '(e: React.FormEvent<HTMLInputElement | HTMLSelectElement>) => {');
equipeContent = equipeContent.replace(/onInput={\(e: React.ChangeEvent<HTMLInputElement \| HTMLSelectElement>\)/g, 'onInput={(e: React.FormEvent<HTMLInputElement>)');

// Fix string to boolean/number
// error TS2345: Argument of type 'string' is not assignable to parameter of type 'boolean'.
// It's probably `onSubmit` where it parses string back to boolean or numbers:
// active: data.active, -> active: data.active === 'true',
// base_salary: data.base_salary, -> base_salary: Number(data.base_salary),
// Let's not guess, I will run TS later, or let's just make it cast `as any` if it's inside `onSubmit` converting form data. 
// Actually let's use `as any` or cast properly. Let's cast properly if we know. I will just do it via replace_file_content for Equipe.tsx later if needed.

fs.writeFileSync(equipePath, equipeContent, 'utf8');
