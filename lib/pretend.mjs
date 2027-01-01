// A made-up office so anybody can try Nico in one click. Two friends have already talked.
import { readFileSync } from 'node:fs'; import { openOffice } from './office.mjs';
const hamper = () => { try { return JSON.parse(readFileSync(new URL('./hamper.json', import.meta.url), 'utf8')); } catch { return null; } };
export const HARBOUR = { name: 'Harbour Coffee', did: ['gave us their back room for three weeks when our office flooded', 'stuck our business cards on every single coffee cup', 'their dog slept on our router', 'stayed open late the night we launched'] };
export function pretendOffice() {
  const o = openOffice({ company: 'Paper Boat', founder: 'You', team: ['Maya', 'Ben', 'Tolu'], partners: [HARBOUR] }); o.pretend = true;
  const say = (from, about, ...q) => q.forEach(quote => o.clues.push({ quote, from, about }));
  say('Ben', 'Tolu', 'sings the wrong words to every song, very loudly', 'makes tea for everyone when we work late'); say('Tolu', 'Ben', 'fixes the coffee machine with a spoon every morning and tells it well done');
  o.people[0].startWith = 'Tolu'; const h = hamper(), p = o.people.find(p => p.kind === 'partner'); if (h) { p.present = h; o.log.push({ at: Date.now(), what: 'wrapped', about: p.name }); } return o;
}
