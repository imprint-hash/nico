import http from 'node:http';
import * as nico from './lib/nico.mjs'; import * as store from './lib/store.mjs'; import * as box from './lib/box.mjs';
import { openOffice, knock, tell, deliver, report } from './lib/office.mjs'; import { connectors } from './lib/gateway.mjs';
const DAILY = Number(process.env.NICO_DAILY ?? 60), hits = new Map(), locks = new Map();
const slow = (ip, n) => { const now = Date.now(), h = (hits.get(ip) ?? []).filter(t => now - t < 60_000); h.push(now); hits.set(ip, h); if (hits.size > 5000) hits.clear(); return h.length > n; };
const no = (code, why) => Object.assign(new Error(why), { code });
// One thing at a time per office, so two people talking at once cannot overwrite each other.
const alone = (o, fn) => { const p = (locks.get(o.id) ?? Promise.resolve()).then(fn, fn); locks.set(o.id, p.catch(() => {})); return p; };
async function wrap(o, lastCall) {
  const made = await deliver(o, nico, { lastCall }); store.save(o);
  for (const p of made) box.file(o, p).then(id => { p.boxed = id; store.save(o); }).catch(e => console.error('box:', e.message));
  return made.length;
}
const body = req => new Promise((ok, bad) => { let s = ''; req.on('data', d => { s += d; if (s.length > 20_000) { bad(no(413, 'That is too much gossip at once')); req.destroy(); } }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { bad(no(400, 'Nico could not read that')); } }); req.on('error', bad); });
const shown = a => a && { about: a.about, costume: a.costume, message: a.message };
const routes = [
  ['GET', /^\/api\/health$/, async () => ({ ok: true, connectors: (await connectors()).map(c => c.provider === 'custom_api' ? c.display_name : c.provider) })],
  ['POST', /^\/api\/offices$/, async (_, b) => { if (store.today() >= DAILY) throw no(429, 'Nico is fully booked today'); let o; try { o = openOffice(b); } catch (e) { throw no(400, e.message); } store.save(o); return { key: o.key, ...report(o) }; }],
  ['GET', /^\/api\/offices\/(\w{32})$/, async ([k]) => { const o = store.byKey(k); if (!o) throw no(404, 'No such office'); return report(o); }],
  ['POST', /^\/api\/offices\/(\w{32})\/last-call$/, async ([k]) => { const o = store.byKey(k); if (!o) throw no(404, 'No such office'); return alone(o, async () => { await wrap(o, true); return report(o); }); }],
  ['POST', /^\/api\/door\/(\w{32})$/, async ([k]) => { const f = store.byDoor(k); if (!f) throw no(404, 'No such door'); return alone(f.o, async () => { const a = await knock(f.o, f.p, nico); store.save(f.o); return { name: f.p.name, ask: shown(a), done: !a }; }); }],
  ['POST', /^\/api\/door\/(\w{32})\/tell$/, async ([k], b) => { const f = store.byDoor(k); if (!f) throw no(404, 'No such door'); const a = await alone(f.o, async () => { const a = await tell(f.o, f.p, b.words, nico); store.save(f.o); return a; }); alone(f.o, () => wrap(f.o, false)).catch(e => console.error('wrap:', e.message)); return { answer: a.answer, kept: a.kept }; }],
  ['GET', /^\/api\/gift\/(\w{32})$/, async ([k]) => { const f = store.byGift(k); if (!f) throw no(404, 'Nothing here yet'); const g = f.p.present; return { to: f.p.name, kind: f.p.kind, company: f.o.company, title: g.title, note: g.note, pieces: g.pieces.map(({ thing, line }) => ({ thing, line })) }; }],
  ['POST', /^\/api\/gift\/(\w{32})\/opened$/, async ([k]) => { const f = store.byGift(k); if (!f) throw no(404, 'Nothing here yet'); f.p.opened = true; store.save(f.o); return { ok: true }; }]
];
http.createServer(async (req, res) => {
  const out = (code, d) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(JSON.stringify(d)); };
  try {
    const path = new URL(req.url, 'http://x').pathname, ip = req.headers['sprite-client-ip'] ?? req.socket.remoteAddress;
    if (slow(ip, 40)) throw no(429, 'Slow down, Nico is running out of moustaches');
    for (const [m, re, fn] of routes) { const x = path.match(re); if (x && m === req.method) return out(200, await fn(x.slice(1), m === 'POST' ? await body(req) : null)); }
    throw no(404, 'Nothing here');
  } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(e.message); out(typeof e.code === 'number' ? e.code : 503, { error: typeof e.code === 'number' ? e.message : 'Nico tripped over his costume. Please try again.' }); }
}).listen(Number(process.env.PORT ?? 8080), '0.0.0.0', () => console.log('Nico is in the building'));
