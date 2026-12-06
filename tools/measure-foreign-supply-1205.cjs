'use strict';
/* 12-05b2: user-facing foreign hitter supply by position, one winter after the opening season.
   (A) scout finds with a position focus (newForeign src scout, flv 3 and 6): overall by forced position.
   (B) overseas inquiry pool (spotlight + deep rosters): hitters a KBO club may ask and who are not 'no interest', by position/quality.
   node tools/measure-foreign-supply-1205.cjs [--engine dist/engine.js] */
const fs = require('node:fs'), path = require('node:path');
const eng = process.argv.includes('--engine') ? process.argv[process.argv.indexOf('--engine') + 1] : path.resolve(__dirname, '../dist/engine.js');
const src = fs.readFileSync(eng, 'utf8') + String.raw`
return (()=>{ DEMO.on=false; newGame(3); G.day=dnum(G.year,12,5); const out={scout:{},pool:{}};
  const P=['C','SS','2B','CF','3B','1B','LF','RF'];
  withRng(rngHash('supply1205'),()=>{ for(const flv of [3,6]) for(const pos of P){ const L=[]; for(let i=0;i<300;i++){ const n0=G.nextId; const q=newForeign('용병',{src:'scout',finder:G.user,flv,pos,isP:false}); L.push(ovr(q)); delete G.players[q.id]; G.nextId=n0; } out.scout[flv+':'+pos]=L; } });
  const W=[...(G.wps?.L||[]),...(typeof ovrAll==='function'?ovrAll():[])];
  for(const e of W){ if(e.P)continue; const t=ovqTarget(e.i); if(!t||t.k!=='wps'||t.kind!=='용병')continue; const why=ovqWhy(G.user,e.i); if(why){ const r=why.replace(/^.*?\(는\) /,"").slice(0,30); out.why=out.why||{}; out.why[r]=(out.why[r]||0)+1; } const o=wpsOvr(e); const k=e.ps||'?'; (out.pool[k]=out.pool[k]||[]).push({o,ok:why?0:1,lg:e.lg}); }
  return out; })();`;
const seeded = new Function(fs.readFileSync(eng, 'utf8').slice(0, 0) + 'return null');
const math = Object.create(Math); let a = 1205; math.random = () => { a = a + 1831565813 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const out = new Function('Math', src)(math);
const mean = L => L.reduce((s, v) => s + v, 0) / L.length, q = (L, p) => { const s = [...L].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
console.log('(A) scout finds with focus: mean overall / 90th pct / share >= 60');
for (const k of Object.keys(out.scout)) { const L = out.scout[k]; console.log(`  flv ${k}: ${mean(L).toFixed(1)} / ${q(L, .9).toFixed(1)} / ${(100 * L.filter(v => v >= 60).length / L.length).toFixed(0)}%`); }
console.log('sample refusal:', out.why); console.log('(B) overseas inquiry pool, foreign-slot hitters (all / askable now / askable with overall >= 58)');
let tot = 0, totOk = 0, totGood = 0; const rows = [];
for (const [k, L] of Object.entries(out.pool)) { const ok = L.filter(x => x.ok), good = ok.filter(x => x.o >= 58); tot += L.length; totOk += ok.length; totGood += good.length; rows.push([k, L.length, ok.length, good.length, good.length ? mean(good.map(x => x.o)).toFixed(1) : '-']); }
for (const r of rows) console.log(`  ${r[0]}: ${r[1]} / ${r[2]} / ${r[3]} (${(100 * r[3] / totGood).toFixed(0)}% of good askable, mean ${r[4]})`);
const prem = rows.filter(r => ['C', 'SS', '2B', 'CF'].includes(r[0])).reduce((s, r) => s + r[3], 0);
console.log(`  premium C/SS/2B/CF share of good askable: ${(100 * prem / totGood).toFixed(0)}% (${prem}/${totGood})`);
