const fs = require('fs');

function refactorApp() {
  const content = fs.readFileSync('src/App.tsx', 'utf8');
  
  if (!content.includes('import { ClientHistoryModal }')) {
    let newContent = content.replace(
      "import Auditoria from './pages/Auditoria';",
      "import Auditoria from './pages/Auditoria';\nimport { ClientHistoryModal } from './components/ClientHistoryModal';"
    );
    
    // Find modal start and end
    const startStr = "{/* Histórico de Clientes Modal */}\n  <Modal\n  isOpen={selectedClientForHistory !== null}";
    const startIndex = newContent.indexOf("{/* Histórico de Clientes Modal */}");
    if (startIndex !== -1) {
      let brackets = 0;
      let modalEndIndex = -1;
      let inModal = false;
      
      const lines = newContent.substring(startIndex).split('\n');
      let currentIdx = startIndex;
      
      const replacementStr = `  <ClientHistoryModal 
    isOpen={selectedClientForHistory !== null}
    onClose={() => setSelectedClientForHistory(null)}
    client={selectedClientForHistory}
    services={services}
    onViewCancelledService={(service) => setViewingCancelledService(service)}
    onNavigateToAgenda={(id) => {
      setSelectedClientForHistory(null);
      window.location.href = \`/#/agenda?service=\${id}\`; // Ou use navigate se preferir, mas App.tsx tem window context diferente. Como é App.tsx que tem rotas, a melhor forma é ter as tabs do modal dentro.
    }}
  />`;
  
      // Let's use a simpler regex replacement for the whole block from `{/* Histórico de Clientes Modal */}` to `  </Modal>` that precedes `<Modal\n  isOpen={!!viewingCancelledService}`
      
      const parts = newContent.split('{/* Histórico de Clientes Modal */}');
      const part1 = parts[0];
      const part2AndRest = parts[1];
      const nextModalParts = part2AndRest.split('<Modal\n  isOpen={!!viewingCancelledService}');
      
      if (nextModalParts.length > 1) {
        // we want to find the </Modal> just before nextModalParts
        const beforeNextModal = nextModalParts[0];
        const lastModalCloseIdx = beforeNextModal.lastIndexOf('</Modal>');
        
        const newPart2 = replacementStr + '\n\n  <Modal\n  isOpen={!!viewingCancelledService}' + nextModalParts.slice(1).join('<Modal\n  isOpen={!!viewingCancelledService}');
        
        fs.writeFileSync('src/App.tsx', part1 + '{/* Histórico de Clientes Modal */}\n' + newPart2);
        console.log('App.tsx refactored!');
      } else {
        console.log('Could not find next modal');
      }
    }
  } else {
    console.log('App.tsx already refactored');
  }
}

function refactorClientes() {
  const content = fs.readFileSync('src/pages/Clientes.tsx', 'utf8');
  
  if (!content.includes('import { ClientHistoryModal }')) {
    let newContent = content.replace(
      "import { Archive, Edit, Trash2, HelpCircle, FileText, Settings, X, Search, MoreVertical, ShieldCheck, Mail, MapPin, User, Users, ChevronDown, ChevronUp, LayoutGrid, ListFilter, AlertCircle, Phone, CheckCircle2, XCircle, Clock, Plus, Filter, LayoutDashboard, Calendar as CalendarIcon, Sparkles, UserPlus, History } from 'lucide-react';",
      "import { Archive, Edit, Trash2, HelpCircle, FileText, Settings, X, Search, MoreVertical, ShieldCheck, Mail, MapPin, User, Users, ChevronDown, ChevronUp, LayoutGrid, ListFilter, AlertCircle, Phone, CheckCircle2, XCircle, Clock, Plus, Filter, LayoutDashboard, Calendar as CalendarIcon, Sparkles, UserPlus, History } from 'lucide-react';\nimport { ClientHistoryModal } from '../components/ClientHistoryModal';"
    );
    
    const parts = newContent.split('<Modal \n  isOpen={!!historyClient}');
    if (parts.length > 1) {
      const part1 = parts[0];
      const part2AndRest = parts[1];
      const nextModalParts = part2AndRest.split('<Modal\n  isOpen={clientToDelete !== null}');
      
      if (nextModalParts.length > 1) {
        const replacementStr = `  <ClientHistoryModal 
    isOpen={!!historyClient}
    onClose={() => setHistoryClient(null)}
    client={historyClient}
    services={services}
    onViewCancelledService={(service) => setViewingCancelledService(service)}
    onNavigateToAgenda={(id) => {
      setHistoryClient(null);
      navigate(\`/agenda?service=\${id}\`);
    }}
  />\n\n  `;
        const newPart2 = replacementStr + '<Modal\n  isOpen={clientToDelete !== null}' + nextModalParts.slice(1).join('<Modal\n  isOpen={clientToDelete !== null}');
        
        fs.writeFileSync('src/pages/Clientes.tsx', part1 + newPart2);
        console.log('Clientes.tsx refactored!');
      } else {
        console.log('Could not find next modal in Clientes');
      }
    }
  } else {
    console.log('Clientes.tsx already refactored');
  }
}

refactorApp();
refactorClientes();
