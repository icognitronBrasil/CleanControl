const fs = require('fs');
const file = 'src/pages/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

const lines = content.split(/\r?\n/);

const startIdx = lines.findIndex(l => l.includes('{/* Modal de Serviços Agendados e Não Finalizados */}'));
const endIdx = lines.findIndex((l, i) => i > startIdx && l.includes('</Modal>') && lines[i-1].includes('</div>') && lines[i-2].includes('</div>'));

if (startIdx !== -1 && endIdx !== -1) {
  const replacement = `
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

  lines.splice(startIdx, endIdx - startIdx + 1, replacement);
  fs.writeFileSync(file, lines.join('\n'));
  console.log("OpenServicesModal replaced!");
} else {
  console.log("Not found.");
}
