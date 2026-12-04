/**
 * MCP server integration tests.
 *
 * Uses the official @modelcontextprotocol/sdk Client over a real stdio transport,
 * spawning the server as a child process and verifying:
 *   - Tools are listed with correct schemas (additionalProperties: false on all)
 *   - Core tools return valid structured data from the live API
 *   - Invalid inputs are rejected with error responses
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServices } from '../../apps/api/src/main.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

import { toolText } from '../helpers/mcp.ts';

describe('MCP stdio server', () => {
  let services: Awaited<ReturnType<typeof startServices>>;
  let client: Client;
  let transport: StdioClientTransport;
  let directory: string;

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'alternateos-mcp-test-'));
    services = await startServices({ fixture: true, port: 24400, demoPort: 24401, dataRoot: directory });

    // Invoke Node directly so stdio transport does not require a platform shell.
    const tsxBin = join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const serverEntry = join(ROOT, 'apps', 'mcp-server', 'src', 'index.ts');
    transport = new StdioClientTransport({
      command: process.execPath,
      args: [tsxBin, serverEntry],
      env: { ...process.env, ALTERNATEOS_API_URL: services.origin },
    });
    client = new Client({ name: 'test-client', version: '1.0.0' }, { capabilities: {} });
    await client.connect(transport);
  }, 30000);

  afterAll(async () => {
    // Cancel any experiment that may still be running so that engine.close() doesn't block.
    try {
      const records = await (await fetch(`${services.origin}/api/experiments`)).json() as Array<{ id: string; status: string }>;
      for (const r of records) {
        if (r.status === 'running' || r.status === 'queued') {
          await fetch(`${services.origin}/api/experiments/${r.id}/cancel`, { method: 'POST' });
        }
      }
    } catch { /* best-effort */ }
    await client.close().catch(() => undefined);
    await services?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  }, 60000);

  it('lists all eleven required tools', async () => {
    const result = await client.listTools();
    const names = result.tools.map(t => t.name).sort();
    expect(names).toEqual([
      'analyze_butterfly_effect',
      'compare_timelines',
      'create_scenario',
      'execute_timeline',
      'generate_timelines',
      'get_experiment_status',
      'get_failed_timelines',
      'get_failure_report',
      'list_projects',
      'reproduce_bug',
      'verify_fix',
    ]);
  });

  it('tool schemas have additionalProperties: false', async () => {
    const result = await client.listTools();
    for (const tool of result.tools) {
      const schema = tool.inputSchema as { additionalProperties?: boolean };
      expect(schema.additionalProperties).toBe(false);
    }
  });

  it('list_projects returns the authorized QuantumCart project', async () => {
    const result = await client.callTool({ name: 'list_projects', arguments: {} });
    const project = JSON.parse(toolText(result)) as { id: string; name: string };
    expect(project.id).toBe('quantumcart');
    expect(project.name).toBe('QuantumCart');
  });

  it('generate_timelines enumerates without executing', async () => {
    const result = await client.callTool({
      name: 'generate_timelines',
      arguments: { seed: 2026, budget: 4, depth: 1 },
    });
    const data = JSON.parse(toolText(result)) as { timelines: unknown[] };
    expect(data.timelines.length).toBeGreaterThan(0);
    expect(data.timelines.length).toBeLessThanOrEqual(4);
  });

  it('create_scenario creates an experiment', async () => {
    const result = await client.callTool({
      name: 'create_scenario',
      arguments: { seed: 9999, budget: 2, depth: 0 },
    });
    const experiment = JSON.parse(toolText(result)) as { id: string; status: string };
    expect(typeof experiment.id).toBe('string');
    expect(experiment.id.length).toBeGreaterThan(0);
    expect(['queued', 'running', 'completed', 'cancelled']).toContain(experiment.status);
    // Cancel immediately so the engine is free for the next test.
    await fetch(`${services.origin}/api/experiments/${experiment.id}/cancel`, { method: 'POST' }).catch(() => undefined);
  });

  it('get_experiment_status returns stored experiment data', async () => {
    // Wait for any in-progress experiment (from prior test) to finish before creating
    // a new one, since the shared fixture enforces serial execution.
    let expId: string | undefined;
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      const statusCheck = await client.callTool({
        name: 'create_scenario',
        arguments: { seed: 1111, budget: 1, depth: 0 },
      }).catch((err: Error) => err);
      if (statusCheck instanceof Error) {
        if (statusCheck.message.includes('EXECUTION_CONFLICT')) {
          await new Promise(r => setTimeout(r, 300));
          continue;
        }
        throw statusCheck;
      }
      expId = (JSON.parse(toolText(statusCheck)) as { id: string }).id;

      const statusResult = await client.callTool({
        name: 'get_experiment_status',
        arguments: { experimentId: expId },
      });
      const data = JSON.parse(toolText(statusResult)) as { id: string };
      expect(data.id).toBe(expId);

      // Cancel the running experiment so afterAll doesn't block waiting for the browser.
      await fetch(`${services.origin}/api/experiments/${expId}/cancel`, { method: 'POST' });
      return;
    }
    throw new Error('Timed out waiting for engine to become available');
  }, 60000);

  it('rejects invalid experimentId (non-UUID)', async () => {
    await expect(client.callTool({
      name: 'get_experiment_status',
      arguments: { experimentId: 'not-a-uuid' },
    })).rejects.toThrow();
  });

  it('rejects extra unknown arguments to list_projects', async () => {
    await expect(client.callTool({
      name: 'list_projects',
      arguments: { inject: 'evil' },
    })).rejects.toThrow();
  });
});
