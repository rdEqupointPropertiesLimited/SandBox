import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { vfdApi } from '../api';
import { Play, Square, Activity, CheckCircle2, XCircle, Clock, Zap, Trash2, RefreshCcw, Save, Plus, Server } from 'lucide-react';

const StressTest: React.FC = () => {
  const [apiUrl, setApiUrl] = useState('http://192.168.1.43:8000/api/receipts');
  const [companyId, setCompanyId] = useState('213');
  const [machineId, setMachineId] = useState('267');
  const [token, setToken] = useState('test_bearer_token');
  const [batchSize, setBatchSize] = useState(1000);
  const [delay, setDelay] = useState(0);
  const [concurrency, setConcurrency] = useState(10);
  const [scenario, setScenario] = useState<'single' | 'multi'>('single');
  const [machineConfigs, setMachineConfigs] = useState<any[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [metrics, setMetrics] = useState({ passed: 0, failed: 0, pending: 0, rpm: 0, avgLatency: 0 });
  const [logs, setLogs] = useState<any[]>([]);
  const [currentStatus, setCurrentStatus] = useState<{ step: string; detail: string; type: 'idle' | 'running' | 'success' | 'error' }>({ step: 'Idle', detail: 'Configure your test and press Launch', type: 'idle' });

  useEffect(() => { loadSavedConfig(); }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const loadSavedConfig = async () => {
    try {
      const res = await vfdApi.getStressTestConfig();
      if (res.data) {
        if (res.data.companyId) setCompanyId(res.data.companyId);
        if (res.data.machineId) setMachineId(res.data.machineId);
        if (res.data.token) setToken(res.data.token);
        if (res.data.batchSize) setBatchSize(res.data.batchSize);
        if (res.data.delay) setDelay(res.data.delay);
        if (res.data.scenario) setScenario(res.data.scenario);
        if (res.data.machineConfigs) setMachineConfigs(res.data.machineConfigs);
        if (res.data.apiUrl && res.data.apiUrl.length > 0) setApiUrl(res.data.apiUrl);
      }
    } catch (err) { console.error('Error loading config:', err); }
  };

  const saveConfiguration = async () => {
    setIsSaving(true);
    try {
      await vfdApi.saveStressTestConfig({ apiUrl, companyId, machineId, token, batchSize, delay, scenario, machineConfigs });
      showToast('Configuration saved!', 'success');
    } catch { showToast('Error saving.', 'error'); }
    finally { setIsSaving(false); }
  };

  const syncMachines = async () => {
    try {
      const res = await vfdApi.getMultiMachineConfig();
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        setMachineConfigs(res.data);
        showToast(`Synced ${res.data.length} active machines from registrations.`, 'success');
      } else {
        showToast('No active registrations found.', 'error');
      }
    } catch { showToast('Error syncing from database.', 'error'); }
  };

  const updateMC = (index: number, field: string, value: any) => {
    setMachineConfigs(prev => prev.map((m, i) => i === index ? { ...m, [field]: value } : m));
  };

  const addManual = () => {
    setMachineConfigs(prev => [...prev, { machineId: '', companyId: '', token: '', batchSize: 10, delay: 2000, concurrency: 1, active: true, isManual: true }]);
  };

  const removeMachine = (index: number) => setMachineConfigs(prev => prev.filter((_, i) => i !== index));

  const isRunningRef = useRef(isRunning);
  useEffect(() => { isRunningRef.current = isRunning; }, [isRunning]);
  const addLog = (log: any) => setLogs(prev => [log, ...prev].slice(0, 80));

  const startTest = async () => {
    if (isRunning) return;
    setIsRunning(true);
    isRunningRef.current = true;
    setCurrentStatus({ step: '🔌 Initializing...', detail: `Targeting: ${apiUrl}`, type: 'running' });
    setProgress(0);
    const totalToProcess = scenario === 'single' ? batchSize : machineConfigs.filter(m => m.active).reduce((a, m) => a + m.batchSize, 0);
    setMetrics({ passed: 0, failed: 0, pending: totalToProcess, rpm: 0, avgLatency: 0 });
    setLogs([]);
    const startTime = Date.now();
    let localPassed = 0, localFailed = 0, totalLatency = 0, completed = 0;

    addLog({ id: 'init', status: 'SUCCESS', message: `Started in ${scenario} mode (${totalToProcess} total)`, time: new Date().toLocaleTimeString() });

    const updateUI = () => {
      setProgress(Math.round((completed / totalToProcess) * 100));
      const mins = (Date.now() - startTime) / 60000;
      setMetrics({ passed: localPassed, failed: localFailed, pending: Math.max(0, totalToProcess - completed), rpm: mins > 0 ? Math.round(completed / mins) : 0, avgLatency: localPassed > 0 ? Math.round(totalLatency / localPassed) : 0 });
    };

    const send = async (i: number, mc: any, retry = 0) => {
      if (!isRunningRef.current) return;
      const custs = ['luvanga', 'Bakari Juma', 'Amani Sales Ltd', 'Zuberi Store'];
      const prods = ['Mark book', 'Ink Pen', 'Office Paper A4'];
      const cust = custs[Math.floor(Math.random() * custs.length)];
      const prod = prods[Math.floor(Math.random() * prods.length)];
      const t0 = Date.now();
      try {
        // Use the proxy-receipt endpoint to ensure we use the CURRENTly visible apiUrl
        const res = await axios.post('http://localhost:8001/api/proxy-receipt', {
          target_url: apiUrl,
          company_id: parseInt(mc.companyId), machine_id: mc.machineId,
          customer_name: cust, customer_vrn: 'STRESS_TEST',
          customer_id: null, customer_id_type: '6', customer_phone: null, payment_type: '1', discount: 0,
          products: [{ description: `${prod} ${i + 1}`, amount: 1000, quantity: 1, tax_group: '1' }]
        }, { headers: { Authorization: `Bearer ${mc.token}` } });
        const lat = Date.now() - t0;
        localPassed++; totalLatency += lat;
        const rctNum = res.data?.rctNum || res.data?.RCTNUM || res.data?.receipt_number || '—';
        const zNum = res.data?.zNum || res.data?.ZNUM || '—';
        const vfdSerial = res.data?.vfdSerial || res.data?.RECEIPTCODE || '—';
        addLog({
          id: `s-${mc.machineId}-${i}-${Date.now()}`,
          status: 'SUCCESS',
          httpStatus: 200,
          machineId: mc.machineId,
          companyId: mc.companyId,
          latency: lat,
          rctNum,
          zNum,
          vfdSerial,
          customer: cust,
          product: prod,
          retries: retry,
          time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 } as any),
        });
      } catch (err: any) {
        const errStatus = err.response?.status;
        if ((!errStatus || errStatus >= 500) && retry < 5) {
          addLog({
            id: `r-${mc.machineId}-${i}-${retry}-${Date.now()}`,
            status: 'RETRY',
            httpStatus: errStatus || 0,
            machineId: mc.machineId,
            companyId: mc.companyId,
            latency: Date.now() - t0,
            retries: retry + 1,
            errorMsg: err.response?.data?.message || err.message || 'Server Error',
            time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 } as any),
          });
          await new Promise(r => setTimeout(r, 2000));
          return send(i, mc, retry + 1);
        }
        localFailed++;
        addLog({
          id: `f-${mc.machineId}-${i}-${Date.now()}`,
          status: 'FAILED',
          httpStatus: errStatus || 0,
          machineId: mc.machineId,
          companyId: mc.companyId,
          latency: Date.now() - t0,
          retries: retry,
          customer: cust,
          product: prod,
          errorMsg: err.response?.data?.message || err.message || 'Unknown Error',
          errorDetail: JSON.stringify(err.response?.data || {}).substring(0, 200),
          time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 } as any),
        });
      }
    };

    const runMachine = async (mc: any) => {
      for (let i = 0; i < mc.batchSize; i += mc.concurrency) {
        if (!isRunningRef.current) break;
        const jobs = [];
        for (let j = i; j < Math.min(i + mc.concurrency, mc.batchSize); j++) {
          jobs.push((async () => { await send(j, mc); completed++; updateUI(); })());
        }
        await Promise.all(jobs);
        if (mc.delay > 0) await new Promise(r => setTimeout(r, mc.delay));
      }
    };

    if (scenario === 'single') {
      await runMachine({ machineId, companyId, token, batchSize, delay, concurrency });
    } else {
      await Promise.all(machineConfigs.filter(m => m.active && m.batchSize > 0).map(m => runMachine(m)));
    }
    setIsRunning(false);
    setCurrentStatus({ step: '🏁 Complete', detail: `${localPassed} passed, ${localFailed} failed`, type: 'success' });
  };

  const stopTest = () => setIsRunning(false);

  // ─── Shared input style ───
  const inp = "w-full px-4 py-3 bg-slate-50/80 border border-slate-200/60 rounded-xl font-bold text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all";
  const lbl = "text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1.5 block";

  return (
    <div className="space-y-6 pb-20">
      {/* ═══ HEADER BAR ═══ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-rose-600 font-black tracking-[0.2em] uppercase text-[11px] mb-1">Load Testing & Capacity Audit</motion.p>
          <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight">VFD <span className="text-slate-300">Stress Test</span></h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveConfiguration} disabled={isSaving} className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50">
            {isSaving ? <RefreshCcw className="animate-spin" size={16} /> : <Save size={16} />} Save
          </button>
          {!isRunning ? (
            <button onClick={startTest} className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95">
              <Play size={16} fill="currentColor" /> Launch Test
            </button>
          ) : (
            <button onClick={stopTest} className="flex items-center gap-2 px-6 py-3 bg-rose-600 text-white rounded-xl font-black text-sm shadow-lg shadow-rose-200 hover:bg-rose-700 transition-all active:scale-95">
              <Square size={16} fill="currentColor" /> Stop
            </button>
          )}
        </div>
      </div>

      {/* ═══ STATUS + PROGRESS ═══ */}
      <div className={`p-4 rounded-2xl border-2 flex items-center gap-4 transition-all duration-300 ${
        currentStatus.type === 'idle' ? 'bg-slate-50/50 border-slate-100' :
        currentStatus.type === 'running' ? 'bg-indigo-50 border-indigo-200' :
        currentStatus.type === 'success' ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
      }`}>
        <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
          currentStatus.type === 'running' ? 'bg-indigo-500 animate-pulse' :
          currentStatus.type === 'success' ? 'bg-emerald-500' :
          currentStatus.type === 'error' ? 'bg-rose-500' : 'bg-slate-300'
        }`} />
        <div className="flex-1 min-w-0">
          <span className="font-black text-slate-900 text-sm">{currentStatus.step}</span>
          <span className="text-xs text-slate-400 ml-3 font-mono">{currentStatus.detail}</span>
        </div>
        <div className="flex items-center gap-2 min-w-[120px]">
          <div className="flex-1 h-2 bg-slate-200/60 rounded-full overflow-hidden">
            <motion.div className="h-full bg-indigo-600 rounded-full" animate={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs font-black text-slate-500 w-10 text-right">{progress}%</span>
        </div>
      </div>

      {/* ═══ METRICS ROW ═══ */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: 'Passed', value: metrics.passed, icon: <CheckCircle2 size={14} />, bg: 'bg-emerald-50', text: 'text-emerald-600' },
          { label: 'Failed', value: metrics.failed, icon: <XCircle size={14} />, bg: 'bg-rose-50', text: 'text-rose-600' },
          { label: 'Pending', value: metrics.pending, icon: <Clock size={14} />, bg: 'bg-amber-50', text: 'text-amber-600' },
          { label: 'RPM', value: metrics.rpm, icon: <Zap size={14} />, bg: 'bg-indigo-50', text: 'text-indigo-600' },
          { label: 'Latency', value: `${metrics.avgLatency}ms`, icon: <Activity size={14} />, bg: 'bg-sky-50', text: 'text-sky-600' },
        ].map(m => (
          <div key={m.label} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl ${m.bg} ${m.text} flex items-center justify-center`}>{m.icon}</div>
            <div>
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{m.label}</p>
              <p className="text-lg font-black text-slate-900 leading-none mt-0.5">{m.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ═══ SHARED CONFIG + SCENARIO ═══ */}
      <div className="p-6 bg-white border border-slate-100 rounded-3xl">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1">
            <label className={lbl}>VFD API Endpoint (Shared)</label>
            <input type="text" value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} className={inp} />
          </div>
          <div className="w-64">
            <label className={lbl}>Test Scenario</label>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setScenario('single')} className={`px-4 py-3 rounded-xl font-bold text-xs transition-all ${scenario === 'single' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>Single</button>
              <button onClick={() => setScenario('multi')} className={`px-4 py-3 rounded-xl font-bold text-xs transition-all ${scenario === 'multi' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>Multi</button>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ MACHINE FLEET (full width) ═══ */}
      {scenario === 'single' ? (
        <div className="p-6 bg-white border border-slate-100 rounded-3xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Server size={16} className="text-indigo-600" />
              <h3 className="font-black text-slate-900 text-sm">Single Machine Configuration</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={saveConfiguration} disabled={isSaving} className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-100 transition-all disabled:opacity-50">
                {isSaving ? <RefreshCcw className="animate-spin" size={12} /> : <Save size={12} />} Save Config
              </button>
              {!isRunning ? (
                <button onClick={startTest} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold shadow-md hover:bg-indigo-700 transition-all">
                  <Play size={12} fill="currentColor" /> Launch Test
                </button>
              ) : (
                <button onClick={stopTest} className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold shadow-md hover:bg-rose-700 transition-all">
                  <Square size={12} fill="currentColor" /> Stop
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="col-span-1"><label className={lbl}>Company ID</label><input type="text" value={companyId} onChange={e => setCompanyId(e.target.value)} className={inp} /></div>
            <div className="col-span-1"><label className={lbl}>Machine Serial</label><input type="text" value={machineId} onChange={e => setMachineId(e.target.value)} className={inp} /></div>
            <div className="col-span-2"><label className={lbl}>Bearer Token</label><input type="text" value={token} onChange={e => setToken(e.target.value)} className={inp + " font-mono text-xs"} /></div>
            <div><label className={lbl}>Batch Size</label><input type="number" value={batchSize} onChange={e => setBatchSize(parseInt(e.target.value) || 0)} className={inp} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={lbl}>Delay (ms)</label><input type="number" value={delay} onChange={e => setDelay(parseInt(e.target.value) || 0)} className={inp} /></div>
              <div><label className={lbl}>Threads</label><input type="number" value={concurrency} onChange={e => setConcurrency(parseInt(e.target.value) || 1)} className={inp} /></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 bg-white border border-slate-100 rounded-3xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Server size={16} className="text-indigo-600" />
              <h3 className="font-black text-slate-900 text-sm">Machine Fleet</h3>
              <span className="ml-2 px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded-md">{machineConfigs.filter(m => m.active).length} ACTIVE</span>
            </div>
            <div className="flex gap-2">
              <button onClick={syncMachines} className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-100 transition-all">
                <RefreshCcw size={12} /> Sync DB
              </button>
              <button onClick={addManual} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 border border-indigo-200 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-all">
                <Plus size={12} /> Add Machine
              </button>
              <button onClick={saveConfiguration} disabled={isSaving} className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-100 transition-all disabled:opacity-50">
                {isSaving ? <RefreshCcw className="animate-spin" size={12} /> : <Save size={12} />} Save Config
              </button>
              {!isRunning ? (
                <button onClick={startTest} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold shadow-md hover:bg-indigo-700 transition-all">
                  <Play size={12} fill="currentColor" /> Launch Test
                </button>
              ) : (
                <button onClick={stopTest} className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold shadow-md hover:bg-rose-700 transition-all">
                  <Square size={12} fill="currentColor" /> Stop
                </button>
              )}
            </div>
          </div>

          {/* ─── Table Header ─── */}
          <div className="grid grid-cols-[40px_1fr_1fr_2fr_80px_80px_80px_40px] gap-3 px-4 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
            <div></div><div>Company ID</div><div>Machine ID</div><div>Bearer Token</div><div>Batch Size</div><div>Delay (ms)</div><div>Threads</div><div></div>
          </div>

          {/* ─── Table Rows ─── */}
          <div className="divide-y divide-slate-50 max-h-[400px] overflow-y-auto">
            {machineConfigs.length === 0 && (
              <div className="py-12 text-center">
                <Server size={32} className="mx-auto text-slate-200 mb-3" />
                <p className="text-sm font-bold text-slate-300">No machines configured</p>
                <p className="text-xs text-slate-300 mt-1">Click "Add Machine" or "Sync DB" to add entries</p>
              </div>
            )}
            {machineConfigs.map((m, idx) => (
              <div key={idx} className={`grid grid-cols-[40px_1fr_1fr_2fr_80px_80px_80px_40px] gap-3 px-4 py-3 items-center group hover:bg-slate-50/50 transition-colors ${!m.active ? 'opacity-40' : ''}`}>
                <div>
                  <input type="checkbox" checked={m.active} onChange={e => updateMC(idx, 'active', e.target.checked)} className="w-4 h-4 rounded text-indigo-600 cursor-pointer" />
                </div>
                <div>
                  <input type="text" value={m.companyId} onChange={e => updateMC(idx, 'companyId', e.target.value)} className="w-full px-3 py-2 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-lg text-sm font-bold outline-none transition-all" />
                </div>
                <div>
                  <input type="text" value={m.machineId} onChange={e => updateMC(idx, 'machineId', e.target.value)} className="w-full px-3 py-2 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-lg text-sm font-bold outline-none transition-all" />
                </div>
                <div>
                  <input type="text" value={m.token} onChange={e => updateMC(idx, 'token', e.target.value)} placeholder="Bearer token..." className="w-full px-3 py-2 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-lg text-xs font-mono outline-none transition-all" />
                </div>
                <div>
                  <input type="number" value={m.batchSize} onChange={e => updateMC(idx, 'batchSize', parseInt(e.target.value) || 0)} className="w-full px-3 py-2 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-lg text-sm font-bold text-center outline-none transition-all" />
                </div>
                <div>
                  <input type="number" value={m.delay} onChange={e => updateMC(idx, 'delay', parseInt(e.target.value) || 0)} className="w-full px-3 py-2 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-lg text-sm font-bold text-center outline-none transition-all" />
                </div>
                <div>
                  <input type="number" value={m.concurrency} onChange={e => updateMC(idx, 'concurrency', parseInt(e.target.value) || 1)} className="w-full px-3 py-2 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-lg text-sm font-bold text-center outline-none transition-all" />
                </div>
                <div>
                  <button onClick={() => removeMachine(idx)} className="w-8 h-8 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ TRAFFIC LOGS ═══ */}
      <div className="p-6 bg-white border border-slate-100 rounded-3xl flex flex-col h-[500px]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="font-black text-slate-900 text-sm flex items-center gap-2"><Activity size={16} className="text-indigo-600" /> Traffic Logs</h3>
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{logs.length} entries</span>
          </div>
          <button onClick={() => setLogs([])} className="flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-rose-600 transition-colors"><Trash2 size={14} /> Clear</button>
        </div>

        {/* Log Table Header */}
        <div className="grid grid-cols-[60px_70px_70px_60px_1fr_70px_60px] gap-2 px-3 py-2 text-[8px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 flex-shrink-0">
          <div>Status</div><div>HTTP</div><div>Machine</div><div>Latency</div><div>Details</div><div>Time</div><div>Retries</div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-200 gap-2">
                <Activity size={36} strokeWidth={1} /><p className="font-bold text-xs uppercase tracking-widest">No traffic yet</p>
              </div>
            ) : logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`grid grid-cols-[60px_70px_70px_60px_1fr_70px_60px] gap-2 px-3 py-2 items-start text-xs border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${
                  log.status === 'RETRY' ? 'bg-amber-50/30' : ''
                }`}
              >
                {/* Status Badge */}
                <div>
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                    log.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-700' :
                    log.status === 'RETRY' ? 'bg-amber-100 text-amber-700' :
                    'bg-rose-100 text-rose-700'
                  }`}>
                    {log.status === 'SUCCESS' ? <CheckCircle2 size={9} /> : log.status === 'RETRY' ? <RefreshCcw size={9} /> : <XCircle size={9} />}
                    {log.status === 'SUCCESS' ? 'OK' : log.status}
                  </span>
                </div>

                {/* HTTP Status */}
                <div>
                  <span className={`font-mono font-black text-[11px] ${
                    log.httpStatus === 200 ? 'text-emerald-600' :
                    log.httpStatus >= 500 ? 'text-rose-600' :
                    log.httpStatus >= 400 ? 'text-amber-600' : 'text-slate-400'
                  }`}>{log.httpStatus || '—'}</span>
                </div>

                {/* Machine */}
                <div className="truncate">
                  <span className="font-bold text-slate-700" title={log.machineId}>{log.machineId || '—'}</span>
                </div>

                {/* Latency */}
                <div>
                  <span className={`font-mono font-bold text-[11px] ${
                    (log.latency || 0) < 500 ? 'text-emerald-600' :
                    (log.latency || 0) < 2000 ? 'text-amber-600' : 'text-rose-600'
                  }`}>{log.latency ? `${log.latency}ms` : '—'}</span>
                </div>

                {/* Details */}
                <div className="min-w-0">
                  {log.status === 'SUCCESS' ? (
                    <div className="flex flex-wrap gap-1">
                      {log.rctNum && log.rctNum !== '—' && <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-bold">RCT:{log.rctNum}</span>}
                      {log.zNum && log.zNum !== '—' && <span className="px-1.5 py-0.5 bg-sky-50 text-sky-600 rounded text-[9px] font-bold">Z:{log.zNum}</span>}
                      {log.vfdSerial && log.vfdSerial !== '—' && <span className="px-1.5 py-0.5 bg-violet-50 text-violet-600 rounded text-[9px] font-bold truncate max-w-[120px]" title={log.vfdSerial}>VFD:{log.vfdSerial}</span>}
                      <span className="text-[9px] text-slate-400 font-medium">{log.customer} → {log.product}</span>
                    </div>
                  ) : log.status === 'RETRY' ? (
                    <span className="text-[10px] text-amber-600 font-medium">⏳ {log.errorMsg} — waiting 2s before retry #{log.retries}</span>
                  ) : (
                    <div>
                      <span className="text-[10px] text-rose-600 font-bold">{log.errorMsg}</span>
                      {log.errorDetail && <p className="text-[9px] text-slate-400 font-mono mt-0.5 truncate" title={log.errorDetail}>{log.errorDetail}</p>}
                    </div>
                  )}
                </div>

                {/* Time */}
                <div><span className="font-mono text-[10px] text-slate-400">{log.time}</span></div>

                {/* Retries */}
                <div>
                  {(log.retries || 0) > 0 ? (
                    <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 rounded text-[9px] font-black">{log.retries}×</span>
                  ) : (
                    <span className="text-[9px] text-slate-300">—</span>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast.show && (
          <motion.div initial={{ opacity: 0, y: 50, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0 }} className="fixed bottom-8 left-1/2 z-[100] px-6 py-4 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-white/10 shadow-2xl flex items-center gap-4">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
              {toast.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            </div>
            <p className="text-white font-bold">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StressTest;
