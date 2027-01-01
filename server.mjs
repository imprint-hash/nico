import http from 'node:http'; import { readFileSync, writeFileSync } from 'node:fs'; import { extname, join } from 'node:path'; import { randomBytes } from 'node:crypto'; import { gzipSync } from 'node:zlib';
import { sculpt } from './lib/workshop.mjs'; import { alike, remember, clueId, SAME } from './lib/memory.mjs'; import { pretendOffice } from './lib/pretend.mjs';
import { speak } from './lib/voice.mjs';
import * as nico from './lib/nico.mjs'; import * as store from './lib/store.mjs'; import * as box from './lib/box.mjs';
import { openOffice, knock, tell, deliver, report, approve, again, morning, fresh } from './lib/office.mjs'; import { connectors } from './lib/gateway.mjs';
const DAILY = Number(process.env.NICO_DAILY ?? 60), hits = new Map(), locks = new Map();
const slow = (ip, n) => { const now = Date.now(), h = (hits.get(ip) ?? []).filter(t => now - t < 60_000); h.push(now); hits.set(ip, h); if (hits.size > 5000) hits.clear(); return h.length > n; };
// One visitor cannot book out Nico's whole day.
const booked = new Map(), PRETEND = Number(process.env.NICO_PRETEND ?? 400), EACH = Number(process.env.NICO_EACH ?? 15);
function book(req, pretend) { const now = Date.now(), ip = from(req), mine = (booked.get(ip) ?? []).filter(t => now - t < 86_400_000); if (mine.length >= EACH) throw no(429, 'You have sent Nico to enough offices for one day'); if (store.today(pretend) >= (pretend ? PRETEND : DAILY)) throw no(429, 'Nico is fully booked today'); booked.set(ip, [...mine, now]); }
const from = req => req.headers['sprite-client-ip'] ?? req.socket.remoteAddress;
const no = (code, why) => Object.assign(new Error(why), { code });
// One thing at a time per office, so two people talking at once cannot overwrite each other.
const alone = (o, fn) => { const p = (locks.get(o.id) ?? Promise.resolve()).then(fn, fn); locks.set(o.id, p.catch(() => {})); return p; };
const brain = { ...nico, sculpt };
// Making a gift takes a while, so it never holds up the doors.
async function wrap(o, lastCall) { const job = deliver(o, brain, { lastCall }); store.save(o); return shelve(o, await job); }
function shelve(o, made) { store.save(o); for (const p of made) box.file(o, p).then(id => { p.boxed = id; store.save(o); }).catch(e => console.error('box:', e.message)); return made.length; }
const behind = job => job.catch(e => console.error('later:', e.message));
// Ask Pinecone whether somebody else already said the same thing. Two people agreeing makes a clue matter more.
async function compare(o, a) {
  const fresh = a.fresh ?? []; delete a.fresh;
  for (const c of fresh) for (const hit of await alike(o.id, c)) { const other = o.clues.find(k => clueId(k) === hit.id); if (other && hit.score >= SAME && other.from !== c.from) c.echo = other.echo = true; }
  await remember(o.id, fresh); store.save(o);
}
const MORNING = (() => { const f = join(store.dir, 'morning.key'); try { return readFileSync(f, 'utf8'); } catch { const k = randomBytes(24).toString('hex'); writeFileSync(f, k, { mode: 0o600 }); return k; } })();
const boss = k => { const o = store.byKey(k); if (!o) throw no(404, 'No such office'); return o; };
const gently = fn => { try { return fn(); } catch (e) { throw no(409, e.message); } };
const body = req => new Promise((ok, bad) => { let s = ''; req.on('data', d => { s += d; if (s.length > 20_000) { bad(no(413, 'That is too much gossip at once')); req.destroy(); } }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { bad(no(400, 'Nico could not read that')); } }); req.on('error', bad); });
const shown = a => a && { about: a.about, costume: a.costume, message: a.message };
const PAGES = [[/^\/$/, 'index.html'], [/^\/door\/\w{32}$/, 'door.html'], [/^\/office\/\w{32}$/, 'index.html'], [/^\/gift\/\w{32}$/, 'gift.html'], [/^\/vendor\/(three\.module|three\.core|RoundedBoxGeometry|RoomEnvironment)\.js$/, null], [/^\/(nico\.jpg|listening\.jpg|waiting\.mp4|gossip\.mp4|nico\.css|door\.js|office\.js|gift\.js|build\.js)$/, null]];
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; media-src 'self' blob:; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
const zipped = new Map();
function page(req, res, path) {
  const hit = PAGES.find(([re]) => re.test(path)); if (!hit || !['GET', 'HEAD'].includes(req.method)) return false;
  const name = hit[1] ?? path.slice(1); let b; try { b = readFileSync(new URL(`./web/${name}`, import.meta.url)); } catch { return false; }
  const zip = /js|css|html/.test(extname(name)) && /gzip/.test(req.headers['accept-encoding'] ?? ''); if (zip) { const z = zipped.get(name); if (z?.n === b.length) b = z.b; else { const n = b.length; b = gzipSync(b); zipped.set(name, { n, b }); } }
  const h = { ...SAFE, ...(zip && { 'content-encoding': 'gzip', vary: 'accept-encoding' }), 'content-type': TYPES[extname(name)], 'cache-control': /mp4|jpg|vendor/.test(name) ? 'public, max-age=3600' : 'no-cache', 'accept-ranges': 'bytes' }, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  if (m) { const from = +m[1], to = Math.min(m[2] ? +m[2] : b.length - 1, b.length - 1); if (from > to) { res.writeHead(416, { 'content-range': `bytes */${b.length}` }); res.end(); return true; } h['content-range'] = `bytes ${from}-${to}/${b.length}`; b = b.subarray(from, to + 1); }
  res.writeHead(m ? 206 : 200, { ...h, 'content-length': b.length }); res.end(req.method === 'HEAD' ? undefined : b); return true;
}
const routes = [
  ['GET', /^\/api\/health$/, async () => ({ ok: true, connectors: (await connectors()).map(c => c.provider === 'custom_api' ? c.display_name : c.provider) })],
  ['POST', /^\/api\/offices$/, async (_, b, req) => { let o; try { o = openOffice(b); } catch (e) { throw no(400, e.message); } book(req, false); store.save(o); return { key: o.key, ...report(o) }; }],
  ['POST', /^\/api\/try$/, async (_, __, req) => { book(req, true); const o = pretendOffice(); store.save(o); behind(remember(o.id, o.clues)); return { key: o.key }; }],
  ['GET', /^\/api\/offices\/(\w{32})$/, async ([k]) => report(boss(k))],
  ['POST', /^\/api\/offices\/(\w{32})\/last-call$/, async ([k]) => { const o = boss(k); behind(wrap(o, true)); return report(o); }],
  ['POST', /^\/api\/offices\/(\w{32})\/approve$/, async ([k], b) => { const o = boss(k); gently(() => approve(o, b.name)); store.save(o); return report(o); }],
  ['POST', /^\/api\/offices\/(\w{32})\/again$/, async ([k], b) => { const o = boss(k); gently(() => again(o, b.name)); behind(wrap(o, true)); return report(o); }],
  ['POST', /^\/api\/morning$/, async (_, b) => { if (b.key !== MORNING) throw no(404, 'Nothing here'); const week = store.everyone().filter(o => !o.pretend && Date.now() - o.made < 7 * 86_400_000 && o.people.some(p => !p.opened)); for (const o of week) { const l = await morning(o, brain); shelve(o, o.people.filter(p => l.made.includes(p.name))); } return { offices: week.length }; }],
  ['POST', /^\/api\/door\/(\w{32})$/, async ([k]) => { const f = store.byDoor(k); if (!f) throw no(404, 'No such door'); return alone(f.o, async () => { const a = await knock(f.o, f.p, nico); store.save(f.o); if (a) speak(a.message).catch(e => console.error('voice:', e.message)); return { name: f.p.name, company: f.o.company, turn: a ? f.p.asks.indexOf(a) : null, ask: shown(a), done: !a }; }); }],
  ['POST', /^\/api\/door\/(\w{32})\/tell$/, async ([k], b) => { const f = store.byDoor(k); if (!f) throw no(404, 'No such door'); const a = await alone(f.o, async () => { const a = await tell(f.o, f.p, b.words, nico); store.save(f.o); return a; }); speak(a.answer).catch(e => console.error('voice:', e.message)); behind(compare(f.o, a).catch(e => console.error('memory:', e.message)).then(() => wrap(f.o, false))); return { answer: a.answer, kept: a.kept, turn: f.p.asks.indexOf(a) }; }],
  ['GET', /^\/api\/door\/(\w{32})\/voice\/([0-2])\/(ask|answer)$/, async ([k, n, which]) => { const a = store.byDoor(k)?.p.asks[n], text = which === 'ask' ? (a?.reply == null || fresh(a)) && a?.message : fresh(a) && a?.answer; if (!text) throw no(404, 'Nico has not said that'); return speak(text); }],
  ['GET', /^\/api\/gift\/(\w{32})$/, async ([k]) => { const f = store.byGift(k); if (!f) throw no(404, 'Nothing here yet'); const g = f.p.present; return { to: f.p.name, kind: f.p.kind, company: f.o.company, title: g.title, note: g.note, pieces: g.pieces.map(({ thing, line, parts }) => ({ thing, line, parts })) }; }],
  ['GET', /^\/api\/gift\/(\w{32})\/voice\/([0-3]|note)$/, async ([k, n]) => { const g = store.byGift(k)?.p.present, text = n === 'note' ? g?.note : g?.pieces[n]?.line; if (!text) throw no(404, 'Nico has not said that'); return speak(text); }],
  ['POST', /^\/api\/gift\/(\w{32})\/opened$/, async ([k]) => { const f = store.byGift(k); if (!f) throw no(404, 'Nothing here yet'); if (!f.p.opened) f.o.log.push({ at: Date.now(), what: 'opened', about: f.p.name }); f.p.opened = true; store.save(f.o); return { ok: true }; }]
];
http.createServer(async (req, res) => {
  const out = (code, d) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(JSON.stringify(d)); };
  try {
    const path = new URL(req.url, 'http://x').pathname; if (page(req, res, path)) return;
    const ip = from(req);
    if (slow(ip, 40)) throw no(429, 'Slow down, Nico is running out of moustaches');
    for (const [m, re, fn] of routes) { const x = path.match(re); if (x && m === req.method) { const d = await fn(x.slice(1), m === 'POST' ? await body(req) : null, req); if (Buffer.isBuffer(d)) { res.writeHead(200, { ...SAFE, 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=3600' }); return res.end(d); } return out(200, d); } }
    throw no(404, 'Nothing here');
  } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(e.message); out(typeof e.code === 'number' ? e.code : 503, { error: typeof e.code === 'number' ? e.message : 'Nico tripped over his costume. Please try again.' }); }
}).listen(Number(process.env.PORT ?? 8080), '0.0.0.0', () => console.log('Nico is in the building'));
