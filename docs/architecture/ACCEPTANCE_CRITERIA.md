# Acceptance criteria

## Codex slice

- Install documented dependencies and Chromium; build and start on loopback.
- Run a validated baseline journey in a real Chromium context against QuantumCart.
- Automatically enumerate bounded baseline/single/pair candidates.
- Inject latency, disconnection, HTTP failure, and repeated actions only at authorized scope.
- Measure the matrix: baseline PASS; latency PASS; repeated click PASS; combination FAIL with observed orderCount 2.
- Persist the saved configuration, immutable journey, snapshots, steps, network events, signature, screenshot, and trace.
- Graph selection, filters, comparison, reports, archive, manual builder, replay, and fixed-variant verification function.
- Reproduce the matching signature in a new execution; verify a fixed variant executes with one order.
- Cancellation prevents the remaining candidate executions from starting.
- Typecheck, lint, unit/property/API security tests, production build, and real acceptance pass.

## Remaining full-product criteria

- Bounded ddmin executes counterfactual subsets, preserves exact signatures, records references, and reports locally minimal / inconclusive honestly.
- Core MCP tools communicate over the supported official stdio protocol, with validated input/output and protocol-only stdout.
- Kiro substantively implements and verifies assigned specs; actual artifacts are recorded in KIRO_USAGE.md.
- Projects/invariants/browser settings become configurable under explicit authorization, full regression summaries classify results, and all required journey actions work.
- Extended relational migrations, per-step evidence, threat-model tests, retention, reproducible repeated evaluation, and remaining P0 acceptance are complete.

Full product readiness must not be inferred from completion of the Codex slice.
