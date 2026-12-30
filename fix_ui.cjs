const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, 'src');

const replacements = [
  { regex: /text-\[9px\]/g, replacement: 'text-[10px]' }, // 9px to 10px to be more legible
  { regex: /text-slate-400/g, replacement: 'text-slate-500 dark:text-slate-400' },
  { regex: /bg-white\/5/g, replacement: 'bg-slate-100 dark:bg-white/5' },
  { regex: /text-slate-300/g, replacement: 'text-slate-700 dark:text-slate-300' },
  { regex: /bg-slate-800\/20/g, replacement: 'bg-slate-200 dark:bg-slate-800/20' },
  { regex: /border-white\/10/g, replacement: 'border-slate-300 dark:border-white/10' },
  { regex: /bg-slate-900\/50/g, replacement: 'bg-white dark:bg-slate-900/50' },
  { regex: /text-slate-200/g, replacement: 'text-slate-800 dark:text-slate-200' },
  { regex: /bg-slate-800\/80/g, replacement: 'bg-white dark:bg-slate-800/80' },
];

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk(targetDir);
let modifiedCount = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  replacements.forEach(r => {
    content = content.replace(r.regex, r.replacement);
  });
  
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    modifiedCount++;
  }
});

console.log(`UI Fix Complete. Modified ${modifiedCount} files.`);
