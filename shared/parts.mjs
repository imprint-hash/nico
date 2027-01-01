// Nico's box of parts, shared by his brain and by the page that puts them together.
// Nico writes rows of button names. layout() decides where each one sits, so nothing ever overlaps.
export const BODIES = { body_slim: { L: 1.66, W: 0.36, T: 0.125 }, body_classic: { L: 2.1, W: 0.5, T: 0.19 }, body_wave: { L: 1.78, W: 0.42, T: 0.17 }, body_stick: { L: 1.42, W: 0.385, T: 0.15 } };
export const BODY_OF = { slim: 'body_slim', classic: 'body_classic', wave: 'body_wave', stick: 'body_stick' };
// kind decides the shape; print is what is written on it; say is how Nico says it out loud.
const K = (kind, print, say, o) => ({ kind, print, say, ...o });
export const TV = {
  power: K('round', 'power', 'the power button', { ink: '#ff5a50' }), source: K('word', 'SOURCE', 'the Source button'), mic: K('round', 'mic', 'the microphone button'), settings: K('round', 'settings', 'the settings button'), guide: K('word', 'GUIDE', 'the Guide button'), menu: K('word', 'MENU', 'the Menu button'), info: K('word', 'INFO', 'the Info button'), home: K('round', 'home', 'the home button, the little house'), back: K('round', 'back', 'the back button'), exit: K('word', 'EXIT', 'the Exit button'), mute: K('round', 'mute', 'the mute button'), subtitles: K('word', 'SUBS', 'the Subtitles button'), last: K('word', 'PRE-CH', 'the previous channel button'), play: K('round', 'play', 'the play button'), rewind: K('round', 'rewind', 'the rewind button'), forward: K('round', 'forward', 'the forward button'),
  volume: K('rocker', 'VOL', 'the volume button'), channel: K('rocker', 'CH', 'the channel button'), arrows: K('dpad', '', 'the round arrow button'),
  red: K('colour', '', 'the red button', { color: '#c3262a' }), green: K('colour', '', 'the green button', { color: '#2f8f46' }), yellow: K('colour', '', 'the yellow button', { color: '#d9a520' }), blue: K('colour', '', 'the blue button', { color: '#2a62c4' })
};
for (let i = 0; i < 10; i++) TV['n' + i] = K('number', String(i), `number ${i}`);
export const MICROWAVE = { start: K('key', 'START', 'the Start button', { ink: '#8fe39b' }), stop: K('key', 'STOP', 'the Stop button', { ink: '#ff8a80' }), clock: K('key', 'CLOCK', 'the Clock button'), defrost: K('key', 'DEFROST', 'the Defrost button'), plus30: K('key', '+30s', 'the plus thirty seconds button') };
for (let i = 0; i < 10; i++) MICROWAVE['n' + i] = K('key', String(i), `number ${i}`);
export const WASHER = { program: K('dial', '', 'the big dial'), temp: K('knob', 'TEMP', 'the Temperature button'), spin: K('knob', 'SPIN', 'the Spin button'), start: K('knob', 'START', 'the Start button'), power: K('knob', 'power', 'the power button') };
export const APPS = { phone: ['Phone', '#2fa84f'], messages: ['Messages', '#2c7be5'], photos: ['Photos', '#f2f2ee'], camera: ['Camera', '#4b4f55'], settings: ['Settings', '#7b818a'], clock: ['Clock', '#1f2226'], weather: ['Weather', '#4aa3e0'], calendar: ['Calendar', '#ffffff'], maps: ['Maps', '#58b368'], notes: ['Notes', '#f4c63d'], music: ['Music', '#e5486b'], video: ['Video call', '#2aa784'], email: ['Email', '#3a6fd8'], browser: ['Internet', '#e9edf2'], health: ['Health', '#ffffff'], radio: ['Radio', '#7b4bb8'] };
export const CATALOGUE = { tv: TV, microwave: MICROWAVE, washer: WASHER, phone: APPS };
const WIDE = { round: 0.112, word: 0.13, number: 0.115, rocker: 0.115, dpad: 0.304, colour: 0.1 }, TALL = { round: 0.15, word: 0.118, number: 0.118, rocker: 0.37, dpad: 0.36, colour: 0.1 };
const SHAPE = { round: 'b_small', word: 'b_pill', number: 'b_square', colour: 'b_pill' };
export const LIMIT = { tv: 10, microwave: 6, washer: 1, phone: 5 };
// Keep only real buttons, once each, in rows that fit.
export function tidy(device, rows) {
  const C = CATALOGUE[device], seen = new Set(), most = { tv: 4, microwave: 3, washer: 5, phone: 4 }[device], out = [];
  for (const row of Array.isArray(rows) ? rows : []) { const r = (Array.isArray(row) ? row : []).map(x => x == null ? null : String(x)).filter(x => x === null || (Object.hasOwn(C, x) && !seen.has(x) && seen.add(x))).slice(0, most); if (r.some(Boolean) && out.length < LIMIT[device]) out.push(r.includes('arrows') ? ['arrows'] : r); }
  return out;
}
export function layout(device, body, rows) {
  rows = tidy(device, rows); const parts = [];
  if (device === 'tv') {
    const B = BODIES[BODY_OF[body]] ?? BODIES.body_slim, classic = body === 'classic', heights = rows.map(r => Math.max(...r.map(id => id ? TALL[TV[id].kind] : 0))), need = heights.reduce((a, b) => a + b, 0) + 0.3, squeeze = Math.min(1, (B.L * 1.32 - 0.3) / Math.max(0.1, need - 0.3)), long = Math.max(B.L * 0.8, Math.min(B.L * 1.32, need * (squeeze < 1 ? squeeze : 1) + 0.04)); let y = long / 2 - 0.085;
    rows.forEach((r, i) => { const h = heights[i] * squeeze, gap = Math.min(0.155, (B.W - 0.05) / r.length); r.forEach((id, j) => { if (!id) return; const t = TV[id], x = (j - (r.length - 1) / 2) * gap, s = Math.min(1, squeeze, t.kind === 'dpad' ? (B.W - 0.03) / WIDE.dpad : gap * 0.94 / WIDE[t.kind]), yy = y - h / 2;
      if (t.kind === 'dpad') parts.push({ id, part: 'b_dpad', x, y: yy, s, hot: { up: [0, 0.118], down: [0, -0.118], left: [-0.118, 0], right: [0.118, 0], ok: [0, 0] } });
      else if (t.kind === 'rocker') parts.push({ id, part: classic ? 'b_tall' : 'b_rocker_dark', x, y: yy - 0.02 * s, s, above: t.print, ends: id === 'volume' ? ['+', '−'] : ['⌃', '⌄'], hot: { [id + '_up']: [0, 0.09], [id + '_down']: [0, -0.09] } });
      else parts.push({ id, part: id === 'power' && classic ? 'b_round' : classic && t.kind === 'round' ? 'b_pill' : SHAPE[t.kind], x, y: yy, s, label: t.print, ink: classic && id === 'power' ? '#fff' : t.ink, color: id === 'power' && classic ? '#a01515' : t.color, hot: { [id]: [0, 0] } }); }); y -= h; });
    return { parts, long, stretch: long / B.L };
  }
  if (device === 'microwave') { const top = 0.78, step = Math.min(0.37, 2.1 / Math.max(1, rows.length)); rows.forEach((r, i) => r.forEach((id, j) => { if (id) parts.push({ id, part: 'b_square', x: (j - (r.length - 1) / 2) * 0.355, y: top - step * (i + 0.5), s: 2.75, label: MICROWAVE[id].print, ink: MICROWAVE[id].ink, hot: { [id]: [0, 0] } }); })); return { parts }; }
  if (device === 'washer') { const r = (rows[0] ?? []).filter(x => x && x !== 'program'); parts.push({ id: 'program', part: 'b_knob', x: -0.72, y: 0, s: 1.1, dial: true }); r.forEach((id, j) => parts.push({ id, part: 'b_round', x: 1.5 + j * 0.4, y: -0.03, s: 2.1, label: WASHER[id].print === 'power' ? 'power' : '', under: WASHER[id].print === 'power' ? '' : WASHER[id].print, ink: '#3a3d40', color: '#d8d8d4', hot: { [id]: [0, 0] } })); return { parts }; }
  return { parts: rows.flatMap((r, i) => r.filter(Boolean).map((id, j) => ({ id, row: i, col: j }))) };
}
// What to build when Nico has nothing better: an ordinary one of each.
export const USUAL = {
  tv: { slim: [['power', 'mic'], ['settings', 'source'], ['arrows'], ['back', 'home', 'play'], ['volume', 'channel'], ['mute', 'subtitles']], stick: [['power', 'source'], ['back', 'home'], ['arrows'], ['volume', 'channel'], ['mute', 'settings'], ['subtitles', 'guide']], wave: [['power', 'source'], ['n1', 'n2', 'n3'], ['n4', 'n5', 'n6'], ['n7', 'n8', 'n9'], ['mute', 'n0', 'guide'], ['volume', 'home', 'channel'], ['arrows'], ['back', 'subtitles', 'settings']], classic: [['power', null, 'source'], ['n1', 'n2', 'n3'], ['n4', 'n5', 'n6'], ['n7', 'n8', 'n9'], ['guide', 'n0', 'last'], ['volume', 'mute', 'channel'], ['menu', 'home', 'subtitles'], ['arrows'], ['back', null, 'exit'], ['red', 'green', 'yellow', 'blue']] },
  microwave: [['defrost', 'clock'], ['n1', 'n2', 'n3'], ['n4', 'n5', 'n6'], ['n7', 'n8', 'n9'], ['plus30', 'n0'], ['stop', 'start']], washer: [['program', 'temp', 'spin', 'start', 'power']],
  phone: [['weather', 'calendar', 'clock', 'photos'], ['camera', 'maps', 'notes', 'music'], ['health', 'radio', 'email', 'settings'], ['phone', 'messages', 'browser', 'video']]
};
export const usual = (device, body) => device === 'tv' ? USUAL.tv[body] ?? USUAL.tv.slim : USUAL[device];
