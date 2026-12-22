# Geospatial source registry

Working CRS: ETRS89 / UTM zone 30N (EPSG:25830). World origin: Fuente Agria, E 403713, N 4282700.

| Source | Product | Acquired | Coverage | Licence | Attribution | Processing |
|---|---|---|---|---|---|---|
| OpenStreetMap | Map API 0.6, 8 tiles | 2026-12-22 | 38.655 to 38.750 N, 4.150 to 4.040 W | ODbL 1.0 | © OpenStreetMap contributors | Tags filtered, coordinates kept at 1e-7 degrees; power and pipeline features left out |
| Instituto Geográfico Nacional | MDT05 via WCS `Elevacion25830_5` | 2026-12-22 | E 401000 to 409000, N 4279000 to 4289500 | CC BY 4.0 | MDT05 CC BY 4.0 scne.es | Averaged to 10 m, 0.05 m quantisation, light Gaussian smoothing |
| Instituto Geográfico Nacional | MDT25 via WCS `Elevacion25830_25` | 2026-12-22 | E 398000 to 410000, N 4278000 to 4290000 | CC BY 4.0 | MDT25 CC BY 4.0 scne.es | 0.05 m quantisation |

`Data/Generated/world.json.gz` is a derivative database of OpenStreetMap and is offered under ODbL 1.0.

## Text references

- Decree 2024/2362, DOCM 59 of 22 March 2024: heritage listing of Fuente Agria. Used for plan shape, column count, frieze, dome and materials.

## Candidates not used yet

| Source | Why it matters | Open point |
|---|---|---|
| Catastro INSPIRE buildings | Footprints and storeys, above all for Argamasilla | Confirm reuse conditions and download route |
| PNOA orthophotography | Ground colour, roof types, tree positions | CC BY 4.0 scne.es; volume and storage |
| PNOA LiDAR | Measured building heights, vegetation | Volume and processing time |
