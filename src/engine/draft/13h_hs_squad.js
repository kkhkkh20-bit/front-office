/* ===== HS director phase 2 (cafe 12-06h2 "모교 야구부"): squad management, transfers in/out, practice games =====
   Design values are modest game numbers, not measured. Only while the user runs a program (hsfOn: never in world build, never for non-directors),
   so a new game and any save without a director stay identical to main. No main R() calls: hsqU (rngHash) only. All state lazy on G.hsDir (no migration).
   - Squad (J.sq[id] {ac 학업, acB personal base, md 기분, ly 충성, fo 개인 훈련, gt {year:v} winter tilt}): updated on the 1st of each month (hsqMonth).
     개인 강화: +HSQ_FO.int.g growth/month (all keys, next Jan 1 via hsfTilt), 학업 -5, 기분 -3, 3%/month injury (2~6 weeks).
     학업 병행: 학업 +6, growth -.02. 휴식·회복: 기분 +6, growth -.03, a current injury heals a week sooner. 팀 계획: no personal change.
     Team 고강도 plan: 학업 -3, 기분 -2. Starters (top HSQ_SLOT per position group by ability) gain mood, bench players lose it.
     최저학력제: Jul 1 (existing hashed 5% check, 13f) plus 학업 < HSQ_AC_MIN -> out to Aug 31; Jan 5 winter check: 학업 < HSQ_AC_MIN -> out to Mar 31.
     면담 (HSQ_TALK a month, once per player a month): 기분 +8, 충성 +3.
   - Transfers out (전출 요청, Feb~Nov): a grade 1~2 bench (or stuck: hsqStuck) player with low mood and loyalty may ask to leave for playing time; rarely any player for family
     reasons (이사). Reply 설득 (one hashed try, odds from loyalty/mood; family is hard) or 보내 주기; no answer in HSQ_REQ_DAYS = he leaves.
     Destination: the area school he values most (hsdAppeal, same formula as freshmen); family moves go to a school in another area.
   - Transfer market (1st of each month, Jan~Nov), the same rule for every school in the director's area: a grade 1~2 player stuck behind 2+ teammates
     at his position group wants out with a hashed 5%/month; he picks the best area school by hsdAppeal (+ small hashed taste) that has room (squad < 48)
     and is better than staying. AI schools take him at once; if it is us, an inquiry (전입 문의) comes to accept or decline.
     Region rule: transfers stay inside the 권역 unless the family moves (one hashed national candidate a month). Eligibility: grades 1~2 only,
     one transfer per player (trO is never cleared), 6 months without official games after approval (existing trO rule, 13e).
   - Practice games (친선경기, HSQ_PG): book a weekday (Mon~Fri, the weekend league stays fixed) at least 3 days ahead against a middle school,
     high school or university, max HSQ_PG_MAX a month; travel cost from the school account (other 권역 +1백만). On the day a hashed result by
     strength; every member: growth (next Jan 1) +g, 학업 -1; team fatigue J.fat +f (decays 1.5/day; above 30 lowers official-game form,
     and raises a per-game injury chance); exposure J.px (HS/university and strong opponents) adds pro scouts in May and freshman appeal.
     AI schools play the ordinary practice schedule their coaches run (no tilt), like the 균형 training plan. */
const HSQ_FO={'':{n:'팀 계획',d:'팀 훈련 계획을 그대로 따릅니다.'},int:{n:'개인 강화',d:'성장 +0.06/월, 학업 -5, 기분 -3, 부상 3%/월',g:.06},study:{n:'학업 병행',d:'학업 +6, 성장 -0.02/월',g:-.02},rest:{n:'휴식·회복',d:'기분 +6, 부상 회복 7일 빨라짐, 성장 -0.03/월',g:-.03}};
const HSQ_AC_MIN=40, HSQ_TALK=6, HSQ_SLOT={P:4,C:1,IF:4,OF:3}, HSQ_REQ_DAYS=14, HSQ_TR_DAYS=183, HSQ_IN_MAX=3, HSQ_PG_MAX=4, HSQ_GT_MIN=-.4, HSQ_GT_MAX=.8;
const HSQ_PG={ms:{n:'중학교',f:4,g:.01,x:0,c:.3},hs:{n:'고교',f:7,g:.02,x:1,c:.5},un:{n:'대학',f:10,g:.03,x:2,c:.8}};
const HSQ_GRP={P:'투수',C:'포수',IF:'내야',OF:'외야'};
const hsqU=(...a)=>rngHash('hsq',...a)/4294967296;
const hsqIsP=x=>x.k==='e'?!!x.o.P:!!x.o.isP;
const hsqGrp=x=>hsqIsP(x)?'P':x.o.pos==='C'?'C':['1B','2B','3B','SS'].includes(x.o.pos)?'IF':'OF';
const hsqOvr=x=>x.k==='e'?amOvr(!!x.o.P,x.o.r):amOvr(!!x.o.isP,amSimR(x.o));
const hsqGr=x=>x.k==='e'?amGrade(x.o,G.year):3;
const hsqCl=v=>Math.round(clamp(v,0,100));
const hsqWon=c=>{ const w=Math.round((c||0)*100); return w%100===0?money(w/100):`${w.toLocaleString()}만 원`; }; /* money() rounds to 1백만; practice-game costs are in 10만 steps */
/* stored state, or the hashed starting values (read-only peek for the screen) */
function hsqInit(J,id){ const b=Math.round(50+hsqU('acB',J.n,id)*35); return {ac:b,acB:b,md:Math.round(50+hsqU('md',J.n,id)*20),ly:Math.round(40+hsqU('ly',J.n,id)*25),fo:''}; }
function hsqPeek(id){ const J=hsDir(); if(!J)return null; return (J.sq&&J.sq[id])||hsqInit(J,id); }
function hsqSt(id){ const J=hsDir(); const Q=J.sq||(J.sq={}); return Q[id]||(Q[id]=hsqInit(J,id)); }
/* starters: the school's game roster (named members and ordinary members alike, amRosters): top 9 batters by bv and top 4 pitchers by sv, the coach's own order.
   Without a roster (off-season edge) the top HSQ_SLOT of each position group among named members */
function hsqRoles(M){ M=M||hsfMembers(); const J=hsDir(), R0={}; let Ro=null; try{ Ro=amRosters(G.year)[J.n]; }catch(e){}
  if(Ro&&Ro.B&&Ro.P&&(Ro.B.length+Ro.P.length)>M.length){ const top=new Set(); Ro.B.slice().sort((a,b)=>b.bv-a.bv||(String(a.id)<String(b.id)?-1:1)).slice(0,9).forEach(u=>top.add(String(u.id))); Ro.P.slice().sort((a,b)=>b.sv-a.sv||(String(a.id)<String(b.id)?-1:1)).slice(0,4).forEach(u=>top.add(String(u.id)));
    for(const x of M)R0[x.id]=top.has(String(x.id))?1:0; return R0; }
  const by={}; for(const x of M)(by[hsqGrp(x)]=by[hsqGrp(x)]||[]).push(x);
  for(const g in by)by[g].sort((a,b)=>hsqOvr(b)-hsqOvr(a)||(String(a.id)<String(b.id)?-1:1)).forEach((x,i)=>R0[x.id]=i<HSQ_SLOT[g]?1:0); return R0; }
function hsqSetFo(id,fo){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; fo=fo||''; if(!HSQ_FO[fo])return '없는 훈련입니다.';
  if(!hsfMembers().some(x=>String(x.id)===String(id)))return '우리 부원이 아닙니다.'; hsqSt(id).fo=fo; return ''; }
function hsqSetGrpFo(g,fo){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; fo=fo||''; if(!HSQ_FO[fo])return '없는 훈련입니다.'; if(!HSQ_GRP[g])return '없는 포지션입니다.';
  let n=0; for(const x of hsfMembers())if(hsqGrp(x)===g){ hsqSt(x.id).fo=fo; n++; } return n?'':'그 포지션 부원이 없습니다.'; }
function hsqTalkLeft(){ const J=hsDir(); if(!J)return 0; const k=hsfMk(); return J.tk&&J.tk.k===k?Math.max(0,HSQ_TALK-J.tk.n):HSQ_TALK; }
function hsqTalk(id){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; const x=hsfMembers().find(z=>String(z.id)===String(id)); if(!x)return '우리 부원이 아닙니다.';
  const k=hsfMk(); if(!J.tk||J.tk.k!==k)J.tk={k,n:0,ids:[]}; if(J.tk.ids.includes(String(id)))return '이번 달 이미 면담했습니다.'; if(J.tk.n>=HSQ_TALK)return `면담은 한 달 ${HSQ_TALK}번까지입니다.`;
  const s=hsqSt(x.id); s.md=hsqCl(s.md+8); s.ly=hsqCl(s.ly+3); J.tk.n++; J.tk.ids.push(String(id)); return ''; }
/* winter tilt from personal focus and practice games (hsfTilt adds it on Jan 1, our pipeline members only) */
function hsqGt(s,y,v){ const T=s.gt&&typeof s.gt==='object'&&s.gt.y==null?s.gt:(s.gt={}); for(const k of Object.keys(T))if(+k<y-1)delete T[k]; T[y]=Math.round(clamp((T[y]||0)+v,HSQ_GT_MIN,HSQ_GT_MAX)*1000)/1000; }
function hsqTilt(e){ const J=hsDir(); const s=J&&J.sq&&J.sq[e.id]; return s&&s.gt&&s.gt[G.year-1]||0; } /* per-year map {year:v}: Jan 1 order (growth vs month roll) does not matter */
/* ---------- 1st of month ---------- */
function hsqMonth(o){ const J=hsDir(), key=o.y*12+o.m; if(J.sqk===key)return; J.sqk=key; const M=hsfMembers(), ids=new Set(M.map(x=>String(x.id)));
  if(J.sq)for(const id of Object.keys(J.sq))if(!ids.has(id))delete J.sq[id];
  const P=hsfPlan(), hard=!!P.h, role=hsqRoles(M), pm=o.m===1?12:o.m-1, py=o.m===1?o.y-1:o.y;
  const pgN=((J.pg&&J.pg.L)||[]).filter(g=>g.res&&dobj(g.d).m===pm&&dobj(g.d).y===py).length, hurt=[];
  for(const x of M){ const s=hsqSt(x.id), fo=s.fo||'', st=role[x.id]===1;
    s.ac=hsqCl(s.ac+(fo==='study'?6:fo==='int'?-5:0)+(hard?-3:0)-pgN+Math.round((s.acB-s.ac)*.15));
    s.md=hsqCl(s.md+(st?4:-3)+(fo==='rest'?6:fo==='int'?-3:0)+(hard?-2:0)+((J.fat||0)>50?-3:0)+Math.round((55-s.md)*.1));
    s.ly=hsqCl(s.ly+(s.md>=60?2:s.md<35?-3:0)+(st?1:0));
    if(x.k==='e'&&HSQ_FO[fo].g)hsqGt(s,o.y,HSQ_FO[fo].g);
    if(fo==='rest'){ const out=hsfOut(x); if(out>G.day){ const v=Math.max(G.day,out-7); if(x.k==='e')x.o.hOut=v; else x.o.amHOut=v; try{ _amRos=null; }catch(e){} } }
    if(fo==='int'&&hsqU('inj',J.n,x.id,key)<.03){ const days=14+Math.floor(hsqU('injD',J.n,x.id,key)*29); hsfSetOut(x,G.day+days); hurt.push(`${x.n}(${days}일)`); } }
  if(hurt.length){ hsfLog(`개인 강화 훈련 부상 ${hurt.length}명`,-1); try{ mail(J.n,`개인 강화 훈련 부상 ${hurt.length}명`,`${hurt.join(', ')}. 그동안 경기에 나가지 못합니다.`,{kind:'경력'}); }catch(e){} }
  if(o.m>=2&&o.m<=11)hsqOutRoll(J,M,role,key);
  if(o.m<=11)hsqMarket(J,o,key); }
/* ---------- transfers out ---------- */
function hsqTroP(s,why){ return Math.round(clamp(why==='fam'?.1:.2+(s.ly-30)*.012+(s.md-40)*.006,.05,.85)*100)/100; }
function hsqDest(e,from,fam){ const J=hsDir(), SL=G.schools||{}, A=areaDef(e.a)||areaDef((SL[from]||{}).area); let L;
  if(fam){ const O=AREA.filter(a=>a.k!==(A&&A.k)).flatMap(a=>a.hs).filter(n=>SL[n]&&n!==J.n).sort(); return O.length?O[Math.floor(hsqU('famTo',e.id,G.year)*O.length)]:null; }
  L=((A&&A.hs)||[]).filter(n=>SL[n]&&n!==from&&n!==J.n&&hsdSquad(n)<HSF_SQ_MAX).map(n=>({n,v:hsdAppeal(n,e,{}).tot+hsqU('pick',e.id,n,G.year)*.6})).sort((a,b)=>b.v-a.v||(a.n<b.n?-1:1));
  return L.length?L[0].n:null; }
/* playing-time worry: bench, or 2+ named grade 1~2 teammates at his position group (the market's rule for every school) */
const hsqStuck=(x,role)=>role[x.id]!==1||(x.k==='e'&&hsdDepth(hsDir().n,x.o,G.year)>=2);
function hsqOutRoll(J,M,role,key){ const Y=G.year, T=J.tro=(J.tro||[]).filter(r=>r.st===-1||G.day-r.d<120); if(T.some(r=>r.st===-1))return; /* one open request at a time */
  for(const x of M){ if(x.k!=='e'||hsqGr(x)>2||x.o.trO)continue; const s=hsqSt(x.id); let why=null;
    if(hsqU('fam',J.n,x.id,key)<.004)why='fam'; else if(hsqStuck(x,role)&&s.md<40&&s.ly<45&&hsqU('out',J.n,x.id,key)<.1+.25*(45-s.ly)/45)why='play';
    if(!why)continue; const to=hsqDest(x.o,J.n,why==='fam'); if(!to)continue;
    const r={id:String(x.id),n:x.n,why,to,d:G.day,st:-1}; T.push(r);
    try{ mail(J.n,`전출 요청: ${x.n}`,`${x.n}(${hsqGr(x)}학년 ${x.o.P?'투수':POSK[x.o.pos]||x.o.pos})${why==='fam'?'의 가족이 다른 지역으로 이사하게 돼':'이(가) 출전 기회를 찾아'} ${to}(으)로 전학하고 싶다고 합니다. 기분 ${s.md} · 충성 ${s.ly}. 설득 성공 가능성 ${Math.round(hsqTroP(s,why)*100)}%. ${HSQ_REQ_DAYS}일 안에 답하지 않으면 떠납니다.`,{kind:'경력',imp:true,acts:[{l:'면담·설득',a:'hsqTro',v:r.id+':1'},{l:'보내 주기',a:'hsqTro',v:r.id+':0'}]}); }catch(e){}
    hsfLog(`${x.n} 전출 요청`,-1); return; } }
function hsqLeave(r,e){ const J=hsDir(), SL=G.schools||{}; let to=r.to; if(!SL[to]||to===J.n)to=hsqDest(e,J.n,r.why==='fam'); r.st=0; if(!to)return;
  e.s=to; e.trO=G.day+HSQ_TR_DAYS; if(J.sq)delete J.sq[r.id]; try{ _amRos=null; }catch(x){} J.log.push({y:G.year,t:`${e.n} 전출(${to})`}); hsfLog(`${e.n} ${to}(으)로 전출`,-1);
  try{ wire('아마',`${J.n} ${e.n}, ${to}(으)로 전학`); }catch(x){} }
function hsqTroAns(id,keep){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; const r=(J.tro||[]).find(z=>z.id===String(id)&&z.st===-1); if(!r)return '지난 일입니다.';
  const e=amPipe().L[r.id]; if(!e||e.s!==J.n){ r.st=0; return '이미 떠난 선수입니다.'; }
  if(+keep!==1){ hsqLeave(r,e); return ''; }
  const s=hsqSt(r.id), p=hsqTroP(s,r.why); if(hsqU('keep',J.n,r.id,r.d)<p){ r.st=1; s.md=hsqCl(s.md+10); s.ly=hsqCl(s.ly+6); hsfLog(`${r.n} 설득해 남김`,1); return ''; }
  hsqLeave(r,e); return `${r.n} 설득 실패(가능성 ${Math.round(p*100)}%). ${r.to}(으)로 떠납니다.`; }
/* ---------- transfer market (every school in the director's area alike) ---------- */
function hsqMarket(J,o,key){ const S=hsDirSchool(), A=areaDef(S.area), Y=G.year, SL=G.schools||{}, U=amPipe(); if(!A)return;
  const elig=e=>!e.c&&(e.gy===Y+1||e.gy===Y+2)&&!e.trO&&SL[e.s];
  const C=Object.values(U.L).filter(e=>elig(e)&&e.s!==J.n&&A.hs.includes(e.s)&&hsdDepth(e.s,e,Y)>=2&&hsqU('want',e.id,key)<.05).map(e=>({e,fam:0}));
  const far=Object.values(U.L).filter(e=>elig(e)&&!A.hs.includes(e.s)&&e.a!==A.k).sort((a,b)=>String(a.id)<String(b.id)?-1:1);
  if(far.length&&hsqU('famIn',J.n,key)<.25)C.push({e:far[Math.floor(hsqU('famW',J.n,key)*far.length)],fam:1});
  C.sort((a,b)=>String(a.e.id)<String(b.e.id)?-1:1); const T=J.tri=(J.tri||[]).filter(r=>r.st===-1||G.day-r.d<120); let moved=0;
  for(const {e,fam} of C.slice(0,4)){ if(T.some(r=>r.id===String(e.id)&&r.st===-1))continue; const from=e.s;
    const stay=fam?-99:hsdAppeal(from,e,{nat:true}).tot;
    const L=A.hs.filter(n=>SL[n]&&n!==from&&hsdSquad(n)<HSF_SQ_MAX).map(n=>({n,v:hsdAppeal(n,e,n===J.n?{dis:J.dis}:{}).tot+hsqU('pick',e.id,n,Y)*.6})).sort((a,b)=>b.v-a.v||(a.n<b.n?-1:1));
    const best=L[0]; if(!best||best.v<=stay)continue;
    if(best.n===J.n){ if(T.filter(r=>r.st===-1).length>=3)continue; const r={id:String(e.id),n:e.n,from,fam,d:G.day,st:-1}; T.push(r);
      try{ mail(J.n,`전입 문의: ${e.n}`,`${from} ${amGrade(e,Y)}학년 ${e.P?'투수':POSK[e.pos]||e.pos} ${e.n}${fam?'(가족 이사)':''}이(가) 우리 학교로 전학하고 싶어 합니다. 받으면 6개월 동안 공식 경기에 나갈 수 없습니다. ${HSQ_REQ_DAYS}일 안에 답하지 않으면 없던 일이 됩니다.`,{kind:'경력',acts:[{l:'받기',a:'hsqTri',v:r.id+':1'},{l:'거절',a:'hsqTri',v:r.id+':0'}]}); }catch(x){}
      hsfLog(`${e.n} 전입 문의(${from})`,1); continue; }
    e.s=best.n; e.trO=G.day+HSQ_TR_DAYS; moved++; try{ wire('아마',`${from} ${e.n}, ${best.n}(으)로 전학`); }catch(x){} }
  if(moved)try{ _amRos=null; }catch(x){} }
function hsqTriAns(id,ok){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; const r=(J.tri||[]).find(z=>z.id===String(id)&&z.st===-1); if(!r)return '지난 일입니다.';
  const e=amPipe().L[r.id]; if(!e||e.s!==r.from||e.trO){ r.st=0; return '이미 다른 길을 갔습니다.'; } if(+ok!==1){ r.st=0; return ''; }
  const Y=G.year, I=J.trI&&J.trI.y===Y?J.trI:(J.trI={y:Y,n:0}); if(I.n>=HSQ_IN_MAX)return `전입은 한 해 ${HSQ_IN_MAX}명까지입니다.`; if(hsdSquad(J.n)>=HSF_SQ_MAX)return `부원이 정원(${HSF_SQ_MAX}명)에 찼습니다.`;
  e.s=J.n; if(!schNewTeam(S))e.trO=G.day+HSQ_TR_DAYS; I.n++; r.st=1; try{ _amRos=null; }catch(x){} J.log.push({y:Y,t:`${e.n} 전입(${r.from})`}); hsfLog(`${e.n} 전입`,1);
  try{ wire('아마',`${r.from} ${e.n}, ${J.n}(으)로 전학`); }catch(x){} return ''; }
/* ---------- practice games ---------- */
function hsqMsNames(S){ const A=areaDef(S.area), c=(A&&A.city)||[S.area], suf=['제일중','중앙중','동중','서중','남중','북중','신흥중','대성중'];
  return [0,1].map(i=>c[Math.floor(hsqU('msC',S.n,hsfMk(),i)*c.length)]+suf[Math.floor(hsqU('msS',S.n,hsfMk(),i)*suf.length)]).filter((x,i,a)=>a.indexOf(x)===i); }
/* this month's opponents: 2 middle schools, 3 high schools (2 same area, 1 other), 2 universities (same area first) */
function hsqPgOpp(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return []; const k=hsfMk(), SL=G.schools||{}, A=areaDef(S.area), out=[];
  const pk=(L,tag,n)=>{ L=L.slice().sort(); const got=[]; for(let i=0;i<n&&L.length;i++)got.push(L.splice(Math.floor(hsqU('opp',J.n,k,tag,i)*L.length),1)[0]); return got; };
  hsqMsNames(S).forEach((n,i)=>out.push({k:'ms',n,lv:Math.round(32+hsqU('msLv',n,G.year)*14),far:0}));
  const same=((A&&A.hs)||[]).filter(n=>SL[n]&&n!==J.n), other=Object.keys(SL).filter(n=>n!==J.n&&!same.includes(n));
  for(const n of pk(same,'hs',2))out.push({k:'hs',n,lv:SL[n].lv||55,far:0}); for(const n of pk(other,'hso',1))out.push({k:'hs',n,lv:SL[n].lv||55,far:1});
  const uS=((A&&A.un)||[]).slice(), uO=AREA.filter(a=>a!==A).flatMap(a=>a.un); for(const n of pk(uS,'un',1))out.push({k:'un',n,lv:amLvOf(n),far:0}); for(const n of pk(uO,'uno',uS.length?1:2))out.push({k:'un',n,lv:amLvOf(n),far:1});
  return out.map((x,i)=>Object.assign(x,{i,cost:Math.round((HSQ_PG[x.k].c+(x.far?1:0))*100)/100})); }
function hsqPgList(){ const J=hsDir(); if(!J)return []; const P=J.pg||(J.pg={L:[]}); P.L=P.L.filter(g=>!g.res||G.day-g.d<90); return P.L; }
function hsqPgMonthN(d){ const o=dobj(d); return hsqPgList().filter(g=>{ const q=dobj(g.d); return q.y===o.y&&q.m===o.m; }).length; }
function hsqPgDay(){ const used=new Set(hsqPgList().filter(g=>!g.res).map(g=>g.d)); for(let d=G.day+3;d<G.day+40;d++){ const w=dobj(d).w; if(w===0||w===6||used.has(d))continue; if(hsqPgMonthN(d)>=HSQ_PG_MAX)continue; return d; } return null; }
function hsqPgWhy(i){ const J=hsDir(); if(!hsfOn())return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; const x=hsqPgOpp()[+i]; if(!x)return '없는 상대입니다.';
  if(hsqPgList().some(g=>!g.res&&g.n===x.n))return '이미 잡힌 상대입니다.'; if(J.bud<x.cost)return `계좌 잔액이 모자랍니다(${hsqWon(x.cost)}).`; if(hsqPgDay()==null)return `한 달 ${HSQ_PG_MAX}경기까지, 평일만 잡을 수 있습니다.`; return ''; }
function hsqPgBook(i){ const w=hsqPgWhy(i); if(w)return w; const J=hsDir(), x=hsqPgOpp()[+i], d=hsqPgDay(); hsdBook('out','pg',x.cost);
  hsqPgList().push({id:J.n+':'+d,d,k:x.k,n:x.n,lv:x.lv,far:x.far,cost:x.cost}); return ''; }
function hsqPgCancel(id){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; const L=hsqPgList(), g=L.find(z=>z.id===id&&!z.res); if(!g)return '없는 경기입니다.'; if(g.d-G.day<2)return '이틀 전부터는 취소할 수 없습니다.';
  L.splice(L.indexOf(g),1); hsdBook('out','pg',-g.cost); return ''; }
const hsqFatB=f=>f<30?0:f<50?1:f<70?2:3;
function hsqFatE(sch){ const J=hsDir(); if(!hsfOn()||sch!==J.n)return 0; return hsqFatB(J.fat||0)*.6; } /* official-game form penalty (amUnit through hsfGameE) */
function hsqPgPlay(J,S,g){ const M=hsfMembers(), D=HSQ_PG[g.k], ours=S.lv||55, p=1/(1+Math.exp(-(ours-g.lv)/8)), win=hsqU('pgW',g.id)<p;
  let a=1+Math.floor(hsqU('pgA',g.id)*7), b=Math.floor(hsqU('pgB',g.id)*6); if(win&&a<=b)a=b+1+Math.floor(hsqU('pgC',g.id)*3); if(!win&&a>=b){ b=a+1+Math.floor(hsqU('pgC',g.id)*3); }
  g.res=[a,b]; const Y=dobj(g.d).y; for(const x of M){ const s=hsqSt(x.id); s.ac=hsqCl(s.ac-1); if(x.k==='e')hsqGt(s,Y,D.g); }
  J.fat=Math.round(clamp((J.fat||0)+D.f,0,100)*10)/10; const PX=J.px&&J.px.y===Y?J.px:(J.px={y:Y,v:0}); PX.v+=D.x+(g.lv>=65?1:0);
  let inj=''; if(M.length&&hsqU('pgI',g.id)<(J.fat||0)/400){ const x=M[Math.floor(hsqU('pgIw',g.id)*M.length)], days=7+Math.floor(hsqU('pgId',g.id)*15); hsfSetOut(x,G.day+days); inj=` · ${x.n} 부상(${days}일)`; }
  hsfLog(`친선경기 ${g.n} ${a>b?'승':'패'} ${a}:${b}${inj}`,a>b?1:0); }
function hsqDaily(o){ const J=hsDir(), S=hsDirSchool();
  if(o.d===1)hsqMonth(o);
  if(o.m===1&&o.d===5&&J.acW!==o.y){ J.acW=o.y; const out=[]; for(const x of hsfMembers()){ const s=J.sq&&J.sq[x.id]; if(s&&s.ac<HSQ_AC_MIN){ hsfSetOut(x,dnum(o.y,4,1)); out.push(x.n); } }
    hsfLog(out.length?`2학기 최저학력 미달 ${out.length}명`:'2학기 최저학력 미달 없음',out.length?-1:0); if(out.length)try{ mail(J.n,`2학기 최저학력 미달 ${out.length}명`,`${out.join(', ')} 선수는 학업 성적이 기준(${HSQ_AC_MIN})에 못 미쳐 3월 말까지 대회에 나갈 수 없습니다. 학업 병행 훈련으로 올릴 수 있습니다.`,{kind:'경력'}); }catch(e){} }
  for(const g of hsqPgList())if(!g.res&&g.d<=G.day)hsqPgPlay(J,S,g);
  for(const r of J.tro||[])if(r.st===-1&&G.day>=r.d+HSQ_REQ_DAYS){ const e=amPipe().L[r.id]; if(e&&e.s===J.n)hsqLeave(r,e); else r.st=0; }
  for(const r of J.tri||[])if(r.st===-1&&G.day>=r.d+HSQ_REQ_DAYS)r.st=0;
  if(J.fat){ J.fat=Math.max(0,Math.round((J.fat-1.5)*10)/10); }
  const fb=hsqFatB(J.fat||0); if(fb!==(J.fatB||0)){ J.fatB=fb; try{ _amRos=null; }catch(e){} } }
/* freshman appeal extras for our school (13e hsdAppeal): director fame, practice-game exposure (this year + half of last year) */
function hsqAppealX(n){ const J=hsDir(); if(!J||J.n!==n||!hsfOn())return null; const P=J.px, v=P?(P.y===G.year?P.v:P.y===G.year-1?P.v/2:0):0;
  return {dir:Math.round(((G.rep??40)-50)/25*100)/100,exp:Math.round(Math.min(.4,v*.04)*100)/100}; }
const hsqScoutPlus=()=>{ const J=hsDir(); const P=J&&J.px; return P&&P.y===G.year?Math.min(3,Math.floor(P.v/3)):0; };
/* pro alumni count per school, memo per day (freshman appeal: 프로 동문) */
let _hsqPro=null;
function hsqProN(n){ if(!_hsqPro||_hsqPro.g!==G||_hsqPro.d!==G.day){ const m={}; for(const p of Object.values(G.players))if(p.school&&p.team!=null&&!p.prospect&&!p.retired)m[p.school]=(m[p.school]||0)+1; _hsqPro={g:G,d:G.day,m}; } return _hsqPro.m[n]||0; }
