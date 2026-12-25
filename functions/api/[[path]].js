// SRS Matka API. Points-only: no deposits, withdrawals, transfers or manual credits exist here by design.
const ROUND = 5 * 60 * 1000;
const STAKES = [10, 20, 50, 100, 200];
const MAX_GUESSES = 10;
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
const pannaRate = (v) => ({ 1: 700, 2: 280, 3: 140 })[new Set(v).size];
function payout(g, r) {
  if (g.type === 'single') return g.value === digitOf(r.p1) ? g.stake * 9 : 0;
  if (g.type === 'jodi') return g.value === digitOf(r.p1) + digitOf(r.p2) ? g.stake * 90 : 0;
  return g.value === r.p1 ? g.stake * pannaRate(g.value) : 0;
}

// A result is drawn at random only after its round has ended, so nobody can know or set it in advance.
async function ensureRounds(db, ids) {
  const marks = ids.map(() => '?').join(',');
  const read = async () => (await db.prepare(`SELECT id,p1,p2 FROM rounds WHERE id IN (${marks}) ORDER BY id DESC`).bind(...ids).all()).results;
  let rows = await read();
  if (rows.length < ids.length) {
    const have = new Set(rows.map((r) => r.id));
    await db.batch(ids.filter((i) => !have.has(i)).map((i) => db.prepare('INSERT OR IGNORE INTO rounds VALUES (?,?,?)').bind(i, drawPanna(), drawPanna())));
    rows = await read();
  }
  return rows;
}
async function settle(db, userId, current) {
  const open = (await db.prepare('SELECT * FROM guesses WHERE user_id=? AND settled=0 AND round<?').bind(userId, current).all()).results;
  if (!open.length) return;
  const rounds = new Map((await ensureRounds(db, [...new Set(open.map((g) => g.round))])).map((r) => [r.id, r]));
  await db.batch(open.map((g) => db.prepare('UPDATE guesses SET settled=1, payout=? WHERE id=? AND settled=0').bind(payout(g, rounds.get(g.round)), g.id)));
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
      db.prepare('DELETE FROM guesses WHERE settled=1 AND created<?').bind(old),
      db.prepare('DELETE FROM limits WHERE reset<?').bind(now),
      db.prepare('DELETE FROM sessions WHERE created<?').bind(now - SESSION_DAYS * DAY),
    ]);
    const [totals, today, hours, modes] = await db.batch([
      db.prepare('SELECT COUNT(*) players, COALESCE(SUM(created>=?1),0) joined, COALESCE(SUM(seen>=?1),0) active, COALESCE(SUM(blocked),0) blocked FROM users').bind(dayStart),
      db.prepare('SELECT COUNT(*) guesses, COALESCE(SUM(payout>0),0) wins FROM guesses WHERE created>=?').bind(dayStart),
      db.prepare('SELECT CAST(created/3600000 AS INTEGER) h, COUNT(*) n FROM guesses WHERE created>=? GROUP BY h').bind((Math.floor(now / 3600000) - 23) * 3600000),
      db.prepare('SELECT type, COUNT(*) n FROM guesses WHERE created>=? GROUP BY type').bind(dayStart),
    ]);
    const cur = Math.floor(now / ROUND);
    return json({ now, roundMs: ROUND, totals: totals.results[0], today: today.results[0], hours: hours.results, modes: modes.results,
      results: await ensureRounds(db, Array.from({ length: 24 }, (_, i) => cur - 1 - i)), settings: await settings(db) });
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
const removeUser = (db, id) => db.batch(['DELETE FROM sessions WHERE user_id=?', 'DELETE FROM guesses WHERE user_id=?', 'DELETE FROM users WHERE id=?'].map((q) => db.prepare(q).bind(id)));

export async function onRequest({ request, env, params }) {
  const db = env.DB;
  const route = [].concat(params.path || []).join('/');
  const ip = (await sha('srs' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 16);
  const post = request.method === 'POST';
  try {
    if (post && !(request.headers.get('content-type') || '').startsWith('application/json')) return fail('bad_request', 415);
    if (route.startsWith('admin/')) return await admin(route, request, env, db, ip);

    const now = Date.now();
    const current = Math.floor(now / ROUND);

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

    let user = await currentUser(db, request);
    if (!post && route === 'state') {
      const results = await ensureRounds(db, Array.from({ length: 24 }, (_, i) => current - 1 - i));
      const out = { now, roundMs: ROUND, results, ...(await settings(db)), user: null, guesses: [] };
      if (user) {
        await settle(db, user.id, current);
        user = await db.prepare('UPDATE users SET seen=? WHERE id=? RETURNING *').bind(now, user.id).first();
        out.user = publicUser(user, now);
        out.guesses = (await db.prepare('SELECT id,round,type,value,stake,payout,settled FROM guesses WHERE user_id=? ORDER BY id DESC LIMIT 40').bind(user.id).all()).results;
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
    if (post && route === 'guess') {
      const b = await request.json();
      const shape = { single: /^\d$/, jodi: /^\d\d$/, panna: /^\d{3}$/ }[b.type];
      let value = String(b.value ?? '');
      if (!shape || !shape.test(value) || !STAKES.includes(b.stake)) return fail('bad_request');
      if (b.round !== current) return fail('round_over', 409);
      if ((await settings(db)).paused) return fail('paused', 409);
      if (b.type === 'panna') value = sortPanna([...value].map(Number));
      // The check and the insert are one statement, so parallel taps can't overspend.
      const g = await db.prepare(`INSERT INTO guesses (user_id,round,type,value,stake,created)
        SELECT id,?2,?3,?4,?5,?6 FROM users WHERE id=?1 AND points>=?5 AND (SELECT COUNT(*) FROM guesses WHERE user_id=?1 AND settled=0 AND round=?2)<?7
        RETURNING id,round,type,value,stake,payout,settled`).bind(user.id, current, b.type, value, b.stake, now, MAX_GUESSES).first();
      if (!g) return fail(user.points < b.stake ? 'low_points' : 'max_guesses', 409);
      const u = await db.prepare('SELECT * FROM users WHERE id=?').bind(user.id).first();
      return json({ ok: true, guess: g, user: publicUser(u, now) });
    }
    return fail('not_found', 404);
  } catch (e) {
    if (e instanceof SyntaxError) return fail('bad_request');
    console.error(e);
    return fail('server', 500);
  }
}
