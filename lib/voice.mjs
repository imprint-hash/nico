// Nico's voice. Only words Nico wrote are ever spoken, each one is made once and then kept.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { createHash } from 'node:crypto';
import { through } from './gateway.mjs';
const dir = join(process.env.NICO_DATA ?? join(process.env.HOME, 'nico-data'), 'voice'); mkdirSync(dir, { recursive: true, mode: 0o700 });
const making = new Map();
export function speak(text) {
  const f = join(dir, createHash('sha256').update('draco' + text).digest('hex') + '.mp3');
  if (existsSync(f)) return Promise.resolve(readFileSync(f));
  if (!making.has(f)) making.set(f, (async () => {
    const r = await through('deepgram', '/v1/speak?model=aura-2-draco-en', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Deepgram answered ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()); writeFileSync(f, b, { mode: 0o600 }); return b;
  })().finally(() => making.delete(f)));
  return making.get(f);
}
