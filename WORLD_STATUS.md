# World and feature status

"Tested" means an automated check in `Tests/` or `Tools/Validation/validate_world.py` covers it. "Implemented" means it works in the build but no automated check covers it. The game runs as a desktop program and in the browser.

| Feature | Status | Notes |
|---|---|---|
| Phone, removing the destination, terraces, falls, stairs | Tested | `Tests/phase5.mjs` |
| Monuments, Las Pocitas, ramps, station hall, tobacconists, patrols | Tested | `Tests/landmarks.mjs`; how close each one is: `Documentation/WorldDesign/REFERENCE_REGISTRY.md` |
| Corrections survive a rebuild of the world | Tested | `Data/Overrides/overrides.json`, applied on load |
| Police: warning, fine, arrest, cell | Tested | `Tests/systems.mjs`. Invented rules, not the real service |
| Residents with timetable, overheard talk, queues, street events | Tested | `Tests/phase6.mjs`. They do not ride buses or drive |
| Building identifiers, registry, hand-made fronts that survive a new world | Tested | `Tests/architecture.mjs` |
| Buildings rebuilt one by one | 28 of 15,983, compared inside the game | `Documentation/WorldDesign/ARCHITECTURE_PROGRESS.md` |
| Gyms, training, physical condition, phone app | Tested | `Tests/phase7.mjs`, `Tests/unit.mjs`. Animations checked by eye |
| Night merchant, 00:00 to 04:00 | Tested | `Tests/phase7.mjs` |
| World events | Tested: 8 of 13 kinds from start to end, the others in `phase6.mjs` | Help comes along the streets; it is a story, not a procedure |
| News after an update | Tested | |
| Lika and her five missions | Tested | |
| Optional objectives, checkpoints, retry, cancelling | Tested | |
| Defence gear | Tested | Entertainment objects; nobody dies |
| Coloured underpass and Pasaje del Bosque on foot | Tested both ways | Shops inside the passage are invented until they are documented |
| Walking directions | Tested | |
| Roads: width, steps, slopes, junctions | Tested against limits | 380 km; 76 short steps and 32 steep stretches remain, listed in `Data/Validation/road_audit.json` |
| Updates from inside the game | Tested between packaged versions | Not yet on a desktop Windows computer. macOS only tells |
| Light at night, interior light, graphics options | Implemented | Checked by eye with software drawing |
| Factions | Planned | Only the data structure exists |
| Train travel, football matches, concerts | Planned | Nothing can be played |
| Terrain, streets, footprints, storeys | Tested | `Documentation/WorldDesign/GEOGRAPHIC_FIDELITY.md` |
| Landmark positions and distances | Tested | 703 pairs, `Documentation/WorldDesign/FIDELITY_DASHBOARD.md` |
| Bridges, underpasses, ramps | Tested: clearance, continuity, cars pass under and over | Heights solved, not surveyed |
| Stairs, platforms, petrol stations, lane markings | Implemented | |
| Closed building shells | Tested with rays | |
| Real shops and public buildings | Tested against the registry | 465 can be entered, 82 exterior only |
| Facade variety | Tested | 0.2 % of buildings share a facade with their nearest neighbour, 2.5 % with any building within 60 m, mostly in the uniform mining colonies |
| Walking and running animation | Tested for foot slide and leg reach | Phase-based gait with inverse kinematics |
| Sprint, jump, crouch, stamina, fitness | Implemented | |
| Driving 20 vehicles | Tested | Every model accelerates, tops out and brakes differently |
| First-person cockpit, motorcycle riders | Implemented | Gauges are decorative |
| Puertollano to Argamasilla by road | Tested | Driven end to end with simulated keys; ten of ten random runs arrived |
| Every street drivable | Tested | A car-sized probe along all drivable streets |
| GPS, map, legend, filters | Tested | |
| Traffic | Tested | |
| Driving, damage, fuel, boarding, bailing out | Tested | Feel to be judged by players |
| Bus lines, fire and ambulance shifts, football | Tested | Routes approximate, timetable invented |
| Character editor, key remapping, inspector | Tested | |
| Pedestrians: density, variety, activities, hidden births | Tested | No children |
| Sixteen missions | Tested | The test places the player at each point, except in the first |
| Criminal story, 3 missions | Missions 2 and 3 tested; mission 1 implemented | The test places the player at each point |
| Inventory, quick slots, item gestures | Tested | |
| Starting places, guide | Tested | |
| Interiors, 30 kinds | Tested: enter, stand, leave | All fictional layouts |
| Auditorium shows | Implemented | Fictional programme, original music |
| Bullring | Tested: walk in through both gates | No events |
| Shops, clothes, food | Tested | Clothes shop and restaurant; other shops share the same code |
| Homes | Tested: buy, rent, eviction, store, sleep | |
| Decoration mode | Tested: collisions, storage, paint, saving | |
| Payments without duplicates | Tested | |
| Dealer, used market, workshop | Tested | |
| Courier, food delivery, bus, photography, guided walk, taxi, levels | Tested | |
| Police career | Tested: recruitment, foot and car pursuit, dispute | Vehicle check call implemented |
| Wanted system | Tested: arrest and escape | |
| Combat | Tested in one mission | Non-lethal invented stunner |
| Reputation | Tested rules | Affects prices, job pay, recruitment |
| Save and load | Tested, version 1 saves migrate | Missions go on from their last checkpoint; jobs restart |
| Day and night, weather | Implemented | No seasons |
| Radio, seven stations | Tested: each one measured | Synthesised, original; not yet judged by ear |
| Other sound | Implemented, not checked by ear | |
| Desktop program | Self-test on each system, see `Documentation/TechnicalDesign/DESKTOP.md` | |
| Spanish and English | Implemented | |
| Gamepad | Implemented, not tested on hardware | Menus included |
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

- Places by confidence: `Documentation/WorldDesign/PLACES_FIDELITY.md`. Bridges: `BRIDGE_REGISTRY.md` beside it.
- 57 short steps remain on steep tracks and road joints, listed in `Data/Generated/placement_report.json`.
- Loading takes about 13 seconds on the test server.

- Feet do not adapt to steps and slopes.
- The trade data has gaps and some closed shops. Corrections from residents are welcome.
- All but 28 facades are typological. A resident will recognise streets, volumes and landmarks, not each front.
- Signs and shutters of rebuilt buildings follow photographs of 2011 to 2016. Businesses may have changed since; names come from the business registry.
- Mining-colony houses repeat within 60 m in half of the cases; the real colonies are uniform too.
- 2 of 447 shop doors open into another building.
- Pursuit cars follow the road graph and can hesitate in courtyards.
