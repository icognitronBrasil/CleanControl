import React from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { ExpenseCategory, Expense, TeamMember } from '../../types';
import { DollarSign, AlertCircle } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { CurrencyInput } from '../ui/Input';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTeam } from '../../hooks/useTeam';
import { useSuppliers } from '../../hooks/useSuppliers';
import { parseLocalDateInput, formatLocalDateInput } from '../../utils/financialCompetence';

const expenseSchema = z.object({
  description: z.string().min(3, "A descrição deve ter pelo menos 3 caracteres"),
  amount: z.number({ message: "O valor é obrigatório" }).positive("O valor deve ser maior que zero"),
  category: z.string().min(1, "Selecione uma categoria"),
  date: z.string().min(1, "A data é obrigatória"),
  status: z.enum(['pago', 'pendente']),
  due_date: z.any().optional(),
  expense_type: z.enum(['employee', 'supplier', 'prolabore', 'other']).optional(),
  recipient_id: z.any().optional()
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expense: Omit<Expense, 'id'>) => Promise<void>;
  expenseToEdit?: Expense | null;
}

export function ExpenseModal({ isOpen, onClose, onSave, expenseToEdit }: ExpenseModalProps) {
  const { team } = useTeam();
  const { suppliers } = useSuppliers();
  const categories: ExpenseCategory[] = ['Combustível', 'Produtos', 'Manutenção', 'Marketing', 'Folha de Pagamento', 'Pró-labore', 'Fornecedores', 'Outros'];

  const { register, handleSubmit, control, reset, setValue, watch, formState: { errors } } = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: '',
      amount: undefined,
      category: 'Outros',
      date: new Date().toISOString().split('T')[0],
      status: 'pago',
      expense_type: 'other'
    }
  });

  React.useEffect(() => {
    if (expenseToEdit) {
      const editDate = expenseToEdit.date instanceof Date ? expenseToEdit.date : new Date(expenseToEdit.date);
      const editDueDate = expenseToEdit.due_date ? (expenseToEdit.due_date instanceof Date ? expenseToEdit.due_date : new Date(expenseToEdit.due_date)) : undefined;

      reset({
        description: expenseToEdit.description,
        amount: expenseToEdit.amount,
        category: expenseToEdit.category,
        date: formatLocalDateInput(editDate),
        status: expenseToEdit.status,
        due_date: editDueDate ? formatLocalDateInput(editDueDate) : undefined,
        expense_type: expenseToEdit.expense_type || 'other',
        recipient_id: expenseToEdit.recipient_id || undefined
      });
    } else {
      reset({
        description: '',
        amount: undefined,
        category: 'Outros',
        date: formatLocalDateInput(new Date()),
        status: 'pago',
        expense_type: 'other'
      });
    }
  }, [expenseToEdit, reset, isOpen]);

  const status = watch('status');
  const expenseType = watch('expense_type');

  const onSubmit = async (data: ExpenseFormData) => {
    await onSave({
      description: data.description,
      amount: data.amount,
      category: data.category as ExpenseCategory,
      date: parseLocalDateInput(data.date),
      status: data.status,
      due_date: data.due_date ? parseLocalDateInput(data.due_date) : undefined,
      expense_type: data.expense_type as any,
      recipient_id: data.recipient_id ? Number(data.recipient_id) : undefined
    });

    reset();
    onClose();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Lançar Despesa" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shadow-inner">
            <DollarSign size={24} />
          </div>
          <div>
            <h3 className="font-black uppercase italic tracking-tighter text-white text-lg">
              {expenseToEdit ? 'Editar Despesa' : 'Nova Despesa'}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">Registre as saídas de caixa.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Descrição *</label>
            <input 
              type="text" 
              {...register('description')}
              placeholder="Ex: Gasolina do Carro"
              className={`w-full p-3 bg-slate-700/60 backdrop-blur-md border-2 rounded-xl text-sm font-bold text-white focus:outline-none transition-all ${errors.description ? 'border-red-500 focus:border-red-600 ring-4 ring-red-500/10' : 'border-white/20 focus:border-blue-900'}`}
            />
            {errors.description && (
              <p className="text-red-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1 mt-1">
                <AlertCircle size={10} /> {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Valor (R$) *</label>
              <Controller
                control={control}
                name="amount"
                render={({ field: { onChange, value } }) => (
                  <div>
                    <div className={`flex items-center bg-slate-700/60 backdrop-blur-md border-2 rounded-xl overflow-hidden transition-all ${errors.amount ? 'border-red-500 ring-4 ring-red-500/10' : 'border-white/20 focus-within:border-blue-900'}`}>
                      <span className="text-slate-700 dark:text-slate-300 font-black text-sm italic ml-3 mr-1">R$</span>
                      <CurrencyInput 
                        className="w-full p-3 bg-transparent border-none text-sm font-bold text-white focus:outline-none focus:ring-0"
                        value={value as number}
                        onChange={onChange}
                      />
                    </div>
                    {errors.amount && (
                      <p className="text-red-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1 mt-1">
                        <AlertCircle size={10} /> {errors.amount.message}
                      </p>
                    )}
                  </div>
                )}
              />
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Data *</label>
              <input 
                type="date" 
                {...register('date')}
                className={`w-full p-3 bg-slate-700/60 backdrop-blur-md border-2 rounded-xl text-sm font-bold text-white focus:outline-none transition-all ${errors.date ? 'border-red-500 focus:border-red-600 ring-4 ring-red-500/10' : 'border-white/20 focus:border-blue-900'}`}
              />
              {errors.date && (
                <p className="text-red-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1 mt-1">
                  <AlertCircle size={10} /> {errors.date.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Vencimento</label>
              <input 
                type="date" 
                {...register('due_date')}
                className={`w-full p-3 bg-slate-700/60 backdrop-blur-md border-2 rounded-xl text-sm font-bold text-white focus:outline-none transition-all ${errors.due_date ? 'border-red-500 focus:border-red-600 ring-4 ring-red-500/10' : 'border-white/20 focus:border-blue-900'}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Tipo de Despesa</label>
            <select 
              {...register('expense_type')}
              className={`w-full p-3 bg-slate-700/60 backdrop-blur-md border-2 rounded-xl text-sm font-bold text-white focus:outline-none transition-all border-white/20`}
            >
              <option value="other">Outros / Avulso</option>
              <option value="supplier">Fornecedor</option>
              <option value="prolabore">Pró-labore</option>
              <option value="employee">Funcionário</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">
              {expenseType === 'supplier' ? 'Vincular Fornecedor (Opcional)' : 'Vincular Pessoa (Opcional)'}
            </label>
            <select 
              {...register('recipient_id')}
              className={`w-full p-3 bg-slate-700/60 backdrop-blur-md border-2 rounded-xl text-sm font-bold text-white focus:outline-none transition-all border-white/20`}
            >
              <option value="" className="bg-slate-900 text-white">Nenhum</option>
              {expenseType === 'supplier'
                ? suppliers.map(s => <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>)
                : team.map(m => <option key={m.id} value={m.id} className="bg-slate-900 text-white">{m.name}</option>)}
            </select>
          </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Categoria *</label>
            <select 
              {...register('category')}
              className={`w-full p-3 bg-slate-700/60 backdrop-blur-md border-2 rounded-xl text-sm font-bold text-white focus:outline-none transition-all ${errors.category ? 'border-red-500 focus:border-red-600 ring-4 ring-red-500/10' : 'border-white/20 focus:border-blue-900'}`}
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && (
              <p className="text-red-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1 mt-1">
                <AlertCircle size={10} /> {errors.category.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 mb-1">Status</label>
            <div className="flex gap-2">
              <button 
                type="button"
                onClick={() => setValue('status', 'pago')}
                className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${status === 'pago' ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-500 shadow-sm' : 'bg-slate-700/60 backdrop-blur-md text-slate-700 dark:text-slate-300 border-2 border-white/20 hover:bg-white/10'}`}
              >
                Já Pago
              </button>
              <button 
                type="button"
                onClick={() => setValue('status', 'pendente')}
                className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${status === 'pendente' ? 'bg-orange-100 text-orange-700 border-2 border-orange-500 shadow-sm' : 'bg-slate-700/60 backdrop-blur-md text-slate-700 dark:text-slate-300 border-2 border-white/20 hover:bg-white/10'}`}
              >
                A Pagar
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex gap-3">
          <Button type="button" variant="outline" className="flex-1 py-4 rounded-xl font-black uppercase tracking-widest text-xs" onClick={handleClose}>Cancelar</Button>
          <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white border-0 py-4 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-red-600/30 active:scale-95 transition-all">
            {expenseToEdit ? 'Salvar Alterações' : 'Salvar Despesa'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
