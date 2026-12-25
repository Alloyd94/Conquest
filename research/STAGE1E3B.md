# Awareness IV — Stage 1E.3B: responsibility coverage and transformation (research)
Builds on Stage 1E.3A without changing earlier files. Frozen production reference 5367e13e05c98875e03dd7f5ac160e4da0eb5eb3. No production files, GitHub writes, deployment or policy changes.

Run from repository root:
```
node --test research/force-responsibility.test.mjs research/responsibility-transformation.test.mjs
node research/transformation-audit.mjs
node research/transformation-scenarios.mjs
```
27/27 isolated tests pass (10 prior, 17 new); 2,400 timed single-source discovery + transfer assessments on synthetic graphs. Existing 51-test engine-dependent baseline not rerun: archive lacks production js/ modules. Earlier results preserved. No full campaign, browser, or mobile benchmarks.

## Model
- Coverage inventories each unique adjacent enemy launch stack once, records all exposed friendly fronts, and separately reports sum of per-front local demand proxies. A shared threat is not interchangeable defensive coverage. Friendly-connected armies may support a different front via a later transfer; they cannot protect an adjacent weak front merely by existing nearby.
- Forward discovery uses bounded beam search from one source through adjacent enemy territories; defaults depth 4, beam 8, 48 attempted projections, 2048 neighbor checks. Each hypothetical capture leaves one troop on departure and assumes casualties ceil(0.85 * original defender count); resulting snapshots are compared against baseline. No combat simulated. Candidate projections with insufficient strength under this proxy are omitted, not an engine-level attack veto. Search ranks cheap routes first, may miss valuable costly/deeper routes, and reports truncation when beam or count/check limits reached. Search depth limit is always explicit; no optimality claim.
- Compare faction-wide and source-connected frontier exposure, local demand, shortfall, removed/new launch sites, retained original regions, and connected recovery positions. No full strategic security proof; no enemy reinforcement, future turns, distant threats, combined attacks, or economic value weighting. A removed adjacent launch site is not necessarily eliminated if ownership does not change; this metric is exposure only. Frontier demand is not a deduplicated troop requirement; unique threat total is separate.
- Transfer options include staying, a single connected end-turn transfer to cover a shortfall while preserving estimated source demand, and full mobile transfer. This is a hypothetical connected-fortification mode only, not engine validation, no multiple transfers or attack-phase teleportation. Options capped at 32 destination fronts. No policy or absolute preservation threshold.

## Performance
Node v22.16.0, degree-four synthetic graphs, precompiled topology. 300 timed assessments per configuration, 50 warmups excluded. Work counts for discovery do not include the separate transfer call, sorting, projection copy, or topology compilation; timings include discovery and transfer. Same counted work at 40 and 4000 troops when routes equally affordable. All benchmark searches truncated by beam/candidate limits. Actual full AI turn cost depends on number of sources; use shared baseline and select sources before detailed search. No persistent dynamic cache or leak validation. Route projection copies whole state territory dictionary for each candidate; potential future optimization after profiling. Search budgets bound work per source, not wall clock, and are experimental defaults only.

## Next
Operational expenditure and real-engine resolution: track partial accomplishments, casualties, mobile garrisons, current responsibility, legal recovery and redirected objectives across combat; validate actual fortification phase/mode. Integrate only after frozen engine is restored and baseline rerun. Comparative judgment and inaction costs remain later tasks. No production integration until full regressions and performance testing pass.
