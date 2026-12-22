# Mission authoring

Missions live in `Prototype/src/missions.json`. No code is needed for a new one.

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

From UTM coordinates: `x = E - 403713`, `z = 4282700 - N`.

Not supported yet: parallel or optional objectives, branching, checkpoints inside a mission.
