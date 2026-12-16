/* report for tools/measure-coach-mult-1216.cjs */
const fs=require('fs');
module.exports=function(files){
const stat=(M,label)=>{ M.sort((a,b)=>a-b); const q=p=>M[Math.min(M.length-1,Math.floor(p*M.length))].toFixed(3); const mean=M.reduce((a,b)=>a+b,0)/M.length;
  console.log(label,'n',M.length,'mean',mean.toFixed(3),'min',M[0].toFixed(3),'p1',q(.01),'p5',q(.05),'p25',q(.25),'p50',q(.5),'p75',q(.75),'p95',q(.95),'p99',q(.99),'max',M[M.length-1].toFixed(3),'| =.95(빈자리45)',(M.filter(x=>Math.abs(x-.95)<1e-4).length/M.length*100).toFixed(1)+'%','<=.86',M.filter(x=>x<=.86).length,'>=1.17',M.filter(x=>x>=1.17).length); };
let dev=[],jul=[],out=0,teamsDev=[],teamsJul=[],young=[]; const club={};
for(const f of files){ const D=JSON.parse(fs.readFileSync(f)); for(const [tid,age,o0,m,raw,o1] of D.dev){ out+=raw; dev.push(...m); const a=m.reduce((x,y)=>x+y,0)/m.length; (club[f+tid]=club[f+tid]||[]).push(a); if(age<=25)young.push([a,o1-o0]); }
  for(const [tid,age,m] of D.jul)jul.push(...m);
  for(const r of D.teams){ if(r[1].includes('7월 1일'))teamsJul.push(r); else teamsDev.push(r); } }
console.log('raw outside .85~1.18:',out);
stat(dev,'winter develop'); stat(jul,'Jul 1 season');
const agg=(L,l)=>{ const n=L.length; const s=i=>L.reduce((a,r)=>a+r[i],0)/n; console.log(l,'club-days',n,'seats',s(3).toFixed(1),'empty',s(4).toFixed(2),'pending',s(5).toFixed(2),'away',s(6).toFixed(2),'sample date',L[0]&&L[0][1]); };
agg(teamsDev,'coach seats at develop'); agg(teamsJul,'coach seats Jul 1');
const T=Object.values(club).map(L=>L.reduce((a,b)=>a+b,0)/L.length).sort((a,b)=>a-b); console.log('club mean mult per seed min',T[0].toFixed(3),'max',T[T.length-1].toFixed(3));
for(const [a,b] of [[0,.96],[.96,.98],[.98,1],[1,1.02],[1.02,9]]){ const L=young.filter(x=>x[0]>=a&&x[0]<b); if(L.length)console.log('age<=25 avg mult',a,'-',b,'n',L.length,'ovr change',(L.reduce((s,x)=>s+x[1],0)/L.length).toFixed(2)); }
};
