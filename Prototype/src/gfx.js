// Graphics options: four presets and a custom one. Every entry changes something that can be measured in the renderer; nothing is listed
// for show. Pure data and rules, without rendering, so that Tests/unit.mjs can check them.
export const PRESETS = [
  { px: .8, sh: 1024, sr: 70, tn: 70, tf: 900, view: 1500, bal: 150, near: 350, cars: 18, ped: 22, tex: 256, ao: 0, bloom: 0, aa: 'fxaa', ls: 0, refl: 0 },
  { px: 1.25, sh: 2048, sr: 105, tn: 120, tf: 1700, view: 2600, bal: 330, near: 620, cars: 34, ped: 46, tex: 512, ao: 1, bloom: 1, aa: 'fxaa', ls: 1, refl: 0 },
  { px: 1.5, sh: 4096, sr: 140, tn: 180, tf: 2400, view: 3800, bal: 480, near: 850, cars: 44, ped: 64, tex: 512, ao: 1, bloom: 1, aa: 'msaa', ls: 1, refl: 1 },
  { px: 2, sh: 4096, sr: 170, tn: 320, tf: 3400, view: 6000, bal: 760, near: 1200, cars: 56, ped: 84, tex: 1024, ao: 2, bloom: 1, aa: 'msaa', ls: 1, refl: 2 }];
/** Options of the custom preset: key, Spanish, English, choices [value, Spanish, English], and what a choice changes. */
export const FIELDS = [
  ['tex', 'Textura del suelo', 'Ground texture', [[256, 'Baja', 'Low'], [512, 'Media', 'Medium'], [1024, 'Alta', 'High']], v => ({ tex: v })],
  ['sh', 'Sombras', 'Shadows', [[1024, 'Bajas', 'Low'], [2048, 'Medias', 'Medium'], [4096, 'Altas', 'High']], v => ({ sh: v, sr: { 1024: 70, 2048: 105, 4096: 150 }[v] })],
  ['ls', 'Sombras de las farolas', 'Street lamp shadows', [[0, 'No', 'Off'], [1, 'Sí', 'On']], v => ({ ls: v })],
  ['refl', 'Reflejos', 'Reflections', [[0, 'Cielo', 'Sky'], [1, 'Entorno', 'Surroundings'], [2, 'Entorno, rápido', 'Surroundings, fast']], v => ({ refl: v })],
  ['ao', 'Oclusión ambiental', 'Ambient occlusion', [[0, 'No', 'Off'], [1, 'Normal', 'Normal'], [2, 'Alta', 'High']], v => ({ ao: v })],
  ['bloom', 'Resplandor de las luces', 'Light bloom', [[0, 'No', 'Off'], [1, 'Sí', 'On']], v => ({ bloom: v })],
  ['aa', 'Suavizado de bordes', 'Anti-aliasing', [['none', 'No', 'Off'], ['fxaa', 'FXAA', 'FXAA'], ['msaa', 'MSAA × 4', 'MSAA × 4']], v => ({ aa: v })],
  ['view', 'Distancia de dibujo', 'Draw distance', [[1500, 'Corta', 'Short'], [2600, 'Media', 'Medium'], [3800, 'Larga', 'Long'], [6000, 'Máxima', 'Maximum']], v => ({ view: v, near: { 1500: 350, 2600: 620, 3800: 850, 6000: 1200 }[v], bal: { 1500: 150, 2600: 330, 3800: 480, 6000: 760 }[v] })],
  ['tn', 'Distancia de la vegetación', 'Vegetation distance', [[70, 'Corta', 'Short'], [120, 'Media', 'Medium'], [180, 'Larga', 'Long'], [320, 'Máxima', 'Maximum']], v => ({ tn: v, tf: { 70: 900, 120: 1700, 180: 2400, 320: 3400 }[v] })],
  ['ped', 'Peatones a la vez', 'Pedestrians at once', [[22, '22', '22'], [46, '46', '46'], [64, '64', '64'], [84, '84', '84']], v => ({ ped: v })],
  ['cars', 'Coches a la vez', 'Cars at once', [[18, '18', '18'], [34, '34', '34'], [44, '44', '44'], [56, '56', '56']], v => ({ cars: v })]
];
export const SCALES = [.5, .67, .8, 1, 1.25, 1.5, 2], LIMITS = [0, 30, 60, 90, 120];
/** Effective settings. q 4 is the custom preset, which starts as a copy of the one the player was using. */
export function resolveGfx(opt) {
  const q = PRESETS[opt.q] || PRESETS[Math.min(3, Math.max(0, opt.gfx?.from ?? 1))]; if (opt.q !== 4) return { ...q }; const o = { ...q }; for (const [k, , , ch, fn] of FIELDS) { const v = opt.gfx?.[k]; if (v !== undefined && ch.some(c => c[0] === v)) Object.assign(o, fn(v)); } if (SCALES.includes(opt.gfx?.px)) o.px = opt.gfx.px; return o;
}
/** Start customising from the preset in use, so that nothing changes until the player changes it. */
export function customise(opt, k, v) { if (opt.q !== 4) { opt.gfx = { from: opt.q }; opt.q = 4; } (opt.gfx ||= { from: 1 })[k] = v; return opt; }
/** Frame limiter: true when enough time has gone by for the next picture. */
export function due(now, last, limit) { return !limit || now - last >= 1000 / limit - 1.2; }
