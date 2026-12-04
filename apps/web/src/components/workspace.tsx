import { useState } from 'react';
import { Activity, ArrowRight, ArrowLeftRight, Bug, CheckCheck, Clock3, Download, FileText, FlaskConical, Layers3, Play, Square, Terminal, ChevronDown, ChevronUp } from 'lucide-react';
import type { Experiment, Timeline } from '../../../../packages/shared-types/src/index.ts';
import { Badge, faultLabels } from './evidence.tsx';

export function WorkspaceMetrics({ experiments }: { experiments: Experiment[] }) {
  const chronological = [...experiments].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const timelineMap = new Map(experiments.flatMap(e => e.timelines.map(t => [t.id, { timeline: t, experiment: e }] as const)));
  let failures = 0, fixes = 0;
  const reproducedSignatures = new Set<string>();
  const points: number[][] = [[], [], [], []];
  chronological.forEach((e, index) => {
    failures += e.timelines.filter(t => t.status === 'failed').length;
    const original = e.sourceTimelineId ? timelineMap.get(e.sourceTimelineId) : undefined;
    if (original?.timeline.status === 'failed' && original.experiment.projectId === e.projectId && original.experiment.scenarioId === e.scenarioId && JSON.stringify(original.experiment.browserRules) === JSON.stringify(e.browserRules) && original.experiment.journeyHash === e.journeyHash && JSON.stringify(original.experiment.invariants) === JSON.stringify(e.invariants)) {
      for (const t of e.timelines) {
        const sameFaults = [...t.faults].sort().join(',') === [...original.timeline.faults].sort().join(',');
        if (!sameFaults) continue;
        if (t.status === 'failed' && t.failureSignature && t.failureSignature === original.timeline.failureSignature) reproducedSignatures.add(t.failureSignature);
        if ((e.environment ? Boolean(original.experiment.environment&&(e.environment.id!==original.experiment.environment.id||e.environment.version!==original.experiment.environment.version)) : e.config.variant === 'fixed') && t.status === 'passed') fixes++;
      }
    }
    [index + 1, failures, reproducedSignatures.size, fixes].forEach((n, i) => points[i]!.push(n));
  });
  const metrics = [
    { title: 'Experiments', value: experiments.length, note: 'Loaded records · max 100', icon: FlaskConical, tone: 'purple' },
    { title: 'Failures', value: failures, note: 'Timelines with violations', icon: Bug, tone: 'rose' },
    { title: 'Reproduced Bugs', value: reproducedSignatures.size, note: 'Distinct confirmed signatures', icon: ArrowLeftRight, tone: 'purple' },
    { title: 'Verified Fixes', value: fixes, note: 'Passing verification replays', icon: CheckCheck, tone: 'green' },
  ];
  return <section className="metrics" aria-label="Recorded workspace metrics">{metrics.map((m, i) => {
    const values = points[i]!.slice(-16);
    const max = Math.max(...values, 1);
    const coordinates = values.map((v, index) => `${index * 96 / Math.max(values.length - 1, 1)},${33 - v * 26 / max}`).join(' ');
    return <article className={`metric-card ${m.tone}`} key={m.title}><div className="metric-title"><m.icon size={20}/><span>{m.title}</span></div><div className="metric-value"><strong>{m.value.toLocaleString()}</strong>{values.length > 1 && <svg viewBox="0 0 100 40" className="sparkline" role="img" aria-label={`${m.title}: cumulative observations in the most recent loaded records`}><polyline points={coordinates} fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>}</div><p>{m.note}</p></article>;
  })}</section>;
}

type ConsoleTab = 'Console' | 'Activity' | 'Run Output' | 'Artifacts';
const consoleTabs = [{ name: 'Console', icon: Terminal }, { name: 'Activity', icon: Clock3 }, { name: 'Run Output', icon: Play }, { name: 'Artifacts', icon: Layers3 }] as const;
export function ExecutionConsole({ experiment, selected, connected, onCancel, onSelect }: { experiment?: Experiment; selected?: Timeline; connected: boolean; onCancel: () => void; onSelect: (id: string) => void }) {
  const [collapsed,setCollapsed]=useState(false);
  const [tab, setTab] = useState<ConsoleTab>('Console');
  const [filter, setFilter] = useState('');
  const running = experiment && ['queued', 'running'].includes(experiment.status);
  const finished = experiment?.timelines.filter(t => ['passed', 'failed', 'inconclusive'].includes(t.status)).length ?? 0;
  const timelines = experiment?.timelines.filter(t => `${t.id} ${t.status} ${t.faults.map(f => faultLabels[f]).join(' ')} ${t.error ?? ''}`.toLowerCase().includes(filter.toLowerCase())) ?? [];
  return <section className="console-panel" aria-label="Execution console"><div className="console-header"><div className="console-tabs" role="tablist" aria-label="Execution evidence">{consoleTabs.map(item => <button key={item.name} id={`console-tab-${item.name.replaceAll(' ', '-')}`} role="tab" tabIndex={tab === item.name ? 0 : -1} aria-selected={tab === item.name} aria-controls="console-output" onClick={() => {setTab(item.name);setCollapsed(false);}} onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = consoleTabs.findIndex(t => t.name === item.name);
      const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? consoleTabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + consoleTabs.length) % consoleTabs.length;
      const next = consoleTabs[nextIndex]!.name;
      setTab(next); document.getElementById(`console-tab-${next.replaceAll(' ', '-')}`)?.focus();
    }}><item.icon size={15}/>{item.name}</button>)}</div><span className={`console-live ${connected ? 'online' : ''}`}><i/>{running ? 'Running' : connected ? 'Connected' : 'Reconnecting'}</span>{running && <button aria-label="Stop execution" onClick={onCancel}><Square size={12}/></button>}<button aria-label={collapsed?'Expand console':'Collapse console'} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<ChevronDown size={15}/>:<ChevronUp size={15}/>}</button></div>
    <div hidden={collapsed} className="console-lines" id="console-output" role="tabpanel" aria-labelledby={`console-tab-${tab.replaceAll(' ', '-')}`}>
      {!experiment ? <p>Engine ready. Run an authorized local experiment to collect evidence.</p> : tab === 'Console' ? timelines.length ? timelines.map(t => <button className="console-row" key={t.id} onClick={() => onSelect(t.id)}><span className="console-id">{t.id.split('-').at(-1)}</span><span className={`log-status ${t.status}`}>{t.status.toUpperCase()}</span><span>{t.error || t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline · no interventions'}</span><span className="console-time">{t.durationMs > 0 ? `${t.durationMs}ms` : '—'}</span></button>) : <p>No recorded lines match this filter.</p> : tab === 'Activity' ? <div className="activity-output"><p><span className="console-id">CREATED</span> {new Date(experiment.createdAt).toLocaleString()} · seed {experiment.config.seed}</p><p><span className="console-id">STATUS</span> {experiment.status} · {finished} / {experiment.timelines.length} timelines finished</p>{experiment.finishedAt && <p><span className="console-id">FINISHED</span> {new Date(experiment.finishedAt).toLocaleString()}</p>}</div> : tab === 'Run Output' ? selected ? <><p className="muted">Selected timeline · {selected.id.split('-').at(-1)}</p>{selected.steps.map(s => <p key={s.actionId}><span className={s.status === 'PASS' ? 'success-text' : 'danger-text'}>{s.status}</span> {s.actionId} · {s.type} · {s.durationMs}ms {s.observation}</p>)}{!selected.steps.length && <p>No action observations available yet.</p>}</> : <p>Select a timeline to inspect its output.</p> : <div className="console-artifacts">{timelines.map(t => <div key={t.id}><span>{t.id.split('-').at(-1)}</span>{t.screenshot && <a href={t.screenshot} target="_blank" rel="noreferrer">Screenshot <ArrowRight size={12}/></a>}{t.trace && <a href={t.trace}>Trace <Download size={12}/></a>}{['passed', 'failed', 'inconclusive'].includes(t.status) && <a href={`/api/reports/${t.id}`}>Report <FileText size={12}/></a>}{!t.screenshot && !t.trace && <span className="muted">No browser artifacts available</span>}</div>)}</div>}
    </div><div hidden={collapsed} className="console-bottom"><span>›</span><input aria-label="Filter console records" placeholder="Filter recorded timeline logs…" value={filter} onChange={e => { setFilter(e.target.value); setTab('Console'); }}/><span>{finished}/{experiment?.timelines.length ?? 0} finished</span></div>
  </section>;
}

export function TimelineRecords({ experiments, failuresOnly, onInspect }: { experiments: Experiment[]; failuresOnly: boolean; onInspect: (experimentId: string, timelineId: string) => void }) {
  const records = experiments.flatMap(e => e.timelines.filter(t => !failuresOnly || t.status === 'failed').map(t => ({ experiment: e, timeline: t })));
  return <section className="archive timeline-records"><div className="section-heading"><h2>{failuresOnly ? <Bug size={18}/> : <FileText size={18}/>} {failuresOnly ? 'Observed failures' : 'Execution reports'}</h2><span>{records.length} recorded timelines</span></div>{!records.length && <p className="empty-inline">No {failuresOnly ? 'failures' : 'execution reports'} recorded yet.</p>}{records.map(({ experiment: e, timeline: t }) => <div className="record-row" key={t.id}><Activity size={18}/><div><b>{t.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline journey'}</b><small className="mono">{e.id.slice(0, 8)} / {t.id.split('-').at(-1)} · {e.environment?`${e.environment.name} · ${e.environment.version}`:e.config.variant}</small></div><Badge status={t.status}/><button className="secondary" onClick={() => onInspect(e.id, t.id)}>Inspect <ArrowRight size={13}/></button>{['passed', 'failed', 'inconclusive'].includes(t.status) && <a className="report-link" href={`/api/reports/${t.id}`} aria-label={`Download report for ${t.id}`}><Download size={16}/></a>}</div>)}</section>;
}
