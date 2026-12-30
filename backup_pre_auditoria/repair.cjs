const fs = require('fs');
const path = 'c:\\Users\\55519\\Desktop\\CLEANCONTROL\\cleancontrol-fase-2\\src\\pages\\Agenda.tsx';
let content = fs.readFileSync(path, 'utf8');
const lines = content.split('\n');

const toReplace = `  {(service.status === 'retrabalho' || (service.status === 'agendado' && isRework)) && (
  <div className="absolute top-1 right-1">
  <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping" />
  </div>
  )}
  </div>
  );
  })
  ) : (
  <div className="h-full flex items-center justify-center opacity-20 py-10">
  <CalendarIcon size={24} />
  </div>
  )}
  </div>
  
  <button 
  onClick={() => {
  setAgendaDate(day);
  setAgendaView('day');
  }}
  className="text-[9px] font-bold text-center py-2 text-slate-400 hover:text-blue-600 uppercase tracking-widest"
  >
  Ver Detalhes
  </button>
  </div>
  );
  })}
  </div>
  ) : (
  <>
  {/* Monthly Grid View - Responsive Optimization */}
  <div className={cn(
  "bg-white border border-slate-200 rounded-2xl md:rounded-[2.5rem] overflow-hidden shadow-sm",
  view === 'month' ? "lg:flex-grow lg:flex lg:flex-col lg:overflow-hidden min-h-0" : ""
  )}>
  <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200 shrink-0">
  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, i) => (
  <div key={i} className="p-2 md:p-3 text-center text-[8px] md:text-[10px] font-black uppercase text-slate-400">
  <span className="hidden md:inline">{day}</span>
  <span className="md:hidden">{day.charAt(0)}</span>
  </div>
  ))}
  </div>
  <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 border-l border-t border-transparent lg:flex-grow lg:auto-rows-[minmax(120px,auto)]">
  {eachDayOfInterval({
  start: startOfWeek(startOfMonth(currentDate), { locale: ptBR }),
  end: endOfWeek(endOfMonth(currentDate), { locale: ptBR })
  }).map((day, idx) => {
  const dayServices = getDayServices(day);
  const isToday = isSameDay(day, new Date());
  const isCurrentMonth = day.getMonth() === currentDate.getMonth();
  
  return (
  <div 
  key={idx} 
  className={cn(
  "min-h-[70px] md:min-h-[120px] lg:min-h-[120px] lg:h-auto p-1 md:p-2 bg-white flex flex-col gap-1 transition-all hover:bg-slate-50 group relative cursor-pointer",
  !isCurrentMonth && "opacity-20 grayscale",
  isToday && "bg-blue-50/30 ",
  highlightedDate && isSameDay(day, highlightedDate) && "animate-blink-day ring-4 ring-blue-500 rounded-2xl z-10"
  )}
  onClick={() => {
  setAgendaDate(day);
  setAgendaView('day');
  }}
  >
  <div className="flex justify-between items-center mb-0.5 md:mb-1">
  <span className={cn(
  "text-xs md:text-sm font-black w-5 h-5 md:w-7 md:h-7 flex items-center justify-center rounded-lg",
  isCurrentMonth ? "text-slate-900 " : "text-slate-300 ",
  isToday && "bg-blue-900 text-white shadow-lg shadow-blue-500/20"
  )}>
  {format(day, 'd')}
  </span>
  {dayServices.length > 0 && (
  <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-blue-900 md:hidden" />
  )}
  </div>`;

const newLines = [...lines.slice(0, 806), ...toReplace.split('\n'), ...lines.slice(829)];
fs.writeFileSync(path, newLines.join('\n'));
console.log('Fixed Agenda.tsx');
