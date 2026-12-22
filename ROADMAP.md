# Roadmap

States: done (tested), partial, planned. "Done" refers to the browser prototype unless stated.

## Phase I: foundation

| Milestone | State |
|---|---|
| Repository, pipeline, design | Done |
| Geographic prototype, vertical slice | Done |
| Unreal Engine 5 port | Source written, not compiled; waiting for an engine installation |

## Phase II: living city

| Priority | State | Missing |
|---|---|---|
| P1 Visual authenticity | Done for families, repetition limits, gait, materials, four presets | Per-building facade survey, measured heights, facial animation, ambient occlusion |
| P2 Landmark interiors | Done as fictional layouts | Documented plans; offices and upper floors; people working their shifts |
| P3 Commerce | Done: registry, 484 premises, basket, receipts, clothes, food | Haggling, deliveries to home, staff schedules, theft from shops |
| P4 Vehicles and property | Done: 20 vehicles, dealer, workshop, used market, 16 homes | Visual body parts, parking inside a home garage, fuel, insurance |
| P5 Careers and conflict | Partial: reputation, wanted system, police career, four civil jobs, three-mission criminal story with fictional heist and combat | Branching endings, more call types, acts 2 to 4 of the campaign, train travel |
| P6 Optimisation and polish | Partial: streamed tiles, frame time measured on an RTX 4060 | Measurement at driving speed, occlusion culling, sound check |

## Phase III: real places and distribution

| Priority | State | Missing |
|---|---|---|
| P1 Geography and shops | Done: registry with evidence, landmark distances | On-site check by residents; 182 unconfirmed entries |
| P2 Infrastructure | Done: 111 crossings, ramps, stairs, platforms, markings | Surveyed heights, railway covers, trains |
| P3 Architecture | Partial: closed shells, large stores, named public buildings | Own facade survey, individual models for hospital, churches and schools |
| P4 Living city | Done: density, variety, activities | Daily routines, children with adults, public transport users |
| P5 Player experience | Done: inventory, map, starts, guide, radio, item gestures | Feet on slopes, bags and phone shown more often |
| P6 Economy | Done: levels, safe payments, decoration | More trades, property upgrades |
| P7 Production | Done: desktop program, release workflow | Signing, desktop testing on several machines |

## Phase IV: playability and recognisable places

| Priority | State | Missing |
|---|---|---|
| P0 Critical defects | Done | 57 short steps on tracks and joints |
| P1 Driving and vehicles | Done: handling, damage, fuel, boarding, bailing out | Timing and feel on a desktop computer |
| P2 Infrastructure | Done: railway, viaduct, red bridge, roundabouts, bays, signs | Photographs of five bridges |
| P3 Public spaces | Partial: Paseo, churches, stadium, Pilancón | Las Pocitas and fairground details, exact passage |
| P4 Services | Done: hospital, fire, ambulance, buses, halls, football | More call types, exact bus routes |
| P5 Visual fidelity | Partial: vegetation, fences, night light | Barrio Moderno, surveyed facades |
| P6 Character | Done: editor, body shape, heading | More clothes and hair |
| P7 Checks | Done: whole-map suite and report | Desktop hardware |

Photographs needed: `Documentation/WorldDesign/SOLICITUD_FOTOS.md`.

Defects: `Documentation/TechnicalDesign/DEFECT_REGISTER.md`.

## Next

1. Play the Windows build on several desktop computers; measure driving at speed and reduce memory use.
2. Install Unreal Engine, compile `Game/`, import the landscape and run `APtoCityBuilder` with the cadastral `city.bin`.
3. Own photographs of twenty facades on the Paseo and of public interiors, with permission where needed.
4. Campaign act 2: Tote Laguna's delivery outfit, reusing the courier system.
5. PNOA LiDAR heights for blocks above four storeys.
