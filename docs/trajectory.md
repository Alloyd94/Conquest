# Awareness IV.2.1 — Strategic trajectory (experimental)
Read-only assessment of the last eight completed round-end checkpoints. Requires at least four consecutive samples. Reports territory, army, regular income and relative shares, regional-income samples, territorial turnover, casualties and bonus breaks. No changes to gameplay, saves, RNG or personality decisions. Not yet imported by the live AI; subsequent IV.2 stages may consume the exported function after validation. Thresholds are provisional descriptive heuristics, not policy.

Status labels: progressing, accumulating, declining, stagnating, stable, eliminated, insufficient-history. Army growth does not prove productive preparation; territorial churn does not prove a bad strategy. A stable productive heartland may be strategically appropriate. Independent flags retain overlapping evidence. No automatic abandonment or anti-leader targeting.

Next: verify the observer against actual engine checkpoint kinds and campaign data; evaluate false positives before integrating into objectives, reserves or allocation. Functional defensive value and strategic exposure remain separate stages.

The observer lives in `tools/trajectory.mjs` until runtime integration, keeping the offline release asset manifest unchanged.

Validation uses the engine's actual `kind: 'round'` checkpoints (not `round-end`). The study records per-faction rolling observations without changing AI behavior.

Refinement: retain the original responsive label for comparability; expose independent economic, territorial, military and relative dimensions. A separate conservative reassessment signal requires eight completed rounds, repeated turnover, limited net land change in both halves, no regional income, no regular-income growth, no substantial army accumulation and no relative income-share gain. This is a hypothesis, not proof of a bad strategy. Disruption counts remain visible. No hysteresis or forced stability.
