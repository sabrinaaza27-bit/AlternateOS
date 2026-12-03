# AlternateOS

**Counterfactual Software Testing Platform**  
Every decision creates a new timeline.  
Explore. Break. Understand. Heal.

AlternateOS explores how controlled changes in execution conditions affect a real browser journey. The implemented local workflow runs QuantumCart, introduces faults with Playwright, evaluates observed backend state, and preserves evidence for comparison and replay.

The local counterfactual workflow now includes verified minimization, ordered comparison, healing, and all eleven MCP tools. Existing genuine Kiro contributions are preserved; the final credit-exhausted work was performed by Codex. A genuine Kiro MCP investigation remains pending, and competition readiness is not claimed. See [development status](DEVELOPMENT_STATUS.md) and [Kiro handoff](docs/submission/KIRO_HANDOFF.md).

![Actual browser-tested AlternateOS workspace](outputs/alternateos-desktop.png)

The desktop workspace follows the approved dark layout: left navigation, compact project header, persisted KPI cards, branching graph, tabbed execution console, and a detached inspector. The inspector can be closed and reopened, and its detailed invariant evidence expands on demand. On smaller screens, the inspector stacks below the graph and console. Settings contains the existing seed, budget, and intervention controls; Experiments opens the original archive, and Fixes opens the original healing dashboard.

KPI cards summarize the most recent loaded experiment records (the API returns up to 100). Failures counts failed timelines; Reproduced Bugs counts distinct matching failure signatures from saved replays; Verified Fixes counts passing fixed-variant replays with the original fault set and matching journey/invariant definitions. These are recorded observations, not competition claims or counts of automatically generated code repairs. Sparklines show cumulative observations within the loaded records, not invented percentage changes.

## Install and run

Requires Node.js **24.13+ in the 24.x series**, npm 11+, and a Chromium download. No API key or LLM is required. From this directory:

```sh
npm ci
npm run browser:install
npm run build
npm start
```

Open **http://127.0.0.1:4310**. QuantumCart is **http://127.0.0.1:4311**. Use `127.0.0.1` exactly; Host validation intentionally rejects `localhost`. All services bind to loopback. Stop with Ctrl+C. `PORT` and `DEMO_PORT` can override the default ports. A `.env` file is a reference only; the app does not load it automatically.

The configured manager is pnpm 10.30.3. Its existing scripts were used for the final verification without reinstalling dependencies. The initial development environment blocked pnpm symlinks and pnpm 12 also overflowed its stack; npm remains a documented installation alternative. `package-lock.json` is the tested installation lock. `pnpm-workspace.yaml` defines the package layout. The generated `pnpm-lock.yaml` was validated offline across ten workspace projects using pnpm 9.15.9; a full pnpm installation remains unverified in this sandbox. Do not mix package managers in an existing `node_modules` directory.

For development with hot reload, run `npm run dev` in one terminal, then `npm run dev:web` in another, and open http://127.0.0.1:5173. The API serves a built web bundle; rebuild it when using port 4310 after frontend changes.

### Restricted Windows sandbox

The implementation session installed Chromium under the sibling `work/playwright-browsers` directory because the normal user cache was not writable. In that same restricted environment, set `PLAYWRIGHT_BROWSERS_PATH` to the absolute path of that directory before `npm start` or `npm run test:e2e`. On an ordinary machine, the default `npm run browser:install` works with the standard browser cache. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can explicitly select a compatible local Chromium binary; the pinned browser is preferred.

## Demonstrate the integrated workflow

1. In **Settings**, select the default four interventions, seed 2026, and budget 6. Click **Run experiment**.
2. Observe the actual baseline and single-fault executions, followed by the response-delay/repeated-click pair.
3. Select **The butterfly effect** node. Inspect the order count, failed invariant, screenshot, network evidence, and trace.
4. Click **Compare timelines**, choosing the baseline or a single-fault execution.
5. Open **Butterfly Lab**, run the bounded investigation, and inspect its actual counterfactual matrix and reproduction references. The default two-condition case needs six executions for two confirmations per tested configuration.
6. Click **Replay original**. The saved journey, fault set, and seed are reused in a fresh browser context after a fixture reset.
7. Select the reproduced failure and click **Verify fixed demo variant**. The preimplemented server-idempotent fixture is executed. This is fix verification, not an AI-generated code repair.
8. Open **Fixes** (the healing dashboard) to run saved failure verification against fixed or vulnerable variants and view actual classifications.
9. Use **Experiments** (the experiment archive) to return to any stored run. The UI labels these as recorded evidence.

Each run resets synthetic target data. The fixture session identifier is fresh per browser execution. Browser scheduling is not guaranteed deterministic. The seed identifies the deterministic candidate configuration; the current enumerator uses no randomness.

## Implemented features

- Validated manual journey builder: navigate, click, fill, wait for element, verify text, capture.
- Immutable journey copies in experiments and persisted journey versions.
- Bounded breadth-first generation, stable canonical configuration hashes, and duplicate intervention removal.
- Four real scoped faults: checkout response latency, request disconnection, injected HTTP 503, and a delayed repeated click.
- Seven declarative snapshot operators (eq, ne, lt, lte, gt, gte, exists) over authorized fixture state; PASS/FAIL/UNKNOWN/ERROR classification.
- Sequential Playwright contexts, fixture reset, 90-second experiment deadline, cancellation, and twelve-timeline API cap.
- SQLite project/journey/experiment/timeline persistence, crash recovery marking, structured errors, and WebSocket progress.
- Searchable graph, failure filter, pan/zoom, minimap, inspection, side-by-side evidence comparison, reports, and downloadable traces.
- Replay of saved fault sets and persisted, classified healing sessions against labeled fixed/vulnerable variants.
- Partition/complement minimization, repeated exact-signature reproduction, evidence matrix, and honest local-minimal/inconclusive results.
- Bounded per-action state/screenshots and shared UI/MCP earliest observed semantic comparison.
- Eleven official-SDK stdio MCP tools with strict schemas and real execution evidence.
- Rate limits, artifact retention/quota maintenance, redirect rejection, and scoped redaction.

**Reading the results:** `passed` means the configured safety invariants passed. Disconnection and API failure may prevent checkout while still preserving order uniqueness and nonnegative stock. Availability and successful checkout are not configured invariants in this slice.

## Architecture and technology

TypeScript strict mode, React 19, Vite 8, React Flow 13, Express 5, WebSocket, Zod 4, Node SQLite, Playwright, Vitest, and fast-check. Dependency versions are pinned. TypeScript 6 is selected because the current TypeScript ESLint peer range excludes TypeScript 7.

```mermaid
flowchart LR
  Web[React workspace] --> API[Loopback Express API]
  API --> Engine[Sequential bounded orchestrator]
  Engine --> DB[(SQLite records)]
  Engine --> Runner[Playwright context per timeline]
  Runner --> Fixture[QuantumCart resettable fixture]
  Runner --> Evidence[Screenshots and traces]
  Engine --> Invariants[Declarative invariant evaluation]
  API --> WS[WebSocket progress]
  WS --> Web
```

See [architecture and decisions](docs/architecture/ARCHITECTURE.md), [implementation plan](docs/architecture/IMPLEMENTATION_PLAN.md), and [acceptance criteria](docs/architecture/ACCEPTANCE_CRITERIA.md). Small SQL repositories replace Drizzle for this slice; custom CSS replaces Tailwind/shadcn. These are explicit, reversible scope decisions.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

The acceptance script starts its own loopback services on ports 24310/24311, executes the browser workflow, verifies the observed matrix and replay signature, checks the fixed variant and server idempotency, downloads evidence, tests cancellation, and captures desktop/mobile screenshots. It writes new actual observations to [COMPLETION_ACCEPTANCE.json](docs/experiments/COMPLETION_ACCEPTANCE.json), keeping the earlier LAST_ACCEPTANCE.json intact. It stores the integrated demonstration under `data/completion/`, separately from existing project data. To inspect that recorded run after acceptance, set `ALTERNATEOS_DATA_DIR` to the absolute `data/completion` path before starting the API. Runtime data is ignored by Git. Unit/property/security/integration tests use isolated temporary databases.

See [benchmark interpretation](docs/experiments/BENCHMARKS.md). A single demo sample is not a general performance benchmark or statistical causal proof.

## Kiro and MCP

Kiro implemented substantial existing engine, invariant, fixture, MCP, persistence, and healing dashboard work. Its genuine session metadata and usage history are preserved in [KIRO_USAGE.md](docs/submission/KIRO_USAGE.md). Codex completed the remaining local tasks after the user reported 50/50 Kiro credits exhausted. No Kiro AI agent was invoked during that completion.

The existing official-SDK stdio server exposes eleven tools and was verified by the SDK client, including real analysis and fix verification. [Kiro workspace configuration](.kiro/settings/mcp.json) is prepared but disabled; update its two absolute paths if this checkout moves. Start the API before enabling it in a future genuine Kiro session. No secrets or automatic tool approvals are included. See the [future investigation prompt](docs/submission/KIRO_HANDOFF.md) and [separate MCP verification](docs/experiments/COMPLETION_VERIFICATION.md). Existing hooks are preserved; their IDE firing is not claimed.

## Security and limitations

Local developer tool only. No authentication and no public hosting. Only the built-in hardcoded loopback target is executable; no arbitrary target URL or user code is accepted. Browser requests to other origins are aborted. Fixture reset uses an ephemeral internal token. Artifact routes accept only generated timeline identifiers and fixed filenames. Evidence uses synthetic data; network headers and bodies are not logged. Console/error credentials and local paths are redacted, and password inputs are masked in screenshots. Playwright traces remain synthetic-fixture-only evidence; do not use real credentials without a stronger trace-content redaction design.

The fixture is shared, so execution is serial. SQLite stores aggregate JSON evidence in indexed relational project/experiment/timeline rows; the full proposed relational model is not yet implemented. The UI returns the most recent 100 experiments. Artifact files are maintained at startup, periodically, and after execution: seven-day retention and a 256 MiB quota, oldest completed evidence first. Expired references return 404; structured observations remain stored. Explicit capture actions record authorized state snapshots at their execution point; a final snapshot and screenshot are taken after the journey settles. Every supported action now captures bounded state and a masked screenshot. Ordered comparison reports the first observed semantic divergence, or remains inconclusive for missing/reordered evidence; this is not a source-code cause. `navigate` always opens the controlled fixture root.

External/staging projects, environment-secret management, browser recording, generalized DOM/network rule editing, public deployment/authentication, Docker, and CI remain outside this local completion. The six-action journey scope remains unchanged. See [remaining P0 tasks](DEVELOPMENT_STATUS.md).

Licensed under [MIT](LICENSE).


