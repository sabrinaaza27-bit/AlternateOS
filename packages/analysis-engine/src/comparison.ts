import type { Timeline } from '../../shared-types/src/index.ts';

export interface TimelineComparison {
  status: 'comparable' | 'inconclusive';
  earliestObservedDivergence: { actionId: string; index: number; fields: string[] } | null;
  firstInvariantViolation: { timelineId: string; invariantId: string } | null;
  differences: { actionId: string; index: number; fields: string[] }[];
  missingEvidence: string[];
  reordered: boolean;
  summary: string;
}
const semanticNetwork = (timeline: Timeline, actionId: string) => timeline.network.filter(n => n.actionId === actionId).map(n => ({ method: n.method, path: n.path, status: n.status, error: Boolean(n.error) }));
/** One comparison implementation shared by the web workspace and MCP tool. Timing jitter is shown separately. */
export function compareTimelines(left: Timeline, right: Timeline): TimelineComparison {
  const missingEvidence: string[] = [];
  const ids = left.steps.map(s => s.actionId);
  const rightIds = right.steps.map(s => s.actionId);
  const reordered = ids.length === rightIds.length && [...ids].sort().join('|') === [...rightIds].sort().join('|') && ids.join('|') !== rightIds.join('|');
  const differences: TimelineComparison['differences'] = [];
  if (!ids.length || !rightIds.length) missingEvidence.push('Execution steps unavailable.');
  if (left.network.some(n => !n.actionId) || right.network.some(n => !n.actionId)) missingEvidence.push('Some network events lack action provenance.');
  for (const [index, actionId] of [...new Set([...ids, ...rightIds])].entries()) {
    const a = left.steps.find(s => s.actionId === actionId), b = right.steps.find(s => s.actionId === actionId);
    if (!a || !b) { missingEvidence.push(`${actionId}: action missing from one timeline.`); continue; }
    if ((!a.snapshot && !a.browserState) || (!b.snapshot && !b.browserState)) missingEvidence.push(`${actionId}: structured state unavailable.`);
    const fields: string[] = [];
    if (a.browserState && b.browserState && JSON.stringify(a.browserState) !== JSON.stringify(b.browserState)) fields.push('browser observations');
    if (a.status !== b.status || a.type !== b.type) fields.push('execution step');
    if (a.snapshot && b.snapshot && Object.keys(a.snapshot).some(key => Reflect.get(a.snapshot!, key) !== Reflect.get(b.snapshot!, key))) fields.push('application state');
    if (JSON.stringify(semanticNetwork(left, actionId)) !== JSON.stringify(semanticNetwork(right, actionId))) fields.push('network observations');
    if (fields.length) differences.push({ actionId, index, fields });
  }
  const status = reordered || missingEvidence.length ? 'inconclusive' : 'comparable';
  const earliestObservedDivergence = status === 'comparable' ? differences[0] ?? null : null;
  let firstInvariantViolation: TimelineComparison['firstInvariantViolation'] = null;
  for (const t of [left, right]) { const failure = t.invariants.find(i => i.status === 'FAIL'); if (failure) { firstInvariantViolation = { timelineId: t.id, invariantId: failure.id }; break; } }
  const summary = status === 'inconclusive'
    ? `Comparison is inconclusive: ${reordered ? 'action order differs; ' : ''}${missingEvidence.join(' ')} No earliest divergence is asserted.`
    : earliestObservedDivergence
      ? `First observed semantic divergence is action ${earliestObservedDivergence.actionId}: ${earliestObservedDivergence.fields.join(', ')}. This identifies an observation boundary, not a source-code cause.`
      : 'No semantic divergence was observed in the captured action state or network observations. This does not establish equivalent backend transition behavior.';
  return { status, earliestObservedDivergence, firstInvariantViolation, differences, missingEvidence, reordered, summary };
}
