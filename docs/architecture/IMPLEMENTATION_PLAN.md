# Implementation plan and ownership

## Completed foundation

Codex inspected an empty workspace and created the contracts, local controlled fixture, actual browser runner, bounded orchestration, persistence, graph workspace, editable baseline, evidence comparison, replay, fixed-variant verification, tests, and documentation. Read actual verification in DEVELOPMENT_STATUS.md and LAST_ACCEPTANCE.json.

## Acceptance-first sequence

1. Foundation: contracts → fixture → runner → one observed invariant → persistence → UI.
2. Expand slice: four scoped faults → bounded singles/pairs → signatures → comparison → replay.
3. Verify: unit/property tests → security/API integration → real UI acceptance → observed fix verification.
4. Kiro: validate invariant contracts → implement signature-preserving minimization → record experimental references.
5. Kiro: implement official stdio MCP server and test real protocol exchanges.
6. Kiro: generalized regression workflow, full data model, configurable invariants/projects, action evidence, richer journey editor.
7. Kiro: hooks, measured repeated-run evaluation, accessibility, packaging, full submission verification.

```mermaid
graph TD
  A[Contracts + controlled fixture] --> B[Browser runner]
  B --> C[Bounded engine + persistence]
  C --> D[Graph + inspector + replay]
  D --> E[Real acceptance evidence]
  E --> F[Kiro: invariant correctness]
  F --> G[Kiro: Butterfly ddmin + reproduction]
  G --> H[Kiro: MCP stdio integration]
  H --> I[Kiro: generalized regression]
  I --> J[Hardening + honest submission]
```

No external deployment or repository publication is authorized. The full definition of done remains unmet until remaining P0 and authentic Kiro work are completed. No agent delegation or fabricated Kiro transcript is used.
