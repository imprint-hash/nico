// Nico decides what the family hears, and when. Good news and real trouble go at once. Everything else waits for one evening note.
import { ask } from './llm.mjs'; const DAY = 86_400_000;
const DECIDE = `You are Nico, a teacher who looks in on an older person for their family. Something has just happened. Decide whether the family should hear it now, or in tonight's short note.
Now: a real milestone, or she is properly stuck and a phone call from the family would help. Evening: ordinary practice, or something they already heard about. Families stop reading if you write too often.
Answer as JSON: {"when":"now"|"evening","why":"under 12 words, plain, to the family"}. Use only the facts given.`;
export const plainly = f => f.asked_for_call ? { when: 'now', why: `${f.person} asked for a call` } : f.first_time_alone ? { when: 'now', why: 'First time without any help' } : !f.finished && f.wrong_presses >= 3 ? { when: 'now', why: 'Stuck, and a call might help' } : { when: 'evening', why: 'Ordinary practice, it can wait for tonight' };
export async function decide(f, sentToday) {
  const rule = plainly(f); if (f.asked_for_call) return rule; if (sentToday >= 2) return { when: 'evening', why: 'You have heard from me enough today' }; if (!f.first_time_alone && f.finished) return rule;
  try { const r = await ask(DECIDE, JSON.stringify({ ...f, notes_already_sent_today: sentToday }), { temperature: 0.2, ms: 6000 }), why = String(r.why ?? '').replace(/[<>\n—–]/g, ' ').trim().slice(0, 90); if (['now', 'evening'].includes(r.when) && why && !/learn|success|independent/i.test(why)) return { when: r.when, why }; } catch (e) { console.error('deciding:', e.message); } return rule;
}
export const sentToday = (h, now = Date.now()) => (h.mailed ?? []).filter(t => now - t < DAY).length;
// The evening note is put together from what happened, so it cannot make anything up.
export function evening(h, now = Date.now()) {
  const n = h.notes.filter(n => !n.sent && now - n.at < DAY); if (!n.length) return null; const by = new Map(); for (const x of n) { const g = by.get(x.lesson) ?? { title: x.title ?? x.called, alone: 0, done: 0, tries: 0 }; g.tries++; g.done += x.finished; g.alone += x.alone; by.set(x.lesson, g); }
  const lines = [...by.values()].map(g => `• ${g.title}: ${g.alone ? 'without any help' : g.done ? 'done, with a little help from me' : 'not there yet'}${g.tries > 1 ? `, after ${g.tries} goes` : ''}.`), stuck = [...by.values()].find(g => !g.done);
  return { head: `${h.who}'s day with Nico`, text: `${lines.join('\n')}\n\n${stuck ? 'We will go over that one again tomorrow.' : 'All going well.'}`, notes: n };
}
