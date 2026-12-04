# Official stdio MCP server — design

Create apps/mcp-server using a current compatible official TypeScript SDK. The API is loopback-only. Keep stdout protocol-only; logging belongs on stderr. Follow docs/submission/KIRO_HANDOFF.md tool contracts.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.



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


## Product extension boundary — 4 December 2026

The existing implementation is extended in place for authenticated personal workspaces, independent projects and administrator-approved application targets. Preserve original IDs, requirements, design decisions and historical evidence. This specification’s added product tasks are owned by Codex; actual generic browser/integration acceptance remains pending where unchecked. Shared architecture/security/acceptance contracts and known infrastructure limits are documented in docs/architecture/ARCHITECTURE.md and docs/submission/PRODUCT_REPORT.md. No Kiro execution or metadata is fabricated.
