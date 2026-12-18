/* ===== 다른 구단 코치 빼 오기 ===== */
const PROMO={fp:'pc',fb:'bc',fm:'hc',pc:'hc',bc:'hc',cc:'hc',rc:'hc',dc:'hc',bp:'pc',ab:'bc',fd:'dc',fc:'cc',r1:'rc',rs:'fp',rb:'fb',ap:'pc',ic:'dc',oc:'dc',fh:'fm',fr:'r1',fn:'cn',rd:'fd'};
function poachOff(){ return staffMoveOpen(); } /* 계약 정리 기간(89d_coach_rules): 포스트시즌이 끝난 날~12월 31일. 예전에는 1~3월 시즌 준비 기간도 열려 있었다 */
/* 코치 빼 오기 한도(공략 방지): 비시즌(sponSeason 단위)마다 구단당 성공 2건, 계약 정리 기간(poachOff) 밖에서는 못 한다. 우리·AI 같은 한도 */
const POACH_MAX=2;
function poachN(tid){ const P=G.poachN||{}, k=sponSeason(); /* 읽기만: 거절 판정이 저장 상태를 만들지 않게(check-feedback-staff-market #89) */ const x=P[tid]; return x&&x.k===k?x.n:0; }
function poachAdd(tid){ const P=G.poachN=G.poachN||{}, k=sponSeason(); const x=P[tid]&&P[tid].k===k?P[tid]:(P[tid]={k,n:0}); x.n++; }
function poachTerms(tid,role,toRole){ const c=G.coach&&G.coach[tid]&&G.coach[tid][role]; if(!c||typeof c!=='object'||!CKEYS.includes(c.role)||!Number.isFinite(c.sal)||c.sal<0)return null; const support=coachSupportView(c,tid), loyalty=support.loyalty, loyaltyBonus=support.bonus; const promo=toRole!==role; const sal=round5(c.sal*(promo?cRolePayMul(c,toRole,1.15):1.35)); /* 89e: a 괜찮음/싫어함 seat asks more (owner 12-15) */
  const comp=coachPoachComp(c); /* 누가 데려가든 같은 보상금(89d_coach_rules) */ const m=G.mgr[tid]; const clan=!!(c.clan&&m&&c.clan===m.id);
  let ch=.42+(promo?.25:0)-cRolePoachPen(c,toRole)-(clan?.35:0)-(c.yrs>=2&&!poachOff()?.08:0); const ur=uRank(); const st=standingsNow(); const tr=st.findIndex(x=>x.tid===tid)+1; if(period()==='season'&&tr>0)ch+=(raceEqT(tid,tr)-raceEqT(G.user,ur))*.015; /* two leagues: both places on the 10-club scale (plan stage 4) */
  const um=G.mgr[G.user]; if(um&&!um.interim&&um.fame>=70)ch+=.06; const ob=c.ob&&G.ob?G.ob.find(o=>o.id===c.ob):null; if(ob&&obMine(ob))ch+=.2+Math.min(.1,ob.bond/200);
  if(team(tid).rel<35)ch-=.1; stAttr(c); ch+=(clubPrestige(G.user)-clubPrestige(tid))*.0004-(loyalty-20)*.002; /* 구단 위상 차이와 충성도(11-08c) */
  if(promo&&cRoleTerms(c,toRole).no)return {c,sal,comp,promo,clan,chance:0,toRole,loyalty,loyaltyBonus,why:cRoleWhy(c,toRole,1)}; /* 89e: a seat he refuses */ const X=cmCtrOf(c); if(X&&X.tid===tid&&X.by===G.user&&X.to===toRole)return {c,sal:X.need,comp,promo,clan,chance:1,toRole,ctr:true,loyalty,loyaltyBonus}; /* 안내한 역제안 조건을 기한 안에 맞추면 확정 수락(#504) */
  return {c,sal,comp,promo,clan,chance:clamp(ch,.05,.9),toRole,loyalty,loyaltyBonus}; }
function poachCoach(tid,role,toRole){ if(staffOff())return STAFF_OFF_MSG; if(!G.coach||tid===G.user)return '대상이 아닙니다.'; if(!poachOff())return STAFF_MOVE_WHY; if(poachN(G.user)>=POACH_MAX)return `이번 겨울에는 이미 코치 ${POACH_MAX}명을 데려왔습니다. 다음 비시즌에 다시 제의할 수 있습니다.`; const target=G.coach[tid]&&G.coach[tid][role]; if(staffPending(target))return '아직 합류 전인 코치에게는 영입을 제의할 수 없습니다.'; if(target){ const why=coachHireWhy(G.user,target,{from:tid,to:toRole}); if(why)return why; } /* 재계약 1년 보호 등 AI 빼 오기와 같은 규칙(검수 11-17 #260) */ const T=poachTerms(tid,role,toRole); if(!T)return '그 자리에 코치가 없습니다.'; if(T.why)return T.why; const c=T.c;
  const funds=cmBidFunds(G.user,toRole,T.sal,T.comp);if(!funds.ok)return cmBidWhy(funds);
  G.poachCd=G.poachCd||{};
  if(G.poachCd[c.id]>G.day)return `${c.name} 코치는 ${dmd(G.poachCd[c.id])}까지 다시 만나 주지 않습니다.`; const t=team(tid);
  const draw=R(); if(!T.ctr&&draw>=T.chance){ G.poachCd[c.id]=G.day+30; t.rel=clamp(t.rel-1,0,100); return `${c.name} 코치가 제의를 거절했습니다. "${T.clan?`${G.mgr[tid].name} 감독님을 두고 갈 수 없습니다`:'지금 팀에서 하던 일을 마무리하고 싶습니다'}." (${tshort(tid)} 단장 친분 조금 하락)`; } /* 확정 수락도 기존 난수 한 번은 소비 */
  if(T.ctr)delete G.poachCtr[c.id]; else { const ct=cmCounter(tid,c,T); if(ct)return ct; } /* 원 소속 구단의 역제안 */
  const C=G.coach[G.user]; const old=C[toRole]; if(old){ const pay=coachSev(old); /* 직접 해지와 같은 정산(검수 11-08) */ ledgerMe('coach',pay); addLog(`${CROLE[toRole].l} ${old.name}와(과) 결별했습니다(잔여 연봉 정산 ${money(pay)}).`); staffHistory('coach',old,'계약 종료',G.user,`${CROLE[toRole].l} · ${c.name} 영입으로 교체 · 잔여 연봉 정산 ${money(pay)}`);old.yrs=0; if(!coachStayHold(G.user,toRole,old,true)){ old.clan=null; G.cmarket.push(old); } } /* 12-18 QC #1 */
  coachCompPay(G.user,tid,T.comp);
  G.coach[tid][role]=null; coachInterimLeft(tid,c); staffHistory('coach',c,'이적',tid,`${CROLE[role].l} → ${tshort(G.user)} ${CROLE[toRole].l}${T.comp?` · 보상금 ${money(T.comp)}`:''}`); try{ coachVacFill(tid,`${c.name} 코치 이적에 따른 후임 선임`,[role]); }catch(e){} /* 후임은 AI끼리 빼 갈 때와 같이 코치 시장에서(89c_coach_vacancy, 검수 11-17 #265). 감독대행이던 코치면 대행도 다시(#264) */
  if(c.role!==toRole)cRoleSet(c,toRole); else try{ coachSync(c); }catch(e){} /* that role's own values (89e cRoleSet, shown on the card) */ c.sal=T.sal; staffCt(c,coachContractYears(c,2)); c.clan=null; c.from=tid; c.loy=15; /* 새 구단에서 충성도와 계약을 다시 시작(#498·#518) */ C[toRole]=c;if(old&&coachStayOf(G.user,toRole)!==old)interimLeft(old);staffHistory('coach',c,'영입',G.user,`${tshort(tid)} ${CROLE[role].l} 출신 · ${CROLE[toRole].l} · 연봉 ${money(c.sal)} · ${c.yrs}년`);t.rel=clamp(t.rel-(T.comp?2:4),0,100); obHireBonus(c.ob,CROLE[toRole].l); poachAdd(G.user);
  wire('코치',`${tshort(G.user)}, ${tshort(tid)} ${CROLE[role].l} ${c.name} 영입${T.promo?` (${CROLE[toRole].l} 승격)`:''}`,{tid}); addLog(`${tname(tid)}에서 ${c.name} 코치를 ${CROLE[toRole].l}로 데려왔습니다. 연 ${money(T.sal)}${T.comp?` · 보상금 ${money(T.comp)}`:''}.`);
  return `${c.name} 코치가 ${CROLE[toRole].l}(으)로 합류합니다. 연 ${money(T.sal)} ${c.yrs}년${T.comp?`, ${tshort(tid)}에 보상금 ${money(T.comp)}`:''}. ${tshort(tid)} 단장 친분 하락.`; }

/* ===== FA 등급제 (2021 FA부터): 최근 3년 연봉의 구단 내·리그 순위, 나이, FA 횟수로 정한다 =====
   순위를 셀 때 기존 FA 계약 선수는 빼고, 2025년 1월 이사회 개정으로 비FA 다년계약 선수도 뺀다(계약 마지막 해에는 포함).
   보상: A 직전 연봉 200%+보호 20인 외 1명 또는 300%, B 100%+보호 25인 외 1명 또는 200%, C 150%(선수 없음) */
function avgSal3(p){ const H=(p.salH||[]).slice(-3); return H.length?avg(H.map(x=>x.s)):p.sal; }
function faPriorN(p){ return Math.max(Number.isFinite(p.faN)?p.faN:0,p.lastFA!=null?1:0); }
function faGradeOf(p,all,snap){ if(p.age>=35)return 'C'; const n=faPriorN(p); if(n>=2)return 'C'; if(n===1)return p.faPrevGrade==='C'?'C':'B';
  const gs=q=>avgSal3(q); const S=q=>(snap&&snap.get(q.id))||q; /* snap: 스토브리그 시작 때 상태(먼저 선언한 동료도 원래 구단에 있는 것으로 센다) */
  const D=all.filter(q=>{ const z=S(q); return !q.foreign&&(q.id===p.id||!(z.faC&&!z.ext)&&!(z.ext&&z.faC&&(z.gradeYrs??z.yrs??0)>1)); }); const v=gs(p); const myT=S(p).team; const lg=D.filter(q=>gs(q)>v).length+1; const tm=D.filter(q=>S(q).team===myT&&gs(q)>v).length+1; p.faRank={lg,tm};
  if(tm<=3&&lg<=30)return 'A'; if(tm<=10&&lg<=60)return 'B'; return 'C'; }
/* FA 직전 시즌 예상 등급(카페 12-07 랄프111112): 시즌 중(준비·정규·포스트)에 올겨울 FA가 될 국내 선수만, 지금 연봉으로 어림한다. 화면 조회용이라 상태를 남기지 않는다(faRank 되돌림, 난수 없음) */
function faGradeEst(p){ if(!p||p.foreign||p.team==null||period()==='off'||p.extNext)return null; const first=!p.faC&&faSvc(p)-(p.svc||0)<=1, again=!!p.faC&&(p.yrs||1)<=1&&faPriorN(p)>=1; if(!first&&!again)return null;
  const had=Object.prototype.hasOwnProperty.call(p,'faRank'), keep=p.faRank; let g=null, rk=null; try{ g=faGradeOf(p,Object.values(G.players).filter(q=>q.team!=null)); rk=p.faRank&&p.faRank!==keep?{...p.faRank}:null; }catch(e){} if(had)p.faRank=keep; else delete p.faRank;
  return g?{g,rk:faPriorN(p)||p.age>=35?null:rk,why:p.age>=35?'35세 이상':faPriorN(p)>=2?'FA 2회 이상':faPriorN(p)===1?'두 번째 FA':''}:null; }
/* 다른 구단 연봉은 정확히 모른다(owner 12-07): 리그 순위는 스카우트 추정 범위(±8위), 남의 선수는 구단 순위도 ±1. 범위 양 끝에서 등급이 갈리면 'B~A'처럼 보여 준다. 난수 없음 */
function faGradeBand(e,own){ const L=e.rk.lg, T=e.rk.tm, dl=8, dt=own?0:1, gOf=(tm,lg)=>tm<=3&&lg<=30?'A':tm<=10&&lg<=60?'B':'C'; const hi=gOf(Math.max(1,T-dt),Math.max(1,L-dl)), lo=gOf(T+dt,L+dl); return {g:hi===lo?hi:lo+'~'+hi,lg:L<=10?'10위 안':`${Math.round(L/10)*10}위 안팎`,tm:dt?`${Math.max(1,T-dt)}~${T+dt}위`:`${T}위`}; }
function faGradeEstTxt(p){ const e=faGradeEst(p); if(!e)return ''; if(!e.rk)return `${e.g}등급 예상${e.why?` (${e.why})`:''} · 올 시즌 뒤 확정`; const b=faGradeBand(e,p.team===G.user); return `${b.g}등급 예상 (스카우트 추정: 최근 3년 연봉 리그 ${b.lg}·구단 ${b.tm}) · 올 시즌 뒤 확정`; }
/* KBO 보상: A등급 보호 20명, B등급 25명(보상선수 1명 + 연봉 200%/100%, 선수 없이 300%/200%), C등급 150% */
const COMP={A:{prot:20,kbo:20,withP:2,cash:3},B:{prot:25,kbo:25,withP:1,cash:2},C:{prot:0,kbo:0,withP:0,cash:1.5}};
/* QC 12-17: per-grade compensation lines built from COMP so help text cannot drift from the rule */
function compGradeLines(){ return Object.entries(COMP).map(([k,g])=>g.prot?`${k}등급 선수 1명(보호 ${g.prot}명 밖) + 직전 연봉 ${Math.round(g.withP*100)}% 또는 현금 ${Math.round(g.cash*100)}%`:`${k}등급 현금 ${Math.round(g.cash*100)}%`); }
/* 보호선수에서 저절로 빠지는 선수: 외국인, 이번 드래프트 지명 신인·입단 예정, 군 복무 중, 이번 겨울(스토브리그 회차) FA로 계약한 선수 */
/* 스토브리그 회차: 시즌이 끝난 뒤 겨울은 그 시즌 연도로 센다(12월과 이듬해 1~2월이 같은 회차). 보호·FA 재자격은 달력 연도 대신 이 회차를 쓴다 */
function stoveY(){ return dobj(G.day).m<=2?G.year-1:G.year; }
/* Keep late market signings and their pending compensation in the same winter. */
function faContractWinter(){ const F=G.fa; return !WORLD_BUILD&&F&&!F.closed&&Number.isFinite(F.y0)&&F.openDay<=G.day&&G.day<=faCloseDay(F)?F.y0:stoveY(); }
function compWinter(c){ if(WORLD_BUILD)return stoveY(); if(Number.isFinite(c?.sy))return c.sy; const F=G.fa,d=c?.day; if(!Number.isFinite(d))return faContractWinter();
  if(F&&Number.isFinite(F.y0)&&F.openDay<=d&&d<=faCloseDay(F))return F.y0; const o=dobj(d);return o.y-(o.m<=2?1:0); }
function autoProt(q,sy=stoveY()){ return !!(q.foreign||q.joinY>G.year||(q.draft&&q.draft.y>=sy)||isAway(q)||(q.lastFA!=null&&q.lastFA>=sy)); }
function compPool(tid,sy=stoveY()){ return domestic(tid).concat(awayOf(tid).filter(q=>!q.foreign)).filter(q=>!autoProt(q,sy)); }
function aiProtect(tid,n,sy=stoveY()){ const t=team(tid); const V=new Map(compPool(tid,sy).map(q=>[q,protVal(t,q)])), L=new Map([...V.keys()].map(q=>[q,legKeep(q)?1:0])); /* club legends first (29f) */ return [...V.keys()].sort((a,b)=>L.get(b)-L.get(a)||V.get(b)-V.get(a)||a.id-b.id).slice(0,n).map(q=>q.id); }
/* 12-05 playtest: an AI protection list left the club's best young starter unprotected. It ranked by the trade value aiVal, which puts a per-club
   +-3 hash on the club's own players, charges salary and counts only half of a young player's upside, so a 22-year-old SP with high potential fell
   behind paid veterans. Protection decides who stays for years: the club knows its own players (true ovr/pot), counts most of a young player's
   upside, and a young starting pitcher (the scarcest piece) gets a premium. Salary barely matters (the taker inherits the deal). Same rule for every
   club, also the staff's recommended list for the user; no RNG */
function protVal(t,p){ const ps=pvShift(p), o=ovr(p)+ps, pt=potAI(p)+ps; const yw=p.age<=23?.8:p.age<=25?.7:p.age<=27?.45:p.age<=29?.15:0;
  let eff=o+Math.max(0,pt-o)*yw; if(p.age>=32)eff-=(p.age-31)*1.3; if(p.isP&&p.age<=27&&isSPr(p))eff+=3;
  let v=Math.pow(Math.max(0,eff-36),1.7)/10-(p.sal||0)/100*.08; if(t&&t.mode==='rebuild'&&p.age>=30)v*=.8; if(t&&t.mode==='contend'&&p.age>=29)v*=1.05; return v; }
/* 우리 구단의 일회성 현금 지출·수입은 결산 장부(G.spend)에 올려 예산 여유와 결산에 함께 반영한다 */
function payOut(tid,amt,key){ if(!amt)return; ledger(tid,key,amt); } /* 재정 장부 공통 창구(ledger, 19_budget)의 얇은 포장 */
function payIn(tid,amt,key='compIn'){ if(!amt)return; ledger(tid,key,amt,{inc:true}); } /* key: 장부 수입 항목(기본 보상금·양도금, 트레이드 현금은 tradeIn) */
/* 영입 전에 보여 주는 보상 안내(플레이 테스트 11-13: 계약 뒤에야 보상금 통보). 원소속 구단에 줄 것: 등급별 보상선수·보상금 */
function faCompTxt(p){ if(!p||!p.faGrade||p.faFrom==null||p.faFrom===G.user)return ''; const g=COMP[p.faGrade], prev=p.faPrevSal??p.sal??0; if(!g)return '';
  return p.faGrade==='C'?`${p.faGrade}등급 · ${tshort(p.faFrom)}에 보상금 ${money(Math.round(prev*g.cash))}(직전 연봉의 ${Math.round(g.cash*100)}%)만 줍니다.`
    :`${p.faGrade}등급 · ${tshort(p.faFrom)}이(가) 우리 보호선수 ${g.prot}명 밖에서 1명을 고르고 보상금 ${money(Math.round(prev*g.withP))}(직전 연봉의 ${g.withP*100}%)을 받습니다. 선수 대신 보상금만 고르면 ${money(Math.round(prev*g.cash))}.`; }
/* 보상 기록은 30건까지: 끝난 건만 오래된 순으로 버린다(진행 중인 절차를 잘라 내면 보상이 사라진다, 검수 11-14) */
function compTrim(){ const L=G.comp; if(!L||L.length<=30)return; let keep=Math.max(0,30-L.filter(c=>c.stage!=='done').length); G.comp=L.filter(c=>c.stage!=='done'||keep-->0); }
/* 직전 연봉: 옛 저장은 faPrevSal이 없을 수 있다(없으면 보상금이 NaN이 된다) */
function compPrev(c){ if(!Number.isFinite(c.prev)){ const p=G.players[c.pid]; c.prev=p?(p.faPrevSal??p.sal??0):0; } return c.prev; }
function compPickMail(c){ const g=COMP[c.grade], prev=compPrev(c); mail('운영팀',`보상선수 지명: ${tname(c.to)} 보호명단 도착`,`${c.name}(${c.grade}등급)을 데려간 ${tname(c.to)}이(가) 보호선수 ${g.prot}명 명단을 보냈습니다. 명단 밖 선수 1명과 직전 연봉 ${g.withP*100}%(${money(prev*g.withP)})를 받거나, 선수 없이 ${g.cash*100}%(${money(prev*g.cash)})를 받을 수 있습니다. ${dmd(c.exp)}까지 정하세요.`,{imp:true,kind:'FA',acts:[{l:'보상선수 고르기',a:'go',v:'trade:fa'}]}); stop('FA',`${tname(c.to)}의 보호선수 명단이 왔습니다. 보상선수를 고르세요.`); }
function compStart(p,from,to,rec){ const g=COMP[p.faGrade]; const prev=p.faPrevSal??p.sal; const U=ME(); /* 야인이면 G.user는 전 구단(이제 AI) 번호 */
  if(p.faGrade==='C'){ const cash=Math.round(prev*1.5); payOut(to,cash,'comp'); payIn(from,cash); rec.compCash=cash;
    if(to===U||from===U){ (G.comp=G.comp||[]).unshift({id:'cp'+(G.compSeq=(G.compSeq||0)+1),pid:p.id,name:p.name,grade:'C',from,to,prev,day:G.day,stage:'done',done:G.day,prot:[],cash,rec:rec.id}); compTrim(); } /* C등급도 FA 보상 기록에 남긴다(검수 11-09r) */
    return; }
  const c={id:'cp'+(G.compSeq=(G.compSeq||0)+1),pid:p.id,name:p.name,grade:p.faGrade,from,to,prev,day:G.day,stage:'protect',exp:G.day+3,prot:null,rec:rec.id,...(!WORLD_BUILD?{sy:faContractWinter()}: {})}; c._rec=rec; /* AI끼리는 계약 결과가 목록에 들어가기 전에 바로 보상을 정하므로 그 객체에 직접 적는다(검수 11-06). 저장 전에 지운다 */ /* 계약 결과는 객체를 들고 있지 않고 식별자로 다시 찾는다(저장·불러오기 뒤 복사본이 갈라지지 않게) */
  (G.comp=G.comp||[]).unshift(c); if(to===U||from===U)compTrim(); /* AI끼리 잠깐 생성한 건은 사용자 보존 기록을 밀어내지 않는다. 먼저 목록에 넣는다: 아래에서 오류가 나도 compDaily가 마무리한다 */
  if(to===U||from===U)delete c._rec;
  if(to!==U){ c.prot=aiProtect(to,g.prot,compWinter(c)); c.away0=awayOf(to).map(q=>q.id); c.pool0=compPool(to,compWinter(c)).map(q=>q.id); c.stage='pick'; c.exp=G.day+3; /* 단계를 먼저 바꾸고 알린다 */
    if(from!==U){ compAiPick(c); if(c.stage==='done')G.comp=G.comp.filter(x=>x!==c); /* AI끼리 끝난 보상은 기록에 남기지 않는다(우리 기록 30건을 밀어내지 않게) */ return; }
    compPickMail(c); return; }
  mail('운영팀',`보호선수 명단 제출: ${p.name} 영입 보상`,`${p.name}(${p.faGrade}등급) 영입으로 ${tname(from)}에 보상해야 합니다. 보호선수 ${g.prot}명을 정해 ${dmd(c.exp)}까지 제출하세요. 외국인, 이번 드래프트 지명 신인(입단 예정), 군 복무 중인 선수, 이번 겨울(해가 바뀌어도 같은 스토브리그) FA 계약 선수는 저절로 보호됩니다. ${tname(from)}은(는) 명단 밖에서 1명을 데려가거나 돈으로 받습니다.`,{imp:true,kind:'FA',acts:[{l:'보호명단 정하기',a:'go',v:'trade:fa'}]}); stop('FA',`${p.name} 영입 보상: 보호선수 ${g.prot}명을 정하세요.`); }
/* 지명 후보: 명단 제출 때 상대 소속이었고 보호되지 않은 선수(제출 뒤 영입한 선수는 대상이 아니다: 검수 11-06) */
function compCands(c){ return compPool(c.to,compWinter(c)).filter(q=>!c.prot.includes(q.id)&&!(c.away0||[]).includes(q.id)&&(!c.pool0||c.pool0.includes(q.id))); }
function compAiPick(c){ const g=COMP[c.grade]; const ft=team(c.from); const cand=compCands(c).filter(q=>compPickCheck(c,q.id).ok).sort((a,b)=>aiVal(ft,b)-aiVal(ft,a)); const best=cand[0];
  const cashDiff=compPrev(c)*(g.cash-g.withP)/100; return compResolve(c,best&&aiVal(ft,best)>=Math.max(.8,cashDiff*.15)?best.id:null); }
/* 실제 승계와 같은 합계로 지명 전에 정원·구단주 결재를 검사한다. 거절은 지급·기록을 바꾸지 않는다. */
function compPickCheck(c,pid){ if(!c||c.stage!=='pick'||!COMP[c.grade]||!Array.isArray(c.prot))return {ok:false,msg:'처리할 보상 건이 없습니다.'};
  if(!pid)return {ok:true}; if(!compCands(c).some(q=>q.id===pid))return {ok:false,msg:'지명할 수 없는 선수입니다(보호선수이거나 소속이 바뀜).'};
  { const q=G.players[pid]; /* QC 12-17: check the roster that actually grows (a development player keeps his 육성 status and never uses a formal spot) */
    if(q.ys){ if(!milServing(q)&&ysN(c.from)>=YS_MAX)return {ok:false,msg:`육성선수가 ${YS_MAX}명으로 꽉 차 육성선수 ${q.name}을(를) 받을 수 없습니다. 먼저 육성선수 한 명을 정리하거나 보상금을 고르세요.`}; }
    else if(Math.max(rosterN(c.from),rosterProj(c.from))>=ROSTER_MAX)return {ok:false,msg:`현재 또는 다음 개막 확정 선수가 ${ROSTER_MAX}명으로 꽉 차 보상선수를 받을 수 없습니다. 먼저 한 명을 정리하거나 보상금을 고르세요.`}; }
  { const pw=wvPayWhy(c.from,G.players[pid]); if(pw)return {ok:false,msg:'보상선수 '+pw}; } /* 12-06m market review: the inherited contract needs the 연봉 예산 like a waiver claim (wvPayWhy), every club; AI skips such candidates (compAiPick filters on this) */
  // compPrev fills a legacy field. Keep previews read-only.
  const cash=Math.round(compPrev({...c})*COMP[c.grade].withP);
  const why=inheritedFundsWhy(c.from,G.players[pid],-cash);
  if(why)return {ok:false,msg:'보상선수 '+why};
  const pay=capPayAs(c.from,[pid],[]), before=capInfo(c.from).pay;
  const cap=c.from===ME()?capOwnerCheck(pay,before,sponSeason(),'comp'+c.id+':'+pid):aiCapTake(c.from,pay,before);
  const ok=!cap||(c.from===ME()?cap.ok:!cap.hard); return {ok,cap,pay,before,msg:ok?'':cap.msg||'보상선수를 지명하면 구단주가 허용하는 샐러리캡 한도를 넘습니다.'}; }
function compResolve(c,pid){
  if(!c||c.stage!=='pick'||!COMP[c.grade]||!Array.isArray(c.prot))return null;
  if(pid&&!compCands(c).some(q=>q.id===pid))return null; /* 지급·단계 변경 전에 현재 자격을 다시 검사(명단 낼 때 대표팀이라 자동 보호였던 선수는 계속 보호) */
  const U=ME(); let check=compPickCheck(c,pid); if(!check.ok){ if(c.from===U)return null; pid=null; check=compPickCheck(c,null); } /* AI는 영입 불가면 현금 보상 */
  const g=COMP[c.grade]; const mult=pid?g.withP:g.cash; const cash=Math.round(compPrev(c)*mult); payOut(c.to,cash,'comp'); payIn(c.from,cash); c.cash=cash; c.stage='done'; c.done=G.day;
  const R0=(G.fa&&G.fa.results||[]).find(r=>r.id===(c.rec??c.pid)&&r.to===c.to)||c._rec; delete c._rec; if(R0)R0.compCash=cash;
  if(pid){ const q=G.players[pid]; tradeTerms(q,c.from); q.team=c.from; q.listed=false; /* 남은 계약(연봉·기간)은 새 구단이 그대로 이어받는다. 옵션·거부권·구단 옵션·옵트아웃 조항도 잇고, 계약금 상한 반영과 구두 약속만 끝난다(조항 점검 11-21) */ for(const k in G.lineup)if(G.lineup[k]===q.id)delete G.lineup[k]; story(q,`FA ${c.name} 보상선수로 ${tname(c.from)} 이적`,'move'); mvLog('보상선수',q,c.to,c.from,`FA ${c.name} 보상`); c.player=q.name; c.cpid=q.id; if(R0)R0.compPlayer=q.name;
    wire('FA',`${tname(c.from)}, ${c.name} 보상선수로 ${tname(c.to)} ${q.name}(${posLabel(q)}) 지명`,{tid:c.from,ref:q.id}); }
  else wire('FA',`${tname(c.from)}, ${c.name} 보상으로 선수 대신 현금 ${money(cash)}`,{tid:c.from});
  if(pid&&c.from===U&&check.cap)capOwnerOk(check.cap,'보상선수 지명');
  if(c.from===U)note('FA',pid?`보상선수로 ${G.players[pid].name}을(를) 지명했습니다. 보상금 ${money(cash)}.`:`선수 대신 보상금 ${money(cash)}을(를) 받았습니다.`,pid);
  if(c.to===U)note('FA',pid?`${tname(c.from)}이(가) 보상선수로 ${G.players[pid].name}을(를) 데려갔습니다. 보상금 ${money(cash)}.`:`${tname(c.from)}이(가) 선수 대신 보상금 ${money(cash)}을(를) 받았습니다.`,pid);
  return c; }
/* 재사용 보호명단은 구단 소유. 옛 단일 명단은 남아 있는 선수 소속으로 한 번 귀속시킨다. */
function compProtLast(tid){ const by=G.protByTeam||{}, old=G.protLast; if(by[tid])return by[tid]; if(!old)return {y:stoveY(),ids:[]};
  let owner=old.tid; if(owner==null){ const ts=[...new Set((old.ids||[]).map(id=>G.players[id]?.team).filter(t=>t!=null))]; if(ts.length===1)owner=ts[0]; }
  if(owner!=null){ const by=G.protByTeam=G.protByTeam||{}; if(!by[owner])by[owner]={...old,tid:owner,ids:[...(old.ids||[])]}; }
  return (G.protByTeam||{})[tid]||{y:stoveY(),ids:[]}; }
function compSubmit(id,prot){ if(G.unemp)return '지금은 맡은 구단이 없습니다.'; /* 야인은 전 구단 보호명단을 낼 수 없다 */ const c=(G.comp||[]).find(x=>x.id===id); if(!c||c.stage!=='protect'||c.to!==ME())return '처리할 명단이 없습니다.'; const g=COMP[c.grade]; const pool=compPool(G.user,compWinter(c)).map(q=>q.id); const P=[...new Set(prot||[])].filter(x=>pool.includes(x)).slice(0,g.prot); /* 같은 선수를 여러 번 넣어도 한 칸 */
  if(!P.length&&pool.length)return `보호선수를 한 명 이상 고르세요(최대 ${g.prot}명). 내지 않으면 ${dmd(c.exp)} 다음 날 운영팀 추천 순으로 냅니다.`; /* 빈 명단은 제출로 보지 않는다(검수 11-06) */
  compProtLast(c.to); /* 구버전 단일 명단도 덮어쓰기 전에 원구단에 보관 */
  const last={y:compWinter(c),tid:c.to,ids:[...P]}; (G.protByTeam=G.protByTeam||{})[c.to]=last; G.protLast=last;
  c.prot=P; c.away0=awayOf(G.user).map(q=>q.id); c.pool0=pool; c.stage='pick'; compAiPick(c); return c.player?`${tname(c.from)}이(가) ${c.player}을(를) 지명했습니다.`:`${tname(c.from)}이(가) 선수 대신 보상금을 택했습니다.`; }
/* AI가 맡은 쪽 단계 처리: old는 막 떠난 구단(그 구단은 G.user와 상관없이 AI로 본다). 보호명단 → 지명 순서, 오류가 나면 보상금으로 끝낸다 */
function compAiSide(tid,old){ return tid===old||tid!==ME(); }
function compCashOut(c){ if(!Array.isArray(c.prot))c.prot=[]; if(c.stage==='protect')c.stage='pick'; return compResolve(c,null); }
function compAiStep(c,old){ try{
    if(c.stage==='protect'&&compAiSide(c.to,old)){ c.prot=aiProtect(c.to,COMP[c.grade].prot,compWinter(c)); c.away0=awayOf(c.to).map(q=>q.id); c.pool0=compPool(c.to,compWinter(c)).map(q=>q.id); /* 제출 시점 후보 고정(검수 11-06) */ c.stage='pick'; c.exp=Math.max(c.exp||0,G.day+3); /* 지명 단계는 평소처럼 3일 */
      if(!compAiSide(c.from,old))compPickMail(c); }
    if(c.stage==='pick'&&compAiSide(c.from,old)){ if(!compAiPick(c))compCashOut(c); }
  }catch(e){ console.error('FA 보상 처리 실패',e); if(c.stage!=='done'&&(compAiSide(c.from,old)||compAiSide(c.to,old)))try{ compCashOut(c); }catch(x){ console.error(x); } } return c.stage==='done'; }
function compAuto(c){ const U=ME(); if(c.stage==='protect'&&c.to===U){ compSubmit(c.id,aiProtect(G.user,COMP[c.grade].prot,compWinter(c))); note('FA','보호선수 명단을 운영팀 추천 순으로 제출했습니다.'); }
    else if(c.stage==='pick'&&c.from===U){ if(!compAiPick(c))compResolve(c,null); } /* 우리 자동 처리도 AI와 같은 기준(선수 가치와 현금 차액 비교). 정원이 차면 보상금 */
    else compAiStep(c); }
/* 안내한 날짜까지는 직접 고를 수 있고, 다음 날 처리 때 자동(검수 11-06). AI 쪽 단계에 멈춘 건(보호명단 작성 중 오류 등)은 날짜와 상관없이 바로 마무리한다 */
function compDaily(){ for(const c of [...(G.comp||[])]){ if(c.stage==='done')continue; const U=ME(); if((c.stage==='protect'&&c.to!==U)||(c.stage==='pick'&&c.from!==U)){ compAiStep(c); continue; } if(G.day<=c.exp)continue; compAuto(c); } }
