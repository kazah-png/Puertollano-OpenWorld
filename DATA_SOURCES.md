# Geospatial source registry

Working CRS: ETRS89 / UTM zone 30N (EPSG:25830). World origin: Fuente Agria, E 403713, N 4282700.

| Source | Product | Acquired | Coverage | Terms | Attribution | Processing |
|---|---|---|---|---|---|---|
| Dirección General del Catastro | INSPIRE Buildings: Building, BuildingPart, OtherConstruction | 2026-12-22 | Municipalities of Puertollano and Argamasilla de Calatrava, clipped to the world | Free reuse with attribution; transformed data must say so | Dirección General del Catastro | Cadastral references removed; geometry in centimetre deltas; year, use, storeys, dwellings, units and floor area kept |
| OpenStreetMap | Map API 0.6, 8 tiles | 2026-12-22 | 38.655 to 38.750 N, 4.150 to 4.040 W | ODbL 1.0 | © OpenStreetMap contributors | Tags filtered, coordinates kept at 1e-7 degrees; power and pipeline features left out |
| Instituto Geográfico Nacional | MDT05 via WCS `Elevacion25830_5` | 2026-12-22 | E 401000 to 409000, N 4279000 to 4289500 | CC BY 4.0 | MDT05 CC BY 4.0 scne.es | Native 5 m, 0.05 m quantisation, light Gaussian smoothing; regraded at bridges and underpasses |
| Instituto Geográfico Nacional | MDT25 via WCS `Elevacion25830_25` | 2026-12-22 | E 398000 to 410000, N 4278000 to 4290000 | CC BY 4.0 | MDT25 CC BY 4.0 scne.es | 0.05 m quantisation |
| Instituto Geográfico Nacional | PNOA orthophoto via WMS | 2026-12-22 | Five 2048 x 2048 m tiles over both towns | CC BY 4.0 | PNOA CC BY 4.0 scne.es | 1 m per pixel; used to sample roof colour, detect clay tile and read tree crowns and bare ground in parks. Not displayed in the game |
| Overture Maps Foundation | Places, release 2026-12-16.0 | 2026-12-22 | Same area as OpenStreetMap | CDLA-Permissive 2.0; some records Apache-2.0 | Overture Maps Foundation, overturemaps.org | Business-register entries left out because they can be private addresses; closed and low-confidence records left out; bare personal names replaced by the category |
| Instituto Geográfico Nacional | CartoCiudad geocoder | 2026-12-22 | Published addresses of the places above | CC BY 4.0 | CartoCiudad CC BY 4.0 scne.es | Address to coordinates, used as an independent position check |

`Data/Generated/world.json.gz` combines these sources. Its OpenStreetMap part is a derivative database offered under ODbL 1.0.

`Tools/GIS/fetch_sources.py` refreshes OpenStreetMap and elevation. The cadastre and orthophoto extracts were downloaded by hand from the public services and have no refresh script yet.

`Data/Generated/sites.json` (OpenStreetMap, ODbL 1.0) and `vegetation.json` (derived from PNOA) come from `Tools/GIS/extract_sites.py` and `vegetation.py`. `Data/Overrides/overrides.json` holds the corrections made by hand.

## Added in phase V

| Source | Used for | Licence |
|---|---|---|
| Comisionado para el Mercado de Tabacos, list of tobacconists (hacienda.gob.es) | Addresses of 19 shops | Public information; facts only |
| CartoCiudad geocoder, Instituto Geográfico Nacional | Position of those addresses, official name of Plaza Villarreal | CC BY 4.0 scne.es |
| PNOA orthophoto | Outlines and sizes of monuments, courts, ramps and roofs, measured by eye | CC BY 4.0 scne.es |

## Personal data

The cadastral extract carries no owner, address or cadastral reference. Shop entries hold trade names only: no owner, telephone or review. Homes for sale in the game are invented and shown by street name only.

## References used for looking, not copied

Openly licensed photographs on Wikimedia Commons and Mapillary, listed in `Documentation/WorldDesign/ARCHITECTURAL_REFERENCES.md` and `REFERENCES.md`. Decree 2024/2362, DOCM 59 of 22 March 2024, for Fuente Agria. No Google imagery, Street View capture or 3D tile was used as an asset.

## Candidates not used yet

| Source | Why it matters | Open point |
|---|---|---|
| PNOA LiDAR | Measured building heights, vegetation | Volume and processing time |
