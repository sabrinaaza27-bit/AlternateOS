# Architecture — initial executable slice

Status: Codex foundation implemented; Kiro feature phases pending.

## Runtime boundaries

One Node process hosts the API, WebSocket feed, and a separate loopback HTTP listener for QuantumCart. Six used packages contain contracts, persistence, candidate generation, invariant evaluation, browser execution, and orchestration. There are no unused placeholder microservices or packages. Applications and packages import source TypeScript through explicit relative boundaries, run by tsx and bundled by Vite. A root dependency lock avoids per-package dependency drift.

The web app never executes tests itself. Validated API requests pass to one sequential engine. Each timeline resets the controlled fixture using a process-only token, creates a new browser context, intercepts authorized checkout traffic, replays the saved journey, waits for pending fixture operations to settle, reads authorized state, and evaluates declarative assertions. Context disposal removes all interceptors. Screenshots and Playwright traces are stored under `data/artifacts/<generated-timeline-id>/`. API responses carry safe relative artifact URLs.

## Persistence

Migration 1 creates projects, journeys, experiments, and timelines with foreign keys, JSON validity checks, and indexes on experiment and failure signature. The experiment document snapshots config, invariant definitions, journey version/content, and observations. Timeline rows support future query expansion. A transaction updates both aggregate and per-timeline records. Restarted queued/running executions are marked error/inconclusive, never completed. The full proposed normalized schema is a Kiro migration task.

## Explicit decisions

| Decision | Reason | Consequence |
|---|---|---|
| Node 24 native SQLite, no Drizzle | Small verified local slice, no native addon build | Node 24 is required; SQLite API may emit an experimental warning |
| npm-tested installation | Sandbox denied pnpm symlinks; pnpm 12 stack overflowed | npm lock is authoritative for this environment; intended pnpm workspace configuration remains |
| React + custom CSS + React Flow | Functional graph and distinctive visual system without unused libraries | No Tailwind, shadcn, Query, Zustand, or Motion dependency |
| Serial execution, shared reset fixture | Browser contexts do not isolate backend state | Concurrency is exactly one, even across API replay calls |
| Explicit finite deterministic enumeration | Reproducible baseline/singles/pairs without an RNG | Seed persisted and hashed; it does not alter ordering |
| Final authorized state and screenshot | Smallest evidence-complete vertical slice | No intermediate browser/backend snapshot restoration or per-step state comparisons |
| Fixed preimplemented fixture | Verify evidence against a code change | Never label variant switching as automatic repair |
| Kiro owns analysis/MCP expansion | User explicitly reserves substantive Kiro work | No minimization or MCP completion claims |

## Trust and scope

Host and Origin checks protect loopback APIs from untrusted web pages and DNS rebinding. The browser has a fixed numeric loopback origin; route interception aborts cross-origin traffic. All experiment inputs use strict Zod object schemas. There is no arbitrary eval, command execution, target URL, shell tool, or public endpoint. No staging-target authorization workflow exists yet. See the threat model for residual risks.

## Module map

- `apps/web`: workspace, graph, builder, comparison, archive, evidence inspection.
- `apps/api`: REST validation, same-origin policy, safe artifacts, WebSocket and lifecycle.
- `apps/demo-commerce`: synthetic checkout fixture, deliberately vulnerable guard, atomic fixed idempotency ledger.
- `packages/shared-types`: runtime schemas, immutable record contracts, baseline definitions.
- `packages/scenario-generator`: normalized hashing and bounded candidate generation.
- `packages/invariant-engine`: evidence classification and violation signatures.
- `packages/browser-runner`: real execution, interception, lifecycle, capture.
- `packages/core-engine`: orchestration, limits, cancellation, progress.
- `packages/database`: migration and transactional persistence.

Kiro should add a package only when a substantive implementation needs it. `apps/mcp-server` and `packages/analysis-engine` are intentionally absent until that work begins.
