import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { machineApi } from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  Info,
  Key,
  ShieldCheck,
  Activity,
  Zap,
  Database,
  RefreshCcw,
  Globe,
  Fingerprint,
  RotateCcw,
  Lock,
  FileText,
  Edit2,
  Check,
  X,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';

const MachineDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [machine, setMachine] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success'
  });

  useEffect(() => {
    loadMachine();
  }, [id]);

  const loadMachine = async () => {
    try {
      const res = await machineApi.get(id!);
      setMachine(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const handleDeleteClick = () => {
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await machineApi.delete(id!);
      navigate('/machines');
    } catch (err) {
      showToast('Error deleting machine', 'error');
    }
  };

  const setCommand = async (code: number, msg: string) => {
    try {
      await machineApi.update(id!, {
        registration: {
          update: {
            commandCode: code,
            commandMsg: msg
          }
        }
      });
      loadMachine();
      showToast('Command executed successfully', 'success');
    } catch (err) {
      showToast('Error updating command', 'error');
    }
  };

  const updateMachineField = async (field: string, value: any) => {
    try {
      await machineApi.update(id!, { [field]: value });
      loadMachine();
      showToast(`${field.toUpperCase()} updated successfully`, 'success');
    } catch (err) {
      showToast(`Error updating ${field}`, 'error');
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-48 gap-6">
      <div className="relative">
        <div className="w-20 h-20 border-4 border-indigo-100 rounded-full animate-ping absolute inset-0" />
        <div className="w-20 h-20 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin relative z-10" />
      </div>
      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-xs">Synchronizing Hardware Profiles</p>
    </div>
  );

  if (!machine) return (
    <div className="text-center py-48">
      <h2 className="text-4xl font-display font-black text-slate-900">Node Not Found</h2>
      <Link to="/machines" className="text-indigo-600 font-black mt-6 inline-flex items-center gap-2 hover:gap-3 transition-all">
        <ArrowLeft size={20} />
        Return to Hardware Registry
      </Link>
    </div>
  );

  const reg = machine.registration;
  const latestToken = machine.tokens?.[0];
  const handleRefreshToken = async () => {
    try {
      await machineApi.refreshToken(id!);
      loadMachine();
      showToast('Access token refreshed', 'success');
    } catch (err) {
      showToast('Error refreshing token', 'error');
    }
  };

  return (
    <div className="space-y-10 pb-24 max-w-[1400px] mx-auto">
      {/* Detail Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-4">
        <div className="flex items-center gap-6">
          <Link to="/machines">
            <motion.div
              whileHover={{ x: -5 }}
              className="w-12 h-12 bg-white border border-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all shadow-sm"
            >
              <ArrowLeft size={24} />
            </motion.div>
          </Link>
          <div>
            <h1 className="text-3xl font-display font-black text-slate-900 tracking-tight leading-none">{machine.serial}</h1>
            <p className="text-slate-400 font-bold mt-1 flex items-center gap-2 uppercase text-xs tracking-widest">
              {machine.taxpayerName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={loadMachine} className="btn-secondary py-2.5">
            <RefreshCcw size={18} />
            <span>Refresh State</span>
          </button>
          <button onClick={handleDeleteClick} className="btn-primary bg-rose-600 border-rose-600 hover:bg-rose-700 hover:border-rose-700 py-2.5 text-white">
            <Trash2 size={18} />
            <span>Delete Node</span>
          </button>
          <a href={machineApi.downloadPfx(machine.id)} className="btn-primary py-2.5">
            <Download size={18} />
            <span>Download PFX</span>
          </a>
          <a href={machineApi.downloadCredentials(machine.id)} className="btn-primary bg-emerald-600 border-emerald-600 hover:bg-emerald-700 hover:border-emerald-700 py-2.5">
            <FileText size={18} />
            <span>Download User.txt</span>
          </a>
        </div>
      </div>

      {/* 6-Card Grid Layout Matching machine.jpeg */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Card 1: Basic Information */}
        <DetailCard
          title="Basic Information"
          icon={<Info className="text-indigo-600" size={18} />}
        >
          <div className="grid grid-cols-2 gap-y-8 gap-x-4">
            <DataField label="TIN" value={machine.tin} />
            <DataFieldWithEdit
              label="VRN"
              value={machine.vrn || 'NOT REGISTERED'}
              onEdit={(val: string) => updateMachineField('vrn', val)}
            />
            <DataField label="REGISTRATION ID" value={reg?.regId || 'N/A'} />
            <DataField label="SERIAL NUMBER" value={machine.serial} />
          </div>
        </DetailCard>

        {/* Card: Location Details */}
        <DetailCard
          title="Location Details"
          icon={<Globe className="text-indigo-600" size={18} />}
        >
          <div className="grid grid-cols-2 gap-y-8 gap-x-4">
            <DataField label="STREET / AREA" value={machine.street || 'N/A'} />
            <DataField label="CITY" value={machine.city || 'N/A'} />
            <DataField label="COUNTRY" value={machine.country || 'TANZANIA'} />
            <DataField label="POSTAL ADDRESS" value={machine.address || 'N/A'} />
            <DataField label="REGION" value={machine.taxRegion} />
            <DataField label="TAX OFFICE" value={machine.taxOffice} />
          </div>
        </DetailCard>

        {/* Card 2: Credentials */}
        <DetailCard
          title="Credentials"
          icon={<Key className="text-indigo-600" size={18} />}
        >
          <div className="space-y-8">
            <DataFieldWithAction
              label="USERNAME"
              value={reg?.username || 'Not Registered'}
              onAction={() => copyToClipboard(reg?.username, 'user')}
              actionLabel={copiedField === 'user' ? 'Copied' : 'Copy'}
            />
            <DataFieldWithAction
              label="PASSWORD"
              value={reg?.password ? '••••••••' : 'Not Registered'}
              onAction={() => copyToClipboard(reg?.password, 'pass')}
              actionLabel={copiedField === 'pass' ? 'Copied' : 'Copy'}
            />
          </div>
        </DetailCard>

        {/* Card 3: Certificate */}
        <DetailCard
          title="Certificate"
          icon={<ShieldCheck className="text-indigo-600" size={18} />}
        >
          <div className="space-y-8">
            <DataField label="CERTIFICATE FILE" value={`${machine.serial}.pfx`} />
            <DataFieldWithAction
              label="CERTIFICATE KEY"
              value={machine.serial}
              onAction={() => copyToClipboard(machine.serial, 'key')}
              actionLabel={copiedField === 'key' ? 'Copied' : 'Copy'}
            />
          </div>
        </DetailCard>

        {/* Card 4: System Information */}
        <DetailCard
          title="System Information"
          icon={<Database className="text-indigo-600" size={18} />}
        >
          <div className="grid grid-cols-2 gap-y-8 gap-x-4">
            <div className="col-span-full">
              <DataField label="UIN" value={reg?.uin || 'N/A'} />
            </div>
            <DataField label="ROUTING KEY" value={reg?.routingKey || 'vfdrct'} />
            <DataField label="GC" value={reg?.gc || 0} />
            <DataField label="DC" value={reg?.dc || 0} />
          </div>
        </DetailCard>

        {/* Card 5: Access Token */}
        <DetailCard
          title="Access Token"
          icon={<Fingerprint className="text-indigo-600" size={18} />}
          headerAction={
            <button
              onClick={handleRefreshToken}
              className="px-4 py-1.5 border border-indigo-600 text-indigo-600 rounded-full text-xs font-bold hover:bg-indigo-50 transition-all active:scale-95"
            >
              Refresh Token
            </button>
          }
        >
          <div className="space-y-8">
            <DataFieldWithAction
              label="TOKEN"
              value={latestToken ? `${latestToken.accessToken.substring(0, 32)}...` : 'No Active Token'}
              onAction={() => latestToken && copyToClipboard(latestToken.accessToken, 'token')}
              actionLabel={copiedField === 'token' ? 'Copied' : 'Copy'}
            />
            <div className="grid grid-cols-2 gap-4 pt-2">
              <DataField label="REQUESTED" value={latestToken ? new Date(latestToken.createdAt).toLocaleString() : '-'} />
              <DataField label="EXPIRES IN" value={latestToken ? (latestToken.expiresIn >= 86399 ? '24 hours' : `${latestToken.expiresIn} seconds`) : '-'} />
            </div>
          </div>
        </DetailCard>

        {/* Card 6: Registration Status */}
        <DetailCard
          title="Registration Status"
          icon={<Activity className="text-indigo-600" size={18} />}
        >
          <div className="grid grid-cols-2 gap-y-8 gap-x-4">
            <div className="col-span-full">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">COMMAND STATUS</p>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-md font-black text-[10px] uppercase tracking-wider ${reg?.commandCode === 7 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                  {reg?.commandMsg || 'ACTIVATED'}
                </span>
                <span className="text-xs font-bold text-slate-400">Code: {reg?.commandCode || 7}</span>
              </div>
            </div>
            <div className="col-span-full">
              <DataField label="LAST DC RESET" value={reg?.lastDcReset ? new Date(reg.lastDcReset).toLocaleString() : 'N/A'} />
            </div>
            <DataField label="RECEIPT CODE" value={reg?.receiptCode || 'N/A'} />
            <DataField label="TOKEN PATH" value={reg?.tokenPath || 'vfdtoken'} />
          </div>
        </DetailCard>

      </div>

      {/* Token History Section */}
      <div className="pt-10">
        <h3 className="text-xl font-display font-black text-slate-900 mb-6 flex items-center gap-2">
          <Fingerprint size={20} className="text-indigo-600" />
          Token Transmission History
        </h3>
        <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Issued At</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Lifespan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {machine.tokens?.slice(0, 5).map((t: any, i: number) => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-900">{new Date(t.createdAt).toLocaleString()}</p>
                    <p className="text-[10px] font-bold text-slate-400 font-mono mt-1">{t.accessToken.substring(0, 16)}...</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${i === 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                      }`}>
                      {i === 0 ? 'Active' : 'Expired'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-black text-xs text-slate-400">
                    {t.expiresIn ? (t.expiresIn >= 86399 ? '24h' : `${t.expiresIn}s`) : '60s'}
                  </td>
                </tr>
              ))}
              {(!machine.tokens || machine.tokens.length === 0) && (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-slate-400 font-bold uppercase text-xs tracking-widest">
                    No tokens requested yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Control Overrides (Extra Feature beyond screenshot) */}
      <div className="pt-10">
        <h3 className="text-xl font-display font-black text-slate-900 mb-6 flex items-center gap-2">
          <Zap size={20} className="text-indigo-600" />
          Node Command Overrides
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <OverrideButton
            active={reg?.commandCode === 7}
            onClick={() => setCommand(7, 'ACTIVATED')}
            label="Activate Node"
            sub="Set status to Code: 7"
            color="emerald"
            icon={<ShieldCheck />}
          />
          <OverrideButton
            active={reg?.commandCode === 8}
            onClick={() => setCommand(8, 'Device blocked by TRA')}
            label="Block Device"
            sub="Set status to Code: 8"
            color="rose"
            icon={<Lock />}
          />
          <OverrideButton
            active={reg?.commandCode === 18}
            onClick={() => setCommand(18, 'Re-Registration Required')}
            label="Force Re-Reg"
            sub="Set status to Code: 18"
            color="amber"
            icon={<RotateCcw />}
          />
        </div>
      </div>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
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
              className="relative w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden"
            >
              <div className="p-8">
                <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-6">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-2xl font-display font-black text-slate-900 mb-3">Delete Machine</h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                  Are you sure you want to permanently delete <strong className="text-slate-900">{machine.serial}</strong> and all its related records (receipts, z-reports, etc.)? This action cannot be undone.
                </p>
                <div className="mt-8 flex items-center gap-4">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 btn-secondary py-3"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="flex-1 btn-primary bg-rose-600 border-rose-600 hover:bg-rose-700 hover:border-rose-700 py-3 text-white"
                  >
                    Yes, Delete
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

const DetailCard = ({ title, icon, children, headerAction }: any) => (
  <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm hover:shadow-md transition-all duration-300 h-full flex flex-col">
    <div className="flex items-center justify-between mb-8">
      <div className="flex items-center gap-3">
        {icon}
        <h3 className="font-display font-black text-slate-900 text-base">{title}</h3>
      </div>
      {headerAction}
    </div>
    <div className="flex-1">
      {children}
    </div>
  </div>
);
const DataField = ({ label, value }: any) => (
  <div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</p>
    <p className="text-sm font-bold text-slate-900 break-all">{value}</p>
  </div>
);

const DataFieldWithEdit = ({ label, value, onEdit }: any) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);

  const handleSubmit = () => {
    onEdit(editValue);
    setIsEditing(false);
  };

  return (
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</p>
      {isEditing ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="text-sm font-bold text-slate-900 border-b-2 border-indigo-600 outline-none w-full bg-transparent pb-1"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />
          <div className="flex items-center gap-1">
            <button onClick={handleSubmit} className="p-1 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-colors">
              <Check size={16} />
            </button>
            <button onClick={() => setIsEditing(false)} className="p-1 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between group h-8">
          <p className="text-sm font-bold text-slate-900 break-all">{value}</p>
          <button
            onClick={() => {
              setEditValue(value === 'NOT REGISTERED' ? '' : value);
              setIsEditing(true);
            }}
            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg transition-all"
          >
            <Edit2 size={12} />
          </button>
        </div>
      )}
    </div>
  );
};

const DataFieldWithAction = ({ label, value, onAction, actionLabel }: any) => (
  <div className="flex items-end justify-between group">
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</p>
      <p className="text-sm font-bold text-slate-900">{value}</p>
    </div>
    <button
      onClick={onAction}
      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-widest"
    >
      {actionLabel}
    </button>
  </div>
);

const OverrideButton = ({ active, onClick, label, sub, color, icon }: any) => {
  const colorMap: any = {
    emerald: {
      active: 'bg-emerald-50 border-emerald-100 ring-emerald-200 text-emerald-700',
      icon: 'bg-emerald-500 text-white'
    },
    rose: {
      active: 'bg-rose-50 border-rose-100 ring-rose-200 text-rose-700',
      icon: 'bg-rose-500 text-white'
    },
    amber: {
      active: 'bg-amber-50 border-amber-100 ring-amber-200 text-amber-700',
      icon: 'bg-amber-500 text-white'
    }
  };

  const colors = colorMap[color];

  return (
    <button
      onClick={onClick}
      className={`p-6 rounded-[2rem] border text-left transition-all ${active
          ? colors.active
          : 'bg-white border-slate-100 hover:border-indigo-100'
        }`}
    >
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${active ? colors.icon : 'bg-slate-50 text-slate-300'
        }`}>
        {React.cloneElement(icon, { size: 20 })}
      </div>
      <p className={`text-sm font-black uppercase tracking-widest ${active ? '' : 'text-slate-900'}`}>{label}</p>
      <p className="text-xs font-medium text-slate-400 mt-1">{sub}</p>
    </button>
  );
};

export default MachineDetail;
