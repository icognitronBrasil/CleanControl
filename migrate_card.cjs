const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, 'src');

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
  
  // Replace the massive class chains with card-base
  content = content.replace(/bg-white dark:bg-slate-800\/80 backdrop-blur-md rounded-2xl border border-[a-zA-Z0-9/-]+/g, 'card-base');
  content = content.replace(/bg-white dark:bg-slate-800\/80 backdrop-blur-md p-[0-9.]+ rounded-2xl border border-[a-zA-Z0-9/-]+/g, 'card-base p-4');
  content = content.replace(/bg-white dark:bg-slate-800\/80 backdrop-blur-md p-[0-9.]+ rounded-\[2rem\] border border-[a-zA-Z0-9/-]+/g, 'card-base rounded-[2rem] p-4');
  
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    modifiedCount++;
  }
});

console.log(`Card Migration Complete. Modified ${modifiedCount} files.`);
