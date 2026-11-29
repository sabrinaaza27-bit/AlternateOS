# Butterfly Effect Analysis — design

Implement the bounded async ddmin contract in docs/algorithms/FAILURE_MINIMIZATION.md. Add analysis persistence and an evidence matrix UI. Integrate via serialized engine jobs.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

