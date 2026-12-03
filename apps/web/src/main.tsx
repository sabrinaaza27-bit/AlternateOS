import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ReactFlow, Background, Controls, MiniMap, type Edge, type ReactFlowInstance } from '@xyflow/react';
import { Activity, ArrowLeftRight, ArrowRight, Check, ChevronDown, Clock3, Code2, Download, FlaskConical, GitBranch, HeartPulse, History, Home, Bug, FileText, Settings2, PanelRightOpen, Layers3, LoaderCircle, Network, Play, Plus, RotateCcw, Search, ShieldCheck, Trash2, X, Zap } from 'lucide-react';
import type { ButterflyAnalysis, Experiment, Fault, HealingSession, Invariant, Journey } from '../../../packages/shared-types/src/index.ts';
import '@xyflow/react/dist/style.css';
import './style.css';
import { WorkspaceMetrics, ExecutionConsole, TimelineRecords } from './components/workspace.tsx';
import { Badge, faultLabels, TimelineCard, InvestigationPanel, ComparisonEvidence, type TimelineNode } from './components/evidence.tsx';

async function api<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  const response = await fetch(`/api${path}`, body === undefined ? undefined : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message ?? 'Request failed');
  return data;
}
function Logo() { return <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 38 35H27l-4-7h4L20 15 11 31h9l3 6H2Z" fill="currentColor"/><path d="m20 3 6 11-6-3-9 16H7Z" fill="#d3baff"/></svg>; }
const nodeTypes = { timeline: TimelineCard };

function App() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [experimentId, setExperimentId] = useState('');
  const [timelineId, setTimelineId] = useState('');
  const [page, setPage] = useState<'explorer' | 'journey' | 'invariants' | 'history' | 'healing' | 'analysis' | 'overview' | 'bugs' | 'reports' | 'settings'>('explorer');
  const [journey, setJourney] = useState<Journey>();
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [faults, setFaults] = useState<Fault[]>(['latency', 'repeat-action', 'disconnect', 'api-failure']);
  const [budget, setBudget] = useState(6);
  const [seed, setSeed] = useState(2026);
  const [failureOnly, setFailureOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [detailTab, setDetailTab] = useState<'overview' | 'network' | 'state'>('overview');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [comparison, setComparison] = useState(false);
  const [compareId, setCompareId] = useState('');
  const [connected, setConnected] = useState(false);
  const [invariants, setInvariants] = useState<Invariant[]>([]);
  const [healingExperimentId, setHealingExperimentId] = useState('');
  const [healingTimelineIds, setHealingTimelineIds] = useState<string[]>([]);
  const [healingVariant, setHealingVariant] = useState<'vulnerable' | 'fixed'>('fixed');
  const [healingSessions, setHealingSessions] = useState<HealingSession[]>([]);
  const [expandedSessionId, setExpandedSessionId] = useState('');
  const [analysisExperimentId, setAnalysisExperimentId] = useState('');
  const [analysisTimelineId, setAnalysisTimelineId] = useState('');
  const [analysisRecords, setAnalysisRecords] = useState<ButterflyAnalysis[]>([]);
  const [analysisId, setAnalysisId] = useState('');
  const [analysisBudget, setAnalysisBudget] = useState(8);
  const [analysisRuns, setAnalysisRuns] = useState(2);
  const selectedAnalysis = analysisRecords.find(a => a.id === analysisId);
  useEffect(() => {
    let active = true;
    if (!analysisExperimentId) { setAnalysisRecords([]); return; }
    void api<ButterflyAnalysis[]>(`/experiments/${analysisExperimentId}/analyses`).then(records => {
      if (active) { setAnalysisRecords(records); setAnalysisId(id => records.some(r => r.id === id) ? id : records[0]?.id ?? ''); }
    }).catch(e => { if (active) setError(String(e)); });
    return () => { active = false; };
  }, [analysisExperimentId]);
  useEffect(() => {
    if (!comparison) return;
    const previous = document.activeElement;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    dialog?.querySelector<HTMLElement>('button')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setComparison(false);
      if (event.key !== 'Tab') return;
      const elements = dialog?.querySelectorAll<HTMLElement>('button:not(:disabled),select,a[href],input');
      const first = elements?.[0], last = elements?.[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); if (previous instanceof HTMLElement) previous.focus(); };
  }, [comparison]);
  const flowRef = useRef<ReactFlowInstance<TimelineNode, Edge> | null>(null);
  useEffect(() => {
    if (!healingExperimentId) { setHealingSessions([]); return; }
    void api<HealingSession[]>(`/experiments/${healingExperimentId}/healings`)
      .then(setHealingSessions)
      .catch(e => setError(String(e)));
  }, [healingExperimentId]);
  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>;
    const resize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { void flowRef.current?.fitView({ padding: .16 }); }, 150); };
    window.addEventListener('resize', resize);
    return () => { clearTimeout(resizeTimer); window.removeEventListener('resize', resize); };
  }, []);
  const refresh = useCallback(async () => {
    try { const data = await api<Experiment[]>('/experiments'); setExperiments(data); setExperimentId(id => id || data.find(e => e.status === 'completed' && !e.sourceTimelineId)?.id || data[0]?.id || ''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load experiments'); }
  }, []);
  useEffect(() => {
    void refresh();
    void api<{ journey: Journey; target: string }>('/project').then(p => { setJourney(p.journey); setTarget(p.target); }).catch(e => setError(String(e)));
    void api<Invariant[]>('/invariants').then(setInvariants).catch(e => setError(String(e)));
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout>;
    let closed = false;
    const connect = () => {
      socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      socket.onopen = () => setConnected(true);
      socket.onmessage = () => { void refresh(); };
      socket.onclose = () => { setConnected(false); if (!closed) retry = setTimeout(connect, 2000); };
    };
    connect();
    const poll = setInterval(() => { void refresh(); }, 2500);
    return () => { closed = true; clearTimeout(retry); clearInterval(poll); socket?.close(); };
  }, [refresh]);
  const current = experiments.find(e => e.id === experimentId);
  const selected = current?.timelines.find(t => t.id === timelineId) ?? current?.timelines[0];
  const running = experiments.some(e => ['queued', 'running'].includes(e.status));
  const visible = current?.timelines.filter(t => (!failureOnly || t.status === 'failed') && `${t.id} ${t.faults.map(f => faultLabels[f]).join(' ')}`.toLowerCase().includes(search.toLowerCase())) ?? [];
  const { nodes, edges } = useMemo(() => {
    const nodes: TimelineNode[] = visible.map(t => {
      const index = current?.timelines.indexOf(t) ?? 0;
      const isBaseline = t.faults.length === 0;
      return { id: t.id, type: 'timeline', width: 246, height: 143, position: { x: isBaseline ? 30 : t.faults.length === 1 ? 370 : 710, y: isBaseline ? 235 : t.faults.length === 1 ? (index - 1) * 175 : 70 + Math.max(0, index - 1 - (current?.timelines.filter(p => p.faults.length === 1).length ?? 0)) * 175 }, selected: t.id === selected?.id, data: { timeline: t, onSelect: id => { setTimelineId(id); setInspectorOpen(true); }, investigation: Boolean(selectedAnalysis && (selectedAnalysis.sourceTimelineId === t.id || selectedAnalysis.attempts.some(a => a.timelineId === t.id))), label: isBaseline ? 'Baseline reality' : t.faults.length > 1 ? 'The butterfly effect' : faultLabels[t.faults[0]!] } };
    });
    const edges: Edge[] = visible.filter(t => t.parentTimelineId).map(t => {
      const parent = t.faults.length > 1 ? current?.timelines.find(p => p.faults.length === 1 && p.faults[0] === t.faults[0])?.id : t.parentTimelineId;
      return { id: `edge-${t.id}`, source: parent ?? '', target: t.id, animated: t.status === 'running', style: { stroke: t.status === 'failed' ? '#f43f5e' : '#51426e', strokeWidth: t.status === 'failed' ? 2 : 1.5 }, label: t.faults.length > 1 ? `+ ${faultLabels[t.faults[1]!]}` : undefined };
    }).filter(e => nodes.some(n => n.id === e.source));
    return { nodes, edges };
  }, [visible, current, selected, selectedAnalysis]);
  const act = async (fn: () => Promise<void>) => { setError(''); setNotice(''); setBusy(true); try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'Operation failed'); } finally { setBusy(false); } };
  const addInvariant = () => setInvariants(prev => [...prev, { id: `rule-${Date.now().toString().slice(-8)}`, name: '', path: 'orderCount' as const, operator: 'lte' as const, expected: 1, severity: 'high' as const }]);
  const updateInvariant = (index: number, patch: Partial<Invariant>) => setInvariants(prev => prev.map((inv, i) => i === index ? { ...inv, ...patch } : inv));
  const launch = () => act(async () => {
    const record = await api<Experiment>('/experiments', { seed, budget, depth: 2, faults, variant: 'vulnerable' });
    setExperimentId(record.id); setTimelineId(''); setFailureOnly(false); setPage('explorer'); await refresh();
  });
  const replay = (variant: 'vulnerable' | 'fixed') => act(async () => {
    if (!current || !selected) return;
    const record = await api<Experiment>('/replay', { experimentId: current.id, timelineId: selected.id, variant });
    setExperimentId(record.id); setTimelineId(''); setFailureOnly(false); await refresh();
  });
  const runHealing = () => act(async () => {
    if (!healingExperimentId || healingTimelineIds.length === 0) return;
    const session = await api<HealingSession>('/heal', { experimentId: healingExperimentId, timelineIds: healingTimelineIds, variant: healingVariant });
    setHealingSessions(prev => [session, ...prev]);
    setHealingTimelineIds([]);
    setNotice(`Healing session ${session.status}: ${session.results.length} timelines revalidated.`);
  });
  const openAnalysis = () => {
    const source = current?.timelines.some(t => t.status === 'failed') ? current : experiments.find(e => e.timelines.some(t => t.status === 'failed'));
    setAnalysisExperimentId(source?.id ?? '');
    setAnalysisTimelineId(source?.timelines.find(t => t.id === selected?.id && t.status === 'failed')?.id ?? source?.timelines.find(t => t.status === 'failed')?.id ?? '');
    setPage('analysis');
  };
  const runAnalysis = () => act(async () => {
    const result = await api<ButterflyAnalysis>('/analyze', { experimentId: analysisExperimentId, timelineId: analysisTimelineId, budgetLimit: analysisBudget, reproductionRuns: analysisRuns });
    setAnalysisRecords(previous => [result, ...previous]); setAnalysisId(result.id);
    setNotice(`Analysis ${result.status}: ${result.budgetUsed} actual executions.`); await refresh();
  });
  const original = current?.sourceTimelineId ? experiments.flatMap(e => e.timelines).find(t => t.id === current.sourceTimelineId) : undefined;
  const comparisonTimeline = current?.timelines.find(t => t.id === compareId) ?? current?.timelines.find(t => t.id !== selected?.id);
  const terminal = selected && ['passed', 'failed', 'inconclusive'].includes(selected.status);
  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setPage('explorer'); }}><Logo/><span>Alternate<span className="brand-os">OS</span><small>Counterfactual Software Testing</small></span></a>
      <div className="nav-label">Workspace</div>
      <nav aria-label="Workspace navigation">
        <button className={page === 'overview' ? 'active' : ''} onClick={() => setPage('overview')}><Home size={18}/>Overview</button>
        <button aria-label="Experiments · Experiment Archive" className={page === 'history' ? 'active' : ''} onClick={() => setPage('history')}><FlaskConical size={18}/>Experiments<span className="nav-count">{experiments.length}</span></button>
        <button aria-label="Multiverse Explorer" className={page === 'explorer' ? 'active' : ''} onClick={() => setPage('explorer')}><GitBranch size={18}/>Multiverse<span className="nav-dot"/></button>
        <button className={page === 'bugs' ? 'active' : ''} onClick={() => setPage('bugs')}><Bug size={18}/>Bugs</button>
        <button aria-label="Healing Dashboard · Fixes" className={page === 'healing' ? 'active' : ''} onClick={() => setPage('healing')}><HeartPulse size={18}/>Fixes</button>
        <button className={page === 'reports' ? 'active' : ''} onClick={() => setPage('reports')}><FileText size={18}/>Reports</button>
      </nav>
      <div className="nav-label project-label">Project</div>
      <nav aria-label="Project navigation">
        <button className={page === 'analysis' ? 'active' : ''} onClick={openAnalysis}><FlaskConical size={18}/>Butterfly Lab</button>
        <button className={page === 'journey' ? 'active' : ''} onClick={() => setPage('journey')}><Layers3 size={18}/>Journey Builder</button>
        <button className={page === 'invariants' ? 'active' : ''} onClick={() => setPage('invariants')}><ShieldCheck size={18}/>Invariant Rules<span className="nav-count">{invariants.length}</span></button>
        <button className={page === 'settings' ? 'active' : ''} onClick={() => setPage('settings')}><Settings2 size={18}/>Settings</button>
      </nav>
      <div className="sidebar-bottom"><div><span className={`connection ${connected ? 'online' : ''}`}/>{connected ? 'Engine connected' : 'Reconnecting'}</div><small>Authorized local environment <ShieldCheck size={13}/></small></div>
    </aside>
    <main>
      <header className="topbar">
        <div className="header-project"><span className="project-icon">Q</span><div><small>Project</small><b>QuantumCart</b></div><ChevronDown size={14}/><span className={`variant-pill ${current?.config.variant === 'fixed' ? 'fixed' : ''}`}><GitBranch size={13}/>{current?.config.variant ?? 'vulnerable'}</span></div>
        <div className="header-actions"><a className="target-link" href={target || '#'} target="_blank" rel="noreferrer"><span className="connection online"/>Local environment<ArrowRight size={13}/></a><button className="primary run-button" disabled={running || busy} onClick={() => void launch()}>{running ? <LoaderCircle size={16} className="spin"/> : <Play size={15} fill="currentColor"/>}{running ? 'Experiment running' : 'Run experiment'}</button><span className="workspace-avatar" title="AlternateOS local workspace">A</span></div>
      </header>
      <div className="workspace-heading"><div><span className="eyebrow">QUANTUMCART WORKSPACE</span><h1>{{ explorer: 'Multiverse Explorer', overview: 'Workspace overview', history: 'Experiments', bugs: 'Observed bugs', reports: 'Execution reports', settings: 'Experiment settings', analysis: 'Butterfly Lab', journey: 'Journey Builder', invariants: 'Invariant Rules', healing: 'Healing Dashboard' }[page]}</h1></div><span className="workspace-context"><ShieldCheck size={14}/>Controlled environment · real browser evidence</span></div>
      {(page === 'explorer' || page === 'overview') && <WorkspaceMetrics experiments={experiments}/>}
      {(error || notice) && <div role={error ? 'alert' : 'status'} className={`banner ${error ? 'error' : ''}`}>{error || notice}<button aria-label="Dismiss message" onClick={() => { setError(''); setNotice(''); }}><X size={14}/></button></div>}
      {page === 'settings' ? <section className="settings-layout"><div className="settings-copy"><Settings2 size={26}/><h2>Shape the next experiment.</h2><p>These controls configure the next run. Each experiment preserves its own seed, intervention set, journey, and invariant definitions.</p><div className="safety-card"><ShieldCheck size={18}/><div><b>Isolated by design</b><p>Loopback target. Fresh browser context. Reset fixture. One timeline at a time.</p></div></div></div><div className="settings-form">      <div className="nav-label config-label">EXPERIMENT CONFIGURATION</div>
      <label className="field-label">Execution seed<input className="mono" type="number" min="0" max="2147483647" value={seed} onChange={e => setSeed(Number(e.target.value))}/></label>
      <label className="field-label">Timeline budget <span className="value">{budget}</span><input type="range" min="1" max="11" value={budget} onChange={e => setBudget(Number(e.target.value))}/></label>
      <div className="fault-header"><span>INTERVENTIONS</span><span>04 AVAILABLE</span></div>
      {(Object.keys(faultLabels) as Fault[]).map(f => <label className="fault-toggle" key={f}><input type="checkbox" checked={faults.includes(f)} onChange={() => setFaults(fs => fs.includes(f) ? fs.filter(x => x !== f) : [...fs, f])}/><span>{f === 'latency' ? <Clock3 size={14}/> : f === 'repeat-action' ? <RotateCcw size={14}/> : f === 'disconnect' ? <Network size={14}/> : <Zap size={14}/>}</span>{faultLabels[f]}</label>)}
<p className="muted">Changes apply when you select Run experiment.</p></div></section> : page === 'bugs' || page === 'reports' ? <TimelineRecords experiments={experiments} failuresOnly={page === 'bugs'} onInspect={(id, timeline) => { setExperimentId(id); setTimelineId(timeline); setFailureOnly(false); setSearch(''); setInspectorOpen(true); setPage('explorer'); }}/>
      : page === 'journey' && journey ? <div className="journey-layout"><div className="journey-guide"><Code2 size={24}/><h2>The baseline contract</h2><p>Use data-testid values as stable locators. Navigation is restricted to the built-in target.</p><p>Mark a click as an intervention point to activate faults. Every run saves an immutable copy of this journey.</p><div className="mini-note">SUPPORTED ACTIONS<br/><span>Navigate · Click · Fill · Wait for element · Verify text · Capture</span></div><button className="secondary" onClick={() => setJourney(j => j ? { ...j, steps: [...j.steps, { id: `step-${Date.now().toString().slice(-8)}`, type: 'capture', timeout: 3000, interventionPoint: false }] } : j)} disabled={journey.steps.length >= 20}><Plus size={15}/>Add action</button></div><div className="journey-editor"><div className="section-heading"><h2><Layers3 size={17}/>Manual journey builder</h2><span className="mono">VERSION {journey.version}</span></div><label className="field-label">Journey name<input value={journey.name} onChange={e => setJourney({ ...journey, name: e.target.value })}/></label>{journey.steps.map((step, index) => <div className="step-editor" key={index}><span className="step-number mono">{String(index + 1).padStart(2, '0')}</span><input aria-label={`Action ${index + 1} ID`} value={step.id} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, id: e.target.value } : s) })}/><select aria-label={`Action ${index + 1} type`} value={step.type} onChange={e => { const type = e.target.value; if (['navigate', 'click', 'fill', 'wait', 'verify-text', 'capture'].includes(type)) setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, type: type as typeof s.type } : s) }); }}>{['navigate', 'click', 'fill', 'wait', 'verify-text', 'capture'].map(t => <option key={t}>{t}</option>)}</select><input aria-label={`Action ${index + 1} target`} placeholder="data-testid" value={step.target ?? ''} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, target: e.target.value } : s) })}/><input aria-label={`Action ${index + 1} value`} placeholder="Expected text / input value" value={step.value ?? ''} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, value: e.target.value } : s) })}/><label className="intervention-check"><input type="checkbox" checked={step.interventionPoint} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, interventionPoint: e.target.checked } : s) })}/>Intervene</label><button aria-label={`Remove action ${index + 1}`} onClick={() => setJourney({ ...journey, steps: journey.steps.filter((_, i) => i !== index) })}><Trash2 size={14}/></button></div>)}<button className="primary" disabled={busy} onClick={() => void act(async () => { const saved = await api<Journey>('/journey', journey, 'PUT'); setJourney(saved); setNotice(`Journey version ${saved.version} saved.`); })}><Check size={15}/>Validate & save version</button></div></div> : page === 'invariants' ? <div className="journey-layout"><div className="journey-guide"><ShieldCheck size={24}/><h2>Invariant rules</h2><p>Define assertion contracts over the four fixture fields. Each rule is evaluated against the captured snapshot at the end of every timeline.</p><p>Seven operators: <code>eq</code> (equal), <code>ne</code> (not equal), <code>lt</code> / <code>lte</code> (less / at most), <code>gt</code> / <code>gte</code> (greater / at least), <code>exists</code> (field present).</p><div className="mini-note">AVAILABLE FIELDS<br/><span>orderCount · stock · totalCharged · completed</span></div><button className="secondary" onClick={addInvariant} disabled={invariants.length >= 20}><Plus size={15}/>Add rule</button></div><div className="journey-editor"><div className="section-heading"><h2><ShieldCheck size={17}/>Assertion contracts</h2><span className="mono">{invariants.length} RULES</span></div>{invariants.length === 0 && <div className="empty-inline">No invariant rules defined. Add a rule to begin.</div>}{invariants.map((inv, index) => <div className="step-editor" key={index}><span className="step-number mono">{String(index + 1).padStart(2, '0')}</span><input aria-label={`Rule ${index + 1} ID`} value={inv.id} onChange={e => updateInvariant(index, { id: e.target.value })}/><input aria-label={`Rule ${index + 1} name`} placeholder="Human-readable label" value={inv.name} onChange={e => updateInvariant(index, { name: e.target.value })}/><select aria-label={`Rule ${index + 1} field`} value={inv.path} onChange={e => updateInvariant(index, { path: e.target.value as Invariant['path'] })}>{(['orderCount','stock','totalCharged','completed'] as const).map(p => <option key={p} value={p}>{p}</option>)}</select><select aria-label={`Rule ${index + 1} operator`} value={inv.operator} onChange={e => updateInvariant(index, { operator: e.target.value as Invariant['operator'] })}>{(['eq','ne','lt','lte','gt','gte','exists'] as const).map(op => <option key={op} value={op}>{op}</option>)}</select>{inv.operator !== 'exists' && <input type={inv.path === 'completed' ? 'text' : 'number'} aria-label={`Rule ${index + 1} expected value`} placeholder="expected" value={inv.expected !== undefined ? String(inv.expected) : ''} onChange={e => { const raw = e.target.value; const parsed = inv.path === 'completed' ? (raw === 'true' ? true : raw === 'false' ? false : undefined) : (raw === '' ? undefined : Number(raw)); updateInvariant(index, { expected: parsed }); }}/>}<select aria-label={`Rule ${index + 1} severity`} value={inv.severity} onChange={e => updateInvariant(index, { severity: e.target.value as Invariant['severity'] })}>{(['critical','high','medium'] as const).map(s => <option key={s} value={s}>{s}</option>)}</select><button aria-label={`Remove rule ${index + 1}`} onClick={() => setInvariants(prev => prev.filter((_, i) => i !== index))}><Trash2 size={14}/></button></div>)}{invariants.length > 0 && <button className="primary" disabled={busy} onClick={() => void act(async () => { const saved = await api<Invariant[]>('/invariants', invariants, 'PUT'); setInvariants(saved); setNotice(`${saved.length} invariant rule${saved.length !== 1 ? 's' : ''} saved.`); })}><Check size={15}/>Validate & save rules</button>}</div></div> : page === 'analysis' ? <InvestigationPanel experiments={experiments} sourceId={analysisExperimentId} timelineId={analysisTimelineId} budget={analysisBudget} runs={analysisRuns} records={analysisRecords} selected={selectedAnalysis} busy={busy || running}
        onSource={id => { setAnalysisExperimentId(id); setAnalysisTimelineId(experiments.find(e => e.id === id)?.timelines.find(t => t.status === 'failed')?.id ?? ''); }} onTimeline={setAnalysisTimelineId} onBudget={setAnalysisBudget} onRuns={setAnalysisRuns} onRun={() => void runAnalysis()} onSelect={setAnalysisId}
        onInspect={(id, timeline) => { setExperimentId(id); setTimelineId(timeline ?? ''); setPage('explorer'); setFailureOnly(false); setSearch(''); }}/>
      : page === 'history' || page === 'overview' ? <div className="archive"><div className="section-heading"><h2><History size={18}/>Recorded experiments</h2><span>{experiments.length} records</span></div>{experiments.length === 0 ? <div className="empty-inline">No recorded experiments. Run your first exploration to collect evidence.</div> : experiments.map(e => <button className="archive-row" key={e.id} onClick={() => { setExperimentId(e.id); setTimelineId(''); setPage('explorer'); }}><div className="archive-symbol"><GitBranch size={19}/></div><div><b>{e.sourceTimelineId ? 'Timeline replay' : 'Bounded exploration'} · {e.config.variant}</b><small className="mono">{e.id.slice(0, 8)} · seed {e.config.seed} · journey v{e.journey.version}</small></div><span>{new Date(e.createdAt).toLocaleString()}</span><span>{e.timelines.length} timelines</span><Badge status={e.status}/><ArrowRight size={16}/></button>)}</div> : page === 'healing' ? <div className="healing-layout"><div className="healing-form journey-guide"><HeartPulse size={24}/><h2>Run healing session</h2><p>Select a completed experiment and its failed timelines, then choose which variant to verify against.</p><label className="field-label">Experiment<select value={healingExperimentId} onChange={e => { setHealingExperimentId(e.target.value); setHealingTimelineIds([]); }}><option value="">— select experiment —</option>{experiments.filter(ex => ex.status === 'completed' && ex.timelines.some(t => t.status === 'failed')).map(ex => <option key={ex.id} value={ex.id}>{ex.id.slice(0, 8)} · seed {ex.config.seed} · {ex.timelines.filter(t => t.status === 'failed').length} failed</option>)}</select></label>{healingExperimentId && <><div className="detail-label">FAILED TIMELINES</div>{experiments.find(ex => ex.id === healingExperimentId)?.timelines.filter(t => t.status === 'failed').map(t => <label className="fault-toggle" key={t.id}><input type="checkbox" checked={healingTimelineIds.includes(t.id)} onChange={() => setHealingTimelineIds(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id])}/><span className="mono">{t.id.split('-').at(-1)}</span>{t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline'}</label>)}</>}<label className="field-label" style={{marginTop:'20px'}}>Variant<select value={healingVariant} onChange={e => setHealingVariant(e.target.value as 'vulnerable' | 'fixed')}><option value="fixed">fixed</option><option value="vulnerable">vulnerable</option></select></label><button className="primary" style={{marginTop:'12px'}} disabled={busy || running || !healingExperimentId || healingTimelineIds.length === 0} onClick={() => void runHealing()}><HeartPulse size={15}/>Run healing session</button></div><div className="healing-sessions archive"><div className="section-heading"><h2><HeartPulse size={17}/>Past healing sessions</h2><span>{healingSessions.length} sessions</span></div>{healingSessions.length === 0 ? <div className="empty-inline">{healingExperimentId ? 'No healing sessions recorded for this experiment.' : 'Select an experiment to view its healing sessions.'}</div> : healingSessions.map(session => <div key={session.id} className="healing-session-row"><button className="archive-row" style={{borderBottom:'none',paddingBottom:'10px'}} onClick={() => setExpandedSessionId(id => id === session.id ? '' : session.id)}><div className="archive-symbol"><HeartPulse size={19}/></div><div><b>Session · {session.id.slice(0, 8)}</b><small className="mono">variant: {session.variant} · {new Date(session.createdAt).toLocaleString()}</small></div><div className="healing-counts"><span>{session.targetTimelineIds.filter(id => experiments.find(e => e.id === session.sourceExperimentId)?.timelines.some(t => t.id === id && t.status === 'failed')).length} previous failures</span><span>{session.results.length} revalidated</span><span className="success-text">{session.resolvedCount} resolved</span><span className="danger-text">{session.persistentCount} persistent</span><span style={{color:'#f1bf5b'}}>{session.inconclusiveCount} inconclusive</span><span className="danger-text">{session.newFailureCount} new failures</span></div><Badge status={session.status}/><ArrowRight size={16}/></button>{expandedSessionId === session.id && <div className="healing-results">{session.results.length === 0 ? <p className="muted" style={{padding:'10px 20px',fontSize:'10px'}}>No results yet.</p> : session.results.map((r, i) => <div key={i} className={`healing-result-row outcome-${r.outcome}`}><div className="healing-result-header"><Badge status={r.outcome === 'resolved' ? 'passed' : r.outcome === 'persistent' ? 'failed' : r.outcome === 'new-failure' ? 'failed' : 'inconclusive'}/><span className="mono" style={{fontSize:'9px'}}>{r.originalTimelineId.split('-').at(-1)}</span><span style={{fontSize:'9px',color:'var(--muted)'}}>{r.originalFaults.map(f => faultLabels[f]).join(' + ') || 'Baseline'}</span><span className="mono" style={{fontSize:'8px',color:'var(--muted)',marginLeft:'auto'}}>{r.variant}</span></div><div className="healing-result-sigs"><code>orig: {r.originalSignature.slice(0, 24)}…</code><code>ver: {r.verificationSignature ? r.verificationSignature.slice(0, 24) + '…' : '—'}</code></div></div>)}</div>}</div>)}</div></div> : <>
        <section className={`explorer-workspace ${inspectorOpen ? '' : 'inspector-hidden'}`}><div className="graph-column"><section className="graph-panel" aria-label="Multiverse Timeline"><div className="graph-toolbar"><div className="graph-title"><GitBranch size={22}/><div><h2>Multiverse Timeline</h2><p>{current ? `${current.timelines.length} timelines · journey v${current.journey.version} · seed ${current.config.seed}` : 'Explore branches. Compare outcomes. Follow the evidence.'}{selectedAnalysis && ` · Investigation ${selectedAnalysis.id.slice(0, 8)}`}</p></div></div><div className="graph-filters"><label className="search"><Search size={14}/><input aria-label="Search timelines" placeholder="Find a timeline…" value={search} onChange={e => setSearch(e.target.value)}/></label><button className={failureOnly ? 'filter active' : 'filter'} onClick={() => setFailureOnly(!failureOnly)}><span className="red-dot"/>Failures only</button>{!inspectorOpen && <button className="icon-button" aria-label="Open timeline inspector" onClick={() => setInspectorOpen(true)}><PanelRightOpen size={17}/></button>}</div></div>
          <div className="graph-canvas">{current && visible.length === 0 ? <div className="graph-empty" role="status"><h2>No timelines match these filters.</h2><button className="secondary" onClick={() => { setFailureOnly(false); setSearch(''); }}>Clear timeline filters</button></div> : current ? <ReactFlow nodesFocusable={false} key={current.id} nodes={nodes} edges={edges} nodeTypes={nodeTypes} onInit={instance => { flowRef.current = instance; }} fitView fitViewOptions={{ padding: .16, maxZoom: 1 }} minZoom={.25} maxZoom={1.5} nodesDraggable={false} onNodeClick={(_event, node) => { setTimelineId(node.id); setInspectorOpen(true); }} className="dark" proOptions={{ hideAttribution: true }}><Background color="#282735" gap={22}/><Controls showInteractive={false}/><MiniMap nodeColor={node => { const status = current.timelines.find(t => t.id === node.id)?.status; return status === 'failed' ? '#f43f5e' : status === 'passed' ? '#34d399' : '#8b5cf6'; }} maskColor="#0b0b1288" pannable zoomable/></ReactFlow> : <div className="graph-empty"><div className="empty-orbit"><GitBranch size={42}/></div><div className="eyebrow">ONE JOURNEY. MANY POSSIBLE OUTCOMES.</div><h2>Your baseline is only the beginning.</h2><p>Run a real checkout through controlled fault combinations.<br/>Every node will be backed by browser evidence.</p><button className="secondary" disabled={busy || running} onClick={() => void launch()}><Play size={14}/>Begin exploration<ArrowRight size={14}/></button></div>}<div className="canvas-tag"><span className="connection online"/> {current ? 'RECORDED EXECUTION DATA' : 'NO SYNTHETIC RESULTS'}</div></div>
          <div className="graph-legend"><span><i className="passed"/>Passed</span><span><i className="failed"/>Violation</span><span><i className="inconclusive"/>Inconclusive</span><span><i className="running"/>Running</span><span><i className="queued"/>Queued</span><span className="legend-hint">Scroll to zoom · drag to pan</span></div>
          </section><ExecutionConsole experiment={current} selected={selected} connected={connected} onSelect={id => { setTimelineId(id); setInspectorOpen(true); }} onCancel={() => void act(async () => { if (current) { await api(`/experiments/${current.id}/cancel`, {}); await refresh(); } })}/>
        </div>
        {inspectorOpen && <aside className="inspector" aria-label="Timeline inspector"><div className="inspector-heading"><Layers3 size={19}/><b>Timeline Inspector</b><button aria-label="Close timeline inspector" onClick={() => setInspectorOpen(false)}><X size={16}/></button></div>{selected ? <><div className="inspector-summary"><div className="selected-timeline"><GitBranch size={16}/><strong>{selected.id.split('-').at(-1)?.toUpperCase()} · {selected.faults.length ? selected.faults.map(f => faultLabels[f]).join(' + ') : 'Baseline'}</strong><span>Selected</span></div><dl className="timeline-metadata"><div><dt>Timeline ID</dt><dd className="mono" title={selected.id}>{selected.id.slice(0, 8)} / {selected.id.split('-').at(-1)}</dd></div><div><dt>Base version</dt><dd className="mono">{current?.config.variant} · journey v{current?.journey.version}</dd></div><div><dt>Change summary</dt><dd>{selected.faults.map(f => faultLabels[f]).join(' + ') || 'No interventions · baseline journey'}</dd></div><div><dt>Outcome</dt><dd><Badge status={selected.status}/></dd></div></dl><span className="detail-label">SUMMARY</span><h2>{selected.faults.length > 1 ? 'When conditions collide.' : selected.faults.length ? faultLabels[selected.faults[0]!] : 'The original reality.'}</h2><p>{selected.status === 'failed' ? 'An invariant was violated in the observed application state.' : 'Inspect the conditions and evidence recorded for this timeline.'}</p><div className="inspector-stats"><div><Check size={15}/><span>Assertions<strong>{selected.invariants.length || '—'}</strong></span></div><div><Activity size={15}/><span>Violations<strong className={selected.status === 'failed' ? 'danger-text' : ''}>{selected.invariants.length ? selected.invariants.filter(i => i.status === 'FAIL').length : '—'}</strong></span></div><div><Layers3 size={15}/><span>Orders<strong>{selected.snapshot?.orderCount ?? '—'}</strong></span></div><div><Clock3 size={15}/><span>Duration<strong>{selected.durationMs ? `${(selected.durationMs / 1000).toFixed(2)}s` : '—'}</strong></span></div></div></div><div className="detail-tabs">{(['overview', 'network', 'state'] as const).map(t => <button className={detailTab === t ? 'active' : ''} key={t} onClick={() => setDetailTab(t)}>{t}</button>)}</div><div className="inspector-content">{detailTab === 'overview' ? <><details className="invariant-details"><summary>View invariant evidence · {selected.invariants.length} assertions</summary><div className="detail-label">INVARIANT OBSERVATIONS</div>{selected.invariants.length ? selected.invariants.map(i => <div className={`invariant-result ${i.status}`} key={i.id}><div>{i.status === 'PASS' ? <Check size={15}/> : <Activity size={15}/>}<b>{i.status}</b><span>{i.severity}</span></div><p>{i.name}</p><code>expected {String(i.expected)} · observed {String(i.observed ?? 'unknown')}</code></div>) : <p className="muted">Assertions will appear after execution.</p>}{selected.screenshot && <details className="capture-details"><summary>View browser capture</summary><a href={selected.screenshot} target="_blank" rel="noreferrer"><img className="evidence-image" src={selected.screenshot} alt={`Actual QuantumCart browser capture for ${selected.id}`}/></a></details>}{selected.error && <p className="danger-text">{selected.error}</p>}</details><div className="observation-note"><ShieldCheck size={14}/><span>Observed evidence. A passing safety invariant does not mean checkout succeeded or the application is bug-free.</span></div></> : detailTab === 'network' ? <><div className="detail-label">OBSERVED REQUESTS</div>{selected.network.map((n, i) => <div className="request-row" key={i}><span className={`http-status ${n.status === 200 ? 'success-text' : 'danger-text'}`}>{n.status ?? 'ERR'}</span><div><b className="mono">{n.method} {n.path}</b><small>{n.durationMs}ms {n.error}</small></div></div>)}{!selected.network.length && <p className="muted">No requests recorded yet.</p>}<div className="detail-label evidence-label">CONSOLE ERRORS</div>{selected.consoleErrors.length ? selected.consoleErrors.map((e, i) => <p className="console-error mono" key={i}>{e}</p>) : <p className="muted">None recorded.</p>}</> : <><div className="detail-label">AUTHORIZED STATE ENDPOINT</div><pre>{JSON.stringify(selected.snapshot ?? { observation: 'unavailable' }, null, 2)}</pre><div className="detail-label evidence-label">EXECUTION STEPS</div>{selected.steps.map((s, i) => <div className="request-row" key={i}><Check size={13}/><div><b>{s.actionId} · {s.type}</b><small>{s.status} · {s.durationMs}ms</small>{s.observation && <p>{s.observation}</p>}</div></div>)}</>}{original && <div className="replay-result"><b>Original vs. this execution</b><p>{original.status} → {selected.status}</p><p>{selected.status === 'failed' && selected.failureSignature === original.failureSignature ? 'Original signature reproduced.' : original.status === 'failed' && selected.status === 'passed' ? 'Original violation not observed in this execution.' : 'Compare the recorded invariant outcomes.'}</p></div>}</div><div className="inspector-actions">{selected.status === 'failed' && <button disabled={busy || running} onClick={openAnalysis}><FlaskConical size={14}/>Investigate butterfly effect</button>}<button disabled={!terminal || busy || running} onClick={() => void replay('vulnerable')}><RotateCcw size={14}/>Replay original</button><button disabled={!terminal || current!.timelines.length < 2} onClick={() => { setCompareId(current?.timelines.find(t => t.id !== selected.id)?.id ?? ''); setComparison(true); }}><ArrowLeftRight size={14}/>Compare timelines</button>{selected.status === 'failed' && <button className="heal-button" disabled={busy || running} onClick={() => void replay('fixed')}><ShieldCheck size={14}/>Verify fixed demo variant</button>}<div className="artifact-links">{terminal && <a href={`/api/reports/${selected.id}`}><Download size={12}/>Report</a>}{selected.trace && <a href={selected.trace}><Download size={12}/>Playwright trace</a>}</div></div></> : <div className="inspector-empty"><FlaskConical size={30}/><h3>A closer look at every reality.</h3><p>Select a recorded timeline to inspect its interventions, invariant outcomes, and execution evidence.</p></div>}</aside>}</section>
      </>}
      <footer><span><Logo/>AlternateOS <span className="muted">/ Counterfactual Software Testing Platform</span></span><span>Every decision creates a new timeline.</span></footer>
    </main>
    {comparison && selected && current && <div className="modal-backdrop"><section className="comparison-modal" role="dialog" aria-modal="true" aria-labelledby="compare-title"><div className="section-heading"><h2 id="compare-title"><ArrowLeftRight size={18}/>Timeline comparison</h2><button aria-label="Close comparison" onClick={() => setComparison(false)}><X size={19}/></button></div><p className="muted">Compare recorded observations. Divergence does not establish a source-code root cause.</p><label className="field-label">Compare selected timeline with<select value={comparisonTimeline?.id ?? ''} onChange={e => setCompareId(e.target.value)}>{current.timelines.filter(t => t.id !== selected.id).map(t => <option key={t.id} value={t.id}>{t.id.split('-').at(-1)} · {t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline'}</option>)}</select></label><div className="comparison-grid">{[selected, comparisonTimeline].map((t, index) => t && <article key={t.id}><div className="section-heading"><b>{index ? 'Comparison' : 'Selected'} · {t.id.split('-').at(-1)}</b><Badge status={t.status}/></div><p>{t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline · no interventions'}</p>{t.screenshot && <img src={t.screenshot} alt="Recorded browser capture"/>}<div className="detail-label">APPLICATION STATE</div><pre>{JSON.stringify(t.snapshot ?? 'unavailable', null, 2)}</pre><div className="detail-label">INVARIANTS</div>{t.invariants.map(i => <p key={i.id}><Badge status={i.status.toLowerCase()}/>{i.name} · {String(i.observed ?? 'unknown')}</p>)}<div className="detail-label">NETWORK</div>{t.network.map((n, i) => <p className="mono" key={i}>{n.method} {n.path} · {n.status ?? 'ERR'} · {n.durationMs}ms</p>)}</article>)}</div>{comparisonTimeline && <ComparisonEvidence key={`${selected.id}:${comparisonTimeline.id}`} left={selected} right={comparisonTimeline}/>}</section></div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);




