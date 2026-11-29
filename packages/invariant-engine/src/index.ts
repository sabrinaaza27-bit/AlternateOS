import { createHash } from 'node:crypto';
import type { Invariant, InvariantResult, Snapshot } from '../../shared-types/src/index.ts';
export function evaluate(invariants: Invariant[], snapshot?: Snapshot): InvariantResult[] {
  return invariants.map(rule => {
    const observed = snapshot?.[rule.path];
    const base = { id: rule.id, name: rule.name, expected: rule.expected, observed, severity: rule.severity };
    if (observed === undefined) return { ...base, status: 'UNKNOWN' };
    let pass: boolean;
    if (rule.operator === 'exists') pass = true;
    else if (rule.operator === 'eq') pass = observed === rule.expected;
    else if (typeof observed !== 'number' || typeof rule.expected !== 'number') return { ...base, status: 'ERROR' };
    else pass = rule.operator === 'lte' ? observed <= rule.expected : observed >= rule.expected;
    return { ...base, status: pass ? 'PASS' : 'FAIL' };
  });
}
export function signature(results: InvariantResult[]): string | null {
  const failures = results.filter(r => r.status === 'FAIL').map(r => r.id).sort();
  return failures.length ? createHash('sha256').update(failures.join('|')).digest('hex').slice(0, 12) : null;
}
