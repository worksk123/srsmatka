// SRS Matka API. Points-only: no deposits, withdrawals, transfers or manual credits exist here by design.
// Every draw lands on a 5 minute mark, so one refresh per mark covers all markets.
const MIN = 60000;
const MARKETS = [
  { id: 'chai', name: 'Chai Bazaar', cycle: 10 * MIN, offset: 0 },
  { id: 'patang', name: 'Patang Bazaar', cycle: 10 * MIN, offset: 5 * MIN },
  { id: 'rickshaw', name: 'Rickshaw Bazaar', cycle: 20 * MIN, offset: 0 },
  { id: 'laddu', name: 'Laddu Bazaar', cycle: 20 * MIN, offset: 10 * MIN },
  { id: 'dhol', name: 'Dhol Bazaar', cycle: 30 * MIN, offset: 0 },
  { id: 'monsoon', name: 'Monsoon Bazaar', cycle: 60 * MIN, offset: 30 * MIN },
];
const RATES = { single: 9, jodi: 90, sp: 140, dp: 280, tp: 700, half: 1000, full: 10000 };
const MIN_STAKE = 10, MAX_STAKE = 500, MAX_BIDS = 20;
const SESSION_DAYS = 60;
const DAY = 86400000;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const fail = (code, status = 400) => json({ error: code }, status);
const istDay = (t) => Math.floor((t + 19800000) / DAY);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 25000 }, key, 256));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const rank = (d) => (d === 0 ? 10 : d);
const sortPanna = (digits) => digits.sort((a, b) => rank(a) - rank(b)).join('');
function drawPanna() {
  const out = [];
  while (out.length < 3) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < 250) out.push(b % 10);
  }
  return sortPanna(out);
}
const digitOf = (p) => String([...p].reduce((s, c) => s + +c, 0) % 10);
const isPanna = (v, kinds) => /^\d{3}$/.test(v) && sortPanna([...v].map(Number)) === v && (!kinds || new Set(v).size === kinds);
function validBid(type, v) {
  if (type === 'single') return /^\d$/.test(v);
  if (type === 'jodi') return /^\d\d$/.test(v);
  if (type === 'sp') return isPanna(v, 3);
  if (type === 'dp') return isPanna(v, 2);
  if (type === 'tp') return isPanna(v, 1);
  const [a, b, extra] = v.split('-');
  if (extra !== undefined || !b) return false;
  if (type === 'full') return isPanna(a) && isPanna(b);
  return type === 'half' && ((isPanna(a) && /^\d$/.test(b)) || (/^\d$/.test(a) && isPanna(b)));
}
function isWin(b, open, close) {
  const mine = b.session === 'open' ? open : close;
  if (b.type === 'single') return b.value === digitOf(mine);
  if (b.type === 'jodi') return b.value === digitOf(open) + digitOf(close);
  if (b.type === 'full') return b.value === `${open}-${close}`;
  if (b.type === 'half') return b.value === `${open}-${digitOf(close)}` || b.value === `${digitOf(open)}-${close}`;
  return b.value === mine;
}
// Jodi and sangam need both pannas, so they close with the open draw and pay after the close draw.
const needsBoth = (type) => type === 'jodi' || type === 'half' || type === 'full';
function timing(m, now) {
  const round = Math.floor((now - m.offset) / m.cycle), start = round * m.cycle + m.offset;
  return { round, openAt: start + m.cycle / 2, closeAt: start + m.cycle };
}

// Callers only pass keys whose draw time has already gone by. The panna is picked at random at that
// moment, so nobody can know or set it in advance. Keys are built from the fixed list above.
async function ensureDraws(db, keys) {
  const out = {};
  for (let i = 0; i < keys.length; i += 60) {
    const part = keys.slice(i, i + 60);
    const read = async () => (await db.prepare(`SELECT id,panna FROM draws WHERE id IN (${part.map((k) => `'${k}'`).join(',')})`).all()).results.forEach((r) => (out[r.id] = r.panna));
    await read();
    const missing = part.filter((k) => !out[k]);
    if (missing.length) {
      await db.batch(missing.map((k) => db.prepare('INSERT OR IGNORE INTO draws VALUES (?,?)').bind(k, drawPanna())));
      await read();
    }
  }
  return out;
}
async function marketState(db, now) {
  const info = MARKETS.map((m) => ({ m, t: timing(m, now) }));
  const d = await ensureDraws(db, info.flatMap(({ m, t }) => [`${m.id}:${t.round - 1}:0`, `${m.id}:${t.round - 1}:1`, ...(now >= t.openAt ? [`${m.id}:${t.round}:0`] : [])]));
  return info.map(({ m, t }) => ({ ...m, last: { round: t.round - 1, open: d[`${m.id}:${t.round - 1}:0`], close: d[`${m.id}:${t.round - 1}:1`] }, open: d[`${m.id}:${t.round}:0`] || null, round: t.round }));
}
async function settle(db, userId, now) {
  const due = (await db.prepare('SELECT * FROM bids WHERE user_id=? AND settled=0 AND due<=?').bind(userId, now).all()).results;
  if (!due.length) return;
  const keyOf = (b, side) => `${b.market}:${b.round}:${side}`;
  const closeOnly = (b) => b.session === 'close';
  const d = await ensureDraws(db, [...new Set(due.flatMap((b) => (needsBoth(b.type) ? [keyOf(b, 0), keyOf(b, 1)] : [keyOf(b, closeOnly(b) ? 1 : 0)])))]);
  await db.batch(due.map((b) => db.prepare('UPDATE bids SET settled=1, payout=? WHERE id=? AND settled=0').bind(isWin(b, d[keyOf(b, 0)], d[keyOf(b, 1)]) ? b.stake * RATES[b.type] : 0, b.id)));
}

async function settings(db) {
  const s = Object.fromEntries((await db.prepare('SELECT key,value FROM settings').all()).results.map((r) => [r.key, r.value]));
  return { notice: s.notice || '', paused: s.paused === '1', daily: +(s.daily || 1000) };
}
async function limited(db, key, max, windowMs) {
  const now = Date.now();
  const r = await db.prepare(`INSERT INTO limits VALUES (?1,1,?2) ON CONFLICT(key) DO UPDATE SET
    n = CASE WHEN reset < ?3 THEN 1 ELSE n + 1 END, reset = CASE WHEN reset < ?3 THEN ?2 ELSE reset END RETURNING n`).bind(key, now + windowMs, now).first();
  return r.n > max;
}
const cookieFor = (token, age) => `srs=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
async function currentUser(db, request) {
  const m = /(?:^|;\s*)srs=([a-f0-9]{64})/.exec(request.headers.get('cookie') || '');
  if (!m) return null;
  return db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.created>?').bind(await sha(m[1]), Date.now() - SESSION_DAYS * DAY).first();
}
async function startSession(db, userId) {
  const token = randomHex(32);
  await db.prepare('INSERT INTO sessions VALUES (?,?,?)').bind(await sha(token), userId, Date.now()).run();
  return json({ ok: true }, 200, { 'set-cookie': cookieFor(token, SESSION_DAYS * 86400) });
}
const publicUser = (u, now) => ({
  name: u.name, points: u.points, guesses: u.guesses, wins: u.wins, jodiWins: u.jodi_wins, pannaWins: u.panna_wins,
  streak: u.streak, canClaim: u.claim_day !== istDay(now), blocked: !!u.blocked,
});
const NAME = /^[\p{L}\p{M}\p{N}_ ]{3,16}$/u;
const cleanName = (n) => String(n || '').normalize('NFC').trim().replace(/\s+/g, ' ');

async function admin(route, request, env, db, ip) {
  if (!env.ADMIN_KEY) return fail('admin_not_set', 503);
  let given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  try { given = decodeURIComponent(given); } catch {}
  if (!same(await sha(given), await sha(env.ADMIN_KEY))) {
    return (await limited(db, 'adm:' + ip, 10, 900000)) ? fail('slow_down', 429) : fail('bad_key', 401);
  }
  const now = Date.now();
  const dayStart = istDay(now) * DAY - 19800000;
  if (request.method === 'GET' && route === 'admin/overview') {
    const old = now - 30 * DAY;
    await db.batch([
      db.prepare('DELETE FROM bids WHERE settled=1 AND created<?').bind(old),
      db.prepare('DELETE FROM limits WHERE reset<?').bind(now),
      db.prepare('DELETE FROM sessions WHERE created<?').bind(now - SESSION_DAYS * DAY),
    ]);
    const [totals, today, hours, modes] = await db.batch([
      db.prepare('SELECT COUNT(*) players, COALESCE(SUM(created>=?1),0) joined, COALESCE(SUM(seen>=?1),0) active, COALESCE(SUM(blocked),0) blocked FROM users').bind(dayStart),
      db.prepare('SELECT COUNT(*) bids, COALESCE(SUM(payout>0),0) wins FROM bids WHERE created>=?').bind(dayStart),
      db.prepare('SELECT CAST(created/3600000 AS INTEGER) h, COUNT(*) n FROM bids WHERE created>=? GROUP BY h').bind((Math.floor(now / 3600000) - 23) * 3600000),
      db.prepare('SELECT type, COUNT(*) n FROM bids WHERE created>=? GROUP BY type').bind(dayStart),
    ]);
    return json({ now, totals: totals.results[0], today: today.results[0], hours: hours.results, types: modes.results, markets: await marketState(db, now), settings: await settings(db) });
  }
  if (request.method === 'GET' && route === 'admin/players') {
    const p = new URL(request.url).searchParams;
    const q = (p.get('q') || '').slice(0, 16).replace(/[%_\\]/g, '\\$&');
    const page = Math.max(0, Math.min(10000, parseInt(p.get('page'), 10) || 0));
    const rows = (await db.prepare(`SELECT id,name,points,guesses,wins,blocked,created,seen FROM users WHERE name LIKE ? ESCAPE '\\' ORDER BY seen DESC LIMIT 26 OFFSET ?`).bind(`%${q}%`, page * 25).all()).results;
    return json({ players: rows.slice(0, 25), more: rows.length > 25 });
  }
  if (request.method === 'POST' && route === 'admin/player') {
    const b = await request.json();
    const id = +b.id;
    if (!Number.isInteger(id)) return fail('bad_request');
    if (b.action === 'block' || b.action === 'unblock') await db.prepare('UPDATE users SET blocked=? WHERE id=?').bind(b.action === 'block' ? 1 : 0, id).run();
    else if (b.action === 'rename') {
      const name = cleanName(b.name);
      if (!NAME.test(name)) return fail('bad_name');
      try { await db.prepare('UPDATE users SET name=? WHERE id=?').bind(name, id).run(); } catch { return fail('name_taken', 409); }
    } else if (b.action === 'delete') await removeUser(db, id);
    else return fail('bad_request');
    return json({ ok: true });
  }
  if (request.method === 'POST' && route === 'admin/settings') {
    const b = await request.json();
    const daily = +b.daily;
    if (!Number.isInteger(daily) || daily < 100 || daily > 5000) return fail('bad_daily');
    const set = (k, v) => db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k, v);
    await db.batch([set('notice', String(b.notice || '').trim().slice(0, 160)), set('paused', b.paused ? '1' : '0'), set('daily', String(daily))]);
    return json({ ok: true, settings: await settings(db) });
  }
  return fail('not_found', 404);
}
const removeUser = (db, id) => db.batch(['DELETE FROM sessions WHERE user_id=?', 'DELETE FROM bids WHERE user_id=?', 'DELETE FROM users WHERE id=?'].map((q) => db.prepare(q).bind(id)));

export async function onRequest({ request, env, params }) {
  const db = env.DB;
  const route = [].concat(params.path || []).join('/');
  const ip = (await sha('srs' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 16);
  const post = request.method === 'POST';
  try {
    if (post && !(request.headers.get('content-type') || '').startsWith('application/json')) return fail('bad_request', 415);
    if (route.startsWith('admin/')) return await admin(route, request, env, db, ip);

    const now = Date.now();

    if (post && (route === 'join' || route === 'login')) {
      const b = await request.json();
      const name = cleanName(b.name);
      const password = String(b.password || '');
      if (!NAME.test(name)) return fail('bad_name');
      if (password.length < 6 || password.length > 64) return fail('bad_password');
      if (route === 'join') {
        if (b.adult !== true) return fail('adult');
        if (await limited(db, 'join:' + ip, 30, 3600000)) return fail('slow_down', 429);
        const salt = randomHex(16);
        const hash = await hashPassword(password, salt);
        const { daily } = await settings(db);
        const row = await db.prepare('INSERT INTO users (name,salt,hash,points,streak,claim_day,created,seen) VALUES (?,?,?,?,1,?,?,?) ON CONFLICT(name) DO NOTHING RETURNING id')
          .bind(name, salt, hash, daily, istDay(now), now, now).first();
        return row ? startSession(db, row.id) : fail('name_taken', 409);
      }
      if (await limited(db, 'login:' + ip + ':' + name.toLowerCase(), 8, 900000)) return fail('slow_down', 429);
      const u = await db.prepare('SELECT id,salt,hash FROM users WHERE name=?').bind(name).first();
      if (!u || !same(await hashPassword(password, u.salt), u.hash)) return fail('bad_login', 401);
      return startSession(db, u.id);
    }

    if (!post && route === 'leaders') {
      const top = (await db.prepare('SELECT name,points,guesses,wins FROM users WHERE blocked=0 AND guesses>0 ORDER BY points DESC, id LIMIT 50').all()).results;
      return json({ top });
    }

    if (!post && route === 'chart') {
      const m = MARKETS.find((x) => x.id === new URL(request.url).searchParams.get('m'));
      if (!m) return fail('bad_request');
      const last = timing(m, now).round - 1;
      const rounds = Array.from({ length: 36 }, (_, i) => last - i);
      const d = await ensureDraws(db, rounds.flatMap((r) => [`${m.id}:${r}:0`, `${m.id}:${r}:1`]));
      return json({ rows: rounds.map((r) => ({ at: (r + 1) * m.cycle + m.offset, open: d[`${m.id}:${r}:0`], close: d[`${m.id}:${r}:1`] })) });
    }

    let user = await currentUser(db, request);
    if (!post && route === 'state') {
      const out = { now, rates: RATES, markets: await marketState(db, now), ...(await settings(db)), user: null, bids: [] };
      if (user) {
        await settle(db, user.id, now);
        user = await db.prepare('UPDATE users SET seen=? WHERE id=? RETURNING *').bind(now, user.id).first();
        out.user = publicUser(user, now);
        out.bids = (await db.prepare('SELECT id,market,round,session,type,value,stake,payout,settled,due FROM bids WHERE user_id=? ORDER BY id DESC LIMIT 80').bind(user.id).all()).results;
      }
      return json(out);
    }
    if (!user) return fail('login_needed', 401);

    if (post && route === 'logout') {
      const m = /srs=([a-f0-9]{64})/.exec(request.headers.get('cookie'));
      await db.prepare('DELETE FROM sessions WHERE token=?').bind(await sha(m[1])).run();
      return json({ ok: true }, 200, { 'set-cookie': cookieFor('', 0) });
    }
    if (post && route === 'delete') {
      await removeUser(db, user.id);
      return json({ ok: true }, 200, { 'set-cookie': cookieFor('', 0) });
    }
    if (user.blocked) return fail('blocked', 403);

    if (post && route === 'claim') {
      const { daily } = await settings(db);
      const today = istDay(now);
      const u = await db.prepare('UPDATE users SET points=points+?1, streak=CASE WHEN claim_day=?2-1 THEN streak+1 ELSE 1 END, claim_day=?2 WHERE id=?3 AND claim_day<>?2 RETURNING *').bind(daily, today, user.id).first();
      return u ? json({ ok: true, added: daily, user: publicUser(u, now) }) : fail('already_claimed', 409);
    }
    if (post && route === 'bid') {
      const b = await request.json();
      const m = MARKETS.find((x) => x.id === b.market);
      const list = b.bids;
      if (!m || !Array.isArray(list) || !list.length || list.length > MAX_BIDS) return fail('bad_request');
      const t = timing(m, now);
      if (b.round !== t.round) return fail('round_over', 409);
      if ((await settings(db)).paused) return fail('paused', 409);
      let total = 0;
      for (const x of list) {
        x.value = String(x.value ?? '');
        if (!Object.hasOwn(RATES, x.type) || !validBid(x.type, x.value) || !['open', 'close'].includes(x.session)) return fail('bad_request');
        if (!Number.isInteger(x.stake) || x.stake < MIN_STAKE || x.stake > MAX_STAKE || x.stake % 10) return fail('bad_stake');
        if (needsBoth(x.type)) x.session = 'open';
        if (x.session === 'open' && now >= t.openAt) return fail('open_over', 409);
        total += x.stake;
      }
      if (total > user.points) return fail('low_points', 409);
      const { n } = await db.prepare('SELECT COUNT(*) n FROM bids WHERE user_id=? AND settled=0 AND market=? AND round=?').bind(user.id, m.id, t.round).first();
      if (n + list.length > MAX_BIDS) return fail('max_bids', 409);
      try {
        // One transaction: if any bid would push points below zero, the CHECK undoes all of them.
        await db.batch(list.map((x) => db.prepare('INSERT INTO bids (user_id,market,round,session,type,value,stake,due,created) VALUES (?,?,?,?,?,?,?,?,?)')
          .bind(user.id, m.id, t.round, x.session, x.type, x.value, x.stake, needsBoth(x.type) || x.session === 'close' ? t.closeAt : t.openAt, now)));
      } catch (e) {
        if (/CHECK/i.test(String(e))) return fail('low_points', 409);
        throw e;
      }
      return json({ ok: true, placed: list.length, total });
    }
    return fail('not_found', 404);
  } catch (e) {
    if (e instanceof SyntaxError) return fail('bad_request');
    console.error(e);
    return fail('server', 500);
  }
}
