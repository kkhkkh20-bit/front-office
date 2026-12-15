/* ===== HS director season life (owner 12-02 "고교 구단이사도 재미있게": 입부생 체크, 훈련, 실제 고교 야구 뉴스·이벤트) =====
   Modeled on the real Korean HS baseball year (game numbers are modest design values, not measured):
   - Training plan (J.tp): 균형 / 기초체력 / 기술 / 실전, normal or hard. One change a month; every month's plan is recorded (J.tpM).
     Jan 1 winter growth (amGrowAll -> hsfTilt): per month +HSF_G on the focused keys, -HSF_G*HSF_X on the other group (zero-sum-ish tilt),
     실전 gives an in-season game boost (amUnit -> hsfGameE, Mar~Aug) and a small growth cost. Hard = x1.6 tilt and an injury risk
     at the next 1st (hashed per player, 3~8 weeks out: e.hOut / p.amHOut, read by amUnit). 균형/normal = what AI coaches do (no tilt, no risk).
   - 입부 테스트 (Jan 2 ~ Feb 28): 5 walk-on applicants from the area (made with amGenEntry under withRng, like 13e's autumn list);
     the director admits up to 3 within the squad cap (hsdSquad 48). 입부생 점검 mail lists the recruited freshmen.
   - Events (mail with buttons; no popups): 학부모 총회 (Feb), 주말리그 개막 (Mar), 프로 스카우트 방문 (May), 최저학력제 기말고사 (Jun),
     에이스 연투 논란 (national tournament semifinal), 운동부 폭력 신고 (rare, fictional, school never named in public wires),
     전국체전 시·도 대표 and result (Oct; every school by the same hashed rule).
   Only while the user runs a program (G.hsDir) and never in world build. No main R() calls: hsfU (rngHash) and withRng only.
   State lives on G.hsDir (tp, tpM, tpMP, wo, ev, evL, inc, acad) and G.hsfCt (전국체전); all created lazily, so no migration is needed. */
const HSF_TP={bal:{n:'균형',d:'성장 기울기 없음. 다른 학교 감독들이 평소 하는 훈련입니다.'},fit:{n:'기초체력',d:'체력·주력·힘이 더 크고 기술 쪽이 조금 덜 자랍니다.'},
  tech:{n:'기술',d:'컨택·선구·수비·구위·제구가 더 크고 체력 쪽이 조금 덜 자랍니다.'},game:{n:'실전',d:'3~8월 경기력이 조금 오르고 겨울 성장은 모든 능력이 조금 줄어듭니다.'}};
const HSF_FIT=['sta','spd','pow'], HSF_TECH=['con','eye','def','stf','ctl'];
const HSF_G=.05, HSF_X=.4, HSF_GAME_G=.02, HSF_HARD=1.6, HSF_GAME_E=1.2, HSF_INJ=.02, HSF_TILT_MAX=1, HSF_WO_N=5, HSF_WO_MAX=3, HSF_SQ_MAX=48;
const hsfU=(...a)=>rngHash('hsf',...a)/4294967296;
function hsfOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!!hsDir()&&!!hsDirSchool(); }
const hsfMk=()=>G.year*12+dobj(G.day).m;
function hsfPlan(){ const J=hsDir(); if(!J)return {f:'bal',h:0}; const t=J.tp; return t&&HSF_TP[t.f]?{f:t.f,h:t.h?1:0}:{f:'bal',h:0}; }
/* month record: tpM {y, m:{month:[f,h]}}; last year's record moves to tpMP on the first write of a new year */
function hsfRec(f,h){ const J=hsDir(); if(!J)return; const y=G.year, m=dobj(G.day).m; if(!J.tpM||J.tpM.y!==y){ if(J.tpM&&J.tpM.y<y)J.tpMP=J.tpM; J.tpM={y,m:{}}; } J.tpM.m[m]=[f,h?1:0]; }
function hsfSetPlan(f,h){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; if(!HSF_TP[f])return '없는 훈련 계획입니다.'; h=h?1:0;
  const P=hsfPlan(); if(P.f===f&&P.h===h)return ''; const k=hsfMk(); if(J.tp&&J.tp.mk===k)return '훈련 계획은 한 달에 한 번 바꿀 수 있습니다.';
  J.tp={f,h,mk:k}; hsfRec(f,h); try{ _amRos=null; }catch(e){} J.log.push({y:G.year,t:`훈련 계획 ${HSF_TP[f].n}${h?'(고강도)':''}`}); return ''; }
function hsfYearRec(y){ const J=hsDir(); if(!J)return null; return J.tpM&&J.tpM.y===y?J.tpM:J.tpMP&&J.tpMP.y===y?J.tpMP:null; }
/* per-key winter tilt from last year's months (memo per day) */
let _hsfTm=null;
function hsfTiltMap(y){ const J=hsDir(); if(!J)return null; const k=J.n+':'+y+':'+G.day; if(_hsfTm&&_hsfTm.g===G&&_hsfTm.k===k)return _hsfTm.v;
  const R0=hsfYearRec(y), T={}; for(const x of HSF_FIT.concat(HSF_TECH))T[x]=0;
  if(R0)for(const m in R0.m){ const [f,h]=R0.m[m], mul=h?HSF_HARD:1; if(f==='fit'||f==='tech'){ const on=f==='fit'?HSF_FIT:HSF_TECH, off=f==='fit'?HSF_TECH:HSF_FIT; for(const x of on)T[x]+=HSF_G*mul; for(const x of off)T[x]-=HSF_G*HSF_X*mul; } else if(f==='game')for(const x in T)T[x]-=HSF_GAME_G*mul; }
  for(const x in T)T[x]=Math.round(clamp(T[x],-HSF_TILT_MAX,HSF_TILT_MAX)*1000)/1000; _hsfTm={g:G,k,v:T}; return T; }
function hsfTilt(e,k){ if(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY>0)return 0; if(!e||e.c||!hsfOn())return 0; const J=hsDir(), q=hsqTilt(e); if(e.s!==J.n)return q; const T=hsfTiltMap(G.year-1); return (T&&T[k]||0)+q; } /* + personal focus / practice games (13h_hs_squad, every school) */
/* in-season game boost (amUnit, production only) */
function hsfGameE(sch,y){ if(!hsfOn()||y!==G.year)return 0; const J=hsDir(), fp=hsqFatE(sch); if(sch!==J.n)return -fp; const m=dobj(G.day).m; if(m<3||m>8)return -fp; const P=hsfPlan(); return Math.round(((P.f==='game'?HSF_GAME_E*(P.h?1.5:1):0)-fp)*100)/100; } /* minus practice-game fatigue (13h_hs_squad) */
/* our current members: pipeline entries (grades 1~2, plus 3 before the cohort turns pro) and senior prospects */
function hsfMembers(){ const J=hsDir(); if(!J)return []; const Y=G.year, out=[]; for(const e of Object.values(amPipe().L))if(!e.c&&e.s===J.n){ const g=amGrade(e,Y); if(g>=1&&g<=3)out.push({k:'e',o:e,id:e.id,n:e.n}); }
  for(const id of G.draftClass||[]){ const p=G.players[id]; if(p&&p.prospect&&!p.college&&p.school===J.n&&p.team==null)out.push({k:'p',o:p,id:p.id,n:p.name}); } return out.sort((a,b)=>String(a.id)<String(b.id)?-1:1); }
const hsfOut=x=>x.k==='e'?(x.o.hOut||0):(x.o.amHOut||0);
function hsfSetOut(x,day){ if(x.k==='e')x.o.hOut=Math.max(x.o.hOut||0,day); else x.o.amHOut=Math.max(x.o.amHOut||0,day); try{ _amRos=null; }catch(e){} }
function hsfLog(t,tone){ const J=hsDir(); if(!J)return; (J.evL=J.evL||[]).unshift({d:G.day,t,tone:tone||0}); if(J.evL.length>24)J.evL.length=24; }
/* ---------- 1st of month: record plan, hard-training injuries for last month ---------- */
function hsfMonth(o){ const J=hsDir(); const key=o.y*12+o.m; if(J.tpk===key)return; J.tpk=key;
  if(J.tpP){ const pl=J.tpP[key], P0=hsfPlan(); if(pl&&HSF_TP[pl[0]]){ J.tp={f:pl[0],h:pl[1]?1:0,mk:-1}; if(P0.f!==J.tp.f||P0.h!==J.tp.h)hsfLog(`연간 계획: ${o.m}월 ${HSF_TP[pl[0]].n}${pl[1]?' 고강도':''}`); } for(const x in J.tpP)if(+x<=key)delete J.tpP[x]; } /* 12-month plan (13i hsfPlanSet): applied on the 1st, mk -1 so this month can still be changed once by hand */
  const P=hsfPlan(); hsfRec(P.f,P.h);
  const pm=o.m===1?12:o.m-1, py=o.m===1?o.y-1:o.y, R0=hsfYearRec(py), last=R0&&R0.m[pm]; if(!last||!last[1])return;
  const p=HSF_INJ*(last[0]==='fit'?.6:1), hurt=[]; for(const x of hsfMembers()){ if(hsfU('inj',J.n,x.id,key)>=p)continue; const days=21+Math.floor(hsfU('injD',J.n,x.id,key)*36); hsfSetOut(x,G.day+days); hurt.push(`${x.n}(${days}일)`); }
  if(hurt.length){ hsfLog(`고강도 훈련 부상 ${hurt.length}명`,-1); try{ mail(J.n,`고강도 훈련 부상 ${hurt.length}명`,`지난달 고강도 ${HSF_TP[last[0]].n} 훈련에서 다친 선수: ${hurt.join(', ')}. 그동안 경기에 나가지 못합니다. 강도를 보통으로 낮추면 부상 위험이 없습니다.`,{kind:'경력'}); }catch(e){} } }
/* ---------- 입부 테스트 (walk-ons, Jan 2 ~ Feb 28) ---------- */
function hsfWo(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return null; const Y=G.year; return J.wo&&J.wo.y===Y?J.wo:null; }
function hsfWoGen(){ const J=hsDir(), S=hsDirSchool(); if(!hsfOn()||!G.unemp)return null; const Y=G.year, m=dobj(G.day).m; if(J.wo&&J.wo.y===Y)return J.wo; if(m>2)return null;
  const qn=hsiWoN(); if(qn===-1)return null; /* intake quota year (13i): wait for the admission choice; places = open quota places (max 3), 3 applicants a place */ const N=qn==null?HSF_WO_N:qn*HSI_WO_PER, mx=qn==null?HSF_WO_MAX:qn;
  if(N<=0){ J.wo={y:Y,L:[],adm:[],q:1,mx:0}; return J.wo; }
  const A=areaDef(S.area); const L=withRng(rngHash('hsfWo',J.n,Y),()=>{ const lv=draftLevelAdj(), out=[]; for(let i=0;i<N+3;i++){ const e=amGenEntry(Y+2,false,lv); e.a=A.k; out.push(e); } return out; })
    .sort((a,b)=>a.pot-b.pot||(String(a.id)<String(b.id)?-1:1)).slice(0,N); /* the weaker part of the cohort tries out as walk-ons; a hidden late bloomer can be among them */
  for(const e of L){ e.s=J.n; e.wo=1; } J.wo={y:Y,L,adm:[],q:qn==null?0:1,mx}; return J.wo; }
function hsfWoEst(e){ const sd=5.5; return {v:Math.round((e.pot-(e.hidT||0)+hn('hsfWoE',e.id)*sd)*10)/10,sd}; }
function hsfWoWhy(id){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; const W=hsfWo(); if(!W||dobj(G.day).m>2)return '입부 테스트는 1~2월에 합니다.';
  const e=W.L.find(x=>String(x.id)===String(id)); if(!e)return '테스트를 본 학생이 아닙니다.'; if(W.adm.includes(e.id))return '이미 입부했습니다.'; if(W.adm.length>=(W.mx??HSF_WO_MAX))return W.q?`입부 티오의 남은 자리(${W.mx}명)를 다 채웠습니다.`:`입부 테스트 합격은 한 해 ${HSF_WO_MAX}명까지입니다.`;
  if(!W.q&&hsdSquad(J.n)>=HSF_SQ_MAX)return `부원이 정원(${HSF_SQ_MAX}명)에 찼습니다.`; return ''; }
function hsfWoAdmit(id){ const w=hsfWoWhy(id); if(w)return w; const J=hsDir(), W=hsfWo(), e0=W.L.find(x=>String(x.id)===String(id)); const U=amPipe(); if(U.L[e0.id])return '이미 있는 선수입니다.';
  const e=Object.assign({},e0); delete e.wo; e.s=J.n; e.gy=G.year+2; U.L[e.id]=e; W.adm.push(e0.id); if(W.q)hsiFill(J.n,G.year); /* the walk-on takes a default member's place (13i) */ try{ _amRos=null; }catch(x){} J.log.push({y:G.year,t:`입부 테스트 ${e.n} 합격`}); return ''; }
/* ---------- events ---------- */
function hsfEv(id){ const J=hsDir(); return J&&J.ev?J.ev[id]||null:null; }
function hsfEvNew(id,o){ const J=hsDir(); J.ev=J.ev||{}; if(J.ev[id])return null; for(const k of Object.keys(J.ev))if(J.ev[k].y<G.year-1)delete J.ev[k]; return J.ev[id]=Object.assign({id,y:G.year,d:G.day,c:-1},o); }
function hsfEvPending(){ const J=hsDir(); if(!J||!J.ev)return []; return Object.values(J.ev).filter(x=>x.c===-1&&x.y===G.year&&HSF_EVT[x.k]); }
const HSF_EVT={
  pa:{t:'학부모 총회',o:[['회계 공개 설명회','설명회 비용 50만 원, 학부모 불만 -5'],['서면 보고','불만 +2 (회비 55만 원 이상이면 +4)']]},
  ac:{t:'최저학력제 기말고사',o:[['보충 수업 우선','6월 훈련이 균형으로 바뀌고 불만 -2'],['훈련 우선','선수마다 5% 확률로 7~8월 대회 출전 제한']]},
  ace:{t:'에이스 연투 논란',o:[['에이스 휴식','이틀 등판 금지, 불만 -3, 부상 경향 조금 ↓'],['감독 판단','그대로 둠. 연투하면 혹사 기사가 날 수 있음']]},
  inc:{t:'운동부 폭력 신고',o:[['즉시 신고·징계','명성 -1, 불만 +4, 관련 부원 30일 출전 정지'],['내부 처리','절반 확률로 알려지면 명성 -4, 불만 +12, 감독 직무 정지']]}
};
function hsfAsk(id,k,body){ const J=hsDir(); const E=HSF_EVT[k]; try{ mail(J.n,E.t,body+'\n\n'+E.o.map((x,i)=>`${i===0?'①':'②'} ${x[0]}: ${x[1]}`).join('\n'),{kind:'경력',imp:k==='inc',acts:E.o.map((x,i)=>({l:x[0],a:'hsfAns',v:id+':'+i}))}); }catch(e){} }
function hsfAns(id,i){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; const E=hsfEv(id); if(!E)return '지난 일입니다.'; if(E.c!==-1)return '이미 정했습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.';
  i=+i; if(i!==0&&i!==1)return ''; const R=HSF_RES[E.k]; if(!R)return ''; const w=R(E,i,J,S); if(w)return w; E.c=i; hsfLog(`${HSF_EVT[E.k].t}: ${HSF_EVT[E.k].o[i][0]}`); return ''; }
const hsfDis=v=>{ const J=hsDir(); J.dis=Math.round(clamp((J.dis??30)+v,0,100)); };
const hsfRep=v=>{ G.rep=clamp((G.rep??40)+v,0,100); };
const HSF_RES={
  pa(E,i,J){ if(i===0){ if(J.bud<.5)return '계좌 잔액이 모자랍니다(50만 원).'; hsdBook('out','ops',.5); hsfDis(-5); } else hsfDis((J.fee||45)>=55?4:2); return ''; },
  ac(E,i,J){ if(i===0){ hsfRec('bal',0); if(J.tp)J.tp={f:'bal',h:0,mk:hsfMk()}; hsfDis(-2); for(const x of hsfMembers()){ const s=hsqSt(x.id); s.ac=Math.round(clamp(s.ac+8,0,100)); } /* 보충 수업: 학업 +8 (13h) */ try{ _amRos=null; }catch(e){} } return ''; }, /* 훈련 우선 is resolved on Jul 1 */
  ace(E,i,J){ if(i===0){ const L=G.amL; if(!L||L.y!==G.year)return '대회가 끝났습니다.'; const T=L.tour&&L.tour[E.tk]; if(!T||T.ch)return '대회가 끝났습니다.';
      L.rest=L.rest||{}; const x=L.rest[E.ace]; L.rest[E.ace]=[Math.max(x?x[0]:0,G.day+3),x?x[1]:G.day-9,0]; hsfDis(-3);
      const m=hsfMembers().find(z=>String(z.id)===String(E.ace)); if(m&&m.k==='e'&&m.o.inj!=null)m.o.inj=Math.round(Math.max(.01,m.o.inj-.01)*10000)/10000;
      try{ wire('아마',`${J.n}, ${T.n} 4강 앞두고 에이스 ${E.an} 휴식 결정`); }catch(e){} } return ''; },
  inc(E,i,J,S){ if(i===0)hsfIncReport(E,J,S); else E.leak=G.day+20; return ''; }
};
function hsfIncReport(E,J,S){ hsfRep(-1); hsfDis(4); const M=hsfMembers().filter(x=>x.k==='e'); if(M.length){ const x=M[Math.floor(hsfU('incP',J.n,E.y)*M.length)]; hsqBan(x,G.day+30); }
  J.log.push({y:G.year,t:'부원 간 폭력 신고 · 징계'}); try{ wire('아마','고교 야구부 부원 간 폭력 신고… 학교 측 즉시 징계·재발 방지 교육'); }catch(e){} }
/* daily (end of hsDirDaily) */
function hsfDaily(o){ if(!hsfOn()||!o)return; const J=hsDir(), S=hsDirSchool(), Y=o.y;
  if(o.d===1)hsfMonth(o); try{ hsiDaily(o); }catch(e){ console.error(e); } /* intake choice deadline (13i) */
  if(o.m<=2&&!(J.wo&&J.wo.y===Y)&&(o.m>1||o.d>=2)){ const W=hsfWoGen(); if(W){ const fr=Object.values(amPipe().L).filter(e=>!e.c&&e.s===J.n&&e.gy===Y+2);
      const nm=`올해 신입생 ${fr.length}명${fr.length?`: ${fr.slice(0,8).map(e=>`${e.n}(${e.P?'투수':POSK[e.pos]||e.pos})`).join(', ')}${fr.length>8?' 외':''}`:''}.`;
      try{ mail(J.n,`${Y} 입부생 점검 · 입부 테스트`,W.q?`${nm} 입부 티오는 ${HSI_Q}명입니다.\n${W.mx?`입부 테스트에 ${W.L.length}명이 지원했습니다. 남은 자리 가운데 ${W.mx}명까지 2월 말까지 받을 수 있고, 그래도 빈 자리는 일반 입부생으로 채웁니다.`:'티오가 다 차서 입부 테스트는 열지 않습니다.'} 고교·대학 › 내 학교 › 영입.`:`${nm}\n입부 테스트에 ${W.L.length}명이 지원했습니다. 2월 말까지 ${HSF_WO_MAX}명 안에서 받을 수 있습니다(정원 ${HSF_SQ_MAX}명). 고교·대학 › 내 학교 › 영입.`,{kind:'경력'}); }catch(e){} } }
  if(o.m===2&&o.d===10&&!hsfEv('pa'+Y)){ hsfEvNew('pa'+Y,{k:'pa'}); hsfAsk('pa'+Y,'pa',`새 학년 학부모 총회입니다. 회비 월 ${J.fee}만 원, 계좌 ${money(Math.round(J.bud))}, 학부모 불만 ${J.dis}. 회계를 어떻게 알릴까요? 답하지 않으면 서면 보고로 갈음합니다.`); }
  if(o.m===2&&o.d===28){ const E=hsfEv('pa'+Y); if(E&&E.c===-1){ HSF_RES.pa(E,1,J); E.c=1; hsfLog('학부모 총회: 서면 보고'); } }
  if(o.m===3&&o.d===1){ try{ wire('아마',`${Y} 고교야구 주말리그 전반기 개막… 학업과 병행하는 주말 경기`); }catch(e){} hsfIncRoll(J,Y); }
  if(o.m===5&&o.d===20&&!hsfEv('sc'+Y))hsfScouts(J,Y);
  if(o.m===6&&o.d===10&&!hsfEv('ac'+Y)){ hsfEvNew('ac'+Y,{k:'ac'}); hsfAsk('ac'+Y,'ac',`기말고사를 앞두고 있습니다. 최저학력 기준에 못 미친 학생은 다음 학기 대회 출전이 제한됩니다. 6월을 어떻게 쓸까요? 답하지 않으면 훈련 우선입니다.`); }
  if(o.m===7&&o.d===1){ const E=hsfEv('ac'+Y); if(E&&!E.done){ E.done=1; if(E.c!==0){ if(E.c===-1)E.c=1; const out=[]; for(const x of hsfMembers())if(hsfU('acad',J.n,x.id,Y)<.05){ /* 학업 scores are checked on Jun 30 (13h hsqAcCheck, review 12-06) */ hsqBan(x,dnum(Y,9,1)); out.push(x.n); }
      hsfLog(out.length?`최저학력 미달 ${out.length}명 출전 제한`:'최저학력 미달 없음',out.length?-1:0); if(out.length)try{ mail(J.n,`최저학력 미달 ${out.length}명`,`${out.join(', ')} 선수는 최저학력 기준에 못 미쳐 8월 말까지 대회에 나갈 수 없습니다.`,{kind:'경력'}); }catch(e){} } } }
  hsfAceDaily(J,Y); hsfIncDaily(J,S,Y); hsfCtDaily(o); try{ hsqDaily(o); }catch(e){ console.error(e); } } /* squad, transfers, practice games (13h_hs_squad) */
/* ---------- 프로 스카우트 방문 (May 20, news only) ---------- */
function hsfScouts(J,Y){ hsfEvNew('sc'+Y,{k:'sc',c:0}); const P=(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&!p.college&&p.team==null);
  const ours=P.filter(p=>p.school===J.n).sort((a,b)=>(b.pot||0)-(a.pot||0)||a.id-b.id)[0]; if(!ours)return; const rk=P.filter(p=>(p.pot||0)>(ours.pot||0)).length+1;
  const n=Math.min(G.teams.length,(rk<=10?G.teams.length:rk<=30?6+Math.floor(hsfU('scN',J.n,Y)*3):2+Math.floor(hsfU('scN',J.n,Y)*3))+hsqScoutPlus()); /* + practice-game exposure (13h) */
  hsfLog(`프로 스카우트 ${n}개 구단 방문(${ours.name})`,1); try{ wire('아마',`${J.n} ${ours.name} 보러 ${n>=G.teams.length?'전 구단':n+'개 구단'} 스카우트 집결`); }catch(e){}
  try{ mail(J.n,`프로 스카우트 ${n}개 구단 방문`,`${ours.name}의 연습경기에 ${n}개 구단 스카우트가 찾아왔습니다. 스카우트들은 고3 가운데 ${hsfScoutBand(J,Y,rk)} 정도로 본다고 합니다. 지명 결과는 9월 드래프트에서 나옵니다.`,{kind:'경력'}); }catch(e){} }
/* review 12-05h: the visit mail showed the exact hidden potential rank. Scouts' estimate instead: hashed error (about ±35% of the rank, ±2), shown as a range */
function hsfScoutBand(J,Y,rk){ const e=hsfU('scE1',J.n,Y)+hsfU('scE2',J.n,Y)-1, est=Math.max(1,Math.round(rk*(1+.35*e)+2*e)), sp=Math.max(2,Math.round(est*.3)), lo=Math.max(1,est-sp), hi=est+sp;
  return lo<=1?`잠재력 상위 ${hi}명 안`:`잠재력 ${lo}~${hi}번째`; }
/* ---------- 에이스 연투 논란 (national tournament, our school in the last four) ---------- */
function hsfAce(J){ const R0=amRosters(G.year)[J.n]; if(!R0||!R0.P.length)return null; return R0.P.filter(u=>u.kind!=='f').sort((a,b)=>b.sv-a.sv||(String(a.id)<String(b.id)?-1:1))[0]||null; }
function hsfAceDaily(J,Y){ const L=G.amL; if(!L||L.y!==Y||!L.tour)return; for(const k in L.tour){ if(amCollegeCup(k))continue; const T=L.tour[k]; if(!T)continue; const id='ace'+Y+k, E=hsfEv(id);
    if(!E&&!T.ch&&(T.cur||[]).includes(J.n)&&(T.cur||[]).length<=4&&(T.cur||[]).length>=2){ const u=hsfAce(J); if(!u)continue; hsfEvNew(id,{k:'ace',tk:k,ace:u.id,an:u.src.n||u.src.name});
      hsfAsk(id,'ace',`${T.n} 4강입니다. 에이스 ${u.src.n||u.src.name}가 이번 대회에서 많이 던졌습니다. 투구 수 제한은 지키고 있지만 연투를 두고 말이 나옵니다. 남은 경기에서 어떻게 할까요?`); continue; }
    if(E&&!E.done&&T.ch){ E.done=1; if(E.c===-1)E.c=1; if(E.c===1){ const x=(L.rest||{})[E.ace]; const heavy=!!x&&x[1]>=G.day-3; if(heavy&&hsfU('aceN',J.n,id)<.5){ hsfDis(4); hsfLog(`${T.n} 에이스 연투 혹사 논란`,-1); try{ wire('아마',`${T.n} 결승권 고교 에이스 연투… 혹사 논란 다시`); }catch(e){} } } } } }
/* ---------- 운동부 폭력 신고 (rare; fictional; the school is never named in public wires) ---------- */
function hsfIncRoll(J,Y){ if(J.inc&&J.inc.y===Y)return; const p=Math.max(.01,.035-.006*(J.ast||0)); J.inc={y:Y,m:hsfU('incY',J.n,Y)<p?4+Math.floor(hsfU('incM',J.n,Y)*8):0}; } /* more assistant coaches = more supervision */
function hsfIncDaily(J,S,Y){ const I=J.inc; if(!I||I.y!==Y)return; const o=dobj(G.day), id='inc'+Y;
  if(I.m&&o.m===I.m&&o.d===15&&!hsfEv(id)){ hsfEvNew(id,{k:'inc'}); hsfAsk(id,'inc','야구부 안에서 선배가 후배를 때렸다는 신고가 학교에 들어왔습니다. 7일 안에 정하지 않으면 학교가 규정대로 신고·징계합니다.'); }
  const E=hsfEv(id); if(!E)return;
  if(E.c===-1&&G.day>=E.d+7){ E.c=0; hsfIncReport(E,J,S); hsfLog('운동부 폭력 신고: 규정대로 신고·징계',-1); }
  if(E.c===1&&E.leak&&G.day>=E.leak&&!E.done){ E.done=1; if(hsfU('incL',J.n,Y)<.5){ hsfRep(-4); hsfDis(12); J.log.push({y:Y,t:'폭력 은폐 의혹 · 감독 직무 정지'}); hsfLog('내부 처리가 알려져 감독 직무 정지',-1);
      try{ wire('아마','고교 야구부 폭력 은폐 의혹… 교육청 감사, 감독 직무 정지'); }catch(e){} try{ hsdInterim(S,'직무 정지'); }catch(e){}
      try{ mail(J.n,'폭력 은폐 의혹: 감독 직무 정지',`내부에서 덮은 일이 알려졌습니다. 교육청 감사가 시작됐고 감독이 직무 정지됐습니다. 명성 -4, 학부모 불만 +12.`,{kind:'경력',imp:true}); }catch(e){} }
    else hsfLog('내부 처리한 일이 조용히 지나감'); } }
/* ---------- 전국체전 고등부 (Oct): one representative per area by this season's national ranking, hashed result weighted by strength ---------- */
function hsfCtReps(Y){ const SL=G.schools||{}, L=G.amL&&G.amL.y===Y?G.amL:null, rk={}; if(L)amRankCalc(L).forEach((x,i)=>rk[x.n]=i);
  const out=[]; for(const a of AREA){ const c=a.hs.filter(n=>SL[n]).sort((x,y)=>((rk[x]??999)-(rk[y]??999))||((SL[y].lv||0)-(SL[x].lv||0))||(x<y?-1:1))[0]; if(c)out.push({a:a.k,n:c}); } return out; }
function hsfCtDaily(o){ const J=hsDir(), Y=o.y; if(o.m!==10)return; const C=G.hsfCt&&G.hsfCt.y===Y?G.hsfCt:null;
  if(o.d===1&&!C){ const reps=hsfCtReps(Y); G.hsfCt={y:Y,reps,w:null}; const me=reps.find(x=>x.n===J.n);
    try{ wire('아마',`전국체전 고등부 야구 시·도 대표 ${reps.length}개교 확정${me?` · ${J.n}(${me.a})`:''}`); }catch(e){}
    if(me){ hsfLog(`전국체전 ${me.a} 대표`,1); try{ mail(J.n,'전국체전 시·도 대표','올해 전국 랭킹으로 우리 학교가 지역 대표로 전국체전 고등부 야구에 나갑니다. 결과는 10월 20일 무렵입니다.',{kind:'경력'}); }catch(e){} } return; }
  if(o.d===20&&C&&!C.w&&C.reps.length){ const SL=G.schools||{}, ex=C.reps.map(x=>Math.exp(((SL[x.n]&&SL[x.n].lv)||50)/6)), s=ex.reduce((a,b)=>a+b,0); let u=hsfU('ct',Y)*s, w=C.reps[C.reps.length-1].n;
    for(let i=0;i<C.reps.length;i++){ u-=ex[i]; if(u<=0){ w=C.reps[i].n; break; } } C.w=w; try{ wire('아마',`전국체전 고등부 야구 금메달 ${w}`); }catch(e){}
    if(w===J.n){ hsfRep(2); J.cr[Y+':체전']=2; J.log.push({y:Y,t:'전국체전 금메달'}); hsfLog('전국체전 금메달',1); try{ mail(J.n,'전국체전 금메달','전국체전 고등부 야구에서 금메달을 땄습니다. 명성 +2. 학부모 불만과 감독 재계약 요구에 우승처럼 들어갑니다.',{kind:'경력'}); }catch(e){} }
    else if(C.reps.some(x=>x.n===J.n))hsfLog(`전국체전 금메달 ${w}`); } }
