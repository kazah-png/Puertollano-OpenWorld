# Working notes for coding agents

Read `WORLD_STATUS.md`, `ROADMAP.md` and `DEVELOPMENT_LOG.md` before changing anything. Continue from the current state.

- Talk to the project owner in Spanish. Everything in the repository is in English. Player text is Spanish (Spain) first, English second.
- World frame of the prototype: metres, +X east, -Z north. Unreal: centimetres, +X east, +Y south. Origin EPSG:25830 403713, 4282700.
- `Data/Generated` is built by `Tools/GIS/build_world.py`. Never edit it by hand. Registries come from `Tools/Validation/write_registries.mjs`.
- After pipeline changes: `build_world.py`, `validate_world.py`, `export_unreal.py`, then `npm run build` and `npm test` in `Prototype`.
- Rules without rendering live in `arch.js`, `gait.js`, `economy.js`, `law.js` and are tested in Node. Keep them free of three.js.
- Facade parameters are a pure function of building id and cadastral data. Change `genome()` and run `Tests/facade_diversity.mjs`.
- Interiors stay invented and labelled `FICTIONALIZED` unless a public, reusable reference is recorded.
- Never model real security, police procedure, bank vaults or restricted industrial interiors. The police station, bank and heist are fictional.
- Real residents, brands and business names stay out.
- Do not claim that Unreal code works until it has been compiled and run. Do not call something tested unless a check ran.
- Log decisions and results in `DEVELOPMENT_LOG.md`.
