/* Report for measure-agc-pool-1212.cjs JSON files: node tools/measure-agc-pool-1212-report.cjs a.json b.json ... */
const fs=require('node:fs'); const D=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
const q=(a,p)=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:null;};
const r1=x=>x==null?'-':Math.round(x*10)/10, avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const AG=['ns','bl','cb','pb','fm','sc'], wb=w=>w==null?'?':w<15?'없음':w<30?'소극':w<50?'반반':'긍정+';
console.log('## A. Agency clients at Dec 2 (avg per winter over '+D.length+' seeds)');
console.log('| agency | ★ | clients | Asia | known(user) | signable | will 없음/소극/반반/긍정+ | ≥med | ≥med & 반반+ | ≥med & 반반+ & signable | intros/winter user · AI | intro ovr-med (avg) | intro ≥med share |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const k of AG){ const S=[]; for(const d of D)for(const s of d.agc)if(s.tag==='dec'&&s.k===k)S.push({s,m:d.med.find(x=>x.d===s.d)}); if(!S.length)continue; const n=S.length;
  const per=f=>r1(avg(S.map(({s,m})=>f(s.L,m))));
  const good=(e,m)=>e.o>=(e.k==='A'?m.A:m.Y);
  const I=[]; for(const d of D){ const d0=(d.med.find(x=>x.tag==='dec')||{d:0}).d-62; for(const x of d.intro)if(x.k===k&&x.d>=d0)I.push(x); } /* from the first winter (Oct) on: the first season keeps the old pick in both engines */ const wint=D.reduce((t,d)=>t+d.med.filter(x=>x.tag==='dec').length,0);
  const dlt=I.map(x=>x.o-(x.kind==='A'?x.mA:x.mY));
  console.log(`| ${k} | ${S[0].s.tier} | ${per(L=>L.length)} | ${per(L=>L.filter(e=>e.k==='A').length)} | ${per(L=>L.filter(e=>e.found||e.iu).length)} | ${per(L=>L.filter(e=>e.ok).length)} | ${[0,1,2,3].map(b=>per(L=>L.filter(e=>['없음','소극','반반','긍정+'][b]===wb(e.w)).length)).join('/')} | ${per((L,m)=>L.filter(e=>good(e,m)).length)} | ${per((L,m)=>L.filter(e=>good(e,m)&&e.w>=30).length)} | ${per((L,m)=>L.filter(e=>good(e,m)&&e.w>=30&&e.ok).length)} | ${r1(I.filter(x=>x.u).length/wint)} · ${r1(I.filter(x=>!x.u).length/wint)} | ${r1(avg(dlt))} | ${dlt.length?Math.round(100*dlt.filter(x=>x>=0).length/dlt.length)+'%':'-'} |`); }
{ const why={}; let tot=0; for(const d of D)for(const s of d.agc)if(s.tag==='dec'){ const m=d.med.find(x=>x.d===s.d); for(const e of s.L)if(e.o>=(e.k==='A'?m.A:m.Y)&&e.w>=30&&!e.ok&&e.why!=null){ why[e.why]=(why[e.why]||0)+1; tot++; } }
  console.log('\nWhy good & willing clients are not signable (Dec 2, all agencies): '+Object.entries(why).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([w,c])=>`${w}… ${Math.round(100*c/tot)}%`).join(' · ')); }
const meds=D.flatMap(d=>d.med); console.log(`\nRostered median ovr: 용병 ${r1(q(meds.map(x=>x.Y),.5))} · 아시아 ${r1(q(meds.map(x=>x.A),.5))}`);
const dom=D.flatMap(d=>(d.dom||[]).flatMap(x=>x.L)); if(dom.length)console.log(`Domestic regulars (350 PA / 15 GS / 50 IP) median ovr ${r1(q(dom.map(x=>x.o),.5))} (hitters ${r1(q(dom.filter(x=>!x.P).map(x=>x.o),.5))}, pitchers ${r1(q(dom.filter(x=>x.P).map(x=>x.o),.5))})`);
console.log('\n## B. Asia quota');
const M=D.flatMap(d=>d.amkt.filter(x=>x.tag==='dec1').flatMap(x=>x.L)); const ty={}; for(const p of M)ty[p.ty||'-']=(ty[p.ty||'-']||0)+1;
const lv={}; for(const p of M)lv[p.lv]=(lv[p.lv]||0)+1;
console.log(`Dec 1 candidates: n/winter ${r1(M.length/D.reduce((t,d)=>t+d.amkt.filter(x=>x.tag==='dec1').length,0))} · ovr p50 ${r1(q(M.map(p=>p.o),.5))} p90 ${r1(q(M.map(p=>p.o),.9))} max ${r1(Math.max(...M.map(p=>p.o)))} · age p50 ${q(M.map(p=>p.a),.5)} · pitchers ${Math.round(100*M.filter(p=>p.P).length/M.length)}% · ask p50 ${q(M.map(p=>p.ask),.5)} · types ${JSON.stringify(ty)} · leagues ${JSON.stringify(lv)}`);
const RO=D.flatMap(d=>d.aRos.filter(x=>x.y>d.aRos[0].y)); /* skip the first season (pre-change rosters) */
for(const k of ['A','Y']){ const L=RO.filter(x=>x.k===k); const st=L.filter(x=>x.P?(x.gs>=15||x.outs>=150):x.pa>=350);
  console.log(`${k==='A'?'아시아':'용병'} rostered (seasons 2-3): n ${L.length} · ovr p50 ${r1(q(L.map(x=>x.o),.5))} · regular share ${Math.round(100*st.length/Math.max(1,L.length))}% · WAR avg ${r1(avg(L.map(x=>x.w)))} p50 ${r1(q(L.map(x=>x.w),.5))} · pitchers ${Math.round(100*L.filter(x=>x.P).length/Math.max(1,L.length))}% · sal p50 ${q(L.map(x=>x.sal),.5)}${k==='A'?' · types '+JSON.stringify(L.reduce((o,x)=>(o[x.ty||'-']=(o[x.ty||'-']||0)+1,o),{})):''}`); }
const AN=D.flatMap(d=>d.asiaN.slice(1)); console.log(`Clubs with an Asia-quota player at season end (seasons 2-3): ${r1(avg(AN.map(x=>x.per.filter(n=>n>0).length/x.per.length*100)))}% · max per club ${Math.max(...AN.flatMap(x=>x.per))}`);
