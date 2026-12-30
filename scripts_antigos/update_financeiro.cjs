const fs = require('fs');
const path = require('path');

const financeiroPath = path.join(__dirname, 'src', 'pages', 'Financeiro.tsx');
let content = fs.readFileSync(financeiroPath, 'utf8');

// Add imports
const newImports = `import { useExpenses } from '../hooks/useExpenses';
import { ExpenseModal } from '../components/financeiro/ExpenseModal';
import { Plus, Trash2 } from 'lucide-react';
`;
content = content.replace("import { motion } from 'motion/react';", "import { motion } from 'motion/react';\n" + newImports);

// Add hooks
content = content.replace("const { services } = useServices();", "const { services } = useServices();\n  const { expenses, addExpense, deleteExpense } = useExpenses();\n  const [isExpenseModalOpen, setIsExpenseModalOpen] = React.useState(false);");

// Calculate monthExpenses
const calcBlock = `
  const monthExpenses = useMemo(() => {
    return expenses.filter(e => isWithinInterval(new Date(e.date), monthInterval));
  }, [expenses, monthInterval]);

  const totalDespesas = useMemo(() => {
    return monthExpenses.reduce((acc, e) => acc + e.amount, 0);
  }, [monthExpenses]);

  const lucroLiquido = totalFaturamento - totalDespesas;
`;
content = content.replace("const totalFaturamento = useMemo(() => {", calcBlock + "\n  const totalFaturamento = useMemo(() => {");

// Change Stats Cards to 4 columns instead of 3, or replace one. 
// "A Executar" isn't as useful in the main flow as "Despesas" and "Lucro". Let's change to grid-cols-4 and add them.
// Replace grid-cols-1 md:grid-cols-3 with grid-cols-1 md:grid-cols-2 lg:grid-cols-4
content = content.replace('grid-cols-1 md:grid-cols-3', 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4');

// We need to inject the 2 new cards (Despesas and Lucro Liquido) and modify existing
const oldCardsRegex = /<div className="bg-white p-8 rounded-\[2\.5rem\] border border-slate-100 shadow-sm relative overflow-hidden group">[\s\S]*?<\/div>\s*<\/div>\s*<\/motion.div>/;
// Let's replace the whole stats block manually.
// Wait, regex might be brittle. Let's find the start of stats cards:
// {/* Stats Cards */}
// <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-3 gap-6">

const statsStart = `{/* Stats Cards */}
        <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Receita Total</p>
            <h2 className="text-3xl font-black text-blue-900">R$ {totalFaturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Total Recebido</p>
            <h2 className="text-3xl font-black text-emerald-600">R$ {totalRecebido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-red-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">Despesas</p>
            <h2 className="text-3xl font-black text-red-600">R$ {totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden bg-slate-900 text-white">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Lucro Líquido</p>
            <h2 className="text-3xl font-black text-white">R$ {lucroLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
          </div>
        </motion.div>`;

content = content.replace(/\{\/\* Stats Cards \*\/\}[\s\S]*?<\/motion\.div>/, statsStart);


// At the end, add Despesas Table and Modal
const expensesTable = `
        {/* Expenses Section */}
        <motion.div variants={item} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="font-black text-2xl flex items-center gap-3 tracking-tighter uppercase text-slate-800">
                <DollarSign size={28} className="text-red-500" /> Despesas e Custos
              </h3>
              <p className="text-sm font-medium text-slate-500 mt-1">Lançamentos do mês selecionado.</p>
            </div>
            <button 
              onClick={() => setIsExpenseModalOpen(true)}
              className="px-6 py-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all shadow-sm active:scale-95 flex items-center gap-2"
            >
              <Plus size={16} /> Lançar Despesa
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-y border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <tr>
                  <th className="py-4 px-4">Data</th>
                  <th className="py-4 px-4">Descrição</th>
                  <th className="py-4 px-4">Categoria</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4 text-right">Valor</th>
                  <th className="py-4 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-bold text-slate-600">
                {monthExpenses.length > 0 ? monthExpenses.map(expense => (
                  <tr key={expense.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-4">{format(new Date(expense.date), 'dd/MM/yyyy')}</td>
                    <td className="py-4 px-4 text-slate-800">{expense.description}</td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-slate-100 text-[10px] uppercase tracking-wider rounded-md text-slate-500">
                        {expense.category}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={\`px-2 py-1 text-[10px] uppercase tracking-widest rounded-md \${expense.status === 'pago' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}\`}>
                        {expense.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right text-red-600">
                      R$ {expense.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button 
                        onClick={() => deleteExpense(expense.id!)}
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 text-xs uppercase tracking-widest italic font-bold">
                      Nenhuma despesa registrada neste mês.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        <ExpenseModal 
          isOpen={isExpenseModalOpen}
          onClose={() => setIsExpenseModalOpen(false)}
          onSave={addExpense}
        />
`;

content = content.replace("</motion.div>\n    </motion.div>", expensesTable + "\n      </motion.div>\n    </motion.div>");

fs.writeFileSync(financeiroPath, content, 'utf8');
console.log('Financeiro updated successfully');
