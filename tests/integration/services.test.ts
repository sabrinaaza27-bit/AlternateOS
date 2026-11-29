import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServices } from '../../apps/api/src/main.ts';
import { Store } from '../../packages/database/src/index.ts';
import { defaultJourney } from '../../packages/shared-types/src/index.ts';

describe('loopback API and persistence', () => {
  let services: Awaited<ReturnType<typeof startServices>>;
  let directory: string;
  beforeAll(async () => { directory = await mkdtemp(join(tmpdir(), 'alternateos-integration-')); services = await startServices({ port: 14310, demoPort: 14311, dataRoot: directory }); });
  afterAll(async () => { await services?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });
  it('returns authorized project and persists journey versions', async () => {
    const project = await (await fetch(`${services.origin}/api/project`)).json();
    expect(project.id).toBe('quantumcart');
    const update = await fetch(`${services.origin}/api/journey`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...project.journey, name: 'Updated journey' }) });
    expect(update.status).toBe(200);
    const saved = await update.json();
    expect(saved.version).toBe(2);
    expect(services.store.journey().name).toBe('Updated journey');
  });
  it.each([{ budget: 99 }, { targetUrl: 'https://example.com' }, { seed: -1 }, { faults: ['shell-command'] }])('rejects unsafe experiment configuration %j', async config => {
    const response = await fetch(`${services.origin}/api/experiments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('VALIDATION_ERROR');
  });
  it('rejects cross-origin mutation', async () => {
    const response = await fetch(`${services.origin}/api/experiments`, { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: '{}' });
    expect(response.status).toBe(403);
  });
  it('rejects unsafe artifact references', async () => {
    const response = await fetch(`${services.origin}/api/artifacts/not-a-timeline/secrets.env`);
    expect(response.status).toBe(400);
  });
  it('requires the process-only fixture reset token', async () => {
    const response = await fetch('http://127.0.0.1:14311/__test/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    expect(response.status).toBe(403);
  });
  it('reports malformed JSON without internal paths', async () => {
    const response = await fetch(`${services.origin}/api/experiments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain(directory);
  });
  it('retains journey versions after closing and reopening the database', () => {
    const path = join(directory, 'reopen.sqlite');
    const first = new Store(path);
    first.saveJourney({ ...defaultJourney, name: 'Persist across restart' });
    first.close();
    const second = new Store(path);
    try { expect(second.journey().name).toBe('Persist across restart'); expect(second.journey().version).toBe(2); }
    finally { second.close(); }
  });
});
