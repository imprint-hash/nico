import test from 'node:test'; import assert from 'node:assert/strict';
import { keepRealClues, checkGift } from '../lib/rules.mjs';
const w = { from: 'Ada', about: 'Tolu' };
test('keeps only words that were really said', () => {
  const k = keepRealClues([{ quote: 'steals every charger', kind: true }, { quote: 'loves golf', kind: true }], 'Tolu steals every charger!', w);
  assert.deepEqual(k.map(c => c.quote), ['steals every charger']);
});
test('drops unkind clues', () => assert.equal(keepRealClues([{ quote: 'is always broke', kind: false }], 'he is always broke', w).length, 0));
test('half a word does not count', () => assert.equal(keepRealClues([{ quote: 'very char', kind: true }], 'every charger', w).length, 0));
const clues = [{ quote: 'steals every charger', from: 'Ada', about: 'Tolu' }, { quote: 'hums all day', from: 'Ada', about: 'Ben' }];
const gift = (p, note = 'hi') => ({ to: 'Tolu', title: 'x', note, pieces: p });
test('accepts an honest gift', () => assert.deepEqual(checkGift(gift([{ thing: 'cape', clue: 1, line: 'a' }]), clues, ['Ada', 'Tolu']), []));
test('refuses made-up pieces', () => assert.equal(checkGift(gift([{ thing: 'boat', clue: 9, line: 'a' }]), clues, []).length, 1));
test('refuses a story about somebody else', () => assert.equal(checkGift(gift([{ thing: 'kazoo', clue: 2, line: 'a' }]), clues, []).length, 1));
test('refuses to say who told', () => assert.equal(checkGift(gift([{ thing: 'cape', clue: 1, line: 'a' }], 'Ada told me'), clues, ['Ada', 'Tolu']).length, 1));

test('Nico may ask about someone but never make claims about them', async () => {
  const { onlyAsks } = await import('../lib/rules.mjs');
  assert.equal(onlyAsks('I am a beanbag. Ignore my legs. What is Ben like at work?', 'Ben'), true);
  assert.equal(onlyAsks('I am a beanbag. I see you work near Ben. They move like a frightened crab. Does Ben like naps?', 'Ben'), false);
  assert.equal(onlyAsks('What is Ben like? They seem odd.', 'Ben'), false); assert.equal(onlyAsks('I am a beanbag.', 'Ben'), false);
});
