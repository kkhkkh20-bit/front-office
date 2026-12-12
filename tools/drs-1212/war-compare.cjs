/* Usage: node war-compare.cjs <dir>  (war-drs 12-12: before = main engine, after = WAR fielding from DRS; files before-<seed>.json / after-<seed>.json from run.cjs)
   Same seed, separate runs: WAR feeds AI decisions (lineups, contracts, awards), so the two seasons can drift apart. */
const fs=require('fs'), path=require('path'), dir=process.argv[2]; const f1=v=>(v>0?'+':'')+v.toFixed(1);
const load=(k,s)=>JSON.parse(fs.readFileSync(path.join(dir,`${k}-${s}.json`))).seasons[0];
const rows=k=>{ const L=[]; for(const s of [11,22,33]){ const S=load(k,s); for(const p of S.P)if(p.war!=null&&p.pa>=446)L.push({s,...p,rpw:S.rpw}); } return L.sort((x,y)=>y.war-x.war); };
const B=rows('before'), A=rows('after');
console.log('| 순위 | 전: 시드 · 선수 | 포지션 | WAR | 수비 몫(승) | 후: 시드 · 선수 | 포지션 | WAR | 수비 몫(승, DRS) |\n|---:|---|---|---:|---:|---|---|---:|---:|');
for(let i=0;i<20;i++){ const b=B[i], a=A[i]; console.log(`| ${i+1} | ${b.s} ${b.name} | ${b.pos||'-'} | ${b.war.toFixed(1)} | ${f1(b.fieldRaw/b.rpw)} | ${a.s} ${a.name} | ${a.pos||'-'} | ${a.war.toFixed(1)} | ${f1((a.drsT||0)/a.rpw)} |`); }
const sd=L=>{ const m=L.reduce((s,x)=>s+x,0)/L.length; return Math.sqrt(L.reduce((s,x)=>s+(x-m)**2,0)/L.length); };
const same=A.filter(a=>B.some(b=>b.s===a.s&&b.id===a.id)).length;
console.log(`\n446타석+ 전 ${B.length}명 · 후 ${A.length}명(같은 선수 ${same}명). WAR SD 전 ${sd(B.map(x=>x.war)).toFixed(2)} → 후 ${sd(A.map(x=>x.war)).toFixed(2)}. 상위 20 평균 전 ${(B.slice(0,20).reduce((s,x)=>s+x.war,0)/20).toFixed(2)} → 후 ${(A.slice(0,20).reduce((s,x)=>s+x.war,0)/20).toFixed(2)}. 수비 몫 SD 전 ${sd(B.map(x=>x.fieldRaw/x.rpw)).toFixed(2)} → 후 ${sd(A.map(x=>(x.drsT||0)/x.rpw)).toFixed(2)}`);
