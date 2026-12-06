/* Dynasty pressure probe (cafe 12-06: "after the first title I win every year"). Seeded multi-season run on dist/engine.js with the
   check-ai-prospects-1205 step() runner (user club auto-managed, every other club AI). STRONG=n makes the user club dominant (+n to every
   domestic player at the start, default 6) to stand in for a player who has built a title team. Measures, per seed and season:
   - margin: user club games ahead (+) / behind (-) of the best other club; user titles; distinct champions; back-to-back repeats;
   - AI-AI trades per season (G.lgTrades, salary dumps excluded and counted apart), and deadline/winter split; AI trades that move a
     29+ regular to a top-4 club (contender buys) and a <=24 player or pick to a bottom-4 club (rebuilder sells);
   - star unrest: public statements, trade demands (pdDemand) and trade requests (p.treq) by core players (regular, ovr>=54) or
     high-potential players (pot>=60, age<=26); extension refusals and FA departures of players who wanted out (12-06d fields, 0 before);
   - salary: raise % at contract renewal (Dec 1 -> next opening, same club, not FA-signed) for core players (prior-season WAR>=2) on the
     top-2 clubs vs the rest; FA asks of players coming off top-2 clubs vs others (ask / market value); user payroll / cap at each opening.
   Usage: node tools/check-dynasty-1206.cjs [--seeds 11,22,33] [--seasons 10] [--out file.json]
          node tools/check-dynasty-1206.cjs --sum a.json b.json ...   (merge per-seed outputs)
   ENGINE=<engine.js> picks another engine (default dist/engine.js). */
const fs=require('node:fs'),path=require('node:path');
const { parseArgs } = require('node:util');
const { values, positionals } = parseArgs({ allowPositionals:true, options:{ seeds:{type:'string',default:'11,22,33'}, seasons:{type:'string',default:'10'}, out:{type:'string',default:''}, sum:{type:'boolean',default:false} } });
const ROOT=path.resolve(__dirname,'..'), ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const RUNNER=String.raw`return (()=>{
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const sim0=simGame; simGame=(day,h,a,po,cfg)=>sim0(day,h,a,po,{...(cfg||{}),pitchRecords:false});
DEMO.on=false; newGame(6);
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
if(STRONG)for(const p of Object.values(G.players))if(p.team===G.user&&!p.foreign){ setOvr(p,ovr(p)+STRONG); p.pot=Math.max(p.pot,ovr(p)); }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ const back=typeof milReturns==='function'?milReturns(2).length:0; if(rosterN(G.user)+back>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-back); }catch(x){}
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} }
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const U=()=>G.user, P=id=>G.players[id], r2=x=>Math.round(x*100)/100;
const errs=[], unrest=[], trades=[], raises=[], faAsks=[], pay=[], seenTr=new WeakSet(), seenTreq=new Set();
const coreP=p=>{ try{ return (isRegular(p)&&ovr(p)>=54)||(p.pot>=60&&p.age<=26); }catch(e){ return false; } };
const rkOf=(tid,y)=>{ const h=(G.history||[]).find(x=>x.y===y); if(!h||!h.order)return 9; const i=h.order.findIndex(x=>(x.tid??x)===tid); const champ=h.champ===tid; return champ?0:i<0?9:i+1; }; /* 0 champion, then regular-season rank */
const top2=(tid,y)=>{ const r=rkOf(tid,y); return r<=2; };
/* hooks: statements / demands (29b), and 12-06d events if present */
const wrap=(name,kind)=>{ try{ const f=eval(name); if(typeof f!=='function')return; const g2=function(p,...a){ try{ if(p&&p.id!=null)unrest.push({y:G.year,d:G.day,k:kind,id:p.id,tid:p.team,u:p.team===U()?1:0,core:coreP(p)?1:0,o:r2(ovr(p)),pot:r2(p.pot||0),age:p.age}); }catch(e){} return f.call(this,p,...a); }; eval(name+'=g2'); }catch(e){ errs.push('wrap '+name+' '+e.message); } };
wrap('pdStatement','stmt'); wrap('pdDemand','demand'); wrap('pdBoycott','boy');
const treqScan=()=>{ for(const id in G.players){ const p=G.players[id]; if(!p.treq||p.treq.day==null||p.team==null)continue; const k=id+':'+p.treq.day; if(seenTreq.has(k))continue; seenTreq.add(k); unrest.push({y:G.year,d:G.day,k:'treq',id:p.id,tid:p.team,u:p.team===U()?1:0,core:coreP(p)?1:0,o:r2(ovr(p)),pot:r2(p.pot||0),age:p.age}); } };
const woSeen=new Set(); let dlPushN=0;
try{ if(typeof woEvent==='function'){ const w0=woEvent; woEvent=function(k,p){ try{ if((k==='extNo'||k==='faLeft')&&p){ const key=k+':'+p.id+':'+G.year; if(!woSeen.has(key)){ woSeen.add(key); const tid=k==='faLeft'?p.faFrom:p.team; unrest.push({y:G.year,d:G.day,k,id:p.id,tid,u:tid===U()?1:0,core:coreP(p)||ovr(p)>=54?1:0,o:r2(ovr(p)),age:p.age}); } } }catch(e){} return w0(k,p); }; } }catch(e){ errs.push('wo '+e.message); }
try{ if(typeof dlPushEvent==='function'){ const d0=dlPushEvent; dlPushEvent=function(t){ dlPushN++; return d0(t); }; } }catch(e){ errs.push('dl '+e.message); }
const evScan=()=>{};
const watchTrades=()=>{ for(const t of (G.lgTrades||[])){ if(seenTr.has(t))continue; seenTr.add(t); if(t.y!==G.year||t.d!==G.day)continue;
    const side=ids=>(ids||[]).map(P).filter(Boolean).map(p=>({age:p.age,o:r2(ovr(p)),reg:(()=>{ try{ return isRegular(p)?1:0; }catch(e){ return 0; } })()}));
    trades.push({y:G.year,d:G.day,a:t.a,b:t.b,toA:side(t.ag),toB:side(t.bg),pk:t.pk?1:0,dump:t.dump||t.kind==='dump'||/덤프|정리/.test(t.note||'')?1:0,m:dobj(G.day).m}); } };
let salSnap=null;
const snapSal=()=>{ const y=G.year; salSnap={y,m:new Map()}; for(const id in G.players){ const p=G.players[id]; if(p.team==null||p.foreign||p.retired)continue; let war=0; try{ const h=seasonTotal(p,y,'1군'); war=h?warOf(h,p):0; }catch(e){} salSnap.m.set(p.id,{tid:p.team,sal:p.sal,war,faC:!!p.faC,yrs:p.yrs,top:top2(p.team,y)?1:0,u:p.team===U()?1:0}); } };
const takeRaises=()=>{ if(!salSnap)return; for(const [id,s] of salSnap.m){ const p=P(id); if(!p||p.team!==s.tid||p.foreign)continue; if(p.lastFA===G.year-1||p.lastFA===G.year)continue; if(!(s.sal>0)||(s.yrs||1)>1)continue; raises.push({y:salSnap.y,top:s.top,u:s.u,war:r2(s.war),r:r2(p.sal/s.sal-1),ext:p.ext?1:0}); } salSnap=null; };
const faScan=()=>{ const F=G.fa; if(!F||!F.pool||F._dyn)return; F._dyn=1; const y=G.year; for(const id of F.pool){ const p=P(id); if(!p||p.foreign||!p.ask)continue; let mv=0; try{ mv=marketSal(ovr(p)+pvShift(p)); }catch(e){} const from=p.faFrom??p.team; let war=0; try{ const h=seasonTotal(p,y,'1군'); war=h?warOf(h,p):0; }catch(e){}
    faAsks.push({y,top:top2(from,y)?1:0,war:r2(war),ask:p.ask.annual,mv,ratio:mv>0?r2(p.ask.annual/mv):null}); } };
const y0=G.year; let openY=null, n=0, snapY=null;
while(true){ if(n++>(SEASONS+1)*450)throw Error("runaway");
  if(!step()){ const b=typeof blocker==='function'?blocker():null; throw Error('stuck at '+dmd(G.day)+(b?' · '+String(b).slice(0,80):'')); }
  try{ watchTrades(); evScan(); if(G.day%7===0)treqScan(); faScan(); }catch(e){ errs.push("tr "+e.message); }
  const o=dobj(G.day); if(o.m===12&&o.d>=1&&snapY!==G.year){ snapY=G.year; try{ snapSal(); }catch(e){ errs.push("ss "+e.message); } }
  if(period()==='season'&&G.day>=G.cal.open&&openY!==G.year){ openY=G.year; try{ takeRaises(); const c=capOf(G.year); pay.push({y:G.year,u:r2(capPay(U())/c),lg:r2(G.teams.map(t=>capPay(t.id)/c).reduce((a,b)=>a+b,0)/G.teams.length)}); }catch(e){ errs.push("op "+e.message); } }
  if(G.year>=y0+SEASONS&&period()==='season'&&G.day>=G.cal.open)break; }
const champs=(G.history||[]).filter(h=>h.y>=y0&&h.champ!=null).map(h=>{ const O=h.order||[], m=x=>(x.w-x.l)/2, u=O.find(x=>x.tid===G.user), oth=O.filter(x=>x.tid!==G.user).map(m); return {y:h.y,champ:h.champ,uGap:u&&oth.length?m(u)-Math.max(...oth):null,uRank:O.findIndex(x=>x.tid===G.user)+1}; });
return {errs,y0,user:G.user,seasons:SEASONS,champs,unrest,trades,raises,faAsks,pay,dlPushN,calls};})();`;

function runSeed(seed,seasons){ const src=fs.readFileSync(ENGINE,'utf8'); return new Function('SEED','SEASONS','STRONG',src+RUNNER)(seed,seasons,+(process.env.STRONG??6)); }
const r2=x=>x==null?null:Math.round(x*100)/100;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const med=a=>{ if(!a.length)return null; const s=[...a].sort((x,y)=>x-y); return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2; };
function summarize(runs){
  const S={seeds:runs.map(r=>r.seed),seasons:runs[0]&&runs[0].seasons}; const ns=runs.reduce((a,r)=>a+r.seasons,0)||1;
  const cs=runs.flatMap(r=>r.champs);
  S.margin={userGapMean:r2(mean(cs.map(c=>c.uGap).filter(x=>x!=null))),userGapLast5:r2(mean(runs.flatMap(r=>r.champs.slice(-5)).map(c=>c.uGap).filter(x=>x!=null))),userFirstPct:r2(100*cs.filter(c=>c.uRank===1).length/(cs.length||1)),perSeed:runs.map(r=>r.champs.map(c=>c.uGap).join(','))};
  const ch=runs.map(r=>{ const L=r.champs.map(c=>c.champ); const by={}; L.forEach(c=>by[c]=(by[c]||0)+1); let rep=0; for(let i=1;i<L.length;i++)if(L[i]===L[i-1])rep++; return {L,distinct:Object.keys(by).length,max:Math.max(0,...Object.values(by)),rep,user:by[r.user]||0}; });
  S.titles={perSeed:ch.map(c=>c.L.join(',')),meanDistinct:r2(mean(ch.map(c=>c.distinct))),meanMaxByOneClub:r2(mean(ch.map(c=>c.max))),backToBack:ch.reduce((a,c)=>a+c.rep,0),userTitles:ch.reduce((a,c)=>a+c.user,0)};
  const tr=runs.flatMap(r=>r.trades); const real=tr.filter(t=>!t.dump);
  S.aiTrades={perSeason:r2(real.length/ns),dumpsPerSeason:r2(tr.filter(t=>t.dump).length/ns),seasonWindowPerSeason:r2(real.filter(t=>t.m>=4&&t.m<=8).length/ns),winterPerSeason:r2(real.filter(t=>t.m<4||t.m>=11).length/ns),withPicksPct:r2(100*real.filter(t=>t.pk).length/(real.length||1)),vetForYouthPerSeason:r2(real.filter(t=>t.toA.some(x=>x.age>=29)&&t.toB.length&&t.toB.every(x=>x.age<=26)).length/ns),deadlinePushPerSeason:r2(runs.reduce((a,r)=>a+(r.dlPushN||0),0)/ns)};
  const un=runs.flatMap(r=>r.unrest); const per=k=>r2(un.filter(x=>x.k===k&&x.core).length/ns), perU=k=>r2(un.filter(x=>x.k===k&&x.core&&x.u).length/ns);
  S.unrest={core_statementsPerSeason:per('stmt'),core_demandsPerSeason:per('demand'),core_treqPerSeason:per('treq'),core_boycottsPerSeason:per('boy'),user_core_demands:perU('demand')+perU('treq'),extRefusalsPerSeason:per('extNo'),faLeftAfterDemandPerSeason:per('faLeft'),all_demandsPerSeason:r2(un.filter(x=>x.k==='demand'||x.k==='treq').length/ns)};
  const ra=runs.flatMap(r=>r.raises).filter(x=>x.war>=2&&!x.ext); const g=L=>({n:L.length,mean:r2(mean(L.map(x=>x.r))),median:r2(med(L.map(x=>x.r)))});
  S.raises={core_top2:g(ra.filter(x=>x.top)),core_rest:g(ra.filter(x=>!x.top)),user_core:g(ra.filter(x=>x.u))};
  const fa=runs.flatMap(r=>r.faAsks).filter(x=>x.ratio!=null&&x.war>=1.5);
  S.faAsk={top2:{n:fa.filter(x=>x.top).length,askToMarket:r2(med(fa.filter(x=>x.top).map(x=>x.ratio)))},rest:{n:fa.filter(x=>!x.top).length,askToMarket:r2(med(fa.filter(x=>!x.top).map(x=>x.ratio)))}};
  const py=runs.flatMap(r=>r.pay); S.payroll={userPayToCapMean:r2(mean(py.map(x=>x.u))),userLast:runs.map(r=>r.pay.length?r.pay[r.pay.length-1].u:null),leaguePayToCapMean:r2(mean(py.map(x=>x.lg)))};
  S.errors=runs.reduce((a,r)=>a+r.errs.length,0);
  return S; }
if(values.sum){ const runs=positionals.flatMap(f=>JSON.parse(fs.readFileSync(f,'utf8')).runs); console.log(JSON.stringify(summarize(runs),null,1)); process.exit(0); }
const seeds=values.seeds.split(',').map(Number), seasons=Number(values.seasons), runs=[];
for(const seed of seeds){ const t=Date.now(); const r=runSeed(seed,seasons); r.seed=seed; runs.push(r); console.log(`seed ${seed}: ${seasons} seasons in ${((Date.now()-t)/60000).toFixed(1)} min, trades ${r.trades.length}, unrest ${r.unrest.length}, errors ${r.errs.length}${r.errs.length?" first: "+r.errs[0]:""}`);
  if(values.out)fs.writeFileSync(values.out,JSON.stringify({engine:path.relative(ROOT,ENGINE),runs})); }
console.log(JSON.stringify(summarize(runs),null,1));
