# Performance

Numbers 0.2.0 and 0.3.0 are internal milestones; the first public build is 0.0.1.

## Measured on the target computer (version 0.2.0)

Version 0.3.0 has not been timed on this computer yet. It draws more than 0.2.0, so these figures are a reference, not its result.

RTX 4060, Chromium with Direct3D 11, 1920 x 1080, build cdc98a7, 2026-12-22. Time per frame in milliseconds, median and 95th percentile of 90 frames while turning the camera on foot, simulation included. Each frame waits for the GPU to finish, so real play should not be slower because of this method.

| Place | Medium | High | Ultra |
|---|---|---|---|
| Paseo de San Gregorio | 8.7 / 11.4 | 9.9 / 11.7 | 11.7 / 15.7 |
| Plaza de la Constitución | 8.1 / 10.8 | 9.5 / 11.5 | 11.2 / 13.3 |
| Residential street | 9.0 / 10.5 | 10.6 / 14.7 | 12.7 / 15.4 |
| N-420 | 7.9 / 12.1 | 9.8 / 10.9 | 12.8 / 14.6 |
| Argamasilla centre | 8.6 / 11.6 | 9.9 / 12.0 | 11.5 / 15.0 |

All values are under the 16.7 ms needed for 60 fps. Resolution scale was 1 in every preset; High and Ultra draw more pixels on screens with display scaling. Not measured: fast driving, where tiles are built while moving, and long sessions.

## Scene load (version 0.3.0)

Scene load per preset, counted in automated captures at 11:00, shadow pass included. Draw calls / million triangles:

| Place | Medium | High | Ultra |
|---|---|---|---|
| Paseo de San Gregorio | 927 / 3.9 | 1088 / 4.3 | 1281 / 6.3 |
| Plaza de la Constitución | 754 / 3.4 | 878 / 4.2 | 996 / 4.7 |
| Residential street | 679 / 1.6 | 747 / 1.8 | 848 / 2.3 |
| PAU | 1241 / 3.4 | 1455 / 4.0 | 1884 / 4.9 |
| N-420 | 878 / 0.9 | 1082 / 1.2 | 1409 / 1.4 |
| Argamasilla centre | 797 / 1.8 | 913 / 1.9 | 1087 / 2.1 |

Against 0.2.0, the PAU and the main squares draw more; the residential street and Argamasilla draw less. Game logic alone, without drawing, took 2.2 ms per frame at map position (-60, -160) with 47 pedestrians, on the test server.

What changes between presets: resolution scale, shadow map size and reach, view distance, distance of facade geometry, ground texture size, traffic and pedestrian counts.

City tiles are built one at a time as the player moves. Interiors are built on first entry and kept.

Target of 60 fps at 1080p on an RTX 4060: met by 0.2.0 standing still. To be verified for 0.3.0, standing and driving.

## Scene load (version 0.0.1)

Same method for both builds, High preset at 18:00, turned the same way, shadow pass included, on the test server. The method differs from the table above, so compare only the two columns here. Draw calls / million triangles:

| Place | 0.3.0 | 0.0.1 |
|---|---|---|
| Paseo de San Gregorio | 1562 / 4.4 | 1941 / 5.9 |
| Hospital | 732 / 2.9 | 905 / 6.6 |
| Stadium | 770 / 2.1 | 921 / 4.5 |
| Plaza de la Constitución | 1685 / 5.5 | 2084 / 6.8 |
| N-420 | 1217 / 2.6 | 1437 / 5.2 |

It draws more: 15,000 trees more than 0.3.0, detailed car bodies and handmade places. Detailed trees now end at 180 m on High instead of 480 m. Start-up rose from 5 to 13 seconds on the test server, because streets are levelled and the placement rules run while loading. Frame time on the RTX 4060 has not been measured for this version.

## Phase V: hitches

Measured with `Tools/Validation/benchmark.mjs` on a build server without a graphics card: 2,400 steps per route, software rendering. The times are the game's own work per frame, without drawing. They compare builds; they are not the frame rate of a computer with a graphics card.

"Before" is the last phase IV build, "now" the finished phase V build with all its new places.

| Route | Longest step, before | now | Steps over 16 ms, before | now | Mean, before | now |
|---|---|---|---|---|---|---|
| Walking the Paseo | 95.8 ms | 18.6 ms | 12 | 5 | 2.63 ms | 2.83 ms |
| Driving in the centre | 141.8 ms | 26.4 ms | 19 | 3 | 2.52 ms | 2.31 ms |
| Driving in the north | 29 ms | 13.1 ms | 11 | 0 | 1.64 ms | 1.9 ms |
| Driving to Argamasilla | 26.1 ms | 13.1 ms | 8 | 0 | 1.41 ms | 1.53 ms |

JavaScript memory during the routes: 1320 to 1603 MB before, 961 to 1071 MB now. Shaders compiled after starting to play: 17 before, 5 now.

What changed: city blocks, terrain and the drawn map are built in slices; shaders are prepared behind the loading screen; geometry leaves memory once it is on the graphics card; every landmark is its own part and is skipped with distance. The price is a longer start: 14.1 s before, 22.6 s now on that server.

Draw calls and triangles are practically the same (1314 calls and 7.04 million triangles on the Paseo, 1288 and 6.71 before).

Not measured: any of this on the reference computer (RTX 4060).

## Memory

About 1.7 GB in the browser's page process and 0.6 GB in its graphics process, read once during the systems test with software rendering at the low preset. Reducing it is pending: the city keeps every built tile in memory.

## Phase VII: before and after

`Tools/Validation/benchmark.mjs`, same server, one build after the other, High preset, 18:00, 2,400 steps per route. "Before" is 0.0.2; "now" is the build published as 0.0.3, with everything in it. Logic: mean / 95 % / 99 % in milliseconds. Scene: draw calls / million triangles.

| Route | Logic before | Logic now | Scene before | Scene now |
|---|---|---|---|---|
| Walking down the Paseo | 2.6 / 6.5 / 9.5 | 2.3 / 5.5 / 9.1 | 1331 / 7.05 | 1339 / 7.10 |
| Driving through the centre | 2.3 / 6.3 / 9.9 | 2.3 / 6.3 / 10.2 | 2127 / 7.58 | 2205 / 7.71 |
| Driving north | 2.1 / 5.8 / 8.7 | 2.1 / 5.6 / 9.2 | 1584 / 6.92 | 1601 / 6.97 |
| Open road | 1.5 / 4.0 / 7.4 | 1.5 / 4.1 / 6.7 | 1383 / 4.95 | 1387 / 4.93 |

Loading took 22.2 s before and 20.6 s now; in an earlier pair of runs it was 19.1 s and 20.9 s. Memory of the page grew by about 36 MB. Single runs on this server differ by up to 40 %, so nothing here is an improvement or a loss that can be claimed. **No graphics card was available: frames per second have not been measured.**

## Phase VI: before and after

Measured with `Tools/Validation/benchmark.mjs` on the same server without a graphics card, one build after the other: 2,400 steps per route at 18:00, High preset. "Before" is the last phase V build, "now" is 0.0.2 with residents, conversations, new lighting and the picture pipeline. Times are the game's own work in milliseconds per frame (median / 95th / 99th percentile), without drawing. The last columns are draw calls and million triangles of the heaviest frame.

| Route | Logic before | Logic now | Scene before | Scene now |
|---|---|---|---|---|
| Walking down the Paseo | 3.6 / 10 / 15.9 | 4.3 / 11.2 / 17.5 | 1308 / 7.02 | 1329 / 7.05 |
| Driving through the centre | 2.9 / 8.1 / 14.2 | 4.1 / 9.2 / 17.2 | 2139 / 7.45 | 2135 / 7.56 |
| Driving north | 2.3 / 7.3 / 12.7 | 2.5 / 7.7 / 13.9 | 1584 / 6.97 | 1585 / 6.97 |
| Open road | 1.3 / 4.3 / 6.2 | 1 / 3.8 / 5.7 | 1386 / 5.04 | 1387 / 4.93 |

Loading took 33.7 s before and 30.1 s now. The current build was measured twice: medians of 2.5, 3.0, 2.5 and 1.1 ms the first time and the ones above the second, so single runs on this shared server differ by up to 40 % and no change smaller than that can be claimed. The scene itself costs the same as before. Residents that are far away cost only a look at their timetable, and people beyond 62 m are updated every third frame.

The picture pipeline adds full-screen passes (contact shadows, bloom, antialiasing). Their cost depends on the graphics card and **has not been measured on one**. Each can be switched off separately in the settings, and the Low preset runs without contact shadows and bloom.

Shaders are now built for the pipeline while loading. Before that fix, ten programs were compiled during the first minutes of play; now it is five.
