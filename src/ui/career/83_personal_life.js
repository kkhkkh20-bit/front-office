/* 개인 생활·인맥 화면 */
/* 개인 생활 카드: 효과는 엔진의 fx 데이터(PERSONAL_ACT·FOUND·TOUR_FX·LIFE_FX·PRESS_CAUGHT)에서 칩으로 만든다 */
const plTag=(t,c)=>`<span class="plfx ${c}">${t}</span>`;
/* 효과는 방향과 크기 말로만(수치는 숨긴다, 11-13) */
const plMag=(k,v)=>{ const a=Math.abs(v), big=k==='press'||k==='sch'||k==='ob'?a>=5:k==='loy'?a>=4:a>=2; return (a<1?'조금 ':big?'크게 ':'')+(v<0?'↓':'↑'); };
const plFx=(fx,pre='')=>Object.entries(fx||{}).map(([k,v])=>plTag(`${pre}${PL_FX_L[k]} ${plMag(k,v)}`,v<0?'dn':'up')).join('');
function plWait(S,k){const A0=PERSONAL_ACT[k];return S.last[k]!=null&&G.day-S.last[k]<A0.days?A0.days-(G.day-S.last[k]):0;}
function plCard(l,cost,desc,fx,st,attr){const ok=st[1]==='ok';return `<article class="plc${ok?'':' off'}"><header><b>${l}</b><span class="plc-cost num">${cost?money(cost):'무료'}</span></header><p>${desc}</p><div class="plc-fx">${fx}</div><footer><span class="plc-st ${st[1]}">${st[0]}</span><button class="btn small" ${attr}${ok?'':' disabled'}>진행하기</button></footer></article>`;}
/* Card status (shared by the profile cards and the player-screen talk menu) */
function plActSt(S,k){const A0=PERSONAL_ACT[k],w=plWait(S,k),trip=S.trip&&G.day<S.trip.to,full=A0.cost>0&&S.wk&&S.wk.w===Math.floor(G.day/7)&&S.wk.n>=PL_WEEK;
 return trip?['출장 중','no']:w?[`${w}일 뒤 가능`,'wait']:full?['이번 주 일정 꽉 참','wait']:S.cash<A0.cost?['잔액 부족','no']:['사용 가능','ok'];}
function plAct(S,k,desc,{extra='',st,bond='친밀도'}={}){const A0=PERSONAL_ACT[k];
 st=st||plActSt(S,k);
 const tired=A0.cost>0&&S.uses&&(S.uses[k]||[]).filter(d=>G.day-d<365).length>=2;
 return plCard(A0.l,A0.cost,desc,(A0.bond?plTag(`${bond} ↑`,'up'):'')+plFx(A0.fx)+extra+(tired?plTag('자주 해서 효과 줄어듦','risk'):'')+plTag(`재사용 ${A0.days}일`,'t'),st,`data-a="personalDo" data-v="${k}"`);}
/* 결과 안내는 방금 누른 활동이 있는 묶음 위에 띄운다 */
function plSec(t,sub,body,keys){const m=UI.personalMsg&&keys.includes(UI.personalAt)?`<p class="note" role="status">${esc(UI.personalMsg)}</p>`:'';return `<section class="pls"><h3>${t}${sub?` <span class="small muted">${sub}</span>`:''}</h3>${m}${body}</section>`;}
const plBar=n=>`<span class="plb" aria-hidden="true"><i style="width:${Math.round(n)}%"></i></span>`;
function plStats(T){return `<div class="pl-stats">${T.map(([l,v,x])=>`<div><i>${l}</i><b class="num">${v}</b>${x||''}</div>`).join('')}</div>`;}
function personalHistView(S){return `<div class="personal-history"><h3>개인 활동·수입 기록</h3>${S.history.slice(0,12).map(x=>`<p class="small">${dmd(x.day)} · ${esc(x.text)} ${x.amount?`(${x.amount>0?'+':''}${pmoney(x.amount)})`:''}</p>`).join('')||'<p class="small muted">활동 기록 없음 · 안부 대화는 무료</p>'}</div>`;}
/* 기부·후원(PL_GIVE) 카드: 상태·효과 칩은 엔진 표에서 */
function plGiveCard(S,k){ const X=PL_GIVE[k], g=(S.give||{})[k]||{}, why=personalGiveWhy(k), done=X.tiers&&(g.n||0)>=X.tiers.length, c=done?0:personalGiveCost(k);
  const st=!why?['사용 가능','ok']:/잔액/.test(why)?['잔액 부족','no']:/출장/.test(why)?['출장 중','no']:/이번 주/.test(why)?['이번 주 일정 꽉 참','wait']:/올해/.test(why)?[k==='intel'||k==='aide'?'올해 계약 중':'올해 마침','wait']:/먼저/.test(why)?['아카데미 먼저','no']:/채워야/.test(why)?[`근속 ${personalTenure()}/${X.tenure}시즌`,'no']:/이미/.test(why)&&(k==='academy'||k==='statue')?['세움','no']:['모두 마침','no'];
  const fx=k==='intel'||k==='aide'?plTag('정보만 얻음','t'):k==='statue'?plTag('기록만 남음','t'):plFx(X.fx);
  const lim=X.tiers?plTag(`${Math.min(g.n||0,X.tiers.length)}/${X.tiers.length}단계`,'t'):X.max>1?plTag(`${g.n||0}/${X.max}곳`,'t'):X.max?plTag('한 번만','t'):X.club?plTag('구단마다 한 번','t'):'';
  const dim=k==='field'&&(g.n||0)>0?plTag('지을수록 화제는 줄어듦','risk'):'';
  const title=X.tiers&&!done?`${X.l} · ${X.tl[g.n||0]}`:X.l;
  return plCard(title,c,X.d,fx+lim+dim+(X.per==='y'&&!X.max?plTag('한 해 한 번','t'):''),st,`data-a="personalGive" data-v="${k}"`); }
/* 묶음: 생활·관계·기부·후원·학습·정보(구단주 11-27 개편). 안쪽 소제목은 plSec(결과 안내가 그 소제목 위에 뜬다) */
function plGroup(id,t,sub,body){ return `<section class="plgrp" id="pl-${id}"><header class="plgrp-h"><h3>${t}</h3>${sub?`<p>${sub}</p>`:''}</header>${body}</section>`; }
function personalIntelView(){ const R=personalIntelRows(); if(!R.length)return ''; const on=personalIntelOn(), aide=personalAideOn(); return `<div class="pl-intel"><table class="tbl"><thead><tr><th>구단</th>${on?'<th>운영 방향</th><th>보강할 자리</th><th>자금</th>':''}${aide?'<th>공개 매물</th><th>90일 거래</th>':''}</tr></thead><tbody>${R.map(r=>`<tr><td>${esc(tshort(r.tid))}</td>${on?`<td>${esc(r.mode)}</td><td>${r.weak.length?esc(r.weak.join('·')):'<span class="muted">뚜렷하지 않음</span>'}</td><td>${esc(r.money)}</td>`:''}${aide?`<td>${r.listed.length?esc(r.listed.join(', ')):'<span class="muted">없음</span>'}</td><td class="num">${r.trades}건</td>`:''}</tr>`).join('')}</tbody></table><p class="small muted">소식통이 전하는 판단 참고입니다. 구단의 실제 결정은 협상해 봐야 압니다.</p></div>`; }
/* Keep one vertical scroller in the GM workspace. Paging changes the choices,
   never the selected person. Keep their name visible even on another page. */
function plContacts(key,caption,selected,items){
  const page=pager(key,items,6);
  return `<section class="pl-contacts" data-pg="${key}">
    <div class="pl-current"><span>${esc(caption)} <b>${esc(selected||'없음')}</b></span>${page.bar}</div>
    ${optRow(key,UI[key],page.items,null,'pl-pick pl-who')}</section>`;
}
function personalLifeView(){const S=personalState(),lv=S.life||0,top=UI.personalMsg&&!UI.personalAt?`<p class="note" role="status">${esc(UI.personalMsg)}</p>`:'';
  if(G.unemp)return csec('개인 지갑(야인)',`${plStats([['개인 잔액',`<span class="${personalBroke()?'bad':''}">${pmoney(S.cash)}</span>`],['월 생활비',money(LIVE_UNEMP[lv])],['생활 등급',esc(PERSONAL_LIFE[lv].l)]])}<p class="small muted">야인 동안은 월급이 없고 매달 1일 생활비가 빠집니다. 잔액이 0원이 돼도 게임은 계속되지만, 단장직 제의 연봉이 최대 10% 낮아집니다(하한 ${money(GMC_MIN)}).</p>${UI.personalMsg?`<p class="note" role="status">${esc(UI.personalMsg)}</p>`:''}${S.found?`<p class="small">장학재단: 매년 1월 ${money(foundYearCost(S.found))}</p>`:''}${personalHistView(S)}`);
  const P=domestic(G.user),T=G.teams.filter(t=>t.id!==G.user);if(!P.some(p=>p.id===UI.personalTarget))UI.personalTarget=P[0]?.id;if(!T.some(t=>t.id===UI.personalGmTarget))UI.personalGmTarget=T[0]?.id;
  const trip=S.trip&&G.day<S.trip.to?`<p class="note">${esc(S.trip.l)} 출장 중 · ${dmd(S.trip.to)} 귀국. 그동안 사람을 만나는 활동은 쉽니다.</p>`:'';
  const off=period()==='off',tourDone=S.tourY===G.year,F=S.found,tp=G.players[UI.personalTarget],st=S.study||0,N=PERSONAL_LIFE[lv+1];
  const so=UI.plSort||'bond', POS_O=['SP','RP','C','1B','2B','3B','SS','LF','CF','RF','DH'], pk=p=>{ const k=p.isP?(isSPr(p)?'SP':'RP'):p.pos; const i=POS_O.indexOf(k); return i<0?99:i; };
  const PS=[...P].sort(so==='name'?(a,b)=>a.name.localeCompare(b.name,'ko'):so==='pos'?(a,b)=>pk(a)-pk(b)||a.name.localeCompare(b.name,'ko'):so==='join'?(a,b)=>((b.joinY??0)-(a.joinY??0))||(b.id-a.id):(a,b)=>friendshipScore(b)-friendshipScore(a)||a.name.localeCompare(b.name,'ko')); /* 정렬·수치·정보 보기(커뮤니티 11-12) */
  const sortRow=`<div class="chips pl-sort" role="group" aria-label="선수 정렬">${[['bond','친밀도순'],['name','이름순'],['pos','보직순'],['join','입단 최근순']].map(([k,l])=>`<button class="${so===k?'on':''}" data-a="plSort" data-v="${k}">${l}</button>`).join('')}</div>`;
  const who=sortRow+plContacts('personalTarget','함께할 선수',tp?.name,PS.map(p=>[p.id,`<b>${esc(p.name)}</b><span>${esc(posLabel(p))} · ${friendshipLabel(p)} <b class="num">${Math.round(friendshipScore(p))}</b>${p.injOut>0?' · 재활 중':''}${milServing(p)?' · 군 복무 중':''}</span>${plBar(friendshipScore(p))}`]))+(G.players[UI.personalTarget]?`<div class="row"><button class="btn small" data-a="player" data-v="${UI.personalTarget}">${esc(G.players[UI.personalTarget].name)} 선수 정보 보기</button></div>`:'');
  const gms=plContacts('personalGmTarget','만날 단장',T.some(t=>t.id===UI.personalGmTarget)?tshort(UI.personalGmTarget)+' · '+(gmOf(UI.personalGmTarget)?.name||'단장'):'',T.map(t=>[t.id,`<b>${esc(tshort(t.id))}</b><span>${esc(gmOf(t.id)?.name||'단장')} · 친밀도 <b>${relLabel(Math.round(personalGMBond(t.id)))}</b></span>${plBar(personalGMBond(t.id))}`]));
  /* 관계 */
  const rel=plSec('선수·감독','고른 선수와 친해지면 대화가 편해집니다. 능력치·출전은 바뀌지 않습니다',`${who}<div class="plg">${
   plAct(S,'chat','가볍게 안부를 묻습니다. 돈이 들지 않습니다.')+plAct(S,'meal','따로 밥을 사며 이야기를 듣습니다.')+
   plAct(S,'rehab','재활 중인 선수를 찾아가 응원합니다.',{st:tp&&!(tp.injOut>0)?['재활 중인 선수만','no']:null})+
   plAct(S,'mil','상무나 현역으로 복무 중인 선수를 면회합니다.',{st:tp&&!milServing(tp)?['복무 중인 선수만','no']:null})+
   plAct(S,'team','선수단 전체에 사비로 회식을 냅니다.')+plGiveCard(S,'bonus')}</div>`,['chat','meal','rehab','mil','team','give:bonus']);
  const net=plSec('다른 구단 단장','친해지면 거래 협상이 조금 부드러워지고 그 구단 사정을 듣습니다',`${gms}<div class="plg">${plAct(S,'network',`고른 단장과 식사하며 관계를 쌓습니다. 올해 식사로 쌓은 관계 ${Math.min(PL_MEAL_REL_CAP,S.mealY&&S.mealY.y===G.year?S.mealY.n:0)}/${PL_MEAL_REL_CAP}, 같은 단장은 45일에 한 번입니다.`,{bond:'단장 친밀도'})}<article class="plc"><header><b>단장과 이야기</b><span class="plc-cost num">무료</span></header><p>고른 단장에게 구단 계획과 거래 방향을 묻습니다.</p><div class="plc-fx">${plTag('정보만 얻음','t')}</div><footer>${personalAway()?'<span class="plc-st">출장 중</span><button class="btn small" disabled>이야기하기</button>':'<span class="plc-st ok">사용 가능</span><button class="btn small" data-a="gmMeet">이야기하기</button>'}</footer></article></div>`,['network']);
  const press=plSec('구단주·에이전트·언론·OB·스카우트','',`<div class="plg">${plAct(S,'press','기자들과 저녁을 먹으며 논조를 우호적으로 돌립니다. 논조는 날마다 조금씩 원래대로 돌아갑니다.',{extra:plTag(`들킬 위험 ${pressRiskWord()}`,'risk')+plFx(PRESS_CAUGHT,'들키면 ')})+plAct(S,'ob','우리 구단 출신 OB회를 후원합니다. 자리가 없는 레전드가 코치로 돕겠다고 나설 수 있습니다.')+plAct(S,'owner','구단주와 사비로 식사합니다.')+`<label class="small">만날 에이전트 <select onchange="UI.personalAgent=+this.value">${(G.agents||[]).filter(a=>!a.self).map(a=>`<option value="${a.id}"${a.id===(UI.personalAgent??(G.agents||[])[0]?.id)?' selected':''}>${esc(a.name)}</option>`).join('')}</select></label>`+plAct(S,'agent','고른 에이전트와 사비로 식사합니다.')+plAct(S,'scout','우리 스카우트 출장비를 보태 다른 구단 제안에 덜 흔들리게 합니다.')}</div>`,['press','ob','scout','owner','agent']);
  const relG=plGroup('rel','관계',`유료 개인 일정은 한 주에 ${PL_WEEK}개까지이고, 같은 활동을 자주 하면 효과가 줄어듭니다. 접대성 자리가 잦으면 뒷말이 납니다.`,rel+net+press);
  /* 기부·후원 */
  const fx=plFx({rep:FOUND.fx.rep,fan:FOUND.fx.fan},'매년 ')+plFx({sch:FOUND.fx.sch}), flv=foundLv(F), FU=FOUND_UP[flv+1];
  const found=F?`<article class="plc"><header><b>${esc(meName()||'단장')} 장학재단</b><span class="plc-cost num">매년 ${money(foundYearCost(F))}</span></header><p>${F.y}년 설립 · 한 해 장학생 ${flv}명. 매년 1월 연고 지역 고교 유망주에게 장학금을 줍니다.${F.list.length?` 최근 장학생 ${F.list.slice(0,3).map(x=>esc(x.name?`${x.school} ${x.name}`:x.school)+` (${x.y})`).join(', ')}.`:''}</p><div class="plc-fx">${fx}</div><footer><span class="plc-st ok">운영 중</span></footer></article>${FU?plCard(FU.l,FU.cost,`한 해 장학생을 ${flv+1}명으로 늘립니다. 늘어난 장학생 학교 감독과도 가까워집니다. 매년 1월 ${money(FU.year)}이 나갑니다.`,plFx({sch:FOUND.fx.sch})+plTag(`매년 ${money(FU.year)}`,'t')+plTag('연고 FA 인연은 그대로','t'),F.upY===G.year?['올해 마침','wait']:S.cash<FU.cost?['잔액 부족','no']:['사용 가능','ok'],'data-a="personalFoundUp"'):''}`:plCard('장학재단 설립',FOUND.cost,`매년 1월 연고 지역 고교 유망주 한 명에게 장학금을 줍니다. 오래 운영할수록 연고 출신 선수들이 우리 구단을 조금 더 반깁니다. 매년 ${money(FOUND.year)}이 더 나갑니다.`,fx+plTag(`매년 ${money(FOUND.year)}`,'t'),S.cash<FOUND.cost?['잔액 부족','no']:['사용 가능','ok'],'data-a="personalFound"');
  const local=plSec('지역·팬','',`<div class="plg">${plAct(S,'fan','팬 이벤트 경품과 행사비를 사비로 댑니다.')+plAct(S,'community','지역 리틀야구와 학교 야구부를 돕습니다.')+plGiveCard(S,'cup')+plGiveCard(S,'academy')+(S.give&&S.give.academy?plGiveCard(S,'equip'):'')}</div>`,['fan','community','give:cup','give:academy','give:equip']);
  const give=plSec('장학·기부','',`<div class="plg">${found}${plGiveCard(S,'field')+plGiveCard(S,'hof')}</div>`,['found','give:field','give:hof']);
  const giveG=plGroup('give','기부·후원','사비로 올리는 단장 명성·팬 여론·지역 관계에는 한 해 상한이 있습니다. 개인 돈으로 선수 연봉·이적료를 내거나 선수 능력을 올릴 수는 없습니다.',local+give);
  /* 학습·정보 */
  const tour=plSec('교육·견학',`실무 교육 ${st}/5 · 단계를 마칠 때마다 선수 정보 계약·연수 탭의 참고 정보가 늘어납니다`,`<div class="plg">${plAct(S,'study','단장 실무 과정을 한 단계 듣습니다.',{st:st>=5?['모두 마침','no']:null})+Object.entries(TOUR).map(([k,x])=>plCard(x.l,x.cost,`스토브리그에 1년 한 번(견학·연수 중 하나), ${(x.days||14)/7}주 출장을 다녀옵니다. 그동안 사람을 만나는 활동은 쉽니다.`,(st<5?plFx({study:TOUR_FX.study}):plFx({rep:TOUR_FX.done}))+plFx(x.rep?{rep:x.rep}:{})+plTag(`출장 ${x.days||14}일`,'t'),tourDone?['올해 다녀옴','no']:!off?['시즌 중 불가','no']:S.cash<x.cost?['잔액 부족','no']:['사용 가능','ok'],`data-a="personalTour" data-v="${k}"`)).join('')}</div>`,['study','tour']);
  const intel=plSec('정보',[personalIntelOn()?'소식통 계약 중':'',personalAideOn()?'비서·분석가 고용 중':''].filter(Boolean).join(' · '),`<div class="plg">${plGiveCard(S,'intel')+plGiveCard(S,'aide')}</div>${personalIntelView()}`,['give:intel','give:aide']);
  const learnG=plGroup('learn','학습·정보','',tour+intel);
  /* 명예·소장: 기록만 남는다(효과 없음) */
  const rec=[S.hofT?`야구 박물관 ${esc(S.hofT)}`:'',S.fields&&S.fields.length?`리틀야구장 ${S.fields.length}곳 기부`:'',S.academy?esc(S.academy.n):'',...(S.statues||[]).map(x=>`${esc(tshort(x.tid))} 동상(${x.y}년 · ${x.n}시즌)`),...Object.keys(S.coll||{}).filter(k=>PL_COLL[k]).map(k=>`${PL_COLL[k].l}(${S.coll[k].y}년)`)].filter(Boolean);
  const coll=Object.entries(PL_COLL).map(([k,x])=>{ const has=S.coll&&S.coll[k], why=personalCollectWhy(k); return plCard(x.l,x.cost,'개인 소장품입니다. 단장 기록에만 남고 협상·평판·구단에는 영향이 없습니다.',plTag('기록만 남음','t'),has?['보유 중','no']:why?['잔액 부족','no']:['사용 가능','ok'],`data-a="personalCollect" data-v="${k}"`); }).join('');
  const honorG=plGroup('honor','명예·소장','동상과 소장품은 기록으로만 남습니다. 협상이나 선수 영입에는 쓰이지 않습니다.',plSec('명예',rec.length?'':'아직 남긴 기록이 없습니다',`${rec.length?`<ul class="pl-rec">${rec.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}<div class="plg">${plGiveCard(S,'statue')}</div>`,['give:statue'])+plSec('소장','',`<div class="plg">${coll}</div>`,['coll']));
  /* 생활 */
  const lifeC=plSec('생활 등급',`지금 ${esc(PERSONAL_LIFE[lv].l)} · 월 유지비 ${money(LIVE_UP[lv])} · 야인 때 생활비 ${money(LIVE_UNEMP[lv])}`,`<div class="plg">${N?plCard(`${esc(N.l)}로`,N.cost,'한 번 올리면 내려가지 않습니다. 단장 카드에 표시됩니다.',(team(G.user).indie?'':plFx(LIFE_FX))+plTag(`월 유지비 ${money(LIVE_UP[lv+1])}`,'t'),S.cash<N.cost?['잔액 부족','no']:['사용 가능','ok'],'data-a="personalLife"'):'<p class="small muted">가장 높은 생활 등급입니다.</p>'}</div>`,['life']);
  const life=plGroup('life','생활','단장 월급은 월초에 개인 지갑으로 들어옵니다. 구단 현금과 별개입니다.',lifeC+personalHistView(S));
  const jump=`<nav class="chips pl-jump" aria-label="개인 생활 묶음">${[['life','생활'],['rel','관계'],['give','기부·후원'],['learn','학습·정보'],['honor','명예·소장']].map(([k,l])=>`<button data-a="plJump" data-v="${k}">${l}</button>`).join('')}</nav>`;
  return csec('개인 생활·인맥',`${plStats([['개인 잔액',pmoney(S.cash)],['누적 사용',pmoney(S.spent)],['실무 교육',`${st}/5`,plBar(st*20)],['생활 등급',esc(PERSONAL_LIFE[lv].l)]])}${jump}${trip}${top}${life}${relG}${giveG}${learnG}${honorG}`);}
Object.assign(A,{plSort(v){ UI.plSort=v; if(UI.pg)UI.pg.personalTarget=0; render(); },plJump(v){ try{ const e=document.getElementById('pl-'+v); if(e)e.scrollIntoView({block:'start',behavior:'smooth'}); }catch(e){} },personalDo(k){if(UI.personalTarget==null){const P=domestic(G.user);UI.personalTarget=P[0]&&P[0].id;}if(UI.personalGmTarget==null){const T=G.teams.filter(t=>t.id!==G.user);UI.personalGmTarget=T[0]&&T[0].id;}const target=k==='agent'?(UI.personalAgent??(G.agents||[]).find(a=>!a.self)?.id):k==='network'?UI.personalGmTarget:UI.personalTarget;UI.personalAt=k;UI.personalMsg=personalActivity(k,target);save();render();},personalLife(){UI.personalAt='life';UI.personalMsg=personalLifeUp();save();render();},gmMeet(){{const w=personalAway();if(w){toast(w);return;}}if(UI.personalGmTarget==null){const T=G.teams.filter(t=>t.id!==G.user);UI.personalGmTarget=T[0]&&T[0].id;}meetOpen('gm',UI.personalGmTarget);},
  personalFound(){UI.personalAt='found';UI.personalMsg=personalFound();save();render();},personalFoundUp(){UI.personalAt='found';UI.personalMsg=personalFoundUp();save();render();},personalTour(k){UI.personalAt='tour';UI.personalMsg=personalTour(k);save();render();},personalGive(k){UI.personalAt='give:'+k;UI.personalMsg=personalGive(k);save();render();},personalCollect(k){UI.personalAt='coll';UI.personalMsg=personalCollect(k);save();render();}});
/* Player-screen talk menu (cafe 디오 12-15): the same personalActivity acts as 개인 생활 › 관계, opened from the player profile.
   Same cooldowns, weekly cap, cost and wallet; render reads state only (no G.personal creation). */
const PL_TALK_TIP='개인 생활 › 관계와 같은 활동입니다. 사비로 내고, 재사용 기간과 한 주 유료 일정 수를 함께 씁니다. 능력치·출전은 바뀌지 않습니다.';
function plTalkKinds(p){ return ['chat','meal',p.injOut>0?'rehab':null,PERSONAL_ACT.mil&&typeof milServing==='function'&&milServing(p)?'mil':null].filter(k=>k&&PERSONAL_ACT[k]); }
/* mm-fixed (54_list_tools): at 701-1099px .qacts scrolls sideways (overflow!=visible) and clipped the dropdown, so the menu looked dead (cafe 디오 12-15) */
function plTalkMenu(p){
  if(!p||p.team!==G.user||G.unemp||p.foreign||p.joinY>G.year)return '';
  const S=G.personal||{cash:Math.max(0,G.myC?.earn||0),last:{}};
  const items=plTalkKinds(p).map(k=>{ const A0=PERSONAL_ACT[k], st=plActSt(S,k), fx=[A0.bond?`친밀도 ${plMag('bond',A0.bond)}`:'',...Object.entries(A0.fx||{}).map(([q,v])=>`${PL_FX_L[q]} ${plMag(q,v)}`)].filter(Boolean).join(' · ');
    return {a:'pTalk',v:`${k}:${p.id}`,l:A0.l,s:`${A0.cost?money(A0.cost):'무료'} · ${fx} · ${st[0]}`,off:st[1]!=='ok',title:`재사용 ${A0.days}일. ${PL_TALK_TIP}`}; });
  return moreMenu(items,{label:'선수와 만나기',cls:'pl-talk mm-fixed',ico:`만나기 ${MM_CHEV}`});
}
/* the one-line note stays as the summary once the scene window is closed (never both at once) */
function plTalkNote(p){ const m=UI.pTalkMsg; return m&&p&&m.id===p.id&&!UI.pTalk?`<p class="note pl-talk-note" role="status">${esc(m.t)}</p>`:''; }
/* Scene window (owner 12-15): a successful act opens place + face + lines (engine 83b plTalkScene, read before the act), one answer step
   (words only, same effect), and the result in stage words. A refused act shows only the short reason (note or toast), no window. */
const PL_TALK_RES_TIP='만나기 효과는 친밀도와 선수 기분뿐입니다. 고른 대답과 상관없이 같습니다. 능력치·출전은 바뀌지 않습니다.';
function plTalkRender(){ if(typeof document==='undefined')return; let el=document.getElementById('pltk'); if(!el){ el=document.createElement('div'); el.id='pltk'; document.body.appendChild(el); }
  const T=UI.pTalk, p=T&&G&&G.players[T.id];
  if(!T||!p||T.g!==G){ if(T)UI.pTalk=null; const was=!!el.firstChild; el.innerHTML=''; if(was&&typeof cfmFocusBack==='function')cfmFocusBack(); return; }
  const fin=typeof cfmFocusIn==='function'?cfmFocusIn(el):null, sc=T.sc, A0=PERSONAL_ACT[sc.k], av=avImg(p);
  const line=x=>x.w==='nar'?`<p class="pltk-nar">${esc(p.name)}, ${esc(x.t)}</p>`:`<div class="mt-l ${x.w}">${x.w==='them'?`<span class="mt-av">${av}</span>`:''}<div><small>${x.w==='them'?esc(p.name):'단장'}</small><p>${esc(x.t)}</p></div></div>`;
  const log=[...sc.lines,...(T.end!=null?plTalkEnd(sc,T.end):[])].map(line).join('');
  const ch=T.end==null?`<div class="pltk-ch" role="group" aria-label="대답 고르기">${sc.choices.map((l,i)=>`<button class="btn small" data-a="pTalkPick" data-v="${i}">${esc(l)}</button>`).join('')}</div>`:'';
  const res=`<div class="pltk-res"><span class="eyebrow">결과${typeof hq==='function'?hq(PL_TALK_RES_TIP,'결과'):''}</span>${T.res.map(t=>`<span class="pill">${esc(t)}</span>`).join('')}${T.tired?`<span class="pill">${esc(T.tired)}</span>`:''}</div>`;
  el.innerHTML=`<div class="cfm-w pltk-w" data-a="pTalkX"><div class="cfm pltk" role="dialog" aria-modal="true" aria-labelledby="pltk-t" tabindex="-1" data-stop="1"><div class="cfm-h"><span>${esc(A0?A0.l:'만나기')}</span><span>${dsh(G.day)}</span></div>
    <div class="pltk-head">${av}<div><h3 id="pltk-t">${esc(p.name)}</h3><span class="small muted">${esc(sc.place)}</span></div></div>
    <div class="pltk-log" role="log">${log}</div>${ch}${res}<div class="pltk-b"><button class="btn${T.end==null?'':' primary'}" data-a="pTalkX">닫기</button></div></div></div>`;
  try{ josaFix(el); }catch(e){} const lg=el.querySelector('.pltk-log'); if(lg)lg.scrollTop=lg.scrollHeight; if(fin)fin(); }
Object.assign(A,{pTalk(v){ const [k,id]=String(v).split(':'); const p=G.players[+id]; if(!p||!PERSONAL_ACT[k])return;
  const S0=G.personal, last0=S0&&S0.last?S0.last[k]:undefined, sc=typeof plTalkScene==='function'?plTalkScene(k,p):null;
  const b0=friendshipScore(p), m0=p.mor??60, l0=friendshipLabel(p);
  UI.personalTarget=p.id; UI.pTalkMsg={id:p.id,t:personalActivity(k,p.id)};
  const done=!!(G.personal&&G.personal.last&&G.personal.last[k]===G.day&&last0!==G.day);
  if(done&&sc)UI.pTalk={g:G,id:p.id,sc,end:null,res:plTalkResult(b0,friendshipScore(p),m0,p.mor??60,l0,friendshipLabel(p)),tired:/자주 만나/.test(UI.pTalkMsg.t)?'자주 만나 새 이야기는 줄었음':''};
  save(); render(); if(UI.pTalk){ plTalkRender(); return; }
  if(typeof toast==='function'&&typeof document!=='undefined'&&!document.querySelector('.pl-talk-note')?.offsetParent)toast(UI.pTalkMsg.t); }, /* PC (FM tabs) hides the profile head row, so a refusal also shows as a toast */
  pTalkPick(v){ const T=UI.pTalk; if(!T||T.end!=null)return; const i=+v; if(!(i>=0&&i<3))return; T.end=i; plTalkRender(); },
  pTalkX(v,el,e){ if(e&&e.target&&e.target.closest&&e.target.closest('[data-stop]')&&!(el&&el.matches&&el.matches('button')))return; if(!UI.pTalk)return; UI.pTalk=null; plTalkRender(); render(); }});
if(typeof document!=='undefined')document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&UI.pTalk){ e.preventDefault(); e.stopImmediatePropagation(); A.pTalkX(); } },true);
