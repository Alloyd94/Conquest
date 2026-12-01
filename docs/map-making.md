# Battlefield workshop

One game, many worlds. Maps are local content, not new rules. No network services, ads, external fonts or runtime dependencies.

## Workflow

1. Choose a recognizable silhouette, territory count, region membership and provisional bonuses. Sketch the logical graph first. The first new map is Classic World: 42 territories, six regions. Future Earth and fictional maps follow the same format.
2. Create a candidate JSON outside maps/ (for example workshop/world-classic.json). Use Crown Isles as the reference for schemaVersion 1 and art. Stable lowercase territory IDs, unique names, region IDs A–M, numeric logical x/y, integer continent, undirected edges listed once, seaCrossings as a subset of edges. Keep logical geography independent of SVG artwork. Choose bonuses with region size, external borders and ease of defense in mind.
3. Draw original simplified SVG territory paths in a shared coordinate space. Each territory art has d and center [x,y]; each region has color and art {d,label,leader,anchor}; map art has viewBox [x,y,width,height]. Region d is the exterior silhouette, not a collection of internal borders. Land neighbors share a boundary; corner contact alone is not a connection. Islands use explicit dashed crossings. Keep names and count anchors inside their territory. Use water-space labels and solid leaders.
4. Run node tools/map-workshop.mjs workshop/world-classic.json workshop/world-classic.html. Review the diagnostics and open the self-contained HTML locally. Switch between neutral, region and sample ownership views. Inspect shared borders, routes, label collisions and mobile readability. The preview is a static design aid, not a game.
5. Review graph statistics, then simulate candidate maps using node tools/sim.mjs --map-file=workshop/world-classic.json --games=100 --seed=11001. Inspect multiple roster sizes, first-player distribution, completion rate and human playtests. Geometry diagnostics are not proof of balance.
6. Approve the design before adding it to maps/, registering it in js/maps.js and updating setup defaults as appropriate. Add map-specific topology regression tests and browser checks, include the map in sw.js assets, bump the release and run node tools/release-hashes.mjs. Check offline play and save compatibility before merging.

## Compatibility

Do not change existing map IDs or topology underneath saved campaigns. Retire Six Realms from new-game selection only when a replacement is approved; retain its catalog entry and JSON for loading saves and historical tests. Do not delete old assets. Drafts and previews stay outside runtime maps/ and are never precached. Each map should be independently reviewable. Use original geometry and keep reference material separate from shipped assets.

## Visual review checklist

- All playable territory shapes easy to distinguish; no overlapping hit areas.
- Every land border and sea route agrees with the adjacency graph.
- Region colors differ from nearby region colors; no ambiguous islands.
- Names, troop counts and bonus callouts legible at fit and zoom.
- No changes to dice, AI personalities or common game rules.
