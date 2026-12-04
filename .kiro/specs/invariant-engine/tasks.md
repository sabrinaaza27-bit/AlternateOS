# Implementation Plan: Invariant correctness and editor

## Overview

Continue the existing implementation. Original task descriptions and completion states are preserved. Codex performs local completion without invoking Kiro AI.

## Tasks

- [x] 1. Review and revise requirements/design in Kiro; preserve actual development evidence.
- [x] 2. Implement full declarative assertion contracts (seven operators: eq, ne, lt, lte, gt, gte, exists).
- [x] 3. Add generated correctness tests, missing-data/type-mismatch tests, and operator property tests.
- [x] 4. Run typecheck, lint, unit/property/integration tests, production build, and relevant browser acceptance; fix actual failures.
- [x] 5. Update DEVELOPMENT_STATUS.md and KIRO_USAGE.md with real artifact references and limitations.
- [x] 6. Add editable invariant persistence in the UI.
- [x] 7. Add DOM/network/cross-field rule types.


### Product extension — Codex, 4 December 2026

- [x] 8. Extend existing evaluators/contracts for bounded generic browser observations and UNKNOWN adapter values; verify observed primitive results locally.
- [ ] 9. Verify generic DOM/network/URL/console/JSON invariants in the authenticated browser workflow.

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": [
        "1"
      ]
    },
    {
      "id": 1,
      "tasks": [
        "2"
      ]
    },
    {
      "id": 2,
      "tasks": [
        "6"
      ]
    },
    {
      "id": 3,
      "tasks": [
        "7"
      ]
    },
    {
      "id": 4,
      "tasks": [
        "3"
      ]
    },
    {
      "id": 5,
      "tasks": [
        "4"
      ]
    },
    {
      "id": 6,
      "tasks": [
        "5"
      ]
    },
    {
      "id": 7,
      "tasks": [
        "8"
      ]
    },
    {
      "id": 8,
      "tasks": [
        "9"
      ]
    }
  ]
}

```

## Notes

Task numbers were added only where absent, in the existing order. Sequential waves conservatively avoid shared-file conflicts. Existing session metadata remains unchanged; descriptions still match its execution-history keys. Explicit Kiro-only activities remain unchecked until genuine Kiro evidence exists. Final verification and evidence: docs/experiments/COMPLETION_VERIFICATION.md.

Wave order follows implementation → evidence → final verification/documentation. Literal future Kiro reviews are nonblocking follow-up waves; task identifiers and descriptions remain unchanged.

Wave order follows implementation → evidence → final verification/documentation. Literal future Kiro reviews are nonblocking follow-up waves; task identifiers and descriptions remain unchanged.

Product evidence and limits: docs/submission/PRODUCT_REPORT.md and docs/experiments/PRODUCT_VERIFICATION.md. Earlier checked tasks describe historical verified scope, not a new browser acceptance claim. Product work is Codex work; genuine Kiro metadata and requirements remain unchanged.
