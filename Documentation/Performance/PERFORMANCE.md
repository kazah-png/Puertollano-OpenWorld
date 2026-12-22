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

## Memory

About 1.7 GB in the browser's page process and 0.6 GB in its graphics process, read once during the systems test with software rendering at the low preset. Reducing it is pending: the city keeps every built tile in memory.
