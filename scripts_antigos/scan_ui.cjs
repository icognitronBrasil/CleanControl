const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else if (file.endsWith('.tsx') || file.endsWith('.jsx')) { 
            results.push(file);
        }
    });
    return results;
}

const files = walk('./src');
let issues = [];

files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, i) => {
        // Find bg-white without dark:bg-...
        if (line.includes('bg-white') && !line.includes('dark:bg-') && !line.includes('bg-transparent')) {
            // Check if it's a major container or modal
            if (line.includes('p-') || line.includes('shadow')) {
                issues.push(`[${file}:${i+1}] Possível fundo branco fixo sem dark mode: ${line.trim()}`);
            }
        }
        // Find text-gray-800 or 900 without dark:text-...
        if ((line.includes('text-gray-800') || line.includes('text-gray-900') || line.includes('text-slate-800')) && !line.includes('dark:text-')) {
            issues.push(`[${file}:${i+1}] Texto escuro fixo sem cor para dark mode: ${line.trim()}`);
        }
        // Find small texts that might be unreadable
        if (line.includes('text-xs') && (line.includes('text-gray-400') || line.includes('text-slate-400'))) {
            issues.push(`[${file}:${i+1}] Texto muito pequeno e claro (baixo contraste): ${line.trim()}`);
        }
    });
});

fs.writeFileSync('ui_audit_report.txt', issues.join('\n'));
console.log(`Encontrados ${issues.length} possíveis problemas de contraste. Verifique ui_audit_report.txt`);
