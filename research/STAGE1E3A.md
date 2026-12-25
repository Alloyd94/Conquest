# Awareness IV — Stage 1E.3A: isolated force responsibility baseline
Preserves the uploaded Stage 1E.2 research directory unchanged. Intended frozen production commit: 5367e13e05c98875e03dd7f5ac160e4da0eb5eb3. No production files or GitHub changes. Node 22.

Run from repository root:
```
node --test research/force-responsibility.test.mjs
node research/responsibility-audit.mjs
```
10/10 new tests passed; 24,000 timed assessments on synthetic graphs, excluding warmups. Existing suite was attempted but six test files failed to load because production js/ modules are absent from the uploaded ZIP. Prior recorded 51/51 and 31/31 results remain historical, not revalidated. No browser or whole-turn test.

Model: compile static undirected topology once; each assessment validates claimed territories, traverses friendly connectivity from source, enumerates friendly borders, and records local largest adjacent enemy stack as a crude demand proxy. Desired recovery excludes one mandatory source garrison. Expendable means mobile strength above that proxy, not permitted losses or tactical advice. All inputs read only. comparePositions describes caller-supplied before/after states; it neither simulates nor validates legal combat/fortification. No search, automated alternative positioning, operational integration, policy, or veto.

Limitations: one-hop threat proxy misses enemy reinforcement, multi-hop routes and combined attacks; sum of demands may double-count a single enemy army. Connected holdings are not proof that source protects all those holdings. Friendly component membership does not establish overlapping defensive coverage or legal ability to move multiple armies. Redundant protection, dynamic objectives, actual recovery reachability after combat, and superior-chokepoint discovery are pending. Static topology reuse is tested indirectly by benchmark; no dynamic cache or cache hit-rate measurement. Heap delta is GC-sensitive and not a leak test. Runtime on synthetic graphs is not representative of full AI turns, mobile browsers, or combat DP. Existing feasibility module still has 256-troop research bound; new assessment has no such bound. Do not interpret local recognition as strategic correctness.
