const fs = require('fs');

function replaceModalBlock(file) {
  let content = fs.readFileSync(file, 'utf8');
  if (content.includes('import { ClientHistoryModal }')) {
    console.log(file + ' already refactored');
    return;
  }
  
  content = content.replace(
    "import { Archive, Edit, Trash2, HelpCircle, FileText, Settings, X, Search, MoreVertical, ShieldCheck, Mail, MapPin, User, Users, ChevronDown, ChevronUp, LayoutGrid, ListFilter, AlertCircle, Phone, CheckCircle2, XCircle, Clock, Plus, Filter, LayoutDashboard, Calendar as CalendarIcon, Sparkles, UserPlus, History } from 'lucide-react';",
    "import { Archive, Edit, Trash2, HelpCircle, FileText, Settings, X, Search, MoreVertical, ShieldCheck, Mail, MapPin, User, Users, ChevronDown, ChevronUp, LayoutGrid, ListFilter, AlertCircle, Phone, CheckCircle2, XCircle, Clock, Plus, Filter, LayoutDashboard, Calendar as CalendarIcon, Sparkles, UserPlus, History } from 'lucide-react';\nimport { ClientHistoryModal } from '../components/ClientHistoryModal';"
  );

  const lines = content.split('\n');
  let startIdx = -1;
  let endIdx = -1;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('<Modal') && lines[i+1] && lines[i+1].includes('isOpen={!!historyClient}')) {
      startIdx = i;
      let modalLevel = 0;
      let foundModal = false;
      for (let j = i; j < lines.length; j++) {
        if (lines[j].includes('<Modal')) {
          modalLevel++;
          foundModal = true;
        }
        if (lines[j].includes('</Modal>')) {
          modalLevel--;
          if (foundModal && modalLevel === 0) {
            endIdx = j;
            break;
          }
        }
      }
      break;
    }
  }

  if (startIdx !== -1 && endIdx !== -1) {
    const before = lines.slice(0, startIdx).join('\n');
    const after = lines.slice(endIdx + 1).join('\n');
    const replacement = `  <ClientHistoryModal 
    isOpen={!!historyClient}
    onClose={() => setHistoryClient(null)}
    client={historyClient}
    services={services}
    onViewCancelledService={(service) => setViewingCancelledService(service)}
    onNavigateToAgenda={(id) => {
      setHistoryClient(null);
      navigate(\`/agenda?service=\${id}\`);
    }}
  />`;
    const newContent = before + '\n' + replacement + '\n' + after;
    fs.writeFileSync(file, newContent);
    console.log(file + ' refactored successfully.');
  } else {
    console.log('Could not find modal block in ' + file);
  }
}

replaceModalBlock('src/pages/Clientes.tsx');
