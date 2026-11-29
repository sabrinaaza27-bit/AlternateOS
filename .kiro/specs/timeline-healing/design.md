# Generalized regression verification — design

Extend existing fixed-variant replay to a recorded regression entity linking old/new experiments and version identity. Classify resolved, persistent, new, and inconclusive signatures.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

