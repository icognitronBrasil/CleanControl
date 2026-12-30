const fs = require('fs');
const file = 'src/pages/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Remove states
content = content.replace(/\s*const \[openServicesSearchQuery, setOpenServicesSearchQuery\] = useState\(""\);/g, '');
content = content.replace(/\s*const \[monthlyServicesSearchQuery, setMonthlyServicesSearchQuery\] = useState\(""\);/g, '');

// 2. Remove block 1 (filteredOpenServices to totalPages)
content = content.replace(/\s*const filteredOpenServices[\s\S]*?}, \[filteredOpenServices\]\);/g, '');

// 3. Remove block 2 (filteredMonthlyServices to totalMonthlyPages)
content = content.replace(/\s*const filteredMonthlyServices[\s\S]*?}, \[filteredMonthlyServices\]\);/g, '');

// 4. Replace OpenServicesModal JSX
const modal1Start = content.indexOf('{/* Modal de Serviços Agendados e Não Finalizados */}');
const modal1EndStr = '  </Modal>';
const nextModalIdx = content.indexOf('<Modal', modal1Start + 10);
// Find the `</Modal>` just before the next Modal
if (modal1Start !== -1 && nextModalIdx !== -1) {
  const modal1End = content.lastIndexOf(modal1EndStr, nextModalIdx);
  if (modal1End !== -1) {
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
  />`;
    content = content.substring(0, modal1Start) + replacement1 + content.substring(modal1End + modal1EndStr.length);
  }
}

// 5. Replace MonthlyServicesModal JSX
// It starts with `<Modal\n  isOpen={showMonthlyServicesModal}`
const m2Regex = /<Modal\s*isOpen=\{showMonthlyServicesModal\}[\s\S]*?Fechar Visualização\s*<\/Button>\s*<\/div>\s*<\/div>\s*<\/Modal>/;
if (m2Regex.test(content)) {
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
  />`;
  content = content.replace(m2Regex, replacement2);
}

fs.writeFileSync(file, content);
console.log('Dashboard refactored successfully with final script.');
