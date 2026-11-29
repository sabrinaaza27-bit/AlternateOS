import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { cpus, platform, release } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { startServices } from '../../apps/api/src/main.ts';
import type { Experiment } from '../../packages/shared-types/src/index.ts';

const root = resolve('.');
const services = await startServices({ port: 24310, demoPort: 24311, dataRoot: join(root, 'data') });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 }, reducedMotion: 'reduce' });
const errors: string[] = [];
page.on('pageerror', error => errors.push(error.message));
async function waitForExperiment(id: string): Promise<Experiment> {
  const timeout = Date.now() + 90000;
  while (Date.now() < timeout) {
    const experiment: Experiment = await (await fetch(`${services.origin}/api/experiments/${id}`)).json();
    if (!['running', 'queued'].includes(experiment.status)) return experiment;
    await delay(150);
  }
  throw new Error('Experiment did not finish within acceptance timeout');
}
async function latest(): Promise<Experiment> { const records: Experiment[] = await (await fetch(`${services.origin}/api/experiments`)).json(); assert.ok(records[0]); return records[0]; }
const started = Date.now();
try {
  await page.goto(services.origin);
  await page.getByRole('button', { name: /^Run experiment/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.timeline-node').length > 0);
  const exploration = await waitForExperiment((await latest()).id);
  assert.equal(exploration.status, 'completed');
  assert.equal(exploration.timelines.length, 6);
  const get = (...faults: string[]) => exploration.timelines.find(t => t.faults.length === faults.length && faults.every(f => t.faults.some(x => x === f)));
  assert.equal(get()?.status, 'passed');
  assert.equal(get('latency')?.status, 'passed');
  assert.equal(get('repeat-action')?.status, 'passed');
  const failure = get('latency', 'repeat-action');
  assert.ok(failure);
  assert.equal(failure.status, 'failed');
  assert.equal(failure.snapshot?.orderCount, 2);
  assert.equal(failure.network.filter(n => n.path === '/api/checkout').length, 2);
  assert.equal(get('disconnect')?.network.some(n => n.error), true);
  assert.equal(get('api-failure')?.network.some(n => n.status === 503), true);
  await page.locator('.react-flow__node').filter({ hasText: 'The butterfly effect' }).click();
  await page.getByRole('button', { name: 'Compare timelines' }).click();
  await page.getByRole('dialog').waitFor();
  assert.ok(await page.getByRole('dialog').getByText('APPLICATION STATE', { exact: true }).count());
  await page.getByRole('button', { name: 'Close comparison' }).click();
  await mkdir(join(root, 'docs/screenshots'), { recursive: true });
  await page.screenshot({ path: join(root, 'docs/screenshots/explorer.png'), fullPage: true });
  await page.getByRole('button', { name: 'Replay original' }).click();
  await delay(250);
  const replay = await waitForExperiment((await latest()).id);
  assert.equal(replay.sourceTimelineId, failure.id);
  assert.equal(replay.timelines[0]?.failureSignature, failure.failureSignature);
  await page.getByRole('button', { name: 'Verify fixed demo variant' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Verify fixed demo variant' }).click();
  await delay(250);
  const fixed = await waitForExperiment((await latest()).id);
  assert.equal(fixed.config.variant, 'fixed');
  assert.equal(fixed.timelines[0]?.status, 'passed');
  assert.equal(fixed.timelines[0]?.snapshot?.orderCount, 1);
  assert.ok(exploration.timelines.every(t => t.steps.some(s => s.type === 'capture' && s.snapshot)), 'Capture actions must record actual state');
  // Verify the server idempotency constraint with two genuine direct checkout requests.
  const responseA = await fetch('http://127.0.0.1:24311/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"session":"atomic-idempotency-test"}' });
  const responseB = await fetch('http://127.0.0.1:24311/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"session":"atomic-idempotency-test"}' });
  assert.equal((await responseA.json()).orderId, (await responseB.json()).orderId);
  const report = await fetch(`${services.origin}/api/reports/${failure.id}`);
  assert.equal(report.status, 200);
  assert.match(await report.text(), /observed 2/);
  const screenshot = await fetch(`${services.origin}${failure.screenshot}`);
  assert.equal(screenshot.status, 200);
  const trace = await fetch(`${services.origin}${failure.trace}`);
  assert.equal(trace.status, 200);
  // Cancellation must leave all remaining scenarios unexecuted.
  const cancelResponse = await fetch(`${services.origin}/api/experiments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ budget: 11 }) });
  assert.equal(cancelResponse.status, 202);
  const cancelledId = (await cancelResponse.json()).id;
  await fetch(`${services.origin}/api/experiments/${cancelledId}/cancel`, { method: 'POST' });
  const cancelled = await waitForExperiment(cancelledId);
  assert.equal(cancelled.status, 'cancelled');
  assert.ok(cancelled.timelines.filter(t => t.durationMs === 0).length >= 10);
  const delayed = get('latency');
  assert.ok(delayed);
  const inFlightResponse = await fetch(`${services.origin}/api/replay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ experimentId: exploration.id, timelineId: delayed.id, variant: 'vulnerable' }) });
  assert.equal(inFlightResponse.status, 202);
  const inFlightId = (await inFlightResponse.json()).id;
  const inFlightDeadline = Date.now() + 10000;
  while (Date.now() < inFlightDeadline) {
    const record: Experiment = await (await fetch(`${services.origin}/api/experiments/${inFlightId}`)).json();
    if (record.timelines[0]?.status === 'running') break;
    await delay(50);
  }
  await delay(400);
  await fetch(`${services.origin}/api/experiments/${inFlightId}/cancel`, { method: 'POST' });
  const inFlight = await waitForExperiment(inFlightId);
  assert.equal(inFlight.status, 'cancelled');
  assert.equal(inFlight.timelines[0]?.status, 'cancelled');
  assert.deepEqual(errors, []);
  await page.reload();
  await page.getByRole('button', { name: /Experiment Archive/ }).click();
  await page.getByRole('button').filter({ hasText: exploration.id.slice(0, 8) }).click();
  await page.locator('.react-flow__node').filter({ hasText: 'The butterfly effect' }).click();
  await page.screenshot({ path: join(root, 'docs/screenshots/explorer.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await delay(400);
  assert.ok(await page.locator('.react-flow').evaluate(canvas => canvas.getBoundingClientRect().height >= 300), 'Mobile graph viewport must have a nonzero usable height');
  assert.equal(await page.locator('.react-flow__node').first().evaluate(node => {
    const nodeBounds = node.getBoundingClientRect();
    const canvasBounds = document.querySelector('.graph-canvas')!.getBoundingClientRect();
    const viewportBounds = document.querySelector('.react-flow')!.getBoundingClientRect();
    return nodeBounds.right > canvasBounds.left && nodeBounds.left < canvasBounds.right && nodeBounds.bottom > viewportBounds.top && nodeBounds.top < viewportBounds.bottom;
  }), true, 'Mobile graph must retain visible nodes after resizing');
  await page.screenshot({ path: join(root, 'docs/screenshots/mobile.png'), fullPage: true });
  const measurement = {
    recordedAt: new Date().toISOString(), environment: { node: process.version, platform: platform(), os: release(), cpu: cpus()[0]?.model, browser: browser.version() },
    seed: exploration.config.seed, sampleSize: 1, durationMs: Date.now() - started,
    experimentId: exploration.id, replayId: replay.id, fixedId: fixed.id,
    matrix: exploration.timelines.map(t => ({ id: t.id, faults: t.faults, status: t.status, durationMs: t.durationMs, snapshot: t.snapshot, failureSignature: t.failureSignature })),
    replay: { signatureMatched: replay.timelines[0]?.failureSignature === failure.failureSignature, attempts: 1 },
    verification: { status: fixed.timelines[0]?.status, orderCount: fixed.timelines[0]?.snapshot?.orderCount },
    checks: ['actual browser matrix', 'disconnect interception', '503 interception', 'graph selection', 'comparison dialog', 'signature replay', 'fixed replay', 'atomic server idempotency', 'capture action evidence', 'artifact downloads', 'sanitized report', 'queued cancellation', 'in-flight latency cancellation', 'archive selection', 'mobile graph visibility', 'zero UI page errors'],
    limitations: 'One sample. No statistical confidence or general causal claim. Fixed variant is preimplemented, not an AI repair.',
  };
  await mkdir(join(root, 'docs/experiments'), { recursive: true });
  await writeFile(join(root, 'docs/experiments/LAST_ACCEPTANCE.json'), JSON.stringify(measurement, null, 2));
  console.log(JSON.stringify(measurement, null, 2));
} finally {
  await browser.close(); await services.close();
}
