import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { cpus, platform, release } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { startServices } from '../../apps/api/src/main.ts';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { toolText } from '../helpers/mcp.ts';
import type { ButterflyAnalysis, HealingSession, Experiment } from '../../packages/shared-types/src/index.ts';

const root = resolve('.');
const services = await startServices({ fixture: true, port: 24310, demoPort: 24311, dataRoot: join(root, 'data', 'completion') });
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
const events: string[] = [];
const progress = new WebSocket(`${services.origin.replace('http:', 'ws:')}/ws`);
progress.onmessage = event => events.push(JSON.parse(String(event.data)).type);
const started = Date.now();
try {
  await page.goto(services.origin);
  await page.getByRole('button', { name: /^Run experiment/ }).click();
  await page.locator('.timeline-node.queued').first().waitFor({ state: 'attached' });
  await page.locator('.timeline-node.running').first().waitFor({ state: 'attached' });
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
  await page.getByRole('button', { name: /Select timeline t05/ }).focus();
  await page.getByRole('button', { name: /Select timeline t05/ }).press('Enter');
  await page.getByRole('heading', { name: 'When conditions collide.' }).waitFor();
  await page.getByRole('button', { name: 'Compare timelines' }).click();
  await page.getByRole('dialog').waitFor();
  assert.ok(await page.getByRole('dialog').getByText('APPLICATION STATE', { exact: true }).count());
  assert.match(await page.getByTestId('comparison-summary').innerText(), /First observed semantic divergence is action checkout/);
  await page.getByLabel('Synchronized action').selectOption('checkout');
  await page.getByRole('dialog').screenshot({ path: join(root, 'data', 'completion', 'comparison-preview.png') });
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await mkdir(join(root, 'docs/screenshots'), { recursive: true });
  await page.screenshot({ path: join(root, 'docs/screenshots/completion-explorer.png'), fullPage: true });
  await page.getByRole('button', { name: 'Investigate butterfly effect' }).click();
  const analysisResponse = page.waitForResponse(r => r.url().endsWith('/api/analyze') && r.request().method() === 'POST', { timeout: 120000 });
  await page.getByRole('button', { name: 'Run Butterfly Analysis', exact: true }).click();
  const analysis: ButterflyAnalysis = await (await analysisResponse).json();
  assert.equal(analysis.status, 'locally-minimal');
  assert.deepEqual(analysis.reducedFaults, failure.faults);
  assert.equal(analysis.reproductionSuccesses, 2); assert.equal(analysis.reproductionAttempts, 2);
  await page.getByTestId('analysis-minimal').filter({ hasText: 'Repeated click' }).waitFor();
  for (const attempt of analysis.attempts) {
    const record = (await services.store.get(attempt.experimentId))!;
    assert.deepEqual(record.timelines[0]?.faults, attempt.faults);
    assert.deepEqual(record.journey, exploration.journey);
    assert.deepEqual(record.invariants, exploration.invariants);
    assert.equal(attempt.reproduced, record.timelines[0]?.failureSignature === failure.failureSignature && record.timelines[0]?.status === 'failed');
  }
  assert.equal((await services.store.getAnalysis(analysis.id))?.budgetUsed, analysis.budgetUsed);
  assert.equal((await services.store.db.prepare('SELECT count(*) AS count FROM analysis_steps WHERE analysis_id=?').get(analysis.id))?.count, analysis.attempts.length);
  await page.screenshot({ path: join(root, 'docs/screenshots/completion-analysis.png'), fullPage: true });
  await page.getByRole('button', { name: 'Inspect execution 1' }).click();
  await page.locator('.timeline-node.investigation-node').waitFor();
  await page.getByRole('button', { name: /Experiment Archive/ }).click();
  await page.getByRole('button').filter({ hasText: exploration.id.slice(0, 8) }).click();
  await page.locator('.react-flow__node').filter({ hasText: 'The butterfly effect' }).click();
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
  await page.getByRole('button', { name: /Healing Dashboard/ }).click();
  await page.locator('.healing-form select').first().selectOption(exploration.id);
  await page.locator('.healing-form input[type="checkbox"]').first().check();
  const healingResponse = page.waitForResponse(r => r.url().endsWith('/api/heal') && r.request().method() === 'POST', { timeout: 120000 });
  await page.getByRole('button', { name: 'Run healing session', exact: true }).click();
  const healing: HealingSession = await (await healingResponse).json();
  assert.equal(healing.resolvedCount, 1); assert.equal(healing.results.length, 1);
  const verified = (await services.store.get(healing.results[0]!.verificationExperimentId))!;
  assert.deepEqual(verified.timelines[0]?.faults, failure.faults); assert.equal(verified.timelines[0]?.snapshot?.orderCount, 1);
  await page.locator('.healing-counts').filter({ hasText: '1 resolved' }).waitFor();
  assert.match(await page.locator('.healing-counts').first().innerText(), /1 previous failures/);
  assert.match(await page.locator('.healing-counts').first().innerText(), /1 revalidated/);
  await page.locator('.healing-session-row .archive-row').first().click();
  await page.screenshot({ path: join(root, 'docs/screenshots/completion-healing.png'), fullPage: true });
  const persistentResponse = await fetch(`${services.origin}/api/heal`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ experimentId: exploration.id, timelineIds: [failure.id], variant: 'vulnerable' }) });
  const persistent: HealingSession = await persistentResponse.json(); assert.equal(persistent.persistentCount, 1);
  // The existing official SDK client verifies all tools without invoking Kiro AI.
  const mcpErrors: string[] = []; const mcpTools: string[] = [];
  const mcpTransport = new StdioClientTransport({ command: process.execPath, args: [join(root, 'node_modules/tsx/dist/cli.mjs'), join(root, 'apps/mcp-server/src/index.ts')], env: { ...process.env, ALTERNATEOS_API_URL: services.origin }, stderr: 'pipe' });
  const mcpClient = new Client({ name: 'codex-local-acceptance', version: '1.0.0' });
  mcpClient.onerror = error => mcpErrors.push(error.message);
  await mcpClient.connect(mcpTransport);
  let mcpAnalysis: ButterflyAnalysis, mcpHealing: HealingSession;
  try {
    assert.equal((await mcpClient.listTools()).tools.length, 11);
    const call = async (name: string, args: Record<string, unknown>) => { const result = await mcpClient.callTool({ name, arguments: args }, undefined, { timeout: 125000 }); mcpTools.push(name); return JSON.parse(toolText(result)); };
    assert.equal((await call('list_projects', {})).id, 'quantumcart');
    assert.equal((await call('generate_timelines', { budget: 1, depth: 0 })).timelines.length, 1);
    const created = await call('create_scenario', { budget: 1, depth: 0 }); await waitForExperiment(created.id);
    assert.equal((await call('execute_timeline', { experimentId: created.id })).id, created.id);
    assert.equal((await call('get_experiment_status', { experimentId: created.id })).status, 'completed');
    assert.equal((await call('get_failed_timelines', { experimentId: exploration.id })).length, 1);
    assert.equal((await call('compare_timelines', { experimentId: exploration.id, timelineIdA: failure.id, timelineIdB: get()!.id })).comparison.earliestObservedDivergence.actionId, 'checkout');
    mcpAnalysis = await call('analyze_butterfly_effect', { experimentId: exploration.id, timelineId: failure.id }); assert.equal(mcpAnalysis.status, 'locally-minimal');
    const reproduced = await call('reproduce_bug', { experimentId: exploration.id, timelineId: failure.id }); assert.equal((await waitForExperiment(reproduced.id)).timelines[0]?.failureSignature, failure.failureSignature);
    const reportResult = await mcpClient.callTool({ name: 'get_failure_report', arguments: { timelineId: failure.id } }); mcpTools.push('get_failure_report'); assert.match(toolText(reportResult), /observed 2/);
    mcpHealing = await call('verify_fix', { experimentId: exploration.id, timelineIds: [failure.id], variant: 'fixed' }); assert.equal(mcpHealing.resolvedCount, 1);
    assert.deepEqual(mcpErrors, []);
  } finally { await mcpClient.close(); }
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
  const heldDeadline = Date.now() + 10000;
  while (Date.now() < heldDeadline) {
    const state = await (await fetch('http://127.0.0.1:24311/__test/state')).json();
    if (state.orderCount === 1) break;
    await delay(50);
  }
  await fetch(`${services.origin}/api/experiments/${inFlightId}/cancel`, { method: 'POST' });
  const inFlight = await waitForExperiment(inFlightId);
  assert.equal(inFlight.status, 'cancelled');
  assert.equal(inFlight.timelines[0]?.status, 'cancelled');
  const originalJourney = (await services.store.journey());
  (await services.store.saveJourney({ ...originalJourney, steps: [...originalJourney.steps, { id: 'unavailable-element', type: 'wait', target: 'element-that-does-not-exist', timeout: 100, interventionPoint: false }] }));
  const uncertain = (await services.engine.create({ ...exploration.config, budget: 1, depth: 0 }));
  const inconclusive = await waitForExperiment(uncertain.id);
  (await services.store.saveJourney(originalJourney));
  assert.equal(inconclusive.timelines[0]?.status, 'inconclusive');
  await page.reload();
  await page.locator('.timeline-node.inconclusive').waitFor();
  for (const event of ['experiment.started', 'timeline.running', 'timeline.passed', 'timeline.failed', 'timeline.inconclusive']) assert.ok(events.includes(event), `Missing real lifecycle event: ${event}`);
  assert.deepEqual(errors, []);
  await page.reload();
  await page.getByRole('button', { name: /Experiment Archive/ }).click();
  await page.getByRole('button').filter({ hasText: exploration.id.slice(0, 8) }).click();
  await page.locator('.react-flow__node').filter({ hasText: 'The butterfly effect' }).click();
  await page.getByLabel('Search timelines').fill('no-such-timeline');
  await page.getByRole('status').filter({ hasText: 'No timelines match these filters.' }).waitFor();
  await page.getByRole('button', { name: 'Clear timeline filters' }).click();
  await page.getByRole('button', { name: 'Failures only' }).click(); assert.equal(await page.locator('.timeline-node').count(), 1);
  await page.getByRole('button', { name: 'Failures only' }).click();
  // The redesigned shell must keep its navigation and evidence controls functional.
  const loadedRecords: Experiment[] = await (await fetch(`${services.origin}/api/experiments`)).json();
  assert.equal(await page.locator('.metric-card').count(), 4);
  assert.equal(await page.locator('.metric-card').first().locator('strong').innerText(), loadedRecords.length.toLocaleString());
  const graphBounds = await page.locator('.graph-panel').boundingBox();
  const inspectorBounds = await page.locator('.inspector').boundingBox();
  assert.ok(graphBounds && inspectorBounds && inspectorBounds.x - graphBounds.x - graphBounds.width >= 16, 'Desktop inspector must be detached from the workspace');
  for (const name of ['Activity', 'Run Output', 'Artifacts', 'Console']) {
    const tab = page.getByRole('tab', { name, exact: true });
    await tab.click();
    assert.equal(await tab.getAttribute('aria-selected'), 'true');
    assert.ok((await page.getByRole('tabpanel').innerText()).trim().length > 0);
  }
  await page.getByRole('tab', { name: 'Console', exact: true }).press('ArrowRight');
  assert.equal(await page.getByRole('tab', { name: 'Activity', exact: true }).getAttribute('aria-selected'), 'true');
  await page.getByRole('tab', { name: 'Activity', exact: true }).press('ArrowLeft');
  await page.getByLabel('Filter console records').fill('no-such-console-line');
  await page.getByRole('tabpanel').getByText('No recorded lines match this filter.').waitFor();
  await page.getByLabel('Filter console records').fill('');
  await page.getByRole('button', { name: 'Close timeline inspector' }).click();
  assert.equal(await page.locator('.inspector').count(), 0);
  await page.getByRole('button', { name: 'Open timeline inspector' }).click();
  await page.getByRole('complementary', { name: 'Timeline inspector' }).waitFor();
  for (const [name, heading] of [['Bugs', 'Observed failures'], ['Reports', 'Execution reports'], ['Settings', 'Shape the next experiment.'], ['Overview', 'Recorded experiments']]) {
    await page.getByRole('navigation', { name: /navigation/ }).getByRole('button', { name, exact: true }).click();
    await page.getByRole('heading', { name: heading, exact: true, level: 2 }).waitFor();
  }
  await page.getByRole('button', { name: 'Multiverse Explorer', exact: true }).click();
  await page.screenshot({ path: join(root, 'docs/screenshots/completion-explorer.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await delay(400);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Mobile workspace must not overflow horizontally');
  assert.ok(await page.locator('.react-flow').evaluate(canvas => canvas.getBoundingClientRect().height >= 300), 'Mobile graph viewport must have a nonzero usable height');
  assert.equal(await page.locator('.react-flow__node').first().evaluate(node => {
    const nodeBounds = node.getBoundingClientRect();
    const canvasBounds = document.querySelector('.graph-canvas')!.getBoundingClientRect();
    const viewportBounds = document.querySelector('.react-flow')!.getBoundingClientRect();
    return nodeBounds.right > canvasBounds.left && nodeBounds.left < canvasBounds.right && nodeBounds.bottom > viewportBounds.top && nodeBounds.top < viewportBounds.bottom;
  }), true, 'Mobile graph must retain visible nodes after resizing');
  await page.screenshot({ path: join(root, 'docs/screenshots/completion-mobile.png'), fullPage: true });
  const measurement = {
    recordedAt: new Date().toISOString(), environment: { node: process.version, platform: platform(), os: release(), cpu: cpus()[0]?.model, browser: browser.version() },
    seed: exploration.config.seed, sampleSize: 1, durationMs: Date.now() - started,
    experimentId: exploration.id, replayId: replay.id, fixedId: fixed.id,
    analysisId: analysis.id, analysis, healing, persistentHealing: persistent,
    mcpVerification: { client: 'official SDK / Codex local acceptance; not Kiro', tools: mcpTools, protocolErrors: mcpErrors, analysisId: mcpAnalysis!.id, healingId: mcpHealing!.id },
    lifecycleEvents: [...new Set(events)],
    workspaceChecks: ['persisted KPI count', 'detached desktop inspector', 'four console evidence tabs', 'console filtering', 'inspector close and reopen', 'overview bugs reports settings navigation', 'no mobile horizontal overflow'],
    matrix: exploration.timelines.map(t => ({ id: t.id, faults: t.faults, status: t.status, durationMs: t.durationMs, snapshot: t.snapshot, failureSignature: t.failureSignature })),
    replay: { signatureMatched: replay.timelines[0]?.failureSignature === failure.failureSignature, attempts: 1 },
    verification: { status: fixed.timelines[0]?.status, orderCount: fixed.timelines[0]?.snapshot?.orderCount },
    checks: ['actual browser matrix', 'disconnect interception', '503 interception', 'graph selection', 'comparison dialog', 'signature replay', 'fixed replay', 'atomic server idempotency', 'capture action evidence', 'artifact downloads', 'sanitized report', 'queued cancellation', 'in-flight latency cancellation', 'archive selection', 'mobile graph visibility', 'zero UI page errors', 'per-action state and screenshot references', 'earliest semantic divergence', 'partition/complement real minimization', 'persisted analysis matrix', 'investigation graph highlighting', 'healing dashboard', 'resolved fixed-variant classification', 'persistent vulnerable-variant classification', 'all eleven MCP tools via SDK', 'live lifecycle transitions', 'keyboard node selection', 'filtered empty state'],
    limitations: 'One sample. No statistical confidence or general causal claim. Fixed variant is preimplemented, not an AI repair.',
  };
  await mkdir(join(root, 'docs/experiments'), { recursive: true });
  await writeFile(join(root, 'docs/experiments/COMPLETION_ACCEPTANCE.json'), JSON.stringify(measurement, null, 2));
  console.log(JSON.stringify(measurement, null, 2));
} finally {
  progress.close(); await browser.close(); await services.close();
}
