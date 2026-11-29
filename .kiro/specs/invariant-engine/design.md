# Invariant correctness and editor — design

Extend strict assertion schemas with range, uniqueness, counts, network/DOM conditions, and cross-field consistency. Preserve source evidence and severity.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

