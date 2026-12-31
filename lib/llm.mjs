// Two voices: Gemini is the funny one (through OpenServ), Groq steps in when it is busy.
// On the Sprite both are connectors, so no key is stored here.
// On a laptop, set LLM_BASE + LLM_KEY + LLM_MODEL for any OpenAI-style service.
import { through } from './gateway.mjs';
const env = process.env, local = Boolean(env.LLM_BASE);
const chat = (name, model) => async (system, user, temperature) => {
  const init = { method: 'POST', headers: { 'content-type': 'application/json', ...(local && { authorization: `Bearer ${env.LLM_KEY}` }) }, signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ model, temperature, max_tokens: 3000, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) };
  const r = local ? await fetch(`${env.LLM_BASE}/chat/completions`, init) : await through('custom_api', '/chat/completions', init, name);
  if (!r.ok) throw new Error(`${name} answered ${r.status}`);
  return (await r.json()).choices?.[0]?.message?.content ?? '';
};
const VOICES = local ? [chat('laptop', env.LLM_MODEL)] : [chat('serv', 'gemini-3.1-flash-lite'), chat('groq', 'openai/gpt-oss-120b')];
export const parse = t => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
export async function ask(system, user, { temperature = 0.9 } = {}, voices = VOICES) {
  let last;
  for (let round = 0; round < 2; round++) for (const v of voices) {
    try { return parse(await v(system, user, temperature)); } catch (e) { last = e; if (!e.missing) console.error(e.message); }
  }
  throw last;
}
