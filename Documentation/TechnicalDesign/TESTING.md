# Testing

| Suite | Command, from `Prototype` | Covers |
|---|---|---|
| Rules | `node ../Tests/unit.mjs` | Gait, checkout, stock, opening hours, resale, heat, reputation, career |
| Facades | `node ../Tests/facade_diversity.mjs` | Repetition between neighbouring buildings |
| Playthrough | `node ../Tests/playthrough.mjs` | Mission 1 played with simulated keys, saves, bar, traffic, missions 2 and 3, taxi |
| Systems | `node ../Tests/systems.mjs` | Doors, every interior, shop, clothes, home, dealer, workshop, 22 vehicles, jobs, police, pursuit, combat, heist, bullring, street sweep, oncoming traffic, save migration |
| Phase III | `node ../Tests/world.mjs` | Wall and roof rays, bridges and underpasses, premises, pedestrians, radio levels, inventory, map, starts, decoration, payments, job levels |
| Handling | `node ../Tests/handling.mjs` | Steering, grip under throttle, presets, damage, fuel, collisions between masses; no browser |
| Services | `node ../Tests/services.mjs` | Boarding, vehicles left behind, bailing out, fuel, repair by part, bus lines, fire and ambulance shifts, football, passage, character, key remapping, inspector, pedestrians’ heading |
| Placement | `node ../Tests/placement.mjs` | Whole map: trees, lamps, signs, bays, stops, road surface, railway, bridges, fences, routes between the places named by the owner, street width. Writes `Data/Generated/placement_report.json` |
| Phase V | `node ../Tests/phase5.mjs` | Defects reported more than once, phone, destination, boarding, stairs, falls, terraces, oncoming traffic, signs |
| Places of phase V | `node ../Tests/landmarks.mjs` | Overrides, monuments, steps and ramps walked on foot, gates and hours, court, tobacconists, station, ambulance base, patrols |
| Phase VI | `node ../Tests/phase6.mjs` | Underpass and passage walked both ways, gear, ten missions, retry and cancel, Lika, residents, street events, new jobs, directions on foot |
| Phase VII | `node ../Tests/phase7.mjs` | Gym access and nine exercises, limits of training, effects, saves of 0.0.2, phone app, night merchant around the clock, world events from start to end, seeds, rebuilt fronts, news after an update |
| Architecture | `node ../Tests/architecture.mjs` | Identifiers and hand-made fronts after the world is rebuilt in another order. Needs no browser |
| Roads | `node ../Tests/roads.mjs` | All 380 km of road: width, steps, slopes, tilt, junctions, one-way ends, false bridges, things on the carriageway. Fails when a count grows; `--write` accepts the new counts |
| Updater | `node ../Tests/updater.mjs` | Signature, tampering, hashes, missing space, cut download, rollback at every point, no browser |
| Updating a packaged game | `node ../Tests/updater-e2e.mjs` | Three packaged versions: one updates itself to the next, the third crashes and is taken back |
| Updating the published game | `UPDATE_SIGNING_KEY=… node ../Tests/updater-published.mjs --old <v0.0.2 tar.gz> --new <v0.0.3 tar.gz>` | The untouched package players downloaded: no offer without the signed list, no connection, damaged download, and the real update with its save |
| Updating from the real GitHub | `node ../Tests/updater-live.mjs` | This version, packaged with an older number, finds, downloads, checks and installs the release that is published, with no local feed. Runs on Windows and Linux in `desktop.yml` |
| Tour of the municipality | `node ../Tests/tour.mjs [--shots folder]` | Sixteen areas: one real drive with the keyboard and a walk in each; recoveries, walls, ground, page errors (about 18 minutes) |
| Registries | `python ../Tools/Validation/registries.py` | References and shop fronts: fields, classes, dates; writes both pages |
| Benchmark | `node ../Tools/Validation/benchmark.mjs` | Logic time per frame, draw calls and memory on four routes |
| World | `python ../Tools/Validation/validate_world.py` | Geography against its sources |
| Places | `python ../Tools/Validation/geography.py` | Landmark distances, premises, clearances, terrain patches; writes the dashboard |
| Desktop | packaged program with `--smoke-test` | Picture, sound, saves |

`npm test` runs every Node suite. `CHROME_PATH` may point to a Chromium binary. Add `--shots dir` to the browser suites for screenshots.

The browser suites render in software and step time by hand. They prove logic, not frame rate, feel or sound. The systems suite moves the player with `PT.teleport`; only mission 1 is driven end to end.

Each browser suite writes its last result next to itself (`Tests/last_run*.json`, not committed).

## Last full run before 0.0.1

22 December 2026, commit 78054d6, on the GitHub build server and locally: unit 25/25, handling 20/20, facades within limits, playthrough 18/18, systems 24/24, world 19/19, services 20/20, placement 12/12, phase5 22/22, landmarks 17/17.

One check of phase5 (the legs of pedestrians stop when the body stops) failed once for a single person in one local run and passed in the others. The cause was not found.

## Release builds of 0.0.1

The first run of the tag (51133996802) published nothing: the packaged game passed on Windows, macOS, Fedora, Arch and the Ubuntu build machine, but ran out of the 7 minutes on Debian 12 and Ubuntu 22.04. Debian 12 had also failed in the earlier manual runs. With SwiftShader forced on the four containers, all of them finish in under 2 minutes (run 51137469089), which built the unchanged tag commit 01338c9 and filled the release.

So on those two systems **without a graphics card driver** the game may take many minutes to load. With a real graphics card they were not measured.
