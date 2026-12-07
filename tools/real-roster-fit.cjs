'use strict';
/* Fit the real-roster estimator's forward model (12-08) from calibration samples made by
   tools/real-roster-calibrate.cjs, and rewrite the coefficient block in src/engine/players/22g_real_est.js.
   Forward model: each per-PA (batters) or per-BF (pitchers) rate is linear in the ratings, fitted by
   sample-weighted least squares, separately for 1군 and 퓨처스. The estimator inverts it (MAP solve).
   Usage: node tools/real-roster-fit.cjs [--fit 1,2,3,4] [--test 5,6] [--write]
   Prints the round-trip table (rating -> sim season -> estimate) on the held-out seeds. */
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const vm = require('node:vm');

const { values } = parseArgs({ options: {
  fit: { type: 'string', default: '1,2,3,4' }, test: { type: 'string', default: '5,6' },
  write: { type: 'boolean' }, dir: { type: 'string', default: 'artifacts/real-roster' },
} });
const root = path.resolve(__dirname, '..');
const estFile = path.join(root, 'src/engine/players/22g_real_est.js');
const load = s => JSON.parse(fs.readFileSync(path.join(root, values.dir, 'cal-' + s + '.json'), 'utf8'));
const seedsOf = s => s.split(',').filter(Boolean).map(Number);
const fitSets = seedsOf(values.fit).map(load), testSets = seedsOf(values.test).map(load);

/* Engine source gives the rate definitions (RR_RATES) so fit and estimator never drift apart. */
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(estFile, 'utf8') + '\nthis.RR=RR_RATES;this.EST={rrEstBat,rrEstPit,rrLgOf};', ctx);
const { RR } = ctx;

function solve(A, b) { // Gaussian elimination, small dense systems
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[n] / row[i]);
}
function wls(X, y, w) {
  const k = X[0].length, A = Array.from({ length: k }, () => Array(k).fill(0)), b = Array(k).fill(0);
  for (let i = 0; i < X.length; i++) for (let a = 0; a < k; a++) { b[a] += w[i] * X[i][a] * y[i]; for (let c = 0; c < k; c++) A[a][c] += w[i] * X[i][a] * X[i][c]; }
  for (let a = 1; a < k; a++) A[a][a] += 1e-6;
  const beta = solve(A, b);
  let ss = 0, sw = 0; for (let i = 0; i < X.length; i++) { const e = y[i] - X[i].reduce((s, x, j) => s + x * beta[j], 0); ss += w[i] * e * e; sw += w[i]; }
  return { beta, rmse: Math.sqrt(ss / sw) };
}
const mid = (row, k) => (row.r0[k] + row.r1[k]) / 2;
const rowsOf = (sets, isP, lvl, min) => sets.flatMap(s => s.rows).filter(r => r.isP === isP && r[lvl] && (isP ? r[lvl].bf : r[lvl].pa) >= min);

const coef = { lg: {}, bat: {}, pit: {}, sta: null, pos: {} };
for (const lvlKey of ['a', 'f']) {
  const lvl = lvlKey === 'a' ? '1군' : '퓨처스';
  const L = fitSets.map(s => s.lg[lvl]);
  const tot = {}; for (const t of L) for (const k in t) tot[k] = (tot[k] || 0) + t[k];
  coef.lg[lvl] = ctx.EST.rrLgOf(tot);
  for (const [kind, isP, keys, min] of [['bat', false, RR.batKeys, 80], ['pit', true, RR.pitKeys, 80]]) {
    const R = rowsOf(fitSets, isP, lvlKey, min), out = {};
    for (const [name, rate] of Object.entries(isP ? RR.pit : RR.bat)) {
      const X = [], y = [], w = [];
      for (const row of R) { const v = rate(row[lvlKey]); if (!v || !(v.n > 0)) continue; X.push([1, ...keys.map(k => mid(row, k))]); y.push(v.x); w.push(v.n); }
      const { beta, rmse } = wls(X, y, w);
      /* model residual beyond binomial noise: mean of (e^2 - p(1-p)/n) */
      const p0 = coef.lg[lvl][isP ? 'pit' : 'bat'][name];
      let m2 = 0; for (let i = 0; i < X.length; i++) { const e = y[i] - X[i].reduce((s, x, j) => s + x * beta[j], 0); m2 += (e * e - p0 * (1 - p0) / w[i]) / X.length; }
      out[name] = { b: beta.map(v => +v.toPrecision(5)), m: +Math.sqrt(Math.max(1e-6, m2)).toPrecision(3), sd: +rmse.toPrecision(4), n: X.length };
    }
    coef[kind][lvl] = out;
  }
}
/* Stamina from usage (inverse regression: sta on outs per game and start share), per level: sta (1군), sta2 (퓨처스) */
for (const [key, lvlKey] of [['sta', 'a'], ['sta2', 'f']]) {
  const R = rowsOf(fitSets, true, lvlKey, 60), X = [], y = [], w = [];
  for (const row of R) { const h = row[lvlKey], g = h.g || 1; X.push([1, h.outs / g, (h.gs || 0) / g]); y.push(mid(row, 'sta')); w.push(Math.min(h.outs, 300)); }
  const { beta, rmse } = wls(X, y, w); coef[key] = { b: beta.map(v => +v.toPrecision(5)), sd: +rmse.toPrecision(4) };
}
/* Rating priors (mean, sd) per position (batters) / role (pitchers) from opening ratings. pos: every domestic club player,
   pos1: 1군 regulars (>= 200 PA / BF), used when most of a player's weighted sample is 1군. The calibration perturbation
   (sd SD, stamina .75 SD) is taken out of the spread so production priors match an unperturbed league. */
{
  const all = fitSets.flatMap(s => s.rows), SD = fitSets[0].sd;
  const stat = (L, k) => { const v = L.map(r => r.r0[k]); const m = v.reduce((a, b) => a + b, 0) / v.length, var0 = v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length;
    const pert = k === 'vit' ? 0 : k === 'sta' ? (SD * .75) ** 2 : SD * SD; return [+m.toFixed(2), +Math.sqrt(Math.max(16, var0 - pert)).toFixed(2)]; };
  const reg = r => r.a && (r.isP ? r.a.bf >= 200 : r.a.pa >= 200);
  const reg2 = r => !reg(r) && r.f && (r.isP ? r.f.bf >= 150 : r.f.pa >= 150);
  coef.pos1 = {}; coef.pos2 = {};
  for (const pos of ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']) {
    const L = all.filter(r => !r.isP && r.pos === pos), K = [...RR.batKeys, 'def', 'vit'];
    coef.pos[pos] = Object.fromEntries(K.map(k => [k, stat(L, k)]));
    const L1 = L.filter(reg); coef.pos1[pos] = Object.fromEntries(K.map(k => [k, stat(L1.length >= 20 ? L1 : all.filter(r => !r.isP && reg(r)), k)]));
    const L2 = L.filter(reg2); coef.pos2[pos] = Object.fromEntries(K.map(k => [k, stat(L2.length >= 20 ? L2 : all.filter(r => !r.isP && reg2(r)), k)]));
  }
  for (const role of ['SP', 'RP']) {
    const L = all.filter(r => r.isP && (r.role === role || (!r.role && role === 'RP')));
    coef.pos[role] = Object.fromEntries(['stf', 'ctl', 'sta'].map(k => [k, stat(L, k)]));
    coef.pos1[role] = Object.fromEntries(['stf', 'ctl', 'sta'].map(k => [k, stat(L.filter(reg), k)]));
    coef.pos2[role] = Object.fromEntries(['stf', 'ctl', 'sta'].map(k => [k, stat(L.filter(reg2), k)]));
  }
}
/* Pool target for rrNormalize: default world (seed 1, newGame) domestic club players on 2026-01-02, mean/sd */
coef.target = {
  bat: { con: [42.1, 11.0], pow: [42.0, 11.6], eye: [41.5, 11.1], spd: [43.2, 11.9], def: [44.7, 11.9], vit: [51.9, 8.6] },
  pit: { stf: [40.7, 10.6], ctl: [41.3, 10.4], sta: [42.1, 13.7] },
};
const block ='/*RR_COEF_BEGIN*/const RR_COEF=' + JSON.stringify(coef) + ';/*RR_COEF_END*/';
if (values.write) {
  const src = fs.readFileSync(estFile, 'utf8');
  fs.writeFileSync(estFile, src.replace(/\/\*RR_COEF_BEGIN\*\/[\s\S]*?\/\*RR_COEF_END\*\//, () => block));
  console.log('coefficients written to ' + path.relative(root, estFile));
}
/* reload the estimator with the new coefficients for the round-trip table */
const ctx2 = {}; vm.createContext(ctx2);
vm.runInContext(fs.readFileSync(estFile, 'utf8').replace(/\/\*RR_COEF_BEGIN\*\/[\s\S]*?\/\*RR_COEF_END\*\//, () => block) + '\nthis.EST={rrEstBat,rrEstPit,rrPrior};', ctx2);

function table(sets, label) {
  const lines = [];
  for (const [kind, isP, keys, min] of [['타자', false, ['con', 'pow', 'eye', 'spd'], 300], ['투수', true, ['stf', 'ctl', 'sta'], 250]]) {
    for (const lvlKey of ['a', 'f']) {
      const lvl = lvlKey === 'a' ? '1군' : '퓨처스';
      const R = sets.flatMap(s => s.rows.map(r => ({ ...r, lg: s.lg[lvl] }))).filter(r => r.isP === isP && r[lvlKey] && (isP ? r[lvlKey].bf : r[lvlKey].pa) >= (lvlKey === 'a' ? min : min / 2));
      if (R.length < 10) continue;
      const base = Object.fromEntries(keys.map(k => [k, []])), err = Object.fromEntries(keys.map(k => [k, []])), bias = Object.fromEntries(keys.map(k => [k, 0]));
      for (const row of R) {
        const line = { y: 2026, lvl, ...row[lvlKey], lg: row.lg };
        const est = isP ? ctx2.EST.rrEstPit([line], { role: row.role }) : ctx2.EST.rrEstBat([line], { pos: row.pos });
        const pri = ctx2.EST.rrPrior(isP ? 'pit' : 'bat', [line], isP ? (row.role === 'SP' ? 'SP' : 'RP') : row.pos);
        for (const k of keys) { const d = est.r[k] - mid(row, k); err[k].push(d * d); bias[k] += d / R.length; base[k].push((pri[k][0] - mid(row, k)) ** 2); }
      }
      lines.push('| ' + label + ' | ' + kind + ' | ' + lvl + ' | ' + R.length + ' | ' + keys.map(k => k + ' ' + Math.sqrt(err[k].reduce((a, b) => a + b, 0) / err[k].length).toFixed(1) + ' (' + (bias[k] >= 0 ? '+' : '') + bias[k].toFixed(1) + ')').join(' · ') + ' | ' + keys.map(k => Math.sqrt(base[k].reduce((a, b) => a + b, 0) / base[k].length).toFixed(1)).join(' · ') + ' |');
    }
  }
  return lines;
}
console.log('| 표본 | 구분 | 리그 | 선수 수 | 추정 RMSE (평균 편향) | 성적 없이 사전값만 쓸 때 RMSE |\n|---|---|---|---:|---|---|');
console.log([...table(fitSets, '맞춤 ' + values.fit), ...table(testSets, '검증 ' + values.test)].join('\n'));
for (const kind of ['bat', 'pit']) for (const lvl of ['1군', '퓨처스']) console.log(kind, lvl, Object.entries(coef[kind][lvl]).map(([k, v]) => k + ':' + v.b.join('/') + ' sd' + v.sd + ' n' + v.n).join(' | '));
console.log('sta', JSON.stringify(coef.sta), 'lg', JSON.stringify(coef.lg));
