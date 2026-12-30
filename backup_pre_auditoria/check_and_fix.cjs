const fs = require('fs');

const file = 'src/pages/Relatorios.tsx';
let content = fs.readFileSync(file, 'utf8');

// Fix the missing closing backticks or parentheses caused by previous bad regex replace
// The previous replace was: -replace '\)\}', ''
// This removed ALL `)}` from the file.

// 1. Fix: <button onClick={() => setIsFinModalOpen(false
// It should be: <button onClick={() => setIsFinModalOpen(false)}
content = content.replace(/setIsFinModalOpen\(false(?!(\)\}|| \)))/g, 'setIsFinModalOpen(false)}');

// 2. Fix: onClose={() => setPdfConfigState(s => ({ ...s, isOpen: false })
// It should be: onClose={() => setPdfConfigState(s => ({ ...s, isOpen: false }))}
content = content.replace(/isOpen: false \)(?!})/g, 'isOpen: false }))}');

// 3. Fix backticks in string interpolations that end with a function call like `formatCurrency(t.totalVendas)` inside a template string
// Wait, actually, the problem in line 157 might be:
// const tableData = teamCommissions.map(t => [t.name, t.qtdServicos, formatCurrency(t.totalVendas), `${t.comissaoRate}%`, formatCurrency(t.totalComissao)]);
// But wait, there is no `)}` missing here. What if the issue is a missing backtick ON LINE 104?
fs.writeFileSync('check.cjs', 'done');

// Write out all lines with backticks to debug
const lines = content.split('\n');
let open = false;
for (let i = 0; i < lines.length; i++) {
  const c = (lines[i].match(/`/g) || []).length;
  if (c % 2 !== 0) {
    open = !open;
    console.log(`Line ${i+1}: ${c} backticks. Currently open: ${open}`);
  }
}

// Actually, I can just replace `)}` where it is obviously missing.
// We'll write the content to see if esbuild succeeds.
fs.writeFileSync(file, content);
