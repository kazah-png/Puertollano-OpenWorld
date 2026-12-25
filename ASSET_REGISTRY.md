# Asset registry

No third-party models, textures or recordings are included.

| Asset | Source | Licence | Use |
|---|---|---|---|
| 20 vehicles, cockpit | Original, `Prototype/src/vehicles.js` | MIT | Player, traffic, parked, police |
| People, clothes, gait | Original, `people.js`, `gait.js` | MIT | Player and fictional passers-by |
| Facade families and landmark facades | Original shaders and geometry, `arch.js`, `city.js` | MIT | Buildings |
| 27 interiors, furniture, goods | Original, `rooms.js`, `interior.js` | MIT | Shops, homes, landmarks |
| Bullring | Original, `arena.js` | MIT | Landmark |
| Trees, street furniture, headframes, locomotive | Original, `props.js` | MIT | World dressing |
| Fuente Agria | Original model from its heritage listing and photographs | MIT | Landmark |
| Santa Ana hilltop figure | Original homage; does not reproduce the existing sculpture | MIT | Landmark marker |
| Asphalt, paving, grass | Procedural shaders | MIT | Surfaces |
| Engine, ambience, bell, voices | Synthesised at runtime, `audio.js` | MIT | Audio |
| 24 radio tracks, seven stations | Original scores in code, `radio.js`. Station, artist and track names are invented | MIT | Radio |
| 70 item models | Original, `items3d.js` | MIT | Inventory, hand |
| Bridges, walls, track, overhead line, platforms, canopies | Original, `structures.js` | MIT | Infrastructure |
| Fairground tent, mobile bank office | Original, `fictional.js` | MIT | Invented places |
| Shop and public-building lettering | Real names in plain type; no logotypes. Trade names belong to their owners | | Signs |
| Program icon | Original | MIT | Desktop |
| PNOA orthophoto tiles | IGN, CC BY 4.0 scne.es | CC BY 4.0 | Build input: roof colour and tile detection. Not shipped in the game |
| Saira, Saira Condensed | Omnibus-Type, through Fontsource | SIL OFL 1.1 | Interface, signs |
| three.js 0.188.0 | mrdoob and contributors | MIT | Prototype renderer |

## Landmark registry

Coordinates are EPSG:25830. Interior fidelity is listed in `Documentation/WorldDesign/LANDMARK_INTERIORS.md`.

| Landmark | E, N | Exterior | Class |
|---|---|---|---|
| Fuente Agria | 403713, 4282700 | Modelled | REFERENCE_BASED |
| Paseo de San Gregorio | 403640, 4283000 | Layout, palms, lamps, paths | GEOMETRICALLY_ACCURATE layout |
| Auditorio Pedro Almodóvar | 403651, 4283183 | Stone panels, blue glazing, fluted columns | REFERENCE_BASED |
| Ayuntamiento | 403381, 4282590 | Stacked white volumes, ribbon windows | REFERENCE_BASED |
| Museo Cristina García Rodero | 403413, 4282601 | Crimson front, white mouldings | REFERENCE_BASED |
| Casa de Cultura | 403658, 4283231 | Pinkish stone, ribbon windows | REFERENCE_BASED |
| Railway station | 403333, 4283112 | Orange brick, black glazing | REFERENCE_BASED |
| Casa de Baños | 403755, 4282664 | Ochre front, arched openings | REFERENCE_BASED |
| Plaza de Toros | 403784, 4284082 | Walkable | ARCHITECTURALLY_APPROXIMATED |
| Castillete de Santa María | 403809, 4283842 | Dark steel headframe | Position accurate, shape approximated |
| Castillete Pozo Norte, museum | 404199, 4281448 | Generic headframe | Position accurate, shape approximated |
| Monumento al Minero | 403898, 4283420 | Position marker | FICTIONALIZED shape |
| Former cooling towers | 402105, 4282114 | Generic hyperboloids | Position accurate, shape approximated |

## Phase VI assets

All made for this project, MIT. Nothing was imported. The owner's photographs are private references: none of them, and no texture taken from them, is in the repository or the game.

| Asset | Where | Note |
|---|---|---|
| Lika and her bird slippers | `Prototype/src/lika.js` | Own design. She stands for nobody |
| Defence objects | `Prototype/src/items3d.js` | Generic shapes for a game, no make or model |
| Tunnel pictures | `Prototype/src/landmarks6.js` | New landscapes; the real murals were not copied |
| Canopy, arcade, playground, donkey group, post office front | `Prototype/src/landmarks6.js`, `facades.js` | New geometry. The sculpture is a new group on the same subject |
| Street props: ball, dog, cone, wallet, box, guitar | `Prototype/src/bits.js` | |
| Bank fronts | `Prototype/src/facades.js` | Colour and plain name; no logo, exterior only |

## Phase V assets

All made for this project, MIT. Nothing was imported.

| Asset | Where | Note |
|---|---|---|
| Monuments, bandstand, fountains, letters, court, cemetery, station front, churches | `Prototype/src/landmarks5.js` | Sculptures are new works. The real bronzes and memorials belong to their authors and were not copied |
| Shop fronts | `Prototype/src/facades.js` | Plain letters, no logos |
| Police and ambulance liveries | `Prototype/src/carbody.js` | Invented; no crest or lettering of a real force |
| Station, tobacconist, ambulance depot | `Prototype/src/rooms2.js` | Invented interiors |
| Tobacconist goods | `Prototype/src/economy.js`, `items3d.js` | Invented brands, for adults, with a health warning and no benefit in the game |
| Train at the platform | `Prototype/src/rooms2.js` | Generic unit without livery |
