/* AI prospect handling probe (owner 12-05: "after the first title the game gets easy: AI clubs are passive about prospects,
   sell them cheap and don't grow them"). Seeded multi-season run on dist/engine.js with the check-same-output step() runner
   (user club auto-managed, every other club AI). Measures, per seed:
   - cohort: AI-club top prospects (age<=23, top POT_TOP by potential league-wide at each opening) -> share that are 1군 regulars
     (250 PA or 50 IP in a season) by age 26, still with the club that held them, average 2군/1군 playing time while <=24;
   - trades: top prospects an AI club traded away (AI-AI and with the user) and what came back (trueVal ratio, ages);
   - price probe (each Dec 15, state restored afterwards): cheapest single user player an AI club accepts 1-for-1 for each of its
     top-2 prospects (share sellable at all, median trueVal ratio paid/prospect);
   - titles: distinct champions, max titles by one club, back-to-back repeats, user titles;
   - draft: AI rounds 1-2 picks, potential rank among players still available, shortfall to the best available potential.
   Usage: node tools/check-ai-prospects-1205.cjs [--seeds 11,22,33] [--seasons 8] [--out file.json]
          node tools/check-ai-prospects-1205.cjs --sum a.json b.json ...   (merge per-seed outputs into one summary)
   ENGINE=<engine.js> picks another engine (default dist/engine.js). STRONG=6 makes the user club dominant (+6 to every domestic player at the start)
   to measure how far ahead a strong team stays (margin.userGapMean: games ahead of the best other club). */
const fs=require('node:fs'),path=require('node:path');
const { parseArgs } = require('node:util');
const { values, positionals } = parseArgs({ allowPositionals:true, options:{ seeds:{type:'string',default:'11,22,33'}, seasons:{type:'string',default:'8'}, out:{type:'string',default:''}, sum:{type:'boolean',default:false} } });
const ROOT=path.resolve(__dirname,'..'), ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const POT_TOP=30;
const RUNNER=String.raw`return (()=>{
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const sim0=simGame; simGame=(day,h,a,po,cfg)=>sim0(day,h,a,po,{...(cfg||{}),pitchRecords:false});
DEMO.on=false; newGame(6);
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
if(STRONG)for(const p of Object.values(G.players))if(p.team===G.user&&!p.foreign){ setOvr(p,ovr(p)+STRONG); p.pot=Math.max(p.pot,ovr(p)); } /* STRONG=n: a dominant user-like club (+n to every domestic player at the start) */
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ const back=typeof milReturns==='function'?milReturns(2).length:0; if(rosterN(G.user)+back>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-back); }catch(x){} /* the GM's own roster room for soldiers returning tomorrow (a blocker otherwise) */
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} }
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const U=()=>G.user, P=id=>G.players[id], tv=p=>{ try{ return trueVal(p); }catch(e){ return 0; } };
const pro=p=>p&&!p.foreign&&!p.prospect&&!p.retired&&p.team!=null&&(p.joinY==null||p.joinY<=G.year);
const r2=x=>Math.round(x*100)/100;
const errs=[], holes=[], dev=[], reach={}, cohort={}, snaps=[], trades=[], probes=[], drafts={}, seenTr=new WeakSet(); let topSet=new Set(), potCut=99;
const topNow=()=>{ const L=Object.values(G.players).filter(p=>pro(p)&&p.age<=23).sort((a,b)=>b.pot-a.pot||a.id-b.id).slice(0,POT_TOP); topSet=new Set(L.map(p=>p.id)); potCut=L.length?L[L.length-1].pot:99; return L; };
const opening=()=>{ const L=topNow(); for(const p of L){ if(p.team===U())continue; if(!cohort[p.id])cohort[p.id]={id:p.id,y:G.year,age:p.age,o:r2(ovr(p)),pot:r2(p.pot),tid:p.team,isP:!!p.isP}; }
  snaps.push({y:G.year,cut:r2(potCut),aiTop:L.filter(p=>p.team!==U()).length});
  for(const t of G.teams){ let d=null; try{ d=depth(t.id); }catch(e){} if(!d||!d.ln)continue; for(const k of ['C','SS','2B','CF','3B']){ const q=d.ln[k]; holes.push({y:G.year,u:t.id===U()?1:0,k,v:q?r2(posScore(q,k)):30,f:q&&q.foreign?1:0,oop:q&&q.pos!==k?1:0}); } } }; /* positional holes: each club's opening starter at the premium positions */
const yearEnd=y=>{ for(const c of Object.values(cohort)){ const p=P(c.id); if(!p)continue; const a1=seasonTotal(p,y,'1군'), a2=seasonTotal(p,y,'퓨처스'); const ip1=a1&&p.isP?(a1.outs||0)/3:0, ip2=a2&&p.isP?(a2.outs||0)/3:0;
    (c.s=c.s||[]).push({y,age:p.age,o:r2(ovr(p)),tid:p.team,pa1:a1&&!p.isP?a1.pa||0:0,pa2:a2&&!p.isP?a2.pa||0:0,ip1:r2(ip1),ip2:r2(ip2),mil:!!(p.mil&&p.mil.from!=null&&!p.mil.done&&p.mil.from<=G.day)}); } };
const trSide=ids=>(ids||[]).map(P).filter(Boolean).map(p=>({id:p.id,age:p.age,o:r2(ovr(p)),pot:r2(p.pot),tv:r2(tv(p)),top:topSet.has(p.id)}));
const watchTrades=()=>{ for(const t of (G.lgTrades||[])){ if(seenTr.has(t))continue; seenTr.add(t); if(t.y!==G.year||t.d!==G.day)continue; /* A gets ag from B, B gets bg */
    trades.push({y:G.year,d:G.day,a:t.a,b:t.b,toA:trSide(t.ag),toB:trSide(t.bg),pk:t.pk||null,cash:t.cash||0,user:false}); }
  for(const t of (G.trades||[])){ if(seenTr.has(t))continue; seenTr.add(t); if(t.y!==G.year)continue; trades.push({y:G.year,d:t.d,a:t.me??U(),b:t.with,toA:trSide(t.gi),toB:trSide(t.go),user:true}); } };
const probe=()=>{ const save=JSON.stringify(G), v0=value, c0=calls; const out=[];
  try{ const mine=domestic(U()).filter(q=>{ try{ return tradeEligible(q,{foreign:false,joinY:false,ntc:false}); }catch(e){ return false; } }).map(q=>({q,v:tv(q)})).sort((a,b)=>a.v-b.v);
    for(const t of G.teams){ if(t.id===U())continue; const L=domestic(t.id).filter(p=>p.age<=23&&!p.prospect&&(p.joinY==null||p.joinY<=G.year)).sort((a,b)=>b.pot-a.pot).slice(0,2);
      for(const p of L){ let el=false; try{ el=tradeEligible(p,{foreign:false,joinY:false,ntc:false}); }catch(e){} if(!el)continue; let paid=null;
        for(const x of mine){ let e=null; try{ e=evalTrade(t.id,[x.q.id],[p.id],0); }catch(err){} if(e&&e.ok){ paid=x; break; } }
        out.push({y:G.year,tid:t.id,id:p.id,age:p.age,o:r2(ovr(p)),pot:r2(p.pot),tv:r2(tv(p)),sold:!!paid,pv:paid?r2(paid.v):null,po:paid?r2(ovr(paid.q)):null,pa:paid?paid.q.age:null,ratio:paid&&tv(p)>0?r2(paid.v/tv(p)):null}); } } }
  finally{ G=JSON.parse(save); worldReset(); value=v0; calls=c0; }
  probes.push(...out); };
const draftRec=()=>{ const d=G.draft; if(!d||!d.done||drafts[d.y])return; const picks=(d.picks||[]).filter(x=>x&&x.pid>0).map(x=>({pid:x.pid,rd:x.rd,no:x.no,tid:x.tid,terr:!!x.terr}));
  const ord=picks.map(x=>({...x,pot:r2(P(x.pid)?P(x.pid).pot:0),age:P(x.pid)?P(x.pid).age:0})); const taken=new Set(); const avail=(d.cls||[]).map(P).filter(Boolean); const rows=[];
  for(const x of ord){ const left=avail.filter(p=>!taken.has(p.id)); const pots=left.map(p=>p.pot).sort((a,b)=>b-a);
    if(x.rd<=2&&x.tid!==U()&&!x.terr)rows.push({y:d.y,rd:x.rd,no:x.no,tid:x.tid,pot:x.pot,best:r2(pots[0]||0),rank:1+pots.filter(v=>v>x.pot).length}); taken.add(x.pid); }
  drafts[d.y]=rows; };
/* development environment of every young club player with room to grow, from the winter growth log (04_growth devLog); user club vs AI */
const devYear=y=>{ for(const p of Object.values(G.players)){ const L=p.devLog; if(!L||L.y!==y||L.tid==null||p.foreign||p.age-1>24)continue; if((p.pot||0)-ovr(p)<4)continue; dev.push({y,u:L.tid===U()?1:0,pl:L.tid===U()?'user':planOf(team(L.tid))||'-',age:p.age-1,play:L.play,env:L.env??null}); } };
/* reach: every domestic club player aged <=22 with potential at least 8 over his current ability at the first two openings; final check at the end */
const reachMark=()=>{ for(const p of Object.values(G.players)){ if(!pro(p)||p.age>22||(p.pot||0)-ovr(p)<8||reach[p.id])continue; initPers(p); reach[p.id]={id:p.id,y:G.year,age:p.age,o:r2(ovr(p)),pot:r2(p.pot),tid:p.team,u:p.team===U()?1:0,pro:p.pers.pro,s:[]}; } };
const reachYear=()=>{ for(const c of Object.values(reach)){ const p=P(c.id); if(p)c.s.push(r2(ovr(p))); } };
const reachEnd=()=>{ for(const c of Object.values(reach)){ const p=P(c.id); if(!p){ c.gone=1; continue; } c.oE=r2(ovr(p)); c.potE=r2(p.pot); c.ageE=p.age; c.tidE=p.team; c.realK=p.realK??null; c.injN=(p.injHist||[]).length; c.max=r2(Math.max(c.oE,...c.s)); delete c.s; } };
const y0=G.year; let openY=null, lastY=G.year, n=0, probeY=null;
while(G.year<y0+SEASONS||!(period()==='season'&&G.day>=G.cal.open)){ if(n++>(SEASONS+1)*450)throw Error("runaway");
  if(!step()){ const b=typeof blocker==='function'?blocker():null; throw Error('stuck at '+dmd(G.day)+(b?' · '+String(b).slice(0,80):'')); }
  try{ watchTrades(); draftRec(); }catch(e){ errs.push("tr "+e.message); }
  if(G.year!==lastY){ try{ yearEnd(lastY); }catch(e){ errs.push("ye "+e.message); } try{ devYear(lastY); }catch(e){ errs.push("dv "+e.message); } lastY=G.year; }
  if(period()==='season'&&G.day>=G.cal.open&&openY!==G.year){ openY=G.year; if(G.year<y0+SEASONS)try{ opening(); }catch(e){ errs.push("op "+e.message); } try{ if(G.year<y0+2)reachMark(); reachYear(); }catch(e){ errs.push("rm "+e.message); } }
  const o=dobj(G.day); if(o.m===12&&o.d>=15&&probeY!==G.year){ probeY=G.year; try{ probe(); }catch(e){ errs.push("pr "+e.message); } }
  if(G.year>=y0+SEASONS&&period()==='season'&&G.day>=G.cal.open)break; }
try{ reachEnd(); }catch(e){ errs.push("re "+e.message); }
const champs=(G.history||[]).filter(h=>h.y>=y0&&h.champ!=null).map(h=>{ const O=h.order||[], m=x=>(x.w-x.l)/2, u=O.find(x=>x.tid===G.user), oth=O.filter(x=>x.tid!==G.user).map(m); const lead=O.length>1?Math.max(...O.map(m))-Math.max(...O.filter(x=>x!==O.reduce((a,b)=>m(b)>m(a)?b:a)).map(m)):null; return {y:h.y,champ:h.champ,runner:h.runner,uGap:u&&oth.length?m(u)-Math.max(...oth):null,lead,top:O.length?O.reduce((a,b)=>m(b)>m(a)?b:a).tid:null}; }); /* uGap: user games ahead (+) / behind (-) of the best other club; lead: 1st-place margin */
return {holes,dev,reach:Object.values(reach),errs,y0,user:G.user,seasons:SEASONS,cohort:Object.values(cohort),snaps,trades,probes,drafts,champs,calls};})();`;

function runSeed(seed,seasons){ const src=fs.readFileSync(ENGINE,'utf8'); return new Function('SEED','SEASONS','POT_TOP','STRONG',src+RUNNER)(seed,seasons,POT_TOP,+(process.env.STRONG||0)); }
const r2=x=>Math.round(x*100)/100;
const med=a=>{ if(!a.length)return null; const s=[...a].sort((x,y)=>x-y); return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2; };
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const pct=(a,b)=>b?Math.round(a/b*1000)/10:null;
function summarize(runs){
  const S={seeds:runs.map(r=>r.seed),seasons:runs[0]&&runs[0].seasons};
  /* cohort: players whose age-26 season is inside the window */
  let elig=0,reg=0,stay=0,eligStay=0; const t2=[],t1=[],idle=[],gain=[];
  for(const r of runs){ const last=r.y0+r.seasons-1; for(const c of r.cohort){ const s=c.s||[]; const y26=c.y+(26-c.age);
      for(const x of s)if(x.age<=24&&!x.mil){ t2.push(c.isP?x.ip2*4:x.pa2); t1.push(c.isP?x.ip1*4:x.pa1); idle.push((c.isP?(x.ip1+x.ip2)*4:(x.pa1+x.pa2))<120?1:0); }
      const s0=s.find(x=>x.y===c.y), sL=s[s.length-1]; if(s0&&sL&&sL.y>c.y)gain.push((sL.o-c.o)/(sL.y-c.y+1));
      if(y26>last||y26<c.y)continue; elig++; if(s.some(x=>x.age<=26&&(c.isP?x.ip1>=50:x.pa1>=250)))reg++; const at=s.find(x=>x.age===26)||sL; if(at){ eligStay++; if(at.tid===c.tid)stay++; } } }
  S.cohort={tracked:runs.reduce((n,r)=>n+r.cohort.length,0),age26Eligible:elig,regularBy26Pct:pct(reg,elig),sameClubAt26Pct:pct(stay,eligStay),meanFuturesPAeqAge24:Math.round(mean(t2)||0),meanFirstTeamPAeqAge24:Math.round(mean(t1)||0),idleSeasonsPct:pct(idle.filter(Boolean).length,idle.length),ovrGainPerSeason:r2(mean(gain)||0)};
  /* trades of top prospects away from AI clubs */
  const tp=[]; let nTr=0; for(const r of runs)for(const t of r.trades){ nTr++; for(const [side,from,got] of [['toA',t.b,'toB'],['toB',t.a,'toA']]){ if(from===r.user)continue; for(const x of t[side]){ if(!x.top)continue; const back=t[got]; tp.push({y:t.y,user:t.user,age:x.age,pot:x.pot,o:x.o,tv:x.tv,backTv:r2(back.reduce((a,b)=>a+Math.max(0,b.tv),0)),backAge:back.length?Math.round(mean(back.map(b=>b.age))):null,pk:!!t.pk,cash:t.cash||0}); } } }
  S.trades={allTrades:nTr,topProspectsTradedAway:tp.length,perSeasonPerSeed:r2(tp.length/Math.max(1,runs.length*(S.seasons||1))),toUser:tp.filter(x=>x.user).length,medianReturnRatio:r2(med(tp.filter(x=>x.tv>0).map(x=>x.backTv/x.tv))||0),meanReturnAge:Math.round(mean(tp.filter(x=>x.backAge!=null).map(x=>x.backAge))||0),list:tp.slice(0,40)};
  const pr=runs.flatMap(r=>r.probes); const sold=pr.filter(x=>x.sold);
  S.probe={asked:pr.length,sellableFor1Pct:pct(sold.length,pr.length),medianPaidRatio:r2(med(sold.map(x=>x.ratio).filter(x=>x!=null))||0),medianPaidOvr:r2(med(sold.map(x=>x.po))||0),medianPaidAge:med(sold.map(x=>x.pa))};
  const ch=runs.map(r=>{ const L=r.champs.map(c=>c.champ); const by={}; L.forEach(c=>by[c]=(by[c]||0)+1); let rep=0; for(let i=1;i<L.length;i++)if(L[i]===L[i-1])rep++; return {L,distinct:Object.keys(by).length,max:Math.max(0,...Object.values(by)),rep,user:by[r.user]||0}; });
  const cs=runs.flatMap(r=>r.champs); S.margin={userGapMean:r2(mean(cs.map(c=>c.uGap).filter(x=>x!=null))||0),userGapMax:Math.max(...cs.map(c=>c.uGap??-99)),userFirstPct:pct(cs.filter(c=>c.uGap>0).length,cs.length),leadMean:r2(mean(cs.map(c=>c.lead).filter(x=>x!=null))||0),leadMax:Math.max(...cs.map(c=>c.lead??0)),perSeed:runs.map(r=>r.champs.map(c=>c.uGap).join(','))};
  S.titles={perSeed:ch.map(c=>c.L.join(',')),meanDistinct:r2(mean(ch.map(c=>c.distinct))),meanMaxByOneClub:r2(mean(ch.map(c=>c.max))),backToBack:ch.reduce((a,c)=>a+c.rep,0),userTitles:ch.reduce((a,c)=>a+c.user,0)};
  const dr=runs.flatMap(r=>Object.values(r.drafts).flat()); const d1=dr.filter(x=>x.rd===1);
  S.draft={aiPicksR1R2:dr.length,meanPotRankR1:r2(mean(d1.map(x=>x.rank))||0),meanShortfallR1:r2(mean(d1.map(x=>x.best-x.pot))||0),meanPotRankR2:r2(mean(dr.filter(x=>x.rd===2).map(x=>x.rank))||0),bestAvailR1Pct:pct(d1.filter(x=>x.rank===1).length,d1.length)};
  /* development: user club vs AI clubs */
  const dv=runs.flatMap(r=>r.dev||[]); const grp=(L)=>({n:L.length,play:r2(mean(L.map(x=>x.play))||0),env:r2(mean(L.filter(x=>x.env!=null).map(x=>x.env))||0),lowPlayPct:pct(L.filter(x=>x.play<=.8).length,L.length)});
  S.devEnv={user:grp(dv.filter(x=>x.u)),ai:grp(dv.filter(x=>!x.u))}; for(const k of ['build','win','next','star','tight'])S.devEnv['ai_'+k]=grp(dv.filter(x=>x.pl===k));
  const rc=runs.flatMap(r=>r.reach||[]).filter(c=>!c.gone&&c.ageE>=24); const share=(L,f)=>({n:L.length,reachPct:pct(L.filter(f).length,L.length),realized:r2(mean(L.map(c=>Math.min(1.3,(c.max-c.o)/Math.max(1,c.pot-c.o))))||0)});
  const near=c=>c.max>=c.pot-3; const ok=c=>(c.pro??10)>6&&(c.injN||0)<=2;
  S.reach={rule:'best ovr seen >= potential at entry - 3 (internal); entry age<=22, gap>=8; observed to age 24+',user:share(rc.filter(c=>c.u),near),ai:share(rc.filter(c=>!c.u),near),userExclLowProInj:share(rc.filter(c=>c.u&&ok(c)),near),aiExclLowProInj:share(rc.filter(c=>!c.u&&ok(c)),near),aiStayed:share(rc.filter(c=>!c.u&&c.tidE===c.tid),near)};
  const hl=runs.flatMap(r=>r.holes||[]).filter(x=>!x.u); S.holes={}; for(const k of ['C','SS','2B','CF','3B']){ const L=hl.filter(x=>x.k===k); S.holes[k]={n:L.length,mean:r2(mean(L.map(x=>x.v))||0),weak45Pct:pct(L.filter(x=>x.v<45).length,L.length),foreignPct:pct(L.filter(x=>x.f).length,L.length),outOfPosPct:pct(L.filter(x=>x.oop).length,L.length)}; }
  S.holes.lateYearsSS=(()=>{ const L=runs.flatMap(r=>(r.holes||[]).filter(x=>!x.u&&x.k==='SS'&&x.y>=r.y0+Math.floor(r.seasons/2))); return {n:L.length,mean:r2(mean(L.map(x=>x.v))||0),weak45Pct:pct(L.filter(x=>x.v<45).length,L.length)}; })();
  return S; }
if(values.sum){ const runs=positionals.flatMap(f=>JSON.parse(fs.readFileSync(f,'utf8')).runs); const S=summarize(runs); console.log(JSON.stringify(S,(k,v)=>k==='list'?undefined:v,1)); process.exit(0); }
const seeds=values.seeds.split(',').map(Number), seasons=Number(values.seasons), runs=[];
for(const seed of seeds){ const t=Date.now(); const r=runSeed(seed,seasons); r.seed=seed; runs.push(r); console.log(`seed ${seed}: ${seasons} seasons in ${((Date.now()-t)/60000).toFixed(1)} min, cohort ${r.cohort.length}, trades ${r.trades.length}, probes ${r.probes.length}, errors ${r.errs.length}${r.errs.length?" first: "+r.errs[0]:""}`);
  if(values.out)fs.writeFileSync(values.out,JSON.stringify({engine:path.relative(ROOT,ENGINE),runs}));
}
console.log(JSON.stringify(summarize(runs),(k,v)=>k==='list'?undefined:v,1));
