// The whole job, start to finish. Code decides who to ask, when there is enough gossip, and when to deliver.
import { randomBytes } from 'node:crypto';
import { nextCostume } from './wardrobe.mjs';
const id = () => randomBytes(16).toString('hex');
export const ENOUGH = 3, ASKS = 3;
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function openOffice({ company, founder, team, partners = [] }) {
  const names = new Set(), people = [];
  const add = (p, kind) => {
    const name = clean(p?.name ?? p, 40); const key = name.toLowerCase();
    if (!name || names.has(key)) throw new Error(name ? `${name} is on the list twice` : 'somebody has no name');
    names.add(key); people.push({ name, kind, door: kind === 'team' ? id() : null, gift: id(), asks: [], present: null, opened: false });
  };
  if (!Array.isArray(team) || team.length < 3 || team.length > 12) throw new Error('Nico needs 3 to 12 people on the team, or everybody can guess who talked');
  if (!Array.isArray(partners) || partners.length > 4) throw new Error('Nico can do up to 4 partners');
  team.forEach(p => add(p, 'team')); partners.forEach(p => add(p, 'partner'));
  const o = { id: id(), key: id(), company: clean(company, 60) || 'the office', founder: clean(founder, 40) || 'the boss', made: Date.now(), people, clues: [], log: [] };
  partners.forEach(p => (p.did ?? []).slice(0, 4).forEach(d => { const quote = clean(d, 160); if (quote) o.clues.push({ quote, from: null, about: clean(p.name, 40) }); }));
  return o;
}
export const cluesFor = (o, name) => o.clues.filter(c => c.about === name);
const waiting = p => p.asks.find(a => a.reply == null);

// Ask next about whoever Nico knows least about. Partners win a tie.
export function whoNext(o, person) {
  if (waiting(person) || person.asks.length >= ASKS) return null;
  const done = new Set([person.name, ...person.asks.map(a => a.about)]);
  return o.people.filter(p => !done.has(p.name) && !p.present)
    .map(p => ({ p, n: cluesFor(o, p.name).length + o.people.filter(q => waiting(q)?.about === p.name).length }))
    .sort((a, b) => a.n - b.n || (b.p.kind === 'partner') - (a.p.kind === 'partner'))[0]?.p ?? null;
}
export async function knock(o, person, nico) {
  const open = waiting(person); if (open) return open;
  const first = !person.asks.length && o.people.find(p => p.name === person.startWith && !p.present), about = first || whoNext(o, person); if (!about) return null;
  const costume = nextCostume(o.people.flatMap(p => p.asks.map(a => a.costume)));
  const a = { about: about.name, costume, message: null, reply: null, answer: null }; person.asks.push(a);
  try { a.message = await nico.hello(person.name, about.name, about.kind, costume); if (!a.message) throw new Error('Nico forgot his line'); }
  catch (e) { person.asks.splice(person.asks.indexOf(a), 1); throw e; }
  return a;
}
export async function tell(o, person, words, nico) {
  const a = waiting(person); if (!a) throw new Error('Nico is not asking you anything right now');
  const reply = clean(words, 600); if (!reply) throw new Error('Nico heard nothing');
  a.reply = reply; a.at = Date.now();
  try {
    const { clues, answer, trick } = await nico.listen(reply, { from: person.name, about: a.about, disguise: a.costume });
    a.answer = trick ? `I am ${a.costume}. I cannot be bribed. I do not even have pockets.` : clean(answer, 240); a.kept = clues.length;
    if (trick) { clues.length = 0; a.kept = 0; o.log.push({ at: Date.now(), what: 'bribe' }); return a; }
    a.fresh = [];
    for (const c of clues) if (!o.clues.some(k => k.about === c.about && k.quote === c.quote)) { o.clues.push(c); a.fresh.push(c); }
    o.log.push({ at: Date.now(), what: clues.length ? 'heard' : 'heard nothing useful', about: a.about });
  } catch (e) { a.reply = null; throw e; }
  return a;
}
// Two different people must have talked before a team gift is made, so nobody can tell who said what.
export function ready(o, p, lastCall = false) {
  if (p.present) return false;
  const c = cluesFor(o, p.name), tellers = new Set(c.map(x => x.from)).size;
  if (p.kind === 'partner') return c.length >= (lastCall ? 1 : ENOUGH);
  return tellers >= 2 && c.length >= (lastCall ? 2 : ENOUGH);
}
export async function wrapOne(o, p, nico, tries = 2) {
  if (p.busy) return false; p.busy = true;
  try { for (;;) try {
    const clues = cluesFor(o, p.name), g = await nico.sculpt(await nico.makeGift(p.name, clues, o.people.map(x => x.name), p.kind, p.before ?? []), p.kind);
    g.why = [...new Set((g.pieces ?? []).map(x => clues[x.clue - 1]?.quote).filter(Boolean))]; p.present = g; o.log.push({ at: Date.now(), what: 'wrapped', about: p.name }); return true;
  } catch (e) { console.error('wrap:', e.message); if (--tries > 0) continue; o.log.push({ at: Date.now(), what: 'dropped', about: p.name }); return false; } }
  finally { delete p.busy; }
}
export async function deliver(o, nico, { lastCall = false } = {}) {
  const todo = o.people.filter(p => !p.busy && ready(o, p, lastCall)), ok = await Promise.all(todo.map(p => wrapOne(o, p, nico))); return todo.filter((_, i) => ok[i]);
}
// Nothing goes out until the person in charge says yes.
const find = (o, name) => { const p = o.people.find(p => p.name === name); if (!p?.present) throw new Error('That gift is not ready yet'); return p; };
export function approve(o, name) { const p = find(o, name); if (!p.approved) { p.approved = Date.now(); o.log.push({ at: p.approved, what: 'approved', about: name }); } return p; }
export function again(o, name) {
  const p = find(o, name); if (p.approved) throw new Error('That gift has already gone out'); if ((p.before ?? []).length >= 2) throw new Error('Nico has made this three times and is lying down');
  p.before = [...(p.before ?? []), `${p.present.title} (${p.present.pieces.map(x => x.thing).join(', ')})`]; p.present = null; o.log.push({ at: Date.now(), what: 'again', about: name }); return p;
}
// Every morning he looks around by himself. After a full day he works with what he has.
export async function morning(o, nico, now = Date.now()) {
  o.log.push({ at: now, what: 'woke' }); const made = await deliver(o, nico, { lastCall: now - o.made > 20 * 3_600_000 });
  o.letter = { at: now, made: made.map(p => p.name), quiet: o.people.filter(p => p.door && !p.asks.some(a => a.reply)).map(p => p.name), waiting: o.people.filter(p => p.present && !p.approved).map(p => p.name) }; return o.letter;
}
// The person in charge hands out the doors, so an answer can only be replayed while its owner is still standing there.
export const fresh = (a, now = Date.now()) => !!a?.at && now - a.at < 10 * 60_000;
const SECRET = /^(heard|bribe)/;
// What the person in charge may see: progress, the gifts and the reasons, never who said what.
export const report = o => ({ company: o.company, founder: o.founder, pretend: !!o.pretend, letter: o.letter ?? null, talked: o.people.filter(p => p.asks.some(a => a.reply)).length, bribes: o.log.filter(l => l.what === 'bribe').length,
  people: o.people.map(p => ({ name: p.name, kind: p.kind, clues: cluesFor(o, p.name).length, making: !!p.busy, opened: p.opened, approved: !!p.approved, tries: (p.before ?? []).length, door: p.door, gift: p.approved ? p.gift : null,
    present: p.present && { title: p.present.title, note: p.present.note, why: p.present.why, pieces: p.present.pieces.map(({ thing, line, parts }) => ({ thing, line, parts })) } })), log: o.log.filter(l => !SECRET.test(l.what)).slice(-30) });
