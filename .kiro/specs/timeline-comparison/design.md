# Ordered timeline divergence — design

The current comparator shows final screenshots/state/network. Add per-action snapshots and time-aligned observations before reporting earliest divergence.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

