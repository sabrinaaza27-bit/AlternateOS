# Scenario exploration

The current generator deduplicates fault names, applies an explicit order (latency, repeated action, disconnect, API failure), emits the baseline, then combinations by increasing subset size. Depth is 0–2 and the execution budget is 1–12 (the four-fault space has eleven unique subsets up to depth two). The UI exposes a 1–11 budget.

The order favors the two relevant checkout conditions when pairwise budget is scarce. This is a transparent priority rule, not a probability or learned risk score. General configurable risk scoring is pending.

For k interventions and depth d, finite subset enumeration has at most the sum of binomial coefficients C(k,i), i=0..d. General branching search grows O(b^d). The current implementation stops candidate insertion at the budget; browser cost is separate and depends on actual journey duration, fault delay, and evidence capture. Executions are sequential and a 90-second global deadline bounds the experiment.

Canonical serialization sorts object keys. Scenario hashing normalizes the intervention set, includes the stored seed, and uses a truncated SHA-256 configuration fingerprint. The fingerprint is scoped to configuration deduplication, not security identity. Experiment IDs are UUIDs and timeline IDs derive from experiment ID plus candidate index. No state-equivalence merge is attempted. The same DOM does not establish equal backend semantics.

The seed is persisted for future seeded sampling; this deterministic enumerator does not use randomness. Equal seeds/configuration produce equal candidate lists. Property tests cover budgets, uniqueness, depth, repeatability, canonical serialization, and observed invariant classification with fast-check seed 2026.

Latency delays checkout responses after real server execution; it does not simulate network infrastructure end to end. Delayed repeated action occurs 750 ms after the first click. The vulnerable fixture guard expires at 400 ms. A latency intervention holds the response for 1400 ms. Actual measured durations and outcomes are stored, never inferred from these parameters.
