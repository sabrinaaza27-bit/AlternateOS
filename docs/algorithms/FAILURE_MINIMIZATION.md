# Failure minimization — Kiro implementation contract

Status: **implemented and verified**. Kiro supplied the initial analyzer; Codex corrected exact-subset execution and added partition/complement reduction. Actual evidence is in docs/experiments/COMPLETION_ACCEPTANCE.json. The original contract below remains the design basis.

Implement a bounded asynchronous ddmin evaluator taking a known failed timeline, its saved fixture/journey/invariant versions, matching signature, run budget, reproduction count, and AbortSignal. Every attempted subset must call the real engine; cache only references to actual equivalent configuration/version executions. Preserve all source and supporting experiment IDs.

Only an execution with the exact original failure signature counts as reproduction. Unknown, error, cancelled, missing state, or unrelated violations never justify accepting a subset. Re-run candidate configurations when required, retain successes/attempts, and report sample count rather than a made-up statistical confidence.

Try single removals, partition/complement reductions, and bounded repeated attempts. Stop when cancellation, wall-clock limit, or budget is reached. An exhausted budget without sufficient checks yields INCONCLUSIVE. A reduced failure is only locally minimal under the tested removal strategy; never claim a globally minimal cause.

Return original faults, reduced faults, removed faults, executed experiment references, matched signature, reproduction fraction, invariant evidence, budget usage, and analysis status. Include tests with an evaluator that produces an unrelated signature and ensure it is rejected; then test actual browser QuantumCart evidence.


## Implemented strategy and limits

Confirm the original signature repeatedly, try partitions and complements at increasing granularity, then verify each one-removal neighbor. Every cache hit points to actual earlier trials in the same immutable source configuration. A mix of outcomes, unrelated failure, missing data, cancellation, or insufficient budget cannot establish local minimality. Bounds are 2–20 executions, 1–5 confirmations per combination, and a 120-second API investigation deadline. Reproduction fraction is computed only from confirmations of the reported configuration. Single-removal minimality is not global minimality; a nonmonotonic failure can have a smaller distant trigger set.
