# Performance

## Measured on the target computer

RTX 4060, Chromium with Direct3D 11, 1920 x 1080, build cdc98a7, 2026-12-22. Time per frame in milliseconds, median and 95th percentile of 90 frames while turning the camera on foot, simulation included. Each frame waits for the GPU to finish, so real play should not be slower because of this method.

| Place | Medium | High | Ultra |
|---|---|---|---|
| Paseo de San Gregorio | 8.7 / 11.4 | 9.9 / 11.7 | 11.7 / 15.7 |
| Plaza de la Constitución | 8.1 / 10.8 | 9.5 / 11.5 | 11.2 / 13.3 |
| Residential street | 9.0 / 10.5 | 10.6 / 14.7 | 12.7 / 15.4 |
| N-420 | 7.9 / 12.1 | 9.8 / 10.9 | 12.8 / 14.6 |
| Argamasilla centre | 8.6 / 11.6 | 9.9 / 12.0 | 11.5 / 15.0 |

All values are under the 16.7 ms needed for 60 fps. Resolution scale was 1 in every preset; High and Ultra draw more pixels on screens with display scaling. Not measured: fast driving, where tiles are built while moving, and long sessions.

## Scene load

Scene load per preset, counted in automated captures at 11:00, shadow pass included. Draw calls / million triangles:

| Place | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Paseo de San Gregorio | 817 / 1.8 | 1026 / 2.5 | 1194 / 3.0 | 1474 / 3.9 |
| Plaza de la Constitución | 464 / 2.2 | 616 / 2.8 | 721 / 3.7 | 772 / 4.0 |
| Residential street | 809 / 1.6 | 979 / 2.2 | 1137 / 2.9 | 1394 / 3.7 |
| PAU | 521 / 2.1 | 644 / 2.7 | 770 / 3.1 | 831 / 3.3 |
| N-420 | 701 / 0.8 | 936 / 1.3 | 1190 / 1.9 | 1577 / 2.1 |
| Argamasilla centre | 1194 / 1.5 | 1307 / 1.9 | 1496 / 2.3 | 1970 / 3.2 |

What changes between presets: resolution scale, shadow map size and reach, view distance, distance of facade geometry, ground texture size, traffic and pedestrian counts.

City tiles are built one at a time as the player moves. Interiors are built on first entry and kept.

Target of 60 fps at 1080p on an RTX 4060: met in the standing measurements above, still to verify at driving speed.

## Memory

About 1.7 GB in the browser's page process and 0.6 GB in its graphics process, read once during the systems test with software rendering at the low preset. Reducing it is pending: the city keeps every built tile in memory.
