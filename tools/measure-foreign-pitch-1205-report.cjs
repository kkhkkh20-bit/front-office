'use strict';
/* Report for tools/measure-foreign-pitch-1205.cjs output. node tools/measure-foreign-pitch-1205-report.cjs file.json [more.json] */
const fs = require('node:fs');
const runs = process.argv.slice(2).flatMap((f, i) => JSON.parse(fs.readFileSync(f, 'utf8')).seeds.map(r => ({ ...r, seed: i + '-' + r.seed })));
const P = ['C', 'SS', '2B', 'CF', '3B', '1B', 'LF', 'RF', 'DH'];
const pct = (n, d) => d ? (100 * n / d).toFixed(1) + '%' : '-';
const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
function posTable(label, rows) {
  const n = rows.length, prem = rows.filter(r => ['C', 'SS', '2B', 'CF'].includes(r.pos)).length;
  console.log(`\n${label}: n=${n}, C/SS/2B/CF ${pct(prem, n)}`);
  console.log(P.map(p => { const L = rows.filter(r => r.pos === p); return `${p} ${pct(L.length, n)} (ovr ${L.length ? mean(L.map(r => r.ovr)).toFixed(1) : '-'})`; }).join(' · '));
}
const market = runs.flatMap(r => r.market), signed = runs.flatMap(r => r.signed);
posTable('Foreign hitter market pool (unique, winter snapshots)', market);
posTable('Foreign hitters on KBO rosters at opening day (all)', signed);
posTable('  of which newly signed that year', signed.filter(r => r.isNew));
const bySrc = {}; for (const r of signed.filter(r => r.isNew)) (bySrc[r.src || '?'] = bySrc[r.src || '?'] || []).push(r);
for (const [k, L] of Object.entries(bySrc)) posTable(`  new, source ${k}`, L);

/* ---- pitchers vs hitters ---- */
function linfit(xs, ys, ws) { let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; for (let i = 0; i < xs.length; i++) { const w = ws[i]; sw += w; sx += w * xs[i]; sy += w * ys[i]; sxx += w * xs[i] ** 2; sxy += w * xs[i] * ys[i]; } const b = (sw * sxy - sx * sy) / (sw * sxx - sx * sx); return { a: (sy - b * sx) / sw, b }; }
/* multiple regression via normal equations */
function mfit(X, y, w) { const k = X[0].length, A = Array.from({ length: k }, () => Array(k + 1).fill(0));
  for (let i = 0; i < X.length; i++) for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) A[a][b] += w[i] * X[i][a] * X[i][b]; A[a][k] += w[i] * X[i][a] * y[i]; }
  for (let c = 0; c < k; c++) { let m = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]]; for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= k; q++) A[r][q] -= f * A[c][q]; } }
  return A.map((row, i) => row[k] / row[i]); }
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
for (const run of runs) run.ctx = {};
const ctx = {}; for (const run of runs) for (const t of run.teams) for (const c of t.ctx) ctx[run.seed + ':' + t.y + ':' + c.tid] = c;
const pit = [], bat = [];
for (const run of runs) { for (const r of run.pit) pit.push({ ...r, k: run.seed + ':' + r.y + ':' + r.t, pk: run.seed + ':' + r.id }); for (const r of run.bat) bat.push({ ...r, k: run.seed + ':' + r.y + ':' + r.t, pk: run.seed + ':' + r.id }); }
/* team fielding: PA-weighted def of non-pitchers on that club-season */
const tdef = {}; for (const r of bat) { const T = tdef[r.k] = tdef[r.k] || { w: 0, s: 0 }; T.w += r.pa; T.s += r.pa * r.def; }
for (const k in tdef) tdef[k] = tdef[k].s / tdef[k].w;
/* hitter runs: linear weights per PA, scaled to 38 PA (~one game) */
const lw = r => { const s1 = r.hh - r.d - r.tr - r.hr; return .48 * s1 + .79 * r.d + 1.08 * r.tr + 1.4 * r.hr + .32 * (r.bb + r.hbp) - .27 * (r.ab - r.hh); };
for (const r of bat) r.rpg = lw(r) / r.pa * 38;
for (const r of pit) { r.ra9 = r.er * 27 / r.outs; r.era = r.er * 27 / r.outs; r.fip = (13 * r.hr + 3 * (r.bb + r.hbp) - 2 * r.so) / (r.outs / 3); r.babip = (r.h - r.hr) / Math.max(1, r.bf - r.so - r.bb - r.hbp - r.hr); }
const lgFip = mean(pit.map(r => r.era)) - mean(pit.map(r => r.fip)); for (const r of pit) r.fip += lgFip;
const P1 = pit.filter(r => r.outs >= 90), B1 = bat.filter(r => r.pa >= 150);
const fitP = linfit(P1.map(r => r.rat), P1.map(r => r.ra9), P1.map(r => r.outs)), fitE = linfit(P1.map(r => r.rat), P1.map(r => r.era), P1.map(r => r.outs)), fitB = linfit(B1.map(r => r.rat), B1.map(r => r.rpg), B1.map(r => r.pa));
const fitF = linfit(P1.map(r => r.rat), P1.map(r => r.fip), P1.map(r => r.outs));
console.log(`\nPitchers (>=30 IP) n=${P1.length}: RA9 = ${fitP.a.toFixed(2)} ${fitP.b.toFixed(3)}*rating; ERA slope ${fitE.b.toFixed(3)}; FIP slope ${fitF.b.toFixed(3)}`);
console.log(`Hitters (>=150 PA) n=${B1.length}: runs/38PA = ${fitB.a.toFixed(2)} + ${fitB.b.toFixed(3)}*rating`);
for (const r of P1) { r.res = r.ra9 - (fitP.a + fitP.b * r.rat); r.resE = r.era - (fitE.a + fitE.b * r.rat); r.resF = r.fip - (fitF.a + fitF.b * r.rat); }
for (const r of B1) r.res = r.rpg - (fitB.a + fitB.b * r.rat);
/* club-season level: mean residual per club-season (weighted) */
const club = {}; for (const r of P1) { const c = club[r.k] = club[r.k] || { pw: 0, p: 0, pe: 0, pf: 0, bw: 0, b: 0, bab: 0, bfw: 0 }; c.pw += r.outs; c.p += r.outs * r.res; c.pe += r.outs * r.resE; c.pf += r.outs * r.resF; c.bab += r.babip * r.bf; c.bfw += r.bf; }
for (const r of B1) { const c = club[r.k] = club[r.k] || { pw: 0, p: 0, pe: 0, pf: 0, bw: 0, b: 0, bab: 0, bfw: 0 }; c.bw += r.pa; c.b += r.pa * r.res; }
const CK = Object.keys(club).filter(k => club[k].pw && club[k].bw);
const cp = CK.map(k => club[k].p / club[k].pw), cb = CK.map(k => club[k].b / club[k].bw), ce = CK.map(k => club[k].pe / club[k].pw), cf = CK.map(k => club[k].pf / club[k].pw);
console.log(`\nClub-season mean residual SD (n=${CK.length}): pitchers RA9 ${sd(cp).toFixed(3)} · ERA ${sd(ce).toFixed(3)} · FIP ${sd(cf).toFixed(3)} | hitters runs/38PA ${sd(cb).toFixed(3)}`);
/* regress club pitcher residual on context */
const feat = k => { const c = ctx[k] || {}; return [1, (tdef[k] - 50) / 10, (c.dc - 55) / 10, (c.bab - .0016) * 1000, c.bp, (c.park - 1) * 10]; };
const names = ['const', 'field def (per 10)', 'def coach (per 10)', 'analyst bab (per .001)', 'battery plan (boost)', 'park HR (per .1)'];
const Xp = CK.map(feat), wp = CK.map(k => club[k].pw);
const bP = mfit(Xp, cp, wp), bE = mfit(Xp, ce, wp), bF = mfit(Xp, cf, wp);
const spread = i => sd(Xp.map(x => x[i]));
console.log('\nClub pitcher RA9/ERA residual on club context (coef; club SD of factor; RA9 effect at ±1 SD):');
for (let i = 1; i < names.length; i++) console.log(`  ${names[i]}: RA9 ${bP[i].toFixed(3)} · ERA ${bE[i].toFixed(3)} · FIP ${bF[i].toFixed(3)}; SD ${spread(i).toFixed(2)} -> ±${Math.abs(bP[i] * spread(i)).toFixed(2)} RA9`);
/* pitcher coach boost (individual) */
const P2 = P1.filter(r => r.cb != null), B2 = B1.filter(r => r.cb != null);
const fcb = mfit(P2.map(r => [1, r.rat, r.cb]), P2.map(r => r.ra9), P2.map(r => r.outs)), fbb = mfit(B2.map(r => [1, r.rat, r.cb]), B2.map(r => r.rpg), B2.map(r => r.pa));
console.log(`\nCoach boost: pitchers SD ${sd(P2.map(r => r.cb)).toFixed(2)} (RA9 per +1: ${fcb[2].toFixed(3)}, = ${(fcb[2] / fcb[1]).toFixed(2)} rating pts) · hitters SD ${sd(B2.map(r => r.cb)).toFixed(2)} (runs/38PA per +1: ${fbb[2].toFixed(3)}, = ${(fbb[2] / fbb[1]).toFixed(2)} rating pts)`);
console.log(`  RA9 effect of ±1 SD pitcher coach boost: ±${Math.abs(fcb[2] * sd(P2.map(r => r.cb))).toFixed(2)}; hitter runs/38PA ±${Math.abs(fbb[2] * sd(B2.map(r => r.cb))).toFixed(3)} (pitcher ±1 rating = ${Math.abs(fcb[1]).toFixed(3)} RA9, hitter ±1 rating = ${fbb[1].toFixed(3)} runs/38PA)`);
/* team strength split: club-season team quality = mean hitter rating (PA weighted) + fielding */
const tq = {}; for (const r of bat) { const T = tq[r.k] = tq[r.k] || { w: 0, s: 0 }; T.w += r.pa; T.s += r.pa * r.rat; } for (const k in tq) tq[k] = tq[k].s / tq[k].w;
const keys = Object.keys(tq).sort((a, b) => tq[a] - tq[b]), third = Math.floor(keys.length / 3), weak = new Set(keys.slice(0, third)), strong = new Set(keys.slice(-third));
const wm = (L, f, w) => L.reduce((s, r) => s + f(r) * w(r), 0) / L.reduce((s, r) => s + w(r), 0);
for (const [lab, S] of [['weak third', weak], ['strong third', strong]]) {
  const p = P1.filter(r => S.has(r.k)), b = B1.filter(r => S.has(r.k));
  console.log(`${lab} clubs (by lineup rating): pitchers RA9 resid ${wm(p, r => r.res, r => r.outs).toFixed(3)}, ERA ${wm(p, r => r.resE, r => r.outs).toFixed(3)}, FIP ${wm(p, r => r.resF, r => r.outs).toFixed(3)}, BABIP ${wm(p, r => r.babip, r => r.bf).toFixed(3)}, field def ${mean([...S].map(k => tdef[k])).toFixed(1)} | hitters runs/38PA resid ${wm(b, r => r.res, r => r.pa).toFixed(3)}`);
}
/* movers: same player, consecutive seasons, different club */
function movers(L, wkey) { const by = {}; for (const r of L) (by[r.pk] = by[r.pk] || []).push(r); const out = [];
  for (const rs of Object.values(by)) { rs.sort((a, b) => a.y - b.y); for (let i = 1; i < rs.length; i++) if (rs[i].y === rs[i - 1].y + 1 && rs[i].t !== rs[i - 1].t) out.push([rs[i - 1], rs[i]]); } return out; }
const mp = movers(P1), mb = movers(B1);
const dq = ([a, b]) => tq[b.k] - tq[a.k];
const up = mp.filter(m => dq(m) > 1), dn = mp.filter(m => dq(m) < -1);
const d = (L, f) => mean(L.map(([a, b]) => f(b) - f(a)));
console.log(`\nPitcher movers n=${mp.length}: to stronger lineup (n=${up.length}) ΔRA9 resid ${d(up, r => r.res).toFixed(2)}, ΔERA ${d(up, r => r.resE).toFixed(2)}; to weaker (n=${dn.length}) ΔRA9 ${d(dn, r => r.res).toFixed(2)}, ΔERA ${d(dn, r => r.resE).toFixed(2)}`);
const ub = mb.filter(m => dq(m) > 1), db = mb.filter(m => dq(m) < -1);
console.log(`Hitter movers n=${mb.length}: to stronger (n=${ub.length}) Δruns/38PA resid ${d(ub, r => r.res).toFixed(3)}; to weaker (n=${db.length}) ${d(db, r => r.res).toFixed(3)}`);
/* veteran FA-type pitchers (age >= 30) moving to stronger club */
const vet = up.filter(([a]) => a.age >= 30);
console.log(`Pitchers 30+ moving to stronger club n=${vet.length}: Δrating ${d(vet, r => r.rat).toFixed(2)}, ΔRA9 ${d(vet, r => r.ra9).toFixed(2)}, ΔERA ${d(vet, r => r.era).toFixed(2)}, ΔRA9 resid ${d(vet, r => r.res).toFixed(2)}`);
