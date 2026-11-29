import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ReactFlow, Background, Controls, MiniMap, Handle, Position, type Node, type NodeProps, type Edge, type ReactFlowInstance } from '@xyflow/react';
import { Activity, ArrowLeftRight, ArrowRight, Check, ChevronDown, CircleDot, Clock3, Code2, Download, FlaskConical, GitBranch, History, Layers3, LoaderCircle, Network, Play, Plus, RotateCcw, Search, ShieldCheck, Square, Terminal, Trash2, X, Zap } from 'lucide-react';
import type { Experiment, Fault, Journey, Timeline } from '../../../packages/shared-types/src/index.ts';
import '@xyflow/react/dist/style.css';
import './style.css';

const faultLabels: Record<Fault, string> = { latency: 'Response delay', 'repeat-action': 'Repeated click', disconnect: 'Disconnected request', 'api-failure': 'API failure' };
const statusLabel = (status: string) => status === 'failed' ? 'Violation' : status === 'passed' ? 'Passed' : status.charAt(0).toUpperCase() + status.slice(1);
async function api<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  const response = await fetch(`/api${path}`, body === undefined ? undefined : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message ?? 'Request failed');
  return data;
}
function Logo() { return <svg viewBox="0 0 36 36" aria-hidden="true"><path d="M6 28V18c0-5 5-6 11-6h12M6 23c8 0 9 4 16 4h7M6 18c8 0 8-12 16-12h7" fill="none" stroke="currentColor" strokeWidth="2.5"/><circle cx="29" cy="6" r="3"/><circle cx="29" cy="12" r="3"/><circle cx="29" cy="27" r="3"/></svg>; }
function Badge({ status }: { status: string }) { return <span className={`badge ${status}`}><i/>{statusLabel(status)}</span>; }
type TimelineNode = Node<{ timeline: Timeline; label: string }, 'timeline'>;
function TimelineCard({ data, selected }: NodeProps<TimelineNode>) {
  const t = data.timeline;
  return <div className={`timeline-node ${t.status} ${selected ? 'selected' : ''}`}>
    <Handle type="target" position={Position.Left}/>
    <div className="node-top"><span className="mono">{t.id.split('-').at(-1)?.toUpperCase()}</span><Badge status={t.status}/></div>
    <strong>{data.label}</strong><p>{t.faults.length ? t.faults.map(f => faultLabels[f]).join(' + ') : 'Unmodified checkout journey'}</p>
    <div className="node-bottom"><span><Clock3 size={12}/> {t.durationMs ? `${(t.durationMs / 1000).toFixed(2)}s` : '—'}</span><span>{t.invariants.length ? `${t.invariants.filter(i => i.status === 'FAIL').length} violations` : 'Awaiting execution'}</span></div>
    <Handle type="source" position={Position.Right}/>
  </div>;
}
const nodeTypes = { timeline: TimelineCard };

function App() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [experimentId, setExperimentId] = useState('');
  const [timelineId, setTimelineId] = useState('');
  const [page, setPage] = useState<'explorer' | 'journey' | 'history'>('explorer');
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
  const [comparison, setComparison] = useState(false);
  const [compareId, setCompareId] = useState('');
  const [connected, setConnected] = useState(false);
  const flowRef = useRef<ReactFlowInstance<TimelineNode, Edge> | null>(null);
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
  const finished = current?.timelines.filter(t => ['passed', 'failed', 'inconclusive'].includes(t.status)).length ?? 0;
  const failed = current?.timelines.filter(t => t.status === 'failed').length ?? 0;
  const visible = current?.timelines.filter(t => (!failureOnly || t.status === 'failed') && `${t.id} ${t.faults.map(f => faultLabels[f]).join(' ')}`.toLowerCase().includes(search.toLowerCase())) ?? [];
  const { nodes, edges } = useMemo(() => {
    const nodes: TimelineNode[] = visible.map(t => {
      const index = current?.timelines.indexOf(t) ?? 0;
      const isBaseline = t.faults.length === 0;
      return { id: t.id, type: 'timeline', width: 246, height: 143, position: { x: isBaseline ? 30 : t.faults.length === 1 ? 370 : 710, y: isBaseline ? 235 : t.faults.length === 1 ? (index - 1) * 175 : 245 }, selected: t.id === selected?.id, data: { timeline: t, label: isBaseline ? 'Baseline reality' : t.faults.length > 1 ? 'The butterfly effect' : faultLabels[t.faults[0]!] } };
    });
    const edges: Edge[] = visible.filter(t => t.parentTimelineId).map(t => {
      const parent = t.faults.length > 1 ? current?.timelines.find(p => p.faults.length === 1 && p.faults[0] === t.faults[0])?.id : t.parentTimelineId;
      return { id: `edge-${t.id}`, source: parent ?? '', target: t.id, animated: t.status === 'running', style: { stroke: t.status === 'failed' ? '#f43f5e' : '#51426e', strokeWidth: t.status === 'failed' ? 2 : 1.5 }, label: t.faults.length > 1 ? '+ repeated action' : undefined };
    }).filter(e => nodes.some(n => n.id === e.source));
    return { nodes, edges };
  }, [visible, current, selected]);
  const act = async (fn: () => Promise<void>) => { setError(''); setNotice(''); setBusy(true); try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'Operation failed'); } finally { setBusy(false); } };
  const launch = () => act(async () => {
    const record = await api<Experiment>('/experiments', { seed, budget, depth: 2, faults, variant: 'vulnerable' });
    setExperimentId(record.id); setTimelineId(''); setFailureOnly(false); setPage('explorer'); await refresh();
  });
  const replay = (variant: 'vulnerable' | 'fixed') => act(async () => {
    if (!current || !selected) return;
    const record = await api<Experiment>('/replay', { experimentId: current.id, timelineId: selected.id, variant });
    setExperimentId(record.id); setTimelineId(''); setFailureOnly(false); await refresh();
  });
  const original = current?.sourceTimelineId ? experiments.flatMap(e => e.timelines).find(t => t.id === current.sourceTimelineId) : undefined;
  const comparisonTimeline = current?.timelines.find(t => t.id === compareId) ?? current?.timelines.find(t => t.id !== selected?.id);
  const terminal = selected && ['passed', 'failed', 'inconclusive'].includes(selected.status);
  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setPage('explorer'); }}><Logo/><span>Alternate<span className="brand-os">OS</span><small>COUNTERFACTUAL TESTING</small></span></a>
      <div className="workspace-label">WORKSPACE <span>LOCAL</span></div>
      <div className="project-switch"><div className="project-icon">Q</div><div><b>QuantumCart</b><small>Controlled demo project</small></div><ChevronDown size={14}/></div>
      <div className="nav-label">INVESTIGATE</div>
      <nav>
        <button className={page === 'explorer' ? 'active' : ''} onClick={() => setPage('explorer')}><GitBranch size={17}/>Multiverse Explorer <span className="nav-dot"/></button>
        <button className={page === 'journey' ? 'active' : ''} onClick={() => setPage('journey')}><Layers3 size={17}/>Journey Builder</button>
        <button className={page === 'history' ? 'active' : ''} onClick={() => setPage('history')}><History size={17}/>Experiment Archive <span className="nav-count">{experiments.length}</span></button>
      </nav>
      <div className="nav-label config-label">EXPERIMENT CONFIGURATION</div>
      <label className="field-label">Execution seed<input className="mono" type="number" min="0" max="2147483647" value={seed} onChange={e => setSeed(Number(e.target.value))}/></label>
      <label className="field-label">Timeline budget <span className="value">{budget}</span><input type="range" min="1" max="11" value={budget} onChange={e => setBudget(Number(e.target.value))}/></label>
      <div className="fault-header"><span>INTERVENTIONS</span><span>04 AVAILABLE</span></div>
      {(Object.keys(faultLabels) as Fault[]).map(f => <label className="fault-toggle" key={f}><input type="checkbox" checked={faults.includes(f)} onChange={() => setFaults(fs => fs.includes(f) ? fs.filter(x => x !== f) : [...fs, f])}/><span>{f === 'latency' ? <Clock3 size={14}/> : f === 'repeat-action' ? <RotateCcw size={14}/> : f === 'disconnect' ? <Network size={14}/> : <Zap size={14}/>}</span>{faultLabels[f]}</label>)}
      <div className="safety-card"><ShieldCheck size={17}/><div><b>Isolated by design</b><p>Loopback target. Fresh browser context. Reset fixture. One timeline at a time.</p></div></div>
      <div className="sidebar-bottom"><span className={`connection ${connected ? 'online' : ''}`}/>{connected ? 'Engine connected' : 'Reconnecting to engine'}<span className="mono">v0.1</span></div>
    </aside>
    <main>
      <header className="topbar"><div><span className="muted">Workspace</span><span className="slash">/</span>QuantumCart<span className="slash">/</span><span>{page === 'explorer' ? 'Multiverse Explorer' : page === 'journey' ? 'Journey Builder' : 'Archive'}</span></div><a className="target-link" href={target || '#'} target="_blank" rel="noreferrer"><span className="connection online"/>Authorized local target<ArrowRight size={13}/></a></header>
      <div className="page-intro"><div><div className="eyebrow"><span/> EXPLORE. BREAK. UNDERSTAND. HEAL.</div><h1>{page === 'explorer' ? 'Every decision creates a new timeline.' : page === 'journey' ? 'Define the original journey.' : 'Every experiment leaves evidence.'}</h1><p>{page === 'explorer' ? 'Change the conditions. Observe the consequences. Follow the evidence.' : page === 'journey' ? 'A versioned sequence of real browser actions, replayed from a clean fixture.' : 'Recorded browser executions, preserved with their configuration and observations.'}</p></div><button className="primary run-button" disabled={running || busy} onClick={() => void launch()}>{running ? <LoaderCircle size={16} className="spin"/> : <Play size={15} fill="currentColor"/>}{running ? 'Experiment running' : 'Run experiment'}</button></div>
      {(error || notice) && <div role={error ? 'alert' : 'status'} className={`banner ${error ? 'error' : ''}`}>{error || notice}<button aria-label="Dismiss message" onClick={() => { setError(''); setNotice(''); }}><X size={14}/></button></div>}
      {page === 'journey' && journey ? <div className="journey-layout"><div className="journey-guide"><Code2 size={24}/><h2>The baseline contract</h2><p>Use data-testid values as stable locators. Navigation is restricted to the built-in target.</p><p>Mark a click as an intervention point to activate faults. Every run saves an immutable copy of this journey.</p><div className="mini-note">SUPPORTED ACTIONS<br/><span>Navigate · Click · Fill · Wait for element · Verify text · Capture</span></div><button className="secondary" onClick={() => setJourney(j => j ? { ...j, steps: [...j.steps, { id: `step-${Date.now().toString().slice(-8)}`, type: 'capture', timeout: 3000, interventionPoint: false }] } : j)} disabled={journey.steps.length >= 20}><Plus size={15}/>Add action</button></div><div className="journey-editor"><div className="section-heading"><h2><Layers3 size={17}/>Manual journey builder</h2><span className="mono">VERSION {journey.version}</span></div><label className="field-label">Journey name<input value={journey.name} onChange={e => setJourney({ ...journey, name: e.target.value })}/></label>{journey.steps.map((step, index) => <div className="step-editor" key={index}><span className="step-number mono">{String(index + 1).padStart(2, '0')}</span><input aria-label={`Action ${index + 1} ID`} value={step.id} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, id: e.target.value } : s) })}/><select aria-label={`Action ${index + 1} type`} value={step.type} onChange={e => { const type = e.target.value; if (['navigate', 'click', 'fill', 'wait', 'verify-text', 'capture'].includes(type)) setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, type: type as typeof s.type } : s) }); }}>{['navigate', 'click', 'fill', 'wait', 'verify-text', 'capture'].map(t => <option key={t}>{t}</option>)}</select><input aria-label={`Action ${index + 1} target`} placeholder="data-testid" value={step.target ?? ''} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, target: e.target.value } : s) })}/><input aria-label={`Action ${index + 1} value`} placeholder="Expected text / input value" value={step.value ?? ''} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, value: e.target.value } : s) })}/><label className="intervention-check"><input type="checkbox" checked={step.interventionPoint} onChange={e => setJourney({ ...journey, steps: journey.steps.map((s, i) => i === index ? { ...s, interventionPoint: e.target.checked } : s) })}/>Intervene</label><button aria-label={`Remove action ${index + 1}`} onClick={() => setJourney({ ...journey, steps: journey.steps.filter((_, i) => i !== index) })}><Trash2 size={14}/></button></div>)}<button className="primary" disabled={busy} onClick={() => void act(async () => { const saved = await api<Journey>('/journey', journey, 'PUT'); setJourney(saved); setNotice(`Journey version ${saved.version} saved.`); })}><Check size={15}/>Validate & save version</button></div></div> : page === 'history' ? <div className="archive"><div className="section-heading"><h2><History size={18}/>Recorded experiments</h2><span>{experiments.length} records</span></div>{experiments.length === 0 ? <div className="empty-inline">No recorded experiments. Run your first exploration to collect evidence.</div> : experiments.map(e => <button className="archive-row" key={e.id} onClick={() => { setExperimentId(e.id); setTimelineId(''); setPage('explorer'); }}><div className="archive-symbol"><GitBranch size={19}/></div><div><b>{e.sourceTimelineId ? 'Timeline replay' : 'Bounded exploration'} · {e.config.variant}</b><small className="mono">{e.id.slice(0, 8)} · seed {e.config.seed} · journey v{e.journey.version}</small></div><span>{new Date(e.createdAt).toLocaleString()}</span><span>{e.timelines.length} timelines</span><Badge status={e.status}/><ArrowRight size={16}/></button>)}</div> : <>
        <section className="metrics"><div><span>EXECUTED TIMELINES</span><strong>{finished.toString().padStart(2, '0')}<small>/ {current?.timelines.length ?? '00'}</small></strong><p>Fresh context, reset fixture</p></div><div><span>INVARIANT VIOLATIONS</span><strong className={failed ? 'danger-text' : ''}>{failed.toString().padStart(2, '0')}<Activity size={24}/></strong><p>{failed ? 'Failed timelines require investigation' : 'From recorded state assertions'}</p></div><div><span>EXPERIMENT SEED</span><strong className="seed-number">{current?.config.seed ?? '—'}<GitBranch size={23}/></strong><p>{current ? `${current.config.variant} · fixture v1 · journey v${current.journey.version}` : 'Configuration saved with every run'}</p></div><div><span>EXECUTION STATUS</span><strong className="status-metric">{current ? statusLabel(current.status) : 'Ready'}<span className={`connection ${running ? 'working' : 'online'}`}/></strong><p>{current ? `Recorded ${new Date(current.createdAt).toLocaleTimeString()}` : 'No experiment has been executed'}</p></div></section>
        <section className="explorer-workspace"><div className="graph-column"><div className="graph-toolbar"><div className="graph-title"><GitBranch size={17}/><b>Timeline topology</b><span className="mono">{current ? current.id.slice(0, 8) : 'AWAITING RUN'}</span></div><div className="graph-filters"><label className="search"><Search size={14}/><input aria-label="Search timelines" placeholder="Find a timeline…" value={search} onChange={e => setSearch(e.target.value)}/></label><button className={failureOnly ? 'filter active' : 'filter'} onClick={() => setFailureOnly(!failureOnly)}><span className="red-dot"/>Failures only</button></div></div>
          <div className="graph-canvas">{current ? <ReactFlow key={current.id} nodes={nodes} edges={edges} nodeTypes={nodeTypes} onInit={instance => { flowRef.current = instance; }} fitView fitViewOptions={{ padding: .16 }} minZoom={.25} maxZoom={1.5} nodesDraggable={false} onNodeClick={(_event, node) => setTimelineId(node.id)} className="dark" proOptions={{ hideAttribution: true }}><Background color="#282735" gap={22}/><Controls showInteractive={false}/><MiniMap nodeColor={node => { const status = current.timelines.find(t => t.id === node.id)?.status; return status === 'failed' ? '#f43f5e' : status === 'passed' ? '#34d399' : '#8b5cf6'; }} maskColor="#0b0b1288" pannable zoomable/></ReactFlow> : <div className="graph-empty"><div className="empty-orbit"><GitBranch size={42}/></div><div className="eyebrow">ONE JOURNEY. MANY POSSIBLE OUTCOMES.</div><h2>Your baseline is only the beginning.</h2><p>Run a real checkout through controlled fault combinations.<br/>Every node will be backed by browser evidence.</p><button className="secondary" disabled={busy || running} onClick={() => void launch()}><Play size={14}/>Begin exploration<ArrowRight size={14}/></button></div>}<div className="canvas-tag"><span className="connection online"/> {current ? 'RECORDED EXECUTION DATA' : 'NO SYNTHETIC RESULTS'}</div></div>
          <div className="graph-legend"><span><i className="passed"/>Passed</span><span><i className="failed"/>Violation</span><span><i className="inconclusive"/>Inconclusive</span><span><i className="running"/>Running</span><span><i className="queued"/>Queued</span><span className="legend-hint">Scroll to zoom · drag to pan</span></div>
          <div className="console-panel"><div className="console-header"><span><Terminal size={14}/>Execution log</span><span className="mono">{finished} / {current?.timelines.length ?? 0} FINISHED</span>{running && current && <button onClick={() => void act(async () => { await api(`/experiments/${current.id}/cancel`, {}); await refresh(); })}><Square size={10}/>Stop execution</button>}</div><div className="console-lines">{current ? current.timelines.map(t => <div key={t.id}><span className="muted mono">{t.id.split('-').at(-1)}</span><span className={t.status === 'failed' ? 'danger-text' : t.status === 'passed' ? 'success-text' : 'muted'}>{t.status.toUpperCase().padEnd(12)}</span><span>{t.error || (t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline · no interventions')}</span>{t.durationMs > 0 && <span className="mono console-time">{t.durationMs}ms</span>}</div>) : <p><span className="prompt">›</span>Engine ready. Waiting for an authorized local experiment.</p>}</div></div>
        </div>
        <aside className="inspector"><div className="inspector-heading"><FlaskConical size={17}/><b>Timeline inspector</b><span className="mono">{selected?.id.split('-').at(-1)?.toUpperCase() ?? '—'}</span></div>{selected ? <><div className="inspector-summary"><Badge status={selected.status}/><h2>{selected.faults.length > 1 ? 'When conditions collide.' : selected.faults.length ? faultLabels[selected.faults[0]!] : 'The original reality.'}</h2><p>{selected.status === 'failed' ? 'An invariant was violated in the observed application state.' : 'Inspect the conditions and evidence recorded for this timeline.'}</p><div className="condition-chips">{selected.faults.length ? selected.faults.map(f => <span key={f}><Zap size={11}/>{faultLabels[f]}</span>) : <span><CircleDot size={11}/>No interventions</span>}</div></div><div className="detail-tabs">{(['overview', 'network', 'state'] as const).map(t => <button className={detailTab === t ? 'active' : ''} key={t} onClick={() => setDetailTab(t)}>{t}</button>)}</div><div className="inspector-content">{detailTab === 'overview' ? <><div className="detail-label">INVARIANT OBSERVATIONS</div>{selected.invariants.length ? selected.invariants.map(i => <div className={`invariant-result ${i.status}`} key={i.id}><div>{i.status === 'PASS' ? <Check size={15}/> : <Activity size={15}/>}<b>{i.status}</b><span>{i.severity}</span></div><p>{i.name}</p><code>expected {String(i.expected)} · observed {String(i.observed ?? 'unknown')}</code></div>) : <p className="muted">Assertions will appear after execution.</p>}{selected.screenshot && <><div className="detail-label evidence-label">BROWSER CAPTURE</div><a href={selected.screenshot} target="_blank" rel="noreferrer"><img className="evidence-image" src={selected.screenshot} alt={`Actual QuantumCart browser capture for ${selected.id}`}/></a></>}{selected.error && <p className="danger-text">{selected.error}</p>}<div className="observation-note"><ShieldCheck size={14}/><span>Observed evidence. A passing safety invariant does not mean checkout succeeded or the application is bug-free.</span></div></> : detailTab === 'network' ? <><div className="detail-label">OBSERVED REQUESTS</div>{selected.network.map((n, i) => <div className="request-row" key={i}><span className={`http-status ${n.status === 200 ? 'success-text' : 'danger-text'}`}>{n.status ?? 'ERR'}</span><div><b className="mono">{n.method} {n.path}</b><small>{n.durationMs}ms {n.error}</small></div></div>)}{!selected.network.length && <p className="muted">No requests recorded yet.</p>}<div className="detail-label evidence-label">CONSOLE ERRORS</div>{selected.consoleErrors.length ? selected.consoleErrors.map((e, i) => <p className="console-error mono" key={i}>{e}</p>) : <p className="muted">None recorded.</p>}</> : <><div className="detail-label">AUTHORIZED STATE ENDPOINT</div><pre>{JSON.stringify(selected.snapshot ?? { observation: 'unavailable' }, null, 2)}</pre><div className="detail-label evidence-label">EXECUTION STEPS</div>{selected.steps.map((s, i) => <div className="request-row" key={i}><Check size={13}/><div><b>{s.actionId} · {s.type}</b><small>{s.status} · {s.durationMs}ms</small>{s.observation && <p>{s.observation}</p>}</div></div>)}</>}{original && <div className="replay-result"><b>Original vs. this execution</b><p>{original.status} → {selected.status}</p><p>{selected.status === 'failed' && selected.failureSignature === original.failureSignature ? 'Original signature reproduced.' : original.status === 'failed' && selected.status === 'passed' ? 'Original violation not observed in this execution.' : 'Compare the recorded invariant outcomes.'}</p></div>}</div><div className="inspector-actions"><button disabled={!terminal || busy || running} onClick={() => void replay('vulnerable')}><RotateCcw size={14}/>Replay original</button><button disabled={!terminal || current!.timelines.length < 2} onClick={() => { setCompareId(current?.timelines.find(t => t.id !== selected.id)?.id ?? ''); setComparison(true); }}><ArrowLeftRight size={14}/>Compare timelines</button>{selected.status === 'failed' && <button className="heal-button" disabled={busy || running} onClick={() => void replay('fixed')}><ShieldCheck size={14}/>Verify fixed demo variant</button>}<div className="artifact-links">{terminal && <a href={`/api/reports/${selected.id}`}><Download size={12}/>Report</a>}{selected.trace && <a href={selected.trace}><Download size={12}/>Playwright trace</a>}</div></div></> : <div className="inspector-empty"><FlaskConical size={30}/><h3>A closer look at every reality.</h3><p>Select a recorded timeline to inspect its interventions, invariant outcomes, and execution evidence.</p></div>}</aside></section>
      </>}
      <footer><span><Logo/>AlternateOS <span className="muted">/ Counterfactual Software Testing Platform</span></span><span>Every decision creates a new timeline.</span></footer>
    </main>
    {comparison && selected && current && <div className="modal-backdrop"><section className="comparison-modal" role="dialog" aria-modal="true" aria-labelledby="compare-title"><div className="section-heading"><h2 id="compare-title"><ArrowLeftRight size={18}/>Timeline comparison</h2><button aria-label="Close comparison" onClick={() => setComparison(false)}><X size={19}/></button></div><p className="muted">Compare recorded observations. Divergence does not establish a source-code root cause.</p><label className="field-label">Compare selected timeline with<select value={comparisonTimeline?.id ?? ''} onChange={e => setCompareId(e.target.value)}>{current.timelines.filter(t => t.id !== selected.id).map(t => <option key={t.id} value={t.id}>{t.id.split('-').at(-1)} · {t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline'}</option>)}</select></label><div className="comparison-grid">{[selected, comparisonTimeline].map((t, index) => t && <article key={t.id}><div className="section-heading"><b>{index ? 'Comparison' : 'Selected'} · {t.id.split('-').at(-1)}</b><Badge status={t.status}/></div><p>{t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline · no interventions'}</p>{t.screenshot && <img src={t.screenshot} alt="Recorded browser capture"/>}<div className="detail-label">APPLICATION STATE</div><pre>{JSON.stringify(t.snapshot ?? 'unavailable', null, 2)}</pre><div className="detail-label">INVARIANTS</div>{t.invariants.map(i => <p key={i.id}><Badge status={i.status.toLowerCase()}/>{i.name} · {String(i.observed ?? 'unknown')}</p>)}<div className="detail-label">NETWORK</div>{t.network.map((n, i) => <p className="mono" key={i}>{n.method} {n.path} · {n.status ?? 'ERR'} · {n.durationMs}ms</p>)}</article>)}</div><div className="observation-note"><Activity size={16}/><span>{comparisonTimeline && JSON.stringify(selected.snapshot) !== JSON.stringify(comparisonTimeline.snapshot) ? 'The final application snapshots differ. Inspect orderCount, totalCharged, and the checkout requests above.' : 'No difference in the captured final application snapshots.'} Ordered, per-step state divergence analysis is reserved for Kiro.</span></div></section></div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);




