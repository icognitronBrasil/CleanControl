const fs = require('fs');
let file = 'src/pages/CRM.tsx';
let content = fs.readFileSync(file, 'utf8');

const newBlock = `<div className="col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
  <div className="flex-[2] w-full space-y-1">
    <label className="block text-sm font-medium text-slate-300">Rua / Logradouro</label>
    <input type="text" placeholder="Ex: Av Paulista" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
  <div className="flex-1 w-full space-y-1">
    <label className="block text-sm font-medium text-slate-300">Número</label>
    <input type="text" placeholder="Nº" value={formData.address_number || ''} onChange={e => setFormData({...formData, address_number: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
  <div className="flex-[1.5] w-full space-y-1">
    <label className="block text-sm font-medium text-slate-300">Complemento</label>
    <input type="text" placeholder="Ex: Sala 1" value={formData.address_complement || ''} onChange={e => setFormData({...formData, address_complement: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
</div>`;

const startToken = '<label className="block text-sm font-medium text-slate-300 mb-1">Endereço Completo</label>';
const idxStart = content.indexOf(startToken);
if(idxStart !== -1) {
    const parentDivStart = content.lastIndexOf('<div', idxStart);
    const divEnd = content.indexOf('</div>', idxStart) + '</div>'.length;
    const block = content.substring(parentDivStart, divEnd);
    content = content.replace(block, newBlock);
    fs.writeFileSync(file, content, 'utf8');
    console.log('CRM fixed properly.');
} else {
    console.log('CRM startToken not found');
}
