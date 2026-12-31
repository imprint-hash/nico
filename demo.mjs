import { disguise, listen, makeGift } from './lib/nico.mjs';
const names = ['Tolu', 'Maya', 'Ben', 'Harbour Coffee'];
const said = [
  ['Maya', 'Tolu', 'team', "Haha who is this. Tolu steals every charger in the building and then says he found it. Also he is always cold, he wears a blanket in meetings."],
  ['Ben', 'Tolu', 'team', "Tolu sings the wrong words to every song, very loudly. And he makes tea for everyone when we work late."],
  ['Maya', 'Harbour Coffee', 'partner', "When our office flooded in March they gave us their back room for three weeks and never sent a bill. We launched from that room."],
  ['Ben', 'Harbour Coffee', 'partner', "They put our little cards on every cup. Half our first customers came from those cups. And their dog slept on our router."]
];
const t = Date.now();
const out = await Promise.all(said.map(async ([from, about, kind, reply]) => { const hello = await disguise(from, about, kind); return { from, about, kind, reply, hello, ...(await listen(reply, { from, about, disguise: hello.disguise })) }; }));
const gifts = await Promise.all([['Tolu', 'team'], ['Harbour Coffee', 'partner']].map(([to, kind]) => makeGift(to, out.filter(o => o.about === to).flatMap(o => o.clues), names, kind)));
for (const o of out) console.log(`\n[${o.from} about ${o.about}] (${o.hello.disguise})\nNICO: ${o.hello.message}\n${o.from}: ${o.reply}\nNICO: ${o.answer}\nclues: ${o.clues.map(c => c.quote).join(' | ')}`);
console.log(JSON.stringify(gifts, null, 1), `\n${((Date.now() - t) / 1000).toFixed(0)}s`);
