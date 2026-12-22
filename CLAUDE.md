# Working notes for coding agents

Read `WORLD_STATUS.md`, `ROADMAP.md` and `DEVELOPMENT_LOG.md` before changing anything. Continue from the current state.

- Talk to the project owner in Spanish. Everything in the repository is in English.
- World frame of the prototype: metres, +X east, -Z north. Unreal: centimetres, +X east, +Y south. Origin EPSG:25830 403713, 4282700.
- `Data/Generated` is built by `Tools/GIS/build_world.py`. Never edit it by hand.
- After pipeline changes: `build_world.py`, `validate_world.py`, `export_unreal.py`, then `npm run build` and `npm test` in `Prototype`.
- Do not claim that Unreal code works until it has been compiled and run.
- Log decisions and results in `DEVELOPMENT_LOG.md`.
