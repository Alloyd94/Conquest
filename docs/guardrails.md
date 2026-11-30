# Conquest: project guardrails

The product is an enjoyable, lightweight, fully offline territory strategy game for solo play and local pass-and-play. A network may be needed for initial installation or updates; no ongoing connection, account, ads, telemetry, paid service or backend may be required for gameplay.

- Preserve fair dice, common rules for all factions, manual rolling, optional blitz, and local player choice.
- Personality means strategic preference, not hidden resources, altered odds or privileged information. Balanced is planned; Strategist may become stronger through better decisions, not cheats.
- Lore, rivalries, extra awards and presentation are optional enhancements, not prerequisites for a campaign. Keep generic colors and maps available.
- Avoid unnecessary runtime dependencies. Keep engine logic independent of browser DOM and storage.
- Before merging behavioral changes: deterministic tests, pinned simulation cohorts where relevant, and browser smoke testing for UI changes. No silent changes to rules or historical metrics.
- Preserve saved campaigns and exports; plan migrations before changing schemas. Do not promise permanent browser storage.
- Finish offline installation and verify airplane-mode play before calling the product fully offline.

## Foundation milestones
1. Separate report rendering from main controller, centralize AI profiles and map catalog, pin historical experiment cohorts.
2. Separate setup, board, and controls; introduce browser smoke tests and readable formatting.
3. Plan IndexedDB migration and export/import recovery, then implement service-worker asset caching with versioned updates and offline tests.

Do not bundle AI tuning or new gameplay into maintenance changes. Keep each pull request independently reviewable.
