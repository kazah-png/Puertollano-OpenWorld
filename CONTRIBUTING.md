# Contributing

Read `WORLD_STATUS.md`, `ROADMAP.md` and `DEVELOPMENT_LOG.md` first. They say what works, what is planned and why things are the way they are.

## Ground rules

- Write code, comments, commits and documents in English. Player-facing text goes in Spanish (Spain) first, with English beside it. Lines that change with the character go through `voice()` in `persona.js`.
- Do not add material without clear redistribution rights. Register data in `DATA_SOURCES.md` and assets in `ASSET_REGISTRY.md`. Never use imagery, textures or geometry extracted from Google Maps, Google Earth or Street View.
- Keep characters fictional. Do not name or portray real private residents.
- Never model real security, police procedure, bank vaults, hospital operations or restricted industrial interiors. Hospital, fire and police work is entertainment: no medical steps, no real layouts.
- Shops use real public names, only from the registry (`Tools/GIS/places.py`) or with a recorded source. Never invent a business inside a real building. An unconfirmed position stays `UNVERIFIED` and out of the game. No logotypes. Invented places are free-standing and labelled.
- Interiors stay invented and labelled `FICTIONAL_INTERIOR` unless a public, reusable reference is recorded.

## Coordinates and heights

- Prototype: metres, +X east, −Z north. Unreal: centimetres, +X east, +Y south. Origin EPSG:25830 403713, 4282700.
- Use `edgeY` or `surfaceHeight` with a reference height, never `groundHeight` alone, wherever something can be on a bridge.

## World data

- `Data/Generated` is built by `Tools/GIS/build_world.py`. Never edit it by hand. Registries come from `Tools/Validation/write_registries.mjs`.
- Corrections by hand go to `Data/Overrides/overrides.json` or `Prototype/src/landmarks.js`. `placement.js` applies them when the game loads, so rebuilding the world keeps them. Each has an id, a reason and a confidence class.
- After pipeline changes: `build_world.py`, `validate_world.py`, `geography.py`, `export_unreal.py`, then `npm run build` and `npm test` in `Prototype`.

## Tests

- Browser suites use about 2.3 GB each: run them one at a time.
- Roads, placement or landmarks: `Tests/placement.mjs` and `Tests/phase5.mjs`. Vehicles, jobs or services: `Tests/handling.mjs` and `Tests/services.mjs`. Facades: `Tests/facade_diversity.mjs`.
- Rules without rendering live in `arch.js`, `gait.js`, `ragdoll.js`, `economy.js` and `law.js` and are tested in Node. Keep them free of three.js.
- Do not call something tested unless a check ran, and do not claim that the Unreal code works until it has been compiled and run. Update `WORLD_STATUS.md` honestly.
- A defect that comes back gets a regression check with its coordinates.

## Releases

Built files and binaries are not committed. See `Documentation/TechnicalDesign/DESKTOP.md`.

New missions are data: see `Documentation/GameDesign/MISSION_AUTHORING.md`.
