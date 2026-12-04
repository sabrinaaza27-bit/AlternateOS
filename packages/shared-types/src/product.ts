import { z } from 'zod';
import { domInvariantSchema, networkInvariantSchema, journeySchema, runSchema } from './index.ts';

const ruleBase = { id: z.string().regex(/^[a-z][a-z0-9-]{0,50}$/), name: z.string().min(1).max(100), severity: z.enum(['critical', 'high', 'medium']).default('high') };
export const valueRuleSchema = z.object({ ...ruleBase, ruleType: z.enum(['url', 'console', 'json']), path: z.string().max(160).default(''), operator: z.enum(['eq', 'ne', 'contains', 'lte', 'gte', 'exists']), expected: z.union([z.string().max(300), z.number().finite(), z.boolean()]).optional() }).strict().superRefine((r, ctx) => {
  if (r.ruleType==='json'&&!/^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+){0,7}$/.test(r.path)) ctx.addIssue({code:'custom',message:'Use a bounded JSON field path such as stats.completed.'});
  if (r.operator !== 'exists' && r.expected === undefined) ctx.addIssue({ code: 'custom', message: 'An expected value is required.' });
  if (/password|secret|token|authorization|cookie|credit.?card/i.test(r.path)) ctx.addIssue({ code: 'custom', message: 'Sensitive fields cannot be captured as evidence.' });
});
export const browserRuleSchema = z.union([domInvariantSchema, networkInvariantSchema, valueRuleSchema]).superRefine((r,ctx)=>{if(r.ruleType==='dom'&&r.domOperator.startsWith('text-')&&r.expected===undefined)ctx.addIssue({code:'custom',message:'Text assertions require expected text.'});if(r.ruleType==='network'&&r.networkOperator!=='no-errors'&&r.expected===undefined)ctx.addIssue({code:'custom',message:'Network assertions require an expected number.'});if(r.ruleType==='console'&&r.operator!=='exists'&&typeof r.expected!=='number')ctx.addIssue({code:'custom',message:'Console assertions compare an error count.'});if(r.ruleType==='url'&&r.operator!=='exists'&&typeof r.expected!=='string')ctx.addIssue({code:'custom',message:'URL assertions compare the observed pathname.'});});
export type BrowserRule = z.infer<typeof browserRuleSchema>;
export interface BrowserState { url: string; dom: { selector: string; present: boolean; visible?: boolean; text?: string }[]; values: Record<string, string | number | boolean | null>; consoleErrorCount: number }
export const environmentSchema = z.object({ id: z.string().uuid(), projectId: z.string().uuid(), name: z.string().min(1).max(60), url: z.string().url().max(500), grantId: z.string().min(1).max(80), version: z.string().max(100).default('unversioned'), statePath: z.string().regex(/^\/(?!\/)[^?#]*$/).max(160).optional(), executionConsent: z.boolean().default(false), connectionStatus: z.enum(['unverified', 'connected', 'unavailable']).default('unverified') }).strict();
export type Environment = z.infer<typeof environmentSchema>;
export const scenarioSchema = z.object({ id: z.string().uuid(), projectId: z.string().uuid(), environmentId: z.string().uuid(), name: z.string().min(1).max(80), description: z.string().max(1000).default(''), journey: journeySchema, rules: z.array(browserRuleSchema).max(20), config: runSchema }).strict().superRefine((s, ctx) => {
  if (new Set(s.rules.map(r => r.id)).size !== s.rules.length) ctx.addIssue({ code: 'custom', message: 'Invariant IDs must be unique.' });
});
export type Scenario = z.infer<typeof scenarioSchema>;
export interface RepositoryLink { id: number; fullName: string; branch: string; commit: string; framework: string; installationId: number }
export interface Project { id: string; name: string; archived: boolean; createdAt: string; environments: Environment[]; repository?: RepositoryLink; experimentCount: number; failureCount: number; lastExperimentAt?: string }
export interface Account { id: string; email: string; name: string; workspaceId: string }
export interface TargetGrant { id: string; origin: string; ownerId: string; allowMutations: boolean; allowLoopback?: boolean; secretNames?: string[] }

export const applicationUrlSchema = z.string().url().max(500).superRefine((value, ctx) => {
  let url:URL;
  try{url=new URL(value);}catch{ctx.addIssue({code:'custom',message:'Enter a valid application URL.'});return;}
  if (url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' && (!url.port || url.port === '443') || url.protocol === 'http:' && url.hostname === '127.0.0.1')) {
    ctx.addIssue({code:'custom', message:'Use a final HTTPS application URL, or an approved numeric loopback URL, without credentials, query or fragment.'});
  }
});
export const connectionInputSchema = z.object({
  source: z.enum(['website','github','demo']),
  name: z.string().trim().min(1).max(80),
  projectId: z.string().uuid().optional(),
  url: applicationUrlSchema,
  environmentName: z.string().trim().min(1).max(60),
  version: z.string().max(100).default('unversioned'),
  consent: z.literal(true),
  repositoryId: z.number().int().positive().optional(),
  branch: z.string().min(1).max(200).optional(),
}).strict().superRefine((input, ctx) => {
  if (input.source === 'github' && (!input.repositoryId || !input.branch)) ctx.addIssue({code:'custom',message:'Select an authorized repository and branch.'});
  if (input.source !== 'github' && (input.repositoryId || input.branch)) ctx.addIssue({code:'custom',message:'Repository selection belongs to the GitHub connection workflow.'});
});
export type ConnectionInput = z.infer<typeof connectionInputSchema>;
export interface TargetAuthorization {
  id:string; ownerId:string; origin:string; url:string; purpose:string;
  status:'pending'|'approved'|'rejected'|'revoked'; createdAt:string;
  decision?:string; reviewedAt?:string; grant?:TargetGrant;
}
export interface ConnectionAvailability { sourceUpload:false; demo:{available:boolean;url?:string;name?:string}; }
