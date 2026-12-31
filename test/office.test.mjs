import test from 'node:test'; import assert from 'node:assert/strict';
import { openOffice, whoNext, knock, tell, ready, deliver, report, cluesFor } from '../lib/office.mjs';
import { WARDROBE, nextCostume } from '../lib/wardrobe.mjs';
const team = ['Maya', 'Ben', 'Tolu', 'Ada'];
const nico = { hello: async () => 'hi', listen: async (r, w) => ({ clues: [{ quote: r, from: w.from, about: w.about }], answer: 'ta' }), makeGift: async to => ({ to, title: 'x', pieces: [], note: '' }) };
const make = (partners = []) => openOffice({ company: 'C', founder: 'F', team, partners });
test('needs at least three people', () => assert.throws(() => openOffice({ team: ['A', 'B'] })));
test('refuses the same person twice', () => assert.throws(() => openOffice({ team: ['A', 'a', 'B'] })));
test('partners are never asked, only asked about', () => { const o = make([{ name: 'Cafe' }]); assert.equal(o.people[4].door, null); assert.equal(whoNext(o, o.people[0]).name, 'Cafe'); });
test('never asks you about yourself, and stops after three', async () => {
  const o = make(), p = o.people[0];
  for (let i = 0; i < 3; i++) { const a = await knock(o, p, nico); assert.notEqual(a.about, p.name); await tell(o, p, `story number ${i}`, nico); }
  assert.equal(await knock(o, p, nico), null); assert.equal(new Set(p.asks.map(a => a.about)).size, 3);
});
test('opening the door twice does not ask twice', async () => { const o = make(), p = o.people[0]; assert.equal(await knock(o, p, nico), await knock(o, p, nico)); });
test('one person talking is not enough for a team gift', () => {
  const o = make(); for (const q of ['a b', 'c d', 'e f']) o.clues.push({ quote: q, from: 'Ben', about: 'Tolu' });
  assert.equal(ready(o, o.people[2]), false); o.clues.push({ quote: 'g h', from: 'Ada', about: 'Tolu' }); assert.equal(ready(o, o.people[2]), true);
});
test('a failed answer can be tried again', async () => {
  const o = make(), p = o.people[0]; await knock(o, p, nico);
  await assert.rejects(tell(o, p, 'hello there', { ...nico, listen: async () => { throw new Error('busy'); } }));
  assert.equal((await tell(o, p, 'hello there', nico)).reply, 'hello there');
});
test('makes each gift once', async () => { const o = make([{ name: 'Cafe', did: ['a b', 'c d', 'e f'] }]); assert.equal((await deliver(o, nico)).length, 1); assert.equal((await deliver(o, nico)).length, 0); });
test('the founder never sees who said what', async () => {
  const o = make(); const p = o.people[0]; await knock(o, p, nico); await tell(o, p, 'very secret words', nico);
  const seen = JSON.stringify(report(o)); assert.ok(!seen.includes('very secret words')); assert.equal(cluesFor(o, p.asks[0].about).length, 1);
});
test('costumes do not repeat until they run out', () => { const w = []; for (const _ of WARDROBE) w.push(nextCostume(w)); assert.equal(new Set(w).size, WARDROBE.length); });
