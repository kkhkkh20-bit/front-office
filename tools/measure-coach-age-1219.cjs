/* Coach age fall + wider coach market (cafe 12-19). Plays SEEDS headless for SEASONS seasons with BASE and NEW engines (same seed, own worlds).
   Monthly (day 2, after coachMarketMonth): market size (regular candidates) and top candidates (지도+육성 >= 122).
   Each winter (Jan 3): every club's head coaches; change of 지도+육성 since last winter per coach who kept his role (a role move rescales 지도·육성), by age band, user club vs AI clubs. OB coaches skipped (they age in obYear).
   Use: BASE=<main engine.js> ENGINE=dist/engine.js SEEDS=11,22,33 SEASONS=3 JOBS=3 node tools/measure-coach-age-1219.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const ROOT = path.resolve(__dirname, '..'), env = (k, d) => process.env[k] || d;
const NEW = path.resolve(env('ENGINE', path.join(ROOT, 'dist/engine.js'))), BASE = path.resolve(env('BASE', NEW));
const H = require('./lib/headless-season.cjs');

function run(seed, seasons, engine) {
  const src = fs.readFileSync(engine, 'utf8');
  const body = H.measure + String.raw`
const y0=G.year, mon=[], win=[]; let n=0, lastM=null, lastW=null;
const snap=()=>{ const o={}; for(const t of G.teams){ const C=G.coach[t.id]; if(!C)continue; for(const k of CKEYS){ const c=C[k]; if(c)o[c.id]={tid:t.id,k,age:c.age||0,v:(c.sk||45)+(c.dv||45),ob:!!c.ob}; } } return o; };
while(n++<3000){ const o=dobj(G.day);
  if(o.d===2&&lastM!==o.y*100+o.m){ lastM=o.y*100+o.m; const M=(G.cmarket||[]).filter(c=>!cpMarketExtra(c)); mon.push([o.m,M.length,M.filter(c=>cmVal(c)>=122).length]); }
  if(o.m===1&&o.d===3&&lastW!==o.y){ lastW=o.y; win.push(snap()); if(G.year>=y0+seasons)break; }
  if(!step())break; }
return {user:G.user,mon,win};`;
  return new Function('SEED', 'seasons', src + ';' + body)(seed, seasons);
}
if (process.argv[2] === '--run') { const r = run(+process.argv[3], +process.argv[4], process.argv[5]); process.send ? process.send(r) : console.log(JSON.stringify(r)); }
else (async () => {
  const seeds = env('SEEDS', '11,22,33').split(',').map(Number), seasons = +env('SEASONS', '3'), jobs = +env('JOBS', '3');
  const work = []; for (const s of seeds) for (const [tag, eng] of [['before', BASE], ['after', NEW]]) work.push(() => child(['--run', String(s), String(seasons), eng]).then(r => ({ s, tag, r })));
  const all = []; let i = 0; await Promise.all(Array.from({ length: jobs }, async () => { while (i < work.length) { const j = i++; all[j] = await work[j](); } }));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(all));
  report(all);
})().catch(e => { console.error(e); process.exit(1); });
function child(args) { return new Promise((ok, no) => { const c = cp.fork(__filename, args, { execArgv: ['--max-old-space-size=6144'], stdio: ['ignore', 'pipe', 'inherit', 'ipc'] }); let m = null; c.on('message', x => { m = x; }); c.on('exit', code => code === 0 ? ok(m) : no(new Error('child exit ' + code))); }); }
function report(all) {
  const band = a => a >= 66 ? '66+' : a >= 62 ? '62-65' : '<62', f = x => x.toFixed(2);
  for (const tag of ['before', 'after']) {
    const R = all.filter(x => x.tag === tag); let mn = 0, ms = 0, mt = 0; const d = {};
    for (const { r } of R) { for (const [, size, top] of r.mon) { mn++; ms += size; mt += top; }
      for (let k = 1; k < r.win.length; k++) { const A = r.win[k - 1], B = r.win[k]; for (const id in B) { const a = A[id], b = B[id]; if (!a || b.ob || a.k !== b.k) continue; const key = (b.tid === r.user ? 'user ' : 'ai ') + band(b.age), o = d[key] || (d[key] = [0, 0, 0]); o[0]++; o[1] += b.v - a.v; if (b.v < a.v) o[2]++; } } }
    console.log(`== ${tag}: market per month ${f(ms / mn)} candidates, top (지도+육성 122+) ${f(mt / mn)} (${mn} months)`);
    for (const key of Object.keys(d).sort()) { const o = d[key]; console.log(`  ${key}: n=${o[0]} mean change ${f(o[1] / o[0])} · fell ${(100 * o[2] / o[0]).toFixed(1)}%`); }
  }
}
