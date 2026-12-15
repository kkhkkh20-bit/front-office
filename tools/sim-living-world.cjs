'use strict';
/* Living world counters over several AI-only seasons: node tools/sim-living-world.cjs [seasons=4] [seed=1] */
const { build } = require('./build.cjs');
const seasons = Number(process.argv[2] || 4), seed = Number(process.argv[3] || 1);
const src = `
  DEMO.on = false; newGame(0, {real: true}); const refused = resignGM(); if (refused || !G.unemp) throw Error(refused || 'spectator');
  const C = {}; const inc = (y, k) => { const r = C[y] || (C[y] = {}); r[k] = (r[k] || 0) + 1; };
  const wrap = (name, f) => { const o = globalThis[name] ?? eval(name); return (...a) => f(o, ...a); };
  cpFromHs = wrap('cpFromHs', (o, ...a) => { const r = o(...a); if (r) inc(G.year, 'hsCoachToPool'); return r; });
  cpCatch = wrap('cpCatch', (o, ...a) => { const r = o(...a); if (r) inc(G.year, 'proCoachToPool'); return r; });
  cpHsCoach = wrap('cpHsCoach', (o, x, S) => { const r = o(x, S); if (!r.ch.length) {} inc(G.year, x.src === 'p' ? 'poolProToHsHead' : 'poolToHsHead'); return r; });
  cpToMarket = wrap('cpToMarket', (o, x) => { inc(G.year, x.track ? 'traineeHsToProMarket' : 'poolToProMarket'); return o(x); });
  cpTrainee = wrap('cpTrainee', (o, p, ret, opt) => { const r = o(p, ret, opt); if (r) inc(G.year, ret ? 'retiredToTraining' : 'undraftedToTraining'); return r; });
  hwYear = wrap('hwYear', (o) => { const r = o(); for (let i = 0; i < r; i++) inc(G.year, 'hsWinListed'); return r; });
  schStaffJoined = wrap('schStaffJoined', (o, k, tid) => { const w = k && k.hsWin, r = o(k, tid); if (r) inc(G.year, w ? 'hsWinHired' : 'hsCoachHiredByPro'); return r; });
  colYear = wrap('colYear', (o) => { const r = o(); if (r) { for (const k of ['left','pool','fromPool','gen']) for (let i = 0; i < (r[k]||0); i++) inc(G.year, 'col_' + k); } return r; });
  colSeniorFate = wrap('colSeniorFate', (o, p, y) => { const r = o(p, y); if (r) inc(G.year, 'colSenior_' + r); return r; });
  const snap = () => { const S = Object.values(G.schools || {}); const al = S.filter(s => s.coach && s.coach.alma);
    return { schools: S.length, almaHead: al.length, almaObHead: al.filter(s => s.coach.ob).length, poolHead: S.filter(s => s.coach && s.coach.cp).length,
      assistants: S.filter(s => s.cpAssist).length, almaAssist: S.filter(s => s.cpAssist && s.cpAssist.s === s.n).length,
      pool: (G.cpool || []).length, training: (G.cptr || []).length,
      proCoachesFromPool: Object.values(G.coach || {}).flatMap(c => Object.values(c || {})).filter(c => c && c.cp).length,
      proCoachesExHs: Object.values(G.coach || {}).flatMap(c => Object.values(c || {})).filter(c => c && c.hs).length,
      hs5Years: hs5Years(), hsOb: S.filter(s=>s.coach&&s.coach.ob).length, obFree: (G.ob||[]).filter(o=>obWhere(o).k==='free').length, obFreeAge: (G.ob||[]).filter(o=>obWhere(o).k==='free'&&o.age>=33&&o.age<=64&&o.path!=='media').length, obFreeSchool: (G.ob||[]).filter(o=>obWhere(o).k==='free'&&o.age>=33&&G.schools[o.school]).length, obN:(G.ob||[]).length, obK: Object.entries((G.ob||[]).reduce((a,o)=>{const k=obWhere(o).k;a[k]=(a[k]||0)+1;return a;},{})), hwTop2: Object.values(G.schools||{}).filter(S=>{ const ys=hs5Years().slice(0,3); return ys.filter(y=>{ const r=G.hs5.years[y].rank.findIndex(x=>x[0]===S.n); return r>=0&&r<HW_TOP; }).length>=2; }).map(S=>[S.n,S.coach&&S.coach.age,hwSince(S),hwQual(S),hwListed(S.coach||{})]), col: G.col ? Object.values(G.col.P).map(P => [P.n, P.coach && P.coach.name, P.coach && P.coach.age, P.coach && (P.coach.cp ? 'pool' : 'gen'), colRoster(P.n).length, colRoster(P.n).filter(x => x.hs).length, colPrestige(P.n)]) : null, alumniCoachRowsTop: Object.keys(G.schools || {}).map(n => [n, hwAlumniCoaches(n).length]).sort((a, b) => b[1] - a[1]).slice(0, 3) }; };
  const y0 = G.year; let last = G.year;
  while (G.year < y0 + seasons) { advance('day'); if (G.year !== last) { log(JSON.stringify({ year: last, counts: C[last] || {}, state: snap() })); last = G.year; } }
  log(JSON.stringify({ year: G.year, counts: C[G.year] || {}, state: snap() }));
`;
const { engine, core } = build({ write: false, embedded3d: false });
const run = new Function('Math', 'log', 'seasons', engine + src);
const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
const math = Object.create(Math); math.random = seededRandom(seed);
const t0 = Date.now();
run(math, m => console.log(((Date.now() - t0) / 1000 | 0) + 's ' + m), seasons);
