/* Ladder v5 (owner 12-19): one open league. A registered career deck (worker/v1/ladder.js putDeck) gets a public deck id and an Elo score.
   Anyone can challenge any deck: the game runs on the player's device (src/engine/uladder/05_lad5.js l5Play); the server only issues a
   one-use challenge ticket, checks the result is plausible and moves both scores (rules: src/core/lad5.mjs).
   Week: Monday 00:00 to Sunday 23:59 KST. The first request of a new week closes the old one (no cron needed): top 10 kept, #1 gets a title,
   every score moves halfway back to 1000. Public answers carry the public deck id (pub) and the nickname only, never the account id.
     GET  /api/v1/l5/board · /l5/deck/:pub · /l5/search?q= · /l5/hist[?week=] · /l5/snap/:week/:rank   (public)
     GET  /api/v1/l5/me[?since=ms] · /l5/game/:id   POST /l5/match · /l5/plan {plan} · /l5/result {ticket, sa, sb, inn, la, lb, eng, box, sum} · /l5/report {pub, why}
     GET  /api/v1/admin/l5/reports   (admin; hide with the existing PUT admin/hide)
   v6 (owner 12-19): no direct challenge (POST /l5/challenge and GET /l5/rec answer 410); POST /l5/match picks the opponent on the server
   (l5MatchPick: score window, recent opponents, same save, hidden and reported decks left out) and returns the ticket with both decks and the seed.
   Both decks are kept by hash (l5_decks) and a short summary per game (l5_gx), so a finished game can be computed again (GET /l5/game/:id).
   A week's board counts every deck that played that week, defence games included (owner 12-19: a good deck can climb without playing). */
import { L5_V, L5_START, L5_TOP, L5_TICKET_MS, L5_GAP_MS, L5_REPEAT_MS, L5_AX, l5Week, l5WeekRange, l5Delta, l5Plaus, l5Res, l5Expect,
  l5Cap, l5PlanSum, l5Desc, l5PubOk, l5Axes, l5Tops, l5Top, l5Pct, l5Value, l5Tags, l5Scout, l5Aces, l5Trail,
  L5_RECENT_N, L5_POOL_N, l5MatchPick, l5StepText, l5DeckPlan, l5SumClean, l5Hash32 } from '../../src/core/lad5.mjs';
import { CUP_CAP_WON, cupValidate, cupEntryHash } from '../../src/core/cup.mjs';
import { json, err, readJson, qInt } from './http.js';
import { PID } from './auth.js';
import { publicDeck } from './deck-public.js';

export const L5_SQL = [
  `CREATE TABLE IF NOT EXISTS l5_rate (player_id TEXT PRIMARY KEY, pub TEXT NOT NULL UNIQUE, score INTEGER NOT NULL DEFAULT 1000, week INTEGER NOT NULL,
    w INTEGER NOT NULL DEFAULT 0, l INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL DEFAULT 0, att INTEGER NOT NULL DEFAULT 0,
    cw INTEGER NOT NULL DEFAULT 0, cl INTEGER NOT NULL DEFAULT 0, ct INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, best_streak INTEGER NOT NULL DEFAULT 0,
    cb INTEGER NOT NULL DEFAULT 0, tw INTEGER NOT NULL DEFAULT 0, tl INTEGER NOT NULL DEFAULT 0, tt INTEGER NOT NULL DEFAULT 0,
    peak INTEGER NOT NULL DEFAULT 1000, best_rank INTEGER, titles INTEGER NOT NULL DEFAULT 0,
    ax TEXT, ovr INTEGER NOT NULL DEFAULT 0, pay INTEGER NOT NULL DEFAULT 0, src TEXT, aces TEXT, last_play INTEGER NOT NULL DEFAULT 0,
    created INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID`,
  'CREATE INDEX IF NOT EXISTS l5_rate_board ON l5_rate (week, score)',
  'CREATE TABLE IF NOT EXISTS l5_tickets (id TEXT PRIMARY KEY, player_id TEXT NOT NULL, opp TEXT NOT NULL, ha TEXT, hb TEXT, created INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS l5_tickets_player ON l5_tickets (player_id)',
  `CREATE TABLE IF NOT EXISTS l5_games (id INTEGER PRIMARY KEY AUTOINCREMENT, a TEXT NOT NULL, b TEXT NOT NULL, week INTEGER NOT NULL, sa INTEGER NOT NULL, sb INTEGER NOT NULL,
    inn INTEGER NOT NULL, res REAL NOT NULL, da INTEGER NOT NULL, db INTEGER NOT NULL, top INTEGER NOT NULL DEFAULT 0, cb INTEGER NOT NULL DEFAULT 0,
    ha TEXT, hb TEXT, eng TEXT, seed TEXT, v INTEGER, at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS l5_games_a ON l5_games (a, at)',
  'CREATE INDEX IF NOT EXISTS l5_games_b ON l5_games (b, at)',
  `CREATE TABLE IF NOT EXISTS l5_weeks (week INTEGER NOT NULL, rank INTEGER NOT NULL, player_id TEXT NOT NULL, pub TEXT NOT NULL, nickname TEXT, name TEXT, club TEXT,
    score INTEGER, w INTEGER, l INTEGER, t INTEGER, body TEXT, at INTEGER NOT NULL, PRIMARY KEY (week, rank)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS l5_ace (player_id TEXT NOT NULL, id INTEGER NOT NULL, ab INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0, hr INTEGER NOT NULL DEFAULT 0,
    outs INTEGER NOT NULL DEFAULT 0, er INTEGER NOT NULL DEFAULT 0, so INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player_id, id)) WITHOUT ROWID`,
  'CREATE TABLE IF NOT EXISTS l5_reports (target TEXT NOT NULL, reporter TEXT NOT NULL, why TEXT, at INTEGER NOT NULL, PRIMARY KEY (target, reporter)) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS l5_decks (h TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS l5_gx (id INTEGER PRIMARY KEY, sum TEXT)',
  'CREATE INDEX IF NOT EXISTS l5_rate_order ON l5_rate (week, score DESC, created, player_id)', /* 12-19: the full weekly table pages in board order */
];
export const l5Statements = () => L5_SQL.slice();
export const L5_KEEP_MS = 28 * 864e5, L5_HIST_N = 30, L5_DIST_MS = 300e3, L5_SEED_N = 200;
const CAS = db => db.prepare("INSERT INTO meta (k, v) SELECT '_cas', NULL WHERE changes() = 0");
const isCas = e => /NOT NULL constraint failed: meta\.v/i.test(String(e && e.message));
let ready = false, seeded = false, distM = null;
export function _l5Reset() { ready = false; seeded = false; distM = null; }
export const l5DistReset = () => { distM = null; };
export async function ensureL5(db) {
  if (ready) return true;
  try { await db.batch(L5_SQL.map(q => db.prepare(q))); ready = true; } catch (e) { ready = false; }
  return ready;
}
const hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');
export const newPub = () => 'd' + hex(crypto.getRandomValues(new Uint8Array(6)));
const newTicket = () => 't' + hex(crypto.getRandomValues(new Uint8Array(12)));
const parse = s => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
const CLUB_K = ['city', 'nick', 'code', 'hue'];
const clubOf = c => { const x = parse(typeof c === 'string' ? c : JSON.stringify(c || null)) || {}; const o = {}; for (const k of CLUB_K) if (typeof x[k] === 'string' || typeof x[k] === 'number') o[k] = typeof x[k] === 'string' ? x[k].slice(0, 24) : x[k];
  if (Array.isArray(x.pal)) o.pal = x.pal.slice(0, 4).filter(c => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c)); return o; };

/* deck facts stored next to the score (kept small: the board and the percentiles read only these) */
export function deckFacts(e, b) {
  const ax = l5Axes(e), cap = l5Cap(e), aces = l5Aces(e);
  const src = { seasons: e.seasons | 0, year: e.year | 0, rs: b && b.rs ? 1 : 0, edited: 0, diff: ['easy', 'norm', 'hard'].includes(e.diff) ? e.diff : '' }; /* edited saves never get here (deckGuard 403) */
  return { ax: ax ? JSON.stringify(ax) : null, ovr: e.ovr && typeof e.ovr === 'object' ? (e.ovr.t | 0) : 0, pay: cap.known ? cap.pay : 0, src: JSON.stringify(src), aces: JSON.stringify(aces) };
}
/* register or refresh the deck's row (score kept). New rows: 1000, or 1000 + 25 x the old tier for a deck carried over from the tier ladder */
export function rateStmts(db, pid, e, b, now, tier) {
  const f = deckFacts(e, b), cur = l5Week(now), aces = parse(f.aces) || {};
  return [
    db.prepare(`INSERT INTO l5_rate (player_id, pub, score, peak, week, ax, ovr, pay, src, aces, created, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (player_id) DO UPDATE SET ax = excluded.ax, ovr = excluded.ovr, pay = excluded.pay, src = excluded.src, aces = excluded.aces, at = excluded.at`)
      .bind(pid, newPub(), L5_START + 25 * (tier | 0), L5_START + 25 * (tier | 0), cur, f.ax, f.ovr, f.pay, f.src, f.aces, now, now),
    db.prepare(`DELETE FROM l5_ace WHERE player_id = ? AND id NOT IN (?, ?)`).bind(pid, aces.b ?? -1, aces.p ?? -1),
  ];
}
/* carry the tier-ladder decks over (a few hundred per request until done; RNG-free, idempotent: only decks without a row) */
async function seed(db, now) {
  if (seeded) return;
  const done = await db.prepare("SELECT v FROM meta WHERE k = 'l5_seed'").first();
  if (done) { seeded = true; return; }
  const rows = (await db.prepare('SELECT d.player_id, d.tier, d.body, d.created FROM decks d LEFT JOIN l5_rate r ON r.player_id = d.player_id WHERE r.player_id IS NULL LIMIT ?').bind(L5_SEED_N).all()).results || [];
  const st = [];
  for (const r of rows) { const e = parse(r.body); if (!e) continue; const [ins, del] = rateStmts(db, r.player_id, e, null, now, r.tier); st.push(ins, del); }
  if (rows.length < L5_SEED_N) st.push(db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('l5_seed', '1')"));
  if (st.length) await db.batch(st);
  if (rows.length < L5_SEED_N) seeded = true;
}
/* lazy weekly close: compare-and-set on meta.l5_week, so exactly one request closes a week even when many arrive together */
export async function l5Tick(db, now) {
  const cur = l5Week(now);
  const r = await db.prepare("SELECT v FROM meta WHERE k = 'l5_week'").first();
  if (!r) await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('l5_week', ?)").bind(String(cur)).run();
  else if (+r.v < cur) await closeWeek(db, +r.v, cur, now);
  await seed(db, now);
  return cur;
}
async function closeWeek(db, old, cur, now) {
  const div = 2 ** Math.min(10, cur - old); /* one halving per week passed */
  const order = 'r.score DESC, r.created ASC, r.player_id ASC';
  try {
    await db.batch([
      db.prepare("UPDATE meta SET v = ? WHERE k = 'l5_week' AND v = ?").bind(String(cur), String(old)), CAS(db),
      db.prepare(`INSERT OR IGNORE INTO l5_weeks (week, rank, player_id, pub, nickname, name, club, score, w, l, t, body, at)
        SELECT ?, ROW_NUMBER() OVER (ORDER BY ${order}), r.player_id, r.pub, p.nickname, d.name, json_extract(d.body, '$.club'), r.score, r.w, r.l, r.t, d.body, ?
        FROM l5_rate r JOIN decks d ON d.player_id = r.player_id JOIN players p ON p.id = r.player_id
        WHERE r.week = ? AND (r.w + r.l + r.t) > 0 AND p.hidden = 0 ORDER BY ${order} LIMIT ?`).bind(old, now, old, L5_TOP),
      db.prepare('UPDATE l5_rate SET titles = titles + 1 WHERE player_id = (SELECT player_id FROM l5_weeks WHERE week = ? AND rank = 1)').bind(old),
      db.prepare('UPDATE l5_rate SET best_rank = MIN(COALESCE(best_rank, 999), (SELECT rank FROM l5_weeks k WHERE k.week = ? AND k.player_id = l5_rate.player_id)) WHERE player_id IN (SELECT player_id FROM l5_weeks WHERE week = ?)').bind(old, old),
      db.prepare('UPDATE l5_rate SET score = CAST(ROUND(? + (score - ?) * 1.0 / ?) AS INTEGER), week = ?, w = 0, l = 0, t = 0, att = 0 WHERE week < ?').bind(L5_START, L5_START, div, cur, cur),
      db.prepare('DELETE FROM l5_tickets WHERE created < ?').bind(now - L5_TICKET_MS),
      db.prepare('DELETE FROM l5_games WHERE at < ?').bind(now - L5_KEEP_MS),
      db.prepare('DELETE FROM l5_gx WHERE id NOT IN (SELECT id FROM l5_games)'),
      db.prepare('DELETE FROM l5_decks WHERE at < ? AND h NOT IN (SELECT ha FROM l5_games WHERE ha IS NOT NULL UNION SELECT hb FROM l5_games WHERE hb IS NOT NULL)').bind(now - L5_KEEP_MS),
    ]);
  } catch (e) { if (!isCas(e)) throw e; }
}
/* distributions of every registered (not hidden) deck: one sorted list per axis plus deck OVR. Cached 5 minutes per isolate */
async function dist(db, now) {
  if (distM && now - distM.at >= 0 && now - distM.at < L5_DIST_MS) return distM.d;
  const rows = (await db.prepare('SELECT r.ax, r.ovr FROM l5_rate r JOIN decks d ON d.player_id = r.player_id JOIN players p ON p.id = r.player_id WHERE p.hidden = 0 AND r.ax IS NOT NULL').all()).results || [];
  const d = { n: 0, ovr: [] }; for (const [k] of L5_AX) d[k] = [];
  for (const r of rows) { const a = parse(r.ax); if (!a) continue; d.n++; d.ovr.push(+r.ovr || 0); for (const [k] of L5_AX) d[k].push(+a[k] || 0); }
  for (const k in d) if (Array.isArray(d[k])) d[k].sort((x, y) => x - y);
  distM = { at: now, d }; return d;
}
/* scouting view of one row against the distribution */
export function scoutOf(r, D) {
  const ax = parse(r.ax); if (!ax) return { tags: [], tops: null };
  const tops = l5Tops(ax, D), str = l5Top(l5Pct(+r.ovr || 0, D.ovr)), val = l5Value(str, +r.pay || 0, CUP_CAP_WON);
  return { ax, tops, str, val, tags: l5Tags(tops, val), scout: l5Scout(tops), n: D.n };
}
const BOARD_COLS = 'r.player_id, r.pub, r.score, r.w, r.l, r.t, r.streak, r.ax, r.ovr, r.pay, r.titles, p.nickname, d.name, json_extract(d.body, \'$.club\') AS club';
const BOARD_FROM = 'FROM l5_rate r JOIN decks d ON d.player_id = r.player_id JOIN players p ON p.id = r.player_id';
const ORDER = 'r.score DESC, r.created ASC, r.player_id ASC';
const PLAYED = '(r.w + r.l + r.t) > 0'; /* v6: attack or defence games this week */
const played = r => !!r && ((r.w | 0) + (r.l | 0) + (r.t | 0)) > 0;
/* a public row: no account id */
const rowOut = (r, D, rank) => { const s = D ? scoutOf(r, D) : null; return Object.assign({ pub: r.pub, nickname: r.nickname, name: r.name, club: clubOf(r.club), score: r.score, w: r.w, l: r.l, t: r.t, ovr: r.ovr }, rank ? { rank } : {}, s ? { tags: s.tags } : {}); };
/* 12-19 (owner "쭉 떠야지 1위부터"): the weekly table ranks every registered, visible deck by score (ties: older row, then id), games
   this week or not. The weekly title still goes only to a deck with a game this week (closeWeek keeps PLAYED). */
async function rankOf(db, cur, r) {
  if (!r) return null;
  const x = await db.prepare(`SELECT COUNT(*) AS n ${BOARD_FROM} WHERE r.week = ? AND p.hidden = 0 AND (r.score > ? OR (r.score = ? AND (r.created < ? OR (r.created = ? AND r.player_id < ?))))`)
    .bind(cur, r.score, r.score, r.created, r.created, r.player_id).first();
  return (x ? x.n : 0) + 1;
}
export const L5_PAGE = 50;
async function board(url, db, now) {
  const cur = await l5Tick(db, now), D = await dist(db, now), w = l5WeekRange(cur);
  const all = await db.prepare(`SELECT COUNT(*) AS n ${BOARD_FROM} WHERE r.week = ? AND p.hidden = 0`).bind(cur).first(), total = all ? all.n : 0;
  const pages = Math.max(1, Math.ceil(total / L5_PAGE)), page = Math.min(pages, Math.max(1, parseInt((url && url.searchParams.get('page')) || '1', 10) || 1)), off = (page - 1) * L5_PAGE;
  const rows = (await db.prepare(`SELECT ${BOARD_COLS} ${BOARD_FROM} WHERE r.week = ? AND p.hidden = 0 ORDER BY ${ORDER} LIMIT ? OFFSET ?`).bind(cur, L5_PAGE, off).all()).results || [];
  const last = await lastTen(db, rows.map(r => r.player_id));
  const top = rows.map((r, i) => Object.assign(rowOut(r, D, off + i + 1), { streak: r.streak | 0, last10: last.get(r.player_id) || [] }));
  const n = await db.prepare(`SELECT COUNT(*) AS n ${BOARD_FROM} WHERE r.week = ? AND ${PLAYED} AND p.hidden = 0`).bind(cur).first();
  const champ = await db.prepare('SELECT week, pub, nickname, name, club, score, w, l, t FROM l5_weeks WHERE rank = 1 ORDER BY week DESC LIMIT 1').first();
  /* top = this page of the full table (absolute ranks); n = decks with a game this week (title candidates); total = ranked decks */
  return json(200, { ok: true, week: cur, label: w.label, ends: w.end, n: n ? n.n : 0, decks: D.n, total, page, pages, per: L5_PAGE, top, champ: champ ? histOut(champ) : null });
}
const histOut = r => ({ week: r.week, label: l5WeekRange(r.week).label, year: l5WeekRange(r.week).year, rank: r.rank, pub: r.pub, nickname: r.nickname, name: r.name, club: clubOf(r.club), score: r.score, w: r.w, l: r.l, t: r.t });
async function hist(url, db, now) {
  await l5Tick(db, now);
  if (url.searchParams.has('week')) {
    const wk = qInt(url.searchParams.get('week'), 0, 0, 1e6);
    const rows = (await db.prepare('SELECT week, rank, pub, nickname, name, club, score, w, l, t FROM l5_weeks WHERE week = ? ORDER BY rank').bind(wk).all()).results || [];
    return json(200, { ok: true, week: wk, label: l5WeekRange(wk).label, top: rows.map(histOut) });
  }
  const rows = (await db.prepare('SELECT week, rank, pub, nickname, name, club, score, w, l, t FROM l5_weeks WHERE rank = 1 ORDER BY week DESC LIMIT ?').bind(L5_HIST_N).all()).results || [];
  return json(200, { ok: true, champs: rows.map(histOut) });
}
async function snap(db, now, wk, rank) {
  await l5Tick(db, now);
  const r = await db.prepare('SELECT week, rank, pub, nickname, name, club, score, w, l, t, body FROM l5_weeks WHERE week = ? AND rank = ?').bind(wk, rank).first();
  if (!r) return err(404, 'not_found');
  const e = parse(r.body);
  return json(200, Object.assign({ ok: true }, histOut(r), { desc: e ? l5Desc(e.desc) : '', plan: l5PlanSum(e && e.plan), e: publicDeck(e) }));
}
/* recent games of one deck (both roles), newest first */
async function recent(db, pid, n) {
  const rows = (await db.prepare(`SELECT g.id, g.a, g.b, g.sa, g.sb, g.inn, g.res, g.da, g.db, g.at, ra.pub AS pa, rb.pub AS pb, pa.nickname AS na, pb.nickname AS nb, da.name AS ka, db2.name AS kb
    FROM l5_games g LEFT JOIN l5_rate ra ON ra.player_id = g.a LEFT JOIN l5_rate rb ON rb.player_id = g.b LEFT JOIN players pa ON pa.id = g.a LEFT JOIN players pb ON pb.id = g.b
    LEFT JOIN decks da ON da.player_id = g.a LEFT JOIN decks db2 ON db2.player_id = g.b
    WHERE g.id IN (SELECT id FROM l5_games WHERE a = ? UNION ALL SELECT id FROM l5_games WHERE b = ?) ORDER BY g.id DESC LIMIT ?`).bind(pid, pid, n).all()).results || [];
  return rows.map(g => { const me = g.a === pid; const res = me ? g.res : 1 - g.res;
    return { id: g.id, at: g.at, role: me ? 'a' : 'b', r: res === 1 ? 'W' : res === 0 ? 'L' : 'T', my: me ? g.sa : g.sb, op: me ? g.sb : g.sa, inn: g.inn, d: me ? g.da : g.db,
      opp: { pub: me ? g.pb : g.pa, nickname: (me ? g.nb : g.na) || null, name: (me ? g.kb : g.ka) || null } }; });
}
const aceLine = (p, s, kind) => { if (!p) return null; const o = { id: p.id, name: p.name, pos: p.pos, age: p.age };
  if (kind === 'b') Object.assign(o, { ab: s ? s.ab : 0, h: s ? s.h : 0, hr: s ? s.hr : 0, avg: s && s.ab ? Math.round(s.h / s.ab * 1000) / 1000 : null });
  else Object.assign(o, { ip: s ? Math.floor(s.outs / 3) + (s.outs % 3) / 10 : 0, so: s ? s.so : 0, era: s && s.outs ? Math.round(s.er * 27 / s.outs * 100) / 100 : null });
  return o; };
/* the public deck page */
async function deckPage(db, now, pub) {
  if (!l5PubOk(pub)) return err(400, 'bad_json');
  const cur = await l5Tick(db, now), D = await dist(db, now);
  const r = await db.prepare(`SELECT r.*, p.nickname, d.name, d.body, d.at AS deck_at ${BOARD_FROM} WHERE r.pub = ? AND p.hidden = 0`).bind(pub).first();
  if (!r) return err(404, 'not_found');
  const e = parse(r.body); if (!e) return err(404, 'not_found');
  const s = scoutOf(r, D), aces = parse(r.aces) || {}, src = parse(r.src) || {};
  const st = new Map(((await db.prepare('SELECT id, ab, h, hr, outs, er, so FROM l5_ace WHERE player_id = ?').bind(r.player_id).all()).results || []).map(x => [x.id, x]));
  const P = new Map((e.P || []).map(p => [p.id, p]));
  return json(200, { ok: true, pub: r.pub, nickname: r.nickname, name: r.name, desc: l5Desc(e.desc), club: clubOf(e.club), year: e.year | 0, at: r.deck_at,
    score: r.score, rank: await rankOf(db, cur, r), best_rank: r.best_rank, titles: r.titles, peak: r.peak,
    week: { w: r.w, l: r.l, t: r.t }, career: { w: r.cw, l: r.cl, t: r.ct }, vs_top: { w: r.tw, l: r.tl, t: r.tt }, best_streak: r.best_streak, comeback: r.cb,
    recent: (await recent(db, r.player_id, 10)).map(g => g.r),
    axes: s.ax, tops: s.tops, str: s.str, tags: s.tags, scout: s.scout, value: s.val, decks: D.n, pay: r.pay, cap: CUP_CAP_WON,
    aces: { b: aceLine(P.get(aces.b), st.get(aces.b), 'b'), p: aceLine(P.get(aces.p), st.get(aces.p), 'p') },
    src: { seasons: src.seasons | 0, year: src.year | 0, rs: !!src.rs, edited: false, diff: ['easy', 'norm', 'hard'].includes(src.diff) ? src.diff : '' }, plan: l5PlanSum(e.plan), e: publicDeck(e) });
}
async function search(url, db, now) {
  const q = String(url.searchParams.get('q') || '').replace(/[%_\\]/g, '').trim().slice(0, 20);
  if (q.length < 1) return json(200, { ok: true, decks: [] });
  const cur = await l5Tick(db, now), D = await dist(db, now);
  const rows = (await db.prepare(`SELECT ${BOARD_COLS} ${BOARD_FROM} WHERE p.hidden = 0 AND (d.name LIKE ? OR p.nickname LIKE ?) ORDER BY ${ORDER} LIMIT 10`).bind('%' + q + '%', '%' + q + '%').all()).results || [];
  return json(200, { ok: true, week: cur, decks: rows.map(r => rowOut(r, D)) });
}
async function mine(db, pid) { return db.prepare(`SELECT r.*, d.name, d.body FROM l5_rate r LEFT JOIN decks d ON d.player_id = r.player_id WHERE r.player_id = ?`).bind(pid).first(); }
async function meView(url, db, me, now) {
  const cur = await l5Tick(db, now), D = await dist(db, now), r = await mine(db, me.id), w = l5WeekRange(cur);
  if (!r || !r.body) return json(200, { ok: true, week: cur, label: w.label, deck: null, score: r ? r.score : null, pub: r ? r.pub : null });
  const s = scoutOf(r, D), e = parse(r.body) || {};
  /* v6: this week's attack and defence records apart (wins, losses, ties, score change), and defence games since the screen last looked */
  const sides = {}; for (const [k, col, dcol] of [['att', 'a', 'da'], ['def', 'b', 'db']]) {
    const x = await db.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN res = ? THEN 1 ELSE 0 END) AS w, SUM(CASE WHEN res = ? THEN 1 ELSE 0 END) AS l, SUM(CASE WHEN res = 0.5 THEN 1 ELSE 0 END) AS t, SUM(${dcol}) AS d FROM l5_games WHERE ${col} = ? AND week = ?`)
      .bind(k === 'att' ? 1 : 0, k === 'att' ? 0 : 1, me.id, cur).first() || {};
    sides[k] = { n: x.n | 0, w: x.w | 0, l: x.l | 0, t: x.t | 0, d: x.d | 0 }; }
  const since = qInt(url.searchParams.get('since'), 0, 0, 9e15); let away = null;
  if (since > 0) { const x = await db.prepare('SELECT COUNT(*) AS n, SUM(CASE WHEN res = 0 THEN 1 ELSE 0 END) AS w, SUM(CASE WHEN res = 1 THEN 1 ELSE 0 END) AS l, SUM(CASE WHEN res = 0.5 THEN 1 ELSE 0 END) AS t, SUM(db) AS d FROM l5_games WHERE b = ? AND at > ?').bind(me.id, since).first() || {};
    if (x.n) away = { n: x.n | 0, w: x.w | 0, l: x.l | 0, t: x.t | 0, d: x.d | 0 }; }
  return json(200, { ok: true, week: cur, label: w.label, ends: w.end, deck: { name: r.name, desc: l5Desc(e.desc), ovr: r.ovr, pay: r.pay, cap: CUP_CAP_WON },
    pub: r.pub, score: r.score, rank: await rankOf(db, cur, r), best_rank: r.best_rank, titles: r.titles, peak: r.peak, week_rec: { w: r.w, l: r.l, t: r.t, att: r.att },
    career: { w: r.cw, l: r.cl, t: r.ct }, sides, away, streak: r.streak | 0, axes: s.ax, tops: s.tops, tags: s.tags, scout: s.scout || '', value: s.val || null, decks: D.n | 0,
    games: await recent(db, me.id, 20), gap: L5_GAP_MS, next: Math.max(0, r.last_play + L5_GAP_MS - now), plan: l5PlanSum(e.plan), e: simDeck(e), at: now });
}
/* last ten results (W/L/T, newest first) of several decks, both roles, from one query */
async function lastTen(db, pids) {
  const out = new Map(); if (!pids.length) return out; const q = pids.map(() => '?').join(',');
  const rows = (await db.prepare(`SELECT a, b, res FROM l5_games WHERE a IN (${q}) OR b IN (${q}) ORDER BY id DESC LIMIT 2000`).bind(...pids, ...pids).all()).results || [];
  const set = new Set(pids); for (const g of rows) for (const [pid, r] of [[g.a, g.res], [g.b, 1 - g.res]]) { if (!set.has(pid)) continue; const L = out.get(pid) || []; if (L.length < 10) L.push(r === 1 ? 'W' : r === 0 ? 'L' : 'T'); out.set(pid, L); }
  return out;
}
/* the deck sent for the game: public fields plus what the engine reads (chemistry, salaries, plan, two-way) */
export function simDeck(e) {
  const x = publicDeck(e); if (!x) return null;
  const src = new Map((e.P || []).map(p => [p.id, p]));
  for (const p of x.P) { const o = src.get(p.id) || {}; if (typeof o.chem === 'number' && isFinite(o.chem)) p.chem = o.chem;
    if (o.tw && o.tw.m === 'two' && o.tw.r && typeof o.tw.r === 'object') { const r = {}; for (const k of ['con', 'pow', 'eye', 'spd', 'def', 'vit']) if (typeof o.tw.r[k] === 'number') r[k] = o.tw.r[k]; p.tw = { m: 'two', r, pos: typeof o.tw.pos === 'string' ? o.tw.pos.slice(0, 3) : 'DH' }; } }
  for (const k of ['pay', 'payRef', 'capRef']) if (typeof e[k] === 'number' && isFinite(e[k])) x[k] = e[k];
  const ids = new Set(x.P.map(p => p.id));
  if (Array.isArray(e.twDH)) x.twDH = e.twDH.filter(id => ids.has(id)).slice(0, 3);
  if (e.plan && typeof e.plan === 'object') x.plan = e.plan; /* cleaned at registration (l5PlanClean) */
  if (typeof e.h === 'string') x.h = e.h.slice(0, 40); x.l5 = e.l5 | 0; x.desc = l5Desc(e.desc);
  return x;
}
/* one deck kept by hash for replays; the key is the deck's own hash (cupEntryHash), or a hash of the body when it has none */
const deckKey = (e, h) => String(h || (e && e.h) || ('x' + l5Hash32(JSON.stringify(e || null)).toString(16))).slice(0, 40);
const keepDeck = (db, h, sd, now) => db.prepare('INSERT INTO l5_decks (h, body, at) VALUES (?, ?, ?) ON CONFLICT (h) DO UPDATE SET at = excluded.at').bind(h, JSON.stringify(sd), now);
/* v6 match: the server chooses the opponent near my score and hands out the ticket with both decks and the seed */
export async function matchFor(db, me, now, ticketId) {
  const cur = await l5Tick(db, now), my = await mine(db, me.id);
  if (!my || !my.body) return err(409, 'no_deck', { errors: ['먼저 내 덱을 등록해 주세요.'] });
  const recentRows = (await db.prepare('SELECT a, b FROM l5_games WHERE a = ? OR b = ? ORDER BY id DESC LIMIT ?').bind(me.id, me.id, L5_RECENT_N).all()).results || [];
  const recentK = recentRows.map(g => (g.a === me.id ? g.b : g.a));
  const meP = await db.prepare('SELECT wid FROM players WHERE id = ?').bind(me.id).first(), wid = meP && meP.wid ? meP.wid : '';
  const rows = ((await db.prepare(`SELECT r.player_id AS k, r.pub, r.score, p.hidden, p.wid, (SELECT COUNT(*) FROM l5_reports x WHERE x.target = r.player_id) AS reports,
      (SELECT COUNT(*) FROM l5_reports y WHERE y.target = r.player_id AND y.reporter = ?) AS byMe ${BOARD_FROM} WHERE r.player_id != ? AND p.hidden = 0 ORDER BY ABS(r.score - ?) ASC, r.pub ASC LIMIT ?`)
    .bind(me.id, me.id, my.score, L5_POOL_N).all()).results || []).map(r => Object.assign(r, { same: !!(wid && r.wid === wid), byMe: (r.byMe | 0) > 0 }));
  const id = ticketId || newTicket(), pick = l5MatchPick(rows, { k: me.id, score: my.score, recent: recentK }, id);
  if (!pick) return err(409, 'no_opp', { errors: ['지금은 맞붙을 덱이 없습니다. 다른 단장이 덱을 올리면 다시 시도해 주세요.'] });
  const o = await db.prepare(`SELECT r.player_id, r.pub, r.score, p.nickname, d.name, d.body, d.h ${BOARD_FROM} WHERE r.player_id = ? AND p.hidden = 0`).bind(pick.row.k).first();
  if (!o) return err(409, 'no_opp', { errors: ['상대를 찾지 못했습니다. 다시 시도해 주세요.'] });
  return issue(db, me, my, o, now, cur, id, { step: pick.step, n: pick.n, text: l5StepText(pick.step), relaxed: pick.relaxed });
}
/* tests only (not routed): a ticket against a named deck, so the score rules can be checked against a known opponent */
export async function _l5TicketVs(db, meId, pub, now) {
  const cur = await l5Tick(db, now), my = await mine(db, meId), o = await db.prepare(`SELECT r.player_id, r.pub, r.score, p.nickname, d.name, d.body, d.h ${BOARD_FROM} WHERE r.pub = ?`).bind(pub).first();
  if (!my || !o) return null; const r = await issue(db, { id: meId }, my, o, now, cur, newTicket(), null); return r.json();
}
async function issue(db, me, my, o, now, cur, id, match) {
  const e = parse(o.body), sd = e ? simDeck(e) : null; if (!sd) return err(404, 'not_found');
  const myE = parse(my.body), msd = simDeck(myE), n = await pairCount(db, me.id, o.player_id, now), ha = deckKey(myE), hb = deckKey(e, o.h);
  await db.batch([db.prepare('DELETE FROM l5_tickets WHERE player_id = ?').bind(me.id),
    db.prepare('INSERT INTO l5_tickets (id, player_id, opp, ha, hb, created) VALUES (?, ?, ?, ?, ?, ?)').bind(id, me.id, o.player_id, ha, hb, now),
    keepDeck(db, ha, msd, now), keepDeck(db, hb, sd, now)]);
  const win = l5Delta(my.score, o.score, 1, n), lose = l5Delta(my.score, o.score, 0, n);
  return json(200, { ok: true, ticket: id, seed: id, week: cur, expires: now + L5_TICKET_MS, me: { score: my.score, pub: my.pub, name: my.name }, opp: { pub: o.pub, nickname: o.nickname, name: o.name, score: o.score },
    exp: Math.round(l5Expect(my.score, o.score) * 1000) / 1000, win: win.a, lose: lose.a, repeat: n, match, e: sd, mine: msd }); /* mine: the registered deck plays, not today's roster */
}
/* v6 ladder plan: edit the registered deck's plan only (never the career). Same salary cap gate as registration */
async function planSet(req, db, me, now) {
  const { body: b, error } = await readJson(req, 24 * 1024); if (error) return err(400, error);
  if (!b.plan || typeof b.plan !== 'object') return err(400, 'bad_json');
  await l5Tick(db, now);
  const d = await db.prepare('SELECT body FROM decks WHERE player_id = ?').bind(me.id).first(), e = d ? parse(d.body) : null;
  if (!e) return err(409, 'no_deck', { errors: ['먼저 내 덱을 등록해 주세요.'] });
  const x = l5DeckPlan(e, b.plan); if (!x) return err(400, 'bad_deck');
  const v = cupValidate(x, {}); if (!v.ok) return err(400, 'bad_deck', { errors: v.errors.map(z => z.msg) });
  const c = l5Cap(x); if (!c.ok) return err(400, c.known ? 'over_cap' : 'no_pay', { errors: [c.known ? `1군 연봉 합계가 샐러리캡보다 ${Math.round(c.over).toLocaleString('ko-KR')}만 원 많습니다.` : '연봉 기록이 없는 덱입니다.'], cap: { pay: c.pay, cap: c.cap, over: c.over } });
  x.h = cupEntryHash(x); const body = JSON.stringify(x), f = deckFacts(x, null);
  await db.batch([db.prepare('UPDATE decks SET h = ?, body = ?, bytes = ?, at = ? WHERE player_id = ?').bind(x.h, body, body.length, now, me.id),
    db.prepare('UPDATE l5_rate SET ax = ?, ovr = ?, aces = ?, at = ? WHERE player_id = ?').bind(f.ax, f.ovr, f.aces, now, me.id)]);
  distM = null;
  return json(200, { ok: true, plan: l5PlanSum(x.plan), e: simDeck(x), h: x.h });
}
/* one finished game of mine, with both decks and the seed so the screen can compute it again (only the two sides may open it) */
async function gameView(db, me, id) {
  const g = await db.prepare(`SELECT g.*, x.sum, ra.pub AS pa, rb.pub AS pb, pa.nickname AS na, pb.nickname AS nb, da.name AS ka, db2.name AS kb FROM l5_games g LEFT JOIN l5_gx x ON x.id = g.id
    LEFT JOIN l5_rate ra ON ra.player_id = g.a LEFT JOIN l5_rate rb ON rb.player_id = g.b LEFT JOIN players pa ON pa.id = g.a LEFT JOIN players pb ON pb.id = g.b
    LEFT JOIN decks da ON da.player_id = g.a LEFT JOIN decks db2 ON db2.player_id = g.b WHERE g.id = ? AND (g.a = ? OR g.b = ?)`).bind(id, me.id, me.id).first();
  if (!g) return err(404, 'not_found');
  const dk = async h => { if (!h) return null; const r = await db.prepare('SELECT body FROM l5_decks WHERE h = ?').bind(h).first(); return r ? parse(r.body) : null; };
  const mineA = g.a === me.id, res = mineA ? g.res : 1 - g.res;
  return json(200, { ok: true, id: g.id, at: g.at, role: mineA ? 'a' : 'b', sa: g.sa, sb: g.sb, inn: g.inn, r: res === 1 ? 'W' : res === 0 ? 'L' : 'T', d: mineA ? g.da : g.db, seed: g.seed, eng: g.eng, v: g.v,
    sum: parse(g.sum), a: { pub: g.pa, nickname: g.na || null, name: g.ka || null, e: await dk(g.ha) }, b: { pub: g.pb, nickname: g.nb || null, name: g.kb || null, e: await dk(g.hb) } });
}
async function pairCount(db, a, b, now) {
  const x = await db.prepare('SELECT COUNT(*) AS n FROM l5_games WHERE at >= ? AND ((a = ? AND b = ?) OR (a = ? AND b = ?))').bind(now - L5_REPEAT_MS, a, b, b, a).first();
  return x ? x.n : 0;
}
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi ? v : null;
/* ace lines from the box: {id: [ab, h, hr, outs, er, so]} with deck player ids */
function boxLine(box, id) {
  const x = box && typeof box === 'object' && id != null ? box[id] : null; if (!Array.isArray(x) || x.length !== 6) return null;
  const [ab, h, hr, outs, er, so] = x.map((v, i) => int(v, 0, [12, 12, 12, 60, 40, 60][i]));
  if ([ab, h, hr, outs, er, so].some(v => v == null) || h > ab || hr > h) return null;
  return { ab, h, hr, outs, er, so };
}
const aceStmt = (db, pid, id, s) => db.prepare(`INSERT INTO l5_ace (player_id, id, ab, h, hr, outs, er, so) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (player_id, id) DO UPDATE SET ab = ab + excluded.ab, h = h + excluded.h, hr = hr + excluded.hr, outs = outs + excluded.outs, er = er + excluded.er, so = so + excluded.so`).bind(pid, id, s.ab, s.h, s.hr, s.outs, s.er, s.so);
async function result(req, db, me, now) {
  const { body: b, error } = await readJson(req, 24 * 1024); if (error) return err(400, error);
  if (typeof b.ticket !== 'string' || !/^t[0-9a-f]{24}$/.test(b.ticket)) return err(400, 'bad_ticket');
  const bad = l5Plaus(b); if (bad) return err(400, 'implausible', { why: bad });
  const cur = await l5Tick(db, now);
  const t = await db.prepare('SELECT * FROM l5_tickets WHERE id = ? AND player_id = ?').bind(b.ticket, me.id).first();
  if (!t || t.created < now - L5_TICKET_MS) return err(409, 'bad_ticket', { errors: ['도전권이 없거나 지났습니다. 다시 도전해 주세요.'] });
  const my = await mine(db, me.id), op = await mine(db, t.opp);
  if (!my || !op) return err(404, 'not_found');
  if (my.last_play && now - my.last_play < L5_GAP_MS) return err(429, 'too_fast', { wait: L5_GAP_MS - (now - my.last_play) });
  const res = l5Res(b.sa, b.sb), n = await pairCount(db, me.id, t.opp, now), d = l5Delta(my.score, op.score, res, n);
  const top = await db.prepare(`SELECT COUNT(*) AS n ${BOARD_FROM} WHERE r.week = ? AND ${PLAYED} AND p.hidden = 0 AND r.score > ?`).bind(cur, op.score).first();
  const oppTop = played(op) && (top ? top.n : 0) < L5_TOP ? 1 : 0, tr = l5Trail(b.la, b.lb, b.sa, b.sb);
  const cbA = res === 1 && tr && tr.a ? 1 : 0, cbB = res === 0 && tr && tr.b ? 1 : 0;
  const W = x => x === 1 ? 1 : 0, L = x => x === 0 ? 1 : 0, T = x => x === 0.5 ? 1 : 0, rb = 1 - res;
  const upd = (pid, dl, x, cb, att, vt) => db.prepare(`UPDATE l5_rate SET score = MAX(0, score + ?), peak = MAX(peak, score + ?), w = w + ?, l = l + ?, t = t + ?, att = att + ?,
      cw = cw + ?, cl = cl + ?, ct = ct + ?, streak = CASE WHEN ? = 1 THEN streak + 1 ELSE 0 END, best_streak = MAX(best_streak, CASE WHEN ? = 1 THEN streak + 1 ELSE 0 END),
      cb = cb + ?, tw = tw + ?, tl = tl + ?, tt = tt + ?${att ? ', last_play = ?' : ''} WHERE player_id = ? AND week = ?`)
    .bind(dl, dl, W(x), L(x), T(x), att, W(x), L(x), T(x), W(x), W(x), cb, vt * W(x), vt * L(x), vt * T(x), ...(att ? [now] : []), pid, cur);
  const aA = parse(my.aces) || {}, aB = parse(op.aces) || {}, box = b.box && typeof b.box === 'object' ? b.box : {};
  const aces = [];
  for (const [pid, A, bx] of [[me.id, aA, box.a], [t.opp, aB, box.b]]) for (const k of ['b', 'p']) { const s = boxLine(bx, A[k]); if (s) aces.push(aceStmt(db, pid, A[k], s)); }
  try {
    await db.batch([
      db.prepare('DELETE FROM l5_tickets WHERE id = ? AND player_id = ?').bind(b.ticket, me.id), CAS(db),
      upd(me.id, d.a, res, cbA, 1, oppTop), upd(t.opp, d.b, rb, cbB, 0, 0),
      db.prepare(`INSERT INTO l5_games (a, b, week, sa, sb, inn, res, da, db, top, cb, ha, hb, eng, seed, v, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(me.id, t.opp, cur, b.sa, b.sb, b.inn, res, d.a, d.b, oppTop, cbA || cbB ? 1 : 0, t.ha, t.hb, typeof b.eng === 'string' ? b.eng.slice(0, 40) : null, t.id, L5_V, now),
      db.prepare('INSERT INTO l5_gx (id, sum) VALUES (last_insert_rowid(), ?)').bind(JSON.stringify(l5SumClean(Object.assign({}, b.sum, { la: b.la, lb: b.lb })) || {})),
      ...aces,
    ]);
  } catch (e) { if (isCas(e)) return err(409, 'bad_ticket', { errors: ['이미 반영한 경기입니다.'] }); throw e; }
  const after = await mine(db, me.id), oa = await mine(db, t.opp), gid = await db.prepare('SELECT id FROM l5_games WHERE seed = ? AND a = ?').bind(t.id, me.id).first();
  return json(200, { ok: true, id: gid ? gid.id : null, res, d: d.a, dopp: d.b, exp: d.exp, f: d.f, score: after ? after.score : null, opp_score: oa ? oa.score : null, rank: await rankOf(db, cur, after) });
}
async function report(req, db, me, now) {
  const { body: b, error } = await readJson(req, 2048); if (error) return err(400, error);
  if (!l5PubOk(b.pub)) return err(400, 'bad_json');
  await l5Tick(db, now);
  const o = await db.prepare('SELECT player_id FROM l5_rate WHERE pub = ?').bind(b.pub).first(); if (!o) return err(404, 'not_found');
  if (o.player_id === me.id) return err(400, 'self');
  await db.prepare('INSERT INTO l5_reports (target, reporter, why, at) VALUES (?, ?, ?, ?) ON CONFLICT (target, reporter) DO UPDATE SET why = excluded.why, at = excluded.at').bind(o.player_id, me.id, l5Desc(b.why).slice(0, 60), now).run();
  return json(200, { ok: true });
}
/* public reads (rate limited by the caller); null when the path is not ours */
export async function l5Public(rest, req, url, db, now) {
  if (req.method !== 'GET' || !rest.startsWith('l5/')) return null;
  if (!(await ensureL5(db))) return err(503, 'schema_missing');
  if (rest === 'l5/board') return board(url, db, now);
  if (rest === 'l5/search') return search(url, db, now);
  if (rest === 'l5/hist') return hist(url, db, now);
  let m = rest.match(/^l5\/deck\/([^/]+)$/); if (m) return deckPage(db, now, m[1]);
  m = rest.match(/^l5\/snap\/(\d{1,7})\/(\d{1,2})$/); if (m) return snap(db, now, +m[1], +m[2]);
  return null;
}
export async function l5Route(rest, req, url, db, me, now) {
  if (!rest.startsWith('l5/')) return null;
  if (!(await ensureL5(db))) return err(503, 'schema_missing');
  if (rest === 'l5/me' && req.method === 'GET') return meView(url, db, me, now);
  if ((rest === 'l5/rec' && req.method === 'GET') || (rest === 'l5/challenge' && req.method === 'POST')) return err(410, 'direct_off', { errors: ['상대는 대전 찾기로 정해집니다. 직접 고를 수 없습니다.'] }); /* v6 */
  if (rest === 'l5/match' && req.method === 'POST') return matchFor(db, me, now);
  if (rest === 'l5/plan' && req.method === 'POST') return planSet(req, db, me, now);
  { const m = rest.match(/^l5\/game\/(\d{1,12})$/); if (m && req.method === 'GET') return gameView(db, me, +m[1]); }
  if (rest === 'l5/result' && req.method === 'POST') return result(req, db, me, now);
  if (rest === 'l5/report' && req.method === 'POST') return report(req, db, me, now);
  return null;
}
export async function l5Admin(rest, req, db) {
  if (rest !== 'l5/reports' || req.method !== 'GET') return null;
  if (!(await ensureL5(db))) return err(503, 'schema_missing');
  const rows = (await db.prepare(`SELECT x.target AS pid, COUNT(*) AS n, MAX(x.at) AS at, r.pub, p.nickname, p.hidden, d.name, r.src FROM l5_reports x LEFT JOIN l5_rate r ON r.player_id = x.target
    LEFT JOIN players p ON p.id = x.target LEFT JOIN decks d ON d.player_id = x.target GROUP BY x.target ORDER BY n DESC, at DESC LIMIT 100`).all()).results || [];
  const why = (await db.prepare('SELECT target, why FROM l5_reports ORDER BY at DESC LIMIT 400').all()).results || [];
  for (const r of rows) r.why = why.filter(x => x.target === r.pid && x.why).slice(0, 5).map(x => x.why);
  return json(200, { ok: true, reports: rows });
}
/* account removal: every v5 row of the player; deck removal keeps the score (the deck simply leaves the board) */
export async function l5DeletePlayer(db, pid) {
  if (!(await ensureL5(db))) return;
  await db.batch([db.prepare('DELETE FROM l5_gx WHERE id IN (SELECT id FROM l5_games WHERE a = ? OR b = ?)').bind(pid, pid),
    db.prepare('DELETE FROM l5_rate WHERE player_id = ?').bind(pid), db.prepare('DELETE FROM l5_ace WHERE player_id = ?').bind(pid),
    db.prepare('DELETE FROM l5_tickets WHERE player_id = ? OR opp = ?').bind(pid, pid), db.prepare('DELETE FROM l5_games WHERE a = ? OR b = ?').bind(pid, pid),
    db.prepare('DELETE FROM l5_weeks WHERE player_id = ?').bind(pid), db.prepare('DELETE FROM l5_reports WHERE target = ? OR reporter = ?').bind(pid, pid)]);
  distM = null;
}
/* old public ladder answers: swap every account id for the public deck id (null when the player has none) */
export async function pidsToPub(db, body) {
  const found = new Set(), walk = (v, f) => { if (Array.isArray(v)) return v.map(x => walk(x, f)); if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = walk(x, f); return o; } return typeof v === 'string' && PID.test(v) ? f(v) : v; };
  walk(body, s => { found.add(s); return s; });
  if (!found.size) return body;
  const map = new Map();
  if (await ensureL5(db)) { const L = [...found]; for (let i = 0; i < L.length; i += 50) { const part = L.slice(i, i + 50); for (const r of ((await db.prepare(`SELECT player_id, pub FROM l5_rate WHERE player_id IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || [])) map.set(r.player_id, r.pub); } }
  return walk(body, s => map.get(s) || null);
}
/* path parameter: a public deck id (or, from old screens, an account id) -> account id */
export async function pidOf(db, s) {
  if (PID.test(s)) return s;
  if (!l5PubOk(s) || !(await ensureL5(db))) return '';
  const r = await db.prepare('SELECT player_id FROM l5_rate WHERE pub = ?').bind(s).first(); return r ? r.player_id : '';
}
