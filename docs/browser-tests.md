# Browser smoke tests

The CI runner is pinned to Ubuntu 24.04 to avoid unexpected OS compatibility changes.

Alpha.13 adds a separate GitHub Actions Chromium smoke workflow. Playwright is installed only on the test runner; it is not a game dependency and is not loaded by the application.

Desktop: setup, color swap, Player label, complete two-player draft, reinforcement, dice selection, fortify/attack transitions, camera and save/resume.

Mobile emulation: six-AI spectator configuration, pause, region colors, speed changes, resume and landscape viewport.

Run locally with Node 22:
```sh
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
node browser/smoke.mjs
```

The runner serves the checked-out files on loopback, using isolated browser contexts. Failures capture screenshots in browser-artifacts. Engine tests remain independent. This is Chromium coverage, not proof of native Safari compatibility or offline operation.
