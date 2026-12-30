const fs = require('fs');
const file = 'src/pages/Relatorios.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/formatCurrency\(s\.total_price`/g, 'formatCurrency(s.total_price)}`');
content = content.replace(/formatCurrency\(total`\]\);/g, 'formatCurrency(total)}`]);');
content = content.replace(/replace\(\/ \/g, '_'\.pdf`;/g, "replace(/ /g, '_')}.pdf`;");
content = content.replace(/format\(new Date\(\), "dd\/MM\/yyyy"`/g, 'format(new Date(), "dd/MM/yyyy")}`');
content = content.replace(/formatCurrency\(total\)`/g, 'formatCurrency(total)}`');

fs.writeFileSync(file, content);
