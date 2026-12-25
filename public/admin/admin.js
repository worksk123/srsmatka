const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => Number(n).toLocaleString('en-IN');
const when = (ms) => new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const sum = (p) => [...p].reduce((a, c) => a + +c, 0) % 10;
let key = '', tab = 'overview', q = '', page = 0;
try { key = sessionStorage.getItem('k') || ''; } catch {}
const ERR = { admin_not_set: "The admin key isn't set yet. Add an ADMIN_KEY secret in Cloudflare settings, then redeploy.", bad_key: "That key isn't right.", slow_down: 'Too many wrong keys. Try again in 15 minutes.', bad_name: 'Use 3 to 16 letters or numbers for the name.', name_taken: 'That name is taken.', bad_daily: 'Set daily points between 100 and 5000.' };
async function api(path, body) {
  let r, d;
  try { r = await fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + encodeURIComponent(key), ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) }); d = await r.json(); }
  catch { throw new Error("Couldn't reach the server. Check your internet."); }
  if (r.status === 401) logout();
  if (!r.ok) throw new Error(ERR[d.error] || "That didn't work. Try again.");
  return d;
}
let tm; const toast = (s) => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => e.classList.remove('on'), 3500); };
function logout() { key = ''; try { sessionStorage.removeItem('k'); } catch {} $('#panel').hidden = true; $('#login').hidden = false; }

const VIEWS = {
  async overview() {
    const d = await api('overview');
    const map = new Map(d.hours.map((h) => [h.h, h.n])), end = Math.floor(d.now / 3600000), hrs = Array.from({ length: 24 }, (_, i) => end - 23 + i), max = Math.max(1, ...d.hours.map((h) => h.n));
    const m = Object.fromEntries(d.types.map((x) => [x.type, x.n]));
    $('#main').innerHTML = `<h1>Today</h1><div class="figs">${[[d.totals.active, 'players active today'], [d.totals.joined, 'joined today'], [d.today.bids, 'bids today'], [d.totals.players, 'players in total']].map(([n, l]) => `<div><b>${fmt(n)}</b><small>${l}</small></div>`).join('')}</div>
      <h2>Bids in the last 24 hours</h2><div class="bars" role="img" aria-label="Bids per hour, highest ${max}">${hrs.map((h) => `<i title="${when(h * 3600000)}: ${map.get(h) || 0}"></i>`).join('')}</div><div class="axis"><span>${when(hrs[0] * 3600000)}</span><span>now</span></div>
      <h2>Bids by game today</h2><table><tbody>${[['single', 'Single digit'], ['jodi', 'Jodi'], ['sp', 'Single panna'], ['dp', 'Double panna'], ['tp', 'Triple panna'], ['half', 'Half sangam'], ['full', 'Full sangam']].map(([k, l]) => `<tr><td>${l}</td><td class="num">${fmt(m[k] || 0)}</td></tr>`).join('')}</tbody></table>`;
    document.querySelectorAll('.bars i').forEach((b, i) => b.style.setProperty('--h', ((map.get(hrs[i]) || 0) / max) * 100 + '%'));
  },
  async players() {
    const d = await api(`players?q=${encodeURIComponent(q)}&page=${page}`);
    if (!$('#rows')) {
      $('#main').innerHTML = `<h1>Players</h1><label>Search by name<input id="q" type="search" maxlength="16"></label><div id="rows"></div>`;
      $('#q').value = q;
      let s; $('#q').oninput = (e) => { clearTimeout(s); s = setTimeout(() => { q = e.target.value.trim(); page = 0; show(); }, 350); };
    }
    $('#rows').innerHTML = d.players.length ? `<table class="players"><thead><tr><th>Name</th><th class="num">Points</th><th class="num">Won / bids</th><th>Last seen</th><th></th></tr></thead><tbody>${d.players.map((p) => `<tr data-id="${p.id}" data-name="${esc(p.name)}"><td><b>${esc(p.name)}</b>${p.blocked ? '<span class="tag">Blocked</span>' : ''}</td><td class="num">${fmt(p.points)}</td><td class="num hide">${fmt(p.wins)} / ${fmt(p.guesses)}</td><td>${when(p.seen)}</td><td><button data-act="${p.blocked ? 'unblock' : 'block'}">${p.blocked ? 'Unblock' : 'Block'}</button><button data-act="rename">Rename</button><button class="bad" data-act="delete">Delete</button></td></tr>`).join('')}</tbody></table>
      <div class="pager">${page ? '<button class="plain" data-page="-1">Previous</button>' : ''}${d.more ? '<button class="plain" data-page="1">Next</button>' : ''}</div>` : `<p class="note">${q ? 'No player has that name.' : 'No players yet. Share the game link to get started.'}</p>`;
  },
  async results() {
    const d = await api('overview');
    $('#main').innerHTML = `<h1>Results</h1><p class="note">The server draws every result at random at draw time. You can view results here, but nobody can set or change them.</p><table><thead><tr><th>Market</th><th>Last result</th><th>This round</th></tr></thead><tbody>${d.markets.map((m) => `<tr><td><b>${m.name}</b></td><td class="res">${m.last.open}<b>${sum(m.last.open)}${sum(m.last.close)}</b>${m.last.close}</td><td>${m.open ? `Open ${m.open}` : 'Not drawn yet'}</td></tr>`).join('')}</tbody></table>`;
  },
  async settings() {
    const { settings: s } = await api('overview');
    $('#main').innerHTML = `<h1>Settings</h1><form class="set"><label>Daily free points (same for every player)<input name="daily" type="number" min="100" max="5000" step="1" required></label>
      <label>Message shown in the game<textarea name="notice" rows="3" maxlength="160"></textarea></label><label class="check"><input type="checkbox" name="paused"><span>Pause the game (no new bids)</span></label><button class="btn">Save settings</button></form>
      <p class="note">Points can't be added to or taken from a single player. This is a free points game and everyone gets the same amount.</p>`;
    const f = $('.set'); f.daily.value = s.daily; f.notice.value = s.notice; f.paused.checked = s.paused;
    f.onsubmit = async (e) => { e.preventDefault(); const b = $('.btn', f); b.disabled = true; try { await api('settings', { daily: +f.daily.value, notice: f.notice.value, paused: f.paused.checked }); toast('Settings saved'); } catch (x) { toast(x.message); } b.disabled = false; };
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
  if (act === 'delete' && !confirm(`Delete ${name} for good?`)) return;
  if (act === 'rename') { const n = prompt('New name', name); if (!n || n === name) return; body.name = n; }
  try { await api('player', body); toast(`${name} updated`); await show(); } catch (x) { toast(x.message); }
});
if (key) open();
