CONQUEST - AWARENESS IV PLAYTEST
Source: Alloyd94/Conquest / integration/awareness-iv
Commit: 380e41493e711a852f401f96a131fef9d54db3ee
Test run: https://github.com/Alloyd94/Conquest/actions/runs/51834864059

WINDOWS QUICK START
1. Extract the entire ZIP into a normal folder (do not run inside the archive).
2. Double-click Launch-Conquest.cmd. No Git, Node, Python, or admin access needed.
3. The default browser should open http://127.0.0.1:48765/
   If it doesn't, paste that URL into Edge or Chrome.
4. Leave the launcher window open while playing.
5. Choose New Campaign > Battlefield > Configure Campaign.
6. Set AI strategy to Awareness IV (experimental). Classic AI is the default.
7. Play normally. Export the current report (Menu > Export current report) or
   the final report after victory. Close the launcher when finished.

This launcher runs the included PowerShell script under a process-only execution
policy override. It does not change Windows settings or open a network port
outside this computer. Review the CMD and PS1 files if desired. The game is
served from this folder only, with no internet connection needed.

Use the same browser and address each time to resume your playtest save.
The normal hosted Conquest site uses a different browser origin, so its save
and service worker are separate. Do not clear browser site data. To preserve
a playtest, export a backup from Settings & Field Manual > Backup & recovery.

FIRST PLAYTEST
- World: use the Australia opening from the recent report, cards enabled.
- Europe: try the North Africa/Middle East opening and see how AI opponents
  respond to economic growth.
- Export the report even if the game feels uneventful or is unfinished.
- Record any unusually long AI pauses, repeated holds or pointless attacks.

KNOWN LIMITATIONS
Live cards function normally; forecasts ignore future card transactions.
The strategic policy is shared across personalities; opening and card
decisions retain their established personalities. Europe forecasts can take
longer, but calculations run in a worker. The experimental urgency and risk
variants remain disabled. This is a playtest, not a release.

Troubleshooting: if the port is busy, close any older playtest launcher.
If the browser shows a stale build after replacing the package, close all
playtest tabs and reopen the launcher. Do not change the localhost port,
as that changes the save origin.
