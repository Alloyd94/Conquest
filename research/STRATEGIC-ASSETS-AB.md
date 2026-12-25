# A/B — Strategic assets and defensive responsibility (research only)

## Scope
A/B replaces the *final two-focal-turn endpoint valuation*, not the whole AI. The baseline production modules are unchanged. The mirrored experimental adapters preserve exact discovery, own-turn shortlist, deployment, rival response, post-attack recovery, adaptive continuation, commitment tracking, and terminal fallback; those still use the former metrics. No cards are modeled. No feature flag or deployment is added. This deliberately separates A/B from candidate/execution changes.

**A:** Real regional income remains in engine income. Incomplete regions get a prospective income-equivalent value based on their bonus, missing territory burden (one garrison plus defender troops), cheapest hostile corridor, and the largest mobile stack in a connected component plus next income. Only the strongest opportunity is credited so an army is not simultaneously credited with multiple regions. No generic territory score remains. The corridor/capacity proxy is not a legal route or probability; it abstracts away transfer timing, terrain and risk after capture. Gain of a region converts potential into actual income; the best alternative opportunity can change.

**B:** Replace frontier demand and shortfall in the endpoint with marginal strategic exposure: complete regional income; base-income threshold; loss of the best incomplete regional opportunity after a hypothetical territory loss; and a two-hop buffer that opens new access to a completed region. Hypothetical loss keeps original component capacity and income fixed and excludes previously complete regions from incomplete opportunity calculations. A pressure ratio judges the deficit against each hostile launch, not probability of capture. Greedy matching charges a hostile launch at most once and an asset at most once. This is conservative: several assets can be lost to one sequential offensive; multiple sites can consume distinct portions of a stack. Equal/near-equal stacks may have risks the proxy misses. The new term uses the existing income weight and a one-extra-income-cycle proxy; not calibrated or tuned from these cases. Troop and rival income accounting are unchanged.

## Reconstructed boards (8 paired samples)
| Board | Baseline chosen | A/B chosen | Target evidence (old → A/B) |
|---|---|---|---|
| Jade R1 | Hold | Hold | Western US → Alberta -1.28 → -1.20; Eastern US -5.81 → -1.24 |
| Crimson R6 | Ontario → Alberta | Defend Britain → N Europe (+0.05) | Full South America -64.18 → -0.53; not a finalist |
| Jade R24 | Hold | Prepare Middle East route | Southern Europe → Egypt -32.05 → +4.43; not a finalist |
| Crimson R26 | Defend Britain | Attack W Europe through N Africa into Americas | W Europe → N Africa +6.01 → +5.08; not a finalist |
| Jade R36 | Hold | Mobilize Ural → Middle East | Four-territory Africa raid -70.90 → +12.18; not a finalist; actual commitment unavailable |
| Heavy-front control | Defend base | Defend base | Remains +5.04; previously +162.53 |
| Inferior-economy deadlock control | Hold | Hold | Head-on stack attack -264.13 → -62.87 |

Both control choices preserved. Two holds become preparations/mobilization, one defensive choice becomes attack, one early hold persists, Ontario worsens in actual immediate choice. Score comparisons are heuristic, not win probabilities. Forced target evidence is scored independently; omitted targets cannot be executed by unchanged ranking. The direct Egypt raid and Africa operation outperform some selected routes on final value, evidence for candidate retention rather than tuning the endpoint.

Ontario sensitivity: full SA captures six territories with final income 6 versus hold 3 in both 8 and 32 paired samples. Old -64.18 becomes -0.53 at eight, +0.04 at 32; this is effectively a tie, not a reliable preference. At 32 the positive income contribution +4.79 is offset by own net troops -2.05, regional opportunity -0.79, remaining strategic exposure -2.39 (rival troop effect +0.49). Short three-capture route still -3.49 at 32, with own income unchanged. More samples did not reveal a robust immediate offensive preference. A/B is useful but inadequate alone.

Reproduce: `node --test research/*.test.mjs` (355 passed locally); `node research/strategic-assets-audit.mjs`; `node research/strategic-assets-ontario.mjs`; add `--campaign` to audit for bounded comparison.

## Paired World smoke test (15 individual turns per variant)
The same reconstructed R1 Jade attack-phase snapshot and identical starting fit, seeds 2142/3142, all five actors controlled by the cardless research driver; three cycles, not a complete game. The RNG streams diverge after choices differ. No terminal fallbacks in either run. An initial 60-turn run was stopped for runtime without complete results; the shorter run is a smoke test, not a balance or performance benchmark.

| Measure | Baseline | A/B |
|---|---:|---:|
| Attack-now turns | 7 | 5 |
| Hold | 4 | 5 |
| Defend | 2 | 4 |
| Mobilize | 2 | 1 |
| Territories captured | 10 | 6 |
| Final total troops | 145 | 200 |
| Winner | None | None |

This is negative evidence for standalone release: A/B alone produces less actual offense and more stacking in this short trajectory, despite improving several endpoint comparisons. Do not promote or interpret green unit tests as game-quality validation. Next candidate selection must prioritize distinct regional objectives, local raids and genuine economic defense; also verify the unchanged deployment, continuation and recovery valuations against the new strategic purpose before running additional multi-seed, multi-map games. Note that the cardless driver is not the browser; no human choices or card incentives here. No production changes.
