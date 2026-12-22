# World and feature status

Tested means an automated check in `Tests/playthrough.mjs` or `Tools/Validation/validate_world.py` covers it. Only the browser prototype is playable.

| Feature | Status | Notes |
|---|---|---|
| Terrain, streets, footprints | Tested | See `Documentation/WorldDesign/GEOGRAPHIC_FIDELITY.md` |
| Walking, sprint, jump, crouch, collision | Implemented; walking tested | No climbing |
| Driving, enter and leave cars | Tested | 5 original types, damage, handbrake; no motorcycles or buses |
| Puertollano to Argamasilla by road | Tested | Driven end to end with simulated keys |
| GPS, map, minimap | Tested routing; UI implemented | Pedestrian routing planned |
| Traffic | Tested for flow and lane keeping | Signals, roundabout yielding; crossings partial |
| Pedestrians | Tested for pavements | No schedules per person |
| Mission framework | Tested with mission 1 | Data-driven JSON |
| Missions 2 and 3 | Tested step by step | The test places the player at each point |
| Taxi work | Tested | Discoveries are implemented, not tested |
| Save and load | Tested | 3 slots, autosave, versioned; missions restart from the beginning |
| Interior | Tested | One fictional bar |
| Day and night, rain, cloud, fog | Implemented | No seasons |
| Audio | Implemented, not checked by ear | Synthesised |
| Spanish and English | Implemented | |
| Gamepad | Implemented, not tested on hardware | |
| Unreal Engine 5 project | Source written, **not compiled** | Engine not found on the target computer |
| Inventory, property, garage, customisation, campaign | Planned | |

## Coverage

| Area | State |
|---|---|
| Puertollano urban area | Streets, footprints, storeys from source |
| PAU | Streets and buildings from source |
| Argamasilla de Calatrava | Real streets; most houses approximated |
| Surrounding countryside | Terrain and land use to 12 x 12 km |
| El Villar, Almodóvar del Campo | Not started |

## Known issues

- Underpasses are drawn at surface level, so the railway underpass crosses the tracks.
- Large car parks and plazas have no surveyed detail.
- Some trees overlap low roofs beside parks.
