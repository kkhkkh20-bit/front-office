/* ===== Freshman recruiting (입부 영입) and transfers for the HS director (owner 12-02) =====
   The real freshman cohort is created by amGenCohort on Jan 1 with the main RNG, so it cannot be shown in autumn.
   Instead, from Sep 1 the director's area gets its own middle-school 3rd-year list made with the same generator (amGenEntry) under withRng(rngHash):
   main R() is untouched. On Jan 1 (hsdEnroll, right after amGenCohort) the real new entries of that one area are replaced by this list,
   each going to the school he chose. If the user is not a director (or quits before Jan 1) nothing is replaced: the cohort is identical to main.
   - Each kid has a natural school (amPickSchool, as main), one rival school pitching him, and a hidden priority (playing time / facilities / track record / fee / coach) that a visit reveals.
   - Appeal (same formula for every school): playing time at his position, facilities, coach fame, drafted alumni, strength, fee; ours adds visits (max 3 each, 4 a month) and a fee waiver (50% off, max 3 a year), minus parent discontent (QC 12-18 #5: our school is scored once, with the discontent, also when it is the kid's natural school).
   - Dec 31: softmax over {natural, rival, us if we pitched} with a hashed draw. Cash inducements do not exist.
   - Transfers (any month, max 2 a year, uses a visit): grade 1~2 players stuck behind others at their school. Approved -> ineligible for 6 months (trO); schools founded within 1 year are exempt (none exist now). */
const HSD_MSW={play:'출전 기회',fac:'시설',track:'프로 진출 실적',fee:'회비 부담',coach:'감독'};
const hsdGrp=e=>e.P?'P':e.pos==='C'?'C':['1B','2B','3B','SS'].includes(e.pos)?'IF':'OF';
/* upperclassmen at the same position group next year (grades 1~2 now) */
function hsdDepth(n,e,Y){ Y=Y??G.year; const g=hsdGrp(e); let d=0; for(const x of Object.values(amPipe().L))if(x!==e&&x.id!==e.id&&!x.c&&x.s===n&&(x.gy===Y+1||x.gy===Y+2)&&hsdGrp(x)===g)d++; return d; }
const schAppealFee=n=>{ const J=hsDir(); if(J&&J.n===n){ const M=J.lg&&J.lg.y===G.year?J.lg.m:{}; const f=[9,10,11,12].map(m=>M[m]&&M[m].f).filter(x=>x>0); return f.length?f.reduce((a,b)=>a+b,0)/f.length:(J.fee||45); } const S=(G.schools||{})[n], fall=S?.hso?.fall, f=fall?.y===G.year?Object.values(fall.m):[]; return f.length?sum(f)/f.length:S?schFeeOf(S):45; }; /* recruiting uses the fee actually charged Sep~Dec */
function hsdAppeal(n,e,o){ o=o||{}; const S=(G.schools||{})[n]; if(!S)return {tot:-9,p:{}}; const Y=o.Y??G.year, d=hsdDepth(n,e,Y);
  const p={play:clamp((e.P?1.2-d*.4:1.2-d*.6),-1.5,1.2),fac:Math.round((schFacSum(S,'pf')-1)*100)/100,coach:S.coach?((S.coach.rep||50)-55)/20:0,track:Math.min(1.5,hsdDrafted(n,3)*.4)-.4,lv:((S.lv||55)-55)/15,pres:o.neutralPrestige?0:(hsPrestige(n)-45)/20,fee:(45-schAppealFee(n))/12};
  { const pr=amRvPride(n); if(pr)p.rvp=pr*AMRV_HSD; }
  { const a=hsqProN(n); if(a)p.alum=Math.round(Math.min(.8,a*.04)*100)/100; const X=hsqAppealX(n); if(X){ if(X.dir!=null)p.dir=X.dir; if(X.exp)p.exp=X.exp; } } /* phase 2 (13h): pro alumni and practice-game exposure for every school; director fame for the school that has a director */ /* school pride from last season's rival games (13g_am_rival), every school alike */
  if(o.off)p.fee+=.8; if(e.w&&p[e.w]!=null)p[e.w]*=2; let tot=0; for(const k in p)tot+=p[k];
  if(o.nat)tot+=1.2; if(o.vis)tot+=[0,.7,1.1,1.35][Math.min(3,o.vis)]; if(o.dis!=null)tot-=clamp((o.dis-30)/30,-1,1.5); if(o.rv)tot+=o.rv;
  return {tot:Math.round(tot*100)/100,p}; }
/* the autumn list for the director's area (made once, Sep~Dec) */
function hsdMs(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||WORLD_BUILD>0)return null; const Y=G.year; if(J.ms&&J.ms.y===Y)return J.ms; if(dobj(G.day).m<9||!G.unemp)return null;
  const A=areaDef(S.area), tot=AREA.reduce((s,a)=>s+a.w,0), n=Math.max(4,Math.round(AM_NH()*A.w/tot));
  const L=withRng(rngHash('hsdMs',J.n,Y),()=>{ const lv=draftLevelAdj(), out=[]; for(let i=0;i<n;i++){ const e=amGenEntry(Y+3,false,lv); e.a=A.k; e.s=amPickSchool(A,false,e.pot); out.push(e); } return out; });
  for(const e of L){ e.nat=e.s; const others=A.hs.filter(x=>x!==e.nat&&x!==J.n&&G.schools[x]).map(x=>({x,v:hsdAppeal(x,e,{Y}).tot+u01('hsdRv',e.id+':'+x)})).sort((a,b)=>b.v-a.v||(a.x<b.x?-1:1));
    e.rv=others.length?others[0].x:null; e.rvE=Math.round(u01('hsdRe',e.id)*90)/100; e.w=Object.keys(HSD_MSW)[Math.floor(u01('hsdW',e.id)*5)]; e.v=0; }
  J.ms={y:Y,a:A.k,L,vm:{},off:0}; return J.ms; }
const hsdMsE=id=>{ const M=hsDir()&&hsDir().ms; return M?M.L.find(e=>String(e.id)===String(id))||null:null; };
/* director's estimate of a kid: wide at first, narrows with visits */
function hsdMsEst(e){ const sd=9/(1+(e.v||0)*.6); return {v:Math.round((e.pot-(e.hidT||0)+hn('hsdE',e.id)*sd)*10)/10,sd:Math.round(sd*10)/10}; }
function hsdVisLeft(){ const J=hsDir(); if(!J)return 0; const k=G.year*12+dobj(G.day).m; J.vm=J.vm||{}; for(const x in J.vm)if(+x<k)delete J.vm[x]; return Math.max(0,HSD_VIS-(J.vm[k]||0)); }
const hsdVisUse=()=>{ const J=hsDir(), k=G.year*12+dobj(G.day).m; J.vm=J.vm||{}; J.vm[k]=(J.vm[k]||0)+1; };
/* our appeal vs the kid's other options and the resulting odds (shown on screen; the Dec 31 draw uses the same) */
/* review9 12-12: school prestige already chose the natural school (amPickSchool, hs5RecruitWeight), the same draw every area gets; the final
   choice here compares the natural, rival and our school without prestige again (it was counted twice in the director's area only).
   Visits and the fee waiver stay our school's own terms. neutralPrestige is kept for old callers and changes nothing now. */
function hsdMsOdds(e,neutralPrestige=false){ const J=hsDir(); if(!J)return null; const M=J.ms, Y=M?M.y:G.year; const C={};
  const add=(n,o)=>{ if(!n||!(G.schools||{})[n])return; const a=hsdAppeal(n,e,Object.assign({Y,nat:n===e.nat,neutralPrestige:true},o)); C[n]=Math.max(C[n]??-99,a.tot); };
  if(e.nat!==J.n)add(e.nat,{}); add(e.rv,{rv:e.rvE+Math.min(.3,(e.v||0)*.1)}); /* phase 2: the rival school answers our visits */ if(e.v>0||e.off||e.nat===J.n)add(J.n,{vis:e.v,off:!!e.off,dis:J.dis});
  const ks=Object.keys(C).sort(), ex=ks.map(k=>Math.exp(C[k])), s=ex.reduce((a,b)=>a+b,0); const out={}; ks.forEach((k,i)=>out[k]=ex[i]/s); return out; }
function hsdMsVisit(id){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; const M=hsdMs(); if(!M)return '9월부터 영입할 수 있습니다.'; if(M.dec)return '올해 영입은 끝났습니다.';
  const e=hsdMsE(id); if(!e)return '없는 선수입니다.'; if(e.v>=3)return '이미 세 번 만났습니다.'; if(!hsdVisLeft())return `이번 달 방문(${HSD_VIS}번)을 다 썼습니다.`; hsdVisUse(); e.v++; return ''; }
function hsdMsOffer(id){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; const M=hsdMs(); if(!M)return '9월부터 영입할 수 있습니다.'; if(M.dec)return '올해 영입은 끝났습니다.';
  const e=hsdMsE(id); if(!e)return '없는 선수입니다.'; if(e.off){ e.off=0; M.off--; return ''; } if(M.off>=3)return '회비 감면은 한 해 3명까지입니다.'; e.off=1; M.off++; return ''; }
/* Use the same normalized odds as the UI and a uniform draw on the recruit's own stream. */
function hsdMsChoice(odds,id,y){
  let roll=withRng(rngHash('hs5MsD',id,y),()=>R()), last;
  for(const [name,pr] of Object.entries(odds)){
    last=name;
    roll-=pr;
    if(roll<0)return name;
  }
  return last;
}
/* Dec 31: decisions + result mail. QC 12-18 #1: Jan 1 (hsdEnroll) decides a list left open on Dec 31 for its own year Y, with the same hashed draw key. */
function hsdMsDecide(Y){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return 0; const M=J.ms; Y=Y??G.year; if(!M||M.y!==Y||M.dec)return 0; M.dec=1; let ours=[];
  for(const e of M.L){
    e.dec=hsdMsChoice(hsdMsOdds(e),e.id,M.y);
    if(e.dec===J.n)ours.push(e);
  }
  const top=M.L.slice().sort((a,b)=>b.pot-a.pot).slice(0,3).filter(e=>e.dec&&e.dec!==J.n&&(e.v>0||e.off));
  try{ mail(S.n,`${M.y+1} 신입생 영입 결과`,ours.length?`${ours.length}명이 우리 학교로 옵니다: ${ours.map(e=>`${e.n}(${e.P?'투수':POSK[e.pos]||e.pos})`).join(', ')}.${top.length?` 놓친 선수: ${top.map(e=>e.n+'→'+e.dec).join(', ')}.`:''}`:'올해는 우리 학교를 고른 중학생이 없습니다. 방문과 출전 기회·시설·회비가 결정에 들어갑니다.',{kind:'경력'}); }catch(e){}
  if(ours.length)J.log.push({y:M.y,t:`신입생 ${ours.length}명 영입`}); return ours.length; }
/* Jan 1 (amYearStart after amGenCohort): the director's area cohort becomes the autumn list with the chosen schools */
function hsdEnroll(Y){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||WORLD_BUILD>0||!G.unemp)return []; const M=J.ms; if(!M||M.y!==Y-1||M.done)return []; if(!M.dec)hsdMsDecide(Y-1); M.done=1;
  const U=amPipe(); for(const id of Object.keys(U.L)){ const e=U.L[id]; if(!e.c&&e.gy===Y+2&&e.a===M.a)delete U.L[id]; }
  const got=[]; for(const e0 of M.L){ const e=Object.assign({},e0); for(const k of ['nat','rv','rvE','w','v','off','dec'])delete e[k]; e.s=e0.dec||e0.nat; e.gy=Y+2; U.L[e.id]=e; if(e.s===J.n){ got.push(e); if(e0.off)(J.wv=J.wv||[]).push({id:e.id,y1:e.gy}); } }
  try{ _amRos=null; }catch(e){} J.msH={y:Y,n:got.length}; J.ms=null; return got; }
/* ---------- transfers ---------- */
const schNewTeam=S=>!!S&&S.est!=null&&G.day-S.est<365; /* exemption for programs founded within a year (no such school yet) */
function hsdTrList(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return []; const Y=G.year, A=areaDef(S.area);
  const L=Object.values(amPipe().L).filter(e=>!e.c&&e.s!==J.n&&A.hs.includes(e.s)&&(e.gy===Y+1||e.gy===Y+2)&&!e.trO&&hsdDepth(e.s,e,Y)>=2); /* stuck behind 2+ teammates at his position group */
  return L.map(e=>({e,est:amEstU(e,G.user)})).sort((a,b)=>b.est.v-a.est.v||(a.e.id<b.e.id?-1:1)).slice(0,8); }
function hsdTrOdds(e){ const J=hsDir(); if(!J)return 0; const us=hsdAppeal(J.n,e,{dis:J.dis}).tot, them=hsdAppeal(e.s,e,{nat:true}).tot; return Math.round(clamp(.15+(us-them)*.12,.05,.55)*100)/100; }
function hsdTransfer(id){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; const e=amPipe().L[id]; if(!e||!hsdTrList().some(x=>x.e===e))return '전학 대상이 아닙니다.';
  if(e.trA===G.year)return '올해 이미 설득했다가 거절당했습니다.'; const T=J.trY&&J.trY.y===G.year?J.trY:(J.trY={y:G.year,n:0}); if(T.n>=2)return '전학 영입은 한 해 2명까지입니다.'; if(!hsqInLeft(J.n))return `전입은 한 해 ${HSQ_IN_MAX}명까지입니다(전입 문의 포함).`; if(!hsqRoom(J.n))return `부원이 정원(${HSQ_SQ_MAX}명)에 찼습니다.`; if(!hsdVisLeft())return `이번 달 방문(${HSD_VIS}번)을 다 썼습니다.`;
  hsdVisUse(); const p=hsdTrOdds(e); if(u01('hsdTr',e.id+':'+G.year)>=p){ e.trA=G.year; return `${e.n} 설득 실패(확률 ${Math.round(p*100)}%).`; }
  const from=e.s; T.n++; hsqDoMove(e,from,J.n); J.log.push({y:G.year,t:`${e.n} 전학(${from})`}); return ''; } /* review 12-06: one move path (13h hsqDoMove): shared yearly slots, sit-out rule for every school */
