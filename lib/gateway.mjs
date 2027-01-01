// Nico never holds a password. Every outside service is reached through a Sprites connector:
// he asks the gateway which ones this Sprite may use, then calls them by name.
const LIST = ['https://api.sprites.dev/v1/gateway/list', 'http://sprite.internal/v1/gateway/list'];
let known, at = 0;
export async function connectors() {
  if (known && Date.now() - at < 300_000) return known;
  for (const url of LIST) {
    try {
      const r = await fetch(url, { headers: { connection: 'close' }, signal: AbortSignal.timeout(8000) });
      if (r.ok) { known = (await r.json()).connections ?? []; at = Date.now(); return known; }
    } catch { /* try the next address */ }
  }
  return known ?? [];
}
export async function through(provider, path, init = {}, name) {
  const c = (await connectors()).find(c => c.provider === provider && (!name || c.display_name === name));
  if (!c) throw Object.assign(new Error(`${name ?? provider} is not connected`), { missing: true });
  // The Sprite falls asleep between visits and its old connections die with it, so every call opens a fresh one.
  return fetch(c.gateway_base_url + path, { signal: AbortSignal.timeout(45000), ...init, headers: { ...init.headers, connection: 'close' } });
}
