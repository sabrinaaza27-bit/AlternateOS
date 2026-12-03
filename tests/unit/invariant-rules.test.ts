/**
 * Tests for DOM, network, and cross-field invariant rule types.
 *
 * Validates: Requirements — invariant-engine spec (DOM, network, cross-field rule types)
 */

import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  domInvariantSchema,
  networkInvariantSchema,
  crossFieldInvariantSchema,
} from '../../packages/shared-types/src/index.ts';
import {
  evaluateDom,
  evaluateNetwork,
  evaluateCrossField,
  type DomObservation,
} from '../../packages/invariant-engine/src/index.ts';
import type { NetworkEvent, Snapshot } from '../../packages/shared-types/src/index.ts';

// ============================================================
// 1. Schema validation — DOM invariants
// ============================================================
describe('DOM invariant schema', () => {
  it('accepts a valid dom invariant', () => {
    expect(domInvariantSchema.safeParse({
      id: 'dom-btn',
      name: 'Checkout button visible',
      ruleType: 'dom',
      selector: '[data-testid="checkout"]',
      domOperator: 'visible',
    }).success).toBe(true);
  });

  it('text-contains without expected is still valid (optional)', () => {
    expect(domInvariantSchema.safeParse({
      id: 'dom-txt',
      name: 'Some text',
      ruleType: 'dom',
      selector: 'h1',
      domOperator: 'text-contains',
    }).success).toBe(true);
  });

  it('text-equals without expected is valid (optional)', () => {
    expect(domInvariantSchema.safeParse({
      id: 'dom-eq',
      name: 'Exact text',
      ruleType: 'dom',
      selector: 'h1',
      domOperator: 'text-equals',
    }).success).toBe(true);
  });

  it('rejects an unknown domOperator', () => {
    expect(domInvariantSchema.safeParse({
      id: 'dom-bad',
      name: 'Bad op',
      ruleType: 'dom',
      selector: 'h1',
      domOperator: 'hover',
    }).success).toBe(false);
  });

  it('rejects a selector exceeding 200 chars', () => {
    expect(domInvariantSchema.safeParse({
      id: 'dom-long',
      name: 'Long selector',
      ruleType: 'dom',
      selector: 'a'.repeat(201),
      domOperator: 'present',
    }).success).toBe(false);
  });

  it('rejects extra unknown fields (strict)', () => {
    expect(domInvariantSchema.safeParse({
      id: 'dom-extra',
      name: 'Extra fields',
      ruleType: 'dom',
      selector: 'div',
      domOperator: 'present',
      extraField: 'oops',
    }).success).toBe(false);
  });
});

// ============================================================
// 2. Schema validation — Network invariants
// ============================================================
describe('Network invariant schema', () => {
  it('accepts a valid network invariant', () => {
    expect(networkInvariantSchema.safeParse({
      id: 'net-ok',
      name: 'No errors on checkout',
      ruleType: 'network',
      pathPattern: '/api/checkout',
      networkOperator: 'no-errors',
    }).success).toBe(true);
  });

  it('accepts count operator with numeric expected', () => {
    expect(networkInvariantSchema.safeParse({
      id: 'net-cnt',
      name: 'Exactly one checkout request',
      ruleType: 'network',
      pathPattern: '/api/checkout',
      networkOperator: 'request-count-eq',
      expected: 1,
    }).success).toBe(true);
  });

  it('rejects an unknown networkOperator', () => {
    expect(networkInvariantSchema.safeParse({
      id: 'net-bad',
      name: 'Bad op',
      ruleType: 'network',
      pathPattern: '/api',
      networkOperator: 'response-time-lte',
    }).success).toBe(false);
  });

  it('rejects a pathPattern exceeding 100 chars', () => {
    expect(networkInvariantSchema.safeParse({
      id: 'net-long',
      name: 'Long path',
      ruleType: 'network',
      pathPattern: '/a'.repeat(51),
      networkOperator: 'no-errors',
    }).success).toBe(false);
  });

  it('rejects extra unknown fields (strict)', () => {
    expect(networkInvariantSchema.safeParse({
      id: 'net-extra',
      name: 'Extra',
      ruleType: 'network',
      pathPattern: '/api',
      networkOperator: 'no-errors',
      extra: true,
    }).success).toBe(false);
  });
});

// ============================================================
// 3. Schema validation — Cross-field invariants
// ============================================================
describe('Cross-field invariant schema', () => {
  it('accepts a valid cross-field invariant', () => {
    expect(crossFieldInvariantSchema.safeParse({
      id: 'cf-charge',
      name: 'Charge equals order count',
      ruleType: 'cross-field',
      leftPath: 'totalCharged',
      rightPath: 'orderCount',
      crossOperator: 'gte',
    }).success).toBe(true);
  });

  it('allows same leftPath and rightPath', () => {
    expect(crossFieldInvariantSchema.safeParse({
      id: 'cf-same',
      name: 'Same field comparison',
      ruleType: 'cross-field',
      leftPath: 'stock',
      rightPath: 'stock',
      crossOperator: 'eq',
    }).success).toBe(true);
  });

  it('accepts optional multiplier', () => {
    expect(crossFieldInvariantSchema.safeParse({
      id: 'cf-mult',
      name: 'Charge at least price * orders',
      ruleType: 'cross-field',
      leftPath: 'totalCharged',
      rightPath: 'orderCount',
      crossOperator: 'gte',
      multiplier: 2400,
    }).success).toBe(true);
  });

  it('rejects an unknown crossOperator', () => {
    expect(crossFieldInvariantSchema.safeParse({
      id: 'cf-bad',
      name: 'Bad op',
      ruleType: 'cross-field',
      leftPath: 'totalCharged',
      rightPath: 'orderCount',
      crossOperator: 'mod',
    }).success).toBe(false);
  });

  it('rejects an unknown snapshotPath', () => {
    expect(crossFieldInvariantSchema.safeParse({
      id: 'cf-path',
      name: 'Bad path',
      ruleType: 'cross-field',
      leftPath: 'revenue',
      rightPath: 'orderCount',
      crossOperator: 'gte',
    }).success).toBe(false);
  });

  it('rejects extra unknown fields (strict)', () => {
    expect(crossFieldInvariantSchema.safeParse({
      id: 'cf-extra',
      name: 'Extra',
      ruleType: 'cross-field',
      leftPath: 'stock',
      rightPath: 'orderCount',
      crossOperator: 'ne',
      extra: 1,
    }).success).toBe(false);
  });
});

// ============================================================
// 4. DOM evaluation
// ============================================================
describe('evaluateDom', () => {
  const makeRule = (overrides: Partial<Parameters<typeof domInvariantSchema.parse>[0]> = {}) =>
    domInvariantSchema.parse({
      id: 'dom-r',
      name: 'Test rule',
      ruleType: 'dom',
      selector: 'button',
      domOperator: 'present',
      ...overrides,
    });

  it('returns PASS for present when observation exists and present is true', () => {
    const obs: DomObservation[] = [{ selector: 'button', present: true }];
    expect(evaluateDom([makeRule()], obs)[0]?.status).toBe('PASS');
  });

  it('returns FAIL for present when present is false', () => {
    const obs: DomObservation[] = [{ selector: 'button', present: false }];
    expect(evaluateDom([makeRule()], obs)[0]?.status).toBe('FAIL');
  });

  it('returns UNKNOWN when no matching observation exists', () => {
    expect(evaluateDom([makeRule()], [])[0]?.status).toBe('UNKNOWN');
    expect(evaluateDom([makeRule()], [{ selector: 'div', present: true }])[0]?.status).toBe('UNKNOWN');
  });

  it('returns PASS for absent when present is false', () => {
    const rule = makeRule({ domOperator: 'absent' });
    const obs: DomObservation[] = [{ selector: 'button', present: false }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('PASS');
  });

  it('returns FAIL for absent when selector is present', () => {
    const rule = makeRule({ domOperator: 'absent' });
    const obs: DomObservation[] = [{ selector: 'button', present: true }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('FAIL');
  });

  it('returns PASS for visible when visible is true', () => {
    const rule = makeRule({ domOperator: 'visible' });
    const obs: DomObservation[] = [{ selector: 'button', present: true, visible: true }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('PASS');
  });

  it('returns FAIL for visible when visible is false', () => {
    const rule = makeRule({ domOperator: 'visible' });
    const obs: DomObservation[] = [{ selector: 'button', present: true, visible: false }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('FAIL');
  });

  it('returns PASS for text-contains when text includes expected', () => {
    const rule = makeRule({ domOperator: 'text-contains', expected: 'Add to cart' });
    const obs: DomObservation[] = [{ selector: 'button', present: true, text: 'Add to cart now' }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('PASS');
  });

  it('returns FAIL for text-contains when text does not include expected', () => {
    const rule = makeRule({ domOperator: 'text-contains', expected: 'Checkout' });
    const obs: DomObservation[] = [{ selector: 'button', present: true, text: 'Add to cart' }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('FAIL');
  });

  it('returns PASS for text-equals when text matches exactly', () => {
    const rule = makeRule({ domOperator: 'text-equals', expected: 'Checkout' });
    const obs: DomObservation[] = [{ selector: 'button', present: true, text: 'Checkout' }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('PASS');
  });

  it('returns FAIL for text-equals when text does not match', () => {
    const rule = makeRule({ domOperator: 'text-equals', expected: 'Checkout' });
    const obs: DomObservation[] = [{ selector: 'button', present: true, text: 'Checkout now' }];
    expect(evaluateDom([rule], obs)[0]?.status).toBe('FAIL');
  });

  it('handles multiple rules across different selectors', () => {
    const r1 = makeRule({ id: 'dom-1', selector: 'button', domOperator: 'present' });
    const r2 = makeRule({ id: 'dom-2', selector: 'h1', domOperator: 'absent' });
    const obs: DomObservation[] = [
      { selector: 'button', present: true },
      { selector: 'h1', present: false },
    ];
    const results = evaluateDom([r1, r2], obs);
    expect(results[0]?.status).toBe('PASS');
    expect(results[1]?.status).toBe('PASS');
  });
});

// ============================================================
// 5. Network evaluation
// ============================================================
describe('evaluateNetwork', () => {
  const makeRule = (overrides: Partial<Parameters<typeof networkInvariantSchema.parse>[0]> = {}) =>
    networkInvariantSchema.parse({
      id: 'net-r',
      name: 'Test rule',
      ruleType: 'network',
      pathPattern: '/api/checkout',
      networkOperator: 'no-errors',
      ...overrides,
    });

  const event = (path: string, status: number | null): NetworkEvent => ({
    method: 'POST',
    path,
    status,
    durationMs: 100,
  });

  it('no-errors returns PASS when all matching statuses are non-null', () => {
    const events = [event('/api/checkout', 200), event('/api/checkout', 201)];
    expect(evaluateNetwork([makeRule()], events)[0]?.status).toBe('PASS');
  });

  it('no-errors returns FAIL when a matching event has null status', () => {
    const events = [event('/api/checkout', 200), event('/api/checkout', null)];
    expect(evaluateNetwork([makeRule()], events)[0]?.status).toBe('FAIL');
  });

  it('no-errors ignores non-matching paths', () => {
    const events = [event('/api/products', null)];
    expect(evaluateNetwork([makeRule()], events)[0]?.status).toBe('PASS');
  });

  it('request-count-eq returns PASS when count matches expected', () => {
    const rule = makeRule({ networkOperator: 'request-count-eq', expected: 2 });
    const events = [event('/api/checkout', 200), event('/api/checkout', 200)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('PASS');
  });

  it('request-count-eq returns FAIL when count does not match', () => {
    const rule = makeRule({ networkOperator: 'request-count-eq', expected: 1 });
    const events = [event('/api/checkout', 200), event('/api/checkout', 200)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('FAIL');
  });

  it('request-count-gte returns PASS when count meets threshold', () => {
    const rule = makeRule({ networkOperator: 'request-count-gte', expected: 1 });
    const events = [event('/api/checkout', 200)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('PASS');
  });

  it('request-count-lte returns PASS when count is at or below limit', () => {
    const rule = makeRule({ networkOperator: 'request-count-lte', expected: 3 });
    const events = [event('/api/checkout', 200)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('PASS');
  });

  it('request-count-lte returns FAIL when count exceeds limit', () => {
    const rule = makeRule({ networkOperator: 'request-count-lte', expected: 1 });
    const events = [event('/api/checkout', 200), event('/api/checkout', 200)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('FAIL');
  });

  it('request-count-eq returns ERROR when expected is undefined', () => {
    // Build via cast: schema does not allow missing expected for count operators,
    // but the engine must guard anyway.
    const rule = { id: 'net-r', name: 'No expected', severity: 'high' as const, ruleType: 'network' as const, pathPattern: '/api', networkOperator: 'request-count-eq' as const };
    expect(evaluateNetwork([rule], [])[0]?.status).toBe('ERROR');
  });

  it('any-status-eq returns PASS when a matching event has the expected status', () => {
    const rule = makeRule({ networkOperator: 'any-status-eq', expected: 503 });
    const events = [event('/api/checkout', 200), event('/api/checkout', 503)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('PASS');
  });

  it('any-status-eq returns FAIL when no matching event has the expected status', () => {
    const rule = makeRule({ networkOperator: 'any-status-eq', expected: 503 });
    const events = [event('/api/checkout', 200)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('FAIL');
  });

  it('empty pathPattern matches all events', () => {
    const rule = makeRule({ pathPattern: '' });
    const events = [event('/api/checkout', null), event('/api/products', null)];
    expect(evaluateNetwork([rule], events)[0]?.status).toBe('FAIL');
  });
});

// ============================================================
// 6. Cross-field evaluation
// ============================================================
describe('evaluateCrossField', () => {
  const makeRule = (overrides: Partial<Parameters<typeof crossFieldInvariantSchema.parse>[0]> = {}) =>
    crossFieldInvariantSchema.parse({
      id: 'cf-r',
      name: 'Test rule',
      ruleType: 'cross-field',
      leftPath: 'totalCharged',
      rightPath: 'orderCount',
      crossOperator: 'gte',
      ...overrides,
    });

  const snap = (overrides: Partial<Snapshot> = {}): Snapshot => ({
    orderCount: 1, stock: 9, totalCharged: 2400, completed: true, ...overrides,
  });

  it('returns UNKNOWN when snapshot is undefined', () => {
    expect(evaluateCrossField([makeRule()])[0]?.status).toBe('UNKNOWN');
  });

  it('returns PASS when the relationship holds', () => {
    expect(evaluateCrossField([makeRule()], snap({ totalCharged: 2400, orderCount: 1 }))[0]?.status).toBe('PASS');
  });

  it('returns FAIL when the relationship does not hold', () => {
    // totalCharged (0) >= orderCount (1) is false
    expect(evaluateCrossField([makeRule()], snap({ totalCharged: 0, orderCount: 1 }))[0]?.status).toBe('FAIL');
  });

  it('applies multiplier to right operand', () => {
    // totalCharged (2400) >= orderCount (1) * 2400 → PASS
    const rule = makeRule({ crossOperator: 'gte', multiplier: 2400 });
    expect(evaluateCrossField([rule], snap({ totalCharged: 2400, orderCount: 1 }))[0]?.status).toBe('PASS');
    // totalCharged (2000) >= orderCount (1) * 2400 → FAIL
    expect(evaluateCrossField([rule], snap({ totalCharged: 2000, orderCount: 1 }))[0]?.status).toBe('FAIL');
  });

  it('returns ERROR for boolean fields', () => {
    const rule = makeRule({ leftPath: 'completed', rightPath: 'orderCount' });
    expect(evaluateCrossField([rule], snap())[0]?.status).toBe('ERROR');
  });

  it('returns PASS for eq when both sides are equal', () => {
    const rule = makeRule({ leftPath: 'stock', rightPath: 'stock', crossOperator: 'eq' });
    expect(evaluateCrossField([rule], snap({ stock: 5 }))[0]?.status).toBe('PASS');
  });

  it('returns PASS for ne when sides differ', () => {
    const rule = makeRule({ leftPath: 'totalCharged', rightPath: 'orderCount', crossOperator: 'ne' });
    expect(evaluateCrossField([rule], snap({ totalCharged: 2400, orderCount: 1 }))[0]?.status).toBe('PASS');
  });

  it('returns PASS for lt', () => {
    const rule = makeRule({ leftPath: 'orderCount', rightPath: 'stock', crossOperator: 'lt' });
    expect(evaluateCrossField([rule], snap({ orderCount: 1, stock: 9 }))[0]?.status).toBe('PASS');
  });

  it('returns FAIL for lt when left equals right', () => {
    const rule = makeRule({ leftPath: 'orderCount', rightPath: 'stock', crossOperator: 'lt' });
    expect(evaluateCrossField([rule], snap({ orderCount: 5, stock: 5 }))[0]?.status).toBe('FAIL');
  });
});

// ============================================================
// 7. Property test: cross-field numeric operators
//    Validates: Requirements — cross-field invariant evaluation
// ============================================================
describe('cross-field property: evaluateCrossField returns PASS iff relationship holds', () => {
  it('property: gte relationship reflects numeric comparison', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 10000 }),
      fc.integer({ min: 0, max: 10000 }),
      (totalCharged, orderCount) => {
        const rule = crossFieldInvariantSchema.parse({
          id: 'pbt-gte',
          name: 'PBT gte',
          ruleType: 'cross-field',
          leftPath: 'totalCharged',
          rightPath: 'orderCount',
          crossOperator: 'gte',
        });
        const snapshot: Snapshot = { orderCount, stock: 10, totalCharged, completed: true };
        const result = evaluateCrossField([rule], snapshot)[0];
        expect(result?.status).toBe(totalCharged >= orderCount ? 'PASS' : 'FAIL');
      },
    ), { seed: 2026, numRuns: 500 });
  });

  it('property: multiplier scales right operand correctly', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 100 }),
      fc.integer({ min: 0, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
      (totalCharged, orderCount, multiplier) => {
        const rule = crossFieldInvariantSchema.parse({
          id: 'pbt-mult',
          name: 'PBT multiplier',
          ruleType: 'cross-field',
          leftPath: 'totalCharged',
          rightPath: 'orderCount',
          crossOperator: 'gte',
          multiplier,
        });
        const snapshot: Snapshot = { orderCount, stock: 10, totalCharged, completed: true };
        const result = evaluateCrossField([rule], snapshot)[0];
        expect(result?.status).toBe(totalCharged >= orderCount * multiplier ? 'PASS' : 'FAIL');
      },
    ), { seed: 2026, numRuns: 300 });
  });

  it('property: all six operators produce PASS iff the numeric relationship holds', () => {
    const operators = ['eq', 'ne', 'lt', 'lte', 'gt', 'gte'] as const;
    fc.assert(fc.property(
      fc.constantFrom(...operators),
      fc.integer({ min: 0, max: 1000 }),
      fc.integer({ min: 0, max: 1000 }),
      (op, left, right) => {
        const rule = crossFieldInvariantSchema.parse({
          id: 'pbt-op',
          name: 'PBT op',
          ruleType: 'cross-field',
          leftPath: 'totalCharged',
          rightPath: 'orderCount',
          crossOperator: op,
        });
        const snapshot: Snapshot = { orderCount: right, stock: 10, totalCharged: left, completed: true };
        const result = evaluateCrossField([rule], snapshot)[0];
        const expected = (() => {
          switch (op) {
            case 'eq':  return left === right;
            case 'ne':  return left !== right;
            case 'lt':  return left <  right;
            case 'lte': return left <= right;
            case 'gt':  return left >  right;
            case 'gte': return left >= right;
          }
        })();
        expect(result?.status).toBe(expected ? 'PASS' : 'FAIL');
      },
    ), { seed: 2026, numRuns: 300 });
  });
});
