const fs = require('fs');
let file = 'src/types/index.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(' address?: string;', ' address?: string;\n address_number?: string;\n address_complement?: string;');

fs.writeFileSync(file, content, 'utf8');
console.log('Fixed TeamMember Types.');

