# Unreal Engine setup

The module source is written but has **not been compiled**. Expect to fix small API differences on the first build.

1. Install Unreal Engine 5 from the Epic Games Launcher. The project file names 5.8; for another version use *Switch Unreal Engine version*.
2. Install Visual Studio 2022 or its Build Tools with *Game development with C++* and a Windows SDK. MSVC 14.44 is already on the target computer.
3. Run `python Tools/AssetPipeline/export_unreal.py`.
4. Right-click `Game/PuertollanoOW.uproject`, generate project files, build *Development Editor*.
5. Create an *Open World* level. In Landscape mode choose *Import from File* and pick `Data/Generated/Unreal/heightmap_1009.r16`. Use the location and scale in `landscape.json`; the height is 16-bit little-endian.
6. Place `PtoCityBuilder` at the origin and press **Build**. Start with the default 1 km radius.
7. Run the automation test `Puertollano.Geo.RoundTrip`.
