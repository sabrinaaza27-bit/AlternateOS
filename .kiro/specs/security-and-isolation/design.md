# Execution authorization and hardening — design

Preserve fixed loopback mode. Add rate/disk/retention bounds, stronger lifecycle cleanup, and an explicit staging authorization design before accepting any URL.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

