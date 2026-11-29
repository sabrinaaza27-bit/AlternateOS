import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { canonical, generate, scenarioHash } from '../../packages/scenario-generator/src/index.ts';
import { evaluate, signature } from '../../packages/invariant-engine/src/index.ts';
import { defaultInvariants, defaultJourney, journeySchema, runSchema, type Fault } from '../../packages/shared-types/src/index.ts';

describe('validated contracts', () => {
  it('accepts the built-in baseline', () => expect(journeySchema.parse(defaultJourney)).toEqual(defaultJourney));
  it.each([0, -1, 13, Infinity, NaN])('rejects budget %s', budget => expect(runSchema.safeParse({ budget }).success).toBe(false));
  it('rejects arbitrary target URLs and unknown fields', () => expect(runSchema.safeParse({ targetUrl: 'http://169.254.169.254' }).success).toBe(false));
  it('rejects arbitrary JavaScript steps', () => expect(journeySchema.safeParse({ ...defaultJourney, steps: [{ id: 'script', type: 'evaluate', value: 'process.exit()' }] }).success).toBe(false));
  it('rejects duplicate action IDs', () => expect(journeySchema.safeParse({ ...defaultJourney, steps: [defaultJourney.steps[0], defaultJourney.steps[0]] }).success).toBe(false));
  it('requires text assertions to contain expected text', () => expect(journeySchema.safeParse({ ...defaultJourney, steps: [...defaultJourney.steps, { id: 'verify', type: 'verify-text', target: 'status' }] }).success).toBe(false));
});
describe('bounded scenarios', () => {
  it('prioritizes baseline, singles, then pairwise combinations', () => {
    const scenarios = generate(runSchema.parse({}));
    expect(scenarios).toHaveLength(6);
    expect(scenarios[0]).toEqual([]);
    expect(scenarios[5]).toEqual(['latency', 'repeat-action']);
  });
  it('bounds unique combinations and retains baseline', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 12 }), fc.integer({ min: 0, max: 2 }), fc.integer({ min: 0, max: 2147483647 }), (budget, depth, seed) => {
      const config = runSchema.parse({ budget, depth, seed });
      const result = generate(config);
      expect(result.length).toBeLessThanOrEqual(budget);
      expect(result[0]).toEqual([]);
      expect(result.every(f => f.length <= depth)).toBe(true);
      expect(new Set(result.map(f => scenarioHash(f, seed))).size).toBe(result.length);
      expect(generate(config)).toEqual(result);
    }), { seed: 2026, numRuns: 200 });
  });
  it('deduplicates repeated candidate interventions', () => expect(generate(runSchema.parse({ faults: ['latency', 'latency'] }))).toEqual([[], ['latency']]));
  it('normalizes intervention sets and nested object key order', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2147483647 }), seed => {
      const first: Fault[] = ['repeat-action', 'latency'];
      expect(scenarioHash(first, seed)).toBe(scenarioHash([...first].reverse(), seed));
      expect(canonical({ b: { y: 2, x: 1 }, a: seed })).toBe(canonical({ a: seed, b: { x: 1, y: 2 } }));
    }), { seed: 2026, numRuns: 100 });
  });
});
describe('invariant evidence', () => {
  it('never classifies missing observations as passed', () => expect(evaluate(defaultInvariants).every(r => r.status === 'UNKNOWN')).toBe(true));
  it('detects duplicate orders independently of fault configuration', () => {
    const results = evaluate(defaultInvariants, { orderCount: 2, stock: 8, totalCharged: 4800, completed: true });
    expect(results.map(r => r.status)).toEqual(['FAIL', 'PASS']);
    expect(signature(results)).not.toBeNull();
  });
  it('evaluates the order bound across generated observations', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 10000 }), orderCount => {
      const result = evaluate(defaultInvariants, { orderCount, stock: 10, totalCharged: orderCount * 2400, completed: orderCount > 0 });
      expect(result[0]?.status).toBe(orderCount <= 1 ? 'PASS' : 'FAIL');
    }), { seed: 2026, numRuns: 200 });
  });
  it('keeps unrelated invariant signatures distinct', () => {
    const a = evaluate(defaultInvariants, { orderCount: 2, stock: 8, totalCharged: 4800, completed: true });
    const b = evaluate(defaultInvariants, { orderCount: 1, stock: -1, totalCharged: 2400, completed: true });
    expect(signature(a)).not.toEqual(signature(b));
  });
});
