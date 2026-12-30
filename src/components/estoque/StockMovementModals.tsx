import toast from 'react-hot-toast';
import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Plus, Trash2, Printer, ArrowDownCircle, ArrowUpCircle, Truck, Home, ChevronLeft, ChevronRight, Calendar, Filter, Clock } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StockItem, StockMovement, TeamMember, Supplier } from '../../types';
import { MovementLine, RequisitionInput, PurchaseInput } from '../../hooks/useStock';
import { PeriodType, PERIOD_OPTIONS, getPeriodInterval, isDateInInterval, formatIntervalDescription } from './stockDateUtils';

const fieldCls = 'w-full bg-slate-900/60 border border-white/20 rounded-xl px-3 py-2.5 text-sm text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/40';
const labelCls = 'text-[10px] font-black uppercase tracking-widest text-slate-300 ml-1 italic';
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const destinationLabel = (d?: string) => d === 'tapetes' ? 'Tapetes (empresa)' : d === 'externo' ? 'Serviço externo' : '-';

/* ---------------- Comprovante PDF ---------------- */
export function buildRequisitionDoc(movs: StockMovement[], preview = false) {
  const m = movs[0];
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Comprovante de Retirada de Insumos', 14, 18);
  doc.setFontSize(10);
  doc.text(`Data: ${new Date(m.date).toLocaleString('pt-BR')}`, 14, 28);
  doc.text(`Prestador: ${m.team_member_name || '-'}`, 14, 34);
  doc.text(`Destino: ${destinationLabel(m.destination)}`, 14, 40);
  doc.text(`Nº: ${m.batch_id}`, 14, 46);
  autoTable(doc, {
    startY: 52,
    head: [['Item', 'Quantidade', 'Custo unit.', 'Subtotal']],
    body: movs.map(x => [x.stock_name, `${x.quantity} ${x.unit}`, brl(x.unit_cost), brl(x.unit_cost * x.quantity)]),
    foot: [['', '', 'Total', brl(movs.reduce((s, x) => s + x.unit_cost * x.quantity, 0))]],
  });
  const y = (doc as any).lastAutoTable.finalY + 12;
  if (m.notes) doc.text(`Obs.: ${m.notes}`, 14, y);
  const sy = y + 30;
  doc.line(14, sy, 95, sy);
  doc.line(115, sy, 196, sy);
  doc.text('Assinatura do prestador', 14, sy + 5);
  doc.text('Responsável pela entrega', 115, sy + 5);
  if (preview) {
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(9);
    doc.text('PRÉ-VISUALIZAÇÃO — baixa ainda não realizada', 14, 287);
  }
  return doc;
}

export function printRequisitionReceipt(movs: StockMovement[]) {
  if (!movs.length) return;
  buildRequisitionDoc(movs).save(`retirada-insumos-${movs[0].batch_id}.pdf`);
}

/* ---------------- Linhas de itens ---------------- */
function LinesEditor({ stock, lines, setLines, withCost, checkBalance }: {
  stock: StockItem[]; lines: MovementLine[]; setLines: (l: MovementLine[]) => void; withCost?: boolean; checkBalance?: boolean;
}) {
  const update = (i: number, patch: Partial<MovementLine>) => setLines(lines.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  return (
    <div className="space-y-3">
      {lines.map((line, i) => {
        const item = stock.find(s => s.id === line.stock_id);
        const over = checkBalance && item && line.quantity > item.quantity;
        return (
          <div key={i} className="grid grid-cols-12 gap-2 items-end">
            <div className={withCost ? 'col-span-5' : 'col-span-7'}>
              {i === 0 && <label className={labelCls}>Insumo</label>}
              <select id={`line-item-${i}`} className={fieldCls} value={line.stock_id || ''}
                onChange={e => {
                  const s = stock.find(x => x.id === Number(e.target.value));
                  update(i, { stock_id: Number(e.target.value), unit_cost: s?.price_per_unit });
                }}>
                <option value="">Selecione...</option>
                {stock.map(s => <option key={s.id} value={s.id}>{s.name} — saldo {s.quantity} {s.unit}</option>)}
              </select>
            </div>
            <div className="col-span-3">
              {i === 0 && <label className={labelCls}>Qtd. {item ? `(${item.unit})` : ''}</label>}
              <input id={`line-qty-${i}`} type="number" min="0" step="any" className={`${fieldCls} ${over ? 'border-red-500 ring-2 ring-red-500/30' : ''}`}
                value={line.quantity || ''} onChange={e => update(i, { quantity: Number(e.target.value) })} />
            </div>
            {withCost && (
              <div className="col-span-3">
                {i === 0 && <label className={labelCls}>Custo unit. (R$)</label>}
                <input id={`line-cost-${i}`} type="number" min="0" step="0.01" className={fieldCls}
                  value={line.unit_cost ?? ''} onChange={e => update(i, { unit_cost: Number(e.target.value) })} />
              </div>
            )}
            <div className="col-span-1 flex justify-center">
              <button type="button" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
                className="p-2.5 rounded-xl text-slate-300 hover:bg-red-600 hover:text-white disabled:opacity-30 transition-all">
                <Trash2 size={16} />
              </button>
            </div>
            {over && <p className="col-span-12 text-[11px] text-red-400 font-bold ml-1">Saldo insuficiente (disponível: {item!.quantity} {item!.unit})</p>}
          </div>
        );
      })}
      <button type="button" onClick={() => setLines([...lines, { stock_id: 0, quantity: 0 }])}
        className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-orange-400 hover:text-orange-300 italic">
        <Plus size={14} /> Adicionar item
      </button>
    </div>
  );
}

/* ---------------- Requisição (saída) ---------------- */
export function RequisitionModal({ isOpen, onClose, stock, team, preselectId, onSubmit }: {
  isOpen: boolean; onClose: () => void; stock: StockItem[]; team: TeamMember[]; preselectId?: number;
  onSubmit: (input: RequisitionInput) => Promise<StockMovement[]>;
}) {
  const [memberId, setMemberId] = useState<number>(0);
  const [destination, setDestination] = useState<'externo' | 'tapetes'>('externo');
  const [lines, setLines] = useState<MovementLine[]>([{ stock_id: 0, quantity: 0 }]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<{ url: string; movs: StockMovement[]; date: Date; batch_id: string } | null>(null);

  const closePreview = () => { if (preview) URL.revokeObjectURL(preview.url); setPreview(null); };
  const handleClose = () => { closePreview(); onClose(); };

  useEffect(() => {
    if (isOpen) {
      setMemberId(0); setDestination('externo'); setNotes(''); closePreview();
      setLines([{ stock_id: preselectId || 0, quantity: 0 }]);
    }
  }, [isOpen, preselectId]);

  const activeTeam = team.filter(t => t.active !== false);
  const valid = memberId > 0 && lines.every(l => l.stock_id && l.quantity > 0) &&
    lines.every(l => { const s = stock.find(x => x.id === l.stock_id); return s && l.quantity <= s.quantity; });

  /** Passo 1: gera a pré-visualização (sem baixar estoque). */
  const submit = () => {
    const member = team.find(t => t.id === memberId);
    if (!member) { toast.error('Selecione o prestador.'); return; }
    if (!valid) { toast.error('Preencha os itens e quantidades (respeitando o saldo).'); return; }
    const date = new Date();
    const batch_id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const movs: StockMovement[] = lines.map(l => {
      const s = stock.find(x => x.id === l.stock_id)!;
      return {
        stock_id: s.id!, stock_name: s.name, unit: s.unit, type: 'saida', quantity: l.quantity,
        unit_cost: s.price_per_unit, date, team_member_id: member.id, team_member_name: member.name,
        destination, batch_id, notes: notes || undefined,
      };
    });
    const blob = buildRequisitionDoc(movs, true).output('blob');
    setPreview({ url: URL.createObjectURL(blob), movs, date, batch_id });
  };

  /** Passo 2: aprovado → baixa no estoque + PDF para arquivo. */
  const approve = async () => {
    if (!preview) return;
    const member = team.find(t => t.id === memberId)!;
    setSaving(true);
    try {
      const movs = await onSubmit({
        team_member_id: memberId, team_member_name: member.name, destination, lines,
        notes: notes || undefined, date: preview.date, batch_id: preview.batch_id,
      });
      printRequisitionReceipt(movs);
      handleClose();
    } catch { /* toast já exibido */ } finally { setSaving(false); }
  };

  if (preview) {
    return (
      <Modal isOpen={isOpen} onClose={handleClose} title="Pré-visualização do Comprovante de Retirada" size="xl">
        <div className="space-y-4 p-4">
          <p className="text-xs text-amber-300 font-bold italic">Confira o comprovante. A baixa no estoque só será feita após a aprovação.</p>
          <iframe title="Pré-visualização do PDF" src={preview.url} className="w-full h-[65vh] rounded-xl border border-white/20 bg-white" />
          <div className="flex justify-end gap-3 border-t border-white/20 pt-4">
            <Button type="button" variant="ghost" onClick={closePreview}>Voltar e editar</Button>
            <Button id="req-approve" type="button" isLoading={saving} onClick={approve} className="bg-emerald-600 text-white font-black uppercase italic">
              <Printer size={16} className="mr-1.5" /> {saving ? 'Salvando...' : 'Aprovar, dar baixa e salvar PDF'}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Requisição de Insumos (Saída)" size="lg">
      <div className="space-y-6 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className={labelCls}>Prestador que solicitou *</label>
            <select id="req-member" className={fieldCls} value={memberId || ''} onChange={e => setMemberId(Number(e.target.value))}>
              <option value="">Selecione...</option>
              {activeTeam.map(t => <option key={t.id} value={t.id}>{t.name}{t.role ? ` — ${t.role}` : ''}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Destino *</label>
            <div className="grid grid-cols-2 gap-2">
              {([['externo', 'Serviço externo', Truck], ['tapetes', 'Tapetes (empresa)', Home]] as const).map(([val, label, Icon]) => (
                <button key={val} type="button" id={`req-dest-${val}`} onClick={() => setDestination(val)}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black uppercase italic border transition-all ${destination === val ? 'bg-orange-600 border-orange-500 text-white shadow-lg shadow-orange-600/20' : 'border-white/20 text-slate-300 hover:bg-white/5'}`}>
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="text-[11px] text-slate-400 italic -mt-2 ml-1">
          {destination === 'externo' ? 'Os insumos ficam com o prestador para os serviços externos (lavagem / impermeabilização).' : 'Os insumos vão para a área de limpeza de tapetes da empresa.'}
        </p>

        <LinesEditor stock={stock} lines={lines} setLines={setLines} checkBalance />

        <div className="space-y-1">
          <label className={labelCls}>Observação</label>
          <input id="req-notes" className={fieldCls} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Opcional" />
        </div>

        <div className="flex justify-end gap-3 border-t border-white/20 pt-5">
          <Button type="button" variant="ghost" onClick={handleClose}>Cancelar</Button>
          <Button id="req-submit" type="button" onClick={submit} className="bg-orange-600 text-white font-black uppercase italic">
            <ArrowDownCircle size={16} className="mr-1.5" /> Confirmar e Visualizar PDF
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- Entrada de compra ---------------- */
export function PurchaseModal({ isOpen, onClose, stock, suppliers, preselectId, onSubmit }: {
  isOpen: boolean; onClose: () => void; stock: StockItem[]; suppliers: Supplier[]; preselectId?: number;
  onSubmit: (input: PurchaseInput) => Promise<void>;
}) {
  const [supplierId, setSupplierId] = useState<number>(0);
  const [lines, setLines] = useState<MovementLine[]>([{ stock_id: 0, quantity: 0 }]);
  const [paid, setPaid] = useState(true);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const s = stock.find(x => x.id === preselectId);
      setSupplierId(0); setPaid(true); setDueDate(''); setNotes('');
      setLines([{ stock_id: preselectId || 0, quantity: 0, unit_cost: s?.price_per_unit }]);
    }
  }, [isOpen, preselectId]);

  const total = useMemo(() => lines.reduce((s, l) => s + (l.unit_cost || 0) * (l.quantity || 0), 0), [lines]);
  const valid = supplierId > 0 && lines.every(l => l.stock_id && l.quantity > 0) && (paid || !!dueDate);

  const submit = async () => {
    const sup = suppliers.find(s => s.id === supplierId);
    if (!sup) { toast.error('Selecione o fornecedor.'); return; }
    if (!valid) { toast.error(paid || dueDate ? 'Preencha os itens e quantidades.' : 'Informe o vencimento.'); return; }
    setSaving(true);
    try {
      await onSubmit({
        supplier_id: supplierId, supplier_name: sup.name, lines, paid,
        due_date: !paid && dueDate ? new Date(`${dueDate}T12:00:00`) : undefined,
        notes: notes || undefined,
      });
      onClose();
    } catch { /* toast já exibido */ } finally { setSaving(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Entrada de Compra (Reposição)" size="lg">
      <div className="space-y-6 p-4">
        <div className="space-y-1">
          <label className={labelCls}>Fornecedor *</label>
          <select id="pur-supplier" className={fieldCls} value={supplierId || ''} onChange={e => setSupplierId(Number(e.target.value))}>
            <option value="">Selecione...</option>
            {suppliers.filter(s => !s.archived).map(s => <option key={s.id} value={s.id}>{s.name}{s.category ? ` — ${s.category}` : ''}</option>)}
          </select>
          {suppliers.length === 0 && <p className="text-[11px] text-amber-400 font-bold ml-1">Nenhum fornecedor cadastrado. Cadastre em Fornecedores.</p>}
        </div>

        <LinesEditor stock={stock} lines={lines} setLines={setLines} withCost />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="space-y-1">
            <label className={labelCls}>Pagamento *</label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" id="pur-paid" onClick={() => setPaid(true)}
                className={`py-2.5 rounded-xl text-xs font-black uppercase italic border transition-all ${paid ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-white/20 text-slate-300 hover:bg-white/5'}`}>Pago no ato</button>
              <button type="button" id="pur-pending" onClick={() => setPaid(false)}
                className={`py-2.5 rounded-xl text-xs font-black uppercase italic border transition-all ${!paid ? 'bg-amber-600 border-amber-500 text-white' : 'border-white/20 text-slate-300 hover:bg-white/5'}`}>A pagar</button>
            </div>
          </div>
          {!paid && (
            <div className="space-y-1">
              <label className={labelCls}>Vencimento *</label>
              <input id="pur-due" type="date" className={fieldCls} value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label className={labelCls}>Observação / Nº Nota</label>
          <input id="pur-notes" className={fieldCls} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Opcional" />
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-slate-900/60 border border-white/10 p-4">
          <span className="text-xs font-black uppercase tracking-widest text-slate-300 italic">Total da compra (despesa)</span>
          <span className="text-2xl font-black text-white italic">{brl(total)}</span>
        </div>

        <div className="flex justify-end gap-3 border-t border-white/20 pt-5">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button id="pur-submit" type="button" isLoading={saving} onClick={submit} className="bg-emerald-600 text-white font-black uppercase italic">
            <ArrowUpCircle size={16} className="mr-1.5" /> {saving ? 'Salvando...' : 'Registrar Entrada'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- Histórico e Tabela com Paginação ---------------- */
export function MovementsTable({
  movements,
  onPrint,
  defaultPageSize = 10,
}: {
  movements: StockMovement[];
  onPrint?: (batch: StockMovement[]) => void;
  defaultPageSize?: number;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(defaultPageSize);

  // Reseta para a página 1 caso a lista de movimentações mude (por exemplo, ao trocar filtro)
  useEffect(() => {
    setCurrentPage(1);
  }, [movements.length]);

  if (!movements.length) {
    return (
      <div className="text-center py-12 px-4 border border-dashed border-white/10 rounded-2xl bg-slate-900/40">
        <Clock size={32} className="mx-auto text-slate-500 mb-2 opacity-50" />
        <p className="text-slate-300 font-bold text-sm">Nenhuma movimentação encontrada</p>
        <p className="text-slate-500 text-xs mt-1 italic">
          Tente alterar o período ou os filtros selecionados para visualizar os registros.
        </p>
      </div>
    );
  }

  const totalItems = movements.length;
  const isAll = pageSize === 'all';
  const currentSize = isAll ? totalItems : pageSize;
  const totalPages = isAll ? 1 : Math.ceil(totalItems / currentSize);
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedMovements = isAll
    ? movements
    : movements.slice((safePage - 1) * currentSize, safePage * currentSize);

  const startRecord = (safePage - 1) * (isAll ? 0 : currentSize) + 1;
  const endRecord = isAll ? totalItems : Math.min(safePage * currentSize, totalItems);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/40">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-widest text-slate-400 italic text-left border-b border-white/10 bg-white/5">
              <th className="py-2.5 px-3">Data</th>
              <th className="px-3">Tipo</th>
              <th className="px-3">Item</th>
              <th className="px-3 text-right">Qtd.</th>
              <th className="px-3">Prestador / Fornecedor</th>
              <th className="px-3">Destino</th>
              <th className="px-3 text-right">Valor</th>
              <th className="px-3 text-center">Ações</th>
            </tr>
          </thead>
          <tbody>
            {paginatedMovements.map(m => (
              <tr key={m.id} className="border-b border-white/5 text-slate-200 hover:bg-white/5 transition-colors">
                <td className="py-2.5 px-3 whitespace-nowrap text-xs text-slate-300 font-medium">
                  {new Date(m.date).toLocaleDateString('pt-BR')} <span className="text-[10px] text-slate-500">{new Date(m.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                </td>
                <td className="px-3">
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${m.type === 'saida' ? 'bg-orange-600/20 text-orange-300 border border-orange-500/30' : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'}`}>
                    {m.type === 'saida' ? 'Saída' : m.type === 'entrada' ? 'Entrada' : 'Ajuste'}
                  </span>
                </td>
                <td className="px-3 font-semibold text-white">
                  {m.stock_name}
                  {m.notes && (
                    <div className="text-[10px] font-normal text-slate-400 italic truncate max-w-xs" title={m.notes}>
                      Obs: {m.notes}
                    </div>
                  )}
                </td>
                <td className="px-3 text-right whitespace-nowrap font-bold">
                  <span className={m.type === 'saida' ? 'text-orange-400' : 'text-emerald-400'}>
                    {m.type === 'saida' ? '-' : '+'}{m.quantity} {m.unit}
                  </span>
                </td>
                <td className="px-3 text-xs text-slate-300">{m.team_member_name || m.supplier_name || '-'}</td>
                <td className="px-3 text-xs text-slate-400">{m.type === 'saida' ? destinationLabel(m.destination) : '-'}</td>
                <td className="px-3 text-right whitespace-nowrap font-bold text-slate-200">{brl(m.unit_cost * m.quantity)}</td>
                <td className="px-3 text-center">
                  {m.type === 'saida' && onPrint && (
                    <button
                      title="Imprimir Comprovante"
                      onClick={() => onPrint(movements.filter(x => x.batch_id === m.batch_id))}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-orange-600/30 border border-transparent hover:border-orange-500/30 transition-all"
                    >
                      <Printer size={15} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Barra de Paginação e Controles Anti-Amontoamento */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 pt-1 px-1">
        <div className="flex items-center gap-2">
          <span>
            Exibindo <strong className="text-white">{startRecord}</strong> a <strong className="text-white">{endRecord}</strong> de <strong className="text-white">{totalItems}</strong> registros
          </span>
          <span className="text-slate-600">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px]">Por página:</span>
            <select
              value={pageSize}
              onChange={e => {
                const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                setPageSize(val);
                setCurrentPage(1);
              }}
              className="bg-slate-900 border border-white/20 rounded-lg px-2 py-1 text-xs text-white font-semibold focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value="all">Todos</option>
            </select>
          </div>
        </div>

        {!isAll && totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-white/20 text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-all"
              title="Página anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 font-bold text-white text-xs">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-white/20 text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-all"
              title="Próxima página"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Modal de Histórico Individual com Filtro de Data ---------------- */
export function ItemHistoryModal({
  isOpen,
  onClose,
  item,
  movements,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  item: StockItem | null;
  movements: StockMovement[];
  onPrint?: (batch: StockMovement[]) => void;
}) {
  const [periodType, setPeriodType] = useState<PeriodType>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPeriodType('all');
      setCustomStart('');
      setCustomEnd('');
    }
  }, [isOpen]);

  const itemMovements = useMemo(() => {
    if (!item) return [];
    return movements.filter(m => m.stock_id === item.id);
  }, [movements, item]);

  const interval = useMemo(() => getPeriodInterval(periodType, customStart, customEnd), [periodType, customStart, customEnd]);

  const filtered = useMemo(() => {
    return itemMovements.filter(m => isDateInInterval(m.date, interval));
  }, [itemMovements, interval]);

  const stats = useMemo(() => {
    let saidasQtd = 0;
    let saidasVal = 0;
    let entradasQtd = 0;
    let entradasVal = 0;
    for (const m of filtered) {
      if (m.type === 'saida') {
        saidasQtd += m.quantity;
        saidasVal += m.unit_cost * m.quantity;
      } else if (m.type === 'entrada') {
        entradasQtd += m.quantity;
        entradasVal += m.unit_cost * m.quantity;
      }
    }
    return { saidasQtd, saidasVal, entradasQtd, entradasVal };
  }, [filtered]);

  if (!item) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Histórico — ${item.name}`} size="xl">
      <div className="space-y-5 p-4">
        {/* Cabeçalho do item e dados gerais */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/60 border border-white/10 rounded-2xl p-4 text-center">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">Saldo Atual</span>
            <span className="text-xl font-black text-white italic">{item.quantity} {item.unit}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">Preço Unitário</span>
            <span className="text-xl font-black text-white italic">{brl(item.price_per_unit)}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-orange-400 font-bold block">Saídas (Período)</span>
            <span className="text-xl font-black text-orange-400 italic">-{stats.saidasQtd} {item.unit}</span>
            <span className="text-[10px] text-slate-400 block">{brl(stats.saidasVal)}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold block">Entradas (Período)</span>
            <span className="text-xl font-black text-emerald-400 italic">+{stats.entradasQtd} {item.unit}</span>
            <span className="text-[10px] text-slate-400 block">{brl(stats.entradasVal)}</span>
          </div>
        </div>

        {/* Filtro de Período para o Histórico */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5 border border-white/10 p-3 rounded-xl">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-orange-500" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-300">Filtrar por Período:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={periodType}
              onChange={e => setPeriodType(e.target.value as PeriodType)}
              className="bg-slate-900 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white font-bold"
            >
              {PERIOD_OPTIONS.map(opt => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
            {periodType === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={e => setCustomStart(e.target.value)}
                  className="bg-slate-900 border border-white/20 rounded-xl px-2 py-1 text-xs text-white"
                />
                <span className="text-slate-400 text-xs">até</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={e => setCustomEnd(e.target.value)}
                  className="bg-slate-900 border border-white/20 rounded-xl px-2 py-1 text-xs text-white"
                />
              </div>
            )}
          </div>
        </div>

        {/* Tabela Paginada */}
        <MovementsTable movements={filtered} onPrint={onPrint} defaultPageSize={5} />
      </div>
    </Modal>
  );
}
