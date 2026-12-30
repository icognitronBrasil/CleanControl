import React from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
 Calendar, Users, DollarSign, BarChart3, Settings, 
 Menu, X, Plus, Search, Bell, Calculator, CloudRain, Sun,
 Smartphone, Package, Briefcase, LayoutDashboard, FileText,
 Star, Sparkles, CheckCircle2, Maximize2, Minimize2,
 Target, Truck, BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatPhone } from './utils/formatters';
import { cn } from './lib/utils';
import { useSettings } from './contexts/SettingsContext';
import { useUI } from './contexts/UIContext';
import { useClients } from './hooks/useClients';
import { useServices } from './hooks/useServices';
import { useTeam } from './hooks/useTeam';
import { db } from './lib/db';
import { generateHistoryPDFDoc } from './utils/pdfGenerator';
import { formatCurrency } from './utils/formatters';
import PdfLayoutConfigurator, { PdfConfig } from './components/ui/PdfLayoutConfigurator';
import { jsPDF } from 'jspdf';
import { BudgetCountdown } from './components/BudgetCountdown';

import Agenda from './pages/Agenda';
import Clientes from './pages/Clientes';
import Financeiro from './pages/Financeiro';
import Relatorios from './pages/Relatorios';
import Configs from './pages/Configuracoes';
import Auditoria from './pages/Auditoria';
import { ClientHistoryModal } from './components/ClientHistoryModal';
import Estoque from './pages/Estoque';
import Equipe from './pages/Equipe';
import Dashboard from './pages/Dashboard';
import Orcamentos from './pages/Orcamentos';
import Tapetes from './pages/Tapetes';
import CRM from './pages/CRM';
import Equipamentos from './pages/Equipamentos';
import Frota from './pages/Frota';
import Fornecedores from './pages/Fornecedores';
import Ajuda from './pages/Ajuda';
import { NotificationsMenu } from './components/NotificationsMenu';
import { Calculator as CalculatorComponent } from './components/Calculator';
import NovoOrcamento from './components/NovoOrcamento';
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';
import { Toaster } from 'react-hot-toast';

export default function App() {
  const { settings } = useSettings();
  const { setAgendaDate } = useUI();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const hasRestored = React.useRef(false);

  React.useEffect(() => {
    document.body.className = 'dark';
    if (!localStorage.getItem('team_wiped_v2')) {
      db.team.clear().then(() => {
        localStorage.setItem('team_wiped_v2', 'true');
        window.location.reload();
      });
    }

    // Database Migration: Split old addresses into new fields
    const migrateAddresses = async () => {
      if (localStorage.getItem('address_migrated_v1')) return;
      
      try {
        const clients = await db.clients.toArray();
        for (const client of clients) {
          if (client.address && !client.address_number) {
            const match = client.address.match(/^(.*?),\s*(\d+[A-Za-z]?)(?:\s*(?:-|–|,)\s*(.*))?$/);
            if (match) {
              await db.clients.update(client.id!, {
                address: match[1].trim(),
                address_number: match[2].trim(),
                address_complement: match[3] ? match[3].trim() : ''
              });
            }
          }
        }
        
        const team = await db.team.toArray();
        for (const member of team) {
          if (member.address && !member.address_number) {
            const match = member.address.match(/^(.*?),\s*(\d+[A-Za-z]?)(?:\s*(?:-|–|,)\s*(.*))?$/);
            if (match) {
              await db.team.update(member.id!, {
                address: match[1].trim(),
                address_number: match[2].trim(),
                address_complement: match[3] ? match[3].trim() : ''
              });
            }
          }
        }

        const leads = await db.leads.toArray();
        for (const lead of leads) {
          if (lead.address && !lead.address_number) {
            const match = lead.address.match(/^(.*?),\s*(\d+[A-Za-z]?)(?:\s*(?:-|–|,)\s*(.*))?$/);
            if (match) {
              await db.leads.update(lead.id!, {
                address: match[1].trim(),
                address_number: match[2].trim(),
                address_complement: match[3] ? match[3].trim() : ''
              });
            }
          }
        }

        localStorage.setItem('address_migrated_v1', 'true');
        console.log('Address migration completed.');
      } catch (e) {
        console.error('Migration failed:', e);
      }
    };
    migrateAddresses();
  }, [settings.theme]);

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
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
    const lastRoute = localStorage.getItem('cleancontrol_last_route');
    if (lastRoute && lastRoute !== location.pathname + location.search) {
      navigate(lastRoute, { replace: true });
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
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSearchFocused, setIsSearchFocused] = React.useState(false);
  const [selectedClientForHistory, setSelectedClientForHistory] = React.useState<any | null>(null);
  const [viewingCancelledService, setViewingCancelledService] = React.useState<any | null>(null);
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
    const query = searchQuery.toLowerCase();
    return clients.filter(c => 
      c.name.toLowerCase().includes(query) || 
      c.phone.includes(query) || 
      (c.email && c.email.toLowerCase().includes(query))
    ).slice(0, 5);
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

  const menuItems = [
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
      name: 'Tapetes', 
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
      colorClass: 'text-slate-300',
      activeGradient: 'bg-slate-500/10 border border-slate-500/20 shadow-sm',
    },
  ];

  return (
    <div className={cn(
      "min-h-screen text-white transition-colors duration-200 flex flex-col font-sans",
      settings.fontSize === 'small' && "text-sm",
      settings.fontSize === 'medium' && "text-base",
      settings.fontSize === 'large' && "text-lg"
    )}>
      {/* Header */}
      <header className="sticky top-0 z-50 flex flex-col sm:flex-row sm:items-center justify-between px-3 md:px-6 py-2.5 sm:py-3 md:py-4 bg-transparent backdrop-blur-md border-b border-white/20 w-full gap-2.5 sm:gap-4">
        <div className="flex items-center justify-between sm:justify-start gap-2 md:gap-5 min-w-0 flex-1">
          <div className="flex items-center gap-2 md:gap-5 min-w-0">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 px-2.5 rounded-xl hover:bg-slate-700/60 text-slate-300 transition-all active:scale-95 border border-white/20 shrink-0 flex items-center gap-1.5"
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
                <span className="font-bold text-sm xs:text-base sm:text-lg md:text-xl text-slate-100 tracking-wide uppercase leading-none block truncate sm:overflow-visible sm:whitespace-normal">
                  {settings.companyName || 'CLEAN HOUSE'}
                </span>
                <span className="text-[7px] md:text-[9px] font-medium tracking-widest text-slate-300 uppercase mt-0.5 truncate shrink-0 hidden sm:block">Management Suite</span>
              </div>
            </div>
          </div>
          
          <div className="flex sm:hidden items-center gap-2 shrink-0">
            <NotificationsMenu />
          </div>
        </div>

        <div className="flex items-center sm:justify-end gap-2 md:gap-6 w-full sm:w-auto">
          <div ref={searchRef} className="relative flex-1 sm:flex-none">
            <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none">
              <Search size={14} className="md:w-[18px] md:h-[18px]" />
            </div>
            <input 
              type="text" 
              placeholder="Pesquisar..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchFocused(true);
              }}
              onFocus={() => setIsSearchFocused(true)}
              className="pl-8 md:pl-12 pr-4 md:pr-6 py-1.5 md:py-2.5 rounded-[1.5rem] bg-slate-800/80 border border-white/20 focus:border-slate-500/50 focus:ring-2 focus:ring-slate-500/20 w-full sm:w-44 md:w-60 lg:w-80 sm:focus:w-56 md:focus:w-72 lg:focus:w-80 text-xs md:text-sm text-white placeholder-slate-500 transition-all font-medium outline-none"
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
            className="hidden sm:flex p-2 px-3 sm:px-4 rounded-xl hover:bg-slate-700/60 text-slate-300 border border-white/20 shrink-0 items-center gap-2 transition-all active:scale-95 cursor-pointer hover:shadow-[0_0_10px_rgba(255,255,255,0.1)]"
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
            "fixed lg:fixed top-0 lg:top-[96px] h-screen lg:h-[calc(100vh-96px)] inset-y-0 left-0 z-[60] lg:z-45 w-[280px] border-r border-white/20 transition-all duration-300 ease-in-out transform",
            "lg:bg-slate-900/30 lg:backdrop-blur-xl lg:shadow-[4px_0_24px_rgba(0,0,0,0.2)]",
            !isSidebarOpen 
              ? "-translate-x-full lg:translate-x-0 shadow-none pointer-events-none lg:pointer-events-auto" 
              : "pointer-events-auto bg-slate-900/95 backdrop-blur-2xl shadow-2xl"
          )}
        >
          <nav className="p-3 px-4 space-y-0 overflow-y-auto h-full max-h-[calc(100vh-20px)] pb-12 scrollbar-hide lg:overflow-y-visible lg:max-h-none lg:h-auto lg:pb-0 lg:p-3 lg:py-3 lg:space-y-0">

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link 
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={cn(
                    "group flex items-center gap-2 lg:gap-2 px-3 py-1 lg:px-3 lg:py-1.5 rounded-xl transition-all duration-300 relative overflow-hidden",
                    "border border-transparent",
                    isActive 
                      ? "bg-slate-800/80 shadow-[0_4px_12px_rgba(0,0,0,0.3)] border-white/20" 
                      : "text-slate-300 hover:text-white hover:bg-slate-800/40 hover:border-white/20 hover:shadow-lg"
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
                    "font-bold uppercase text-xs tracking-wider transition-all duration-300 relative z-10",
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
        <main className="flex-1 min-w-0 bg-transparent min-h-full p-0 pb-36 md:pb-16 lg:ml-[280px]">
          <div className="w-full">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/orcamento" element={<Orcamentos />} />
              <Route path="/orcamentos" element={<Orcamentos />} />
              <Route path="/agenda" element={<Agenda />} />
              <Route path="/tapetes" element={<Tapetes />} />
              <Route path="/clientes" element={<Clientes />} />
              <Route path="/financeiro" element={<Financeiro />} />
              <Route path="/relatorios" element={<Relatorios />} />
              <Route path="/estoque" element={<Estoque />} />
              <Route path="/equipe" element={<Equipe />} />
              <Route path="/configuracoes" element={<Configs />} />
              <Route path="/auditoria" element={<Auditoria />} />
              <Route path="/crm" element={<CRM />} />
              <Route path="/equipamentos" element={<Equipamentos />} />
              <Route path="/frota" element={<Frota />} />
              <Route path="/fornecedores" element={<Fornecedores />} />
              <Route path="/ajuda" element={<Ajuda />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 md:bottom-10 md:right-10 flex flex-col gap-4 md:gap-5 z-[99998] pointer-events-auto">
        <motion.button 
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowCalculator(!showCalculator)}
          className="w-12 h-12 md:w-14 md:h-14 bg-[#2e3743] text-[#f08518] rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.3)] border-2 border-[#485363]/50 hover:bg-[#3a4454] transition-all"
          title="Calculadora"
        >
          <Calculator size={20} className="md:size-[24px]" strokeWidth={2.5} />
        </motion.button>
        <motion.button 
          whileHover={{ scale: 1.1, rotate: -5 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setAgendaDate(new Date());
            navigate('/agenda');
          }}
          className="w-12 h-12 md:w-14 md:h-14 bg-[#3f76c5] text-white rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.3)] border-2 border-[#29599d]/50 hover:bg-[#4d86d6] transition-all font-black"
          title="Ver Agenda Hoje"
        >
          <Calendar size={20} className="md:size-[24px]" strokeWidth={2.5} />
        </motion.button>
      </div>

      <Modal 
        isOpen={showNewService} 
        onClose={() => setShowNewService(false)} 
        title="Novo Orçamento de Limpeza de Estofados"
        size="xl"
      >
        <NovoOrcamento 
          onSuccess={() => setShowNewService(false)}
          onCancel={() => setShowNewService(false)}
        />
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
          window.location.href = `/#/agenda?service=${id}`;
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
            <div className="bg-amber-50 border-2 border-amber-150 rounded-2xl p-4 text-xs font-bold text-amber-900 ">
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
        position="bottom-right" 
        toastOptions={{ 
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
