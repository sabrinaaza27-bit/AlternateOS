import express from 'express';
import { createServer, type Server } from 'node:http';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import { runSchema, journeySchema, type Timeline } from '../../../packages/shared-types/src/index.ts';
import { Store } from '../../../packages/database/src/index.ts';
import { Engine } from '../../../packages/core-engine/src/index.ts';
import { BrowserRunner } from '../../../packages/browser-runner/src/index.ts';
import { createDemo } from '../../demo-commerce/src/index.ts';

export interface ServiceOptions { root?: string; port?: number; demoPort?: number; dataRoot?: string }
export async function startServices(options: ServiceOptions = {}) {
  const root = options.root ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
  const port = options.port ?? Number(process.env.PORT ?? 4310);
  const demoPort = options.demoPort ?? Number(process.env.DEMO_PORT ?? 4311);
  const origin = `http://127.0.0.1:${port}`;
  const fixtureToken = randomBytes(32).toString('hex');
  const dataRoot = options.dataRoot ?? join(root, 'data');
  const artifactRoot = join(dataRoot, 'artifacts');
  const demo = await createDemo(demoPort, fixtureToken);
  const store = new Store(join(dataRoot, 'alternateos.sqlite'));
  const engine = new Engine(store, new BrowserRunner({ target: `http://127.0.0.1:${demoPort}`, artifactRoot, fixtureToken }));
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    if (req.headers.host !== `127.0.0.1:${port}`) { res.status(403).json({ error: { code: 'HOST_REJECTED', message: 'Use the printed loopback URL.' } }); return; }
    if (req.headers.origin && req.headers.origin !== origin && req.headers.origin !== 'http://127.0.0.1:5173') {
      res.status(403).json({ error: { code: 'ORIGIN_REJECTED', message: 'Untrusted origin.' } }); return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://127.0.0.1:*; script-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    next();
  });
  app.use(express.json({ limit: '48kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', mode: 'local-controlled-demo' }));
  app.get('/api/project', (_req, res) => res.json({ id: 'quantumcart', name: 'QuantumCart', target: `http://127.0.0.1:${demoPort}`, fixtureVersion: 'quantumcart-v1', journey: store.journey() }));
  app.put('/api/journey', (req, res) => res.json(store.saveJourney(journeySchema.parse(req.body))));
  app.get('/api/experiments', (_req, res) => res.json(store.list()));
  app.get('/api/experiments/:id', (req, res) => {
    const record = store.get(req.params.id);
    if (!record) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Experiment not found.' } }); return; }
    res.json(record);
  });
  app.post('/api/experiments', (req, res) => res.status(202).json(engine.create(runSchema.parse(req.body))));
  app.post('/api/experiments/:id/cancel', (req, res) => {
    if (!engine.cancel(req.params.id)) { res.status(409).json({ error: { code: 'NOT_RUNNING', message: 'This experiment is not running.' } }); return; }
    res.json({ cancelled: true });
  });
  const replaySchema = z.object({ experimentId: z.string().uuid(), timelineId: z.string().max(90), variant: z.enum(['vulnerable', 'fixed']) }).strict();
  app.post('/api/replay', (req, res) => {
    const body = replaySchema.parse(req.body);
    const original = store.get(body.experimentId);
    const source = original?.timelines.find(t => t.id === body.timelineId);
    if (!source || !original || !['passed', 'failed', 'inconclusive'].includes(source.status)) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'A completed source timeline is required.' } }); return; }
    res.status(202).json(engine.create({ ...original.config, variant: body.variant, budget: 1 }, { source, experiment: original }));
  });
  app.get('/api/artifacts/:id/:name', (req, res) => {
    if (!/^[a-f0-9-]{36}-t\d{2}$/.test(req.params.id) || !['screenshot.png', 'trace.zip'].includes(req.params.name)) {
      res.status(400).json({ error: { code: 'INVALID_ARTIFACT', message: 'Invalid artifact reference.' } }); return;
    }
    res.sendFile(join(artifactRoot, req.params.id, req.params.name), error => {
      if (error && !res.headersSent) res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Artifact not found.' } });
    });
  });
  app.get('/api/reports/:id', (req, res) => {
    let timeline: Timeline | undefined;
    const experiment = store.list().find(e => { timeline = e.timelines.find(t => t.id === req.params.id); return Boolean(timeline); });
    if (!experiment || !timeline) { res.status(404).end(); return; }
    const report = [`# AlternateOS observed failure report`, '', `Experiment: ${experiment.id}`, `Timeline: ${timeline.id}`, `Fixture: quantumcart-v1 / ${experiment.config.variant}`, `Seed: ${timeline.seed}`, `Journey version: ${experiment.journey.version}`, `Interventions: ${timeline.faults.join(', ') || 'baseline'}`, `Status: ${timeline.status}`, `Failure signature: ${timeline.failureSignature ?? 'none'}`, '', '## Reproduction', '', 'Start AlternateOS locally, open the recorded experiment, select this timeline, and choose Replay original.', '', '## Journey', ...experiment.journey.steps.map(s => `- ${s.type} ${s.target ?? ''}`), '', '## Observed invariants', ...timeline.invariants.map(i => `- ${i.name}: ${i.status}. Expected ${i.expected}; observed ${i.observed ?? 'unavailable'}.`), '', 'These are recorded observations. They do not establish a source-code root cause or formal causal proof.'];
    res.attachment(`alternateos-${timeline.id}.md`).type('text/markdown').send(report.join('\n'));
  });
  const dist = join(root, 'apps/web/dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => { if (req.path.startsWith('/api/')) res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Unknown API route.' } }); else res.sendFile(join(dist, 'index.html')); });
  }
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    // Express recognizes an error handler by its four-argument signature.
    void _next;
    if (error instanceof z.ZodError) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ') } }); return; }
    if (error instanceof Error && (error.message.includes('already running') || error.message.includes('intervention point'))) { res.status(409).json({ error: { code: 'EXECUTION_CONFLICT', message: error.message } }); return; }
    if (error instanceof SyntaxError) { res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } }); return; }
    console.error(JSON.stringify({ level: 'error', event: 'api.error', kind: error instanceof Error ? error.name : 'unknown' }));
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal operation failed. See local server stderr.' } });
  });
  const server = createServer(app);
  const ws = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws' || req.headers.host !== `127.0.0.1:${port}` || (req.headers.origin && ![origin, 'http://127.0.0.1:5173'].includes(req.headers.origin))) { socket.destroy(); return; }
    ws.handleUpgrade(req, socket, head, client => ws.emit('connection', client, req));
  });
  engine.on('update', event => { for (const client of ws.clients) if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(event)); });
  await new Promise<void>((done, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', done); });
  const closeServer = (service: Server) => new Promise<void>((done, reject) => { service.close(error => error ? reject(error) : done()); service.closeAllConnections(); });
  return { engine, store, origin, close: async () => { await engine.close(); for (const c of ws.clients) c.terminate(); ws.close(); await Promise.all([closeServer(server), closeServer(demo)]); store.close(); } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const services = await startServices();
  console.log(`AlternateOS: ${services.origin}\nQuantumCart: http://127.0.0.1:${process.env.DEMO_PORT ?? 4311}\nLoopback-only controlled demo. Build the web app with pnpm build first.`);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void services.close().then(() => process.exit(0)); });
}
