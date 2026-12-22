# PUERTOLLANO: OPEN WORLD

An open-world game set in a geographically reconstructed Puertollano (Ciudad Real, Spain) and the road to Argamasilla de Calatrava. Streets, footprints and terrain come from open geographic data; characters, businesses and events are fictional.

**Status: playable geographic prototype (0.1). It is not a finished game.** The prototype runs in a desktop browser and exists to test the world, the driving and the mission loop before the Unreal Engine 5 build. See [WORLD_STATUS.md](WORLD_STATUS.md) for what is tested, partial or planned.

## Play the prototype

Open `Prototype/dist/Puertollano-OpenWorld.html` in Chrome or Edge with hardware acceleration on. No installation, no connection needed. Press `F3` for a performance readout.

| Key | Action |
|---|---|
| WASD, mouse | Move or drive, look |
| Shift, Space, Ctrl | Sprint, jump or handbrake, crouch |
| E, F | Interact, enter or leave a car |
| M | Map: click to set a GPS destination |
| V, H, L, R | Camera, horn, lights, radio |
| J | Taxi work, in a car |
| T, N | Skip an hour, change the weather |

A standard gamepad also works.

## Repository

| Path | Contents |
|---|---|
| `Data/Geographic` | Cached source data: OpenStreetMap extract, IGN elevation |
| `Data/Generated` | World package built from it, plus the Unreal export |
| `Tools/GIS` | Source download and world generation |
| `Tools/Validation` | Comparison of the world with its sources |
| `Tools/AssetPipeline` | Unreal heightmap and city export |
| `Prototype` | Playable prototype (three.js) |
| `Game` | Unreal Engine 5 project foundation, not compiled yet |
| `Scripts` | One-step GitHub publication |
| `Tests` | Automated playthrough |
| `Documentation` | Design, fidelity report, performance, licensing |

## Build

```bash
pip install -r Tools/requirements.txt
python Tools/GIS/build_world.py            # sources -> world package
python Tools/Validation/validate_world.py  # writes the fidelity report
python Tools/AssetPipeline/export_unreal.py
cd Prototype && npm install && npm run build
npx playwright install chromium && npm test
```

For Unreal Engine see [Documentation/TechnicalDesign/UNREAL_SETUP.md](Documentation/TechnicalDesign/UNREAL_SETUP.md).

## Licences

Code: MIT. Geographic data: © OpenStreetMap contributors (ODbL 1.0) and MDT05/MDT25 CC BY 4.0 scne.es (Instituto Geográfico Nacional). Details in [DATA_SOURCES.md](DATA_SOURCES.md) and [Documentation/Licensing/LICENSING.md](Documentation/Licensing/LICENSING.md).

Independent project, not affiliated with the city council or any company.
