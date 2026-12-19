/* Owner 12-19: "a non-FA multi-year extension costs more than the same player gets in FA". Measure only, no game change.
   Seeded multi-season headless run on dist/engine.js with the check-dynasty-1206 step() runner (user club auto-managed and delegated,
   every other club AI). STRONG=0.
   Snapshots (computed inside withRng(rngHash(...)) so the main R() stream is untouched; new G.faMkt/G.faMkR keys made by the probe are removed):
   - off: offseason, the moment aiExtensions() runs (service already credited). ytf = faSvc - svc: 0 = FA this winter, 1 = FA next winter.
   - mid: Jul 15 of the season, players with ytf 1 before service credit (their last pre-FA season: FA this coming winter).
   Per player and years 3/4/5: extParts fields, extDemand, extDemandW, extDemandAll(own club) = the negotiation-screen value for that club,
   AI gate d0 (aiExtensions formula), AI wtp multiplier, aiExtWant, agent style/size, agExtMul, agExtTestMarket, personality, injury.
   Outcomes: every extension agreement (extMark hook: AI path, delegated user club), every FA signing (faSignCommit -> G.fa.results[0]),
   FA pool at opening and unsigned at close, AI aiExtNeg negotiations with each extJudge status.
   Usage: node tools/measure-ext-vs-fa-1219.cjs run  [--seeds 11,22,33] [--seasons 10] [--out dir]   (one JSON per seed)
          node tools/measure-ext-vs-fa-1219.cjs report file.json ...                               (markdown tables to stdout)
   ENGINE=<engine.js> for another build. */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'), ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const argv=process.argv.slice(2), mode=argv[0]||'run';
const opt=(k,d)=>{ const i=argv.indexOf(k); return i>=0?argv[i+1]:d; };

function runSeed(seed,seasons){
const dyn=fs.readFileSync(path.join(__dirname,'check-dynasty-1206.cjs'),'utf8');
const head=dyn.slice(dyn.indexOf('String.raw`')+11, dyn.indexOf('const U=()=>'));
const TAIL=String.raw`
const M={seed:SEED,snaps:[],ext:[],fa:[],pool:[],unsigned:[],neg:[]};
const YS=[3,4,5]; const S=f=>{ try{ return f(); }catch(e){ return null; } };
const r1=x=>x==null?null:Math.round(x*1000)/1000;
function probe(fn,tag){ const k1=Object.keys(G.faMkR||{}), k2=Object.keys(G.faMkt||{});
  try{ return withRng(rngHash('m1219',tag,G.year,G.day),fn); }
  finally{ for(const k of Object.keys(G.faMkR||{}))if(!k1.includes(k))delete G.faMkR[k]; for(const k of Object.keys(G.faMkt||{}))if(!k2.includes(k))delete G.faMkt[k]; } }
function snapOne(p,tag){ const t=team(p.team), tid=p.team, ag=hasAgent(p)?agentOf(p):null; initPers(p);
  const ytf=faSvc(p)-(p.svc||0), o=ovr(p);
  const r={tag,y:G.year,day:G.day,id:p.id,team:tid,user:tid===G.user,mode:t&&t.mode,ytf,age:p.age,ovr:Math.round(o*10)/10,pot:p.pot,amb:p.pers.amb,loy:p.pers.loy,inj:r1(p.inj),
    sal:p.sal,mor:p.mor,ag:ag?{style:ag.style,size:ag.size,self:!!ag.self}:null,agExt:r1(S(()=>agExtMul(p,tid))),tm:!!S(()=>agExtTestMarket(p,tid)),
    win:r1(S(()=>winAskMul(p))),rel:r1(S(()=>relWantMul(p,tid))),mkt:S(()=>mktPrice(p)),faAsk:S(()=>faAsk(p).annual),faMkt:S(()=>faMktNow()),ceil:S(()=>salCeil()),top:S(()=>faTop()),
    star:r1(S(()=>aiExtStarMul(t,p))),Y:{}};
  const aiY=Math.max(extMinY(p),o>=64&&p.age<=30?5:o>=60&&p.age<=30?5:p.age<=29?4:p.age<=32?3:2); r.aiY=aiY;
  for(const y of [...new Set([...YS,aiY])]){ const x=S(()=>extParts(p,y)); if(!x)continue;
    const w=S(()=>extDemandW(p,y)), dem=S(()=>extDemand(p,y)), all=S(()=>extDemandAll(p,y,tid)), fl=S(()=>extFloor(p,y)), vet=S(()=>vetExtLimit(p,y));
    const d0=S(()=>typeof aiExtAsk==='function'?aiExtAsk(p,y,tid):round5(Math.min(faTop(),Math.max(extFloor(p,y),extDemand(p,y)*(ag?agExtMul(p,tid):1)))));
    const base=S(()=>round5(Math.min(salCeil(),extDemandW(p,y)*(ag?agExtMul(p,tid):1))));
    const wm=(t&&t.mode==='contend'?1.05:1.02)*(o>=62?1.03:1)*(r.tm?1.08:1)*(r.star||1);
    const Q={expFA:x.expFA,faP:x.faP,disc:r1(x.disc),yadj:r1(x.yadj),mood:r1(x.mood),lim:x.lim,fut:x.fut,capped:x.capped,elite:x.elite,w,dem,all,floor:fl,vet:vet===Infinity?null:vet,d0,base,wtp:typeof aiExtPay==='function'?S(()=>Math.min(faTop(),round5(aiExtPay(p,t,y)*(r.star||1)),vet)):base==null?null:Math.min(faTop(),round5(base*wm),vet),r:x.r==null?null:r1(x.r),mLo:x.mLo,mHi:x.mHi,
      aff:r1(S(()=>affWantMul(p,tid,w))),want:!!S(()=>aiExtWant(t,p,Math.max(0,ytf),d0,y))};
    if(tid===G.user){ Q.scr=S(()=>extDemandAll(p,y)); Q.scrU=S(()=>extDemandAll(p,y,G.user)); }
    r.Y[y]=Q; }
  return r; }
function snapAll(list,tag,okY){ probe(()=>{ for(const p of list){ if(!p||p.team==null||p.foreign||p.ys||p.prospect||p.faC||p.ext||p.extNext||p.joinY>G.year)continue; const ytf=faSvc(p)-(p.svc||0); if(!okY.includes(ytf))continue; const r=S(()=>snapOne(p,tag)); if(r)M.snaps.push(r); } },tag); }
/* extension agreements: extMark is called at every agreement (user and AI paths); extNext/immediate pay is read once the call site finished */
let pend=[]; const em0=extMark; extMark=function(p){ if(p&&!WORLD_BUILD)pend.push({id:p.id,y:G.year,day:G.day,tid:p.team,sal0:p.sal,ytf:faSvc(p)-(p.svc||0),age:p.age,ovr:Math.round(ovr(p)*10)/10,src:curSrc||'other'}); return em0(p); };
function flush(){ for(const e of pend){ const p=G.players[e.id]; if(!p)continue; const x=p.extNext; if(x){ e.annual=x.annual+Math.round(((x.terms&&x.terms.bonus)||0)/Math.max(1,x.years)); e.years=x.years; } else { e.annual=p.sal; e.years=p.yrs; e.now=true; }
    probe(()=>{ e.mkt=S(()=>mktPrice(p)); e.faAsk=S(()=>faAsk(p).annual); const xp=S(()=>extParts(p,e.years)); if(xp){ e.expFA=xp.expFA; e.faP=xp.faP; } if(!e.now)e.ask=S(()=>extDemandAll(p,e.years,e.tid)); },'ext'); M.ext.push(e); } pend=[]; }
let curSrc=null;
/* stars (cafe 12-18): league top 30 by OVR or top 10% FA ask among club domestic players, recorded when the winter's AI extension pass starts (FA class = ytf<=0 or an expiring FA contract) */
M.star=[]; function starSnap(){ probe(()=>{ const L=Object.values(G.players).filter(q=>q.team!=null&&!q.foreign&&!q.ys&&!q.retired).map(q=>({q,o:ovr(q),a:S(()=>faAsk(q).annual)||0}));
  const byO=[...L].sort((x,y)=>y.o-x.o), thrO=byO[Math.min(29,byO.length-1)].o, A=L.map(x=>x.a).sort((x,y)=>y-x), thrA=A[Math.floor(A.length*.1)];
  M.star.push({y:G.year,thrO:Math.round(thrO*10)/10,thrA,ids:L.filter(x=>x.o>=thrO||x.a>=thrA).map(({q,o,a})=>({id:q.id,team:q.team,ovr:Math.round(o*10)/10,ask:a,age:q.age,ytf:faSvc(q)-(q.svc||0),faC:!!q.faC,yrs:q.yrs,ext:!!q.extNext,top30:o>=thrO,topA:a>=thrA}))}); },'star'); }
const ae0=aiExtensions; aiExtensions=function(all,only){ if(only==null&&!WORLD_BUILD){ starSnap(); snapAll(all,'off',[0,1]); } const s=curSrc; curSrc=only==null?'ai':'deleg'; try{ return ae0(all,only); }finally{ curSrc=s; flush(); } };
const de0=delegatedExtensions; delegatedExtensions=function(a,b){ const s=curSrc; curSrc='deleg'; try{ return de0(a,b); }finally{ curSrc=s; flush(); } };
/* AI negotiations and each extJudge answer inside them */
let negCur=null; const ej0=extJudge; extJudge=function(p,annual,years,tid,acc,eq,po){ const j=ej0(p,annual,years,tid,acc,eq,po); if(negCur&&negCur.id===p.id)negCur.j.push({a:annual,st:j.st,d:j.d}); return j; };
const an0=aiExtNeg; aiExtNeg=function(p,t,years,room,tried,priority){ if(WORLD_BUILD)return an0(p,t,years,room,tried,priority); const prev=negCur; const N={id:p.id,y:G.year,day:G.day,tid:t.id,years,ytf:faSvc(p)-(p.svc||0),tm:!!S(()=>agExtTestMarket(p,t.id)),j:[],src:curSrc||'other'}; negCur=N;
  let r; try{ r=an0(p,t,years,room,tried,priority); }finally{ negCur=prev; } N.res=r?r.a:null; M.neg.push(N); return r; };
/* FA signings */
const fs0=faSignCommit; faSignCommit=function(p,offers,best,capC,ng,U){ const y0=G.fa&&G.fa.y0, ask=p.ask?{a:p.ask.annual,y:p.ask.years}:null, ask0=p.ask0||null, mk=S(()=>mktPrice(p)); const r=fs0(p,offers,best,capC,ng,U); const rec=G.fa&&G.fa.results&&G.fa.results[0];
  if(rec&&rec.id===p.id)M.fa.push({id:p.id,y:G.year,fy:y0,day:G.day,from:rec.from,to:rec.to,annual:rec.annual,years:rec.years,grade:rec.grade,ask,ask0,mkt:mk,age:p.age,ovr:Math.round(ovr(p)*10)/10,nOff:(offers||[]).length}); return r; };
const off0=offseason; offseason=function(){ const r=off0.apply(this,arguments); if(G.fa&&G.fa.y0===G.year)M.pool.push({fy:G.year,ids:(G.fa.pool||[]).map(id=>{ const p=G.players[id]; return {id,from:p&&p.faFrom}; })}); return r; };
let midDone=-1, closeDone=-1, payDone=-1; M.pay=[];
const y0=G.year; let n=0;
while(true){ if(n++>(SEASONS+1)*500)throw Error('runaway'); if(!step()){ const b=typeof blocker==='function'?blocker():null; throw Error('stuck at '+G.year+' '+dmd(G.day)+(b?' · '+String(b).slice(0,120):'')); } flush();
  if(period()==='season'&&G.day>=G.cal.open&&payDone!==G.year){ payDone=G.year; let tot=0,n=0; for(const q of Object.values(G.players))if(q.team!=null&&!(q.joinY>G.year)){ tot+=q.sal||0; n++; } M.pay.push({y:G.year,tot,n}); }
  if(period()==='season'&&G.day>=KD(7,15)&&midDone!==G.year){ midDone=G.year; snapAll(Object.values(G.players),'mid',[1]); }
  if(G.fa&&G.fa.closed&&closeDone!==G.fa.y0){ closeDone=G.fa.y0; M.unsigned.push({fy:G.fa.y0,ids:(G.fa.pool||[]).filter(id=>G.players[id]&&G.players[id].team==null)}); }
  if(G.year>=y0+SEASONS&&period()==='season'&&G.day>=G.cal.open)break; }
M.calls=calls; M.y0=y0; M.y1=G.year; M.user=G.user; return M;})();`;
const src=fs.readFileSync(ENGINE,'utf8');
return new Function('SEED','SEASONS','STRONG',src+head+TAIL)(seed,seasons,0);
}

/* ---------- report ---------- */
const q=(a,f)=>{ if(!a.length)return null; const s=[...a].sort((x,y)=>x-y); const i=(s.length-1)*f, lo=Math.floor(i), hi=Math.ceil(i); return s[lo]+(s[hi]-s[lo])*(i-lo); };
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const f2=x=>x==null?'-':x.toFixed(2), f0=x=>x==null?'-':Math.round(x).toLocaleString('en-US');
const dist=a=>({n:a.length,q1:q(a,.25),med:q(a,.5),q3:q(a,.75),mean:mean(a)});
const row=(lab,a)=>{ const d=dist(a); return `| ${lab} | ${d.n} | ${f2(d.med)} | ${f2(d.q1)}–${f2(d.q3)} | ${f2(d.mean)} |`; };
const HDR='| 구간 | n | 중앙값 | 사분위(25–75%) | 평균 |\n|---|---:|---:|---:|---:|';
function report(files){
  const out=[]; const P=s=>out.push(s);
  const L=[]; let seeds=[];
  for(const f of files){ const M=JSON.parse(fs.readFileSync(f,'utf8')); seeds.push(`${M.seed}(${M.y0}–${M.y1})`);
    const faBy=new Map(); for(const x of M.fa){ if(!faBy.has(x.id))faBy.set(x.id,[]); faBy.get(x.id).push(x); }
    const exBy=new Map(); for(const x of M.ext){ if(!exBy.has(x.id))exBy.set(x.id,[]); exBy.get(x.id).push(x); }
    const ngBy=new Map(); for(const x of M.neg){ if(!ngBy.has(x.id))ngBy.set(x.id,[]); ngBy.get(x.id).push(x); }
    const poolBy=new Map(); for(const P0 of M.pool)for(const x of P0.ids)poolBy.set(x.id+':'+P0.fy,x);
    const unsBy=new Set(); for(const U of M.unsigned)for(const id of U.ids)unsBy.add(id+':'+U.fy);
    const key=(y,d)=>y*1000+d;
    for(const s of M.snaps){ const fy=s.tag==='off'?s.y+s.ytf:s.y; /* FA winter (G.fa.y0) the snapshot points to */
      const t0=key(s.y,s.day);
      const ex=(exBy.get(s.id)||[]).filter(e=>key(e.y,e.day)>=t0&&e.y<=fy).sort((a,b)=>key(a.y,a.day)-key(b.y,b.day))[0]||null;
      const fa=(faBy.get(s.id)||[]).find(x=>x.fy===fy)||null;
      const inPool=poolBy.has(s.id+':'+fy), uns=unsBy.has(s.id+':'+fy);
      const ng=(ngBy.get(s.id)||[]).filter(e=>key(e.y,e.day)>=t0&&e.y<=fy);
      let out='none'; if(ex&&(!fa||key(ex.y,ex.day)<key(fa.y,fa.day)))out='ext'; else if(fa)out=fa.to===fa.from?'fa_stay':'fa_move'; else if(inPool)out=uns?'fa_unsigned':'fa_other';
      L.push({seed:M.seed,s,ex,fa,out,ng,fy}); }
  }
  const ob=o=>o<50?'<50':o<55?'50–55':o<60?'55–60':'60+';
  const ab=a=>a<=26?'≤26':a<=29?'27–29':a<=32?'30–32':'33+';
  const agl=s=>!s.ag?'없음':s.ag.self?'본인':`${({auction:'경매형',hard:'강경형',rel:'관계형',fast:'실속형'})[s.ag.style]||s.ag.style}`;
  const ags=s=>!s.ag||s.ag.self?'없음/본인':s.ag.size==='big'?'대형':s.ag.size==='mid'?'중형':s.ag.size==='small'?'소형':String(s.ag.size);
  const pers=s=>s.amb>=15&&s.loy<=10?'야망↑ 애착↓':s.loy>=14&&s.amb<=12?'애착↑ 야망↓':s.amb>=15?'야망↑':s.loy>=14?'애착↑':'보통';
  const yFor=fa=>Math.max(3,Math.min(5,fa.years));
  P(`시드 ${seeds.join(', ')}. 스냅숏 ${L.length}건(off ${L.filter(x=>x.s.tag==='off').length}, mid ${L.filter(x=>x.s.tag==='mid').length}).`);
  P('');
  P('### 결과 분포 (스냅숏 → 그 겨울 FA까지)');
  P('| 시점 | ytf | n | AI·위임 연장 | FA 잔류 | FA 이적 | FA 미계약 | 기타(미신청·트레이드 등) |\n|---|---:|---:|---:|---:|---:|---:|---:|');
  for(const tag of ['off','mid'])for(const ytf of tag==='off'?[0,1]:[1]){ const A=L.filter(x=>x.s.tag===tag&&x.s.ytf===ytf); const c=k=>A.filter(x=>x.out===k).length; P(`| ${tag} | ${ytf} | ${A.length} | ${c('ext')} | ${c('fa_stay')} | ${c('fa_move')} | ${c('fa_unsigned')} | ${c('none')+c('fa_other')} |`); }
  P('');
  /* main ratio: extension ask (extDemandAll, own club) / actual FA annual average */
  const FA=L.filter(x=>x.fa&&(x.out==='fa_stay'||x.out==='fa_move'));
  for(const tag of ['off','mid'])for(const ytf of tag==='off'?[0,1]:[1]){
    const A=FA.filter(x=>x.s.tag===tag&&x.s.ytf===ytf&&x.s.Y[yFor(x.fa)]&&x.s.Y[yFor(x.fa)].all>0);
    const R=x=>x.s.Y[yFor(x.fa)].all/x.fa.annual;
    P(`### 다년 요구 연평균 / 실제 FA 연평균 — ${tag==='off'?'시즌 뒤(AI 연장 판단 날)':'7월 15일'}, ytf ${ytf} (기간 = FA 계약 기간을 3~5년으로 맞춤)`);
    P(HDR); P(row('전체',A.map(R)));
    for(const b of ['<50','50–55','55–60','60+'])P(row(`종합 ${b}`,A.filter(x=>ob(x.s.ovr)===b).map(R)));
    for(const b of ['≤26','27–29','30–32','33+'])P(row(`나이 ${b}`,A.filter(x=>ab(x.s.age)===b).map(R)));
    for(const b of ['없음','본인','경매형','강경형','관계형','실속형']){ const a=A.filter(x=>agl(x.s)===b).map(R); if(a.length)P(row(`에이전트 ${b}`,a)); }
    for(const b of ['대형','중형','소형'])P(row(`규모 ${b}`,A.filter(x=>ags(x.s)===b).map(R)));
    for(const b of ['야망↑ 애착↓','야망↑','보통','애착↑','애착↑ 야망↓'])P(row(`성향 ${b}`,A.filter(x=>pers(x.s)===b).map(R)));
    P(row('agExtTestMarket=예',A.filter(x=>x.s.tm).map(R)));
    P(row('부상 이력(inj>.2)',A.filter(x=>x.s.inj>.2).map(R)));
    P(row('잔류 FA만',A.filter(x=>x.out==='fa_stay').map(R)));
    P(row('이적 FA만',A.filter(x=>x.out==='fa_move').map(R)));
    P('');
    P('같은 표본, 기간별(요구 연평균 / FA 연평균):'); P(HDR);
    for(const y of [3,4,5])P(row(`${y}년 요구`,A.filter(x=>x.s.Y[y]&&x.s.Y[y].all>0).map(x=>x.s.Y[y].all/x.fa.annual)));
    P(row('총액 비교: 요구 연평균×FA기간 / FA 총액',A.map(R)));
    P('');
  }
  { const ag3=a=>a<=29?'29세 이하':a===30?'30세':'31세 이상';
    P('### 연령대별 (요구/FA 중앙값 · 연장 성사율 · FA 시장 진입 비율)');
    P('| 시점 | 연령대 | 스냅숏 n | 요구/FA 중앙값 (FA n) | 연장 성사율 | FA 진입 비율 | 종합 54+ 연장 성사율 | 종합 54+ FA 진입 |\n|---|---|---:|---:|---:|---:|---:|---:|');
    for(const [tag,ytf] of [['off',0],['off',1],['mid',1]])for(const b of ['29세 이하','30세','31세 이상']){ const A=L.filter(x=>x.s.tag===tag&&x.s.ytf===ytf&&ag3(x.s.age)===b); const F2=A.filter(x=>x.fa&&(x.out==='fa_stay'||x.out==='fa_move')&&x.s.Y[yFor(x.fa)]&&x.s.Y[yFor(x.fa)].all>0); const S2=A.filter(x=>x.s.ovr>=54);
      const pc=(a,f)=>a.length?Math.round(a.filter(f).length/a.length*100)+'%':'-'; const isFA=x=>x.out==='fa_stay'||x.out==='fa_move'||x.out==='fa_unsigned';
      P(`| ${tag} ytf${ytf} | ${b} | ${A.length} | ${f2(q(F2.map(x=>x.s.Y[yFor(x.fa)].all/x.fa.annual),.5))} (${F2.length}) | ${pc(A,x=>x.out==='ext')} | ${pc(A,isFA)} | ${pc(S2,x=>x.out==='ext')} (${S2.length}) | ${pc(S2,isFA)} |`); }
    P(''); }
  { const Ms=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8'))); P('### 리그 전체 (시드 합)'); P('| 지표 | 값 |\n|---|---:|');
    const pay=[].concat(...Ms.map(M=>(M.pay||[]).filter(x=>x.y>M.y0))); P(`| 개막 연봉 총액 평균(2년차 이후, 시드·시즌당) | ${pay.length?f0(mean(pay.map(x=>x.tot))):'-'} |`);
    const last=Ms.map(M=>(M.pay||[]).slice(-1)[0]).filter(Boolean); P(`| 마지막 개막 연봉 총액 평균 | ${last.length?f0(mean(last.map(x=>x.tot))):'-'} |`);
    const ns=Ms.map(M=>M.fa.length/Math.max(1,(M.y1-M.y0))); P(`| FA 계약 수(시드·겨울당) | ${f2(mean(ns))} |`);
    P(`| FA 계약 연평균 합(시드·겨울당) | ${f0(mean(Ms.map(M=>M.fa.reduce((a,x)=>a+x.annual,0)/Math.max(1,M.y1-M.y0))))} |`);
    P(`| 비FA 연장 수(시드·시즌당) | ${f2(mean(Ms.map(M=>M.ext.length/Math.max(1,M.y1-M.y0))))} |`);
    P(`| 비FA 연장 연평균 합(시드·시즌당) | ${f0(mean(Ms.map(M=>M.ext.reduce((a,x)=>a+(x.annual||0),0)/Math.max(1,M.y1-M.y0))))} |`);
    P(''); }
  /* decomposition on the off ytf0 FA sample (the main comparison: same winter) */
  { const A=FA.filter(x=>x.s.tag==='off'&&x.s.ytf===0&&x.s.Y[yFor(x.fa)]);
    const g=(x,k)=>x.s.Y[yFor(x.fa)][k];
    P('### 요구액 분해 (시즌 뒤, ytf 0, FA로 간 선수) — 각 항목의 중앙값');
    P('| 항목 | 중앙값 | 평균 | 의미 |\n|---|---:|---:|---|');
    const it=(lab,a,m)=>P(`| ${lab} | ${f2(q(a,.5))} | ${f2(mean(a))} | ${m} |`);
    it('expFA / 실제 FA 연평균',A.map(x=>g(x,'expFA')/x.fa.annual),'예상 FA 시장가의 과대(>1)·과소(<1)');
    it('faAsk / 실제 FA 연평균',A.filter(x=>x.s.faAsk).map(x=>x.s.faAsk/x.fa.annual),'같은 날 FA 요구액 기준');
    it('disc',A.map(x=>g(x,'disc')),'성향·에이전트·나이 보정');
    it('yadj',A.map(x=>g(x,'yadj')),'보장 기간 할인');
    it('mood',A.map(x=>g(x,'mood')),'사기');
    it('lim 적용 비율',A.map(x=>g(x,'capped')?1:0),'시장가 110% 상한에 걸린 비율');
    it('fut / 요구',A.map(x=>(g(x,'fut')||0)/Math.max(1,g(x,'all'))),'성장 기대 몫');
    it('extDemandW / extDemand',A.map(x=>g(x,'w')/Math.max(1,g(x,'dem'))),'우승 구단 웃돈(winAskMul)');
    it('agExtMul',A.map(x=>x.s.agExt||1),'에이전트 배수');
    it('시장 평가 웃돈(1.08) 적용 비율',A.map(x=>x.s.tm?1:0),'agExtTestMarket');
    it('extDemandAll / extDemandW',A.map(x=>g(x,'all')/Math.max(1,g(x,'w'))),'에이전트·웃돈·친분·바닥 합계');
    it('extDemandAll / max(floor,…) 바닥이 정한 비율',A.map(x=>g(x,'floor')>=g(x,'all')-1?1:0),'요구가 감액 한도(현재 연봉) 바닥인 비율');
    P('');
    /* chain: ratio = expFA/FA × (disc·yadj·mood) × agent part ... in log contributions */
    const lg=a=>a.map(Math.log);
    const parts=A.map(x=>{ const Y=x.s.Y[yFor(x.fa)], raw=Y.expFA*Y.disc*Y.yadj*Y.mood; const capd=Math.min(raw,Y.lim)+(Y.fut||0); return {
      exp:Y.expFA/x.fa.annual, dsc:Y.disc, yad:Y.yadj, md:Y.mood, cap:capd/raw, win:Y.w/Math.max(1,Y.dem), rest:Y.all/Math.max(1,Y.w), tot:Y.all/x.fa.annual }; });
    P('### 비율 로그 분해 (평균 log 기여, 합 = 전체 평균 log 비율)');
    P('| 항목 | 평균 배수(exp(mean log)) | 기여 % 포인트(대략) |\n|---|---:|---:|');
    const keys=[['exp','expFA vs 실제 FA'],['dsc','disc'],['yad','yadj(보장 할인)'],['md','mood'],['cap','상한(lim)+성장 몫(fut)'],['win','winAskMul'],['rest','에이전트 배수·시장 웃돈·친분·바닥'],['tot','= 전체']];
    for(const [k,lab] of keys){ const m=mean(parts.map(p=>Math.log(p[k]))); P(`| ${lab} | ${f2(Math.exp(m))} | ${m==null?'-':((Math.exp(m)-1)*100).toFixed(1)} |`); }
    P('');
  }
  /* counterfactual asks: remove one term at a time (same formula as extDemandW/extDemandAll, rounding ignored) */
  { const cf=(x,o={})=>{ const s=x.s, Y=s.Y[yFor(x.fa)]; const exp=o.exp??Y.expFA, mood=o.mood??Y.mood, yadj=o.yadj??Y.yadj, fut=o.fut??(Y.fut||0), win=o.win??(s.win||1);
      const vet=Y.vet??Infinity; const w=Math.min(Math.min(exp*Y.disc*yadj*mood*win,Y.lim)+fut,vet);
      const mul=o.agent===false?1:(s.agExt||1)*(s.tm?1.08:1)*(Y.aff||1)*(s.rel||1); const v=Math.min(s.ceil||Infinity,vet,w*mul); return o.floor===false?v:Math.max(Y.floor||0,v); };
    for(const [tag,ytf] of [['off',0],['mid',1]]){ const A=FA.filter(x=>x.s.tag===tag&&x.s.ytf===ytf&&x.s.Y[yFor(x.fa)]);
      P(`### 항목을 하나씩 뺀 요구 / 실제 FA 연평균 (${tag} ytf${ytf}, FA로 간 ${A.length}명) — 중앙값 · 평균`);
      const bands=[['전체',()=>true],['종합 <50',x=>x.s.ovr<50],['종합 50–55',x=>x.s.ovr>=50&&x.s.ovr<55],['종합 55+',x=>x.s.ovr>=55]];
      P('| 가정 | '+bands.map(b=>b[0]).join(' | ')+' |\n|---|'+bands.map(()=>'---:').join('|')+'|');
      const V=[['지금 공식',{}],['감액 한도(지금 연봉 바닥) 없음',{floor:false}],['성장 몫(fut) 없음',{fut:0}],['에이전트·시장 웃돈·친분 배수 없음',{agent:false}],['사기(mood) 없음',{mood:1}],['expFA = 실제 FA 연평균',{expAct:true}],
        ['바닥·성장 몫 둘 다 없음',{floor:false,fut:0}],['바닥·성장 몫·에이전트 모두 없음',{floor:false,fut:0,agent:false}]];
      for(const [lab,o] of V){ P(`| ${lab} | `+bands.map(([,f])=>{ const a=A.filter(f).map(x=>cf(x,o.expAct?{...o,exp:x.fa.annual}:o)/x.fa.annual); return `${f2(q(a,.5))} · ${f2(mean(a))}`; }).join(' | ')+' |'); }
      P('');
      P('| 지표 | '+bands.map(b=>b[0]).join(' | ')+' |\n|---|'+bands.map(()=>'---:').join('|')+'|');
      const M2=[['n',a=>a.length],['바닥이 요구를 정한 비율',a=>a.filter(x=>{ const Y=x.s.Y[yFor(x.fa)]; return Y.floor>0&&Y.all<=Y.floor+5; }).length/Math.max(1,a.length)],
        ['지금 연봉 > 실제 FA 연평균 비율',a=>a.filter(x=>x.s.sal>x.fa.annual).length/Math.max(1,a.length)],['fut > 0 비율',a=>a.filter(x=>(x.s.Y[yFor(x.fa)].fut||0)>0).length/Math.max(1,a.length)],
        ['fut / expFA 중앙값',a=>q(a.map(x=>(x.s.Y[yFor(x.fa)].fut||0)/Math.max(1,x.s.Y[yFor(x.fa)].expFA)),.5)],['에이전트 배수 곱 중앙값',a=>q(a.map(x=>(x.s.agExt||1)*(x.s.tm?1.08:1)*(x.s.Y[yFor(x.fa)].aff||1)*(x.s.rel||1)),.5)],
        ['지금 연봉 중앙값(만원×100)',a=>q(a.map(x=>x.s.sal),.5)],['실제 FA 연평균 중앙값',a=>q(a.map(x=>x.fa.annual),.5)],['요구(화면값) 중앙값',a=>q(a.map(x=>x.s.Y[yFor(x.fa)].all),.5)]];
      for(const [lab,fn] of M2)P(`| ${lab} | `+bands.map(([,f])=>{ const v=fn(A.filter(f)); return lab==='n'?String(v):(v!=null&&v<=1.5&&!/중앙값\(|연평균 중앙값|요구\(/.test(lab)?f2(v):f0(v)); }).join(' | ')+' |');
      P(''); } }
  /* growth share (fut) vs growth that happened: off snapshot year Y -> off snapshot year Y+1, same player */
  { const G2={}; for(const f of files){ const M=JSON.parse(fs.readFileSync(f,'utf8')); const m=new Map(); const O=M.snaps.filter(x=>x.tag==='off'); for(const x of O)m.set(x.id+':'+x.y,x);
      for(const x of O){ const n=m.get(x.id+':'+(x.y+1)); if(!n||!x.Y[4])continue; const gap=Math.max(0,x.pot-x.ovr); const k=(x.age<=25?'≤25':x.age<=28?'26–28':'29+')+(gap>=3?', 잠재 차이 3+':', 잠재 차이 <3'); (G2[k]=G2[k]||[]).push({d:n.ovr-x.ovr,gap,f:(x.Y[4].fut||0)/Math.max(1,x.Y[4].expFA)}); } }
    P('### 성장 몫(fut)과 실제 성장 (시즌 뒤 스냅숏 → 1년 뒤 같은 선수, ytf 0·1 전원)');
    P('| 나이·잠재 차이 | n | 1년 뒤 종합 변화 중앙값 | 평균 | 잠재 차이 중앙값 | fut / expFA 중앙값(4년) |\n|---|---:|---:|---:|---:|---:|');
    for(const k of Object.keys(G2).sort()){ const a=G2[k]; P(`| ${k} | ${a.length} | ${f2(q(a.map(x=>x.d),.5))} | ${f2(mean(a.map(x=>x.d)))} | ${f2(q(a.map(x=>x.gap),.5))} | ${f2(q(a.map(x=>x.f),.5))} |`); }
    P(''); }
  /* user screen vs AI values, same player same day (off snapshot) */
  { const A=L.filter(x=>x.s.tag==='off'&&x.s.Y[x.s.aiY]);
    P('### 사용자 화면 값과 AI가 쓰는 값 (같은 선수·같은 날, 시즌 뒤, AI 기간)');
    P('| 비교 | n | 중앙값 | 사분위 | 평균 |\n|---|---:|---:|---:|---:|');
    const rr=(lab,a)=>{ const d=dist(a); P(`| ${lab} | ${d.n} | ${f2(d.med)} | ${f2(d.q1)}–${f2(d.q3)} | ${f2(d.mean)} |`); };
    const Y=x=>x.s.Y[x.s.aiY];
    rr('AI 선별값 d0 / 화면값(extDemandAll)',A.filter(x=>Y(x).all>0).map(x=>Y(x).d0/Y(x).all));
    rr('  ㄴ agExtTestMarket=예',A.filter(x=>x.s.tm&&Y(x).all>0).map(x=>Y(x).d0/Y(x).all));
    rr('  ㄴ 종합 56+',A.filter(x=>x.s.ovr>=56&&Y(x).all>0).map(x=>Y(x).d0/Y(x).all));
    rr('AI 최대 지불 wtp(상한 여유 전) / 화면값',A.filter(x=>Y(x).all>0&&Y(x).wtp).map(x=>Y(x).wtp/Y(x).all));
    rr('화면값 / expFA',A.filter(x=>Y(x).expFA>0).map(x=>Y(x).all/Y(x).expFA));
    rr('AI 선별값 d0 / expFA',A.filter(x=>Y(x).expFA>0).map(x=>Y(x).d0/Y(x).expFA));
    const U=L.filter(x=>x.s.user);
    const uu=[].concat(...U.map(x=>Object.values(x.s.Y).filter(y=>y.scr!=null&&y.all>0).map(y=>y.scr/y.all)));
    rr('우리 구단 선수: 협상 화면(tid 없음) / extDemandAll(우리 구단)',uu);
    P('');
    /* agreed AI extensions vs ask on the snapshot day */
    const E=L.filter(x=>x.out==='ext'&&x.ex&&x.s.Y[x.ex.years]);
    P('### 실제로 맺은 비FA 다년(AI·위임) — 연평균 / 스냅숏 날 같은 기간 값');
    P(HDR);
    P(row('합의액 / 화면값(extDemandAll)',E.filter(x=>x.s.Y[x.ex.years].all>0).map(x=>x.ex.annual/x.s.Y[x.ex.years].all)));
    P(row('합의액 / expFA',E.map(x=>x.ex.annual/x.s.Y[x.ex.years].expFA)));
    P(row('합의액 / 같은 날 mktPrice',E.filter(x=>x.s.mkt).map(x=>x.ex.annual/x.s.mkt)));
    P(row('  ytf 0 합의액 / mktPrice',E.filter(x=>x.s.mkt&&x.s.ytf===0).map(x=>x.ex.annual/x.s.mkt)));
    P(row('  ytf 1 합의액 / mktPrice',E.filter(x=>x.s.mkt&&x.s.ytf===1).map(x=>x.ex.annual/x.s.mkt)));
    const src={}; for(const x of E)src[x.ex.src]=(src[x.ex.src]||0)+1; P(`경로: ${JSON.stringify(src)}, 평균 기간 ${f2(mean(E.map(x=>x.ex.years)))}년`);
    P('');
  }
  /* expFA accuracy */
  { P('### FA 예상가(expFA) 적중도 — 실제 FA 연평균 대비');
    P('| 시점 | 예측값 | n | 중앙값(예측/실제) | 사분위 | 평균 | |log 오차| 중앙값 | ±20% 안 |\n|---|---|---:|---:|---:|---:|---:|---:|');
    for(const [tag,ytf] of [['off',0],['off',1],['mid',1]])for(const k of ['expFA','faP','mkt','faAsk']){
      const A=FA.filter(x=>x.s.tag===tag&&x.s.ytf===ytf); const v=x=>k==='mkt'||k==='faAsk'?x.s[k]:x.s.Y[yFor(x.fa)][k];
      const a=A.filter(x=>v(x)>0).map(x=>v(x)/x.fa.annual); const d=dist(a); const le=a.map(r=>Math.abs(Math.log(r)));
      P(`| ${tag} ytf${ytf} | ${k} | ${d.n} | ${f2(d.med)} | ${f2(d.q1)}–${f2(d.q3)} | ${f2(d.mean)} | ${f2(q(le,.5))} | ${a.length?Math.round(a.filter(r=>r>=.8&&r<=1.2).length/a.length*100)+'%':'-'} |`); }
    P('');
    const A=FA.filter(x=>x.s.tag==='off'&&x.s.ytf===0);
    P('expFA/실제 (off ytf0) 종합·나이·이적 구간:'); P(HDR);
    for(const b of ['<50','50–55','55–60','60+'])P(row(`종합 ${b}`,A.filter(x=>ob(x.s.ovr)===b).map(x=>x.s.Y[yFor(x.fa)].expFA/x.fa.annual)));
    for(const b of ['≤26','27–29','30–32','33+'])P(row(`나이 ${b}`,A.filter(x=>ab(x.s.age)===b).map(x=>x.s.Y[yFor(x.fa)].expFA/x.fa.annual)));
    P(row('잔류',A.filter(x=>x.out==='fa_stay').map(x=>x.s.Y[yFor(x.fa)].expFA/x.fa.annual)));
    P(row('이적',A.filter(x=>x.out==='fa_move').map(x=>x.s.Y[yFor(x.fa)].expFA/x.fa.annual)));
    P('');
  }
  /* agent "test the market" */
  { P('### 에이전트 \'시장 보자\'(agExtTestMarket) 판단의 결과');
    const T=L.filter(x=>x.s.tag==='off'&&x.s.tm);
    const mk=x=>x.ng.some(n=>n.j.some(j=>j.st==='market'));
    P(`시즌 뒤 스냅숏 중 agExtTestMarket=예: ${T.length}명 (ytf0 ${T.filter(x=>x.s.ytf===0).length}, ytf1 ${T.filter(x=>x.s.ytf===1).length}). AI 협상에서 'market' 거절을 받은 선수 ${T.filter(mk).length}명.`);
    const c=k=>T.filter(x=>x.out===k).length; P(`결과: 연장 ${c('ext')}, FA 잔류 ${c('fa_stay')}, FA 이적 ${c('fa_move')}, FA 미계약 ${c('fa_unsigned')}, 기타 ${c('none')+c('fa_other')}.`);
    P('');
    const F=T.filter(x=>x.fa&&(x.out==='fa_stay'||x.out==='fa_move'));
    P('| 비교 (FA로 간 시장 보자 선수) | n | 중앙값 | 사분위 | 평균 | FA가 더 많이 받은 비율 |\n|---|---:|---:|---:|---:|---:|');
    const rr=(lab,a)=>{ const d=dist(a); P(`| ${lab} | ${d.n} | ${f2(d.med)} | ${f2(d.q1)}–${f2(d.q3)} | ${f2(d.mean)} | ${a.length?Math.round(a.filter(r=>r>1).length/a.length*100)+'%':'-'} |`); };
    rr('FA 연평균 / 연장 요구(화면값, 같은 기간)',F.filter(x=>x.s.Y[yFor(x.fa)].all>0).map(x=>x.fa.annual/x.s.Y[yFor(x.fa)].all));
    rr('FA 연평균 / AI 최종 제안(협상 기록)',F.filter(x=>x.ng.length&&x.ng[x.ng.length-1].j.length).map(x=>{ const J=x.ng[x.ng.length-1].j; return x.fa.annual/Math.max(...J.map(j=>j.a)); }));
    rr('FA 연평균 / AI 최대 지불 wtp',F.filter(x=>x.s.Y[x.s.aiY]&&x.s.Y[x.s.aiY].wtp).map(x=>x.fa.annual/x.s.Y[x.s.aiY].wtp));
    rr('FA 총액 / (AI 최대 지불 × AI 기간)',F.filter(x=>x.s.Y[x.s.aiY]&&x.s.Y[x.s.aiY].wtp).map(x=>x.fa.annual*x.fa.years/(x.s.Y[x.s.aiY].wtp*x.s.aiY)));
    const N=L.filter(x=>x.s.tag==='off'&&!x.s.tm&&x.s.ovr>=56&&x.fa&&(x.out==='fa_stay'||x.out==='fa_move'));
    rr('(대조) 시장 보자 아닌 56+: FA 연평균 / 화면값',N.filter(x=>x.s.Y[yFor(x.fa)].all>0).map(x=>x.fa.annual/x.s.Y[yFor(x.fa)].all));
    P('');
    const NG=[].concat(...L.filter(x=>x.s.tag==='off').map(x=>x.ng.map(n=>({...n,tm0:x.s.tm}))));
    const st={}; for(const n of NG){ const last=n.j.length?n.j[n.j.length-1].st:'(판정 전 종료)'; const k=(n.res?'합의':'결렬')+':'+last; st[k]=(st[k]||0)+1; }
    P(`AI 연장 협상 ${NG.length}건, 마지막 판정별: ${JSON.stringify(st)}`);
    P('');
  }
  /* ask vs FA, players not extended because the AI gate said no */
  { const A=L.filter(x=>x.s.tag==='off'&&x.s.ytf===0&&x.s.ovr>=56&&!x.s.user&&x.s.Y[x.s.aiY]);
    const w=A.filter(x=>x.s.Y[x.s.aiY].want), nw=A.filter(x=>!x.s.Y[x.s.aiY].want);
    P(`### AI 선별(aiExtWant, 종합 56+, ytf 0): 통과 ${w.length}명(연장 ${w.filter(x=>x.out==='ext').length}), 탈락 ${nw.length}명(연장 ${nw.filter(x=>x.out==='ext').length}).`);
    P('');
  }
  return out.join('\n');
}

if(mode==='run'){
  const seeds=(opt('--seeds','11,22,33')).split(',').map(Number), seasons=+opt('--seasons','10'), dir=opt('--out',path.join(ROOT,'tools/out'));
  fs.mkdirSync(dir,{recursive:true});
  for(const s of seeds){ const t0=Date.now(); const M=runSeed(s,seasons); const f=path.join(dir,`ext-vs-fa-1219-seed${s}.json`); fs.writeFileSync(f,JSON.stringify(M));
    console.log(`seed ${s}: ${M.y0}->${M.y1}, snaps ${M.snaps.length}, ext ${M.ext.length}, fa ${M.fa.length}, neg ${M.neg.length}, ${Math.round((Date.now()-t0)/1000)}s -> ${f}`); }
} else if(mode==='report'){ console.log(report(argv.slice(1))); }
else { console.error('usage: run|report'); process.exit(1); }
