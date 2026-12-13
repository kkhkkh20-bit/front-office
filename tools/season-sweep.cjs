'use strict';
/* Season sweep (on demand, not part of check-logic): long delegated play looking for crashes and stalls.
   Usage (after `bash build.sh --engine-out dist/engine.js`):
     node tools/season-sweep.cjs                         3 seeds x 2 seasons, every delegation on, plus seed 11 with every delegation off
     node tools/season-sweep.cjs --runs 11:on,22:off --seasons 1 --out /tmp/sweep.json
   Each run is its own child process (parallel up to --jobs, default 2). A run plays from a new game through the opening day
   of season y0+seasons: regular season, postseason, winter (FA, draft, contracts, tryouts). The GM answers only what blocks
   the calendar (same defaults as tools/lib/headless-season.cjs and measure-longrun-1212). Observers never consume main RNG
   (checked every day). Findings are deduplicated by (kind, subject) with first date and count. Exit code 1 when a run crashes or stalls. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {parseArgs}=require('node:util');
const ROOT=path.resolve(__dirname,'..');
const {values:opt}=parseArgs({options:{runs:{type:'string',default:'11:on,22:on,33:on,11:off'},seasons:{type:'string',default:'2'},team:{type:'string',default:'6'},
  jobs:{type:'string',default:'2'},out:{type:'string',default:''},engine:{type:'string',default:'dist/engine.js'},worker:{type:'string'}}});
const ENGINE=path.resolve(ROOT,opt.engine);
const SOURCE=String.raw`
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const F=new Map(), errs=new Map(), acts={};
const D=()=>G?dstr(G.day):'-';
const hit=(kind,subj,detail)=>{ const k=kind+'|'+subj; const f=F.get(k); if(f){ f.n++; f.last=D(); return; } F.set(k,{kind,subj,first:D(),last:D(),n:1,detail:String(detail||'').slice(0,240)}); };
const oe=console.error; console.error=(...a)=>{ const m=a.map(x=>x&&x.stack?String(x.stack).split('\n').slice(0,3).join(' | '):String(x)).join(' ').slice(0,300); const k=m.slice(0,120); const e=errs.get(k); if(e)e.n++; else errs.set(k,{first:D(),n:1,msg:m}); };
const act=(k,fn)=>{ acts[k]=(acts[k]||0)+1; try{ return fn(); }catch(e){ hit('exception','gm:'+k,e&&e.message); } };
DEMO.on=false; newGame(TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99}; G.medSet=true;
if(!G.mgr[G.user]&&(G.mmarket||[]).length)hireMgr(G.mmarket[0].id,3);
const deleg=()=>{ if(G.unemp)return; if(MODE==='on'){ for(const [k] of AUTO_AREAS)autoSet(k,true); G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){} }
  else { autoAll(false); for(const [k] of AUTO_AREAS)autoSet(k,false); G.scoutAuto=false; G.deleg={}; } };
deleg(); let lastUser=G.user;
const y0=G.year, stopY=y0+SEASONS;
/* the GM's answers to what blocks the calendar */
function gm(){ if(G.gameOver)throw Error('career ended: '+JSON.stringify(G.gameOver).slice(0,120));
  if(G.user!==lastUser){ lastUser=G.user; deleg(); }
  G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  if(G.iv&&!G.iv.done){ let n=0; while(!G.iv.done&&n++<12)act('interview',()=>ivAnswer(0)); }
  for(const e of [...(G.evs||[])])if(!e.done)act('event',()=>evPick(e.id,typeof evAutoIdx==='function'?evAutoIdx(e):(e.def??0),true));
  for(const o of [...(G.offers||[])])act('trade-decline',()=>answerOffer(o.id,false));
  if(G.draft&&!G.draft.done)act('draft',()=>advanceDraft(false));
  for(const c of G.comp||[])if(c.stage!=='done')act('comp',()=>compAuto(c));
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))act('contracts',()=>confirmContracts());
  if(!G.unemp){ const n=rosterN(G.user),up=Math.max(0,rosterN(G.user,G.day+1)-n); if(n+up>ROSTER_MAX)act('trim',()=>trimRoster(G.user,ROSTER_MAX-up));
    const L=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id); for(let i=0;i<L.length-YS_MAX;i++)act('ys-release',()=>releasePlayer(L[i].id));
    if(!G.mgr[G.user]){ if(!(G.mmarket||[]).length)act('mgr-market',()=>refreshMgrMarket()); const p=(G.mmarket||[])[0]; if(p)act('hire-mgr',()=>hireMgr(p.id,2)); } }
  for(let n=0;n<(G.fa?.pool?.length||0)*2+2;n++){ const x=faFinalWait(); if(x){ const turn=x.q.turn||0; act('fa-keep',()=>faFinalAnswer(x.p.id,'keep')); const a=faFinalRecord(x.p.id); if(a&&(a.q.turn||0)===turn)act('fa-drop',()=>faFinalAnswer(x.p.id,'drop')); continue; } const ll=faLastLookWait(); if(ll){ act('fa-lastlook',()=>faLastLookDrop(ll.p.id)); continue; } break; }
  for(const j of (G.jobs||[]).filter(j=>!j.done&&!j.hid&&(j.who==null||j.who===legMeK())))act(G.unemp?'job-accept':'job-decline',()=>jobAnswer(jobRef(j),!!G.unemp,!G.unemp)); }
/* read-only observers */
const retrySeen=new Map(), draftChecked=new Set();
function observe(){ const c0=calls; try{
  for(const t of G.teams){ if(!Number.isFinite(t.cash))hit('cash-nan',tname(t.id),t.cash); else if(t.cash<-50000)hit('cash<-500억',tname(t.id),Math.round(t.cash));
    const n=rosterN(t.id); if(n>ROSTER_MAX)hit('roster>max',tname(t.id)+' '+G.year,n); if(n<ROSTER_MIN&&period()==='season')hit('roster<min',tname(t.id)+' '+G.year,n);
    if(period()==='season'&&G.day>=G.cal.open&&!G.ps){ const A=actOf(t.id); const b=A.filter(p=>!p.isP).length, p=A.filter(p=>p.isP).length; if(b<9||p<8)hit('active<9B/8P',tname(t.id)+' '+G.year,b+'B '+p+'P'); } }
  const seen=new Map(); for(const [k,p] of Object.entries(G.players)){ if(!p)continue; if(String(p.id)!==k)hit('id-key-mismatch',k,p.id);
    if(p.team!=null&&!Number.isFinite(p.sal))hit('salary-nan',p.id+' '+p.name,p.sal); else if(p.team!=null&&p.sal<0)hit('salary<0',p.id+' '+p.name,p.sal);
    if(p.team!=null&&!team(p.team)&&!p.fleft)hit('team-missing',p.id+' '+p.name,p.team); }
  for(const id of Object.keys(G.arch||{}))if(G.players[id])hit('dup-id(arch)',id,G.players[id].name);
  if(G.fa&&G.fa.open&&!G.fa.closed)for(const id of G.fa.pool||[]){ const p=G.players[id]; if(p&&p.team!=null)hit('fa-pool-on-club',id+' '+p.name,tname(p.team)); }
  for(const r of G.makeup||[]){ const k=r.rid??(r.h+':'+r.a+':'+r.sourceDay); const s=retrySeen.get(k)||{n:0,d:-1}; if(s.d!==G.day){ s.n++; s.d=G.day; } retrySeen.set(k,s); if(s.n>=3)hit('postponed>=3',tname(r.h)+'-'+tname(r.a)+' src '+dmd(r.sourceDay??r.d),s.n); }
  const dr=G.draft; if(dr&&dr.done&&!draftChecked.has(dr.y)){ draftChecked.add(dr.y); for(const pk of dr.picks||[]){ if(pk.pid==null)continue; const p=G.players[pk.pid]; if(!p||p.team!==pk.tid||p.prospect)hit('draft-pick-unsigned',dr.y+' '+tname(pk.tid)+' '+pk.pid,p?(p.team+' prospect '+p.prospect):'missing'); } }
  if(G.simFail&&(G.simFail.length||Object.keys(G.simFail).length))hit('simFail',G.year,JSON.stringify(G.simFail).slice(0,200));
 }catch(e){ hit('observer-error','',e&&e.stack); } if(calls!==c0)throw Error('observer consumed main RNG'); }
let stall=0, days=0, end='complete';
try{
  while(!(G.year>=stopY&&period()==='season'&&G.day>=G.cal.open)){
    if(++days>SEASONS*420+200){ end='day limit'; break; }
    gm(); const d0=G.day; try{ advance('day'); }catch(e){ hit('advance-throw',D(),e&&e.stack); end='crash'; break; }
    if(G.day===d0){ stall++; if(stall>=4){ let b=null; try{ b=blocker(); }catch(e){} hit('stuck',D(),b); end='stuck'; break; } continue; } stall=0;
    observe(); if(days%30===0)oe('progress '+SEED+':'+MODE+' '+D()+' user '+(G.unemp?'unemployed':tname(G.user))); }
}catch(e){ hit('run-throw',D(),e&&e.stack); end='crash'; }
console.error=oe;
return {seed:SEED,mode:MODE,end,date:D(),calls,acts,findings:[...F.values()],errors:[...errs.values()].sort((a,b)=>b.n-a.n).slice(0,40)};`;
if(opt.worker){ const [seed,mode]=opt.worker.split(':'); const src=fs.readFileSync(ENGINE,'utf8'); let res;
  try{ res=new Function('SEED','MODE','SEASONS','TEAM',src+SOURCE)(+seed,mode,+opt.seasons,+opt.team); }catch(e){ res={seed:+seed,mode,end:'crash',error:String(e&&e.stack).slice(0,600),findings:[],errors:[]}; }
  process.stdout.write('\n@@RESULT '+JSON.stringify(res)+'\n'); process.exit(0); }
if(!fs.existsSync(ENGINE)){ console.error('dist/engine.js가 없습니다. bash build.sh --engine-out dist/engine.js 먼저'); process.exit(2); }
const runs=opt.runs.split(',').map(s=>s.trim()).filter(Boolean), jobs=Math.max(1,+opt.jobs||1), results=[];
let next=0, active=0;
function start(){ while(active<jobs&&next<runs.length){ const r=runs[next++]; active++; const t0=Date.now();
  const ch=cp.spawn(process.execPath,['--max-old-space-size=6144',__filename,'--worker',r,'--seasons',opt.seasons,'--team',opt.team,'--engine',ENGINE],{stdio:['ignore','pipe','inherit']});
  let out=''; ch.stdout.on('data',d=>out+=d); ch.on('close',code=>{ active--; const m=out.match(/@@RESULT (.*)\n/); const res=m?JSON.parse(m[1]):{run:r,end:'worker died '+code,findings:[],errors:[]}; res.sec=Math.round((Date.now()-t0)/1000); results.push(res);
    console.log(`run ${r}: ${res.end} at ${res.date||'-'} · ${res.findings.length} findings · ${res.errors.length} error kinds · ${res.sec}s`); if(next<runs.length)start(); else if(!active)done(); }); } }
function done(){ console.log('\nseed|mode|kind|subject|first|last|n|detail');
  for(const r of results){ for(const f of r.findings)console.log([r.seed,r.mode,f.kind,f.subj,f.first,f.last,f.n,String(f.detail).replace(/\s+/g,' ').slice(0,160)].join('|'));
    for(const e of r.errors)console.log([r.seed,r.mode,'console.error','',e.first,'',e.n,e.msg.replace(/\s+/g,' ').slice(0,200)].join('|')); }
  if(opt.out){ fs.writeFileSync(path.resolve(opt.out),JSON.stringify(results,null,1)); console.log('wrote '+opt.out); }
  process.exitCode=results.some(r=>r.end!=='complete')?1:0; }
start();
