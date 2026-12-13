'use strict';
/* Full-delegation audit (owner rule 12-12: deep management is optional). Headless, real daily engine.
   node tools/check-delegate-1212.cjs [--seeds 11,22,33] [--seasons 5] [--team 6] [--out file.json] [--engine dist/engine.js]
   Winter start (newGame(team,{real:true})), every delegation option on, then the user only presses Continue:
   the same steps as the UI 진행하기 (A.adv): clear a finished result, stop on blocker(), advanceSteps('event').
   When Continue is blocked, the blocker is recorded as a GAP and the smallest AI-equivalent action is applied so the
   run can go on (FORCED). After the fixes the run should need no forced actions.
   Per season it records the user club and every AI club with the same measures, and the user's rank among them. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),{parseArgs}=require('node:util');
const root=path.resolve(__dirname,'..');
const {values:opt}=parseArgs({options:{seeds:{type:'string',default:'11,22,33'},seasons:{type:'string',default:'5'},team:{type:'string',default:'6'},out:{type:'string',default:''},engine:{type:'string',default:'dist/engine.js'},'seed-worker':{type:'string'}}});
const seeds=opt.seeds.split(',').map(Number),seasons=+opt.seasons,teamId=+opt.team;
const source=String.raw`
const rows=[],gaps=[],forced={},backlog=[];let initialYear; const trace=[]; let trLast=null, trSeen=new Set(), unempAt=null;
const gap=(k,msg)=>{ if(gaps.length<400)gaps.push({date:dstr(G.day),y:G.year,k,msg:String(msg).slice(0,200)}); forced[k]=(forced[k]||0)+1; };
const kind=b=>/드래프트/.test(b)?'draft':/트레이드 제안/.test(b)?'trade-offer':/보상/.test(b)?'compensation':/육성선수/.test(b)?'dev-limit':/감독이 없습니다/.test(b)?'no-manager':/로스터가|전역해 로스터/.test(b)?'roster-max':/건강한/.test(b)?'healthy-short':/FA|마지막 계약/.test(b)?'fa-answer':/결과/.test(b)?'result':/경기를 먼저/.test(b)?'live':/스태프|정원/.test(b)?'staff':'other';
/* smallest AI-equivalent action per blocker (same public calls the long-run tool uses) */
function dc_unblock(b){ const k=kind(b); gap(k,b);
  if(k==='draft'){ let n=0; while(G.draft&&!G.draft.done&&n++<400)advanceDraft(false); return; }
  if(k==='trade-offer'){ for(const o of [...(G.offers||[])])if(o.exp!=null&&o.exp<=G.day)answerOffer(o.id,false); return; }
  if(k==='compensation'){ for(const c of G.comp||[])if(c.stage!=='done')compAuto(c); return; }
  if(k==='dev-limit'){ const L=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id); for(let i=0;i<L.length-YS_MAX;i++)releasePlayer(L[i].id); return; }
  if(k==='no-manager'){ if(!G.mmarket?.length)refreshMgrMarket(); const p=G.mmarket[0]; if(p)hireMgr(p.id,2); return; }
  if(k==='roster-max'){ const up=Math.max(0,rosterN(G.user,G.day+1)-rosterN(G.user)); trimRoster(G.user,ROSTER_MAX-up); return; }
  if(k==='healthy-short'){ entryManage(G.user,false); return; }
  if(k==='result'){ G.res=null; return; }
  if(k==='live'){ G.live=null; return; }
  if(k==='fa-answer'){ for(let n=0;n<40;n++){ const x=faFinalWait(); if(x){ faFinalAnswer(x.p.id,'drop'); continue; } const ll=faLastLookWait(); if(ll){ faLastLookDrop(ll.p.id); continue; } break; } return; }
}
const ai=()=>G.teams.map(t=>t.id);
const squad=tid=>Object.values(G.players).filter(p=>p.team===tid&&!p.prospect&&!(p.joinY>G.year));
const war=(p,y,tid)=>{ try{ const h=seasonTotalT(p,y??G.year,'1군',tid??p.team); return h?+warOf(h,p)||0:0; }catch(e){ return 0; } }; const top26=tid=>{ const a=squad(tid).map(ovr).sort((x,y)=>y-x).slice(0,26); return a.length?+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(1):null; };
const snap={};
function dc_seasonStart(y){ /* opening day: roster, foreign slots, entry, unsigned */
  const o={};
  for(const tid of ai()){ const S=squad(tid), f=fgnSlots(tid);
    o[tid]={roster:rosterN(tid),rosterOk:rosterN(tid)<=ROSTER_MAX&&rosterN(tid)>=ROSTER_MIN,fgn:f.yb,fgnMax:f.ybMax,entry:S.filter(p=>p.e1).length,entryLim:entryLimit(),mgr:!!G.mgr[tid],cash:team(tid).cash??null,drafted:Object.values(G.players).filter(p=>p.draft&&p.draft.y===y-1&&p.draft.tid===tid).length,draftJoined:S.filter(p=>p.draft&&p.draft.y===y-1&&p.draft.tid===tid).length,salary:Math.round(sum(S.map(p=>p.sal||0))),str:top26(tid),age:+(S.length?S.reduce((a,p)=>a+p.age,0)/S.length:0).toFixed(1)}; }
  snap[y]={open:o};
}
function dc_seasonEnd(y){ const order=(G.last&&G.last.y===y?G.last.order:null)||standingsNow(); const S={};
  for(const t of G.teams){ const r=G.sea.rec[t.id]||{w:0,l:0}; S[t.id]={w:r.w,l:r.l,rank:order.findIndex(x=>x.tid===t.id)+1,trust:t.trust??null,cash:t.cash??null}; }
  snap[y].end=S; }
const injAudit={}; /* injured players kept on our first-team entry on game days */
function dc_daily(){ const y=G.year; if(!snap[y]&&G.cal&&G.day>=G.cal.open&&period()==='season')dc_seasonStart(y);
  if(period()==='season'&&ourGameOn(G.day)){ const A=injAudit[y]=injAudit[y]||{}; for(const tid of ai()){ const n=squad(tid).filter(p=>p.e1&&p.injOut>0).length; A[tid]=(A[tid]||0)+n; } }
}
/* FA departures: players who left a club through FA / foreign non-renewal, with last-season WAR */
const left={};
function dc_backlogNow(){ const unread=(G.mail||[]).filter(m=>!m.read).length, need=typeof ibNeedList==='function'?(()=>{ try{ return ibNeedList().length; }catch(e){ return -1; } })():-1, ev=(G.evs||[]).filter(e=>!e.done).length; return {unread,need,ev}; }
DEMO.on=false; newGame(H.team,{real:true}); initialYear=G.year; G.tut={done:true,step:99}; G.medSet=true;
autoAll(true); for(const k of AUTO_OPTIN)autoSet(k,true); G.injDeleg=true;
let lastWk=-1; const yearOf={}; let loops=0, stalls=0, lastY=G.year;
const before={}; /* key players per club at each season end: top 5 by WAR; checked next opening */
function dc_keySnap(y){ const K={}; for(const tid of ai())K[tid]=squad(tid).map(p=>[p,war(p,y,tid)]).sort((a,b)=>b[1]-a[1]).map(([p,w],i)=>({id:p.id,war:+w.toFixed(1),top:i<5&&w>=1.5})); before[y]=K; }
function dc_keyLost(y){ const K=before[y-1]; if(!K)return null; const W={}; for(const tid in K)for(const k of K[tid])W[k.id]={tid:+tid,war:k.war}; const out={}; for(const tid in K){ const gone=K[tid].filter(k=>{ const p=G.players[k.id]; return p&&p.team!==+tid&&!p.retired&&!(p.mil&&milServing(p)); }); const inc=squad(+tid).filter(p=>W[p.id]&&W[p.id].tid!==+tid); out[tid]={key:gone.filter(k=>k.top).map(k=>({...k,now:G.players[k.id].team})),warOut:+gone.reduce((a,k)=>a+Math.max(0,k.war),0).toFixed(1),warIn:+inc.reduce((a,p)=>a+Math.max(0,W[p.id].war),0).toFixed(1)}; } return out; }
const keyLostY={};
while(rows.length<H.seasons){
  if(++loops>H.seasons*3000)throw Error('loop limit');
  if(loops%50===0)H.log(loops+' '+dstr(G.day)+' '+period()+' rows '+rows.length+' snap '+Object.keys(snap).map(k=>k+(snap[k].end?'E':''))+' last '+(G.last&&G.last.y)+' unemp '+!!G.unemp+' user '+G.user+' over '+JSON.stringify(G.gameOver||null)+' '+JSON.stringify(forced)+' '+Math.round(H.now()/1000)+'s');
  if(G.gameOver){ gap('fired',JSON.stringify(G.gameOver)); break; }
  const d=G.day, y=G.year;
  { const tt=team(H.team).trust; if(tt!=null&&trLast!=null&&Math.abs(tt-trLast)>=1.5&&trace.length<300){ const N=(G.mail||[]).filter(m=>!trSeen.has(m)); const M=N.filter(m=>/신뢰 변화 내역|구단주/.test((m.body||'')+(m.from||''))).slice(0,4).map(m=>(m.from||'')+':'+String(m.body||m.subj||'').slice(0,700)).concat(N.slice(0,6).map(m=>(m.from||'')+':'+(m.subj||'').slice(0,60))); trace.push({date:dstr(G.day),from:+trLast.toFixed(1),to:+tt.toFixed(1),mail:M}); } trLast=tt; trSeen=new Set(G.mail||[]); if(G.unemp&&!unempAt)unempAt={date:dstr(G.day),k:G.unemp.k,msg:String(G.unemp.msg||'').slice(0,200)}; }
  /* Continue button (A.adv): a finished result is cleared, then blocker() */
  if(G.res&&!G.live)G.res=null;
  const b=blocker(); if(b){ dc_unblock(b); stalls++; if(stalls>30)throw Error('stuck '+dstr(G.day)+' '+b); continue; }
  if(G.matchAwait)G.matchAwait=null; /* an "await" is a watch prompt; Continue again sims it */
  advance('event');
  if(G.live){ gap('live','live game opened by Continue'); G.live=null; }
  if(G.day===d){ stalls++; if(stalls>30)throw Error('no progress '+dstr(G.day)+' '+blocker()); } else stalls=0;
  dc_daily();
  { const wk=Math.floor(G.day/14); if(wk!==lastWk){ lastWk=wk; backlog.push({date:dstr(G.day),y:G.year,...dc_backlogNow()}); } }
  if(G.last&&G.last.y===y&&!(snap[y]||{}).end&&snap[y]){ dc_seasonEnd(y); dc_keySnap(y); }
  if(G.year!==lastY){ const py=lastY; lastY=G.year; if(snap[py]&&snap[py].end){ rows.push(py); const O={}; for(const t of G.teams){ const r=t.ownerResult; if(r&&r.y===py)O[t.id]={met:r.met,ok:Object.keys(r.goals||{}).filter(k=>r.goals[k].ok),v:Object.fromEntries(Object.entries(r.goals||{}).map(([k,g])=>[k,[g.target,g.value]]))}; } snap[py].own=O; } }
  if(snap[G.year]&&snap[G.year].open&&!keyLostY[G.year]&&before[G.year-1])keyLostY[G.year]=dc_keyLost(G.year);
}
return {initialYear,user:G.user,snap,injAudit,keyLostY,gaps,forced,backlog,auto:G.auto,unemp:!!G.unemp,unempAt,trace,calls:H.calls()};
`;
if(opt['seed-worker']!==undefined){
  const seed=+opt['seed-worker']; let state=seed|0,calls=0; const math=Object.create(Math); math.random=()=>{calls++;state|=0;state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const engine=fs.readFileSync(path.resolve(root,opt.engine),'utf8'); const t0=Date.now(); const H={seed,seasons,team:teamId,calls:()=>calls,now:()=>Date.now()-t0,log:s=>fs.appendFileSync(opt.out+'.log',s+'\n')}; const errs=[];
  const con={...console,log:()=>{},warn:()=>{},error:(...a)=>{ if(errs.length<50)errs.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,400)); }};
  let res; try{ res=new Function('H','Math','console',engine+source)(H,math,con); }catch(e){ res={error:String(e.stack||e).slice(0,2000)}; }
  fs.writeFileSync(opt.out,JSON.stringify({seed,...res,errs})); process.exit(0);
}
const out=path.resolve(root,opt.out||'/tmp/deleg.json'), runs=[];
for(const seed of seeds){ const f=out.replace(/\.json$/,'')+'-seed'+seed+'.json'; cp.spawnSync(process.execPath,[__filename,'--seed-worker',String(seed),'--seasons',String(seasons),'--team',String(teamId),'--out',f,'--engine',opt.engine],{cwd:root,stdio:'inherit'}); runs.push(JSON.parse(fs.readFileSync(f,'utf8'))); }
fs.writeFileSync(out,JSON.stringify(runs,null,1)); console.log('wrote '+out);
