# Mission authoring

Missions live in `Prototype/src/missions.json` and `Prototype/src/missions6.js`, in the same format. No code is needed for a new one. `Prototype/src/story.js` runs them, and `Tests/unit.mjs` checks that each one is complete in both languages.

| Field | Meaning |
|---|---|
| `id`, `requires` | Unique id, and the mission that unlocks it |
| `giver` | `name`, `look` (appearance seed), `at` [x, z] in metres from Fuente Agria, `yaw` |
| `reward`, `rep` | Euros and reputation |
| `steps` | Ordered list |

| Step | Fields |
|---|---|
| `talk` | `lines` with `who`, `es`, `en` |
| `goto` | `at`, `r`, optional `vehicle`, `stop`, `time` (seconds), `chatter` at a fraction of the route |
| `interact` | `at`, `r`, `prompt`, `hold` (seconds), optional `photo`, `say` |
| `enter_vehicle` | none |
| `steal` | `at`, `car` (type index), `color`: a parked story vehicle to take without raising the wanted level |
| `fight` | `at`, `n` opponents |
| `enter`, `loot` | none; the fictional savings bank and its back room |
| `lose` | none; ends when the wanted level is zero |

Any step may carry `give` with an item id. `crime: 1` on a mission hides it from serving officers. `snap: 1` on a giver moves the person to the nearest pavement.

From UTM coordinates: `x = E - 403713`, `z = 4282700 - N`.

## Since 0.6.0

| Field of a mission | Meaning |
|---|---|
| `requires` | One id or a list |
| `rep_` | `{axis: [min, max]}` |
| `job` | `[kind, number of finished jobs]` |
| `faction` | `{id, min}`; reserved, no group exists yet |
| `call`, `brief` | Arrives as a phone message with this text, and is accepted or declined there |
| `lika` | Told by Lika in person before the message |
| `repeat` | Once a day |
| `optional` | List of `{id, es, en, pay}` with one condition: `max` seconds, `clean` (never wanted), `intact` (health the vehicle may lose), or `do` (a point to use) |
| `endings` | `{by: id of a choice, 0: {reward}, 1: {reward}}` |
| `after` | Message that arrives when it is done |

| Step | Fields |
|---|---|
| `all` | `parts`: points in any order, each with `at`, `es`, `en`, `item` (shown on the ground), `prompt`, `say` |
| `race` | `points` in order, `time`, `r`, optional `vehicle` |
| `meet` | `at`, `lines` |
| `lead` | `path`, `speed`, `keep` (how far one may fall behind), `talk` by point. The first actor leads |
| `choice` | `id`, `options` with `say`, `rep`, `skip`, `opt`, `stay`, `fail` |
| `have` | `item` that must be in the bag |
| `wait` | `secs` |

Any step may have `actors` (`name`, `look`, `at`, `yaw`, `guard` with a `path`), `cp: 1` to make it a checkpoint, `night: 1` and `msg`. Points are moved to the nearest pavement or path unless they carry `snap: 0`. After a failure the player goes back to the last checkpoint or leaves it. The state is saved with the game.

People, companies and plots are invented. Real places are only scenery, and no crime ever happens at a real business.
