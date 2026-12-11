/* Summarize tools/measure-carry-foreign-1212.cjs output files: node tools/measure-carry-foreign-1212-report.cjs a.json b.json ... */
const fs=require('node:fs');
const files=process.argv.slice(2), R=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
const med=a=>{ const s=[...a].sort((x,y)=>x-y); return s.length?(s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2):0; };
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0, f1=x=>Math.round(x*10)/10, eok=x=>Math.round(x/100)/1;
const DV=[[20,25],[28,29],[34,32],[39,35],[42,38],[44,41],[47,46],[49,50],[52,54],[55,58],[57.5,62],[60,66.5],[62,70],[63,72],[66,75.5],[69,78.5],[71,81],[73,85],[76,90],[79,95],[82,98],[85,100]];
const dv=x=>{ if(x<=DV[0][0])return DV[0][1]; for(let i=1;i<DV.length;i++){ const [a,b]=DV[i-1],[c,d]=DV[i]; if(x<=c)return Math.round(b+(x-a)*(d-b)/(c-a)); } return 100; };
console.log('## Settlement: unspent budgets per club (parent clubs, all seeds/years), 억');
const S=R.flatMap(r=>r.settle.filter(x=>!x.indie));
const left=k=>S.map(x=>Math.max(0,x[k]&&x[k].left||0));
console.log(`clubs-years ${S.length} · 영입 남음 median ${eok(med(left('s')))} avg ${eok(avg(left('s')))} · 연봉 남음 median ${eok(med(left('p')))} avg ${eok(avg(left('p')))} · 운영 남음 median ${eok(med(left('o')))}`);
console.log(`existing ops carry avg ${eok(avg(S.map(x=>x.carry||0)))} · new lean carry avg ${eok(avg(S.map(x=>x.lean||0)))} median ${eok(med(S.map(x=>x.lean||0)))} max ${eok(Math.max(0,...S.map(x=>x.lean||0)))} · share>0 ${S.filter(x=>x.lean>0).length}/${S.length}`);
const B=R.flatMap(r=>r.b3.filter(x=>!x.indie));
console.log(`next-year 영입 base (sign+fab) median ${eok(med(B.map(x=>x.sign+x.fab)))} · room median ${eok(med(B.map(x=>x.room)))} · lean in record avg ${eok(avg(B.map(x=>x.lean||0)))}`);
console.log('\n## Foreign market (agency + scout finds on the open market), by winter snapshot');
const rost=R.flatMap(r=>r.roster.filter(x=>x.tag==='end'));
for(const k of ['Y','A']){ const medO=med(rost.flatMap(x=>x.L.filter(p=>p.k===k).map(p=>p.o)));
  console.log(`\n${k==='Y'?'용병':'아시아쿼터'}: median rostered foreign at season end = ${f1(medO)} (display ${dv(medO)})`);
  for(const tag of ['dec1','dec20','jan20']){ const M=R.flatMap(r=>r.market.filter(x=>x.tag===tag)); if(!M.length)continue; const L=M.map(m=>m.L.filter(p=>p.k===k));
    const cnt=f=>f1(avg(L.map(a=>a.filter(f).length)));
    console.log(`  ${tag}: per winter avg n=${cnt(()=>1)} · >=median ${cnt(p=>p.o>=medO)} · >=median+2 ${cnt(p=>p.o>=medO+2)} · >=median+4 ${cnt(p=>p.o>=medO+4)} · top ovr avg ${f1(avg(L.map(a=>Math.max(0,...a.map(p=>p.o)))))} · ask avg(>=med) ${f1(avg(L.flatMap(a=>a.filter(p=>p.o>=medO).map(p=>p.ask))))}`); } }
console.log('\n## Rostered foreign quality at next opening (after winter signings)');
for(const k of ['Y','A']){ const O=R.flatMap(r=>r.roster.filter(x=>x.tag==='open')); const E=R.flatMap(r=>r.roster.filter(x=>x.tag==='end'));
  console.log(`${k}: end median ${f1(med(E.flatMap(x=>x.L.filter(p=>p.k===k).map(p=>p.o))))} · next-opening median ${f1(med(O.flatMap(x=>x.L.filter(p=>p.k===k).map(p=>p.o))))} · n/opening ${f1(avg(O.map(x=>x.L.filter(p=>p.k===k).length)))}`); }
console.log('\n## League WAR leaders: foreign share');
const W=R.flatMap(r=>r.war); const sh=(n,f)=>f1(100*avg(W.map(w=>w.top.slice(0,n).filter(f).length/n)));
console.log(`seasons ${W.length} · top-10 foreign ${sh(10,x=>x.f)}% (용병 ${sh(10,x=>x.f==='Y')}%, 아시아 ${sh(10,x=>x.f==='A')}%) · top-30 foreign ${sh(30,x=>x.f)}%`);
console.log('\n## Winter supply: distinct clear-upgrade candidates (>= rostered median + 2) seen on the market during the offseason, per winter');
const SU=R.flatMap(r=>r.supply||[]);
for(const k of ['Y','A']){ const L=SU.map(w=>w.L.filter(x=>x.k===k)); const c=f=>f1(avg(L.map(a=>a.filter(f).length)));
  console.log(`${k==='Y'?'용병':'아시아쿼터'}: winters ${SU.length} · seen ${c(()=>1)} (top-up ${c(x=>x.fpt)}) · signed by AI ${c(x=>x.to==='ai')} · by user ${c(x=>x.to==='user')} · unsigned ${c(x=>x.to==='none')} · avg ovr ${f1(avg(L.flat().map(x=>x.o)))} · avg ask ${f1(avg(L.flat().map(x=>x.ask)))}`); }
console.log('\n## Top-up candidates (fPoolTop) and where they went by the next opening');
const TU=R.flatMap(r=>(r.topup||[]).filter(x=>x.to!=null)), nW=R.reduce((a,r)=>a+(r.supply||[]).length,0)||1; /* winters closed by a next-opening snapshot only */
for(const k of ['Y','A']){ const L=TU.filter(x=>x.k===k); console.log(`${k==='Y'?'용병':'아시아쿼터'}: per winter ${f1(L.length/nW)} · avg ovr ${f1(avg(L.map(x=>x.o)))} · avg ask ${f1(avg(L.map(x=>x.ask)))} · to AI ${L.filter(x=>x.to==='ai').length} · user ${L.filter(x=>x.to==='user').length} · unsigned ${L.filter(x=>x.to==='none').length} · by month ${JSON.stringify(L.reduce((m,x)=>{ m[x.m]=(m[x.m]||0)+1; return m; },{}))}`); }
