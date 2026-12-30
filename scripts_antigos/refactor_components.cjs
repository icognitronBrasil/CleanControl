const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  'src/components/NovoOrcamento.tsx',
  'src/components/ServiceCard.tsx'
];

const replacements = [
  // Make texts brighter for dark mode
  ['text-slate-400', 'text-slate-300'],
  ['text-slate-500', 'text-slate-300'],
  
  // Increase very small texts slightly for better legibility
  ['text-[9px]', 'text-[10px]'],
  ['text-[10px]', 'text-xs'],
  
  // Brighten dark transparent borders/backgrounds to define shapes better
  ['bg-white/5 backdrop-blur-md', 'bg-white/10 backdrop-blur-md'],
  ['border-white/5', 'border-white/10']
];

filesToUpdate.forEach(relativePath => {
  const file = path.join(__dirname, relativePath);
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    
    replacements.forEach(([from, to]) => {
      content = content.split(from).join(to);
    });
    
    fs.writeFileSync(file, content);
    console.log(`${relativePath} atualizado para melhor legibilidade.`);
  } else {
    console.log(`Arquivo não encontrado: ${relativePath}`);
  }
});
