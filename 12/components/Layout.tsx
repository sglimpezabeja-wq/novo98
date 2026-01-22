
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { LOGO_RS_CLEANING_WHITE } from '../constants/brand';
import { 
  LayoutDashboard, Calendar, Users, DollarSign, Clock, FileText, 
  Bell, LogOut, Menu, X, FileSpreadsheet, FileSignature,
  Home, Upload, File, StickyNote, Archive, ClipboardList, CalendarCheck, Contact, Palmtree, Zap
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout, notifications, toasts, removeToast } = useApp();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  // Menu Único Organizado por Papel (Role)
  const navItems = [
    // --- ADMIN MENU ---
    { label: 'Painel Geral', icon: LayoutDashboard, path: '/dashboard', roles: [UserRole.ADMIN] },
    { label: 'Agenda & Calendário', icon: Calendar, path: '/schedule', roles: [UserRole.ADMIN] },
    { label: 'Serviços & Limpezas', icon: Zap, path: '/appointments', roles: [UserRole.ADMIN] },
    { label: 'Alojamento Local', icon: Home, path: '/alojamento-local', roles: [UserRole.ADMIN] },
    { label: 'Financeiro', icon: DollarSign, path: '/finance', roles: [UserRole.ADMIN] },
    { label: 'Equipa & Clientes', icon: Contact, path: '/users', roles: [UserRole.ADMIN] },
    { label: 'Turnos & Horas', icon: Clock, path: '/timesheet', roles: [UserRole.ADMIN] },
    { label: 'Férias & Ausências', icon: Palmtree, path: '/vacations', roles: [UserRole.ADMIN] },
    { label: 'Documentação', icon: FileSignature, path: '/documents', roles: [UserRole.ADMIN] },
    { label: 'Orçamentos', icon: Archive, path: '/quotes', roles: [UserRole.ADMIN] },
    { label: 'Notas de Campo', icon: StickyNote, path: '/notes', roles: [UserRole.ADMIN] },
    { label: 'Relatórios', icon: FileSpreadsheet, path: '/reports', roles: [UserRole.ADMIN] },

    // --- CLIENT MENU ---
    { label: 'Minha Atividade', icon: LayoutDashboard, path: '/dashboard', roles: [UserRole.CLIENT] },
    { label: 'Agendar Limpeza', icon: CalendarCheck, path: '/request-appointment', roles: [UserRole.CLIENT] },
    { label: 'Pedir Orçamento', icon: ClipboardList, path: '/quote-request', roles: [UserRole.CLIENT] },
    { label: 'Meus Pagamentos', icon: DollarSign, path: '/finance', roles: [UserRole.CLIENT] },
    { label: 'Meus Documentos', icon: File, path: '/my-documents', roles: [UserRole.CLIENT] },

    // --- EMPLOYEE MENU ---
    { label: 'Meu Trabalho', icon: LayoutDashboard, path: '/dashboard', roles: [UserRole.EMPLOYEE] },
    { label: 'Minha Agenda', icon: Calendar, path: '/schedule', roles: [UserRole.EMPLOYEE] },
    { label: 'Meus Turnos', icon: Clock, path: '/timesheet', roles: [UserRole.EMPLOYEE] },
    { label: 'Minhas Férias', icon: Palmtree, path: '/vacations', roles: [UserRole.EMPLOYEE] },
    { label: 'Meus Documentos', icon: File, path: '/my-documents', roles: [UserRole.EMPLOYEE] },
  ];

  const filteredNav = navItems.filter(item => item.roles.includes(currentUser?.role || UserRole.CLIENT));
  const unreadNotifs = notifications.filter(n => n.userId === currentUser?.id && !n.read).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 transition-all duration-500">
      
      {isSidebarOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[250] animate-in fade-in" onClick={() => setSidebarOpen(false)}></div>
      )}

      <aside className={`fixed top-0 left-0 z-[300] w-72 h-screen transition-transform duration-500 ease-in-out no-print flex flex-col shadow-2xl bg-slate-900 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-8 flex justify-between items-center border-b border-white/5">
            <div>
                <img src={LOGO_RS_CLEANING_WHITE} alt="Seagora" className="h-10 w-auto object-contain" />
                <p className="text-blue-500 font-black text-[9px] uppercase tracking-[0.3em] opacity-80 mt-2">Sistema Unificado</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="p-2 hover:bg-white/10 rounded-xl text-white lg:hidden">
                <X size={20}/>
            </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1 custom-scrollbar">
          {filteredNav.map((item) => (
            <Link 
              key={item.label + item.path} 
              to={item.path} 
              onClick={() => setSidebarOpen(false)} 
              className={`flex items-center px-4 py-3.5 rounded-xl transition-all duration-200 group ${location.pathname === item.path ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'}`}
            >
              <item.icon size={18} className={`mr-3 ${location.pathname === item.path ? 'text-white' : 'group-hover:text-blue-400'}`} />
              <span className="text-sm font-semibold tracking-wide">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-6 bg-black/20 mt-auto border-t border-white/5">
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-3.5 bg-white/5 hover:bg-rose-900/20 hover:text-rose-400 text-slate-400 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest border border-white/5">
            <LogOut size={16} /> Sair do Sistema
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className="h-16 md:h-20 border-b flex items-center justify-between px-4 md:px-8 no-print shrink-0 sticky top-0 z-[200] bg-white/80 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all flex items-center gap-2 shadow-sm">
              <Menu size={20}/>
            </button>
            <div className="h-6 w-px bg-slate-200 mx-2 hidden md:block"></div>
            <h2 className="text-sm font-black uppercase tracking-[0.1em] text-slate-800">
               Seagora - Gestão
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl relative">
              <Bell size={20} />
              {unreadNotifs > 0 && <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 border-2 border-white rounded-full flex items-center justify-center text-[7px] text-white font-black">{unreadNotifs}</span>}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-8 custom-scrollbar">
            {children}
        </div>
      </main>
      
      {/* Toast System */}
      <div className="fixed bottom-6 right-6 z-[999] flex flex-col gap-3 pointer-events-none">
          {toasts.map(toast => (
              <div key={toast.id} className="pointer-events-auto bg-white border border-slate-200 shadow-premium p-4 rounded-2xl flex items-start gap-4 min-w-[300px] animate-in slide-in-from-right-10 duration-300">
                  <div className={`p-2 rounded-xl shrink-0 ${toast.type === 'success' ? 'bg-emerald-100 text-emerald-600' : toast.type === 'error' ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'}`}>
                      <Zap size={20}/>
                  </div>
                  <div className="flex-1">
                      <p className="text-xs font-black uppercase text-slate-800">{toast.title}</p>
                      <p className="text-[10px] text-slate-500 font-bold mt-1">{toast.message}</p>
                  </div>
                  <button onClick={() => removeToast(toast.id)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-300"><X size={14}/></button>
              </div>
          ))}
      </div>
    </div>
  );
};

export default Layout;
