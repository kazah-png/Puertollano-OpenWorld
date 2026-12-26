# Architecture: identifiers, records and rebuilt fronts

## Three layers

1. **Rules.** Every building starts with a front composed from cadastral data: year, floors, use and outline (`Prototype/src/arch.js`). This is an approximation.
2. **Hand-made fronts.** `Data/Architecture/reconstructions.json` describes single buildings as read from a reference. `Prototype/src/recon.js` turns each record into geometry with real openings when the game loads.
3. **Landmarks.** Places with a shape of their own live in `landmarks*.js`.

A record finds its building by position, not by index. A new world package can reorder, add or remove buildings and the record still lands on the same house. `Tests/architecture.mjs` proves it.

## Identifiers

`PTL-BLD-000001` for Puertollano, `ARG-BLD-000001` for Argamasilla de Calatrava. `Tools/Architecture/ids.mjs` compares the published list with the current world by position and size. A building that stays keeps its number. A new one takes the next number. The number of a building that disappears is never used again.

| File | Content |
|---|---|
| `Data/Architecture/buildings.csv` | One row per building: municipality, neighbourhood, street, position, area, floors, height, year, fronts, references, class, collision, access, version checked, open issues |
| `Data/Architecture/fronts.csv` | One row per front that faces a street |
| `Data/Architecture/reconstructions.json` | Rebuilt buildings |
| `Data/Architecture/reviews.json` | Buildings compared one by one and not rebuilt, and why |
| `Data/Architecture/areas.json` | Municipal limit and neighbourhoods |
| [ARCHITECTURE_PROGRESS.md](ARCHITECTURE_PROGRESS.md) | Counts, written by the tool |

Run `node Tools/Architecture/registry.mjs` after any change of world, overrides or records.

## Rules for a record

- Look at a reference of that one building. Changing a rule for a whole street is not a review.
- Allowed references: photographs that the cadastre publishes building by building, PNOA aerial photographs, photographs with a free licence, the owner's photographs, and official web pages of the place for looking only. References are never copied into the repository.
- Google Street View and similar viewers are not used: their terms do not allow building a model from them.
- `verified` is written only after standing in front of the building inside the game and comparing.
- What the reference does not show goes into `gaps`.

## Fields

| Field | Meaning |
|---|---|
| `at` | A point inside the building, in metres of the game |
| `wall` | `mat` (plaster, brick, stone, panel), `col`, `trim`, `plinth` |
| `fronts` | In order: the street front with the longest line first. `to` picks a front by the direction it looks |
| `floors` | From the ground up: height, openings from left to right seen from the street, options |
| Openings | `w` window, `r` window with grille, `x` closed shutter, `v` small window, `b` balcony, `B` wide balcony, `c` enclosed balcony, `t` recessed terrace, `d` door, `D` glass door, `g` garage door, `s` shop window, `S` shop shutter, `-` blank wall. `:width:height:sill` in metres, `*n` share of the width |
| `band`, `cornice`, `bal`, `sill`, `grille`, `frame`, `shutter`, `surround`, `pipes`, `signs`, `awn`, `ac`, `boxes` | Slab lines, cornice or eaves, balcony type and railing, sills, grilles, window frames, shutters, surrounds, down pipes, lettering, awnings, air conditioning, added volumes |

Premises of the business registry keep their own shop front: the wall leaves room for it.
