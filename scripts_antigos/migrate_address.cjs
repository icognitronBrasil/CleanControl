const fs = require('fs');

function updateTypes() {
  let file = 'src/types/index.ts';
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/  address: string;\r?\n(?! *address_number)/g, '  address: string;\n  address_number?: string;\n  address_complement?: string;\n');
  content = content.replace(/  address\?: string;\r?\n(?! *address_number)/g, '  address?: string;\n  address_number?: string;\n  address_complement?: string;\n');
  fs.writeFileSync(file, content, 'utf8');
  console.log('Types updated.');
}

function updateClientes() {
  let file = 'src/pages/Clientes.tsx';
  let content = fs.readFileSync(file, 'utf8');
  
  // Zod schema
  content = content.replace(/address: z.string\(\).optional\(\).or\(z.literal\(''\)\),/, `address: z.string().optional().or(z.literal('')),
  address_number: z.string().optional().or(z.literal('')),
  address_complement: z.string().optional().or(z.literal('')),`);

  // Default values
  content = content.replace(/address: '',/, `address: '',
      address_number: '',
      address_complement: '',`);

  // Edit value setting
  content = content.replace(/setValue\('address', client\.address \|\| ''\);/, `setValue('address', client.address || '');
      setValue('address_number', client.address_number || '');
      setValue('address_complement', client.address_complement || '');`);
      
  // Lead filling
  content = content.replace(/if \(lead.address\) setValue\('address', lead.address\);/, `if (lead.address) setValue('address', lead.address);
            if (lead.address_number) setValue('address_number', lead.address_number);
            if (lead.address_complement) setValue('address_complement', lead.address_complement);`);

  // Watchers
  content = content.replace(/const watchAddress = watch\('address'\);/, `const watchAddress = watch('address');
  const watchAddressNumber = watch('address_number');`);

  // Query parts
  content = content.replace(/return \[watchAddress, watchBairro, watchCidade\]\.filter\(p => p && p.trim\(\) !== ''\);/g, `return [watchAddress, watchAddressNumber, watchBairro, watchCidade].filter(p => p && p.trim() !== '');`);
  content = content.replace(/}, \[watchAddress, watchBairro, watchCidade\]\);/g, `}, [watchAddress, watchAddressNumber, watchBairro, watchCidade]);`);

  // Table display
  content = content.replace(/\{client.address\}/, `{client.address}{client.address_number ? ', ' + client.address_number : ''}{client.address_complement ? ' - ' + client.address_complement : ''}`);

  // Fetch CEP focus
  content = content.replace(/if \(data\.logradouro\) setValue\('address', data\.logradouro\);/, `if (data.logradouro) setValue('address', data.logradouro);
            if (data.complemento) setValue('address_complement', data.complemento);
            setTimeout(() => document.getElementById('address_number_input')?.focus(), 100);`);

  // Form Inputs
  const formInputNew = `<div className="md:col-span-2 space-y-2">
 <label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-2 italic">Endereço (Rua, Número, Complemento)</label>
 <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
 <div className="flex-[2] w-full">
 <Input {...register('address')} error={errors.address?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Logradouro (Ex: Av Paulista)" />
 </div>
 <div className="flex-1 w-full">
 <Input id="address_number_input" {...register('address_number')} error={errors.address_number?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Nº" />
 </div>
 <div className="flex-1 w-full">
 <Input {...register('address_complement')} error={errors.address_complement?.message} className="py-6 rounded-2xl font-bold italic w-full" placeholder="Comp." />
 </div>
 <a
 href={mapsUrl}`;

  // Use a softer replace for form inputs in case indentation differs
  content = content.replace(/<div className="md:col-span-2 space-y-2">[\s\S]*?href=\{mapsUrl\}/, formInputNew);

  fs.writeFileSync(file, content, 'utf8');
  console.log('Clientes updated.');
}

function updateEquipe() {
  let file = 'src/pages/Equipe.tsx';
  let content = fs.readFileSync(file, 'utf8');
  
  content = content.replace(/address: z.string\(\).optional\(\),/, `address: z.string().optional(),
  address_number: z.string().optional(),
  address_complement: z.string().optional(),`);

  content = content.replace(/address: '',/, `address: '',
      address_number: '',
      address_complement: '',`);

  content = content.replace(/setValue\('address', member.address \|\| ''\);/, `setValue('address', member.address || '');
      setValue('address_number', member.address_number || '');
      setValue('address_complement', member.address_complement || '');`);

  content = content.replace(/\{member\.address && <p><span className="font-bold text-slate-300">Endereço:<\/span> \{member\.address\}<\/p>\}/, `{member.address && <p><span className="font-bold text-slate-300">Endereço:</span> {member.address}{member.address_number ? ', ' + member.address_number : ''}{member.address_complement ? ' - ' + member.address_complement : ''}</p>}`);
  content = content.replace(/\{member\.address && <p><span className="font-bold">Endereço:<\/span> \{member\.address\}<\/p>\}/, `{member.address && <p><span className="font-bold">Endereço:</span> {member.address}{member.address_number ? ', ' + member.address_number : ''}{member.address_complement ? ' - ' + member.address_complement : ''}</p>}`);

  content = content.replace(/<label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1\.5 italic">Endereço Residencial<\/label>[\s\S]*?<Input \{\.\.\.register\('address'\)\} className="py-2\.5 rounded-xl font-bold italic shadow-sm" placeholder="Rua, Número, Apto \(Ex: Av Paulista, 1000\)" \/>/, `<label className="text-xs font-black uppercase tracking-widest text-slate-300 ml-1.5 italic">Endereço Residencial</label>
 <div className="flex gap-2">
  <Input {...register('address')} className="py-2.5 rounded-xl font-bold italic shadow-sm flex-[2]" placeholder="Logradouro" />
  <Input {...register('address_number')} className="py-2.5 rounded-xl font-bold italic shadow-sm flex-1" placeholder="Nº" />
  <Input {...register('address_complement')} className="py-2.5 rounded-xl font-bold italic shadow-sm flex-1" placeholder="Comp." />
 </div>`);

  content = content.replace(/setValue\('address', data.logradouro \|\| ''\);/, `setValue('address', data.logradouro || '');
            setValue('address_complement', data.complemento || '');`);

  fs.writeFileSync(file, content, 'utf8');
  console.log('Equipe updated.');
}

function updateCRM() {
  let file = 'src/pages/CRM.tsx';
  let content = fs.readFileSync(file, 'utf8');
  
  content = content.replace(/address: ''/, `address: '', address_number: '', address_complement: ''`);
  
  const newCrmInput = `<label className="block text-sm font-medium text-slate-300 mb-1">Endereço (Rua, Nº, Comp)</label>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Rua" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full flex-[2] bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                    <input type="text" placeholder="Nº" value={formData.address_number || ''} onChange={e => setFormData({...formData, address_number: e.target.value})} className="w-full flex-1 bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                    <input type="text" placeholder="Comp" value={formData.address_complement || ''} onChange={e => setFormData({...formData, address_complement: e.target.value})} className="w-full flex-1 bg-slate-900 border border-white/20 rounded-xl px-4 py-2 text-white" />
                  </div>`;
                  
  content = content.replace(/<label className="block text-sm font-medium text-slate-300 mb-1">Endereço Completo<\/label>[\s\S]*?<\/div>\r?\n\s*<div className="md:col-span-2">/g, newCrmInput + '</div>\n                <div className="md:col-span-2">');

  fs.writeFileSync(file, content, 'utf8');
  console.log('CRM updated.');
}

function updateRelatoriosAndWhatsapp() {
  let relFile = 'src/pages/Relatorios.tsx';
  let relContent = fs.readFileSync(relFile, 'utf8');
  relContent = relContent.replace(/c\.address \? `\$\{c\.address\}\$\{c\.bairro \? `\, \$\{c\.bairro\}` : ''\}` : 'Não informado',/, `c.address ? \`\${c.address}\${c.address_number ? ', ' + c.address_number : ''}\${c.address_complement ? ' - ' + c.address_complement : ''}\${c.bairro ? ', ' + c.bairro : ''}\` : 'Não informado',`);
  fs.writeFileSync(relFile, relContent, 'utf8');

  let waFile = 'src/utils/whatsapp.ts';
  let waContent = fs.readFileSync(waFile, 'utf8');
  waContent = waContent.replace(/'\{endereco_cliente\}': client\.address \? `\$\{client\.address\}\$\{client\.bairro \? `\, Bairro \$\{client\.bairro\}` : ''\}\$\{client\.cidade \? `\, \$\{client\.cidade\}` : ''\}\, \$\{client\.cep \|\| ''\}` : '',/, `'{endereco_cliente}': client.address ? \`\${client.address}\${client.address_number ? ', ' + client.address_number : ''}\${client.address_complement ? ' - ' + client.address_complement : ''}\${client.bairro ? ', Bairro ' + client.bairro : ''}\${client.cidade ? ', ' + client.cidade : ''}, \${client.cep || ''}\` : '',`);
  fs.writeFileSync(waFile, waContent, 'utf8');
  
  console.log('Relatorios and WhatsApp updated.');
}

updateTypes();
updateClientes();
updateEquipe();
updateCRM();
updateRelatoriosAndWhatsapp();
