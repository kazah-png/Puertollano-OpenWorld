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
