const fs = require('fs');
const path = require('path');

const dirPath = path.join(__dirname, 'src', 'pages');

const filesToProcess = [
  'Dashboard.tsx',
  'Orcamentos.tsx',
  'Relatorios.tsx',
  'Estoque.tsx',
  'Equipe.tsx',
  'Financeiro.tsx',
  'Equipamentos.tsx',
  'Tapetes.tsx',
];

filesToProcess.forEach(file => {
  const filePath = path.join(dirPath, file);
  if (!fs.existsSync(filePath)) return;

  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Add types import if not present
  if (!content.includes('import { Service, ServiceItem') && !content.includes('import { type Service')) {
    content = content.replace(
      /import React(.*) from 'react';/, 
      `import React$1 from 'react';\nimport { Service, ServiceItem, Client, TeamMember, StockItem, Expense, Equipment, Vehicle } from '../types';`
    );
  }

  // Common generic state replacements
  content = content.replace(/useState<any\s*\|\s*null>/g, 'useState<Service | null>');
  // Sometimes it's budgetToEdit, serviceToEdit, etc. This maps generically well enough, 
  // but let's be careful. Let's do string matching:
  content = content.replace(/const \[serviceToEdit,\s*setServiceToEdit\] = useState<any>/g, 'const [serviceToEdit, setServiceToEdit] = useState<Service | null>');
  content = content.replace(/const \[budgetToEdit,\s*setBudgetToEdit\] = useState<any>/g, 'const [budgetToEdit, setBudgetToEdit] = useState<Service | null>');
  content = content.replace(/const \[budgetToDelete,\s*setBudgetToDelete\] = useState<any>/g, 'const [budgetToDelete, setBudgetToDelete] = useState<Service | null>');
  content = content.replace(/const \[selectedOrcamento,\s*setSelectedOrcamento\] = useState<any>/g, 'const [selectedOrcamento, setSelectedOrcamento] = useState<Service | null>');
  content = content.replace(/const \[initialClientForNewOrcamento,\s*setInitialClientForNewOrcamento\] = useState<any>/g, 'const [initialClientForNewOrcamento, setInitialClientForNewOrcamento] = useState<Client | null>');
  content = content.replace(/const \[expenseToEdit,\s*setExpenseToEdit\] = React\.useState<any>/g, 'const [expenseToEdit, setExpenseToEdit] = React.useState<Expense | null>');
  
  // Forms
  content = content.replace(/useForm<any>\(\)/g, 'useForm<any>()'); // wait, react-hook-form typing requires exact schema. Leaving it to manual if needed or replacing with appropriate type:
  if(file === 'Equipe.tsx') content = content.replace(/useForm<any>\(\)/g, 'useForm<TeamMember>()');
  if(file === 'Estoque.tsx') content = content.replace(/useForm<any>\(\)/g, 'useForm<StockItem>()');
  if(file === 'Equipamentos.tsx') content = content.replace(/useForm<any>\(\)/g, 'useForm<Equipment>()');
  
  // Arrow functions mapping arrays
  content = content.replace(/\(item: any\)/g, '(item: ServiceItem)');
  content = content.replace(/\(i: any\)/g, '(i: ServiceItem)');
  content = content.replace(/\(service: any\)/g, '(service: Service)');
  content = content.replace(/\(s: any\)/g, '(s: Service)');
  content = content.replace(/\(f: any\)/g, '(f: {name: string; value: number})');
  content = content.replace(/\(e: any\)/g, '(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>)');
  
  // Specific assertions
  content = content.replace(/as any/g, 'as any'); // We will leave 'as any' where it's cast directly (like tab.id as any) to avoid breaking ENUMS blindly. Let's fix specific casts:
  content = content.replace(/target\.value as any/g, 'target.value as any'); // Let TS infer or use specific string.
  
  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Types replaced in ${file}`);
  }
});
