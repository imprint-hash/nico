// A working copy of each machine. The page uses it so the screen reacts to every press.
// Nico uses it to try a lesson himself before he teaches it: he never gives directions that do not work.
import { CATALOGUE, layout, APPS } from './parts.mjs';
export const INPUTS = [['tv', 'TV aerial'], ['hdmi1', 'HDMI 1 · TV box'], ['hdmi2', 'HDMI 2 · DVD']], HOME = [['watch', 'Watch TV'], ['source', 'Sources'], ['films', 'Films'], ['settings', 'Settings']], SETTINGS = ['Subtitles', 'Picture', 'Sound'], PROGRAMS = ['Cottons', 'Easy care', 'Delicates', 'Wool', 'Quick 30', 'Spin & drain'], TEMPS = [20, 30, 40, 60], SPINS = [800, 1200, 1400];
export const CHANNELS = 30;
const wrap = (n, m) => (n + m) % m, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const FRESH = {
  tv: { on: true, input: 'hdmi1', live: 'hdmi1', vol: 14, mute: false, ch: 1, view: 'watch', at: 0, subs: false, typed: 0 },
  microwave: { open: false, digits: '', run: false, mode: 'cook', clock: '10:24', view: 'idle' },
  washer: { on: true, program: 0, temp: 40, spin: 1200, run: false, water: false, open: false },
  phone: { lit: true, screen: 'home', size: 1, silent: false, ring: 3, air: false, wifi: true, net: 'home', call: 'none', msg: false, photo: false, answered: false }
};
// Anything that is not one of the ready-made troubles: Nico writes the pages himself, and they still have to work when pressed.
// A plan is a list of pages. Page 0 is where she starts. Each page says what must be pressed to reach the next one.
const PLAN = {
  phone(s, a) { const P = s.plan[s.page], to = page => ({ ...s, page, screen: page ? 'plan' : 'home' }); if (a === 'go_home') return to(0); if (a === 'go_back') return to(Math.max(0, s.page - 1)); if (!P?.press) return s; if (!s.page) return a === 'app_' + P.press ? to(1) : s; const m = /^row_(\d+)_(\d+)$/.exec(a); return m && +m[1] === s.page && P.rows[m[2]] === P.press ? to(s.page + 1) : s; },
  tv(s, a) { const P = s.plan[s.page], to = page => ({ ...s, page, at: 0, view: page ? 'plan' : 'watch' }); if (a === 'back') return s.page ? to(s.page - 1) : s; if (a === 'exit') return s.page ? to(0) : s; if (!P?.press) return s; if (!s.page) return a === P.press ? to(1) : s; if (a === 'up' || a === 'down') return { ...s, at: clamp(s.at + (a === 'down' ? 1 : -1), 0, P.rows.length - 1) }; return a === 'ok' && P.rows[s.at] === P.press ? to(s.page + 1) : s; },
  keys(s, a) { const P = s.plan[s.page]; if (!P?.press || a !== P.press) return s; const d = /^dial_(\d)$/.exec(a); return { ...s, page: s.page + 1, ...(a === 'door' && { open: !s.open }), ...(d && { program: +d[1] }) }; }
};
const DO = {
  tv(s, a) {
    if (s.plan && s.on && !/^(power|volume_|mute)/.test(a)) return PLAN.tv(s, a);
    if (!s.on) return a === 'power' ? { ...s, on: true, view: 'watch', typed: 0 } : s;
    const d = /^n(\d)$/.exec(a); if (d) { if (s.view !== 'watch') return s; const two = s.typed ? s.typed * 10 + +d[1] : +d[1], ch = two >= 1 && two <= CHANNELS ? two : +d[1]; return ch ? { ...s, ch, typed: s.typed ? 0 : +d[1] } : s; }
    s = { ...s, typed: 0 }; const list = { source: INPUTS.length, home: HOME.length, settings: SETTINGS.length, guide: 6 }[s.view];
    switch (a) {
      case 'power': return { ...s, on: false };
      case 'source': return s.view === 'source' ? { ...s, at: wrap(s.at + 1, INPUTS.length) } : { ...s, view: 'source', at: INPUTS.findIndex(i => i[0] === s.input) };
      case 'home': return { ...s, view: 'home', at: 0 }; case 'settings': case 'menu': return { ...s, view: 'settings', at: 0 }; case 'guide': return { ...s, view: 'guide', at: 0 };
      case 'back': case 'exit': return s.view === 'watch' ? s : { ...s, view: 'watch' };
      case 'volume_up': return { ...s, vol: clamp(s.vol + 1, 0, 50), mute: false }; case 'volume_down': return { ...s, vol: clamp(s.vol - 1, 0, 50) }; case 'mute': return { ...s, mute: !s.mute };
      case 'channel_up': case 'channel_down': return s.view === 'watch' ? { ...s, ch: wrap(s.ch - 1 + (a === 'channel_up' ? 1 : -1), CHANNELS) + 1 } : s;
      case 'subtitles': return { ...s, subs: !s.subs };
      case 'up': case 'left': return list ? { ...s, at: clamp(s.at - 1, 0, list - 1) } : s; case 'down': case 'right': return list ? { ...s, at: clamp(s.at + 1, 0, list - 1) } : s;
      case 'ok': if (s.view === 'source') return { ...s, input: INPUTS[s.at][0], view: 'watch' }; if (s.view === 'home') { const v = HOME[s.at][0]; return { ...s, view: v, at: v === 'source' ? INPUTS.findIndex(i => i[0] === s.input) : 0 }; } if (s.view === 'settings') return s.at === 0 ? { ...s, subs: !s.subs } : s; if (s.view === 'guide') return { ...s, ch: s.at + 1, view: 'watch' }; return s;
    } return s;
  },
  microwave(s, a) {
    if (s.plan) return PLAN.keys(s, a);
    const d = /^n(\d)$/.exec(a); if (a === 'door') return { ...s, open: !s.open, run: false }; if (d) return s.run || (!s.digits && d[1] === '0') || s.digits.length > 3 ? s : { ...s, digits: s.digits + d[1] };
    switch (a) {
      case 'start': if (s.view === 'clock') return setClock(s); return s.digits && !s.open ? { ...s, run: true } : s;
      case 'stop': return s.run ? { ...s, run: false } : { ...s, digits: '', mode: 'cook', view: 'idle' };
      case 'clock': return s.run ? s : s.view === 'clock' ? setClock(s) : { ...s, view: 'clock', digits: '' };
      case 'defrost': return s.run || s.view === 'clock' ? s : { ...s, mode: 'defrost', digits: '' };
      case 'plus30': if (s.open || s.view === 'clock') return s; return { ...s, digits: toDigits(seconds(s.digits) + 30), run: true };
    } return s;
  },
  washer(s, a) {
    if (s.plan) return PLAN.keys(s, a);
    if (a === 'door') return s.run || s.water ? s : { ...s, open: !s.open }; if (a === 'power') return { ...s, on: !s.on, run: false }; if (!s.on) return s; const d = /^dial_(\d)$/.exec(a);
    if (d) return s.run || !PROGRAMS[d[1]] ? s : { ...s, program: +d[1] }; if (a === 'temp') return s.run ? s : { ...s, temp: TEMPS[wrap(TEMPS.indexOf(s.temp) + 1, TEMPS.length)] }; if (a === 'spin') return s.run ? s : { ...s, spin: SPINS[wrap(SPINS.indexOf(s.spin) + 1, SPINS.length)] };
    if (a === 'start') return s.open ? s : s.run ? { ...s, run: false } : s.program === 5 ? { ...s, water: false } : { ...s, run: true }; return s;
  },
  phone(s, a) {
    if (a === 'side') return { ...s, lit: !s.lit }; if (a === 'sound_up') return { ...s, ring: clamp(s.ring + 1, 0, 5) }; if (a === 'sound_down') return { ...s, ring: clamp(s.ring - 1, 0, 5) }; if (!s.lit) return s; if (s.plan) return PLAN.phone(s, a);
    if (s.call === 'ringing') return a === 'answer' ? { ...s, call: 'on', screen: 'call', answered: true } : a === 'decline' ? { ...s, call: 'none', screen: 'home' } : s; if (a === 'hang_up') return { ...s, call: 'none', screen: 'home' };
    if (a === 'go_home') return { ...s, screen: 'home' }; if (a === 'go_back') return { ...s, screen: { text: 'settings', sound: 'settings', wifi: 'settings', message: 'messages', photo: 'photos' }[s.screen] ?? 'home' };
    if (s.screen === 'home') { const m = /^app_(\w+)$/.exec(a); return m && APPS[m[1]] ? { ...s, screen: ['settings', 'messages', 'photos'].includes(m[1]) ? m[1] : 'app:' + m[1] } : s; }
    if (s.screen === 'settings') return a === 'set_air' ? { ...s, air: !s.air } : ['set_text', 'set_sound', 'set_wifi'].includes(a) ? { ...s, screen: a.slice(4) } : s;
    if (s.screen === 'text') return a === 'bigger' ? { ...s, size: clamp(s.size + 1, 0, 4) } : a === 'smaller' ? { ...s, size: clamp(s.size - 1, 0, 4) } : s; if (s.screen === 'sound') return a === 'silent' ? { ...s, silent: !s.silent } : s;
    if (s.screen === 'wifi') return a === 'wifi_switch' ? { ...s, wifi: !s.wifi, net: null } : a === 'net_home' && s.wifi && !s.air ? { ...s, net: 'home' } : s; if (s.screen === 'messages') return a === 'msg_1' ? { ...s, screen: 'message', msg: true } : s; if (s.screen === 'photos') return /^pic_[12]$/.test(a) ? { ...s, screen: 'photo', photo: a } : s; return s;
  }
};
export const seconds = d => { const t = String(d).padStart(4, '0'); return +t.slice(0, 2) * 60 + +t.slice(2); }, toDigits = n => { n = clamp(n, 0, 5999); const m = Math.floor(n / 60), s = n % 60; return String(m * 100 + s); }, show = d => { const t = String(d || '0').padStart(3, '0'); return `${t.slice(0, -2)}:${t.slice(-2)}`; };
const setClock = s => { const t = s.digits.padStart(4, '0'), h = +t.slice(0, 2), m = +t.slice(2); return s.digits.length >= 3 && h < 24 && m < 60 ? { ...s, clock: `${h}:${t.slice(2)}`, view: 'idle', digits: '' } : { ...s, digits: '' }; };
export const press = (device, s, a) => DO[device](s, a);
export const met = (s, goal) => Object.entries(goal).every(([k, v]) => s[k] === v);
// Everything a hand could press right now.
export function reach(device, rows, s) {
  const ids = rows.flat().filter(Boolean), all = []; if (device === 'phone') { if (s.call === 'ringing') return s.lit ? ['answer', 'decline'] : ['side']; if (s.call === 'on') return ['hang_up']; const on = s.plan && s.page ? s.plan[s.page].rows.map((_, i) => `row_${s.page}_${i}`) : { settings: ['set_text', 'set_sound', 'set_wifi', 'set_air'], text: ['bigger', 'smaller'], sound: ['silent'], wifi: ['wifi_switch', 'net_home'], messages: ['msg_1'], photos: ['pic_1', 'pic_2'], home: ids.map(i => 'app_' + i) }[s.screen] ?? []; return s.lit ? [...on, ...(s.screen === 'home' ? [] : ['go_back', 'go_home']), 'sound_up', 'sound_down', 'side'] : ['side', 'sound_up', 'sound_down']; }
  for (const i of ids) { if (i === 'arrows') all.push('up', 'down', 'left', 'right', 'ok'); else if (i === 'volume' || i === 'channel') all.push(i + '_up', i + '_down'); else if (i === 'program') PROGRAMS.forEach((_, k) => all.push('dial_' + k)); else all.push(i); } if (device === 'microwave' || device === 'washer') all.push('door'); return all;
}
// Find the shortest way from the trouble to the fix. Groups of buttons that cannot matter are left out to keep it quick.
export function solve(device, rows, start, goal) {
  const skip = a => device === 'tv' ? (!('vol' in goal) && /^volume/.test(a)) || (!('ch' in goal) && /^(channel|n\d|guide|last)/.test(a)) || (!('mute' in goal) && a === 'mute') || (a === 'power' && start.on) : device === 'microwave' ? /^n\d$/.test(a) && !String((goal.digits ?? '') + (goal.clock ?? '')).includes(a[1]) : device === 'phone' ? !('ring' in goal) && /^sound_/.test(a) || (a === 'side' && start.lit) || (a === 'set_air' && !('air' in goal)) : a === 'power' && start.on;
  const key = s => JSON.stringify(s), from = new Map([[key(start), null]]); let edge = [start]; if (met(start, goal)) return [];
  for (let deep = 0; deep < 60 && edge.length && from.size < 60000; deep++) { const next = [];
    for (const s of edge) for (const a of reach(device, rows, s)) { if (skip(a)) continue; const t = press(device, s, a), k = key(t); if (from.has(k)) continue; from.set(k, [key(s), a]); if (met(t, goal)) { const path = []; for (let c = k; from.get(c); c = from.get(c)[0]) path.unshift(from.get(c)[1]); return path; } next.push(t); }
    edge = next; } return null;
}
export const grouped = path => path.reduce((o, a) => { const l = o.at(-1); if (l && l.do === a && !/^(n\d|ok)$/.test(a)) l.times++; else o.push({ do: a, times: 1 }); return o; }, []);
export const say = (device, a, l) => { const m = /^row_(\d+)_(\d+)$/.exec(a); if (m) return (l?.start?.plan ?? l?.plan)?.[m[1]]?.rows[m[2]] ?? 'that one'; const C = CATALOGUE[device], w = { up: 'the top of the round arrow button', down: 'the bottom of the round arrow button', left: 'the left side of the round arrow button', right: 'the right side of the round arrow button', ok: 'OK, in the middle of the round button', volume_up: 'the plus end of the volume button', volume_down: 'the minus end of the volume button', channel_up: 'the top end of the channel button', channel_down: 'the bottom end of the channel button', door: 'the door', side: 'the button on the right edge', sound_up: 'the upper button on the left edge', sound_down: 'the lower button on the left edge', answer: 'the green Answer button', decline: 'the red Decline button', hang_up: 'the red button', go_home: 'the bar at the bottom of the screen', go_back: 'the back arrow at the top', set_text: 'Text size', set_sound: 'Sound', set_wifi: 'Wi-Fi', set_air: 'Aeroplane mode', bigger: 'the big letter A', smaller: 'the small letter a', silent: 'the Silent switch', wifi_switch: 'the Wi-Fi switch', net_home: 'Home Wi-Fi', msg_1: 'the message at the top', pic_1: 'the first photo', pic_2: 'the second photo' };
  if (w[a]) return w[a]; if (/^dial_/.test(a)) return `${PROGRAMS[a[5]]} on the big dial`; if (/^app_/.test(a)) return `the ${APPS[a.slice(4)][0]} picture`; return C[a]?.say ?? a; };
// What she will see after the press, in plain words. It comes from the working copy, not from a guess.
export function seen(device, b, s) {
  if (s.plan && s.page !== b.page) return s.page > b.page ? s.plan[s.page].see : s.page ? 'You are back one page.' : 'You are back at the start.'; if (s.plan && device === 'tv' && s.at !== b.at) return `The light moves to ${s.plan[s.page].rows[s.at]}.`;
  if (device === 'tv') { if (s.on !== b.on) return s.on ? 'The television wakes up.' : 'The screen goes dark.'; if (s.view !== b.view) return { watch: s.input === s.live ? 'The picture comes back.' : 'The list closes.', source: 'A short list pops up on the screen.', home: 'A row of big squares appears.', settings: 'The settings list appears.', guide: 'A list of channels appears.', films: 'The films appear.' }[s.view]; if (s.at !== b.at) return `The light moves to ${s.view === 'source' ? INPUTS[s.at][1].replace(' · ', ', the ') : s.view === 'home' ? HOME[s.at][1] : s.view === 'settings' ? SETTINGS[s.at] : 'the next one'}.`; if (s.mute !== b.mute) return s.mute ? 'The sound goes off.' : 'The sound comes back.'; if (s.vol !== b.vol) return `The volume goes to ${s.vol}.`; if (s.ch !== b.ch) return `Channel ${s.ch} comes on.`; if (s.subs !== b.subs) return s.subs ? 'The words appear at the bottom.' : 'The words go away.'; }
  if (device === 'microwave') { if (s.open !== b.open) return s.open ? 'The door opens.' : 'The door closes.'; if (s.run !== b.run) return s.run ? 'It starts to hum and turn.' : 'It stops.'; if (s.view !== b.view) return s.view === 'clock' ? 'The little screen waits for the time.' : `The clock says ${s.clock}.`; if (s.mode !== b.mode) return s.mode === 'defrost' ? 'The little screen says Defrost.' : 'It goes back to normal.'; if (s.digits !== b.digits) return `The little screen shows ${show(s.digits)}.`; }
  if (device === 'washer') { if (s.water !== b.water) return 'The water drains away and the door unlocks.'; if (s.open !== b.open) return s.open ? 'The door swings open.' : 'The door closes.'; if (s.on !== b.on) return s.on ? 'The lights come on.' : 'The lights go off.'; if (s.program !== b.program) return `The pointer moves to ${PROGRAMS[s.program]}.`; if (s.temp !== b.temp) return `The little screen shows ${s.temp} degrees.`; if (s.spin !== b.spin) return `The spin changes to ${s.spin}.`; if (s.run !== b.run) return s.run ? 'The drum starts to turn.' : 'It pauses.'; }
  if (device === 'phone') { if (s.lit !== b.lit) return s.lit ? 'The screen lights up.' : 'The screen goes dark.'; if (s.answered !== b.answered) return 'You are talking to them now.'; if (s.size !== b.size) return s.size > b.size ? 'The writing grows.' : 'The writing shrinks.'; if (s.silent !== b.silent) return s.silent ? 'The phone goes quiet.' : 'The phone can ring again.'; if (s.air !== b.air) return s.air ? 'Aeroplane mode goes on.' : 'Aeroplane mode goes off.'; if (s.wifi !== b.wifi) return s.wifi ? 'The switch turns green and the list appears.' : 'The Wi-Fi goes off.'; if (s.net !== b.net) return 'A tick appears next to it. You are connected.'; if (s.ring !== b.ring) return `The ring gets ${s.ring > b.ring ? 'louder' : 'quieter'}.`; if (s.screen !== b.screen) return { home: 'You are back at the start.', settings: 'The settings list opens.', text: 'The Text size page opens.', sound: 'The Sound page opens.', wifi: 'The Wi-Fi page opens.', messages: 'Your messages open.', message: 'The message opens.', photos: 'Your photos open.', photo: 'The photo fills the screen.' }[s.screen] ?? 'It opens.'; }
  return '';
}
// The troubles Nico can teach. Each one is a starting point and a goal on the working copy.
const num = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(Math.round(+v), a, b) : d;
export const TROUBLES = {
  tv: { turn_on: ['it will not turn on, or she wants to turn it on', () => [{ on: false }, { on: true }, 'Turn the TV on']], no_signal: ['black, blue or empty screen, No Signal, the picture is gone', () => [{ input: 'hdmi2' }, { input: 'hdmi1', view: 'watch' }, 'Get the picture back']], no_sound: ['no sound at all', () => [{ mute: true }, { mute: false }, 'Get the sound back']], too_quiet: ['sound too low', () => [{ vol: 9 }, { vol: 14 }, 'Turn the sound up']], too_loud: ['sound too loud', () => [{ vol: 20 }, { vol: 14 }, 'Turn the sound down']], channel: ['go to a channel. "number": 1 to 30', p => { const n = num(p.number, 1, CHANNELS, 5); return [{ ch: n === 1 ? 2 : 1 }, { ch: n, view: 'watch' }, `Go to channel ${n}`]; }], words_on: ['wants subtitles', () => [{ subs: false }, { subs: true, view: 'watch' }, 'Put the words on the screen']], words_off: ['wants subtitles gone', () => [{ subs: true }, { subs: false, view: 'watch' }, 'Take the words off the screen']], stuck_menu: ['a menu or list is stuck on the screen', () => [{ view: 'settings' }, { view: 'watch' }, 'Close the menu']], films: ['wants to watch a film', () => [{}, { view: 'films' }, 'Find the films']] },
  microwave: { heat: ['warm up food. "seconds": 10 to 1800', p => { const n = num(p.seconds, 10, 1800, 120); return [{}, { digits: toDigits(n), run: true, mode: 'cook' }, `Warm it for ${show(toDigits(n))}`]; }], defrost: ['defrost frozen food. "seconds": 30 to 1800', p => { const n = num(p.seconds, 30, 1800, 300); return [{}, { digits: toDigits(n), run: true, mode: 'defrost' }, `Defrost for ${show(toDigits(n))}`]; }], set_clock: ['the clock is wrong. "time": like "18:30"', p => { const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(p.time ?? '')) ?? [0, '18', '30']; return [{ clock: '0:00' }, { clock: `${+m[1]}:${m[2]}`, view: 'idle' }, 'Set the clock']; }], stop: ['it is running and she wants to stop it', () => [{ digits: '300', run: true }, { run: false }, 'Stop the microwave']] },
  washer: { wash: ['do a normal wash. "program": Cottons, Easy care, Delicates or Wool. "temp": 20, 30, 40 or 60', p => { const i = Math.max(0, PROGRAMS.slice(0, 4).findIndex(x => x.toLowerCase() === String(p.program ?? '').toLowerCase())), asked = TEMPS.includes(+p.temp) ? +p.temp : i > 1 ? 30 : 40, t = i > 1 ? Math.min(30, asked) : asked; /* hot water ruins wool and delicates, whoever asks */ return [{ on: false, program: i === 0 ? 4 : 0, temp: 40 }, { on: true, program: i, temp: t, run: true }, `Start a ${PROGRAMS[i]} wash at ${t}`]; }], quick: ['a quick or short wash', () => [{ on: false }, { on: true, program: 4, run: true }, 'Start a quick wash']], door_stuck: ['the door will not open, or there is water inside', () => [{ water: true }, { water: false, open: true }, 'Open the stuck door']] },
  phone: { small_text: ['the writing is too small to read', () => [{ size: 1 }, { size: 3 }, 'Make the writing bigger']], no_ring: ['it does not ring, no sound, she misses calls', () => [{ silent: true }, { silent: false }, 'Make the phone ring again']], no_wifi: ['no internet, Wi-Fi is off', () => [{ wifi: false, net: null }, { wifi: true, net: 'home' }, 'Get back on the Wi-Fi']], answer_call: ['how to answer a call or a video call', () => [{ call: 'ringing', screen: 'call' }, { answered: true }, 'Answer the call']], read_message: ['read a message or text', () => [{ unread: true }, { msg: true }, 'Read the message']], see_photo: ['find or look at a photo', () => [{}, { photo: 'pic_1' }, 'Find the photo']] }
};
export function trouble(device, id, params = {}) { const t = TROUBLES[device]?.[id]; if (!t) return null; const [a, goal, title] = t[1](params); return { start: { ...FRESH[device], ...a }, goal, title }; }
// Turn Nico's own pages into a plan, or refuse them if they do not hold together.
export function plan(device, pages) {
  if (!Array.isArray(pages) || pages.length < 2 || pages.length > 9) return null; const keys = device === 'microwave' || device === 'washer', out = [];
  for (const [i, p] of pages.entries()) { const last = i === pages.length - 1, rows = [...new Set(p.rows ?? [])].slice(0, 6), press = last ? null : p.press; if (!last && !press) return null; if (i && !p.see) return null; if (!last && i && !keys && !rows.includes(press)) return null; out.push({ title: p.title ?? '', look: p.look ?? 'list', rows, press, hold: !!p.hold && press !== 'door' && !/^dial/.test(press), shows: p.shows ?? '', see: p.see ?? '' }); }
  const ok = { phone: a => Object.hasOwn(APPS, a), tv: a => ['home', 'settings', 'menu', 'source', 'guide'].includes(a) }[device]; if (ok && !ok(out[0].press)) return null; return out;
}
export const planned = (device, rows, pages, title) => { const p = plan(device, pages); return p && title ? lesson(device, rows, 'other', {}, { start: { ...FRESH[device], ...(device === 'phone' && { screen: 'home' }), plan: p, page: 0 }, goal: { page: p.length - 1 }, title }) : null; };
// A lesson only exists if Nico has tried it on the working copy and it worked.
export function lesson(device, rows, id, params, own) {
  const t = own ?? trouble(device, id, params); if (!t) return null; const path = solve(device, rows, t.start, t.goal); if (!path?.length) return null; let s = t.start;
  const steps = grouped(path).map(g => { const b = s; for (let i = 0; i < g.times; i++) s = press(device, s, g.do); const where = say(device, g.do, t), hold = b.plan?.[b.page]?.hold && g.times === 1, verb = hold ? 'Hold down' : device === 'phone' && !/^(side|sound_)/.test(g.do) ? 'Tap' : /^dial_/.test(g.do) ? 'Turn to' : g.do === 'door' ? (b.open ? 'Close' : 'Open') : 'Press'; return { ...g, where, see: seen(device, b, s), words: `${verb} ${where}${g.times > 1 ? `, ${g.times} times` : hold ? ' for three seconds' : ''}.` }; });
  return { trouble: id, params, title: t.title, start: t.start, goal: t.goal, steps };
}
