const $ = id => document.getElementById(id), nico = $('nico');
for (const v of nico.querySelectorAll('.waiting')) v.addEventListener('canplay', () => { v.hidden = false; v.play().then(() => nico.classList.add('moving')).catch(() => {}); }, { once: true });
const el = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
const get = async (path, body) => { const r = await fetch(path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
const oops = m => { $('oops').hidden = !m; $('oops').textContent = m ?? ''; };
$('partner').oninput = () => { $('didwrap').hidden = !$('partner').value.trim(); };
$('form').onsubmit = async e => {
  e.preventDefault(); oops(); const partner = $('partner').value.trim();
  try { const o = await get('/api/offices', { founder: $('founder').value, company: $('company').value, team: $('team').value.split(/[,\n]/).map(s => s.trim()).filter(Boolean), partners: partner ? [{ name: partner, did: [$('did').value] }] : [] }); history.pushState(null, '', `/office/${o.key}`); show(); }
  catch (e) { oops(e.message); }
};
$('try').onclick = async () => { oops(); $('try').disabled = true; try { const o = await get('/api/try', {}); history.pushState(null, '', `/office/${o.key}`); scrollTo(0, 0); show(); } catch (e) { oops(e.message); } $('try').disabled = false; };
// One small studio takes a photo of each present, so the page stays light.
const photos = new Map(); let studioReady;
async function photo(p) {
  const key = p.present.title + p.name; if (photos.has(key)) return photos.get(key); const B = await import('/build.js'); await document.fonts.load('40px "Bagel Fat One"').catch(() => {});
  const S = studioReady ??= (() => { const c = document.createElement('canvas'), x = B.studio(c, null, true); x.r.setPixelRatio(1); x.r.setSize(720, 450, false); x.cam = new B.THREE.PerspectiveCamera(24, 1.6, 0.5, 60); x.cam.position.set(0, 2.5, 7.6); x.cam.lookAt(0, 1.05, 0); return x; })();
  const g = new B.THREE.Group(); if (p.kind === 'partner') p.present.pieces.forEach((x, i, a) => { const o = B.seat(B.assemble(x.parts), 1.05, 1.5); o.position.x = (i - (a.length - 1) / 2) * 1.15; g.add(o); }), g.scale.setScalar(1.25); else { const raw = new B.THREE.Group(); p.present.pieces.forEach(x => raw.add(B.assemble(x.parts))); g.add(B.seat(raw, 3, 2.2)); g.rotation.y = -0.35; }
  S.s.add(g); S.r.render(S.s, S.cam); const u = S.r.domElement.toDataURL('image/webp', 0.92); S.s.remove(g); photos.set(key, u); return u;
}
const names = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
function card(key, p) {
  const c = el('article'); c.className = 'present'; c.dataset.title = p.present.title; const img = el('img'), frame = el('div', 'Nico is taking its photo'); frame.className = 'photo'; img.alt = p.present.title; photo(p).then(u => { img.src = u; frame.replaceChildren(img); }).catch(e => { console.error(e); frame.remove(); }); const why = el('ul'); p.present.why.forEach(w => why.append(el('li', w)));
  const row = el('div'), yes = el('button', 'Yes, deliver it'), no = el('button', 'Try again'); row.className = 'row'; no.className = 'quiet'; const act = what => async () => { yes.disabled = no.disabled = true; oops(); try { await get(`/api/offices/${key}/${what}`, { name: p.name }); } catch (e) { $('status').textContent = e.message; } show(); }; yes.onclick = act('approve'); no.onclick = act('again'); row.append(yes); if (p.tries < 2) row.append(no);
  c.append(el('h2', p.present.title.includes(p.name) ? p.present.title : `For ${p.name}: ${p.present.title}`), frame, el('p', p.kind === 'partner' ? 'Because they' : 'Because people said'), why, row); return c;
}
let timer;
async function show() {
  clearTimeout(timer); const key = location.pathname.match(/^\/office\/(\w{32})$/)?.[1]; $('setup').hidden = !!key; $('office').hidden = !key; document.querySelector('.stage').classList.toggle('wide', !!key); if (!key) { try { const was = JSON.parse(localStorage.office ?? 'null'); if (/^\w{32}$/.test(was?.key)) { $('back').hidden = false; $('back').href = `/office/${was.key}`; $('back').textContent = `Back to ${was.name}`; } } catch {} return; }
  try {
    const o = await get(`/api/offices/${key}`), waiting = o.people.filter(p => p.present && !p.approved), making = o.people.filter(p => p.making), sent = o.people.filter(p => p.approved).length; $('title').textContent = waiting.length ? `${waiting.length === 1 ? 'One present needs' : `${waiting.length} presents need`} your yes.` : `Nico is inside ${o.company}.`;
    const lines = [o.pretend && !o.talked ? 'This office is made up. Say yes to the hamper, then open Maya\'s door and gossip about Tolu.' : !o.talked && !waiting.length ? 'Send each person their own door. Nico does the rest.' : `${o.talked} ${o.talked === 1 ? 'person has' : 'people have'} talked. ${sent} of ${o.people.length} presents delivered.`]; if (making.length) lines.push(`He is in the workshop making something for ${names(making.map(p => p.name))}. It takes about a minute.`); if (o.bribes) lines.push(o.bribes === 1 ? 'Somebody tried to bribe him. He was very brave.' : `People have tried to bribe him ${o.bribes} times. He was very brave.`); $('status').textContent = lines.join(' ');
    const l = o.letter; $('letter').hidden = !l; if (l) $('letter').textContent = `Good morning. I got up by myself at ${new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. ${l.made.length ? `I made presents for ${names(l.made)}. ` : ''}${l.quiet.length ? `${names(l.quiet)} ${l.quiet.length === 1 ? 'has' : 'have'} told me nothing.` : 'Everybody has talked.'} ${l.waiting.length ? 'I need your yes below.' : 'I am going back to sleep.'}`;
    const tray = $('tray'), want = waiting.map(p => p.present.title); [...tray.children].forEach(c => { if (!want.includes(c.dataset.title)) c.remove(); }); waiting.forEach(p => { if (![...tray.children].some(c => c.dataset.title === p.present.title)) tray.append(card(key, p)); });
    if (!o.pretend) try { localStorage.office = JSON.stringify({ key, name: o.company }); } catch {}
    $('hurry').hidden = !!making.length || !o.people.some(p => !p.present && p.clues >= (p.kind === 'partner' ? 1 : 2)); $('hurry').onclick = async () => { $('hurry').hidden = true; try { await get(`/api/offices/${key}/last-call`, {}); $('status').textContent = 'He is making whatever he can from what he has heard.'; clearTimeout(timer); timer = setTimeout(show, 1500); } catch (e) { $('status').textContent = e.message; } };
    $('people').replaceChildren(...o.people.map(p => {
      const li = el('li'), t = el('div'), links = el('div'); links.className = 'links'; t.append(el('strong', p.name), el('br'), el('small', p.opened ? 'Opened their present' : p.approved ? 'Delivered, not opened yet' : p.present ? 'Waiting for your yes' : p.making ? 'In the workshop' : p.clues ? `${p.clues} good ${p.clues === 1 ? 'clue' : 'clues'} so far` : 'Nobody has talked about them yet')); li.append(t);
      const link = (label, path) => { if (o.pretend) { const a = el('a', label); a.className = 'button'; a.href = path; a.target = '_blank'; links.append(a); return; } const b = el('button', label.replace('Open', 'Copy')); b.onclick = async () => { const u = location.origin + path; try { await navigator.clipboard.writeText(u); b.textContent = 'Copied'; } catch { prompt('Copy this link', u); } setTimeout(() => { b.textContent = label.replace('Open', 'Copy'); }, 1500); }; links.append(b); };
      if (p.door && (!o.pretend || p.name === 'Maya')) link('Open door', `/door/${p.door}`); if (p.gift) link('Open present', `/gift/${p.gift}`); if (links.children.length) li.append(links); return li; }));
    if (!document.hidden) timer = setTimeout(show, making.length ? 4000 : 12000);
  } catch (e) { $('title').textContent = 'Nico cannot find this office.'; $('status').textContent = e.message; }
}
addEventListener('popstate', show); document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); }); show();
