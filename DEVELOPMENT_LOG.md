# Development log

## 2026-12-22

- Target computer: Windows x64, NVIDIA GeForce RTX 4060, 12 logical processors, about 32 GB RAM reported by the browser. Git, GitHub CLI and Visual Studio Build Tools (MSVC 14.44.35207) found. Unreal Engine not found in the usual folders, although a user profile for editor 5.8 exists. Blender, QGIS and GDAL not found in the usual folders. Free disk space and exact CPU model not read.
- Acquired OpenStreetMap and IGN elevation; built the world pipeline and its validation (11 checks).
- Built the browser prototype. First playthrough stalled on a tree standing in the carriageway: 898 trees and 233 walls crossing roads are now cleared by the pipeline, and validation checks for it.
- The GitHub repository could not be created from the build session; `Scripts/publish_to_github.cmd` does it from the owner's computer.
- Wrote the Unreal foundation: coordinate library, binary city loader, blockout builder. Not compiled.

### Decisions

- Browser prototype first: it tests the geography and mission loop today and shares its data with Unreal.
- Roads are painted onto the terrain from vector distance fields, which keeps them exact and free of seams.
- Utilities (power lines, substations, pipelines) are excluded, and the refinery skyline is invented.
- The existing miner sculpture is a protected work, so its site carries an original figure.
