/* HS system sweep (audit 12-13). Headless on dist/engine.js: seeds x paths, 2-3 seasons each, logs invariant violations.
   Paths: a = new game, resign at once, HS director for 2 seasons
          b = pro GM one season, resign in October, HS director until the end of the third year
          c = HS director from the start, back to a pro job in July of the second year
          d = pro GM 3 seasons with the HS league in the background
   Usage: node tools/hs-sweep.cjs                       all paths, seeds 1,2 (one child process per run, sequential)
          PATHS=a,c SEEDS=3 node tools/hs-sweep.cjs
          SNAP=<dir> ...                                gzip save snapshots for tools/hs-sweep-ui.cjs (UI throw check)
   Output: one line per finding (code, path, seed, first date, count, detail) and OUT=<file.json> (default scratch-free: tools/data is not used). */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{spawnSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const HEADLESS=require('./lib/headless-season.cjs');
const RUNNER=String.raw`
${HEADLESS.rng}
const mark=()=>{}, finish=()=>({}), NEW_GAME_ONLY=false;
const swF={}; let swToday='';
const swDd=()=>{ try{ return dmd(G.day)+' '+G.year; }catch(e){ return String(G&&G.day); } };
const swRec=(code,sev,detail)=>{ const k=code+'|'+String(detail).slice(0,90); const f=swF[k]||(swF[k]={code,sev,detail:String(detail).slice(0,300),first:swDd(),n:0}); f.n++; };
const swCe=console.error; console.error=(...a)=>{ const e=a[0]; const s=e&&e.stack?String(e.stack).split('\n').slice(0,3).join(' | '):a.map(String).join(' '); swRec('CERR','crash?','console.error: '+s); };
${HEADLESS.play}
const swL=()=>amPipe().L;
const swNames=()=>{ const s=new Set(Object.keys(schList())); for(const a of AREA){ for(const n of a.hs)s.add(n); for(const n of a.un)s.add(n); } for(const x of G.amNew||[])s.add(x.n); return s; };
const swSnapIf=tag=>{ if(SNAP)SNAP(tag,JSON.stringify(G)); };
function swInv(){ const Y=G.year, o=dobj(G.day), J=G.hsDir;
  /* permissions */
  if(G.unemp){ if(!/G\.unemp/.test(String(releasePlayer)))swRec('PERM_PRO','wrong rule','releasePlayer has no G.unemp guard: an unemployed/HS-director user can still release players of the old club (team G.user='+G.user+')');
    { const p=Object.values(G.players).find(q=>q.team===G.user); const r=p?talk(p.id,'praise'):null; if(p&&!(r&&r.msg&&/없어/.test(r.msg)))swRec('PERM_PRO','wrong rule','talk() is not refused while unemployed: 면담 with old-club players'); }
    if(!/G\.unemp/.test(String(proposeTrade))&&!/G\.unemp/.test(String(tradePreflight)))swRec('PERM_PRO','wrong rule','proposeTrade/tradePreflight have no G.unemp guard');
  } else { const n=Object.keys(schList())[0]; const w=hsDirWhy(n); if(!w)swRec('PERM_HS','wrong rule','hsDirWhy allows taking a school while employed'); if(hsDirOpenings().length)swRec('PERM_HS','wrong rule','hsDirOpenings non-empty while employed');
    if(J)swRec('PERM_HS','save-breaker','G.hsDir set while employed as pro GM ('+J.n+')'); }
  /* director roster */
  if(J){ const S=schList()[J.n]; if(!S)swRec('DIR_SCHOOL','save-breaker','director school missing: '+J.n);
    else { const a=hsdSquad(J.n), b=hsfMembers().length, c=hsqMembers(J.n).length, d=hsqSquadRaw(J.n);
      if(a!==b)swRec('ROSTER','display','hsdSquad '+a+' vs hsfMembers '+b+' ('+J.n+')'); if(b!==c)swRec('ROSTER','display','hsfMembers '+b+' vs hsqMembers '+c); if(d!==c)swRec('ROSTER','display','hsqSquadRaw '+d+' vs members '+c+' (bucket '+(d-c>10?'>10':d-c)+')');
      if(b<9&&o.m>=3&&o.m<=10)swRec('ROSTER_SMALL','wrong rule','director school has '+b+' members in season'); }
    for(const k of ['bud','dis','fee'])if(J[k]!=null&&!Number.isFinite(+J[k]))swRec('NAN','save-breaker','G.hsDir.'+k+' = '+J[k]);
    if(J.bud<-500)swRec('BUD_NEG','display','director budget '+Math.round(J.bud)+' (bucket '+(J.bud<-2000?'<-2000':'<-500')+')'); }
  for(const S of Object.values(G.schools||{})){ if(S.acct!=null&&!Number.isFinite(+S.acct))swRec('NAN','save-breaker','school acct NaN '+S.n); if(S.coach&&S.coach.sal!=null&&!Number.isFinite(+S.coach.sal))swRec('NAN','save-breaker','coach sal NaN '+S.n); }
  for(const t of G.teams)for(const k of ['cash','money','bud','fund'])if(t[k]!=null&&typeof t[k]==='number'&&!Number.isFinite(t[k]))swRec('NAN','save-breaker','team '+t.id+'.'+k+' NaN');
  /* pipeline integrity (weekly) */
  if(o.w===1||o.d===1){ const N=swNames(), U=swL(); let orphan=0, dupe=0, old=0, ex=[]; for(const id in U){ const e=U[id]; if(!e.c){ const g=amGrade(e,Y); if(g>=1&&g<=3&&!N.has(e.s)){ orphan++; if(ex.length<3)ex.push(JSON.stringify(e.s)+'/g'+g+'/'+(e.hs4School||'')+'/'+(e.tr?'tr':'')); } } else if(!N.has(e.s))orphan++;
      const p=G.players[id]; if(p&&(p.team!=null||!p.prospect))dupe++; if(e.gy<Y)old++; }
    if(orphan)swRec('ORPHAN','wrong rule','amateur entries whose school/college is unknown: '+orphan+' e.g. '+ex.join(','));
    if(dupe)swRec('DUPE','save-breaker','amateur entries also present as pro players: '+dupe);
    if(old&&U&&amPipe().yr>=Y)swRec('GRAD_STUCK','wrong rule','entries past graduation year still in pipeline: '+old);
    if(G.draft&&G.draft.y===Y){ let left=0; for(const id in U){ const e=U[id]; if(!e.hs4School&&e.gy===Y)left++; } if(left)swRec('DRAFT_MISS','wrong rule','seniors (gy='+Y+') still in pipeline after the draft class was made: '+left);
      const hs=(G.draft.cls||[]).filter(id=>{ const p=G.players[id]; return p&&p.school&&!p.college; }).length; if(!hs)swRec('DRAFT_MISS','wrong rule','draft class has no high-school seniors'); }
    /* two schools: a draftClass HS prospect also in the pipeline */
    for(const id of G.draftClass||[]){ if(U[id])swRec('DUPE','save-breaker','draftClass id also in amateur pipeline'); }
    /* AI parity: every school has a coach */
    let nc=0; for(const S of Object.values(G.schools||{}))if(!S.coach)nc++; if(nc)swRec('NO_COACH','wrong rule','schools without a coach: '+nc);
  }
  /* blocking decisions: HS mails with buttons left for 60+ days */
  for(const m of G.mail||[]){ if(m.acts&&m.acts.length&&!m.done&&!m.ans&&m.kind==='경력'&&m.day!=null&&G.day-m.day>60){ swRec('MAIL_OLD','display','career mail with buttons unanswered 60+ days: '+String(m.subj||m.t||'').slice(0,40)); break; } }
}
function swSaveLoad(){ const s=JSON.stringify(G), c0=calls; let g2; try{ g2=JSON.parse(s); }catch(e){ swRec('SAVE','save-breaker','JSON roundtrip fails: '+e.message); return; }
  G=g2; try{ migrateDraft(); }catch(e){ swRec('SAVE','save-breaker','migrateDraft throws on a mid-game save: '+(e.stack||e).toString().split('\n').slice(0,2).join(' | ')); }
  if(calls!==c0)swRec('SAVE_RNG','save-breaker','load migration used main R() calls: '+(calls-c0));
  const s1=JSON.stringify(G); try{ migrateDraft(); }catch(e){} const s2=JSON.stringify(G); if(s1!==s2){ let i=0; while(i<s1.length&&s1[i]===s2[i])i++; swRec('SAVE_IDEM','save-breaker','second load migration changes the save near: '+s1.slice(Math.max(0,i-80),i+40)); } }
let swExN=0;
function swDay(){ let ok=false; try{ ok=step(); swExN=0; }catch(e){ swExN++; swRec('EXC','crash','day step threw: '+(e.stack||e).toString().split('\n').slice(0,3).join(' | ')); try{ advance('day'); ok=true; }catch(e2){ } if(swExN>3)throw new Error('aborted after repeated exceptions'); }
  if(!ok){ try{ if(/로스터가/.test(blocker()||'')){ (G.auto=G.auto||{}).rost=true; rostDelegate(); ok=step(); } }catch(e){} }
  if(!ok){ let b=null; try{ b=blocker(); }catch(e){} swRec('STALL','crash','swDay did not advance: '+(b||'no blocker text')); return false; }
  try{ swInv(); }catch(e){ swRec('INV_EXC','crash','invariant probe threw (engine helper crashed): '+(e.stack||e).toString().split('\n').slice(0,2).join(' | ')); }
  const o=dobj(G.day); if(o.d===1&&o.m%2===0)swSaveLoad(); return true; }
function swRunUntil(cond,max){ let n=0; while(!cond()&&n++<max){ if(!swDay())return false; } return cond(); }
function swTakeHs(){ let n=0, err=''; while(n++<60){ const L0=hsDirOpenings(); if(L0.length){ err=hsDirTake(L0[0]); if(!err){ swSnapIf('take'); return true; } } if(!swDay())break; } swRec('TAKE','wrong rule','could not take an HS job: '+(err||'no openings in 60 days')); return false; }
const swY0=G.year;
const swHsTour=()=>{ const o=dobj(G.day); if(G.hsDir&&(o.m===3||o.m===6||o.m===9||o.m===12)&&o.d===2)swSnapIf('m'+o.m+'y'+(G.year-swY0)); };
const swRunDays=(cond,max)=>{ let n=0; while(!cond()&&n++<max){ if(!swDay())return false; swHsTour(); } return true; };
let swNote='';
try{
  if(PATH==='a'||PATH==='c'){ const w=resignGM(); if(w)swRec('RESIGN','wrong rule','resignGM failed at start: '+w); swTakeHs();
    if(PATH==='a')swRunDays(()=>G.year>=swY0+2,800);
    else { swRunDays(()=>G.year===swY0+1&&dobj(G.day).m>=7,600); const tid=G.teams.map(t=>t.id).find(t=>t!==G.unemp.from)??G.teams[0].id; const j=jobOffer(tid,false); swSnapIf('beforePro'); const r=jobAnswer(jobRef(j),true); if(r&&!/이동|수락/.test(r)&&G.unemp)swRec('BACK_PRO','wrong rule','jobAnswer did not move the user: '+r);
      swDay(); if(G.hsDir)swRec('BACK_PRO','save-breaker','G.hsDir still set the day after taking a pro job (hsDirDaily should leave)'); if(G.unemp)swRec('BACK_PRO','save-breaker','G.unemp still set after taking a pro job'); swSnapIf('afterPro'); swRunDays(()=>G.year>=swY0+3,600); } }
  else if(PATH==='e'||PATH==='f'){ const w=resignGM(); if(w)swRec('RESIGN','wrong rule','resignGM failed at start: '+w); swTakeHs();
    if(PATH==='e'){ /* stress: max fee, 3 assistants, deep deficit, monthly policy asks, a paid camp */ const J=G.hsDir; if(J){ hsdSetFee(70); hsdSetAst(3); J.bud=-3000; }
      const asks=[{ace:90,fr:'high',pri:'lg',bal:'dev'},{ace:105,fr:'low',pri:'nat',bal:'win'}]; let k=0;
      swRunDays(()=>{ const o=dobj(G.day); if(G.hsDir&&o.d===3){ try{ const r=hspPropose(asks[k++%2]); if(r&&r.err&&!/한 번|이미|달/.test(r.err))swRec('POLICY','wrong rule','hspPropose: '+r.err); }catch(e){ swRec('EXC','crash','hspPropose threw: '+(e.stack||e).toString().split('\n').slice(0,2).join(' | ')); } }
        if(G.hsDir&&o.m===10&&o.d===5){ try{ hsdCamp('ph','bud'); }catch(e){ swRec('EXC','crash','hsdCamp threw: '+e.message); } } return G.year>=swY0+2; },800); }
    else { /* quit mid-season, apply elsewhere next year */ swRunDays(()=>dobj(G.day).m>=6,200); const n0=G.hsDir&&G.hsDir.n; const q=hsDirQuit(); if(q)swRec('QUIT','wrong rule','hsDirQuit: '+q); if(G.hsDir)swRec('QUIT','save-breaker','G.hsDir still set after quit');
      const again=hsDirAppWhy(Object.keys(schList()).find(n=>n!==n0)); if(!again)swRec('QUIT','wrong rule','could apply again in the same year after quitting');
      swRunDays(()=>G.year>swY0,300); let ok=false; for(const n of Object.keys(schList()).filter(n=>n!==n0).sort()){ const r=hsDirApply(n); if(r.ok){ ok=true; break; } } if(!ok)swTakeHs(); swSnapIf('retake'); swRunDays(()=>G.year>=swY0+2,600); } }
  else if(PATH==='b'){ swRunDays(()=>G.year===swY0&&dobj(G.day).m>=10&&period()!=='season'&&period()!=='post',400); const w=resignGM(); if(w)swRec('RESIGN','wrong rule','resignGM failed: '+w); swSnapIf('fired'); swTakeHs(); swRunDays(()=>G.year>=swY0+3,900); }
  else { swRunDays(()=>G.year>=swY0+3,1200); }
}catch(e){ swNote=String(e&&e.message||e).slice(0,200); swRec('ABORT','crash','run aborted: '+(e.stack||e).toString().split('\n').slice(0,3).join(' | ')); }
console.error=swCe;
return {end:swDd(),note:swNote,findings:Object.values(swF)};`;
function child(pth,seed){ const src=fs.readFileSync(ENGINE,'utf8'); const snapDir=process.env.SNAP; let k=0;
  const SNAP=snapDir?(tag,s)=>{ fs.mkdirSync(snapDir,{recursive:true}); fs.writeFileSync(path.join(snapDir,`${pth}${seed}-${String(++k).padStart(2,'0')}-${tag}.json.gz`),zlib.gzipSync(s)); }:null;
  const t=Date.now(); const r=new Function('SEED','PATH','SNAP',src+RUNNER)(seed,pth,SNAP); r.sec=Math.round((Date.now()-t)/1000); return r; }
if(process.env.HS_CHILD){ const [p,s]=process.env.HS_CHILD.split(':'); const r=child(p,+s); process.stdout.write('\n@@'+JSON.stringify(r)+'\n'); process.exit(0); }
if(!fs.existsSync(ENGINE)){ console.error('dist/engine.js 없음: bash build.sh --engine-out dist/engine.js'); process.exit(2); }
const PATHS=(process.env.PATHS||'a,b,c,d').split(','), SEEDS=(process.env.SEEDS||'1,2').split(',').map(Number), all=[];
for(const p of PATHS)for(const s of SEEDS){ const r=spawnSync(process.execPath,['--max-old-space-size=6000',__filename],{env:{...process.env,HS_CHILD:p+':'+s},encoding:'utf8',maxBuffer:1<<28});
  const m=/@@(.*)$/m.exec(r.stdout||''); const res=m?JSON.parse(m[1]):{end:'?',note:'child failed: '+String(r.stderr||'').slice(-400),findings:[{code:'CHILD',sev:'crash',detail:String(r.stderr||'').slice(-300),first:'?',n:1}]};
  console.log(`== ${p}${s} end ${res.end} ${res.sec||'?'}s ${res.note||''}`); for(const f of res.findings.sort((a,b)=>a.code<b.code?-1:1))console.log(`  ${f.code.padEnd(11)} ${f.sev.padEnd(12)} ${f.first.padEnd(12)} x${f.n} ${f.detail}`);
  all.push({path:p,seed:s,...res}); if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(all,null,1)); }
