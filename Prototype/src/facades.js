// Shop fronts that deserve more than the common rule. Each entry of Data/References/facade_registry.json names the premises, the evidence for its
// position and what is known of its look; this module only holds the recipes. Lettering is neutral: no logo or corporate drawing is used.
import { addCircle } from './collide.js';
import { groundHeight } from './data.js';

/** First recipe whose test matches wins. */
export const RECIPES = [
  { style: 'meson', test: s => /mes[oó]n la venta/i.test(s.name) },
  { style: 'market', col: '#2a7a4f', test: s => /^mercadona/i.test(s.name) },
  { style: 'market', col: '#24528f', test: s => /^carrefour/i.test(s.name) && s.kind === 'super' },
  { style: 'market', col: '#c2452f', test: s => /family cash/i.test(s.name) },
  { style: 'tobacco', test: s => s.kind === 'tobacco' },
  { style: 'pharmacy', test: s => s.kind === 'pharmacy' }
];
export const recipeFor = s => RECIPES.find(r => r.test(s));

export const FACADES = {
  /** One part per shop, so that it disappears a street away. */
  facades() { this.faced = 0; for (const s of this.W.shops) { const r = recipeFor(s); if (!r) continue; this.front = [s, r]; this.part('shopFront', r.style === 'market' || r.style === 'meson' ? 190 : 130); this.faced++; } },
  shopFront() {
    const [s, r] = this.front, f = this.at(s.x, s.z, s.yaw); let gap = 99; for (const o of this.W.shops) if (o !== s && Math.abs(o.x - s.x) < 18 && Math.abs(o.z - s.z) < 18 && Math.cos(o.yaw - s.yaw) > .9) gap = Math.min(gap, Math.hypot(o.x - s.x, o.z - s.z)); const L = Math.max(2.4, Math.min(s.L || 5, r.style === 'market' ? 16 : 9, gap * 2 - 2.6)); f.g = (u, v) => groundHeight(...f.P(u, v)) - f.y; this[r.style](f, L, r, s);
  },
  /** Country inn: rubble base, timber lintel and posts, tiled canopy, two lanterns, a menu board and barrels. */
  meson(f, L) {
    const w = L / 2, D = '#4a2f1c', T = '#9a4f30'; f.box(1, '#a08a64', .09, .5, -(w + .8) / 2, .18, 1.2, w - .8); f.box(1, '#a08a64', .09, .5, (w + .8) / 2, .18, 1.2, w - .8); for (const v of [-w, w]) f.box(0, D, .12, 1.85, v, .26, 3.8, .26); f.box(0, D, .14, 3.7, 0, .3, .26, L + .3); for (let i = 0; i <= Math.round(L / .9); i++) f.box(0, D, .55, 3.85, -w + i * L / Math.round(L / .9), 1.1, .12, .1);
    const n = Math.round(L / .24); for (let i = 0; i < n; i++) { const v = -w - .1 + (i + .5) * (L + .2) / n; f.bar(0, i % 3 ? T : '#a85a38', [.05, 4.42, v], [1.18, 3.95, v], .075, 7); } f.quad(0, '#7a3f26', [.02, 4.4, -w - .15], [1.2, 3.91, -w - .15], [1.2, 3.91, w + .15], [.02, 4.4, w + .15]);
    for (const v of [-1.15, 1.15]) { f.bar(0, '#1c1f20', [.1, 2.45, v], [.42, 2.5, v], .018, 5); f.box(0, '#1c1f20', .42, 2.42, v, .2, .04, .2); f.box(0, '#1c1f20', .42, 2.12, v, .16, .03, .16); f.lamp([2.6, 1.8, .9], .42, 2.26, v, .13, .24, .13); } for (const s of [-1, 1]) if (w > 2.4) { f.box(0, D, .1, 1.85, s * (w + .9) / 2, .14, 1.5, w - 1.4); f.box(0, '#241a12', .15, 1.85, s * (w + .9) / 2, .06, 1.3, w - 1.6); for (let i = -2; i <= 2; i++) f.bar(0, '#1c1f20', [.24, 1.2, s * (w + .9) / 2 + i * .26], [.24, 2.5, s * (w + .9) / 2 + i * .26], .012, 5); }
    { const v = -w + .55; f.cyl(0, '#6b4226', .75, f.g(.75, v), v, .27, .27, .85, 14); for (const h of [.12, .42, .72]) f.cyl(0, '#2b2f30', .75, f.g(.75, v) + h, v, .29, .29, .04, 14); const [x, z] = f.P(.75, v); addCircle(x, z, .32, f.y - .5, f.y + 1); } f.sign(['TAPAS', 'MIGAS · PISTO', 'MENÚ DEL DÍA'], .22, 1.5, w > 2.4 ? 1.02 : w - .3, .5, .62, '#23282a', '#efe6cc');
  },
  /** Supermarket front: long fascia, automatic glass doors, blinds of plain posters and a row of trolleys. */
  market(f, L, r) {
    const w = L / 2; f.box(0, r.col, .12, 3.24, 0, .22, 1.06, L); f.box(0, '#f2f3f0', .16, 2.68, 0, .3, .07, L); f.box(0, '#1d262b', .06, 1.34, 0, .1, 2.68, L - .3); for (let i = 0; i <= Math.round(L / 1.5); i++) f.box(0, '#c9ced0', .13, 1.34, -w + .15 + i * (L - .3) / Math.round(L / 1.5), .08, 2.68, .06); f.box(0, '#c9ced0', .13, 2.3, 0, .08, .06, L - .3); f.lamp([1.5, 1.6, 1.5], .28, 2.63, 0, .2, .03, Math.min(6, L - 1));
    for (const v of [-w + 1.2, w - 1.2]) if (Math.abs(v) > 1.7) for (let k = 0; k < 2; k++) f.box(0, ['#e8c33a', '#f2efe6', '#d9572f'][(k + (v > 0 ? 1 : 0)) % 3], .13, 1.35, v + (k - .5) * .7, .02, .85, .6); for (let i = 0; i < 4; i++) { const v = w - 1 - i * .22, h = f.g(.95, v); if (w < 3) break; for (const s of [-.24, .24]) f.bar(0, '#aeb4b6', [.7 + s, h + .25, v - .3], [.7 + s, h + .95, v + .38], .012, 4); f.box(0, '#aeb4b6', .7, h + .62, v, .5, .3, .5); f.box(0, r.col, .7, h + 1.0, v + .4, .5, .035, .04); }
  },
  /** Tobacconist: dark red fascia with a yellow line, projecting plain sign and a letter box, as every licensed shop sells stamps. */
  tobacco(f, L) {
    const w = L / 2; f.box(0, '#5a141c', .1, 3.06, 0, .18, 1.14, L); f.box(0, '#e0b030', .2, 2.55, 0, .03, .06, L); f.box(0, '#e0b030', .2, 3.58, 0, .03, .06, L); for (const v of [-w + .12, w - .12]) f.box(0, '#5a141c', .1, 1.3, v, .16, 2.4, .2); f.bar(0, '#2b2f30', [.1, 3.55, w - .3], [.9, 3.55, w - .3], .025, 6); f.box(0, '#5a141c', .62, 3.18, w - .3, .6, .6, .08); f.sign(['TABACOS', 'SELLOS'], .62, 3.18, w - .25, .56, .5, '#5a141c', '#f3cf6a', -Math.PI / 2, '800 150px "Saira Condensed", sans-serif'); f.sign(['TABACOS', 'SELLOS'], .62, 3.18, w - .35, .56, .5, '#5a141c', '#f3cf6a', Math.PI / 2, '800 150px "Saira Condensed", sans-serif');
    if (w > 1.7) { f.box(0, '#e0b030', .12, 1.25, -w + .52, .2, .46, .34); f.box(0, '#23282a', .23, 1.36, -w + .52, .02, .04, .24); }
  },
  /** Pharmacy: projecting green cross lit at night. */
  pharmacy(f, L) { const v = Math.min(L / 2 - .3, 2.2); f.bar(0, '#5c6468', [.05, 3.5, v], [.95, 3.5, v], .025, 6); f.box(0, '#e9ece8', .62, 3.5, v, .74, .74, .1); for (const s of [-1, 1]) { f.lamp([.2, 1.7, .6], .62, 3.5, v + s * .06, .2, .62, .02); f.lamp([.2, 1.7, .6], .62, 3.5, v + s * .06, .62, .2, .02); } }
};
