# Implementation Plan: Official stdio MCP server

## Overview

Continue the existing implementation. Original task descriptions and completion states are preserved. Codex performs local completion without invoking Kiro AI.

## Tasks

- [x] 1. Review and revise requirements/design in Kiro; preserve actual development evidence.
- [x] 2. Implement list_projects, create_scenario, generate_timelines, execute_timeline, get_experiment_status, get_failed_timelines, compare_timelines, analyze_butterfly_effect, reproduce_bug, get_failure_report, verify_fix.
- [x] 3. Add official SDK client/stdio round-trip tests, error/budget/security tests.
- [x] 4. Run typecheck, lint, unit/property/integration tests, production build, and relevant browser acceptance; fix actual failures.
- [x] 5. Update DEVELOPMENT_STATUS.md and KIRO_USAGE.md with real artifact references and limitations.
- [ ] 6. Record an actual Kiro investigation through these MCP tools.


### Product extension — Codex, 4 December 2026

- [x] 7. Verify the existing eleven product MCP tool schemas through the official SDK stdio client; preserve genuine Kiro attribution.
- [ ] 8. Verify authenticated product API execution across all eleven tools using an authorized client; record real results separately from genuine Kiro-only investigation.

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
        "3"
      ]
    },
    {
      "id": 3,
      "tasks": [
        "4"
      ]
    },
    {
      "id": 4,
      "tasks": [
        "5"
      ]
    },
    {
      "id": 5,
      "tasks": [
        "7"
      ]
    },
    {
      "id": 6,
      "tasks": [
        "8"
      ]
    },
    {
      "id": 7,
      "tasks": [
        "6"
      ]
    }
  ]
}


```

## Notes

Task numbers were added only where absent, in the existing order. Sequential waves conservatively avoid shared-file conflicts. Existing session metadata remains unchanged; descriptions still match its execution-history keys. Explicit Kiro-only activities remain unchecked until genuine Kiro evidence exists. Final verification and evidence: docs/experiments/COMPLETION_VERIFICATION.md.

Product evidence and limits: docs/submission/PRODUCT_REPORT.md and docs/experiments/PRODUCT_VERIFICATION.md. Earlier checked tasks describe historical verified scope, not a new browser acceptance claim. Product work is Codex work; genuine Kiro metadata and requirements remain unchanged.
