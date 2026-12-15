/* Roster post text, attributed copies and public discussion. Only account equality is sent to the browser.
   A removed source deliberately leaves an opaque parent_id behind. Neither its title nor its author is cached here. */
import { json, err, readJson } from './http.js';
import { limited } from './ratelimit.js';
import { cupBadName } from '../../src/core/cup.mjs';

export const THREAD_SQL = `-- Roster threads. Existing uploads without a detail row display their original description.
CREATE TABLE IF NOT EXISTS roster_details (
  roster_id TEXT PRIMARY KEY REFERENCES roster_hub(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  parent_id TEXT,
  edited INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS roster_details_source ON roster_details(parent_id);
CREATE TABLE IF NOT EXISTS roster_comments (
  id TEXT PRIMARY KEY,
  roster_id TEXT NOT NULL REFERENCES roster_hub(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  edited INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS roster_comments_thread ON roster_comments(roster_id, hidden, created, id);
CREATE INDEX IF NOT EXISTS roster_comments_author ON roster_comments(player_id);
CREATE TABLE IF NOT EXISTS roster_comment_reports (
  comment_id TEXT NOT NULL REFERENCES roster_comments(id) ON DELETE CASCADE,
  reporter TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, reporter)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS roster_comment_reporter ON roster_comment_reports(reporter);
`;

const PAGE_SIZE = 20;
const commentId = () => 'c' + [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
export const threadPath = rest => /^rosters\/(r[0-9a-f]{12})\/comments(?:\/(c[0-9a-f]{16})(\/report)?)?$/.exec(rest);

/* Same plain text policy as the old teaser, retaining paragraphs. Never silently truncate a contribution. */
export function messageText(value, comment = false) {
  const error = comment ? 'hub_comment' : 'hub_body';
  if (typeof value !== 'string') return { error };
  const text = value.normalize('NFC').replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, ' ')
    .replace(/ +/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if ((comment && !text) || [...text].length > (comment ? 500 : 3000)) return { error };
  return cupBadName(text) ? { error: 'hub_words' } : { text };
}
export const discussionCols = `(SELECT COUNT(*) FROM roster_comments c WHERE c.roster_id = h.id AND c.hidden = 0) AS comments,
  EXISTS (SELECT 1 FROM roster_details d WHERE d.roster_id = h.id AND d.parent_id IS NOT NULL) AS derived`;
const brief = r => ({ id: r.id, title: r.title, author: r.nickname || '알 수 없음' });

/* Never put these responses through public list/edge caching. Use keyset pagination even on tied timestamps. */
export async function thread(db, id, url, me, cols, item) {
  const cursor = url.searchParams.get('before');
  const m = cursor && /^(\d{1,15})\.(c[0-9a-f]{16})$/.exec(cursor);
  if (cursor && !m) return err(400, 'bad_format');
  const rows = await db.batch([
    db.prepare(`SELECT ${cols}, h.player_id, d.body, d.edited, d.parent_id
      FROM roster_hub h LEFT JOIN players p ON p.id = h.player_id LEFT JOIN roster_details d ON d.roster_id = h.id
      WHERE h.id = ? AND h.hidden = 0`).bind(id),
    db.prepare(`SELECT c.id, c.player_id, c.body, c.created, c.edited, p.nickname
      FROM roster_comments c JOIN players p ON p.id = c.player_id
      WHERE c.roster_id = ? AND c.hidden = 0 AND (c.created, c.id) < (?, ?)
      ORDER BY c.created DESC, c.id DESC LIMIT ?`).bind(id, m ? +m[1] : Number.MAX_SAFE_INTEGER, m ? m[2] : '', PAGE_SIZE + 1),
    db.prepare(`SELECT a.id, a.title, p.nickname FROM roster_details d JOIN roster_hub a ON d.parent_id = a.id
      LEFT JOIN players p ON p.id = a.player_id WHERE d.roster_id = ? AND a.hidden = 0`).bind(id),
    db.prepare(`SELECT a.id, a.title, p.nickname FROM roster_details d JOIN roster_hub a ON d.roster_id = a.id
      LEFT JOIN players p ON p.id = a.player_id WHERE d.parent_id = ? AND a.hidden = 0 ORDER BY a.created DESC, a.id DESC LIMIT 6`).bind(id)
  ]);
  const post = rows[0].results[0];
  if (!post) return err(404, 'hub_gone');
  const data = item(post);
  data.mine = post.player_id === me?.id;
  data.body = post.body ?? data.desc;
  data.edited = post.edited || 0;
  data.parent = rows[2].results.map(brief)[0] || null;
  data.copies = rows[3].results.map(brief);
  const comments = rows[1].results.slice(0, PAGE_SIZE).map(c => ({
    id: c.id, author: c.nickname, body: c.body, created: c.created, edited: c.edited,
    mine: c.player_id === me?.id, byAuthor: c.player_id === post.player_id
  }));
  const last = comments[comments.length - 1];
  return json(200, { ok: true, item: data, comments, before: rows[1].results.length > PAGE_SIZE ? last.created + '.' + last.id : '' });
}

/* An author can correct the introduction without replacing the file, title or parent. */
export async function editPost(db, id, req, me, now, teaser) {
  const { body, error } = await readJson(req, 32 * 1024);
  if (error) return err(400, error);
  const msg = messageText(body.body);
  if (msg.error) return err(400, msg.error);
  const [result] = await db.batch([
    db.prepare('UPDATE roster_hub SET descr = ? WHERE id = ? AND player_id = ? AND hidden = 0').bind(teaser(msg.text, 200), id, me.id),
    db.prepare(`INSERT INTO roster_details (roster_id, body, edited) SELECT id, ?, ? FROM roster_hub
      WHERE id = ? AND player_id = ? AND hidden = 0
      ON CONFLICT(roster_id) DO UPDATE SET body = excluded.body, edited = excluded.edited`).bind(msg.text, now, id, me.id)
  ]);
  return result.meta.changes ? json(200, { ok: true, id }) : err(404, 'hub_gone');
}

export async function commentWrite(match, req, env, db, me, now, threshold) {
  const [, id, cid, report] = match;
  const method = req.method;
  if (report ? method !== 'POST' : cid ? !['PUT', 'DELETE'].includes(method) : method !== 'POST') return err(405, 'method');
  const missing = () => err(404, 'hub_missing');
  if (method === 'DELETE') {
    const r = await db.prepare('DELETE FROM roster_comments WHERE id = ? AND roster_id = ? AND player_id = ?').bind(cid, id, me.id).run();
    return r.meta.changes ? json(200, { ok: true, deleted: cid }) : missing();
  }
  if (await limited(env, report ? 'roster_report' : 'roster_comment', me.id, now)) return err(429, 'rate_limited');
  const { body, error } = await readJson(req, 8192);
  if (error) return err(400, error);
  if (report) {
    const reason = ['offensive', 'spam', 'other'].includes(body.reason) ? body.reason : 'other';
    const c = await db.prepare(`SELECT c.player_id FROM roster_comments c JOIN roster_hub h ON c.roster_id = h.id
      WHERE c.id = ? AND c.roster_id = ? AND c.hidden = 0 AND h.hidden = 0`).bind(cid, id).first();
    if (!c) return missing();
    if (c.player_id === me.id) return err(400, 'hub_own_comment');
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO roster_comment_reports (comment_id, reporter, reason, at)
        SELECT id, ?, ?, ? FROM roster_comments WHERE id = ? AND hidden = 0`).bind(me.id, reason, now, cid),
      db.prepare(`UPDATE roster_comments SET hidden = 1 WHERE id = ? AND hidden = 0 AND
        (SELECT COUNT(*) FROM roster_comment_reports WHERE comment_id = ?) >= ?`).bind(cid, cid, threshold)
    ]);
    return json(200, { ok: true, reported: true });
  }
  const msg = messageText(body.body, true);
  if (msg.error) return err(400, msg.error);
  if (cid) {
    const r = await db.prepare(`UPDATE roster_comments SET body = ?, edited = ? WHERE id = ? AND roster_id = ? AND player_id = ?
      AND hidden = 0 AND EXISTS (SELECT 1 FROM roster_hub WHERE id = ? AND hidden = 0)`).bind(msg.text, now, cid, id, me.id, id).run();
    return r.meta.changes ? json(200, { ok: true, id: cid, body: msg.text, edited: now }) : missing();
  }
  const key = commentId();
  const r = await db.prepare(`INSERT INTO roster_comments (id, roster_id, player_id, body, created)
    SELECT ?, id, ?, ?, ? FROM roster_hub WHERE id = ? AND hidden = 0`).bind(key, me.id, msg.text, now, id).run();
  return r.meta.changes ? json(201, { ok: true, id: key }) : err(404, 'hub_gone');
}

/* Requires the same administrator gate as roster removal. No reporter identity goes to the client. */
export async function moderateComment(rest, req, db) {
  const m = /^rosters\/comments(?:\/(c[0-9a-f]{16}))?$/.exec(rest);
  if (!m) return null;
  if (!m[1] && req.method === 'GET') {
    const rows = (await db.prepare(`SELECT c.id, c.roster_id, c.body, c.created, c.edited, c.hidden, p.nickname, h.title,
      COUNT(*) AS reports, SUM(r.reason = 'offensive') AS offensive, SUM(r.reason = 'spam') AS spam
      FROM roster_comment_reports r JOIN roster_comments c ON c.id = r.comment_id JOIN roster_hub h ON h.id = c.roster_id
      JOIN players p ON p.id = c.player_id WHERE c.hidden <> 2 GROUP BY c.id
      ORDER BY c.hidden DESC, reports DESC, c.created DESC LIMIT 100`).all()).results;
    return json(200, { ok: true, items: rows.map(r => ({
      id: r.id, post: r.roster_id, title: r.title, author: r.nickname, body: r.body, created: r.created, edited: r.edited,
      state: r.hidden ? 'review' : 'shown', reports: r.reports, offensive: r.offensive, spam: r.spam
    })) });
  }
  if (!m[1] || !['PUT', 'DELETE'].includes(req.method)) return err(405, 'method');
  let result;
  if (req.method === 'DELETE') {
    result = await db.prepare('DELETE FROM roster_comments WHERE id = ?').bind(m[1]).run();
  } else {
    const { body, error } = await readJson(req, 2048);
    if (error || typeof body.hide !== 'boolean') return err(400, 'bad_json');
    const ops = [db.prepare('UPDATE roster_comments SET hidden = ? WHERE id = ?').bind(body.hide ? 2 : 0, m[1])];
    if (!body.hide) ops.push(db.prepare('DELETE FROM roster_comment_reports WHERE comment_id = ?').bind(m[1]));
    [result] = await db.batch(ops);
  }
  return result.meta.changes ? json(200, { ok: true, id: m[1] }) : err(404, 'hub_missing');
}
