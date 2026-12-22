# Changelog

## 0.0.1 alpha (2026-12-22)

First public build. It is an alpha: expect errors, missing details and changes that can make old saves unusable.

**World**

- Puertollano and the road to Argamasilla de Calatrava at 1:1 scale, from open data.
- Levelled streets, smooth roundabouts, continuous railway in its cuttings, the red bridge and the viaduct behind the Paseo as single structures.
- Own models: churches of Gracia, Santa Bárbara and María Auxiliadora, stadium, hospital with its heliport, new hospital, National Police, Concha de la Música, floral clock with working hands, fountains of the obelisk, the lions and the long basin with its jets, Doctor Fleming, refinery and work memorials, cemetery.
- Red PUERTOLLANO letters by the market and at the north entrance.
- Las Pocitas behind its wall, with gates that close at night, a football court and the round fountain.
- Petrochemical skyline with invented compounds behind a generic fence.
- Trees where the aerial photograph shows them, varied fences, signs by junction, 134 bus stops with their names, park lamps.
- 465 shops, bars and services, most with their real public name; interiors are invented. Nineteen tobacconists stand at the addresses of the official list and sell invented brands.
- A station hall in scale with the building, with a platform behind it. Trains do not run yet.

**Game**

- New driving: three presets, damage by part, fuel and petrol stations, door animation, jumping out of a moving car.
- Phone with eleven apps: backpack, map, people, messages, bank, jobs, homes, vehicles, buses, camera and settings. The destination on the map can be removed.
- Police cars, officers on foot in pairs and roadside incidents, with invented routes; an ambulance base.
- People walk at the pace they move, bodies fall with joints, terrace furniture can be knocked over, stairs are climbed at full speed, and drivers brake or move over when you come at them.
- Character editor, a man by default. Keys can be changed.
- Three bus lines you can ride, fire and ambulance shifts, sports halls, pools and football at the stadium.
- Walking, traffic, pedestrians, map with GPS, day, night and rain, missions, jobs, police career, homes, seven radio stations with original music.
- F4 inspector to report defects.

**Known problems**

- 57 short steps remain on steep tracks and road joints.
- Fire station, police front, petrol canopies, Pilancón, the entrance letters, the wall of Las Pocitas and the industrial monument are our own design until photographs arrive.
- Shop fronts follow the trade, not the real front.
- The position of the Pasaje del Bosque and of the Calle Los Navarros bazaar is not confirmed. Barrio Moderno could not be located.
- Bus routes are approximate and their timetable is invented.
- It has not been timed on a desktop graphics card, and the Windows build has only been tested on Windows Server.

All of them are in the [defect register](https://github.com/kazah-png/Puertollano-OpenWorld/blob/main/Documentation/TechnicalDesign/DEFECT_REGISTER.md).

## Development milestones before the first release

Internal numbers, never published as downloads.

### Milestone 0.3.0 (2026-12-22)

**World**

- Real shops: 447 premises with their public name at a sourced position. The 330 invented ones are gone. 182 entries without a confirmed position are listed and left out.
- 82 more public buildings carry their name. The police station is at the real National Police building, with an invented interior.
- Railway and roads at different levels: 111 crossings with bridges, underpasses, ramps, stairs, retaining walls, overhead line and platforms.
- Terrain at the native 5 m of the source. Lane arrows, stop and give-way lines. Petrol stations with canopies and pumps.
- Closed building shells: no gaps in walls, solid parapets. New family for large stores.
- Registry of 38 landmarks with distances checked against the real ones.

**Game**

- Pedestrians: varied looks, terraces, benches, phones, conversations, shopping, dogs, runners; density follows place, hour and rain; nobody appears in view.
- Seven radio stations with 24 original tracks. Seven volume controls and a sound test.
- Backpack with 3D items, categories, clothes slots, quick slots, drag and drop, and gestures for eating and drinking.
- Map with legend, filters, clusters, search, zoom levels and details.
- Six starting places and a short guide.
- Decoration mode: place, move, turn and store furniture, paint walls and floors.
- Food delivery and guided walks; job levels and unlocks. Jobs and homes available from the town hall and the agenda. Repeated clicks never charge twice.
- Menus work with a gamepad.

**Distribution**

- Desktop program for Windows, Linux and macOS, with saves in the user folder and a log.
- Automatic builds, self-tests and releases.
- A graphics driver reset shows a notice that reloads the last autosave.

### Milestone 0.2.0 (2026-12-22)

- Cadastral buildings in both towns, 15 facade families, reference-based landmarks, repetition check.
- New walking and running animation, materials, first-person cockpit, Ultra preset.
- 484 enterable businesses, 16 homes, landmark interiors, walkable bullring.
- Shopping with receipts, clothes, food, storage and furniture.
- 20 vehicles, dealer, used market, workshop.
- Reputation, wanted system, police career, courier, bus and photography jobs, criminal story.
- Save format 2 with migration.


### Milestone 0.1.0 (2026-12-22)

- World pipeline, validation and Unreal export.
- Playable browser prototype with three missions.
- Unreal Engine project source, not compiled.
