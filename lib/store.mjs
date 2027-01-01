import { mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'node:fs'; import { join } from 'node:path';
export const dir = process.env.NICO_DATA ?? join(process.env.HOME, 'nico-data'); mkdirSync(dir, { recursive: true, mode: 0o700 });
const all = new Map();
for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) { try { const o = JSON.parse(readFileSync(join(dir, f), 'utf8')); o.people.forEach(p => delete p.busy); all.set(o.id, o); } catch { console.error('skipped a damaged file', f); } }
export const save = o => { all.set(o.id, o); const f = join(dir, `${o.id}.json`); writeFileSync(f + '.new', JSON.stringify(o), { mode: 0o600 }); renameSync(f + '.new', f); };
export const byKey = k => [...all.values()].find(o => o.key === k);
export const byDoor = k => { for (const o of all.values()) { const p = o.people.find(p => p.door && p.door === k); if (p) return { o, p }; } };
export const byGift = k => { for (const o of all.values()) { const p = o.people.find(p => p.gift === k && p.present && p.approved); if (p) return { o, p }; } };
export const today = (pretend = false) => [...all.values()].filter(o => !!o.pretend === pretend && Date.now() - o.made < 86_400_000).length;
export const everyone = () => [...all.values()];
