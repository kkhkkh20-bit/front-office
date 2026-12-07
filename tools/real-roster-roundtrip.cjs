'use strict';
/* Stat-level round trip for the real-roster estimator (12-08). Diagnostic tool, never shipped.
   make <seed>:    from artifacts/real-roster/cal-<seed>.json write est-<seed>.json (ratings estimated from that season's
                   1군+퓨처스 lines) and true-<seed>.json (the opening ratings). Then run
                   node tools/real-roster-calibrate.cjs --seed S --ratings artifacts/real-roster/est-S.json --out artifacts/real-roster/rt-est-S.json
                   node tools/real-roster-calibrate.cjs --seed S --ratings artifacts/real-roster/true-S.json --burn 1 --out artifacts/real-roster/rt-true-S.json
   compare <seeds>: per-player stat gaps, original season vs re-sim with estimated ratings, next to the noise floor
                   (original vs re-sim with the true ratings on a shifted game stream). */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..'), dir = path.join(root, 'artifacts/real-roster');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'src/engine/players/22g_real_est.js'), 'utf8') + '\nthis.E={rrEstBat,rrEstPit,rrLgOf};', ctx);
const E = ctx.E, J = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const [mode, arg] = process.argv.slice(2);
if (mode === 'make') {
  const c = J('cal-' + arg + '.json'), est = {}, tru = {};
  for (const r of c.rows) {
    const lines = ['a', 'f'].filter(k => r[k]).map(k => ({ y: 2026, lvl: k === 'a' ? '1군' : '퓨처스', ...r[k], lg: c.lg[k === 'a' ? '1군' : '퓨처스'] }));
    est[r.id] = r.isP ? E.rrEstPit(lines, { role: r.role }).r : E.rrEstBat(lines, { pos: r.pos }).r;
    tru[r.id] = r.r0;
  }
  fs.writeFileSync(path.join(dir, 'est-' + arg + '.json'), JSON.stringify(est));
  fs.writeFileSync(path.join(dir, 'true-' + arg + '.json'), JSON.stringify(tru));
  console.log('wrote est/true for seed ' + arg + ': ' + Object.keys(est).length);
} else if (mode === 'compare') {
  const bat = { AVG: h => h.h / h.ab, OBP: h => (h.h + h.bb + h.hbp) / h.pa, SLG: h => (h.h + h.d + 2 * h.tr + 3 * h.hr) / h.ab, 'HR%': h => 100 * h.hr / h.pa, 'K%': h => 100 * h.so / h.pa, 'BB%': h => 100 * (h.bb + h.hbp) / h.pa, 'SB/600': h => 600 * h.sb / h.pa };
  const pit = { ERA: h => 27 * h.er / h.outs, FIP: h => (13 * h.hr + 3 * (h.bb + h.hbp) - 2 * h.so) * 3 / h.outs + 3.2, K9: h => 27 * h.so / h.outs, BB9: h => 27 * h.bb / h.outs, HR9: h => 27 * h.hr / h.outs, 'IP': h => h.outs / 3 };
  const out = ['| 구분 | 지표 | 선수 수 | 원래 평균 | 추정 능력 재시뮬 평균 | 같은 능력 재시뮬 평균 | 평균 차이 (추정−원래) | 선수별 차이 RMSE: 추정 능력 | 같은 능력·다른 난수 (잡음 바닥) |', '|---|---|---:|---:|---:|---:|---:|---:|---:|'];
  for (const [kind, F, isP, min] of [['타자', bat, false, 300], ['투수', pit, true, 250]]) {
    const pairs = [];
    for (const s of arg.split(',')) {
      const o = J('cal-' + s + '.json'), e = J('rt-est-' + s + '.json'), t = J('rt-true-' + s + '.json');
      const by = d => new Map(d.rows.map(r => [r.id, r]));
      const E2 = by(e), T2 = by(t);
      for (const r of o.rows) { if (r.isP !== isP || !r.a) continue; const n = isP ? r.a.bf : r.a.pa; const x = E2.get(r.id), y = T2.get(r.id);
        if (n >= min && x && x.a && y && y.a && (isP ? x.a.bf >= min / 2 && y.a.bf >= min / 2 : x.a.pa >= min / 2 && y.a.pa >= min / 2)) pairs.push([r.a, x.a, y.a]); }
    }
    for (const [name, f] of Object.entries(F)) {
      let se = 0, st = 0, mo = 0, me = 0, mt = 0;
      for (const [a, b, c] of pairs) { se += (f(b) - f(a)) ** 2; st += (f(c) - f(a)) ** 2; mo += f(a); me += f(b); mt += f(c); }
      const n = pairs.length, d = name === 'AVG' || name === 'OBP' || name === 'SLG' ? 3 : 2;
      out.push('| ' + kind + ' | ' + name + ' | ' + n + ' | ' + (mo / n).toFixed(d) + ' | ' + (me / n).toFixed(d) + ' | ' + (mt / n).toFixed(d) + ' | ' + ((me - mo) / n >= 0 ? '+' : '') + ((me - mo) / n).toFixed(d) + ' | ' + Math.sqrt(se / n).toFixed(d) + ' | ' + Math.sqrt(st / n).toFixed(d) + ' |');
    }
  }
  console.log(out.join('\n'));
}
