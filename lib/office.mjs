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
  const about = whoNext(o, person); if (!about) return null;
  const costume = nextCostume(o.people.flatMap(p => p.asks.map(a => a.costume)));
  const a = { about: about.name, costume, message: null, reply: null, answer: null }; person.asks.push(a);
  try { a.message = await nico.hello(person.name, about.name, about.kind, costume); if (!a.message) throw new Error('Nico forgot his line'); }
  catch (e) { person.asks.splice(person.asks.indexOf(a), 1); throw e; }
  return a;
}
export async function tell(o, person, words, nico) {
  const a = waiting(person); if (!a) throw new Error('Nico is not asking you anything right now');
  const reply = clean(words, 600); if (!reply) throw new Error('Nico heard nothing');
  a.reply = reply;
  try {
    const { clues, answer } = await nico.listen(reply, { from: person.name, about: a.about, disguise: a.costume });
    a.answer = clean(answer, 240); a.kept = clues.length;
    for (const c of clues) if (!o.clues.some(k => k.about === c.about && k.quote === c.quote)) o.clues.push(c);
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
export async function deliver(o, nico, { lastCall = false } = {}) {
  const names = o.people.map(p => p.name), made = [];
  for (const p of o.people.filter(p => ready(o, p, lastCall) && !p.busy)) {
    p.busy = true;
    try { p.present = await nico.makeGift(p.name, cluesFor(o, p.name), names, p.kind); made.push(p); o.log.push({ at: Date.now(), what: 'wrapped', about: p.name }); }
    catch (e) { o.log.push({ at: Date.now(), what: 'could not wrap', about: p.name }); }
    finally { delete p.busy; }
  }
  return made;
}
// What the founder may see: progress, never who said what.
export const report = o => ({ company: o.company, founder: o.founder, talked: o.people.filter(p => p.asks.some(a => a.reply)).length, costumes: o.people.flatMap(p => p.asks).length,
  people: o.people.map(p => ({ name: p.name, kind: p.kind, clues: cluesFor(o, p.name).length, wrapped: !!p.present, opened: p.opened, door: p.door, gift: p.present ? p.gift : null })), log: o.log.slice(-40) });
