// Loads the world exactly as the game does, without a browser: same data, same overrides, same building code.
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { tmpdir } from 'node:os'; import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
export const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
export async function openWorld({ change } = {}) {
  const req = createRequire(join(root, 'Prototype/package.json')), { build } = await import(pathToFileURL(req.resolve('esbuild')).href), src = join(root, 'Prototype/src').replaceAll('\\', '/');
  const entry = `export { loadWorld, groundHeight, nearestEdge } from '${src}/data.js'; export { City } from '${src}/city.js'; export { frontsOf, bindRecords } from '${src}/recon.js'; export { Placement } from '${src}/placement.js'; export { FAM } from '${src}/arch.js'; import * as THREE from 'three'; export { THREE };`;
  const out = await build({ stdin: { contents: entry, resolveDir: src, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error', define: { __VERSION__: '"0"' }, loader: { '.gz': 'binary', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'text' } });
  const dir = mkdtempSync(join(tmpdir(), 'pt-')), f = join(dir, 'w.mjs'); writeFileSync(f, out.outputFiles[0].text); globalThis.document ||= { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ style: {} }) }; const M = await import(pathToFileURL(f).href); rmSync(dir, { recursive: true });
  const J = p => JSON.parse(readFileSync(join(root, p), 'utf8')), O = J('Data/Overrides/overrides.json'), b64 = p => readFileSync(join(root, p)).toString('base64');
  const W = await M.loadWorld(b64('Data/Generated/world.json.gz'), b64('Data/Generated/dem.bin.gz'), O.paths); change?.(W); new M.Placement(W, J('Data/Generated/sites.json'), O, null); const city = new M.City(W, new M.THREE.Scene()); return { M, W, city, O };
}
