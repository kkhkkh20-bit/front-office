'use strict';
/* Real-league-based roster pipeline (12-08): CSV of real season lines -> look-alike roster JSON.
   The raw CSV never ships: keep it outside the repo or under artifacts/ (not committed). The output carries no real
   name, real birth date, real uniform number or source id.

   Usage: node tools/real-roster-build.cjs --in <lines.csv> [--out artifacts/real-roster/roster.json]
          [--start 2027] [--normalize 0..1] [--salt <text>]

   CSV: UTF-8, header row, one row per player x season x level (a player traded mid-season may have one row per club;
   rows of the same player/season/level are summed). Columns (case-insensitive, unknown columns ignored):
     id        stable source key of the player (any text; only hashed, never written out)          required
     name      real name in Hangul (surname kept, given name replaced)                              required
     birth     YYYY-MM-DD (only the year is kept; month/day are replaced)                           required
     season    e.g. 2025                                                                            required
     level     1군 | 퓨처스 (also 1, KBO, F, futures)                                                 required
     team      real club: LG 두산 키움 SSG KT 한화 KIA 삼성 롯데 NC (Korean club names also accepted)  required
     pos       C 1B 2B 3B SS LF CF RF DH P (Korean 포수 1루수 ... 투수 accepted)                        required
     role      SP | RP for pitchers (optional; else from games started)
     bats throws   R L S / 우 좌 양 (optional)
     number    real uniform number (optional; replaced)
     salary    current salary in 만원 (optional)
     debut     first pro season year (optional, for service time)        svc  service years override (optional)
     foreign   Y for foreign players (optional)
     batting:  g pa ab h 2b 3b hr bb hbp so sb cs          (2b/3b may be written d/tr)
     pitching: g gs ip bf h hr bb hbp so er w l sv hld   (ip as 123.1 = 123 1/3; bf optional, estimated if missing)
     defense:  def (20-80 grade) or fruns (fielding runs above average for that season) (optional)
     club_games  club games that season (optional, default 144 / 퓨처스 116)
*/
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { parseArgs } = require('node:util');

const root = path.resolve(__dirname, '..');

/* Real club -> fictional club index in TEAM_DEF (same home city; the three Seoul-area clubs by colors) */
const CLUB = {
  'LG': 0, 'LG 트윈스': 0, '두산': 1, '두산 베어스': 1, 'DOOSAN': 1, 'SSG': 2, 'SSG 랜더스': 2, 'KT': 3, 'KT 위즈': 3,
  '키움': 4, '키움 히어로즈': 4, 'KIWOOM': 4, '한화': 5, '한화 이글스': 5, 'HANWHA': 5, 'KIA': 6, 'KIA 타이거즈': 6,
  '삼성': 7, '삼성 라이온즈': 7, 'SAMSUNG': 7, '롯데': 8, '롯데 자이언츠': 8, 'LOTTE': 8, 'NC': 9, 'NC 다이노스': 9,
};
const POS = { '포수': 'C', '1루수': '1B', '2루수': '2B', '3루수': '3B', '유격수': 'SS', '좌익수': 'LF', '중견수': 'CF', '우익수': 'RF', '지명타자': 'DH', '투수': 'P' };
const SUR2 = ['남궁', '황보', '제갈', '선우', '독고', '사공', '서문'];

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(v => v.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}

/* Engine pieces read from source: estimator (pure) and the name lists */
function loadEngineBits() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'src/engine/players/22g_real_est.js'), 'utf8')
    + '\nthis.E={rrEstBat,rrEstPit,rrNormalize,rrLgOf,RR_COEF};', ctx);
  const rules = fs.readFileSync(path.join(root, 'src/engine/league/01_rules.js'), 'utf8');
  const str = re => (rules.match(re) || [, ''])[1];
  const GN = str(/const GN='([^']*)'/).split(' ').concat(str(/const GN_X='([^']*)'/).split(' ')).filter(Boolean);
  const GBAD = new Set([...str(/const GBAD=new Set\(\[([^\]]*)\]/).matchAll(/'([^']*)'/g)].map(m => m[1]));
  const BLOCK = new Set([...str(/const BLOCK=new Set\(\[([^\]]*)\]/).matchAll(/'([^']*)'/g)].map(m => m[1]));
  const names = [...new Set(GN)].filter(g => g.length === 2 && !GBAD.has(g) && g[1] !== '기').sort();
  if (names.length < 300) throw Error('given-name list not found in 01_rules.js');
  return { E: ctx.E, names, BLOCK };
}

const h32 = (...a) => crypto.createHash('sha256').update(a.join('|')).digest().readUInt32BE(0);
const num = v => { const x = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(x) ? x : 0; };
const outsOf = ip => { const s = String(ip || '0'); const [w, f] = s.split('.'); return num(w) * 3 + (f ? num(f[0]) : 0); };
const lvlOf = v => /퓨|^f|futures|2/i.test(v) ? '퓨처스' : '1군';

function splitName(n) { const s = SUR2.find(x => n.startsWith(x)) || n[0]; return [s, n.slice(s.length)]; }

/* Deterministic altered name: same surname, a given name sharing no syllable with the real one, not any real name in
   the file, not on the engine's blocked list, unique in the output */
function alterName(real, key, ctx) {
  const [sur, given] = splitName(real);
  const L = ctx.names;
  const start = h32(ctx.salt, 'name', key);
  for (let k = 0; k < L.length * 2; k++) {
    const g = L[k < 64 ? h32(ctx.salt, 'name', key, k) % L.length : (start + k) % L.length];
    if ([...g].some(ch => given.includes(ch))) continue;
    const full = sur + g;
    if (ctx.realNames.has(full) || ctx.BLOCK.has(full) || ctx.used.has(full)) continue;
    ctx.used.add(full); return full;
  }
  throw Error('no altered name for a player');
}
/* Birth date: real year kept (age matters to the game), month/day replaced and never equal to the real one */
function alterBirth(birth, key, salt) {
  const [y, m, d] = String(birth).split('-').map(Number);
  for (let k = 0; ; k++) {
    const doy = h32(salt, 'birth', key, k) % 365, dt = new Date(Date.UTC(y || 2000, 0, 1 + doy));
    const mm = dt.getUTCMonth() + 1, dd = dt.getUTCDate();
    if (!(mm === m && dd === d)) return { y: y || 2000, m: mm, d: dd };
  }
}

function main() {
  const { values } = parseArgs({ options: {
    in: { type: 'string' }, out: { type: 'string', default: 'artifacts/real-roster/roster.json' },
    start: { type: 'string', default: '' }, normalize: { type: 'string', default: '0' }, salt: { type: 'string', default: 'rr1208' },
  } });
  if (!values.in) { console.log('node tools/real-roster-build.cjs --in lines.csv [--out roster.json] [--start 2027] [--normalize 0..1]'); return; }
  const rows = parseCsv(fs.readFileSync(values.in, 'utf8'));
  const { E, names, BLOCK } = loadEngineBits();
  const salt = values.salt;

  /* group lines: player -> season|level -> summed line */
  const players = new Map(), lgTot = new Map();
  const BK = ['g', 'pa', 'ab', 'h', 'd', 'tr', 'hr', 'bb', 'hbp', 'so', 'sb', 'cs'], PK = ['g', 'gs', 'outs', 'bf', 'h', 'hr', 'bb', 'hbp', 'so', 'er', 'w', 'l', 'sv', 'hld'];
  for (const r of rows) {
    for (const k of ['id', 'name', 'season', 'level', 'team', 'pos']) if (!r[k]) throw Error('missing ' + k + ' in a row of season ' + (r.season || '?'));
    const pos = POS[r.pos] || r.pos.toUpperCase(), isP = pos === 'P', lvl = lvlOf(r.level), y = num(r.season);
    if (!(r.team in CLUB) && !(r.team.toUpperCase() in CLUB)) throw Error('unknown club ' + r.team);
    const club = CLUB[r.team] ?? CLUB[r.team.toUpperCase()];
    const line = isP
      ? { g: num(r.g), gs: num(r.gs), outs: outsOf(r.ip), bf: num(r.bf), h: num(r.h), hr: num(r.hr), bb: num(r.bb), hbp: num(r.hbp), so: num(r.so), er: num(r.er), w: num(r.w), l: num(r.l), sv: num(r.sv), hld: num(r.hld) }
      : { g: num(r.g), pa: num(r.pa), ab: num(r.ab), h: num(r.h), d: num(r['2b'] || r.d), tr: num(r['3b'] || r.tr), hr: num(r.hr), bb: num(r.bb), hbp: num(r.hbp), so: num(r.so), sb: num(r.sb), cs: num(r.cs) };
    if (isP && !line.bf) line.bf = Math.round(line.outs + line.h + line.bb + line.hbp + line.outs * .03); // approx. BF when missing
    if (!isP && !line.pa) line.pa = line.ab + line.bb + line.hbp;
    if (!players.has(r.id)) players.set(r.id, { id: r.id, name: r.name, birth: r.birth, isP, pos, lines: new Map(), info: [] });
    const P = players.get(r.id);
    P.info.push({ y, lvl, club, pos, role: r.role, number: r.number, salary: r.salary, debut: r.debut, svc: r.svc, foreign: /^y/i.test(r.foreign || ''), bats: r.bats, throws: r.throws, def: r.def, fruns: r.fruns, cg: num(r.club_games) });
    const key = y + '|' + lvl, cur = P.lines.get(key);
    if (!cur) P.lines.set(key, { y, lvl, ...line }); else for (const k in line) cur[k] += line[k];
    const t = lgTot.get(key) || {}; lgTot.set(key, t);
    for (const k of isP ? PK : BK) { const kk = isP && k !== 'outs' && k !== 'bf' && k !== 'er' ? 'p_' + k : k; t[kk] = (t[kk] || 0) + (line[k] || 0); }
  }
  /* league rates per season/level: batting side for bat rates, pitching side for pit rates */
  const lgRates = new Map();
  for (const [key, t] of lgTot) {
    const bat = E.rrLgOf({ pa: t.pa, ab: t.ab, h: t.h, d: t.d, tr: t.tr, hr: t.hr, bb: t.bb, hbp: t.hbp, so: t.so, sb: t.sb, cs: t.cs }).bat;
    const pit = t.bf ? E.rrLgOf({ bf: t.bf, h: t.p_h, hr: t.p_hr, bb: t.p_bb, hbp: t.p_hbp, so: t.p_so }).pit : {};
    lgRates.set(key, { bat, pit });
  }
  const realNames = new Set([...players.values()].map(p => p.name));
  const ctx = { names, BLOCK, realNames, used: new Set(), salt };
  const newest = Math.max(...[...players.values()].flatMap(p => p.info.map(i => i.y)));
  const start = num(values.start) || newest + 1;
  const out = [];
  const numbers = new Map(); // club -> used numbers
  for (const P of [...players.values()].sort((a, b) => (h32(salt, a.id) - h32(salt, b.id)))) {
    const key = h32(salt, 'key', P.id).toString(36);
    const info = P.info.sort((a, b) => b.y - a.y || (a.lvl === '1군' ? -1 : 1));
    const last = info[0];
    const lines = [...P.lines.values()].sort((a, b) => a.y - b.y).map(l => ({ ...l, lg: lgRates.get(l.y + '|' + l.lvl) }));
    const newestA = lines.filter(l => l.lvl === '1군').pop();
    let r;
    if (P.isP) {
      const gs = newestA ? newestA.gs / Math.max(1, newestA.g) : 0;
      const role = /SP|선발/i.test(last.role || '') ? 'SP' : /RP|불펜|구원/i.test(last.role || '') ? 'RP' : gs >= .5 ? 'SP' : 'RP';
      r = { role, ...E.rrEstPit(lines, { role }).r };
    } else {
      const defI = info.find(i => i.def || i.fruns);
      const cg = newestA && (info.find(i => i.y === newestA.y && i.lvl === '1군')?.cg || 144);
      r = E.rrEstBat(lines, { pos: P.pos === 'DH' ? '1B' : P.pos, def: defI && defI.def ? num(defI.def) : undefined,
        fRuns: defI && defI.fruns ? num(defI.fruns) : undefined, gShare: newestA ? newestA.g / cg : undefined }).r;
    }
    const used = numbers.get(last.club) || new Set(); numbers.set(last.club, used);
    let no = null;
    for (let k = 0; k < 200; k++) { const n = 1 + h32(salt, 'no', P.id, k) % 99; if (n !== num(last.number) && !used.has(n)) { no = n; break; } }
    used.add(no);
    const debut = num(last.debut), svcCol = info.find(i => i.svc !== '' && i.svc != null);
    const svc = svcCol ? num(svcCol.svc) : debut ? Math.max(0, Math.min(18, start - debut - 1)) : lines.filter(l => l.lvl === '1군' && (l.pa >= 100 || l.outs >= 90)).length;
    const birth = alterBirth(P.birth, key, salt);
    const hand = v => /^l|좌/i.test(v || '') ? '좌' : /^s|양/i.test(v || '') ? '양' : '우';
    out.push({
      key, name: alterName(P.name, P.id, ctx), birth, age: start - birth.y, team: last.club, num: no,
      isP: P.isP, pos: P.isP ? 'P' : P.pos, role: P.isP ? r.role : undefined, bt: hand(last.bats), th: hand(last.throws),
      foreign: last.foreign || undefined, r: Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'role')),
      sal: last.salary ? Math.max(30, Math.round(num(last.salary) / 100)) : null, svc,
      hist: lines.map(({ lg, ...l }) => ({ ...l, t: (info.find(i => i.y === l.y && i.lvl === l.lvl) || last).club, pre: 1 })),
    });
  }
  const str = num(values.normalize);
  if (str > 0) {
    const tgt = E.RR_COEF.target;
    for (const isP of [false, true]) {
      const L = out.filter(p => p.isP === isP && !p.foreign), N = E.rrNormalize(L.map(p => p.r), isP ? tgt.pit : tgt.bat, str);
      L.forEach((p, i) => { p.r = N[i]; });
    }
  }
  const res = { v: 1, kind: 'real-roster', start, seasons: [...new Set(rows.map(r => num(r.season)))].sort(), clubs: 10, players: out };
  const file = path.resolve(root, values.out);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(res));
  console.log('wrote ' + path.relative(root, file) + ': ' + out.length + ' players (' + out.filter(p => p.isP).length + ' pitchers), start ' + start);
}
if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { parseCsv, alterName, alterBirth, splitName, CLUB };
