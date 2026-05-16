import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Search, Filter, Globe, Calendar } from 'lucide-react';
import { fiscalApi } from '../api';

const pageVariants: any = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

const ZReports = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const res = await fiscalApi.getZReports();
      setReports(res.data);
    } catch (err) {
      console.error('Error loading Z-Reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter(r => 
    r.zNumber?.toString().includes(searchTerm) || 
    r.machine?.serial?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div variants={pageVariants} initial="hidden" animate="visible" className="p-8">
      <div className="flex items-center justify-between mb-12">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
              <BarChart3 size={24} />
            </div>
            <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight">Z-Report Archive</h1>
          </div>
          <p className="text-slate-400 font-medium">Monitor daily closures and fiscal reconciliations per node.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-hover:text-amber-400 transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Search Z-Num or Serial..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 pr-6 py-4 bg-white border border-slate-100 rounded-3xl w-80 text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all shadow-sm"
            />
          </div>
          <button className="p-4 bg-white border border-slate-100 rounded-3xl text-slate-400 hover:text-amber-600 hover:shadow-lg transition-all">
            <Filter size={20} />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-[3.5rem] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/30">
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Closure Detail</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Node Origin</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Daily Totals</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tickets</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                      <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Syncing Archive...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <p className="text-slate-300 font-black text-2xl uppercase tracking-tighter">No closures recorded</p>
                  </td>
                </tr>
              ) : (
                filteredReports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors group cursor-pointer">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 group-hover:bg-amber-50 flex items-center justify-center transition-colors">
                          <Calendar size={18} className="text-slate-300 group-hover:text-amber-500" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900">Z-NUM #{r.zNumber}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{r.date}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-black text-slate-900">{r.machine?.taxpayerName || 'N/A'}</p>
                      <p className="text-[10px] font-bold text-amber-500 uppercase tracking-tight">{r.machine?.serial || 'N/A'}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-black text-slate-900">{r.dailyTotalAmount?.toLocaleString()} TZS</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">GROSS: {r.gross?.toLocaleString()}</p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-600">Fiscal: {r.ticketsFiscal}</span>
                        <span className="text-[10px] text-slate-400">Void: {r.ticketsVoid}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-black text-slate-900">{r.taxa_total?.toLocaleString()} TZS</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">NET: {r.taxa_net_total?.toLocaleString()}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-black text-emerald-600">{r.total_cash_sales?.toLocaleString()} TZS</p>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-lg uppercase tracking-wider">Closed</span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-bold text-slate-900">{new Date(r.createdAt).toLocaleDateString()}</p>
                      <p className="text-[10px] font-medium text-slate-400">{new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

export default ZReports;
