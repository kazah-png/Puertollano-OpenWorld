# World and feature status

"Tested" means an automated check in `Tests/` or `Tools/Validation/validate_world.py` covers it. "Implemented" means it works in the build but no automated check covers it. Only the browser prototype is playable.

| Feature | Status | Notes |
|---|---|---|
| Terrain, streets, footprints, storeys | Tested | `Documentation/WorldDesign/GEOGRAPHIC_FIDELITY.md` |
| Facade variety | Tested | 0.2 % of buildings share a facade with their nearest neighbour, 2.5 % with any building within 60 m, mostly in the uniform mining colonies |
| Walking and running animation | Tested for foot slide and leg reach | Phase-based gait with inverse kinematics |
| Sprint, jump, crouch, stamina, fitness | Implemented | |
| Driving 20 vehicles | Tested | Every model accelerates, tops out and brakes differently |
| First-person cockpit, motorcycle riders | Implemented | Gauges are decorative |
| Puertollano to Argamasilla by road | Tested | Driven end to end with simulated keys; ten of ten random runs arrived |
| Every street drivable | Tested | A car-sized probe along all drivable streets |
| GPS, map, minimap | Tested routing; UI implemented | |
| Traffic, pedestrians | Tested | |
| Missions 1 to 3 | Tested | |
| Criminal story, 3 missions | Missions 2 and 3 tested; mission 1 implemented | The test places the player at each point |
| Interiors, 27 kinds | Tested: enter, stand, leave | All fictional layouts |
| Auditorium shows | Implemented | Fictional programme, original music |
| Bullring | Tested: walk in through both gates | No events |
| Shops, clothes, food | Tested | Clothes shop and restaurant; other shops share the same code |
| Homes | Tested: buy, rent, eviction, furnish, store, sleep | |
| Dealer, used market, workshop | Tested | |
| Courier, bus, photography, taxi | Tested | |
| Police career | Tested: recruitment, foot and car pursuit, dispute | Vehicle check call implemented |
| Wanted system | Tested: arrest and escape | |
| Combat | Tested in one mission | Non-lethal invented stunner |
| Reputation | Tested rules | Affects prices, job pay, recruitment |
| Save and load | Tested, version 1 saves migrate | Jobs and missions in progress restart |
| Day and night, weather | Implemented | No seasons |
| Audio | Implemented, not checked by ear | Synthesised |
| Spanish and English | Implemented | |
| Gamepad | Implemented, not tested on hardware | Menus need mouse or keyboard |
| Presets Low to Ultra | Implemented | Measured on an RTX 4060: 8 to 13 ms per frame at 1080p on foot |
| Unreal Engine 5 project | Source written, **not compiled** | Engine not found on the target computer |
| Trains, campaign acts 2 to 4, multi-storey interiors | Planned | |

## Coverage

| Area | State |
|---|---|
| Puertollano, PAU, Argamasilla de Calatrava | Every cadastral building; streets from OpenStreetMap |
| Surrounding countryside | Terrain and land use to 12 x 12 km |
| El Villar, Almodóvar del Campo | Not started |

## Known issues

- Underpasses are drawn at surface level, so the railway underpass crosses the tracks. Roads under a low bridge cross it at deck level, through a gap in the parapet.
- Facades are typological. A resident will recognise streets, volumes and landmarks, not each front.
- Mining-colony houses repeat within 60 m in half of the cases; the real colonies are uniform too.
- 1 of 484 shop doors opens into another building.
- Pursuit cars follow the road graph and can hesitate in courtyards.
