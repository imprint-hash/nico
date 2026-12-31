// Every finished gift gets a paper copy in Box. If Box is away, the gift is still delivered.
import { through } from './gateway.mjs';
let folder;
async function shelf() {
  if (folder) return folder;
  const r = await through('box', '/2.0/folders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: "Nico's gift shelf", parent: { id: '0' } }) });
  const j = await r.json(); folder = r.ok ? j.id : [j.context_info?.conflicts].flat()[0]?.id;
  if (!folder) throw new Error(`Box answered ${r.status}`); return folder;
}
export async function file(o, p) {
  const g = p.present, text = [`${g.title}`, `For ${p.name}, from everyone at ${o.company}`, '', ...g.pieces.map(x => `- ${x.thing}: ${x.line}`), '', g.note, ''].join('\n');
  const form = new FormData();
  form.append('attributes', JSON.stringify({ name: `${p.name.replace(/[^\p{L}\p{N} ]/gu, '')} ${p.gift.slice(0, 6)}.txt`, parent: { id: await shelf() } }));
  form.append('file', new Blob([text], { type: 'text/plain' }), 'gift.txt');
  const r = await through('box', '/upload/files/content', { method: 'POST', body: form });
  if (!r.ok) throw new Error(`Box answered ${r.status}`);
  return (await r.json()).entries?.[0]?.id;
}
