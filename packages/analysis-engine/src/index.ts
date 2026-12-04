import type { Environment } from '../../shared-types/src/product.ts';
import { randomUUID } from 'node:crypto';
import type { AnalysisAttempt, ButterflyAnalysis, Experiment, Fault, HealingSession, RegressionResult, Timeline, TimelineOutcome } from '../../shared-types/src/index.ts';
import { Engine } from '../../core-engine/src/index.ts';

/** Shared replay path: budget-one exploration would always execute the baseline. */
async function executeConfiguration(engine:Engine,source:Experiment,original:Timeline,faults:Fault[],variant:'vulnerable'|'fixed',signal?:AbortSignal):Promise<Experiment>{
  signal?.throwIfAborted();
  const experiment=await engine.create({...source.config,variant,budget:1,faults},{source:{...original,faults},experiment:source});
  return new Promise((resolve,reject)=>{
    let settled=false;
    const cleanup=()=>{engine.off('update',update);signal?.removeEventListener('abort',abort);};
    const fail=(error:unknown)=>{if(!settled){settled=true;cleanup();reject(error);}};
    const finish=async()=>{
      try{const record=await engine.store.get(experiment.id);if(!record)throw new Error('Execution record is unavailable.');if(!settled&&!['queued','running'].includes(record.status)){settled=true;cleanup();resolve(record);}}
      catch(error){fail(error);}
    };
    const update=(event:{experimentId:string})=>{if(event.experimentId===experiment.id)void finish();};
    const abort=()=>{void engine.cancel(experiment.id).then(finish).catch(fail);};
    engine.on('update',update);signal?.addEventListener('abort',abort,{once:true});
    if(signal?.aborted)abort();else void finish();
  });
}

const same = (a: Fault[], b: Fault[]) => [...a].sort().join('|') === [...b].sort().join('|');

/** Partition/complement ddmin followed by one-removal verification, always on saved source contracts. */
export class ButterflyAnalyzer {
  constructor(private readonly engine: Engine) {}
  async analyze(sourceTimeline: Timeline, sourceExperiment: Experiment, options: { budgetLimit?: number; reproductionRuns?: number; signal?: AbortSignal } = {}): Promise<ButterflyAnalysis> {
    const budgetLimit = options.budgetLimit ?? 8;
    const runs = options.reproductionRuns ?? 2;
    if (!Number.isInteger(budgetLimit) || budgetLimit < 2 || budgetLimit > 20 || !Number.isInteger(runs) || runs < 1 || runs > 5) throw new Error('Invalid analysis execution limits.');
    if (sourceTimeline.status !== 'failed' || !sourceTimeline.failureSignature) throw new Error('Source timeline must have a failed signature.');
    const analysis: ButterflyAnalysis = { id: randomUUID(), sourceTimelineId: sourceTimeline.id, sourceExperimentId: sourceExperiment.id, originalFaults: [...sourceTimeline.faults], targetSignature: sourceTimeline.failureSignature, reducedFaults: null, removedFaults: [], attempts: [], reproductionFraction: 0, budgetUsed: 0, budgetLimit, status: 'running', createdAt: new Date().toISOString() };
    let current = [...sourceTimeline.faults];
    const cache = new Map<string, 'match' | 'absent' | 'unknown'>();
    const test = async (faults: Fault[], strategy: AnalysisAttempt['strategy']): Promise<'match' | 'absent' | 'unknown'> => {
      const key = [...faults].sort().join('|');
      const cached = cache.get(key); if (cached) return cached;
      if (analysis.budgetUsed + runs > budgetLimit || options.signal?.aborted) return 'unknown';
      const outcomes: ('match' | 'absent' | 'unknown')[] = [];
      for (let i = 0; i < runs; i++) {
        if (options.signal?.aborted) return 'unknown';
        const experiment = await executeConfiguration(this.engine, sourceExperiment, sourceTimeline, faults, sourceExperiment.config.variant, options.signal);
        analysis.budgetUsed++;
        const timeline = experiment.timelines[0];
        const reproduced = experiment.status === 'completed' && timeline?.status === 'failed' && timeline.failureSignature === analysis.targetSignature;
        analysis.attempts.push({ faults: [...faults], experimentId: experiment.id, timelineId: timeline?.id, reproduced, observedSignature: timeline?.failureSignature ?? null, outcome: timeline?.status ?? 'inconclusive', strategy });
        outcomes.push(reproduced ? 'match' : experiment.status === 'completed' && timeline?.status === 'passed' ? 'absent' : 'unknown');
      }
      const outcome = outcomes.every(o => o === 'match') ? 'match' : outcomes.every(o => o === 'absent') ? 'absent' : 'unknown';
      cache.set(key, outcome); return outcome;
    };
    try {
      if (await test(current, 'reproduction') !== 'match') { analysis.status = 'inconclusive'; }
      else {
        let partitions = 2;
        while (current.length >= 2 && !options.signal?.aborted) {
          const chunks: Fault[][] = [];
          for (let i = 0; i < partitions; i++) chunks.push(current.slice(Math.floor(i * current.length / partitions), Math.floor((i + 1) * current.length / partitions)));
          let reduced: Fault[] | undefined;
          for (const chunk of chunks) { if (await test(chunk, 'partition') === 'match') { reduced = chunk; break; } }
          if (!reduced) for (const chunk of chunks) {
            const complement = current.filter(f => !chunk.includes(f));
            if (await test(complement, 'complement') === 'match') { reduced = complement; break; }
          }
          if (reduced) { current = reduced; partitions = Math.max(2, partitions - 1); }
          else if (partitions >= current.length || analysis.budgetUsed >= budgetLimit) break;
          else partitions = Math.min(current.length, partitions * 2);
        }
        let sufficient = true;
        for (let i = 0; i < current.length;) {
          const candidate = current.filter((_, index) => index !== i);
          const outcome = await test(candidate, 'removal');
          if (outcome === 'match') { current = candidate; i = 0; sufficient = true; }
          else { if (outcome === 'unknown') sufficient = false; i++; }
        }
        analysis.status = sufficient ? 'locally-minimal' : 'inconclusive';
        if (sufficient) { analysis.reducedFaults = current; analysis.removedFaults = analysis.originalFaults.filter(f => !current.includes(f)); }
      }
    } catch { analysis.status = options.signal?.aborted ? 'cancelled' : 'error'; analysis.error = 'Analysis could not complete its bounded evidence collection.'; }
    if (options.signal?.aborted) { analysis.status = 'cancelled'; analysis.reducedFaults = null; }
    const confirmations = analysis.attempts.filter(a => same(a.faults, current));
    analysis.reproductionAttempts = confirmations.length;
    analysis.reproductionSuccesses = confirmations.filter(a => a.reproduced).length;
    analysis.reproductionFraction = confirmations.length ? analysis.reproductionSuccesses / confirmations.length : 0;
    analysis.finishedAt = new Date().toISOString();
    return analysis;
  }
}

export class TimelineHealer {
  constructor(private readonly engine: Engine) {}

  async heal(
    sourceExperiment: Experiment,
    targetTimelineIds: string[],
    variant: 'vulnerable' | 'fixed',
    signal?: AbortSignal,
    environment?: Environment,
  ): Promise<HealingSession> {
    if (new Set(targetTimelineIds).size !== targetTimelineIds.length || targetTimelineIds.some(id => !sourceExperiment.timelines.some(t => t.id === id))) throw new Error('Unknown or repeated verification timeline.');
    const id = randomUUID();
    const session: HealingSession = {
      id,
      sourceExperimentId: sourceExperiment.id,
      environment,
      targetTimelineIds,
      variant,
      results: [],
      status: 'running',
      createdAt: new Date().toISOString(),
      resolvedCount: 0,
      persistentCount: 0,
      inconclusiveCount: 0,
      newFailureCount: 0,
    };

    try {
      for (const timelineId of targetTimelineIds) {
        if (signal?.aborted) break;

        const original = sourceExperiment.timelines.find(t => t.id === timelineId);
        if (!original || !['failed', 'passed', 'inconclusive'].includes(original.status)) continue;

        const experiment = await executeConfiguration(this.engine, environment ? { ...sourceExperiment, environment } : sourceExperiment, original, original.faults, variant, signal);
        const verificationTimeline = experiment.timelines[0];
        if (!verificationTimeline) continue;

        const outcome = classifyOutcome(original, verificationTimeline);
        const result: RegressionResult = {
          originalTimelineId: original.id,
          verificationExperimentId: experiment.id,
          verificationTimelineId: verificationTimeline.id,
          originalSignature: original.failureSignature ?? '',
          verificationSignature: verificationTimeline.failureSignature,
          outcome,
          originalFaults: [...original.faults],
          variant,
        };
        session.results.push(result);

        switch (outcome) {
          case 'resolved':     session.resolvedCount++;     break;
          case 'persistent':   session.persistentCount++;   break;
          case 'inconclusive': session.inconclusiveCount++; break;
          case 'new-failure':  session.newFailureCount++;   break;
        }
      }

      session.status = signal?.aborted ? 'cancelled' : 'completed';
    } catch {
      session.status = signal?.aborted ? 'cancelled' : 'error';
    }

    session.finishedAt = new Date().toISOString();
    return session;
  }

}

export function classifyOutcome(original: Timeline, verification: Timeline): TimelineOutcome {
  if (!['passed', 'failed'].includes(verification.status)) return 'inconclusive';
  if (verification.status === 'failed' && verification.failureSignature && verification.failureSignature !== original.failureSignature) return 'new-failure';
  if (original.status === 'failed' && verification.status === 'failed' && original.failureSignature && verification.failureSignature === original.failureSignature) return 'persistent';
  if (original.status === 'failed' && verification.status === 'passed' && verification.invariants.length > 0 && verification.invariants.every(i => i.status === 'PASS') && original.invariants.every(i => verification.invariants.some(v => v.id === i.id && v.status === 'PASS'))) return 'resolved';
  return 'inconclusive';
}
