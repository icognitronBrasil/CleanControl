const fs = require('fs');
const file = 'src/pages/Agenda.tsx';
let content = fs.readFileSync(file, 'utf8');

const target = `  return {
 clientReports,
 grandTotal,
}`;
const replacement = `  return {
 clientReports,
 grandTotal,
 serviceCount: monthOpenServices.length,
 clientCount: clientReports.length
}`;

// Alternative regex replacement just in case
content = content.replace(/return\s*\{\s*clientReports,\s*grandTotal,?\s*\}/g, replacement);

fs.writeFileSync(file, content);
console.log('Agenda fixed');
