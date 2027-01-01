import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { openOffice, tell, report, fresh, wrapOne } from '../lib/office.mjs';
const team = ['Maya', 'Ben', 'Tolu'], quiet = { listen: async (r, { from, about }) => ({ clues: [{ quote: r, from, about }], answer: 'ooh', trick: /laptop/.test(r) }) };
test('the boss cannot see who spoke, when, or about whom', async () => {
  const o = openOffice({ company: 'X', team }), p = o.people[0]; p.asks.push({ about: 'Ben', costume: 'a cake', message: 'hi', reply: null }); await tell(o, p, 'hums all day', quiet); p.asks.push({ about: 'Tolu', costume: 'a tree', message: 'hi', reply: null }); await tell(o, p, 'a laptop for me please', quiet);
  const r = report(o); assert.equal(r.bribes, 1); assert.deepEqual(r.log, []); assert.ok(!JSON.stringify(r).includes('hums all day')); assert.ok(fresh(p.asks[0])); assert.ok(!fresh(p.asks[0], Date.now() + 11 * 60_000));
});
test('a gift that fails once is tried again by itself', async () => {
  const o = openOffice({ company: 'X', team }), p = o.people[0]; let n = 0; o.clues.push({ quote: 'q', from: 'Ben', about: 'Maya' }); const nico = { makeGift: async () => { if (!n++) throw new Error('dropped it'); return { title: 't', note: 'n', pieces: [{ clue: 1, parts: [] }] }; }, sculpt: async g => g };
  assert.equal(await wrapOne(o, p, nico), true); assert.equal(p.busy, undefined); assert.equal(await wrapOne(o, o.people[1], { makeGift: async () => { throw new Error('no'); } }), false); assert.equal(o.people[1].busy, undefined);
});
test('one visitor cannot book out the whole day', async t => {
  const port = 8300 + Math.floor(Math.random() * 300), s = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: port, NICO_DATA: mkdtempSync(join(tmpdir(), 'nico-')), NICO_EACH: '3', LLM_BASE: 'http://127.0.0.1:9', LLM_KEY: 'x', LLM_MODEL: 'x' }, stdio: 'ignore' }); t.after(() => s.kill());
  const go = ip => fetch(`http://127.0.0.1:${port}/api/offices`, { method: 'POST', headers: { 'sprite-client-ip': ip }, body: JSON.stringify({ company: 'X', team }) }).then(r => r.status).catch(() => 0);
  let first = 0; for (let i = 0; i < 250 && !first; i++) { first = await go('1.1.1.1'); if (!first) await new Promise(r => setTimeout(r, 100)); } assert.deepEqual([first, await go('1.1.1.1'), await go('1.1.1.1'), await go('1.1.1.1'), await go('2.2.2.2')], [200, 200, 200, 429, 200]);
});
