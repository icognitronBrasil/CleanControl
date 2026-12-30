const fs = require('fs');
let content = fs.readFileSync('src/components/ServiceCard.tsx', 'utf8');
let original = content;

content = content.replace(/from-slate-50 to-slate-50\/50/g, 'from-slate-700/60 to-slate-800/60');
content = content.replace(/from-blue-50 to-slate-50/g, 'from-blue-900/40 to-slate-800/60');
content = content.replace(/bg-slate-50\/40/g, 'bg-slate-700/60');
content = content.replace(/bg-slate-50\/50/g, 'bg-slate-700/60');
content = content.replace(/bg-red-50\/40/g, 'bg-red-900/40');
content = content.replace(/bg-amber-50\/40/g, 'bg-amber-900/40');
content = content.replace(/bg-white\/60/g, 'bg-slate-700/80');

if (content !== original) {
  fs.writeFileSync('src/components/ServiceCard.tsx', content, 'utf8');
  console.log('Fixed ServiceCard.tsx');
}

