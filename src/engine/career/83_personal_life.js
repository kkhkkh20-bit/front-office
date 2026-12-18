/* 개인 지갑은 구단 재정과 분리한다. 월급 선지급은 결산 때 중복 지급하지 않는다. */
/* fx: 활동 효과 수치. 엔진 계산과 화면 효과 칩이 함께 읽는다(이름은 PL_FX_L) */
const PL_FX_L={bond:'친밀도',mor:'선수 기분',mgr:'감독 관계',fan:'팬 여론',loy:'스카우트 충성도',press:'언론 논조',ob:'OB 친분',rep:'명성',rel:'거래 관계',study:'실무 교육',sch:'고교 감독 친분',own:'구단주 친밀도',trust:'구단주 신뢰'};
const PERSONAL_ACT={chat:{l:'차 한잔·안부',cost:0,days:7,bond:1,fx:{mor:.5}},meal:{l:'선수와 식사',cost:1,days:7,bond:4,fx:{mor:1}},rehab:{l:'재활 선수 방문',cost:1,days:7,bond:3,fx:{mor:1}},study:{l:'단장 실무 교육',cost:15,days:30,fx:{study:1}},community:{l:'지역 야구 봉사·기부',cost:5,days:60,fx:{rep:1}},network:{l:'다른 단장과 식사',cost:2,days:14,bond:3,fx:{rel:1}},
  team:{l:'선수단 회식(사비)',cost:8,days:45,fx:{mor:2,mgr:1}},fan:{l:'팬 이벤트 사비 후원',cost:15,days:90,fx:{fan:2}},scout:{l:'스카우트 출장비 보태기',cost:5,days:30,fx:{loy:3}}}; /* 봉사 60일·회식 45일·팬 후원 90일(11-13 조절) */
/* owner 12-12 (cafe): cost unit is 100만원 (money0). network 4->2 (400만->200만), player meal 2->1 (200만->100만), team dinner 8 (800만) kept.
   Cheaper meals stay unspammable: 14-day cooldown, 45 days per GM, 2 paid acts a week, plDim per GM (365 days), and PL_MEAL_REL_CAP relation from GM meals per season.
   AI GMs run the same personalActivity, so the same costs and limits apply (parity). */
const PL_MEAL_REL_CAP=8;
function plMealY(S){ const y=G.year; if(!S.mealY||S.mealY.y!==y)S.mealY={y,n:0}; return S.mealY; }
/* 생활 등급(집·차): 한 번 올리면 내려가지 않는다. 효과는 체면뿐(구단주와 친밀도 +1, 단장 카드 표시). 매달 유지비·야인 생활비는 LIVE_UP·LIVE_UNEMP(11-09) */
const LIFE_FX={own:1};
const PERSONAL_LIFE=[{l:'원룸 · 대중교통'},{l:'전세 아파트 · 중형차',cost:30},{l:'신축 아파트 · 대형 세단',cost:100},{l:'한강뷰 아파트 · 수입차',cost:300}];
function personalLifeUp(){ if(G.unemp)return '지금은 할 수 없습니다.'; const S=personalState(), lv=S.life||0, N=PERSONAL_LIFE[lv+1]; if(!N)return '이미 가장 높은 생활 등급입니다.'; if(S.cash<N.cost)return `개인 잔액이 부족합니다(${money(N.cost)} 필요). 구단 돈은 사용하지 않습니다.`;
  S.cash-=N.cost; S.spent+=N.cost; S.life=lv+1; const ind=team(G.user).indie; if(!ind)cwRapAdd('own',LIFE_FX.own); const text=`생활 등급: ${N.l}.${ind?' 모기업이 없는 구단이라 구단주 친밀도는 그대로입니다.':` 구단주가 "단장이 체면은 서야지" 합니다. 구단주 친밀도 상승.`}`; /* 독립구단은 친밀도를 올리지 않으므로 안내도 빼기(검수 11-09zc) */ S.history.unshift({day:G.day,text,amount:-N.cost}); S.history.length=Math.min(S.history.length,40); return text; }
function personalState(tid=G.user){if(tid!==G.user)return aiPersonalState(tid);if(!G.personal)G.personal={cash:Math.max(0,G.myC?.earn||0),spent:0,advance:{},settled:{},months:{},last:{},contacts:{},history:[],study:0};const S=G.personal;for(const k of ['advance','settled','months','last','contacts'])S[k]=S[k]||{};S.history=S.history||[];return S;}
function personalSalary(amount,why){const S=personalState();S.cash+=amount;S.history.unshift({day:G.day,text:why,amount});S.history.length=Math.min(S.history.length,40);}
function personalMonthlyPay(){if(ovgmJob())return ovgmPay();if(G.unemp)return;const C=myCInit();if(!C||C.tid!==G.user)return;const S=personalState(),o=dobj(G.day),month=o.y+':'+o.m,key=month+':'+C.tid,year=fyNow(),ak=year+':'+C.tid;
  if(S.settled[year]||year<C.y0||year>C.y1)return;const paid=S.advance[ak]??S.advance[year]??0;
  if(S.months[key]||S.months[month]&&paid>0)return;const amount=Math.max(0,Math.min(Math.round(C.sal/12),myCYearSal(C,year)-paid)); /* owner 12-18: an in-season start stops at its share */if(amount){S.months[key]=amount;S.advance[ak]=paid+amount;delete S.advance[year];personalSalary(amount,'단장 월급');}}
function personalSettle(amount){const S=personalState(),year=fyNow();if(S.settled[year])return;const ak=year+':'+(myCInit()||{}).tid,advance=S.advance[ak]??S.advance[year]??0;S.settled[year]=true;personalSalary(Math.max(0,amount-advance),'단장 연봉 잔액 정산');for(const k in S.advance)if(k===String(year)||k.startsWith(year+':'))delete S.advance[k];}
function friendshipScore(p,tid=G.user){return (tid===G.user?G.personal:team(tid)?.gm?.personal)?.contacts?.['pl:'+p.id]?.bond??30;}
function friendshipLabel(p,tid=G.user){const n=friendshipScore(p,tid);return n>=75?'각별한 사이':n>=55?'마음을 여는 사이':n>=40?'친근한 사이':n>=25?'알아가는 중':'거리를 두는 사이';}
function personalAdvice(p,kind){const lv=G.personal?.study||0;if(!lv||p.team!==G.user)return [];const lines=[];
 if(kind==='contract'){lines.push(`현재 연봉은 ${money(p.sal)}입니다. 연장 계약은 한 시즌 성적과 남은 보유 기간을 함께 보세요.`);if(lv>=2){const peers=Object.values(G.players).filter(q=>q.team!=null&&!q.prospect&&q.isP===p.isP&&Math.abs(q.age-p.age)<=2&&q.sal>0).map(q=>q.sal).sort((a,b)=>a-b);const n=peers.length,med=n%2?peers[(n-1)/2]:(peers[n/2-1]+peers[n/2])/2;/* 짝수면 가운데 두 값의 평균(검수 11-09zc) */if(n)lines.push(`같은 투타 구분·비슷한 나이 선수 ${n}명의 연봉 중앙값은 ${money(med)}입니다. 성적과 역할이 같다는 뜻은 아닙니다.`);}if(lv>=3)lines.push(p.age>=31?'장기 계약은 후반부 기량 하락과 방출 비용까지 검토하세요.':'주전 기회가 제한되면 보유 기간이 길어도 육성 계획을 먼저 세우세요.');if(lv>=4)lines.push(p.injOut>0?`현재 ${p.injOut}일 재활이 남았습니다. 복귀 이후 상태를 보고 계약 규모를 판단하세요.`:'부상 이력과 최근 출장량을 계약 화면에서 함께 확인하세요.');if(lv>=5)lines.push('같은 포지션의 대체 선수와 다음 시즌 고정 지출을 비교한 뒤, 필요한 역할에 맞는 기간과 연봉을 제안하세요.');}
 else {lines.push('해외연수는 프로그램마다 목표 능력이 다릅니다. 현재 약점과 다음 시즌 맡길 역할에 맞춰 고르세요.');if(lv>=2)lines.push('선수당 비용에 프로그램 공통 비용이 더해집니다. 여러 명을 보낼 때도 공통 비용은 프로그램별로 계산합니다.');if(lv>=3)lines.push('개별 연수 화면의 성장·부상 확률은 이 선수와 담당 코치 기준입니다. 높은 확률도 성공을 보장하지는 않습니다.');if(lv>=4)lines.push(p.injOut>0?'현재 부상 중이므로 연수 신청보다 재활을 먼저 마쳐야 합니다.':'연수 출발·귀국 날짜와 시즌 준비 일정을 함께 확인하세요.');if(lv>=5)lines.push('귀국 기록의 전후 능력과 비용을 비교하세요. 다음 연수는 이전 결과를 보고 계속할지 결정할 수 있습니다.');}
 return lines;}
function contactRecord(key,tid=G.user,store){const S=store||personalState(tid);return S.contacts[key]||(S.contacts[key]={bond:30,history:[],talk:{}});}
function personalOwnerContact(tid=G.user,actor=G.user,store){const person=bossOf(tid).own.id,S=store||personalState(actor),key='own:'+tid,old=S.contacts[key];if(old&&(!old.person||old.person===person)){old.person=person;return old;}if(old?.person)S.contacts['own-person:'+old.person]=old;const C=S.contacts['own-person:'+person]||{bond:30,history:[],talk:{}};C.person=person;S.contacts[key]=C;return C;}
/* JSON separates contact aliases. Rebind the newest observed record, never the largest bond. */
function personalGMContactSync(person){const S=G.personal;if(!S)return null;const C=S.contacts=S.contacts||{},pk='gm-person:'+person,live=(G.teams||[]).find(t=>t.gm&&String(t.gm.id)===String(person));
  const keys=[...(live?['gm:'+live.id]:[]),pk,...Object.keys(C).filter(k=>k.startsWith('gm:'))],seen=new Set(),rows=[];
  for(const k of keys){const v=C[k];if(!v||seen.has(v)||(k!==pk&&String(v.person)!==String(person)))continue;seen.add(v);rows.push(v);}
  const last=v=>Math.max(plContactLast(v),v.meal??-1e9,v.call??-1e9),count=v=>(v.history||[]).length+(v.networkTalk||[]).length+Object.keys(v.talk||{}).length;
  rows.sort((a,b)=>last(b)-last(a)||count(b)-count(a));const v=rows[0];if(!v)return null;v.person=person;for(const k of Object.keys(C))if(k===pk||k.startsWith('gm:')&&String(C[k]?.person)===String(person))C[k]=v;C[pk]=v;return v;
}
function personalGMContactsMigrate(){const C=G.personal?.contacts;if(!C)return;const ids=new Set();for(const [k,v]of Object.entries(C))if(k.startsWith('gm-person:'))ids.add(String(v?.person??k.slice(10)));else if(k.startsWith('gm:')&&v?.person!=null)ids.add(String(v.person));for(const id of ids)personalGMContactSync(id);}
function personalGMContact(tid){if(!team(tid)||tid===G.user)return null;const g=gmOf(tid);if(!g)return null;const S=personalState(),key='gm:'+tid,old=S.contacts[key];if(old&&old.person==null)old.person=g.id;if(old?.person!=null)personalGMContactSync(old.person);const C=personalGMContactSync(g.id)||{bond:30,history:[],talk:{}};C.person=g.id;S.contacts[key]=C;S.contacts['gm-person:'+g.id]=C;return C;}
/* 출장(해외 견학) 중이면 그 안내, 아니면 '': 사람을 만나는 활동(식사·단장 면담)이 함께 쉰다(검수 154) */
function personalAway(){const S=G.personal;return S&&S.trip&&G.day<S.trip.to?`${S.trip.l} 출장 중입니다(${dmd(S.trip.to)} 귀국).`:'';}
/* 화면용 단장 친밀도: 단장이 바뀌었으면 새 단장 기록(처음이면 30). 기록을 만들거나 옮기지 않는다(검수 155) */
function personalGMBond(tid){const S=personalState(),g=gmOf(tid);if(!g)return 30;const old=S.contacts['gm:'+tid];if(old&&(!old.person||old.person===g.id))return old.bond;return S.contacts['gm-person:'+g.id]?.bond??30;}
/* ===== 단장 사비 조절(사용자 11-13: 사비로 사는 이득이 너무 쉬웠다) =====
   돈은 맛과 작은 우위만 산다. 1) 한 해에 같은 활동을 거듭할수록 효과가 줄고(PL_DIM) 2) 같은 사람을 자주 만나도 줄며 3) 한 주에 잡을 수 있는 유료 개인 일정은 PL_WEEK개
   4) 사비로 올리는 명성은 한 해 PL_REP_CAP까지 5) 접대성 활동은 '뒷말'(heat)이 쌓여 구설·구단주 경고로 돌아올 수 있고 6) 친분은 만나지 않으면 천천히 식는다 */
const PL_WEEK=2, PL_REP_CAP=2, PL_DIM=.5;
const PL_HEAT={press:3,network:2,fan:1,ob:1,team:.5};
function plDim(L){ return 1/(1+PL_DIM*(L||[]).filter(d=>G.day-d<365).length); }
function plUse(o,k){ o.uses=o.uses||{}; o.uses[k]=[G.day,...(o.uses[k]||[]).filter(d=>G.day-d<365)].slice(0,12); }
const plRound=x=>{ const f=Math.floor(x); return f+(R()<x-f?1:0); };
/* 사비로 올리는 명성: 한 해 상한을 넘으면 더 오르지 않는다. 실제로 오른 만큼 돌려준다 */
function plRepAdd(S,x,tid=G.user,mine=true){ const y=G.year; if(!S.repY||S.repY.y!==y)S.repY={y,n:0}; const v=Math.max(0,Math.min(PL_REP_CAP-S.repY.n,x)); if(v>0){ S.repY.n+=v; if(mine)gmFameAdd(v*10);else {const g=team(tid).gm;g.rep=clamp((g.rep??50)+v,0,100);} } return v; }
/* 효과 크기를 말로만(수치는 보여 주지 않는다) */
const plWord=(d,full)=>d<=0?'그대로입니다':d<full*.45?'조금 올랐습니다':d<full*1.1?'올랐습니다':'크게 올랐습니다';
/* Read availability without rolling the stored week on a GM profile visit. */
function plWeekFull(S){ return S.wk?.w===Math.floor(G.day/7)&&S.wk.n>=PL_WEEK; }
function plWeek(S){ const w=Math.floor(G.day/7); if(!S.wk||S.wk.w!==w)S.wk={w,n:0}; return S.wk; }
function plHeat(S,k,x){ S.heat=Math.round(((S.heat||0)+(x??PL_HEAT[k]??0))*10)/10; }
function personalActivity(kind,target,tid=G.user,ai=false){const mine=tid===G.user&&!ai;const A=PERSONAL_ACT[kind];if(!A||mine&&G.unemp)return '지금 할 수 없는 활동입니다.';const S=mine?personalState():aiPersonalState(tid),last=S.last[kind];if(last!=null&&G.day-last<A.days)return `${A.l}: ${A.days-(G.day-last)}일 뒤 다시 할 수 있습니다.`;if(S.cash<A.cost)return `개인 잔액이 부족합니다(${money(A.cost)} 필요). 구단 돈은 사용하지 않습니다.`;
 if(S.trip&&G.day<S.trip.to)return `${S.trip.l} 출장 중입니다(${dmd(S.trip.to)} 귀국).`;
 if(A.cost>0&&plWeekFull(S))return '이번 주 개인 일정이 꽉 찼습니다. 구단 일이 먼저입니다. 다음 주에 다시 잡으세요.';
 const visit=['chat','meal','rehab','mil'].includes(kind), p=visit&&target!=null?G.players[+target]:null;
 const stale=visit&&target!=null&&p?.team!==tid;
 /* Keep the original week and field order on scheduled attempts, including a
    week with no candidate. A submitted link to a departed player is stale. */
 if(A.cost>0&&!stale)plWeek(S);
 if(kind==='study'&&(S.study||0)>=5)return '실무 교육을 모두 마쳤습니다.';let text='',contact=null;const m=plDim(S.uses&&S.uses[kind]);
 if(kind==='press')text=pressDinner(S,m,tid,mine);
 if(kind==='ob'){text=obSupport(S,m,tid,mine);if(!text)return '우리 구단 출신 OB가 아직 없습니다.';}
 if(visit){if(!p||stale)return '우리 구단 선수를 골라 주세요.';if(kind==='rehab'&&!(p.injOut>0))return '현재 재활 중인 선수가 아닙니다.';if(kind==='mil'&&!milServing(p))return '지금 군 복무 중인 선수가 아닙니다.';contact=contactRecord('pl:'+p.id,tid,S);const mc=plDim(contact.uses&&contact.uses.meet);plUse(contact,'meet');contact.bond=clamp(contact.bond+A.bond*mc,0,100);p.mor=clamp((p.mor??60)+A.fx.mor*mc,0,100);text=`${p.name} · ${A.l}: ${friendshipLabel(p,tid)}.${mc<.6?' 자주 만나 새로운 이야기는 줄었습니다.':''} 능력치·출전은 바꾸지 않습니다.`;}
 if(kind==='network'){const t=G.teams.find(t=>t.id===+target&&t.id!==tid);if(!t)return '다른 구단 단장을 골라 주세요.';contact=mine?personalGMContact(t.id):contactRecord('gm-person:'+(t.id===ME()?'user':t.gm?.id),tid,S);if(contact.meal!=null&&G.day-contact.meal<45)return `${(t.id===ME()?G.gmP:t.gm)?.name} 단장과는 ${dmd(contact.meal+45)}부터 다시 식사할 수 있습니다.`;
  const mc=plDim(contact.uses&&contact.uses.meal);plUse(contact,'meal');contact.meal=G.day;contact.bond=clamp(contact.bond+A.bond*mc,0,100);const MY=plMealY(S),r0=personalTradeRelation(tid,t.id),dr=Math.min(plRound(A.fx.rel*mc),Math.max(0,PL_MEAL_REL_CAP-MY.n)),r1=gmTalkRel(r0,dr);MY.n+=Math.max(0,r1-r0); /* plRound draws before the cap: same R() count capped or not */if(mine)t.rel=r1;else if(t.id===ME())team(tid).rel=r1;else relAdd(relGmKey(t.id),relGmKey(tid),(r1-r0)*2,'meal',null,true);
  /* 최근 거래한 구단 단장과 잦은 식사는 뒷말이 더 붙는다 */ const traded=(mine?(G.trades||[]):(G.lgTrades||[])).some(x=>(x.with===t.id||x.a===tid&&x.b===t.id||x.b===tid&&x.a===t.id)&&x.d!=null&&G.day-x.d<90);plHeat(S,'network',PL_HEAT.network+(traded?2:0));
  const N=teamNeeds(t.id),rumor=N.weak.length?`식사 자리에서 ${SLOTK[N.weak[0]]} 보강을 고민한다는 이야기를 들었습니다.`:N.money==='tight'?'연봉 부담을 덜고 싶어 한다는 눈치입니다.':'급한 자리는 없다며 말을 아꼈습니다.';
  text=`${tname(t.id)} ${(t.id===ME()?G.gmP:t.gm)?.name} 단장과 식사했습니다. ${rumor} 관계는 ${plWord(personalTradeRelation(tid,t.id)-r0,1)}.${MY.n>=PL_MEAL_REL_CAP?' 올해는 식사만으로 관계가 더 오르지 않습니다.':''}`;}
 if(kind==='study'){S.study=Math.min(5,(S.study||0)+A.fx.study);text=`실무 교육 ${S.study}/5: 선수 정보의 관리(계약)·육성(연수) 탭에서 판단 참고를 확인할 수 있습니다.`;}
 if(kind==='team'){const P=playersOf(tid);if(!P.length)return '선수단이 없습니다.';for(const q of P)q.mor=clamp((q.mor??60)+A.fx.mor*m,0,100);const mg=G.mgr[tid];let md=0;if(mg&&!mg.interim){md=plRound(A.fx.mgr*m);mg.rel=clamp(mg.rel+md,0,100);}const say=mine?mySay('treat'):'';text=`${say?`"${say}" `:''}선수단 회식: 분위기가 ${m<.6?'조금 풀렸습니다. 회식이 잦아 예전만큼 반기지는 않습니다':'좋아졌습니다'}${md?'. 감독도 고마워합니다':''}. 구단 예산은 쓰지 않았습니다.`;}
 if(kind==='fan'){const pr=personalPR(tid);const f0=pr.fan;pr.fan=clamp(pr.fan+A.fx.fan*m,0,100);text=`팬 이벤트 사비 후원: 팬 여론이 ${plWord(personalPR(tid).fan-f0,A.fx.fan)}. "단장이 자기 돈으로 쐈다"는 글이 커뮤니티에 올라옵니다.`;}
 if(kind==='scout'){const L=(mine?G.scouts:G.lgStaff?.[tid]?.sc)||[];if(!L.length)return '우리 구단 스카우트가 없습니다.';for(const s of L)s.loy=clamp((s.loy??50)+A.fx.loy*m,0,100);text=`스카우트 ${L.length}명 출장비 보태기: 다른 구단 제안에 ${m<.6?'조금 덜':'덜'} 흔들립니다.`;}
 if(kind==='community'){const v=plRepAdd(S,plRound(A.fx.rep*m),tid,mine);cityRelAdd(tid,1.5*m);if(!team(tid).indie)cwRapAdd('own',m>=.6?1:0,tid);text=`지역 야구 봉사·기부: 지역에서 좋게 봅니다${v?'. 단장 평판도 조금 올랐습니다':''}. 구단 예산은 사용하지 않았습니다.`;}

 if(kind==='owner'){if(team(tid).indie)return '모기업이 없는 구단입니다.';const own=bossOf(tid).own;contact=personalOwnerContact(tid,tid,S);const v=cwRapAdd('own',A.fx.own*m,tid);contact.bond=cwRap('own',tid);text=own.name+' 구단주와 식사했습니다. 친밀도가 '+plWord(v,A.fx.own)+'.';}
 if(kind==='agent'){const ag=(G.agents||[]).find(x=>String(x.id)===String(target)&&!x.self);if(!ag)return '에이전트를 골라 주세요.';contact=contactRecord('ag:'+ag.id,tid,S);agRelAdd(ag,A.fx.rel*m,'단장 사비 식사',tid);contact.bond=agRel(ag,tid);text=ag.name+' 에이전트와 식사했습니다.';}
 plUse(S,kind);if(A.cost>0)plWeek(S).n++;if(PL_HEAT[kind]&&kind!=='network'&&kind!=='press')plHeat(S,kind);
 S.cash-=A.cost;S.spent+=A.cost;S.last[kind]=G.day;S.history.unshift({day:G.day,text,amount:-A.cost});S.history.length=Math.min(S.history.length,40);if(contact){personNetworkNote(contact,{day:G.day,kind,text});contact.history.unshift({day:G.day,kind,text});contact.history.length=Math.min(contact.history.length,12);}return text;
}
/* 뒷말이 쌓이면 구설: 매달 1일 확인(구단주 경고·평판 하락). 뒷말은 매달 20%씩 사그라든다 */
function plHeatMonth(S,tid=G.user,ai=false){const mine=!ai; const h=S.heat||0; if(h<=0)return; if((!mine||!G.unemp)&&h>=6&&R()<(h-5)*.08){ const t=team(tid); t.trust=clamp(t.trust-2,0,100); if(mine)gmFameAdd(-10);else {const g=team(tid).gm;g.rep=clamp((g.rep??50)-1,0,100);} if(!t.indie)cwRapAdd('own',-1,tid);
   if(mine)news('언론',`${meCall()} 사적 모임 잦다는 뒷말`,`기자·다른 구단 관계자와의 잦은 사적 자리를 두고 "구단 일을 개인 인맥으로 푼다"는 말이 나옵니다. 구단주실도 자제를 당부했습니다.`,-1,{fanW:1});
   if(!mine)personalNewsTone(personalPR(tid),-1,outletMul(outletPick(team(tid).gm.name+' 사적 모임 잦다는 뒷말'),-1),1,tid);
   personalLog(S,'사적 모임이 잦다는 뒷말에 구단주가 자제를 당부했습니다.',0); S.heat=Math.round(h*.4*10)/10; return; }
  S.heat=Math.round(h*.8*10)/10; }
/* 친분은 만나지 않으면 천천히 식는다(커뮤니티 11-17: 프리시즌을 다녀오면 전부 한꺼번에 떨어졌다).
   마지막 교류(개인 활동·면담·선수 대화) 뒤 날수에서 공식 일정(스프링캠프·출장)을 뺀다. 60일까지는 그대로, 그 뒤 석 달에 걸쳐 매달 기본(30) 쪽으로 최대 6%까지.
   한 사람이 별칭 키(gm:구단·gm-person:ID)로 두 번 있어도 한 번만 식는다 */
const PL_GRACE=60, PL_RAMP=90, PL_DECAY=.06;
function personalTripSpans(S){ const L=[...(S?.trips||[]),...(S?.trip?[S.trip]:[])]; for(const x of S?.history||[])if(Number.isFinite(x.day)&&String(x.text||'').includes('프런트 견학:'))L.push({from:x.day,to:x.day+14}); const M=new Map();for(const t of L){const from=t.from??t.to-14,to=t.to;if(Number.isFinite(from)&&Number.isFinite(to)&&to>from)M.set(from+':'+to,{from,to});}return [...M.values()].sort((a,b)=>a.from-b.from||a.to-b.to); }
function personalMigrate(){const S=G&&G.personal;if(S){S.trips=personalTripSpans(S);personalGMContactsMigrate();}try{gmContactMigrate();gmInvMigrate();}catch(e){}try{personalInvRefund();}catch(e){}return S;}
function plDutyDays(a,b,mine=true){ if(!(b>a))return 0; const L=[];for(let y=dobj(a).y;y<=dobj(b).y;y++)L.push({from:dnum(y,1,25),to:dnum(y,3,5)});if(mine)L.push(...personalTripSpans(G.personal).map(t=>({...t,to:Math.min(t.to,G.day)})));let n=0,end=a;for(const t of L.sort((x,y)=>x.from-y.from)){const s=Math.max(a,t.from,end),e=Math.min(b,t.to);if(e>s){n+=e-s;end=e;}}return n; }
function plIdle(last,mine=true){ if(!Number.isFinite(last)||G.day-last>3650)return 1e9; return Math.max(0,G.day-last-plDutyDays(last,G.day,mine)); } /* mine=false: AI끼리는 우리 단장 출장을 빼지 않는다 */
function plContactLast(C){ let d=-1e9; for(const L of [C.history,C.networkTalk,Object.values(C.talk||{})])for(const x of Array.isArray(L)?L:[])if(x&&Number.isFinite(x.day))d=Math.max(d,x.day); if(Number.isFinite(C.seen))d=Math.max(d,C.seen); return d; }
function plDecayRate(idle){ return idle<=PL_GRACE?0:PL_DECAY*Math.min(1,(idle-PL_GRACE)/PL_RAMP); }
function plBondDecay(S,mine=true){ const done=new Set(); for(const k in S.contacts){ const C=S.contacts[k]; if(!C||typeof C.bond!=='number'||done.has(C))continue; done.add(C); const r=plDecayRate(plIdle(plContactLast(C),mine)); if(r>0)C.bond=Math.round((C.bond+(30-C.bond)*r)*10)/10; } }
function playerTalkContext(p){return JSON.stringify([squadRole(p),p.injOut||0,p.promise?.until,p.promise?playPromKept(p):null,p.sal,p.yrs,p.listed,Math.floor((p.mor??60)/20),talkEvent(p)?.t]);}
function personalTalkReply(p,kind,line){const C=contactRecord('pl:'+p.id),last=C.talk[kind],key=playerTalkContext(p);if(last&&last.key===key&&last.day===G.day)return `앞서 말씀드린 상황은 그대로입니다. ${last.line}`;
 /* 첫마디·약속·보직 덧말은 매번 같은 문장이 붙어 반복이 심했다(사용자 11-14): 첫마디는 말투별로 가끔만, 본문이 이미 말한 약속·보직은 다시 붙이지 않는다 */
 const pw=typeof pvWarm==='function'; const warm=C.bond>=55?(pw?pvWarm(p):'단장님께는 편하게 말씀드릴 수 있겠네요. '):pw?'':p.pers?.temp>=15?'솔직하게 말씀드리겠습니다. ':p.pers?.pro>=15?'제 역할부터 제대로 해내겠습니다. ':'';
 const said=/약속|출전 기회/.test(line)||!!(p.promise&&line.includes(dmd(p.promise.until)));
 const promise=p.promise&&!said?playPromKept(p)?' 지난번 출전 기회 약속을 챙겨주신 건 기억하고 있습니다.':` ${dmd(p.promise.until)}까지 기회를 건의해 주신 약속은 기다리고 있습니다.`:'';
 const role=squadRole(p);
 const context=kind==='ask'?p.injOut>0?(line.includes(p.injOut+'일')?'':` 지금은 ${p.injOut}일 남은 재활을 마치는 게 먼저입니다.`):(!role||line.includes(role)?'':[` 지금 맡은 역할은 ${role}입니다.`,` 요즘은 ${role}(으)로 나가고 있습니다.`,` 지금 자리는 ${role}입니다.`][Math.floor(u01('ptr'+p.id+':'+(p.pvN||0),G.day)*3)%3]):'';
 const answer=warm+line+promise+context;C.talk[kind]={day:G.day,key,line};personNetworkNote(C,{day:G.day,kind,text:answer});C.history.unshift({day:G.day,kind,text:answer});C.history.length=Math.min(C.history.length,12);return answer;
}
function ownerPersonalReport(){const t=team(G.user),goal=goalStatus(),C=personalOwnerContact(),rank=goal?.rank.cur;const focus=t.owner==='profit'?`현금 ${money(t.cash)}과 다음 시즌 고정 지출부터 관리하세요.`:t.owner==='pr'?`팬 여론 ${Math.round(G.pr?.fan??50)}을 지켜보고 있어요. 지역 팬들과도 만나세요.`:rank?`현재 ${rank}위예요. 목표 ${goal.rank.t}위까지 선수단의 부족한 자리를 메워 주세요.`:'개막 전에 약한 포지션과 예산 계획부터 보고하세요.';const prior=C.talk.report;const key=JSON.stringify([G.year,rank,Math.round(t.cash/100),t.owner,Math.round(t.trust/10)]);const result=(prior?.key===key?'지난 보고 이후 큰 변화는 없군요. ':t.trust>=70?'계속 맡겨 볼 만하군요. ':'상황을 구체적으로 봅시다. ')+focus;C.talk.report={day:G.day,key,line:result};return result;}
function gmPersonalReply(tid,topic){const t=team(tid);if(!t||tid===G.user)return '지금은 면담할 수 없습니다.';if(!['plan','trade','check'].includes(topic))return '현재 구단 계획이나 선수 거래에 관해 이야기합시다.';
 const m=gmOf(tid),C=personalGMContact(tid),N=teamNeeds(tid),mode=['contend','mid','rebuild'].includes(t.mode)?t.mode:N.contend?'contend':'mid';
 const strategy={contend:'우승 도전 단계입니다. 당장 주전과 불펜의 빈자리를 채우는 쪽을 보겠습니다.',mid:'전력 정비 단계입니다. 필요한 자리만 보강하고 어린 주전의 자리는 지키겠습니다.',rebuild:'재건 단계입니다. 두세 시즌 뒤를 보고 젊고 오래 보유할 선수를 모으겠습니다.'}[mode];
 const need=N.weak.length?'우선 보강할 자리는 '+N.weak.map(k=>SLOTK[k]).join('·')+'입니다.':'지금은 뚜렷하게 급한 포지션이 없어 조건을 더 따져보겠습니다.';
 const budget=N.money==='tight'?'연봉 여유가 적어 보장 금액과 남은 계약을 먼저 봅니다.':N.money==='rich'?'연봉을 감당할 여유는 있지만 그만한 역할이 있는 선수를 찾습니다.':'연봉과 남은 계약을 선수의 역할에 맞춰 보겠습니다.';
 const styles={hard:'선수값에서는 쉽게 물러서지 않겠습니다.',prospect:'어린 선수의 성장 여지와 남은 보유 기간을 높게 봅니다.',data:'한동안의 컨디션보다 여러 시즌의 기록과 계약을 비교합니다.',loyal:C.bond>=55?'서로 약속을 지켜 온 관계는 협상에서도 생각하겠습니다.':'한 번의 좋은 말보다 거래를 지키는 모습을 보고 관계를 쌓겠습니다.',gambler:'우승 경쟁에 필요한 확실한 전력이라면 큰 거래도 검토하겠습니다.',miser:'같은 역할이면 연봉 부담이 적은 선수가 먼저입니다.'};
 const listed=domestic(tid).filter(p=>p.aiListed&&!p.ys).sort((a,b)=>b.sal-a.sal||a.id-b.id)[0],market=listed?`공개 매물에는 ${listed.name}(${posLabel(listed)}, ${listed.age}세)이 있습니다.`:'현재 공개한 매물은 없습니다.';
 const key=JSON.stringify([m.id,m.trait,mode,N.weak,N.money,listed?.id,Math.floor(C.bond/15),Math.floor((t.rel??50)/5)]),old=C.talk[topic],repeat=old?.day===G.day&&old.key===key;
 const line=topic==='plan'?strategy+' '+need+' '+budget:topic==='trade'?need+' '+market+' '+budget+' '+(styles[m.trait]||styles.hard):(C.bond>=55?'편하게 이야기할 사이가 됐네요. ':'인사는 나눴지만 관계는 차근차근 쌓아갑시다. ')+`개인 친밀도는 ${relLabel(C.bond)}, 양 구단 관계는 ${relLabel(t.rel??50)}입니다. `+(styles[m.trait]||'');
 C.talk[topic]={day:G.day,key,line};if(!repeat){C.history.unshift({day:G.day,kind:'talk:'+topic,text:line});C.history.length=Math.min(C.history.length,12);}
 return `${m.name}: ${repeat?'오늘 말씀드린 기준은 같습니다. '+(topic==='plan'?strategy:topic==='trade'?need:'양 구단 관계와 개인 친분은 따로 쌓아가겠습니다.'):line}`;}
/* ===== 사비 쓰기 2(사용자 11-09): 기자 접대·OB 후원·장학재단·해외 프런트 견학·재테크·야인 생활비. 모두 개인 지갑만 쓰고, 옛 저장은 필드가 없으면 처음 상태로 본다 ===== */
PERSONAL_ACT.press={l:'기자 접대',cost:3,days:21,fx:{press:5}}; PERSONAL_ACT.ob={l:'OB 후원',cost:10,days:90,fx:{ob:5,rep:1}};
/* 기자 접대가 들켰을 때 직접 효과(기사 영향은 따로 더해진다) */
const PRESS_CAUGHT={trust:-3,fan:-2};
const pmoney=v=>{v=mvAdj(v);const m=Math.round(Math.abs(v)*100);return m%100===0?money0(v):(v<0?'-':'')+(m>=10000?Math.floor(m/10000)+'억 ':'')+(m%10000).toLocaleString('ko-KR')+'만';}; /* 개인 지갑은 만 원 단위까지: 2만 원이 0원으로 보이던 문제(검수 11-09zc) */
function personalLog(S,text,amount){S.history.unshift({day:G.day,text,amount});S.history.length=Math.min(S.history.length,40);}
/* 기자 접대: 1년 안에 접대한 횟수마다 들킬 확률이 8%p씩 오른다(첫 번째 8%, 최대 60%) */
function pressRisk(S=G.personal){const L=S?.pressLog||[];return Math.min(.6,.08+.08*L.filter(d=>G.day-d<365).length);}
function pressRiskWord(S=G.personal){ const r=pressRisk(S); return r<.15?'낮음':r<.3?'보통':'높음'; }
function pressDinner(S,m=1,tid=G.user,mine=tid===G.user){const pr=personalPR(tid);const risk=pressRisk(S);(S.pressLog=S.pressLog||[]).unshift(G.day);S.pressLog.length=Math.min(S.pressLog.length,12);plHeat(S,'press');
 if(R()<risk){const t=team(tid),say=mine?mySay('down','press'):'';t.trust=clamp((t.trust??50)+PRESS_CAUGHT.trust,0,100);pr.fan=clamp(pr.fan+PRESS_CAUGHT.fan,0,100);plHeat(S,'press',2);
  if(mine)news('언론',`${meCall()}, 기자들과 사적 술자리 구설`,`${meCall()}이(가) 출입 기자들에게 사비로 식사를 대접했다는 이야기가 퍼졌습니다. "언론을 관리하려 한다"는 비판과 함께 팬들 사이에서도 말이 나옵니다.${say?` 단장은 "${say}"라고만 했습니다.`:''}`,-2,{fanW:1});
  if(!mine)personalNewsTone(pr,-2,outletMul(outletPick(team(tid).gm.name+' 기자들과 사적 술자리 구설'),-2),1,tid);
  return '기자 접대가 새어 나갔습니다. 구설 기사가 나 언론 논조와 팬 여론이 나빠졌고, 구단주도 불쾌해합니다.';}
 const p0=pr.press;pr.press=clamp(pr.press+PERSONAL_ACT.press.fx.press*m,0,100);
 return `기자 접대: 논조가 ${plWord(pr.press-p0,PERSONAL_ACT.press.fx.press)}${m<.6?' 자주 만나 예전만 못합니다':''}. 날마다 조금씩 원래대로 돌아갑니다. 다음 접대가 들킬 위험: ${pressRiskWord(S)}.`;}
/* OB 후원: 우리 구단 출신 OB 친분 +5, 명성 +1. 아직 자리가 없는 우리 레전드가 친분에 따라 코치로 돕겠다고 나선다(은퇴식 '구단에 남기기'와 같은 우선 협상·20% 할인) */
function obSupport(S=personalState(),m=1,tid=G.user,mine=tid===G.user){const belongs=o=>o.tys?!!o.tys[tid]?.ys:o.team===tid;obInit();const L=G.ob.filter(belongs); /* 우리 구단에서 뛰다 다른 구단에서 은퇴한 OB도 후원 대상(OB 명단과 같은 기준, 검수 11-22) */if(!L.length)return null;const X=PERSONAL_ACT.ob.fx;for(const o of L){if(mine)o.bond=(o.bond||0)+X.ob*m;else {o.bonds=o.bonds||{};o.bonds[tid]=(o.bonds[tid]||0)+X.ob*m;}}const rv=plRepAdd(S,plRound(X.rep*m),tid,mine);
 const C=obCands('coach').filter(o=>belongs(o)&&!(G.cmarket||[]).some(c=>c.ob===o.id&&c.res!=null)) /* review11 12-12: never take a candidate any club already holds first rights on */.sort((a,b)=>b.fame-a.fame)[0];let extra='';
 if(C&&R()<clamp(.15+(mine?C.bond:C.bonds?.[tid]||0)/200,.15,.6)){const c=obCoach(C);c.sal=round5(c.sal*.8);c.res=tid;if(!mine)c.aob=tid;G.cmarket=(G.cmarket||[]).filter(x=>x.ob!==C.id);G.cmarket.unshift(c);extra=` ${C.name}: "단장님이 이렇게까지 챙기시는데 저도 돕겠습니다." 코치 후보 맨 앞에 올라왔습니다(${CROLE[c.role].l}, 연 ${money(c.sal)}, 몸값을 낮춰 줌).`;}
 return `OB회 후원: 우리 구단 출신 OB ${L.length}명과 가까워졌습니다${rv?'. 단장 평판도 조금 올랐습니다':''}.${extra}`;}
/* 해외 프런트 견학: 스토브리그에 1년 한 번, 2주 출장. 실무 교육을 한 단계 올린다(이미 5단계면 명성 +2) */
/* 견학 공통 효과: 실무 교육 +study, 이미 5단계면 대신 명성 +done */
const TOUR_FX={study:1,done:2};
const TOUR={mlb:{l:'MLB 프런트 견학',cost:50,rep:1},mlb4:{l:'MLB 데이터·육성 부서 연수(4주)',cost:150,rep:2,days:28,c:'us'},npb:{l:'NPB 프런트 견학',cost:30,rep:0}};
function personalTour(k){const T=TOUR[k];if(!T||G.unemp)return '지금은 갈 수 없습니다.';const S=personalState();if(period()!=='off')return '프런트 견학은 스토브리그(포스트시즌이 끝난 뒤)에만 갈 수 있습니다.';if(S.tourY===G.year)return '올해는 이미 견학을 다녀왔습니다(1년 한 번).';if(S.cash<T.cost)return `개인 잔액이 부족합니다(${money(T.cost)} 필요). 구단 돈은 사용하지 않습니다.`;
 S.cash-=T.cost;S.spent+=T.cost;S.tourY=G.year;S.trips=personalTripSpans(S);const td=T.days||14;S.trip={from:G.day,to:G.day+td,l:T.l};S.trips.push({from:G.day,to:G.day+td});try{gmAbroadSweep();}catch(e){} /* QC 12-18: site bookings during the trip are cancelled now */S.tours=(S.tours||0)+1;let gain='';if((S.study||0)<5){S.study=Math.min(5,(S.study||0)+TOUR_FX.study);gain=`실무 교육 ${S.study}/5`;}const rep=plRepAdd(S,T.rep+(gain?0:TOUR_FX.done));
 /* 자리를 비우는 값(11-13): FA 시장이 열린 동안 떠나면 성적을 바라는 구단주가 못마땅해한다 */ let away='';{const t=team(G.user);if(G.fa&&G.fa.open&&!G.fa.closed&&!t.indie){if(t.owner==='win')t.trust=clamp(t.trust-1,0,100);cwRapAdd('own',-1);away=' FA 시장이 열린 때 자리를 비워 구단주실 눈치가 보입니다.';}}
 const say=mySay('up','tour'),text=`${say?`"${say}" `:''}${T.l}: ${dmd(S.trip.to)}까지 출장. ${[gain,rep?'단장 평판이 조금 올랐습니다':''].filter(Boolean).join(', ')}.${away}${sisTour(k)}`; /* 그 나라 구단들과 관계(98_sister_club.js) */personalLog(S,text,-T.cost);return text;}
/* 개인 장학재단: 설립 3,000만 + 매년 1월 500만. 해마다 명성 +1·팬 여론 +1, 연고 지역 고교 유망주 한 명에게 장학금(그 학교 감독 친분 +4) */
const FOUND={cost:30,year:5,fx:{rep:1,fan:1,sch:4}};
/* 장학재단 연고 인연: 재단을 오래 운영할수록 연고 출신 FA가 우리 구단을 조금 더 반긴다(해마다 조금, 상한 있음). 지역 관계(시설 지자체 협의)에도 보탬 */
const FOUND_FA={per:.005,max:.03};
function foundTie(p,tid){ const F=G.personal&&G.personal.found; if(!F||G.unemp||tid!==G.user||!p)return 0; if(F.area!=null&&teamArea(G.user)!==F.area)return 0; const yrs=Math.max(0,G.year-F.y); if(!yrs)return 0; const tie=homeTie(p,tid)||(p.area!=null&&p.area===F.area); return tie?Math.min(FOUND_FA.max,yrs*FOUND_FA.per):0; }
function foundAward(F){const P=(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&!p.college&&p.school&&(!F.area||p.area===F.area)&&!F.list.some(x=>x.pid===p.id)).map(p=>{ const r=scoutReport(p); return {p,v:r?(r.ofp??r.cur??0):0}; }).sort((a,b)=>b.v-a.v).map(x=>x.p); /* 실제 잠재력이 아니라 우리 스카우트 추정(오차 포함)으로 고른다(검수 11-09e #30) */
 const p=P[0];let sc=p?schOf(p):null;if(!sc){const L=Object.values(schList()).filter(s=>!F.area||s.area===F.area);sc=L.length?L[Math.floor(R()*L.length)]:null;}if(!sc)return '';if(!G.unemp&&G.user!=null&&teamArea(G.user)===sc.area)schAdd(sc,FOUND.fx.sch); /* 재단의 지역과 현재 구단 연고가 이어질 때만 구단 관계가 오른다. */
 F.list.unshift({y:G.year,pid:p&&sc.n===p.school?p.id:null,name:p&&sc.n===p.school?p.name:null,school:sc.n});F.list.length=Math.min(F.list.length,10);return F.list[0].name?`${sc.n} ${F.list[0].name}`:`${sc.n} 야구부`;}
function personalFound(){if(G.unemp)return '지금은 할 수 없습니다.';const S=personalState();if(S.found)return '이미 장학재단을 운영하고 있습니다.';if(S.cash<FOUND.cost)return `개인 잔액이 부족합니다(${money(FOUND.cost)} 필요). 구단 돈은 사용하지 않습니다.`;
 S.cash-=FOUND.cost;S.spent+=FOUND.cost;const F=S.found={y:G.year,paid:G.year,area:teamArea(G.user),list:[]};const who=foundAward(F);plRepAdd(S,FOUND.fx.rep);cityRelAdd(G.user,3);const say=mySay('up','found');
 news('구단',`${meCall()}, 사비로 고교 야구 장학재단 설립`,`${meName()||'단장'} 장학재단이 문을 열었습니다. 연고 지역 고교 야구 선수들을 해마다 돕겠다고 합니다.${who?` 첫 장학생은 ${who}.`:''}${say?` "${say}"`:''}`,2,{fanW:1});
 const text=`장학재단 설립${who?`: 첫 장학생 ${who}. 그 학교 감독과 가까워졌습니다`:''}. 오래 운영할수록 연고 지역에서 단장 이름이 알려집니다. 매년 1월 ${money(FOUND.year)}이 나갑니다.`;personalLog(S,text,-FOUND.cost);return text;}
function foundYear(S){const F=S.found;if(!F||F.paid>=G.year)return;F.paid=G.year;const fy=foundYearCost(F);if(S.cash<fy){personalLog(S,'장학재단: 잔액이 부족해 올해 장학금을 내지 못했습니다.',0);return;}
 S.cash-=fy;S.spent+=fy;const who=[foundAward(F)];for(let i=1;i<foundLv(F);i++)who.push(withRng(rngHash('foundYearX',G.year,i),()=>foundAward(F))); /* 기금 확대(2·3단계) 장학생은 따로 씨앗(본 난수 흐름 그대로) */const rv=plRepAdd(S,FOUND.fx.rep),local=!G.unemp&&(F.area==null||teamArea(G.user)===F.area);if(local){prInit();G.pr.fan=clamp(G.pr.fan+FOUND.fx.fan,0,100);cityRelAdd(G.user,2);news('구단',`${meName()||'단장'} 장학재단, ${G.year}년 장학금 전달`,`올해 장학생은 ${who.filter(Boolean).join(', ')||'연고 지역 고교 야구부'}입니다.`,1);}
 personalLog(S,`장학재단 ${G.year}년 장학금${who.some(Boolean)?`: ${who.filter(Boolean).join(', ')}`:''}.${rv?' 단장 평판이 조금 올랐습니다.':''}${local?' 지역 팬들이 반깁니다.':''}`,-fy);}
/* 재테크 폐지(구단주 11-27, 카페 카르텔: 단장 예금만 100억 넘게 쌓였다). 넣어 둔 돈은 옛 저장을 처음 불러올 때 한 번 개인 지갑으로 돌려준다(personalInvRefund).
   본 난수 흐름은 그대로: 예전 재테크는 S.inv가 있으면 매달 1일 시장 흐름(plMarket)을 한 번 뽑았다. 돌려받은 뒤(상품 잔액 0)의 예전 동작과 같게, S.inv가 있는 저장은 계속 한 번 뽑고 버린다 */
const PL_MKT={mu:.0075,sd:.04,crash:.025,cd:-.12};
function plMarket(){ const o=dobj(G.day),k=o.y*100+o.m; if(G.plMkt&&G.plMkt.k===k)return G.plMkt.x; let x=N(PL_MKT.mu,PL_MKT.sd); if(R()<PL_MKT.crash)x+=PL_MKT.cd; G.plMkt={k,x}; return x; }
/* 옛 재테크 잔액을 개인 지갑으로(난수 없음, 두 번 불러도 한 번만) */
function personalInvRefund(){ const S=G&&G.personal; if(!S||!S.inv||typeof S.inv!=='object')return 0; let tot=0; for(const k of Object.keys(S.inv)){ const v=+S.inv[k]; if(Number.isFinite(v)&&v>0)tot+=v; } S.inv={}; delete S.invLog; tot=Math.round(tot*1e4)/1e4; if(tot>0){ S.cash=Math.round(((S.cash||0)+tot)*1e4)/1e4; personalLog(S,`재테크 상품이 없어졌습니다. 넣어 둔 ${pmoney(tot)}을(를) 개인 지갑으로 돌려받았습니다.`,tot); } return tot; }
/* ===== 사비 쓰기 3(구단주 11-27: 100억 넘게 쌓이는 지갑에 쓸 곳). 수입 상품 없이 '쓰는 곳'만.
   원칙: 개인 돈은 선수 연봉·이적료를 내지 않고 선수 능력을 직접 올리지 않는다. 효과는 단장 명성·팬 여론·구단주 친밀도·지역 관계·학교 친분·정보뿐이고,
   한 해 상한(PL_YCAP)과 횟수 제한·반복 감쇠가 있다. AI 단장은 지갑이 없으므로 구단 전력에 닿는 효과는 두지 않는다 */
const PL_YCAP={fan:3,city:6};
function plYAdd(S,k,x){ const y=G.year; if(!S.yc||S.yc.y!==y)S.yc={y}; const v=Math.max(0,Math.min(PL_YCAP[k]-(S.yc[k]||0),x)); if(v>0)S.yc[k]=Math.round(((S.yc[k]||0)+v)*100)/100; return v; }
function plFanAdd(S,x){ prInit(); const v=plYAdd(S,'fan',x); if(v>0)G.pr.fan=clamp(G.pr.fan+v,0,100); return v; }
function plCityAdd(S,x){ const v=plYAdd(S,'city',x); if(v>0)cityRelAdd(G.user,v); return v; }
/* 기부·후원 목록(화면 카드도 이 표를 읽는다). per: 'y'=한 해 한 번, max: 평생 횟수 */
const PL_GIVE={
  cup:{l:'단장배 유소년 야구대회',cost:300,per:'y',fx:{fan:1.5,sch:2,rep:1},d:'연고 지역 초·중학교 팀을 불러 사비로 대회를 엽니다. 지역 학교 감독들과 가까워집니다.'},
  field:{l:'리틀야구장 건립 기부',cost:2000,per:'y',max:5,fx:{fan:1,rep:1,own:1},d:'연고 지역에 리틀야구장 한 곳을 지어 기부합니다. 곳마다 이름이 남고, 지을수록 새 소식으로서 효과는 줄어듭니다.'},
  hof:{l:'야구 박물관·명예의전당 기부',tiers:[1000,3000,10000],tl:['명예 기부자(동)','명예 기부자(은)','명예 기부자(금)'],per:'y',fx:{rep:1,own:1,fan:.5},d:'한국야구 역사 보존 사업에 기부합니다. 한 해 한 단계씩, 단계마다 기부자 명패가 바뀝니다.'},
  academy:{l:'연고지 유소년 아카데미 설립',cost:3000,per:'y',max:1,fx:{fan:1,sch:3,rep:1},d:'연고 지역 초·중학생이 무료로 배우는 야구 아카데미를 세웁니다. 지역 학교 감독들과 가까워지고 지역 팬들이 반깁니다. 선수 능력·지명에는 영향이 없습니다.'},
  equip:{l:'아카데미·학교 장비 기부',cost:100,per:'y',fx:{sch:1,fan:.5},need:'academy',d:'세운 아카데미와 연고 지역 학교 야구부에 배트·포수 장비·피칭머신을 보냅니다.'},
  bonus:{l:'선수단 격려금(사비)',cost:500,per:'y',fx:{bond:2,mgr:1},d:'선수·코치진에게 사비로 격려금을 돌립니다. 단장과의 친분만 쌓이고, 기분·경기력은 바뀌지 않습니다.'},
  aide:{l:'개인 비서·분석가 고용',cost:300,per:'y',fx:{},d:'한 해 동안 개인 비서와 분석가를 둡니다. 다른 구단의 공개 매물과 최근 거래를 정리해 이 화면에서 빨리 봅니다. 거래 조건이나 선수 가치는 바뀌지 않습니다.'},
  statue:{l:'장기 근속 기념 단장 동상',cost:1000,club:1,tenure:10,fx:{},d:'한 구단에서 10시즌 넘게 일한 단장만 세울 수 있습니다. 구장 앞에 이름과 재임 기간이 남는 기념물이며, 다른 효과는 없습니다.'},
  intel:{l:'개인 정보망(리그 소식통)',cost:200,per:'y',fx:{},d:'기자·에이전트·전직 프런트로 이뤄진 개인 소식통을 한 해 동안 씁니다. 다른 구단의 보강 방향·자금 사정을 이 화면에서 봅니다.'}};
/* 장학재단 기금 확대: 2·3단계. 단계마다 한 해 장학생이 한 명 늘고(그 학교 감독 친분) 매년 1월 내는 돈이 늘어난다. 연고 FA 인연(FOUND_FA)은 그대로 */
const FOUND_UP=[null,null,{l:'장학재단 기금 확대',cost:500,year:15},{l:'장학재단 대학 장학 신설',cost:2000,year:40}];
function foundLv(F){ return F?(F.lv||1):0; }
function foundYearCost(F){ const lv=foundLv(F); return lv>=2?FOUND_UP[lv].year:FOUND.year; }
/* 지금 구단에서 일한 시즌 수(취임한 해 포함) */
function personalTenure(){ return G.unemp?0:Math.max(0,G.year-(G.gmSince??G.startY??G.year)+1); }
function personalGiveWhy(k){ const X=PL_GIVE[k]; if(!X)return '없는 항목입니다.'; if(G.unemp)return '구단을 맡고 있을 때만 할 수 있습니다.'; const S=personalState(), g=(S.give||{})[k]||{};
  if(S.trip&&G.day<S.trip.to)return `${S.trip.l} 출장 중입니다(${dmd(S.trip.to)} 귀국).`;
  if(X.per==='y'&&g.y===G.year)return k==='intel'?'올해 소식통 계약이 이미 있습니다.':'올해는 이미 했습니다. 다음 시즌에 다시 할 수 있습니다.';
  if(X.max&&(g.n||0)>=X.max)return k==='academy'?'이미 아카데미를 세웠습니다.':`이미 ${X.max}곳을 지었습니다.`;
  if(X.need&&!(S.give||{})[X.need])return '유소년 아카데미를 먼저 세워야 합니다.';
  if(X.tenure){ const yrs=personalTenure(); if((S.statues||[]).some(x=>x.tid===G.user))return '이 구단에는 이미 동상이 있습니다.'; if(yrs<X.tenure)return `이 구단에서 ${X.tenure}시즌을 채워야 합니다(지금 ${yrs}시즌).`; }
  if(X.tiers&&(g.n||0)>=X.tiers.length)return '가장 높은 기부 단계입니다.';
  const c=personalGiveCost(k); if(S.cash<c)return `개인 잔액이 부족합니다(${money(c)} 필요). 구단 돈은 사용하지 않습니다.`;
  if(k==='cup'&&plWeekFull(S))return '이번 주 개인 일정이 꽉 찼습니다. 다음 주에 다시 잡으세요.';
  return ''; }
function personalGiveCost(k){ const X=PL_GIVE[k], g=(G.personal&&G.personal.give||{})[k]||{}; return X.tiers?X.tiers[Math.min(X.tiers.length-1,g.n||0)]:X.cost; }
/* 반복 감쇠: 이 항목을 해 온 횟수 n마다 효과가 줄어든다(첫 번째 1, 두 번째 .67, 세 번째 .5 …) */
const plGiveDim=n=>1/(1+.5*(n||0));
/* 새 사비 쓰기는 따로 씨앗을 쓴다(기사 매체 고르기 등): 본 난수 흐름 그대로 */
function personalGive(k){ return withRng(rngHash('personalGive',k,G.year,G.day),()=>personalGive0(k)); }
function personalGive0(k){ const e=personalGiveWhy(k); if(e)return e; const X=PL_GIVE[k], S=personalState(), G0=S.give=S.give||{}, g=G0[k]=G0[k]||{n:0}, c=personalGiveCost(k), m=plGiveDim(g.n), area=teamArea(G.user), ind=team(G.user).indie; let text='';
  if(k==='cup'){ const L=Object.values(schList()).filter(s=>s.area===area).sort((a,b)=>schRel(b)-schRel(a)||String(a.n).localeCompare(String(b.n))).slice(0,6); for(const sc of L)schAdd(sc,X.fx.sch); const fv=plFanAdd(S,X.fx.fan), cv=plCityAdd(S,2), rv=plRepAdd(S,X.fx.rep); plWeek(S).n++;
    news('구단',`제${g.n+1}회 ${meName()||'단장'}배 유소년 야구대회`,`${meCall()}이(가) 사비로 연고 지역 유소년 야구대회를 열었습니다.${L.length?` 지역 학교 ${L.length}곳 감독들이 고마워합니다.`:''}`,1,{fanW:0});
    text=`단장배 유소년 야구대회를 열었습니다.${L.length?` 지역 학교 ${L.length}곳 감독과 가까워졌습니다.`:''} 팬 여론이 ${plWord(fv,X.fx.fan)}${rv?', 단장 평판도 조금 올랐습니다':''}${cv?'. 시와의 관계도 좋아졌습니다':''}.`; }
  if(k==='field'){ const nm=`${team(G.user).city} ${['제1','제2','제3','제4','제5'][g.n]||''} ${meName()||'단장'} 리틀야구장`.replace(/\s+/g,' '); (S.fields=S.fields||[]).push({y:G.year,n:nm}); const fv=plFanAdd(S,X.fx.fan*m), cv=plCityAdd(S,3*m), rv=plRepAdd(S,X.fx.rep); if(!ind&&!g.n)cwRapAdd('own',X.fx.own);
    news('구단',`${meCall()}, 사비로 리틀야구장 기부`,`${nm}이(가) 문을 엽니다. 지역 어린이 야구팀이 쓸 수 있습니다.`,g.n?0:1,{fanW:0});
    text=`${nm}을(를) 지어 기부했습니다. 팬 여론이 ${plWord(fv,X.fx.fan)}${cv?', 시와의 관계도 좋아졌습니다':''}${rv?'. 단장 평판이 조금 올랐습니다':''}.${g.n?' 같은 기부가 이어져 예전만큼 화제가 되지는 않습니다.':''}`; }
  if(k==='hof'){ const tl=X.tl[g.n]; const rv=plRepAdd(S,X.fx.rep), fv=plFanAdd(S,X.fx.fan); if(!ind)cwRapAdd('own',X.fx.own); S.hofT=tl;
    news('구단',`${meCall()}, 야구 박물관에 ${money(c)} 기부`,`한국야구 역사 보존 사업에 사비를 내놓았습니다. 기부자 명패에 ${tl}로 이름이 올라갑니다.`,1,{fanW:0});
    text=`야구 박물관·명예의전당에 ${money(c)}을(를) 기부했습니다. ${tl}${rv?'. 단장 평판이 조금 올랐습니다':''}${fv?'. 팬들이 반깁니다':''}.`; }
  if(k==='academy'||k==='equip'){ const L=Object.values(schList()).filter(s=>s.area===area).sort((a,b)=>schRel(b)-schRel(a)||String(a.n).localeCompare(String(b.n))).slice(0,k==='academy'?10:6); for(const sc of L)schAdd(sc,X.fx.sch); const fv=plFanAdd(S,X.fx.fan), cv=plCityAdd(S,k==='academy'?3:.5), rv=X.fx.rep?plRepAdd(S,X.fx.rep):0;
    if(k==='academy'){ S.academy={y:G.year,n:`${team(G.user).city} ${meName()||'단장'} 유소년 야구 아카데미`.replace(/\s+/g,' ')}; news('구단',`${meCall()}, 사비로 유소년 야구 아카데미 설립`,`${S.academy.n}이(가) 문을 엽니다. 연고 지역 어린이들이 무료로 배웁니다.`,1,{fanW:0}); }
    text=k==='academy'?`${S.academy.n}을(를) 세웠습니다. 지역 학교 ${L.length}곳 감독과 가까워졌고, 팬 여론이 ${plWord(fv,X.fx.fan)}${rv?'. 단장 평판이 조금 올랐습니다':''}${cv?'. 시와의 관계도 좋아졌습니다':''}.`:`장비 기부: 지역 학교 ${L.length}곳 감독과 조금 더 가까워졌습니다.`; }
  if(k==='bonus'){ const P=domestic(G.user).filter(p=>!p.ys); if(!P.length)return '선수단이 없습니다.'; for(const q of P){ const C=contactRecord('pl:'+q.id); C.bond=clamp(C.bond+X.fx.bond*(g.n?.67:1),0,100); C.history.unshift({day:G.day,kind:'bonus',text:'단장 사비 격려금'}); C.history.length=Math.min(C.history.length,12); } const mg=G.mgr&&G.mgr[G.user]; let md=0; if(mg&&!mg.interim&&!g.n){ md=X.fx.mgr; mg.rel=clamp((mg.rel??50)+md,0,100); }
    text=`선수단 ${P.length}명에게 사비 격려금을 돌렸습니다. 단장과의 친분이 ${g.n?'조금 ':''}쌓였습니다${md?'. 감독도 고마워합니다':''}. 기분·경기력은 그대로입니다.`; }
  if(k==='aide'){ S.aide={y:G.year,d:G.day}; text=`개인 비서·분석가를 ${G.year}년 말까지 둡니다. '다른 구단 사정' 표에 공개 매물과 최근 거래가 더해집니다.`; }
  if(k==='statue'){ const yrs=personalTenure(); (S.statues=S.statues||[]).push({tid:G.user,y:G.year,n:yrs}); news('구단',`${tshort(G.user)} 구장 앞에 ${meName()||'단장'} 동상`,`${yrs}시즌을 이끈 단장의 동상이 사비로 세워졌습니다.`,0,{fanW:0}); text=`${tshort(G.user)} 구장 앞에 ${yrs}시즌 근속 기념 동상을 세웠습니다. 기록으로 남습니다.`; }
  if(k==='intel'){ S.intel={y:G.year,d:G.day}; text=`개인 정보망을 ${G.year}년 말까지 씁니다. 이 화면의 '다른 구단 사정'에서 구단별 보강 방향과 자금 사정을 볼 수 있습니다.`; }
  g.n=(g.n||0)+1; g.y=G.year; g.d=G.day; S.cash-=c; S.spent+=c; personalLog(S,text,-c); return text; }
/* 소식통 정보: 다른 구단의 보강 자리·자금 사정·운영 방향(판단 참고, 구단 전력은 바뀌지 않는다) */
function personalIntelOn(){ const I=G.personal&&G.personal.intel; return !!I&&I.y===G.year&&!G.unemp; }
function personalAideOn(){ const I=G.personal&&G.personal.aide; return !!I&&I.y===G.year&&!G.unemp; }
function personalIntelRows(){ const on=personalIntelOn(), aide=personalAideOn(); if(!on&&!aide)return []; return G.teams.filter(t=>t.id!==G.user).map(t=>{ const ax=aide?{listed:domestic(t.id).filter(p=>p.aiListed&&!p.ys).sort((a,b)=>b.sal-a.sal||a.id-b.id).slice(0,2).map(p=>p.name),trades:(G.trades||[]).filter(x=>(x.with===t.id||x.a===t.id||x.b===t.id)&&x.d!=null&&G.day-x.d<=90).length}:{}; if(!on)return {tid:t.id,...ax}; let N={weak:[],money:'normal'}; try{ N=teamNeeds(t.id); }catch(e){} const mode={contend:'우승 도전',mid:'전력 정비',rebuild:'재건'}[t.mode]||(N.contend?'우승 도전':'전력 정비'); return {tid:t.id,weak:(N.weak||[]).map(k=>SLOTK[k]),money:N.money==='tight'?'빠듯함':N.money==='rich'?'여유':'보통',mode,...ax}; }); }
/* 개인 소장(저택·전용기 등): 기록뿐. FA 협상·평판·구단에는 아무 효과가 없다(구단주 11-27) */
const PL_COLL={memo:{l:'야구 기념품 컬렉션',cost:1000},art:{l:'미술품 컬렉션',cost:5000},yacht:{l:'요트',cost:10000},villa:{l:'교외 저택',cost:30000},jet:{l:'개인 전용기',cost:50000}};
function personalCollectWhy(k){ const X=PL_COLL[k]; if(!X)return '없는 항목입니다.'; const S=personalState(); if(S.coll&&S.coll[k])return '이미 가지고 있습니다.'; if(S.cash<X.cost)return `개인 잔액이 부족합니다(${money(X.cost)} 필요).`; return ''; }
function personalCollect(k){ const e=personalCollectWhy(k); if(e)return e; const X=PL_COLL[k], S=personalState(); (S.coll=S.coll||{})[k]={y:G.year,d:G.day}; S.cash-=X.cost; S.spent+=X.cost; const text=`${X.l}을(를) 샀습니다. 단장 기록에 남습니다.`; personalLog(S,text,-X.cost); return text; }
function personalFoundUp(){ return withRng(rngHash('personalFoundUp',G.year,G.day),personalFoundUp0); }
function personalFoundUp0(){ if(G.unemp)return '지금은 할 수 없습니다.'; const S=personalState(), F=S.found; if(!F)return '장학재단을 먼저 세워야 합니다.'; const lv=foundLv(F), U=FOUND_UP[lv+1]; if(!U)return '장학재단이 이미 가장 큰 규모입니다.'; if(F.upY===G.year)return '올해는 이미 기금을 늘렸습니다.'; if(S.cash<U.cost)return `개인 잔액이 부족합니다(${money(U.cost)} 필요). 구단 돈은 사용하지 않습니다.`;
  S.cash-=U.cost; S.spent+=U.cost; F.lv=lv+1; F.upY=G.year; const rv=plRepAdd(S,1); news('구단',`${meName()||'단장'} 장학재단, ${U.l}`,`장학재단이 한 해 장학생을 ${F.lv}명으로 늘립니다.`,1,{fanW:0});
  const text=`${U.l}: 이제 해마다 장학생 ${F.lv}명에게 장학금을 줍니다(매년 1월 ${money(U.year)})${rv?'. 단장 평판이 조금 올랐습니다':''}.`; personalLog(S,text,-U.cost); return text; }
/* 생활비: 야인이면 생활 등급별 월 생활비, 현직이면 등급 유지비(원룸은 0). 지갑이 바닥나면 0에서 멈추고(게임 오버 없음) 제의 연봉이 10% 낮게 들어온다 */
const LIVE_UNEMP=[1,2,4,6],LIVE_UP=[0,1,1,2];
const personalBroke=()=>!!G.unemp&&!ovgmJob()&&!!G.personal&&G.personal.cash<=0;
function personalMonth(){const S=personalState(),o=dobj(G.day);if(S.inv)plMarket(); /* 예전 재테크가 뽑던 시장 흐름 한 번(본 난수 흐름 유지, 결과는 쓰지 않는다) */if(o.m===1)foundYear(S);try{plHeatMonth(S);plBondDecay(S);}catch(e){}
 const c=(G.unemp&&!ovgmJob()?LIVE_UNEMP:LIVE_UP)[S.life||0]||0,pay=Math.min(c,Math.max(0,S.cash));if(c){S.cash-=pay;S.spent+=pay;/* 유지비·생활비도 누적 사용에(검수 11-09zc) */personalLog(S,(G.unemp&&!ovgmJob()?'야인 생활비':'생활 등급 유지비')+(pay<c?`(${money(c)} 중 잔액만큼만 냈습니다)`:''),-pay);}
 if(personalBroke()&&!S.brokeMail){S.brokeMail=1;mail('야인','생활비가 바닥났습니다','개인 잔액이 0원입니다. 게임이 끝나지는 않지만, 구단들이 사정을 알고 단장직 제의 연봉을 최대 10% 낮춰 부릅니다.',{kind:'경력'});}if(S.cash>0)S.brokeMail=0;}

/* 단체 안부는 기존 gmContact('call')의 무료 통화·인당 14일 조건을 그대로 쓴다. */
function gmContactBulkView(targets,expectedTid=G.user){const seen=new Set(),rows=(Array.isArray(targets)?targets:[]).map(t=>{const tid=t?.tid,id=t?.id,T=(G.teams||[]).find(T=>T.id===tid),g=T?.gm,c=gmContactView(tid),key='gm:'+tid+':'+id;let reason='';if(G.unemp)reason='구단을 맡고 있지 않습니다.';else if(expectedTid!==G.user)reason='선택한 뒤 소속 구단이 바뀌었습니다. 명단을 다시 선택하세요.';else if(!T||tid===G.user||id==null)reason='다른 구단의 현재 단장을 선택하세요.';else if(!g||g.id!==id)reason='선택한 단장이 바뀌었거나 더 이상 재직 중이 아닙니다.';else if(g.interim||!relKeyOf(g,'gm'))reason='현재 정식 단장을 선택하세요.';else if(seen.has(id))reason='중복 선택한 단장에게는 한 번만 연락합니다.';else {seen.add(id);reason=gmContactWhy(tid,'call');if(!reason&&c?.call!=null&&c.call>G.day-14)reason=g.name+' 단장과는 '+dmd(c.call+14)+'부터 다시 연락할 수 있습니다.';}return {key,kind:'gm',id:id??null,tid:tid??null,name:g?.id===id?g.name:t?.name||'선택한 단장',topic:'call',ok:!reason,reason,msg:reason,cost:0,...(c?.call!=null&&c.call>G.day-14?{nextDay:c.call+14}:{})};});return bulkTalkResult('gm','call',expectedTid,rows);}
function gmContactBulk(targets,expectedTid=G.user){const rows=gmContactBulkView(targets,expectedTid).rows;for(const row of rows){if(!row.ok)continue;const check=gmContactBulkView([{tid:row.tid,id:row.id}],expectedTid).rows[0];if(!check.ok){Object.assign(row,check);continue;}try{const result=gmContact(row.tid,'call');row.ok=!!result.ok;row.msg=result.msg||'';row.reason=row.ok?'':row.msg||'안부 연락을 마치지 못했습니다.';}catch(e){row.ok=false;row.reason=row.msg='이 단장에게 연락하지 못했습니다. 다른 대상은 계속 처리했습니다.';}}return bulkTalkRecord(bulkTalkResult('gm','call',expectedTid,rows));}

/* Personal relationship menu uses the same dispatcher, prices, diminishing returns and weekly limits for every actor. */
PERSONAL_ACT.owner={l:'구단주와 사비 식사',cost:2,days:30,fx:{own:1}};
PERSONAL_ACT.agent={l:'에이전트와 사비 식사',cost:2,days:30,fx:{rel:1}};
PERSONAL_ACT.mil={l:'입대 선수 면회',cost:1,days:14,bond:4,fx:{mor:1}}; /* cafe 12-14 (로스바클리): visit a player serving in 상무 or active duty, like the rehab visit; user and AI alike */
function personalPR(tid){if(tid===G.user){prInit();return G.pr;}return fanAwayPr(tid,G.clubT?.[tid]);}
function aiPersonalState(tid){return aiPersonalStateOf(team(tid)?.gm);}
function aiPersonalStateOf(g){if(!g||g.interim)return null;return g.personal||(g.personal={cash:0,spent:0,advance:{},settled:{},months:{},last:{},contacts:{},history:[],study:0});}
/* review11 12-12: the AI GM a season payroll snapshot names, wherever he is now (another club or the ex-GM pool) */
function aiGmById(id){if(id==null)return null;for(const t of G.teams||[])if(t.gm&&t.gm.id===id)return t.gm;return (G.exGM||[]).find(x=>x&&x.g&&x.g.id===id)?.g||null;}
function aiPersonalPay(tid){if(WORLD_BUILD>0)return;const g=team(tid)?.gm,S=aiPersonalState(tid);if(!S)return;const c=gmCon(g,tid),o=dobj(G.day),k=o.y+':'+o.m;if(S.months[k]!=null||S.settled[o.y]||o.y!==G.year||g.recordY>o.y)return;const y=o.y,paid=S.advance[y]||0,amount=Math.max(0,Math.min(Math.round(c.sal/12),gmAiYearSal(g,c,y)-paid)); /* owner 12-18: same share rule as the user */ /* review11 12-12: same monthly share as the user; the balance comes at settlement */S.months[k]=amount;S.advance[y]=paid+amount;S.cash+=amount;personalLog(S,'단장 월급',amount);}
function aiPersonalWeek(tid,actor){if(WORLD_BUILD>0)return;const g=actor||team(tid)?.gm;if(!g||g.interim)return;const S=actor?personalState(tid):aiPersonalState(tid),w=Math.floor(G.day/7);if(S.decisionWeek===w)return;S.decisionWeek=w;if(!actor)cwRapWeek(tid);
 return withRng(rngHash('aiPersonalWeek',g.id,G.year,w),()=>{const rate=g.trait==='loyal'?.9:g.trait==='miser'?.2:.55;if(R()>rate)return;const acts=Object.keys(PERSONAL_ACT);const kind=acts[Math.floor(R()*acts.length)];let target;
 if(kind==='agent'){const L=(G.agents||[]).filter(a=>!a.self);target=L[Math.floor(R()*L.length)]?.id;}
 if(kind==='network'){const L=G.teams.filter(t=>t.id!==tid);target=L[Math.floor(R()*L.length)]?.id;}
 if(['chat','meal','rehab','mil'].includes(kind)){const L=playersOf(tid).filter(p=>kind==='rehab'?p.injOut>0:kind==='mil'?milServing(p):true);target=L[Math.floor(R()*L.length)]?.id;}
 return personalActivity(kind,target,tid,!actor);});}
function aiPersonalDaily(){if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||!G?.teams)return;const o=dobj(G.day);for(const t of G.teams){if(t.id===G.user&&!G.unemp)continue;if(!t.gm||t.gm.interim)continue;if(o.d===1){aiPersonalPay(t.id);const S=aiPersonalState(t.id);withRng(rngHash('aiPersonalMonth',t.gm.id,o.y,o.m),()=>{plHeatMonth(S,t.id,true);plBondDecay(S,false);});}if(G.day%7===0)aiPersonalWeek(t.id);}}

function personalTradeRelation(a,b){const u=ME();return a===u?(team(b).rel??50):b===u?(team(a).rel??50):relAsRel(a,b);}

/* Salary is already in AI operating costs; only the personal remainder is credited here. */
/* review11 12-12: when the user took the club after the season, the payroll snapshot names the AI GM who worked it; he is paid even though he left. */
function aiPersonalSettle(tid,y,ps,order){if(WORLD_BUILD>0)return 0;const snap=G.gmSeasonPay?.y===y?G.gmSeasonPay.by[tid]:null;let g=team(tid)?.gm;if(snap){if(!snap.ai||snap.id==null)return 0;if(g?.id!==snap.id)g=aiGmById(snap.id);}else if(tid===ME())return 0;if(!g||g.interim||g.recordY>y)return 0;const S=aiPersonalStateOf(g);if(!S||S.settled[y])return 0;const sal=gmSeasonAIPay(tid,y),paid=S.advance[y]||0;S.settled[y]=true;const rest=Math.max(0,sal-paid);S.cash+=rest;personalLog(S,'단장 연봉 잔액 정산',rest);delete S.advance[y];const bonus=gmPersonalBonus(sal,tid,ps,order);if(bonus){S.cash+=bonus;personalLog(S,'단장 성과급',bonus);}return bonus;}
