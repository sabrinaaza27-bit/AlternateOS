import { describe, it, expect } from 'vitest';
import { createServer, type Server } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../../packages/database/src/index.ts';
import { Engine } from '../../packages/core-engine/src/index.ts';
import { BrowserRunner } from '../../packages/browser-runner/src/index.ts';
import { runSchema } from '../../packages/shared-types/src/index.ts';

describe('browser redirect boundaries', () => {
  it('rejects an entire redirect chain before a second hop or external origin is contacted', async () => {
    let externalRequests = 0, secondHops = 0;
    const external = createServer((_req, res) => { externalRequests++; res.end('must not be contacted'); });
    const target = createServer((req, res) => {
      if (req.url === '/__test/reset') { res.setHeader('Content-Type', 'application/json'); res.end('{"fixture":"redirect-security-test"}'); }
      else if (req.url === '/second-hop') { secondHops++; res.writeHead(302, { Location: 'http://127.0.0.1:25601' }); res.end(); }
      else { res.writeHead(302, { Location: '/second-hop' }); res.end(); }
    });
    const listen = (server: Server, port: number) => new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
    const close = (server: Server) => new Promise<void>(resolve => { server.close(() => resolve()); server.closeAllConnections(); });
    const directory = await mkdtemp(join(tmpdir(), 'alternateos-redirect-boundary-'));
    await listen(external, 25601); await listen(target, 25600);
    const store = (await Store.open(join(directory, 'test.sqlite')));
    const engine = new Engine(store, new BrowserRunner({ target: 'http://127.0.0.1:25600', fixtureToken: 'synthetic', artifactRoot: join(directory, 'artifacts') }));
    try {
      const experiment = (await engine.create(runSchema.parse({ budget: 1, depth: 0 })));
      await new Promise<void>((resolve,reject)=>{const update=()=>{void store.get(experiment.id).then(record=>{if(record&&!['queued','running'].includes(record.status)){engine.off('update',update);resolve();}}).catch(reject);};engine.on('update',update);update();});
      expect((await store.get(experiment.id))?.timelines[0]?.status).toBe('inconclusive');
      expect(secondHops).toBe(0); expect(externalRequests).toBe(0);
    } finally { await engine.close(); (await store.close()); await Promise.all([close(target), close(external)]); await rm(directory, { recursive: true, force: true }); }
  });
});
