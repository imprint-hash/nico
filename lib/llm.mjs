// One small door to the model. Locally it uses a key from the environment;
// on the Sprite it goes through a connector, so no key lives there.
const base = process.env.LLM_BASE, model = process.env.LLM_MODEL, key = process.env.LLM_KEY;
export async function ask(system, user, { json = true, temperature = 0.9, tries = 2 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(`${base}/chat/completions`, {
        method: 'POST', signal: AbortSignal.timeout(45000),
        headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify({ model, temperature, max_tokens: 4000, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], ...(json ? { response_format: { type: 'json_object' } } : {}) })
      });
      if (!r.ok) throw new Error(`model answered ${r.status}`);
      const t = (await r.json()).choices[0].message.content ?? '';
      return json ? JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)) : t.trim();
    } catch (e) { last = e; }
  }
  throw last;
}
