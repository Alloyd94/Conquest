# Offline installation

Alpha.16 precaches the full game shell, maps, manifest and icons. Open Conquest online once and wait for “Offline ready”. Then use airplane mode or disconnect and reopen. On iOS use Safari Share > Add to Home Screen; Chromium browsers may show Install Conquest. Installation is optional. Browser storage and installed app storage can differ, especially on iOS; use Backup & recovery to transfer data if necessary.

Updates install a complete new release cache before activation. Existing controlled tabs remain on their current worker; close every Conquest tab/window and reopen to activate an available update. Never clear site data merely to update, because that may delete campaigns. Cache and database are origin-local, subject to browser eviction. No remote requests are needed for gameplay after caching.

Release maintenance: bump the worker RELEASE, HTML entry script/style version, and corresponding precache entries together. Add every new runtime module/map to the precache manifest. The worker only handles its own scope and known asset URLs. Navigation query strings do not bypass an active release. The browser smoke suite exercises offline navigation, both maps, save/resume, a complete AI campaign and report export/history. Physical-device airplane-mode testing remains necessary.
