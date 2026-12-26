# Defect register, phase VII

Reported by the owner while playing on 2026-12-26 (R) or found during the work (F). State `Verified` means that the place was visited again in the running game after the correction.

| ID | Problem | Cause | Area | Sev. | Correction | State | Evidence |
|---|---|---|---|---|---|---|---|
| R7-01 | East mouth of the underpass blocked and broken | Ground of the ramp inside the tunnel, wrong end of the cut | Places | A | `cuts.js`: ground cut and covered by outline, retaining walls, turf back on top | Verified | Walked both ways, pictures before and after |
| R7-02 | Pedestrian entrance on the west side closed by brick panels | Generic walls over the descent | Places | A | Entrance open, plain concrete panels | Verified | Walked |
| R7-03 | Entrances under the canopy wrong | Flat ground where there are stepped descents | Places | A | Two flights at each side with platform | Verified | Walked from both sides |
| R7-04 | Cars jumped on the road over the underpass | False deck and ledges of up to 0.6 m | Roads | A | No deck there, ground carries the road; largest step 0.05 m | Verified | Driven |
| R7-05 | Zebra crossing missing on the main road | Not in the source | Roads | B | Added by hand | Verified | Seen |
| R7-06 | CEIP Cervantes did not look like the school | Rule-based front | Places | B | Fronts, railings, gate, ball court, square and hedge rebuilt from the school's own photographs | Verified | Compared with the photographs inside the game |
| R7-07 | Building like a sports hall with a park beside it missing | North block and garden of the school had a generic look | Places | B | Garden, trees, walk and sand yard from the aerial photograph; brick hall | Partial: the front of the hall needs a photograph | Seen |
| R7-08 | Cars standing inside each other | Two-way traffic in streets with room for one car | Traffic | A | Cars take turns in narrow streets, jams out of sight are cleared | Verified | Overlap samples at more than double density: 1717 before, 100 after |
| R7-09 | Las Pocitas: fence across the footway and missing upper gate | Wall followed the parcel, not the street | Places | B | Wall behind the footway, gate at the upper corner | Verified | Seen and entered |
| R7-10 | The shopping bag stayed in the hand for ever | Drawn over any other object, no end | Items | B | Only with empty hands, 45 s, gone when getting into a car or using something | Verified | `systems.mjs` and by hand |
| F7-01 | A pursuit on foot or by car was lost at once when the suspect was far | Distance checked before the start | Police | B | Grace time | Fixed | `systems.mjs` |
| F7-02 | Twenty building outlines were drawn twice | Repeated in the sources | Buildings | C | Only one copy is kept | Fixed | `architecture.mjs` |
| F7-03 | Returning the lost dog or the wallet, or helping with a delivery, stopped with an error | The reputation event it reports did not exist | Street events | A | Event added; a test compares every name used in the code with the list | Verified | `unit.mjs`, `phase7.mjs` |
| F7-04 | Mesón La Venta stood on the wrong side of the Paseo, and two shops one building off | Map points of the open data | Places | B | Moved to the building that shows their sign in the cadastre's photographs | Verified | `phase7.mjs` |
| F7-05 | 0.0.2 and 0.0.3 never offer an update on real computers | `net.fetch` cancels redirects in manual mode; the tests used the `fetch` of Node | Distribution | A | Own request function (`updater/net.cjs`), used by the tests too | Fixed in 0.0.4; old copies need one manual download | `updater-live.mjs`, `updater-e2e.mjs` |

# Defect register, phase VI

Severity: A blocks or spoils play, B noticeable, C minor.

| ID | Problem | Cause | Area | Sev. | Correction | State | Evidence |
|---|---|---|---|---|---|---|---|
| P6-01 | People and cars stayed black under a street lamp | Lamps only painted the ground | Light | A | Two textures with all the lamps, read by every standard material (`light.js`) | Fixed | By eye, before and after |
| P6-02 | Interiors with flat light | One lamp for every room | Light | B | Fittings by type of room, windows that follow the hour | Fixed | By eye |
| P6-03 | Police arrested from afar, through walls or for nothing | Timers without state | Police | A | State machine with line of sight and cooperation | Fixed | `unit.mjs`, `systems.mjs` |
| P6-04 | Being arrested took money | Fine and detention were one thing | Police | A | Separate; only offences with a fine cost money | Fixed | `systems.mjs` |
| P6-05 | The coloured bridge was missing | It is a canopy over stairs, not a bridge; the map only had a footway | Places | A | `underpass()` in `landmarks6.js`, terrain cut, walls and lid | Fixed | `phase6.mjs`: walked both ways |
| P6-06 | Pasaje del Bosque was two false doors in the wrong block | Its mapped corridor is tagged `highway=corridor`, which the pipeline leaves out | Places | A | Read from OpenStreetMap by hand, buildings opened along it | Fixed | `phase6.mjs`: walked both ways |
| P6-07 | Viaduct pillars all red and white | Colours read from an aerial photograph | Places | B | Four colours in turn, lamps at their feet | Fixed | Photograph P12 |
| P6-08 | The city felt empty of purpose | Passers-by without identity | City | A | Residents, timetables, talk, queues, events | Fixed | `unit.mjs`, `phase6.mjs` |
| P6-09 | Traffic the same everywhere at every hour, and cars appearing in view | One density for the whole city | City | B | Use of each street and its hours; new cars only out of sight | Fixed | `unit.mjs` |
| P6-10 | Missions could not be retried, cancelled or saved half way | State only in memory | Missions | A | `story.js` | Fixed | `phase6.mjs` |
| P6-11 | Map covered in icons and names | A cluster for each category, labels without order | Map | B | Groups across categories, one list of taken places for all text | Fixed | `unit.mjs`, by eye |
| P6-12 | Updating meant downloading everything by hand | No updater | Distribution | A | Signed updates, see UPDATES.md | Fixed | `updater.mjs`, `updater-e2e.mjs` |
| P6-13 | Vertical sync option did nothing | The desktop shell ignored it | Settings | B | Applied when the program starts | Fixed | By reading the shell |
| P6-14 | Which entrance of the passage photograph P01 shows | No position in the photo | Places | C | Both ends share the same design | Open, needs the owner | |
| P6-15 | La Manresana: number and front unknown | No open source gives them | Places | B | Neutral front in Calle Calzada, marked unverified | Open, needs a photo | |
| P6-16 | Globalcaja: no position found | Not in OpenStreetMap; directories give only the street | Places | B | None: nothing was invented | Open, needs an address | |
| P6-17 | Curved garden walls and stepped seating beside the canopy | Not modelled | Places | C | None yet | Open | |
| P6-18 | Corner entrance of the post office | Generic wall | Places | C | None yet | Open | |
| P6-19 | Steep streets and short steps | Terrain model of 5 m | Roads | B | Listed with position in `Data/Validation/road_audit.json`; the test stops them from growing | Open | `roads.mjs` |
| P6-22 | Cars drove inside the red cover over the tracks | Street height ignored the cover | Roads | A | `edgeY` knows covers | Fixed | `roads.mjs` |
| P6-23 | Ledge of up to 1.4 m on roads 5.3 km east and at the west edge | Two terrain models met without a transition | Terrain | A | The fine one fades into the coarse one over 110 m | Fixed | `roads.mjs` |
| P6-24 | A path beside a street lowered it by 0.8 m | Paths weighed as much as roads when the ground is cut | Roads | B | Roads win | Fixed | `roads.mjs` |
| P6-25 | Calle Ancha rose 1.9 m and fell again at its end | The filled approach of the next bridge covered it | Roads | A | Fills keep off neighbouring streets | Fixed | `roads.mjs` |
| P6-26 | Directions on foot followed one-way streets | One route finder for everybody | GPS | B | Walking routes | Fixed | `phase6.mjs` |
| P6-27 | Small talk covered the prompt of a mission | Order of prompts | Missions | B | Mission givers first | Fixed | `playthrough.mjs` |
| P6-20 | Junction of Calle Ancha with the road under the railway: uneven ground beside the ramp | Three streets at different heights within 15 m | Roads | B | Walls along the covered stretch; the junction itself is not solved | Open | |
| P6-21 | Not timed on a desktop graphics card | No such machine here | Performance | A | Fixed scenes to compare versions; numbers only with software drawing | Open | PERFORMANCE.md |

# Defect register, phase V

Third audit, from the owner's report of 22 December 2026. The words mean the same as below. Suites: `phase5` and `landmarks` in `Tests/`. A place marked partial has its evidence and its gaps in the [reference registry](../WorldDesign/REFERENCE_REGISTRY.md).

| ID | Defect | Where | Subsystem | Severity | Root cause | Correction | State | Verification |
|---|---|---|---|---|---|---|---|---|
| P5-01 | False bridge near Calle Ancha | -540, -240 | Infrastructure | HIGH | The source profile left a deck wherever a street stood slightly above the sampled ground | Decks kept only where something passes under or beside them | Resolved | phase5: no bridge on the continuous street; every street deck has something under it |
| P5-02 | Parking at Fernando el Santo came back | -560, -1500 | Parking | HIGH | Earlier fixes named one street; most bays belonged to Calle Prolongación Fernando el Santo | No parking on both streets near the junction | Resolved | phase5: no bay and no parked car |
| P5-03 | Destination could not be removed | Map, phone | Interface | HIGH | No action to clear it | Button on the map and phone, Supr on the map; reaching it clears it | Resolved | phase5: waypoint checks |
| P5-04 | English gear letters in Spanish | Vehicle panel | Localisation | LOW | Fixed letters | Names follow the language | Resolved | phase5: gears |
| P5-05 | People walk on the spot | Interiors, crowd | NPC | HIGH | Animation used the wanted speed, not the ground covered | Phase and speed come from the distance moved | Resolved | phase5: nobody walks on the spot |
| P5-06 | Getting into the car looks wrong | Everywhere | Character | MEDIUM | Body jumped to the seat | Approach to the handle, hinge, step in | Resolved; feel to be judged by players | phase5: boarding |
| P5-07 | Slow on stairs | Stairs | Character | HIGH | Slope measured against a body lagging behind the ground | Measured between ground samples | Resolved | phase5: stairs at running speed |
| P5-08 | Things standing on the road | Whole map | Infrastructure | HIGH | Posts and a cover slab left over by other rules | Whole-map sweep; slab lowered under the road | Resolved | phase5 and placement: carriageways |
| P5-09 | Traffic drives into the player head-on | Streets | Traffic | HIGH | Drivers only looked at their own lane | Brake first, move over if there is free road | Resolved | phase5: oncoming car |
| P5-10 | Terrace tables and chairs fixed | Terraces | Physics | LOW | Static models | Loose bodies that fall, slide and return | Resolved | phase5: terraces |
| P5-11 | Falls look stiff | Everywhere | Character | MEDIUM | Two poses | Falling body with joints that settles and gets up | Resolved | phase5: falls |
| P5-12 | Round signs drawn as octagons | Whole map | Traffic | MEDIUM | One shape for all signs | True outline for each family | Resolved | phase5: sign shapes |
| P5-13 | Ground breaks at the stadium exit | 1592, 555 | Terrain | HIGH | Levelled disc ended abruptly at the streets | Eased over nine metres | Resolved | phase5: leaving the stadium |
| P5-14 | Stutter while moving | Whole map | Performance | HIGH | Blocks, terrain and map built in one frame; shaders compiled on first sight | Work split in slices, shaders prepared at start | Improved; not measured on a desktop graphics card | `Tools/Validation/benchmark.mjs` |
| P5-15 | Station far smaller than the building | -384, -422 | Interiors | HIGH | 15 x 9 m room | 58 x 36 m hall with platform | Resolved; layout invented | landmarks: station |
| P5-16 | Fountain by the obelisk without its jets | -163, -618 | Missing content | HIGH | Flagged as a pond | Raised trough and 18 jets | Resolved | landmarks: fountains |
| P5-17 | Las Pocitas open and flat | -462, -1439 | Geographic fidelity | HIGH | Lawn and paths only | Wall, five gates with hours, court, fountain | Partial: wall and hours need a photograph | landmarks: gates, court |
| P5-18 | New hospital as one long wall | -421, -1946 | Geographic fidelity | MEDIUM | Two plain blocks | 19 bays, atrium, courtyards | Partial: finish assumed | Visual |
| P5-19 | Emergency canopy crooked | -263, -2085 | Geographic fidelity | MEDIUM | Placed by angle, not by wall | Fixed to the wall; heliport deck redrawn | Resolved | Visual |
| P5-20 | National Police without its shape | -505, -2036 | Geographic fidelity | MEDIUM | One low block | Two bars, portal, court; windows and flags kept | Partial: front not seen | Visual |
| P5-21 | No red letters | 38, -2151 and 59, 2 | Missing content | HIGH | Not in open data | Both sets built | Market: resolved. Entrance: REFERENCE_REQUIRED | landmarks: parts |
| P5-22 | Antonio Rivilla as a basketball hall | 375, -1892 | Interiors | MEDIUM | Generic court | Futsal court with goals and nets | Resolved | phase5: futsal hall |
| P5-23 | No tobacconists | 19 addresses | Missing content | MEDIUM | Filed as book shops | Official list, own front and interior | Resolved | landmarks: tobacconists |
| P5-24 | Sharp ground around the church roundabout | -170, -745 | Terrain | MEDIUM | Roads cut into slopes on a coarse grid | Gradient limit and smoothing | Partial: one paved bank should be a wall | landmarks: ground |
| P5-25 | Bandstand turned the wrong way and small | -28, -42 | Geographic fidelity | HIGH | Orientation guessed | Rebuilt at size, facing north | Resolved | landmarks: bandstand |
| P5-26 | Lions too simple | 8, 72 | Geographic fidelity | MEDIUM | Few shapes | New lions, bowl and water | Resolved | Visual; landmarks: fountains |
| P5-27 | Doctor Fleming without bust | 252, 94 | Missing content | MEDIUM | Generic centrepiece | Pillar, letters, bust | Resolved | Visual |
| P5-28 | Barataria without ramp | 238, 144 | Missing content | MEDIUM | Not in open data | 23 m ramp to the first floor | Partial: place inferred | landmarks: ramp |
| P5-29 | Salesianos without steps or church | 701, 20 | Geographic fidelity | MEDIUM | Flat box | Nave, porch, steps, ramp, cross | Partial: front composition is ours | landmarks: steps and ramp |
| P5-30 | Industrial monument generic | 1979, 553 | Geographic fidelity | MEDIUM | Placeholder block | Loader seen from above | Partial: needs a photograph | Visual |
| P5-31 | Refinery empty | 4437, 1950 | Atmosphere | LOW | 46 scattered shapes | 51 fenced, invented compounds | Resolved | Visual |
| P5-32 | No police in the streets | City | NPC | MEDIUM | Only in a chase | Cars, pairs and incidents, with limits | Resolved | landmarks: patrols, incident |
| P5-33 | Shop signs hung a storey too high on slopes; neighbours overlapped | Sloping streets | Commerce | LOW | Height taken from the building, not from the pavement | Pavement level; width by distance to the next door | Resolved | landmarks: signs |

## Still open after phase V

| Item | What is missing |
|---|---|
| Building of the lower Paseo with a hamburger restaurant | Not found in any source; nothing placed |
| Fronts of Mesón La Venta and Mercadona | Own recipes by trade; not compared with photographs |
| Entrance letters, ambulance building, industrial monument, wall of Las Pocitas | Photograph |
| Paved bank between the lower street and the Paseo by the church | Retaining wall |
| Frame time with a desktop graphics card | Measurement on the reference computer |
| Walls and lights of the Calle Ancha underpass | Photograph of both mouths |
| 57 short steps on tracks and joints | Listed in the placement report |

# Defect register, phase IV

Second audit, from the owner's report on version 0.3. "Resolved" means the named check passes on the current build. "Visual" means looked at in captures, with no automatic check. Coordinates are game metres (east, south). `placement`, `services`, `world` and `handling` are files in `Tests/`.

| ID | Defect | Where | Subsystem | Severity | Root cause | Correction | State | Verification |
|---|---|---|---|---|---|---|---|---|
| P4-01 | Player vehicle disappears | Everywhere | Vehicles | CRITICAL | Instance buffers held 120 vehicles per model and the player’s car was added last; vehicles left behind were deleted on taking another | Buffers grow, own vehicle first, last six vehicles stay | Resolved | services: vehicle left behind |
| P4-02 | Black discs over the wheels | Everywhere | Vehicle geometry | HIGH | A flat disc outside each wheel stood for the arch | New bodies with real arches, opening door, cabin | Resolved | Visual, vehicle viewer |
| P4-03 | Steering dead while accelerating | Everywhere | Vehicle physics | CRITICAL | Front grip fell to 35 % at full throttle in front-wheel drive | Tyre coupling 0.78 to 0.97, assistance, three presets | Resolved | handling: 20 checks |
| P4-04 | Stamina never runs out | Everywhere | Character | HIGH | Sprint switched on and off every frame at the threshold | Exhausted state until 30 % | Resolved | Measured in game: 6.1 to 1.9 m/s when empty |
| P4-05 | People walk backwards | Everywhere | NPC | HIGH | Yaw followed only large delays; random first heading | Heading from real displacement | Resolved | services: pedestrians face the way they walk |
| P4-06 | Fences and handrails without collision; fences drawn as walls | Whole map | Boundaries | HIGH | One solid style for every boundary, handrails had no segments | Seven boundary styles with collision, gates at doors | Resolved | placement: fences |
| P4-07 | Rough streets and squares | Streets | Terrain | HIGH | 5 m source drawn as it came | Streets levelled across and along | Partial: 57 short steps left, listed in the report | placement: road surface |
| P4-08 | Red bridge drawn as three bridges | -533, 11 | Infrastructure | CRITICAL | OpenStreetMap has one deck per street over a single cover | One slab, one red edge, clean carriageways | Resolved; needs photo for details | placement: bridge registry |
| P4-09 | Railway buried or broken | Whole railway | Railway | CRITICAL | Profile spikes where track pieces meet; no cuttings in the terrain | Gradient limit, cuttings | Resolved inside the detailed area | placement: railway |
| P4-10 | Roundabout behind the Paseo | -170, -755 | Infrastructure | HIGH | Railway drawn on an embankment through the junction | Single open viaduct on red and white pillars, planted island | Resolved; needs photo | world: drive under the railway |
| P4-11 | Trees in fountains, roads and car parks | Whole map | Vegetation | MEDIUM | Scatter without exclusion zones | Exclusion rules and crowns read from the orthophoto | Resolved | placement: trees, fountains |
| P4-12 | Signs, lamps and stops on the road, duplicated stops | Whole map | Traffic | HIGH | Raw points placed as mapped | 134 stops from 245 records, signs by junction rules | Resolved | placement: signs, stops |
| P4-13 | Parking in junctions and too dense | Fernando el Santo, García de Paredes and others | Parking | MEDIUM | Bays ignored junctions and vehicle length | Bay rules, two street overrides | Resolved | placement: bays |
| P4-14 | Stairs across roads | Several | Terrain | MEDIUM | Stair flights ignored crossings | Skipped on roads | Resolved | world: streets without steps |
| P4-15 | Polygonal roundabouts | 49 rings | Roads | MEDIUM | Few source points | Smooth curve through the same points | Resolved | placement report: roundabouts |
| P4-16 | Hospital generic | -318, -2102 | Geographic fidelity | HIGH | Facade family | Space-frame roof, porch, signs; new building on the same plot | Partial | Visual; reference based |
| P4-17 | National Police, fire station generic | -505, -2036; -320, -1300 | Geographic fidelity | MEDIUM | Facade family | Fascia, porch, flags; bays and sign | Partial, REFERENCE_REQUIRED | Visual |
| P4-18 | Churches of Gracia and Santa Bárbara generic | -149, -668; 1113, 163 | Geographic fidelity | MEDIUM | Facade family | Own models from licensed photographs | Resolved | Visual; reference based |
| P4-19 | Stadium missing | 1592, 555 | Missing content | HIGH | Outline only | Pitch, four stands with 7,500 seats, roof, towers, play | Resolved | services: football, stand |
| P4-20 | Paseo fountains, bandstand, floral clock | Paseo | Geographic fidelity | MEDIUM | Generic basins | Obelisk, lions, jets, bandstand, working clock | Partial: proportions from photographs | Visual |
| P4-21 | Pilancón flat | -63, 430 | Geographic fidelity | MEDIUM | Lawn only | Low wall with railing, stone trough | Partial, REFERENCE_REQUIRED | Visual |
| P4-22 | Pasaje del Bosque missing | -214, -273 to -150, -280 | Missing content | MEDIUM | Not in any open source | Covered passage with two street doors | UNVERIFIED position | services: covered passage |
| P4-23 | Bazaar in Calle Los Navarros | -700, -125 | Missing content | LOW | No open source names it | Neutral “Bazar” on one corner | UNVERIFIED | world: premises |
| P4-24 | No fuel, no petrol station use | Stations | Missing content | MEDIUM | Not implemented | Fuel, consumption, pumps at the named stations | Resolved; canopies are our design | services: refuelling, empty tank |
| P4-25 | No entry animation, no bailing out | Everywhere | Animation | MEDIUM | Instant swap | Door and seat sequence, tumble with damage | Resolved | services: boarding, jumping out |
| P4-26 | Pelvis and back deform | Player and people | Animation | HIGH | Trousers wider than the shirt hem, crotch hanging between the legs | New hips, seat, thighs and hem | Resolved | Visual, eight poses from both sides |
| P4-27 | Only a female character | New game | Character | MEDIUM | Fixed look | Editor, man by default, text adapts | Resolved | services: character |
| P4-28 | Buses are scenery | 134 stops | Missing content | MEDIUM | Not implemented | Three lines over official stops, tickets, riding | Resolved; routes approximate | services: bus lines |
| P4-29 | Dark nights | Streets and parks | Lighting | MEDIUM | Two moving lights only | Park lamps, fountain glow, painted light pools | Resolved | Visual |
| P4-30 | Pedestrian underpass at the station bridge has 1.4 m headroom | -546, -243 | Infrastructure | LOW | Deck and path cross near the abutment | None yet | Open | world: streets without steps (1 allowed) |
| P4-31 | “Metal bridge” on the Córdoba road | -1323, 688 | Infrastructure | MEDIUM | Two candidates | Steel girders on both | REFERENCE_REQUIRED | placement: bridge registry |
| P4-32 | Barrio Moderno | Location not found in open sources | Geographic fidelity | MEDIUM | The name is not in the map data | General boundary styles only | Open, needs location | None |
| P4-33 | Kerbs drawn between fields in the countryside | Outside town | Roads | VISUAL_POLISH | Every change of land cover gets a kerb | None yet | Open | None |

New reports can be made inside the game: F4 opens the inspector, F6 notes a defect with a picture, F7 exports all of them as JSON.

# Defect register, phase III

Audit of version 0.2 against the owner's report of December 2026. Severity: A breaks the place or the game, B clearly visible, C minor. "Verified by" names the automated check that would fail if the defect came back.

| # | Defect | Root cause | Systems | Sev. | Correction | State | Verified by |
|---|---|---|---|---|---|---|---|
| 1 | The centre feels compressed: Plaza de los Burros, Auditorio, police and shops too close together | The map scale was right (1:1). 330 premises had been invented and spread at random over buildings with commercial use, under local names such as "El Pilancón" or "La Rincona", so the signs announced places that are elsewhere. The police station of the story stood in an unrelated building | Commerce, police, map | A | All invented premises removed. Real names at sourced positions. Station moved to the real National Police building | Fixed | `geography.py`: landmark distances, 703 pairs; `world.mjs`: premises |
| 2 | Bars and shops where none exist | Same random generator; a fictional bar on the Paseo | Commerce | A | Registry with evidence for each entry; 182 unconfirmed entries kept out of the game; fictional places moved to free-standing structures with a plate | Fixed | `geography.py`: premises; `world.mjs`: invented places |
| 3 | Real shops with fictional names | Phase II rule against real names | Commerce | A | Real public names in plain lettering, no logotypes | Fixed | `world.mjs`: premises |
| 4 | Missing railway bridge, underpasses crossing the tracks at level | Terrain model has no bridges; streets and rails were painted on the ground | Terrain, roads, rail, traffic | A | Height solver for 111 crossings, terrain carved at 1.25 m, decks, piers, walls, overhead line | Fixed | `geography.py`: clearance; `world.mjs`: streets without steps, drive under and over |
| 5 | Relief too soft | 5 m source averaged to 10 m | Terrain | B | Native 5 m grid | Fixed | `validate_world.py`: terrain |
| 6 | Gaps in walls | The generator skipped a wall where it sampled a taller neighbour 32 cm away, even when a gap or a lower part was between them; parapets had no inner face; edges under 6 cm were dropped | Buildings | A | Every part is a closed shell; parapets have inner face and coping. Materials stay single-sided | Fixed | `world.mjs`: 22,004 wall rays and 4,689 roof rays, none open |
| 7 | Large stores looked like generic boxes or offices | One family for all industrial and retail sheds | Buildings | B | Large-store family for 17 sheds that hold a real shop | Fixed | By eye |
| 8 | Public buildings anonymous | Only six landmarks had a door and name | Buildings, map | B | 82 more named from OpenStreetMap, exterior only | Fixed | `world.mjs`: doors in `systems.mjs` |
| 9 | Few pedestrians, all alike, only walking, appearing in view | One look function, one behaviour, random spawn distance | People | A | Density from premises, squares, hour and rain; wardrobe with similarity check; sitting, talking, phoning, shopping, dogs, sport; births out of sight or through doors | Fixed | `world.mjs`: four pedestrian checks |
| 10 | Radio useless | One loop, no stations, mixed about 30 dB under the engine, on the same volume as everything else | Audio | A | Seven stations with 24 original tracks on a broadcast clock, own volume, engine ducked | Fixed | `world.mjs`: every station measured; packaged self-test on each system |
| 11 | Inventory was a text list | Generic sheet | Interface | B | Grid with 3D models, categories, clothes slots, quick slots, drag and drop, gamepad | Fixed | `world.mjs`: inventory |
| 12 | Map icons without meaning | Plain dots | Interface | B | Ten categories with legend and filter, clusters, search, zoom levels, detail card | Fixed | `world.mjs`: map |
| 13 | No choice of starting place | Single start | Flow | B | Six starts and a skippable guide | Fixed | `world.mjs`: start points, tutorial |
| 14 | Furniture had fixed places | One anchor per piece | Homes | B | Decoration mode with collisions, turning, wall snapping, paint | Fixed | `world.mjs`: decoration |
| 15 | A double click could buy twice | Buttons acted on stale state | Economy | A | Purchase ids and spent buttons | Fixed | `world.mjs`: repeated ids |
| 16 | Outlines of parks and car parks drew a dark edge | Filtering blended with empty texels | Terrain | C | Strongest neighbouring texel decides the colour | Fixed | By eye |
| 17 | Platform shelters and petrol canopies were closed brick volumes | The cadastre records them as built area | Buildings | B | 13 parts opened as shelters and canopies on columns | Fixed | By eye |
| 18 | No desktop program | Browser file only | Distribution | A | Electron shell, builds for three systems, release workflow | Fixed | Self-test of the packaged game |
| 19 | Individual facades do not match each real front | No facade survey | Buildings | B | None yet; needs own photographs | Open | |
| 20 | Real heights of bridges and buildings unknown | No measured source processed | Terrain, buildings | B | PNOA LiDAR pending | Open | |
| 21 | The short railway cover under the N-420 junction is drawn as an open cut | Cover slab not modelled | Rail | C | None yet | Open | |
| 22 | People's feet do not adapt to steps or slopes | Gait assumes level ground | People | C | None yet | Open | |
| 23 | Memory use about 2.3 GB | Every built tile stays loaded | Performance | B | None yet | Open | |
