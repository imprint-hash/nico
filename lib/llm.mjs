// Two voices: Gemini is the funny one (through OpenServ), Groq steps in when it is busy.
// On the Sprite both are connectors, so no key is stored here.
// On a laptop, set LLM_BASE + LLM_KEY + LLM_MODEL for any OpenAI-style service.
import { through } from './gateway.mjs';
const env = process.env, local = Boolean(env.LLM_BASE);
export const chat = (name, model, ms = 40000) => async (system, user, temperature) => {
  const init = { method: 'POST', headers: { 'content-type': 'application/json', ...(local && { authorization: `Bearer ${env.LLM_KEY}` }) }, signal: AbortSignal.timeout(ms),
    body: JSON.stringify({ model, ...(/^gpt-6/.test(model) ? {} : { temperature }), [/^gpt-[56]/.test(model) ? "max_completion_tokens" : "max_tokens"]: 6000, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) };
  const r = local ? await fetch(`${env.LLM_BASE}/chat/completions`, init) : await through('custom_api', '/chat/completions', init, name);
  if (!r.ok) throw new Error(`${name} answered ${r.status} ${(await r.text()).slice(0, 160)}`);
  return (await r.json()).choices?.[0]?.message?.content ?? '';
};
const VOICES = local ? [chat('laptop', env.LLM_MODEL)] : [chat('serv', 'gemini-3.1-flash-lite'), chat('groq', 'openai/gpt-oss-120b')];
// Sculpting needs a slower, more careful hand.
export const SCULPTORS = local ? VOICES : [chat('serv', 'gpt-6-luna', 90000), chat('groq', 'openai/gpt-oss-120b')];
// A second pair of eyes, from a different family of model, checks Nico's facts.
export const CHECKERS = local ? VOICES : [chat('groq', 'openai/gpt-oss-120b'), chat('serv', 'gpt-5.4-mini')];
// Some models add a few words, or a second copy, after the JSON. Take the first complete object only.
export function parse(t) {
  const a = t.indexOf('{'); let deep = 0, quoted = false;
  for (let i = a; a >= 0 && i < t.length; i++) { const c = t[i]; if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; } else if (c === '"') quoted = true; else if (c === '{' || c === '[') deep++; else if ((c === '}' || c === ']') && --deep === 0) return JSON.parse(t.slice(a, i + 1)); }
  throw new Error('the model did not finish its sentence');
}
// A daily limit, so a busy stranger cannot spend everything.
const LIMIT = Number(env.NICO_CALLS ?? 2500); let day = '', used = 0;
export async function ask(system, user, { temperature = 0.9 } = {}, voices = VOICES) {
  const now = new Date().toISOString().slice(0, 10); if (now !== day) { day = now; used = 0; } if (++used > LIMIT) throw new Error('Nico has talked enough for one day');
  let last;
  for (let round = 0; round < 2; round++) for (const v of voices) {
    try { return parse(await v(system, user, temperature)); } catch (e) { last = e; if (!e.missing) console.error(e.message); }
  }
  throw last;
}
