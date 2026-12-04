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

## Designer adjudication and local artwork corrections

- Picardy–Palatinate: keep disconnected; trim Picardy's eastern tip, adjust Champagne's adjoining corner and France's region outline. This clarifies the junction without adding a diagonal connection.
- Copenhagen–Schleswig-Holstein: unchanged, intentional water separation.
- Sicily: replace the Naples–Sicily edge and sea route with Basilicata–Sicily.
- Saint Petersburg–Lavonia: remove the edge, trim Lavonia's northeastern corner, and align the Baltic region outline.
- Bavaria–Vienna: remove the edge, retract Vienna's western extension and redistribute the local area to Bohemia and Carinthia, adding a Bohemia–Carinthia land edge. Bavaria's other edges remain.
- Refined audit after edits: zero sampled boundary support for Picardy–Palatinate, Saint Petersburg–Lavonia and Bavaria–Vienna; Bohemia–Carinthia has approximately 21.3 drawing units of support. No weak land edges. Only the intentionally disconnected Copenhagen–Schleswig-Holstein remains a missing candidate at the default threshold.
- Nine center anchors outside their own polygons remain a diagnostic, not proof of a label error. All label anchors inside the map viewBox. Human visual review of the revised junctions, mobile label readability, and sea-route presentation remains outstanding.

## Result

396 → 409 edges; 361 → 374 land edges, 35 sea crossings; 181 territories, 18 regions, 72 total regional bonus troops. Map remains connected. Net +13 land edges relative to Alpha 30. Local art changes only to six territory paths and two regional outlines. No changes to labels, bonuses, AI or engine. Previous live map IDs/assets remain unchanged for existing saves. This modifies the unreleased Alpha 31 revision before merging PR 53. New edges may alter strategic balance; evaluate after playtests, not by silently tuning bonuses.

Reproduce diagnostics: node tools/europe-adjacency-audit.mjs maps/europe-balance-iii-audited.json

## Alpha 32 sea route decision

Remove Munster–Guyenne, add Corsica–Sardinia and Corsica–Rome, retain Sicily–Crete and Munster–Galicia. New map ID europe-balance-iii-final; prior live maps preserved. 410 edges, 36 sea crossings. Geometry and regional bonuses unchanged. This map is the shared baseline for the economy study. No economic changes in the live game.
