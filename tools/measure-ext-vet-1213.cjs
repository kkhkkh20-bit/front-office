/* cafe 12-13: how many 34+ 비FA 다년계약 AI clubs sign per season after the age cap was removed (aiExtVet).
   Reuses the check-dynasty-1206 step() runner (user club auto-managed, every other club AI). STRONG=0.
   Usage: node tools/measure-ext-vet-1213.cjs [seeds=11,22] [seasons=3]   (ENGINE=<engine.js> for another build) */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'), ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const dyn=fs.readFileSync(path.join(__dirname,'check-dynasty-1206.cjs'),'utf8');
const head=dyn.slice(dyn.indexOf('String.raw`')+11, dyn.indexOf('const U=()=>'));
const TAIL=String.raw`
const rows=[]; const has=typeof aiExtVet==='function';
if(has){ const f0=aiExtVet; aiExtVet=function(all,done){ const n0=done.length; const cand=all.filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age>=34&&faSvc(p)-(p.svc||0)<=1&&faSvc(p)-(p.svc||0)>=0).length; const r=f0(all,done);
  rows.push({y:G.year,cand,signed:done.slice(n0).map(x=>({age:x.p.age,o:Math.round(ovr(x.p)),years:x.years,annual:x.d,sal:x.p.sal,tid:x.t.id}))}); return r; }; }
const y0=G.year; let n=0;
while(true){ if(n++>(SEASONS+1)*450)throw Error('runaway'); if(!step())throw Error('stuck at '+dmd(G.day)); if(G.year>=y0+SEASONS&&period()==='season'&&G.day>=G.cal.open)break; }
const ai35=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&p.age>=35&&p.extNext).length;
return {has,rows,calls};})();`;
const seeds=(process.argv[2]||'11,22').split(',').map(Number), seasons=+(process.argv[3]||3);
const src=fs.readFileSync(ENGINE,'utf8'); let tot=0, yrs=0;
for(const s of seeds){ const t0=Date.now(); const r=new Function('SEED','SEASONS','STRONG',src+head+TAIL)(s,seasons,0);
  for(const x of r.rows){ yrs++; tot+=x.signed.length; console.log(`seed ${s} ${x.y} winter: 34+ pre-FA AI candidates ${x.cand}, signed ${x.signed.length}`+(x.signed.length?' '+JSON.stringify(x.signed):'')); }
  console.log(`seed ${s} done ${Math.round((Date.now()-t0)/1000)}s, aiExtVet present ${r.has}`); }
console.log(`AI 34+ extensions: ${tot} over ${yrs} club-league winters (${yrs?(tot/yrs).toFixed(2):'-'} per season, whole league)`);
