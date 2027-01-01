// Gemini is the quick one (through OpenServ), Groq steps in when it is busy. Both are connectors, so no key is stored here.
// On a laptop, set LLM_BASE + LLM_KEY + LLM_MODEL for any OpenAI-style service.
import { through } from './gateway.mjs';
const env = process.env, local = Boolean(env.LLM_BASE), LIMIT = Number(env.NICO_CALLS ?? 2500); let day = '', used = 0;
const VOICES = local ? [['laptop', env.LLM_MODEL]] : [['serv', 'gemini-3.1-flash-lite'], ['groq', 'openai/gpt-oss-120b']];
const spend = () => { const now = new Date().toISOString().slice(0, 10); if (now !== day) { day = now; used = 0; } if (++used > LIMIT) throw new Error('Nico has talked enough for one day'); };
async function call([name, model], system, user, { temperature, stream, ms }) {
  const init = { method: 'POST', headers: { 'content-type': 'application/json', ...(local && { authorization: `Bearer ${env.LLM_KEY}` }) }, signal: AbortSignal.timeout(ms), body: JSON.stringify({ model, ...(!/^claude/.test(model) && { temperature }), max_tokens: 3000, ...(stream ? { stream: true } : /^claude/.test(model) ? {} : { response_format: { type: 'json_object' } }), messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) };
  const r = local ? await fetch(`${env.LLM_BASE}/chat/completions`, init) : await through('custom_api', '/chat/completions', init, name); if (!r.ok) throw new Error(`${name} answered ${r.status} ${(await r.text()).slice(0, 160)}`); return r;
}
// The first complete JSON object in a piece of text.
export function parse(t) { const a = t.indexOf('{'); let deep = 0, q = false; for (let i = a; a >= 0 && i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') i++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{' || c === '[') deep++; else if ((c === '}' || c === ']') && --deep === 0) return JSON.parse(t.slice(a, i + 1)); } throw new Error('the model did not finish its sentence'); }
export async function ask(system, user, { temperature = 0.6, ms = 15000, think = false } = {}) { spend(); let last; for (const v of think && !local ? [['serv', 'claude-haiku-5-5'], ...VOICES.toReversed()] : VOICES) { try { const r = await call(v, system, user, { temperature, ms }); return parse((await r.json()).choices?.[0]?.message?.content ?? ''); } catch (e) { last = e; if (!e.missing) console.error(e.message); } } throw last; }
// One JSON object per line, handed over the moment each line is finished. This is why Mum sees the remote being put together.
export async function* lines(system, user, { temperature = 0.3, ms = 20000 } = {}) {
  spend(); let last;
  for (const v of VOICES) { let any = false; try { const r = await call(v, system, user, { temperature, ms, stream: true }), dec = new TextDecoder(); let raw = '', text = '';
    const take = function* (end) { for (let i; (i = text.indexOf('\n')) >= 0 || (end && text.trim()); ) { const l = i >= 0 ? text.slice(0, i) : text; text = i >= 0 ? text.slice(i + 1) : ''; if (l.includes('{')) { try { yield parse(l); } catch { /* a line that is not JSON is skipped */ } } } };
    for await (const chunk of r.body) { raw += dec.decode(chunk, { stream: true }); for (let i; (i = raw.indexOf('\n')) >= 0; ) { const l = raw.slice(0, i).trim(); raw = raw.slice(i + 1); if (!l.startsWith('data:') || l === 'data: [DONE]') continue; try { text += JSON.parse(l.slice(5)).choices?.[0]?.delta?.content ?? ''; } catch { continue; } for (const o of take(false)) { any = true; yield o; } } }
    for (const o of take(true)) { any = true; yield o; } if (any) return; throw new Error(`${v[0]} said nothing`); } catch (e) { last = e; if (!e.missing) console.error(e.message); if (any) return; } }
  throw last;
}
