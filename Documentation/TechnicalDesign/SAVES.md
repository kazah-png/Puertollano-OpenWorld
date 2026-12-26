# Saves

On the desktop, saves are JSON files in the user's data folder (`saves`), written to a temporary file first and with a `.bak` beside them. In the browser they are in local storage. They are never in the installation folder.

Every save has a format version, `v`. The present one is **3**. `Prototype/src/saves.js` brings older ones forward one step at a time, and keeps the original under its own name (`-1-v2`) the first time.

| Version | Game | What changed |
|---|---|---|
| 1 | first prototype | Position, hour, money, missions done, one car |
| 2 | 0.0.1 | `sys`: backpack, clothes, homes, garage, career, reputation, messages |
| 3 | 0.0.2 | `sys.gear` (condition, rounds, chosen object), `sys.lika`, `sys.life` (people met), `sys.mlog`, `sys.mlast`, `sys.sent`, `sys.factions`, and `mission`: the job in progress with its last checkpoint |

Version 0.0.3 keeps format 3 and adds `sys.fitness` and `sys.tino`. A save without them starts from the old `sys.fit` and from a dealer who has not written yet.

A save made by a newer version is left alone, with a message. Unknown objects or missions are dropped without touching the rest. Adding a version: raise `SAVE_V`, add the step, add a case to `Tests/unit.mjs`.
