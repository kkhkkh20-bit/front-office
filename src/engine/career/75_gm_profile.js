/* ===== 단장 프로필: 행동으로 만들어지는 스타일 =====
 단장이 실제로 한 일(트레이드·언론 플레이·인터뷰·FA·감독 교체·외국인 교체·업무 위임·영입한 선수 나이)을 기록해
 '트레이드를 자주 한다', '언론 플레이를 즐긴다', '유망주를 선호한다' 같은 스타일과 별명을 붙인다. 다른 구단 단장도 같은 방식으로 기록한다.
 기록은 단장 개인을 따라간다(구단을 옮겨도 이어진다). */
function meInit(){ G.me=G.me||{pp:0,iv:0,ivSkip:0,fa:0,faBig:0,faAmt:0,mgrFire:0,fRep:0,since:G.gmSince??G.year}; return G.me; }
/* 단장 기본 정보(새 게임에서 직접 정한다): 이름·나이·출신·얼굴 */
/* GM backgrounds (owner 12-08 단장 생성: 선수 출신 스타·1군·백업, 프런트, 전력분석, 스카우트, 에이전트, 기자·해설). Keys of older saves
   (player, scout, data, corp) keep their old effects; a save never re-applies them (bgDone). */
const GM_BG={star:'스타 선수 출신',player:'1군 선수 출신',backup:'백업 선수 출신',corp:'구단 프런트 출신',data:'전력분석 출신',scout:'스카우트 출신',agent:'에이전트 출신',press:'기자·해설 출신'};
/* 출신에 따른 작은 차이: 처음 취임할 때 한 번(선수 출신의 감독 관계는 감독을 선임할 때마다) */
const GM_BGD={star:'팬과 언론의 관심이 크고 감독과 쉽게 가까워지지만, 구단주는 이름값보다 성과를 먼저 봅니다',player:'새 감독과 쉽게 가까워지고, 처음부터 팬들이 호의적입니다',backup:'감독·현장과 말이 잘 통하고, 구단주가 성실함을 조금 높이 삽니다',corp:'구단주가 처음부터 꽤 신뢰하는 상태로 시작',data:'언론이 호의적이고, 전력분석원들이 잘 따르는 상태로 시작',scout:'다른 구단 단장들과 친분이 있는 상태로 시작',agent:'에이전트들과 친분이 있어 계약 협상이 조금 수월하지만, 구단주가 조금 경계합니다',press:'언론이 우호적이고 팬들에게도 익숙한 얼굴이지만, 구단주는 운영 경험을 지켜봅니다'};
/* starting deltas (user club only, once, no RNG): fan/press mood, owner trust, manager relation (also at every hire), other GMs, analysts' loyalty, agents' relation with our club */
const GM_BGX={star:{fan:6,press:3,trust:-5,mgr:5},player:{fan:3,mgr:5},backup:{trust:2,mgr:8},corp:{trust:5},data:{press:3,ana:10},scout:{gms:5},agent:{trust:-3,ag:8},press:{press:6,fan:2,trust:-2}};
function gmBgMgr(){ const P=G&&G.gmP; return P&&!G.unemp&&GM_BGX[P.bg]?GM_BGX[P.bg].mgr||0:0; }
function gmBgApply(){ const P=G.gmP; if(!P||P.bgDone)return; P.bgDone=true; gmBgFx(GM_BGX[P.bg]||{}); }
/* one background effect on the current club (12-19: also the 해외 연수 bonus, 07c unempStudyApply) */
function gmBgFx(X){ try{ prInit(); const t=team(G.user);
  if(X.fan)G.pr.fan=clamp(G.pr.fan+X.fan,0,100); if(X.press)G.pr.press=clamp(G.pr.press+X.press,0,100); if(X.trust)t.trust=clamp((t.trust??55)+X.trust,0,100);
  if(X.mgr){ const m=G.mgr[G.user]; if(m&&!m.interim)m.rel=clamp(m.rel+X.mgr,0,100); }
  if(X.gms)for(const o of G.teams)if(o.id!==G.user)o.rel=clamp((o.rel??50)+X.gms,0,100);
  if(X.ana)for(const a of (typeof anaList==='function'?anaList():[]))a.loy=clamp((a.loy??50)+X.ana,0,100);
  if(X.ag)for(const ag of (G.agents||[])){ const R0=agRels(ag); R0[G.user]=clamp((R0[G.user]??50)+X.ag,0,100); } }catch(e){} }
/* new-game preview of the starting values (base = the club's values before the background) and the owner's stance in one line */
function gmBgStance(trust){ return trust>=60?'구단주는 처음부터 운영을 믿고 맡길 생각입니다.':trust>=53?'구단은 시간을 두고 운영을 지켜볼 생각입니다.':'구단주는 이름값보다 첫 시즌 결과를 먼저 보겠다는 입장입니다.'; }
function gmBgPreview(bg,base){ const X=GM_BGX[bg]||{}, B=base||{}, c=v=>clamp(v,0,100), tr=B.trust??55, fan=B.fan??55, pr=B.press??50;
  const L=[{l:'구단주 신뢰',a:tr,b:c(tr+(X.trust||0))},{l:'팬 여론',a:fan,b:c(fan+(X.fan||0))},{l:'언론 논조',a:pr,b:c(pr+(X.press||0))}];
  const extra=[X.mgr?`감독 관계 +${X.mgr}(선임할 때마다)`:'',X.gms?`다른 구단 단장 친분 +${X.gms}`:'',X.ana?`전력분석원 충성 +${X.ana}`:'',X.ag?`에이전트 친분 +${X.ag}`:''].filter(Boolean);
  return {rows:L,extra,stance:gmBgStance(L[0].b)}; }
function meName(){ return (G&&G.gmP&&G.gmP.name)||''; }
function meAge(){ const P=G.gmP; if(!P||!P.age)return null; if(P.ageFix!=null)return P.ageFix; return P.age+(G.year-(P.ay0??P.y0??G.year)); } /* 나이 고정(카페 11-20): 켜면 그 나이에 멈추고, 끄면 그 나이부터 다시 먹는다 */
function gmAgeFixToggle(){ const P=G.gmP; if(!P||!P.age)return; if(P.ageFix!=null){ P.age=P.ageFix; P.ay0=G.year; delete P.ageFix; } else P.ageFix=meAge(); }
function meInc(k,n){ if(G.unemp)return; const M=meInit(); M[k]=(M[k]||0)+(n??1); }
/* 다른 구단 단장 기록(사람에게 붙는다: 단장이 바뀌면 새로 시작) */
function gmSt(tid){ const g=tid===ME()?null:team(tid).gm; /* 야인이면 전 구단 새 AI 단장 실적도 센다(검수 11-08) */ if(!g)return null; g.st=g.st||{fa:0,faBig:0,mgrFire:0}; return g.st; }
function gmInc(tid,k,n){ if(tid===ME()){ meInc(k,n); return; } const s=gmSt(tid); if(s)s[k]=(s[k]||0)+(n??1); }

function meSeasons(){ const C=G.myC; const ys=new Set(C&&C.seas?C.seas.map(s=>s.y):[]); return Math.max(1,ys.size+((period()==='season'||period()==='post')&&!ys.has(G.year)?1:0)); } /* 시즌 중 이직한 해는 이미 기록돼 있으니 한 번만(검수 11-08) */
/* 이 단장(사람)이 한 트레이드: 후임은 취임일부터(검수 11-07: 전임 실적·별명을 물려받음) */
function meTrades(){ const d0=G.gmP&&G.gmP.d0; return (G.trades||[]).filter(t=>t.gi&&!t.pre&&(d0==null||(t.d??0)>=d0)); } /* pre: 전임 단장 때 거래(같은 날 세대교체도 구별, 검수 11-08) */
function meTradeAge(t,id){ const saved=t.snap?.ages?.[id]; if(Number.isFinite(saved))return saved; if(!Number.isFinite(t.y))return null; const p=G.players[id], a=G.arch?.[id]; if(p&&Number.isFinite(p.age))return p.age-(G.year-t.y); if(a&&Number.isFinite(a.age)&&Number.isFinite(a.y)&&a.y>=t.y)return a.age-(a.y-t.y); return null; }
/* 당시 나이 또는 나이·연도가 명시된 실제 선수 기록만 영입 영수증으로 보존한다. */
function meTradeAgeMigrate(){ let n=0; for(const t of G.trades||[])for(const id of t.gi||[]){ if(Number.isFinite(t.snap?.ages?.[id]))continue; const age=meTradeAge(t,id); if(!Number.isFinite(age)||age<0||age>80)continue; const S=t.snap=t.snap||{}; (S.ages=S.ages||{})[id]=age; n++; } return n; }
function meTradeStats(){ const T=meTrades(); let net=0, best=null, worst=null, yIn=0, oIn=0, aIn=0;
  for(const t of T){ const r=tradeReport(t); if(r){ net+=r.net; if(!best||r.net>best.r.net)best={t,r}; if(!worst||r.net<worst.r.net)worst={t,r}; }
    for(const id of t.gi){ const a=meTradeAge(t,id); if(a==null)continue; aIn++; if(a<=24)yIn++; else if(a>=30)oIn++; } }
  return {n:T.length,net,best,worst,yIn,oIn,aIn}; }
function meStats(){ const M=meInit(); const S=meSeasons(); const T=meTradeStats(); const m=G.unemp?null:G.mgr[G.user];
  const autos=typeof AUTO_AREAS!=='undefined'?AUTO_AREAS.filter(([k])=>autoOn(k)).length:0;
  return {S,M,T,mrel:m&&!m.interim?m.rel:null,trust:G.unemp?null:team(G.user).trust,autos,ppS:M.pp/S,trS:T.n/S}; }
/* 스타일 태그: 조건을 넘은 것만, 강한 순 */
function meTags(){ const s=meStats(), M=s.M, T=s.T; const L=[];
  if(M.pp>=3&&s.ppS>=1)L.push({k:'pp',l:'언론 플레이를 즐긴다',d:`언론 플레이 ${M.pp}회(시즌당 ${s.ppS.toFixed(1)}회)`,nick:'입담꾼 단장',w:s.ppS});
  if(M.ivSkip>=3&&M.ivSkip>=M.iv*.4)L.push({k:'quiet',l:'언론과 거리를 둔다',d:`인터뷰 거절 ${M.ivSkip}회 · 응함 ${M.iv}회`,nick:'침묵의 단장',w:M.ivSkip/s.S});
  else if(M.iv>=6&&M.ivSkip<=M.iv*.15)L.push({k:'open',l:'언론 앞에 자주 선다',d:`인터뷰 ${M.iv}회 · 거절 ${M.ivSkip}회`,nick:'',w:.5});
  if(T.n>=4&&s.trS>=2)L.push({k:'tr',l:'트레이드를 자주 한다',d:`트레이드 ${T.n}건(시즌당 ${s.trS.toFixed(1)}건)`,nick:'트레이드 매니아',w:s.trS});
  if(T.n>=3&&T.net>=5)L.push({k:'trw',l:'트레이드에 강하다',d:`트레이드 뒤 WAR 차 합계 +${T.net.toFixed(1)}`,nick:'트레이드 귀재',w:T.net/3});
  else if(T.n>=3&&T.net<=-5)L.push({k:'trl',l:'트레이드에서 자주 손해 본다',d:`트레이드 뒤 WAR 차 합계 ${T.net.toFixed(1)}`,nick:'',w:-T.net/4});
  if(T.aIn>=4&&T.yIn>=T.aIn*.55)L.push({k:'young',l:'유망주를 선호한다',d:`트레이드로 받은 ${T.aIn}명 중 24세 이하 ${T.yIn}명`,nick:'육성 신봉자',w:T.yIn/T.aIn*2});
  else if(T.aIn>=4&&T.oIn>=T.aIn*.55)L.push({k:'now',l:'즉시 전력을 원한다',d:`트레이드로 받은 ${T.aIn}명 중 30세 이상 ${T.oIn}명`,nick:'윈나우 단장',w:T.oIn/T.aIn*2});
  if(M.faBig>=2||M.fa>=4)L.push({k:'fa',l:'FA 시장의 큰손',d:`외부 FA ${M.fa}명 영입 · 대형 계약 ${M.faBig}건`,nick:'큰손 단장',w:M.fa/s.S+M.faBig});
  if(s.mrel!=null&&s.mrel>=72)L.push({k:'mgr',l:'감독과 가깝다',d:`감독과 ${relLabel(s.mrel)}`,nick:'',w:.8});
  if(M.mgrFire>=2)L.push({k:'mgrF',l:'감독을 자주 바꾼다',d:`감독 경질 ${M.mgrFire}회`,nick:'',w:M.mgrFire/s.S*2});
  if(M.fRep>=3)L.push({k:'fRep',l:'외국인 교체를 망설이지 않는다',d:`시즌 중 외국인 교체 ${M.fRep}회`,nick:'',w:M.fRep/s.S});
  if(s.autos>=5)L.push({k:'deleg',l:'실무를 맡기는 단장',d:`업무 ${s.autos}가지를 비서·팀장에게 넘김`,nick:'',w:.3}); else if(s.autos===0&&s.S>=2)L.push({k:'hands',l:'실무를 손수 챙긴다',d:'반복 업무도 직접 처리',nick:'',w:.3});
  if(s.trust!=null&&s.trust>=72)L.push({k:'trust',l:'구단주의 신임',d:`구단주 신뢰 ${Math.round(s.trust)}`,nick:'',w:.6});
  return L.sort((a,b)=>b.w-a.w); }
function meNick(){ const t=meTags().find(x=>x.nick); return t?t.nick:''; }
/* 다른 구단 단장 */
function aiGmStats(tid){ const t=team(tid), g=t.gm; if(!g)return null; const st=gmSt(tid)||{}; const yrs=Math.max(1,G.year-(g.since??G.year)+1);
  const mine=(x,gk)=>x[gk]!=null?x[gk]===g.id:x.y>=(g.since??0); /* 거래 때 단장 id로: 같은 해 전임 거래를 물려받지 않게(검수 11-08) */ const tr=(G.lgTrades||[]).filter(x=>(x.a===tid&&mine(x,'ga'))||(x.b===tid&&mine(x,'gb'))).length+(G.trades||[]).filter(x=>x.with===tid&&mine(x,'gw')).length;
  return {yrs,tr,fa:st.fa||0,faBig:st.faBig||0,mgrFire:st.mgrFire||0}; }
function aiGmTags(tid){ const s=aiGmStats(tid); if(!s)return []; const L=[];
  if(s.tr>=3&&s.tr/s.yrs>=1.5)L.push({l:'트레이드를 자주 한다',d:`재임 ${s.yrs}년 트레이드 ${s.tr}건`});
  if(s.faBig>=2||s.fa>=3)L.push({l:'FA 시장의 큰손',d:`FA ${s.fa}명 영입 · 대형 계약 ${s.faBig}건`});
  if(s.mgrFire>=2)L.push({l:'감독을 자주 바꾼다',d:`감독 교체 ${s.mgrFire}회`});
  if(s.yrs>=6)L.push({l:'장수 단장',d:`재임 ${s.yrs}년`});
  return L; }
/* 기사에서 단장을 부르는 말: 별명이 붙었으면 '트레이드 귀재' 광주 단장처럼 */
function meCall(){ let n=''; try{ n=meNick(); }catch(e){} return n?`'${n}' ${tshort(G.user)} 단장`:`${tshort(G.user)} 단장`; }
/* ===== 단장 세대 교체(100년 플레이): 단장도 나이를 먹는다. 물러날 때 구단·세계는 그대로 두고 후임 단장으로 이어 한다.
 물러난 단장은 G.gmLine(단장 계보)에 남는다. 65세부터 구단주가 해마다 세대 교체를 묻는다. 정년은 없다(카페 11-20: 은퇴·후임은 단장이 고른다) */
const GM_SUCC_ASK=65;
function gmRetired(){ return false; }
function gmSuccInfo(){ const P=G.gmP||{}, C=G.myC||{}; const from=Math.min(G.year,...[G.gmSince,C.y0,P.y0,...(C.seas||[]).map(s=>s.y),...(C.stints||[]).map(s=>s.y0)].filter(Number.isFinite)); /* 계보의 기간은 마지막 구단이 아니라 이 사람의 전체 경력이다. */ const H=(G.history||[]).filter(h=>h.y>=from&&h.y<G.year+1);
  return {name:P.name||'단장',face:P.face||null,female:!!P.female,mod:P.mod||null,bg:P.bg||null,tid:G.user,from,to:G.year,age:meAge(),champ:H.filter(h=>h.champ===G.user).length,seas:H.length,rep:G.rep??50}; }
function gmSucceed(np,why){ if(G.user==null||!G.gmP)return '지금은 넘길 수 없습니다.'; const wasU=!!G.unemp; if(!wasU&&(period()==='season'||period()==='post'))return '시즌이 끝난 뒤(10월 말~3월)에 넘길 수 있습니다.';
  if(!np||!np.name||String(np.name).length<2)return '후임 이름을 두 글자 이상 적어 주세요.';
  if(G.ovgm?.job)ovgmLeave('세대 교체');
  gmClubMigrate(); /* 구형 저장의 전임 경기 수도 새 사람을 만들기 전에 구단에 남긴다. */
  try{ legStadEnd(); }catch(e){} /* 전임의 이름을 기리는 제안은 새 사람에게 넘기지 않는다. */
  const r0=G.sea&&G.sea.rec&&G.sea.rec[G.user], over=myCOver(); try{ myCEnd('세대 교체'); }catch(e){} /* 전임 몫(그해 승패·연봉·성과급·이미 받은 월급)을 먼저 닫는다(검수 11-09zb) */ myCRenewClose(); /* 전임에게 온 재계약 제안은 후임이 받을 수 없다 */
  const old=gmSuccInfo(); if(G.myC){ try{ const S0=myCStats(); old.w=S0.w; old.l=S0.l; old.t=S0.t; old.n=S0.n; old.champ=S0.ch; old.seas=S0.n; /* 계보도 개인 경력(직접 치른 시즌·우승)으로(검수 11-08: 결산 뒤 부임한 해 우승이 붙음) */ }catch(e){} } try{ const C=G.myC||{}; old.seasL=JSON.parse(JSON.stringify(C.seas||[])); old.stintL=JSON.parse(JSON.stringify(C.stints||[])); old.earn=C.earn||0; old.repEnd=G.rep??null; }catch(e){} try{ const M=G.drMe; if(M){ const D={}; for(const k of Object.keys(M))if(draftDayOf(+k)<G.day){ D[k]=M[k]; delete M[k]; } if(Object.keys(D).length)old.drMe=D; } }catch(e){} /* QC 12-18 내 지명 #1: drafts run so far are the predecessor's (kept in the line); the successor's draft history starts empty */ /* 전임 단장의 시즌별 성적·거친 구단을 계보에 통째로 남긴다(사용자 11-12: 후임으로 바뀌면 기록이 사라짐) */ old.personal=G.personal?JSON.parse(JSON.stringify(G.personal)):null; try{old.personKey=relSuccession((G.gmLine||[]).length);}catch(e){} (G.gmLine=G.gmLine||[]).push(old); for(const t of (G.trades||[]))t.pre=1;
  for(const j of [...(G.jobs||[])])if(!j.done)try{ jobAnswer(typeof jobRef==='function'?jobRef(j):j.tid,false,true); }catch(e){} /* 전임에게 온 각 제의를 고유 번호로 끝낸다. */ try{ gmAppsVoid(); }catch(e){} /* 서류 심사 중인 전임의 지원서도 끝낸다(검수 12-17: 후임이 면접 제의를 이어받음) */
  G.gmP={name:np.name,age:clamp(+np.age||42,30,65),bg:np.bg||'corp',female:!!np.female,face:np.face||('gm'+Math.floor(R()*1e6)),mod:np.mod||null,voice:GMV[np.voice]?np.voice:null,img:np.img||null /* 후임 양식의 말투·사진도(검수 11-09zc) */,y0:G.year,d0:G.day,bgDone:false};
  G.me=null; G.gmSince=G.year; G.gmSinceD=G.day; try{ tbTakeSnap(); }catch(e){} /* 후임의 영입 판정·취임 당시 비교는 후임 취임일부터(검수 11-07) */ meInit(); G.personal=null; gmFameSet(clamp(350+(gmFame()-500)*.3,300,550)); /* 명성은 사람을 따른다: 후임은 전임 덕을 조금만 본다 */
  if(wasU){ G.gmP.bgOnJoin=true;G.myC={tid:null,sal:myCBase(G.user),y0:G.year,y1:G.year,earn:0,stints:[],seas:[]}; G.gmJoin=null;G.gmTen=null;G.unemp={y:G.year,d:G.day,k:'succession',from:null};
    chron('gm',`${old.name} 단장 은퇴 · ${G.gmP.name} 단장 경력 시작`,null,G.user);
    mail('경력 관리',`${G.gmP.name} 단장으로 경력을 이어갑니다`,`${old.name} 단장의 ${old.from}~${old.to}년 기록은 단장 계보에 남습니다. ${G.gmP.name} 단장(${G.gmP.age}세)은 소속 구단 없이 새 제의를 기다립니다. 전임 단장에게 온 제의는 종료됐습니다.`,{imp:true,kind:'경력'});return ''; }
  myCStart(G.user,{yrs:3},'후임 단장 취임'); G.myC.stints=[]; G.myC.seas=[]; G.myC.earn=0; G.gmJoin=over&&r0?{y:G.year,tid:G.user,w:r0.w||0,l:r0.l||0,t:r0.t||0,psDone:true,rec:true}:null; G.gmTen=null; /* 한국시리즈 뒤 넘기면 그해 성적·우승은 전임 것, 재임 경기 수도 새로 센다(검수 11-09zb) */ /* 새 사람의 경력은 새로 시작(검수 11-07: 전임 승패·우승을 물려받음). 전임 기록은 단장 계보에 */
  gmBgApply(); const t=team(G.user); t.trust=clamp(Math.round(((t.trust??55)+60)/2),0,100);
  chron('join',`${old.name} 단장 퇴임(${old.from}~${old.to}, 우승 ${old.champ}회) · ${G.gmP.name} 단장 취임`,null,G.user);
  try{ news('구단',`${tshort(G.user)}, ${old.name} 단장 용퇴… 후임 ${G.gmP.name}`,`${old.from}년부터 ${old.seas}시즌의 경력을 쌓은 ${old.name} 단장이 물러났습니다(한국시리즈 우승 ${old.champ}회). 구단은 ${G.gmP.name} 단장에게 다음 시대를 맡깁니다.`,3); }catch(e){}
  mail('구단주실',`${G.gmP.name} 단장 취임`,`${old.name} 단장이 ${old.from}~${old.to}년 ${old.seas}시즌을 마치고 물러났습니다. 이제 ${G.gmP.name} 단장(${G.gmP.age}세)이 구단을 맡습니다.\n선수단·시설·재정·코치진은 그대로 이어집니다. 명성은 새로 쌓아야 합니다(지금 ${gmFame()}점). 단장 계약은 ${G.myC.y0}~${G.myC.y1}년.\n물러난 단장은 단장 화면의 '단장 계보'에 남습니다.`,{imp:true,kind:'경력'});
  return ''; }
function gmAutoSucc(){ return {name:(()=>{ try{ return genName(); }catch(e){ return '김단장'; } })(),age:ri(40,48),bg:pick(['player','scout','data','corp']),female:R()<.15}; }
/* 1월 1일: 65세부터 해마다 묻는다(나이 고정이면 묻지 않는다). 강제 교체는 없다 */
function gmAgeYear(){ if(!G.gmP||G.gmP.ageFix!=null)return; const a=meAge(); if(a==null)return;
  if(a>=GM_SUCC_ASK)mail(G.unemp?'경력 관리':'구단주실',`후임 단장을 정하실 수 있습니다`,`단장님이 올해 ${a}세가 됩니다. 원하시면 시즌이 끝난 뒤 후임을 직접 정하고 물러날 수 있습니다. ${G.unemp?'후임도 소속 구단 없이 새 제의를 기다립니다.':'선수단·시설·재정은 그대로 후임에게 이어집니다.'}\n정년은 없습니다. 계속하셔도 됩니다.`,{kind:'경력',acts:[{l:'후임 정하기',a:'go',v:'me'}]}); }

/* 구단별 누적 경기는 이직·복귀와 세대 교체를 거쳐 보존한다. 옛 저장은 상세 시즌·현재 재임 카운터로 복원한다. */
function gmClubMigrate(beforeGame=false){ if(!G||G.user==null)return; const M=G.gmClubGames=G.gmClubGames||{}, totals={}, add=(tid,n)=>{if(tid!=null)totals[tid]=(totals[tid]||0)+Math.max(0,n||0);}, count=s=>(s.w||0)+(s.l||0)+(s.t||0);
  for(const x of G.gmLine||[])if(x.seasL&&x.seasL.length)for(const s of x.seasL)add(s.tid,count(s));else add(x.tid,count(x));
  const C=G.myC; for(const s of C?.seas||[])add(s.tid,count(s));
  if(C&&C.tid===G.user&&!G.unemp&&G.sea?.y===G.year){const J=G.gmJoin?.y===G.year&&G.gmJoin.tid===G.user?G.gmJoin:null,r=G.sea.rec?.[G.user],justRegular=beforeGame&&typeof RAIN_GI!=='undefined'&&RAIN_GI&&(RAIN_GI.h===G.user||RAIN_GI.a===G.user);if(r&&!J?.rec&&!J?.psDone&&!(C.seas||[]).some(s=>s.y===G.year&&s.tid===G.user&&!s.part))add(G.user,Math.max(0,count(r)-(J?count(J):0)-(justRegular?1:0)));}
  for(const [tid,n] of Object.entries(totals))M[tid]=Math.max(M[tid]||0,n);
  for(const x of [G.gmClub,G.gmTen])if(x&&x.tid!=null)M[x.tid]=Math.max(M[x.tid]||0,x.g||0);
  // A new appointment has no games. Cache that zero on the first migration,
  // just as the next pass would when it sees the newly created gmClub.
  if(M[G.user]==null)M[G.user]=0;
  G.gmClub={tid:G.user,g:M[G.user]||0}; return G.gmClub; }

/* 단장 재임 이정표(사용자 11-08): 이 구단에서 지휘한 경기 수(500·1000·1500…)와 재임 햇수(5·10·15…년). 구단 연대기·뉴스에 남는다 */
function gmTenTick(){ if(G.unemp||G.user==null||!G.gmP)return; const T=G.gmTen=G.gmTen&&G.gmTen.tid===G.user?G.gmTen:{tid:G.user,g:0}; T.g++;
  /* 구단 기준 누적 경기(도전과제 1000·3000경기용): 세대 교체로 후임이 이어 가도 같은 구단이면 이어서 센다(펨코 11-13 울브즈: 세대 교체하면 초기화).
     구단마다 누적을 따로 보관하고, 복귀하면 그 구단에서 치른 경기 수를 이어 센다. */
  { const n=T.g;T.g--;gmClubMigrate(true);T.g=n;G.gmClub.g++;G.gmClubGames[G.user]=G.gmClub.g; }
  try{ achProg(); }catch(e){} /* 1000·3000경기 업적은 그 경기에서 바로(검수 149) */
  if(T.g%500===0){ const nm=G.gmP.name, r=G.sea&&G.sea.rec&&G.sea.rec[G.user]; chron('gm',`${nm} 단장 ${T.g}경기째`); news('구단',`${nm} 단장, ${tshort(G.user)}에서 ${T.g}경기째`,`${tname(G.user)} 단장을 맡은 뒤 ${T.g}번째 경기를 치렀습니다. ${G.gmSince!=null?`${G.gmSince}년 취임 뒤 `:''}구단의 얼굴로 자리 잡았다는 평가입니다.`,1); if(T.g>=1000)gmFameAdd(10); } }
function gmTenYear(){ if(G.unemp||G.user==null||!G.gmP||G.gmSince==null)return; const n=G.year-G.gmSince; if(n>0&&n%5===0){ const nm=G.gmP.name; chron('gm',`${nm} 단장 재임 ${n}년째`); news('구단',`${nm} 단장, ${tshort(G.user)} ${n}년째`,`${G.gmSince}년 취임한 ${nm} 단장이 올해로 ${n}년째 구단을 이끕니다.`,1); } }
