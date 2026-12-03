import { chromium, type Browser } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { snapshotSchema, type Experiment, type Timeline } from '../../shared-types/src/index.ts';
import { evaluate, signature } from '../../invariant-engine/src/index.ts';
import { defaultArtifactPolicy, loopbackOrigin, maintainArtifacts, redact, type ArtifactPolicy } from './security.ts';

export interface RunnerOptions { target: string; artifactRoot: string; fixtureToken: string; artifactPolicy?: ArtifactPolicy }
export class BrowserRunner {
  browser?: Browser;
  constructor(readonly options: RunnerOptions) { loopbackOrigin(options.target); }
  async start(): Promise<void> {
    this.browser ??= await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  }
  async close(): Promise<void> { await this.browser?.close(); this.browser = undefined; }
  async execute(experiment: Experiment, timeline: Timeline, signal: AbortSignal): Promise<void> {
    const start = Date.now();
    const { target, artifactRoot, fixtureToken } = this.options;
    const explain = (error: unknown): string => error instanceof Error ? redact(error.message.split(artifactRoot).join('[artifact storage]')) : 'Browser execution error';
    const context = await this.browser!.newContext({ viewport: { width: 1100, height: 800 }, serviceWorkers: 'block' });
    const abort = () => { void context.close().catch(() => undefined); };
    signal.addEventListener('abort', abort, { once: true });
    const artifactDir = join(artifactRoot, timeline.id);
    try {
      await mkdir(artifactDir, { recursive: true });
      signal.throwIfAborted();
      const reset = await context.request.post(`${target}/__test/reset`, { data: { variant: experiment.config.variant }, headers: { 'x-alternateos-fixture': fixtureToken }, maxRedirects: 0 });
      if (!reset.ok()) throw new Error('Fixture reset failed');
      // Capture fixture version on the first reset; it is set once and never overwritten.
      if (!experiment.fixtureVersion) {
        try {
          const resetData = await reset.json() as Record<string, unknown>;
          if (typeof resetData.fixture === 'string') experiment.fixtureVersion = resetData.fixture;
        } catch { /* ignore parse failure; fixtureVersion remains absent */ }
      }
      await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
      const page = await context.newPage();
      page.setDefaultTimeout(4000);
      page.on('pageerror', error => { if (timeline.consoleErrors.length < 50) timeline.consoleErrors.push(redact(error.message)); });
      page.on('console', message => { if (message.type() === 'error' && timeline.consoleErrors.length < 50) timeline.consoleErrors.push(redact(message.text())); });
      let actionId: string | undefined;
      const requestActions = new Map<object, string | undefined>();
      const requests = new Map<object, number>();
      page.on('request', request => { requests.set(request, Date.now()); requestActions.set(request, actionId); });
      page.on('response', response => {
        const request = response.request();
        if (timeline.network.length < 200) timeline.network.push({ method: request.method(), path: new URL(response.url()).pathname, status: response.status(), durationMs: Date.now() - (requests.get(request) ?? Date.now()), actionId: requestActions.get(request) });
      });
      page.on('requestfailed', request => { if (timeline.network.length < 200) timeline.network.push({ method: request.method(), path: new URL(request.url()).pathname, status: null, durationMs: Date.now() - (requests.get(request) ?? Date.now()), error: redact(request.failure()?.errorText ?? 'Request failed'), actionId: requestActions.get(request) }); });
      let active = false;
      await context.route('**/*', async route => {
        try {
        const url = new URL(route.request().url());
        // No arbitrary navigation, cross-origin fetches, redirects, or Internet requests.
        if (url.origin !== target) { await route.abort('blockedbyclient'); return; }
        const inject = active && url.pathname === '/api/checkout';
        if (inject && timeline.faults.includes('disconnect')) { await route.abort('internetdisconnected'); return; }
        if (inject && timeline.faults.includes('api-failure')) { await route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Injected service unavailable"}' }); return; }
        const response = await route.fetch({ maxRedirects: 0 });
        if (response.status() >= 300 && response.status() < 400) { await route.abort('blockedbyclient'); return; }
        if (inject && timeline.faults.includes('latency')) await delay(1400, undefined, { signal });
        await route.fulfill({ response });
        } catch (error) {
          // Closing a context during a held response is expected cancellation, not a new failure.
          if (!signal.aborted) throw error;
        }
      });
      for (const step of experiment.journey.steps) {
        actionId = step.id;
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
              const state = await context.request.get(`${target}/__test/state`, { maxRedirects: 0 });
              if (!state.ok()) throw new Error('Capture state unavailable');
              captured = snapshotSchema.parse(await state.json());
              break;
            }
          }
          let evidenceError: string | undefined;
          try {
            captured ??= snapshotSchema.parse(await (await context.request.get(`${target}/__test/state`, { maxRedirects: 0 })).json());
          } catch { evidenceError = 'Application state unavailable at this action boundary.'; }
          const filename = `step-${String(timeline.steps.length).padStart(2, '0')}.png`;
          let screenshot: string | undefined;
          try { await page.screenshot({ path: join(artifactDir, filename), mask: [page.locator('input[type="password"]')] }); screenshot = `/api/artifacts/${timeline.id}/${filename}`; }
          catch { evidenceError = `${evidenceError ?? ''} Screenshot unavailable.`.trim(); }
          timeline.steps.push({ actionId: step.id, type: step.type, status: 'PASS', durationMs: Date.now() - began, snapshot: captured, screenshot, evidenceError });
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
      const response = await context.request.get(`${target}/__test/state`, { maxRedirects: 0 });
      if (!response.ok()) throw new Error('Fixture state unavailable');
      timeline.snapshot = snapshotSchema.parse(await response.json());
      timeline.invariants = evaluate(experiment.invariants, timeline.snapshot);
      timeline.failureSignature = signature(timeline.invariants);
      timeline.status = timeline.failureSignature ? 'failed' : timeline.invariants.some(i => ['UNKNOWN', 'ERROR'].includes(i.status)) ? 'inconclusive' : 'passed';
      await page.screenshot({ path: join(artifactDir, 'screenshot.png'), fullPage: true, mask: [page.locator('input[type="password"]')] });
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
      try {
        const policy = await maintainArtifacts(artifactRoot, this.options.artifactPolicy ?? defaultArtifactPolicy);
        if (policy.removed.includes(timeline.id)) { timeline.screenshot = undefined; timeline.trace = undefined; for (const step of timeline.steps) step.screenshot = undefined; }
      } catch { timeline.error = 'Artifact retention maintenance failed; inspect local storage permissions.'; }
    }
  }
}
