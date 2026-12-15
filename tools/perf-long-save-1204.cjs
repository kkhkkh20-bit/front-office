/* Long-save performance probe (cafe 12-03/04: "the longer a save runs the slower it gets", GM profile and saving worst; saves run to 2200).
   Runs the engine with no UI (dist/engine.js), user team on autopilot, and per season prints: sim ms per period, slowest day,
   save JSON size and JSON.stringify / deflate ms. Writes G snapshots so screens can be profiled in a browser.

   Usage (after bash build.sh --engine-out dist/engine.js):
     node tools/perf-long-save-1204.cjs                      run SEASONS (default 10) seasons from a new game
     SEASONS=60 SNAP=10,30,60 OUT=<dir> node tools/perf-long-save-1204.cjs    snapshots OUT/long-<n>.json after season n
     RESUME=<snapshot.json> SEASONS=20 ...                   continue a snapshot (season numbering continues from its meta)
     MEASURE=<snapshot.json> node tools/perf-long-save-1204.cjs   only measure: field sizes, stringify/deflate, 7 days of advance
     SNAP_POST=1: also write OUT/long-<n>-post.json on the first postseason day of each season
     NO_DAYS=1 with MEASURE: sizes and load only
     TO_NEW_YEAR=1 with MEASURE: advance through winter, print timings by phase, main RNG calls and peak process RSS,
       and fail on engine errors or a stuck calendar. Compare DUMP_AFTER files and the next R of both builds.
     SYNTH=<n> with MEASURE: first pad the save's history to ~n seasons by copying archived seasons (profiling only, not a real save)
   DAYSN=<n> with MEASURE: advance n days and print per-period median/p95 (DUMP_AFTER=<file> writes the end state). EVERY=1: size report every season. CPU=1: CPU time instead of wall time.
   EXPAND=<n>: expansion pace 'manual'; the autopilot schedules one new club per year (first candidate city, earliest join season) until n clubs (cafe 12-10: 16-club saves).
   env SEED(7) TEAM(6) TOP(20 fields listed). Set NODE_OPTIONS=--max-old-space-size=6144 for very long runs. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'); const {performance}=require('perf_hooks');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist','engine.js'); if(!fs.existsSync(ENGINE)){ console.error('missing dist/engine.js'); process.exit(2); }
const SEED=+process.env.SEED||7, TEAM=+process.env.TEAM||6, SEASONS=+process.env.SEASONS||10, TOP=+process.env.TOP||20;
const SNAP=new Set(String(process.env.SNAP||'').split(',').filter(Boolean).map(Number)), OUT=process.env.OUT||path.join(__dirname,'..','artifacts','perf-long');
let mainDraws=0;
{ let a=SEED; Math.random=()=>{ mainDraws++; a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
// A caught engine error can leave every checkpoint on disk. Keep the first
// stack frames at the time of failure and signal failure even for NO_DAYS.
const errs=[];
console.error=(...args)=>{
  let when='';
  try{ when=host.where?.()||''; }catch{}
  const msg=(when+args.map(String).join(' ')).slice(0,240);
  errs.push(msg);
  if(errs.length<=5){
    const stack=args.find(a=>typeof a?.stack==='string')?.stack||new Error().stack;
    const frames=stack.split('\n').filter(line=>/^\s*at /.test(line)).slice(0,7);
    process.stderr.write([msg,...frames].join('\n')+'\n');
  }
};
const cpuNow=()=>{ const u=process.cpuUsage(); return (u.user+u.system)/1000; }; /* CPU=1: time with this process's CPU time (busy PC: wall time swings with other jobs) */
const host={draws:()=>mainDraws,now:process.env.CPU?cpuNow:()=>performance.now(),log:(...a)=>process.stdout.write(a.join(' ')+'\n'),fs,path,zlib,errs,OUT,SNAP,SEASONS,TEAM,TOP,
  resume:process.env.RESUME?fs.readFileSync(process.env.RESUME,'utf8'):null, measure:process.env.MEASURE?fs.readFileSync(process.env.MEASURE,'utf8'):null, synth:+process.env.SYNTH||0, synthOut:process.env.SYNTH_OUT||'', expand:+process.env.EXPAND||0, snapPost:!!process.env.SNAP_POST, toNewYear:!!process.env.TO_NEW_YEAR, noDays:!!process.env.NO_DAYS};
new Function('H','require',fs.readFileSync(ENGINE,'utf8')+String.raw`
const now=H.now, log=H.log;
H.where=()=>G&&Number.isInteger(G.day)?dstr(G.day)+' · day '+G.day+' · draws '+H.draws()+' · ':'';
const fmtMB=n=>(n/1e6).toFixed(2)+'MB';
const sizes=()=>{ const o=[]; for(const k in G){ let n=0; try{ n=JSON.stringify(G[k])?.length||0; }catch(e){} o.push([k,n]); } return o.sort((a,b)=>b[1]-a[1]); };
const playerSizes=()=>{ const agg={}; for(const p of Object.values(G.players||{}))for(const k in p){ let n=0; try{ n=JSON.stringify(p[k])?.length||0; }catch(e){} agg[k]=(agg[k]||0)+n; } return Object.entries(agg).sort((a,b)=>b[1]-a[1]); };
const saveCost=()=>{ const keep=G.amBootMs; const a=now(); const j=JSON.stringify(G); const b=now(); const z=H.zlib.deflateRawSync(Buffer.from(j),{level:6}); const c=now(); const p=JSON.parse(j); const d=now(); void p; G.amBootMs=keep; return {bytes:j.length,zbytes:z.length,str:b-a,zip:c-b,parse:d-c}; };
const setup=()=>{ G.tut={done:true,step:99}; G.medSet=true; G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){} };
const replyFA=()=>{ for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){ let x=null; try{ x=faFinalWait(); }catch(e){} if(x){ const turn=x.q.turn||0; faFinalAnswer(x.p.id,'keep'); const after=faFinalRecord(x.p.id); if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop'); continue; } let ll=null; try{ ll=faLastLookWait(); }catch(e){} if(ll){ faLastLookDrop(ll.p.id); continue; } break; } };
let gmMs=0;
const step=()=>{ const a=now(); G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); }
  if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  if(G.unemp){ const j=(G.jobs||[]).find(j=>!j.done); if(j)try{ jobAnswer(j.id||j.tid,true); }catch(x){} } else for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.id||j.tid,false,true); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(x){}
  try{ if(!G.unemp){ const n=rosterN(G.user), up=Math.max(0,rosterN(G.user,G.day+1)-n); if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up); } }catch(x){}
  try{ if(!G.unemp&&!G.mgr[G.user]){ if(!G.mmarket||!G.mmarket.length)refreshMgrMarket(); hireMgr(G.mmarket[0].id,2); } }catch(x){}
  try{ replyFA(); }catch(x){}
  if(H.expand&&G.teams.length<H.expand)try{ if(expPace()!=='manual')expPaceSet('manual',true); const c=expManCands()[0], y=expManYears()[0]; if(c&&!expManWhy(c.city,y)){ const m=expManGo(c.city,y); H.log('  expand: '+dstr(G.day)+' '+m); } }catch(x){ console.error('expand',x); }
  try{ if(!G.unemp){ const L=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)); for(let i=0;i<L.length-YS_MAX;i++)releasePlayer(L[i].id); } }catch(x){} /* over the development-player cap: release the weakest (a stop the autopilot could not clear) */
  gmMs+=now()-a;
  const d0=G.day, b=now();
  try{ advance('day'); }
  catch(e){
    // Only the fixture generator can recover and keep going. A timing run
    // that did less work must never count as an improvement.
    if(H.measure)throw e;
    console.error('advance',e);
    G.day++;
  }
  if(H.measure&&H.errs.length)throw new Error(H.errs.slice(0,5).join(' | '));
  return {ms:now()-b,moved:G.day!==d0};
};
let loadMs=0; const loadSnap=s=>{ const a=now(); G=JSON.parse(s); migrateDraft(); loadMs=now()-a; setup(); };
/* Profiling only: pad the history to about N seasons by copying the archive with shifted ids/years. Not a playable save. */
/* Books that grew every season in a real 3-season run and have no cap in the engine (rels, chron, news, mail, overseas archive etc. are capped). */
const SYN_GROW=['clubHist','moves','plog','psSer','awards','allStars','dlog','history','cupAlb','rivalries','legend','gmRec','myC'];
const synth=N=>{ const span=Math.max(1,G.year-(G.startY||G.year-1)), mul=Math.max(1,Math.round(N/span)), y0=(G.startY||G.year)-3, cp=x=>JSON.parse(JSON.stringify(x));
  const A=Object.values(G.arch||{}); let nid=1e7; for(let m=1;m<mul;m++)for(const a of A){ const c=cp(a); c.id=nid++; const sh=-span*m; for(const r of c.rows||[])r.y+=sh; c.y+=sh; c.fy=(c.fy||c.y)+sh; if(c.retY!=null)c.retY+=sh; G.arch[c.id]=c; }
  const yk=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length>0&&Object.keys(o).every(k=>/^\d{4}$/.test(k));
  const ya=L=>Array.isArray(L)&&L.length>=3&&L.filter(x=>x&&typeof x==='object'&&Number.isInteger(x.y)&&x.y>=y0&&x.y<=G.year).length>=L.length*.8;
  const grow=(o,depth)=>{ if(!o||typeof o!=='object')return; if(yk(o)){ const ks=Object.keys(o); for(let m=1;m<mul;m++)for(const y of ks){ const ny=+y-span*m; if(!(ny in o))o[ny]=cp(o[y]); } return; }
    for(const k of Object.keys(o)){ const v=o[k]; if(ya(v)){ const L=v.slice(), add=[]; for(let m=mul-1;m>=1;m--)for(const x of L){ const c=cp(x); c.y-=span*m; if(typeof c.id==='string')c.id+='s'+m; else if(typeof c.id==='number'&&!('pid' in c))c.id+=1e7*m; if(typeof c.d==='number')c.d-=365*span*m; add.push(c); } o[k]=add.concat(L); }
      else if(depth<2&&v&&typeof v==='object'&&!Array.isArray(v))grow(v,depth+1); } };
  for(const k of SYN_GROW){ const v=G[k]; if(!v)continue; if(ya(v)){ const w={[k]:v}; grow(w,9); G[k]=w[k]; } else grow(v,1); }
  return mul; };
const report=label=>{ const c=saveCost(); log('== '+label+' · '+dstr(G.day)+' · save '+fmtMB(c.bytes)+' (deflated '+fmtMB(c.zbytes)+') · stringify '+c.str.toFixed(0)+'ms · deflate '+c.zip.toFixed(0)+'ms · parse '+c.parse.toFixed(0)+'ms · players '+Object.keys(G.players).length+' · arch '+Object.keys(G.arch||{}).length);
  log('  G fields: '+sizes().slice(0,H.TOP).map(([k,n])=>k+' '+(n/1e3).toFixed(0)+'K').join(' · '));
  log('  player fields: '+playerSizes().slice(0,12).map(([k,n])=>k+' '+(n/1e3).toFixed(0)+'K').join(' · ')); return c; };
const CNT={}; for(const fn of String(process.env.COUNT||'').split(',').filter(Boolean)){ const f0=eval(fn); if(typeof f0!=='function')continue; const c=CNT[fn]={n:0,ms:0}; eval(fn+'=function(...a){ c.n++; const t=now(); try{ return f0.apply(this,a); } finally{ c.ms+=now()-t; } }'); } /* COUNT=fnA,fnB: calls and inclusive ms (nested calls of the same function counted twice) */
const cntLog=()=>{ if(Object.keys(CNT).length)log('  calls: '+Object.entries(CNT).map(([k,c])=>k+' '+c.n+'x '+c.ms.toFixed(0)+'ms ('+(c.ms/Math.max(1,c.n)).toFixed(3)+'ms/call)').join(' · ')); };
const perfDaily=per=>Object.entries(per).map(([phase,times])=>{
  const sorted=times.slice().sort((a,b)=>a-b);
  const ms=f=>sorted[Math.floor(sorted.length*f)].toFixed(0);
  return phase+' '+ms(.5)+'/'+ms(.95)+'/'+sorted.length;
}).join(' · ');
if(H.measure){ loadSnap(H.measure); if(H.synth){ log('synth x'+synth(H.synth)); if(H.synthOut){ H.fs.writeFileSync(H.synthOut,JSON.stringify(G)); log('  wrote '+H.synthOut); } } report('measure'); log('  load (parse + migrateDraft): '+loadMs.toFixed(0)+'ms');
  if(H.toNewYear){
    const y=G.year, per={}, daily={}, L=[];
    while(G.year===y&&L.length<400){
      const d=G.day, p=period(), r=step();
      per[p]=(per[p]||0)+r.ms;
      (daily[p]||(daily[p]=[])).push(r.ms);
      L.push([r.ms,dstr(d),p]);
    }
    if(G.year!==y+1)throw new Error('incomplete year at '+dstr(G.day));
    const total=Object.values(per).reduce((s,t)=>s+t,0);
    log('  total '+(total/1000).toFixed(2)+'s · per-day ms (median/p95/n): '+perfDaily(daily));
    // Include load and migration, exclude the optional end-state dump and hashing.
    log('  '+L.length+' steps · '+H.draws()+' main draws · peak RSS '+Math.round(process.resourceUsage().maxRSS/1024)+' MiB');
    cntLog();
    if(process.env.DUMP_AFTER)H.fs.writeFileSync(process.env.DUMP_AFTER,JSON.stringify(G)); L.sort((a,b)=>b[0]-a[0]); log('  to new year: '+Object.entries(per).map(([k,v])=>k+' '+(v/1e3).toFixed(1)+'s').join(' · ')+' · slowest '+L.slice(0,5).map(x=>x[1]+' '+x[2]+' '+x[0].toFixed(0)+'ms').join(', '));
    { const k=G.amBootMs; G.amBootMs=0; const j=JSON.stringify(G); G.amBootMs=k; log('  end state: '+j.length+' chars · sha '+require('crypto').createHash('sha1').update(j).digest('hex').slice(0,12)+' · without clubHist sha '+require('crypto').createHash('sha1').update(JSON.stringify(G,(k,v)=>k==='clubHist'||k==='amBootMs'?undefined:v)).digest('hex').slice(0,12)+' · next R '+R()); } return; }
  if(process.env.DUMP)H.fs.writeFileSync(process.env.DUMP,JSON.stringify(G)); if(H.noDays)return; const ND=+process.env.DAYSN||7; if(process.env.DAYSN){ const per={}, SL=[]; for(let i=0;i<ND;i++){ const p=period(), d=G.day; const r=step(); (per[p]=per[p]||[]).push(r.ms); SL.push([r.ms,dstr(d)]); } SL.sort((a,b)=>b[0]-a[0]); log('  total '+(SL.reduce((x,y)=>x+y[0],0)/1e3).toFixed(1)+'s · slowest days: '+SL.slice(0,6).map(x=>x[1]+' '+x[0].toFixed(0)+'ms').join(', '));
    cntLog(); log('  '+ND+' days to '+dstr(G.day)+' per-day ms (median/p95/n): '+perfDaily(per)+' (auto-GM '+gmMs.toFixed(0)+'ms)'); if(process.env.DUMP_AFTER)H.fs.writeFileSync(process.env.DUMP_AFTER,JSON.stringify(G)); return; }
  const D=[]; for(let i=0;i<7;i++){ const r=step(); D.push(r.ms); } log('  7 days advance: '+D.map(x=>x.toFixed(0)).join(' ')+' ms (auto-GM '+gmMs.toFixed(0)+'ms)'); return; }
DEMO.on=false; let season=0;
if(H.resume){ loadSnap(H.resume); season=G.perfSeason||0; }
else { newGame(H.TEAM); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3);
  for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} } setup(); }
H.fs.mkdirSync(H.OUT,{recursive:true}); const end=season+H.SEASONS;
while(season<end){ const y=G.year, per={}, perL={}; let slow={ms:0}, same=0, g=0;
  while(G.year===y&&g++<1200){ const d=G.day, p=period(); if(H.snapPost&&p==='post'&&G.perfPost!==y){ G.perfPost=y; const f=H.path.join(H.OUT,'long-'+(season+1)+'-post.json'); H.fs.writeFileSync(f,JSON.stringify(G)); log('  wrote '+f); } const r=step(); per[p]=(per[p]||0)+r.ms; (perL[p]=perL[p]||[]).push(r.ms); if(r.ms>slow.ms)slow={ms:r.ms,d:dstr(d),p}; if(!r.moved){ if(++same>=40)throw new Error('stuck at '+dstr(G.day)+' '+(typeof blocker==='function'?String(blocker()).slice(0,80):'')); } else same=0; }
  season++; G.perfSeason=season;
  log('season '+season+' ('+y+'): '+Object.entries(per).map(([k,v])=>k+' '+(v/1e3).toFixed(1)+'s').join(' · ')+' · slowest '+slow.d+' '+slow.p+' '+slow.ms.toFixed(0)+'ms · auto-GM '+(gmMs/1e3).toFixed(1)+'s'+(G.unemp?' · UNEMPLOYED':'')); gmMs=0;
  log('  per-day ms (median/p95/n): '+perfDaily(perL));
  if(H.SNAP.has(season)||season===end||process.env.EVERY){ report('after season '+season); if(H.SNAP.has(season)){ const f=H.path.join(H.OUT,'long-'+season+'.json'); H.fs.writeFileSync(f,JSON.stringify(G)); log('  wrote '+f); } }
}
if(H.errs.length)log('errors '+H.errs.length+': '+H.errs.slice(0,5).join(' | '));
`)(host,require);
if(errs.length)process.exitCode=1;
