# C — Objective-directed candidate discovery (A/B/C research only)

## Change
Keep A/B endpoint scoring as-is. Generate goals from the current board: consolidate incomplete bonus regions; disrupt an opponent's intact bonus; open access toward a region not yet reached; remove a hostile launch that threatens a matched A/B asset. A distinct bounded beam searches each goal. The screen uses progress toward the missing territory set, or reaching the threatened/bonus target, or reduced hop distance to a region entry, discounted by route cost versus current or next-turn capacity. This is a discovery proxy, not a probability, final value, mandatory objective, or persistent strategic phase. Regional completion and cheap economic denial are separate candidates. Three consolidation, two disruption, one protection, one access slots where available, then fill; preserve legacy alternatives and memory. No bonus is added to final decision score for goal membership. A/B endpoint still decides. Defense screening reserves one slot for actual marginal exposure relief (up to twelve transfer candidates screened) and mobilization reserves one for objective routes; legacy candidates remain. Defensive transfers use legal connected components and existing amounts. More than one troop may be required for partial commitments; the old force-budget amount proposals remain.

Budget: independent objective search admits at most 1,500 routes across all goals, in addition to the existing legacy discovery budget of 1,500. Depth six, beam 24, at most 12 immediate and 12 true preparation-only candidates; goal quota truncation can miss routes and does not establish impossibility. The final comparator expands from three to nine routes with existing eight paired samples each. Initial 240,000 combined roll cap made R24 and R26 unresolved due to per-candidate limits; 480,000 combined cap resolved all seven tested boards, with actual combined rolls 13,559–42,548 for the five real boards. Wider search is not a same-compute comparison and browser latency has not been tested. Goal ordering, quota and score are exploratory, not tuned to specific captured routes. Incomplete regional preparation is still limited by original source selection and transfer amounts. The original own-turn progressive score survives as a legacy contender/fallback, and rival response, deployment, post-capture adaptation/recovery, memory, and cardless horizon are unchanged. No live runtime import changes.

## Reconstructed board evidence
| Board | A/B | A/B/C | Finding |
|---|---|---|---|
| Jade R1 | Hold | Hold | More meaningful regional options found but negative; exact Eastern US single attack drops out of shortlist |
| Crimson R6 | Minor defense | Same minor defense +0.05 | Full South America route now finalist, -0.53, short disruption -3.28; not a valuation fix |
| Jade R24 | Prepare | Attack via Egypt toward southern Africa +4.54 | Direct Egypt +4.43 now finalist, close call; longer operation may be partial, not guaranteed completion |
| Crimson R26 | Attack via North Africa toward Central America | Attack via North Africa to South America +10.65 | More valuable route replaces previous +3.32 final choice |
| Jade R36 | Mobilize | Attack via Europe toward Greenland +15.85 | An alternative ordering of all four Africa targets finalist at +12.18; not forced to attack Africa |
| Heavy-front control | Defend base | Mobilize home→base, 79 troops +10.71 | Identical immediate protective transfer. Positive defend +5.04 remains candidate. Future attack intent is new and needs monitoring. |
| Inferior economy deadlock | Hold | Hold | No cheap alternate route. Head-on attack still -62.87. |

In the heavy-front test the initial assertion of the exact 'defend' label failed. The amended regression asserts the actual protective transfer is intact, the positive genuine defense remains available, and only defend/mobilize qualify. It does not assert that the future attack is safe or that the original label was preserved. R36 prior live commitment unknown as before. All 385 local npm tests pass (six new C checks).

## Same paired World smoke test
Reuse the previous baseline and A/B 15-turn result with the same initial reconstructed R1 position and seed 2142 / execution seed 3142; all factions run the cardless research driver, no human behavior, no full match, one seed. Trajectories diverge; not statistical balance evidence.

| Metric | Baseline | A/B | A/B/C |
|---|---:|---:|---:|
| Attack decisions | 7 | 5 | 9 |
| Turns with ≥1 capture | 7 | 5 | 8 |
| Hold | 4 | 5 | 2 |
| Defend | 2 | 4 | 3 |
| Mobilize | 2 | 1 | 0 |
| Prepare | 0 | 0 | 1 |
| Total captures | 10 | 6 | 10 |
| End troops | 145 | 200 | 198 |
| End total income | 23 | 22 | 23 |
| Terminal/other fallbacks | 0 | 0 | 0 |

C restores captures and decreases holds, with one attack decision resulting in zero captures. Total troop accumulation remains near A/B and well above baseline, so not evidence of stagnation being fixed. The endpoint comparator still undervalues Ontario and initial consolidation; selected long objectives remain subject to unchanged adaptive execution. Next: partial commitment and purpose-consistent execution/deployment/recovery, then card forecasting and draft as planned; validate whole games, multi-map and multi-seed. Keep this in research.

Reproduce: `npm test`; `node research/objective-audit.mjs --campaign`. Read objective-audit.json for goal and finalist evidence and objective-campaign.json for the full 15-turn summary.
