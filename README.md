# AlternateOS

**Counterfactual Software Testing Platform**  
Every decision creates a new timeline.  
Explore. Break. Understand. Heal.

AlternateOS explores how controlled changes in execution conditions affect a real browser journey. The implemented local vertical slice runs QuantumCart, introduces faults with Playwright, evaluates observed backend state, and preserves evidence for comparison and replay.

This is an executable foundation for the Kiroween Frankenstein concept, **not the completed hackathon submission**. Counterfactual minimization, functional MCP integration, and authentic Kiro feature development remain required work. See [development status](DEVELOPMENT_STATUS.md) and [Kiro handoff](docs/submission/KIRO_HANDOFF.md).

![Actual browser-tested AlternateOS workspace](docs/screenshots/explorer.png)

## Install and run

Requires Node.js **24.13+ in the 24.x series**, npm 11+, and a Chromium download. No API key or LLM is required. From this directory:

```sh
npm ci
npm run browser:install
npm run build
npm start
```

Open **http://127.0.0.1:4310**. QuantumCart is **http://127.0.0.1:4311**. Use `127.0.0.1` exactly; Host validation intentionally rejects `localhost`. All services bind to loopback. Stop with Ctrl+C. `PORT` and `DEMO_PORT` can override the default ports. A `.env` file is a reference only; the app does not load it automatically.

The initial development environment blocked pnpm symlinks and pnpm 12 also overflowed its stack. npm successfully installed and ran all verification. `package-lock.json` is the tested installation lock. `pnpm-workspace.yaml` defines the package layout. The generated `pnpm-lock.yaml` was validated offline across ten workspace projects using pnpm 9.15.9; a full pnpm installation remains unverified in this sandbox. Do not mix package managers in an existing `node_modules` directory.

For development with hot reload, run `npm run dev` in one terminal, then `npm run dev:web` in another, and open http://127.0.0.1:5173. The API serves a built web bundle; rebuild it when using port 4310 after frontend changes.

### Restricted Windows sandbox

The implementation session installed Chromium under the sibling `work/playwright-browsers` directory because the normal user cache was not writable. In that same restricted environment, set `PLAYWRIGHT_BROWSERS_PATH` to the absolute path of that directory before `npm start` or `npm run test:e2e`. On an ordinary machine, the default `npm run browser:install` works with the standard browser cache. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can explicitly select a compatible local Chromium binary; the pinned browser is preferred.

## Demonstrate the vertical slice

1. Select the default four interventions, seed 2026, and budget 6. Click **Run experiment**.
2. Observe the actual baseline and single-fault executions, followed by the response-delay/repeated-click pair.
3. Select **The butterfly effect** node. Inspect the order count, failed invariant, screenshot, network evidence, and trace.
4. Click **Compare timelines**, choosing the baseline or a single-fault execution.
5. Click **Replay original**. The saved journey, fault set, and seed are reused in a fresh browser context after a fixture reset.
6. Select the reproduced failure and click **Verify fixed demo variant**. The preimplemented server-idempotent fixture is executed. This is fix verification, not an AI-generated code repair.
7. Use **Experiment Archive** to return to any stored run. The UI labels these as recorded evidence.

Each run resets synthetic target data. The fixture session identifier is fresh per browser execution. Browser scheduling is not guaranteed deterministic. The seed identifies the deterministic candidate configuration; the current enumerator uses no randomness.

## Implemented features

- Validated manual journey builder: navigate, click, fill, wait for element, verify text, capture.
- Immutable journey copies in experiments and persisted journey versions.
- Bounded breadth-first generation, stable canonical configuration hashes, and duplicate intervention removal.
- Four real scoped faults: checkout response latency, request disconnection, injected HTTP 503, and a delayed repeated click.
- Declarative equality, maximum, minimum, and existence checks over authorized fixture state; PASS/FAIL/UNKNOWN/ERROR classification.
- Sequential Playwright contexts, fixture reset, 90-second experiment deadline, cancellation, and twelve-timeline API cap.
- SQLite project/journey/experiment/timeline persistence, crash recovery marking, structured errors, and WebSocket progress.
- Searchable graph, failure filter, pan/zoom, minimap, inspection, side-by-side evidence comparison, reports, and downloadable traces.
- Replay of a saved timeline and single-timeline verification against the labeled fixed demo variant.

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

The acceptance script starts its own loopback services on ports 24310/24311, executes the browser workflow, verifies the observed matrix and replay signature, checks the fixed variant and server idempotency, downloads evidence, tests cancellation, and captures desktop/mobile screenshots. It writes actual observations to [LAST_ACCEPTANCE.json](docs/experiments/LAST_ACCEPTANCE.json). It adds recorded runs to `data/`, which is ignored by Git. Unit/property/security/integration tests use isolated temporary databases.

See [benchmark interpretation](docs/experiments/BENCHMARKS.md). A single demo sample is not a general performance benchmark or statistical causal proof.

## Kiro and MCP

Kiro IDE 1.5.37 was found locally. No feature was implemented through Kiro in this session. [KIRO_USAGE.md](docs/submission/KIRO_USAGE.md) records this explicitly. Draft specifications and steering are ready under `.kiro/`. The MCP server is deliberately reserved for Kiro and **is not implemented**. No MCP tools or communication are claimed to work.

The handoff contains verified [official MCP configuration guidance](https://kiro.dev/docs/mcp/configuration/) and [hook guidance](https://kiro.dev/docs/hooks/types/). Configure and verify a real server only after implementing the MCP spec. Hook recipes are instructions rather than untested executable hook definitions.

## Security and limitations

Local developer tool only. No authentication and no public hosting. Only the built-in hardcoded loopback target is executable; no arbitrary target URL or user code is accepted. Browser requests to other origins are aborted. Fixture reset uses an ephemeral internal token. Artifact routes accept only generated timeline identifiers and fixed filenames. Evidence uses synthetic data; network headers and bodies are not logged. Do not adapt this tool to real credentials without a separate redaction and retention design.

The fixture is shared, so execution is serial. SQLite stores aggregate JSON evidence in indexed relational project/experiment/timeline rows; the full proposed relational model is not yet implemented. The UI returns the most recent 100 experiments. There is no automatic artifact retention. Explicit capture actions record authorized state snapshots at their execution point; a final snapshot and screenshot are taken after the journey settles. Automatic snapshots after every action and accurate earliest-divergence analysis are not implemented. `navigate` always opens the controlled fixture root.

No external projects, environment-variable editor, browser recorder, generalized invariant studio, automatic minimization, MCP tools, full regression dashboard, public demo, Docker deployment, or CI workflow is implemented. See [remaining P0 tasks](DEVELOPMENT_STATUS.md).

Licensed under [MIT](LICENSE).


