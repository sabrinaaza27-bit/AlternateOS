# Foundation and execution contracts — design

**Status**: Revised by Kiro (this session) to match the actual package layout and source contracts. All structural claims are grounded in observed source files.

---

## Monorepo layout (observed)

```
alternateos/
  packages/
    shared-types/src/index.ts      — All Zod schemas and TypeScript types
    database/src/index.ts          — Store class (node:sqlite, WAL, JSON blob tables)
    core-engine/src/index.ts       — Engine class (serial scheduler, EventEmitter)
    browser-runner/src/index.ts    — BrowserRunner class (Playwright, loopback only)
    invariant-engine/src/index.ts  — evaluate() and signature() pure functions
    scenario-generator/src/index.ts— generate(), scenarioHash(), canonical()
    analysis-engine/src/index.ts   — ButterflyAnalyzer and TimelineHealer classes
  apps/
    api/src/main.ts                — Express HTTP + WebSocket server, startServices()
    web/src/main.tsx               — React UI (Vite, @xyflow/react)
    demo-commerce/src/index.ts     — QuantumCart synthetic fixture (Express)
    mcp-server/src/index.ts        — MCP stdio server (11 tools)
  tests/
    unit/engine.test.ts            — Invariant and scenario unit/property tests (33)
    unit/analysis.test.ts          — Butterfly and healing unit/property tests (16)
    integration/services.test.ts   — API integration tests (10)
    integration/mcp.test.ts        — MCP stdio round-trip tests (8)
  data/
    alternateos.sqlite             — Persistent SQLite database
    artifacts/<timeline-id>/       — screenshot.png, trace.zip per timeline
```

Package manager: pnpm 10.30.3. No internal packages are published to a registry; all imports use relative TypeScript paths (`../../shared-types/src/index.ts`). There is no barrel export, monorepo symlink, or tsconfig `paths` alias — packages reference each other directly.

---

## Package contracts (observed)

### packages/shared-types

Single source of truth for all schemas and interface types. Exports:

- Zod schemas: `faultSchema`, `faultDefinitionSchema`, `stepSchema`, `journeySchema`, `snapshotPathSchema`, `invariantSchema`, `runSchema`, `snapshotSchema`
- Constant data: `faultDefinitions` (4-entry catalog), `defaultJourney`, `defaultInvariants`
- TypeScript interfaces: `InvariantResult`, `NetworkEvent`, `ExecutionStep`, `Timeline`, `Experiment`, `ButterflyAnalysis`, `HealingSession`, `RegressionResult`
- Enum-like types: `Fault`, `FaultDefinition`, `Journey`, `Invariant`, `RunConfig`, `Snapshot`, `SnapshotPath`, `AnalysisStatus`, `HealingStatus`, `TimelineOutcome`

No runtime dependency other than `zod`.

### packages/database

`Store` class. Uses Node.js 24 built-in `node:sqlite` (no third-party driver). Schema is initialized in the constructor with `CREATE TABLE IF NOT EXISTS` statements; no migration runner or separate migration files exist. Document columns store full JSON with `json_valid()` CHECK constraints. The `list()` method returns at most 100 experiments. The `save()` method wraps inserts and timeline upserts in a manual `BEGIN/COMMIT/ROLLBACK` transaction.

Public methods: `journey()`, `saveJourney()`, `save()`, `list()`, `get()`, `saveAnalysis()`, `getAnalysis()`, `listAnalyses()`, `saveHealing()`, `getHealing()`, `listHealings()`, `close()`.

### packages/invariant-engine

Two pure exported functions with no side effects and no I/O:

- `evaluate(invariants, snapshot?)` → `InvariantResult[]` — applies all seven operators; produces `UNKNOWN` for missing snapshot, `ERROR` for type mismatch or missing expected
- `signature(results)` → `string | null` — SHA-256 hex prefix (12 chars) over sorted failing invariant IDs; `null` when no failures

### packages/scenario-generator

Three pure exported functions:

- `generate(config)` → `Fault[][]` — enumerates fault combinations bounded by `config.budget` and `config.depth`; deterministic for a given seed
- `scenarioHash(faults, seed)` → `string` — stable identifier for a fault combination + seed
- `canonical(value)` — internal JSON serialization helper

### packages/core-engine

`Engine extends EventEmitter`. Serializes execution: one experiment at a time (`activeId` guard). Emits `'update'` events with `{ type, experimentId, timestamp }` on every state transition. Applies a 90-second hard abort. At construction time, interrupted experiments in the store are marked `error`/`inconclusive`. Calls `store.save()` on every state change.

`create(config, replay?)` → `Experiment` — builds timeline list, saves to store, starts async run, returns immediately.
`cancel(id)` → `boolean` — fires the AbortController.
`close()` → `Promise<void>` — waits for active run to settle then closes the browser runner.

### packages/browser-runner

`BrowserRunner` class. Launches Chromium (headless) on `start()`. Each `execute()` call:

1. Creates a new browser context (1100×800 viewport, service workers blocked)
2. Resets the fixture via `POST /__test/reset` with the token
3. Starts Playwright tracing
4. Runs all journey steps sequentially, applying fault interceptors at the intervention point
5. Waits for `window.fixtureState().pending === 0`
6. Reads final state via `GET /__test/state`, validates with `snapshotSchema`
7. Calls `evaluate()` and `signature()` to set invariant results and failure signature
8. Takes a full-page screenshot; stops tracing
9. All cross-origin requests are aborted at the route interceptor

Artifact filenames are fixed: `screenshot.png` and `trace.zip`. Redirect responses (3xx) from the target are aborted.

### packages/analysis-engine

**ButterflyAnalyzer**: accepts an `Engine` instance. `analyze(timeline, experiment, options)` runs a bounded single-removal ddmin pass: for each fault in the current set, attempt a run with that fault removed; if the failure signature reproduces, recurse on the smaller set. Budget is consumed per run. Returns `ButterflyAnalysis` with status `locally-minimal`, `inconclusive`, or `error`. Never mutates the original experiment.

**TimelineHealer**: accepts an `Engine` instance. `heal(experiment, timelineIds, variant)` re-executes each specified timeline against the chosen variant. `classifyOutcome()` compares original and verification signatures: null→null = `resolved`, same sig = `persistent`, null mismatch = `new-failure`, otherwise `inconclusive`. Returns `HealingSession` with per-timeline `RegressionResult` entries.

---

## API server (apps/api)

Express 5 HTTP server + WebSocket server (ws 8). Single entry point: `startServices(options?)`.

Security middleware (applied to every request):
- `Host` header must equal `127.0.0.1:<port>`; otherwise 403
- `Origin` must be absent, equal to the API's own origin, or `http://127.0.0.1:5173`; otherwise 403
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, strict CSP set on all responses

**REST endpoints** (observed in source):

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Liveness check |
| GET | `/api/project` | Project metadata and current journey |
| PUT | `/api/journey` | Update journey (Zod-validated) |
| GET | `/api/experiments` | List up to 100 experiments |
| GET | `/api/experiments/:id` | Single experiment |
| POST | `/api/experiments` | Create experiment (runSchema-validated) |
| POST | `/api/experiments/:id/cancel` | Cancel running experiment |
| POST | `/api/replay` | Create single-timeline replay |
| GET | `/api/artifacts/:id/:name` | Serve screenshot.png or trace.zip |
| GET | `/api/reports/:id` | Markdown failure report for a timeline |
| GET | `/api/fault-definitions` | Read-only fault catalog |
| POST | `/api/analyze` | Run butterfly minimization; persists result |
| GET | `/api/analyses/:id` | Single butterfly analysis |
| GET | `/api/experiments/:id/analyses` | All analyses for an experiment |
| POST | `/api/heal` | Run regression verification; persists session |
| GET | `/api/healings/:id` | Single healing session |
| GET | `/api/experiments/:id/healings` | All healing sessions for an experiment |

WebSocket: pushes JSON `{ type, experimentId, timestamp }` update events to all connected clients on every engine state change.

Artifact path validation: `id` must match `/^[a-f0-9-]{36}-t\d{2}$/`; `name` must be `screenshot.png` or `trace.zip`.

---

## MCP server (apps/mcp-server)

`@modelcontextprotocol/sdk` 1.32.2, `StdioServerTransport`. All stdout is protocol frames; stderr carries diagnostic logs. Loopback enforcement: the API base URL is hardcoded to `127.0.0.1`. Tool input schemas use Zod with `additionalProperties: false` (via `.strict()`).

Eleven tools: `list_projects`, `create_scenario`, `generate_timelines`, `execute_timeline`, `get_experiment_status`, `get_failed_timelines`, `compare_timelines`, `analyze_butterfly_effect`, `reproduce_bug`, `get_failure_report`, `verify_fix`.

Each tool makes HTTP calls to the running API server and returns serialized results.

**Live activation status**: The server has not been activated in a live Kiro IDE session. No live tool-exchange evidence is recorded.

---

## Database schema (observed)

SQLite in WAL mode with foreign keys enabled. All tables are created idempotently with `CREATE TABLE IF NOT EXISTS`.

| Table | Key columns | Notes |
|---|---|---|
| `migrations` | `version INTEGER PRIMARY KEY` | Records 1 and 2 inserted on init |
| `projects` | `id TEXT PRIMARY KEY` | One seed row: `quantumcart` |
| `journeys` | `id TEXT, project_id TEXT REFERENCES projects` | JSON doc; `json_valid()` check |
| `experiments` | `id TEXT, project_id TEXT, created_at TEXT` | JSON doc; `json_valid()` check |
| `timelines` | `id TEXT, experiment_id TEXT, status TEXT, signature TEXT` | JSON doc; indexed by `experiment_id` and `signature` |
| `butterfly_analyses` | `id TEXT, source_experiment_id TEXT, source_timeline_id TEXT, status TEXT, created_at TEXT` | JSON doc; indexed by `source_experiment_id` |
| `healing_sessions` | `id TEXT, source_experiment_id TEXT, status TEXT, created_at TEXT` | JSON doc; indexed by `source_experiment_id` |

No separate normalized rows for steps, invariant results, or network events — all are encoded inside the experiment/timeline JSON blob.

---

## Security and threat model (observed)

- Loopback-only: API and MCP server bind to `127.0.0.1`; Host/Origin headers enforced per-request
- Fixture token: 32 random bytes, never logged or exposed through the API
- Route interceptor: browser only fetches from the loopback demo target; cross-origin and redirect responses are aborted
- Artifact allowlist: only `screenshot.png` and `trace.zip` with a strict ID regex are served
- No `eval`, no arbitrary shell execution, no arbitrary JavaScript injection
- MCP server validates all inputs; stdout carries no diagnostic data

---

## Known design gaps (not yet addressed)

1. No fully normalized relational schema — all evidence is in JSON blobs.
2. No per-step evidence rows; retention or rate-limit tables absent.
3. Butterfly Analysis uses single-removal only; partition/complement strategy not implemented.
4. No UI panels for butterfly analysis or healing sessions.
5. Browser acceptance test requires separate Chromium setup and running services; not automated in CI.
6. Kiro hooks defined as JSON but not verified in a live IDE session.
7. MCP server not yet integrated in a live Kiro IDE session.


## Overview

This document preserves the existing specification decisions. Current local completion evidence is in docs/experiments/COMPLETION_VERIFICATION.md.


## Architecture

Extend the existing serial engine, loopback API, browser runner, and React workspace described in docs/architecture/ARCHITECTURE.md. No parallel service replaces them.


## Components and Interfaces

Use the existing shared contracts in packages/shared-types/src/index.ts and the module boundaries described above. Current comparison is shared by the UI and MCP in packages/analysis-engine/src/comparison.ts.


## Data Models

Existing Experiment and Timeline records carry immutable journey/invariant snapshots. ButterflyAnalysis and HealingSession reference supporting executions; normalized evidence uses the existing SQLite tables.


## Error Handling

Unavailable observations remain UNKNOWN/inconclusive. Budget exhaustion, interruption, and unrelated signatures do not justify a successful reproduction or resolution.


## Testing Strategy

Use existing package scripts and relevant unit/property, integration, security, MCP, and real browser acceptance checks. Recorded completion results are in docs/experiments/COMPLETION_VERIFICATION.md.


## Product extension boundary — 4 December 2026

The existing implementation is extended in place for authenticated personal workspaces, independent projects and administrator-approved application targets. Preserve original IDs, requirements, design decisions and historical evidence. This specification’s added product tasks are owned by Codex; actual generic browser/integration acceptance remains pending where unchecked. Shared architecture/security/acceptance contracts and known infrastructure limits are documented in docs/architecture/ARCHITECTURE.md and docs/submission/PRODUCT_REPORT.md. No Kiro execution or metadata is fabricated.
