# Technical design

```text
OpenStreetMap, IGN  ->  Data/Geographic  ->  build_world.py  ->  Data/Generated/world.json.gz, dem.bin.gz
                                                 |                     |                    |
                                         validate_world.py     Prototype (browser)   export_unreal.py -> Game (UE5)
```

## World package

- Terrain: 800 x 1050 samples at 10 m, 480 x 480 at 25 m around it, 0.05 m steps.
- Land cover: 14 classes on the same grids.
- Road graph: nodes and directed or two-way edges with class, width, lanes, limit, parking and flags.
- Buildings: footprint, courtyards, height, storeys, type, and whether the height is an estimate.
- Points: trees, lamps, crossings, signals, stops, benches, named places.

## Prototype

- `terrain.js` paints roads, pavements and land use per 250 m tile from vector data into distance-field textures.
- `city.js` extrudes footprints. Windows, doors, shutters and shopfronts are evaluated in the fragment shader; balconies are geometry near the player.
- `vehicles.js` runs a planar bicycle model with saturating tyres at 120 Hz, and lane-based traffic with car-following, yielding and signals.
- `nav.js` is A* over the graph. `people.js` is instanced articulated figures.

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
