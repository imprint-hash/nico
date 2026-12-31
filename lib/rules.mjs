// Plain code decides. The model only talks.
const norm = s => String(s).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

// A clue only counts if the words were really said by the person who was asked.
export function keepRealClues(found, reply, { from, about }) {
  const said = ` ${norm(reply)} `;
  return (found ?? []).filter(c => {
    const q = norm(c.quote);
    return q.split(' ').length >= 2 && said.includes(` ${q} `) && c.kind === true;
  }).map(c => ({ quote: c.quote, from, about }));
}

// Every piece of a gift must come from a clue about that person, and must not name who told.
export function checkGift(gift, clues, names) {
  const wrong = [];
  if (!Array.isArray(gift?.pieces) || !gift.pieces.length) return ['the gift has no pieces'];
  for (const p of gift.pieces) {
    const c = clues[p.clue - 1];
    if (!c) { wrong.push(`"${p.thing}" is not based on anything anybody said`); continue; }
    if (c.about !== gift.to) wrong.push(`"${p.thing}" uses a story about somebody else`);
  }
  const text = JSON.stringify([gift.title, gift.note, gift.pieces.map(p => [p.thing, p.line])]);
  for (const n of names) if (n !== gift.to && new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)) wrong.push(`it gives away ${n}`);
  return wrong;
}
// Nico may ask about a person but never claim anything: from their name onwards, it must all be one question.
export function onlyAsks(message, about) {
  const at = message.toLowerCase().indexOf(about.toLowerCase()); if (at < 0) return false;
  const start = Math.max(...['.', '!', '?', '\n'].map(c => message.lastIndexOf(c, at))) + 1, rest = message.slice(start).trim();
  return /^[^.!?]+\?$/.test(rest);
}
