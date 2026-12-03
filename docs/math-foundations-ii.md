# Mathematical Foundations II — Resource Valuation
Research-only, no gameplay changes. Prior stage confirmed 4:1 at 20 vs 5 has 99.912% capture probability; 100 vs 25 is effectively certain but legacy military score falls from +4 to -5.6 in the scaled reserve example.

## Experiments
- Expenditure: exact expected loss, fraction of attackable army, regular-income equivalent turns. These describe the same resources; do not sum them as independent penalties.
- Operational capacity: exact survivor distribution propagated through a specified linear sequence of captures, leaving one garrison at each previous territory. No rounding expected survivors into a fictitious deterministic army. Report capture probability at each step, expected captures and marginal improvement from additional troops. No enemy reactions, branches, optional stopping or reserve allocations. The route is a diagnostic input, not an AI pathfinding algorithm.
- Preservation: conditional breach probability if a specified hostile army attacks to resolution; multiply by supplied protected regional income only as an illustrative one-turn exposure proxy, NOT the probability of actual regional loss. This assumes breach loses the income for that illustration; no attack-intent forecast. A zero bonus does not imply zero strategic value. Future mobility, cards and territorial access remain separate evidence.
- Test numerical consistency, probability conservation, garrison requirements, additional capacity after initial readiness, and recovery-income effects. No strategic score or personality coefficients selected.
- Exact distribution bounded to 250 troops and 12 route targets for diagnostics. No runtime eligibility limit. Complexity grows with troop counts; production evaluation needs performance study and bounded approximation beyond the exact domain.
## Next
Measure output, then strategic return and comparative judgment. Use actual board context for alternative army function; avoid treating conditional exposure as guaranteed loss or automatically favoring elimination. Historical Alpha21–24 comparison still outstanding. Preserve original engine regression. Main untouched.
