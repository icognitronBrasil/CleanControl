const fs = require('fs');
const path = require('path');

const dirPath = path.join(__dirname, 'src', 'pages');

const revertForm = (file, type) => {
  const filePath = path.join(dirPath, file);
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace(new RegExp(`useForm<${type}>\\(\\)`), 'useForm<any>()');
  fs.writeFileSync(filePath, content, 'utf8');
};

revertForm('Equipe.tsx', 'TeamMember');
revertForm('Estoque.tsx', 'StockItem');
revertForm('Equipamentos.tsx', 'Equipment');
