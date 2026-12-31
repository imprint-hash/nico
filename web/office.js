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
let timer;
async function show() {
  clearTimeout(timer); const key = location.pathname.match(/^\/office\/(\w{32})$/)?.[1]; $('setup').hidden = !!key; $('office').hidden = !key; if (!key) return;
  try {
    const o = await get(`/api/offices/${key}`), done = o.people.filter(p => p.wrapped).length; $('title').textContent = `Nico is inside ${o.company}.`;
    $('status').textContent = done ? `${done} of ${o.people.length} gifts wrapped. ${o.talked} people have talked.` : 'Send each person their own door. Nico does the rest.';
    $('people').replaceChildren(...o.people.map(p => { const li = el('li'), t = el('div'); t.append(el('strong', p.name), el('br'), el('small', p.opened ? 'Opened their gift' : p.wrapped ? 'Gift wrapped' : p.clues ? `${p.clues} good ${p.clues === 1 ? 'clue' : 'clues'} so far` : 'Nobody has talked yet')); li.append(t); if (p.door) { const b = el('button', 'Copy door'); b.onclick = async () => { const u = `${location.origin}/door/${p.door}`; try { await navigator.clipboard.writeText(u); b.textContent = 'Copied'; } catch { prompt('Copy this link', u); } setTimeout(() => { b.textContent = 'Copy door'; }, 1500); }; li.append(b); } return li; }));
    if (!document.hidden) timer = setTimeout(show, 15000);
  } catch (e) { $('title').textContent = 'Nico cannot find this office.'; $('status').textContent = e.message; }
}
addEventListener('popstate', show); document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); }); show();
