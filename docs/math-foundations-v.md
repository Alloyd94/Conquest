# Mathematical Foundations V — first attack ablation

Stage IV passed 5 tests; engine 246 pass, known Architect regression remains. Optional stopping probes reveal that even a 39:5 attack may be declined with a low supplied capture return. Do not integrate arbitrary utility coefficients as a finished policy.

Four scratch-checkout policies, 18 campaigns each (72 total):
- control: unchanged Alpha26
- relative: replace standard non-Architect military cost and capped advantage with proportional terms; independent adjacent threats exclude target. Architect and Disruptor scoring unchanged.
- relative-open: also remove attack-phase readiness and recover exclusions, Architect hard reserve veto and Disruptor readiness filter. Only legal attackable source counts pass these particular filters; other downstream scoring remains unchanged.
- relative-open-direct: additionally bypass layered strategic attack selection, compare top legacy-plus-relative candidate against zero. This is an ablation, not the intended final policy.

Reinforcement and movement planners remain unchanged. The relative score is also used by legacy candidate queries during initial placement and card exchange unless explicitly isolated; the patch must preserve original non-ready evaluation to avoid that confound. See implementation. No optional-stopping kernel wired into engine. Measure completion, quiet rounds, peak stack and combat activity across three known regressions plus three seeds per playable map. Starting conditions are matched across variants, but initial decisions may diverge if policy differs. No guarantees of comparable dice after divergent actions. No change to shipped JS or main. Historical study outstanding. Future test: isolated 20 total vs 5/5/5 and actual casualty reassessment, legitimate defensive restraint, card acquisition. Do not choose solely by completion rates.
