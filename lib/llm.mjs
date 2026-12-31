// Two voices: Gemini is the funny one, Groq steps in when Gemini is busy.
// On the Sprite both are reached through connectors, so no key is stored here.
// On a laptop, set GEMINI_KEY and/or LLM_BASE + LLM_KEY + LLM_MODEL.
import { through } from './gateway.mjs';
const env = process.env, JSON_HEAD = { 'content-type': 'application/json' };
const local = Boolean(env.GEMINI_KEY || env.LLM_BASE);
const post = (body, headers = {}, ms = 25000) => ({ method: 'POST', headers: { ...JSON_HEAD, ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
async function gemini(system, user, temperature) {
  const path = `/v1beta/models/${env.GEMINI_MODEL ?? 'gemini-flash-lite-latest'}:generateContent`;
  const body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature, maxOutputTokens: 2000, responseMimeType: 'application/json' } };
  const r = local ? await fetch('https://generativelanguage.googleapis.com' + path, post(body, { 'x-goog-api-key': env.GEMINI_KEY })) : await through('gemini', path, post(body));
  if (!r.ok) throw new Error(`Gemini answered ${r.status}`);
  return (await r.json()).candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
}
async function groq(system, user, temperature) {
  const body = { model: env.LLM_MODEL ?? 'openai/gpt-oss-120b', temperature, max_tokens: 3000, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
  const r = local ? await fetch(`${env.LLM_BASE}/chat/completions`, post(body, { authorization: `Bearer ${env.LLM_KEY}` })) : await through('custom_api', '/openai/v1/chat/completions', post(body), 'groq');
  if (!r.ok) throw new Error(`Groq answered ${r.status}`);
  return (await r.json()).choices?.[0]?.message?.content ?? '';
}
export const parse = t => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
export async function ask(system, user, { temperature = 0.9 } = {}, voices = local ? [env.GEMINI_KEY && gemini, env.LLM_BASE && groq].filter(Boolean) : [gemini, groq]) {
  let last;
  for (let round = 0; round < 2; round++) for (const v of voices) {
    try { return parse(await v(system, user, temperature)); } catch (e) { last = e; if (!e.missing) console.error(e.message); }
  }
  throw last;
}
