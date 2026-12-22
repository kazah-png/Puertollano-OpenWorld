# Performance

Frame rate has **not** been measured on the target computer. Press `F3` in the game and note fps, draw calls and preset.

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

Target to verify: 60 fps at 1080p, medium preset, on an RTX 4060.
