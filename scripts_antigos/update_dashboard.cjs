const fs = require('fs');
const path = require('path');

const dashboardPath = path.join(__dirname, 'src', 'pages', 'Dashboard.tsx');
let content = fs.readFileSync(dashboardPath, 'utf8');

// 1. Add imports
const imports = `import { FinishServiceModal } from '../components/dashboard/FinishServiceModal';
import { CancelServiceModal } from '../components/dashboard/CancelServiceModal';
import { TeamChangeModal } from '../components/dashboard/TeamChangeModal';
`;
content = content.replace("import { generateTestQuotes } from '../generateQuotes';", "import { generateTestQuotes } from '../generateQuotes';\n" + imports);

// We replaced generateTestQuotes earlier with simulateDatabase, let's just insert before Modal
if (!content.includes(imports.trim().split('\n')[0])) {
    content = content.replace("import { Modal } from '../components/ui/Modal';", imports + "import { Modal } from '../components/ui/Modal';");
}


// 2. Remove old state for Cancel and Payment and TeamChange
// Wait, the state is used to conditionally open them. I will keep the state in Dashboard:
// finishingServiceId
// idToEditTeam, etc.
// But we don't need paymentMethod, installments, cancelStep, cancelReason, tempSelectedTeamId.
content = content.replace(/const \[paymentMethod, setPaymentMethod\] = useState<string>\(''\);\s*/, '');
content = content.replace(/const \[installments, setInstallments\] = useState<number>\(1\);\s*/, '');
content = content.replace(/const \[cancelStep, setCancelStep\] = useState<'decision' | 'reason' | 'confirmation'>\('decision'\);\s*/, '');
content = content.replace(/const \[cancelReason, setCancelReason\] = useState\(""\);\s*/, '');
content = content.replace(/const \[tempSelectedTeamId, setTempSelectedTeamId\] = useState<number \| null>\(null\);\s*/, '');

// Replace confirmFinish with a simple wrapper
const newConfirmFinish = `const handleFinishConfirm = async (paymentMethod: string, installments?: number) => {
    if (!finishingServiceId) return;
    await updateService(finishingServiceId, { 
      status: 'concluido',
      payment_method: paymentMethod as any,
      payment_installments: installments,
      payment_date: new Date()
    });
    setFinishingServiceId(null);
    setShowFinishSuccess(true);
    setTimeout(() => setShowFinishSuccess(false), 2000);
    refreshServices();
  };`;

content = content.replace(/const confirmFinish = async \(\) => \{[\s\S]*?refreshServices\(\);\s*\};/, newConfirmFinish);

// Replace confirmTeamSwap with wrapper
const newConfirmTeamSwap = `const handleTeamSwapConfirm = async (serviceId: number, teamId: number) => {
    await updateService(serviceId, { team_member_id: teamId });
    setServiceToChangeTeam(null);
    refreshServices();
  };`;
content = content.replace(/const confirmTeamSwap = async \(\) => \{[\s\S]*?refreshServices\(\);\s*\}\s*\}/, newConfirmTeamSwap);

// 3. Replace JSX
// a) Team Change Modal JSX
const teamChangeRegex = /\{\/\* Team Change Modal \*\/\}.*?(?=\{\/\* Finish Service Modal \*\/|\{\/\* Edit Client Confirmation Modal \*\/)/s;
content = content.replace(teamChangeRegex, `
  <TeamChangeModal
    serviceId={serviceToChangeTeam?.id || null}
    currentTeamMemberId={serviceToChangeTeam?.team_member_id}
    team={team}
    onClose={() => setServiceToChangeTeam(null)}
    onConfirm={handleTeamSwapConfirm}
  />
`);

// b) Finish Service Modal JSX
const finishServiceRegex = /\{\/\* Finish Service Modal \*\/\}.*?(?=\{\/\* Service Finish Success Overlay \*\/)/s;
content = content.replace(finishServiceRegex, `
  <FinishServiceModal
    serviceId={finishingServiceId}
    onClose={() => setFinishingServiceId(null)}
    onConfirm={handleFinishConfirm}
  />
`);

// c) Cancel Service Modal JSX
const cancelServiceRegex = /\{\/\* Choice & Cancel flow Modal \*\/\}.*?(?=\{\/\* Modal de Serviços Agendados e Não Finalizados \*\/)/s;
content = content.replace(cancelServiceRegex, `
  <CancelServiceModal
    service={serviceActionChoice}
    clients={clients}
    onClose={() => setServiceActionChoice(null)}
    onEdit={(service) => {
      setServiceToEdit(service);
    }}
    onCancelConfirm={async (id, reason, notes) => {
      await updateService(id, { status: 'cancelado', cancel_reason: reason, internal_notes: notes });
      setServiceActionChoice(null);
      refreshServices();
    }}
  />
`);

// 4. Inject "Orçamentos Expirados" to Alertas
const alertsStart = `Alertas <AlertCircle size={24} className="text-red-700 animate-pulse" />
  </h3>
  <div className="space-y-4 [&>div:nth-of-type(1)]:!text-[#310202] [&>div:nth-of-type(1)_*]:!text-[#310202]">`;
const expiredAlertJSX = `
    {expiredBudgetsCount > 0 && (
      <div className="bg-orange-50 p-6 rounded-[2.5rem] border-2 border-orange-500/50 flex flex-col gap-4 shadow-xl shadow-orange-500/10 hover:scale-[1.02] transition-all group overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
          <AlertCircle size={80} />
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 bg-orange-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-orange-600/20 group-hover:rotate-12 transition-transform">
            <Clock size={24} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] text-orange-600 font-black uppercase tracking-widest italic leading-tight">Orçamentos Expirados</p>
            <h3 className="text-2xl font-black text-slate-900 uppercase leading-tight italic mt-1">{expiredBudgetsCount} VENDAS PERDIDAS</h3>
          </div>
        </div>
        <div className="bg-white/50 p-4 rounded-2xl relative z-10 border border-orange-100">
          <p className="text-[11px] text-slate-600 font-bold italic leading-tight">Ligue para esses clientes e tente reverter a venda com um desconto especial!</p>
        </div>
        <Link to="/orcamentos?filter=expired" className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-center text-[10px] font-black uppercase tracking-widest italic transition-all shadow-lg active:scale-95 z-10">
          Recuperar Vendas
        </Link>
      </div>
    )}
`;
content = content.replace(alertsStart, alertsStart + expiredAlertJSX);


// Fix missing imports if needed
if (!content.includes('import { Clock')) {
    content = content.replace(/import \{.*?\} from 'lucide-react';/, (match) => {
        return match.replace('}', ', Clock }');
    });
}


fs.writeFileSync(dashboardPath, content, 'utf8');
console.log('Dashboard updated successfully!');
