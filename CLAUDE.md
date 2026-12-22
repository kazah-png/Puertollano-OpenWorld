# Working notes for coding agents

Read `WORLD_STATUS.md`, `ROADMAP.md` and `DEVELOPMENT_LOG.md` before changing anything. Continue from the current state.

- Talk to the project owner in Spanish. Everything in the repository is in English. Player text is Spanish (Spain) first, English second.
- World frame of the prototype: metres, +X east, -Z north. Unreal: centimetres, +X east, +Y south. Origin EPSG:25830 403713, 4282700.
- `Data/Generated` is built by `Tools/GIS/build_world.py`. Never edit it by hand. Registries come from `Tools/Validation/write_registries.mjs`.
- After pipeline changes: `build_world.py`, `validate_world.py`, `geography.py`, `export_unreal.py`, then `npm run build` and `npm test` in `Prototype`. Browser suites use about 2.3 GB each: run them one at a time.
- Heights: use `edgeY` or `surfaceHeight` with a reference height, never `groundHeight` alone, wherever something can be on a bridge.
- Corrections by hand go to `Data/Overrides/overrides.json` or `Prototype/src/landmarks.js`, never into the generated data. `placement.js` applies them at load. Each has an id, a reason and a confidence class.
- After touching roads, placement or landmarks run `Tests/placement.mjs`; after vehicles, jobs or services, `Tests/handling.mjs` and `Tests/services.mjs`.
- Player lines that change with the character go through `voice()` in `persona.js`.
- Hospital, fire and police work is entertainment: no medical steps, no real procedures or layouts.
- Built files and binaries are not committed. Releases: `Documentation/TechnicalDesign/DESKTOP.md`.
- Rules without rendering live in `arch.js`, `gait.js`, `economy.js`, `law.js` and are tested in Node. Keep them free of three.js.
- Facade parameters are a pure function of building id and cadastral data. Change `genome()` and run `Tests/facade_diversity.mjs`.
- Interiors stay invented and labelled `FICTIONALIZED` unless a public, reusable reference is recorded.
- Never model real security, police procedure, bank vaults or restricted industrial interiors. The police station, bank and heist are fictional.
- Shops use real public names, only from the registry (`Tools/GIS/places.py`). Never invent a business inside a real building; an unconfirmed position stays `UNVERIFIED` and out of the game. No logotypes. Invented places are free-standing and labelled.
- Never name or depict real private residents.
- Do not claim that Unreal code works until it has been compiled and run. Do not call something tested unless a check ran.
- Log decisions and results in `DEVELOPMENT_LOG.md`.
