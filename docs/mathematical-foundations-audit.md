# Mathematical foundations audit — I

Reference: Alpha.26, commit bce004c2ef79c7e1b5bb49f449d625ccfd62a173. No policy changes in this audit.

## Findings
- ai.js: non-Architect legacy military term min(4,a/d)*1.6 - .2*d - .35*max(0,r-1). Benefit saturates at 6.4; absolute costs unbounded. Reserve includes the target army, so successful removal of that threat is not accounted for in this term. Legacy score and bounded strategic adjustment have incompatible scales. A finite score can effectively be an absolute veto. Architecture and Disruptor have distinct formulas, not merely different weights.
- architect.js: reserve scales with sqrt(threat) under a cap; safety bonus has discontinuity at 2.2 ratio and saturates at 12. Geography and pressure terms mix edge counts and sqrt troop counts. Hard rejection still exists for held-region reserve shortfall.
- disruptor.js: casualty proxy is relative to available strength, unlike common legacy term. Independent exposure uses an absolute deficit capped at 10; route search is bounded and not an exhaustive elimination forecast.
- reinforcement-planner.js: readiness takes maximum of legacy thresholds and assessment preparation. Local preparation uses otherThreat as an absolute requirement. Funding is excluded at zero need, so strengthening an already feasible attack is not valued as an additional offensive investment. Fallback positively rewards existing concentration regardless of marginal usefulness. Priority normalization divides by investment and can favor small gaps over more valuable operations.
- movement-planner.js: readiness and defensive value saturate; a transfer between saturated positions has zero gain even if it changes ability to execute a multi-capture campaign. Fortification then charges a linear troop/income cost. Floor rules restrict donors beyond engine legality. Regional fit measures immediate funding shortfall rather than sustainable offensive throughput.
- attack-planner.js: bounded strategic adjustment [-3,5] cannot repair arbitrarily negative legacy score. Projected capture distribution does not optimize allocation or mirror current movement decision. Exposure remains evidence after Alpha.26; not an absolute veto.
- personality-interpretation.js: finite common weights useful as a starting point, but capped preparation/capture costs and current-income normalization must be checked for large/small economies and duplication across phases.

## Property experiments
Use attackable troops (source minus mandatory garrison), defender troops, independent threat or reserve, and fixed nonmilitary score. Compare scaling all armies, increasing only attacker, increasing defender, adding independent threat, and target-only reserve versus independent reserve. Scale invariance is a diagnostic, not an absolute requirement: income, replenishment time, strategic benefit and fixed garrisons matter. No randomness or engine mutations.
Candidate mathematical kernel for discussion only: relative advantage 6.4*a/(a+d), loss burden 4*d/(a+d), independent reserve burden 4*g/(a+d+g). It is bounded, continuous, monotone in attacker for fixed d,g, and invariant when a,d,g are scaled together. Coefficients illustrative, not tuned or approved. Not dice probability, not a complete attack ranking; no production integration. Absolute loss recovery time should later be evaluated separately against income and objective return, without counting the same cost twice.

## Human benchmark
One six-human Classic World campaign, manual allocation/deployment, cards enabled, normal rolls. Play each faction to win from its own viewpoint; no need to roleplay personalities. Capture campaign export plus selected round/faction/action/reason notes, including worthwhile risk, legitimate holding, opportunity loss, mobilization and victory conversion. Hidden information and shared-player bias limit interpretation; one game is qualitative evidence, not training or statistical validation.

## Next
Compare historical Alpha.21–24 across identical study inputs to locate degradation; build board-level property fixtures before integrating any new kernel. Preserve 1901, 2001, 2201 and five-map failure list. Do not promote to main. Separate browser test status from AI assessment.
