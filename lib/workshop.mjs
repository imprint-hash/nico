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
    return o;
  }).filter(Boolean);
}
const RULES = `You are a 3D toy sculptor. Build things from simple shapes so that anybody knows at once what they are.
Shapes, with size [x,y,z] in full width, height, depth: "box" (rounded), "ball" (can be stretched), "tube" (upright cylinder), "cone" (point up), "ring" (flat circle facing front, size x = width, z = thickness), "pill" (upright rounded stick), "dome" (half ball, flat side down), "rope" (bendy cord, give "path": [[x,y,z],...] and size [thickness,0,0]), "sign" (card facing front with "text" up to 22 letters).
"at" is the CENTRE of the shape. y is up, the floor is y=0, z is towards the viewer. "turn" is degrees around x, y, z. "color" is "#rrggbb". "look" is one of matte, shiny, gold, metal, wool, glass, glow.
Use 5 to 12 shapes each. Shapes must touch or overlap so nothing floats. Put small details (faces, buttons, handles, steam, labels) on the FRONT surface, slightly sticking out. Bold happy colours, chunky toy proportions, thick not thin. Give things eyes when it is funny.`;
export async function sculptOne(title, pieces, voices = SCULPTORS) { // one silly object made of a few pieces that fit together
  const r = await ask(RULES, `Build ONE object called "${title}". It is made of these ${pieces.length} pieces, joined together into one thing that stands on the floor:\n${pieces.map((p, i) => `${i + 1}. ${p.thing}`).join('\n')}\nAll pieces share the same space: about 2.4 wide, 2.4 tall and 1.4 deep, centred on x=0, z=0. Piece 1 is the base. Work out where each piece sits so they join and do not hide each other.\nJSON: {"pieces":[{"parts":[{"shape":"box","size":[1,1,1],"at":[0,0.5,0],"turn":[0,0,0],"color":"#d9412f","look":"matte"}]}]} with exactly ${pieces.length} pieces in the same order.`, { temperature: 0.5 }, voices);
  return pieces.map((_, i) => tidy(r.pieces?.[i]?.parts));
}
export async function sculptMany(pieces, voices = SCULPTORS) { // separate treasures for the hamper
  return Promise.all(pieces.map(async p => { const r = await ask(RULES, `Build this one thing: ${p.thing}. It stands on the floor, about 1.2 wide, 1.3 tall and 1 deep, centred on x=0, z=0. It is a precious present, so use gold in at least one place.\nJSON: {"parts":[{"shape":"box","size":[1,1,1],"at":[0,0.5,0],"turn":[0,0,0],"color":"#d9412f","look":"gold"}]}`, { temperature: 0.5 }, voices); return tidy(r.parts); }));
}
export async function sculpt(gift, kind) {
  const all = kind === 'partner' ? await sculptMany(gift.pieces) : await sculptOne(gift.title, gift.pieces);
  if (all.some(p => p.length < 2)) throw new Error('the workshop dropped a piece'); gift.pieces.forEach((p, i) => { p.parts = all[i]; }); return gift;
}
