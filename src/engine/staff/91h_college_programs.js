/* ===== Living world stage 3 (LIVING-WORLD-PLAN.md): college programs as objects =====
   G.col = {v:1, P:{name:{n,area,y0,coach,hist:[{y,w,l,ch,pk,rc,cn}]}}, out:{year:{college:{i,t,l,nm:[[name,fate]]}}}}
   - COL_N programs seed the old preseason pool. At opening (13o) every registered college gets a head coach.
     Rosters and prestige (level, results, pro picks, recruits) include varsity players only.
   - Winter (cpYear): coaches age, results move reputation; a coach who steps down joins the shared pool (91d, stint kind 'u'), and a
     vacancy takes a pool person by the same cpCands rule HS schools use, else a generated coach. Same rule for every program.
   - Coach teaching (dv) scales hs4 college growth a little (hs4GrowCollege; side stream only).
   - Undrafted college seniors (finishDraft, tryClose) split by a hashed rule: independent league / coach training (pool trainee) / leave.
   Nothing runs in world build or HS replay (cpOn); every draw is hashed (withRng/rngHash or cpU), never the main R(). */
const COL_N=10, COL_HIST=8, COL_OUT_Y=6, COL_AGE=64;
const colOn=()=>typeof cpOn==='function'&&cpOn()&&!!G.amU;
const colU=(k,id)=>cpU('col:'+k,id);
function colSt(){ return G.col&&typeof G.col==='object'&&G.col.P?G.col:null; }
const colProg=n=>colSt()?.P?.[n]||null;
/* the programs: strongest college levels (amCols is hashed and cached), ties by name; chosen once and stored */
function colPickNames(){ return Object.values(amCols()).sort((a,b)=>b.lv-a.lv||a.n.localeCompare(b.n,'ko')).slice(0,COL_N).map(c=>c.n); }
function amCoachSeed(label,n,k,generate){
  const nm0=_nmSet?new Set(_nmSet):null, nd0=_nmDay, na0={..._nmAll,s:_nmAll.s?new Set(_nmAll.s):null}, nk0=G.nmK; /* isolate every name reservation, like cmMgrOf (91e) */
  try{ return withRng(rngHash(label,n,G.year,k||0),generate); }
  finally{ _nmSet=nm0; _nmDay=nd0; _nmAll=na0; if(nk0===undefined)delete G.nmK; else G.nmK=nk0; }
}
function colGenCoach(n,area,k){
  return amCoachSeed('col-coach',n,k,()=>{ const c=schGenCoach({n,area});
    c.id='u'+String(c.id).replace(/^h/,''); c.alma=false; c.car=`${exCareer('bc')} · 대학 지도자`; c.dv=Math.round(clamp(42+c.rep*.3+(R()-.5)*14,35,82)); c.sk=Math.round(clamp(38+c.rep*.3,35,75));
    c.y0=Math.min(G.year,c.y0); c.ch=[]; c.ar=area; return c; });
}
/* creates the programs once (live game only); later calls only fill a missing coach */
function colEnsure(){
  if(!colOn())return null;
  const S=G.col&&G.col.P?G.col:(G.col={v:1,P:{},out:{}});
  if(!Object.keys(S.P).length)for(const n of colPickNames()){ const c=amCols()[n]; if(c)S.P[n]={n,area:c.area,y0:G.year,coach:null,hist:[]}; }
  for(const P of Object.values(S.P))if(!P.coach)P.coach=colGenCoach(P.n,P.area,0);
  return S; }
/* roster: pipeline entries of that college in a playing grade, plus this year's college draft candidates */
function colRoster(n,y=G.year){
  const out=[];
  for(const e of Object.values(amPipe().L||{})){ if(!e.c||e.s!==n)continue; const g=amGrade(e,y); if(g<1||g>4)continue; out.push({id:e.id,n:e.n,P:!!e.P,pos:e.pos,g,hs:e.hs4School||null,kind:'e'}); }
  for(const id of G.draftClass||[]){ const p=G.players[id]; if(!p||!p.college||p.school!==n||!p.prospect||p.hs4Campus||p.team!=null)continue; out.push({id,n:p.name,P:!!p.isP,pos:p.pos,g:4,hs:p.hs4School||null,kind:'p'}); }
  return out.sort((a,b)=>b.g-a.g||Number(b.P)-Number(a.P)||String(a.n).localeCompare(String(b.n),'ko')); }
/* this season's college line: [w,l] from the U-league tables, ct = college championship result (2 champion, 1 runner-up) */
function colSeason(n,y=G.year){
  const S=G.amL&&G.amL.y===y?G.amL:G.amLp&&G.amLp.y===y?G.amLp:null; let w=0,l=0;
  for(const [g] of amColGroups()){ const r=S?.rec?.[g]?.[n]; if(r){ w+=r[0]||0; l+=r[1]||0; } }
  const h=(G.amH||[]).find(x=>x.y===y), c=h?.ch?.ct; const ch=c?(c[0]===n?2:c[1]===n?1:0):(S?.tour?.ct?.ch===n?2:S?.tour?.ct?.ru===n?1:0);
  return {w,l,ch}; }
/* recent pro picks of this college (the season's draft log) and high-school seniors who came in (hs4 records) */
function colPicks(n,y){
  return (G.dlog?.[y]||[]).filter(r=>{
    if(r.schoolRoute)return r.schoolRoute.un===n&&!r.schoolRoute.campus;
    const p=G.players[r.id];
    return p&&!p.hs4Campus&&p.school===n&&(p.college||p.hs4School);
  }).length;
}
function colRecruits(n,y){ let k=0; for(const rows of Object.values(G.hs4?.years?.[y]||{}))for(const r of rows)if(r[2]==='college'&&r[3]===n&&r[5]!=='campus')k++; return k; }
/* prestige 30~95: level, the last three seasons (wins, championship), pro picks, incoming recruits */
function colPrestige(n){
  const P=colProg(n), c=amCols()[n]; if(!c)return null;
  const H=(P?.hist||[]).slice(0,3); let v=22+c.lv*.6;
  for(const [i,h] of H.entries()){ const k=i===0?1:.6; v+=k*((h.w-h.l)*.35+h.ch*3+(h.uc||0)*2+Math.min(4,h.pk)*2.5+Math.min(4,h.rc)*.6); }
  return Math.round(clamp(v,30,95)); }
const colPresLbl=v=>v>=75?'명문':v>=62?'강호':v>=48?'중견':'보통';
/* coach teaching -> college growth multiplier and its step word (shown, never the number) */
function colDevMul(n){ const c=colProg(n)?.coach; if(!c||!Number.isFinite(c.dv))return 1; return 1+clamp((c.dv-55)*.004,-.06,.1); }
const colDevWord=m=>m>=1.07?'크게 도움':m>=1.04?'꽤 도움':m>=1.015?'조금 도움':m>.985?'보통':'약간 손해';
/* stint text for the shared history (cpStintTxt / cpCar) */
const colStint=e=>`${e[3]} 감독`;
/* coach who leaves a program: 64+ retire (history only), otherwise the shared pool */
const colPoolId=c=>c.cp||String(c.id).replace(/^u/,'');
function colToPool(P,c){
  if(!c||c.user)return false; const id=colPoolId(c), L=cpList();
  if((c.age||0)>=CP_AGE||(c.age||0)<28||L.some(x=>x.id===id))return false;
  L.push({id,nm:c.name,a:c.age,sk:Number.isFinite(c.sk)?c.sk:45,dv:Number.isFinite(c.dv)?c.dv:cpHsDv(c),r:null,y:G.year,ch:cpChAdd(c.ch,[c.y0||G.year,G.year,'u',P.n,null]),src:'h',s:c.s||null,ar:c.ar||P.area,...(c.cpTrack?{track:c.cpTrack,P:c.cpPitch}: {})});
  cpTrim(); return true; }
/* vacancy: the same pool rule as HS schools (cpCands: tie, teaching, hashed order), else a generated coach */
function colHire(P,departing=null){
  // The new stint gives the former coach a strong school tie. Skip that
  // person for this vacancy only, keeping the pool intact for other jobs.
  const skip=departing&&colPoolId(departing);
  const S={n:P.n,area:P.area}, x=cpCands(S,0).find(candidate=>candidate.id!==skip);
  if(x){ cpTake(x.id); const c=cpHsCoach(x,S); c.id='u'+x.id; c.alma=(x.ch||[]).some(e=>e[2]==='u'&&e[3]===P.n); return c; }
  return colGenCoach(P.n,P.area,1); }
/* winter step (cpYear, G.year = the season just played) */
function colYear(){
  const S=colEnsure(); if(!S)return null; const y=G.year, out={left:0,pool:0,fromPool:0,gen:0};
  for(const P of Object.values(S.P)){
    const c=P.coach; if(!c)continue;
    if(P.hist[0]?.y===y)continue; /* idempotent per season */
    const r=colSeason(P.n,y), uc=amCrownResult(P.n,y), pk=colPicks(P.n,y), rc=colRecruits(P.n,y);
    P.hist.unshift({y,w:r.w,l:r.l,ch:r.ch,...(uc?{uc}:{}),pk,rc,cn:c.name}); if(P.hist.length>COL_HIST)P.hist.length=COL_HIST;
    c.rep=Math.round(clamp((c.rep||50)+(r.w-r.l)*.4+r.ch*2+uc*2+pk*.8,25,90)); c.age=(c.age||50)+1;
    const bad=r.w+r.l>=6&&r.w<r.l, yrs=y-(c.y0||y);
    const go=c.age>=COL_AGE||(yrs>=2&&colU('step',c.id+':'+y)<.06+(bad?.08:0)+(c.age>=60?.08:0));
    if(!go)continue;
    out.left++; if(colToPool(P,c))out.pool++;
    const n=colHire(P,c); if(n.cp)out.fromPool++; else out.gen++;
    n.y0=y+1; P.coach=n;
    try{ wire('아마',`${P.n} ${c.name} 감독 물러남 · 후임 ${n.name}${n.cp?` (${cpCar(n.ch)})`:''}`); }catch(e){}
  }
  for(const k in S.out)if(+k<y-COL_OUT_Y)delete S.out[k];
  return out; }
/* undrafted college senior: hashed split. Returns the fate, or '' when the rule does not apply (caller keeps its old path) */
const COL_FATE={indie:'독립리그',train:'지도자 연수',leave:'은퇴'};
function colSeniorFate(p,y){
  if(!colOn()||!p||!p.college||p.foreign||p.ovsRet||p.team!=null)return '';
  const S=G.col?.P?G.col:colEnsure(); if(!S)return '';
  const q={id:p.id,pers:p.pers}; initPers(q); const lv=p.r?ovr(p):40, u=colU('fate',p.id+':'+y);
  const indie=clamp(.3+(lv-38)*.012,.18,.5), train=clamp(.17+(q.pers.pro-10)*.012,.1,.26);
  let f=u<indie?'indie':u<indie+train?'train':'leave';
  if(f==='train'&&!cpTrainee(p,false,{force:1,s:p.hs4School||p.school}))f='indie';
  const Y=S.out[y]||(S.out[y]={}), o=Y[p.school]||(Y[p.school]={i:0,t:0,l:0,nm:[]});
  o[f[0]]++; if(o.nm.length<12)o.nm.push([p.name,f]);
  hsalCollegeExit(p,y,f);
  return f; }
/* old saves: keep only a well-formed store (idempotent, RNG-free); an absent store is built in play by colEnsure */
function colMigrate(){
  if(G.col==null)return 0; const S=G.col;
  if(typeof S!=='object'||!S.P||typeof S.P!=='object'){ delete G.col; return 1; }
  let n=0; if(!S.out||typeof S.out!=='object'){ S.out={}; n++; }
  for(const [k,P] of Object.entries(S.P)){ if(!P||typeof P!=='object'||!amCols()[k]){ delete S.P[k]; n++; continue; } if(!Array.isArray(P.hist)){ P.hist=[]; n++; } if(P.coach&&typeof P.coach!=='object'){ P.coach=null; n++; } }
  return n; }
