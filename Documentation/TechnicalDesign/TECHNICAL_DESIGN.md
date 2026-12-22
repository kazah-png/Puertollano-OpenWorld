# Technical design

```text
Catastro, OpenStreetMap, IGN  ->  Data/Geographic  ->  build_world.py  ->  Data/Generated/world.json.gz, dem.bin.gz
                                                 |                     |                    |
                                         validate_world.py     Prototype (browser)   export_unreal.py -> Game (UE5)
```

## World package

- Terrain: 800 x 1050 samples at 10 m, 480 x 480 at 25 m around it, 0.05 m steps.
- Land cover: 14 classes on the same grids.
- Road graph: nodes and directed or two-way edges with class, width, lanes, limit, parking and flags.
- Building groups: family, year, dwellings, units, commercial units, name, storeys, source.
- Building parts: height, storeys, family, group, roof colour, tile flag, footprint, courtyards.
- Shops, homes and landmark doors with position and heading.
- Points: trees, lamps, crossings, signals, stops, benches, named places.

## Prototype

- `terrain.js` paints roads, pavements and land use per 250 m tile from vector data into distance-field textures.
- `arch.js` turns a building id and its cadastral data into facade parameters. `city.js` builds walls, roofs and near detail from them; openings with depth, brick, stone and shop windows are evaluated in the fragment shader.
- `vehicles.js` runs a planar bicycle model with saturating tyres at 120 Hz, and lane-based traffic with car-following, yielding and signals.
- `gait.js` gives ankle and pelvis positions for any speed and phase; `people.js` solves the legs and draws instanced figures.
- `rooms.js` builds interiors 1,600 m above the city, 90 m apart, on first entry. `doors.js` indexes street doors and draws all shop signs in one call.
- `economy.js` and `law.js` hold rules without rendering. `systems.js` connects them to the game; `ui.js` draws every shop, service and status screen.
- Saves are version 2. Version 1 saves load and gain the new fields.
- `nav.js` is A* over the graph.

## Unreal Engine plan

| Concern | Choice |
|---|---|
| Streaming | World Partition with One File Per Actor, HLOD for city blocks |
| Terrain | One 1009 x 1009 Landscape at 10 m; split into regions later |
| Buildings | Blockout from `city.bin`, then PCG facade kits with Nanite |
| Vehicles | Chaos Vehicles, tuned to the prototype's measured figures |
| Traffic and people | Mass Entity with StateTree near the player |
| Missions | Data Assets mirroring the JSON schema |

With 8 GB of VRAM the working target is 1080p with Lumen on medium and a capped texture pool. No frame rate is promised before measuring.
