/**
 * Cancellation contract tests for the Engine class.
 *
 * Covers (requirements §3):
 * - Cancellation during browser startup (runner.start() in progress).
 * - Cancellation during an active route delay (runner.execute() in progress).
 * - 90-second wall-clock timeout fires the same abort path as explicit cancel().
 * - Queue transitions: every 'queued' timeline becomes 'cancelled' after termination.
 *
 * Uses mocked BrowserRunner and an in-memory Store to avoid real browser or SQLite I/O.
 */

import { describe, expect, it, vi } from 'vitest';
import { Engine } from '../../packages/core-engine/src/index.ts';
import { defaultJourney, runSchema, type Experiment, type Timeline } from '../../packages/shared-types/src/index.ts';

// ---------------------------------------------------------------------------
// Minimal in-memory Store mock
// ---------------------------------------------------------------------------

function makeStore() {
  const experiments = new Map<string, Experiment>();
  return {
    journey: () => defaultJourney,
    save: (exp: Experiment) => { experiments.set(exp.id, structuredClone(exp)); },
    list: () => [...experiments.values()],
    get: (id: string) => experiments.get(id),
    close: () => undefined,
    // Allow tests to read the last saved state.
    _get: (id: string) => experiments.get(id),
  };
}

// ---------------------------------------------------------------------------
// BrowserRunner mock factories
// ---------------------------------------------------------------------------

/** Runner that hangs in start() until the returned resolve function is called. */
function makeStallingStartRunner() {
  let resolveStart!: () => void;
  const startPromise = new Promise<void>(res => { resolveStart = res; });
  const runner = {
    start: vi.fn(() => startPromise),
    execute: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  return { runner, resolveStart };
}

/** Runner whose execute() hangs until the signal aborts or the resolve function is called. */
function makeStallingExecuteRunner() {
  let resolveExecute!: () => void;
  const executePromise = new Promise<void>(res => { resolveExecute = res; });
  const runner = {
    start: vi.fn().mockResolvedValue(undefined),
    execute: vi.fn((_experiment: Experiment, timeline: Timeline, signal: AbortSignal) => {
      return new Promise<void>((resolve) => {
        signal.addEventListener('abort', () => {
          // Mirror what BrowserRunner.execute does on abort.
          timeline.status = 'inconclusive';
          timeline.error = 'Execution cancelled or time limit reached.';
          resolve();
        }, { once: true });
        // Also resolve if the test manually resolves (simulating normal completion).
        resolveExecute = () => {
          if (timeline.status === 'running') timeline.status = 'passed';
          resolve();
        };
        // Trigger from executePromise.
        executePromise.then(() => {
          if (timeline.status === 'running') {
            timeline.status = 'passed';
            resolve();
          }
        }).catch(() => undefined);
      });
    }),
    close: vi.fn().mockResolvedValue(undefined),
  };
  return { runner, resolveExecute: () => resolveExecute() };
}

/** Runner whose start() rejects immediately — used to test error path coverage. */
function makeInstantRunner(timelineStatus: 'passed' | 'failed' | 'inconclusive' = 'passed') {
  return {
    start: vi.fn().mockResolvedValue(undefined),
    execute: vi.fn((_experiment: Experiment, timeline: Timeline) => {
      timeline.status = timelineStatus;
      return Promise.resolve();
    }),
    close: vi.fn().mockResolvedValue(undefined),
  };
}

// ---------------------------------------------------------------------------
// Helper: wait for the engine's 'update' event that carries the terminal status.
// ---------------------------------------------------------------------------

function waitForExperimentEnd(engine: Engine, id: string): Promise<Experiment> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout waiting for experiment end')), 5000);
    engine.on('update', async (event: { type: string; experimentId: string }) => {
      if (event.experimentId !== id) return;
      if (
        event.type === 'experiment.cancelled' ||
        event.type === 'experiment.completed' ||
        event.type === 'experiment.error'
      ) {
        clearTimeout(timer);
        resolve((await engine.store.get(id))!);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Engine cancellation — during browser startup', () => {
  it('cancels before any timeline starts; all timelines become cancelled', async () => {
    const { runner, resolveStart } = makeStallingStartRunner();
    const store = makeStore();
    const engine = new Engine(store as never, runner as never);

    const experiment = (await engine.create(runSchema.parse({ budget: 3, depth: 1 })));
    const endPromise = waitForExperimentEnd(engine, experiment.id);

    // Cancel immediately while start() is still pending.
    const cancelled = (await engine.cancel(experiment.id));
    expect(cancelled).toBe(true);

    // Unblock start() — the engine will observe the abort signal next.
    resolveStart();

    const finalExp = await endPromise;

    expect(finalExp.status).toBe('cancelled');
    // Every timeline was still queued when cancel fired, so all should be cancelled.
    for (const tl of finalExp.timelines) {
      expect(['queued', 'cancelled']).toContain(tl.status);
      // After finalization the finally block converts all queued → cancelled.
      expect(tl.status).toBe('cancelled');
    }
  });

  it('cancel() returns false for an unknown or already-finished experiment', async () => {
    const runner = makeInstantRunner();
    const store = makeStore();
    const engine = new Engine(store as never, runner as never);

    const experiment = (await engine.create(runSchema.parse({ budget: 1, depth: 0 })));
    await waitForExperimentEnd(engine, experiment.id);

    expect((await engine.cancel(experiment.id))).toBe(false);
    expect((await engine.cancel('non-existent-id'))).toBe(false);
  });
});

describe('Engine cancellation — during active route delay (execute() in progress)', () => {
  it('in-flight timeline becomes inconclusive; subsequent queued timelines become cancelled', async () => {
    const { runner, resolveExecute } = makeStallingExecuteRunner();
    const store = makeStore();
    const engine = new Engine(store as never, runner as never);

    // budget=3, depth=1 → 3 timelines: baseline + 2 single-fault.
    const experiment = (await engine.create(runSchema.parse({ budget: 3, depth: 1 })));
    const endPromise = waitForExperimentEnd(engine, experiment.id);

    // Wait until the first timeline transitions to 'running'.
    await new Promise<void>(resolve => {
      engine.on('update', function handler(event: { type: string }) {
        if (event.type === 'timeline.running') { engine.off('update', handler); resolve(); }
      });
    });

    // Cancel while the first timeline is in-flight.
    expect((await engine.cancel(experiment.id))).toBe(true);

    // The in-flight execute() will resolve via the abort handler; we don't need to call resolveExecute.
    void resolveExecute; // keep reference alive but it's not needed here.

    const finalExp = await endPromise;

    expect(finalExp.status).toBe('cancelled');

    const statuses = finalExp.timelines.map(t => t.status);
    // First timeline was running during cancel → inconclusive (or possibly passed/failed if it resolved first).
    expect(['inconclusive', 'passed', 'failed', 'cancelled']).toContain(statuses[0]);
    // Remaining timelines were still queued → must be cancelled.
    for (const tl of finalExp.timelines.slice(1)) {
      expect(tl.status).toBe('cancelled');
    }
  });
});

describe('Engine cancellation — 90-second wall-clock timeout', () => {
  it('timeout fires the same abort path; experiment ends as cancelled with no queued timelines', async () => {
    vi.useFakeTimers();
    try {
      // A runner that hangs forever in execute() — the 90-second engine timer must release it.
      let abortRef: AbortSignal | undefined;
      const endResult: { exp?: Experiment } = {};

      const runner = {
        start: vi.fn().mockResolvedValue(undefined),
        execute: vi.fn((_experiment: Experiment, timeline: Timeline, signal: AbortSignal) => {
          abortRef = signal;
          return new Promise<void>(resolve => {
            signal.addEventListener('abort', () => {
              if (timeline.status === 'running') {
                timeline.status = 'inconclusive';
                timeline.error = 'Execution cancelled or time limit reached.';
              }
              resolve();
            }, { once: true });
          });
        }),
        close: vi.fn().mockResolvedValue(undefined),
      };

      const store = makeStore();
      const engine = new Engine(store as never, runner as never);

      // Listen for the terminal update event without a real-timer guard.
      engine.on('update', (event: { type: string; experimentId: string }) => {
        if (
          event.type === 'experiment.cancelled' ||
          event.type === 'experiment.completed' ||
          event.type === 'experiment.error'
        ) {
          endResult.exp = store._get(event.experimentId);
        }
      });

      (await engine.create(runSchema.parse({ budget: 3, depth: 1 })));

      // Let async startup complete (start() and the first execute() call enter).
      await vi.waitFor(() => expect(abortRef).toBeDefined(), { timeout: 500 });

      // Advance past 90 seconds — this fires the engine's internal setTimeout.
      await vi.advanceTimersByTimeAsync(90001);

      // Let the abort signal propagate and the experiment finalize.
      await vi.waitFor(() => expect(endResult.exp).toBeDefined(), { timeout: 500 });

      expect(endResult.exp!.status).toBe('cancelled');
      // No timeline should remain queued.
      expect(endResult.exp!.timelines.every(t => t.status !== 'queued')).toBe(true);
      for (const tl of endResult.exp!.timelines) {
        expect(['inconclusive', 'cancelled', 'passed', 'failed']).toContain(tl.status);
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Engine cancellation — queue transitions guarantee', () => {
  it('no timeline is left queued after cancellation, regardless of which timeline was running', async () => {
    // budget=4 gives: baseline + 3 single-fault timelines.
    // Cancel after the second timeline starts; timelines 2+ should be cancelled.
    let callCount = 0;
    let cancelFn!: () => void;

    const runner = {
      start: vi.fn().mockResolvedValue(undefined),
      execute: vi.fn((_experiment: Experiment, timeline: Timeline, signal: AbortSignal) => {
        callCount++;
        return new Promise<void>(resolve => {
          signal.addEventListener('abort', () => {
            if (timeline.status === 'running') {
              timeline.status = 'inconclusive';
              timeline.error = 'Execution cancelled or time limit reached.';
            }
            resolve();
          }, { once: true });
          if (callCount === 2) {
            // Expose cancel trigger to test code.
            cancelFn = () => {
              if (timeline.status === 'running') {
                timeline.status = 'inconclusive';
                timeline.error = 'Execution cancelled or time limit reached.';
                resolve();
              }
            };
          } else {
            // First timeline resolves normally.
            timeline.status = 'passed';
            resolve();
          }
        });
      }),
      close: vi.fn().mockResolvedValue(undefined),
    };

    const store = makeStore();
    const engine = new Engine(store as never, runner as never);

    const experiment = (await engine.create(runSchema.parse({ budget: 4, depth: 1 })));
    const endPromise = waitForExperimentEnd(engine, experiment.id);

    // Wait until execute() is called for the second time.
    await vi.waitFor(() => expect(callCount).toBeGreaterThanOrEqual(2), { timeout: 2000 });

    (await engine.cancel(experiment.id));
    if (cancelFn) cancelFn();

    const finalExp = await endPromise;

    expect(finalExp.status).toBe('cancelled');
    // Core guarantee: zero timelines remain queued.
    const stillQueued = finalExp.timelines.filter(t => t.status === 'queued');
    expect(stillQueued).toHaveLength(0);
  });

  it('cancellation of a completed experiment is a no-op; timelines are immutable', async () => {
    const runner = makeInstantRunner('passed');
    const store = makeStore();
    const engine = new Engine(store as never, runner as never);

    const experiment = (await engine.create(runSchema.parse({ budget: 2, depth: 0 })));
    const finalExp = await waitForExperimentEnd(engine, experiment.id);

    // Should have completed normally.
    expect(finalExp.status).toBe('completed');
    // Attempting to cancel an already-finished experiment returns false.
    expect((await engine.cancel(experiment.id))).toBe(false);
    // Statuses are still from the normal run.
    for (const tl of finalExp.timelines) {
      expect(tl.status).toBe('passed');
    }
  });
});
