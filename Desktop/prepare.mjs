// Copies the built game next to the desktop shell.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), src = join(here, '../Prototype/dist/Puertollano-OpenWorld.html'); if (!existsSync(src)) { console.error('Build the game first: cd Prototype && npm install && npm run build'); process.exit(1); }
mkdirSync(join(here, 'game'), { recursive: true }); copyFileSync(src, join(here, 'game/index.html')); console.log('game/index.html ready');
