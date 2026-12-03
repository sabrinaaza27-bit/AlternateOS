import { createHash } from 'node:crypto';
import type { Fault, RunConfig } from '../../shared-types/src/index.ts';

export function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
}
export function scenarioHash(faults: Fault[], seed: number): string {
  return createHash('sha256').update(canonical({ faults: [...new Set(faults)].sort(), seed })).digest('hex').slice(0, 16);
}
export function generate(config: RunConfig): Fault[][] {
  const faults = [...new Set(config.faults)].sort((a, b) => {
    const priority: Record<Fault, number> = { latency: 0, 'repeat-action': 1, disconnect: 2, 'api-failure': 3 };
    return priority[a] - priority[b];
  });
  const candidates: Fault[][] = [[]];
  for (let depth = 1; depth <= config.depth; depth++) {
    const visit = (start: number, subset: Fault[]) => {
      if (candidates.length >= config.budget) return;
      if (subset.length === depth) { candidates.push(subset); return; }
      for (let i = start; i < faults.length; i++) {
        const fault = faults[i];
        if (fault) visit(i + 1, [...subset, fault]);
      }
    };
    visit(0, []);
  }
  return candidates.slice(0, config.budget);
}

/** Returns the total number of fault combinations that exist at the configured depth without the budget cap. */
export function countCombinations(config: RunConfig): number {
  const faults = [...new Set(config.faults)].sort();
  let total = 1; // baseline (no faults)
  for (let depth = 1; depth <= config.depth; depth++) {
    const count = (start: number, remaining: number): number => {
      if (remaining === 0) return 1;
      let n = 0;
      for (let i = start; i <= faults.length - remaining; i++) n += count(i + 1, remaining - 1);
      return n;
    };
    total += count(0, depth);
  }
  return total;
}
