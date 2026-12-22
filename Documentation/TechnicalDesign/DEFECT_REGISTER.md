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
