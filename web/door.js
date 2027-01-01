const $ = id => document.getElementById(id), at = `/api${location.pathname}`, nico = $('nico'); let turn = 0, said = '', sound;
// The picture is always there. The clips replace it only when they can play.
for (const v of nico.querySelectorAll('video')) v.addEventListener('canplay', () => { v.hidden = false; v.play().then(() => { if (v.classList.contains('waiting')) nico.classList.add('moving'); }).catch(() => {}); }, { once: true });
const go = async (path = '', body) => { let r; try { r = await fetch(at + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }); } catch { throw new Error('The door is stuck. Check your internet and try again.'); } const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
const oops = m => { $('oops').hidden = !m; $('oops').textContent = m ?? ''; };
function speak(which) { sound?.pause(); said = which; sound = new Audio(`${at}/voice/${turn}/${which}`); const quiet = () => { nico.classList.remove('talking'); nico.classList.toggle('listening', !$('tell').hidden); }; sound.onplaying = () => { nico.classList.remove('listening'); nico.classList.add('talking'); }; sound.onended = sound.onpause = sound.onerror = quiet; sound.play().catch(quiet); }
async function knock() {
  oops(); for (const b of ['open', 'next']) $(b).disabled = true;
  try {
    const d = await go(); $('start').hidden = $('next').hidden = true;
    if (d.done) { $('who').textContent = ''; $('words').textContent = `That is everyone, ${d.name}. You saw nothing.`; return; }
    turn = d.turn; $('who').textContent = `Someone who says they are ${d.ask.costume}`; $('words').textContent = d.ask.message; $('ask').textContent = `Tell him about ${d.ask.about}`; $('tell').hidden = false; $('gossip').value = ''; speak('ask');
  } catch (e) { oops(e.message); } finally { for (const b of ['open', 'next']) $(b).disabled = false; }
}
// The listening picture is only used once all of it has arrived.
nico.querySelector('.hush')?.decode().then(() => nico.classList.add('heard')).catch(() => {});
// He shuts his mouth and cups his ear the moment you start telling him something.
$('gossip').oninput = () => { sound?.pause(); nico.classList.add('listening'); };
$('open').onclick = $('next').onclick = knock; $('again').onclick = () => speak(said);
$('tell').onsubmit = async e => {
  e.preventDefault(); oops(); $('send').disabled = true; $('send').textContent = 'He is writing it on his mitten';
  try { const d = await go('/tell', { words: $('gossip').value }); turn = d.turn; $('tell').hidden = true; nico.classList.remove('listening'); $('words').textContent = d.answer; $('next').hidden = false; speak('answer'); $('next').focus(); }
  catch (e) { oops(e.message); } finally { $('send').disabled = false; $('send').textContent = 'Whisper it'; }
};
