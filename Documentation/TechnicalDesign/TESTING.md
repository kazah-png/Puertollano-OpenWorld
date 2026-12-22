# Testing

| Suite | Command, from `Prototype` | Covers |
|---|---|---|
| Rules | `node ../Tests/unit.mjs` | Gait, checkout, stock, opening hours, resale, heat, reputation, career |
| Facades | `node ../Tests/facade_diversity.mjs` | Repetition between neighbouring buildings |
| Playthrough | `node ../Tests/playthrough.mjs` | Mission 1 played with simulated keys, saves, bar, traffic, missions 2 and 3, taxi |
| Systems | `node ../Tests/systems.mjs` | Doors, every interior, shop, clothes, home, dealer, workshop, 20 vehicles, jobs, police, pursuit, combat, heist, bullring, street sweep, oncoming traffic, save migration |
| Phase III | `node ../Tests/world.mjs` | Wall and roof rays, bridges and underpasses, premises, pedestrians, radio levels, inventory, map, starts, decoration, payments, job levels |
| World | `python ../Tools/Validation/validate_world.py` | Geography against its sources |
| Places | `python ../Tools/Validation/geography.py` | Landmark distances, premises, clearances, terrain patches; writes the dashboard |
| Desktop | packaged program with `--smoke-test` | Picture, sound, saves |

`npm test` runs the first five. `CHROME_PATH` may point to a Chromium binary. Add `--shots dir` to the browser suites for screenshots.

The browser suites render in software and step time by hand. They prove logic, not frame rate, feel or sound. The systems suite moves the player with `PT.teleport`; only mission 1 is driven end to end.

Each browser suite writes its last result next to itself (`Tests/last_run*.json`, not committed).
