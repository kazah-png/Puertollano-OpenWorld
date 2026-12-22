# PUERTOLLANO: OPEN WORLD

An open-world game set in a geographically reconstructed Puertollano (Ciudad Real, Spain) and the road to Argamasilla de Calatrava. Streets, buildings and terrain come from open geographic data; characters, businesses, interiors and events are fictional.

**Status: playable prototype (0.2). It is not a finished game.** The prototype runs in a desktop browser and exists to test the world, the driving, the economy and the mission loop before the Unreal Engine 5 build. See [WORLD_STATUS.md](WORLD_STATUS.md) for what is tested, partial or planned.

## Play the prototype

Open `Prototype/dist/Puertollano-OpenWorld.html` in Chrome or Edge with hardware acceleration on. No installation, no connection needed. Press `F3` for a performance readout.

| Key | Action |
|---|---|
| WASD, mouse | Move or drive, look |
| Shift, Caps Lock, Space, Ctrl | Sprint, hold to stroll, jump or handbrake, crouch |
| E, F | Interact, enter or leave a vehicle |
| I or Tab | My things: bag, clothes, reputation, vehicles, homes, work |
| M | Map: click to set a GPS destination |
| V, H, L, R, G | Camera, horn, lights, radio, police siren |
| J | Taxi work, in a car |
| X | Photo camera, during a photography job or once you own one |
| Right mouse, left mouse | Aim and fire the Chispa, an invented stunner |
| T, N | Skip an hour, change the weather |

A standard gamepad also works.

## What is in it

- 15,991 buildings with real footprint, storeys, year and use; facades grown from 15 architectural families and 6 landmark designs.
- 484 enterable businesses, 16 homes to buy or rent, an auditorium with evening shows, town hall lobby, Casa de Cultura, museum, station, bath house and a walkable bullring.
- 20 vehicles, a dealer, workshops, a used market.
- Jobs: taxi, courier, bus route, photography, and a career in a fictional district police force.
- Six missions, reputation on six axes, a fictional wanted system.

## Repository

| Path | Contents |
|---|---|
| `Data/Geographic` | Cached source data: cadastre, OpenStreetMap extract, elevation, orthophoto |
| `Data/Generated` | World package built from it, business registry, Unreal export |
| `Tools/GIS` | Source download and world generation |
| `Tools/Validation` | Comparison of the world with its sources, registry writer |
| `Tools/AssetPipeline` | Unreal heightmap and city export |
| `Prototype` | Playable prototype (three.js) |
| `Game` | Unreal Engine 5 project foundation, not compiled yet |
| `Tests` | Rule tests, facade repetition, playthrough, systems |
| `Documentation` | Design, fidelity, registries, performance, licensing |

## Build

```bash
pip install -r Tools/requirements.txt
python Tools/GIS/build_world.py            # sources -> world package
python Tools/Validation/validate_world.py  # writes the fidelity report
python Tools/AssetPipeline/export_unreal.py
cd Prototype && npm install && npm run build
npx playwright install chromium && npm test
node ../Tools/Validation/write_registries.mjs
```

For Unreal Engine see [Documentation/TechnicalDesign/UNREAL_SETUP.md](Documentation/TechnicalDesign/UNREAL_SETUP.md).

## Licences

Code: MIT. Data: Dirección General del Catastro (INSPIRE); © OpenStreetMap contributors (ODbL 1.0); MDT05, MDT25 and PNOA CC BY 4.0 scne.es (Instituto Geográfico Nacional). Details in [DATA_SOURCES.md](DATA_SOURCES.md) and [Documentation/Licensing/LICENSING.md](Documentation/Licensing/LICENSING.md).

Independent project, not affiliated with the city council, any police force or any company.
