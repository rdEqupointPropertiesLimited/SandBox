import React, { useState, useEffect } from 'react';
import { machineApi } from '../api';
import { 
  Plus, 
  Search, 
  Cpu, 
  Activity, 
  ShieldCheck, 
  ArrowUpRight,
  X,
  Download,
  MapPin,
  Building,
  FileText,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Machines: React.FC = () => {
  const [machines, setMachines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    taxpayerName: '',
    tin: '',
    vrn: 'NOT REGISTERED',
    taxRegion: '',
    taxOffice: '',
    vfdType: 'VFDNormal',
    mobile: '',
    address: '',
    street: '',
    city: '',
    country: 'TANZANIA',
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<any>(null);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success'
  });

  useEffect(() => {
    loadMachines();
  }, []);

  const loadMachines = async () => {
    try {
      const res = await machineApi.list();
      setMachines(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await machineApi.create(formData);
      setShowModal(false);
      setFormData({
        taxpayerName: '',
        tin: '',
        vrn: 'NOT REGISTERED',
        taxRegion: '',
        taxOffice: '',
        vfdType: 'VFDNormal',
        mobile: '',
        address: '',
        street: '',
        city: '',
        country: 'TANZANIA',
      });
      loadMachines();
      showToast('Machine provisioned successfully', 'success');
    } catch (err) {
      showToast('Error creating machine', 'error');
    }
  };

  const handleDeleteClick = (machine: any) => {
    setSelectedMachine(machine);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedMachine) return;
    try {
      await machineApi.delete(selectedMachine.id);
      setShowDeleteModal(false);
      setSelectedMachine(null);
      loadMachines();
      showToast('Machine deleted successfully', 'success');
    } catch (err) {
      showToast('Error deleting machine', 'error');
    }
  };

  return (
    <div className="space-y-12 pb-20">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-5xl font-display font-black text-slate-900 tracking-tight leading-none">VFD Node <span className="text-slate-300">Registry</span></h1>
          <p className="text-slate-400 font-medium mt-3 text-lg">Orchestrate and provision virtual fiscal nodes across the network.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group hidden lg:block">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Filter by serial or TIN..." 
              className="pl-12 pr-6 py-4 bg-white border border-slate-100 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-indigo-50 transition-all outline-none w-72 shadow-sm"
            />
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="btn-primary"
          >
            <Plus size={24} />
            <span>Provision Node</span>
          </button>
        </div>
      </div>

      {/* Stats Quick View */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <QuickStat label="Active Nodes" value={machines.length.toString()} color="indigo" />
        <QuickStat label="Sync Health" value="Optimal" color="emerald" />
        <QuickStat label="Network Load" value="Minimal" color="sky" />
      </div>

      {/* Machines Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-slate-50 animate-pulse rounded-[3rem]" />
          ))}
        </div>
      ) : machines.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 bg-slate-50/50 rounded-[4rem] border border-dashed border-slate-100">
          <div className="w-20 h-20 rounded-3xl bg-white flex items-center justify-center shadow-sm mb-6">
            <Cpu className="text-slate-200" size={40} />
          </div>
          <h3 className="text-2xl font-display font-black text-slate-900">No Hardware Found</h3>
          <p className="text-slate-400 font-medium mt-2">Start by provisioning your first virtual fiscal node.</p>
          <button onClick={() => setShowModal(true)} className="mt-8 btn-secondary">
            Provision Machine
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {machines.map((machine, index) => (
            <MachineCard 
              key={machine.id} 
              machine={machine} 
              index={index} 
              onDelete={() => handleDeleteClick(machine)}
            />
          ))}
          
          <motion.button 
            whileHover={{ y: -8 }}
            onClick={() => setShowModal(true)}
            className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-slate-100 rounded-[3rem] hover:border-indigo-200 hover:bg-indigo-50/20 transition-all group min-h-[320px]"
          >
            <div className="w-20 h-20 rounded-[2rem] bg-slate-50 flex items-center justify-center mb-6 group-hover:bg-white transition-all duration-500 group-hover:shadow-xl group-hover:shadow-indigo-100">
              <Plus className="text-slate-300 group-hover:text-indigo-500" size={40} />
            </div>
            <p className="text-xl font-display font-black text-slate-900">Provision New Node</p>
            <p className="text-sm text-slate-400 font-medium mt-2">Deploy hardware instance</p>
          </motion.button>
        </div>
      )}

      {/* Provisioning Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center overflow-y-auto justify-center p-6 bg-slate-900/40 backdrop-blur-xl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[3.5rem] shadow-[0_32px_64px_rgba(0,0,0,0.1)] overflow-hidden border border-slate-50 my-auto"
            >
              <div className="p-12">
                <div className="flex items-center justify-between mb-10">
                  <div>
                    <h2 className="text-4xl font-display font-black text-slate-900 leading-none">Provision Node</h2>
                    <p className="text-slate-400 font-medium mt-3">Configure hardware identity and tax registration.</p>
                  </div>
                  <button onClick={() => setShowModal(false)} className="p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all">
                    <X size={28} className="text-slate-400" />
                  </button>
                </div>

                <form onSubmit={handleCreate} className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <InputField label="Taxpayer Name" value={formData.taxpayerName} onChange={(v: string) => setFormData({...formData, taxpayerName: v})} placeholder="e.g. EQUPOINT SYSTEMS" />
                    <InputField label="TIN Number" value={formData.tin} onChange={(v: string) => setFormData({...formData, tin: v})} placeholder="9 digits" />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <InputField label="VRN (Optional)" value={formData.vrn} onChange={(v: string) => setFormData({...formData, vrn: v})} placeholder="NOT REGISTERED" />
                    <InputField label="Mobile Number" value={formData.mobile} onChange={(v: string) => setFormData({...formData, mobile: v})} placeholder="e.g. 255712345678" />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <InputField label="Tax Region" value={formData.taxRegion} onChange={(v: string) => setFormData({...formData, taxRegion: v})} placeholder="e.g. DAR ES SALAAM" />
                    <InputField label="Tax Office" value={formData.taxOffice} onChange={(v: string) => setFormData({...formData, taxOffice: v})} placeholder="e.g. Kinondoni" />
                  </div>

                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">VFD Type</label>
                    <select 
                      value={formData.vfdType}
                      onChange={e => setFormData({...formData, vfdType: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl text-base font-bold focus:ring-4 focus:ring-indigo-50 transition-all outline-none appearance-none cursor-pointer"
                    >
                      <option value="VFDNormal">VFDNormal</option>
                      <option value="VFDNormalPlus">VFDNormalPlus</option>
                      <option value="VFDRetail">VFDRetail</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <InputField label="Street / Area" value={formData.street} onChange={(v: string) => setFormData({...formData, street: v})} placeholder="e.g. Victoria" />
                    <InputField label="City" value={formData.city} onChange={(v: string) => setFormData({...formData, city: v})} placeholder="e.g. Dar Es Salaam" />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <InputField label="Country" value={formData.country} onChange={(v: string) => setFormData({...formData, country: v})} placeholder="TANZANIA" />
                    <InputField label="Postal Address" value={formData.address} onChange={(v: string) => setFormData({...formData, address: v})} placeholder="e.g. P.O. BOX 123" />
                  </div>

                  <div className="pt-6 flex gap-6">
                    <button type="button" onClick={() => setShowModal(false)} className="flex-1 btn-secondary justify-center py-5">
                      Discard
                    </button>
                    <button type="submit" className="flex-1 btn-primary justify-center py-5 text-lg">
                      Deploy Hardware
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10">
                <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mb-8 mx-auto">
                  <AlertTriangle size={40} />
                </div>
                <h3 className="text-3xl font-display font-black text-slate-900 mb-4 text-center">Delete Machine?</h3>
                <p className="text-slate-500 font-medium leading-relaxed text-center">
                  Permanently remove <strong className="text-slate-900">{selectedMachine?.serial}</strong> and all related fiscal records? This cannot be undone.
                </p>
                <div className="mt-10 flex flex-col gap-3">
                  <button 
                    onClick={confirmDelete}
                    className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black shadow-xl shadow-rose-100 hover:bg-rose-700 transition-all active:scale-95"
                  >
                    Confirm Deletion
                  </button>
                  <button 
                    onClick={() => setShowDeleteModal(false)}
                    className="w-full py-4 bg-slate-50 text-slate-400 rounded-2xl font-black hover:bg-slate-100 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9, x: '-50%' }}
            animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            className="fixed bottom-12 left-1/2 z-[100] px-8 py-5 rounded-[2rem] bg-slate-900/90 backdrop-blur-2xl border border-white/10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] flex items-center gap-5 min-w-[400px]"
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
              {toast.type === 'success' ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                {toast.type === 'success' ? 'Operation Success' : 'Operation Failed'}
              </p>
              <p className="text-white font-bold text-lg">{toast.message}</p>
            </div>
            
            {/* Progress line */}
            <motion.div 
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 4, ease: "linear" }}
              className={`absolute bottom-0 left-0 h-1 rounded-full ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const InputField = ({ label, value, onChange, placeholder, required = true }: any) => (
  <div className="space-y-3">
    <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">{label}</label>
    <input 
      required={required}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl text-base font-bold focus:ring-4 focus:ring-indigo-50 transition-all outline-none"
    />
  </div>
);

const QuickStat = ({ label, value, color }: any) => (
  <div className="p-8 bg-white border border-slate-100 rounded-[2.5rem] shadow-sm flex items-center justify-between">
    <div>
      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-2xl font-display font-black text-slate-900 tracking-tight">{value}</p>
    </div>
    <div className={`w-12 h-12 rounded-2xl bg-${color}-50 flex items-center justify-center text-${color}-500 shadow-inner`}>
      <Activity size={22} />
    </div>
  </div>
);

const MachineCard = ({ machine, index, onDelete }: any) => {
  const isRegistered = machine.status === 'REGISTERED';
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="group bg-white border border-slate-100 rounded-[3rem] p-10 hover:shadow-[0_24px_64px_rgba(0,0,0,0.06)] hover:border-indigo-100 transition-all duration-700 flex flex-col h-full relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/30 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-indigo-100/50 transition-colors duration-700" />
      
      <div className="flex items-start justify-between mb-10 relative z-10">
        <div className={`w-16 h-16 rounded-[1.75rem] ${isRegistered ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'bg-slate-50 text-slate-300'} flex items-center justify-center transition-all duration-700 group-hover:scale-110`}>
          <Cpu size={32} />
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full font-black text-[10px] uppercase tracking-wider ${
          isRegistered ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
        }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${isRegistered ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          {machine.status}
        </div>
      </div>

      <div className="flex-1 relative z-10">
        <h3 className="text-2xl font-display font-black text-slate-900 tracking-tight leading-tight mb-3">
          {machine.serial}
        </h3>
        <p className="text-sm font-black text-indigo-600/60 uppercase tracking-widest mb-4">{machine.taxpayerName}</p>
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-slate-400">
            <ShieldCheck size={16} />
            <span className="text-sm font-bold tracking-tight">TIN: {machine.tin}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <Building size={16} />
            <span className="text-sm font-bold tracking-tight">{machine.taxOffice}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <MapPin size={16} />
            <span className="text-sm font-bold tracking-tight">{machine.taxRegion}</span>
          </div>
        </div>
      </div>

      <div className="mt-10 pt-8 border-t border-slate-50 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <a 
            href={machineApi.downloadPfx(machine.id)}
            className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-indigo-50 hover:text-indigo-600 transition-all active:scale-90 shadow-sm"
            title="Download PFX"
          >
            <Download size={20} />
          </a>
          <a 
            href={machineApi.downloadCredentials(machine.id)}
            className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-600 transition-all active:scale-90 shadow-sm"
            title="Download User.txt"
          >
            <FileText size={20} />
          </a>
          <button 
            onClick={onDelete}
            className="w-12 h-12 bg-slate-50 text-rose-400 rounded-2xl flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-90 shadow-sm"
            title="Delete Node"
          >
            <Trash2 size={20} />
          </button>
        </div>
        
        <Link 
          to={`/machines/${machine.id}`}
          className="flex items-center gap-2 bg-slate-900 text-white pl-6 pr-4 py-3 rounded-2xl font-black text-xs group-hover:bg-indigo-600 transition-all shadow-lg shadow-slate-100"
        >
          EXPLORE NODE
          <ArrowUpRight size={18} />
        </Link>
      </div>
    </motion.div>
  );
};

export default Machines;
