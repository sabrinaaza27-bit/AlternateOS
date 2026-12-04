import { describe, it, expect } from 'vitest';
import { mkdtemp, mkdir, writeFile, utimes, access, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import { startServices } from '../../apps/api/src/main.ts';
import { artifactName, loopbackOrigin, maintainArtifacts, redact } from '../../packages/browser-runner/src/security.ts';

describe('resource and authorization boundaries', () => {
  it('rejects unsafe target schemes, credentials, aliases, metadata, and query origins', () => {
    for (const target of ['https://example.com', 'file:///etc/passwd', 'http://169.254.169.254', 'http://localhost:4311', 'http://a:b@127.0.0.1:4311', 'http://127.0.0.1:4311/?target=evil']) expect(() => loopbackOrigin(target)).toThrow();
    expect(loopbackOrigin('http://127.0.0.1:4311')).toBe('http://127.0.0.1:4311');
    for (const filename of ['../secret', 'step-100.png', 'step-01.png.exe', 'trace.zip/../../.env']) expect(artifactName.test(filename)).toBe(false);
    expect(redact('password=demo-secret Authorization: Bearer private-token C:\\private\\credentials.env')).not.toMatch(/demo-secret|private-token|credentials.env/);
  });
  it('enforces retention and quota without removing unrelated files or protected evidence', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'alternateos-retention-'));
    try {
      const old = '00000000-0000-4000-8000-000000000001-t00', recent = '00000000-0000-4000-8000-000000000002-t00';
      for (const id of [old, recent]) { await mkdir(join(directory, id)); await writeFile(join(directory, id, 'trace.zip'), 'x'.repeat(64)); }
      await writeFile(join(directory, 'unrelated.txt'), 'preserve');
      await utimes(join(directory, old), new Date(0), new Date(0));
      const result = await maintainArtifacts(directory, { maxBytes: 80, retentionMs: 86400000 }, [recent]);
      expect(result.removed).toEqual([old]); expect(result.bytes).toBe(64); await access(join(directory, 'unrelated.txt'));
      await expect(maintainArtifacts(directory, { maxBytes: 1, retentionMs: 86400000 }, [recent])).rejects.toThrow('quota');
      const cleared = await maintainArtifacts(directory, { maxBytes: 1, retentionMs: 86400000 }); expect(cleared.bytes).toBe(0);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
  it('rate limits mutations and rejects forged Hosts and origins before execution', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'alternateos-rate-limit-'));
    const services = await startServices({ fixture: true, port: 25500, demoPort: 25501, dataRoot: directory, rateLimit: { reads: 10, writes: 2, windowMs: 60000 } });
    try {
      const forgedHostStatus = await new Promise<number | undefined>((resolve, reject) => {
        const req = request(`${services.origin}/api/health`, { headers: { Host: 'evil.example' } }, response => { response.resume(); resolve(response.statusCode); });
        req.on('error', reject); req.end();
      });
      expect(forgedHostStatus).toBe(403);
      expect((await fetch(`${services.origin}/api/health`, { headers: { Origin: 'null' } })).status).toBe(403);
      for (let i = 0; i < 2; i++) expect((await fetch(`${services.origin}/api/experiments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"targetUrl":"http://169.254.169.254"}' })).status).toBe(400);
      const blocked = await fetch(`${services.origin}/api/experiments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      expect(blocked.status).toBe(429); expect(blocked.headers.get('Retry-After')).toBeTruthy(); expect((await services.store.list())).toHaveLength(0);
    } finally { await services.close(); await rm(directory, { recursive: true, force: true }); }
  });
});
