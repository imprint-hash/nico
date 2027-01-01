// Each morning Nico decides the one thing worth going over, from what really happened.
import { say } from '../shared/sim.mjs'; const DAY = 86_400_000, WAIT = [1, 3, 7, 21];
// Done without hints? Wait longer before asking again. Stuck? Tomorrow.
const due = l => { let n = 0; for (const t of [...l.tries].reverse()) { if (!t.alone) break; n++; } return (l.tries.at(-1)?.at ?? l.at) + (n ? WAIT[Math.min(n, WAIT.length) - 1] : 0.5) * DAY; };
export function nextUp(h, now = Date.now()) { const l = h.lessons.filter(l => l.tries.length && due(l) <= now).sort((a, b) => b.tries.at(-1).wrong.length - a.tries.at(-1).wrong.length || due(a) - due(b))[0]; return l ? { id: l.id, title: l.title, called: l.called } : null; }
export function morning(h, now = Date.now()) { const n = nextUp(h, now); if (!n) return null; const l = h.lessons.find(l => l.id === n.id), w = l.tries.at(-1).wrong[0]; return { lesson: n.id, text: `Good morning, ${h.who}. ${w ? `Last time, ${say(l.device, w.wanted, l)} gave us some trouble. Shall we go over it once more?` : `Shall we go over this one again? ${l.title}.`}` }; }
// The first thing he says when she touches something in the house.
const THING = { tv: 'television', phone: 'phone', microwave: 'microwave', washer: 'washing machine' };
export function greet(h, device) { const before = h.lessons.filter(l => l.device === device && l.tries.length).at(-1), t = THING[device]; return before ? `Back to the ${t}. Is it the same as last time, or something new?` : h.lessons.length ? `Right, the ${t}. What is it doing?` : `Hello, ${h.who}. I am Nico. What is the ${t} doing?`; }
