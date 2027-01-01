// A made-up office that talks to the real server, to see the whole job happen.
const at = process.argv[2] ?? 'http://127.0.0.1:8080', t = Date.now();
const go = async (m, p, b) => { const r = await fetch(at + p, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) }); const j = await r.json(); if (!r.ok) throw new Error(`${p.slice(0, 14)} ${r.status} ${j.error}`); return j; };
const LINES = {
  Tolu: { Maya: 'Tolu steals every charger in the building and says he found it. He is always cold, he wears a blanket in meetings.', Ben: 'Sings the wrong words to every song, very loudly. Makes tea for everyone when we work late.' },
  Maya: { Tolu: 'Maya names all the plants. The big one is called Gerald and she says goodnight to him.', Ben: 'She eats lunch at 10am and then watches everybody else eat. She draws cats on every whiteboard.' },
  Ben: { Maya: 'Ben has worn the same green hoodie since March. He says "quick question" and stays for an hour.', Tolu: 'Ben fixes the coffee machine with a spoon every morning and tells it well done.' },
  'Harbour Coffee': { Maya: 'When our office flooded they gave us their back room for three weeks and never sent a bill.', Ben: 'They put our cards on every cup. Their dog slept on our router.', Tolu: 'They stayed open late the night we launched.' }
};
const o = await go('POST', '/api/offices', { company: 'Paper Boat', founder: 'Sam', team: ['Maya', 'Ben', 'Tolu'], partners: [{ name: 'Harbour Coffee', did: ['Half our first customers came from their cups'] }] });
for (let i = 0; i < 3; i++) for (const p of o.people.filter(p => p.door)) {
  const { ask } = await go('POST', `/api/door/${p.door}`); if (!ask) continue;
  const words = LINES[ask.about][p.name]; const a = await go('POST', `/api/door/${p.door}/tell`, { words });
  console.log(`\n[${ask.costume}] to ${p.name}: ${ask.message}\n  ${p.name}: ${words}\n  Nico: ${a.answer} (${a.kept} kept)`);
}
await go('POST', `/api/offices/${o.key}/last-call`);
let r; for (let i = 0; i < 40; i++) { r = await go('GET', `/api/offices/${o.key}`); if (r.people.every(p => p.present) || i > 5 && !r.people.some(p => p.making)) break; await new Promise(d => setTimeout(d, 2000)); }
for (const p of r.people) {
  console.log(`\n=== ${p.name}: ${p.clues} clues, ${p.present ? 'made' : 'NOTHING'}`); if (!p.present) continue; if (p.gift) throw new Error('a gift went out without a yes');
  const yes = await go('POST', `/api/offices/${o.key}/approve`, { name: p.name }), g = await go('GET', `/api/gift/${yes.people.find(x => x.name === p.name).gift}`);
  console.log(g.title); g.pieces.forEach(x => console.log(` - ${x.thing} :: ${x.line} (${x.parts.length} shapes)`)); console.log(' "' + g.note + '"\n because: ' + p.present.why.join(' | '));
}
console.log(`\n${Math.round((Date.now() - t) / 1000)}s`);
