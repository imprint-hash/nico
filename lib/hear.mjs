// Mum can talk instead of typing. Deepgram writes down what she said; the recording is not kept.
import { through } from './gateway.mjs';
export async function hear(sound, type) { const r = await through('deepgram', '/v1/listen?model=nova-3&smart_format=true', { method: 'POST', headers: { 'content-type': type }, body: sound, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`Deepgram answered ${r.status} ${(await r.text()).slice(0, 120)}`); return (await r.json()).results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() ?? ''; }
