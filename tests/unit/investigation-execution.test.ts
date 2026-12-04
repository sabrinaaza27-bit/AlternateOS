import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../../packages/database/src/index.ts';
import { BrowserRunner } from '../../packages/browser-runner/src/index.ts';
import { Engine } from '../../packages/core-engine/src/index.ts';
import { ButterflyAnalyzer, TimelineHealer, classifyOutcome } from '../../packages/analysis-engine/src/index.ts';
import { compareTimelines } from '../../packages/analysis-engine/src/comparison.ts';
import { evaluate, signature } from '../../packages/invariant-engine/src/index.ts';
import { runSchema, type Fault, type Timeline } from '../../packages/shared-types/src/index.ts';

const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => { for (const close of cleanups.splice(0)) await close(); vi.restoreAllMocks(); });
async function fixture(required: Fault[] = ['latency', 'repeat-action']) {
  const directory = await mkdtemp(join(tmpdir(), 'alternateos-analysis-model-'));
  const store = (await Store.open(join(directory, 'model.sqlite')));
  const runner = new BrowserRunner({ target: 'http://127.0.0.1:29999', artifactRoot: join(directory, 'artifacts'), fixtureToken: 'synthetic-test' });
  vi.spyOn(runner, 'start').mockResolvedValue(); vi.spyOn(runner, 'close').mockResolvedValue();
  const execute = vi.spyOn(runner, 'execute').mockImplementation(async (experiment, timeline) => {
    const failed = experiment.config.variant === 'vulnerable' && required.every(f => timeline.faults.includes(f));
    timeline.snapshot = { orderCount: failed ? 2 : 1, totalCharged: failed ? 4800 : 2400, stock: 8, completed: true };
    timeline.invariants = evaluate(experiment.invariants, timeline.snapshot);
    timeline.failureSignature = signature(timeline.invariants); timeline.status = timeline.failureSignature ? 'failed' : 'passed';
  });
  const engine = new Engine(store, runner);
  cleanups.push(async () => { await engine.close(); (await store.close()); await rm(directory, { recursive: true, force: true }); });
  const source = (await engine.create(runSchema.parse({ faults: required, budget: 6 })));
  await new Promise<void>((resolve,reject)=>{const update=()=>{void store.get(source.id).then(record=>{if(record&&!['queued','running'].includes(record.status)){engine.off('update',update);resolve();}}).catch(reject);};engine.on('update',update);update();});
  const experiment = (await store.get(source.id))!;
  const timeline = experiment.timelines.find(t => t.status === 'failed')!;
  return { engine, store, execute, experiment, timeline };
}
describe('real orchestrator with deterministic unit-model runner', () => {
  it('executes requested fault subsets and immutable source journey, never a budget-one baseline', async () => {
    const f = await fixture();
    (await f.store.saveJourney({ ...(await f.store.journey()), name: 'Edited after source run' }));
    const analysis = await new ButterflyAnalyzer(f.engine).analyze(f.timeline, f.experiment);
    expect(analysis.status).toBe('locally-minimal'); expect(analysis.reducedFaults).toEqual(['latency', 'repeat-action']);
    expect(analysis.reproductionFraction).toBe(1); expect(analysis.reproductionAttempts).toBe(2);
    for (const attempt of analysis.attempts) {
      const child = (await f.store.get(attempt.experimentId))!;
      expect(child.timelines[0]?.faults).toEqual(attempt.faults);
      expect(child.journey).toEqual(f.experiment.journey); expect(child.invariants).toEqual(f.experiment.invariants);
    }
  });
  it('reduces a larger failing set through partitions', async () => {
    const f = await fixture();
    f.timeline.faults = ['latency', 'repeat-action', 'disconnect', 'api-failure'];
    const result = await new ButterflyAnalyzer(f.engine).analyze(f.timeline, f.experiment, { budgetLimit: 20, reproductionRuns: 1 });
    expect(result.reducedFaults).toEqual(['latency', 'repeat-action']);
    expect(result.attempts.some(a => a.strategy === 'partition' && a.reproduced)).toBe(true);
  });
  it('uses complements when the trigger spans partitions', async () => {
    const f = await fixture(['latency', 'api-failure']);
    f.timeline.faults = ['latency', 'repeat-action', 'disconnect', 'api-failure'];
    const result = await new ButterflyAnalyzer(f.engine).analyze(f.timeline, f.experiment, { budgetLimit: 20, reproductionRuns: 1 });
    expect(result.status).toBe('locally-minimal'); expect(result.reducedFaults).toEqual(['latency', 'api-failure']);
    expect(result.attempts.some(a => a.strategy === 'complement' && a.reproduced)).toBe(true);
  });
  it('cannot certify local minimality when the budget only confirms reproduction', async () => {
    const f = await fixture();
    const result = await new ButterflyAnalyzer(f.engine).analyze(f.timeline, f.experiment, { budgetLimit: 2 });
    expect(result.status).toBe('inconclusive'); expect(result.reducedFaults).toBeNull(); expect(result.budgetUsed).toBe(2);
  });
  it('rejects unrelated failures as reproduction or evidence of passing removals', async () => {
    const f = await fixture();
    f.execute.mockImplementation(async (experiment, timeline) => {
      timeline.status = 'failed'; timeline.failureSignature = timeline.faults.length === 2 ? f.timeline.failureSignature : 'unrelated';
      timeline.invariants = evaluate(experiment.invariants);
    });
    const result = await new ButterflyAnalyzer(f.engine).analyze(f.timeline, f.experiment);
    expect(result.status).toBe('inconclusive'); expect(result.attempts.filter(a => a.observedSignature === 'unrelated').every(a => !a.reproduced)).toBe(true);
  });
  it('heals the actual original combination and detects persistent failures', async () => {
    const f = await fixture(); const healer = new TimelineHealer(f.engine);
    const fixed = await healer.heal(f.experiment, [f.timeline.id], 'fixed');
    const vulnerable = await healer.heal(f.experiment, [f.timeline.id], 'vulnerable');
    expect(fixed.resolvedCount).toBe(1); expect(vulnerable.persistentCount).toBe(1);
    expect((await f.store.get(fixed.results[0]!.verificationExperimentId))?.timelines[0]?.faults).toEqual(f.timeline.faults);
    expect(classifyOutcome(f.timeline, { ...f.timeline, failureSignature: 'different' })).toBe('new-failure');
    expect(classifyOutcome(f.timeline, { ...f.timeline, status: 'passed', invariants: [] })).toBe('inconclusive');
  });
});
describe('ordered evidence comparison', () => {
  function timeline(): Timeline {
    return { id: 'comparison-fixture', experimentId: 'test', parentTimelineId: null, scenarioHash: '', faults: [], seed: 1, status: 'passed', durationMs: 1, network: [], consoleErrors: [], invariants: [], failureSignature: null,
      steps: ['visit', 'checkout'].map(actionId => ({ actionId, type: 'click', status: 'PASS', durationMs: 1, snapshot: { orderCount: 1, stock: 9, totalCharged: 2400, completed: true } })) };
  }
  it('finds the earliest observed state/network divergence by action ID', () => {
    const a = timeline(), b = timeline(); b.steps[1]!.snapshot!.orderCount = 2;
    b.network.push({ actionId: 'checkout', method: 'POST', path: '/api/checkout', status: 200, durationMs: 100 });
    const result = compareTimelines(a, b); expect(result.earliestObservedDivergence?.actionId).toBe('checkout');
    expect(result.earliestObservedDivergence?.fields).toEqual(['application state', 'network observations']);
  });
  it('does not assert an earliest divergence with missing or reordered evidence', () => {
    const a = timeline(), b = timeline(); b.steps.reverse();
    expect(compareTimelines(a, b).reordered).toBe(true); expect(compareTimelines(a, b).earliestObservedDivergence).toBeNull();
    b.steps = b.steps.slice(0, 1); expect(compareTimelines(a, b).status).toBe('inconclusive');
    b.steps = timeline().steps; delete b.steps[0]!.snapshot; expect(compareTimelines(a, b).status).toBe('inconclusive');
  });
});
