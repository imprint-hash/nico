// The workshop: Nico describes a gift as simple shapes, code checks every number, and the page builds it in 3D.
import { ask, SCULPTORS } from './llm.mjs';
export const SHAPES = ['box', 'ball', 'tube', 'cone', 'ring', 'pill', 'dome', 'rope', 'sign'], LOOKS = ['matte', 'shiny', 'gold', 'metal', 'wool', 'glass', 'glow'];
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(hi, Math.max(lo, n)) * 1000) / 1000 : d; };
const three = (v, lo, hi, d) => [0, 1, 2].map(i => num(Array.isArray(v) ? v[i] : undefined, lo, hi, d[i]));
export function tidy(raw, max = 16) {
  return (Array.isArray(raw) ? raw : []).slice(0, max).filter(p => p && SHAPES.includes(p.shape)).map(p => {
    const o = { shape: p.shape, size: three(p.size, 0.02, 3, [0.4, 0.4, 0.4]), at: three(p.at, -2, 3, [0, 0, 0]), turn: three(p.turn, -360, 360, [0, 0, 0]), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#d9412f', look: LOOKS.includes(p.look) ? p.look : 'matte' };
    if (p.shape === 'sign') o.text = String(p.text ?? '').replace(/[^\p{L}\p{N} .,!?'&:-]/gu, '').slice(0, 22);
    if (p.shape === 'rope') { o.path = (Array.isArray(p.path) ? p.path : []).slice(0, 10).map(q => three(q, -2, 3, [0, 0, 0])); if (o.path.length < 2) return null; }
    if (p.shape === 'dome') o.size[1] = Math.min(o.size[1], Math.max(o.size[0], o.size[2]) * 0.55); // a dome is a lid or a hood, never a tower
    return o;
  }).filter(Boolean);
}
// Gravity. Work out which shapes touch, then let any floating group fall until it lands on something.
export function bounds(p) {
  if (p.shape === 'rope') { const t = p.size[0] / 2, c = i => p.path.map(q => q[i]); return [0, 1, 2].map(i => [Math.min(...c(i)) - t, Math.max(...c(i)) + t]); }
  const [a, b, c] = p.turn.map(d => d * Math.PI / 180), [A, B, C, D, E, F] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)], z = p.shape === 'ring' ? Math.max(0.04, p.size[2]) : p.size[2];
  const M = [[C * E, -C * F, D], [A * F + B * E * D, A * E - B * F * D, -B * C], [B * F - A * E * D, B * E + A * F * D, A * C]];
  return M.map((r, i) => { const h = Math.abs(r[0]) * p.size[0] / 2 + Math.abs(r[1]) * p.size[1] / 2 + Math.abs(r[2]) * z / 2; return [p.at[i] - h, p.at[i] + h]; });
}
const over = (a, b, i, slack) => a[i][0] <= b[i][1] + slack && b[i][0] <= a[i][1] + slack;
export function settle(groups) {
  const all = groups.flat(); if (!all.length) return groups; const fall = (p, d) => { if (p.shape === 'rope') p.path = p.path.map(q => [q[0], q[1] - d, q[2]]); else p.at = [p.at[0], p.at[1] - d, p.at[2]]; };
  const low = Math.min(...all.map(p => bounds(p)[1][0])); all.forEach(p => fall(p, low)); let box = all.map(bounds);
  const id = all.map((_, i) => i), root = i => id[i] === i ? i : (id[i] = root(id[i])); for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) if ([0, 1, 2].every(k => over(box[i], box[j], k, 0.03))) id[root(i)] = root(j);
  const sets = new Map(); all.forEach((_, i) => { const r = root(i); sets.set(r, [...(sets.get(r) ?? []), i]); }); const floor = s => Math.min(...s.map(i => box[i][1][0])), landed = [];
  for (const s of [...sets.values()].sort((a, b) => floor(a) - floor(b))) { let drop = floor(s); for (const i of s) for (const j of landed) if (over(box[i], box[j], 0, -0.02) && over(box[i], box[j], 2, -0.02)) drop = Math.min(drop, Math.max(0, box[i][1][0] - box[j][1][1] + 0.02)); if (drop > 0.03) s.forEach(i => { fall(all[i], drop); box[i] = bounds(all[i]); }); landed.push(...s); }
  return groups;
}
// Nico sticks googly eyes on everything he makes. They go on the biggest front he can find.
export function googly(groups) {
  const flat = groups.flat(); if (flat.filter(p => p.shape === 'ball' && /^#[ef][0-9a-f][ef][0-9a-f][c-f][0-9a-f]$/i.test(p.color) && p.size[0] < 0.4).length >= 2) return groups;
  const face = p => { const b = bounds(p); return (b[0][1] - b[0][0]) * (b[1][1] - b[1][0]); }, good = flat.filter(p => ['box', 'ball', 'tube', 'dome', 'pill'].includes(p.shape) && p.turn.every(t => Math.abs(t) < 20)), host = good.sort((a, b) => face(b) - face(a))[0]; if (!host) return groups;
  const [x, y, z] = bounds(host), w = x[1] - x[0], h = y[1] - y[0], r = Math.min(0.3, Math.max(0.12, Math.min(w, h) * 0.27)), gap = Math.min(w * 0.22, r * 0.62), up = host.shape === 'dome' ? 0.45 : 0.72, curve = host.shape === 'box' ? 1 : host.shape === 'tube' || host.shape === 'pill' ? 0.9 : 0.82;
  const cx = (x[0] + x[1]) / 2, cy = y[0] + h * up, cz = (z[0] + z[1]) / 2 + (z[1] - z[0]) / 2 * curve, home = groups.find(g => g.includes(host));
  for (const q of flat) if (q.shape === 'sign') { const b = bounds(q); if (b[2][1] > cz - 0.1 && b[0][0] < cx + gap + r / 2 && b[0][1] > cx - gap - r / 2 && b[1][1] > cy - r * 0.6 && b[1][0] < cy + r * 0.6) q.at = [q.at[0], Math.max((b[1][1] - b[1][0]) / 2, cy - r * 0.62 - (b[1][1] - b[1][0]) / 2), q.at[2]]; } // a label never covers his eyes
  for (const s of [-1, 1]) { const e = r * (s < 0 ? 1.12 : 0.95); home.push({ shape: 'ball', size: [e, e, e * 0.6], at: [cx + s * gap, cy, cz + 0.02], turn: [0, 0, 0], color: '#fffdf6', look: 'shiny' }, { shape: 'ball', size: [e * 0.46, e * 0.46, e * 0.3], at: [cx + s * gap - s * e * 0.15, cy - e * 0.06 * s, cz + 0.02 + e * 0.25], turn: [0, 0, 0], color: '#17110f', look: 'shiny' }); }
  return groups;
}
const RULES = `You are a 3D toy sculptor. Build things from simple shapes so that anybody knows at once what they are.
Shapes, with size [x,y,z] in full width, height, depth: "box" (rounded), "ball" (can be stretched), "tube" (upright cylinder), "cone" (point up), "ring" (flat circle facing front, size x = width, z = thickness), "pill" (upright rounded stick), "dome" (half ball, flat side down), "rope" (bendy cord, give "path": [[x,y,z],...] and size [thickness,0,0]), "sign" (card facing front with "text" up to 22 letters).
"at" is the CENTRE of the shape. y is up, the floor is y=0, z is towards the viewer. "turn" is degrees around x, y, z. "color" is "#rrggbb". "look" is one of matte, shiny, gold, metal, wool, glass, glow.
Use 5 to 12 shapes each. Shapes must touch or overlap so nothing floats. Put small details (faces, buttons, handles, steam, labels) on the FRONT surface, slightly sticking out. Bold happy colours, chunky toy proportions, thick not thin. Do not add eyes, those are glued on later. Never make one tall rounded lump: every object needs the parts that make it recognisable.
Recipes: hoodie = wide box body, two pill sleeves hanging OUT to the sides at 35 degrees, a thick ring lying round the neck as the hood, a small box pocket, two short cords. Megaphone = cone turned on its side with the wide end facing front-left, a ring on the wide end, a small box handle below. Teapot = ball body, small dome lid with a ball knob, a rope spout on one side, a ring handle on the other. Mug = tube body, ring handle at the side, dark flat tube on top as the drink. Scarf or blanket = thick wool rope wrapped round, or a flat wool box draped in front. Dog = ball body, ball head, two floppy pill ears, ball nose, short legs. Headphones = rope arch with two thick tubes at the ends. Plant = tube pot with pill leaves.`;
export async function sculptOne(title, pieces, voices = SCULPTORS) { // one silly object made of a few pieces that fit together
  const r = await ask(RULES, `Build ONE object called "${title}". It is made of these ${pieces.length} pieces, joined together into one thing that stands on the floor:\n${pieces.map((p, i) => `${i + 1}. ${p.thing}`).join('\n')}\nAll pieces share the same space: about 2.4 wide, 2.4 tall and 1.4 deep, centred on x=0, z=0. Piece 1 is the base. Work out where each piece sits so they join and do not hide each other: one in the middle as the body, the others worn, held or sitting on top, like one funny creature.\nJSON: {"pieces":[{"parts":[{"shape":"box","size":[1,1,1],"at":[0,0.5,0],"turn":[0,0,0],"color":"#d9412f","look":"matte"}]}]} with exactly ${pieces.length} pieces in the same order.`, { temperature: 0.5 }, voices);
  return googly(settle(pieces.map((_, i) => tidy(r.pieces?.[i]?.parts))));
}
export async function sculptMany(pieces, voices = SCULPTORS) { // separate treasures for the hamper
  return Promise.all(pieces.map(async p => { const r = await ask(RULES, `Build this one thing: ${p.thing}. It stands on the floor, about 1.2 wide, 1.3 tall and 1 deep, centred on x=0, z=0. It is a precious present, so use gold in at least one place.\nJSON: {"parts":[{"shape":"box","size":[1,1,1],"at":[0,0.5,0],"turn":[0,0,0],"color":"#d9412f","look":"gold"}]}`, { temperature: 0.5 }, voices); return settle([tidy(r.parts)])[0]; }));
}
export async function sculpt(gift, kind) {
  const all = kind === 'partner' ? await sculptMany(gift.pieces) : await sculptOne(gift.title, gift.pieces);
  if (all.some(p => p.length < 2)) throw new Error('the workshop dropped a piece'); gift.pieces.forEach((p, i) => { p.parts = all[i]; }); return gift;
}
