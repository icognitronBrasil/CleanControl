const fs = require('fs');
const file = 'src/pages/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Add imports
content = content.replace(
  "import WhatsAppModal from '../components/WhatsAppModal';",
  "import WhatsAppModal from '../components/WhatsAppModal';\nimport { OpenServicesModal } from '../components/dashboard/OpenServicesModal';\nimport { MonthlyServicesModal } from '../components/dashboard/MonthlyServicesModal';"
);

// 2. Remove states
content = content.replace(/  const \[openServicesSearchQuery, setOpenServicesSearchQuery\] = useState\(""\);\n/, '');
content = content.replace(/  const \[monthlyServicesSearchQuery, setMonthlyServicesSearchQuery\] = useState\(""\);\n/, '');

// 3. Remove block 1
const block1Start = content.indexOf(' const filteredOpenServices = useMemo(() => {');
const block1EndStr = ' }, [filteredOpenServices]);\n';
const block1End = content.indexOf(block1EndStr, block1Start) + block1EndStr.length;
if(block1Start !== -1 && block1End !== -1) {
  content = content.substring(0, block1Start) + content.substring(block1End);
} else {
  console.log("Could not find block 1");
}

// 4. Remove block 2
const block2Start = content.indexOf(' const filteredMonthlyServices = useMemo(() => {');
const block2EndStr = ' }, [filteredMonthlyServices]);\n';
const block2End = content.indexOf(block2EndStr, block2Start) + block2EndStr.length;
if(block2Start !== -1 && block2End !== -1) {
  content = content.substring(0, block2Start) + content.substring(block2End);
} else {
  console.log("Could not find block 2");
}

// 5. Replace OpenServicesModal JSX
const modal1Start = content.indexOf('{/* Modal de Serviços Agendados e Não Finalizados */}');
const modal1EndStr = '  </Modal>\n\n  <Modal\n  isOpen={showMonthlyServicesModal}';
const modal1End = content.indexOf(modal1EndStr, modal1Start);
if (modal1Start !== -1 && modal1End !== -1) {
  const replacement1 = `
  <OpenServicesModal
    isOpen={showOpenServicesModal}
    onClose={() => setShowOpenServicesModal(false)}
    sortedOpenServices={sortedOpenServices}
    clientMap={clientMap}
    teamMap={teamMap}
    onNavigateToAgenda={(serviceId, date) => {
      setAgendaView('day');
      setAgendaDate(date);
      navigate(\`/agenda?service=\${serviceId}\`);
    }}
  />\n\n`;
  content = content.substring(0, modal1Start) + replacement1 + content.substring(modal1End);
} else {
  console.log("Could not find OpenServicesModal JSX");
}

// 6. Replace MonthlyServicesModal JSX
const modal2Start = content.indexOf('<Modal\n  isOpen={showMonthlyServicesModal}');
const modal2EndRegex = /Fechar Visualização\s*<\/Button>\s*<\/div>\s*<\/div>\s*<\/Modal>/;
const modal2EndMatches = content.match(modal2EndRegex);
if (modal2Start !== -1 && modal2EndMatches) {
  const modal2EndIdx = modal2EndMatches.index + modal2EndMatches[0].length;
  const replacement2 = `
  <MonthlyServicesModal
    isOpen={showMonthlyServicesModal}
    onClose={() => setShowMonthlyServicesModal(false)}
    monthlyServices={monthlyServices}
    clientMap={clientMap}
    onNavigateToAgenda={(serviceId, date) => {
      setAgendaView('day');
      setAgendaDate(date);
      navigate(\`/agenda?service=\${serviceId}\`);
    }}
  />\n`;
  content = content.substring(0, modal2Start) + replacement2 + content.substring(modal2EndIdx);
} else {
  console.log("Could not find MonthlyServicesModal JSX");
}

fs.writeFileSync(file, content);
console.log('Dashboard refactored successfully.');
