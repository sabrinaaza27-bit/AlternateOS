/**
 * AlternateOS MCP Server
 *
 * Official @modelcontextprotocol/sdk stdio transport.
 * Stdout carries ONLY MCP protocol JSON — all logging goes to stderr.
 * No arbitrary code execution, shell access, or filesystem writes exposed.
 * All tools operate through the shared engine/API boundary using validated inputs.
 *
 * Start: tsx apps/mcp-server/src/index.ts
 * The server reads ALTERNATEOS_API_URL from the environment (default: http://127.0.0.1:4310).
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { loopbackOrigin } from '../../../packages/browser-runner/src/security.ts';
import { compareTimelines } from '../../../packages/analysis-engine/src/comparison.ts';
import { journeySchema, runSchema, type Experiment } from '../../../packages/shared-types/src/index.ts';
import { browserRuleSchema } from '../../../packages/shared-types/src/product.ts';

const AUTH_HEADERS: Record<string,string> = { ...(process.env.ALTERNATEOS_MCP_TOKEN ? {Authorization:`Bearer ${process.env.ALTERNATEOS_MCP_TOKEN}`} : {}), ...(process.env.ALTERNATEOS_PROJECT_ID ? {'X-AlternateOS-Project':process.env.ALTERNATEOS_PROJECT_ID} : {}), ...(process.env.ALTERNATEOS_SCENARIO_ID ? {'X-AlternateOS-Scenario':process.env.ALTERNATEOS_SCENARIO_ID} : {}) };
const PRODUCT = Boolean(process.env.ALTERNATEOS_MCP_TOKEN);
const PROJECT_ID = process.env.ALTERNATEOS_PROJECT_ID ? z.string().uuid().parse(process.env.ALTERNATEOS_PROJECT_ID) : undefined;
const API_BASE = loopbackOrigin(process.env['ALTERNATEOS_API_URL'] ?? 'http://127.0.0.1:4310');

/** Fetch from the AlternateOS loopback API with Host enforcement. */
async function api(path: string, init?: RequestInit): Promise<unknown> {
  const url = new URL(path, API_BASE);
  if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
    throw new Error('AlternateOS MCP server only connects to the local loopback API.');
  }
  const host = url.host;
  const response = await fetch(url.toString(), {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(125000),
    headers: {
      ...AUTH_HEADERS,
      'Content-Type': 'application/json',
      Host: host,
      ...(init?.headers as Record<string, string> | undefined),
    },
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`API error ${response.status}: ${body.slice(0, 400)}`);
  }
  return response.json();
}

/** Safely convert any value to a compact JSON text block for MCP content. */
function json(value: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}

// ---- Tool input schemas ----

const listProjectsInput = z.object({}).strict();
const createScenarioInput = z.object({
  name:z.string().min(1).max(80).optional(),description:z.string().max(1000).optional(),environmentId:z.string().uuid().optional(),journey:journeySchema.optional(),rules:z.array(browserRuleSchema).max(20).optional(),
  seed: z.number().int().min(0).max(2147483647).optional(),
  budget: z.number().int().min(1).max(12).optional(),
  depth: z.number().int().min(0).max(2).optional(),
  faults: z.array(z.enum(['latency', 'repeat-action', 'disconnect', 'api-failure'])).max(4).optional(),
  variant: z.enum(['vulnerable', 'fixed']).optional(),
}).strict();
const executeInput=z.object({experimentId:z.string().uuid().optional(),config:runSchema.optional()}).strict();
const experimentIdInput = z.object({ experimentId: z.string().uuid() }).strict();
const compareTimelinesInput = z.object({
  experimentId: z.string().uuid(),
  comparisonExperimentId:z.string().uuid().optional(),
  timelineIdA: z.string().max(90),
  timelineIdB: z.string().max(90),
}).strict();
const analyzeInput = z.object({
  experimentId: z.string().uuid(),
  timelineId: z.string().max(90),
  budgetLimit: z.number().int().min(2).max(20).optional(),
  reproductionRuns: z.number().int().min(1).max(5).optional(),
}).strict();
const reproduceBugInput = z.object({
  experimentId: z.string().uuid(),
  timelineId: z.string().max(90),
  variant: z.enum(['vulnerable', 'fixed']).optional(),
  environmentId:z.string().uuid().optional(),
}).strict();
const getFailureReportInput = z.object({ timelineId: z.string().max(90) }).strict();
const verifyFixInput = z.object({
  experimentId: z.string().uuid(),
  timelineIds: z.array(z.string().max(90)).min(1).max(12),
  variant: z.enum(['vulnerable', 'fixed']).optional(),
  environmentId:z.string().uuid().optional(),
}).strict();

// ---- MCP Server definition ----

const server = new Server(
  { name: 'alternateos', version: '0.1.0' },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'list_projects',
      description: 'List authorized AlternateOS projects.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
    {
      name: 'create_scenario',
      description: 'Validate and create a new experiment scenario configuration. Enqueues execution and returns the experiment record.',
      inputSchema: {
        type: 'object',
        properties: {
          seed: { type: 'number', description: 'Deterministic seed (0-2147483647).' },
          budget: { type: 'number', description: 'Maximum timeline count (1-12).' },
          depth: { type: 'number', description: 'Maximum fault combination depth (0-2).' },
          faults: { type: 'array', items: { type: 'string', enum: ['latency', 'repeat-action', 'disconnect', 'api-failure'] } },
          variant: { type: 'string', enum: ['vulnerable', 'fixed'] },
        },
        additionalProperties: false,
      },
    },
    {
      name: 'generate_timelines',
      description: 'Enumerate bounded fault combinations for a given configuration without running them.',
      inputSchema: {
        type: 'object',
        properties: {
          seed: { type: 'number' }, budget: { type: 'number' }, depth: { type: 'number' },
          faults: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    },
    {
      name: 'execute_timeline',
      description: 'Return current status of an experiment (execution is started automatically by create_scenario).',
      inputSchema: {
        type: 'object',
        required: ['experimentId'],
        properties: { experimentId: { type: 'string', description: 'UUID of an experiment.' } },
        additionalProperties: false,
      },
    },
    {
      name: 'get_experiment_status',
      description: 'Read real lifecycle and progress for an experiment.',
      inputSchema: {
        type: 'object',
        required: ['experimentId'],
        properties: { experimentId: { type: 'string' } },
        additionalProperties: false,
      },
    },
    {
      name: 'get_failed_timelines',
      description: 'Return timelines with actual invariant violations from an experiment.',
      inputSchema: {
        type: 'object',
        required: ['experimentId'],
        properties: { experimentId: { type: 'string' } },
        additionalProperties: false,
      },
    },
    {
      name: 'compare_timelines',
      description: 'Compare two saved timeline observations side-by-side.',
      inputSchema: {
        type: 'object',
        required: ['experimentId', 'timelineIdA', 'timelineIdB'],
        properties: {
          experimentId: { type: 'string' },
          timelineIdA: { type: 'string' },
          timelineIdB: { type: 'string' },
        },
        additionalProperties: false,
      },
    },
    {
      name: 'analyze_butterfly_effect',
      description: 'Run the bounded ddmin minimizer on a failed timeline to find a locally minimal fault set that still triggers the same invariant violation.',
      inputSchema: {
        type: 'object',
        required: ['experimentId', 'timelineId'],
        properties: {
          experimentId: { type: 'string' },
          timelineId: { type: 'string' },
          budgetLimit: { type: 'number', description: 'Max engine executions (2-20, default 8).' },
          reproductionRuns: { type: 'number', description: 'Confirmation runs per subset (1-5, default 2).' },
        },
        additionalProperties: false,
      },
    },
    {
      name: 'reproduce_bug',
      description: 'Replay a saved timeline against the same or a different variant and verify signature matching.',
      inputSchema: {
        type: 'object',
        required: ['experimentId', 'timelineId'],
        properties: {
          experimentId: { type: 'string' },
          timelineId: { type: 'string' },
          variant: { type: 'string', enum: ['vulnerable', 'fixed'] },
        },
        additionalProperties: false,
      },
    },
    {
      name: 'get_failure_report',
      description: 'Return sanitized recorded reproduction evidence for a timeline.',
      inputSchema: {
        type: 'object',
        required: ['timelineId'],
        properties: { timelineId: { type: 'string' } },
        additionalProperties: false,
      },
    },
    {
      name: 'verify_fix',
      description: 'Execute regression verification for selected failed timelines against a fixed variant and classify each result as resolved, persistent, inconclusive, or new-failure.',
      inputSchema: {
        type: 'object',
        required: ['experimentId', 'timelineIds'],
        properties: {
          experimentId: { type: 'string' },
          timelineIds: { type: 'array', items: { type: 'string' } },
          variant: { type: 'string', enum: ['vulnerable', 'fixed'] },
        },
        additionalProperties: false,
      },
    },
  ].map(tool=>{
    if(!PRODUCT)return tool;
    const schemas:Record<string,z.ZodType>={create_scenario:createScenarioInput,execute_timeline:executeInput,compare_timelines:compareTimelinesInput,reproduce_bug:reproduceBugInput,verify_fix:verifyFixInput};
    const schema=schemas[tool.name];if(!schema)return tool;
    const description=tool.name==='create_scenario'?'Save a structured scenario for the configured authorized project. Requires name, environmentId, journey and rules.':tool.name==='execute_timeline'?'Execute the selected saved scenario with optional bounded config, or inspect an existing experimentId.':tool.name==='verify_fix'?'Verify original fault sets against an authorized environmentId in the same project.':tool.description;
    const jsonSchema=z.toJSONSchema(schema);
    return {...tool,description,inputSchema:{...jsonSchema,type:'object' as const,properties:jsonSchema.properties??{},additionalProperties:false}};
  }),
}));

server.setRequestHandler(CallToolRequestSchema, async request => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'list_projects': {
      listProjectsInput.parse(args ?? {});
      return json(await api(process.env.ALTERNATEOS_MCP_TOKEN?'/api/projects':'/api/project'));
    }

    case 'create_scenario': {
      const params = createScenarioInput.parse(args ?? {});
      if(PRODUCT){if(!PROJECT_ID)throw new Error('Configure ALTERNATEOS_PROJECT_ID.');const {name,description,environmentId,journey,rules,...config}=params;return json(await api(`/api/projects/${PROJECT_ID}/scenarios`,{method:'POST',body:JSON.stringify({name,description,environmentId,journey,rules,config:runSchema.parse(config)})}));}
      return json(await api('/api/experiments', {method:'POST',body:JSON.stringify(params)}));
    }

    case 'generate_timelines': {
      const params = createScenarioInput.parse(args ?? {});
      const { generate } = await import('../../../packages/scenario-generator/src/index.ts');
      const { runSchema } = await import('../../../packages/shared-types/src/index.ts');
      const project = PRODUCT ? await api('/api/project') as {scenario?:{config:unknown}} : undefined;
      const config = runSchema.parse({...project?.scenario?.config as object,...params});
      return json({ timelines: generate(config), config });
    }

    case 'execute_timeline': {
      const input=executeInput.parse(args??{});
      if(input.experimentId)return json(await api(`/api/experiments/${input.experimentId}`));
      if(!PRODUCT)throw new Error('experimentId is required for the internal fixture client.');
      const selected=await api('/api/project') as {scenario?:{config:unknown}};
      return json(await api('/api/experiments',{method:'POST',body:JSON.stringify(input.config??selected.scenario?.config??{})}));
    }

    case 'get_experiment_status': {
      const { experimentId } = experimentIdInput.parse(args ?? {});
      return json(await api(`/api/experiments/${experimentId}`));
    }

    case 'get_failed_timelines': {
      const { experimentId } = experimentIdInput.parse(args ?? {});
      const experiment = await api(`/api/experiments/${experimentId}`) as { timelines?: Array<{ status: string; failureSignature: string | null }> };
      const failed = (experiment.timelines ?? []).filter(t => t.status === 'failed' && t.failureSignature);
      return json(failed);
    }

    case 'compare_timelines': {
      const { experimentId, timelineIdA, timelineIdB, comparisonExperimentId } = compareTimelinesInput.parse(args ?? {});
      const experiment = await api(`/api/experiments/${experimentId}`) as Experiment;
      const comparison = comparisonExperimentId ? await api(`/api/experiments/${comparisonExperimentId}`) as Experiment : experiment;
      if(comparison.projectId!==experiment.projectId||comparison.journeyHash!==experiment.journeyHash||JSON.stringify(comparison.browserRules??comparison.invariants)!==JSON.stringify(experiment.browserRules??experiment.invariants))throw new Error('Timelines have incompatible projects, journeys, or invariant definitions.');
      const timelines = experiment.timelines ?? [];
      const a = timelines.find(t => t.id === timelineIdA);
      const b = comparison.timelines.find(t => t.id === timelineIdB);
      if (!a || !b) throw new Error('One or both timeline IDs not found in the experiment.');
      return json({ timelineA: a, timelineB: b, comparison: compareTimelines(a, b) });
    }

    case 'analyze_butterfly_effect': {
      const params = analyzeInput.parse(args ?? {});
      return json(await api('/api/analyze', {
        method: 'POST',
        body: JSON.stringify(params),
      }));
    }

    case 'reproduce_bug': {
      const params = reproduceBugInput.parse(args ?? {});
      return json(await api('/api/replay', {
        method: 'POST',
        body: JSON.stringify({
          experimentId: params.experimentId,
          timelineId: params.timelineId,
          variant: params.variant ?? 'vulnerable',
          ...(params.environmentId?{environmentId:params.environmentId}:{}),
        }),
      }));
    }

    case 'get_failure_report': {
      const { timelineId } = getFailureReportInput.parse(args ?? {});
      const host = new URL(API_BASE).host;
      if (!/^[a-f0-9-]{36}-t\d{2}$/.test(timelineId)) throw new Error('Invalid timeline reference.');
      const response = await fetch(`${API_BASE}/api/reports/${timelineId}`, { headers: { Host: host,...AUTH_HEADERS }, redirect: 'error', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error(`Report not found: ${response.status}`);
      const text = await response.text();
      return { content: [{ type: 'text', text }] };
    }

    case 'verify_fix': {
      const params = verifyFixInput.parse(args ?? {});
      return json(await api('/api/heal', {
        method: 'POST',
        body: JSON.stringify({
          experimentId: params.experimentId,
          timelineIds: params.timelineIds,
          variant: params.variant ?? 'fixed',
          ...(params.environmentId?{environmentId:params.environmentId}:{}),
        }),
      }));
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
process.stderr.write('[alternateos-mcp] Server started. Waiting for requests.\n');
