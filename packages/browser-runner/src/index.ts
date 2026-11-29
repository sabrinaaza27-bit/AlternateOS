import { chromium, type Browser } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { snapshotSchema, type Experiment, type Timeline } from '../../shared-types/src/index.ts';
import { evaluate, signature } from '../../invariant-engine/src/index.ts';

export interface RunnerOptions { target: string; artifactRoot: string; fixtureToken: string }
export class BrowserRunner {
  browser?: Browser;
  constructor(readonly options: RunnerOptions) {}
  async start(): Promise<void> {
    this.browser ??= await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  }
  async close(): Promise<void> { await this.browser?.close(); this.browser = undefined; }
  async execute(experiment: Experiment, timeline: Timeline, signal: AbortSignal): Promise<void> {
    const start = Date.now();
    const { target, artifactRoot, fixtureToken } = this.options;
    const explain = (error: unknown): string => error instanceof Error ? error.message.split(artifactRoot).join('[artifact storage]').slice(0, 600) : 'Browser execution error';
    const context = await this.browser!.newContext({ viewport: { width: 1100, height: 800 }, serviceWorkers: 'block' });
    const abort = () => { void context.close().catch(() => undefined); };
    signal.addEventListener('abort', abort, { once: true });
    const artifactDir = join(artifactRoot, timeline.id);
    try {
      await mkdir(artifactDir, { recursive: true });
      signal.throwIfAborted();
      const reset = await context.request.post(`${target}/__test/reset`, { data: { variant: experiment.config.variant }, headers: { 'x-alternateos-fixture': fixtureToken } });
      if (!reset.ok()) throw new Error('Fixture reset failed');
      await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
      const page = await context.newPage();
      page.setDefaultTimeout(4000);
      page.on('pageerror', error => timeline.consoleErrors.push(error.message.slice(0, 500)));
      page.on('console', message => { if (message.type() === 'error') timeline.consoleErrors.push(message.text().slice(0, 500)); });
      const requests = new Map<object, number>();
      page.on('request', request => requests.set(request, Date.now()));
      page.on('response', response => {
        const request = response.request();
        timeline.network.push({ method: request.method(), path: new URL(response.url()).pathname, status: response.status(), durationMs: Date.now() - (requests.get(request) ?? Date.now()) });
      });
      page.on('requestfailed', request => timeline.network.push({ method: request.method(), path: new URL(request.url()).pathname, status: null, durationMs: Date.now() - (requests.get(request) ?? Date.now()), error: request.failure()?.errorText }));
      let active = false;
      await context.route('**/*', async route => {
        try {
        const url = new URL(route.request().url());
        // No arbitrary navigation, cross-origin fetches, redirects, or Internet requests.
        if (url.origin !== target) { await route.abort('blockedbyclient'); return; }
        if (!active || url.pathname !== '/api/checkout') { await route.continue(); return; }
        if (timeline.faults.includes('disconnect')) { await route.abort('internetdisconnected'); return; }
        if (timeline.faults.includes('api-failure')) { await route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Injected service unavailable"}' }); return; }
        const response = await route.fetch({ maxRedirects: 0 });
        if (response.status() >= 300 && response.status() < 400) { await route.abort('blockedbyclient'); return; }
        if (timeline.faults.includes('latency')) await delay(1400, undefined, { signal });
        await route.fulfill({ response });
        } catch (error) {
          // Closing a context during a held response is expected cancellation, not a new failure.
          if (!signal.aborted) throw error;
        }
      });
      for (const step of experiment.journey.steps) {
        signal.throwIfAborted();
        const began = Date.now();
        try {
          let captured: Timeline['snapshot'];
          const locator = page.getByTestId(step.target ?? '');
          if (step.interventionPoint) active = true;
          switch (step.type) {
            case 'navigate': await page.goto(target, { waitUntil: 'domcontentloaded', timeout: step.timeout }); break;
            case 'click':
              await locator.click({ timeout: step.timeout });
              if (step.interventionPoint && timeline.faults.includes('repeat-action')) {
                await delay(750, undefined, { signal });
                await locator.click({ timeout: step.timeout });
              }
              break;
            case 'fill': await locator.fill(step.value ?? '', { timeout: step.timeout }); break;
            case 'wait': await locator.waitFor({ state: 'visible', timeout: step.timeout }); break;
            case 'verify-text': if (!(await locator.innerText({ timeout: step.timeout })).includes(step.value ?? '')) throw new Error('Expected text was not observed'); break;
            case 'capture': {
              const state = await context.request.get(`${target}/__test/state`);
              if (!state.ok()) throw new Error('Capture state unavailable');
              captured = snapshotSchema.parse(await state.json());
              break;
            }
          }
          timeline.steps.push({ actionId: step.id, type: step.type, status: 'PASS', durationMs: Date.now() - began, snapshot: captured });
        } catch (error) {
          timeline.steps.push({ actionId: step.id, type: step.type, status: 'ERROR', durationMs: Date.now() - began, observation: explain(error) });
          throw error;
        }
      }
      // Wait for actual fixture pending requests; latency is applied to responses, not backend execution.
      await page.waitForFunction(() => {
        const state = Reflect.get(window, 'fixtureState');
        return typeof state === 'function' && state().pending === 0;
      }, undefined, { timeout: 5000 });
      const response = await context.request.get(`${target}/__test/state`);
      if (!response.ok()) throw new Error('Fixture state unavailable');
      timeline.snapshot = snapshotSchema.parse(await response.json());
      timeline.invariants = evaluate(experiment.invariants, timeline.snapshot);
      timeline.failureSignature = signature(timeline.invariants);
      timeline.status = timeline.failureSignature ? 'failed' : timeline.invariants.some(i => ['UNKNOWN', 'ERROR'].includes(i.status)) ? 'inconclusive' : 'passed';
      await page.screenshot({ path: join(artifactDir, 'screenshot.png'), fullPage: true });
      timeline.screenshot = `/api/artifacts/${timeline.id}/screenshot.png`;
    } catch (error) {
      timeline.status = signal.aborted ? 'cancelled' : 'inconclusive';
      timeline.error = signal.aborted ? 'Execution cancelled or time limit reached.' : explain(error);
      timeline.invariants = evaluate(experiment.invariants);
    } finally {
      timeline.durationMs = Date.now() - start;
      await context.tracing.stop({ path: join(artifactDir, 'trace.zip') }).then(() => { timeline.trace = `/api/artifacts/${timeline.id}/trace.zip`; }).catch(() => undefined);
      signal.removeEventListener('abort', abort);
      await context.close();
    }
  }
}
