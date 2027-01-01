// One small file per home. Only this Sprite can read them.
import { mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'node:fs'; import { join } from 'node:path';
export const dir = process.env.NICO_DATA ?? join(process.env.HOME, 'nico-data', 'homes'); mkdirSync(dir, { recursive: true, mode: 0o700 }); const all = new Map();
for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) { try { const h = JSON.parse(readFileSync(join(dir, f), 'utf8')); if (h.key && h.family) all.set(h.id, h); } catch { console.error('skipped a damaged file', f); } }
export const save = h => { all.set(h.id, h); const f = join(dir, `${h.id}.json`); writeFileSync(f + '.new', JSON.stringify(h), { mode: 0o600 }); renameSync(f + '.new', f); };
export const byKey = k => [...all.values()].find(h => h.key === k), byFamily = k => [...all.values()].find(h => h.family === k), everyone = () => [...all.values()];
