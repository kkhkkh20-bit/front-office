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
const HEADLESS=require('./lib/headless-season.cjs');
const RUNNER=String.raw`
${HEADLESS.rng}
const snap=()=>{ const keep=G.amBootMs; G.amBootMs=0; let s=JSON.stringify(G); G.amBootMs=keep; if(STRIP){ const o=JSON.parse(s); STRIP(o); s=JSON.stringify(o); } return s; };
const out=[]; const mark=name=>{ const s=snap(); out.push({stage:name,day:G.day,year:G.year,calls,hash:HASH(s),bytes:s.length}); };
const finish=()=>({stages:out,next:R()});
${HEADLESS.play}
const runTo=(name,cond,max)=>{ let n=0; while(!cond()&&n++<max){ if(!step()){ const b=typeof blocker==='function'?blocker():null; throw new Error('stuck at '+dmd(G.day)+(b?' · '+String(b).slice(0,80):'')); } } if(!cond())throw new Error(name+': not reached by '+dmd(G.day)); mark(name); };
const y0=G.year;
runTo('opening',()=>period()==='season'&&G.day>=G.cal.open,400);
runTo('open+40',()=>G.day>=G.cal.open+40,200);
if(FULL){ runTo('seasonEnd',()=>G.ps&&G.ps.done,400); runTo('newYear',()=>G.year>y0,200); runTo('nextOpening',()=>period()==='season'&&G.year>y0&&G.day>=G.cal.open,400); }
return {stages:out,next:R()};`;
function runEngine(file,seed){ const src=fs.readFileSync(file,'utf8'); return new Function('SEED','HASH','FULL','NEW_GAME_ONLY','STRIP',src+RUNNER)(seed,sha,FULL,NEW_GAME_ONLY,STRIP_FN); }
function runAll(file){ const res={}; for(const s of SEEDS){ const t=Date.now(); try{ res[s]=runEngine(file,s); }catch(e){ res[s]={error:String(e&&e.message||e).slice(0,200)}; } console.log(`seed ${s}: ${res[s].error?'ERROR '+res[s].error:res[s].stages.map(x=>x.stage+' '+x.hash).join(' · ')} (${((Date.now()-t)/1000).toFixed(0)}s)`); } return res; }
function diff(a,b){ const bad=[]; for(const s of SEEDS){ const A=a[s],B=b[s]; if(!A||!B){ bad.push(`seed ${s}: missing in ${A?'baseline':'current'}`); continue; }
    // Matching exceptions and matching prefixes provide no evidence about
    // a failed seed or an omitted checkpoint, in any comparison mode.
    if(A.error||B.error){ bad.push(`seed ${s}: run failed (current: ${A.error||'-'}, reference: ${B.error||'-'})`); continue; }
    if(!Array.isArray(A.stages)||!Array.isArray(B.stages)||!A.stages.length||A.stages.length!==B.stages.length){
      bad.push(`seed ${s}: stage count differs or missing (${A.stages?.length??'-'} vs ${B.stages?.length??'-'})`); continue;
    }
    for(let i=0;i<A.stages.length;i++){ const x=A.stages[i],y=B.stages[i]; const prePlay=['newGame','foundingDraft','setup'].includes(x.stage);
      // The feature changes coverage and fan opinion once days advance.
      if(x.stage!==y.stage||((!LEGEND_CHECK||prePlay)&&x.hash!==y.hash)||x.calls!==y.calls||x.day!==y.day||x.year!==y.year){ bad.push(`seed ${s}: first difference at stage "${x.stage}" (day ${x.day}/${y.day}, calls ${x.calls}/${y.calls}, hash ${x.hash}/${y.hash})`); break; } }
    if(!bad.some(m=>m.startsWith(`seed ${s}:`))&&A.next!==B.next)bad.push(`seed ${s}: next RNG value differs`); }
  return bad; }
console.log(`same-output: ${path.relative(ROOT,ENGINE)} · seeds ${SEEDS.join(',')} · ${NEW_GAME_ONLY?'new game only':FULL?'full (first season + winter)':'quick (40 days after opening)'}`);
const cur=runAll(ENGINE);
if(WRITE&&SEEDS.some(s=>cur[s].error)){ console.error('FAIL: runs had errors, baseline not written'); process.exit(1); }
if(WRITE){ const B=fs.existsSync(BASEFILE)?JSON.parse(fs.readFileSync(BASEFILE,'utf8')):{}; B[FULL?'full':'quick']=cur; fs.mkdirSync(path.dirname(BASEFILE),{recursive:true}); fs.writeFileSync(BASEFILE,JSON.stringify(B,null,1)+'\n'); console.log('WROTE baseline '+path.relative(ROOT,BASEFILE)+' ['+(FULL?'full':'quick')+']'); process.exit(0); }
let ref; if(process.env.BASE_ENGINE){ console.log('reference: '+process.env.BASE_ENGINE); ref=runAll(process.env.BASE_ENGINE); }
else { if(!fs.existsSync(BASEFILE)){ console.error('baseline 없음: --write 로 먼저 만드세요.'); process.exit(2); } ref=(JSON.parse(fs.readFileSync(BASEFILE,'utf8'))||{})[FULL?'full':'quick']; if(!ref){ console.error('baseline에 '+(FULL?'full':'quick')+' 기록이 없습니다: '+(FULL?'FULL=1 ':'')+'node tools/check-same-output.cjs --write'); process.exit(2); } }
if(process.env.RNG_TABLE==='1'){
  const calls=(result,seed,stage)=>result[seed]?.stages?.find(row=>row.stage===stage)?.calls??null;
  console.table(SEEDS.flatMap(seed=>['opening','open+40'].map(stage=>({
    seed,stage,reference:calls(ref,seed,stage),current:calls(cur,seed,stage)
  }))));
}
const bad=diff(ref,cur);
if(bad.length){ console.log('FAIL same output changed:\n  '+bad.join('\n  ')); process.exit(1); }
if(LEGEND_CHECK)console.log('PASS same pre-play output and main RNG ('+SEEDS.length+' seeds, '+cur[SEEDS[0]].stages.length+' stages each)');
else console.log('PASS same output ('+SEEDS.length+' seeds, '+cur[SEEDS[0]].stages.length+' stages each)');
