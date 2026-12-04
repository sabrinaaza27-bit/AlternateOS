import { z } from 'zod';
import type { BrowserRule, BrowserState, Environment } from './product.ts';

export const faultSchema = z.enum(['latency', 'repeat-action', 'disconnect', 'api-failure']);
export type Fault = z.infer<typeof faultSchema>;

// Fault definition: documented contract for each injection type.
export const faultDefinitionSchema = z.object({
  id: faultSchema,
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(400),
  trigger: z.enum(['request-intercept', 'click-action']),
  scope: z.enum(['checkout-route', 'intervention-point']),
  parameters: z.object({ delayMs: z.number().int().min(0).max(10000).optional() }).strict(),
}).strict();
export type FaultDefinition = z.infer<typeof faultDefinitionSchema>;

export const faultDefinitions: FaultDefinition[] = [
  { id: 'latency', name: 'Response Latency', description: 'Delays the checkout API response by 1400 ms, simulating a slow server.', trigger: 'request-intercept', scope: 'checkout-route', parameters: { delayMs: 1400 } },
  { id: 'repeat-action', name: 'Repeated Click', description: 'Clicks the checkout button a second time after 750 ms, simulating an impatient user double-submit.', trigger: 'click-action', scope: 'intervention-point', parameters: {} },
  { id: 'disconnect', name: 'Network Disconnect', description: 'Aborts the checkout request with internetdisconnected, simulating dropped connectivity.', trigger: 'request-intercept', scope: 'checkout-route', parameters: {} },
  { id: 'api-failure', name: 'API Failure (503)', description: 'Fulfills the checkout request with an injected HTTP 503 response, simulating server unavailability.', trigger: 'request-intercept', scope: 'checkout-route', parameters: {} },
];

export const stepSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
  type: z.enum(['navigate', 'click', 'fill', 'select', 'submit', 'wait', 'verify-text', 'capture']),
  locatorMode: z.enum(['testId', 'css']).optional(),
  secretRef: z.string().regex(/^[A-Z][A-Z0-9_]{0,50}$/).optional(),
  target: z.string().max(160).optional(),
  value: z.string().max(300).optional(),
  timeout: z.number().int().min(100).max(5000).default(3000),
  interventionPoint: z.boolean().default(false),
}).strict().superRefine((s, ctx) => {
  if(s.type==='navigate'&&s.value&&/[?&](?:password|token|secret|authorization|api[_-]?key)=/i.test(s.value))ctx.addIssue({code:'custom',message:'Sensitive credentials cannot be stored in navigation URLs.'});
  if(s.type==='fill'&&!s.secretRef&&/password|secret|token|credit.?card|cc-number|cc-csc/i.test(s.target??''))ctx.addIssue({code:'custom',message:'Use an approved secret reference for sensitive inputs.'});
  if (['click', 'fill', 'select', 'submit', 'wait', 'verify-text'].includes(s.type) && !s.target)
    ctx.addIssue({ code: 'custom', message: 'This action requires a data-testid target.' });
  if (['fill', 'select', 'verify-text'].includes(s.type) && s.value === undefined && !s.secretRef)
    ctx.addIssue({ code: 'custom', message: 'This action requires a value.' });
});
export const journeySchema = z.object({
  name: z.string().min(1).max(80),
  version: z.number().int().positive(),
  steps: z.array(stepSchema).min(1).max(20),
}).strict().superRefine((j, ctx) => {
  if (new Set(j.steps.map(s => s.id)).size !== j.steps.length)
    ctx.addIssue({ code: 'custom', message: 'Action IDs must be unique.' });
  if (j.steps[0]?.type !== 'navigate')
    ctx.addIssue({ code: 'custom', message: 'Start the journey with navigate.' });
});
export type Journey = z.infer<typeof journeySchema>;

export const snapshotPathSchema = z.enum(['orderCount', 'stock', 'totalCharged', 'completed']);
export type SnapshotPath = z.infer<typeof snapshotPathSchema>;

export const invariantSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,50}$/),
  name: z.string().min(1).max(100),
  path: snapshotPathSchema,
  operator: z.enum(['eq', 'ne', 'lte', 'gte', 'lt', 'gt', 'exists']),
  expected: z.union([z.number().finite(), z.boolean()]).optional(),
  severity: z.enum(['critical', 'high', 'medium']).default('high'),
  description: z.string().max(400).optional(),
}).strict().superRefine((inv, ctx) => {
  if (inv.operator !== 'exists' && inv.expected === undefined)
    ctx.addIssue({ code: 'custom', message: 'expected is required for non-exists operators.' });
});
export type Invariant = z.infer<typeof invariantSchema>;

export const runSchema = z.object({
  seed: z.number().int().min(0).max(2147483647).default(2026),
  budget: z.number().int().min(1).max(12).default(6),
  depth: z.number().int().min(0).max(2).default(2),
  faults: z.array(faultSchema).max(4).default(['latency', 'repeat-action', 'disconnect', 'api-failure']),
  variant: z.enum(['vulnerable', 'fixed']).default('vulnerable'),
  interventionStepIds: z.array(z.string().regex(/^[a-z][a-z0-9-]{0,39}$/)).optional(),
  faultTarget: z.string().regex(/^\/(?!\/)[^?#]*$/).max(160).optional(),
  latencyMs: z.number().int().min(0).max(3000).optional(),
  repeatDelayMs: z.number().int().min(0).max(1000).optional(),
}).strict();
export type RunConfig = z.infer<typeof runSchema>;

export const snapshotSchema = z.object({ orderCount: z.number(), stock: z.number(), totalCharged: z.number(), completed: z.boolean() });
export type Snapshot = z.infer<typeof snapshotSchema>;

export interface InvariantResult { id: string; name: string; status: 'PASS' | 'FAIL' | 'UNKNOWN' | 'ERROR'; expected?: number | boolean | string; observed?: number | boolean | string | null; severity: string }
export interface NetworkEvent { method: string; path: string; status: number | null; durationMs: number; error?: string; actionId?: string }
export interface ExecutionStep { actionId: string; type: string; status: 'PASS' | 'ERROR'; durationMs: number; observation?: string; snapshot?: Snapshot; browserState?: BrowserState; screenshot?: string; evidenceError?: string }
export interface Timeline {
  id: string; experimentId: string; parentTimelineId: string | null; scenarioHash: string;
  faults: Fault[]; seed: number; status: 'queued' | 'running' | 'passed' | 'failed' | 'inconclusive' | 'cancelled';
  durationMs: number; snapshot?: Snapshot; network: NetworkEvent[]; consoleErrors: string[];
  steps: ExecutionStep[]; invariants: InvariantResult[]; failureSignature: string | null;
  screenshot?: string; trace?: string; error?: string;
  browserState?: BrowserState;
}
export interface Experiment {
  ownerId?: string; scenarioId?: string; environment?: Environment; browserRules?: BrowserRule[];
  id: string; projectId: string; config: RunConfig; journey: Journey; invariants: Invariant[];
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'error';
  createdAt: string; finishedAt?: string; timelines: Timeline[]; sourceTimelineId?: string;
  /** SHA-256 hex digest of the canonical journey JSON, computed at creation time. */
  journeyHash: string;
  /** Version token returned by the demo-commerce fixture on its first reset; set after the first timeline executes. */
  fixtureVersion?: string;
  /** Number of fault combinations that exist at the configured depth without the budget cap. */
  totalPossibleCombinations: number;
  /** Number of timelines actually scheduled (≤ budget, ≤ totalPossibleCombinations). */
  executedCombinations: number;
}

// ---- Extended invariant rule types ----

export const domInvariantSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,50}$/),
  name: z.string().min(1).max(100),
  severity: z.enum(['critical', 'high', 'medium']).default('high'),
  ruleType: z.literal('dom'),
  selector: z.string().min(1).max(200),
  domOperator: z.enum(['present', 'visible', 'text-contains', 'text-equals', 'absent']),
  expected: z.string().optional(),
}).strict();
export type DomInvariant = z.infer<typeof domInvariantSchema>;

export const networkInvariantSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,50}$/),
  name: z.string().min(1).max(100),
  severity: z.enum(['critical', 'high', 'medium']).default('high'),
  ruleType: z.literal('network'),
  pathPattern: z.string().max(100),
  networkOperator: z.enum(['request-count-eq', 'request-count-lte', 'request-count-gte', 'any-status-eq', 'no-errors']),
  expected: z.number().optional(),
}).strict();
export type NetworkInvariant = z.infer<typeof networkInvariantSchema>;

export const crossFieldInvariantSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,50}$/),
  name: z.string().min(1).max(100),
  severity: z.enum(['critical', 'high', 'medium']).default('high'),
  ruleType: z.literal('cross-field'),
  leftPath: snapshotPathSchema,
  rightPath: snapshotPathSchema,
  crossOperator: z.enum(['eq', 'ne', 'lt', 'lte', 'gt', 'gte']),
  multiplier: z.number().optional(),
}).strict();
export type CrossFieldInvariant = z.infer<typeof crossFieldInvariantSchema>;

export type AnyInvariant = Invariant | DomInvariant | NetworkInvariant | CrossFieldInvariant;

export const defaultJourney: Journey = journeySchema.parse({ name: 'Checkout a field notebook', version: 1, steps: [
  { id: 'visit', type: 'navigate' },
  { id: 'add', type: 'click', target: 'add-to-cart' },
  { id: 'checkout', type: 'click', target: 'checkout', interventionPoint: true },
  { id: 'capture', type: 'capture' },
] });
export const defaultInvariants: Invariant[] = [
  { id: 'unique-order', name: 'At most one order per checkout session', path: 'orderCount', operator: 'lte', expected: 1, severity: 'critical' },
  { id: 'nonnegative-stock', name: 'Inventory never becomes negative', path: 'stock', operator: 'gte', expected: 0, severity: 'high' },
];

// ---- Butterfly Effect Analysis types ----

export type AnalysisStatus = 'running' | 'locally-minimal' | 'inconclusive' | 'cancelled' | 'error';

export interface AnalysisAttempt {
  faults: Fault[];
  experimentId: string;
  reproduced: boolean;
  observedSignature: string | null;
  timelineId?: string;
  outcome?: Timeline['status'];
  strategy?: 'reproduction' | 'partition' | 'complement' | 'removal';
}

export interface ButterflyAnalysis {
  id: string;
  sourceTimelineId: string;
  sourceExperimentId: string;
  originalFaults: Fault[];
  targetSignature: string;
  reducedFaults: Fault[] | null;
  removedFaults: Fault[];
  attempts: AnalysisAttempt[];
  reproductionFraction: number;
  budgetUsed: number;
  budgetLimit: number;
  status: AnalysisStatus;
  createdAt: string;
  finishedAt?: string;
  error?: string;
  reproductionSuccesses?: number;
  reproductionAttempts?: number;
}

// ---- Timeline Healing types ----

export type HealingStatus = 'queued' | 'running' | 'completed' | 'cancelled' | 'error';
export type TimelineOutcome = 'resolved' | 'persistent' | 'inconclusive' | 'new-failure';

export interface RegressionResult {
  originalTimelineId: string;
  verificationExperimentId: string;
  verificationTimelineId: string;
  originalSignature: string;
  verificationSignature: string | null;
  outcome: TimelineOutcome;
  originalFaults: Fault[];
  variant: string;
}

export interface HealingSession {
  environment?: Environment;
  id: string;
  sourceExperimentId: string;
  targetTimelineIds: string[];
  variant: 'vulnerable' | 'fixed';
  results: RegressionResult[];
  status: HealingStatus;
  createdAt: string;
  finishedAt?: string;
  resolvedCount: number;
  persistentCount: number;
  inconclusiveCount: number;
  newFailureCount: number;
}
