const fs = require('fs');

function fixClientes() {
  let file = 'src/pages/Clientes.tsx';
  let content = fs.readFileSync(file, 'utf8');

  const oldBlock = /<div className="md:col-span-2 space-y-2">\s*<label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Endereço \(Rua, Número, Complemento\)<\/label>\s*<div className="flex flex-col sm:flex-row gap-2 sm:items-start">\s*<div className="flex-\[2\] w-full">\s*<Input \{\.\.\.register\('address'\)\} error=\{errors\.address\?\.message\} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Logradouro \(Ex: Av Paulista\)" \/>\s*<\/div>\s*<div className="flex-1 w-full">\s*<Input id="address_number_input" \{\.\.\.register\('address_number'\)\} error=\{errors\.address_number\?\.message\} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Nº" \/>\s*<\/div>\s*<div className="flex-1 w-full">\s*<Input \{\.\.\.register\('address_complement'\)\} error=\{errors\.address_complement\?\.message\} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Comp\." \/>\s*<\/div>\s*<a/g;

  const newBlock = `<div className="md:col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
 <div className="flex-[2] w-full space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Rua / Logradouro</label>
 <Input {...register('address')} error={errors.address?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Ex: Av Paulista" />
 </div>
 <div className="flex-1 w-full space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Número</label>
 <Input id="address_number_input" {...register('address_number')} error={errors.address_number?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Nº" />
 </div>
 <div className="flex-1 w-full space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Complemento</label>
 <Input {...register('address_complement')} error={errors.address_complement?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Ex: Apto 10" />
 </div>
 <div className="w-full sm:w-auto space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic invisible hidden sm:block">&nbsp;</label>
 <a`;

  if (oldBlock.test(content)) {
    content = content.replace(oldBlock, newBlock);
    fs.writeFileSync(file, content, 'utf8');
    console.log('Clientes fixed.');
  } else {
    console.log('Clientes not matched.');
  }
}

function fixEquipe() {
  let file = 'src/pages/Equipe.tsx';
  let content = fs.readFileSync(file, 'utf8');

  const oldBlock = /<div className="space-y-1\.5 md:col-span-2">\s*<label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1\.5 italic">Endereço Residencial<\/label>\s*<div className="flex gap-2">\s*<Input \{\.\.\.register\('address'\)\} className="py-2\.5 rounded-xl font-bold italic shadow-sm flex-\[2\]" placeholder="Logradouro" \/>\s*<Input \{\.\.\.register\('address_number'\)\} className="py-2\.5 rounded-xl font-bold italic shadow-sm flex-1" placeholder="Nº" \/>\s*<Input \{\.\.\.register\('address_complement'\)\} className="py-2\.5 rounded-xl font-bold italic shadow-sm flex-1" placeholder="Comp\." \/>\s*<\/div>\s*<\/div>/g;

  const newBlock = `<div className="md:col-span-2 flex flex-col sm:flex-row gap-4 sm:gap-2">
 <div className="flex-[2] w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Rua / Logradouro</label>
 <Input {...register('address')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Logradouro" />
 </div>
 <div className="flex-1 w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Número</label>
 <Input {...register('address_number')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Nº" />
 </div>
 <div className="flex-1 w-full space-y-1.5">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Complemento</label>
 <Input {...register('address_complement')} className="py-2.5 rounded-xl font-bold italic shadow-sm w-full" placeholder="Comp." />
 </div>
</div>`;

  if (oldBlock.test(content)) {
    content = content.replace(oldBlock, newBlock);
    fs.writeFileSync(file, content, 'utf8');
    console.log('Equipe fixed.');
  } else {
    console.log('Equipe not matched.');
  }
}

function fixCRM() {
  let file = 'src/pages/CRM.tsx';
  let content = fs.readFileSync(file, 'utf8');

  const oldBlock = /<label className="block text-sm font-medium text-slate-300 mb-1">Endereço \(Rua, Nº, Comp\)<\/label>\s*<div className="flex gap-2">\s*<input type="text" placeholder="Rua" value=\{formData\.address \|\| ''\} onChange=\{e => setFormData\(\{\.\.\.formData, address: e\.target\.value\}\)\} className="w-full flex-\[2\] bg-slate-900 border border-white\/20 rounded-xl px-4 py-2 text-white" \/>\s*<input type="text" placeholder="Nº" value=\{formData\.address_number \|\| ''\} onChange=\{e => setFormData\(\{\.\.\.formData, address_number: e\.target\.value\}\)\} className="w-full flex-1 bg-slate-900 border border-white\/20 rounded-xl px-4 py-2 text-white" \/>\s*<input type="text" placeholder="Comp" value=\{formData\.address_complement \|\| ''\} onChange=\{e => setFormData\(\{\.\.\.formData, address_complement: e\.target\.value\}\)\} className="w-full flex-1 bg-slate-900 border border-white\/20 rounded-xl px-4 py-2 text-white" \/>\s*<\/div>/g;

  const newBlock = `<div className="flex flex-col sm:flex-row gap-4 sm:gap-2">
  <div className="flex-[2] w-full">
    <label className="block text-sm font-medium text-slate-300 mb-1">Rua / Logradouro</label>
    <input type="text" placeholder="Rua" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
  <div className="flex-1 w-full">
    <label className="block text-sm font-medium text-slate-300 mb-1">Número</label>
    <input type="text" placeholder="Nº" value={formData.address_number || ''} onChange={e => setFormData({...formData, address_number: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
  <div className="flex-1 w-full">
    <label className="block text-sm font-medium text-slate-300 mb-1">Complemento</label>
    <input type="text" placeholder="Comp" value={formData.address_complement || ''} onChange={e => setFormData({...formData, address_complement: e.target.value})} className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
  </div>
</div>`;

  if (oldBlock.test(content)) {
    content = content.replace(oldBlock, newBlock);
    fs.writeFileSync(file, content, 'utf8');
    console.log('CRM fixed.');
  } else {
    console.log('CRM not matched.');
  }
}

fixClientes();
fixEquipe();
fixCRM();
