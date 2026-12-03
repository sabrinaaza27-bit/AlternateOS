import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { canonical, generate, scenarioHash } from '../../packages/scenario-generator/src/index.ts';
import { evaluate, signature } from '../../packages/invariant-engine/src/index.ts';
import {
  defaultInvariants, defaultJourney, faultDefinitions, faultDefinitionSchema,
  invariantSchema, journeySchema, runSchema, type Fault,
} from '../../packages/shared-types/src/index.ts';

// ============================================================
// 1. Validated contracts
// ============================================================
describe('validated contracts', () => {
  it('accepts the built-in baseline', () => expect(journeySchema.parse(defaultJourney)).toEqual(defaultJourney));
  it.each([0, -1, 13, Infinity, NaN])('rejects budget %s', budget => expect(runSchema.safeParse({ budget }).success).toBe(false));
  it('rejects arbitrary target URLs and unknown fields', () => expect(runSchema.safeParse({ targetUrl: 'http://169.254.169.254' }).success).toBe(false));
  it('rejects arbitrary JavaScript steps', () => expect(journeySchema.safeParse({ ...defaultJourney, steps: [{ id: 'script', type: 'evaluate', value: 'process.exit()' }] }).success).toBe(false));
  it('rejects duplicate action IDs', () => expect(journeySchema.safeParse({ ...defaultJourney, steps: [defaultJourney.steps[0], defaultJourney.steps[0]] }).success).toBe(false));
  it('requires text assertions to contain expected text', () => expect(journeySchema.safeParse({ ...defaultJourney, steps: [...defaultJourney.steps, { id: 'verify', type: 'verify-text', target: 'status' }] }).success).toBe(false));
});

// ============================================================
// 2. Fault definitions
// ============================================================
describe('fault definitions', () => {
  it('provides four canonical definitions', () => {
    expect(faultDefinitions).toHaveLength(4);
    for (const def of faultDefinitions) {
      const result = faultDefinitionSchema.safeParse(def);
      expect(result.success, `Schema parse failed for ${def.id}`).toBe(true);
    }
  });

  it('every fault ID matches the enum', () => {
    const ids = faultDefinitions.map(d => d.id).sort();
    expect(ids).toEqual(['api-failure', 'disconnect', 'latency', 'repeat-action']);
  });

  it('request-intercept faults target the checkout route', () => {
    for (const def of faultDefinitions.filter(d => d.trigger === 'request-intercept')) {
      expect(def.scope).toBe('checkout-route');
    }
  });

  it('click-action fault targets the intervention point', () => {
    const clickFaults = faultDefinitions.filter(d => d.trigger === 'click-action');
    expect(clickFaults).toHaveLength(1);
    expect(clickFaults[0]?.id).toBe('repeat-action');
    expect(clickFaults[0]?.scope).toBe('intervention-point');
  });

  it('latency fault documents its delay parameter', () => {
    const latency = faultDefinitions.find(d => d.id === 'latency');
    expect(latency?.parameters.delayMs).toBeGreaterThan(0);
  });

  it('fault parameter delayMs is within acceptable bounds', () => {
    for (const def of faultDefinitions) {
      if (def.parameters.delayMs !== undefined) {
        expect(def.parameters.delayMs).toBeGreaterThanOrEqual(0);
        expect(def.parameters.delayMs).toBeLessThanOrEqual(10000);
      }
    }
  });
});

// ============================================================
// 3. Bounded scenarios
// ============================================================
describe('bounded scenarios', () => {
  it('prioritizes baseline, singles, then pairwise combinations', () => {
    const scenarios = generate(runSchema.parse({}));
    expect(scenarios).toHaveLength(6);
    expect(scenarios[0]).toEqual([]);
    expect(scenarios[5]).toEqual(['latency', 'repeat-action']);
  });

  it('bounds unique combinations and retains baseline', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 12 }),
      fc.integer({ min: 0, max: 2 }),
      fc.integer({ min: 0, max: 2147483647 }),
      (budget, depth, seed) => {
        const config = runSchema.parse({ budget, depth, seed });
        const result = generate(config);
        expect(result.length).toBeLessThanOrEqual(budget);
        expect(result[0]).toEqual([]);
        expect(result.every(f => f.length <= depth)).toBe(true);
        expect(new Set(result.map(f => scenarioHash(f, seed))).size).toBe(result.length);
        expect(generate(config)).toEqual(result);
      },
    ), { seed: 2026, numRuns: 200 });
  });

  it('deduplicates repeated candidate interventions', () =>
    expect(generate(runSchema.parse({ faults: ['latency', 'latency'] }))).toEqual([[], ['latency']]));

  it('normalizes intervention sets and nested object key order', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 2147483647 }),
      seed => {
        const first: Fault[] = ['repeat-action', 'latency'];
        expect(scenarioHash(first, seed)).toBe(scenarioHash([...first].reverse(), seed));
        expect(canonical({ b: { y: 2, x: 1 }, a: seed })).toBe(canonical({ a: seed, b: { x: 1, y: 2 } }));
      },
    ), { seed: 2026, numRuns: 100 });
  });
});

// ============================================================
// 4. Invariant evidence — all operators
// ============================================================
describe('invariant evidence', () => {
  it('never classifies missing observations as passed', () =>
    expect(evaluate(defaultInvariants).every(r => r.status === 'UNKNOWN')).toBe(true));

  it('detects duplicate orders independently of fault configuration', () => {
    const results = evaluate(defaultInvariants, { orderCount: 2, stock: 8, totalCharged: 4800, completed: true });
    expect(results.map(r => r.status)).toEqual(['FAIL', 'PASS']);
    expect(signature(results)).not.toBeNull();
  });

  it('evaluates the order bound across generated observations', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 10000 }),
      orderCount => {
        const result = evaluate(defaultInvariants, { orderCount, stock: 10, totalCharged: orderCount * 2400, completed: orderCount > 0 });
        expect(result[0]?.status).toBe(orderCount <= 1 ? 'PASS' : 'FAIL');
      },
    ), { seed: 2026, numRuns: 200 });
  });

  it('keeps unrelated invariant signatures distinct', () => {
    const a = evaluate(defaultInvariants, { orderCount: 2, stock: 8, totalCharged: 4800, completed: true });
    const b = evaluate(defaultInvariants, { orderCount: 1, stock: -1, totalCharged: 2400, completed: true });
    expect(signature(a)).not.toEqual(signature(b));
  });

  it('ne operator: detects inequality correctly', () => {
    const inv = invariantSchema.parse({ id: 'inv-ne', name: 'Not zero orders', path: 'orderCount', operator: 'ne', expected: 0, severity: 'high' });
    expect(evaluate([inv], { orderCount: 0, stock: 10, totalCharged: 0, completed: false })[0]?.status).toBe('FAIL');
    expect(evaluate([inv], { orderCount: 1, stock: 9, totalCharged: 2400, completed: true })[0]?.status).toBe('PASS');
  });

  it('lt operator: detects strict less-than', () => {
    const inv = invariantSchema.parse({ id: 'inv-lt', name: 'Under 5 orders', path: 'orderCount', operator: 'lt', expected: 5, severity: 'medium' });
    expect(evaluate([inv], { orderCount: 4, stock: 6, totalCharged: 0, completed: true })[0]?.status).toBe('PASS');
    expect(evaluate([inv], { orderCount: 5, stock: 5, totalCharged: 0, completed: true })[0]?.status).toBe('FAIL');
  });

  it('gt operator: detects strict greater-than', () => {
    const inv = invariantSchema.parse({ id: 'inv-gt', name: 'More than zero stock', path: 'stock', operator: 'gt', expected: 0, severity: 'high' });
    expect(evaluate([inv], { orderCount: 1, stock: 1, totalCharged: 0, completed: true })[0]?.status).toBe('PASS');
    expect(evaluate([inv], { orderCount: 10, stock: 0, totalCharged: 0, completed: false })[0]?.status).toBe('FAIL');
  });

  it('exists operator: always passes when field is present', () => {
    const inv = invariantSchema.parse({ id: 'inv-ex', name: 'completed exists', path: 'completed', operator: 'exists', severity: 'medium' });
    expect(evaluate([inv], { orderCount: 0, stock: 10, totalCharged: 0, completed: false })[0]?.status).toBe('PASS');
    expect(evaluate([inv])[0]?.status).toBe('UNKNOWN');
  });

  it('type mismatch returns ERROR for numeric operators', () => {
    const inv = invariantSchema.parse({ id: 'inv-err', name: 'boolean as number', path: 'completed', operator: 'gte', expected: 1, severity: 'medium' });
    expect(evaluate([inv], { orderCount: 1, stock: 9, totalCharged: 2400, completed: true })[0]?.status).toBe('ERROR');
  });

  it('requires expected for non-exists operators', () => {
    expect(invariantSchema.safeParse({ id: 'inv-bad', name: 'No expected', path: 'orderCount', operator: 'eq', severity: 'high' }).success).toBe(false);
  });

  it('signature returns null when no invariants fail', () => {
    const results = evaluate(defaultInvariants, { orderCount: 1, stock: 9, totalCharged: 2400, completed: true });
    expect(signature(results)).toBeNull();
  });

  it('property: signature is stable and deterministic', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 5 }),
      fc.integer({ min: -2, max: 15 }),
      (orderCount, stock) => {
        const snap = { orderCount, stock, totalCharged: orderCount * 2400, completed: orderCount > 0 };
        expect(signature(evaluate(defaultInvariants, snap))).toBe(signature(evaluate(defaultInvariants, snap)));
      },
    ), { seed: 2026, numRuns: 200 });
  });

  it('property: invariant schema validates all operator/path combinations', () => {
    const operators = ['eq', 'ne', 'lte', 'gte', 'lt', 'gt'] as const;
    const paths = ['orderCount', 'stock', 'totalCharged'] as const;
    fc.assert(fc.property(
      fc.constantFrom(...operators),
      fc.constantFrom(...paths),
      fc.integer({ min: 0, max: 100 }),
      (operator, path, expected) => {
        expect(invariantSchema.safeParse({ id: 'prop-inv', name: 'Property test', path, operator, expected, severity: 'medium' }).success).toBe(true);
      },
    ), { seed: 2026, numRuns: 100 });
  });
});
