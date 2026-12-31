import test from 'node:test'; import assert from 'node:assert/strict'; import { ask } from '../lib/llm.mjs';
const down = async () => { throw new Error('busy'); };
test('the second voice steps in when the first is busy', async () => assert.deepEqual(await ask('', '', {}, [down, async () => 'sure: {"a":1}']), { a: 1 }));
test('broken answers are tried again', async () => { let n = 0; assert.deepEqual(await ask('', '', {}, [async () => n++ ? '{"a":2}' : 'oops']), { a: 2 }); });
test('gives up honestly', async () => assert.rejects(ask('', '', {}, [down])));
