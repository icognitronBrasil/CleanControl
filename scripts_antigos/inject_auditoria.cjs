const fs = require('fs');
const file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Add import Auditoria
if (!content.includes("import Auditoria")) {
  content = content.replace(
    "import Configs from './pages/Configuracoes';",
    "import Configs from './pages/Configuracoes';\nimport Auditoria from './pages/Auditoria';"
  );
}

// 2. Add ShieldCheck to lucide-react imports
if (!content.includes("ShieldCheck")) {
  content = content.replace(
    "CheckCircle2, Star, AlertCircle } from 'lucide-react';",
    "CheckCircle2, Star, AlertCircle, ShieldCheck } from 'lucide-react';"
  );
}

// 3. Add to menuItems
const newMenuItem = `  { 
  name: 'Configurações', 
  path: '/configuracoes', 
  icon: Settings,
  colorClass: 'text-slate-400',
  activeGradient: 'bg-slate-500/10 border border-slate-500/20 shadow-sm',
  },
  { 
  name: 'Auditoria', 
  path: '/auditoria', 
  icon: ShieldCheck,
  colorClass: 'text-purple-400',
  activeGradient: 'bg-purple-500/10 border border-purple-500/20 shadow-sm',
  },`;

if (!content.includes("path: '/auditoria'")) {
  content = content.replace(
    `  { 
  name: 'Configurações', 
  path: '/configuracoes', 
  icon: Settings,
  colorClass: 'text-slate-400',
  activeGradient: 'bg-slate-500/10 border border-slate-500/20 shadow-sm',
  },`,
    newMenuItem
  );
}

// 4. Add Route
if (!content.includes('<Route path="/auditoria"')) {
  content = content.replace(
    '<Route path="/configuracoes" element={<Configs />} />',
    '<Route path="/configuracoes" element={<Configs />} />\n  <Route path="/auditoria" element={<Auditoria />} />'
  );
}

fs.writeFileSync(file, content);
console.log('App.tsx updated for Auditoria.');
