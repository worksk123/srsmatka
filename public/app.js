const $ = (s, r = document) => r.querySelector(s);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Number(n).toLocaleString('en-IN');

const T = {
  hi: {
    other: 'English', soundOn: 'आवाज़ चालू', soundOff: 'आवाज़ बंद', nav: ['खेलो', 'नतीजे', 'लीडर', 'मैं'],
    last: (t) => `${t} का नतीजा`, drawing: 'मटका घूम रहा है…', next: 'में अगला नंबर',
    points: 'आपके free points', claim: (n) => `आज के ${n} points लो`, tomorrow: 'नए points कल मिलेंगे', welcome: 'हर 5 मिनट में नया नंबर', welcomeSub: (n) => `रोज़ ${n} free points, सबको बराबर`, start: 'खेलना शुरू करो',
    modes: { single: 'सिंगल', jodi: 'जोड़ी', panna: 'पन्ना' }, upto: (n) => `${n} गुना`,
    hint: { single: 'पहले तीन नंबर जोड़ो, आखिरी अंक क्या आएगा?', jodi: 'बीच के दो अंक चुनो। ऊपर नीचे घुमाओ।', panna: 'पहले तीन नंबर चुनो। क्रम अपने आप लग जाएगा।' },
    lucky: 'कुछ भी चुनो', stake: 'कितने points?', pick: 'पहले एक नंबर चुनो', place: (v, s) => `${v} पर ${s} points लगाओ`, may: (n) => `सही निकला तो ${n} points`,
    placed: 'लग गया! अब मटके का इंतज़ार करो', mine: 'इस राउंड के आपके नंबर', none: 'अभी कोई नंबर नहीं लगाया।', waiting: 'इंतज़ार',
    how: 'कैसे खेलें', rules: ['हर 5 मिनट में मटके से दो पन्ने निकलते हैं, जैसे 128 और 359।', '128 का जोड़ 11 है, तो सिंगल 1। 359 का जोड़ 17 है, तो 7। जोड़ी बनी 17।', 'सिंगल 9 गुना, जोड़ी 90 गुना, पन्ना 140 से 700 गुना points देता है।', 'एक राउंड में 10 नंबर तक लगा सकते हो।', 'नतीजा राउंड खत्म होने के बाद server random निकालता है। उसे कोई चुन नहीं सकता।'],
    results: 'पिछले नतीजे', history: 'आपके पिछले नंबर', noHistory: 'आपके नंबर यहाँ दिखेंगे। खेलो पर जाकर पहला नंबर लगाओ।', leaders: 'सबसे ज़्यादा points', noLeaders: 'लीडरबोर्ड खाली है। पहला नंबर लगाओ और ऊपर आ जाओ।', winsOf: (w, g) => `${g} में से ${w} सही`, you: 'आप',
    level: (n) => `लेवल ${n}`, toNext: (n) => `अगले लेवल तक ${n} XP`, badges: 'बैज', badge: ['पहला नंबर', 'पहली जीत', 'जोड़ी सही', 'पन्ना सही', '7 दिन लगातार', '100 नंबर'], streak: (n) => `${n} दिन लगातार`,
    logout: 'लॉग आउट', del: 'खाता मिटाओ', delAsk: 'खाता और सारे points हमेशा के लिए मिट जाएंगे। मिटाएं?', needLogin: 'अपना लेवल और बैज देखने के लिए नाम बनाओ।',
    join: 'नाम बनाओ', login: 'लॉग इन', name: 'खेल का नाम', pass: 'पासवर्ड (कम से कम 6 अक्षर)', adult: 'मैं 18 साल या उससे बड़ा हूँ। मुझे पता है कि points की कोई cash value नहीं है।', toLogin: 'पहले से नाम है? लॉग इन करो', toJoin: 'नया नाम बनाओ', keep: 'पासवर्ड याद रखना। हम फ़ोन नंबर या ईमेल नहीं लेते।', close: 'बंद करो',
    won: 'सही निकला!', wonSub: 'points जुड़ गए', again: 'और खेलो', lost: (v) => `इस बार ${v} आया। अगली बार!`, claimed: (n) => `${n} points मिल गए`, pausedNote: 'खेल अभी रुका हुआ है। नतीजे आते रहेंगे।',
    disclaimer: 'सिर्फ़ मनोरंजन के लिए, 18+। Points free हैं, इनकी कोई cash value नहीं है। इन्हें खरीदा, बेचा या cash में बदला नहीं जा सकता। कोई points के बदले पैसे मांगे तो मत देना।',
    err: { bad_name: 'नाम 3 से 16 अक्षर का रखो, सिर्फ़ अक्षर और अंक।', bad_password: 'पासवर्ड कम से कम 6 अक्षर का रखो।', name_taken: 'यह नाम लिया जा चुका है। दूसरा नाम चुनो।', bad_login: 'नाम या पासवर्ड सही नहीं है।', adult: 'खेलने के लिए 18+ वाला box tick करो।', slow_down: 'बहुत बार कोशिश हुई। थोड़ी देर बाद करो।', low_points: 'इतने points नहीं हैं। कम points चुनो।', max_guesses: 'इस राउंड में 10 नंबर हो गए। अगले राउंड में लगाओ।', round_over: 'यह राउंड खत्म हो गया। अगले में लगाओ।', paused: 'खेल अभी रुका हुआ है।', blocked: 'यह खाता बंद किया गया है।', already_claimed: 'आज के points मिल चुके हैं।', login_needed: 'दोबारा लॉग इन करो।', x: 'Server तक नहीं पहुँचे। Internet देखकर फिर कोशिश करो।' },
  },
  en: {
    other: 'हिन्दी', soundOn: 'Sound on', soundOff: 'Sound off', nav: ['Play', 'Results', 'Leaders', 'Me'],
    last: (t) => `Result of ${t}`, drawing: 'Shaking the matka…', next: 'to the next number',
    points: 'Your free points', claim: (n) => `Collect today's ${n}`, tomorrow: 'More points tomorrow', welcome: 'A new number every 5 minutes', welcomeSub: (n) => `${n} free points a day, same for everyone`, start: 'Start playing',
    modes: { single: 'Single', jodi: 'Jodi', panna: 'Panna' }, upto: (n) => `${n} times`,
    hint: { single: 'Add up the first three numbers. What is the last digit?', jodi: 'Pick the middle two digits. Spin each reel up or down.', panna: 'Pick the first three numbers. We put them in order for you.' },
    lucky: 'Surprise me', stake: 'How many points?', pick: 'Pick a number first', place: (v, s) => `Put ${s} points on ${v}`, may: (n) => `${n} points if you're right`,
    placed: "You're in! Wait for the matka", mine: 'Your numbers this round', none: 'No numbers yet.', waiting: 'Waiting',
    how: 'How to play', rules: ['Every 5 minutes the matka gives two pannas, such as 128 and 359.', '128 adds up to 11, so the single is 1. 359 adds up to 17, so 7. The jodi is 17.', 'A single pays 9 times your points, a jodi 90 times, a panna 140 to 700 times.', 'You can place up to 10 numbers in a round.', 'The server draws the result at random after the round ends. Nobody can choose it.'],
    results: 'Past results', history: 'Your past numbers', noHistory: 'Your numbers will show here. Go to Play and place your first one.', leaders: 'Most points', noLeaders: 'The leaderboard is empty. Place a number and take the top spot.', winsOf: (w, g) => `${w} right out of ${g}`, you: 'you',
    level: (n) => `Level ${n}`, toNext: (n) => `${n} XP to the next level`, badges: 'Badges', badge: ['First number', 'First win', 'Jodi right', 'Panna right', '7 days in a row', '100 numbers'], streak: (n) => `${n} day streak`,
    logout: 'Log out', del: 'Delete account', delAsk: 'Your account and all points will be deleted for good. Delete?', needLogin: 'Create a name to see your level and badges.',
    join: 'Create your name', login: 'Log in', name: 'Player name', pass: 'Password (6 or more characters)', adult: 'I am 18 or older. I understand that points have no cash value.', toLogin: 'Already have a name? Log in', toJoin: 'Create a new name', keep: 'Remember your password. We never ask for a phone number or email.', close: 'Close',
    won: 'You got it!', wonSub: 'points added', again: 'Keep playing', lost: (v) => `It was ${v} this time. Next round!`, claimed: (n) => `${n} points collected`, pausedNote: 'The game is paused right now. Results will keep coming.',
    disclaimer: "For entertainment only, 18+. Points are free and have no cash value. They can't be bought, sold or exchanged for cash. If anyone asks you for money for points, don't pay.",
    err: { bad_name: 'Use 3 to 16 letters or numbers for the name.', bad_password: 'Use at least 6 characters for the password.', name_taken: 'That name is taken. Pick another.', bad_login: "The name or password isn't right.", adult: 'Tick the 18+ box to play.', slow_down: 'Too many tries. Wait a few minutes.', low_points: 'Not enough points. Pick a smaller amount.', max_guesses: "That's 10 numbers this round. Continue in the next one.", round_over: 'That round just ended. Place it in the next one.', paused: 'The game is paused right now.', blocked: 'This account has been blocked.', already_claimed: "You've already collected today's points.", login_needed: 'Log in again.', x: "Couldn't reach the server. Check your internet and try again." },
  },
};
let lang = store.get('lang') === 'en' ? 'en' : 'hi';
let t = T[lang];
let S = null, offset = 0, view = 'play', mode = 'single', stake = 10, busy = false, drawing = false, sound = false, leaders = null, roundShown = 0;
const pick = { single: null, jodi: [0, 0], panna: [1, 2, 3] };
const now = () => Date.now() + offset;
const round = () => Math.floor(now() / S.roundMs);
const sum = (p) => [...p].reduce((a, c) => a + +c, 0) % 10;
const clockTime = (id) => new Date((id + 1) * S.roundMs).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const sortP = (a) => [...a].sort((x, y) => (x || 10) - (y || 10)).join('');
const value = () => (mode === 'single' ? (pick.single === null ? '' : String(pick.single)) : mode === 'jodi' ? pick.jodi.join('') : sortP(pick.panna));
const rate = () => (mode === 'single' ? 9 : mode === 'jodi' ? 90 : { 1: 700, 2: 280, 3: 140 }[new Set(value()).size]);

async function api(path, body) {
  let r, d;
  try {
    r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    d = await r.json();
  } catch { throw new Error('x'); }
  if (!r.ok) throw new Error(d.error);
  return d;
}
const errText = (e) => t.err[e.message] || t.err.x;
let toastTimer;
function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200); }

/* sound: tiny synth, off until the player turns it on */
let ac;
function beep(freq, at = 0, len = 0.09, type = 'triangle') {
  if (!sound) return;
  ac ||= new AudioContext();
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.16, s); g.gain.exponentialRampToValueAtTime(0.001, s + len);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + len);
}

const ICON = [
  '<path d="M9 7C4 9 3 14 4.500 17c1.500 3 4.500 4 7.500 4s6-1 7.500-4C21 14 20 9 15 7M8 4h8l-1 3H9z"/>', '<path d="M4 6h16M4 12h16M4 18h10"/>',
  '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/>', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
].map((p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`);
const VIEWS = ['play', 'results', 'leaders', 'me'];

function renderChrome() {
  document.documentElement.lang = lang;
  document.body.dataset.view = view;
  $('#lang').textContent = t.other;
  $('#sound').textContent = sound ? t.soundOn : t.soundOff;
  $('#sound').setAttribute('aria-pressed', sound);
  $('#nav').innerHTML = VIEWS.map((v, i) => `<button data-nav="${v}"${v === view ? ' aria-current="page"' : ''}>${ICON[i]}<span>${t.nav[i]}</span></button>`).join('');
  $('#disclaimer').textContent = t.disclaimer;
  $('#clockLabel').textContent = t.next;
  const n = S.paused ? t.pausedNote : S.notice;
  $('#notice').hidden = !n; $('#notice').textContent = n;
}
let shownPoints = null;
function renderPurse() {
  const u = S.user;
  $('#purse').innerHTML = u
    ? `<div><small>${t.points}</small><b id="pts">${fmt(shownPoints ?? u.points)}</b></div>${u.canClaim ? `<button class="btn alt" data-do="claim">${t.claim(fmt(S.daily))}</button>` : `<small>${t.tomorrow}</small>`}`
    : `<div><strong>${t.welcome}</strong><small>${t.welcomeSub(fmt(S.daily))}</small></div><button class="btn" data-do="auth">${t.start}</button>`;
  if (u && shownPoints !== null && shownPoints !== u.points && !calm) {
    const from = shownPoints, to = u.points, s = performance.now();
    const tick = (n) => { const k = Math.min(1, (n - s) / 700), el = $('#pts'); if (!el || !S.user) return; el.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1 && S.user.points === to) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  } else if (u) $('#pts').textContent = fmt(u.points);
  shownPoints = u ? u.points : null;
}
function renderDraw(r = S.results[0]) {
  const jodi = `${sum(r.p1)}${sum(r.p2)}`;
  $('#draw').innerHTML = [r.p1, jodi, r.p2].map((g) => `<div class="grp">${[...g].map((d) => `<span class="chit">${d}</span>`).join('')}</div>`).join('');
  $('#draw').setAttribute('aria-label', `${r.p1}, ${jodi}, ${r.p2}`);
  $('#drawLabel').textContent = t.last(clockTime(r.id));
}
const guessRow = (g) => {
  const amt = !g.settled ? t.waiting : g.payout ? `<span class="up">+${fmt(g.payout)}</span>` : `−${fmt(g.stake)}`;
  return `<li><span class="n">${esc(g.value)}</span><span class="g">${t.modes[g.type]}<small>${clockTime(g.round)}, ${g.stake} points</small></span><span class="amt">${amt}</span></li>`;
};
const COLORS = ['#d01264', '#0b8457', '#1f1a6b', '#c2410c', '#0a6f9c'];

function renderView() {
  const el = $('#view');
  if (view === 'play') {
    const mine = S.guesses.filter((g) => g.round === round() && !g.settled);
    const board = mode === 'single'
      ? `<div class="digits">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button data-digit="${d}" aria-pressed="${pick.single === d}">${d}</button>`).join('')}</div>`
      : `<div class="reels">${pick[mode].map((d, i) => `<div class="reel" data-reel="${i}" tabindex="0" role="spinbutton" aria-label="${i + 1}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="${d}">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<i data-n="${n}"${n === d ? ' class="on"' : ''}>${n}</i>`).join('')}</div>`).join('')}
        <button class="shuffle" data-do="shuffle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/></svg>${t.lucky}</button></div>`;
    el.innerHTML = `<div class="modes" role="tablist">${['single', 'jodi', 'panna'].map((m) => `<button role="tab" data-mode="${m}" aria-selected="${m === mode}">${t.modes[m]}<small>${t.upto({ single: '9', jodi: '90', panna: '140-700' }[m])}</small></button>`).join('')}</div>
      <p class="hint">${t.hint[mode]}</p>${board}
      <p class="label">${t.stake}</p><div class="stakes">${[10, 20, 50, 100, 200].map((s) => `<button data-stake="${s}" aria-pressed="${s === stake}">${s}</button>`).join('')}</div>
      <button class="btn wide" id="go" data-do="guess"></button><p class="sub" id="may"></p>
      <section class="sec"><h2>${t.mine}</h2>${mine.length ? `<ul class="list">${mine.map(guessRow).join('')}</ul>` : `<p>${t.none}</p>`}</section>
      <section class="sec"><h2>${t.how}</h2><ul class="rules">${t.rules.map((r) => `<li>${r}</li>`).join('')}</ul></section>`;
    el.querySelectorAll('[data-digit]').forEach((b, i) => b.style.setProperty('--c', COLORS[i % 5]));
    el.querySelectorAll('.reel').forEach(setupReel);
    renderGo();
  } else if (view === 'results') {
    const past = S.guesses.filter((g) => g.settled);
    el.innerHTML = `<h2>${t.results}</h2><ul class="list">${S.results.map((r) => `<li class="res"><span class="t">${clockTime(r.id)}</span><span class="r">${r.p1}<b>${sum(r.p1)}${sum(r.p2)}</b>${r.p2}</span></li>`).join('')}</ul>
      <section class="sec"><h2>${t.history}</h2>${past.length ? `<ul class="list">${past.map(guessRow).join('')}</ul>` : `<p>${t.noHistory}</p>`}</section>`;
  } else if (view === 'leaders') {
    el.innerHTML = `<h2>${t.leaders}</h2><br>` + (!leaders ? '' : leaders.length ? `<ol class="list lead">${leaders.map((p, i) => { const me = S.user?.name === p.name; return `<li${me ? ' class="me"' : ''}><span class="pos">${i + 1}</span><span class="g"><b>${esc(p.name)}${me ? ` (${t.you})` : ''}</b><small>${t.winsOf(fmt(p.wins), fmt(p.guesses))}</small></span><span class="amt">${fmt(p.points)}</span></li>`; }).join('')}</ol>` : `<p>${t.noLeaders}</p>`);
  } else {
    const u = S.user;
    if (!u) { el.innerHTML = `<h2>${t.nav[3]}</h2><p class="hint">${t.needLogin}</p>`; return; }
    const xp = u.guesses * 10 + u.wins * 40, lvl = Math.floor(Math.sqrt(xp / 50)) + 1, lo = 50 * (lvl - 1) ** 2, hi = 50 * lvl ** 2;
    const got = [u.guesses > 0, u.wins > 0, u.jodiWins > 0, u.pannaWins > 0, u.streak >= 7, u.guesses >= 100];
    el.innerHTML = `<div class="level"><h2>${esc(u.name)}</h2><p>${t.level(lvl)}, ${t.streak(u.streak)}</p><progress max="${hi - lo}" value="${xp - lo}"></progress><p>${t.toNext(hi - xp)}</p></div>
      <section class="sec"><h2>${t.badges}</h2><br><ul class="badges">${t.badge.map((b, i) => `<li${got[i] ? ' class="got"' : ''}><svg viewBox="0 0 80 80" aria-hidden="true"><path fill="currentColor" d="${flower(12, 39, 33)}"/><text x="40" y="51" text-anchor="middle">${['1', '✓', '17', '128', '7', '100'][i]}</text></svg>${b}</li>`).join('')}</ul></section>
      <p class="sec">${t.winsOf(fmt(u.wins), fmt(u.guesses))}</p><div class="sec row"><button class="btn quiet" data-do="logout">${t.logout}</button><button class="btn quiet" data-do="delete">${t.del}</button></div>`;
    el.querySelectorAll('.badges li').forEach((b, i) => b.style.setProperty('--c', COLORS[i % 5]));
  }
}
function flower(n, R, r) {
  const p = (a, d) => `${(40 + d * Math.cos(a)).toFixed(1)} ${(40 + d * Math.sin(a)).toFixed(1)}`, s = Math.PI / n;
  return `M${p(-s, r)}` + Array.from({ length: n }, (_, i) => `Q${p(i * 2 * s, R * 1.100)} ${p((i * 2 + 1) * s, r)}`).join('') + 'z';
}
function renderGo() {
  const b = $('#go'); if (!b) return;
  const v = value();
  b.disabled = !v || busy || S.paused || drawing;
  b.textContent = v ? t.place(v, stake) : t.pick;
  $('#may').textContent = v ? t.may(fmt(stake * rate())) : '';
}
function setReel(el, d) {
  pick[mode][+el.dataset.reel] = d;
  el.setAttribute('aria-valuenow', d);
  el.querySelectorAll('i').forEach((x, n) => x.classList.toggle('on', n === d));
  renderGo();
}
function setupReel(el) {
  el.scrollTop = pick[mode][+el.dataset.reel] * 56;
  el.addEventListener('scroll', () => {
    const d = Math.max(0, Math.min(9, Math.round(el.scrollTop / 56)));
    if (d !== pick[mode][+el.dataset.reel]) { setReel(el, d); beep(500 + d * 30, 0, 0.03); }
  }, { passive: true });
  el.addEventListener('keydown', (e) => {
    const k = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    const d = k ? (pick[mode][+el.dataset.reel] + k + 10) % 10 : /^\d$/.test(e.key) ? +e.key : null;
    if (d === null) return;
    e.preventDefault(); el.scrollTop = d * 56; setReel(el, d);
  });
}
function render() { renderChrome(); renderPurse(); renderView(); }

/* dialogs */
function openAuth(kind = 'join') {
  const d = $('#auth'), j = kind === 'join';
  d.innerHTML = `<form method="dialog"><h2 id="authTitle">${j ? t.join : t.login}</h2>
    <label>${t.name}<input name="name" autocomplete="username" maxlength="16" required></label>
    <label>${t.pass}<input name="password" type="password" autocomplete="${j ? 'new-password' : 'current-password'}" maxlength="64" required></label>
    ${j ? `<label class="check"><input type="checkbox" name="adult"><span>${t.adult}</span></label>` : ''}
    <p class="err" role="alert"></p><button class="btn wide">${j ? t.start : t.login}</button>${j ? `<p class="sub">${t.keep}</p>` : ''}
    <button type="button" class="link" data-auth="${j ? 'login' : 'join'}">${j ? t.toLogin : t.toJoin}</button><button type="button" class="link" data-close>${t.close}</button></form>`;
  const f = $('form', d);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = $('.btn', f); b.disabled = true; $('.err', f).textContent = '';
    try {
      await api(kind, { name: f.elements.name.value, password: f.elements.password.value, adult: !!f.elements.adult?.checked });
      d.close(); await load(); render();
    } catch (err) { $('.err', f).textContent = errText(err); }
    b.disabled = false;
  };
  if (!d.open) d.showModal();
  f.elements.name.focus();
}
function celebrate(total) {
  $('#win').innerHTML = `<h2 id="winTitle">${t.won}</h2><strong>+${fmt(total)}</strong><p>${t.wonSub}</p><button class="btn wide" data-close>${t.again}</button>`;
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
async function load() {
  const d = await api('state');
  offset = d.now - Date.now(); S = d; roundShown = Math.floor(d.now / d.roundMs);
}
async function runDraw() {
  drawing = true; renderGo();
  const pot = $('#pot'), before = new Set(S.guesses.filter((g) => !g.settled).map((g) => g.id)), started = Date.now();
  $('#drawLabel').textContent = t.drawing;
  $('#clock').textContent = '0:00';
  if (!calm) {
    $('#draw').querySelectorAll('.chit').forEach((c, i) => c.animate([{ transform: 'none' }, { transform: 'rotateX(90deg)' }], { duration: 220, delay: i * 40, fill: 'forwards' }));
    pot.classList.add('shake');
    for (let i = 0; i < 9; i++) beep(150 + (i % 3) * 60, i * 0.17, 0.07, 'square');
  }
  // Spread players out so everyone doesn't hit the server in the same second.
  await wait(500 + Math.random() * 2000);
  for (let i = 0; ; i++) {
    try { await load(); break; } catch (e) { if (i > 4) toast(errText(e)); await wait(Math.min(30000, 3000 * 2 ** i)); }
  }
  if (!calm) await wait(Math.max(0, 1800 - (Date.now() - started)));
  pot.classList.remove('shake');
  renderDraw();
  if (!calm && $('#pot').offsetParent) {
    const m = pot.getBoundingClientRect(), mx = m.left + m.width / 2, my = m.top + m.height * 0.1;
    const chits = [...$('#draw').querySelectorAll('.chit')], order = [0, 1, 2, 3, 5, 6, 7, 4];
    await Promise.all(order.map((ci, i) => {
      const c = chits[ci]; if (!c) return;
      const r = c.getBoundingClientRect(), dx = mx - r.left - r.width / 2, dy = my - r.top - r.height / 2;
      beep(420 + i * 70, i * 0.16, 0.1);
      return c.animate([{ transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: 0 }, { transform: `translate(${dx * 0.4}px,${dy * 0.2 - 46}px) scale(1.250) rotate(${i % 2 ? 200 : -200}deg)`, opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }],
        { duration: 620, delay: i * 160, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }).finished;
    }));
  }
  drawing = false;
  const mine = S.guesses.filter((g) => before.has(g.id) && g.settled);
  if (view === 'leaders') loadLeaders();
  render();
  const won = mine.reduce((a, g) => a + g.payout, 0);
  if (won) { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); celebrate(won); navigator.vibrate?.([80, 40, 80]); }
  else if (mine.length) { const r = S.results[0]; toast(t.lost(`${r.p1}-${sum(r.p1)}${sum(r.p2)}-${r.p2}`)); }
}
function tick() {
  if (!S || drawing) return;
  if (round() !== roundShown) { if (!document.hidden) runDraw(); return; }
  const left = Math.ceil((S.roundMs - (now() % S.roundMs)) / 1000);
  $('#clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  $('#pot').classList.toggle('hurry', left <= 15);
  if (left <= 5 && left !== tick.last) beep(700, 0, 0.05);
  tick.last = left;
}
async function loadLeaders() { try { leaders = (await api('leaders')).top; } catch (e) { toast(errText(e)); } if (view === 'leaders') renderView(); }

const ACTIONS = {
  auth: () => openAuth(),
  shuffle() { const n = pick[mode].map(() => (Math.random() * 10) | 0); document.querySelectorAll('.reel').forEach((r, i) => r.scrollTo({ top: n[i] * 56, behavior: calm ? 'auto' : 'smooth' })); },
  async claim() { const d = await api('claim', {}); S.user = d.user; renderPurse(); beep(660); beep(880, 0.1); toast(t.claimed(fmt(d.added))); },
  async guess() {
    if (!S.user) return openAuth();
    const d = await api('guess', { type: mode, value: value(), stake, round: round() });
    S.user = d.user; S.guesses.unshift(d.guess); navigator.vibrate?.(20); beep(520); beep(780, 0.07);
    const y = scrollY; busy = false; renderPurse(); renderView(); scrollTo(0, y); toast(t.placed);
  },
  async logout() { await api('logout', {}); await load(); render(); },
  async delete() { if (confirm(t.delAsk)) { await api('delete', {}); await load(); render(); } },
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button,[data-n]'); if (!b || !S) return;
  const d = b.dataset;
  if (d.nav) { view = d.nav; if (view === 'leaders') loadLeaders(); renderChrome(); renderView(); scrollTo(0, 0); }
  else if (d.mode) { mode = d.mode; renderView(); $(`[data-mode=${mode}]`).focus({ preventScroll: true }); }
  else if (d.digit) { pick.single = +d.digit; document.querySelectorAll('[data-digit]').forEach((x) => x.setAttribute('aria-pressed', x === b)); beep(400 + pick.single * 40, 0, 0.06); renderGo(); }
  else if (d.n) b.parentNode.scrollTo({ top: +d.n * 56, behavior: calm ? 'auto' : 'smooth' });
  else if (d.stake) { stake = +d.stake; document.querySelectorAll('[data-stake]').forEach((x) => x.setAttribute('aria-pressed', x === b)); renderGo(); }
  else if (d.auth) openAuth(d.auth);
  else if ('close' in d) b.closest('dialog').close();
  else if (b.id === 'lang') { lang = lang === 'hi' ? 'en' : 'hi'; t = T[lang]; store.set('lang', lang); render(); if (!drawing) renderDraw(); }
  else if (b.id === 'sound') { sound = !sound; renderChrome(); beep(660); }
  else if (d.do && !busy) {
    busy = true;
    try { await ACTIONS[d.do](); } catch (err) { toast(errText(err)); if (err.message === 'login_needed') { S.user = null; render(); openAuth('login'); } }
    busy = false; renderGo();
  }
});

$('#petals').innerHTML = [-44, -22, 0, 22, 44].map((a, i) => `<path transform="rotate(${a} 200 70)" d="M200 84c22 22 22 48 0 72-22-24-22-50 0-72z" fill="${i % 2 ? '#0b8457' : '#ffc21a'}"/>`).join('');
(async function boot() {
  for (let i = 0; !S; i++) { try { await load(); } catch (e) { toast(errText(e)); await wait(Math.min(30000, 3000 * 2 ** i)); } }
  render(); renderDraw(); tick(); setInterval(tick, 250);
})();
