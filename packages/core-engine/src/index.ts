import { randomUUID, createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { canonical, generate, scenarioHash, countCombinations } from '../../scenario-generator/src/index.ts';
import { defaultInvariants, type Experiment, type Fault, type Invariant, type RunConfig, type Timeline } from '../../shared-types/src/index.ts';
import { Store } from '../../database/src/index.ts';
import { BrowserRunner } from '../../browser-runner/src/index.ts';

export class Engine extends EventEmitter {
  private controller?: AbortController;
  private activeId?: string;
  constructor(readonly store: Store, readonly runner: BrowserRunner) { super(); }
  create(config: RunConfig, replay?: { source: Timeline; experiment: Experiment }, invariants?: Invariant[]): Experiment {
    if (this.activeId) throw new Error('An experiment is already running. Shared fixtures require sequential execution.');
    const id = randomUUID();
    const faults: Fault[][] = replay ? [replay.source.faults] : generate(config);
    const journey = replay?.experiment.journey ?? this.store.journey();

    // If interventionStepIds is provided, dynamically override which steps are intervention points.
    const effectiveJourney = config.interventionStepIds
      ? {
          ...journey,
          steps: journey.steps.map(s => ({
            ...s,
            interventionPoint: config.interventionStepIds!.includes(s.id),
          })),
        }
      : journey;

    const journeyHash = createHash('sha256').update(canonical(effectiveJourney)).digest('hex');
    const totalPossibleCombinations = replay ? 1 : countCombinations(config);

    const experiment: Experiment = {
      id, projectId: 'quantumcart', config, journey: effectiveJourney,
      invariants: replay?.experiment.invariants ?? invariants ?? defaultInvariants,
      status: 'queued', createdAt: new Date().toISOString(), timelines: [], sourceTimelineId: replay?.source.id,
      journeyHash,
      totalPossibleCombinations,
      executedCombinations: faults.length,
    };
    experiment.timelines = faults.map((combination, index) => ({
      id: `${id}-t${index.toString().padStart(2, '0')}`, experimentId: id,
      parentTimelineId: index === 0 ? null : `${id}-t00`, scenarioHash: scenarioHash(combination, config.seed),
      faults: combination, seed: config.seed, status: 'queued', durationMs: 0,
      network: [], consoleErrors: [], steps: [], invariants: [], failureSignature: null,
    }));
    if (faults.some(f => f.length) && !effectiveJourney.steps.some(s => s.interventionPoint && s.type === 'click'))
      throw new Error('Fault exploration requires a click action marked as an intervention point.');
    this.store.save(experiment);
    this.activeId = id;
    this.controller = new AbortController();
    const signal = this.controller.signal;
    void this.run(experiment, signal);
    return experiment;
  }
  private emitUpdate(experiment: Experiment, type: string): void {
    this.store.save(experiment);
    this.emit('update', { type, experimentId: experiment.id, timestamp: new Date().toISOString() });
  }
  private async run(experiment: Experiment, signal: AbortSignal): Promise<void> {
    const timer = setTimeout(() => this.controller?.abort(), 90000);
    try {
      experiment.status = 'running'; this.emitUpdate(experiment, 'experiment.started');
      await this.runner.start();
      for (const timeline of experiment.timelines) {
        if (signal.aborted) break;
        timeline.status = 'running'; this.emitUpdate(experiment, 'timeline.running');
        await this.runner.execute(experiment, timeline, signal);
        this.emitUpdate(experiment, `timeline.${timeline.status}`);
      }
      experiment.status = signal.aborted ? 'cancelled' : 'completed';
    } catch {
      experiment.status = signal.aborted ? 'cancelled' : 'error';
      for (const timeline of experiment.timelines) if (timeline.status === 'running') {
        timeline.status = 'inconclusive'; timeline.error = 'Runner unavailable. Run pnpm browser:install and inspect server stderr.';
      }
    } finally {
      clearTimeout(timer);
      for (const timeline of experiment.timelines) if (timeline.status === 'queued') timeline.status = 'cancelled';
      experiment.finishedAt = new Date().toISOString();
      this.activeId = undefined; this.controller = undefined;
      this.emitUpdate(experiment, `experiment.${experiment.status}`);
    }
  }
  cancel(id: string): boolean { if (this.activeId !== id) return false; this.controller?.abort(); return true; }
  activeTimelineIds(): string[] { return this.activeId ? this.store.get(this.activeId)?.timelines.filter(t => ['running', 'queued'].includes(t.status)).map(t => t.id) ?? [] : []; }
  async close(): Promise<void> {
    this.controller?.abort();
    if (this.activeId) await new Promise<void>(resolve => {
      const listener = () => { if (!this.activeId) { this.off('update', listener); resolve(); } };
      this.on('update', listener);
    });
    await this.runner.close();
  }
}
