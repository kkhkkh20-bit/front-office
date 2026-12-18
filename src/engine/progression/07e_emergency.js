/* editor-safe 12-13 (cafe: an editor "super team" save postponed its last game every day until Nov 29).
   League emergency registration. Used only where a season game would otherwise be postponed (07_daily playDay, after the
   club's own entry fix failed), so healthy clubs and new worlds are untouched:
   1) emgSign: a club whose whole roster (futures incl., not away, not developmental) has fewer than EMG_B healthy position players
      or fewer than EMG_P healthy pitchers signs the missing minimum from unattached domestic free agents, best OVR first (id breaks
      ties), at the minimum salary for one season. The user club gets a mail. No FA with compensation (faLeft) or on waivers.
   2) emgEntry: if the 1군 entry still lacks the minimum healthy players, healthy club players are called up
      even mid-series (injured or away entries go down first; over the limit only when nobody can go down).
   simFailNote: a game that still fails keeps its cause (error, code location, per-club counts, players in odd states) in G.simFail
   (last 10, saved, so the next report's save shows it) and console.error.
   Same rule for every club; no RNG; off while the world is built.
   sched-pitch 12-14 (cafe: two AI clubs whose pitchers were all edited to 20 lost them to injury and release; one healthy pitcher
   started every day, games were postponed again and again because no unattached pitcher existed):
   - EMG_P is a staff a club can play with day after day (a five-man rotation and a short bullpen), not a single arm: with one or
     five arms the same tired pitchers threw 200-300 pitches a game and broke down in turn. Normal clubs carry 25+ healthy pitchers,
     so the floor only matters for clubs gutted by injury, editor changes or releases.
   - The rescue also runs before a game, not only after a failed one: a club (user or AI) with fewer than EMG_P healthy registrable
     pitchers in its whole organization, or an AI club whose 1군 has fewer than EMG_P, is topped up so games are never postponed
     for want of pitchers (07_daily playDay).
   - Order: unattached free agents (emgSign), then the club's own healthy 육성 players registered as regular players from May 1 as
     usual (emgYs), then league replacement players from independent ball (emgMake, decision-keyed side RNG, never main R()). */
const EMG_B=9, EMG_P=10, EMG_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const emgCan=p=>healthy(p)&&!p.ys&&!(p.joinY>G.year)&&psOk(p);
/* roster cuts (13_roster trimRoster, aiDeadwood) keep the floor: held(q) is true while removing q would leave fewer than EMG_P healthy
   registrable pitchers (EMG_B position players); drop(q) books a removal. Off while the world is built (new worlds unchanged) */
function emgFloor(t){ const n={P:0,B:0}, on=!(WORLD_BUILD>0); if(on)for(const q of playersOf(t))if(emgCan(q))n[q.isP?'P':'B']++;
  return {held:q=>on&&emgCan(q)&&n[q.isP?'P':'B']<=(q.isP?EMG_P:EMG_B), drop:q=>{ if(on&&emgCan(q))n[q.isP?'P':'B']--; return true; }}; }
function emgShort(t){ const E=playersOf(t).filter(emgCan); return {b:Math.max(0,EMG_B-E.filter(p=>!p.isP).length),p:Math.max(0,EMG_P-E.filter(p=>p.isP).length)}; }
function emgPool(){ return Object.values(G.players).filter(p=>isFree(p)&&!p.faLeft&&!p.wv&&!p.retired&&!p.ys&&healthy(p)&&!isAway(p)).sort((a,b)=>(ovr(b)-ovr(a))||(a.id-b.id)); }
function emgSign(t,day){ if(WORLD_BUILD>0||!G.teams[t])return []; const need=emgShort(t); if(!need.b&&!need.p)return [];
  const pool=emgPool(), got=[];
  for(const [isP,n] of [[false,need.b],[true,need.p]])for(const p of pool.filter(q=>!!q.isP===isP).slice(0,n)){
    p.team=t; p.sal=MIN_SAL; p.yrs=1; p.joinY=undefined; p.e1=false; for(const k of ['freeSince','freeDay','relT','relD','tryK','retOwn'])delete p[k];
    p.emg={y:G.year,d:day}; mvLog('리그 긴급 등록',p,null,t,`연 ${money(MIN_SAL)}`,MIN_SAL); story(p,`리그 긴급 등록으로 ${tname(t)}와(과) 임시 계약`,'move'); got.push(p); }
  if(!got.length)return got; G.mvN=(G.mvN||0)+1;
  const L=got.map(p=>`${p.name}(${posLabel(p)})`).join(', ');
  try{ wire('리그',`${tname(t)}, 경기에 나설 선수가 모자라 리그 긴급 등록 ${got.length}명(${L})`,{tid:t}); }catch(e){}
  if(t===G.user&&!G.unemp)try{ mail('운영팀',`리그 긴급 등록 ${got.length}명`,`${dmd(day)} 경기에 나설 건강한 선수가 모자라(야수 ${EMG_B}명·투수 ${EMG_P}명 기준) 리그가 무적 선수 중 능력 순으로 최소 인원만 임시 계약했습니다: ${L}. 연봉은 최저 연봉, 계약은 이번 시즌까지입니다. 선수를 영입하거나 부상자가 돌아오면 방출해도 됩니다.`,{}); }catch(e){}
  return got; }
/* own 육성 players next: same registration window as fromYS/aiYsUp (May 1, not postseason or before settlement) */
function emgYs(t,day){ if(WORLD_BUILD>0||!G.teams[t]||!ysRegOpen())return []; const need=emgShort(t); if(!need.b&&!need.p)return [];
  const got=[], L=ysList(t).filter(p=>!p.foreign&&healthy(p)&&!(p.joinY>G.year)&&!isAway(p)&&psOk(p)).sort((a,b)=>(ovr(b)-ovr(a))||(a.id-b.id));
  for(const [isP,n] of [[false,need.b],[true,need.p]])for(const p of L.filter(q=>!!q.isP===isP).slice(0,n)){ ysUnset(p); p.emg={y:G.year,d:day,ys:1}; story(p,`리그 긴급 등록으로 ${tname(t)} 정식 선수 등록`,'move'); got.push(p); }
  if(got.length)emgNote(t,day,got,'육성선수 정식 등록');
  return got; }
/* nobody left to register: independent-league replacement players at the minimum salary for this season. Side RNG keyed by the
   decision (year, day, club, slot), so the main RNG stream and new worlds are untouched */
function emgMake(t,day){ if(WORLD_BUILD>0||!G.teams[t])return []; const need=emgShort(t); if(!need.b&&!need.p)return [];
  const got=[];
  for(const [isP,n] of [[false,need.b],[true,need.p]])for(let i=0;i<n;i++){
    const p=withRng(rngHash('emgMake',G.year,day,t,isP?'P':'B',i),()=>{ const b=clamp(N(34,2.5),30,40); return newPlayer({age:ri(23,29),isP,base:b,pot:b+ri(0,4),team:t}); });
    p.sal=MIN_SAL; p.yrs=1; p.e1=false; p.emg={y:G.year,d:day,gen:1}; mvLog('리그 긴급 등록',p,null,t,`독립리그 · 연 ${money(MIN_SAL)}`,MIN_SAL); story(p,`독립리그에서 리그 긴급 등록으로 ${tname(t)}와(과) 임시 계약`,'move'); got.push(p); }
  if(got.length){ G.mvN=(G.mvN||0)+1; emgNote(t,day,got,'독립리그 선수 임시 계약'); }
  return got; }
function emgNote(t,day,got,what){ const L=got.map(p=>`${p.name}(${posLabel(p)})`).join(', ');
  try{ wire('리그',`${tname(t)}, 경기에 나설 선수가 모자라 리그 긴급 등록 ${got.length}명(${what}: ${L})`,{tid:t}); }catch(e){}
  if(t===G.user&&!G.unemp)try{ mail('운영팀',`리그 긴급 등록 ${got.length}명`,`${dmd(day)} 경기에 나설 건강한 선수가 모자라(야수 ${EMG_B}명·투수 ${EMG_P}명 기준) ${what}으로 최소 인원을 채웠습니다: ${L}.`,{}); }catch(e){} }
/* Try an inactive player first, then a spare from the opposite group. Keep
   the lineup, rotation, late relievers and the last two catchers in place. */
function emgRoom(t,E,c){
  const out=E.filter(p=>!emgCan(p)).sort((a,b)=>a.id-b.id)[0];
  if(out)return out;
  const d=depth(t), core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id));
  return E.filter(p=>!!p.isP!==!!c.isP&&!core.has(p.id)&&!cProt(p,c,E)).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id)[0];
}
function emgEntry(t,keepStaff=false){
  if(!entryOn()||!G.teams[t])return 0;
  /* Loading a playable save and rescuing the other club are not reasons
     to recall a pitcher the user just sent down. Still repair empty entries. */
  const target=keepStaff&&playersOf(t).some(p=>p.e1&&p.isP&&emgCan(p))?1:EMG_P;
  const lim=entryLimit(); let n=0;
  for(let g=0;g<EMG_B+EMG_P+2;g++){
    const PS=playersOf(t), E=PS.filter(p=>p.e1), H=E.filter(emgCan);
    const nb=EMG_B-H.filter(p=>!p.isP).length, np=target-H.filter(p=>p.isP).length;
    if(nb<=0&&np<=0)break;
    /* Bypass a recall wait only as the last emergency option. */
    const pick=isP=>PS.filter(p=>!p.e1&&!!p.isP===isP&&emgCan(p))
      .sort((a,b)=>Number(canUp(b))-Number(canUp(a))||ovr(b)-ovr(a)||a.id-b.id)[0];
    const c=(np>0&&pick(true))||(nb>0&&pick(false)); if(!c)break;
    if(E.length>=lim){ const out=emgRoom(t,E,c); if(out){ out.e1=false; out.downDay=G.day; } }
    c.e1=true; c.upDay=G.day; n++;
  }
  return n;
}
function emgRescue(h,a,day){ if(WORLD_BUILD>0)return 0; let n=0; for(const t of [h,a]){
    const keepStaff=t===ME()&&!emgShort(t).p;
    try{ n+=emgSign(t,day).length; }catch(e){ console.error('리그 긴급 등록 실패',t,e); }
    try{ n+=emgYs(t,day).length; }catch(e){ console.error('육성 긴급 등록 실패',t,e); }
    try{ n+=emgMake(t,day).length; }catch(e){ console.error('독립리그 긴급 등록 실패',t,e); }
    try{ n+=emgEntry(t,keepStaff); }catch(e){ console.error('긴급 콜업 실패',t,e); } } return n; }
function simDiag(t){ const P=playersOf(t), E=P.filter(p=>p.e1), bad=[];
  for(const p of Object.values(G.players)){ if(p.team!==t)continue; const w=[];
    if(!p.r||typeof p.r!=='object')w.push('능력치 없음'); else if(Object.values(p.r).some(v=>typeof v!=='number'||!isFinite(v)))w.push('능력치 값 이상');
    if(!p.isP&&!EMG_POS.includes(p.pos))w.push('포지션 '+p.pos); if(p.e1&&isAway(p))w.push('1군 등록 중 이탈'); if(p.e1&&!healthy(p))w.push('1군 등록 중 부상·정지'); if(p.e1&&p.ys)w.push('육성 선수 1군 등록');
    if(w.length&&bad.length<8)bad.push({id:p.id,n:p.name,w:w.join(',')}); }
  return {t,b:P.filter(p=>!p.isP&&emgCan(p)).length,p:P.filter(p=>p.isP&&emgCan(p)).length,e1:E.length,e1b:E.filter(p=>!p.isP&&healthy(p)).length,e1p:E.filter(p=>p.isP&&healthy(p)).length,bad}; }
function simFailNote(day,h,a,e){ const msg=String(e&&e.message||e).slice(0,200), at=String(e&&e.stack||'').split('\n').slice(1,3).map(s=>s.trim()).join(' | ').slice(0,240);
  let s=[]; try{ s=[simDiag(h),simDiag(a)]; }catch(x){}
  const rec={y:G.year,d:day,h,a,msg,at,s}, L=G.simFail=Array.isArray(G.simFail)?G.simFail:[]; L.push(rec); if(L.length>10)L.splice(0,L.length-10);
  try{ console.error('경기 처리 실패 원인',dmd(day),h,a,JSON.stringify(rec)); }catch(x){}
  try{ if(typeof teleEv==='function')teleEv('sim_error',{msg:msg.slice(0,120),at:at.slice(0,120)}); }catch(x){}
  return rec; }
/* Old saves (load only; savePrepareGame also runs migrateDraft, so not while saving): remove 1군 flags on retired, unattached, developmental and not-yet-joined players,
   and a club whose entry lacks 9 healthy position players or a healthy pitcher calls up from its own players. Idempotent, no RNG. */
function emgLoadFix(){ if(!G||!G.players||!Array.isArray(G.teams)||(typeof _saveGStage!=='undefined'&&_saveGStage))return 0; let n=0;
  for(const p of Object.values(G.players))if(p.e1&&(p.team==null||p.retired||p.ys||p.joinY>G.year)){ p.e1=false; n++; }
  if(G.cal&&period()==='season')for(const t of G.teams)n+=emgEntry(t.id,true);
  return n; }
