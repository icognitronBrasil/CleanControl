const fs = require('fs');
let file = fs.readFileSync('src/pages/Orcamentos.tsx', 'utf8');

// 1. Remove the first (duplicate) button in desktop
const dupPattern = `                <Button 
                  size="sm" 
                  variant="primary" 
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-black italic uppercase text-[10px] px-3.5 h-8 rounded-lg shadow-lg shadow-emerald-700/20 active:scale-95 transition-all flex items-center gap-1"
                  title="Visualizar, Imprimir ou Enviar Recibo"
                  onClick={() => handleOpenReceipt(budget)}
                >
                  <FileText size={12} /> Recibo
                </Button>\r\n`;

file = file.replace(dupPattern, '');
file = file.replace(dupPattern.replace(/\r\n/g, '\n'), '');

// 2. Add to mobile view after Editar
const mobileMarker = `<Pencil size={11} /> Editar\r\n </Button>`;
const mobileMarkerLF = `<Pencil size={11} /> Editar\n </Button>`;

const mobileButton = `\r\n                <Button 
                  size="sm" 
                  variant="primary" 
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-black italic uppercase text-[10px] px-3.5 h-8 rounded-lg shadow-lg shadow-emerald-700/20 active:scale-95 transition-all flex items-center gap-1"
                  title="Visualizar, Imprimir ou Enviar Recibo"
                  onClick={() => handleOpenReceipt(budget)}
                >
                  <FileText size={12} /> Recibo
                </Button>`;

if (file.indexOf(mobileMarker) !== -1) {
  file = file.replace(mobileMarker, mobileMarker + mobileButton);
  console.log('Replaced with CRLF');
} else if (file.indexOf(mobileMarkerLF) !== -1) {
  file = file.replace(mobileMarkerLF, mobileMarkerLF + mobileButton.replace(/\r\n/g, '\n'));
  console.log('Replaced with LF');
} else {
  console.log('Marker not found');
}

fs.writeFileSync('src/pages/Orcamentos.tsx', file, 'utf8');
console.log('Saved');
