import React from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
 Calendar, Users, DollarSign, BarChart3, Settings, 
 Menu, X, Plus, Search, Bell, Calculator, CloudRain, Sun,
 Smartphone, Package, Briefcase, LayoutDashboard, FileText,
 Star, Sparkles, CheckCircle2, Maximize2, Minimize2,
 Target, Truck, BookOpen, Clock, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatPhone } from '../../utils/formatters';
import { cn } from '../../lib/utils';
import { useSettings } from '../../contexts/SettingsContext';
import { useUI } from '../../contexts/UIContext';
import { useClients } from '../../hooks/useClients';
import { useServices } from '../../hooks/useServices';
import { useTeam } from '../../hooks/useTeam';
import { db } from '../../lib/db';
import { generateHistoryPDFDoc } from '../../utils/pdfGenerator';
import { formatCurrency } from '../../utils/formatters';
import PdfLayoutConfigurator, { PdfConfig } from '../../components/ui/PdfLayoutConfigurator';
import { jsPDF } from 'jspdf';
import { BudgetCountdown } from '../../components/BudgetCountdown';
import { ClientHistoryModal } from '../../components/ClientHistoryModal';
import { NotificationsMenu } from '../../components/NotificationsMenu';
import { Calculator as CalculatorComponent } from '../../components/Calculator';
import NovoOrcamento from '../../components/NovoOrcamento';
import { NovoLeadModal } from '../../components/NovoLeadModal';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import toast, { Toaster } from 'react-hot-toast';
const INITIAL_MENU_ITEMS = [
    { 
      name: 'Dashboard', 
      path: '/', 
      icon: LayoutDashboard,
      colorClass: 'text-sky-400',
      activeGradient: 'bg-sky-500/10 border border-sky-500/20 shadow-sm',
    },
    { 
      name: 'CRM', 
      path: '/crm', 
      icon: Target,
      colorClass: 'text-pink-400',
      activeGradient: 'bg-pink-500/10 border border-pink-500/20 shadow-sm',
    },
    { 
      name: 'Clientes', 
      path: '/clientes', 
      icon: Users,
      colorClass: 'text-amber-400',
      activeGradient: 'bg-amber-500/10 border border-amber-500/20 shadow-sm',
    },
    { 
      name: 'Orçamentos', 
      path: '/orcamentos', 
      icon: FileText,
      colorClass: 'text-violet-400',
      activeGradient: 'bg-violet-500/10 border border-violet-500/20 shadow-sm',
    },
    { 
      name: 'Agenda', 
      path: '/agenda', 
      icon: Calendar,
      colorClass: 'text-emerald-400',
      activeGradient: 'bg-emerald-500/10 border border-emerald-500/20 shadow-sm',
    },
    { 
      name: 'Kanban Tapetes', 
      path: '/tapetes', 
      icon: Package,
      colorClass: 'text-pink-400',
      activeGradient: 'bg-pink-500/10 border border-pink-500/20 shadow-sm',
    },
    { 
      name: 'Financeiro', 
      path: '/financeiro', 
      icon: DollarSign,
      colorClass: 'text-green-400',
      activeGradient: 'bg-green-500/10 border border-green-500/20 shadow-sm',
    },
    { 
      name: 'Relatórios', 
      path: '/relatorios', 
      icon: BarChart3,
      colorClass: 'neon-text-blue',
      activeGradient: 'bg-sky-500/10 border border-sky-500/20 shadow-sm',
    },
    { 
      name: 'Equipe', 
      path: '/equipe', 
      icon: Briefcase,
      colorClass: 'text-teal-400',
      activeGradient: 'bg-teal-500/10 border border-teal-500/20 shadow-sm',
    },
    { 
      name: 'Frota', 
      path: '/frota', 
      icon: Truck,
      colorClass: 'text-sky-400',
      activeGradient: 'bg-sky-500/10 border border-sky-500/20 shadow-sm',
    },
    { 
      name: 'Equipamentos', 
      path: '/equipamentos', 
      icon: Settings,
      colorClass: 'text-blue-400',
      activeGradient: 'bg-blue-500/10 border border-blue-500/20 shadow-sm',
    },
    { 
      name: 'Estoque', 
      path: '/estoque', 
      icon: Package,
      colorClass: 'text-orange-400',
      activeGradient: 'bg-orange-500/10 border border-orange-500/20 shadow-sm',
    },
    { 
      name: 'Fornecedores', 
      path: '/fornecedores', 
      icon: Users,
      colorClass: 'text-purple-400',
      activeGradient: 'bg-purple-500/10 border border-purple-500/20 shadow-sm',
    },
    { 
      name: 'Ajuda / Manual', 
      path: '/ajuda', 
      icon: BookOpen,
      colorClass: 'text-yellow-400',
      activeGradient: 'bg-yellow-500/10 border border-yellow-500/20 shadow-sm',
    },
    { 
      name: 'Configurações', 
      path: '/configuracoes', 
      icon: Settings,
      colorClass: 'text-cyan-400',
      activeGradient: 'bg-cyan-500/10 border border-cyan-500/20 shadow-sm',
    },
    { 
      name: 'Auditoria', 
      path: '/auditoria', 
      icon: ShieldCheck,
      colorClass: 'text-purple-400',
      activeGradient: 'bg-purple-500/10 border border-purple-500/20 shadow-sm',
    },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const { setAgendaDate } = useUI();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [orderedMenuItems, setOrderedMenuItems] = React.useState(INITIAL_MENU_ITEMS);
  const [draggedIndex, setDraggedIndex] = React.useState<number | null>(null);

  React.useEffect(() => {
    const saved = localStorage.getItem('cleancontrol_menu_order');
    if (saved) {
      try {
        const paths = JSON.parse(saved);
        const newOrder: typeof INITIAL_MENU_ITEMS = [];
        paths.forEach((p: string) => {
          const item = INITIAL_MENU_ITEMS.find(m => m.path === p);
          if (item) newOrder.push(item);
        });
        INITIAL_MENU_ITEMS.forEach(m => {
          if (!newOrder.some(n => n.path === m.path)) newOrder.push(m);
        });
        setOrderedMenuItems(newOrder);
      } catch (e) {
        console.error('Error parsing menu order', e);
      }
    }
  }, []);

  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(new Date());

  React.useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const formattedDateLong = React.useMemo(() => {
    const day = format(currentTime, "EEEE", { locale: ptBR }).replace(/-feira/i, '');
    const rest = format(currentTime, "dd 'de' MMMM", { locale: ptBR });
    const capitalizedDay = day.charAt(0).toUpperCase() + day.slice(1);
    return `${capitalizedDay}, ${rest}`;
  }, [currentTime]);

  const formattedDateMedium = React.useMemo(() => {
    const day = format(currentTime, "EEE", { locale: ptBR });
    const rest = format(currentTime, "dd 'de' MMM", { locale: ptBR });
    const capitalizedDay = day.charAt(0).toUpperCase() + day.slice(1);
    return `${capitalizedDay}, ${rest}`;
  }, [currentTime]);

  const formattedTime = React.useMemo(() => {
    return format(currentTime, "HH:mm:ss");
  }, [currentTime]);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const hasRestored = React.useRef(false);

  React.useEffect(() => {
    document.documentElement.classList.add('dark');
    document.body.classList.add('dark');
  }, [settings.theme]);

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    // Ativa o modo FOCO automaticamente ao carregar (ou no primeiro clique se o navegador bloquear)
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        const enableOnFirstInteraction = () => {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
          }
          window.removeEventListener('pointerdown', enableOnFirstInteraction);
          window.removeEventListener('keydown', enableOnFirstInteraction);
        };
        window.addEventListener('pointerdown', enableOnFirstInteraction, { once: true });
        window.addEventListener('keydown', enableOnFirstInteraction, { once: true });
      });
    }

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const docEl = document.documentElement as any;
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        } else if (docEl.msRequestFullscreen) {
          await docEl.msRequestFullscreen();
        }
      } else {
        const doc = document as any;
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
      }
    } catch (err) {
      console.error("Error attempting to toggle fullscreen:", err);
    }
  };

  React.useEffect(() => {
    if (hasRestored.current) return;
    hasRestored.current = true;
    // Só restaura a última rota quando entra na raiz '/' sem parâmetros, preservando URLs diretas (/crm, /agenda, etc.)
    if (location.pathname === '/' && !location.search) {
      const lastRoute = localStorage.getItem('cleancontrol_last_route');
      if (lastRoute && lastRoute !== '/') {
        navigate(lastRoute, { replace: true });
      }
    }
  }, [location.pathname, location.search, navigate]);

  React.useEffect(() => {
    localStorage.setItem('cleancontrol_last_route', location.pathname + location.search);
  }, [location.pathname, location.search]);

  React.useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const deltaX = touchEndX - touchStartX;
      const deltaY = touchEndY - touchStartY;

      if (window.innerWidth >= 1024) return;

      if (deltaX > 80 && Math.abs(deltaY) < 60 && touchStartX < 100) {
        setIsSidebarOpen(true);
      }

      if (deltaX < -80 && Math.abs(deltaY) < 60 && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isSidebarOpen]);

  const startAutoCloseTimer = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsSidebarOpen(false);
    }, 5000);
  }, []);

  const stopAutoCloseTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    let originalStyle = '';
    const preventDefaultTouch = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('aside') && e.cancelable) {
        e.preventDefault();
      }
    };

    if (isSidebarOpen) {
      startAutoCloseTimer();
      originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      document.addEventListener('touchmove', preventDefaultTouch, { passive: false });
    } else {
      stopAutoCloseTimer();
      document.body.style.overflow = '';
    }

    return () => {
      stopAutoCloseTimer();
      document.body.style.overflow = '';
      document.removeEventListener('touchmove', preventDefaultTouch);
    };
  }, [isSidebarOpen, startAutoCloseTimer, stopAutoCloseTimer]);

  const [showCalculator, setShowCalculator] = React.useState(false);
  const [showNewService, setShowNewService] = React.useState(false);
  const [showNewLead, setShowNewLead] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSearchFocused, setIsSearchFocused] = React.useState(false);
  const [selectedClientForHistory, setSelectedClientForHistory] = React.useState<any | null>(null);
  const [viewingCancelledService, setViewingCancelledService] = React.useState<any | null>(null);
  const [isGlobalOrcamentoOpen, setIsGlobalOrcamentoOpen] = React.useState(false);
  const [pdfConfigState, setPdfConfigState] = React.useState<{
    isOpen: boolean;
    title: string;
    filename: string;
    generateDoc: (config: PdfConfig) => Promise<jsPDF> | jsPDF;
  }>({
    isOpen: false,
    title: '',
    filename: '',
    generateDoc: () => new jsPDF()
  });
  const searchRef = React.useRef<HTMLDivElement>(null);
  const headerRef = React.useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = React.useState(96);

  React.useEffect(() => {
    const updateHeaderHeight = () => {
      if (headerRef.current) {
        const height = headerRef.current.offsetHeight;
        setHeaderHeight(height);
        document.documentElement.style.setProperty('--header-height', `${height}px`);
      }
    };
    updateHeaderHeight();
    const ro = new ResizeObserver(updateHeaderHeight);
    if (headerRef.current) {
      ro.observe(headerRef.current);
    }
    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateHeaderHeight);
    };
  }, []);

  const { clients } = useClients();
  const { services, refresh } = useServices();
  const { team } = useTeam();

  const [activityLogs, setActivityLogs] = React.useState<any[]>([]);

  React.useEffect(() => {
    const fetchLogs = async () => {
      const logs = await db.activityLog.toArray();
      setActivityLogs(logs);
    };
    fetchLogs();

    const handleDbUpdate = () => {
      fetchLogs();
    };

    window.addEventListener('cleancontrol-db-updated', handleDbUpdate);
    return () => {
      window.removeEventListener('cleancontrol-db-updated', handleDbUpdate);
    };
  }, []);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredClients = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    const queryDigits = query.replace(/\D/g, '');
    return clients.filter(c => {
      const nameMatch = (c.name || '').toLowerCase().includes(query);
      const phoneRaw = c.phone || '';
      const phoneMatch = phoneRaw.toLowerCase().includes(query) || (queryDigits.length >= 3 && phoneRaw.replace(/\D/g, '').includes(queryDigits));
      const emailMatch = Boolean(c.email && c.email.toLowerCase().includes(query));
      const socialMatch = Boolean(c.social_handle && c.social_handle.toLowerCase().includes(query));
      return nameMatch || phoneMatch || emailMatch || socialMatch;
    }).slice(0, 5);
  }, [clients, searchQuery]);

  const clientCompletedServices = React.useMemo(() => {
    if (!selectedClientForHistory) return [];
    return services.filter(s => 
      String(s.client_id) === String(selectedClientForHistory.id) && 
      s.status === 'concluido'
    );
  }, [services, selectedClientForHistory]);

  const clientAllServices = React.useMemo(() => {
    if (!selectedClientForHistory) return [];
    return [...services]
      .filter(s => String(s.client_id) === String(selectedClientForHistory.id))
      .sort((a, b) => {
        const timeA = new Date(a.scheduled_at).getTime() || new Date(a.created_at).getTime() || 0;
        const timeB = new Date(b.scheduled_at).getTime() || new Date(b.created_at).getTime() || 0;
        return timeB - timeA;
      });
  }, [services, selectedClientForHistory]);

  return (
    <div className={cn(
      "min-h-screen text-white transition-colors duration-200 flex flex-col font-sans",
      settings.fontSize === 'small' && "text-sm",
      settings.fontSize === 'medium' && "text-base",
      settings.fontSize === 'large' && "text-lg"
    )}>
      {/* Header */}
      <header ref={headerRef} className="sticky top-0 z-50 flex flex-col sm:flex-row sm:items-center justify-between px-3 md:px-6 py-2.5 sm:py-3 md:py-4 bg-[#090e17]/90 backdrop-blur-md border-b border-white/20 w-full gap-2.5 sm:gap-4">
        <div className="flex items-center justify-between sm:justify-start gap-2 md:gap-5 min-w-0 shrink-0">
          <div className="flex items-center gap-2 md:gap-5 min-w-0">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 px-2.5 rounded-xl hover:bg-slate-700/60 text-slate-200 transition-all active:scale-95 border border-white/20 shrink-0 flex items-center gap-1.5"
            >
              {isSidebarOpen ? <X size={18} /> : <Menu size={18} />}
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-400 hidden sm:inline">Menu</span>
            </button>
            
            <div className="flex items-center gap-2 md:gap-4 min-w-0">
              {settings.logoUrl ? (
                <div className="w-11 h-11 md:w-16 md:h-16 p-1 glass-panel rounded-none shrink-0 flex items-center justify-center overflow-hidden border border-white/20">
                  <img src={settings.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                </div>
              ) : (
                <div className="w-11 h-11 md:w-16 md:h-16 rounded-none bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-white font-bold text-xs md:text-xl border border-white/20 shadow-sm shrink-0">
                  CC
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-sm xs:text-base sm:text-base md:text-lg text-slate-100 tracking-wide uppercase leading-none block truncate max-w-[200px] md:max-w-[260px] lg:max-w-[320px]" title={settings.companyName || 'CLEAN HOUSE'}>
                  {settings.companyName || 'CLEAN HOUSE'}
                </span>
                <span className="text-[7px] md:text-[10px] font-medium tracking-widest text-slate-400 uppercase mt-0.5 truncate shrink-0 hidden sm:block">Management Suite</span>
              </div>
            </div>
          </div>
          
          <div className="flex sm:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNewLead(true)}
              className="p-1.5 px-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs flex items-center gap-1 shadow-md shadow-pink-600/30 active:scale-95 transition-all cursor-pointer"
              title="Novo Lead"
            >
              <Plus size={14} />
              <span>Lead</span>
            </button>
            <NotificationsMenu />
          </div>
        </div>

        {/* Live Date & Time - Centered & Prominently Highlighted */}
        <div className="flex items-center justify-center shrink-0 mx-auto px-1 sm:px-2 py-0.5 sm:py-0">
          <div className="flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-1 rounded-2xl bg-slate-900/90 border border-white/20 shadow-lg shadow-black/40 backdrop-blur-md hover:border-white/30 transition-all shrink-0">
            {/* Highlighted Date */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-gradient-to-r from-sky-500/20 to-blue-600/15 border border-sky-400/40 text-sky-200 shadow-sm shadow-sky-500/10 whitespace-nowrap shrink-0">
              <Calendar size={14} className="text-sky-400 shrink-0" />
              <span className="text-xs font-bold tracking-wide hidden 2xl:inline">
                {formattedDateLong}
              </span>
              <span className="text-xs font-bold tracking-wide inline 2xl:hidden">
                {formattedDateMedium}
              </span>
            </div>

            <div className="h-4 w-px bg-white/20 shrink-0" />

            {/* Highlighted Time */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/15 border border-amber-400/50 text-amber-300 font-black font-mono tracking-widest text-xs sm:text-sm shadow-[0_0_12px_rgba(245,158,11,0.25)] whitespace-nowrap shrink-0">
              <Clock size={14} className="text-amber-400 shrink-0 animate-pulse" />
              <span>{formattedTime}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center sm:justify-end gap-2 md:gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setShowNewLead(true)}
            className="hidden sm:flex items-center gap-1.5 py-1.5 px-2.5 md:px-3 rounded-[1.5rem] bg-pink-600 hover:bg-pink-500 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-pink-600/30 active:scale-95 transition-all shrink-0 cursor-pointer"
            title="Cadastrar Novo Lead"
          >
            <Plus size={15} />
            <span className="hidden xl:inline">Novo Lead</span>
            <span className="inline xl:hidden">Lead</span>
          </button>
          <div ref={searchRef} className="relative flex-1 sm:flex-none">
            <div className="absolute left-3 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Search size={14} className="md:w-[16px] md:h-[16px]" />
            </div>
            <input 
              type="text" 
              placeholder="Pesquisa de cliente" 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchFocused(true);
              }}
              onFocus={() => setIsSearchFocused(true)}
              className="pl-8 md:pl-9 pr-3 py-1.5 rounded-[1.5rem] bg-slate-800/80 border border-white/20 focus:border-sky-500/50 focus:ring-2 focus:ring-sky-500/20 w-full sm:w-28 md:w-36 lg:w-44 xl:w-52 sm:focus:w-36 md:focus:w-48 lg:focus:w-56 text-xs md:text-sm text-white placeholder-slate-400 transition-all font-medium outline-none"
            />
            {isSearchFocused && searchQuery.trim() !== "" && (
              <div className="absolute top-full right-0 md:left-0 mt-2 bg-glass border border-white/20 rounded-2xl shadow-2xl z-50 overflow-hidden max-h-64 overflow-y-auto w-full sm:w-[320px] md:w-full">
                {filteredClients.length > 0 ? (
                  <ul>
                    {filteredClients.map((client) => (
                      <li key={client.id} className="border-b last:border-0 border-white/20">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClientForHistory(client);
                            setSearchQuery('');
                            setIsSearchFocused(false);
                          }}
                          className="w-full text-left px-5 py-3 hover:bg-slate-700/60 transition-colors flex flex-col"
                        >
                          <span className="font-bold text-white text-sm">
                            {client.name}
                          </span>
                          <span className="text-xs text-sky-400/80">
                            {formatPhone(client.phone)} {client.email ? `• ${client.email}` : ''}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="px-5 py-4 text-center text-xs text-slate-300 font-bold uppercase tracking-wider">
                    Nenhum cliente encontrado
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="hidden sm:block">
            <NotificationsMenu />
          </div>
          
          <button
            onClick={toggleFullscreen}
            className="hidden sm:flex p-2 px-3 sm:px-4 rounded-xl hover:bg-slate-700/60 text-slate-300 hover:text-white border border-white/20 shrink-0 items-center gap-2 transition-all active:scale-95 cursor-pointer hover:shadow-[0_0_10px_rgba(255,255,255,0.1)]"
            title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
          >
            {isFullscreen ? <Minimize2 size={16} className="text-pink-400" /> : <Maximize2 size={16} className="text-sky-400" />}
            <span className="text-[10px] font-black uppercase tracking-widest text-white shrink-0">
              {isFullscreen ? "SAIR" : "FOCO"}
            </span>
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside 
          onMouseEnter={stopAutoCloseTimer}
          onMouseLeave={startAutoCloseTimer}
          onClick={(e) => {
            startAutoCloseTimer();
          }}
          className={cn(
            "fixed lg:fixed top-0 lg:top-[var(--header-height,96px)] h-screen lg:h-[calc(100vh-var(--header-height,96px))] inset-y-0 left-0 z-[60] lg:z-45 w-[186px] border-r border-white/20 transition-all duration-300 ease-in-out transform",
            "lg:bg-slate-900/30 lg:backdrop-blur-xl lg:shadow-[4px_0_24px_rgba(0,0,0,0.2)]",
            !isSidebarOpen 
              ? "-translate-x-full lg:translate-x-0 shadow-none pointer-events-none lg:pointer-events-auto" 
              : "pointer-events-auto bg-slate-900/95 backdrop-blur-2xl shadow-2xl"
          )}
        >
          <nav className="p-2 space-y-0 overflow-y-auto h-full max-h-[calc(100vh-20px)] pb-12 scrollbar-hide lg:overflow-y-visible lg:max-h-none lg:h-auto lg:pb-0 lg:p-2 lg:py-2.5 lg:space-y-0">

            {orderedMenuItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link 
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  draggable={window.innerWidth >= 1024}
                  onDragStart={(e) => {
                    setDraggedIndex(index);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (draggedIndex === null || draggedIndex === index) return;
                    
                    const newItems = [...orderedMenuItems];
                    const itemToMove = newItems.splice(draggedIndex, 1)[0];
                    newItems.splice(index, 0, itemToMove);
                    setOrderedMenuItems(newItems);
                    setDraggedIndex(index);
                  }}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    localStorage.setItem('cleancontrol_menu_order', JSON.stringify(orderedMenuItems.map(m => m.path)));
                  }}
                  className={cn(
                    "group flex items-center gap-1.5 lg:gap-1.5 px-2 py-1 lg:px-2 lg:py-1.5 rounded-xl transition-all duration-300 relative overflow-hidden cursor-pointer",
                    draggedIndex === index ? "opacity-30 scale-95" : "",
                    "border border-transparent",
                    isActive 
                      ? "bg-slate-800/90 shadow-[0_4px_12px_rgba(0,0,0,0.3)] border-white/20" 
                      : "text-slate-300 hover:text-white hover:bg-slate-800/50 hover:border-white/20 hover:shadow-lg"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-nav-bg"
                      className="absolute inset-0 opacity-20 bg-gradient-to-r from-white/10 to-transparent pointer-events-none"
                    />
                  )}
                  <div className={cn(
                    "p-1.5 rounded-lg transition-all duration-300 shrink-0 flex items-center justify-center relative z-10",
                    isActive 
                      ? "bg-slate-900 shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)]" 
                      : "bg-transparent group-hover:bg-slate-800/80 group-hover:scale-110"
                  )}>
                    <Icon 
                      size={20} 
                      className={cn(
                        "transition-all duration-300 shrink-0",
                        isActive ? "text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" : item.colorClass,
                        !isActive && "group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]"
                      )} 
                    />
                  </div>
                  <span className={cn(
                    "font-bold uppercase text-xs tracking-wider whitespace-nowrap transition-all duration-300 relative z-10",
                    isActive ? "translate-x-1 text-white" : "group-hover:translate-x-1"
                  )}>{item.name}</span>
                  {isActive && (
                    <motion.div 
                      layoutId="active-nav-indicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 rounded-r-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </aside>

        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm" 
              onClick={() => setIsSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 min-w-0 bg-transparent min-h-full p-0 pb-36 md:pb-16 lg:ml-[186px]">
          <div className="w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Floating Action Buttons */}
      <div className="app-floating-fabs fixed bottom-4 right-4 md:bottom-5 md:right-5 flex flex-col gap-2.5 z-[40] pointer-events-auto">
        <motion.button 
          whileHover={{ scale: 1.08, rotate: 5 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowCalculator(!showCalculator)}
          className="w-10 h-10 md:w-11 md:h-11 bg-[#2e3743]/95 text-[#f08518] rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.3)] border border-[#485363]/60 hover:bg-[#3a4454] transition-all"
          title="Calculadora"
        >
          <Calculator size={18} className="md:size-[20px]" strokeWidth={2.5} />
        </motion.button>
        <motion.button 
          whileHover={{ scale: 1.08, rotate: -5 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setAgendaDate(new Date());
            navigate('/agenda');
          }}
          className="w-10 h-10 md:w-11 md:h-11 bg-[#3f76c5]/95 text-white rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.3)] border border-[#29599d]/60 hover:bg-[#4d86d6] transition-all font-black"
          title="Ver Agenda Hoje"
        >
          <Calendar size={18} className="md:size-[20px]" strokeWidth={2.5} />
        </motion.button>
      </div>

      {/* Modal Global de Novo Lead */}
      <NovoLeadModal
        isOpen={showNewLead}
        onClose={() => setShowNewLead(false)}
        onSuccess={() => {
          setShowNewLead(false);
          navigate('/crm');
        }}
      />

      {/* Modal Global de Novo Orçamento Rápido */}
      <Modal
        isOpen={showNewService}
        onClose={() => setShowNewService(false)}
        title="Novo Orçamento"
        size="xl"
      >
        <div className="p-2 sm:p-4">
          <NovoOrcamento
            onSuccess={() => {
              setShowNewService(false);
              refresh?.();
              toast.success("Orçamento gerado com sucesso!");
            }}
            onCancel={() => setShowNewService(false)}
            onlyOrcamento={true}
          />
        </div>
      </Modal>

      {/* Histórico de Clientes Modal */}
      <ClientHistoryModal 
        isOpen={selectedClientForHistory !== null}
        onClose={() => setSelectedClientForHistory(null)}
        client={selectedClientForHistory}
        services={services}
        onViewCancelledService={(service) => setViewingCancelledService(service)}
        onNavigateToAgenda={(id) => {
          setSelectedClientForHistory(null);
          navigate(`/agenda?service=${id}`);
        }}
      />

      <Modal
        isOpen={!!viewingCancelledService}
        onClose={() => setViewingCancelledService(null)}
        title={`Visualizar Orçamento Cancelado de ${viewingCancelledService?.type === 'lavagem' && viewingCancelledService?.items?.length > 0 && viewingCancelledService?.items.every((i: any) => i.type === 'tapete') ? 'Lavagem de Tapetes' : 'Limpeza de Estofados'}`}
        size="xl"
      >
        {viewingCancelledService && (
          <div className="p-4 space-y-4">
            <div className="bg-amber-500/15 border border-amber-500/30 rounded-2xl p-4 text-xs font-bold text-amber-200">
              ⚠️ OBSERVAÇÃO: Este item foi cancelado. Você está visualizando os dados dele. Se salvar alterações, um NOVO serviço/orçamento será gerado mantendo o histórico original intacto.
            </div>
            <NovoOrcamento
              onSuccess={() => {
                setViewingCancelledService(null);
                setSelectedClientForHistory(null);
                refresh?.();
              }}
              onCancel={() => setViewingCancelledService(null)}
              initialService={viewingCancelledService}
              duplicateAsNew={true}
              onlyOrcamento={true}
            />
          </div>
        )}
      </Modal>

      {/* PDF Preview Modal */}
      <PdfLayoutConfigurator
        isOpen={pdfConfigState.isOpen}
        onClose={() => setPdfConfigState(s => ({ ...s, isOpen: false }))}
        title={pdfConfigState.title}
        filename={pdfConfigState.filename}
        generateDoc={pdfConfigState.generateDoc}
      />

      {/* Calculator Modal */}
      <AnimatePresence>
        {showCalculator && (
          <CalculatorComponent onClose={() => setShowCalculator(false)} />
        )}
      </AnimatePresence>

      <Toaster 
        position="top-center" 
        toastOptions={{ 
          duration: 3000,
          className: 'font-bold !text-sm !rounded-2xl backdrop-blur-md', 
          style: { background: 'rgba(15, 23, 42, 0.8)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' },
          success: {
            style: { background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(16, 185, 129, 0.3)', boxShadow: '0 0 15px rgba(16,185,129,0.2)', color: '#fff' },
            iconTheme: { primary: '#10b981', secondary: '#fff' }
          },
          error: {
            style: { background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(220, 38, 38, 0.3)', boxShadow: '0 0 15px rgba(220,38,38,0.2)', color: '#fff' },
            iconTheme: { primary: '#dc2626', secondary: '#fff' }
          }
        }} 
      />
    </div>
  );
}
