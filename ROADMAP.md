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
| P6 Optimisation and polish | Partial: streamed tiles, load counts per preset | Frame-rate measurement on target hardware, occlusion culling, sound check |

## Next

1. Measure frame rate on the target PC with `F3` at each preset and set the default from it.
2. Install Unreal Engine, compile `Game/`, import the landscape and run `APtoCityBuilder` with the cadastral `city.bin`.
3. Own photographs of twenty facades on the Paseo and of public interiors, with permission where needed.
4. Campaign act 2: Tote Laguna's delivery outfit, reusing the courier system.
5. PNOA LiDAR heights for blocks above four storeys.
