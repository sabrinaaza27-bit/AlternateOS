import { useState } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Clock3 } from 'lucide-react';
import type { ButterflyAnalysis, Experiment, Fault, Timeline } from '../../../../packages/shared-types/src/index.ts';
import { compareTimelines } from '../../../../packages/analysis-engine/src/comparison.ts';

export const faultLabels: Record<Fault, string> = { latency: 'Response delay', 'repeat-action': 'Repeated click', disconnect: 'Disconnected request', 'api-failure': 'API failure' };
export const statusLabel = (status: string) => status === 'failed' ? 'Violation' : status === 'passed' ? 'Passed' : status.charAt(0).toUpperCase() + status.slice(1);
export function Badge({ status }: { status: string }) { return <span className={`badge ${status}`}><i/>{statusLabel(status)}</span>; }
export type TimelineNode = Node<{ timeline: Timeline; label: string; investigation: boolean; onSelect: (id: string) => void }, 'timeline'>;
export function TimelineCard({ data, selected }: NodeProps<TimelineNode>) {
  const t = data.timeline;
  return <div role="button" tabIndex={0} aria-label={`Select timeline ${t.id.split('-').at(-1)}: ${data.label}, ${statusLabel(t.status)}`} aria-pressed={Boolean(selected)}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); data.onSelect(t.id); } }}
    className={`timeline-node ${t.status} ${selected ? 'selected' : ''} ${data.investigation ? 'investigation-node' : ''}`}>
    <Handle type="target" position={Position.Left}/>
    <div className="node-top"><span className="mono">{t.id.split('-').at(-1)?.toUpperCase()}</span><Badge status={t.status}/></div>
    <strong>{data.label}</strong><p>{t.faults.length ? t.faults.map(f => faultLabels[f]).join(' + ') : 'Unmodified checkout journey'}</p>
    <div className="node-bottom"><span><Clock3 size={12}/> {t.durationMs ? `${(t.durationMs / 1000).toFixed(2)}s` : '—'}</span><span>{data.investigation ? 'Investigation evidence' : t.invariants.length ? `${t.invariants.filter(i => i.status === 'FAIL').length} violations` : 'Awaiting execution'}</span></div>
    <Handle type="source" position={Position.Right}/>
  </div>;
}

interface InvestigationProps {
  experiments: Experiment[]; sourceId: string; timelineId: string; budget: number; runs: number; records: ButterflyAnalysis[]; selected?: ButterflyAnalysis; busy: boolean;
  onSource: (id: string) => void; onTimeline: (id: string) => void; onBudget: (value: number) => void; onRuns: (value: number) => void;
  onRun: () => void; onSelect: (id: string) => void; onInspect: (experimentId: string, timelineId?: string) => void;
}
export function InvestigationPanel(p: InvestigationProps) {
  const source = p.experiments.find(e => e.id === p.sourceId);
  const selected = p.selected;
  return <section className="investigation-layout" aria-label="Butterfly Effect Analysis">
    <div className="journey-guide"><h2>Counterfactual investigation</h2><p>Partition, complement, and removal experiments execute the original saved journey and invariant contracts. Only the exact failure signature counts as reproduction.</p>
      <label className="field-label">Analysis source experiment<select value={p.sourceId} onChange={e => p.onSource(e.target.value)}><option value="">Select recorded failure…</option>{p.experiments.filter(e => e.timelines.some(t => t.status === 'failed')).map(e => <option key={e.id} value={e.id}>{e.id.slice(0, 8)} · {e.config.variant}</option>)}</select></label>
      <label className="field-label">Original failing timeline<select value={p.timelineId} onChange={e => p.onTimeline(e.target.value)}><option value="">Select timeline…</option>{source?.timelines.filter(t => t.status === 'failed').map(t => <option value={t.id} key={t.id}>{t.id.split('-').at(-1)} · {t.faults.map(f => faultLabels[f]).join(' + ')}</option>)}</select></label>
      <label className="field-label">Analysis execution budget<input type="number" min={2} max={20} value={p.budget} onChange={e => p.onBudget(Number(e.target.value))}/></label>
      <label className="field-label">Confirmations per combination<input type="number" min={1} max={5} value={p.runs} onChange={e => p.onRuns(Number(e.target.value))}/></label>
      <button className="primary" disabled={p.busy || !p.timelineId} onClick={p.onRun}>{p.busy ? 'Collecting browser evidence…' : 'Run Butterfly Analysis'}</button>
      <p>Results are locally minimal only under the tested removal strategy. No formal causality or global minimality is asserted.</p>
    </div>
    <div className="investigation-evidence"><h2>Counterfactual evidence matrix</h2><label className="field-label">Recorded analysis<select value={selected?.id ?? ''} onChange={e => p.onSelect(e.target.value)}><option value="">Choose recorded analysis…</option>{p.records.map(a => <option key={a.id} value={a.id}>{a.id.slice(0, 8)} · {a.status}</option>)}</select></label>
      {selected ? <><Badge status={selected.status}/><p className="mono">Original failure: {selected.sourceTimelineId}</p><p>Original conditions: {selected.originalFaults.map(f => faultLabels[f]).join(' + ') || 'Baseline'}</p>
        <p data-testid="analysis-minimal">Minimal observed configuration: <b>{selected.reducedFaults === null ? 'Not established' : selected.reducedFaults.map(f => faultLabels[f]).join(' + ') || 'No interventions'}</b></p>
        <p data-testid="analysis-reproduction">Matching reproductions: {selected.reproductionSuccesses ?? 'unavailable'} / {selected.reproductionAttempts ?? 'unavailable'} confirmations of the reported configuration. Executions: {selected.budgetUsed} / {selected.budgetLimit}.</p>
        {selected.attempts.some(a => !a.outcome) && <p role="status">Legacy analysis lacks outcome provenance. Rerun it before treating its minimality claim as verified.</p>}
        <div className="table-scroll"><table><thead><tr><th>Strategy</th><th>Tested conditions</th><th>Observed outcome</th><th>Same signature?</th><th>Evidence</th></tr></thead><tbody>{selected.attempts.map((a, i) => <tr key={i}><td>{a.strategy ?? 'Legacy'}</td><td>{a.faults.map(f => faultLabels[f]).join(' + ') || 'Baseline'}</td><td><Badge status={a.outcome ?? 'inconclusive'}/></td><td>{a.reproduced ? 'Yes' : 'No'}</td><td><button className="secondary" onClick={() => p.onInspect(a.experimentId, a.timelineId)}>Inspect execution {i + 1}</button></td></tr>)}</tbody></table></div>
      </> : <p className="empty-inline" role="status">No analysis selected. Run an investigation to collect real counterfactual evidence.</p>}
    </div>
  </section>;
}

export function ComparisonEvidence({ left, right }: { left: Timeline; right: Timeline }) {
  const comparison = compareTimelines(left, right);
  const [actionId, setActionId] = useState(left.steps[0]?.actionId ?? '');
  return <section className="comparison-evidence" aria-label="Ordered evidence comparison"><p role="status" data-testid="comparison-summary">{comparison.summary}</p>
    {comparison.firstInvariantViolation && <p>Recorded final invariant violation: {comparison.firstInvariantViolation.invariantId}. Invariants were evaluated at the final state boundary.</p>}
    <p className="muted">Request durations remain visible above. Timing jitter is excluded from semantic divergence matching. Missing evidence is never treated as equality.</p>
    <label className="field-label">Synchronized action<select value={actionId} onChange={e => setActionId(e.target.value)}>{left.steps.map(s => <option key={s.actionId} value={s.actionId}>{s.actionId}</option>)}</select></label>
    <div className="comparison-grid">{[left, right].map((t, i) => { const step = t.steps.find(s => s.actionId === actionId); return <article key={i}><h3>{i ? 'Comparison' : 'Selected'} · {actionId}</h3>{step ? <><Badge status={step.status.toLowerCase()}/>{step.screenshot ? <img src={step.screenshot} alt={`Recorded ${actionId} action boundary for timeline ${t.id}`}/> : <p>Screenshot unavailable or expired.</p>}<pre>{JSON.stringify(step.snapshot ?? { evidence: 'unavailable' }, null, 2)}</pre>{step.evidenceError && <p>{step.evidenceError}</p>}</> : <p>Action evidence unavailable.</p>}</article>; })}</div>
  </section>;
}
