const fs = require('fs');
let file = 'src/types/index.ts';
let content = fs.readFileSync(file, 'utf8');

// Fix TeamMember address
content = content.replace(/  stats\?: \{ completed: number; rating: number \};\r?\n  address\?: string;\r?\n  neighborhood\?: string;/g, '  stats?: { completed: number; rating: number };\n  address?: string;\n  address_number?: string;\n  address_complement?: string;\n  neighborhood?: string;');

// Fix Lead address duplication
content = content.replace(/  address_number\?: string;\r?\n  address_complement\?: string;\r?\n  address_number\?: string;\r?\n  address_complement\?: string;/g, '  address_number?: string;\n  address_complement?: string;');

fs.writeFileSync(file, content, 'utf8');
console.log('Fixed Types.');

