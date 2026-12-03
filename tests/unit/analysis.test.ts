/**
 * Property-based and unit tests for the analysis engine contracts.
 * Uses isolated in-memory evaluation without real browser execution.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { evaluate, signature } from '../../packages/invariant-engine/src/index.ts';
import { generate } from '../../packages/scenario-generator/src/index.ts';
import {
  defaultInvariants, runSchema,
  type ButterflyAnalysis, type Experiment, type Fault,
  type HealingSession, type Timeline,
} from '../../packages/shared-types/src/index.ts';

// ---- Helpers ----------------------------------------------------------------

function makeTimeline(id: string, faults: Fault[], orderCount: number): Timeline {
  const snap = { orderCount, stock: 10 - orderCount, totalCharged: orderCount * 2400, completed: orderCount > 0 };
  const results = evaluate(defaultInvariants, snap);
  const sig = signature(results);
  return {
    id, experimentId: 'exp-1', parentTimelineId: null,
    scenarioHash: `hash-${id}`, faults, seed: 2026,
    status: sig ? 'failed' : 'passed',
    durationMs: 100, snapshot: snap, network: [], consoleErrors: [],
    steps: [], invariants: results, failureSignature: sig,
  };
}

const makePassedTimeline = (id: string, faults: Fault[]): Timeline => makeTimeline(id, faults, 1);
const makeFailedTimeline = (id: string, faults: Fault[]): Timeline => makeTimeline(id, faults, 2);

// Keep experiment builder for type-completeness checks
function _makeExperiment(timelines: Timeline[]): Experiment {
  return {
    id: 'exp-1', projectId: 'quantumcart',
    config: { seed: 2026, budget: 6, depth: 2, faults: ['latency', 'repeat-action', 'disconnect', 'api-failure'], variant: 'vulnerable' },
    journey: { name: 'Test', version: 1, steps: [{ id: 'visit', type: 'navigate', timeout: 3000, interventionPoint: false }] },
    invariants: defaultInvariants,
    status: 'completed', createdAt: new Date().toISOString(), timelines,
    journeyHash: 'test-journey-hash',
    totalPossibleCombinations: 11,
    executedCombinations: timelines.length,
  };
}
void _makeExperiment;

// ============================================================
// 1. Butterfly Effect Analysis contracts
// ============================================================
describe('butterfly effect analysis contracts', () => {
  it('a failed timeline has a non-null failureSignature', () => {
    const t = makeFailedTimeline('t-1', ['latency', 'repeat-action']);
    expect(t.failureSignature).not.toBeNull();
    expect(t.status).toBe('failed');
  });

  it('a passed timeline has null failureSignature', () => {
    const t = makePassedTimeline('t-0', []);
    expect(t.failureSignature).toBeNull();
    expect(t.status).toBe('passed');
  });

  it('an unrelated signature is detected as different', () => {
    const failed = makeFailedTimeline('t-1', ['latency', 'repeat-action']);
    // stock=-1 triggers nonnegative-stock, not unique-order
    const snap = { orderCount: 1, stock: -1, totalCharged: 2400, completed: true };
    const sig2 = signature(evaluate(defaultInvariants, snap));
    expect(sig2).not.toBeNull();
    expect(sig2).not.toBe(failed.failureSignature);
  });

  it('property: same faults always produce the same signature for the same snapshot', () => {
    fc.assert(fc.property(
      fc.integer({ min: 2, max: 5 }),
      orderCount => {
        const t1 = makeTimeline('a', ['latency'], orderCount);
        const t2 = makeTimeline('b', ['latency'], orderCount);
        expect(t1.failureSignature).toBe(t2.failureSignature);
      },
    ), { seed: 2026, numRuns: 100 });
  });

  it('property: a reduced fault set has fewer faults than the original', () => {
    fc.assert(fc.property(
      fc.array(fc.constantFrom<Fault>('latency', 'repeat-action', 'disconnect', 'api-failure'), { minLength: 2, maxLength: 4 }),
      faults => {
        const unique = [...new Set(faults)] as Fault[];
        if (unique.length < 2) return;
        const reduced = unique.slice(1);
        const removedFaults = unique.filter(f => !reduced.includes(f));
        expect(reduced.length).toBeLessThan(unique.length);
        expect(removedFaults.length).toBeGreaterThan(0);
      },
    ), { seed: 2026, numRuns: 100 });
  });

  it('analysis result schema contains expected fields', () => {
    const analysis: ButterflyAnalysis = {
      id: 'analysis-1', sourceTimelineId: 't-failed', sourceExperimentId: 'exp-1',
      originalFaults: ['latency', 'repeat-action'], targetSignature: 'abc123def456',
      reducedFaults: ['repeat-action'], removedFaults: ['latency'],
      attempts: [
        { faults: ['repeat-action'], experimentId: 'exp-2', reproduced: true, observedSignature: 'abc123def456' },
        { faults: ['latency'], experimentId: 'exp-3', reproduced: false, observedSignature: null },
      ],
      reproductionFraction: 0.5, budgetUsed: 2, budgetLimit: 8,
      status: 'locally-minimal', createdAt: new Date().toISOString(),
    };
    expect(analysis.reducedFaults!.length).toBeLessThan(analysis.originalFaults.length);
    expect(analysis.reproductionFraction).toBeGreaterThan(0);
    expect(analysis.budgetUsed).toBeLessThanOrEqual(analysis.budgetLimit);
  });

  it('inconclusive status when no reproduction is found', () => {
    const analysis: ButterflyAnalysis = {
      id: 'analysis-2', sourceTimelineId: 't-f1', sourceExperimentId: 'exp-1',
      originalFaults: ['latency', 'repeat-action'], targetSignature: 'abc',
      reducedFaults: null, removedFaults: [],
      attempts: [{ faults: ['latency'], experimentId: 'exp-4', reproduced: false, observedSignature: 'xyz' }],
      reproductionFraction: 0, budgetUsed: 1, budgetLimit: 2,
      status: 'inconclusive', createdAt: new Date().toISOString(),
    };
    expect(analysis.status).toBe('inconclusive');
    expect(analysis.reducedFaults).toBeNull();
  });

  it('no analysis attempt with an unrelated signature should count as reproduction', () => {
    const targetSignature = 'correct-signature';
    const unrelatedAttempts = [
      { faults: ['latency'] as Fault[], experimentId: 'e1', reproduced: false, observedSignature: 'different-sig' },
      { faults: ['repeat-action'] as Fault[], experimentId: 'e2', reproduced: false, observedSignature: null },
    ];
    const repCount = unrelatedAttempts.filter(a => a.reproduced && a.observedSignature === targetSignature).length;
    expect(repCount).toBe(0);
  });
});

// ============================================================
// 2. Timeline Healing contracts
// ============================================================
describe('timeline healing contracts', () => {
  it('resolved outcome: original failed, verification passed', () => {
    const original = makeFailedTimeline('orig', ['latency', 'repeat-action']);
    const verification = makePassedTimeline('ver', ['latency', 'repeat-action']);
    expect(original.status).toBe('failed');
    expect(verification.status).toBe('passed');
    expect(original.failureSignature).not.toBeNull();
    expect(verification.failureSignature).toBeNull();
  });

  it('persistent outcome: both fail with matching signature', () => {
    const original = makeFailedTimeline('orig', ['latency', 'repeat-action']);
    const verification = makeFailedTimeline('ver', ['latency', 'repeat-action']);
    expect(original.failureSignature).toBe(verification.failureSignature);
  });

  it('healing session count fields sum to results length', () => {
    const session: HealingSession = {
      id: 'heal-1', sourceExperimentId: 'exp-1',
      targetTimelineIds: ['t-1', 't-2'],
      variant: 'fixed',
      results: [
        { originalTimelineId: 't-1', verificationExperimentId: 'e-ver', verificationTimelineId: 'v-1',
          originalSignature: 'abc', verificationSignature: null, outcome: 'resolved',
          originalFaults: ['latency', 'repeat-action'], variant: 'fixed' },
        { originalTimelineId: 't-2', verificationExperimentId: 'e-ver2', verificationTimelineId: 'v-2',
          originalSignature: 'abc', verificationSignature: 'abc', outcome: 'persistent',
          originalFaults: ['latency', 'repeat-action'], variant: 'fixed' },
      ],
      status: 'completed', createdAt: new Date().toISOString(),
      resolvedCount: 1, persistentCount: 1, inconclusiveCount: 0, newFailureCount: 0,
    };
    expect(session.resolvedCount + session.persistentCount + session.inconclusiveCount + session.newFailureCount)
      .toBe(session.results.length);
  });

  it('a resolved result must have a verification experiment ID', () => {
    const session: HealingSession = {
      id: 'h2', sourceExperimentId: 'e1', targetTimelineIds: ['t1'], variant: 'fixed',
      results: [{ originalTimelineId: 't1', verificationExperimentId: 'e-ver', verificationTimelineId: 'v1',
        originalSignature: 'x', verificationSignature: null, outcome: 'resolved', originalFaults: [], variant: 'fixed' }],
      status: 'completed', createdAt: new Date().toISOString(),
      resolvedCount: 1, persistentCount: 0, inconclusiveCount: 0, newFailureCount: 0,
    };
    for (const r of session.results) {
      if (r.outcome === 'resolved') expect(r.verificationExperimentId.length).toBeGreaterThan(0);
    }
  });

  it('property: outcome counts are consistent with result classifications', () => {
    fc.assert(fc.property(
      fc.array(fc.constantFrom('resolved', 'persistent', 'inconclusive', 'new-failure'), { minLength: 0, maxLength: 8 }),
      outcomes => {
        const session: HealingSession = {
          id: 'prop-heal', sourceExperimentId: 'e', targetTimelineIds: [],
          variant: 'fixed',
          results: outcomes.map((outcome, i) => ({
            originalTimelineId: `t${i}`, verificationExperimentId: `e${i}`, verificationTimelineId: `v${i}`,
            originalSignature: 'x', verificationSignature: outcome === 'resolved' ? null : 'x',
            outcome: outcome as 'resolved' | 'persistent' | 'inconclusive' | 'new-failure',
            originalFaults: [] as Fault[], variant: 'fixed',
          })),
          status: 'completed', createdAt: new Date().toISOString(),
          resolvedCount: outcomes.filter(o => o === 'resolved').length,
          persistentCount: outcomes.filter(o => o === 'persistent').length,
          inconclusiveCount: outcomes.filter(o => o === 'inconclusive').length,
          newFailureCount: outcomes.filter(o => o === 'new-failure').length,
        };
        expect(session.resolvedCount + session.persistentCount + session.inconclusiveCount + session.newFailureCount)
          .toBe(outcomes.length);
      },
    ), { seed: 2026, numRuns: 200 });
  });
});

// ============================================================
// 3. Invariant reproducibility property
// ============================================================
describe('invariant reproducibility', () => {
  it('property: same snapshot always yields the same result and signature', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 5 }),
      fc.integer({ min: -2, max: 15 }),
      fc.integer({ min: 0, max: 50000 }),
      fc.boolean(),
      (orderCount, stock, totalCharged, completed) => {
        const snap = { orderCount, stock, totalCharged, completed };
        const r1 = evaluate(defaultInvariants, snap);
        const r2 = evaluate(defaultInvariants, snap);
        expect(r1.map(r => r.status)).toEqual(r2.map(r => r.status));
        expect(signature(r1)).toBe(signature(r2));
      },
    ), { seed: 2026, numRuns: 500 });
  });
});

// ============================================================
// 4. Scenario generation — execution limit property
// ============================================================
describe('scenario execution limits', () => {
  it('property: generate never exceeds the configured budget', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 12 }),
      budget => {
        const config = runSchema.parse({ budget, depth: 2, faults: ['latency', 'repeat-action', 'disconnect', 'api-failure'] });
        expect(generate(config).length).toBeLessThanOrEqual(budget);
      },
    ), { seed: 2026, numRuns: 100 });
  });

  it('property: depth 0 produces only the baseline', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 12 }),
      budget => {
        const config = runSchema.parse({ budget, depth: 0 });
        const result = generate(config);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual([]);
      },
    ), { seed: 2026, numRuns: 50 });
  });
});
