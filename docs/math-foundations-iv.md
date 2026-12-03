# Mathematical Foundations IV — Comparative Judgment

Research-only. Stage III passed four tests; engine 241 pass, one existing Architect failure, browser green.

A single battle can be treated as a sequence of optional decisions. Relative to stopping now (zero incremental value), evaluate the expected incremental consequences of rolling once and then choosing again. The exact dice distribution supplies transition probabilities; captured territory supplies an illustrative terminal incremental return. Expected own troop expenditure is charged once, at a supplied marginal value. Optional enemy attrition credit defaults to zero to avoid double counting. This is a finite-horizon dynamic program because each roll removes at least one troop. It is not a requirement to finish a battle before starting it.

The zero reference means no further immediate action, not a claim that waiting has zero strategic cost. Actual opponent growth, next-turn income, preservation of assets, positioning and card future option value are not yet integrated. Their effects must be expressed as differences between plausible consequences, not a stack of unrelated modifiers. No production coefficient has been chosen.

Separate allocation probe measures incremental expected returns and expenditure along supplied linear routes; partial captures independently earn the supplied incremental returns. Compare equal-budget options in research; unspent budget is not discarded in gameplay. This is not a complete reinforcement optimizer. Tests use illustrative troop-equivalent values rather than calibrated game policy. Preserve 20 total troops (19 attackable) vs 5/5/5 as a future behavioral fixture: ordinary favorable opening should proceed; subsequent real casualties govern reassessment. No full-route readiness veto. No universal stopping ratio. No forced aggression.

Bounded exact domain remains research-only. No runtime imports. Historical Alpha21–24 comparison outstanding. Next integration should isolate attack evaluation from movement and reinforcement, verify real board-level behavior and computational performance, retain known regression seeds, and avoid release promotion until broader validation.
