# Requirements Document

## Introduction

Controlled fixture coverage — requirements

## Glossary

- Timeline: a persisted observed execution.
- Evidence: recorded state, steps, requests, and artifact references.
- Invariant: a declarative expected behavior contract.

## Requirements

Status: **revised by Kiro (acp-client, 29 November 2026)**. All claims are grounded in observable source files. The original draft was replaced with verified statements.

---

## 1. Fixture correctness

**REQ-1.1 — Idempotency on repeated session key (FULFILLED)**
When `/api/checkout` receives two requests with the same `session` string while the demo runs in `fixed` variant, the server MUST return the same `orderId` for both requests. Implementation: `apps/demo-commerce/src/index.ts` uses `BEGIN IMMEDIATE` transaction + an `idempotency` table with a `PRIMARY KEY` on `session`. The second call finds the existing row and returns its `order_id` without inserting a new order.

**REQ-1.2 — Duplicate-charge vulnerability in vulnerable variant (FULFILLED)**
In `vulnerable` variant, the idempotency guard is disabled: the checkout handler always inserts a new order and sets `busy=false` after 400 ms in the browser client, allowing a second click to race through. This is intentional controlled behavior for the AlternateOS test scenario.

**REQ-1.3 — Fixture reset is process-only (FULFILLED)**
`POST /__test/reset` accepts only requests that include an `x-alternateos-fixture` header matching the random token generated at server startup (`randomBytes(32).toString('hex')`). External callers that do not hold this token receive HTTP 403. Verified in `tests/integration/services.test.ts`: "requires the process-only fixture reset token".

**REQ-1.4 — Host/Origin enforcement on the fixture server (FULFILLED)**
The demo app (`createDemo()`) enforces that `req.headers.host` exactly equals `127.0.0.1:<demoPort>`. Non-GET requests with a cross-origin `Origin` header also receive HTTP 403. This keeps the fixture loopback-only.

---

## 2. AlternateOS engine integration

**REQ-2.1 — Four fault scenarios cover the QuantumCart checkout path (FULFILLED)**
The core-engine executes six timelines for the default QuantumCart journey: baseline, `latency`, `repeat-action`, `latency+repeat-action`, `disconnect`, and `api-failure`. The `latency+repeat-action` combination reproduces the double-charge: `snapshot.orderCount === 2`, two `/api/checkout` network entries. Verified by the e2e acceptance test (`tests/e2e/acceptance.ts`, `get('latency', 'repeat-action')`).

**REQ-2.2 — Fixed-variant verification (FULFILLED)**
The UI exposes a "Verify fixed demo variant" button. Clicking it triggers a replay against `variant: 'fixed'`. The fixed replay must pass with `snapshot.orderCount === 1`. Verified in e2e acceptance: `fixed.timelines[0]?.status === 'passed'` and `fixed.timelines[0]?.snapshot?.orderCount === 1`.

**REQ-2.3 — Atomic idempotency check in acceptance suite (FULFILLED)**
The e2e acceptance script (`tests/e2e/acceptance.ts`) sends two direct `fetch` calls to `/api/checkout` with the same session string `"atomic-idempotency-test"` against the running fixed-variant demo and asserts that both responses return the same `orderId`. This is a real server check, not a mock.

**REQ-2.4 — Failure signature and report (FULFILLED)**
The failed timeline produces a `failureSignature` (SHA-256 of sorted invariant outcomes, first 16 hex chars). The `/api/reports/:id` endpoint returns a sanitized Markdown report containing "observed 2". Verified in e2e acceptance.

---

## 3. Preservation of evidence

**REQ-3.1 — Immutable experiment/journey/fixture references (FULFILLED)**
`Engine.create()` snapshots the full current `Journey` document into the `Experiment.journey` field at creation time. Replay experiments copy the original scenario faults and seed but always use the caller-specified `variant`. Records are upserted but never destructively deleted by normal operation.

**REQ-3.2 — Artifact allowlist (FULFILLED)**
`GET /api/artifacts/:id/:name` only serves files matching the pattern `^[a-f0-9-]{36}-t\d{2}$` for `id` and one of `['screenshot.png', 'trace.zip']` for `name`. Any other reference returns HTTP 400. Verified in `tests/integration/services.test.ts`: "rejects unsafe artifact references".

**REQ-3.3 — KIRO_USAGE.md records actual work (FULFILLED)**
`docs/submission/KIRO_USAGE.md` contains the full record of Kiro-implemented features, test results, changed artifacts, and stated limitations, updated in prior sessions (29 Nov 2026, acp-client).

---

## 4. Out of scope / not yet implemented

The following items appear in earlier drafts or the KIRO_HANDOFF.md but are **not currently implemented**:

| Item | Status |
|---|---|
| Commerce product detail / cart / order history UI views | Not implemented. Only the single checkout card exists in the fixture HTML. |
| Test-state lifecycle management (beyond reset token) | Not implemented. No lifecycle state machine beyond `vulnerable`/`fixed` toggle. |
| Failure-recovery scenarios beyond the four defined faults | Not implemented. The fault catalog has exactly four entries. |
| Butterfly Analysis UI panel | Backend exists; no React panel. |
| Healing session dashboard in React UI | Backend exists; no React view. |

These are reserved for future work per `DEVELOPMENT_STATUS.md` items 4–8.