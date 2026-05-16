import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Cpu, 
  History, 
  Settings2,
  Bell,
  Search,
  Activity,
  Box,
  BarChart3
} from 'lucide-react';

const Layout: React.FC = () => {
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'System Monitor';
    if (path.startsWith('/machines')) return 'VFD Node Registry';
    if (path === '/receipts') return 'Receipt Transmissions';
    if (path === '/z-reports') return 'Z-Report Registry';
    if (path === '/verify') return 'Compliance Verification';
    if (path === '/stress-test') return 'VFD Stress Testing';
    return 'Monitor';
  };

  return (
    <div className="flex h-screen bg-[#fcfdfe] text-slate-900 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-72 border-r border-slate-100 bg-white flex flex-col relative z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="p-8 pb-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
            <Box className="text-white w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display font-black text-2xl tracking-tighter text-slate-900 leading-none">VFD<span className="text-indigo-600">.</span></h1>
            <p className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase mt-1">Sandbox Node</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-1">
          <NavItem to="/" icon={<LayoutDashboard size={22} />} label="System Monitor" />
          <NavItem to="/machines" icon={<Cpu size={22} />} label="VFD Registry" />
          <NavItem to="/receipts" icon={<History size={22} />} label="Receipt Logs" />
          <NavItem to="/z-reports" icon={<BarChart3 size={22} />} label="Z-Report Logs" />
          <NavItem to="/verify" icon={<Settings2 size={22} />} label="Verification" />
          <NavItem to="/stress-test" icon={<Activity size={22} />} label="Stress Test" />
        </nav>

        {/* User Card */}
        <div className="p-6 m-4 bg-slate-50/50 rounded-3xl border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-black text-indigo-600 shadow-sm">
              SM
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-slate-900 leading-none">Saleh Mohamed</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Dev Admin</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header */}
        <header className="h-24 bg-white/70 backdrop-blur-xl px-12 flex items-center justify-between shrink-0 z-10 border-b border-slate-50">
          <div className="flex items-center gap-8">
            <h2 className="text-3xl font-display font-black text-slate-900 tracking-tight">{getPageTitle()}</h2>
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full border border-emerald-100/50">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-black text-emerald-600 uppercase tracking-widest">Active Link</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative group hidden lg:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search resources..." 
                className="pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-100 transition-all w-64 outline-none"
              />
            </div>

            <div className="flex items-center gap-4">
              <button className="p-3 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-2xl transition-all relative">
                <Bell size={20} />
                <span className="absolute top-3 right-3 w-2 h-2 bg-indigo-500 border-2 border-white rounded-full"></span>
              </button>
              <div className="w-px h-6 bg-slate-100"></div>
              <button className="flex items-center gap-3 bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all active:scale-95 group">
                <Activity size={18} className="text-emerald-400" />
                <span>Health Check</span>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-auto bg-[#fcfdfe] p-12 pt-8">
          <div className="max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};

const NavItem = ({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) => (
  <NavLink
    to={to}
    className={({ isActive }) => `
      flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-500 group relative
      ${isActive 
        ? 'text-indigo-600 bg-indigo-50/50 font-bold' 
        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50 font-medium'}
    `}
  >
    {({ isActive }) => (
      <>
        {isActive && (
          <motion.div 
            layoutId="nav-pill"
            className="absolute inset-0 bg-white shadow-[0_4px_20px_rgba(99,102,241,0.1)] border border-indigo-100 rounded-2xl z-0"
          />
        )}
        <div className="relative z-10 flex items-center gap-4">
          <div className={`transition-all duration-500 ${isActive ? 'text-indigo-600' : 'group-hover:text-slate-600'}`}>
            {icon}
          </div>
          <span className="text-[15px] tracking-tight">{label}</span>
        </div>
        {isActive && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-6 w-1.5 h-1.5 bg-indigo-600 rounded-full z-10" />
        )}
      </>
    )}
  </NavLink>
);

export default Layout;
