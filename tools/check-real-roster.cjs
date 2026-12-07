'use strict';
/* [12-08 실제 기반 로스터] pipeline check on a synthetic CSV (fictional names and lines, no real data).
   Checks: names altered (same surname, no shared given-name syllable, no input name survives), birth month/day and
   uniform numbers replaced, no source id or real name anywhere in the output, deterministic output, clubs mapped,
   estimator direction (more HR -> more power, more K -> more stuff), history kept as pre-game lines.
   Usage: node tools/check-real-roster.cjs */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-'));
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL ' + m); } };

const clubs = ['LG', '두산', 'SSG', 'KT', '키움', '한화', 'KIA', '삼성', '롯데', 'NC'];
const sur = ['김', '이', '박', '최', '정', '남궁', '황보'];
const giv = ['가람', '나루', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '하늘', '한결', '누리'];
const head = 'id,name,birth,season,level,team,pos,role,bats,throws,number,salary,debut,g,gs,pa,ab,h,2b,3b,hr,bb,hbp,so,sb,cs,ip,bf,er';
const rows = [head];
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const pos = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
const people = [];
for (let i = 0; i < 120; i++) {
  const isP = i % 2 === 1, name = sur[i % sur.length] + giv[i % giv.length] + giv[(i * 5 + 1) % giv.length][0];
  people.push({ id: 'SRC' + (1000 + i), name, isP, club: clubs[i % 10], pos: isP ? 'P' : pos[i % 8], hrBoost: (i >> 1) % 4, kBoost: (i >> 1) % 3 });
}
for (const p of people) for (const y of [2024, 2025, 2026]) for (const lvl of ['1군', '퓨처스']) {
  if (lvl === '퓨처스' && rnd() < .6) continue;
  if (p.isP) {
    const sp = p.id.endsWith('1') || p.id.endsWith('3'), g = sp ? 25 : 55, outs = sp ? 400 : 160, bf = Math.round(outs * 1.42);
    const so = Math.round(bf * (.15 + .04 * p.kBoost)), bb = Math.round(bf * .085), hr = Math.round(bf * .025), h = Math.round((bf - so - bb - hr) * .3) + hr;
    rows.push([p.id, p.name, '1995-04-0' + (1 + p.kBoost), y, lvl, p.club, 'P', sp ? 'SP' : 'RP', 'R', 'R', 17, 12000, 2016, g, sp ? g : 0, '', '', h, '', '', hr, bb, 3, so, '', '', Math.floor(outs / 3) + '.' + (outs % 3), bf, Math.round(outs / 27 * 4.3)].join(','));
  } else {
    const pa = lvl === '1군' ? 480 : 200, bb = Math.round(pa * .09), so = Math.round(pa * .18), hr = Math.round(pa * (.01 + .012 * p.hrBoost)), ab = pa - bb - 5;
    const h = Math.round((ab - so - hr) * .31) + hr, d = Math.round(h * .18);
    rows.push([p.id, p.name, '1998-07-1' + p.hrBoost, y, lvl, p.club, p.pos, '', 'L', 'R', 7, 20000, 2018, 120, '', pa, ab, h, d, 1, hr, bb, 5, so, 8, 3, '', '', ''].join(','));
  }
}
const csv = path.join(dir, 'lines.csv');
fs.writeFileSync(csv, rows.join('\n'));
const run = out => execFileSync(process.execPath, [path.join(root, 'tools/real-roster-build.cjs'), '--in', csv, '--out', out], { cwd: root, encoding: 'utf8' });
const o1 = path.join(dir, 'a.json'), o2 = path.join(dir, 'b.json');
run(o1); run(o2);
const text = fs.readFileSync(o1, 'utf8'), R = JSON.parse(text);
ok(text === fs.readFileSync(o2, 'utf8'), 'output is not deterministic');
ok(R.players.length === people.length, 'player count ' + R.players.length);
ok(R.start === 2027, 'start year ' + R.start);
for (const p of people) { ok(!text.includes(p.id), 'source id leaked'); ok(!text.includes('"' + p.name + '"'), 'real name kept'); }
const names = new Set();
const realNames = new Set(people.map(p => p.name));
for (const q of R.players) {
  ok(!realNames.has(q.name), 'altered name equals a real name');
  ok(!names.has(q.name), 'duplicate altered name ' + q.name); names.add(q.name);
  ok(q.num >= 1 && q.num <= 99 && q.num !== (q.isP ? 17 : 7), 'uniform number not replaced ' + q.num);
  ok(q.team >= 0 && q.team <= 9, 'club index');
  ok(q.hist.length >= 3 && q.hist.every(h => h.pre === 1 && h.lg === undefined), 'history lines');
  const keys = q.isP ? ['stf', 'ctl', 'sta'] : ['con', 'pow', 'eye', 'spd', 'def', 'vit'];
  ok(keys.every(k => q.r[k] >= 20 && q.r[k] <= 80), 'rating range ' + JSON.stringify(q.r));
}
/* surname kept, no shared given-name syllable: match by output order is hashed, so check every output name against its pool */
for (const q of R.players) {
  const s2 = ['남궁', '황보'].find(x => q.name.startsWith(x)) || q.name[0];
  ok(sur.includes(s2), 'surname changed ' + q.name);
}
/* direction checks on one club pair: more HR -> higher pow on average; more K -> higher stf */
const avg = L => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length);
const B = R.players.filter(q => !q.isP), P = R.players.filter(q => q.isP);
const byHr = k => B.filter(q => q.hist.some(h => h.lvl === '1군' && h.hr === Math.round(480 * (.01 + .012 * k))));
ok(avg(byHr(3).map(q => q.r.pow)) > avg(byHr(0).map(q => q.r.pow)) + 5, 'more HR did not raise power');
const byK = k => P.filter(q => q.hist.some(h => h.lvl === '1군' && h.so === Math.round(Math.round((q.role === 'SP' ? 400 : 160) * 1.42) * (.15 + .04 * k))));
ok(avg(byK(2).map(q => q.r.stf)) > avg(byK(0).map(q => q.r.stf)) + 3, 'more K did not raise stuff');
/* birth and name helpers directly: month/day never the real one, year kept; given name shares no syllable */
const { alterBirth, alterName } = require('./real-roster-build.cjs');
for (let i = 0; i < 400; i++) { const b = alterBirth('1999-05-17', 'k' + i, 'salt'); ok(b.y === 1999 && !(b.m === 5 && b.d === 17), 'birth kept ' + JSON.stringify(b)); }
{ const ctx = { names: ['도영', '대한', '민국', '영호', '도훈'], BLOCK: new Set(), realNames: new Set(['김대한']), used: new Set(), salt: 's' };
  const n = alterName('김도영', 'x', ctx); ok(n === '김민국', 'alterName picked ' + n); }
fs.rmSync(dir, { recursive: true, force: true });
console.log(fail ? fail + ' failure(s)' : 'PASS real-roster pipeline (' + R.players.length + ' players)');
process.exitCode = fail ? 1 : 0;
