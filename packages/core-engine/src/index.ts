import type { Scenario, Environment } from '../../shared-types/src/product.ts';
import { randomUUID, createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { canonical, generate, scenarioHash, countCombinations } from '../../scenario-generator/src/index.ts';
import { defaultInvariants, type Experiment, type Fault, type Invariant, type RunConfig, type Timeline } from '../../shared-types/src/index.ts';
import { Store } from '../../database/src/index.ts';
import { BrowserRunner } from '../../browser-runner/src/index.ts';

export class Engine extends EventEmitter {
  private controller?: AbortController;
  private activeId?: string;
  private readonly queue: Experiment[] = [];
  private closing = false;
  get busy(): boolean { return Boolean(this.activeId || this.queue.length); }
  constructor(readonly store: Store, readonly runner: BrowserRunner, readonly options: { queueLimit?: number } = {}) { super(); }
  private admission:Promise<void>=Promise.resolve();
  async create(config: RunConfig,replay?:{source:Timeline;experiment:Experiment},invariants?:Invariant[],context?:{ownerId:string;scenario:Scenario;environment:Environment}):Promise<Experiment>{
    const previous=this.admission;let release!:()=>void;this.admission=new Promise<void>(resolve=>{release=resolve;});
    await previous;
    try{return await this.admit(config,replay,invariants,context);}finally{release();}
  }
  private async admit(config: RunConfig, replay?: { source: Timeline; experiment: Experiment }, invariants?: Invariant[], context?: { ownerId: string; scenario: Scenario; environment: Environment }): Promise<Experiment> {
    if (this.closing) throw new Error('Engine is shutting down.');
    if (this.queue.length >= (this.options.queueLimit ?? 1)) throw new Error('Execution queue quota reached.');
    if (this.activeId && !this.options.queueLimit) throw new Error('An experiment is already running. Shared fixtures require sequential execution.');
    const ownerId=replay?.experiment.ownerId??context?.ownerId;
    if(ownerId&&this.options.queueLimit){const jobs=[...this.queue,...(this.activeId?[(await this.store.get(this.activeId))!]:[])].filter(Boolean);if(jobs.filter(e=>e.ownerId===ownerId).length>=3)throw new Error('Account execution queue quota reached (3).');const count=(await this.store.db.prepare('SELECT count(*) AS count FROM experiments e JOIN projects p ON p.id=e.project_id WHERE p.owner_id=? AND e.created_at>=?').get(ownerId,new Date(Date.now()-86400000).toISOString())) as {count:number};if(count.count>=200)throw new Error('Account execution quota reached: 200 per 24 hours.');}
    const id = randomUUID();
    const faults: Fault[][] = replay ? [replay.source.faults] : generate(config);
    const journey = replay?.experiment.journey ?? context?.scenario.journey ?? (await this.store.journey());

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
      id, projectId: replay?.experiment.projectId ?? context?.scenario.projectId ?? 'quantumcart',
      ownerId: replay?.experiment.ownerId ?? context?.ownerId, scenarioId: replay?.experiment.scenarioId ?? context?.scenario.id,
      environment: replay?.experiment.environment ?? context?.environment, browserRules: replay?.experiment.browserRules ?? context?.scenario.rules, config, journey: effectiveJourney,
      invariants: replay?.experiment.invariants ?? invariants ?? (context ? [] : defaultInvariants),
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
    if (faults.some(f => f.includes('repeat-action')) && !effectiveJourney.steps.some(s => s.interventionPoint && s.type === 'click'))
      throw new Error('Fault exploration requires a click action marked as an intervention point.');
    if(faults.some(f=>f.length)&&!effectiveJourney.steps.some(s=>s.interventionPoint))throw new Error('Fault exploration requires an intervention point.');
    (await this.store.save(experiment));
    if (this.activeId) {this.queue.push(experiment);(await this.emitUpdate(experiment,'experiment.queued'));}
    else this.begin(experiment);
    return experiment;
  }
  private begin(experiment: Experiment): void {
    this.activeId = experiment.id; this.controller = new AbortController();
    void this.run(experiment, this.controller.signal);
  }
  private async emitUpdate(experiment: Experiment, type: string): Promise<void> {
    (await this.store.save(experiment));
    this.emit('update', { type, experimentId: experiment.id, timestamp: new Date().toISOString() });
  }
  private async run(experiment: Experiment, signal: AbortSignal): Promise<void> {
    const timer = setTimeout(() => this.controller?.abort(), 90000);
    try {
      experiment.status = 'running'; (await this.emitUpdate(experiment, 'experiment.started'));
      await this.runner.start();
      for (const timeline of experiment.timelines) {
        if (signal.aborted) break;
        timeline.status = 'running'; (await this.emitUpdate(experiment, 'timeline.running'));
        if(signal.aborted){timeline.status='inconclusive';timeline.error='Execution cancelled before the browser action began.';break;}
        await this.runner.execute(experiment, timeline, signal);
        (await this.emitUpdate(experiment, `timeline.${timeline.status}`));
      }
      experiment.status = signal.aborted ? 'cancelled' : 'completed';
    } catch (error) {
      experiment.status = signal.aborted ? 'cancelled' : 'error';
      for (const timeline of experiment.timelines) if (timeline.status === 'running') {
        timeline.status = 'inconclusive'; timeline.error = experiment.environment ? 'Execution could not start. Check target authorization, browser installation, and worker network access.' : 'Runner unavailable. Run pnpm browser:install and inspect server stderr.';
        void error;
      }
    } finally {
      clearTimeout(timer);
      for (const timeline of experiment.timelines) if (timeline.status === 'queued') timeline.status = 'cancelled';
      experiment.finishedAt = new Date().toISOString();
      this.activeId = undefined; this.controller = undefined;
      (await this.emitUpdate(experiment, `experiment.${experiment.status}`));
      const next = this.queue.shift(); if (next && !this.closing) this.begin(next);
    }
  }
  async cancel(id: string): Promise<boolean> { const index=this.queue.findIndex(e=>e.id===id);if(index>=0){const [job]=this.queue.splice(index,1);job!.status='cancelled';job!.finishedAt=new Date().toISOString();for(const t of job!.timelines)t.status='cancelled';(await this.emitUpdate(job!,'experiment.cancelled'));return true;} if (this.activeId !== id) return false; this.controller?.abort(); return true; }
  async activeTimelineIds(): Promise<string[]> { return this.activeId ? (await this.store.get(this.activeId))?.timelines.filter(t => ['running', 'queued'].includes(t.status)).map(t => t.id) ?? [] : []; }
  async close(): Promise<void> {
    this.closing=true;
    for(const job of [...this.queue])(await this.cancel(job.id));
    this.controller?.abort();
    if (this.activeId) await new Promise<void>(resolve => {
      const listener = () => { if (!this.activeId) { this.off('update', listener); resolve(); } };
      this.on('update', listener);
    });
    await this.runner.close();
  }
}
