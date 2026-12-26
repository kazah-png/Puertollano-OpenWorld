# Architectural progress

Written by `node Tools/Architecture/registry.mjs` from the world, the reconstruction records and the review records. Every number is counted; nothing is estimated. Version 0.0.2.

- Unique buildings: **15983** (8 more entries of the world package have no geometry left, because they repeated a neighbour). Building parts are not counted as buildings.
- Fronts that face a street: **27457**. Fronts of rebuilt buildings: **121**.
- Buildings rebuilt from references: **8** (0.05 %). Everything else still has a front composed by rules from cadastral data. It is an approximation, not a portrait.

| Class | Buildings | Meaning |
|---|---|---|
| `UNREVIEWED` | 15975 | Nobody has compared it with a reference yet |
| `REFERENCE_UNAVAILABLE` | 0 | Looked for, no usable reference |
| `REFERENCE_IDENTIFIED` | 0 | A reference exists, not used yet |
| `INDIVIDUALLY_REVIEWED` | 0 | Compared one by one, front left as it is |
| `PROCEDURALLY_APPROXIMATED` | 0 | Rule-based front adjusted to what the reference shows |
| `REFERENCE_BASED_RECONSTRUCTION` | 1 | Rebuilt from a reference, not yet checked in the game |
| `HANDCRAFTED_RECONSTRUCTION` | 7 | Landmark modelled by hand in earlier versions |
| `IN_GAME_VERIFIED` | 0 | Rebuilt from a reference and compared with it inside the game |

## By municipality

| Municipality | Buildings | Seen one by one | Rebuilt | Checked in game | Rebuilt share |
|---|---|---|---|---|---|
| Argamasilla de Calatrava | 3857 | 0 | 0 | 0 | 0.00 % |
| Puertollano | 12126 | 8 | 8 | 0 | 0.07 % |

## By neighbourhood

Areas from OpenStreetMap. Buildings outside them are in the last lines.

| Neighbourhood | Buildings | Seen one by one | Rebuilt | Checked in game | Rebuilt share |
|---|---|---|---|---|---|
| Outside the mapped neighbourhoods | 4587 | 2 | 2 | 0 | 0.04 % |
| Barriada Santa Ana | 2065 | 1 | 1 | 0 | 0.05 % |
| Barriada Cañamares | 1455 | 0 | 0 | 0 | 0.00 % |
| Barriada Fraternidad | 1430 | 2 | 2 | 0 | 0.14 % |
| Barriada Libertad | 1278 | 0 | 0 | 0 | 0.00 % |
| Barriada El Carmen | 1253 | 1 | 1 | 0 | 0.08 % |
| Barriada Centro-Sur | 1100 | 2 | 2 | 0 | 0.18 % |
| Barriada Constitución | 878 | 0 | 0 | 0 | 0.00 % |
| Barriada El Poblado | 827 | 0 | 0 | 0 | 0.00 % |
| Barriada Las Mercedes | 812 | 0 | 0 | 0 | 0.00 % |
| Residencial los Encinares | 192 | 0 | 0 | 0 | 0.00 % |
| Ciudad Jardín | 106 | 0 | 0 | 0 | 0.00 % |

## Streets with work done

| Street | Buildings | Seen one by one | Rebuilt | Checked in game | Rebuilt share |
|---|---|---|---|---|---|
| Paseo de San Gregorio | 50 | 2 | 2 | 0 | 4.00 % |
| (none) | 648 | 1 | 1 | 0 | 0.15 % |
| Calle San Juan | 58 | 1 | 1 | 0 | 1.72 % |
| Calle Estación | 7 | 1 | 1 | 0 | 14.29 % |
| Calle Carmen Martín Gaite | 35 | 1 | 1 | 0 | 2.86 % |
| Calle Malagón | 32 | 1 | 1 | 0 | 3.13 % |
| Calle Lope de Vega | 46 | 1 | 1 | 0 | 2.17 % |
