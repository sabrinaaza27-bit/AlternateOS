import { PrivateArtifacts } from './artifacts.ts';
import { ProductContext } from './workspace.ts';
import { ingress } from './ingress.ts';
import { TargetPolicy, targetGrants, type TargetTransport } from '../../../packages/browser-runner/src/targets.ts';
import type { TargetGrant } from '../../../packages/shared-types/src/product.ts';
import { browserRuleSchema } from '../../../packages/shared-types/src/product.ts';
import { HttpError, digest } from './auth.ts';
import express from 'express';
import { createServer, type Server } from 'node:http';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { lstat } from 'node:fs/promises';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import { runSchema, journeySchema, faultDefinitions, invariantSchema, type Timeline } from '../../../packages/shared-types/src/index.ts';
import { Store } from '../../../packages/database/src/index.ts';
import { PostgresDatabase } from '../../../packages/database/src/postgres.ts';
import { Engine } from '../../../packages/core-engine/src/index.ts';
import { BrowserRunner } from '../../../packages/browser-runner/src/index.ts';
import { ButterflyAnalyzer, TimelineHealer } from '../../../packages/analysis-engine/src/index.ts';
import { artifactName, timelineIdPattern, maintainArtifacts, defaultArtifactPolicy, redact, type ArtifactPolicy } from '../../../packages/browser-runner/src/security.ts';

export interface ServiceOptions { serverless?:boolean; database?:'sqlite'|'postgres'; targetTransport?: TargetTransport; listen?: boolean; fixture?: boolean; targetGrants?: TargetGrant[]; root?: string; port?: number; demoPort?: number; dataRoot?: string; artifactPolicy?: ArtifactPolicy; rateLimit?: { reads: number; writes: number; windowMs: number } }
export async function startServices(options: ServiceOptions = {}) {
  const root = options.root ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
  const port = options.port ?? Number(process.env.PORT ?? 4310);
  const demoPort = options.demoPort ?? Number(process.env.DEMO_PORT ?? 4311);
  const serverless=options.serverless===true;
  const boundary=ingress(port,serverless),origin=boundary.origin;
  const fixture = options.fixture ?? process.env.ALTERNATEOS_INTERNAL_FIXTURE === '1';
  const database=options.database??process.env.ALTERNATEOS_DATABASE??'sqlite';
  if(!['sqlite','postgres'].includes(database))throw new Error('ALTERNATEOS_DATABASE must be sqlite or postgres.');
  if(database==='postgres'&&fixture)throw new Error('Supabase persistence cannot host the unauthenticated internal fixture.');
  if(serverless&&(database!=='postgres'||fixture||options.listen!==false))throw new Error('Serverless ingress requires private PostgreSQL, no fixture, and no listening socket.');
  const policy = new TargetPolicy(options.targetGrants ?? targetGrants(process.env.ALTERNATEOS_TARGETS),options.targetTransport);
  const fixtureToken = randomBytes(32).toString('hex');
  const dataRoot = options.dataRoot ?? process.env.ALTERNATEOS_DATA_DIR ?? join(root, 'data');
  const artifactRoot = join(dataRoot, 'artifacts');
  const artifactPolicy = options.artifactPolicy ?? defaultArtifactPolicy;
  await maintainArtifacts(artifactRoot, artifactPolicy);
  const demo = fixture ? await (await import('../../demo-commerce/src/index.ts')).createDemo(demoPort, fixtureToken) : undefined;
  const store = (await Store.open(join(dataRoot, 'alternateos.sqlite'), { fixture,...(database==='postgres'?{postgres:new PostgresDatabase(process.env)}:{}) }));
  const privateArtifacts=database==='postgres'&&process.env.SUPABASE_SERVICE_ROLE_KEY?new PrivateArtifacts(store,process.env.SUPABASE_SERVICE_ROLE_KEY,process.env.SUPABASE_PROJECT_REF??''):undefined;
  const engine = new Engine(store, new BrowserRunner({target:fixture?`http://127.0.0.1:${demoPort}`:undefined,artifactRoot,fixtureToken:fixture?fixtureToken:undefined,artifactPolicy,publishArtifacts:privateArtifacts?async(experiment,timeline,directory)=>{if(!experiment.ownerId)throw new Error('Evidence requires an owner.');await privateArtifacts.publish(experiment.ownerId,timeline.id,directory);}:undefined,
    resolveTarget:async experiment=>{if(!experiment.ownerId||!experiment.environment||!(await store.workspace.owns(experiment.ownerId,experiment.projectId,false)))throw new Error('Execution ownership was revoked.');const current=(await store.workspace.environments(experiment.projectId)).find(e=>e.id===experiment.environment!.id);if(!current?.executionConsent||current.grantId!==experiment.environment.grantId)throw new Error('Target execution consent was revoked.');return policy.pin(experiment.ownerId,experiment.environment.grantId,experiment.environment.url);}}),fixture?{}:{queueLimit:8});
  const product=fixture?undefined:new ProductContext(store,engine,policy,dataRoot,origin,artifactRoot);
  if(product)product.privateArtifacts=privateArtifacts;
  const analyzer = new ButterflyAnalyzer(engine);
  const healer = new TimelineHealer(engine);
  const app = express();
  const shutdown = new AbortController();
  let investigation: Promise<unknown> | undefined;
  const investigate = async <T,>(work: (signal: AbortSignal) => Promise<T>): Promise<T> => {
    const job = work(AbortSignal.any([shutdown.signal, AbortSignal.timeout(120000)]));
    investigation = job;
    try { return await job; } finally { investigation = undefined; }
  };
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    if (req.headers.host !== boundary.host) { res.status(403).json({ error: { code: 'HOST_REJECTED', message: 'Use the configured application URL.' } }); return; }
    if (req.headers.origin && !boundary.allowedOrigins.includes(req.headers.origin)) {
      res.status(403).json({ error: { code: 'ORIGIN_REJECTED', message: 'Untrusted origin.' } }); return;
    }
    if(req.path.startsWith('/api/'))res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'${serverless?'':' ws://127.0.0.1:*'}; script-src 'self'; frame-ancestors 'none'; base-uri 'none'`);
    if(serverless)res.setHeader('Strict-Transport-Security','max-age=31536000');
    next();
  });
  app.use(express.json({ limit: '48kb' }));
  if(serverless)app.use('/api',async(req,res,next)=>{
    try{
    // Shared atomic windows prevent horizontally scaled instances from resetting admission counters.
    const now=Date.now(),windowStart=Math.floor(now/60000)*60000;
    const category=req.path.startsWith('/auth/')?'auth':['GET','HEAD'].includes(req.method)?'read':'write';
    const key=digest(`${req.headers['x-vercel-forwarded-for']??req.socket.remoteAddress??'unknown'}:${category}`);
    const row=await store.db.prepare('INSERT INTO rate_limit_windows(key,window_start,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET window_start=excluded.window_start,hits=CASE WHEN rate_limit_windows.window_start=excluded.window_start THEN rate_limit_windows.hits+1 ELSE 1 END RETURNING hits').get(key,windowStart) as {hits:number};
    const maximum=category==='auth'?15:category==='read'?600:60;
    if(row.hits>maximum){res.setHeader('Retry-After',Math.ceil((windowStart+60000-now)/1000));res.status(429).json({error:{code:'RATE_LIMIT',message:'Too many requests. Please try again shortly.'}});return;}
    await store.db.prepare('DELETE FROM rate_limit_windows WHERE window_start<?').run(windowStart-120000);
    next();
    }catch(error){console.error(JSON.stringify({level:'error',event:'api.admission_failed',kind:error instanceof Error?error.name:'unknown'}));res.status(503).json({error:{code:'SERVICE_UNAVAILABLE',message:'Account service is temporarily unavailable. Check its database and server configuration, then try again.'}});}
  });
  const limits = options.rateLimit ?? { reads: 600, writes: 60, windowMs: 60000 };
  let windowStarted = Date.now(); let reads = 0; let writes = 0;
  app.use('/api', (req, res, next) => {
    if (Date.now() - windowStarted >= limits.windowMs) { windowStarted = Date.now(); reads = 0; writes = 0; }
    const mutation = !['GET', 'HEAD'].includes(req.method);
    const count = mutation ? ++writes : ++reads;
    if (count > (mutation ? limits.writes : limits.reads)) {
      res.setHeader('Retry-After', Math.ceil((limits.windowMs - (Date.now() - windowStarted)) / 1000));
      res.status(429).json({ error: { code: 'RATE_LIMIT', message: 'Local execution request limit reached. Retry after the current window.' } }); return;
    }
    if (mutation && investigation && ['/experiments', '/replay', '/analyze', '/heal'].includes(req.path)) {
      res.status(409).json({ error: { code: 'EXECUTION_CONFLICT', message: 'An investigation owns the serial execution slot. Wait for it to finish.' } }); return;
    }
    next();
  });
  const retentionTimer = setInterval(async () => { void maintainArtifacts(artifactRoot, artifactPolicy, (await engine.activeTimelineIds())).catch(() => undefined); }, 60000);
  retentionTimer.unref();
  product?.routes(app);
  if(serverless)app.use('/api',(req,res,next)=>{
    if(req.method==='POST'&&(/^\/experiments(?:\/[^/]+\/cancel)?$/.test(req.path)||['/replay','/analyze','/heal'].includes(req.path))){res.status(503).json({error:{code:'WORKER_UNAVAILABLE',message:'Isolated browser execution is not configured. No experiment has been queued or charged.'}});return;}
    next();
  });
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', mode: fixture ? 'internal-fixture' : 'product', sourceExecution:false,executionAvailable:!serverless,liveUpdates:serverless?'poll':'websocket' }));
  app.get('/api/project', async (req, res) => {if(product){const p=(await product.project(req));const scenarios=(await store.workspace.scenarios(p.id));const scenario=scenarios.find(s=>s.id===req.headers['x-alternateos-scenario'])??scenarios[0];const e=p.environments.find(e=>e.id===scenario?.environmentId);res.json({...p,target:e?.url??'',journey:scenario?.journey,scenario});return;}res.json({ id: 'quantumcart', name: 'QuantumCart', target: `http://127.0.0.1:${demoPort}`, fixtureVersion: 'quantumcart-v1', journey: (await store.journey()) });});
  app.put('/api/journey', async (req, res) => {const journey=journeySchema.parse(req.body);if(product){const scenario=(await product.scenario(req));scenario.journey={...journey,version:scenario.journey.version+1};(await store.workspace.saveScenario(scenario));res.json(scenario.journey);}else res.json((await store.saveJourney(journey)));});
  app.get('/api/invariants', async (req, res) => res.json(product?(await product.scenario(req)).rules:(await store.listInvariants('quantumcart'))));
  app.put('/api/invariants', async (req, res) => {
    if(product){const scenario=(await product.scenario(req));scenario.rules=z.array(browserRuleSchema).max(20).parse(req.body);(await store.workspace.saveScenario(scenario));res.json(scenario.rules);return;}
    const body = z.array(invariantSchema).min(1).max(20).parse(req.body);
    res.json((await store.saveInvariants('quantumcart', body)));
  });
  app.get('/api/experiments', async (req, res) => res.json(product?(await product.list(req)):(await store.list())));
  app.get('/api/experiments/:id', async (req, res) => {
    const record = product?(await product.experiment(req,String(req.params.id))):(await store.get(req.params.id));
    if (!record) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Experiment not found.' } }); return; }
    res.json(record);
  });
  app.post('/api/experiments', async (req, res) => {
    const config = runSchema.parse(req.body);
    if(product){const context=(await product.executionContext(req));res.status(202).json((await engine.create(config,undefined,[],context)));return;}
    const invariants = (await store.listInvariants('quantumcart'));
    res.status(202).json((await engine.create(config, undefined, invariants)));
  });
  app.post('/api/experiments/:id/cancel', async (req, res) => {
    if(product)(await product.experiment(req,String(req.params.id)));
    if (!(await engine.cancel(req.params.id))) { res.status(409).json({ error: { code: 'NOT_RUNNING', message: 'This experiment is not running.' } }); return; }
    res.json({ cancelled: true });
  });
  const replaySchema = z.object({ experimentId: z.string().uuid(), timelineId: z.string().max(90), variant: z.enum(['vulnerable', 'fixed']), environmentId:z.string().uuid().optional() }).strict();
  app.post('/api/replay', async (req, res) => {
    const body = replaySchema.parse(req.body);
    const original = product?(await product.experiment(req,body.experimentId)):(await store.get(body.experimentId));
    const source = original?.timelines.find(t => t.id === body.timelineId);
    if (!source || !original || !['passed', 'failed', 'inconclusive'].includes(source.status)) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'A completed source timeline is required.' } }); return; }
    res.status(202).json((await engine.create({ ...original.config, variant: body.variant, budget: 1 }, { source, experiment: product&&body.environmentId?{...original,environment:(await product.environment(req,original.projectId,body.environmentId))}:original })));
  });
  app.get('/api/artifacts/:id/:name', async (req, res) => {
    if (!timelineIdPattern.test(req.params.id) || !artifactName.test(req.params.name)) {
      res.status(400).json({ error: { code: 'INVALID_ARTIFACT', message: 'Invalid artifact reference.' } }); return;
    }
    if(product&&!(await store.workspace.timelineExperiment((await product.user(req)).id,String(req.params.id))))throw new HttpError(404,'Artifact not found.');
    if(privateArtifacts&&product){
      const bytes=await privateArtifacts.read((await product.user(req)).id,String(req.params.id),String(req.params.name));
      if(!bytes){res.status(404).json({error:{code:'NOT_FOUND',message:'Evidence is unavailable or expired.'}});return;}
      res.setHeader('Content-Type',String(req.params.name).endsWith('.png')?'image/png':'application/zip');
      res.setHeader('Content-Disposition',`inline; filename="${req.params.name}"`);res.send(bytes);return;
    }
    const filename = join(artifactRoot, req.params.id, req.params.name);
    void (async () => {
    const directory = await lstat(join(artifactRoot, req.params.id));
    const file = await lstat(filename);
    if (directory.isSymbolicLink() || file.isSymbolicLink() || !file.isFile()) { res.status(400).end(); return; }
    res.sendFile(filename, error => {
      if (error && !res.headersSent) res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Artifact not found.' } });
    });
    })().catch(() => { if (!res.headersSent) res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Evidence expired, was removed by quota policy, or does not exist.' } }); });
  });
  app.get('/api/reports/:id', async (req, res) => {
    let timeline: Timeline | undefined;
    const experiment = (product?[(await store.workspace.timelineExperiment((await product.user(req)).id,String(req.params.id)))].filter((e):e is NonNullable<typeof e>=>Boolean(e)):(await store.list())).find(e => { timeline = e.timelines.find(t => t.id === req.params.id); return Boolean(timeline); });
    if (!experiment || !timeline) { res.status(404).json({error:{code:'NOT_FOUND',message:'Report not found.'}}); return; }
    if(req.query.format==='json'){res.attachment(`alternateos-${timeline.id}.json`).json({experiment,timeline,limitations:'Observed evidence, not a formal causal claim.'});return;}
    if(req.query.format==='csv'){const cell=(v:unknown)=>'"'+(typeof v==='string'&&/^[=+@\-\t\r]/.test(v)?"'"+v:String(v??'')).replaceAll('"','""')+'"';const lines=[['timeline','status','rule','outcome','expected','observed'],...timeline.invariants.map(i=>[timeline!.id,timeline!.status,i.name,i.status,i.expected,i.observed])];res.attachment(`alternateos-${timeline.id}.csv`).type('text/csv').send(lines.map(row=>row.map(cell).join(',')).join('\r\n'));return;}
    const report = [`# AlternateOS observed failure report`, '', `Experiment: ${experiment.id}`, `Timeline: ${timeline.id}`, experiment.environment ? `Environment: ${experiment.environment.name} / ${experiment.environment.version}` : `Fixture: quantumcart-v1 / ${experiment.config.variant}`, `Seed: ${timeline.seed}`, `Journey version: ${experiment.journey.version}`, `Interventions: ${timeline.faults.join(', ') || 'baseline'}`, `Status: ${timeline.status}`, `Failure signature: ${timeline.failureSignature ?? 'none'}`, '', '## Reproduction', '', 'Start AlternateOS locally, open the recorded experiment, select this timeline, and choose Replay original.', '', '## Journey', ...experiment.journey.steps.map(s => `- ${s.type} ${s.target ?? ''}`), '', '## Observed invariants', ...timeline.invariants.map(i => `- ${i.name}: ${i.status}. Expected ${i.expected}; observed ${i.observed ?? 'unavailable'}.`), '', 'These are recorded observations. They do not establish a source-code root cause or formal causal proof.'];
    res.attachment(`alternateos-${timeline.id}.md`).type('text/markdown').send(report.join('\n'));
  });
  // Fault definitions — public read-only catalog
  app.get('/api/fault-definitions', (_req, res) => res.json(faultDefinitions));
  // Butterfly Effect Analysis
  const analyzeSchema = z.object({
    experimentId: z.string().uuid(),
    timelineId: z.string().max(90),
    budgetLimit: z.number().int().min(2).max(20).default(8),
    reproductionRuns: z.number().int().min(1).max(5).default(2),
  }).strict();
  app.post('/api/analyze', async (req, res) => {
    const body = analyzeSchema.parse(req.body);
    const experiment = product?(await product.experiment(req,body.experimentId)):(await store.get(body.experimentId));
    const timeline = experiment?.timelines.find(t => t.id === body.timelineId);
    if (!experiment || !timeline) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Experiment or timeline not found.' } }); return; }
    if (!timeline.failureSignature) { res.status(422).json({ error: { code: 'NO_SIGNATURE', message: 'Timeline has no failure signature — select a failed timeline.' } }); return; }
    if(product&&engine.busy)throw new HttpError(409,'Wait for queued experiments to finish before investigation.');
    const analysis = await investigate(async signal => {
      const record = await analyzer.analyze(timeline, experiment, { budgetLimit: body.budgetLimit, reproductionRuns: body.reproductionRuns, signal });
      (await store.saveAnalysis(record)); engine.emit('update', { type: 'analysis.completed', experimentId: experiment.id }); return record;
    });
    res.json(analysis);
  });
  app.get('/api/analyses/:id', async (req, res) => {
    const record = (await store.getAnalysis(req.params.id));
    if(record&&product)(await product.experiment(req,record.sourceExperimentId));
    if (!record) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Analysis not found.' } }); return; }
    res.json(record);
  });
  app.get('/api/experiments/:id/analyses', async (req, res) => {if(product)(await product.experiment(req,String(req.params.id)));res.json((await store.listAnalyses(req.params.id)));});
  // Timeline Healing
  const healSchema = z.object({
    experimentId: z.string().uuid(),
    timelineIds: z.array(z.string().max(90)).min(1).max(12),
    variant: z.enum(['vulnerable', 'fixed']).default('fixed'),
    environmentId:z.string().uuid().optional(),
  }).strict();
  app.post('/api/heal', async (req, res) => {
    const body = healSchema.parse(req.body);
    const experiment = product?(await product.experiment(req,body.experimentId)):(await store.get(body.experimentId));
    if (!experiment) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Experiment not found.' } }); return; }
    if (new Set(body.timelineIds).size !== body.timelineIds.length || body.timelineIds.some(id => !experiment.timelines.some(t => t.id === id && ['passed', 'failed', 'inconclusive'].includes(t.status)))) {
      res.status(422).json({ error: { code: 'INVALID_TIMELINES', message: 'Select unique completed timeline IDs from the original experiment.' } }); return;
    }
    if(product&&engine.busy)throw new HttpError(409,'Wait for queued experiments to finish before healing.');
    const environment=product&&body.environmentId?(await product.environment(req,experiment.projectId,body.environmentId)):undefined;
    if(product&&!environment)throw new HttpError(422,'Select an authorized verification environment.');
    const session = await investigate(async signal => {
      const record = await healer.heal(experiment, body.timelineIds, body.variant, signal, environment);
      (await store.saveHealing(record)); engine.emit('update', { type: 'regression.completed', experimentId: experiment.id }); return record;
    });
    res.json(session);
  });
  app.get('/api/healings/:id', async (req, res) => {
    const record = (await store.getHealing(req.params.id));
    if(record&&product)(await product.experiment(req,record.sourceExperimentId));
    if (!record) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Healing session not found.' } }); return; }
    res.json(record);
  });
  app.get('/api/experiments/:id/healings', async (req, res) => {if(product)(await product.experiment(req,String(req.params.id)));res.json((await store.listHealings(req.params.id)));});
  const dist = join(root, 'apps/web/dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => { if (req.path.startsWith('/api/')) res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Unknown API route.' } }); else res.sendFile(join(dist, 'index.html')); });
  }
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    void _next;
    if(error instanceof Error&&error.message==='Target is not approved for this account.'){res.status(403).json({error:{code:'TARGET_REJECTED',message:error.message}});return;}
    if(error instanceof HttpError){res.status(error.status).json({error:{code:'REQUEST_REJECTED',message:error.message}});return;}
    if (error instanceof z.ZodError) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ') } }); return; }
    if (error instanceof Error && (error.message.includes('already running') || error.message.includes('intervention point') || error.message.includes('quota'))) { res.status(409).json({ error: { code: 'EXECUTION_CONFLICT', message: redact(error.message) } }); return; }
    if (error instanceof SyntaxError) { res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } }); return; }
    console.error(JSON.stringify({ level: 'error', event: 'api.error', kind: error instanceof Error ? error.name : 'unknown',...(error instanceof Error?{cause: redact(error.message).slice(0,240)}:{}) }));
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal operation failed. See local server stderr.' } });
  });
  const server = createServer(app);
  const ws = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  const clients = new Map<WebSocket,{request:import('node:http').IncomingMessage;projectId:string|null}>();
  server.on('upgrade', async (req, socket, head) => {
    const wsUrl=new URL(req.url??'/',origin);
    const identity=(await product?.auth.authenticate(req));const projectId=wsUrl.searchParams.get('projectId');
    if(product&&(!identity||projectId&&!(await store.workspace.owns(identity.user.id,projectId)))){socket.destroy();return;}
    if (serverless || wsUrl.pathname !== '/ws' || req.headers.host !== boundary.host || (req.headers.origin && !boundary.allowedOrigins.includes(req.headers.origin))) { socket.destroy(); return; }
    ws.handleUpgrade(req, socket, head, client => { clients.set(client,{request:req,projectId});ws.emit('connection', client, req);client.on('close',()=>clients.delete(client)); });
  });
  engine.on('update', async event => { for (const client of ws.clients) if (client.readyState === WebSocket.OPEN) {
    if(product){const context=clients.get(client),identity=context?(await product.auth.authenticate(context.request)):undefined;if(!identity){client.close(1008,'Session expired');continue;}const record=(await store.get(event.experimentId));if(!record||!(await store.workspace.owns(identity.user.id,record.projectId))||context?.projectId&&context.projectId!==record.projectId)continue;}
    client.send(JSON.stringify(event));
  }});
  if(options.listen!==false)await new Promise<void>((done, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', done); });
  const closeServer = (service: Server) => new Promise<void>((done, reject) => {if(!service.listening){service.closeAllConnections();done();return;} service.close(error => error ? reject(error) : done()); service.closeAllConnections(); });
  return { app, server, engine, store, analyzer, healer, product, policy, origin, close: async () => { clearInterval(retentionTimer); shutdown.abort(); await investigation?.catch(() => undefined); await engine.close(); await product?.recordings.close(); for (const c of ws.clients) c.terminate(); ws.close(); await Promise.all([closeServer(server), ...(demo?[closeServer(demo)]:[])]); (await store.close()); } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if(existsSync('.env'))process.loadEnvFile('.env');
  const services = await startServices();
  console.log(`AlternateOS: ${services.origin}\n${services.product?'Authenticated product workspace; no fixture is started.':'Internal regression fixture mode.'} Build the web app before opening it.`);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void services.close().then(() => process.exit(0)); });
}
