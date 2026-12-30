const fs = require('fs');
const path = require('path');

const hooksDir = path.join(__dirname, 'src', 'hooks');

const files = fs.readdirSync(hooksDir).filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));

files.forEach(file => {
  const filePath = path.join(hooksDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Clean duplicate imports
  content = content.replace(/^import toast from 'react-hot-toast';\n/gm, ''); // remove the one we added at the top if there's already one
  content = content.replace(/^import { toast } from 'react-hot-toast';\n/gm, ''); // remove destructured one if exists
  // Add a clean import at the very top
  content = "import toast from 'react-hot-toast';\n" + content;

  // Clean the messy toast blocks
  // Find pattern:
  // toast.error("...");
  // toast.error("...", error);
  // console.error("...", error);
  // And replace with just:
  // toast.error("...");
  // console.error("...", error);
  
  content = content.replace(/toast\.error\((['"`][^'"`]+['"`])\);\s*toast\.error\((['"`][^'"`]+['"`]),\s*([^)]+)\);\s*console\.error/g, "toast.error($1);\n      console.error");

  // Also clean if it's just:
  // toast.error('Ocorreu um erro inesperado.');
  // toast.error('Ocorreu um erro inesperado.');
  content = content.replace(/toast\.error\('Ocorreu um erro inesperado\.'\);\s*toast\.error\('Ocorreu um erro inesperado\.'\);\s*console\.error/g, "toast.error('Ocorreu um erro inesperado.');\n      console.error");

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Cleaned', file);
  }
});
