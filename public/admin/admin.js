const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => Number(n).toLocaleString('en-IN');
const when = (ms) => new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const sum = (p) => [...p].reduce((a, c) => a + +c, 0) % 10;
let key = '', tab = 'overview', q = '', page = 0;
try { key = sessionStorage.getItem('k') || ''; } catch {}
const ERR = { admin_not_set: 'Admin key abhi set nahi hai. Cloudflare settings mein ADMIN_KEY secret daalein, phir redeploy karein.', bad_key: 'Key sahi nahi hai.', slow_down: 'Bahut baar galat key daali gayi. 15 minute baad try karein.', bad_name: 'Naam 3 se 16 letters ya numbers ka rakhein.', name_taken: 'Ye naam pehle se hai.', bad_daily: 'Roz ke points 100 se 5000 ke beech rakhein.' };
async function api(path, body) {
  let r, d;
  try { r = await fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + encodeURIComponent(key), ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) }); d = await r.json(); }
  catch { throw new Error('Server tak nahi pahunche. Internet check karein.'); }
  if (r.status === 401) logout();
  if (!r.ok) throw new Error(ERR[d.error] || 'Kuch galat hua. Dobara try karein.');
  return d;
}
let tm; const toast = (s) => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => e.classList.remove('on'), 3500); };
function logout() { key = ''; try { sessionStorage.removeItem('k'); } catch {} $('#panel').hidden = true; $('#login').hidden = false; }

const VIEWS = {
  async overview() {
    const d = await api('overview');
    const map = new Map(d.hours.map((h) => [h.h, h.n])), end = Math.floor(d.now / 3600000), hrs = Array.from({ length: 24 }, (_, i) => end - 23 + i), max = Math.max(1, ...d.hours.map((h) => h.n));
    const m = Object.fromEntries(d.modes.map((x) => [x.type, x.n]));
    $('#main').innerHTML = `<h1>Aaj ka haal</h1><div class="figs">${[[d.totals.active, 'aaj khelne aaye'], [d.totals.joined, 'aaj naye jude'], [d.today.guesses, 'aaj number lage'], [d.totals.players, 'kul players']].map(([n, l]) => `<div><b>${fmt(n)}</b><small>${l}</small></div>`).join('')}</div>
      <h2>Pichhle 24 ghante</h2><div class="bars" role="img" aria-label="Har ghante lage number, sabse zyada ${max}">${hrs.map((h) => `<i title="${when(h * 3600000)}: ${map.get(h) || 0}"></i>`).join('')}</div><div class="axis"><span>${when(hrs[0] * 3600000)}</span><span>abhi</span></div>
      <h2>Aaj kya khela gaya</h2><table><tbody>${[['single', 'Single'], ['jodi', 'Jodi'], ['panna', 'Panna']].map(([k, l]) => `<tr><td>${l}</td><td class="num">${fmt(m[k] || 0)}</td></tr>`).join('')}</tbody></table>`;
    document.querySelectorAll('.bars i').forEach((b, i) => b.style.setProperty('--h', ((map.get(hrs[i]) || 0) / max) * 100 + '%'));
  },
  async players() {
    const d = await api(`players?q=${encodeURIComponent(q)}&page=${page}`);
    if (!$('#rows')) {
      $('#main').innerHTML = `<h1>Players</h1><label>Naam se dhoondhein<input id="q" type="search" maxlength="16"></label><div id="rows"></div>`;
      $('#q').value = q;
      let s; $('#q').oninput = (e) => { clearTimeout(s); s = setTimeout(() => { q = e.target.value.trim(); page = 0; show(); }, 350); };
    }
    $('#rows').innerHTML = d.players.length ? `<table class="players"><thead><tr><th>Naam</th><th class="num">Points</th><th class="num">Sahi / kul</th><th>Aakhri baar</th><th></th></tr></thead><tbody>${d.players.map((p) => `<tr data-id="${p.id}" data-name="${esc(p.name)}"><td><b>${esc(p.name)}</b>${p.blocked ? '<span class="tag">Blocked</span>' : ''}</td><td class="num">${fmt(p.points)}</td><td class="num hide">${fmt(p.wins)} / ${fmt(p.guesses)}</td><td>${when(p.seen)}</td><td><button data-act="${p.blocked ? 'unblock' : 'block'}">${p.blocked ? 'Unblock' : 'Block'}</button><button data-act="rename">Naam badlein</button><button class="bad" data-act="delete">Delete</button></td></tr>`).join('')}</tbody></table>
      <div class="pager">${page ? '<button class="plain" data-page="-1">Pichhla page</button>' : ''}${d.more ? '<button class="plain" data-page="1">Agla page</button>' : ''}</div>` : `<p class="note">${q ? 'Is naam ka koi player nahi mila.' : 'Abhi koi player nahi hai. Game ka link share karein.'}</p>`;
  },
  async results() {
    const d = await api('overview');
    $('#main').innerHTML = `<h1>Results</h1><p class="note">Result round khatam hone ke baad server random nikalta hai. Ise yahan se dekha ja sakta hai, set ya badla nahi ja sakta.</p><table><thead><tr><th>Samay</th><th>Result</th></tr></thead><tbody>${d.results.map((r) => `<tr><td>${when((r.id + 1) * d.roundMs)}</td><td class="res">${r.p1}<b>${sum(r.p1)}${sum(r.p2)}</b>${r.p2}</td></tr>`).join('')}</tbody></table>`;
  },
  async settings() {
    const { settings: s } = await api('overview');
    $('#main').innerHTML = `<h1>Settings</h1><form class="set"><label>Roz ke free points (sab players ko barabar)<input name="daily" type="number" min="100" max="5000" step="1" required></label>
      <label>Game par dikhne wala message<textarea name="notice" rows="3" maxlength="160"></textarea></label><label class="check"><input type="checkbox" name="paused"><span>Game rok do (naye number nahi lagenge)</span></label><button class="btn">Save karein</button></form>
      <p class="note">Kisi ek player ko points dene ya kaatne ka option nahi hai. Game sirf free points ka hai aur sabko barabar milte hain.</p>`;
    const f = $('.set'); f.daily.value = s.daily; f.notice.value = s.notice; f.paused.checked = s.paused;
    f.onsubmit = async (e) => { e.preventDefault(); const b = $('.btn', f); b.disabled = true; try { await api('settings', { daily: +f.daily.value, notice: f.notice.value, paused: f.paused.checked }); toast('Save ho gaya'); } catch (x) { toast(x.message); } b.disabled = false; };
  },
};
async function show() {
  document.querySelectorAll('[data-tab]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.tab === tab));
  try { await VIEWS[tab](); } catch (e) { toast(e.message); throw e; }
}
$('#login').onsubmit = async (e) => {
  e.preventDefault(); key = $('#key').value; $('.err').textContent = ''; $('#main').innerHTML = '';
  try { await VIEWS.overview(); try { sessionStorage.setItem('k', key); } catch {} open(); } catch (x) { $('.err').textContent = x.message; }
};
function open() { $('#key').value = ''; $('#login').hidden = true; $('#panel').hidden = false; tab = 'overview'; show().catch(() => {}); }
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'out') return logout();
  if (b.dataset.tab) { tab = b.dataset.tab; $('#main').innerHTML = ''; return show().catch(() => {}); }
  if (b.dataset.page) { page += +b.dataset.page; return show().catch(() => {}); }
  const act = b.dataset.act; if (!act) return;
  const { id, name } = b.closest('tr').dataset; const body = { id: +id, action: act };
  if (act === 'delete' && !confirm(`${name} ka khaata hamesha ke liye delete karein?`)) return;
  if (act === 'rename') { const n = prompt('Naya naam', name); if (!n || n === name) return; body.name = n; }
  try { await api('player', body); toast(`${name}: ho gaya`); await show(); } catch (x) { toast(x.message); }
});
if (key) open();
