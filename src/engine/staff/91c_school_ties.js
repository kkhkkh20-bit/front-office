/* ===== School <-> club / league / player ties (owner 12-02 "고교와 리그와의 관계도 잘 만들고 선수와도"; realism over arcade) =====
   Relation score per club is the existing S.rel[tid] (91_schools: 0~100, yearly decay toward 35, gift +8, farm +12, scout visits, picks).
   This file adds small, slow, conditional ties. Same rules for the user club and AI clubs; AI acts by hashed rules. No main R() calls, nothing in world build.
   - Coaching clinic (Nov~Feb): one 2nd-team coach spends a day at the school. 3백만 won, relation +4 (+2 when the coach is that school's alum),
     max 4 schools per club per year, once per school per year. Clinic schools grow a little next winter (+.03 per club, cap .06).
   - Practice game with the 2nd team (Apr~Sep, same broad region only): 2백만 won, relation +3, and the club's scouts log half an observation of every player there.
     Max 4 per club per year, once per school per year.
   - Effects of a close relation (60+): scouting error already shrinks (schSdM); plus a drafted player from that school starts a little happier (+2 mood, +3 at 80+),
     a domestic FA whose alma mater is close to a club leans to it a little (up to +2.4%), and the school coach helps a direct persuasion against US offers (up to +4%p).
   - Alumni: star alumni (awards in the last 3 years) raise school prestige (91b hsPrestigeAll) and visit the alma mater in winter (wire; +1 relation for the alum's club).
     Star alumni and a former pro (OB) head coach who came back to his alma mater add a small winter growth bump for that school.
   - Recent ties per school in S.tl (last 6). Per-club state per school in S.tie[tid]={c:clinicYear,p:practiceYear}. */
const SCH_TIE={c:{n:'코칭 클리닉',cost:3,rel:4,alum:2,max:4,mon:[11,12,1,2],g:.03,gMax:.06},p:{n:'2군 연습경기',cost:2,rel:3,max:4,mon:[4,5,6,7,8,9],obs:.5}};
const SCH_TIE_CLOSE=60, SCH_TIE_LOG=6;
const schTieU=(...a)=>(rngHash(...a)>>>0)/4294967296; /* uniform hash in [0,1): decisions without touching the main RNG */
const schTieOf=(S,tid)=>S&&S.tie&&typeof S.tie==='object'&&S.tie[tid]||null;
const schTieDone=(S,tid,k)=>{ const x=schTieOf(S,tid); return !!x&&x[k]===G.year; };
const schTieCnt=(tid,k)=>Object.values(G.schools||{}).filter(S=>schTieDone(S,tid,k)).length;
/* relation of a club with a school WITHOUT creating the school list (schList would build it with the main RNG) */
const schRelPeek=(S,tid)=>S.rel&&S.rel[tid]!=null?S.rel[tid]:schRel0(S,tid); /* read-only: screens and checks must not write S.rel */
function schTieRel(name,tid){ const S=name&&(G.schools||{})[name]; if(!S||tid==null)return null; return schRelPeek(S,tid); }
/* the 2nd-team coach a club sends to a clinic: best youth developer among 2nd-team roles */
function schTieCoach(tid){ const C=(G.coach&&G.coach[tid])||{}; const L=Object.entries(C).filter(([r,c])=>c&&c.name&&CROLE[r]&&CROLE[r].g===2).map(([r,c])=>c);
  return L.sort((a,b)=>((b.ab&&b.ab.yng)||0)-((a.ab&&a.ab.yng)||0)||(String(a.id)<String(b.id)?-1:1))[0]||null; }
const schTieCoachAlum=(c,S)=>{ if(!c||!c.ob||!G.ob)return false; const o=G.ob.find(x=>x.id===c.ob); return !!o&&o.school===S.n; };
function schTieLog(S,tid,k,x){ const L=Array.isArray(S.tl)?S.tl:(S.tl=[]); L.unshift(Object.assign({y:G.year,d:G.day,t:tid,k},x||{})); if(L.length>SCH_TIE_LOG)L.length=SCH_TIE_LOG; }
function schTieWhy(S,tid,k){ tid=tid??G.user; const T=SCH_TIE[k]; if(!S||!T)return '학교가 없습니다.'; if(schWB())return '아직 할 수 없습니다.'; const t=team(tid); if(!t)return '구단이 없습니다.';
  if(tid===G.user&&G.unemp)return '구단을 맡고 있지 않습니다.';
  if(!T.mon.includes(dobj(G.day).m))return k==='c'?'코칭 클리닉은 비시즌(11~2월)에만 열 수 있습니다.':'2군 연습경기는 4~9월에만 잡을 수 있습니다.';
  if(k==='p'){ const h=areaDef(teamArea(tid)), a=areaDef(S.area); if(!h||!a||h.reg!==a.reg)return `2군 연습경기는 같은 지역(${h?h.reg:'-'}) 학교와만 잡을 수 있습니다.`; }
  if(schTieDone(S,tid,k))return `${S.n}와(과) 올해 이미 ${T.n}을(를) 했습니다.`;
  if(schTieCnt(tid,k)>=T.max)return `${T.n}은(는) 한 해 ${T.max}곳까지입니다.`;
  if(k==='c'&&!schTieCoach(tid))return '보낼 2군 코치가 없습니다.';
  if(tid!==G.user&&(t.cash||0)<60)return '운영 자금이 모자랍니다.';
  return ''; }
/* one action, same for every club. Returns '' or the reason it failed */
function schTieDo(S,tid,k){ const w=schTieWhy(S,tid,k); if(w)return w; const T=SCH_TIE[k], me=tid===G.user;
  const short=schOpsWhy(tid,T.cost); if(short)return short;
  const r0=schRel(S,tid);
  if(me)ledgerMe('etc',T.cost); else ledger(tid,'etc',T.cost);
  if(!S.tie||typeof S.tie!=='object')S.tie={}; const x=S.tie[tid]||(S.tie[tid]={}); x[k]=G.year; let d=T.rel, c=null, al=false;
  if(k==='c'){ c=schTieCoach(tid); al=schTieCoachAlum(c,S); if(al)d+=T.alum; }
  else { const B=obsBySchool()[S.n]||[], w=T.obs+schTieCoop(r0); for(const q of B)obsAdd(q,tid,w); } /* 12-19 stage 4: a close school lets the club's scouts see a little more (schTieCoop) */
  schAdd(S,d,tid); const r1=schRel(S,tid); schTieLog(S,tid,k,c?{who:c.name,al:al?1:0}:null);
  try{ if(k==='c')wire('아마',`${tshort(tid)} ${c.name} 코치, ${al?'모교 ':''}${S.n}에서 하루 코칭 클리닉`,{tid});
    else wire('아마',`${tshort(tid)} 2군, ${S.n}와(과) 연습경기`,{tid}); }catch(e){}
  if(r0<75&&r1>=75)try{ wire('아마',`${S.n} ${S.coach?S.coach.name+' 감독':'야구부'}, "${tshort(tid)}와(과)는 오래 본 사이"`,{tid}); }catch(e){}
  if(me)try{ _dcc=null; }catch(e){} /* scout claim cache */
  schTieDirMail(S,tid,k,c,al,r0,r1);
  return ''; }
function schClinic(n){ const S=(G.schools||{})[n]; const e=schTieDo(S,G.user,'c'); if(e)return e; const L=S.tl[0]; return `${L.who} 코치가 ${n}에서 코칭 클리닉을 열었습니다(${money(SCH_TIE.c.cost)}). ${S.coach?S.coach.name+' 감독과 ':''}친분 ${schRelLbl(schRel(S))}.`; }
function schPractice(n){ const S=(G.schools||{})[n]; const e=schTieDo(S,G.user,'p'); if(e)return e; return `2군이 ${n}와(과) 연습경기를 했습니다(${money(SCH_TIE.p.cost)}). 그 학교 선수들을 한 번 더 봤습니다. 친분 ${schRelLbl(schRel(S))}.`; }
/* ---------- AI clubs: same actions, hashed rules (1st of the month) ---------- */
function schTieAi(o){ if(schWB()||!G.schools||o.d!==1||G.schTieA===G.day)return 0; G.schTieA=G.day; let n=0; try{ almaFloorAll(); }catch(e){ console.error(e); } try{ colEnsure(); }catch(e){ console.error(e); } /* college programs (91h) */ /* alumni-coach floor (91g), every club */
  for(const t of G.teams||[]){ if(t.id===G.user||t.indie)continue; const A0=areaDef(teamArea(t.id)); if(!A0)continue;
    for(const k of ['c','p']){ const T=SCH_TIE[k]; if(!T.mon.includes(o.m)||schTieU('stAi',G.year,o.m,t.id,k)>=.5)continue;
      const pool=k==='c'?A0.hs:AREA.filter(a=>a.reg===A0.reg).flatMap(a=>a.hs); /* clinics at home-area schools, practice games within the region */
      const L=pool.map(x=>G.schools[x]).filter(S=>S&&!schTieWhy(S,t.id,k)).sort((a,b)=>schRelPeek(a,t.id)-schRelPeek(b,t.id)||(a.n<b.n?-1:1)); /* the least known school first */
      if(L[0]&&!schTieDo(L[0],t.id,k))n++; } }
  return n; }
/* ---------- star alumni ---------- */
const schTieStarAw=(p,yrs)=>(p.aw||[]).filter(a=>{ const y=parseInt(String(a),10); return Number.isFinite(y)&&y>=G.year-yrs; }).length;
let _stAlC=null;
/* active pro alumni per high school: {n: all, st: star count, L: stars sorted} (cached per day) */
function schTieAlumni(){ if(_stAlC&&_stAlC.g===G&&_stAlC.d===G.day)return _stAlC.m; const m={}, SL=G.schools||{};
  for(const p of Object.values(G.players||{})){
    const n=p?.hs4School||(!p?.college&&p?.school);
    if(!p||p.foreign||p.prospect||p.retired||p.team==null||!n||!SL[n])continue;
    const o=m[n]||(m[n]={n:0,st:0,L:[]}); o.n++; if(schTieStarAw(p,3)>0){ o.st++; o.L.push(p); } }
  for(const k in m)m[k].L.sort((a,b)=>schTieStarAw(b,3)-schTieStarAw(a,3)||(a.id<b.id?-1:1));
  _stAlC={g:G,d:G.day,m}; return m; }
/* prestige points from star alumni (91b hsPrestigeAll): 2.5 per star, cap 10. Off in world build */
function schTieStarPres(name){ if(schWB())return 0; const o=schTieAlumni()[name]; return o?Math.min(10,o.st*2.5):0; }
/* winter growth bump (13_amateur_league amGrowAll): clinics + star alumni + former pro head coach back at his alma mater */
function schTieGrow(name){ if(schWB()||(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY>0))return 0; const S=(G.schools||{})[name]; if(!S)return 0; let v=0;
  const T=SCH_TIE.c; if(S.tie&&typeof S.tie==='object')v+=Math.min(T.gMax,Object.values(S.tie).filter(x=>x&&x.c!=null&&x.c>=G.year-1).length*T.g);
  const a=schTieAlumni()[name]; if(a&&a.st)v+=Math.min(.04,a.st*.02);
  if(S.coach&&S.coach.ob&&S.coach.alma)v+=.04;
  return Math.round(v*1000)/1000; }
/* winter alumni visits (Dec 1, Jan 1): a star alum drops by his high school; his club gets +1 relation. At most 4 a month nationwide */
function schTieVisits(o){ if(schWB()||!G.schools||o.d!==1||(o.m!==12&&o.m!==1)||G.schTieV===G.day)return 0; G.schTieV=G.day; const M=schTieAlumni(); let n=0;
  const L=Object.keys(M).filter(k=>M[k].st>0).sort((a,b)=>schTieU('stv',G.year,o.m,a)-schTieU('stv',G.year,o.m,b));
  for(const k of L){ if(n>=4)break; const S=G.schools[k], p=M[k].L[0]; if(!S||!p||schTieU('stvp',G.year,o.m,k)>=.25+.1*Math.min(3,M[k].st))continue;
    schAdd(S,1,p.team); schTieLog(S,p.team,'v',{who:p.name,pid:p.id}); n++;
    hsoStarVisit(S,p);
    try{ wire('아마',`${tshort(p.team)} ${p.name}, 겨울 비시즌에 모교 ${S.n} 찾아 후배들과 훈련`,{tid:p.team,ref:p.id}); }catch(e){} }
  return n; }
/* ---------- player-side tilts (close = relation 60+) ---------- */
function schTieDraftMood(p,tid){ if(schWB()||!p||p.college)return 0; const r=schTieRel(p.school,tid); if(r==null||r<SCH_TIE_CLOSE)return 0; const d=r>=80?3:2; p.mor=clamp((p.mor??62)+d,0,100); return d; }
function schTieFa(p,tid){ if(schWB()||!p||p.foreign||tid==null)return null; let n=null; try{ n=homeSchool0(p); }catch(e){} const r=schTieRel(n,tid); if(r==null||r<SCH_TIE_CLOSE)return null;
  return [`모교 ${n}와(과) 가까운 구단`,Math.round((r-SCH_TIE_CLOSE)*.0006*1000)/1000]; }
function schTieUs(p,tid){ if(schWB()||!p||p.college)return 0; const r=schTieRel(p.school,tid); if(r==null||r<SCH_TIE_CLOSE)return 0; return Math.round(Math.min(.04,(r-SCH_TIE_CLOSE)*.001)*1000)/1000; }
/* ---------- stage 4 (12-19, LIVING-WORLD-PLAN): relation effects on signings and cooperation ----------
   - An undrafted high-school/college senior ('ud', 94_tryout) answers a club's 육성선수 offer once per club per tryout year (hashed, no main R()).
     Base: HS seniors 85% (college is still open to them), college seniors 92% (last chance). A club close to his high school adds
     +3/+6/+9/+12%p at relation 60/70/80/90+; screens show only the step word. Same function for the user club and AI clubs; off in world build.
   - Practice game with a close school (60+/80+): the school opens up a bit more, so the club's scouts log +.1/+.2 observation on top of the usual .5.
   - HS director mode: a pro club's clinic or practice game at his school reaches his inbox (the school takes it like every AI school does). */
const SCH_UD_BASE={hs:.85,col:.92}, SCH_UD_W=['','약간','조금','꽤','크게'];
const schUdSchool=p=>p&&(p.hs4School||(!p.college&&p.school))||null;
const schUdStep=r=>r==null||r<SCH_TIE_CLOSE?0:r>=90?4:r>=80?3:r>=70?2:1;
function schUdAcc(p,tid){ const s=schWB()?0:schUdStep(schTieRel(schUdSchool(p),tid)); return Math.min(.99,(p&&p.college?SCH_UD_BASE.col:SCH_UD_BASE.hs)+s*.03); }
function schUdTilt(p,tid){ if(schWB()||!p)return ''; const n=schUdSchool(p), k=schUdStep(schTieRel(n,tid)); return k?`모교 ${schNm(n)}와(과) 가까운 구단이라 육성 제안을 받아들일 가능성이 ${SCH_UD_W[k]} 높음`:''; }
const schUdNo=(p,tid,y)=>!!p&&!!p.udNo&&typeof p.udNo==='object'&&p.udNo[tid]===y;
/* the offer's answer, decided when the offer is made (not shown in advance). A refusal is kept for that club and tryout year */
function schUdDecide(p,tid,y){ if(schWB()||!p)return true; if(schUdNo(p,tid,y))return false; if(schTieU('udAcc',y,tid,p.id)<schUdAcc(p,tid))return true;
  if(!p.udNo||typeof p.udNo!=='object')p.udNo={}; p.udNo[tid]=y; return false; }
const schTieCoop=r=>r>=80?.2:r>=SCH_TIE_CLOSE?.1:0;
function schTieDirMail(S,tid,k,c,al,r0,r1){ const J=hsDir(); if(!J||J.n!==S.n||tid===G.user&&!G.unemp)return; const who=tname(tid), hc=S.coach?S.coach.name+' 감독':'학교';
  const close=schTieCoop(r0)>0;
  try{ if(k==='c')mail(S.n,`${tshort(tid)} 코칭 클리닉 요청`,`${who}에서 ${c?c.name+' 코치를':'2군 코치를'} 보내 하루 코칭 클리닉을 열자고 했고, ${hc}이(가) 다른 학교처럼 받아들였습니다.${al?' 우리 학교 출신 코치입니다.':''} 클리닉을 받은 학교는 이번 겨울 선수 성장에 조금 보탬이 됩니다. ${tshort(tid)}와(과)의 친분: ${schRelLbl(r1)}.`,{kind:'경력'});
    else mail(S.n,`${tshort(tid)} 2군 연습경기 요청`,`${who} 2군이 연습경기를 하자고 했고, ${hc}이(가) 다른 학교처럼 받아들였습니다. 그 구단 스카우트가 우리 선수들을 한 번 더 봤습니다${close?'(가까운 사이라 조금 더 자세히)':''}. ${tshort(tid)}와(과)의 친분: ${schRelLbl(r1)}.`,{kind:'경력'}); }catch(e){} }
/* ---------- daily hook (schDaily) ---------- */
function schTieDaily(o){ if(schWB()||!G.schools)return; if(o.d!==1)return; try{ schTieAi(o); }catch(e){ console.error(e); } try{ schTieVisits(o); }catch(e){ console.error(e); } }
/* closest clubs of a school (screen) */
function schTieTop(S,n){ return (G.teams||[]).map(t=>({tid:t.id,r:schRelPeek(S,t.id)})).sort((a,b)=>b.r-a.r||a.tid-b.tid).slice(0,n||3); }
/* old saves: drop malformed tie fields. Idempotent, no RNG */
function schTieMigrate(){ for(const S of Object.values(G.schools||{})){ if(!S)continue; if(S.tie!=null&&(typeof S.tie!=='object'||Array.isArray(S.tie)))delete S.tie; if(S.tl!=null&&!Array.isArray(S.tl))delete S.tl; if(Array.isArray(S.tl)){ S.tl=S.tl.filter(x=>x&&typeof x==='object'&&x.k); if(S.tl.length>SCH_TIE_LOG)S.tl.length=SCH_TIE_LOG; } } }
