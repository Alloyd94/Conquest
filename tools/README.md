# Simulation Lab

Run locally with Node.js: `npm run sim -- --games=100 --map=crown-isles --seed=42`.

Optional flags: `--personalities=Economist,Disruptor,Geographer,Consolidator`, `--troops=36`, `--cards=false`, `--rounds=150`. Output is JSON, including individual seeds, shuffled seats, first player, wins, entries, unfinished games and stop reasons. Redirect output to a file using `> results.json`. No browser UI or save writes. Win rate per personality entry is wins / entries; report completion rate separately. Round caps are not victories. Same seed and options reproduce results on the same engine version.
