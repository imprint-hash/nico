// Makes the sample hamper for the pretend office with the real Nico. Run on the Sprite: node make-hamper.mjs > lib/hamper.json
import { makeGift } from './lib/nico.mjs'; import { sculpt } from './lib/workshop.mjs'; import { HARBOUR } from './lib/pretend.mjs';
const clues = HARBOUR.did.map(quote => ({ quote, from: null, about: HARBOUR.name })), g = await sculpt(await makeGift(HARBOUR.name, clues, ['Maya', 'Ben', 'Tolu', HARBOUR.name], 'partner'), 'partner'); g.why = [...new Set(g.pieces.map(p => clues[p.clue - 1]?.quote).filter(Boolean))]; console.log(JSON.stringify(g));
