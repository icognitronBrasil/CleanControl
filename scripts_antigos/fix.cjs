const fs = require('fs');

const path = 'c:\\Users\\55519\\Desktop\\CLEANCONTROL\\cleancontrol-fase-2\\src\\pages\\Agenda.tsx';
let content = fs.readFileSync(path, 'utf8');

const startStr = "const handleSendWhatsApp = (service: any) => {";
const endStr = "  className=\"sr-only peer\"";

const startIndex = content.indexOf(startStr);
const endIndex = content.indexOf(endStr);

if (startIndex === -1 || endIndex === -1) {
  console.log("Could not find start or end strings.");
  process.exit(1);
}

// go back to find `  type="checkbox"` before endStr
const actualEndIndex = content.lastIndexOf('type="checkbox"', endIndex) - 2; // -2 to include spaces

const correctCode = `const handleSendWhatsApp = (service: any) => {
 const client = clients.find(c => c.id === service.client_id);
 if (!client) return;
 const technician = team.find(t => t.id === service.team_member_id) || null;
 setWhatsAppModalService(service);
 setWhatsAppModalClient(client);
 setWhatsAppModalTechnician(technician);
 setWhatsAppModalOpen(true);
 };

 const handleCopyMessage = (service: any) => {
 const message = getConfirmationMessage(service);
 navigator.clipboard.writeText(message);
 setCopiedServiceId(service.id);
 setTimeout(() => setCopiedServiceId(null), 2000);
 };

 return (
 <motion.div 
 variants={container}
 initial="hidden"
 animate="show"
 className={cn(
 "p-4 lg:p-6",
 (view === 'month' || view === 'day') ? "lg:h-[calc(100vh-120px)] lg:flex lg:flex-col lg:overflow-hidden" : ""
 )}
 >
 <style>{\`
 @keyframes blink-accent {
 0%, 50%, 100% {
 background-color: rgba(59, 130, 246, 0.08);
 box-shadow: 0 0 12px 2px rgba(59, 130, 246, 0.2);
 border-color: #3b82f6;
 }
 }
 .animate-blink-day {
 animation: blink-accent 1s ease-in-out infinite;
 }
 \`}</style>

 {/* Sticky Header Container (Header + Controls) */}
 <div 
   className={cn(
     "sticky z-40 bg-[#020617]/95 backdrop-blur-2xl -mt-4 lg:-mt-6 pt-4 lg:pt-6 pb-2 -mx-4 lg:-mx-6 px-4 lg:px-6 border-b border-white/10 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] transition-all duration-300",
     view === 'month' ? "mb-2 md:mb-3" : "mb-3 md:mb-4"
   )}
   style={{ top: \`\${headerHeight}px\` }}
 >
  <div className="space-y-2">
   {/* Page Header */}
   <motion.div 
    variants={item} 
    className={cn(
    "flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10",
    view === 'month' ? "pb-2" : "pb-3"
    )}
    >
    <div className="flex items-center gap-3 shrink-0">
      <div className="p-2 bg-gradient-to-br from-emerald-400 to-blue-600 rounded-xl shadow-lg shadow-emerald-500/30">
        <CalendarIcon className="size-5 md:size-6 text-white" strokeWidth={2.5} />
      </div>
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
          Agenda <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-blue-600">Flow</span>
        </h1>
        <p className="text-slate-300 font-bold text-xs mt-0.5 hidden lg:block italic">Controle total dos seus compromissos e serviços.</p>
      </div>
    </div>
    
    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto z-10">
      <Button 
        variant="primary" 
        className="w-full sm:w-auto bg-blue-900 shadow-xl shadow-blue-900/20 active:scale-95 transition-all py-2.5 px-4 text-xs uppercase italic font-black relative overflow-visible shrink-0"
        onClick={() => setIsFilaColetasOpen(true)}
      >
        <MapPin size={16} className="mr-1.5" />
        Fila de Coletas
        {pendingColetas.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-900/200 text-white text-[9px] font-black w-5 h-5 flex items-center justify-center rounded-full animate-pulse shadow-sm z-20">
            {pendingColetas.length}
          </span>
        )}
      </Button>
      <Button 
        variant="primary" 
        className="w-full sm:w-auto bg-emerald-600 shadow-xl shadow-emerald-600/20 active:scale-95 transition-all py-2.5 px-4 text-xs uppercase italic font-black relative overflow-visible shrink-0"
        onClick={() => setIsLavanderiaOpen(true)}
      >
        <Clock size={16} className="mr-1.5" />
        Na Lavanderia
        {laundryServices.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-amber-900/200 text-white text-[9px] font-black w-5 h-5 flex items-center justify-center rounded-full shadow-sm z-20">
            {laundryServices.length}
          </span>
        )}
      </Button>
    </div>
    </motion.div>

  {/* Calendar Controls */}
  <motion.div variants={item} className="bg-slate-900/40 backdrop-blur-md p-2 md:p-3 rounded-xl md:rounded-2xl border border-white/10 flex flex-col lg:flex-row justify-between items-center gap-4 shadow-sm">
  <div className="flex items-center gap-2 md:gap-4 w-full lg:w-auto justify-between lg:justify-start">
  <button 
  onClick={() => {
  if (view === 'day') setAgendaDate(subDays(currentDate, 1));
  else if (view === 'week') setAgendaDate(subDays(currentDate, 7));
  else setAgendaDate(subDays(startOfMonth(currentDate), 1));
  }} 
  className="p-2 md:p-3 bg-slate-900/40 backdrop-blur-md hover:bg-white/10 hover:text-white rounded-xl md:rounded-2xl transition-all shadow-[0_4px_10px_rgba(0,0,0,0.05)] active:scale-95 text-slate-200 border border-white/10 group"
  >
  <ChevronLeft className="size-5 md:size-7 group-hover:-translate-x-1 transition-transform" />
  </button>
  <div className={cn(
  "flex flex-col items-center min-w-0 flex-1 lg:min-w-[300px] p-2 md:p-3 rounded-xl bg-slate-900/40 backdrop-blur-md border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all",
  highlightedDate && isSameDay(currentDate, highlightedDate) && view === 'day' && "animate-blink-day ring-2 ring-blue-500/50"
  )}>
  <span id="agenda-date-text" className="text-lg md:text-[1.35rem] font-black capitalize italic text-white tracking-tight truncate w-full text-center mb-1">
  {view === 'day' 
  ? format(currentDate, "EEEE, d 'de' MMMM", { locale: ptBR })
  : view === 'week'
  ? \`\${format(startOfWeek(currentDate, { locale: ptBR }), "d")} - \${format(endOfWeek(currentDate, { locale: ptBR }), "d 'de' MMMM", { locale: ptBR })}\`
  : format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })
  }
  </span>
  <span className={cn(
    "text-[10px] md:text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full",
    currentServices.length > 0 ? "bg-emerald-900/40 text-emerald-300 border border-emerald-500/30" : "bg-white/10 text-slate-300 border border-white/10"
  )}>
    {currentServices.length} ordens encontradas
  </span>
  </div>
  <button 
  onClick={() => {
  if (view === 'day') setAgendaDate(addDays(currentDate, 1));
  else if (view === 'week') setAgendaDate(addDays(currentDate, 7));
  else setAgendaDate(addDays(endOfMonth(currentDate), 1));
  }} 
  className="p-2 md:p-3 bg-slate-900/40 backdrop-blur-md hover:bg-white/10 hover:text-white rounded-xl md:rounded-2xl transition-all shadow-[0_4px_10px_rgba(0,0,0,0.05)] active:scale-95 text-slate-200 border border-white/10 group"
  >
  <ChevronRight className="size-5 md:size-7 group-hover:translate-x-1 transition-transform" />
  </button>
  </div>
  
  <div className="flex bg-slate-800/50 p-1.5 md:p-2 rounded-xl md:rounded-2xl shadow-inner border border-white/10 w-full lg:w-auto gap-1">
  <button 
  onClick={() => setAgendaView('day')}
  className={cn("flex-1 lg:px-8 py-2.5 md:py-3 text-[11px] md:text-xs font-black uppercase tracking-widest italic rounded-lg md:rounded-xl transition-all", view === 'day' ? "bg-slate-900/40 backdrop-blur-md text-blue-300 shadow-md border-b-2 border-blue-600" : "hover:bg-white/10 text-slate-300 ")}
  >Dia</button>
  <button 
  onClick={() => setAgendaView('week')}
  className={cn("flex-1 lg:px-8 py-2.5 md:py-3 text-[11px] md:text-xs font-black uppercase tracking-widest italic rounded-lg md:rounded-xl transition-all", view === 'week' ? "bg-slate-900/40 backdrop-blur-md text-blue-300 shadow-md border-b-2 border-blue-600" : "hover:bg-white/10 text-slate-300 ")}
  >Semana</button>
  <button 
  onClick={() => setAgendaView('month')}
  className={cn("flex-1 lg:px-8 py-2.5 md:py-3 text-[11px] md:text-xs font-black uppercase tracking-widest italic rounded-lg md:rounded-xl transition-all", view === 'month' ? "bg-slate-900/40 backdrop-blur-md text-blue-300 shadow-md border-b-2 border-blue-600" : "hover:bg-white/10 text-slate-300 ")}
  >Mês</button>
  </div>
  </motion.div>
  </div>
 </div>
 {/* Services List / Timeline */}
 <div className={cn(
 "space-y-4",
 (view === 'month' || view === 'day') ? "lg:flex-grow lg:flex lg:flex-col lg:overflow-hidden min-h-0 lg:space-y-0" : ""
 )}>
 {view === 'day' ? (
  <div className="bg-slate-900/40 backdrop-blur-md lg:rounded-[2rem] rounded-2xl border border-white/10 shadow-2xl shadow-black/50 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col lg:flex-grow lg:min-h-0">
  {/* Header com Toggle para Horários Especiais */}
  <div className="bg-slate-800/40 px-4 py-3 border-b border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
  <div className="flex items-center gap-3">
  <div className="p-2 bg-blue-900/40 rounded-lg">
    <Clock className="text-blue-300 size-5" strokeWidth={2.5} />
  </div>
  <h3 className="font-black text-[13px] uppercase tracking-widest text-slate-200 ">Cronograma de Atendimentos</h3>
  </div>
  
  <label className="relative inline-flex items-center cursor-pointer group">
  <input 
`;

const newContent = content.substring(0, startIndex) + correctCode + content.substring(actualEndIndex);
fs.writeFileSync(path, newContent, 'utf8');
console.log("Successfully patched Agenda.tsx");
