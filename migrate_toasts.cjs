const fs = require('fs');
const path = require('path');

const hooksDir = path.join(__dirname, 'src', 'hooks');

const files = fs.readdirSync(hooksDir).filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));

files.forEach(file => {
  const filePath = path.join(hooksDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Add toast import if missing and if we are going to add toast
  if (content.includes('console.error(') && !content.includes("import toast from 'react-hot-toast';")) {
    content = "import toast from 'react-hot-toast';\n" + content;
  }

  // Replace console.error with a block that toasts and logs
  // Simple regex to match console.error("Message", err) and replace with toast.error("Message"); console.error("Message", err);
  content = content.replace(/console\.error\(\s*(['"`][^'"`]+['"`])\s*,\s*([^)]+)\s*\);?/g, "toast.error($1);\n      console.error($1, $2);");
  content = content.replace(/console\.error\(\s*([^)]+)\s*\);?/g, (match, p1) => {
    // If it's just console.error(err) we don't have a specific string, so:
    if (!p1.includes("'") && !p1.includes('"') && !p1.includes('`')) {
      return `toast.error('Ocorreu um erro inesperado.');\n      console.error(${p1});`;
    }
    // If it's a string only: console.error('Erro')
    return `toast.error(${p1});\n      console.error(${p1});`;
  });

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated', file);
  }
});
