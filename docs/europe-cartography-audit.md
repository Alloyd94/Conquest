# Europe cartography audit — Alpha 31

Scope: drawn geometry vs game graph, not historical geography or balance. Baseline: europe-balance-iii-fixed (Alpha 30). 181 territories, 16,290 unordered pairs, 361 land edges and 35 designated sea routes. Lisbon–Estremadura already removed in Alpha 30.

Method: compare nearby parallel segments, then sample nearest unobstructed polygon boundaries at one drawing-unit intervals (5-unit gap, bounding-box culling, midpoint check for intervening polygons). Review local polygon silhouettes and neighbor lists. Geometry is approximate and not a guarantee of intended topology. Corner proximity is not a border.

## Applied additions

| Land connection | Approximate supported boundary length (drawing units) |
|---|---:|
| Languedoc – Savoy | 29 |
| Mazovia – Black Russia | 29 |
| Saxony – Brunswick | 22.7 |
| Rome – Tuscany | 20.4 |
| Asturia – Minho | 19.7 |
| Bavaria – Carinthia | 18.3 |
| Franche-Comté – Baden | 15.6 |
| Wallachia – Banat | 15.5 |
| Venice – Switzerland | 15.5 |
| Provence – Genoa | 15.2 |
| Papal States – Lombardy | 11.4 |
| Red Russia – Bessarabia | 9.2 |
| Champagne – Palatinate | 9.1 |
| Moravia – South Prussia | 8.9 |

## Retained / deferred

- Picardy–Palatinate: only ~4 units of nearest-boundary support; ambiguous junction, not added.
- Copenhagen–Schleswig-Holstein and Basilicata–Sicily: water separation, not missing land borders. Preserve established sea-route design (including Naples–Sicily); new sea routes require deliberate balance review.
- Saint Petersburg–Lavonia and Bavaria–Vienna: higher-resolution boundary sampling supports both short existing connections. Retained; consider visual clarification.
- All 35 existing sea crossings remain in the graph. No sea route additions or deletions.
- All territory label anchors inside the viewBox. Nine center anchors outside their own polygons (Morocco, Baghdad, Arabia, Mecca & Medina, Cairo, Armenia, Saint Petersburg, Circassia, Mingrelia); diagnostic, not proof of a label error. Visual review of callouts, labels at mobile/fit zoom and route line clarity remains outstanding. No artwork changes in this topology patch.

## Result

396 → 410 edges; 361 → 375 land edges, 35 sea crossings; 181 territories, 18 regions, 72 total regional bonus troops. Map remains connected. No changes to geometry, labels, bonuses, AI or engine. Retain previous map IDs/assets for existing saves; newly selected Europe uses audited map. New edges may alter strategic balance; evaluate after playtests, not by silently tuning bonuses.

Reproduce diagnostics: node tools/europe-adjacency-audit.mjs maps/europe-balance-iii-audited.json
