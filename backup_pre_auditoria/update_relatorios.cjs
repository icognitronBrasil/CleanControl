const fs = require('fs');
const path = require('path');

const relatoriosPath = path.join(__dirname, 'src', 'pages', 'Relatorios.tsx');
let content = fs.readFileSync(relatoriosPath, 'utf8');

// Add Commission modal states
const stateHooks = `
  const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);
  const [comMonth, setComMonth] = useState(currentDate.getMonth());
  const [comYear, setComYear] = useState(currentDate.getFullYear());
`;
if (!content.includes('isCommissionModalOpen')) {
    content = content.replace("const [isIAModalOpen, setIsIAModalOpen] = useState(false);", "const [isIAModalOpen, setIsIAModalOpen] = useState(false);\n" + stateHooks);
}

// Add export function for commissions
const commissionExport = `
  const handleExportCommissions = () => {
    const start = new Date(comYear, comMonth, 1);
    const end = endOfMonth(start);
    const interval = { start, end };

    const monthServices = services.filter(s => 
      s.status === 'concluido' && 
      s.team_member_id && 
      isWithinInterval(new Date(s.scheduled_at), interval)
    );

    const teamCommissions = team.map(member => {
      const memberServices = monthServices.filter(s => s.team_member_id === member.id);
      const totalVendas = memberServices.reduce((acc, s) => acc + s.total_price, 0);
      const commissionRate = member.commission_rate || 0;
      const totalComissao = (totalVendas * commissionRate) / 100;
      return {
        ...member,
        totalVendas,
        totalComissao,
        qtdServicos: memberServices.length
      };
    }).filter(t => t.totalVendas > 0);

    const doc = new jsPDF();
    generatePDFTitleStyles(doc, "Folha de Pagamento / Comissões", format(start, "MMMM yyyy", { locale: ptBR }));

    const tableData = teamCommissions.map(t => [
      t.name,
      t.qtdServicos.toString(),
      \`R$ \${t.totalVendas.toFixed(2)}\`,
      \`\${t.commission_rate || 0}%\`,
      \`R$ \${t.totalComissao.toFixed(2)}\`
    ]);

    const grandTotal = teamCommissions.reduce((acc, t) => acc + t.totalComissao, 0);
    tableData.push(['', '', '', 'TOTAL A PAGAR:', \`R$ \${grandTotal.toFixed(2)}\`]);

    autoTable(doc, {
      startY: 48,
      head: [['Técnico', 'Serviços', 'Venda Gerada', 'Taxa %', 'Comissão a Pagar']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold' },
      styles: { fontSize: 10 }
    });

    try {
      const blob = doc.output('blob');
      shareOrSaveFile(blob, \`comissoes_\${comMonth+1}_\${comYear}.pdf\`, "Comissões");
    } catch(e) {
      doc.save(\`comissoes_\${comMonth+1}_\${comYear}.pdf\`);
    }
    setIsCommissionModalOpen(false);
  };
`;

if (!content.includes('handleExportCommissions')) {
    content = content.replace("const handleExportFinanceiro = () => {", commissionExport + "\n  const handleExportFinanceiro = () => {");
}

// Find where the cards are rendered. It's inside a grid.
// <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
// Let's add a new card for Folha de Pagamento
const newCard = `
          {/* Commission Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col justify-between relative overflow-hidden group shadow-lg">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
              <Briefcase size={120} className="text-blue-500" />
            </div>
            <div className="relative z-10">
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl md:rounded-[1.5rem] bg-blue-500/20 flex items-center justify-center mb-6 border border-blue-500/30">
                <Briefcase size={28} className="text-blue-400" />
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-white tracking-tighter mb-2">Comissões (RH)</h2>
              <p className="text-slate-400 text-sm md:text-base font-medium leading-relaxed">
                Relatório de folha de pagamento cruzando vendas com a taxa de comissão de cada técnico.
              </p>
            </div>
            <div className="mt-8 relative z-10">
              <button 
                className="w-full text-left glass-button py-6 md:py-8 px-4 md:px-6 rounded-xl md:rounded-2xl font-black uppercase text-[10px] md:text-xs tracking-widest text-slate-300 hover:text-white transition-all flex items-center group/btn" 
                onClick={() => setIsCommissionModalOpen(true)}
              >
                <SlidersHorizontal size={16} className="mr-3 text-blue-500 group-hover/btn:text-white transition-all" /> GERAR FOLHA DE PAGAMENTO
              </button>
            </div>
          </div>
`;

if (!content.includes('Comissões (RH)')) {
    content = content.replace(/<div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col justify-between relative overflow-hidden group shadow-lg">/g, (match, offset, string) => {
        // Just insert it before the first match
        return (offset === string.indexOf(match)) ? newCard + match : match;
    });
}

// Add the Modal
const modalJSX = `
      <Modal isOpen={isCommissionModalOpen} onClose={() => setIsCommissionModalOpen(false)} title="Gerar Folha de Pagamento">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase text-slate-500 mb-2">Mês</label>
              <select value={comMonth} onChange={(e) => setComMonth(Number(e.target.value))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                {Array.from({length: 12}).map((_, i) => (
                  <option key={i} value={i}>{format(new Date(2020, i, 1), 'MMMM', {locale: ptBR})}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-black uppercase text-slate-500 mb-2">Ano</label>
              <select value={comYear} onChange={(e) => setComYear(Number(e.target.value))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                {[currentDate.getFullYear() - 1, currentDate.getFullYear()].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
          <Button onClick={handleExportCommissions} className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase">
            <Download size={18} className="mr-2"/> GERAR PDF
          </Button>
        </div>
      </Modal>
`;

if (!content.includes('title="Gerar Folha de Pagamento"')) {
    content = content.replace("</motion.div>\n    </div>", modalJSX + "\n      </motion.div>\n    </div>");
}

fs.writeFileSync(relatoriosPath, content, 'utf8');
console.log('Relatorios updated successfully');
