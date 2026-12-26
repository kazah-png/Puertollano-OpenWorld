# Development log

## 2026-12-26, phase VII

- Ten reports by the owner, each reproduced, corrected and visited again. The cut of the underpass was the hard one: the ground of a ramp ran through the tunnel, and the nearest segment chose the wrong side of a retaining wall.
- Cars inside each other came from two-way traffic in streets with room for one. They now take turns. At more than twice the normal density the overlap count fell from 1717 to 100.
- The cadastre publishes one photograph for each parcel. Asked one by one, they are the best reference found so far for ordinary buildings.
- Counting the buildings again gave 15,983, not 15,991: seven entries had no geometry left and a few outlines were in the sources twice.
- A rebuilt front is a skin of real geometry 10 cm in front of the rule-based wall, which stays as the distant view. A whole stretch of street shares its meshes: 28 buildings cost 141,506 triangles in 70 draw calls.
- Buildings on a slope start at the level of the street, not at the highest corner of the plot.
- Returning a lost dog had been broken since 0.0.2: the reputation event it reports did not exist and the game stopped with an error. The test had started and ended the event but never finished it as a player would. A test now compares every event name in the code with the list.

### Decisions

- Google Street View is not used. Its terms do not allow building a model from it.
- A building counts as reviewed only when its own photograph was looked at. Changing a rule for a street is not a review.
- The dealer moved from a hut to a van that comes only at night. Old saves keep what they bought.
- Save format stays at 3: the new fields have defaults and older ones are untouched.

## 2026-12-25, phase VI

- People stayed black under street lamps because lamps only painted the ground. All lamps now sit in two textures that every standard material reads.
- The coloured bridge the owner had described is a canopy over stairs. The photographs settled it; the earlier search for a bridge had failed.
- The mapped corridor of the Pasaje del Bosque is `highway=corridor`, which the pipeline leaves out. The old entrances were in another block.
- The road audit found four faults in the rules, not in single streets: paths could lower a road that they touched, the two terrain models met in a ledge, streets longer than the graded area ended in a step at a bridge, and filled bridge approaches buried the street beside them. Steps over 42 cm went from 92 to 76 and the large ones are gone except at two ends of one bridge.
- Traffic took its height from the ground under the red cover instead of from the cover.
- The updater passed 35 checks in Node and then failed with real packages three times: the pattern for partial downloads swallowed the system's name, Electron treats `.asar` as a folder, and the installer could not be copied out of it. Only the packaged test found them.
- Directions on foot use paths and ignore one-way streets.

### Decisions

- Shops inside the passage are invented and say so on the map, because the photograph does not show the real ones.
- La Manresana is in Calle Calzada with a neutral front and stays `UNVERIFIED`. The invented dealer is somewhere else, on empty ground, and says that it is fictional.
- Real bank branches have a cash machine and no door. Nothing criminal ever points at them.
- The signing key of the updates is never in the repository. Without it the game does not offer a release as an update.

## 2026-12-22, phase V

- Defects the owner had reported more than once came first, each with a check that fails if it returns.
- The phone gathers what was spread over panels. The backpack moved to B and Tab opens the phone.
- Landmarks are split into parts with their own distance, so a street no longer draws the whole city's monuments.
- Overrides grew: replaced buildings can bring their own outline, fountains can be added or marked, areas and single props corrected, ground eased.
- Tobacconists come from the official list and are placed with the CartoCiudad geocoder.
- The repository no longer carries files for coding assistants; working notes are in `CONTRIBUTING.md`.

### Decisions

- Real sculptures are protected works, so each monument has its silhouette and place but new figures.
- The restaurant building of the lower Paseo was not placed: no source shows it.
- Companies of the SEPES estate go on a board with their published plot. Only one could be tied to a building.
- The refinery is dealt out by a seeded rule. It must not become a plan of the real one.
- Opening hours of Las Pocitas are invented; the gates always let people out.
- Train destinations are listed and switched off. Nothing is sold until trains run.


## 2026-12-22, phase IV

- The disappearing car was a buffer limit: 120 instances per model, with the player's car added last. Buffers grow now, and vehicles left behind stay.
- Handling moved to `handling.js`, without three.js, and is tested in Node. The front tyres lost 65 % of their grip at full throttle; that was the dead steering.
- Corrections by hand live in `Data/Overrides`, apart from the generated data. `placement.js` applies them and every placement rule at load, and keeps a log.
- The railway profile had spikes of up to 20 m where pieces of track meet. A gradient limit removes them, keeping headroom over streets and paths. Cuttings are dug where the terrain covered the track.
- Street levelling: samples with less than 2 % cross slope went from 51 % to 88 %.
- 28,000 trees were first added from the aerial photograph, too many. Asking for a wider crown and more spacing left 16,600, of which those in the way are removed.
- Bus lines are built from the official stops and closed over the road graph, always on the right-hand side.
- Pushing the release tag is refused from the build session, so the first release needs one click by the owner. The workflow fills it.

### Decisions

- Whoever plays is a man by default; saves from before keep the woman they were played with.
- A place reported by the owner but absent from open sources gets a neutral sign and stays `UNVERIFIED`.
- The hospital being built is shown finished outside and closed, because its opening has been announced for 2027.

## 2026-12-22, phase III

- The owner's report of a compressed centre was right about the feeling and the cause was not scale. Distances matched to 0.03 %; the 330 invented shop names, taken from local place names and scattered at random, were moving the landmarks in the reader's head. They are gone.
- Shops: OpenStreetMap merged with Overture places. Two sources, or a published address that the IGN geocoder puts within 80 m, count as verified. The geocoder answered some addresses with a street in another town, so answers outside both municipalities or more than 400 m away are discarded.
- Crossings: a first version spread offsets along the graph and produced 60 % slopes. Replaced by one least-squares network over 230 m around each crossing: follow the ground, stay smooth, keep slope limits, keep clearance. Steepest regraded street 18.5 %.
- Decks as separate meshes over a carved terrain turned out simpler than corridor meshes with holes: vehicles, people, trees and painting keep using one height function.
- Defects found by the new checks while building: blending weights below 1e-12 raised towers in the terrain, a platform covered the station underpass, retaining walls of a lower street blocked the upper one, a second click bought a second car.
- Walls: 22,004 rays, none open. Radio: every station between -8 and -17 dBFS.
- The desktop shell writes saves through a temporary file and keeps one backup.

### Decisions

- The fictional bar became a fairground tent and the fictional bank a mobile office: invented places no longer borrow a real building.
- Names in plain lettering, accent colour at most. No logotypes without permission.
- The built page leaves the repository; releases carry it.

## 2026-12-22, phase II

- Diagnosis of the repeated facades: footprints without year or use fell into a handful of facade types, all drawn on flat walls with one opening pattern each; most of Argamasilla was generated infill. Colour was the main difference between neighbours.
- Replaced footprints with the cadastre: 15,791 buildings in 43,765 parts with storeys, year, use and dwellings, plus 200 buildings only OpenStreetMap has. The infill is gone.
- Classified buildings into 15 families and 6 landmarks. Every building gets a deterministic set of about 25 facade parameters. Roof colour and tile come from the orthophoto.
- Wrote a repetition check: 12,435 distinct facades in 14,984 buildings. 0.18 % match their nearest neighbour, 2.48 % any building within 60 m. Limits: 1 % and 3 %.
- New gait: heel strike, roll over the ball of the foot, toe-off, swing, solved with two-bone inverse kinematics. The first version overreached the leg by 8 % and lifted planted feet, so pelvis height now follows leg reach.
- Interiors: a room kit and 26 layouts besides the existing bar. No photographs of the interiors of the Auditorio, town hall or Casa de Cultura were found under an open licence, so they are invented and marked as such.
- Systems: economy, homes, garage, jobs, police career, wanted system, stunner combat, criminal story with a fictional heist.
- The end-to-end drive failed after the cadastral switch: true walls left Calle Río narrower than the mapped centreline allowed. The pipeline now recentres 569 narrow streets between their walls and opens 29 building parts that straddled a street.
- The pursuit test failed at first: the search cooled down before the first car arrived, and units could spawn on one-way dead ends. Both fixed.
- The first CI run of 0.2.0 failed on the long drive. Ten random drives showed why: only four arrived. Causes: vehicle recovery faced the wrong way or picked a parallel street, rerouting waited for 45 m, oncoming cars deadlocked in single-lane streets, bridge parapets closed roads that pass underneath, and one accident was enough to start a pursuit. After the fixes ten of ten arrived, and a sweep fits a car along every drivable street with 3 tight spots in 63,273 samples.
- Measured on the owner's RTX 4060 in Chromium: 8 to 9 ms per frame at medium and 11 to 13 ms at Ultra, 1080p, on foot.
- Repository published at github.com/kazah-png/Puertollano-OpenWorld; the publication script was removed.

### Decisions

- Prices of homes and vehicles use about a tenth of a real order of magnitude, so jobs that pay 40 to 130 euros matter.
- Combat is non-lethal and uses an invented device.
- On duty, conduct is judged by warnings and suspension instead of the wanted meter.
- The fictional station stands in an ordinary building near the hospital, at least 110 m from the real one.

## 2026-12-22

- Target computer: Windows x64, NVIDIA GeForce RTX 4060, 12 logical processors, about 32 GB RAM reported by the browser. Git, GitHub CLI and Visual Studio Build Tools (MSVC 14.44.35207) found. Unreal Engine not found in the usual folders, although a user profile for editor 5.8 exists. Blender, QGIS and GDAL not found in the usual folders. Free disk space and exact CPU model not read.
- Acquired OpenStreetMap and IGN elevation; built the world pipeline and its validation (11 checks).
- Built the browser prototype. First playthrough stalled on a tree standing in the carriageway: 898 trees and 233 walls crossing roads are now cleared by the pipeline, and validation checks for it.
- The GitHub repository could not be created from the build session.
- Wrote the Unreal foundation: coordinate library, binary city loader, blockout builder. Not compiled.

### Decisions

- Browser prototype first: it tests the geography and mission loop today and shares its data with Unreal.
- Roads are painted onto the terrain from vector distance fields, which keeps them exact and free of seams.
- Utilities (power lines, substations, pipelines) are excluded, and the refinery skyline is invented.
- The existing miner sculpture is a protected work, so its site carries an original figure.
