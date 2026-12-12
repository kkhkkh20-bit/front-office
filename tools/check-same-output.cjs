/* Same-output guard for refactors (owner 11-28: no CI, so pure refactors must prove the game did not change).
   Runs seeded games on dist/engine.js: new game -> founding draft -> manager -> foreign signings -> auto-managed days,
   then hashes the whole save (JSON.stringify(G), wall-clock fields normalized) and counts main RNG calls.
   A pure refactor (moving code, renaming locals, splitting files) must keep every hash, call count and next RNG value identical.

   Usage (after `bash build.sh --engine-out dist/engine.js`):
     node tools/check-same-output.cjs                 compare with tools/data/same-output-baseline.json (quick: 40 days after opening)
     FULL=1 node tools/check-same-output.cjs          also through the first season end and winter (slow)
     node tools/check-same-output.cjs --write         (re)write the baseline from the current engine (only on a known-good tree)
     BASE_ENGINE=<old engine.js> node tools/check-same-output.cjs   compare two engines directly, no baseline file
     NEW_GAME_ONLY=1 BASE_ENGINE=<old engine.js>  compare fresh worlds and next main draw only
     LEGEND_CHECK=1 BASE_ENGINE=<main engine.js>   require identical pre-play state and matching RNG through play
     STRIP=<strip.cjs> BASE_ENGINE=<main engine.js>  same, after removing only the save fields a change adds (both engines)
   Output ends with "PASS same output" or "FAIL ..." plus the first stage that differs. Exit code 1 on FAIL. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js'),BASEFILE=path.join(__dirname,'data/same-output-baseline.json');
const SEEDS=[11,22,33],FULL=!!process.env.FULL,WRITE=process.argv.includes('--write'),NEW_GAME_ONLY=process.env.NEW_GAME_ONLY==='1';
const LEGEND_CHECK=process.env.LEGEND_CHECK==='1';
/* STRIP=<file.cjs exporting (save)=>void>: applied to a parsed copy of every hashed save of BOTH engines, to prove a change that only adds
   saved fields leaves everything else identical (e.g. tools/same-output-strip-pitch-1212.cjs). Never with --write. */
const STRIP_FN=process.env.STRIP?require(path.resolve(process.env.STRIP)):null;
if(STRIP_FN&&WRITE)throw new Error('STRIP is for direct comparisons, not for writing the baseline');
if(LEGEND_CHECK&&(!process.env.BASE_ENGINE||WRITE||NEW_GAME_ONLY))throw new Error('LEGEND_CHECK requires a direct main comparison');
if(NEW_GAME_ONLY&&(!process.env.BASE_ENGINE||WRITE))throw new Error('NEW_GAME_ONLY requires BASE_ENGINE and compares fresh worlds directly');
if(!fs.existsSync(ENGINE)){console.error('dist/engine.js가 없습니다. bash build.sh --engine-out dist/engine.js 를 먼저 실행하세요.');process.exit(2);}
const sha=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
/* Stages: each is [name, condition]. A run records hash/calls at every stage so a diff points at where behavior changed. */
const RUNNER=String.raw`
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const snap=()=>{ const keep=G.amBootMs; G.amBootMs=0; let s=JSON.stringify(G); G.amBootMs=keep; if(STRIP){ const o=JSON.parse(s); STRIP(o); s=JSON.stringify(o); } return s; };
const out=[]; const mark=name=>{ const s=snap(); out.push({stage:name,day:G.day,year:G.year,calls,hash:HASH(s),bytes:s.length}); };
DEMO.on=false; newGame(6); mark('newGame');
if(NEW_GAME_ONLY)return {stages:out,next:R()};
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99}; mark('foundingDraft');
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
mark('setup');
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){}
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} } /* the GM's own decision when the manager slot is empty (a blocker otherwise) */
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const runTo=(name,cond,max)=>{ let n=0; while(!cond()&&n++<max){ if(!step()){ const b=typeof blocker==='function'?blocker():null; throw new Error('stuck at '+dmd(G.day)+(b?' · '+String(b).slice(0,80):'')); } } if(!cond())throw new Error(name+': not reached by '+dmd(G.day)); mark(name); };
const y0=G.year;
runTo('opening',()=>period()==='season'&&G.day>=G.cal.open,400);
runTo('open+40',()=>G.day>=G.cal.open+40,200);
if(FULL){ runTo('seasonEnd',()=>G.ps&&G.ps.done,400); runTo('newYear',()=>G.year>y0,200); runTo('nextOpening',()=>period()==='season'&&G.year>y0&&G.day>=G.cal.open,400); }
return {stages:out,next:R()};`;
function runEngine(file,seed){ const src=fs.readFileSync(file,'utf8'); return new Function('SEED','HASH','FULL','NEW_GAME_ONLY','STRIP',src+RUNNER)(seed,sha,FULL,NEW_GAME_ONLY,STRIP_FN); }
function runAll(file){ const res={}; for(const s of SEEDS){ const t=Date.now(); try{ res[s]=runEngine(file,s); }catch(e){ res[s]={error:String(e&&e.message||e).slice(0,200)}; } console.log(`seed ${s}: ${res[s].error?'ERROR '+res[s].error:res[s].stages.map(x=>x.stage+' '+x.hash).join(' · ')} (${((Date.now()-t)/1000).toFixed(0)}s)`); } return res; }
function diff(a,b){ const bad=[]; for(const s of SEEDS){ const A=a[s],B=b[s]; if(!A||!B){ bad.push(`seed ${s}: missing in ${A?'baseline':'current'}`); continue; } if(A.error||B.error){ if(LEGEND_CHECK||NEW_GAME_ONLY||A.error!==B.error)bad.push(`seed ${s}: error differs (${A.error||'-'} vs ${B.error||'-'})`); continue; }
    if(LEGEND_CHECK&&A.stages.length!==B.stages.length){bad.push(`seed ${s}: stage count differs`);continue;}
    const n=Math.min(A.stages.length,B.stages.length); for(let i=0;i<n;i++){ const x=A.stages[i],y=B.stages[i]; const prePlay=['newGame','foundingDraft','setup'].includes(x.stage);
      // The feature changes coverage and fan opinion once days advance.
      if(x.stage!==y.stage||((!LEGEND_CHECK||prePlay)&&x.hash!==y.hash)||x.calls!==y.calls||x.day!==y.day||x.year!==y.year){ bad.push(`seed ${s}: first difference at stage "${x.stage}" (day ${x.day}/${y.day}, calls ${x.calls}/${y.calls}, hash ${x.hash}/${y.hash})`); break; } }
    if(!bad.some(m=>m.startsWith(`seed ${s}:`))&&A.stages.length===B.stages.length&&A.next!==B.next)bad.push(`seed ${s}: next RNG value differs`); }
  return bad; }
console.log(`same-output: ${path.relative(ROOT,ENGINE)} · seeds ${SEEDS.join(',')} · ${NEW_GAME_ONLY?'new game only':FULL?'full (first season + winter)':'quick (40 days after opening)'}`);
const cur=runAll(ENGINE);
if(WRITE&&SEEDS.some(s=>cur[s].error)){ console.error('FAIL: runs had errors, baseline not written'); process.exit(1); }
if(WRITE){ const B=fs.existsSync(BASEFILE)?JSON.parse(fs.readFileSync(BASEFILE,'utf8')):{}; B[FULL?'full':'quick']=cur; fs.mkdirSync(path.dirname(BASEFILE),{recursive:true}); fs.writeFileSync(BASEFILE,JSON.stringify(B,null,1)+'\n'); console.log('WROTE baseline '+path.relative(ROOT,BASEFILE)+' ['+(FULL?'full':'quick')+']'); process.exit(0); }
let ref; if(process.env.BASE_ENGINE){ console.log('reference: '+process.env.BASE_ENGINE); ref=runAll(process.env.BASE_ENGINE); }
else { if(!fs.existsSync(BASEFILE)){ console.error('baseline 없음: --write 로 먼저 만드세요.'); process.exit(2); } ref=(JSON.parse(fs.readFileSync(BASEFILE,'utf8'))||{})[FULL?'full':'quick']; if(!ref){ console.error('baseline에 '+(FULL?'full':'quick')+' 기록이 없습니다: '+(FULL?'FULL=1 ':'')+'node tools/check-same-output.cjs --write'); process.exit(2); } }
const bad=diff(ref,cur);
if(bad.length){ console.log('FAIL same output changed:\n  '+bad.join('\n  ')); process.exit(1); }
if(LEGEND_CHECK)console.log('PASS same pre-play output and main RNG ('+SEEDS.length+' seeds, '+cur[SEEDS[0]].stages.length+' stages each)');
else console.log('PASS same output ('+SEEDS.length+' seeds, '+cur[SEEDS[0]].stages.length+' stages each)');
