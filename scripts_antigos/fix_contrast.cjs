const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = [...walk('src/pages'), ...walk('src/components'), 'src/App.tsx'];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // General contrast fixes for cards
  content = content.replace(/bg-slate-900\/40/g, 'bg-slate-800/80');
  content = content.replace(/bg-slate-900\/50/g, 'bg-slate-800/80');
  content = content.replace(/bg-slate-900\/60/g, 'bg-slate-800/80');
  
  // Borders
  content = content.replace(/border-white\/10/g, 'border-white/20');
  content = content.replace(/border-white\/5(?!0)/g, 'border-white/20');
  
  // Text contrast
  content = content.replace(/text-slate-500/g, 'text-slate-400');
  content = content.replace(/text-slate-400/g, 'text-slate-300');
  
  // ClientHistoryModal and others using bg-white/5 for inner panels
  content = content.replace(/bg-white\/5(?!0)/g, 'bg-slate-700/60');
  
  // Fix specifically the badges in History Modal
  if (file.includes('ClientHistoryModal')) {
    content = content.replace(/bg-emerald-600/g, 'bg-emerald-500 text-emerald-950 font-black');
    content = content.replace(/bg-blue-900/g, 'bg-blue-500 text-blue-950 font-black');
    content = content.replace(/bg-red-600/g, 'bg-red-500 text-red-950 font-black');
    content = content.replace(/bg-orange-500/g, 'bg-orange-400 text-orange-950 font-black');
    content = content.replace(/bg-amber-500/g, 'bg-amber-400 text-amber-950 font-black');
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated ' + file);
  }
});

