import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Search, CheckCircle2, Printer, Download, MapPin, Hash, Users } from 'lucide-react';
import { fiscalApi } from '../api';

const Verification = () => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);
  const [error, setError] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    setLoading(true);
    setError('');
    setReceipt(null);

    try {
      // We'll create this JSON endpoint next
      const res = await fiscalApi.verifyReceipt(code);
      setReceipt(res.data);
    } catch (err) {
      setError('Receipt not found or invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-8 max-w-5xl mx-auto"
    >
      <div className="text-center mb-12">
        <div className="w-20 h-20 rounded-3xl bg-indigo-50 flex items-center justify-center text-indigo-600 mx-auto mb-6">
          <ShieldCheck size={40} />
        </div>
        <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight mb-2">Compliance Verification</h1>
        <p className="text-slate-400 font-medium">Verify fiscal receipts and cryptographic signatures instantly.</p>
      </div>

      <div className="max-w-2xl mx-auto mb-12">
        <form onSubmit={handleVerify} className="relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={24} />
          <input 
            type="text" 
            placeholder="Enter Receipt Verification Number (RCTVNUM)..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full pl-16 pr-32 py-6 bg-white border border-slate-100 rounded-[2.5rem] text-lg font-bold text-slate-900 focus:outline-none focus:ring-8 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all shadow-sm"
          />
          <button 
            type="submit"
            disabled={loading}
            className="absolute right-3 top-1/2 -translate-y-1/2 px-8 py-4 bg-indigo-600 text-white rounded-[1.8rem] font-black uppercase text-xs tracking-widest hover:bg-indigo-700 transition-all disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>
        {error && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-rose-500 text-center mt-4 font-bold text-sm uppercase tracking-wider">{error}</motion.p>
        )}
      </div>

      <AnimatePresence mode="wait">
        {receipt && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            {/* Virtual Receipt Preview */}
            <div className="bg-white border border-slate-100 rounded-[3.5rem] p-10 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600" />
              
              <div className="text-center mb-10">
                <h3 className="font-black text-xl uppercase tracking-tighter mb-1">{receipt.machine?.taxpayerName || 'FISCAL PRISM NODE'}</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed">
                  {receipt.machine?.address}<br/>
                  TIN: {receipt.machine?.tin} | VRN: {receipt.machine?.vrn}
                </p>
              </div>

              <div className="border-y border-dashed border-slate-200 py-6 my-6 space-y-2">
                <div className="flex justify-between text-xs font-bold uppercase tracking-tight">
                  <span className="text-slate-400">Receipt No</span>
                  <span>{receipt.rctNum}</span>
                </div>
                <div className="flex justify-between text-xs font-bold uppercase tracking-tight">
                  <span className="text-slate-400">Date/Time</span>
                  <span>{receipt.date} {receipt.time}</span>
                </div>
                <div className="flex justify-between text-xs font-bold uppercase tracking-tight">
                  <span className="text-slate-400">Fiscal Code</span>
                  <span className="text-indigo-600">{receipt.rctvNum}</span>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                {receipt.items?.map((item: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <div>
                      <p className="font-black text-slate-900">{item.DESC}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{item.QTY} x {item.AMT.toLocaleString()}</p>
                    </div>
                    <p className="font-black text-slate-900">{(item.QTY * item.AMT).toLocaleString()}</p>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-6 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-bold text-slate-400">TOTAL EXCL</span>
                  <span className="text-sm font-black">{receipt.totalTaxExcl.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-2xl font-black tracking-tighter">
                  <span className="text-slate-900">TOTAL INCL</span>
                  <span className="text-indigo-600">{receipt.totalTaxIncl.toLocaleString()} TZS</span>
                </div>
              </div>

              <div className="mt-12 text-center">
                <div className="w-32 h-32 bg-slate-50 border border-slate-100 rounded-2xl mx-auto flex items-center justify-center text-slate-200">
                  <ShieldCheck size={48} />
                </div>
                <p className="text-[10px] font-black text-indigo-600 uppercase mt-4 tracking-[0.2em]">Authentic Fiscal Receipt</p>
              </div>
            </div>

            {/* Audit Details */}
            <div className="space-y-6">
              <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white">
                <div className="flex items-center gap-3 mb-6">
                  <CheckCircle2 className="text-emerald-400" size={24} />
                  <h4 className="font-black uppercase tracking-widest text-xs">Security Verified</h4>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Electronic Signature</p>
                    <p className="text-xs font-mono break-all text-slate-300 bg-slate-800 p-4 rounded-2xl">
                      {receipt.rawXml?.match(/<EFDMSSIGNATURE>(.*)<\/EFDMSSIGNATURE>/)?.[1]?.substring(0, 64)}...
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-800 p-4 rounded-2xl">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Machine S/N</p>
                      <p className="text-sm font-black">{receipt.machine?.serial}</p>
                    </div>
                    <div className="bg-slate-800 p-4 rounded-2xl">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Protocol</p>
                      <p className="text-sm font-black">VFD-TRA-2.1</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8">
                <h4 className="font-black text-slate-900 uppercase tracking-widest text-xs mb-6">Metadata</h4>
                <div className="space-y-4">
                  {[
                    { label: 'Customer', value: receipt.custName || 'CASH CUSTOMER', icon: <Users size={16} /> },
                    { label: 'Z-Number', value: receipt.zNum, icon: <Hash size={16} /> },
                    { label: 'Location', value: receipt.machine?.city, icon: <MapPin size={16} /> },
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                      <div className="flex items-center gap-3">
                        <div className="text-slate-400">{item.icon}</div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.label}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-900">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <button className="flex-1 py-5 bg-white border border-slate-100 rounded-3xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-slate-50 transition-all shadow-sm">
                  <Printer size={16} /> Print Copy
                </button>
                <button className="flex-1 py-5 bg-slate-900 text-white rounded-3xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-lg">
                  <Download size={16} /> Download PDF
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Verification;
