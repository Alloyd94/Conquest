# D — Purposeful attrition, partial commitment and aligned focal execution

## Player evidence
In Amber's 42-round World playtest, 37 turns contain attacks: nine zero-capture, 19 exactly one capture, and nine multiple captures. This is not a claim all low-capture turns were intentional. Some ended with the launch depleted. Reconstructed after-deployment boards use claims, deployment, sequential battle loss, mandatory advance, optional advance, and fortification; export contains cards but the fixtures intentionally omit hands. Eight anonymized board snapshots and actual turn aggregates are saved; no raw event/dice report is committed.

| Round | First battle (source vs target troops) | Total capture / kills / losses | Note |
|--|--|--|--|
| 2 | Central America 18 vs W US 27 | 0 / 5 / 3 | Stopped with 15 troops before fortification, intentional-style attrition example |
| 3 | Brazil 21 vs N Africa 13 | 0 / 10 / 20 | Launch depleted; adverse result |
| 5 | Central America 18 vs W US 22 | 0 / 16 / 14 | Stopped with four troops |
| 8 | Eastern US 11 vs Ontario 13 | 0 / 10 / 10 | Launch depleted |
| 13 | Alberta 8 vs Ontario 7 | 0 / 1 / 3 | Small unsuccessful trade |
| 19 | Alaska 30 vs Kamchatka 16 | 1 / 17 / 11 | Captured then attacked Mongolia; audit forecasts first edge only |
| 23 | Western US 18 vs Ontario 14 | 1 / 14 / 6 | Favorable capture |
| 37 | Kamchatka 57 vs Irkutsk 32 | 1 / 32 / 12 | Own regular income 25 vs target 3; favorable observed dice sequence versus forecast |

## Implementation
Clone experimental A/B/C pipeline, retaining C candidate selection. Add up to two independently discovered single-edge attrition targets (capacity and hostile stack, with actual A/B asset exposure used for search priority), with two alternative stop thresholds: income-sized own losses (capped to one below mobile strength) and half the mobile force. Threshold is checked after each legal roll (one casualty overshoot possible). It is not a guaranteed surviving reserve, damage count, capture, or an attack mandate. If capture occurs earlier, settle the advance and end the raid. No automatic commitment or follow-on attack after a raid. A raid is scored on the exact same A/B endpoint as attack, prepare, hold and mobilize, with contextual rival actions and two focal turns, not a special attack bonus. Normal attack operations now reconsider continuation and loss-limited prefixes after each capture using bounded own-turn A/B endpoint samples, and choose focal recovery by A/B opportunity minus exposure instead of raw shortfall. The candidate recovery transfers and amounts still come from existing coverage arithmetic; no new legal rules. Rival simulation, actual deployment, terminal fallback discovery, cardless assumptions, and advance-all behavior remain as before. Full first battle still runs until capture/exhaustion; only chosen damage raid or later marginal raid is loss-capped. Full focal temporal route samples are not adaptive inside the path, so forecast versus live execution can diverge.

Computational scope: up to 9 normal final routes plus 2 raids; each raid has up to 2 threshold choices. Combined roll ceiling is 720,000 (C 480,000). A raid-only route still simulates full/prepare for paired diagnostics and can hit existing unresolved/terminal logic even though those options are not offered. Wider asset-based recovery adds work; browser latency unvalidated. No runtime integration.

## Player replay — same 8 paired samples
All eight first-edge forced targets still favor holding under the active A/B endpoint, although limited engagement often loses fewer troops and is less negative than going all-in. Example R2: all-in -16.67; loss threshold 5 -5.03 (mean 0 captures, 5.125 own lost, 6.125 enemy lost); hold 0. R5 full -16.53; threshold 5 -5.53. A poor realized trade is not evidence the decision was wrong and a lucky trade is not proof it was wise. No attempt to fit actual dice.
 
Independent **replacement-cost sensitivity** rescored the identical rows using fixed baseline income ratios for rival stock strength (own income / rival income), preserving leader/mean competitive aggregation and other A/B terms. This is an experimental diagnostic, NOT the active D choice rule. Late R37 flips full attack -21.63 to +42.06, threshold 25 -17.26 to +39.46, threshold 28 -19.20 to +40.11. Preparation +43.05 remains slightly highest; not proof a raid should be selected. The other seven targets remain negative; early rival damage against a non-leading faction is heavily discounted by existing global max/mean pressure, and the best-only regional opportunity proxy can hide local progress. Income normalization is provisional and can overemphasize low-income rival armies; no control or campaign validation of that alternate model. Do not activate it yet.

## Original regression boards
R1 hold; Ontario R6 minor defense unchanged; R24 now prepares direct Egypt rather than immediate full attack (regression from C; same endpoint, new recovery); R26 immediate W Europe→South America; R36 immediate Europe/Greenland, also positive bounded Middle East→Egypt raid (+0.69, not selected); heavy-front control still mobilizes 79 home→base, defense remains an available alternative; inferior deadlock hold. Seven boards resolved. Neither initial consolidation nor Ontario is fixed.

Tests: 392 passed via npm test, including seven new checks for capped legal combat, early capture/advance, no automatic extension, bounded discovery, paired R2 evidence, replacement diagnostic and nonmutating recovery.

## Paired 15-turn smoke test
Same first-round snapshot and seeds as original/A/B/A/B/C, all actors controlled by cardless driver; one seed and three actor cycles, no winner; diverging dice sequences after differing choices. 
| Metric | Original | A/B | A/B/C | A/B/C/D |
|--|--:|--:|--:|--:|
| Attack-now decisions | 7 | 5 | 9 | 9 |
| Explicit attrit | 0 | 0 | 0 | 1 |
| Holds | 4 | 5 | 2 | 2 |
| Turns with captures | 7 | 5 | 8 | 7 |
| Captures | 10 | 6 | 10 | 9 |
| End troops | 145 | 200 | 198 | 199 |

D selected an explicit attrition turn (Violet R1): zero captures, one enemy casualty, three own casualties, stop reason loss-budget-reached. The sample outcome is an unfavorable trade; the action path and stop rule worked, not proof of good judgment. No terminal fallbacks. D has no meaningful improvement to troop accumulation or captures relative to C. The actual deployment is unchanged, no card incentives modeled, broad endpoint still underprices profitable damage at reachable non-leading rival stacks. Retain D as research; investigate economy-relative spending, local regional progress and future card income before global promotion. 
