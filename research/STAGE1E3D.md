# Awareness IV — Stage 1E.3D: live operational lifecycle
Frozen GitHub commit `5367e13e05c98875e03dd7f5ac160e4da0eb5eb3`. The eight restored production files are exact Git blob matches (see `../FROZEN_ENGINE.json`). No production source changes or GitHub writes. This archive is a minimal engine checkout plus cumulative research, not a full game distribution.

## New research
`operational-lifecycle.mjs` combines the existing assigned-route executor with live settled-state expenditure, responsibility, hypothetical recovery options and static income deltas calculated by the actual engine (including Model K). Initial ownership income is cached, and recalculated only when captures change ownership. Pending advances must settle before a full-advance report is generated. Final victory is accounted for separately without forcing advancement or fortification. The caller explicitly chooses when to stop, which enemy-only follow-on route to assign and whether/where/how much to fortify. One actual connected engine fortification or skipping movement ends the turn. Legal interior recovery destinations may be chosen even if not listed in the border-focused options. No strategic ranking, automatic objective selection, automatic stopping policy beyond the inherited experimental floor, or difficulty adjustment has been added.

## Validation
Node 22.16.0. The following command runs 106 tests from original unmodified research files and the new 24 lifecycle tests:
```
node --test research/{force-responsibility,responsibility-transformation,operational-expenditure,operation-execution,operational-feasibility,destination-discovery,compound-operations,strategic-relocation,operational-lifecycle}.test.mjs
```
Nine additional existing preparation tests were run from a temporary copy of `operation-preparation.test.mjs`, removing only its `aiStep` import and the single legacy AI integration test. All passed. That temporary copy was removed to prevent duplicating tests in a full repository checkout. `preparation-engine-subset-results.txt` preserves results. One legacy AI research test remains unrun because `js/ai.js` is absent. The previously reported original engine tests and browser regression have not been rerun. All 43 earlier research files are byte-identical.

```
node research/lifecycle-audit.mjs
```
600 paired seeded experiments (200 each on synthetic 42-, 181-, and 480-territory graphs), with the same assigned route, recovery amount and dice seeds, verify full state equality before and after resolution against the old execution adapter plus ordinary engine fortification. All pairs complete the assigned four-target expedition; this is not a general success rate. Timings include initialization and combat; resolution is measured separately. No browser or integrated whole-turn timing guarantee. Benchmark JSON contains the actual seeded four-bonus example and raw aggregate timings.

## Limits and next work
The adapter is single-turn, single-spearhead, full-advance, and uses the existing exact probability executor's 256-troop bound. Redirects are caller-assigned (max 8, total captured route length max 30). No multi-turn operation persistence, automatic rerouting, multiple simultaneous armies, full-map production search or save/reload. Local adjacent-stack demand estimates do not model distant threats or future enemy reinforcements. Static income deltas are not guaranteed next-turn losses; enemies may retake regions. The adapter repeats full settled-state responsibility/accounting passes and needs profiling/optimization before production. Existing probability cache and large-army bounds also require attention. No behavioral or production promotion is implied.
