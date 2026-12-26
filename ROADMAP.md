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

## Phase VI: living city and gameplay

| Priority | State | Missing |
|---|---|---|
| P0 Stability | Done: police, detention, saves, road audit with limits | Slopes and steps listed in the audit |
| P1 Light and materials | Done | Judgement on desktop screens |
| P2 Living city | Done: residents, routines, talk, queues, events, traffic by use of street | Public transport users who really ride; more events |
| P3 Gameplay | Done: police, gear, mission framework, jobs, shady jobs | More jobs with levels of their own |
| P4 Lika | Done: five missions | Further chapters |
| P5 Geography from photographs | Partial | See the open points of `owner_photo_registry.json` |
| P6 Map | Done | |
| P7 Updates | Done and tested between packaged versions on Linux and Windows Server | Desktop Windows, AppImage, macOS certificate |

## Phase VII: buildings one by one, training, events

| Priority | State | Missing |
|---|---|---|
| P0 Owner reports, baseline | Done; one partial | Photograph of the hall of the Cervantes school |
| P1 Identifiers, registry, overrides | Done | |
| P2 Rebuilding | 28 of 15,983 buildings | Everything else. Next: Paseo de San Gregorio, numbers 80 to 100 and 30 to 44, then Calle Aduana |
| P3 Gyms and condition | Done for the six gyms with a sourced address | Gyms of Argamasilla: no published position could be confirmed |
| P4 Night merchant and world events | Done, 13 kinds of event | Fire service in events, more emergency vehicles |
| P5 Tests, update and release | See CHANGELOG.md | |

## After phase VI

None of this exists in the game yet.

- **Factions and reputation**: original invented groups, influence by area, rivalries, alliances, missions that depend on them. `Prototype/src/factions.js` holds the rules, saves already carry the data, and the list of groups is empty.
- **Sports and culture**: football matches at the stadium, crowds, concerts, festivities.
- **Regional expansion**: more towns, trains that run, more regional roads and buses.
- **Living city**: more residents with a story, relations between them, more routines and businesses.

## Phase V: details of daily life

| Priority | State | Missing |
|---|---|---|
| P0 Persistent defects | Done except one bank by the church roundabout | Frame time on a desktop graphics card |
| P1 Phone, destination, boarding, stairs, traffic, terraces, falls | Done | Feel to be judged by players |
| P2 Station, Las Pocitas, hospital, police, shop fronts | Partial | Photographs; fronts beyond the first 24 |
| P3 Police, ambulances, tobacconists, neighbourhood park | Done | More kinds of incident |
| P4 Monuments and squares | Done for 14 places, 8 of them partial | Photographs listed in the reference registry |
| P5 Preparation for later updates | Destinations at the station, stage and court prepared in data | See below |
| P6 Checks and release | Done | |

## Later updates

None of this can be played yet.

| Update | Planned | What exists today |
|---|---|---|
| Region | More towns, trains between stations, regional roads, more bus lines | A list of six destinations at the ticket office, all switched off |
| Football | Invented Calvo Sotelo matches, crowds in the stands, events | Stadium, ball and kick; no match |
| Culture | Concerts at the Concha de la Música, local festivities, events at the Recinto Ferial | The stage can be climbed; nothing is performed |
| Phone | More apps, invented contacts, more job tools, better photography, more shops | Eleven apps. The planned ones appear as plain text in Settings, not as icons |
| Las Pocitas | Informal football with other people | Court, goals and collisions |

Photographs needed: `Documentation/WorldDesign/PHOTO_REQUESTS.md`.

Defects: `Documentation/TechnicalDesign/DEFECT_REGISTER.md`.

## Next

1. Play the Windows build on several desktop computers; measure driving at speed and reduce memory use.
2. Install Unreal Engine, compile `Game/`, import the landscape and run `APtoCityBuilder` with the cadastral `city.bin`.
3. Own photographs of twenty facades on the Paseo, starting with Mesón La Venta and Mercadona, and of the places marked REFERENCE_REQUIRED.
4. Campaign act 2: Tote Laguna's delivery outfit, reusing the courier system.
5. PNOA LiDAR heights for blocks above four storeys.
