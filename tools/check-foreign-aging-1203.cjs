'use strict';
/* Foreign vs domestic aging (owner 12-03 "외국인도 하락이 한국인처럼").
   Spectator run per seed; every winter develop() call on a league-club player is recorded:
   change = ovr(r + deferred June decline) after minus before (the full yearly aging step).
   Also a twin probe: each 30+ domestic player is cloned as a foreign player and both run
   develop() under the same hash seed, so any foreign-only branch in develop() shows as a gap.
   Each October: age profile of regulars (1군 300 PA / 240 outs) on the two best clubs and league-wide.
   node tools/check-foreign-aging-1203.cjs [--seeds 1,2,3] [--seasons 4]  (bare-winter quick version: check-foreign-aging-fast-1203.cjs) */
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');

const { values } = parseArgs({ options: { seeds: { type: 'string', default: '1,2,3' }, seasons: { type: 'string', default: '4' } } });
const seeds = values.seeds.split(',').map(Number), seasons = Number(values.seasons);

const src = `
DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp)throw Error(refused||'no spectator');
const full=p=>{ const r={...p.r}; for(const k in (p.declP||{}))if(r[k]!=null)r[k]+=p.declP[k]; return ovr({...p,r}); };
const lg=new Set(G.teams.map(t=>t.id)); let inTurn=false, twin=null;
const dev0=develop;
develop=function(p){
  const rec=inTurn&&!twin&&p.team!=null&&lg.has(p.team)&&!p.prospect;
  const o0=rec?full(p):0, a=p.age;
  if(rec&&!p.foreign&&a>=30){ /* twin probe on a deep copy: domestic vs same player flagged foreign */
    const run=f=>{ const q=JSON.parse(JSON.stringify(p)); q.id=p.id; if(f){ q.foreign='용병'; delete q.draft; } const keep=G.players[p.id]; G.players[p.id]=q; twin=1; let o;
      try{ withRng(rngHash('twin-aging',p.id,G.year),()=>dev0(q)); o=full(q); } finally{ twin=null; G.players[p.id]=keep; } return o-o0; };
    const nl=G.news&&G.news.length, ml=G.mail&&G.mail.length;
    const d0=run(false), d1=run(true); if(G.news&&G.news.length>nl)G.news.splice(0,G.news.length-nl); if(G.mail&&G.mail.length>ml)G.mail.splice(0,G.mail.length-ml);
    out.twin.push({a,d0,d1,o0});
  }
  const r=dev0.apply(this,arguments);
  if(rec)out.rows.push({id:p.id,f:p.foreign?1:0,a,o0,d:full(p)-o0,disp:dvRaw(o0),u:p.team===G.user?1:0});
  return r;
};
const out={rows:[],twin:[],skip:[],prof:[]}; const profY=new Set();
const regs=(tid,y)=>Object.values(G.players).filter(p=>p.team===tid&&!p.prospect).filter(p=>{ const h=seasonTotal(p,y,'1군'); return h&&(p.isP?(h.outs||0)>=240:(h.pa||0)>=300); });
let y0=G.year, guard=0;
while(G.year<y0+seasons){
  const y=G.year; inTurn=true; advance('day'); inTurn=false;
  if(dobj(G.day).m===10&&!profY.has(y)){ profY.add(y); let ord=[]; try{ ord=standingsNow().map(x=>x.tid); }catch(e){}
    const pr=(L,k)=>{ const A=L.map(p=>p.age); out.prof.push({y,k,n:A.length,mean:A.reduce((a,b)=>a+b,0)/Math.max(1,A.length),s33:A.filter(a=>a>=33).length,s35:A.filter(a=>a>=35).length,f:L.filter(p=>p.foreign).length}); };
    pr(ord.slice(0,2).flatMap(t=>regs(t,y)),'top2'); pr(G.teams.flatMap(t=>regs(t.id,y)),'league'); }
  if(G.year!==y){ /* foreigners on a league club who did not age this winter */
    const seen=new Set(out.rows.filter(r=>r.y==null).map(r=>(r.y=y,r.id)));
    for(const p of Object.values(G.players))if(p.foreign&&p.team!=null&&lg.has(p.team)&&!(p.oh||[]).some(h=>h.y===y)&&seasonTotal(p,y,'1군'))out.skip.push({id:p.id,age:p.age,y});
    log('season '+y+' done: rows '+out.rows.length);
  }
  if(++guard>3000)throw Error('stalled');
}
return out;`;

const { engine, core } = build({ ...(process.env.AGING_ROOT ? { root: process.env.AGING_ROOT } : {}), write: false, embedded3d: false }); /* AGING_ROOT: measure another checkout (before/after) */
const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
const dvRawN = new Function(core + '\nreturn FrontOfficeCore.dvRaw;')();
const run = new Function('Math', 'seasons', 'log', engine + src);
const all = { rows: [], twin: [], skip: [], prof: [] };
for (const seed of seeds) {
  const math = Object.create(Math); math.random = seededRandom(seed);
  const t = Date.now();
  const o = run(math, seasons, m => console.log('seed ' + seed + ': ' + m));
  for (const k in all) all[k].push(...o[k]);
  console.log('seed ' + seed + ' ' + Math.round((Date.now() - t) / 1000) + 's');
}
const band = a => a <= 30 ? null : a <= 33 ? '31-33' : a <= 35 ? '34-35' : '36+';
const agg = (rows, key) => { const m = {}; for (const r of rows) { const b = key(r); if (!b) continue; (m[b] = m[b] || []).push(r.d); } return m; };
const fmt = L => L ? `n=${String(L.length).padStart(4)} mean ${(L.reduce((s, x) => s + x, 0) / L.length).toFixed(2).padStart(6)}` : 'n=   0';
const show = (title, rows) => { console.log('\n== ' + title + ' (internal 20-80 overall, yearly change)');
  for (const b of ['31-33', '34-35', '36+']) { const f = agg(rows.filter(r => r.f), r => band(r.a))[b], d = agg(rows.filter(r => !r.f), r => band(r.a))[b];
    console.log(b.padEnd(6) + ' foreign ' + fmt(f) + ' | domestic ' + fmt(d)); } };
show('all league-club players', all.rows);
show('elite (display 80+ before winter)', all.rows.filter(r => r.disp >= 80));
show('strong (display 75+ before winter)', all.rows.filter(r => r.disp >= 75));
console.log('\n== display 75+ before winter, by age (display points per winter)');
const dvd = r => dvRawN(r.o0 + r.d) - dvRawN(r.o0);
for (let a = 33; a <= 37; a++) { const B = all.rows.filter(r => r.disp >= 75 && r.a === a), f = B.filter(r => r.f), d = B.filter(r => !r.f), m = L => L.length ? (L.reduce((s, r) => s + dvd(r), 0) / L.length).toFixed(2) : '-';
  console.log(String(a).padEnd(4) + ` foreign n=${f.length} ${m(f)} | domestic n=${d.length} ${m(d)}`); }
console.log('\n== regulars age profile (October): year group n mean-age 33+ 35+ foreign');
for (const x of all.prof) console.log(`${x.y} ${x.k.padEnd(6)} n=${x.n} age ${x.mean.toFixed(1)} 33+ ${x.s33} 35+ ${x.s35} foreign ${x.f}`);
console.log('\n== twin probe (same player and seed, domestic vs flagged foreign)');
for (const b of ['31-33', '34-35', '36+']) { const T = all.twin.filter(x => band(x.a) === b); if (!T.length) continue;
  const m = k => (T.reduce((s, x) => s + x[k], 0) / T.length).toFixed(3); const diff = T.filter(x => Math.abs(x.d0 - x.d1) > 1e-9).length;
  console.log(b.padEnd(6) + ` n=${T.length} domestic ${m('d0')} foreign ${m('d1')} differing ${diff}`); }
console.log('\n== foreigners on a league club who skipped winter aging: ' + all.skip.length + (all.skip.length ? ' ' + JSON.stringify(all.skip.slice(0, 10)) : ''));
