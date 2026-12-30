const fs = require('fs');

const filePath = 'src/components/NovoOrcamento.tsx';
let content = fs.readFileSync(filePath, 'utf8');
const isCRLF = content.includes('\r\n');
let norm = content.replace(/\r\n/g, '\n');

// 1. serviceSchema:
const targetSchema = `const serviceSchema = z.object({
  client_id: z.number().min(1, 'Selecione um cliente'),
  team_member_id: z.string().nullable().optional(),
  type: z.enum(['limpeza', 'lavagem', 'coleta_entrega', 'impermeabilizacao']),
  scheduled_at_date: z.string().optional(),
  scheduled_at_time: z.string().optional(),
  duration: z.number().min(1, 'A duração mínima é 1 hora').optional(),
  save_as_orcamento: z.boolean(),
  items: z.array(z.object({
    description: z.string().min(1, 'Descrição obrigatória'),
    type: z.string().min(1, 'Tipo obrigatório'),
    fabric_type: z.string().optional(),
    width: z.union([z.string(), z.number()]).optional(),
    length: z.union([z.string(), z.number()]).optional(),
    dirt_level: z.enum(['baixo', 'medio', 'alto']),
    price: z.number().min(0, 'Valor deve ser zero ou maior'),
    observations: z.string().optional()
  })).min(1, 'Adicione ao menos um item'),
  discount: z.number().nullable().optional(),
  travel_fee: z.number().min(0, 'Taxa de deslocamento deve ser zero ou maior').nullable().optional(),
  internal_notes: z.string().optional(),
  technician_notes: z.string().optional(),
});`;

const repSchema = `const serviceSchema = z.object({
  client_id: z.number().min(1, 'Selecione um cliente'),
  team_member_id: z.string().nullable().optional(),
  type: z.enum(['limpeza', 'lavagem', 'coleta_entrega', 'impermeabilizacao']).optional(),
  scheduled_at_date: z.string().optional(),
  scheduled_at_time: z.string().optional(),
  duration: z.number().min(1, 'A duração mínima é 1 hora').optional(),
  save_as_orcamento: z.boolean(),
  items: z.array(z.object({
    description: z.string().min(1, 'Descrição obrigatória'),
    type: z.string().min(1, 'Tipo obrigatório'),
    service_type: z.enum(['limpeza', 'lavagem', 'coleta_entrega', 'impermeabilizacao']).optional(),
    fabric_type: z.string().optional(),
    width: z.union([z.string(), z.number()]).optional(),
    length: z.union([z.string(), z.number()]).optional(),
    dirt_level: z.string().optional(),
    price: z.number().min(0, 'Valor deve ser zero ou maior'),
    observations: z.string().optional()
  })).min(1, 'Adicione ao menos um item'),
  discount: z.number().nullable().optional(),
  travel_fee: z.number().min(0, 'Taxa de deslocamento deve ser zero ou maior').nullable().optional(),
  internal_notes: z.string().optional(),
  technician_notes: z.string().optional(),
});`;

// 2. defaultValues:
const targetDefaults = `    defaultValues: {
      client_id: initialClient?.id || initialService?.client_id || undefined,
      type: initialService?.type || (isTapeteMode ? 'lavagem' : 'limpeza'),
      items: initialService?.items || [{ description: '', type: isTapeteMode ? 'tapete' : 'estofado', dirt_level: 'medio', price: 0, width: '', length: '', fabric_type: '', observations: '' }],
      discount: initialService?.discount || 0,`;

const repDefaults = `    defaultValues: {
      client_id: initialClient?.id || initialService?.client_id || undefined,
      type: initialService?.type || (isTapeteMode ? 'lavagem' : 'limpeza'),
      items: initialService?.items?.map(it => ({
        description: it.description || '',
        type: it.type || (isTapeteMode ? 'tapete' : 'estofado'),
        service_type: ((it as any).service_type || initialService?.type || (isTapeteMode ? 'lavagem' : 'limpeza')) as any,
        dirt_level: it.dirt_level || 'medio',
        price: it.price || 0,
        width: it.width !== undefined ? String(it.width) : '',
        length: it.length !== undefined ? String(it.length) : '',
        fabric_type: it.fabric_type || '',
        observations: it.observations || ''
      })) || [{ 
        description: '', 
        type: isTapeteMode ? 'tapete' : 'estofado', 
        service_type: isTapeteMode ? 'lavagem' : 'limpeza',
        dirt_level: 'medio', 
        price: 0, 
        width: '', 
        length: '', 
        fabric_type: '', 
        observations: '' 
      }],
      discount: initialService?.discount || 0,`;

// 3. getPriceSuggestion:
const targetSuggest = `  const getPriceSuggestion = (index: number) => {
    const item = watchedItems[index];
    const history = services.flatMap(s => s.items);
    const suggestion = suggestPrice(history, item.type, item.dirt_level);
    if (suggestion.avg > 0) {
      setValue(\`items.\${index}.price\`, suggestion.avg);
    }
  };`;

const repSuggest = `  const getPriceSuggestion = (index: number) => {
    const item = watchedItems[index];
    const history = services.flatMap(s => s.items);
    const suggestion = suggestPrice(history, item.type, item.dirt_level, item.service_type);
    if (suggestion.avg > 0) {
      setValue(\`items.\${index}.price\`, suggestion.avg);
    }
  };`;

// 4. mappedItems & onSubmit:
const targetMapped = `    const mappedItems = data.items.map(i => ({
      id: (i as any).id || Math.random().toString(36).substr(2, 9),
      description: i.description || 'Serviço de limpeza padrão',
      type: i.type,
      fabric_type: i.fabric_type || 'Geral',
      dirt_level: i.dirt_level,
      price: Number(i.price || 0),
      width: i.width ? parseFloat(String(i.width).replace(',', '.')) : undefined,
      length: i.length ? parseFloat(String(i.length).replace(',', '.')) : undefined,
      observations: i.observations || ''
    }));

    if (initialService && !duplicateAsNew) {
      await updateService(Number(initialService.id), {
        client_id: data.client_id,
        team_member_id: !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined,
        type: data.type,
        items: mappedItems,`;

const repMapped = `    const primaryServiceType = (data.items.find(i => i.service_type)?.service_type || data.items[0]?.service_type || (isTapeteMode ? 'lavagem' : 'limpeza')) as ServiceType;

    const mappedItems = data.items.map(i => ({
      id: (i as any).id || Math.random().toString(36).substr(2, 9),
      description: i.description || 'Serviço de limpeza padrão',
      type: i.type,
      service_type: (i.service_type as any) || (i.type === 'tapete' ? 'lavagem' : 'limpeza'),
      fabric_type: i.fabric_type || 'Geral',
      dirt_level: (i.dirt_level as any) || 'medio',
      price: Number(i.price || 0),
      width: i.width ? parseFloat(String(i.width).replace(',', '.')) : undefined,
      length: i.length ? parseFloat(String(i.length).replace(',', '.')) : undefined,
      observations: i.observations || ''
    }));

    if (initialService && !duplicateAsNew) {
      await updateService(Number(initialService.id), {
        client_id: data.client_id,
        team_member_id: !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined,
        type: primaryServiceType,
        items: mappedItems,`;

const targetAddService = `      await addService({
        client_id: data.client_id,
        team_member_id: !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined,
        type: data.type,
        items: mappedItems,`;

const repAddService = `      await addService({
        client_id: data.client_id,
        team_member_id: !isOrcamento && data.team_member_id ? Number(data.team_member_id) : undefined,
        type: primaryServiceType,
        items: mappedItems,`;

// 5. Header grid (Tipo de Serviço):
const targetHeaderGrid = `      <div className={cn("grid gap-2.5 sm:gap-4", isTapeteMode ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2")}>
        {!isTapeteMode && (
          <div className="space-y-1">
            <label className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 ">Tipo de Serviço</label>
            <select 
              {...register('type')} 
              className="w-full rounded-lg border border-white/20 bg-white dark:bg-slate-800/80 backdrop-blur-md px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm focus:border-blue-900 focus:ring-2 focus:ring-blue-900/20 "
            >
              <option value="limpeza">Limpeza</option>
              <option value="lavagem">Lavagem de Tapete</option>
              <option value="coleta_entrega">Coleta/Entrega</option>
              <option value="impermeabilizacao">Impermeabilização (Blindagem)</option>
            </select>
          </div>
        )}
        
        <div className="flex flex-col gap-1.5 justify-end">
          {!onlyOrcamento && !watch('save_as_orcamento') && (
            <div className="flex gap-2 items-end">
              <div className={cn("flex flex-1 gap-2", isEditingScheduled && "hidden")}>
                <Input label="Data" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('scheduled_at_date')} error={errors.scheduled_at_date?.message} />
                <Input label="Hora" type="time" {...register('scheduled_at_time')} error={errors.scheduled_at_time?.message} />
              </div>
              {isEditingScheduled && (
                <div className="flex-1 flex flex-col justify-center px-3 py-1.5 bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-xl h-[42px] sm:h-[46px]">
                  <span className="text-xs font-black text-blue-300 uppercase tracking-widest leading-none">Agendamento Mantido</span>
                  <span className="text-xs sm:text-sm font-black text-white leading-tight">{format(new Date(initialService!.scheduled_at), "dd/MM 'às' HH:mm")}</span>
                </div>
              )}
              <div className={cn("w-20", isEditingScheduled && "w-24")}>
                 <NumericInput label="Duração (h)" inputMode="numeric" {...register('duration', { valueAsNumber: true })} error={errors.duration?.message} />
              </div>
            </div>
          )}
        </div>
      </div>`;

const repHeaderGrid = `      {!onlyOrcamento && !watch('save_as_orcamento') && (
        <div className="flex gap-2 items-end">
          <div className={cn("flex flex-1 gap-2", isEditingScheduled && "hidden")}>
            <Input label="Data" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('scheduled_at_date')} error={errors.scheduled_at_date?.message} />
            <Input label="Hora" type="time" {...register('scheduled_at_time')} error={errors.scheduled_at_time?.message} />
          </div>
          {isEditingScheduled && (
            <div className="flex-1 flex flex-col justify-center px-3 py-1.5 bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-xl h-[42px] sm:h-[46px]">
              <span className="text-xs font-black text-blue-300 uppercase tracking-widest leading-none">Agendamento Mantido</span>
              <span className="text-xs sm:text-sm font-black text-white leading-tight">{format(new Date(initialService!.scheduled_at), "dd/MM 'às' HH:mm")}</span>
            </div>
          )}
          <div className={cn("w-20", isEditingScheduled && "w-24")}>
             <NumericInput label="Duração (h)" inputMode="numeric" {...register('duration', { valueAsNumber: true })} error={errors.duration?.message} />
          </div>
        </div>
      )}`;

// 6. append button:
const targetAppend = `<Button type="button" variant="outline" size="sm" onClick={() => append({ description: '', type: (isTapeteMode || watchedType === 'coleta_entrega' || watchedType === 'lavagem') ? 'tapete' : 'estofado', dirt_level: 'medio', price: 0, observations: '', width: '', length: '', fabric_type: '' })} className="h-8 text-xs py-1">`;

const repAppend = `<Button type="button" variant="outline" size="sm" onClick={() => append({ description: '', type: (isTapeteMode || watchedItems[0]?.service_type === 'lavagem' || watchedItems[0]?.service_type === 'coleta_entrega') ? 'tapete' : 'estofado', service_type: watchedItems[0]?.service_type || (isTapeteMode ? 'lavagem' : 'limpeza'), dirt_level: 'medio', price: 0, observations: '', width: '', length: '', fabric_type: '' })} className="h-8 text-xs py-1">`;

// 7. Sujeira -> Tipo de Serviço in items:
const targetSujeira = `                <div className="space-y-0.5">
                  <label className="text-xs uppercase font-bold text-slate-700 dark:text-slate-300">Sujeira</label>
                  <select 
                    {...register(\`items.\${index}.dirt_level\` as const)} 
                    className="w-full text-xs bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg h-7 px-1 text-slate-200"
                  >
                    <option value="baixo">Baixo</option>
                    <option value="medio">Médio</option>
                    <option value="alto">Alto</option>
                  </select>
                </div>`;

const repSujeira = `                <div className="space-y-0.5">
                  <label className="text-xs uppercase font-bold text-slate-700 dark:text-slate-300">Tipo de Serviço</label>
                  <select 
                    {...register(\`items.\${index}.service_type\` as const)} 
                    className="w-full text-xs bg-white dark:bg-slate-800/80 backdrop-blur-md border border-white/20 rounded-lg h-7 px-1 text-slate-200"
                  >
                    <option value="limpeza">Limpeza</option>
                    <option value="lavagem">Lavagem de Tapete</option>
                    <option value="coleta_entrega">Coleta/Entrega</option>
                    <option value="impermeabilizacao">Impermeabilização (Blindagem)</option>
                  </select>
                </div>`;

// 8. Warning:
const targetWarning = `{watchedType === 'impermeabilizacao' && watchedItems[index]?.type === 'carpete' && (`;
const repWarning = `{watchedItems[index]?.service_type === 'impermeabilizacao' && watchedItems[index]?.type === 'carpete' && (`;

const checks = [
  { name: 'schema', target: targetSchema, rep: repSchema },
  { name: 'defaults', target: targetDefaults, rep: repDefaults },
  { name: 'suggest', target: targetSuggest, rep: repSuggest },
  { name: 'mapped', target: targetMapped, rep: repMapped },
  { name: 'addService', target: targetAddService, rep: repAddService },
  { name: 'headerGrid', target: targetHeaderGrid, rep: repHeaderGrid },
  { name: 'append', target: targetAppend, rep: repAppend },
  { name: 'sujeira', target: targetSujeira, rep: repSujeira },
  { name: 'warning', target: targetWarning, rep: repWarning }
];

let allOk = true;
for (const c of checks) {
  if (!norm.includes(c.target)) {
    console.error('Target not found for: ' + c.name);
    allOk = false;
  } else {
    norm = norm.replace(c.target, c.rep);
  }
}

if (allOk) {
  let result = norm;
  if (isCRLF) {
    result = result.replace(/\n/g, '\r\n');
  }
  fs.writeFileSync(filePath, result, 'utf8');
  console.log('NovoOrcamento.tsx successfully updated!');
} else {
  console.error('Aborting update due to missing targets.');
  process.exit(1);
}
