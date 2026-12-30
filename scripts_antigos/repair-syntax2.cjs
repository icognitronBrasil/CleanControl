const fs = require('fs');
const path = 'c:\\Users\\55519\\Desktop\\CLEANCONTROL\\cleancontrol-fase-2\\src\\pages\\Agenda.tsx';
let content = fs.readFileSync(path, 'utf8');
const lines = content.split('\n');

const toReplace = `  "text-[10px] px-2 py-1.5 rounded-lg border border-slate-200 bg-white shadow-[0_2px_4px_rgba(0,0,0,0.02)] font-black truncate transition-transform hover:scale-[1.02]",
  (service.status === 'concluido' && isRework) ? "text-amber-600 animate-pulse" :
  service.status === 'concluido' ? "text-emerald-600" : 
  (service.status === 'retrabalho' || (service.status === 'agendado' && isRework)) ? "text-red-600 animate-pulse" :
  "text-blue-600"
  )}
  >`;

// Replace lines 891 to 897
const newLines = [...lines.slice(0, 891), ...toReplace.split('\n'), ...lines.slice(898)];
fs.writeFileSync(path, newLines.join('\n'));
console.log('Fixed Agenda.tsx missing syntax 2');
