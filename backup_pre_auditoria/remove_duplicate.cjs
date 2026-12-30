const fs = require('fs');
const content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');
const lines = content.split('\n');
const newLines = [...lines.slice(0, 810), ...lines.slice(1047)];
fs.writeFileSync('src/pages/Dashboard.tsx', newLines.join('\n'));
console.log('Duplicated code removed from Dashboard.tsx');
