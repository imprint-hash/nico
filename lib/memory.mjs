// Pinecone helps Nico notice when two different people say the same thing in different words.
// Only the words and who they are about are stored there. Who said it never leaves this Sprite.
import { createHash } from 'node:crypto'; import { through } from './gateway.mjs';
const INDEX = process.env.NICO_INDEX ?? 'nico', H = { 'x-pinecone-api-version': '2025-04' }; export const SAME = Number(process.env.NICO_SAME ?? 0.45); let ready;
const once = (path, init) => through('pinecone', path, { ...init, headers: { ...H, ...init.headers }, signal: AbortSignal.timeout(6000) });
const call = async (path, init = {}) => { let r; for (let i = 0; ; i++) { try { r = await once(path, init); if (i > 2 || ![412, 429, 502, 503, 504].includes(r.status)) break; } catch (e) { if (i > 2 || e.missing) throw e; } await new Promise(d => setTimeout(d, 600 * (i + 1))); }
  if (!r.ok) throw new Error(`Pinecone answered ${r.status} ${(await r.text()).slice(0, 120)}`); return r.status === 201 && /upsert/.test(path) ? null : r.json().catch(() => null); };
const index = () => ready ??= (async () => {
  const l = await call('/indexes'); if (!l.indexes?.some(i => i.name === INDEX)) await call('/indexes/create-for-model', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: INDEX, cloud: 'aws', region: 'us-east-1', embed: { model: 'llama-text-embed-v2', field_map: { text: 'text' } } }) });
})().catch(e => { ready = undefined; throw e; });
export const clueId = c => createHash('sha256').update(c.about + '|' + c.quote).digest('hex').slice(0, 24);
export async function remember(office, clues) {
  if (!clues.length) return; await index();
  await call(`/indexes/${INDEX}/records/namespaces/${office}/upsert`, { method: 'POST', headers: { 'content-type': 'application/x-ndjson' }, body: clues.map(c => JSON.stringify({ _id: clueId(c), text: `${c.about}: ${c.quote}`, about: c.about })).join('\n') });
}
export async function alike(office, clue) { // ids of things already said about the same person that mean nearly the same
  await index(); const r = await call(`/indexes/${INDEX}/records/namespaces/${office}/search`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: { inputs: { text: `${clue.about}: ${clue.quote}` }, top_k: 4, filter: { about: clue.about } }, fields: ['about'] }) });
  return (r?.result?.hits ?? []).filter(h => h._id !== clueId(clue)).map(h => ({ id: h._id, score: h._score }));
}
