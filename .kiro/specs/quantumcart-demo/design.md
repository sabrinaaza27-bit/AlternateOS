# Controlled fixture coverage — design

Status: **revised by Kiro (acp-client, 29 November 2026)**. The original two-sentence placeholder was replaced with accurate descriptions of the actual implementation. All file paths and behavioral claims are sourced from code read in this session.

---

## 1. QuantumCart fixture (`apps/demo-commerce/src/index.ts`)

`createDemo(port, internalToken)` returns an Express HTTP server listening on `127.0.0.1:<port>`. The server uses `node:sqlite` (`DatabaseSync`) with an in-memory database; no data persists across restarts.

### Schema (in-memory SQLite)
```
orders     (id INTEGER PRIMARY KEY, session TEXT, amount INTEGER)
idempotency(session TEXT PRIMARY KEY, order_id INTEGER)
```

### Variant toggle
`variant` is a module-level variable (`'vulnerable' | 'fixed'`) initialized to `'vulnerable'`. It is changed only via `POST /__test/reset` with the correct internal token.

### Routes
| Method | Path | Behavior |
|---|---|---|
| `POST` | `/__test/reset` | Validates `x-alternateos-fixture` token; sets variant; deletes all orders and idempotency rows. |
| `GET` | `/__test/state` | Returns `{ orderCount, totalCharged, stock, completed }` derived from live `orders` table. |
| `POST` | `/api/checkout` | Validates session string (`/^[\w-]{1,80}$/`); in `fixed` variant: `BEGIN IMMEDIATE`, lookup idempotency table, return or insert; in `vulnerable` variant: always inserts a new order. |
| `GET` | `/` | Serves an inline HTML page with the checkout button and a 400 ms client-side guard that expires in the vulnerable variant. |

### Idempotency mechanism (fixed variant)
```
BEGIN IMMEDIATE
SELECT order_id FROM idempotency WHERE session = ?
  → if found: use that order_id
  → if not found: INSERT INTO orders; INSERT INTO idempotency
COMMIT
```
On conflict, the transaction rolls back and the error propagates as HTTP 500 (caught by the global error handler). The `PRIMARY KEY` constraint on `idempotency.session` is the atomic uniqueness guarantee.

### Vulnerable behavior
The `idempotency` lookup is skipped entirely. The browser client sets `busy = false` after 400 ms, allowing a second click to issue a new checkout request before the first has resolved or been recorded.

### Security controls on the fixture
- `req.headers.host` must equal `127.0.0.1:<demoPort>` or the request is rejected with HTTP 403.
- Non-GET requests with a cross-origin `Origin` header are rejected with HTTP 403.
- `X-Content-Type-Options: nosniff` is set on all responses.

---

## 2. API integration (`apps/api/src/main.ts`)

`startServices()` calls `createDemo(demoPort, fixtureToken)` before constructing `Engine` and `BrowserRunner`. The `BrowserRunner` is configured with `target: http://127.0.0.1:<demoPort>` and receives the same `fixtureToken` to perform fixture resets between timelines.

The API server exposes the fixture only indirectly through experiment execution; no route forwards arbitrary requests to the demo server. The demo server address is never returned to callers.

---

## 3. Engine execution model for QuantumCart

The default journey (stored in `packages/database/src/index.ts` via `defaultJourney` from `packages/shared-types/src/index.ts`) produces six timelines for the default run configuration:

| Timeline | Faults | Expected status | Key observation |
|---|---|---|---|
| Baseline | none | passed | 1 order, correct amount |
| Latency | `latency` | passed | Delayed network, still single order |
| Repeat action | `repeat-action` | passed | Repeated click, still single order in vulnerable (guard expires) |
| Butterfly scenario | `latency`, `repeat-action` | **failed** | Double order, `orderCount === 2`, two `/api/checkout` entries |
| Disconnect | `disconnect` | passed/inconclusive | Network error observed |
| API failure | `api-failure` | passed/inconclusive | HTTP 503 observed |

Statuses are actual observations from the invariant evaluator; the table represents the expected pattern verified in `tests/e2e/acceptance.ts`.

---

## 4. Verification chain

1. **Unit/property tests** (`tests/unit/engine.test.ts`, `tests/unit/analysis.test.ts`): cover invariant operators, fault definitions, butterfly analysis contracts, healing contracts. 67 tests, 0 failures (last run 29 Nov 2026).
2. **Integration tests** (`tests/integration/services.test.ts`): 10 tests covering API security, journey persistence, fixture reset token enforcement, artifact allowlist, error message sanitization.
3. **E2E acceptance** (`tests/e2e/acceptance.ts`): full browser run with 16 checks, including:
   - `assertion: (await responseA.json()).orderId === (await responseB.json()).orderId` — direct fixture idempotency check with two real HTTP requests.
   - Failure matrix: `get('latency', 'repeat-action').status === 'failed'` and `snapshot.orderCount === 2`.
   - Fixed-variant verification: `fixed.timelines[0].status === 'passed'` and `snapshot.orderCount === 1`.
   - Artifact downloads, sanitized report (`/observed 2/`), cancellation, archive selection, mobile layout.
   - Last run result stored in `docs/experiments/LAST_ACCEPTANCE.json`.

---

## 5. What is not implemented

The following items appear in earlier planning documents but have no corresponding source code:

- Commerce UI beyond the single checkout card (no product list, cart view, or order history).
- Test-state lifecycle controller beyond the two-state `vulnerable`/`fixed` toggle.
- Additional fault types beyond the four defined in `faultDefinitions` (`latency`, `repeat-action`, `disconnect`, `api-failure`).
- Butterfly Analysis React panel (backend `ButterflyAnalyzer` and API routes exist; no UI component).
- Healing session dashboard in the React app (backend `TimelineHealer` and API routes exist; no UI component).

These are tracked in `DEVELOPMENT_STATUS.md` under "Reserved for remaining work", items 4–8.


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
