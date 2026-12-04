# Requirements Document

## Introduction

Foundation and execution contracts — requirements

## Glossary

- Timeline: a persisted observed execution.
- Evidence: recorded state, steps, requests, and artifact references.
- Invariant: a declarative expected behavior contract.

## Requirements

**Status**: Revised by Kiro (this session) to reflect the actual implemented codebase. All claims below are grounded in observed source files. Gaps and partial work are stated explicitly.

---

## Observed state of the implementation

The repository is a TypeScript ESM monorepo managed by pnpm workspaces (Node ≥24.13 <25, pnpm 10.30.3). The main scripts are `typecheck`, `lint`, `test`, `build`, `dev`, `mcp`, and `test:e2e`. All packages are co-located under `packages/` and `apps/`; there is no published registry distribution.

### REQ-1: Type-safe strict contracts (observed: fulfilled)

All public types are defined in `packages/shared-types/src/index.ts` using Zod schemas with `.strict()` and `superRefine` cross-field validation. TypeScript strict mode is enforced (`npm run typecheck` reported 0 errors at last verification). The following schemas exist and are enforced at parse time:

- `faultSchema` — four fault IDs: `latency`, `repeat-action`, `disconnect`, `api-failure`
- `faultDefinitionSchema` — documented injection contract per fault ID
- `stepSchema` — six step types with cross-field rules (e.g., `click`/`fill` require a target)
- `journeySchema` — journey with version, unique step IDs, and a required leading `navigate`
- `invariantSchema` — seven operators (`eq`, `ne`, `lte`, `gte`, `lt`, `gt`, `exists`); `expected` required for all except `exists`
- `runSchema` — bounded seed, budget (1–12), depth (0–2), variant (`vulnerable`/`fixed`)
- `snapshotSchema` — four fixture fields: `orderCount`, `stock`, `totalCharged`, `completed`

### REQ-2: Immutable evidence references (observed: partially fulfilled)

Executed experiments are persisted in SQLite with their full `Experiment` document, including the journey version and invariant definitions at run time. Timelines carry `failureSignature` (12-character SHA-256 hex prefix over sorted failing invariant IDs). Artifact files (screenshot, trace) are written to `data/artifacts/<timeline-id>/` with allowlisted filenames. The `sourceTimelineId` field on replay experiments links back to the originating timeline. Mutable re-use of experiment IDs is blocked: the engine rejects concurrent experiments to protect the shared fixture.

**Limitation (inferred)**: Invariant definitions are stored inline in the experiment document, not as separate versioned records. No immutable invariant-history table exists. Journey versions increment on each save but prior versions are not retained.

### REQ-3: Authorization and loopback boundaries (observed: fulfilled)

The API server enforces `Host: 127.0.0.1:<port>` on every request and rejects other origins (allowing only the API's own origin and `http://127.0.0.1:5173` for the Vite dev server). The browser runner routes all navigation exclusively to the loopback demo target and aborts cross-origin requests at the route interceptor. The fixture reset endpoint is protected by a per-process random 32-byte token (`x-alternateos-fixture` header). The MCP server (observed in `apps/mcp-server/src/index.ts`) only connects to `127.0.0.1` or `localhost` and validates all tool inputs with strict Zod schemas.

### REQ-4: Serial execution with shared fixture (observed: fulfilled)

`packages/core-engine/src/index.ts` maintains a single `activeId` and throws if a second experiment is created while one is in progress. All timelines within an experiment execute sequentially. A 90-second hard-abort timer is applied to each experiment. At restart, any experiment found in `running` or `queued` state is marked `error`/`inconclusive` with an explanatory message.

### REQ-5: Invariant evaluation correctness (observed: fulfilled)

`packages/invariant-engine/src/index.ts` implements `evaluate()` and `signature()`. The evaluation rules as observed:

- Missing snapshot → `UNKNOWN` (never fabricated as `PASS`)
- `exists` operator → `PASS` if the field is present (no `expected` needed)
- Non-numeric operands for `lt`/`lte`/`gt`/`gte` → `ERROR`
- Missing `expected` for non-`exists` operators → `ERROR`
- All other cases: compare and return `PASS` or `FAIL`

A failure signature is computed only from `FAIL` results (not `UNKNOWN` or `ERROR`). `UNKNOWN` and `ERROR` produce `inconclusive` timeline status.

### REQ-6: Butterfly Effect Analysis (observed: fulfilled with stated bounds)

`packages/analysis-engine/src/index.ts` exports `ButterflyAnalyzer`. It implements a single-removal ddmin-style minimizer. Each removal attempt runs a real experiment. The analyzer:

- Only counts reproduction when the observed `failureSignature` exactly matches the target
- Respects a `budgetLimit` (default 8, max 20) and an `AbortSignal`
- Reports `locally-minimal` (no single removal still reproduces) or `inconclusive` (budget exhausted)
- Never claims causal proof or global minimality

**Limitation**: Only the single-removal pass is implemented. Partition/complement strategies from FAILURE_MINIMIZATION.md are not yet implemented.

### REQ-7: Timeline Healing / Regression Verification (observed: fulfilled)

`TimelineHealer` in `packages/analysis-engine/src/index.ts` re-executes specified failed timelines against a chosen variant. Each result is classified as `resolved`, `persistent`, `inconclusive`, or `new-failure` based on a comparison of original and verification signatures. All classifications are backed by a real experiment.

### REQ-8: Database persistence (observed: fulfilled)

`packages/database/src/index.ts` uses Node.js built-in `node:sqlite` (not an external ORM). Tables: `projects`, `journeys`, `experiments`, `timelines`, `butterfly_analyses`, `healing_sessions`, `migrations`. WAL mode and foreign keys are enabled. Experiment documents are stored as JSON blobs with `json_valid()` CHECK constraints. Indexes cover `timelines(experiment_id)`, `timelines(signature)`, `butterfly_analyses(source_experiment_id)`, and `healing_sessions(source_experiment_id)`. Two migration version records are inserted idempotently.

**Limitation**: The schema is a hybrid JSON-document store (documents as blobs) rather than a fully normalized relational model. Per-step evidence rows, retention policies, and rate-limit tables do not exist.

### REQ-9: MCP server (observed: implemented; live Kiro integration not yet performed)

`apps/mcp-server/src/index.ts` uses `@modelcontextprotocol/sdk` 1.32.2 with stdio transport. Eleven tools are defined with strict Zod input schemas. All tools call the API over loopback. Stdout carries only MCP protocol frames; diagnostic output goes to stderr. The server has not been activated in a live Kiro IDE session; no live tool-exchange record exists in KIRO_USAGE.md.

### REQ-10: Test coverage (observed: partially fulfilled)

`npm test` (vitest run) reported 67 tests across four files at last verification:

- `tests/unit/engine.test.ts`: 33 tests (fault definitions, all 7 invariant operators, scenario generation, signature stability)
- `tests/unit/analysis.test.ts`: 16 tests (butterfly analysis contracts, healing contracts, invariant reproducibility 500 runs, execution limits 100 runs)
- `tests/integration/services.test.ts`: 10 tests
- `tests/integration/mcp.test.ts`: 8 tests (real stdio MCP round-trips)

Browser acceptance (`npm run test:e2e`) requires a running Chromium install and all services; it was not run in this Kiro session.

---

## What still needs work

The following are not requirements violations — they are known gaps documented here to prevent false claims:

1. No browser acceptance re-run has been performed in this session.
2. Butterfly Analysis UI panel does not exist.
3. Healing session dashboard does not exist in the React UI.
4. Journey actions beyond the six current types are not implemented.
5. Project and invariant management UI is absent.
6. No normalized per-step evidence rows, retention, or rate-limit enforcement.
7. MCP server has not been activated or exercised in a live Kiro IDE session.
8. Kiro hooks are defined as JSON files but have not been verified to fire in a live IDE session.

## Product extension boundary — 4 December 2026

The existing implementation is extended in place for authenticated personal workspaces, independent projects and administrator-approved application targets. Preserve original IDs, requirements, design decisions and historical evidence. This specification’s added product tasks are owned by Codex; actual generic browser/integration acceptance remains pending where unchecked. Shared architecture/security/acceptance contracts and known infrastructure limits are documented in docs/architecture/ARCHITECTURE.md and docs/submission/PRODUCT_REPORT.md. No Kiro execution or metadata is fabricated.
