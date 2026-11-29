# Failure minimization — Kiro implementation contract

Status: **planned, not implemented**. The existing exploration matrix contains actual baseline/single/pair evidence but is not an automatic minimizer.

Implement a bounded asynchronous ddmin evaluator taking a known failed timeline, its saved fixture/journey/invariant versions, matching signature, run budget, reproduction count, and AbortSignal. Every attempted subset must call the real engine; cache only references to actual equivalent configuration/version executions. Preserve all source and supporting experiment IDs.

Only an execution with the exact original failure signature counts as reproduction. Unknown, error, cancelled, missing state, or unrelated violations never justify accepting a subset. Re-run candidate configurations when required, retain successes/attempts, and report sample count rather than a made-up statistical confidence.

Try single removals, partition/complement reductions, and bounded repeated attempts. Stop when cancellation, wall-clock limit, or budget is reached. An exhausted budget without sufficient checks yields INCONCLUSIVE. A reduced failure is only locally minimal under the tested removal strategy; never claim a globally minimal cause.

Return original faults, reduced faults, removed faults, executed experiment references, matched signature, reproduction fraction, invariant evidence, budget usage, and analysis status. Include tests with an evaluator that produces an unrelated signature and ensure it is rejected; then test actual browser QuantumCart evidence.
