# Architecture — product extension and preserved executable slice

## Public account/API adapter — 5 December 2026

The new Vercel function calls the same Express application without opening a socket. It requires PostgreSQL, a persistent master key and an exact HTTPS origin; the local runtime continues to bind to loopback. Browser execution is explicitly unavailable in this serverless mode until the isolated worker and distributed scheduling are implemented. PostgreSQL stores shared rate-limit windows; the existing UI polling path handles serverless updates. Google identity subjects attach to existing accounts through account_identities, not a parallel auth system. PrivateArtifacts reuses artifact_registry and ownership-protected artifact routes with bounded uploads and operator-driven retention. Bucket credentials/activation and a production retention schedule are pending. These changes have not received new tests at the owner's request. See ../deployment/PUBLIC_ACCOUNTS.md.

## Async database adapter and actual Supabase API verification — 5 December 2026

The existing Store and WorkspaceData business methods now await one SqlDatabase interface. SqliteDatabase serializes asynchronous operations and retains transaction ownership; PostgresStatements uses the shared PostgreSQL transaction owner, parameter binding and fixed internal SQL adaptation. No browser-supplied SQL is accepted. Account sessions, target authorization and engine persistence consumers use the same async methods. Engine admission remains serial and cancellation is checked again after persisting a running status. Local regression and full browser acceptance passed after the conversion.

The API supports explicit PostgreSQL selection while preserving SQLite by default. The actual Supabase Store and in-process HTTP API checks passed against the private schema after preserve_record_order. This proves server API persistence, not remote browser execution or completed Vercel readiness. Public distributed admission, leases/recovery, private artifact storage and browser VM control remain pending.

## Landing and managed-database preparation — 4 December 2026

The root route renders ProductLanding without requiring an API health request. ProductGate and the original workspace load lazily for application routes; main.tsx is the entry and workspace-app.tsx retains the prior workspace body. One optional landing-motion module owns GSAP/ScrollTrigger and desktop Lenis, with reduced-motion/native-scroll fallbacks and complete cleanup. Original SVG explanation state is separate from actual execution records; the product showcase labels an authentic historical capture. See LANDING_DESIGN.md.

The owner's existing Supabase project is linked in supabase/config.toml. PostgreSQL migrations mirror the existing Store's logical tables in a private alternateos schema with RLS and revoked frontend access. The server-only pg verifier enforces project-bound connection parameters, pinned provider CA, verified TLS and read-only schema inspection. Its real connection passed. The runtime Store/WorkspaceData remain native SQLite; no async adapter, distributed queue or remote worker is claimed. The preserved engine and local auth were not duplicated or silently switched. Public rollout still needs the migration, worker and ingress gates in ../deployment/SUPABASE_SETUP.md.

## Workspace onboarding and target approval — 4 December 2026

The existing ProductGate now hosts personal Overview/Projects/activity/integrations/account navigation. One ConnectionMethods component supplies the four cards in both workspace and native modal. The same project dashboard remains the testing destination. New/existing project selection is held in the wizard until successful authorization and connectivity validation; it never uses Settings as the initial onboarding step.

Migration 10 adds one missing responsibility, `target_authorizations`, to the same SQLite store, uniquely keyed by account and origin. Requests are account-scoped and do not contact unapproved targets. Only the trusted local `manage-targets.ts` operator CLI records approval/rejection/revocation. TargetPolicy merges existing server-configured grants with approved persisted decisions and applies the same owner, origin, network, DNS-pinning and redirect checks. The HTTP API cannot approve requests or accept forged status/owner fields. Existing grants remain compatible; no user environment-variable editing is required. Operator DB access uses `recover:false`; application startup retains interruption recovery.

The new pre-creation validation endpoint invokes the existing pinned HTTP transport. An actual successful HTTP response produces an encrypted, account-bound five-minute proof containing server-generated project/environment IDs and the validated environment/repository snapshot. Existing POST /projects commits it transactionally through existing project/environment/repository queries. Its generated IDs make duplicate submission idempotent. Revoked grants or expired/cross-account proofs are rejected. Scenarios, execution results and the testing engine are not duplicated.

GitHub uses the existing OAuth/App and repository APIs; the wizard displays the actual selected branch head and verifies it again at connection validation. Arbitrary commit selection/source execution is not offered. Upload stays unavailable. An optional owner-configured demo URL is disclosed only to an account with an appropriate exact grant and requires explicit project creation. Live GitHub and configured owner-demo acceptance still need owner resources. See ../deployment/PRODUCT_SETUP.md and ../experiments/ONBOARDING_VERIFICATION.md.

## Authenticated product architecture — 4 December 2026

This section supersedes the original fixture-only scope below without discarding its verified implementation. Normal API startup creates ProductContext and TargetPolicy, extends the same SQLite store, and does not start/import the demo listener. Internal fixture mode is explicit. The frontend ProductGate separates public/auth pages, personal All Projects/activity/account/integrations, and the existing project testing workspace.

Migration 9 adds identity/workspace/session/token/environment/GitHub/OAuth/repository-association records and project owner/archive metadata. Scenarios reuse journeys; experiments/timelines/analysis/healing/artifact records remain in their existing tables. Every product request resolves its authenticated account, then checks project ownership; browser-provided project/scenario IDs select scope only. Legacy ownerless records are neither deleted nor assigned to a new account. The owner-scoped timeline query serves artifacts/reports without a capped history scan.

Product execution stores immutable owner, project, scenario, environment/version, journey, rules and config snapshots. The existing engine serializes a bounded FIFO across projects, with cancellation, shutdown/restart interruption, three active/queued jobs per account and 200 execution records per rolling day. Switching the UI project cannot modify queued target snapshots. Backend data reset is application-owned, not implicit. Replay, minimization and healing use the same execution entry point and quotas. Healing can select an owned updated environment while retaining the original fault/rule contract.

One browser context per timeline, with product Chromium sandbox required. TargetPolicy binds an administrator grant to account UUID/exact origin. Public HTTPS IPv4 DNS answers are checked and pinned into Node HTTP/TLS requests, preserving TLS hostname validation; numeric local grants require explicit approval. Shared transport fulfills browser requests from the approved origin with bounded methods/body/responses/requests/deadlines, rejects redirects, and applies existing scoped network faults. Service workers, WebSockets and popups are blocked. Application-layer routing does not replace an OS egress firewall for hostile targets.

The shared BrowserRule/BrowserState contract connects actual DOM, pathname, console counts, network observations and selected primitive JSON adapter fields to the existing invariant evaluator. Per-action screenshots/structured observations feed the same comparison function in UI/MCP. Generic signatures incorporate original rule context and failed expected/observed values to prevent unrelated failure matching. Product raw traces are disabled; known secrets and form values are masked/redacted. Arbitrary source execution and assertion JavaScript remain unavailable.

Authentication uses salted scrypt, hashed expiring session/token records, HttpOnly SameSite cookies, and per-session CSRF. GitHub App state/PKCE/browser/account binding, encrypted user/refresh tokens, authorized installation/repository/branch metadata, and revocation remain externally unverified. The local recorder shares target transport and saves reviewed scenarios, not another execution engine.

API additions implement account/workspace/project configuration, not a parallel testing API. Existing experiment/replay/analysis/healing/report/artifact routes are owner-scoped. WebSocket upgrades authenticate; every emitted update rechecks session validity and account/project ownership. The original eleven MCP tools propagate private bearer credentials and selected project/scenario IDs, then use those same routes. Official SDK stdio schema discovery passed; new live API/browser round trips are blocked by the environment.

See ../deployment/PRODUCT_SETUP.md for migration, environment variables, exact Windows instructions and recommended isolated deployment. No public-origin/reverse-proxy runtime contract or verified disposable worker infrastructure exists. Current engine/browser/network acceptance is blocked; compilation and HTTP-in-process tests are not the full product readiness gate. Historical architecture below describes the retained regression mode.

Status: original Codex foundation plus preserved genuine Kiro contributions, with remaining local spec completion implemented by Codex on 1 December 2026.

## Runtime boundaries

One Node process hosts the API, WebSocket feed, and a separate loopback HTTP listener for QuantumCart. Seven used packages contain contracts, persistence, candidate generation, invariant evaluation, browser execution, orchestration, and analysis/healing. There are no unused placeholder microservices or packages. Applications and packages import source TypeScript through explicit relative boundaries, run by tsx and bundled by Vite. A root dependency lock avoids per-package dependency drift.

The web app never executes tests itself. Validated API requests pass to one sequential engine. Each timeline resets the controlled fixture using a process-only token, creates a new browser context, intercepts authorized checkout traffic, replays the saved journey, waits for pending fixture operations to settle, reads authorized state, and evaluates declarative assertions. Context disposal removes all interceptors. Screenshots and Playwright traces are stored under `data/artifacts/<generated-timeline-id>/`. API responses carry safe relative artifact URLs.

## Persistence

Migration 1 creates projects, journeys, experiments, and timelines with foreign keys, JSON validity checks, and indexes on experiment and failure signature. The experiment document snapshots config, invariant definitions, journey version/content, and observations. Timeline rows support future query expansion. A transaction updates both aggregate and per-timeline records. Restarted queued/running executions are marked error/inconclusive, never completed. Existing migrations 2–7 add analysis, healing, invariant snapshot, artifact, result, and editable-rule tables. Migration 8 widens the existing artifact registry for action screenshots without losing old rows. Live saves now register analysis/result/action artifact evidence in those same tables; no parallel schema was added.

## Explicit decisions

| Decision | Reason | Consequence |
|---|---|---|
| Node 24 native SQLite, no Drizzle | Small verified local slice, no native addon build | Node 24 is required; SQLite API may emit an experimental warning |
| npm-tested installation | Sandbox denied pnpm symlinks; pnpm 12 stack overflowed | npm lock is authoritative for this environment; intended pnpm workspace configuration remains |
| React + custom CSS + React Flow | Functional graph and distinctive visual system without unused libraries | No Tailwind, shadcn, Query, Zustand, or Motion dependency |
| Serial execution, shared reset fixture | Browser contexts do not isolate backend state | Concurrency is exactly one, even across API replay calls |
| Explicit finite deterministic enumeration | Reproducible baseline/singles/pairs without an RNG | Seed persisted and hashed; it does not alter ordering |
| Bounded action evidence plus final state | Ordered comparison without process snapshots | Twenty action boundaries at most; missing/reordered evidence remains inconclusive |
| Fixed preimplemented fixture | Verify evidence against a code change | Never label variant switching as automatic repair |
| Existing Kiro work preserved; Codex completes remaining local tasks | User reports exhausted Kiro credits | SDK verification is distinct from a genuine Kiro investigation |

## Trust and scope

Host and Origin checks protect loopback APIs from untrusted web pages and DNS rebinding. The browser has a fixed numeric loopback origin; route interception aborts cross-origin traffic. All experiment inputs use strict Zod object schemas. There is no arbitrary eval, command execution, target URL, shell tool, or public endpoint. No staging-target authorization workflow exists yet. See the threat model for residual risks.

## Module map

The React workspace retains one experiment collection and one selected experiment/timeline in `main.tsx`. Its existing journey, invariant, analysis, comparison, and healing workflows remain connected to the same API routes. `components/workspace.tsx` derives KPI summaries and renders the console and stored timeline lists; it introduces no alternate result store or backend endpoints. Console tabs expose saved lifecycle, action, artifact, and timeline evidence. Navigation labels map to the original archive and healing views, with the existing run configuration moved into Settings. The floating inspector uses the same selected timeline as the graph and console. Layout and color tokens remain in the single application stylesheet; no UI library or font download was added.

- `apps/web`: workspace, graph, builder, comparison, archive, evidence inspection.
- `apps/api`: REST validation, same-origin policy, safe artifacts, WebSocket and lifecycle.
- `apps/demo-commerce`: synthetic checkout fixture, deliberately vulnerable guard, atomic fixed idempotency ledger.
- `packages/shared-types`: runtime schemas, immutable record contracts, baseline definitions.
- `packages/scenario-generator`: normalized hashing and bounded candidate generation.
- `packages/invariant-engine`: evidence classification and violation signatures.
- `packages/browser-runner`: real execution, interception, lifecycle, capture.
- `packages/core-engine`: orchestration, limits, cancellation, progress.
- `packages/database`: migration and transactional persistence.

`apps/mcp-server` and `packages/analysis-engine` already exist from genuine Kiro work and were extended in place. One shared replay helper now drives analysis/healing; one pure comparison function serves React and MCP. Investigation ownership is serialized across child experiments. The final acceptance uses a separate `data/completion` database and never rewrites the original evidence database.
