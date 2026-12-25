const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Number(n).toLocaleString('en-IN');
const MARK = 300000; // draws land on 5 minute marks

const ERR = {
  bad_name: 'Use 3 to 16 letters or numbers for the name.', bad_password: 'Use at least 6 characters for the password.', name_taken: 'That name is taken. Pick another.',
  bad_login: "The name or password isn't right.", adult: 'Tick the 18+ box to play.', slow_down: 'Too many tries. Wait a few minutes.', low_points: 'Not enough points. Lower the points or remove a bid.',
  max_bids: 'You can place up to 20 bids per round in a market.', bad_stake: 'Points per bid must be from 10 to 500.', round_over: 'That round just closed. Place your bids in the new one.', open_over: 'Open has been drawn. You can still bid on close.',
  paused: 'The game is paused right now.', blocked: 'This account has been blocked.', already_claimed: "You've already collected today's points.", login_needed: 'Log in again.', x: "Couldn't reach the server. Check your internet and try again.",
};
const TYPES = {
  single: { name: 'Single digit', eg: '7' }, jodi: { name: 'Jodi', eg: '17', both: 1 }, sp: { name: 'Single panna', eg: '128' }, dp: { name: 'Double panna', eg: '335' },
  tp: { name: 'Triple panna', eg: '777' }, half: { name: 'Half sangam', eg: '128-7', both: 1 }, full: { name: 'Full sangam', eg: '128-359', both: 1 },
};
const COLORS = ['#d01264', '#0b8457', '#1f1a6b', '#c2410c', '#0a6f9c'];
const MK = {
  chai: ['#c2410c', '<path fill="#fff" d="M9 9h18l-3 20H12z"/><path fill="#e08a3c" d="M10.500 15h15L23.500 27h-11z"/><path d="M14 6c-2-2 2-3 0-5M21 6c-2-2 2-3 0-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  patang: ['#0a6f9c', '<path fill="#ffc21a" d="M18 2l12 14-12 14L6 16z"/><path fill="#d01264" d="M18 2l12 14H6z"/><path d="M18 2v28M6 16h24" stroke="#fff" stroke-width="1.500"/><path d="M18 30l-4 5h8z" fill="#fff"/>'],
  rickshaw: ['#0b8457', '<path fill="#ffc21a" d="M5 16C6 8 11 6 17 6h8c4 0 5 6 6 10z"/><path fill="#1f1a6b" d="M4 16h28v10H4z"/><path fill="#fff" d="M21 9h4c2 0 3 4 3 7h-7zM8 16c1-4 4-7 9-7v7z"/><circle cx="11" cy="27" r="4" fill="#fff"/><circle cx="26" cy="27" r="4" fill="#fff"/>'],
  laddu: ['#d01264', '<circle cx="11" cy="24" r="8" fill="#ffc21a"/><circle cx="25" cy="24" r="8" fill="#ffb300"/><circle cx="18" cy="13" r="8" fill="#ffd868"/><g fill="#c2410c"><circle cx="16" cy="11" r="1.300"/><circle cx="21" cy="14" r="1.300"/><circle cx="9" cy="23" r="1.300"/><circle cx="13" cy="27" r="1.300"/><circle cx="24" cy="22" r="1.300"/><circle cx="28" cy="26" r="1.300"/></g>'],
  dhol: ['#1f1a6b', '<path fill="#d01264" d="M8 9q10-6 20 0v18q-10 6-20 0z"/><path d="M8 11l5 16 5-14 5 14 5-16" stroke="#ffc21a" stroke-width="2" fill="none"/><ellipse cx="18" cy="9" rx="10" ry="4" fill="#fff"/><path d="M4 3l8 6M32 3l-8 6" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>'],
  monsoon: ['#0a6f9c', '<path fill="#fff" d="M10 20a6 6 0 0 1 0-12 8 8 0 0 1 15-1 6.500 6.500 0 0 1 1 13z"/><path d="M11 24l-2 6M18 24l-2 6M25 24l-2 6" stroke="#ffc21a" stroke-width="3" stroke-linecap="round"/>'],
};
const svg = (p, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  home: '<path d="M9 7C4 9 3 14 4.500 17c1.500 3 4.500 4 7.500 4s6-1 7.500-4C21 14 20 9 15 7M8 4h8l-1 3H9z"/>', bids: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', charts: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>',
  leaders: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', play: '<path fill="currentColor" d="M8 5l11 7-11 7z"/>',
  on: '<path d="M4 10v4h4l5 4V6L8 10zM16 9c1.500 2 1.500 4 0 6M19 6c3 4 3 8 0 12"/>', off: '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>', coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7l1.500 3.500L17 12l-3.500 1.500L12 17l-1.500-3.500L7 12l3.500-1.500z" fill="currentColor"/>',
};
const TABS = [['home', 'Home'], ['bids', 'My bids'], ['charts', 'Charts'], ['leaders', 'Leaders'], ['me', 'Profile']];

let S = null, offset = 0, markShown = 0, busy = false, drawing = false, sound = false, leaders = null, featured = null, shownPoints = null;
let session = 'open', group = 1, stake = 10, chartOf = 'chai', chart = {};
let slip = new Map(), slipFor = '';
const now = () => Date.now() + offset;
const digit = (p) => [...p].reduce((a, c) => a + +c, 0) % 10;
const sortP = (a) => [...a].sort((x, y) => (+x || 10) - (+y || 10)).join('');
const PANNAS = (() => { const s = new Set(); for (let i = 0; i < 1000; i++) s.add(sortP(String(i).padStart(3, '0'))); return [...s].sort((a, b) => [...a].reduce((x, c) => x * 11 + (+c || 10), 0) - [...b].reduce((x, c) => x * 11 + (+c || 10), 0)); })();
const at = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const left = (ms) => { const s = Math.max(0, Math.ceil((ms - now()) / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const times = (m) => { const start = m.round * m.cycle + m.offset; return { openAt: start + m.cycle / 2, closeAt: start + m.cycle }; };
const market = (id) => S.markets.find((m) => m.id === id);
const parts = (m) => (m.open ? [m.open, String(digit(m.open)), null] : [m.last.open, `${digit(m.last.open)}${digit(m.last.close)}`, m.last.close]);
const route = () => { const [v, a, b] = location.hash.slice(2).split('/'); if (v === 'market' && market(a)) return TYPES[b] ? { view: 'game', m: a, type: b } : { view: 'market', m: a }; return { view: TABS.some(([t]) => t === v) ? v : 'home' }; };

async function api(path, body) {
  let r, d;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); d = await r.json(); } catch { throw new Error('x'); }
  if (!r.ok) throw new Error(d.error);
  return d;
}
const errText = (e) => ERR[e.message] || ERR.x;
let toastTimer;
function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3400); }

/* sound: tiny synth, off until the player turns it on */
let ac;
function beep(freq, at = 0, len = 0.09, type = 'triangle') {
  if (!sound) return;
  ac ||= new AudioContext();
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.16, s); g.gain.exponentialRampToValueAtTime(0.001, s + len);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + len);
}


/* chrome */
function renderChrome() {
  const { view } = route(), tab = view === 'market' || view === 'game' ? 'home' : view;
  document.body.dataset.view = view;
  $('#sound').innerHTML = svg(sound ? I.on : I.off); $('#sound').setAttribute('aria-pressed', sound);
  $('#nav').innerHTML = TABS.map(([v, l]) => `<button data-go="/${v}"${v === tab ? ' aria-current="page"' : ''}>${svg(I[v])}<span>${l}</span></button>`).join('');
  const n = S.paused ? 'The game is paused right now. Results will keep coming.' : S.notice;
  $('#notice').hidden = !n; $('#notice').textContent = n;
  renderPill();
}
function renderPill() {
  const u = S.user;
  $('#pill').innerHTML = u ? `<span class="pill" aria-label="Your points">${svg(I.coin)}<span id="pts"></span></span>` : `<button class="tool" data-do="login">Log in</button>`;
  if (!u) { shownPoints = null; return; }
  const from = shownPoints ?? u.points, to = u.points, s = performance.now(), el = $('#pts');
  shownPoints = to; el.textContent = fmt(calm ? to : from);
  if (from !== to && !calm) requestAnimationFrame(function f(n) { const k = Math.min(1, (n - s) / 700); el.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(f); });
}
function renderDraw() {
  const m = market(featured), p = parts(m), jodi = m.open ? [p[1], '?'] : [...p[1]];
  const chit = (c) => `<span class="chit${c === '?' ? ' hid' : ''}">${c}</span>`;
  $('#draw').innerHTML = [[...p[0]], jodi, p[2] ? [...p[2]] : ['?', '?', '?']].map((g) => `<div class="grp">${g.map(chit).join('')}</div>`).join('');
  $('#draw').setAttribute('aria-label', m.open ? `Open ${p[0]}, close not drawn yet` : `${p[0]}, ${p[1]}, ${p[2]}`);
  const t = times(m);
  $('#drawName').textContent = m.name;
  $('#drawLabel').textContent = m.open ? `Open result, ${at(t.openAt)}` : `Final result, ${at(t.closeAt - m.cycle)}`;
}
const resultText = (m) => { const p = parts(m); return m.open ? `${p[0]}<i>-${p[1]}</i><u>*-***</u>` : `${p[0]}<i>-${p[1]}-</i>${p[2]}`; };
const statusText = (m) => { const t = times(m); return now() < t.openAt ? ['Open', t.openAt, ''] : ['Close', t.closeAt, ' late']; };
const icon = (id) => `<span class="ic" data-c="${MK[id][0]}"><svg viewBox="0 0 36 36" aria-hidden="true">${MK[id][1]}</svg></span>`;
function paint(el) { el.querySelectorAll('[data-c]').forEach((x) => x.style.setProperty('--c', x.dataset.c)); }

const label = (b) => `${TYPES[b.type].name}${TYPES[b.type].both ? '' : `, ${b.session}`}`;
const bidRow = (b) => {
  const m = market(b.market);
  const amt = !b.settled ? `${fmt(b.stake)}<small>${at(b.due)}</small>` : b.payout ? `<span class="up">+${fmt(b.payout)}</span><small>Won</small>` : `−${fmt(b.stake)}<small>Missed</small>`;
  return `<li><span class="n">${esc(b.value)}</span><span class="g">${m.name}<small>${label(b)}</small></span><span class="amt">${amt}</span></li>`;
};
const ratesTable = () => `<table class="rates"><tbody>${Object.entries(TYPES).map(([k, t]) => `<tr><td>${t.name}</td><td>10 points pay ${fmt(S.rates[k] * 10)}</td></tr>`).join('')}</tbody></table>`;
const RULES = `<ul class="rules"><li>Each market draws an open panna, then a close panna. Say 128 and 359.</li><li>128 adds up to 11, so the open digit is 1. 359 adds up to 17, so the close digit is 7. The jodi is 17.</li><li>Jodi and sangam bids close before the open draw. Single and panna bids can be on open or close.</li><li>You can place up to 20 bids per round in each market, 10 to 500 points each.</li><li>The server draws every panna at random at draw time. Nobody can choose or see it early.</li></ul>`;

const PAGES = {
  home(el) {
    const u = S.user;
    el.innerHTML = `<div class="daily">${u ? (u.canClaim ? `<div><b>${fmt(S.daily)} free points ready</b><small>Everyone gets the same, every day</small></div><button class="btn alt" data-do="claim">Collect</button>` : '') : `<div><b>${fmt(S.daily)} free points a day</b><small>The same for every player</small></div><button class="btn" data-do="join">Join free</button>`}</div>
      <ul class="markets">${S.markets.map((m) => { const s = statusText(m); return `<li><button class="mk" data-go="/market/${m.id}">${icon(m.id)}<span class="nm">${m.name}</span><span class="rs">${resultText(m)}</span><span class="st${s[2]}">${s[0]} bids end in <span data-until="${s[1]}">${left(s[1])}</span></span><span class="go">${svg(I.play)}Play</span></button></li>`; }).join('')}</ul>
      <section class="sec"><h2>Game rates</h2>${ratesTable()}</section><section class="sec"><h2>How to play</h2>${RULES}</section>`;
    if (!$('.daily', el).children.length) $('.daily', el).remove();
  },
  market(el, r) {
    const m = market(r.m), openLeft = now() < times(m).openAt;
    el.innerHTML = head(m, m.name, '/home') + `<ul class="types">${Object.entries(TYPES).map(([k, t], i) => `<li><button data-c="${COLORS[i % 5]}" data-go="/market/${m.id}/${k}"${t.both && !openLeft ? ' disabled' : ''}><b>${t.name}</b><small>${t.both && !openLeft ? 'Opens next round' : `Pays ${fmt(S.rates[k])} times`}</small><span>${t.eg}</span></button></li>`).join('')}</ul>
      ${mine(m)}`;
  },
  game(el, r) {
    const m = market(r.m), t = TYPES[r.type], openLeft = now() < times(m).openAt;
    if (slipFor !== m.id + ':' + m.round) { slip.clear(); slipFor = m.id + ':' + m.round; }
    if (!openLeft) { session = 'close'; for (const [k, b] of slip) if (b.session === 'open') slip.delete(k); }
    let body;
    if (t.both && !openLeft) body = `<p>${t.name} needs both draws, so it closes with the open draw. The next round starts at ${at(times(m).closeAt)}.</p>`;
    else {
      const ses = t.both ? '' : `<div class="session"><button data-session="open" aria-pressed="${session === 'open'}"${openLeft ? '' : ' disabled'}>Open</button><button data-session="close" aria-pressed="${session === 'close'}">Close</button></div>`;
      const stakes = `<p class="label">Points per number</p><div class="stakes">${[10, 20, 50, 100, 500].map((s) => `<button data-stake="${s}" aria-pressed="${s === stake}">${s}</button>`).join('')}</div>`;
      body = ses + stakes + (r.type === 'single' ? `<p class="label">Tap the digits you want</p><div class="digits">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => tile(r.type, String(d), COLORS[i % 5])).join('')}</div>`
        : r.type === 'half' || r.type === 'full' ? sangam(r.type)
        : `<p class="label">${r.type === 'jodi' ? 'First digit' : 'Panna total ends in'}</p><div class="group">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button data-group="${d}" aria-pressed="${d === group}">${d}</button>`).join('')}</div><div class="tiles ${r.type}" id="tiles">${tiles(r.type)}</div>`);
    }
    el.innerHTML = head(m, t.name, `/market/${m.id}`, `${m.name}, pays ${fmt(S.rates[r.type])} times`) + body + mine(m);
  },
  bids(el) {
    const wait = S.bids.filter((b) => !b.settled), done = S.bids.filter((b) => b.settled);
    el.innerHTML = !S.user ? `<h2>My bids</h2><p class="hint">Join free to place bids and see them here.</p><button class="btn" data-do="join">Join free</button>`
      : `<h2>Waiting for the draw</h2>${wait.length ? `<ul class="list">${wait.map(bidRow).join('')}</ul>` : '<p>No bids are waiting. Pick a market on Home to place one.</p>'}<section class="sec"><h2>Past bids</h2>${done.length ? `<ul class="list">${done.map(bidRow).join('')}</ul>` : '<p>Finished bids show up here.</p>'}</section>`;
  },
  charts(el) {
    const rows = chart[chartOf];
    el.innerHTML = `<h2>Panel chart</h2><div class="picks">${S.markets.map((m) => `<button data-chart="${m.id}" aria-pressed="${m.id === chartOf}">${m.name}</button>`).join('')}</div>` +
      (rows ? `<div class="panel">${rows.map((r) => `<div><i>${[...r.open].join('\n')}</i><b>${digit(r.open)}${digit(r.close)}</b><i>${[...r.close].join('\n')}</i><time>${at(r.at)}</time></div>`).join('')}</div>` : '<p>Loading the chart…</p>');
    if (!rows) loadChart();
  },
  leaders(el) {
    el.innerHTML = `<h2>Most points</h2><br>` + (!leaders ? '<p>Loading players…</p>' : leaders.length ? `<ol class="list lead">${leaders.map((p, i) => { const me = S.user?.name === p.name; return `<li${me ? ' class="me"' : ''}><span class="pos">${i + 1}</span><span class="g"><b>${esc(p.name)}${me ? ' (you)' : ''}</b><small>${fmt(p.wins)} won of ${fmt(p.guesses)} bids</small></span><span class="amt">${fmt(p.points)}</span></li>`; }).join('')}</ol>` : '<p>Nobody has played yet. Place a bid and take the top spot.</p>');
    if (!leaders) loadLeaders();
  },
  me(el) {
    const u = S.user;
    if (!u) { el.innerHTML = `<h2>Profile</h2><p class="hint">Join free to earn levels and badges.</p><button class="btn" data-do="join">Join free</button>`; return; }
    const xp = u.guesses * 10 + u.wins * 40, lvl = Math.floor(Math.sqrt(xp / 50)) + 1, lo = 50 * (lvl - 1) ** 2, hi = 50 * lvl ** 2;
    const badges = [['First bid', '1', u.guesses > 0], ['First win', '✓', u.wins > 0], ['Jodi right', '17', u.jodiWins > 0], ['Panna right', '128', u.pannaWins > 0], ['7 days in a row', '7', u.streak >= 7], ['100 bids', '100', u.guesses >= 100]];
    el.innerHTML = `<div class="level"><h2>${esc(u.name)}</h2><p>Level ${lvl}, ${u.streak} day streak</p><progress max="${hi - lo}" value="${xp - lo}"></progress><p>${hi - xp} XP to the next level</p></div>
      <p class="sec">${fmt(u.wins)} won of ${fmt(u.guesses)} bids</p><section class="sec"><h2>Badges</h2><br><ul class="badges">${badges.map(([b, s, got], i) => `<li data-c="${COLORS[i % 5]}"${got ? ' class="got"' : ''}><svg viewBox="0 0 80 80" aria-hidden="true"><path fill="currentColor" d="${flower(12, 39, 33)}"/><text x="40" y="51" text-anchor="middle">${s}</text></svg>${b}</li>`).join('')}</ul></section>
      <div class="sec row"><button class="btn quiet" data-do="logout">Log out</button><button class="btn quiet" data-do="remove">Delete account</button></div>`;
  },
};
function head(m, title, back, sub) {
  const s = statusText(m);
  return `<div class="head"><button class="back" data-go="${back}" aria-label="Back">${svg(I.back, 2.8)}</button><div><h1>${title}</h1><p>${sub || (m.open ? `Open result ${m.open}` : `Last result ${m.last.open}-${digit(m.last.open)}${digit(m.last.close)}-${m.last.close}`)}</p></div><div class="left"><small>${s[0]} bids end in</small><span data-until="${s[1]}">${left(s[1])}</span></div></div>`;
}
const mine = (m) => { const l = S.bids.filter((b) => b.market === m.id && !b.settled); return l.length ? `<section class="sec"><h2>Your bids here</h2><ul class="list">${l.map(bidRow).join('')}</ul></section>` : ''; };
const keyOf = (type, v) => `${type}|${TYPES[type].both ? 'open' : session}|${v}`;
const tile = (type, v, c) => `<button data-tile="${v}"${c ? ` data-c="${c}"` : ''} aria-pressed="${slip.has(keyOf(type, v))}">${v}</button>`;
function tiles(type) {
  const list = type === 'jodi' ? Array.from({ length: 10 }, (_, i) => `${group}${i}`) : PANNAS.filter((p) => digit(p) === group && new Set(p).size === { sp: 3, dp: 2, tp: 1 }[type]);
  return list.map((v) => tile(type, v)).join('');
}
const sangam = (type) => (type === 'half'
  ? `<div class="session sec"><button data-half="0" aria-pressed="${!halfFlip}">Open panna, close digit</button><button data-half="1" aria-pressed="${halfFlip}">Open digit, close panna</button></div>` : '<p class="label">Pick both pannas</p>') +
  `<div class="sangam">${(type === 'full' ? ['Open panna', 'Close panna'] : halfFlip ? ['Open digit', 'Close panna'] : ['Open panna', 'Close digit']).map((l, i) => { const n = l.includes('panna') ? 3 : 1; return `<label>${l}<input inputmode="numeric" autocomplete="off" maxlength="${n}" data-len="${n}" placeholder="${n === 3 ? (i ? '359' : '128') : i ? '7' : '1'}"></label>`; }).join('')}<button class="btn" data-do="addSangam">Add to slip</button></div>`;
let halfFlip = false;
function renderView() { const r = route(), el = $('#view'); PAGES[r.view](el, r); paint(el); renderSlip(); }
function renderSlip() {
  const b = $('#slipbar'), total = [...slip.values()].reduce((a, x) => a + x.stake, 0);
  b.hidden = route().view !== 'game' || !slip.size;
  b.innerHTML = `<div><b>${slip.size} ${slip.size === 1 ? 'number' : 'numbers'}</b>${fmt(total)} points</div><button class="btn" data-do="review">Review bids</button>`;
}
function toggle(type, v) {
  const k = keyOf(type, v);
  if (slip.has(k)) slip.delete(k);
  else { if (slip.size >= 20) return toast(ERR.max_bids); slip.set(k, { type, session: TYPES[type].both ? 'open' : session, value: v, stake }); beep(400 + slip.size * 40, 0, 0.06); navigator.vibrate?.(12); }
  document.querySelectorAll(`[data-tile="${v}"]`).forEach((x) => x.setAttribute('aria-pressed', slip.has(k)));
  renderSlip();
}
function flower(n, R, r) {
  const p = (a, d) => `${(40 + d * Math.cos(a)).toFixed(1)} ${(40 + d * Math.sin(a)).toFixed(1)}`, s = Math.PI / n;
  return `M${p(-s, r)}` + Array.from({ length: n }, (_, i) => `Q${p(i * 2 * s, R * 1.100)} ${p((i * 2 + 1) * s, r)}`).join('') + 'z';
}

/* dialogs */
function openAuth(kind) {
  const d = $('#auth'), j = kind === 'join';
  d.innerHTML = `<form method="dialog"><h2 id="authTitle">${j ? 'Join free' : 'Log in'}</h2><label>Player name<input name="name" autocomplete="username" maxlength="16" required></label>
    <label>Password (6 or more characters)<input name="password" type="password" autocomplete="${j ? 'new-password' : 'current-password'}" maxlength="64" required></label>
    ${j ? '<label class="check"><input type="checkbox" name="adult"><span>I am 18 or older. I understand that points have no cash value.</span></label>' : ''}
    <p class="err" role="alert"></p><button class="btn wide">${j ? 'Join free' : 'Log in'}</button>${j ? '<p class="sub">Remember your password. We never ask for a phone number or email.</p>' : ''}
    <button type="button" class="link" data-auth="${j ? 'login' : 'join'}">${j ? 'Already playing? Log in' : 'New here? Join free'}</button><button type="button" class="link" data-close>Close</button></form>`;
  const f = $('form', d);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = $('.btn', f); b.disabled = true; $('.err', f).textContent = '';
    try { await api(kind, { name: f.elements.name.value, password: f.elements.password.value, adult: !!f.elements.adult?.checked }); d.close(); await load(); render(); } catch (err) { $('.err', f).textContent = errText(err); }
    b.disabled = false;
  };
  if (!d.open) d.showModal();
  f.elements.name.focus();
}
function openSlip() {
  const d = $('#slip'), r = route(), m = market(r.m), list = [...slip], total = list.reduce((a, [, x]) => a + x.stake, 0);
  if (!list.length) return d.close();
  d.innerHTML = `<h2 id="slipTitle">${m.name}</h2><ul class="list slist">${list.map(([k, b]) => `<li><span class="n">${esc(b.value)}</span><span class="g">${label(b)}<small>Wins ${fmt(b.stake * S.rates[b.type])}</small></span><span class="amt">${b.stake}</span><button class="x" data-drop="${esc(k)}" aria-label="Remove ${esc(b.value)}">×</button></li>`).join('')}</ul>
    <p class="total"><span>Total</span><span>${fmt(total)} points</span></p><p class="err" role="alert"></p><button class="btn wide" data-do="place">Place ${list.length === 1 ? 'bid' : `${list.length} bids`}</button><button class="link" data-close>Keep picking</button>`;
  if (!d.open) d.showModal();
}
function celebrate(total, wins) {
  $('#win').innerHTML = `<h2 id="winTitle">You won!</h2><strong>+${fmt(total)}</strong><p>points from ${wins.map((b) => `${esc(b.value)} in ${market(b.market).name}`).slice(0, 3).join(', ')}</p><button class="btn wide" data-close>Keep playing</button>`;
  $('#win').showModal();
  [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.11, 0.25));
  petals();
}
function petals() {
  if (calm) return;
  const c = $('#petalsFx'), x = c.getContext('2d'), k = Math.min(2, devicePixelRatio);
  c.width = innerWidth * k; c.height = innerHeight * k;
  $('#win').append(c); // a modal sits above the page, so the petals must live inside it
  const P = Array.from({ length: 70 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height, v: (2 + Math.random() * 3) * k, r: Math.random() * 6, s: (6 + Math.random() * 8) * k, c: ['#ff7a00', '#ffc21a', '#d01264', '#fff'][Math.random() * 4 | 0] }));
  const s = performance.now();
  (function f(n) {
    x.clearRect(0, 0, c.width, c.height);
    if (n - s > 5000) return document.body.append(c);
    for (const p of P) {
      p.y += p.v; p.r += 0.05; p.x += Math.sin(p.r) * k;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.beginPath(); x.ellipse(0, 0, p.s, p.s * 0.5, 0, 0, 7); x.fill(); x.restore();
    }
    requestAnimationFrame(f);
  })(s);
}

/* data and the draw */
async function load() { const d = await api('state'); offset = d.now - Date.now(); S = d; markShown = Math.floor(d.now / MARK); }
async function loadLeaders() { try { leaders = (await api('leaders')).top; } catch (e) { toast(errText(e)); leaders = null; return; } if (route().view === 'leaders') renderView(); }
async function loadChart() { const id = chartOf; try { chart[id] = (await api('chart?m=' + id)).rows; } catch (e) { return toast(errText(e)); } if (route().view === 'charts' && id === chartOf) renderView(); }
// Of the markets that drew at the latest mark, show a different one each time.
function feature() {
  const mark = Math.floor(now() / MARK), hit = S.markets.filter((m) => (mark * MARK - m.offset) % (m.cycle / 2) === 0);
  featured = (hit[mark % (hit.length || 1)] || S.markets[0]).id;
}
function render() { renderChrome(); renderView(); }
async function runDraw() {
  drawing = true;
  const pot = $('#pot'), before = new Set(S.bids.filter((b) => !b.settled).map((b) => b.id)), started = Date.now();
  $('#clock').textContent = '0:00'; $('#drawLabel').textContent = 'Drawing now…';
  if (!calm) {
    $('#draw').querySelectorAll('.chit').forEach((c, i) => c.animate([{ transform: 'none' }, { transform: 'rotateX(90deg)' }], { duration: 220, delay: i * 40, fill: 'forwards' }));
    pot.classList.add('shake');
    for (let i = 0; i < 9; i++) beep(150 + (i % 3) * 60, i * 0.17, 0.07, 'square');
  }
  // Spread players out so everyone doesn't hit the server in the same second.
  await wait(500 + Math.random() * 2000);
  for (let i = 0; ; i++) { try { await load(); break; } catch (e) { if (i > 4) toast(errText(e)); await wait(Math.min(30000, 3000 * 2 ** i)); } }
  if (!calm) await wait(Math.max(0, 1800 - (Date.now() - started)));
  pot.classList.remove('shake');
  feature(); renderDraw(); chart = {}; if (route().view !== 'leaders') leaders = null;
  if (!calm && pot.offsetParent) {
    const p = pot.getBoundingClientRect(), mx = p.left + p.width / 2, my = p.top + p.height * 0.1;
    const chits = [...$('#draw').querySelectorAll('.chit')];
    await Promise.all([0, 1, 2, 3, 5, 6, 7, 4].map((ci, i) => {
      const c = chits[ci], r = c.getBoundingClientRect(), dx = mx - r.left - r.width / 2, dy = my - r.top - r.height / 2;
      beep(420 + i * 70, i * 0.16, 0.1);
      return c.animate([{ transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: 0 }, { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 40}px) scale(1.4) rotate(${i % 2 ? 200 : -200}deg)`, opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }],
        { duration: 620, delay: i * 160, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }).finished;
    }));
  }
  drawing = false;
  // Don't wipe a sangam the player is typing; everything else redraws.
  const typing = document.activeElement?.closest?.('.sangam');
  renderChrome(); if (!typing) renderView();
  if ($('#slip').open) { openSlip(); }
  const done = S.bids.filter((b) => before.has(b.id) && b.settled), wins = done.filter((b) => b.payout);
  if (wins.length) { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); celebrate(wins.reduce((a, b) => a + b.payout, 0), wins); navigator.vibrate?.([80, 40, 80]); }
  else if (done.length) toast(`No win this time. ${done.length === 1 ? 'Your bid' : `Your ${done.length} bids`} missed.`);
}
function tick() {
  if (!S || drawing) return;
  if (Math.floor(now() / MARK) !== markShown) { if (!document.hidden) runDraw(); return; }
  const end = (markShown + 1) * MARK, s = Math.ceil((end - now()) / 1000);
  if (s === tick.last) return;
  tick.last = s;
  $('#clock').textContent = left(end);
  $('#pot').classList.toggle('hurry', s <= 15);
  document.querySelectorAll('[data-until]').forEach((x) => (x.textContent = left(+x.dataset.until)));
  if (s <= 5) beep(700, 0, 0.05);
}

const ACTIONS = {
  join: () => openAuth('join'), login: () => openAuth('login'), review: openSlip,
  async claim() { const d = await api('claim', {}); S.user = d.user; render(); beep(660); beep(880, 0.1); toast(`${fmt(d.added)} points collected`); },
  addSangam() {
    const [a, b] = document.querySelectorAll('.sangam input'), r = route(), out = [];
    for (const x of [a, b]) {
      const v = x.value.trim();
      if (!/^\d+$/.test(v) || v.length !== +x.dataset.len) { x.focus(); return toast(x.dataset.len === '3' ? 'Enter a 3 digit panna.' : 'Enter one digit.'); }
      out.push(v.length === 3 ? sortP(v) : v);
    }
    const v = out.join('-');
    if (slip.has(keyOf(r.type, v))) return toast(`${v} is already on your slip.`);
    toggle(r.type, v); a.value = b.value = ''; toast(`${v} added to your slip`);
  },
  async place() {
    if (!S.user) { $('#slip').close(); return openAuth('join'); }
    const m = market(route().m), b = $('#slip [data-do=place]'); b.disabled = true;
    try { const d = await api('bid', { market: m.id, round: m.round, bids: [...slip.values()] }); slip.clear(); $('#slip').close(); await load(); render(); beep(520); beep(780, 0.07); navigator.vibrate?.(20); toast(`${d.placed === 1 ? 'Bid' : `${d.placed} bids`} placed. Good luck!`); }
    catch (e) { if (e.message === 'login_needed') { $('#slip').close(); throw e; } $('#slip .err').textContent = errText(e); b.disabled = false; }
  },
  async logout() { await api('logout', {}); await load(); render(); },
  async remove() { if (confirm('Your account and all points will be deleted for good. Delete?')) { await api('delete', {}); await load(); render(); } },
};
const press = (sel, b) => document.querySelectorAll(sel).forEach((x) => x.setAttribute('aria-pressed', x === b));
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b || !S) return;
  const d = b.dataset, r = route();
  if (d.go) location.hash = d.go;
  else if (d.tile) toggle(r.type, d.tile);
  else if (d.group) { group = +d.group; press('[data-group]', b); $('#tiles').innerHTML = tiles(r.type); }
  else if (d.stake) { stake = +d.stake; press('[data-stake]', b); }
  else if (d.session) { session = d.session; press('[data-session]', b); document.querySelectorAll('[data-tile]').forEach((x) => x.setAttribute('aria-pressed', slip.has(keyOf(r.type, x.dataset.tile)))); }
  else if (d.half) { halfFlip = d.half === '1'; renderView(); }
  else if (d.drop) { slip.delete(d.drop); renderView(); openSlip(); }
  else if (d.chart) { chartOf = d.chart; renderView(); }
  else if (d.auth) openAuth(d.auth);
  else if ('close' in d) b.closest('dialog').close();
  else if (b.id === 'sound') { sound = !sound; renderChrome(); beep(660); }
  else if (d.do && !busy) {
    busy = true;
    try { await ACTIONS[d.do](); } catch (err) { toast(errText(err)); if (err.message === 'login_needed') { S.user = null; render(); openAuth('login'); } }
    busy = false;
  }
});
document.addEventListener('input', (e) => { const x = e.target; if (x.dataset.len) { x.value = x.value.replace(/\D/g, ''); if (x.value.length === +x.dataset.len) x.closest('label').nextElementSibling?.querySelector?.('input')?.focus(); } });
addEventListener('hashchange', () => { if (!S) return; const r = route(); if (r.view === 'market' || r.view === 'home') session = 'open'; renderChrome(); renderView(); scrollTo(0, 0); });

$('#petals').innerHTML = [-44, -22, 0, 22, 44].map((a, i) => `<path transform="rotate(${a} 200 70)" d="M200 84c22 22 22 48 0 72-22-24-22-50 0-72z" fill="${i % 2 ? '#0b8457' : '#ffc21a'}"/>`).join('');
(async function boot() {
  for (let i = 0; !S; i++) { try { await load(); } catch (e) { toast(errText(e)); await wait(Math.min(30000, 3000 * 2 ** i)); } }
  feature(); renderDraw(); render(); tick(); setInterval(tick, 250);
})();
