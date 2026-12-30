const fs = require('fs');
const file = 'src/pages/Relatorios.tsx';
let content = fs.readFileSync(file, 'utf8');

// Fix missing )}` after dd/MM/yyyy'
content = content.replace(/format\(new Date\(\), 'dd\/MM\/yyyy'`/g, "format(new Date(), 'dd/MM/yyyy')}`");

// Fix missing )}` after s.price_per_unit
content = content.replace(/formatCurrency\(s\.price_per_unit`/g, 'formatCurrency(s.price_per_unit)}`');

fs.writeFileSync(file, content);
