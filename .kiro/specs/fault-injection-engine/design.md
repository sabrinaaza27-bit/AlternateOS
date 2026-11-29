# Reusable fault contracts — design

Extract currently implemented interceptors into validated reusable fault definitions while preserving fixed-origin enforcement. Keep response delay semantics explicit.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

