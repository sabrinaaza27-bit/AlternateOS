import { z } from 'zod';

export const faultSchema = z.enum(['latency', 'repeat-action', 'disconnect', 'api-failure']);
export type Fault = z.infer<typeof faultSchema>;
export const stepSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
  type: z.enum(['navigate', 'click', 'fill', 'wait', 'verify-text', 'capture']),
  target: z.string().max(160).optional(),
  value: z.string().max(300).optional(),
  timeout: z.number().int().min(100).max(5000).default(3000),
  interventionPoint: z.boolean().default(false),
}).strict().superRefine((s, ctx) => {
  if (['click', 'fill', 'wait', 'verify-text'].includes(s.type) && !s.target)
    ctx.addIssue({ code: 'custom', message: 'This action requires a data-testid target.' });
  if (['fill', 'verify-text'].includes(s.type) && s.value === undefined)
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
export const invariantSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,50}$/),
  name: z.string().min(1).max(100),
  path: z.enum(['orderCount', 'stock', 'totalCharged', 'completed']),
  operator: z.enum(['eq', 'lte', 'gte', 'exists']),
  expected: z.union([z.number().finite(), z.boolean()]),
  severity: z.enum(['critical', 'high', 'medium']).default('high'),
}).strict();
export type Invariant = z.infer<typeof invariantSchema>;
export const runSchema = z.object({
  seed: z.number().int().min(0).max(2147483647).default(2026),
  budget: z.number().int().min(1).max(12).default(6),
  depth: z.number().int().min(0).max(2).default(2),
  faults: z.array(faultSchema).max(4).default(['latency', 'repeat-action', 'disconnect', 'api-failure']),
  variant: z.enum(['vulnerable', 'fixed']).default('vulnerable'),
}).strict();
export type RunConfig = z.infer<typeof runSchema>;
export const snapshotSchema = z.object({ orderCount: z.number(), stock: z.number(), totalCharged: z.number(), completed: z.boolean() });
export type Snapshot = z.infer<typeof snapshotSchema>;
export interface InvariantResult { id: string; name: string; status: 'PASS' | 'FAIL' | 'UNKNOWN' | 'ERROR'; expected: number | boolean; observed?: number | boolean; severity: string }
export interface NetworkEvent { method: string; path: string; status: number | null; durationMs: number; error?: string }
export interface ExecutionStep { actionId: string; type: string; status: 'PASS' | 'ERROR'; durationMs: number; observation?: string; snapshot?: Snapshot }
export interface Timeline {
  id: string; experimentId: string; parentTimelineId: string | null; scenarioHash: string;
  faults: Fault[]; seed: number; status: 'queued' | 'running' | 'passed' | 'failed' | 'inconclusive' | 'cancelled';
  durationMs: number; snapshot?: Snapshot; network: NetworkEvent[]; consoleErrors: string[];
  steps: ExecutionStep[]; invariants: InvariantResult[]; failureSignature: string | null;
  screenshot?: string; trace?: string; error?: string;
}
export interface Experiment {
  id: string; projectId: string; config: RunConfig; journey: Journey; invariants: Invariant[];
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'error';
  createdAt: string; finishedAt?: string; timelines: Timeline[]; sourceTimelineId?: string;
}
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
