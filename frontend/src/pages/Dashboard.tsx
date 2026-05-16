import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  Activity, 
  Server, 
  Database,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Globe,
  ArrowDownRight,
  Cpu
} from 'lucide-react';
import { machineApi } from '../api';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>({
    machines: 0,
    receipts: 0,
    zReports: 0,
    syncHealth: '99.9%',
    latency: '42ms'
  });
  const [activity, setActivity] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsRes, activityRes] = await Promise.all([
        machineApi.getStats(),
        machineApi.getRecentActivity()
      ]);
      setStats(statsRes.data);
      setActivity(activityRes.data);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
  };

  return (
    <div className="space-y-12 pb-20">
      {/* Hero Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div>
          <motion.p 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-indigo-600 font-black tracking-[0.2em] uppercase text-[11px] mb-3"
          >
            System Real-time Monitoring
          </motion.p>
          <h1 className="text-5xl font-display font-black text-slate-900 tracking-tight leading-none">
            EFDMS <span className="text-slate-300">System Monitor</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4 bg-white p-2 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex -space-x-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center overflow-hidden">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 15}`} alt="User" />
              </div>
            ))}
          </div>
          <div className="pr-4 py-1">
            <p className="text-[10px] font-black text-slate-300 leading-none uppercase tracking-widest">ACTIVE NODES</p>
            <p className="text-sm font-black text-slate-900 mt-1">{stats.machines} Connected</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard 
          icon={<Zap className="text-amber-500" size={24} />} 
          label="Handshake Latency" 
          value={stats.latency} 
          trend="+0.2%" 
          color="amber"
          index={0}
        />
        <StatCard 
          icon={<TrendingUp className="text-indigo-500" size={24} />} 
          label="Total Receipts" 
          value={stats.receipts.toLocaleString()} 
          trend="+12%" 
          color="indigo"
          index={1}
        />
        <StatCard 
          icon={<ShieldCheck className="text-emerald-500" size={24} />} 
          label="Sync Health" 
          value={stats.syncHealth} 
          trend="Stable" 
          color="emerald"
          index={2}
        />
        <StatCard 
          icon={<Globe className="text-sky-500" size={24} />} 
          label="Z-Reports Submitted" 
          value={stats.zReports.toLocaleString()} 
          trend="+5%" 
          color="sky"
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Feed */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-display font-black text-slate-900 tracking-tight">Active Fiscal Stream</h3>
            <button className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors flex items-center gap-1">
              View History <ArrowUpRight size={16} />
            </button>
          </div>
          
          <div className="space-y-4">
            {activity.length === 0 ? (
              <div className="p-12 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200 text-center">
                <Activity className="mx-auto text-slate-300 mb-4" size={48} />
                <p className="text-slate-400 font-bold">Waiting for fiscal traffic...</p>
              </div>
            ) : (
              activity.map((item, i) => (
                <motion.div 
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="group flex items-center gap-6 p-6 bg-white border border-slate-100 rounded-[2.5rem] hover:shadow-2xl hover:shadow-slate-200/40 hover:border-indigo-100 transition-all cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-3xl bg-slate-50 group-hover:bg-indigo-50 flex items-center justify-center transition-all duration-500 group-hover:rotate-6">
                    <Activity size={26} className="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-md uppercase tracking-wider">Receipt Saved</span>
                      <span className="text-[11px] font-bold text-slate-300 tracking-tighter">SERIAL::{item.machine?.serial || 'N/A'}</span>
                    </div>
                    <h4 className="text-lg font-display font-black text-slate-900 leading-none">Receipt #{item.rctNum || '???'} Processed</h4>
                    <p className="text-sm text-slate-400 mt-2 font-medium">Digital signature verified. Tax Region: {item.region || 'N/A'}. Total: {(item.totalAmount || 0).toLocaleString()} TZS</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-slate-900">{item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</p>
                    <p className="text-xs font-bold text-slate-300 mt-1 uppercase tracking-widest">STABLE</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-8">
          <div className="p-10 bg-indigo-600 rounded-[3.5rem] text-white shadow-2xl shadow-indigo-200 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl transition-transform duration-1000 group-hover:scale-150" />
            <h3 className="text-3xl font-display font-black mb-3 relative z-10 leading-tight">Secure Node Syncing</h3>
            <p className="text-indigo-100 text-sm mb-10 leading-relaxed relative z-10 font-medium">Provision new hardware certificates to the sandbox environment instantly.</p>
            <Link to="/machines" className="w-full py-5 bg-white text-indigo-600 rounded-2xl font-black shadow-xl hover:shadow-2xl transition-all active:scale-95 relative z-10 text-lg flex items-center justify-center">
              Provision Node
            </Link>
          </div>

          <div className="p-8 bg-white border border-slate-100 rounded-[3rem] shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-display font-black text-slate-900">System Core</h3>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <div className="space-y-8">
              <HealthItem icon={<Server size={20} />} label="VFD Node Engine" status="Optimal" color="emerald" />
              <HealthItem icon={<Database size={20} />} label="Prisma Registry" status="Connected" color="indigo" />
              <HealthItem icon={<Cpu size={20} />} label="Hardware Sandbox" status="Running" color="emerald" />
              <HealthItem icon={<Zap size={20} />} label="TRA EFDMS Mock" status="Operational" color="emerald" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value, trend, color, index }: any) => {
  const isUp = trend.includes('+');
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.6 }}
      className="p-8 bg-white border border-slate-100 rounded-[2.5rem] shadow-sm hover:shadow-2xl hover:shadow-slate-100 transition-all duration-500 group"
    >
      <div className={`w-16 h-16 rounded-3xl bg-slate-50 group-hover:bg-${color}-50 flex items-center justify-center mb-8 transition-colors duration-500`}>
        {icon}
      </div>
      <p className="text-[11px] font-black text-slate-300 uppercase tracking-[0.2em] mb-3">{label}</p>
      <div className="flex items-baseline justify-between">
        <h3 className="text-4xl font-display font-black text-slate-900 tracking-tighter">{value}</h3>
        <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${isUp ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
          {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          <span className="text-[10px] font-black uppercase">{trend.replace('+', '')}</span>
        </div>
      </div>
    </motion.div>
  );
};

const HealthItem = ({ icon, label, status, color }: any) => (
  <div className="flex items-center justify-between group">
    <div className="flex items-center gap-4">
      <div className={`w-12 h-12 rounded-2xl bg-slate-50 group-hover:bg-${color}-50 flex items-center justify-center text-slate-400 group-hover:text-${color}-600 transition-all duration-500`}>
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-black text-slate-900">{label}</span>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{status}</span>
      </div>
    </div>
    <div className={`w-1.5 h-1.5 rounded-full bg-${color}-500 group-hover:scale-150 transition-transform`} />
  </div>
);

export default Dashboard;
