const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src/components/ClientHistoryModal.tsx');
let content = fs.readFileSync(file, 'utf8');

const replacements = [
  ['bg-slate-50', 'bg-white/5 backdrop-blur-md'],
  ['bg-white rounded', 'bg-white/5 backdrop-blur-md rounded'],
  ['bg-white/5 backdrop-blur-md rounded-xl p-1', 'bg-slate-900/40 backdrop-blur-md rounded-xl p-1'],
  ['border-slate-100', 'border-white/10'],
  ['text-slate-800', 'text-slate-200'],
  ['text-slate-700', 'text-slate-300'],
  ['text-slate-600', 'text-slate-400'],
  ['hover:bg-slate-100 hover:text-slate-800', 'hover:bg-white/10 hover:text-white'],
  ['bg-slate-50/50', 'bg-white/5'],
  ['bg-slate-200', 'bg-white/10'],
  ['text-slate-500 hover:', 'text-slate-400 hover:'],
  ['text-slate-500 font-', 'text-slate-400 font-'],
  ['text-slate-500 ', 'text-slate-400 '],
  ['text-blue-900 ', 'text-blue-400 '],
  ['text-blue-900"', 'text-blue-400"'],
  ['hover:border-blue-900/10', 'hover:border-blue-400/30'],
  ['bg-blue-100 text-blue-900', 'bg-blue-900/40 text-blue-300 border border-blue-500/30'],
  ['bg-amber-100 text-amber-900', 'bg-amber-900/40 text-amber-300 border border-amber-500/30'],
  ['bg-emerald-500/10 text-emerald-800', 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'],
  ['bg-red-100 text-red-900', 'bg-red-900/40 text-red-300 border border-red-500/30']
];

replacements.forEach(([from, to]) => {
  content = content.split(from).join(to);
});

fs.writeFileSync(file, content);
console.log('ClientHistoryModal.tsx refatorado para Premium Dark Mode');
