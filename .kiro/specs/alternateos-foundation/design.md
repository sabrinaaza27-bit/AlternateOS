# Foundation and execution contracts — design

Preserve the used source packages and API contracts. Normalize additional entities through additive SQL migrations and maintain immutable experiment versions.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

