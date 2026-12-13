'use strict';
/* sponsor-1213 report: node tools/report-sponsor-1213.cjs before.json after.json
   Inputs come from tools/measure-longrun-1212.cjs --extension tools/lib/spon-1213-measure.js (3 seeds x 5 seasons).
   Prints the league sponsor income per season, per-club min/avg/max and company variety (repeat ratio = 1 - distinct companies / contracts). */
const fs=require('node:fs');
const [bf,af]=process.argv.slice(2); if(!bf||!af)throw Error('usage: before.json after.json');
const LAB=['스폰서 계약','스폰서','메인 스폰서','스폰서 성과 보너스'];
const runs=f=>{ const j=JSON.parse(fs.readFileSync(f,'utf8')); const S=j.seeds||j.runs||j; return (Array.isArray(S)?S:Object.values(S)).map(s=>({seed:s.seed,rows:s.rows||s.seasons||[]})); };
const income=t=>{ const inc=t.settlement&&t.settlement.inc||[]; let v=0; for(const [l,x] of inc)if(LAB.includes(l))v+=x; return v; };
function summary(f){ const out={years:{},clubs:[],user:{contracts:new Map()},ai:{contracts:new Map()}};
  for(const r of runs(f))for(const row of r.rows){ const T=row.finance&&row.finance.teams||[]; const idx=row.index; if(!T.length)continue;
    const L=T.map(income); (out.years[idx]=out.years[idx]||[]).push(L.reduce((a,b)=>a+b,0)); if(idx>=2)out.clubs.push(...L);
    const e=row.extension; if(!e)continue;
    if(e.book){ for(const c of [...e.book.c,...e.book.hist])out.user.contracts.set(r.seed+':'+c.slot+':'+c.co+':'+c.y0,r.seed+':'+c.co); }
    for(const tid in e.ai||{})for(const c of e.ai[tid])out.ai.contracts.set(r.seed+':'+tid+':'+c.slot+':'+c.co+':'+c.s0,r.seed+':'+tid+':'+c.co); }
  return out; }
const B=summary(bf), A=summary(af);
const eok=v=>(v/100).toFixed(1)+'억';
console.log('| 시즌 | 이전 리그 합계(3시드 평균) | 이후 | 차이 |'); console.log('|---|---|---|---|');
for(const i of Object.keys(B.years).sort((a,b)=>a-b)){ const b=B.years[i].reduce((x,y)=>x+y,0)/B.years[i].length, a=(A.years[i]||[0]).reduce((x,y)=>x+y,0)/((A.years[i]||[1]).length); console.log(`| ${i} | ${eok(b)} | ${eok(a)} | ${((a/b-1)*100).toFixed(1)}% |`); }
const tot=o=>Object.entries(o.years).filter(([i])=>i>=2).flatMap(([,v])=>v).reduce((x,y)=>x+y,0);
console.log(`\n2~5시즌 리그 합계 차이: ${((tot(A)/tot(B)-1)*100).toFixed(1)}%`);
const mm=L=>{ const s=[...L].sort((a,b)=>a-b); return `${eok(s[0])} / ${eok(s.reduce((a,b)=>a+b,0)/s.length)} / ${eok(s[s.length-1])}`; };
console.log('\n| 구단별 시즌 스폰서 수입(2~5시즌) | 최소 / 평균 / 최대 |'); console.log('|---|---|'); console.log(`| 이전 | ${mm(B.clubs)} |`); console.log(`| 이후 | ${mm(A.clubs)} |`);
const rep=M=>{ const v=[...M.values()]; const by={}; for(const k of M.keys()){ const s=k.split(':')[0]; (by[s]=by[s]||[]).push(M.get(k)); } return {n:v.length,uniq:new Set(v).size,ratio:v.length?1-new Set(v).size/v.length:0}; };
const ru=rep(B.user.contracts), ra=rep(A.user.contracts), ai=rep(A.ai.contracts);
console.log('\n| 기업 다양성 | 계약 수 | 서로 다른 기업 | 반복 비율 |'); console.log('|---|---|---|---|');
console.log(`| 이전 · 우리 구단 | ${ru.n} | ${ru.uniq} | ${(ru.ratio*100).toFixed(0)}% |`);
console.log(`| 이후 · 우리 구단 | ${ra.n} | ${ra.uniq} | ${(ra.ratio*100).toFixed(0)}% |`);
console.log(`| 이후 · AI 구단(구단별) | ${ai.n} | ${ai.uniq} | ${(ai.ratio*100).toFixed(0)}% |`);
