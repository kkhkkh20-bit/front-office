/* ===== HS director phase 2 (cafe 12-06h2 "모교 야구부"): squad management, transfers in/out, practice games =====
   Rebuilt after cross-review 12-06 (docs/claude/REVIEW-HS2-2026-12-06.md): one rule set for every high school.
   Runs in the live calendar even when every principal delegates to an AI coach (13w). Before the first live tick
   it stays off unless a director takes office. The user's school differs only in who makes the choices
   (the director by hand, AI coaches by hsqAiPolicy). Design values are modest game numbers, not measured. No main R() calls: hsqU (rngHash) only.
   State is lazy (no migration):
     G.hsq.p[id]   player {ac 학업, acB base, md 기분, ly 충성, fo 개인 훈련, gt {year:v} winter tilt, ban day (non-injury bans)}
     G.hsq.s[n]    school program {fat 피로, fb fatigue band, px {year:v} exposure, pg [practice games]}
     G.hsq.tin     {y, m:{school:n}} transfers in this year: HSQ_IN_MAX for every school over all paths (13e persuasion included)
     G.hsDir       tro/tri (the user's transfer-out requests / transfer-in inquiries, answered by hand), tk (talks)
   - Monthly (1st): AI coaches choose focus/talks by policy, then every member: 학업/기분/충성 by focus, team plan (user: J.tp; AI: 13w),
     starter role (available top 9 batters / 4 pitchers of the school's game roster; banned, injured or sitting-out players are bench), focus growth
     tilt (next Jan 1 via hsfTilt), 개인 강화 injury 3%/month, 휴식 heals an injury 7 days sooner (never below a ban).
   - 최저학력제: Jun 30 / Dec 31 semester ends, after that month's academics and before the next day's games: 학업 < HSQ_AC_MIN -> out to Aug 31 / Mar 31.
   - Transfer out: grade 1~2, playing-time worry (bench or 2+ named grade 1~2 teammates in the group), 기분 < 40 and 충성 < 45 -> hashed request;
     0.4%/month family move. The school answers (user by hand, AI coaches always try 설득) with the same odds; leaving -> destination re-chosen at the
     moment of the move: the area school the player values most (hsdAppeal) with room (raw squad < 48) and transfer slots left; family moves: a school
     in another area. If the destination is the user's school, it becomes an inquiry (accept / decline / 14 days). Transfers sit out 6 months
     (except into programs founded within a year, schNewTeam, for every school). One transfer per player (trO marks it).
   - Practice games: weekdays outside national-tournament windows, at least 3 days ahead, max HSQ_PG_MAX a month, prepaid from the school account
     (user: J.bud ledger; AI: S.acct, the account a future director inherits). AI coaches book HSQ_AI_PG a month (Mar~Oct) when they can pay.
     Each game: members' growth +g, 학업 -1, fatigue +f (decays 1.5/day; from 30 lowers official-game form, adds injury risk); exposure px adds
     freshman appeal for that school and, for the user's school, pro scouts in May. Leaving the post refunds unplayed games to the school account. */
const HSQ_FO={'':{n:'팀 계획',d:'팀 훈련 계획을 그대로 따릅니다.'},int:{n:'개인 강화',d:'성장 +0.06/월, 학업 -5, 기분 -3, 부상 3%/월',g:.06},study:{n:'학업 병행',d:'학업 +6, 성장 -0.02/월',g:-.02},rest:{n:'휴식·회복',d:'기분 +6, 부상 회복 7일 빨라짐, 성장 -0.03/월',g:-.03}};
const HSQ_AC_MIN=40, HSQ_TALK=6, HSQ_REQ_DAYS=14, HSQ_TR_DAYS=183, HSQ_IN_MAX=3, HSQ_PG_MAX=4, HSQ_AI_PG=2, HSQ_GT_MIN=-.4, HSQ_GT_MAX=.8, HSQ_SQ_MAX=48;
const HSQ_PG={ms:{n:'중학교',f:4,g:.01,x:0,c:.3},hs:{n:'고교',f:7,g:.02,x:1,c:.5},un:{n:'대학',f:10,g:.03,x:2,c:.8}};
const HSQ_GRP={P:'투수',C:'포수',IF:'내야',OF:'외야'};
const hsqU=(...a)=>rngHash('hsq',...a)/4294967296;
const hsqIsP=x=>x.k==='e'?!!x.o.P:!!x.o.isP;
const hsqGrp=x=>hsqIsP(x)?'P':x.o.pos==='C'?'C':['1B','2B','3B','SS'].includes(x.o.pos)?'IF':'OF';
const hsqOvr=x=>x.k!=='p'?amOvr(!!x.o.P,x.o.r):amOvr(!!x.o.isP,amSimR(x.o));
const hsqGr=x=>x.k==='e'?amGrade(x.o,G.year):x.k==='f'?x.o.gr:3;
const hsqCl=v=>Math.round(clamp(v,0,100));
const hsqWon=c=>{ const w=Math.round(mvAdj(c||0)*100); return w%100===0?money0(w/100):`${w.toLocaleString()}만 원`; }; /* money() rounds to 1백만; practice-game costs are in 10만 steps */
const hsqStore=()=>G.hsq||(G.hsq={p:{},s:{},tin:null});
const hsqHs=()=>{ const SL=G.schools||{}; return AREA.flatMap(a=>a.hs).filter(n=>SL[n]); };
/* members of every high school (pipeline grades 1~3 and senior prospects; same rule as 13f hsfMembers), memo per day, reset on moves */
let _hsqMem=null;
/* the cache key includes draft progress: picks made earlier the same day left drafted seniors listed as members (audit 12-13) */
const hsqDk=()=>G.draft?(G.draft.cur||0)+(G.draft.done?1e4:0):-1;
function hsqMembersAll(){ if(_hsqMem&&_hsqMem.g===G&&_hsqMem.d===G.day&&_hsqMem.y===G.year&&_hsqMem.k===hsqDk())return _hsqMem.m; const Y=G.year, out={};
  for(const e of Object.values(amPipe().L))if(!e.c){ const g=amGrade(e,Y); if(g>=1&&g<=3)(out[e.s]=out[e.s]||[]).push({k:'e',o:e,id:e.id,n:e.n}); }
  for(const id of G.draftClass||[]){ const p=G.players[id]; if(p&&p.prospect&&!p.college&&p.school&&p.team==null)(out[p.school]=out[p.school]||[]).push({k:'p',o:p,id:p.id,n:p.name}); }
  for(const n in out)out[n].sort((a,b)=>String(a.id)<String(b.id)?-1:1); _hsqMem={g:G,d:G.day,y:Y,k:hsqDk(),m:out}; return out; }
const hsqMembers=n=>hsqMembersAll()[n]||[];
/* squad count without the 26..48 display clamp of hsdSquad (review 12-06: the clamp hid overflow) */
function hsqSquadRaw(n){ const M=hsqMembers(n); return hsiSquadN(n,M.length-M.filter(x=>x.k==='e'&&x.o.pm&&!x.o.amFrom).length); } /* promoted default members (13n) keep their default slot */ /* 12-06h: default members follow the intake quota (13i) */
const hsqRoom=n=>hsqSquadRaw(n)<HSQ_SQ_MAX;
/* cafe 12-13: the squad count split into what the 부원 tab lists: named members, default (일반) members from amFill, and the unnamed bench the count formula adds; named+fill+bench === hsqSquadRaw(n) */
/* audit 12-13 (owner "부원 수 하나로"): the one squad number every screen shows = named + 일반 + bench (hsqSquadRaw, no 26~48 clamp).
   Money keeps its old basis: fees, ops and camp costs bill hsdSquad (13c, clamped 26~48) and the walk-on cap checks it. */
function hsSquadN(n){ return hsqSquadRaw(n); }
function hsqSquadParts(n){ const named=hsqMembers(n), fill=amFill(n,G.year,'hs',amLvOf(n)), tot=hsqSquadRaw(n); return {named,fill,bench:Math.max(0,tot-named.length-fill.length),tot}; }
/* ---------- player state ---------- */
function hsqInit(id){ const b=Math.round(50+hsqU('acB',id)*35); return {ac:b,acB:b,md:Math.round(50+hsqU('md',id)*20),ly:Math.round(40+hsqU('ly',id)*25),fo:''}; }
function hsqPeek(id){ const H=G.hsq; return (H&&H.p[id])||hsqInit(id); }
function hsqSt(id){ const P=hsqStore().p; return P[id]||(P[id]=hsqInit(id)); }
const hsqXOut=x=>Math.max(hsfOut(x),x.k==='e'?(x.o.trO||0):(x.o.amTrO||0));
/* non-injury ban (최저학력, discipline): recorded so rest cannot shorten it */
function hsqBan(x,day){ const s=hsqSt(x.id); s.ban=Math.max(s.ban||0,day); hsfSetOut(x,day); }
/* ---------- school program ---------- */
function hsqProg(n){ const S=hsqStore().s; return S[n]||(S[n]={fat:0,fb:0,px:{},pg:[]}); }
const hsqPx=(n,y)=>{ const P=G.hsq&&G.hsq.s[n]; return P&&P.px?P.px[y]||0:0; };
/* starters: available (not banned/injured/sitting out a transfer) top 9 batters by bv and top 4 pitchers by sv of the school's game roster (review 12-06);
   fallback by ability per position group */
function hsqRoles(n,M,snapshot){ n=n||hsDir().n; M=M||hsqMembers(n); const R0={}; let Ro=null; try{ Ro=snapshot||amRosters(G.year)[n]; }catch(e){}
  const avail=x=>hsqXOut(x)<=G.day, byId={}; for(const x of M)byId[String(x.id)]=x;
  const okU=u=>{ const x=byId[String(u.id)]; return x?avail(x):!(u.out>G.day); };
  if(Ro&&Ro.B&&Ro.P){ const top=new Set(), cmp=k=>(a,b)=>b[k]-a[k]||(String(a.id)<String(b.id)?-1:1);
    Ro.B.filter(okU).sort(cmp('bv')).slice(0,9).forEach(u=>top.add(String(u.id))); Ro.P.filter(okU).sort(cmp('sv')).slice(0,4).forEach(u=>top.add(String(u.id)));
    if(M.some(x=>top.has(String(x.id)))){ for(const x of M)R0[x.id]=top.has(String(x.id))&&avail(x)?1:0; return R0; } }
  const by={}, SL={P:4,C:1,IF:4,OF:3}; for(const x of M){ R0[x.id]=0; if(avail(x))(by[hsqGrp(x)]=by[hsqGrp(x)]||[]).push(x); }
  for(const g in by)by[g].sort((a,b)=>hsqOvr(b)-hsqOvr(a)||(String(a.id)<String(b.id)?-1:1)).forEach((x,i)=>R0[x.id]=i<SL[g]?1:0); return R0; }
const hsqStuck=(x,role,n)=>role[x.id]!==1||(x.k==='e'&&hsdDepth(n,x.o,G.year)>=2);
/* ---------- the user's choices ---------- */
function hsqWhyDir(){ const J=hsDir(); if(!J||!hsfOn())return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; return ''; }
function hsqSetFo(id,fo){ const w=hsqWhyDir(); if(w)return w; if(hsnIsFill(id)){ const w2=hsnPromote(id); if(w2)return w2; } /* 13n */ fo=fo||''; if(!HSQ_FO[fo])return '없는 훈련입니다.'; if(!hsfMembers().some(x=>String(x.id)===String(id)))return '우리 부원이 아닙니다.'; hsqSt(id).fo=fo; return ''; }
function hsqSetGrpFo(g,fo){ const w=hsqWhyDir(); if(w)return w; fo=fo||''; if(!HSQ_FO[fo])return '없는 훈련입니다.'; if(!HSQ_GRP[g])return '없는 포지션입니다.';
  let n=0; for(const x of hsoStudents(hsDir().n))if(hsqGrp(x)===g){ hsqSt(x.id).fo=fo; n++; } return n?'':'그 포지션 부원이 없습니다.'; }
function hsqTalkLeft(){ const J=hsDir(); if(!J)return 0; const k=hsfMk(); return J.tk&&J.tk.k===k?Math.max(0,HSQ_TALK-J.tk.n):HSQ_TALK; }
const hsqTalkFx=s=>{ s.md=hsqCl(s.md+8); s.ly=hsqCl(s.ly+3); };
function hsqTalk(id){ const w=hsqWhyDir(); if(w)return w; if(hsnIsFill(id)){ if(!hsqTalkLeft())return '이번 달 면담을 다 썼습니다.'; const w2=hsnPromote(id); if(w2)return w2; } /* 13n */ const J=hsDir(), x=hsfMembers().find(z=>String(z.id)===String(id)); if(!x)return '우리 부원이 아닙니다.';
  const k=hsfMk(); if(!J.tk||J.tk.k!==k)J.tk={k,n:0,ids:[]}; if(J.tk.ids.includes(String(id)))return '이번 달 이미 면담했습니다.'; if(J.tk.n>=HSQ_TALK)return `면담은 한 달 ${HSQ_TALK}번까지입니다.`;
  hsqTalkFx(hsqSt(x.id)); J.tk.n++; J.tk.ids.push(String(id)); return ''; }
/* ---------- AI coaches: the same choices by a fixed policy (talks: the HSQ_TALK lowest-mood members, like the user's monthly limit) ---------- */
function hsqAiPolicy(M){ for(const x of M){ const s=hsqSt(x.id); s.fo=s.ac<HSQ_AC_MIN+8?'study':s.md<35?'rest':''; }
  M.slice().sort((a,b)=>hsqSt(a.id).md-hsqSt(b.id).md||(String(a.id)<String(b.id)?-1:1)).slice(0,HSQ_TALK).forEach(x=>hsqTalkFx(hsqSt(x.id))); }
/* Winter growth is applied by hsfTilt (pipeline) and hsoDepth (ordinary players). */
function hsqGt(s,y,v){ const T=s.gt&&typeof s.gt==='object'?s.gt:(s.gt={}); for(const k of Object.keys(T))if(+k<y-3)delete T[k]; T[y]=Math.round(clamp((T[y]||0)+v,HSQ_GT_MIN,HSQ_GT_MAX)*1000)/1000; }
function hsqTilt(e){ const s=G.hsq&&G.hsq.p[e.id]; return s&&s.gt&&s.gt[G.year-1]||0; }
/* ---------- 1st of month ---------- */
function hsqMonth(o){ const H=hsqStore(), key=o.y*12+o.m; if(H.mk===key)return; H.mk=key; const J=hsDir(), rosters=hsoLive()?amRosters(o.y):null, ALL=hsoAllStudents(rosters), ids=new Set();
  for(const n in ALL)for(const x of ALL[n])ids.add(String(x.id)); for(const id of Object.keys(H.p))if(!ids.has(id))delete H.p[id];
  const pm=o.m===1?12:o.m-1, py=o.m===1?o.y-1:o.y, hurt=[];
  for(const n of hsqHs()){ const M=ALL[n]||[]; if(!M.length)continue; const us=n===J?.n, P=hsqProg(n), role=hsqRoles(n,M,rosters?.[n]);
    const s0=G.schools[n], plan=hsoLive()?hsoMonthlyPlan(s0,o,M):null;
    const hard=plan?!!plan.h:us&&!!hsfPlan().h;
    if(!us){ if(plan)hsoIndividual(M,s0,plan,role); else hsqAiPolicy(M); }
    if(plan)hsoPlanReport(M,plan);
    const pgN=P.pg.filter(g=>{ if(!g.res)return false; const q=dobj(g.d); return q.m===pm&&q.y===py; }).length;
    for(const x of M){ const s=hsqSt(x.id), fo=s.fo||'', st=role[x.id]===1;
      s.ac=hsqCl(s.ac+(fo==='study'?6:fo==='int'?-5:0)+(hard?-3:0)-pgN+Math.round((s.acB-s.ac)*.15));
      s.md=hsqCl(s.md+(st?4:-3)+(fo==='rest'?6:fo==='int'?-3:0)+(hard?-2:0)+((P.fat||0)>50?-3:0)+Math.round((55-s.md)*.1));
      s.ly=hsqCl(s.ly+(s.md>=60?2:s.md<35?-3:0)+(st?1:0));
      if(x.k!=='p'&&HSQ_FO[fo].g)hsqGt(s,o.y,HSQ_FO[fo].g);
      if(fo==='rest'){ const out=hsfOut(x); if(out>G.day){ const v=Math.max(G.day,out-7,s.ban||0); if(v<out){ if(x.k==='e')x.o.hOut=v; else if(x.k==='f')s.hOut=v; else x.o.amHOut=v; try{ _amRos=null; }catch(e){} } } } /* review 12-06: never below a ban */
      if(fo==='int'&&hsqU('inj',x.id,key)<.03){ const days=14+Math.floor(hsqU('injD',x.id,key)*29); hsfSetOut(x,G.day+days); if(us)hurt.push(`${x.n}(${days}일)`); } }
    if(o.m>=2&&o.m<=11)hsqOutRoll(n,M,role,key);
    if(!us&&o.m>=3&&o.m<=10)hsqAiBook(n,key); }
  if(rosters)_amRos=null;
  if(hurt.length){ hsfLog(`개인 강화 훈련 부상 ${hurt.length}명`,-1); try{ mail(J.n,`개인 강화 훈련 부상 ${hurt.length}명`,`${hurt.join(', ')}. 그동안 경기에 나가지 못합니다.`,{kind:'경력'}); }catch(e){} } }
/* ---------- transfers ---------- */
const hsqTin=()=>{ const H=hsqStore(); if(!H.tin||H.tin.y!==G.year)H.tin={y:G.year,m:{}}; return H.tin; };
const hsqInLeft=n=>Math.max(0,HSQ_IN_MAX-(hsqTin().m[n]||0));
const hsqCanTake=n=>!!(G.schools||{})[n]&&hsqRoom(n)&&hsqInLeft(n)>0;
function hsqTroP(s,why){ return Math.round(clamp(why==='fam'?.1:.2+(s.ly-30)*.012+(s.md-40)*.006,.05,.85)*100)/100; }
/* destination, re-checked whenever a move is confirmed (room and slots may have changed since the request) */
function hsqDest(e,from,fam){ const SL=G.schools||{}, A=areaDef(e.a)||areaDef((SL[from]||{}).area);
  if(fam){ const O=AREA.filter(a=>a.k!==(A&&A.k)).flatMap(a=>a.hs).filter(n=>SL[n]&&n!==from&&hsqCanTake(n)).sort(); return O.length?O[Math.floor(hsqU('famTo',e.id,G.year)*O.length)]:null; }
  const L=((A&&A.hs)||[]).filter(n=>SL[n]&&n!==from&&hsqCanTake(n)).map(n=>({n,v:hsdAppeal(n,e,{}).tot+hsqU('pick',e.id,n,G.year)*.6})).sort((a,b)=>b.v-a.v||(a.n<b.n?-1:1));
  return L.length?L[0].n:null; }
/* every school, the same rule; the user's school gets a mail and answers by hand, AI coaches always try to persuade with the same odds */
function hsqOutRoll(n,M,role,key){ const J=hsDir(), us=n===J?.n; if(us&&(J.tro||[]).some(r=>r.st===-1))return; /* one open request at a time */
  for(const x of M){ if(x.k!=='e'||hsqGr(x)>2||x.o.trO)continue; const s=hsqSt(x.id); let why=null;
    if(hsqU('fam',x.id,key)<.004)why='fam'; else if(hsqStuck(x,role,n)&&s.md<40&&s.ly<45&&hsqU('out',x.id,key)<.1+.25*(45-s.ly)/45)why='play';
    if(!why)continue; const to=hsqDest(x.o,n,why==='fam'); if(!to)continue;
    if(us){ const T=J.tro=(J.tro||[]).filter(r=>r.st===-1||G.day-r.d<120), r={id:String(x.id),n:x.n,why,to,d:G.day,st:-1}; T.push(r);
      try{ mail(J.n,`전출 요청: ${x.n}`,`${x.n}(${hsqGr(x)}학년 ${x.o.P?'투수':POSK[x.o.pos]||x.o.pos})${why==='fam'?'의 가족이 다른 지역으로 이사하게 돼':'이(가) 출전 기회를 찾아'} ${to}(으)로 전학하고 싶다고 합니다. 기분 ${s.md} · 충성 ${s.ly}. 설득 성공 가능성 ${Math.round(hsqTroP(s,why)*100)}%. ${HSQ_REQ_DAYS}일 안에 답하지 않으면 떠납니다.`,{kind:'경력',imp:true,acts:[{l:'면담·설득',a:'hsqTro',v:r.id+':1'},{l:'보내 주기',a:'hsqTro',v:r.id+':0'}]}); }catch(e){}
      hsfLog(`${x.n} 전출 요청`,-1); return; }
    if(hsqU('keep',x.id,key)<hsqTroP(s,why)){ s.md=hsqCl(s.md+10); s.ly=hsqCl(s.ly+6); } else hsqMove(x.o,n,why==='fam',to); return; } }
/* move a player out of school `from`; the destination is re-checked now; our school -> inquiry */
function hsqMove(e,from,fam,to0){ const J=hsDir(), to=to0&&to0!==from&&hsqCanTake(to0)?to0:hsqDest(e,from,fam); if(!to)return null;
  if(J&&to===J.n){ const T=J.tri=(J.tri||[]).filter(r=>r.st===-1||G.day-r.d<120); if(T.filter(r=>r.st===-1).length>=3||T.some(r=>r.id===String(e.id)&&r.st===-1))return null;
    const r={id:String(e.id),n:e.n,from,fam:fam?1:0,d:G.day,st:-1}; T.push(r);
    try{ mail(J.n,`전입 문의: ${e.n}`,`${from} ${amGrade(e,G.year)}학년 ${e.P?'투수':POSK[e.pos]||e.pos} ${e.n}${fam?'(가족 이사)':''}이(가) 우리 학교로 전학하고 싶어 합니다. 받으면 6개월 동안 공식 경기에 나갈 수 없습니다. ${HSQ_REQ_DAYS}일 안에 답하지 않으면 없던 일이 됩니다.`,{kind:'경력',acts:[{l:'받기',a:'hsqTri',v:r.id+':1'},{l:'거절',a:'hsqTri',v:r.id+':0'}]}); }catch(x){}
    hsfLog(`${e.n} 전입 문의(${from})`,1); return J.n; }
  hsqDoMove(e,from,to); return to; }
/* the one place a high-school transfer happens (13e persuasion too): sit-out unless the destination is a new program, yearly slot used */
function hsqDoMove(e,from,to){ const S=(G.schools||{})[to]; try{ hs5MoveMark(e,from); }catch(x){} /* review9 12-12: this season's games so far belong to the old school (13m) */ e.s=to; e.trO=schNewTeam(S)?G.day:G.day+HSQ_TR_DAYS; /* trO also marks "already transferred" */
  hsqTin().m[to]=(hsqTin().m[to]||0)+1; if(G.hsq&&from!==to){
    const profile=G.hsq.p[e.id];
    if(!hsoLive())delete G.hsq.p[e.id];
    else if(profile){ profile.fo=''; profile.ly=hsqInit(e.id).ly; }
  } _hsqMem=null; try{ _amRos=null; }catch(x){} try{ wire('아마',`${from} ${e.n}, ${to}(으)로 전학`); }catch(x){} }
function hsqTroAns(id,keep){ const w=hsqWhyDir(); if(w)return w; const J=hsDir(), r=(J.tro||[]).find(z=>z.id===String(id)&&z.st===-1); if(!r)return '지난 일입니다.';
  const e=amPipe().L[r.id]; if(!e||e.s!==J.n){ r.st=0; return '이미 떠난 선수입니다.'; }
  if(+keep===1){ const s=hsqSt(r.id), p=hsqTroP(s,r.why); if(hsqU('keep',r.id,r.d)<p){ r.st=1; s.md=hsqCl(s.md+10); s.ly=hsqCl(s.ly+6); hsfLog(`${r.n} 설득해 남김`,1); return ''; }
    const to=hsqLeave(r,e); return `${r.n} 설득 실패(가능성 ${Math.round(p*100)}%). ${to?to+'(으)로 떠납니다.':'받아 줄 학교가 없어 남습니다.'}`; }
  hsqLeave(r,e); return ''; }
function hsqLeave(r,e){ const J=hsDir(); r.st=0; const to=hsqMove(e,J.n,r.why==='fam',r.to); if(!to){ r.st=1; hsfLog(`${r.n} 받아 줄 학교가 없어 남음`); return null; }
  r.to=to; J.log.push({y:G.year,t:`${e.n} 전출(${to})`}); hsfLog(`${e.n} ${to}(으)로 전출`,-1); return to; }
function hsqTriAns(id,ok){ const w=hsqWhyDir(); if(w)return w; const J=hsDir(), r=(J.tri||[]).find(z=>z.id===String(id)&&z.st===-1); if(!r)return '지난 일입니다.';
  const e=amPipe().L[r.id]; if(!e||e.s!==r.from||e.trO){ r.st=0; return '이미 다른 길을 갔습니다.'; } if(+ok!==1){ r.st=0; return ''; }
  if(!hsqInLeft(J.n))return `전입은 한 해 ${HSQ_IN_MAX}명까지입니다(설득 영입 포함).`; if(!hsqRoom(J.n))return `부원이 정원(${HSQ_SQ_MAX}명)에 찼습니다.`;
  hsqDoMove(e,r.from,J.n); r.st=1; J.log.push({y:G.year,t:`${e.n} 전입(${r.from})`}); hsfLog(`${e.n} 전입`,1); return ''; }
/* ---------- practice games ---------- */
/* official days: weekends (weekend league, fall games) and national tournament windows (review 12-06: bookings landed on tournament days) */
function hsqOffDay(d){ const o=dobj(d); if(o.w===0||o.w===6)return true; for(const t of AM_TOURS()){ const [a,b]=amTourSpan(o.y,t); if(d>=a&&d<=b)return true; } return false; }
function hsqMsNames(S){ const A=areaDef(S.area), c=(A&&A.city)||[S.area], suf=['제일중','중앙중','동중','서중','남중','북중','신흥중','대성중'], k=G.year*12+dobj(G.day).m;
  return [0,1].map(i=>c[Math.floor(hsqU('msC',S.n,k,i)*c.length)]+suf[Math.floor(hsqU('msS',S.n,k,i)*suf.length)]).filter((x,i,a)=>a.indexOf(x)===i); }
/* this month's opponents for school n: 2 middle schools, 3 high schools (2 same area, 1 other), 2 universities */
function hsqPgOpp(n){ const J=hsDir(); n=n||(J&&J.n); const SL=G.schools||{}, S=SL[n]; if(!S)return []; const k=G.year*12+dobj(G.day).m, A=areaDef(S.area), out=[];
  const pk=(L,tag,c)=>{ L=L.slice().sort(); const got=[]; for(let i=0;i<c&&L.length;i++)got.push(L.splice(Math.floor(hsqU('opp',n,k,tag,i)*L.length),1)[0]); return got; };
  hsqMsNames(S).forEach(m=>out.push({k:'ms',n:m,lv:Math.round(32+hsqU('msLv',m,G.year)*14),far:0}));
  const same=((A&&A.hs)||[]).filter(x=>SL[x]&&x!==n), other=Object.keys(SL).filter(x=>x!==n&&!same.includes(x));
  for(const x of pk(same,'hs',2))out.push({k:'hs',n:x,lv:SL[x].lv||55,far:0}); for(const x of pk(other,'hso',1))out.push({k:'hs',n:x,lv:SL[x].lv||55,far:1});
  const uS=((A&&A.un)||[]).slice(), uO=AREA.filter(a=>a!==A).flatMap(a=>a.un); for(const x of pk(uS,'un',1))out.push({k:'un',n:x,lv:amLvOf(x),far:0}); for(const x of pk(uO,'uno',uS.length?1:2))out.push({k:'un',n:x,lv:amLvOf(x),far:1});
  return out.map((x,i)=>Object.assign(x,{i,cost:Math.round((HSQ_PG[x.k].c+(x.far?1:0))*100)/100})); }
function hsqPgList(n){ const J=hsDir(); n=n||(J&&J.n); if(!n)return []; const P=hsqProg(n); P.pg=P.pg.filter(g=>!g.res||G.day-g.d<90); return P.pg; }
function hsqPgMonthN(n,d){ const o=dobj(d); return hsqPgList(n).filter(g=>{ const q=dobj(g.d); return q.y===o.y&&q.m===o.m; }).length; }
function hsqPgDay(n,from,to,op){
  n=n||hsDir().n;
  const live=hsoLive(), calendar=hsoSchedule(op&&G.schools?.[op]?[n,op]:[n]);
  const college=live&&op&&colProg(op), uniDays=college?(G.amL?.clD||amCollegeDays(G.year,G.amL||{y:G.year,live:true})):null;
  from=from??G.day+3; to=to??G.day+40;
  for(let d=from;d<to;d++){
    if(hsqOffDay(d)||calendar.occupied.has(d)||calendar.full(d)||op&&hsoBusy(op,d))continue;
    if(live&&(hsoExam(dobj(d))||G.amL?.lgD?.includes(d)||uniDays?.includes(d)))continue;
    return d;
  }
  return null;
}
function hsqPgWhy(i){ const w=hsqWhyDir(); if(w)return w; const J=hsDir(), x=hsqPgOpp()[+i]; if(!x)return '없는 상대입니다.';
  if(hsqPgList().some(g=>!g.res&&g.n===x.n))return '이미 잡힌 상대입니다.'; if(J.bud<x.cost)return `계좌 잔액이 모자랍니다(${hsqWon(x.cost)}).`; if(hsqPgDay(null,null,null,x.n)==null)return `한 달 ${HSQ_PG_MAX}경기까지, 대회가 없는 평일만 잡을 수 있습니다.`; return ''; }
function hsqPgBook(i){ const w=hsqPgWhy(i); if(w)return w; const J=hsDir(), x=hsqPgOpp()[+i], d=hsqPgDay(null,null,null,x.n); hsdBook('out','pg',x.cost);
  hsqPgList().push({id:J.n+':'+d,d,k:x.k,n:x.n,lv:x.lv,far:x.far,cost:x.cost}); return ''; }
function hsqPgCancel(id){ const w=hsqWhyDir(); if(w)return w; const L=hsqPgList(), g=L.find(z=>z.id===id&&!z.res); if(!g)return '없는 경기입니다.'; if(g.d-G.day<2)return '이틀 전부터는 취소할 수 없습니다.';
  L.splice(L.indexOf(g),1); hsdBook('out','pg',-g.cost); return ''; }
/* AI coaches: HSQ_AI_PG games a month (Mar~Oct) from this month's list, paid from the school account a future director inherits */
function hsqAiBook(n,key){ const S=(G.schools||{})[n]; if(!S)return; const O=hsqPgOpp(n).filter(x=>!hsoLive()||x.n!==hsDir()?.n); if(!O.length)return; const o=dobj(G.day), end=dnum(o.y,o.m+1>12?1:o.m+1,1)+(o.m===12?365:0);
  for(let i=0,limit=hsoPracticeCount(n);i<limit;i++){ const x=O[Math.floor(hsqU('aiOpp',n,key,i)*O.length)]; const acct=hsoLive()?hsoCash(S):hsdSeed(S); if(acct<x.cost)return;
    const d=hsqPgDay(n,G.day+3+Math.floor(hsqU('aiD',n,key,i)*20),end,x.n); if(d==null)continue; if(hsoLive())hsoMoney(S,'out','pg',x.cost); else S.acct=Math.round((acct-x.cost)*100)/100;
    hsqPgList(n).push({id:n+':'+d,d,k:x.k,n:x.n,lv:x.lv,far:x.far,cost:x.cost}); } }
const hsqFatB=f=>f<30?0:f<50?1:f<70?2:3;
function hsqFatE(sch){ if(!hsoSchoolMode())return 0; const P=G.hsq&&G.hsq.s[sch]; return P?hsqFatB(P.fat||0)*.6:0; } /* official-game form penalty, every school (amUnit via hsfGameE) */
function hsqPgPlay(n,g,away){ if(g.res)return; const SL=G.schools||{}, S=SL[n], J=hsDir(), us=n===J?.n, M=hsoStudents(n).filter(x=>!hsoLive()||hsqXOut(x)<=g.d&&hs3Injury(G.amL,{id:x.id,kind:x.k,src:x.o})<=g.d), D=HSQ_PG[g.k], P=hsqProg(n), p=1/(1+Math.exp(-(((S&&S.lv)||55)-g.lv)/8)), win=hsqU('pgW',g.id)<p;
  let a=1+Math.floor(hsqU('pgA',g.id)*7), b=Math.floor(hsqU('pgB',g.id)*6); if(win&&a<=b)a=b+1+Math.floor(hsqU('pgC',g.id)*3); if(!win&&a>=b)b=a+1+Math.floor(hsqU('pgC',g.id)*3);
  if(away){[a,b]=away;}
  else if(hsoLive()&&g.k==='hs'&&SL[g.n]){
    const other={id:g.id+':away',guest:1,d:g.d,k:g.k,n,lv:S.lv,far:0,cost:0};
    hsqPgList(g.n).push(other);
    hsqPgPlay(g.n,other,[b,a]);
  }
  g.res=[a,b]; const Y=dobj(g.d).y; for(const x of M){ const s=hsqSt(x.id); s.ac=hsqCl(s.ac-1); if(x.k!=='p')hsqGt(s,Y,D.g); }
  P.fat=Math.round(clamp((P.fat||0)+hsoFat(S,D.f),0,100)*10)/10; hsoXp(S,'road'); P.px=P.px&&typeof P.px==='object'?P.px:{}; for(const k of Object.keys(P.px))if(+k<Y-1)delete P.px[k];
  P.px[Y]=(P.px[Y]||0)+D.x+(g.lv>=65?1:0); /* review 12-06: per-year map, last year's exposure kept */
  let inj=''; if(M.length&&hsqU('pgI',g.id)<(P.fat||0)/400){ const x=M[Math.floor(hsqU('pgIw',g.id)*M.length)], days=7+Math.floor(hsqU('pgId',g.id)*15); hsfSetOut(x,G.day+days); inj=` · ${x.n} 부상(${days}일)`; }
  if(us)hsfLog(`친선경기 ${g.n} ${a>b?'승':'패'} ${a}:${b}${inj}`,a>b?1:0); }
/* semester end academic check, every school: runs after that month's academics, bans start before the next day's games (review 12-06) */
function hsqAcCheck(until,lbl){ const J=hsDir(), ALL=hsoAllStudents(), mine=[];
  for(const n in ALL)for(const x of ALL[n]){ const s=G.hsq&&G.hsq.p[x.id]; if(s&&s.ac<HSQ_AC_MIN){ hsqBan(x,until); if(n===J?.n)mine.push(x.n); } }
  hsfLog(mine.length?`${lbl} 최저학력 미달 ${mine.length}명`:`${lbl} 최저학력 미달 없음`,mine.length?-1:0);
  if(mine.length)try{ mail(J.n,`${lbl} 최저학력 미달 ${mine.length}명`,`${mine.join(', ')} 선수는 학업 성적이 기준(${HSQ_AC_MIN})에 못 미쳐 ${dmd(until-1)}까지 대회에 나갈 수 없습니다. 학업 병행 훈련으로 올릴 수 있습니다.`,{kind:'경력'}); }catch(e){} }
function hsqDaily(o){ const J=hsDir(), H=hsqStore();
  if(o.d===1)hsqMonth(o);
  if(o.m===6&&o.d===30&&H.acS!==o.y*2){ H.acS=o.y*2; hsqAcCheck(dnum(o.y,9,1),'1학기'); }
  if(o.m===12&&o.d===31&&H.acS!==o.y*2+1){ H.acS=o.y*2+1; hsqAcCheck(dnum(o.y+1,4,1),'2학기'); }
  for(const [n,P] of Object.entries(H.s))for(const g of P.pg)if(!g.res&&g.d<=G.day)hsqPgPlay(n,g);
  for(const P of Object.values(H.s)){
    if(P.fat)P.fat=Math.max(0,Math.round((P.fat-1.5)*10)/10); const fb=hsqFatB(P.fat||0); if(fb!==(P.fb||0)){ P.fb=fb; try{ _amRos=null; }catch(e){} } }
  if(!J)return;
  for(const r of J.tro||[])if(r.st===-1&&G.day>=r.d+HSQ_REQ_DAYS){ const e=amPipe().L[r.id]; if(e&&e.s===J.n)hsqLeave(r,e); else r.st=0; }
  for(const r of J.tri||[])if(r.st===-1&&G.day>=r.d+HSQ_REQ_DAYS)r.st=0; }
/* leaving the post: unplayed practice games are refunded to the school account (review 12-06); returns the refund */
function hsqLeaveRefund(J){ const P=J&&G.hsq&&G.hsq.s[J.n]; if(!P)return 0; let back=0; P.pg=P.pg.filter(g=>{ if(g.res)return true; back+=g.cost||0; return false; }); return Math.round(back*100)/100; }
/* freshman appeal extras (13e hsdAppeal): practice-game exposure for every school (this year + half of last year); director fame where a director serves */
function hsqAppealX(n){ if(!hsoSchoolMode())return null; const J=hsDir(), v=hsqPx(n,G.year)+hsqPx(n,G.year-1)/2, X={}; if(v)X.exp=Math.round(Math.min(.4,v*.04)*100)/100; if(J&&J.n===n)X.dir=Math.round(((G.rep??40)-50)/25*100)/100; return (X.exp!=null||X.dir!=null)?X:null; }
const hsqScoutPlus=(n=hsDir()?.n)=>n?Math.min(3,Math.floor(hsqPx(n,G.year)/3)):0;
/* pro alumni count per school, memo per day (freshman appeal: 프로 동문) */
let _hsqPro=null;
function hsqProN(n){ if(!_hsqPro||_hsqPro.g!==G||_hsqPro.d!==G.day){ const m={}; for(const p of Object.values(G.players))if(p.school&&p.team!=null&&!p.prospect&&!p.retired){const sch=p.hs4School||p.school; m[sch]=(m[sch]||0)+1;} _hsqPro={g:G,d:G.day,m}; } return _hsqPro.m[n]||0; }
