# Implementation Plan: Butterfly Effect Analysis

## Overview

Continue the existing implementation. Original task descriptions and completion states are preserved. Codex performs local completion without invoking Kiro AI.

## Tasks

- [x] 1. Review and revise requirements/design in Kiro; preserve actual development evidence.
- [x] 2. Implement single removals, cancellation, and repeated reproduction attempts.
- [x] 3. Test unrelated-signature rejection, insufficient-evidence classification, retained references, and signature reproducibility.
- [x] 4. Run typecheck, lint, unit/property/integration tests, production build, and relevant browser acceptance; fix actual failures.
- [x] 5. Update DEVELOPMENT_STATUS.md and KIRO_USAGE.md with real artifact references and limitations.
- [x] 6. Implement partition/complement reduction strategy (single-removal only currently).
- [x] 7. Add Butterfly Analysis UI panel (investigation view, evidence matrix).
- [x] 8. Run actual QuantumCart browser evidence through the minimizer and record result.


### Product extension — Codex, 4 December 2026

- [ ] 9. Verify the existing bounded minimizer on an observed non-QuantumCart product failure with exact-signature browser reproduction.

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
        "3"
      ]
    },
    {
      "id": 4,
      "tasks": [
        "7"
      ]
    },
    {
      "id": 5,
      "tasks": [
        "8"
      ]
    },
    {
      "id": 6,
      "tasks": [
        "4"
      ]
    },
    {
      "id": 7,
      "tasks": [
        "5"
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

Codex local completion (1 December 2026): technical implementation and verification are recorded separately from Kiro session evidence. Explicit Kiro review/investigation requirements remain unchecked.

Wave order follows implementation → evidence → final verification/documentation. Literal future Kiro reviews are nonblocking follow-up waves; task identifiers and descriptions remain unchanged.

Wave order follows implementation → evidence → final verification/documentation. Literal future Kiro reviews are nonblocking follow-up waves; task identifiers and descriptions remain unchanged.

Product evidence and limits: docs/submission/PRODUCT_REPORT.md and docs/experiments/PRODUCT_VERIFICATION.md. Earlier checked tasks describe historical verified scope, not a new browser acceptance claim. Product work is Codex work; genuine Kiro metadata and requirements remain unchanged.
