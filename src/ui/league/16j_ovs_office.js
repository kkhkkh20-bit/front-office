/* Shared overseas appointments. Both start paths end on this desk. Use
   league + club in every action so a stale button cannot target a new job. */
const ovgmClubKey=(lg,c)=>lg+':'+c;
const ovgmRecord=r=>r?`${r.w}승 ${r.l}패${r.t?' '+r.t+'무':''}`:'시즌 준비';
const ovgmDollars=x=>x.toLocaleString('ko-KR')+'만 달러';
const ovgmClubTitle=j=>ovlNm(j.lg,j.c);
const ovgmNameAtStart=(lg,c)=>OVL_C[lg][c].slice(0,2).join(' ');
const ovgmStartPick=()=>ABROAD_START_ON&&UI.smode==='take'&&!UI.scn&&!UI.patchStart&&!UI.rsStart&&ovgmValid(UI.ovgmPick?.lg,UI.ovgmPick?.c)?UI.ovgmPick:null;
function ovgmPickNav(){
  if(!ABROAD_START_ON)return ''; /* 12-18: overseas start hidden (35r ABROAD_START_ON) */
  const lg=UI.ovgmLeague;
  return `<nav class="ovgm-nav" aria-label="취임할 리그"><div class="seg">${[['','국내 구단'],...OVL_TABS.filter(([k])=>ovgmLeague(k))].map(([k,l])=>
    `<button type="button" data-a="ovgmPickLeague" data-v="${k}" class="${k===(lg||'')?'on':''}" aria-pressed="${k===(lg||'')}">${esc(l)}</button>`).join('')}</div></nav>`;
}
function ovgmPickClubs(lg){
  ensureWorld();
  const draft=ovgmDraftLeague(lg),rounds=OVGM_DRAFT_ROUNDS[draft];
  const date=draft==='NPB'?'10월 넷째 목요일':dmd(ovgmDraftDate(draft,Math.max(NEW_GAME_YEAR,UI.world?.year||0)));
  const rule=lg==='AAA'?'상위 구단과 지명권을 공유합니다. 추천한 신인은 우리 구단에서 육성합니다.':
    lg==='MLB'?'1라운드 상위 6순위는 추첨으로 정합니다. 신인은 산하 구단에서 시작합니다.':
    lg==='NPB'?'1라운드에 같은 선수를 지명한 구단끼리 추첨합니다.':'지난 시즌 승률이 낮은 구단부터 지명합니다.';
  const item=c=>`<button type="button" class="ov-club-entry" data-a="ovgmPickClub" data-v="${lg}:${c}">
    <b>${ovBadge(lg,c,28)} ${esc(ovgmNameAtStart(lg,c))}</b>
    <span>${esc(OVL_D[lg][OVL_C[lg][c][2]])}${lg==='AAA'?' · '+esc(ovlNick('MLB',c))+' 산하':''}</span>
    <small>단장으로 취임 ›</small></button>`;
  return `<header class="ui-bar"><h2>${esc(lgName(lg))} · ${OVL_C[lg].length}개 구단</h2></header>
    <p class="small">${esc(OVL_HELP[lg])}</p>
    <p class="small keep"><b>신인 드래프트 · ${date} · ${rounds}라운드</b><br>${draft==='MLB'?'첫날 1~4라운드, 다음 날 5~20라운드입니다. ':''}${rule}</p>
    <p class="small muted">3년 계약으로 취임합니다. 국내 구단과 나머지 해외 구단은 각 구단의 AI 단장이 운영합니다.</p>
    <div class="ov-club-browser">${OVL_C[lg].map((_,c)=>item(c)).join('')}</div>`;
}
function ovgmProfileStart(j){
  const {lg,c}=j;
  return `<div class="gut"><div class="wrap ovgm-prof">
    <button class="lnk tsback" data-a="tsGo" data-v="team">← 해외 구단 다시 고르기</button>
    <ol class="fdset" aria-label="해외 취임 순서"><li class="done"><b>① 구단</b><span>${esc(lgName(lg))}</span></li><li class="on"><b>② 단장 소개</b><span>이름 정하고 시작</span></li></ol>
    <h2 class="ts-h">${ovBadge(lg,c,28)} ${esc(ovgmNameAtStart(lg,c))} · 단장 소개</h2>
    ${!UI.world&&UI.worldBusy?'<p class="small" role="status">리그를 준비하고 있습니다. 시작을 누르면 준비가 끝난 뒤 바로 취임합니다.</p>':''}
    <section class="card">${gpForm('gpStart',UI.gpWait&&!UI.world?'준비되면 바로 시작(대기 중)':'이 단장으로 시작')}</section>
  </div></div>`;
}
function ovgmPanel(title,body,tools=''){
  return `<section class="card ovgm-panel"><header class="ui-bar"><h2>${title}</h2>${tools?`<div class="ui-tools">${tools}</div>`:''}</header>${body}</section>`;
}
function ovgmLink(a,v,label,cls='btn'){
  return `<button type="button" class="${cls}" data-a="${a}" data-v="${esc(String(v))}">${esc(label)}</button>`;
}
function ovgmHub(lg){
  if(!ovgmLeague(lg))return csec('단장실',emptyState('미국 프로야구, 트리플A, 일본 프로야구, 대만 프로야구에서 단장을 맡을 수 있습니다.'));
  if(!G.ovr||!G.wps)return csec('단장실',emptyState('날짜를 진행하면 해외 구단을 불러옵니다.'));
  const j=ovgmJob(),selected=UI.ovgmClub;
  if(selected?.lg===lg&&ovgmValid(lg,selected.c))return ovgmDesk(lg,selected.c);
  const table=ovlTable(lg,G.year);
  const groups=OVL_D[lg].map((name,i)=>{
    const clubs=table?.div[i]?.L||OVL_C[lg].flatMap((o,c)=>o[2]===i?[{i:c}]:[]);
    return `<section class="card ovgm-panel"><header class="ui-bar"><h2>${esc(name)}</h2></header>${clubs.map(({i:c},k)=>{
      const o=ovgmOffice(lg,c),own=ovgmOwn(lg,c),key=ovgmClubKey(lg,c);
      return `<div class="ovgm-dir${own?' me':''}">
        <div class="ovgm-emblem">${ovBadge(lg,c,28)}<div>${ovgmLink('ovgmOpen',key,ovlNm(lg,c),'lnk')}
          <small>${table?.gp?k+1+'위 · ':''}${own?'내 구단':'AI 단장'} ${esc(o.n)}</small></div></div>
        <span>${OVGM_POLICY[o.policy]}<small>${OVGM_GOAL[o.goal]}</small></span>
        ${ovgmLink('ovgmOpen',key,own?'운영':'상세',own?'btn primary':'btn')}
      </div>`;
    }).join('')}</section>`;
  }).join('');
  return `<div class="ovgm ws-own" data-ovgm="directory">
    <section class="card ovgm-panel"><header class="ui-bar"><h2>단장 선임 현황</h2>
      ${j?`<div class="ui-tools">${ovgmLink('tab','home','내 단장실')}</div>`:''}</header>
      <p>${ABROAD_START_ON?'구단을 선택하면 단장 계약과 운영 방침을 살펴보고 직접 취임할 수 있습니다.':'구단을 선택하면 단장 계약과 운영 방침을 살펴볼 수 있습니다.'}</p></section>
    <div class="ovgm-grid">${groups}</div></div>`;
}
/* 12-18 league parity: one table of the league's regulation numbers next to the domestic ones (96 leagueRulesRows) */
function leagueRulesTable(lg){
  const rows=leagueRulesRows(lg);
  if(!rows.length)return '';
  return `<div class="ui-scroll" role="region" aria-label="리그 규정 비교" tabindex="0"><table class="tbl"><caption>${esc(lgName(lg))}와 국내 리그 규정 비교</caption><thead><tr><th>항목</th><th>${esc(lgName(lg))}</th><th>국내</th></tr></thead><tbody>${rows.map(([l,a,k])=>`<tr${a!==k?' class="diff"':''}><td>${esc(l)}</td><td>${esc(a)}</td><td>${esc(k)}</td></tr>`).join('')}</tbody></table></div>`;
}
function ovgmRules(lg){
  const fresh=ovgmSeason(lg)||!G.ovl[lg].cur||G.day<=ovgWin()[0];
  return `<details class="ovgm-rules"><summary>${esc(lgName(lg))} 경기·선수 등록 규정</summary>
    <p>${esc(OVL_HELP[lg])}</p><p>${esc(OVGM_PLAYERS[lg])}</p>${leagueRulesTable(lg)}
    ${fresh?'':'<p class="warn">진행 중이던 시즌은 기존 경기 방식으로 끝납니다. 새 규정과 기용 지시는 다음 시즌부터 적용됩니다.</p>'}</details>`;
}
const OVGM_PLAYERS={
  MLB:'40인 명단에서 현역 26명, 투수 최대 13명을 등록합니다. 9월에는 현역 28명, 투수 14명까지 늘어납니다. 정규시즌 연장은 10회부터 무사 2루로 시작합니다. 경쟁균형세 기준은 연봉 총액 2억 4,400만 달러입니다.',
  AAA:'경기 명단은 28명입니다. 정규시즌 연장은 10회부터 무사 2루로 시작합니다. 상위 구단의 40인 명단과 옵션을 함께 확인합니다. 자체 계약·트레이드는 40인 밖의 마이너 계약 선수만 가능합니다.',
  NPB:'1군 등록은 31명, 경기 명단은 26명입니다. 외국인 선수는 5명까지 등록하고 경기 명단에는 4명까지 넣습니다. 외국인 투수와 야수는 각각 최대 4명까지 등록하고, 경기에는 각각 3명까지 나갑니다. 센트럴 홈경기는 2026년까지 투수가 타석에 서고 2027년부터 지명타자를 씁니다.',
  CPBL:'1군 등록은 28명, 경기 명단은 26명입니다. 외국인 선수는 4명까지 등록하고 3명까지 출전합니다. 전기와 후기 성적으로 결승 직행 구단과 1승 우대를 정합니다.'
};

function ovgmDesk(lg,c){
  if(!ovgmValid(lg,c)||!G.ovr||!G.wps)return emptyState('해외 구단 자료를 준비 중입니다.');
  const o=ovgmOffice(lg,c),own=ovgmOwn(lg,c),j=ovgmJob(),key=ovgmClubKey(lg,c);
  const record=ovlTeamRec(lg,c,G.year),why=ovgmOpenWhy()||ovgmReason(lg,c);
  const tabs=[['main','구단 현황'],['players','기용 명단'],['lineup','타순·투수진'],['tactics','전술'],['staff','감독·코치'],['draft','드래프트'],...(['MLB','AAA'].includes(lg)?[['call','승격·강등']]:[]),...(lg==='MLB'?[['forty','40인·웨이버']]:[]),['trade','트레이드'],['extend',lg==='NPB'?'선수 계약':'계약 연장'],['money','재정'],...(G.ovgm?.market?[['winter','겨울 협상']]:[])];
  const tab=own&&tabs.some(([k])=>k===UI.ovgmTab)?UI.ovgmTab:'main';
  const navTabs=UI.tab==='home'?tabs.filter(([k])=>ovgmSectionOf(k)===ovgmSectionOf(tab)):tabs; /* desk menu merge: the side menu picks the section, the desk shows its pages (a club page keeps every tab) */
  const tools=ovgmLink('ovlClub',key,'구단 정보')+ovgmLink('ovgmOpen',lg,'단장 명단')+
    (own?ovgmLink('ovgmQuit',key,'사임'):why?'':ovgmLink('ovgmJoin',key,j?'이 구단으로 이직':'단장 취임','btn primary'));
  const banner=`<section class="card ovgm-banner">
    <header class="ui-bar"><div class="ovgm-emblem">${ovBadge(lg,c,36)}<div>
      <small>${esc(lgName(lg))}${lg==='CPBL'?'':' · '+esc(OVL_D[lg][OVL_C[lg][c][2]])} · ${G.year}년${record&&!record.live?' 최종':''}${record?record.w+record.l+record.t?` · ${record.rk}위 · ${ovgmRecord(record)}`:' · 개막 전':''}</small>
      <h2>${esc(ovlNm(lg,c))} 단장실</h2></div></div>
      <div class="ui-tools">${tools}</div>
    </header>
    <div class="ovgm-detail">
      <b>${own?'내 구단':'AI 단장'} · ${own?ovgmLink('tab','me',o.n,'lnk'):esc(o.n)}</b>
      <span>${o.sy}~${o.end}년</span><span>${OVGM_POLICY[o.policy]}</span>
      <span>구단주 목표 <b>${OVGM_GOAL[o.goal]}</b></span>
      ${lg==='AAA'?`<span>승격 ${o.promoted}명</span>`:''}
      ${own?`<span>신뢰 ${o.trust}/100</span><span>현지 명성 ${gmFame()}/1,000</span><span>단장 연봉 ${money(o.sal)}</span>`:''}
    </div>
    ${own&&tab!=='draft'&&ovgmDraftDue()?`<div class="ovgm-urgent" role="status"><b>신인 지명 차례입니다.</b>${ovgmLink('ovgmTab','draft','지명하러 가기','btn primary')}</div>`:''}
    ${own&&navTabs.length>1?`<nav class="ovgm-nav" aria-label="구단 운영"><div class="seg">${navTabs.map(([k,l])=>
      `<button type="button" data-a="ovgmTab" data-v="${k}" class="${tab===k?'on':''}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div></nav>`:
      `<p class="${why?'warn':'muted'}">${esc(why||ovgmOfferText(lg,c))}</p>`}
  </section>`;
  const body=tab==='players'?ovgmPeoplePanel(lg,c,o):tab==='call'?ovgmCallPanel(lg,c):tab==='forty'?ovgmFortyPanel(c):
    tab==='lineup'?ovgmLineupPanel(lg,c,o):tab==='tactics'?ovgmTacticPanel(lg,c,o):tab==='staff'?ovgmStaffPanel(lg,c):
    tab==='draft'?ovgmDraftPanel(lg,c):tab==='trade'?ovgmTradePanel(lg,c):tab==='extend'?ovgmContractPanel(lg,c):tab==='money'?ovgmFinancePanel(lg,c):tab==='winter'?ovgmWinterPanel(lg,c):ovgmSummary(lg,c,o,own);
  return `<div class="ovgm${UI.tab==='overseas'?' ws-own':''}" data-ovgm="${key}" data-ovgm-tab="${tab}">${banner}${body}</div>`;
}
function ovgmOfferText(lg,c){
  const y=ovgmFirstYear(lg),t=ovgmTerms(lg,c,y);
  return `취임 조건 · ${y}~${t.end}년 · 연봉 ${money(t.sal)} · 목표 ${OVGM_GOAL[t.goal]}`;
}
function ovgmSummary(lg,c,o,own){
  const key=ovgmClubKey(lg,c),log=o.log,fin=own?ovgmFinance(lg,c):null;
  const plan=`<div class="seg" role="group" aria-label="운영 방침">${Object.entries(OVGM_POLICY).map(([k,l])=>
    `<button type="button" data-a="ovgmSetPolicy" data-v="${key}:${k}" aria-pressed="${k===o.policy}" class="${k===o.policy?'on':''}">${l}</button>`).join('')}</div>`;
  const planText={win:'최근 성적이 좋은 선수에게 더 많은 기회를 줍니다.',balanced:'현재 전력과 어린 선수의 성장 가능성을 함께 봅니다.',youth:'26세 이하 선수에게 기회를 더 줍니다.'}[o.policy];
  const finance=own?`<dl class="ovgm-facts">${[
      ['연봉 예산',ovgmDollars(fin.budget)],['계약 총액',ovgmDollars(fin.pay)],
      ...(lg==='MLB'?[['경쟁균형세',ovgmDollars(fin.tax)]]:[]),...(fin.reserved?[['계약 예약액',ovgmDollars(fin.reserved)]]:[]),['남은 예산',ovgmDollars(fin.left)]
    ].map(([k,v])=>`<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>
    ${fin.left<0?'<p class="warn">예산을 초과했습니다. 연봉 총액을 늘리는 계약은 진행할 수 없습니다.</p>':''}`:'';
  const team=lg==='MLB'?'AAA':lg==='AAA'?'MLB':'';
  const other=team?ovgmLink('ovgmOpen',team+':'+c,(lg==='MLB'?'산하':'상위')+' · '+ovlNm(team,c),'lnk'):'';
  const bidding=own&&G.ovgm.market?ovgmLink('ovgmTab','winter','겨울 협상 · '+dmd(G.ovgm.market.deadline-1)+' 마감','btn primary'):'';
  const summary=ovgmPanel('운영 방침',`${own?plan:'<b>'+OVGM_POLICY[o.policy]+'</b>'}
    <p class="muted">${planText}</p>${finance}${bidding}
    ${own&&o.incoming&&G.day<=o.incoming.end?ovgmLink('ovgmTab','trade','트레이드 제안 · '+dmd(o.incoming.end)+'까지','btn primary'):''}
    ${own?`<div class="ovgm-detail">${ovgmLink('ovgmTab','staff',ovgmCoach(lg,c,'mgr').n+' 감독','lnk')}
      ${ovgmLink('ovgmTab','draft',ovgmDraft(lg)?.done?'신인 육성 명단':dmd(ovgmDraftView(lg).day)+' 신인 드래프트','lnk')}</div>`:''}
    ${ovgmRules(lg)}`,other);
  const moves=ovgmPanel('단장 업무 기록',log?.length?`<ul class="ovgm-events">${log.map(x=>`<li><time>${dmd(x.d)}</time><span>${esc(x.t)}</span></li>`).join('')}</ul>`:`<p>${esc(o.n)} 단장 선임</p>`);
  const go=(k,l)=>ovgmLink('ovgmLeaguePage',lg+':'+k,l);
  const calendar=ovgmPanel('일정·결과',ovgmFixtures(lg,c)+(own?`<div class="ovgm-detail">${ovgmLink('adv','ovNext','다음 경기까지')}${ovgmLink('adv','month','다음 달까지')}</div>`:''),(own?ovgmLink('tab','cal','전체 일정'):'')+go('stand','순위')+go('ps','포스트시즌'));
  const gm=G.ovl[lg].cur?.gm;
  const board=(gm?.board?[{y:G.year,ch:gm.ps.ch,board:gm.board}]:[]).concat(G.ovl[lg].h.filter(h=>h.board?.[c])).slice(0,4);
  const evals=board.length?ovgmPanel('시즌 평가',board.map(h=>{
    const b=h.board[c];
    return `<div class="ovgm-event"><b>${h.y}년 · ${esc(b.n)} 단장</b><span>${ovgmRecord(ovlTeamRec(lg,c,h.y))}${h.ch===c?' · 우승':''} · ${OVGM_GOAL[b.goal]} ${b.met?'달성':'미달'} · ${b.decision}</span></div>`;
  }).join('')):'';
  const jobs=own?(G.jobs||[]).filter(j=>!j.done&&!j.hid):[];
  return `${jobs.length?ovgmPanel('국내 구단 제의',unempJobs(jobs)):''}<div class="ovgm-grid">
    <div class="ovgm-stack">${summary}${evals}</div><div class="ovgm-stack">${calendar}${moves}</div>
  </div>`;
}
function ovgmFixtures(lg,c){
  const cur=G.ovl[lg].cur,gm=cur?.gm,ps=gm?.ps,played=ps?.series.flatMap(s=>s.games).map(([d,...game])=>({d,game,post:true}))||[];
  const recent=(gm?.last||[]).flatMap(day=>day.g.map(game=>({d:day.d,game})));
  const items=played.concat(recent).filter(({game:g})=>Array.isArray(g)&&(g[0]===c||g[1]===c)).sort((a,b)=>b.d-a.d).slice(0,3);
  const ahead=!gm?.rules&&G.day>ovgmBounds(lg)[1];
  const next=ahead?ovgmCalendarRows(lg,c,G.year+1,null).slice(0,3):ovgmNextGames(lg,c,3);
  const last=G.ovl[lg].h.find(h=>h.y===G.year&&h.scores);
  if(!gm&&last)for(const x of ovgmCalendarRows(lg,c,G.year,last).filter(x=>x.for!=null).slice(-3).reverse())
    items.push({d:x.d,game:x.home?[c,x.op,x.for,x.against]:[x.op,c,x.against,x.for],post:x.post});
  const row=(d,home,op,out,post=false)=>`<div class="ovgm-fixture"><time>${dmd(d)}</time><span class="muted">${post?'PS · ':''}${home?'홈':'원정'}</span>
    <div>${ovBadge(lg,op,18)} ${ovgmLink('ovlClub',lg+':'+op,ovlNm(lg,op),'lnk')}</div>${out}</div>`;
  if(ps&&ps.ch==null){
    const series=ps.series.find(s=>s.winner==null&&(s.a===c||s.b===c));
    if(series&&series.a>=0&&series.b>=0)next.push({d:ovgmPostDate(ps.y,series),home:ovgmPostHost(series)===c,op:series.a===c?series.b:series.a,post:true});
  }
  const winner=ps?.ch??last?.ch;
  const finished=(winner!=null?`<p class="good">${esc(OVL_PS[lg])} 우승 · ${esc(ovlNm(lg,winner))}</p>`:'')+(ahead?`<p class="muted">${G.year+1}년 개막 일정</p>`:'');
  return finished+next.map(x=>row(x.d,x.home,x.op,'<span class="muted">예정</span>',x.post)).join('')+
    items.map(({d,game:[h,a,rh,ra],post})=>{
      const home=h===c,x=home?rh:ra,z=home?ra:rh,res=x>z?'승':x===z?'무':'패';
      return row(d,home,home?a:h,`<b class="num ${x>z?'good':x<z?'bad':'muted'}">${res} ${x}–${z}</b>`,post);
    }).join('')||`<p class="muted">${G.day>ovgmBounds(lg)[1]?'정규시즌을 마쳤습니다. 다음 시즌 일정을 준비합니다.':'정규시즌은 3월 말에 시작합니다.'}</p>`;
}

// Use the last played stint, including the prior year during winter. No
// forecast or hidden scouting grades are exposed by a transaction screen.
function ovgmStatText(h,pitcher){
  if(pitcher)return h?.outs?`${ipStr(h.outs)}이닝 · ERA ${(h.er*27/h.outs).toFixed(2)}`:'';
  if(!h?.pa)return '';
  const running=h.sb||h.cs||h.sh?' · 도루 '+(h.sb||0)+' / 실패 '+(h.cs||0)+' · 희생번트 '+(h.sh||0):'';
  return h.pa+'타석 · OPS '+fmt3(bRate(h).ops)+running;
}
function ovgmRecent(e){
  if(!Array.isArray(e.L))return '';
  const h=wpsLines(e).filter(x=>e.P?x?.outs:x?.pa).at(-1);
  if(!h)return '';
  const club=OVL_C[ovlKey(h.lvl)]?.[h.c]?.[1];
  return `<small class="ovgm-stats">${h.y}년${club?' '+esc(club):''} · ${ovgmStatText(h,e.P)}</small>`;
}
/* league-style trade protection (35zj): short chip, explanation in the ? tip */
function ovgmLegTag(e){ const t=ovlegTag(e); return t?` <span class="pill warn">${esc(t.l)}</span>${hq(t.t,t.l)}`:''; }
function ovgmPerson(e,recent=true){
  return `<div class="ovgm-emblem">${ovPortrait(e,false)}<div>
    ${ovgmLink('ovlPlayer',e.i,e.n,'lnk')}${ovgmLegTag(e)}<small>${esc(wpsPos(e))} · ${e.a??'—'}세${e.ct?.amt?' · 연 '+ovgmDollars(e.ct.amt)+(e.ct.y?' · '+e.ct.y+'년':''):''}</small>${recent?ovgmRecent(e):''}
  </div></div>`;
}
function ovgmPeoplePanel(lg,c,o){
  const key=ovgmClubKey(lg,c),people=ovsPlateGroups(lg,G.year,c)[c];
  const field=ovgmExpectedField(lg,c,people);
  const {pool,active,limit,registered}=field.roster;
  const marks=new Map(),reg=new Set(registered.map(p=>p.id));
  active.forEach(p=>marks.set(p.id,p.p?'불펜':'벤치'));
  field.bat.forEach((p,i)=>marks.set(p.id,(i+1)+'번'));
  field.rotation.forEach((p,i)=>marks.set(p.id,(i+1)+'선발'+(field.sp===p&&field.spots.get(p.id)==='P'?' · 9번':'')));
  if(field.bullpen[0])marks.set(field.bullpen[0].id,'마무리');
  const n=lg==='MLB'?r40Count(c):registered.length;
  const count=`등록 ${n}/${limit.registered} · 경기 ${active.length}/${limit.active} · 투수 ${active.filter(p=>p.p).length}명${limit.native?' · 외국인 '+active.filter(p=>ovgmImport(p,limit)).length+'/'+limit.foreign:''}`;
  const group=UI.ovgmPos||'all',list=pool.filter(p=>group==='all'||group===ovgmPersonKey(p));
  const selected=p=>o.focus?.[ovgmPersonKey(p)]===p.id?'focus':o.reserve?.[ovgmPersonKey(p)]===p.id?'reserve':'auto';
  list.sort((a,b)=>(selected(a)==='auto')-(selected(b)==='auto')||marks.has(b.id)-marks.has(a.id));
  const page=pager('ovgmP'+lg+c+group,list,12);
  const rows=page.items.map(p=>{
    const e=p.k===0?p.e:ovPlayerData(p.id)?.e||{i:p.id,n:ovgmName(p),P:p.p,a:ovgmAge(p),ps:p.pos,ro:p.role};
    const until=lg==='NPB'?ovjpUntil(p):0;
    const mark=until>G.day?dmd(until)+' 재등록 가능':marks.get(p.id)||(reg.has(p.id)?'대기':'미등록');
    const h=p.k===0?p.e.cu:p.k===3?p.e.ovPlateLive:p.e.plate;
    const line=h?.sim&&h.y===G.year?ovgmStatText(h,p.p):'';
    const opts=[['focus','우선'],['auto','위임'],['reserve','제외']].map(([mode,label])=>
      `<button type="button" data-a="ovgmUse" data-v="${key}:${p.id}:${mode}" aria-pressed="${selected(p)===mode}" class="${selected(p)===mode?'on':''}">${label}</button>`).join('');
    return `<div class="ovgm-person">
      ${ovgmPerson(e,false)}
      <span><b>${mark}</b>${ovgmImport(p,limit)?' · 외국인':lg==='NPB'&&ovgmNation(p)!=='일본'?' · 국내 대우':''}${lg==='NPB'&&p.e.jp?`<small>등록 ${Math.floor(p.e.jp.days/145)}년 ${p.e.jp.days%145}일</small>`:''}<small>${line}</small></span>
      <div class="seg" role="group" aria-label="${esc(ovgmName(p))} 기용">${opts}</div>
    </div>`;
  }).join('');
  const filter=`<div class="seg" role="group" aria-label="포지션">${[['all','전체'],['bat','야수'],['arm','투수']].map(([k,l])=>
    `<button type="button" data-a="ovgmPos" data-v="${k}" class="${group===k?'on':''}">${l}</button>`).join('')}</div>`;
  const note=leagueRosterNote(lg);
  return ovgmPanel('출전 가능 선수 · '+pool.length+'명',`<div class="ovgm-detail"><b>${count}</b>${note?hiI(note):''}${page.bar}</div>
    ${lg==='NPB'&&ovjpLive()?ovjpRosterNote(c,registered,active,limit):''}
    <p class="muted">투수와 야수 각 1명씩 우선 기용하거나 제외합니다. 나머지 자리는 감독이 등록 한도와 운영 방침에 맞춰 결정합니다.</p>
    ${!ovgmSeason(lg)?'<p class="warn">다음 시즌을 위한 예상 명단입니다. 개막 전에 이적·부상에 따라 바뀔 수 있습니다.</p>':''}
    ${rows||emptyState('이 조건에 해당하는 선수가 없습니다.')}${ovgmRules(lg)}`,filter);
}
function ovgmCallPanel(lg,c){
  const all=ovgmCallOptions(lg,c),ids=new Map(all.map(x=>[x.up.i,x.up.n]));
  const id=ids.has(UI.ovgmUp)?UI.ovgmUp:0,pairs=id?all.filter(x=>x.up.i===id):all;
  const select=ids.size?'<label>승격 후보 <select data-list-action="ovgmUp" aria-label="승격 후보"><option value="0">전체</option>'+
    [...ids].map(([i,n])=>'<option value="'+i+'"'+(i===id?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':'';
  const page=pager('ovgmCall'+lg+c+'p'+id,pairs,10);
  const rows=page.items.map(({up,down,dfa})=>`<div class="ovgm-pair">
    <div><small>${lg==='MLB'?'승격':'상위 구단으로'} · ${r40On40(up)?'40인 등록':'40인 신규 등록'}</small>${ovgmPerson(up)}</div>
    <div><small class="${dfa?'warn':''}">${dfa?'양도 지명(DFA)':`옵션 강등 · ${(down.opy||[]).length}/3년 사용`}</small>${ovgmPerson(down)}</div>
    ${ovgmLink('ovgmMove',lg+':'+c+':'+up.i+':'+down.i,lg==='MLB'?'인사 결정':'승격 추천')}
  </div>`).join('');
  const info=lg==='MLB'?'산하 '+ovlNm('AAA',c)+'에서 올릴 선수를 선택하세요. 같은 보직에서 강등할 선수를 함께 검토합니다.':
    '상위 구단 '+ovlNm('MLB',c)+'이 동의한 승격안입니다. 상위 구단 단장도 필요할 때 선수를 올릴 수 있습니다.';
  return ovgmPanel('승격·강등 · 상위 구단 40인 명단 '+r40Count(c)+'/40',`<p>${esc(info)}</p>
    <p class="muted">다음 이동까지 투수는 15일, 야수는 10일이 필요합니다. 옵션 연수가 없거나 한 시즌에 5회 강등된 선수는 7일 동안 다른 구단의 영입 신청을 받습니다.</p>
    ${rows||emptyState(ovgmSeason('MLB')&&G.day<=ovgmBounds('MLB')[1]?'현재 40인 명단·계약·예산 조건에 맞는 인사안이 없습니다.':'시즌을 준비하는 1월부터 정규시즌 마지막 날까지 승격할 수 있습니다.')}`,select+page.bar);
}
function ovgmTradeSuggestions(lg,c){
  const all=ovgmTradeOptions(lg,c),ids=new Map(all.map(x=>[x.a.i,x.a.n]));
  const id=ids.has(UI.ovgmOut)?UI.ovgmOut:0,opts=id?all.filter(x=>x.a.i===id):all;
  const select=ids.size?`<label>보내는 선수 <select data-list-action="ovgmOut" aria-label="보내는 선수"><option value="0">전체</option>${[...ids].map(([i,n])=>
    `<option value="${i}"${i===id?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`:'';
  const page=pager('ovgmT'+lg+c+'p'+id,opts,8);
  const rows=page.items.map(({a,b,delta})=>`<div class="ovgm-pair">
    <div><small>보내는 선수</small>${ovgmPerson(a)}</div>
    <div><small>영입 · ${esc(ovlNm(lg,b.c))}</small>${ovgmPerson(b)}</div>
    <div><small>연봉 ${delta>0?'+':''}${ovgmDollars(delta)}</small><div class="ui-tools">${ovgmLink('ovgmAdjustTrade',lg+':'+c+':'+a.i+':'+b.i,'조정')}${ovgmLink('ovgmDeal',lg+':'+c+':'+a.i+':'+b.i,'트레이드')}</div></div>
  </div>`).join('');
  const {m,d}=dobj(ovgmDeadline(lg));
  const why=!ovgmWindow(lg)?'거래 마감일을 지났습니다. 시즌 결산 후 다시 열립니다.':'양 구단이 동의하는 추천 교환안이 없습니다. 직접 제안에서 구단과 선수를 선택해 보세요.';
  return ovgmPanel('트레이드 · '+opts.length+'건',`<p>양 구단의 운영 방침과 연봉 예산에 맞는 교환안입니다. 선수의 남은 계약을 그대로 승계합니다.</p>
    <p class="muted">마감 ${m}월 ${d}일 · 같은 구단과는 ${OVGM_TRADE_GAP}일 뒤 재거래 · 추천은 같은 보직 1대1 · 직접 제안은 각 3명까지${lg==='AAA'?' · 40인 밖 마이너 계약만 가능':''}</p>
    ${rows||emptyState(why)}`,select+page.bar);
}
function ovusTenderField(e,c){
  if(!ovusLive()||!ovusBig(e)||!e.us)return '';
  const info=ovusLabel(e);
  if(!ovusControlled(e,c))
    return `<small>등록 ${info}</small>`;
  const options=[['auto','구단 자동 결정']];
  if(ovusRight(e)!=='구단 보유'){
    const q=ovusArb(e);
    options.push(['settle','합의 · '+ovgmDollars(q.mid)],['file','조정 · '+q.club+' / '+q.ask+'만 달러']);
  }
  options.push(['cut','논텐더 예정']);
  const a=e.us.choice;
  return `<small>등록 ${info}</small>${ovgmChoice(e.n+' 시즌 종료 후 계약','ovusTender',options,a?.y===G.year&&a.c===c?a.mode:'auto',ovgmClubKey('MLB',c)+':'+e.i+':')}`;
}
A.ovusTender=function(v){
  const [lg,c,id,mode]=ovgmParseKey(v);
  if(lg==='MLB')ovgmChange(ovusTender(c,+id,mode),'시즌 종료 후 계약 방침을 저장했습니다.');
};
function ovgmContractPanel(lg,c){
  const players=ovgmCompact(),fin=ovgmFinance(lg,c,players);
  const major=lg==='MLB'&&ovusLive();
  const offers=players.filter(e=>e.c===c&&(e.lg===lg||major&&ovgmEmployer(e)===lg)).map(e=>({e,quote:ovgmExtendOffer(lg,c,e,fin)}))
    .filter(p=>p.quote||major&&ovusControlled(p.e,c)).sort((a,b)=>a.e.a-b.e.a||a.e.i-b.e.i);
  const page=pager('ovgmE'+lg+c,offers,10);
  const rows=page.items.map(({e,quote:q})=>`<div class="ovgm-person">
    <div>${ovgmPerson(e)}${lg==='MLB'?ovusTenderField(e,c):lg==='NPB'&&ovjpLive()?`<small>${ovjpLabel(e)}</small>`:''}</div>
    ${q?`<div>${q.extra}년 연장<small>연 ${ovgmDollars(q.amt)} · 총 ${e.ct.y+q.extra}년</small></div>
    ${q.ok?ovgmLink('ovgmRenew',lg+':'+c+':'+e.i,'계약 연장'):'<span class="warn">예산 부족</span>'}`:`<span>${e.lg==='AAA'?'산하 구단 · ':''}보유권 결정</span>`}
  </div>`).join('');
  const imports=lg==='NPB'&&ovjpLive()?ovjpRecruitPanel(c):'';
  return imports+ovgmPanel('계약 연장 · '+offers.length+'명',`<p>남은 예산 <b>${ovgmDollars(fin.left)}</b> · 계약이 1년 남은 38세 미만 선수와 협상합니다.</p>
    ${lg==='NPB'&&ovjpLive()?'<p>등록 145일이 1년입니다. 국내 FA는 8년, 대학·사회인 경로는 7년, 해외 FA는 9년입니다. FA를 신청하면 4년 후 다시 자격을 얻습니다. 이전 등록 일수는 기록으로 추정합니다.</p>':''}
    ${lg==='MLB'&&ovusLive()?`<p>최저 연봉 78만 달러 · 등록 172일이 1년입니다. 이전 경력은 추정치입니다. 3년부터 연봉조정, 6년부터 계약 만료 시 FA 자격을 얻습니다.</p>
    <p class="muted">2년 이상 3년 미만 중 올해 86일 이상 등록한 선수는 상위 22%까지 조정 대상입니다. 조정 신청 시 구단과 선수의 제시액 중 하나가 결정됩니다. 논텐더를 선택하면 계약 만료 후 보유권을 포기합니다.</p>`:''}
    <p class="muted">${major&&G.ovr.y<G.year?'연장 계약은 다음 시즌부터 적용하며 인상분은 미리 예산에 반영합니다.':'연장하면 연봉이 바로 바뀝니다.'} 올해 연장한 선수는 시즌 중 거래 대상에서 빠집니다.${lg==='AAA'?' 40인 밖 마이너 계약 선수만 연장할 수 있습니다.':''}</p>
    ${rows||emptyState('지금 연장 가능한 선수가 없습니다.')}`,page.bar);
}

function ovgmCareerCard(){
  const j=ovgmJob(),list=(G.ovgm?.history||[]).filter(x=>x.who===legMeK());
  if(!j&&!list.length)return '';
  const stint=x=>{
    const r=ovgmTenure(x);
    return `<div class="ovgm-event"><b>${esc(ovgmClubTitle(x))}${x.invited?' · 명성 '+x.invited+'점 제의':''} · ${x===j?'재임 중':esc(x.reason)}</b>
      <span>${dstr(x.day)} ~ ${x===j?'현재':dstr(x.until)} · 받은 급여 ${money(x.earn)}</span>
      ${r?`<span>${r.seasons}시즌 · ${ovgmRecord(r)} · 포스트시즌 ${r.po}회 · 우승 ${r.titles}회 · 목표 달성 ${r.met}회</span>`:''}</div>`;
  };
  return ovgmPanel('해외 구단 경력',(j?stint(j):'')+list.map(stint).join(''),
    j?ovgmLink('tab','home','내 단장실'):ABROAD_START_ON?ovgmLink('ovgmOpen','MLB','해외 단장 취임'):'');
}
function ovgmChange(err,msg,home=false){
  if(err){toast(err,{error:true});return;}
  if(home){
    UI.ovgmTradeDraft=null;UI.ovgmTrading='quick';
    UI.ovgmRole='mgr';UI.ovgmDFilter='all';UI.ovgmDSort='score';UI.ovgmDTab=null;UI.ovgmDRound=null;UI.ovgmDHistory=null;
    UI.ovgmTab='main';UI.ovgmClub=null;UI.ovgmPos='all';UI.ovgmOut=0;UI.ovgmWinterFilter='all';UI.ovgmFortyFilter='on';UI.ovgmUp=0;UI.ovgmSeasonPick=null;UI.ovgmWhen=null;
    UI.game=null;UI.calSel=null;UI.calTgt=null;UI.calYM=null;UI.mail=null;UI.fromMail=null;
  }
  save();
  if(home)A.tab('home');else render();
  toast(msg);
}
function ovgmConfirm(subj,lines,warn,ok,run){
  const game=G,job=ovgmJob(),day=G.day,tid=G.user,who=legMeK(),domestic=!G.unemp;
  saveConfirm({head:'해외 단장실',subj,lines,warn,ok,no:'취소'},()=>{
    if(G!==game||G.day!==day||ovgmJob()!==job||G.user!==tid||legMeK()!==who||!G.unemp!==domestic)
      return toast('날짜나 소속이 달라졌습니다. 조건을 다시 확인해 주세요.',{error:true});
    run();
  });
}
const ovgmParseKey=v=>{
  const [lg,club,...args]=String(v).split(':');
  return [lg,club===''?NaN:Number(club),...args];
};
Object.assign(A,{
  ovgmPickLeague(v){
    if(!ABROAD_START_ON||!UI.title||UI.smode!=='take'||UI.rsStart||UI.patchStart)return;
    UI.ovgmPick=null;UI.ovgmLeague=ovgmLeague(v)?v:'';render();
  },
  ovgmPickClub(v){
    const [lg,c]=ovgmParseKey(v);
    if(!ABROAD_START_ON||!UI.title||UI.smode!=='take'||UI.rsStart||UI.patchStart||!ovgmValid(lg,c))return;
    UI.ovgmPick={lg,c};UI.scn=null;UI.shuffleS=false;UI.weakS=false;UI.shufflePreview=null;
    UI.pickT=0;UI.gp=UI.gp||gpDefault();UI.gpMsg='';UI.sstep='prof';render();window.scrollTo(0,0);
  },
  ovgmOpen(v){
    const [lg,c]=ovgmParseKey(v);
    if(!ovgmLeague(lg))return;
    UI.it=UI.it||{};UI.it.ovls=lg;UI.it.ovlh='gm';UI.ovgmClub=ovgmValid(lg,c)?{lg,c}:null;
    UI.ovgmTab=ovgmOwn(lg,c)&&ovgmDraftDue()?'draft':'main';A.tab('overseas');
  },
  ovgmLeaguePage(v){
    const [lg,tab]=String(v).split(':');
    UI.it=UI.it||{};UI.it.ovls=lg;UI.it.ovlh=tab;
    delete UI.it['ovly'+lg];delete UI.it['ovlbr'+lg];A.tab('overseas');
  },
  ovgmTask(v){if(!ovgmJob())return;A.tab('home');UI.ovgmTab=v;render();},
  ovgmTab(v){UI.ovgmTab=v;render();},
  ovgmPos(v){UI.ovgmPos=v;render();},
  ovgmOut(v){UI.ovgmOut=Number(v);render();},
  ovgmUp(v){UI.ovgmUp=Number(v);render();},
  ovgmSetPolicy(v){
    const [lg,c,policy]=ovgmParseKey(v);
    ovgmChange(ovgmPolicy(lg,c,policy),'운영 방침을 적용했습니다.');
  },
  ovgmUse(v){
    const [lg,c,id,mode]=ovgmParseKey(v);
    ovgmChange(ovgmAssign(lg,c,+id,mode),'기용 방침을 적용했습니다.');
  },
  ovgmJoin(v){
    const [lg,c]=ovgmParseKey(v),why=ovgmOpenWhy()||ovgmReason(lg,c);
    if(why)return toast(why,{error:true});
    const job=ovgmJob(),old=job?ovgmClubTitle(job):!G.unemp?tname(G.user):'';
    const warning=job?'남은 계약 기간의 급여는 지급되지 않습니다.':!G.unemp?'자진 사임으로 남은 연봉을 받지 못하며 계약 기간과 시즌 진행에 따라 명성이 하락할 수 있습니다.':'취임한 날부터 해당 구단의 인사를 결정합니다.';
    ovgmConfirm(ovlNm(lg,c)+' 단장 취임',[ovgmOfferText(lg,c),old?old+' 단장직은 내려놓고 후임 AI 단장이 이어받습니다.':'현재 '+ovgmOffice(lg,c).n+' 단장의 뒤를 잇습니다.'],
      warning,'취임하기',()=>ovgmChange(ovgmTake(lg,c),'해외 구단 단장으로 취임했습니다.',true));
  },
  ovgmQuit(v){
    const [lg,c]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c))return;
    ovgmConfirm(ovlNm(lg,c)+' 단장 사임',['오늘부터 후임 AI 단장이 구단을 운영합니다.','다른 해외 구단에 취임하거나 국내 구단의 제의를 기다릴 수 있습니다.'],
      '남은 계약 기간의 급여는 지급되지 않습니다.','사임하기',()=>ovgmChange(ovgmLeave(),'단장직에서 물러났습니다.',true));
  },
  ovgmMove(v){
    const [lg,c,uid,did]=ovgmParseKey(v);if(!ovgmOwn(lg,c))return;
    const pair=ovgmCallOptions(lg,c).find(x=>x.up.i===+uid&&x.down.i===+did);
    if(!pair)return toast('인사 조건이 바뀌었습니다. 명단을 다시 확인해 주세요.');
    const {up,down,dfa}=pair;
    ovgmConfirm('산하 구단 인사',[
      ovlNm('MLB',c)+' 승격 · '+up.n+(up.ct.mi?' · 연 '+ovgmDollars(Math.max(ovusMin(),up.ct.amt)):''),
      down.n+(dfa?' 양도 지명(DFA)':' 옵션 강등 · '+ovlNm('AAA',c))],
      dfa?'다른 구단이 7일 이내에 영입하거나 선수가 방출될 수 있습니다.':'승격·강등 후 투수는 15일, 야수는 10일 동안 다시 이동할 수 없습니다.',
      '인사 확정',()=>ovgmChange(ovgmCall(lg,c,+uid,+did),'승격·강등을 반영했습니다.'));
  },
  ovgmDeal(v){
    const [lg,c,aid,bid]=ovgmParseKey(v);if(!ovgmOwn(lg,c))return;
    const pair=ovgmTradeOptions(lg,c).find(p=>p.a.i===+aid&&p.b.i===+bid);
    if(!pair)return toast('거래 조건이 바뀌었습니다. 거래 목록을 다시 확인해 주세요.');
    const {a,b,delta}=pair;
    ovgmConfirm(ovlNm(lg,b.c)+' 트레이드',[a.n+' 이적 · 연 '+ovgmDollars(a.ct.amt),b.n+' 영입 · '+b.ct.y+'년 · 연 '+ovgmDollars(b.ct.amt),
      '연봉 총액 변화 '+(delta>0?'+':'')+ovgmDollars(delta)],'지금 계약을 승계합니다. 같은 구단과 다시 거래하려면 28일이 지나야 합니다.',
      '교환 확정',()=>ovgmChange(ovgmTrade(lg,c,+aid,+bid),'트레이드를 마쳤습니다.'));
  },
  ovgmRenew(v){
    const [lg,c,id]=ovgmParseKey(v);if(!ovgmOwn(lg,c))return;
    const e=wpsGet(+id),q=ovgmExtendOffer(lg,c,e);
    if(!q?.ok)return toast('계약 조건이나 예산이 달라졌습니다.');
    ovgmConfirm(e.n+' 계약 연장',['기간 '+e.ct.y+'년 → '+(e.ct.y+q.extra)+'년','연봉 '+ovgmDollars(e.ct.amt)+' → '+ovgmDollars(q.amt)],
      (q.deferred?'다음 시즌부터 새 연봉을 지급합니다.':'새 연봉이 바로 적용됩니다.')+' 올해 트레이드 대상에서 빠집니다.','계약 확정',()=>ovgmChange(ovgmExtend(lg,c,+id),'계약을 연장했습니다.'));
  }
});

function ovgmHalfTables(lg,y,S){
  if(!ovgmSplit(lg))return '';
  const halves=S.gm?.rules===1?ovgmHalves(lg,S.gm):S.halves;
  if(!halves?.length)return '';
  const limit=OVL_G[lg]/2,groups=lg==='AAA'?['IL','PCL']:[''];
  const render=(h,i,g,name)=>{
    const rank=lg==='AAA'?ovgmRegional(lg,g,h.order):h.order;
    const title=`${name} ${i?'후기':'전기'} · ${h.gp}/${limit}경기`;
    const head=h.gp?`${h.gp===limit?'우승':'선두'} ${esc(ovlNm(lg,rank[0]))}`:'개막 전';
    return `<details class="ovgm-rules"><summary>${title} · ${head}</summary>
      <div class="tw"><table class="tbl"><thead><tr><th>순위</th><th>구단</th><th>승</th><th>패</th><th>무</th><th>승률</th></tr></thead><tbody>${rank.map((c,k)=>{
        const t=h.t[c],w=h.w[c],l=h.gp-w-t;
        return `<tr><td>${k+1}</td><td>${ovqTeamBtn(lg,c,ovlNm(lg,c),y)}</td><td>${w}</td><td>${l}</td><td>${t}</td><td>${w+l?fmt3(w/(w+l)):'—'}</td></tr>`;
      }).join('')}</tbody></table></div></details>`;
  };
  return `<div class="ovgm-grid">${groups.map((name,g)=>`<div>${halves.map((h,i)=>render(h,i,g,name)).join('')}</div>`).join('')}</div>`;
}
function ovgmLiveBracket(ps){
  return {y:ps.y,ch:ps.ch,po:ps.po,rules:1,post:ps.series.map(s=>s.games),
    br:ps.series.map(s=>({a:s.a,b:s.b,w:s.winner,x:s.x,z:s.z,adv:s.adv,next:s.winner==null?ovgmPostDate(ps.y,s):null}))};
}
function ovgmPostRows(lg,h){
  if(!h.post)return '';
  const games=h.post.flat().sort((a,b)=>b[0]-a[0]);
  if(!games.length)return '';
  return `<details class="ovgm-rules"><summary>포스트시즌 경기별 결과 · ${games.length}경기</summary>
    <div class="tw"><table class="tbl"><thead><tr><th>날짜</th><th>원정</th><th>점수</th><th>홈</th><th>이닝</th></tr></thead>
    <tbody>${games.map(([d,home,away,rh,ra,sh,sa,inn])=>`<tr><td>${dmd(d)}</td><td>${ovqTeamBtn(lg,away,ovlNm(lg,away),h.y)}</td><td class="num">${ra}–${rh}${rh===ra?' 무':''}</td><td>${ovqTeamBtn(lg,home,ovlNm(lg,home),h.y)}</td><td>${inn}회</td></tr>`).join('')}</tbody></table></div>
    </details>`;
}
function ovgmStarterName(id){
  if(id==null)return '';
  return wpsGet(id)?.n||G.players?.[id]?.name||(G.abroad||[]).find(a=>a.id===id)?.name||G.ovp?.L?.find(e=>e.i===id)?.n||'';
}

/* The same monthly list is used from the club and the GM's schedule tab. */
function ovgmCalendar(lg,c,year,inside=false){
  const L=G.ovl[lg],current=L.cur?.y===G.year?L.cur.gm:null;
  const advance=year===G.year&&!current?.rules&&G.day>ovgmBounds(lg)[1]&&(!inside||!L.h.some(h=>h.y===year&&h.scores));
  const primary=advance?G.year+1:year,homeKey=lg+':'+c+':'+primary;
  const years=[...new Set([primary,...L.h.filter(h=>h.scores).map(h=>h.y)])];
  const choice=!inside&&UI.ovgmSeasonPick?.key===homeKey?UI.ovgmSeasonPick.y:null;
  const y=years.includes(choice)?choice:primary;
  const data=y===G.year&&current?current:L.h.find(h=>h.y===y);
  if(y<G.year&&data?.rules&&!data.scores)return ovgmPanel('일정·결과','<p>경기별 결과는 최근 세 시즌까지 보관합니다.</p>');
  if(y<=G.year&&!data?.rules&&(y<G.year||G.day>ovgWin()[0])){
    if(inside)return '';
    return ovgmPanel('일정·결과',emptyState('기존 시즌의 최근 경기는 구단 정보의 일정·결과에서 볼 수 있습니다. 전체 일정은 다음 시즌부터 제공됩니다.'),ovgmLink('ovlClub',lg+':'+c,'구단 정보'));
  }
  const rows=ovgmCalendarRows(lg,c,y,data),months=[...new Set(rows.map(r=>dobj(r.d).m))];
  const key=lg+':'+c+':'+y,chosen=UI.ovgmWhen?.key===key?UI.ovgmWhen.month:null;
  const next=rows.find(x=>x.d>=G.day)||rows.at(-1);
  const month=months.includes(chosen)?chosen:dobj(next.d).m;
  const pick=`<label>월 선택 <select data-list-action="ovgmMonth" aria-label="경기 월">${months.map(m=>
    `<option value="${key}:${m}"${m===month?' selected':''}>${m}월</option>`).join('')}</select></label>`;
  const games=rows.filter(x=>dobj(x.d).m===month);
  const list=games.map(x=>{
    const scored=x.for!=null,res=scored?(x.for>x.against?'승':x.for<x.against?'패':'무'):'';
    const season=x.post?'PS':x.half===1?'전기':x.half===2?'후기':'';
    return `<div class="ovgm-fixture${x.d===G.day?' me':''}"><time>${dsh(x.d)}</time><span class="muted">${season} ${x.home?'홈':'원정'}</span>
      <div>${ovBadge(lg,x.op,18)} ${ovgmLink('ovlClub',lg+':'+x.op,ovlNm(lg,x.op),'lnk')}${x.site?'<small> · '+x.site+'</small>':''}</div>
      ${scored?`<b class="num ${res==='승'?'good':res==='패'?'bad':'muted'}">${res} ${x.for}–${x.against}${x.inn>9?' · '+x.inn+'회':''}</b>`:
        `<span class="muted">${x.d<G.day?'기록 없음':'예정'}</span>`}
    </div>`;
  }).join('');
  const menu=years.length>1?'<label>시즌 <select data-list-action="ovgmCalendarYear" aria-label="경기 시즌">'+years.map(v=>
    '<option value="'+homeKey+':'+v+'"'+(v===y?' selected':'')+'>'+v+'년</option>').join('')+'</select></label>':'';
  const bar=inside?pick:menu+pick+ovgmLink('tab','home','내 단장실');
  const title=esc(ovlNm(lg,c))+' · '+y+'년 '+month+'월 일정';
  const summary=games.filter(g=>g.for!=null);
  const total=summary.length?ovgmRecord({w:summary.filter(g=>g.for>g.against).length,l:summary.filter(g=>g.for<g.against).length,t:summary.filter(g=>g.for===g.against).length}):'';
  return `<div class="ovgm${inside?'':' ws-own'}" data-ovgm-calendar="${key}">${ovgmPanel(title,`${lg==='MLB'&&ovusDates(y,data)?ovusDateNote(y):lg==='NPB'&&ovjpDates(y,data)?ovjpDateNote(y):''}<p class="muted">${games.length}경기 · ${total?total+' · ':''}${y>G.year?'다음 시즌 예정 경기':'점수는 이 구단 기준입니다.'}</p>${list}`,bar)}</div>`;
}
A.ovgmCalendarYear=function(v){
  const [lg,c,primary,y]=String(v).split(':');
  UI.ovgmSeasonPick={key:lg+':'+c+':'+primary,y:+y};UI.ovgmWhen=null;render();
};
A.ovgmMonth=function(v){
  const [lg,c,y,m]=String(v).split(':');
  UI.ovgmWhen={key:lg+':'+c+':'+y,month:+m};render();
};

/* desk menu merge (12-19, league parity): the overseas GM's menu uses the domestic entries and groups; each desk tab
   belongs to one entry, and the desk shows the tabs of the current entry as its sub-tabs (domestic section pages). */
const OVGM_SECTION={players:'roster',call:'roster',forty:'roster',lineup:'lineup',tactics:'lineup',trade:'trade',extend:'transfer',winter:'transfer',draft:'draft',staff:'staff',money:'money',main:'home'};
const ovgmSectionOf=tab=>OVGM_SECTION[tab]||'home';
function ovgmNavTab(){
  return UI.tab==='home'?({roster:'roster',trade:'trade',transfer:'transfer'})[ovgmSectionOf(UI.ovgmTab)]||'home':UI.tab;
}
/* the side menu adds these to the domestic groups (FM_SIDE index); 선수단 · 트레이드 · 영입·계약 are the domestic items */
function ovgmSideTasks(j){
  return [
    [['ovgmTask:lineup','경기 운영','f_board']],
    [['ovgmTask:draft','스카우트','f_radar']],
    [['ovgmTask:staff','스태프','f_cap']],
    [],
    [['ovgmTask:money','재정','f_coins']] /* stage 5 (12-19): 16n */
  ];
}
function ovgmMenu(){
  const j=ovgmJob();
  return `<div class="menu-sec"><button class="menu-h" data-a="tab" data-v="home">${ovBadge(j.lg,j.c,24)}<b>${esc(ovgmClubTitle(j))}</b></button>
    <div class="menu-subs">
      ${ovgmLink('ovgmTask','players','선수단')}
      ${ovgmLink('ovgmTask','lineup','경기 운영')}
      ${ovgmLink('ovgmTask','trade','트레이드')}
      ${ovgmLink('ovgmTask','extend','영입·계약')}
      ${ovgmLink('ovgmTask','draft','스카우트')}
      ${ovgmLink('ovgmTask','staff','스태프')}
      ${ovgmLink('ovgmTask','money','재정')}
      ${ovgmLink('tab','cal','일정·결과')}
      ${ovgmLink('ovgmOpen',j.lg,'단장 명단')}
    </div></div>`;
}

function ovgmWinterPanel(lg,c){
  const m=G.ovgm.market,space=ovgmWinterRoom(lg,c),{fin}=space;
  const filter=UI.ovgmWinterFilter||'all',key=ovgmClubKey(lg,c);
  const list=[];
  for(const [i,p] of Object.entries(m.pool)){
    if(p.lg!==lg)continue;
    const id=+i,e=wpsGet(id),mine=m.bids[id]?.[c],home=p.c===c;
    if(!mine&&!ovgmInMarket(e,p))continue;
    if(filter==='home'&&!home||filter==='away'&&home||filter==='mine'&&!mine)continue;
    const bids=Object.values(m.bids[id]||{}),quotes=OVGM_BID_RATES.map(rate=>ovgmWinterQuote(lg,c,id,rate,space));
    list.push({id,p,e,mine,home,quotes,n:bids.length,top:Math.max(p.amt,...bids.map(b=>b.amt))});
  }
  list.sort((a,b)=>Number(!!b.mine)-Number(!!a.mine)||b.home-a.home||b.p.amt-a.p.amt||a.id-b.id);
  const page=pager('ovgmW'+lg+c+filter,list,8);
  const bar=`<div class="seg" role="group" aria-label="협상 대상">${[['all','전체'],['home','우리 선수'],['away','영입 후보'],['mine','제안 중']].map(([k,l])=>
    `<button type="button" data-a="ovgmWinterFilter" data-v="${k}" class="${filter===k?'on':''}" aria-pressed="${filter===k}">${l}</button>`).join('')}</div>`;
  const rows=page.items.map(({id,p,e,mine,home,quotes,n,top})=>{
    const actions=quotes.filter(q=>q&&!q.why).map(q=>mine?.amt===q.amt?`<button type="button" class="on" disabled>${q.rate}%</button>`:
      ovgmLink('ovgmBid',key+':'+id+':'+q.rate,q.rate+'%','')).join('');
    return `<div class="ovgm-person">
      <div>${e?ovgmPerson(e):'협상 종료'}<small>${home?'우리 선수':esc(ovlNm(lg,p.c))} · ${p.y}년${p.cut?' · 논텐더':p.jp?' · '+p.jp:''}</small></div>
      <span>${n?n+'개 구단 · 최고':'잔류 조건'}<small>${ovgmDollars(top)}</small>
        ${mine?`<b>내 제안</b><small>${ovgmDollars(mine.amt)}</small>`:''}</span>
      <div class="seg" role="group" aria-label="${esc(e?.n||'선수')} 연봉 제안">
        ${actions||`<span class="muted">${quotes[0]?.why||'협상 종료'}</span>`}
        ${mine?ovgmLink('ovgmBid',key+':'+id+':0','철회',''):''}
      </div></div>`;
  }).join('');
  return ovgmPanel('겨울 협상 · '+dmd(m.deadline-1)+' 마감',`
    <div class="ovgm-detail"><b>남은 예산 ${ovgmDollars(fin.left)}</b><span>제안 중 ${ovgmDollars(fin.reserved)}</span><span>영입 가능한 자리 ${Math.max(0,space.room)}명</span></div>
    ${lg==='NPB'&&m.jpOpen?`<p>일본시리즈 종료 뒤 7영업일 동안 자격을 얻은 선수가 자동으로 FA를 신청합니다. 공시를 거쳐 ${dmd(m.jpOpen)}부터 다른 구단이 제안할 수 있습니다. 외국인 계약 만료 선수는 별도입니다.</p>`:''}
    ${lg==='MLB'&&m.open?`<p>우승팀 확정 뒤 5일간 원소속 구단이 우선 협상합니다. 타 구단은 ${dmd(m.open)}부터 제안합니다. 논텐더 선수는 즉시 협상할 수 있고 제안이 없으면 자유계약 선수가 됩니다.</p>`:''}
    <p>계약이 끝난 선수의 기본 잔류 연봉을 기준으로 제안합니다. 마감일 다음 날 예산과 명단을 다시 확인한 뒤 가장 높은 연봉을 제시한 구단과 계약합니다. 같은 금액이면 원소속 구단이 우선입니다.</p>
    <p class="muted">제안은 마감 전까지 변경하거나 철회할 수 있습니다. 기존 잔류 조건은 예산에 포함됩니다. 별도 제안이 없으면${lg==='MLB'&&m.open?' 논텐더 선수를 제외하고':''} 기본 조건으로 잔류합니다.</p>
    <div class="ovgm-detail">${bar}${page.bar}</div>
    ${rows||emptyState('해당 조건의 협상 대상이 없습니다.')}`);
}
A.ovgmWinterFilter=function(v){UI.ovgmWinterFilter=v;render();};
A.ovgmBid=function(v){
  const [lg,c,i,r]=ovgmParseKey(v),id=+i,rate=+r,m=G.ovgm?.market;
  if(!ovgmOwn(lg,c)||!m)return;
  if(!rate&&m.bids[id]?.[c]){
    ovgmChange(ovgmWinterBid(lg,c,id,0),'제안을 철회했습니다.');
    return;
  }
  const q=ovgmWinterQuote(lg,c,id,rate);
  if(!q||q.why)return toast(q?.why||'협상 조건이 달라졌습니다.');
  ovgmConfirm(q.e.n+(q.home?' 잔류 제안':' 영입 제안'),[
    '계약 '+q.p.y+'년 · 연봉 '+ovgmDollars(q.amt),
    '보장 총액 '+ovgmDollars(q.amt*q.p.y)+' · '+dmd(m.deadline-1)+'까지 변경 가능'],
    '마감 후 계약이 결정될 때까지 제안 금액을 예산에서 확보합니다.', '제안하기',
    ()=>ovgmChange(ovgmWinterBid(lg,c,id,rate),'겨울 협상 조건을 제시했습니다.'));
};

function ovgmFortyPanel(c){
  const P=r40People(),n=r40Count(c,P),open=R40.max-n-ovgmHeld('MLB',c).spots;
  const claims=P.filter(e=>e.dfa&&G.day<e.dfa.d+R40.dfaD).sort((a,b)=>a.dfa.d-b.dfa.d||a.i-b.i);
  const org=P.filter(e=>e.c===c&&!e.dfa&&!r40Free(e));
  const groups={on:org.filter(r40On40),add:org.filter(e=>!r40On40(e)),claim:claims};
  const filter=UI.ovgmFortyFilter||'on',entries=groups[filter]||groups.on;
  const active=r40Active(c);
  const bar=`<div class="seg" role="group" aria-label="40인 명단 관리">${[['on','등록 선수'],['add','추가 후보'],['claim','웨이버 '+claims.length]].map(([k,l])=>
    `<button type="button" data-a="ovgmFortyFilter" data-v="${k}" class="${filter===k?'on':''}" aria-pressed="${filter===k}">${l}</button>`).join('')}</div>`;
  const page=pager('ovgm40'+c+filter,entries,9);
  const rows=page.items.map(e=>{
    let mark,action;
    const key=ovgmClubKey('MLB',c)+':'+e.i+':';
    if(e.dfa){
      const mine=e.dfa.c===c,sent=e.dfa.claims?.includes(c),why=ovgmClaimWhy(c,e,P);
      mark=esc(ovlNm('MLB',e.dfa.c))+'<small>'+dmd(e.dfa.d+R40.dfaD)+' 결정</small>';
      action=mine?'소속 구단':sent?ovgmLink('ovgmFortyDo',key+'cancel','신청 철회'):why?'신청 불가':
        ovgmLink('ovgmFortyDo',key+'claim','영입 신청');
    }else{
      const on=r40On40(e),playing=e.lg==='MLB'&&active.has(String(e.i));
      const option=(e.opy||[]).length,used=e.ogOptions?.y===G.year?e.ogOptions.n:0;
      mark=(playing?'현역':e.lg==='MLB'?'대기':'트리플A')+'<small>옵션 '+option+'/3년 · 올해 '+used+'/5회</small>';
      action=playing?ovgmLink('ovgmTab','players','기용 명단'):!ovgmFortyReady(e,c)||!G.ovr?.fm?'변경 불가':
        on?ovgmLink('ovgmFortyDo',key+'dfa','양도 지명'):open<1?'정원 마감':
        option>=R40.opt&&!e.opy.includes(r40OptY())?'옵션 소진':ovgmLink('ovgmFortyDo',key+'protect','40인 등록');
    }
    return `<div class="ovgm-person ovgm-forty">${ovgmPerson(e)}<span>${mark}</span><div>${action}</div></div>`;
  }).join('');
  const note=filter==='claim'?'7일 동안 영입을 신청합니다. 처리일에 예산과 40인 명단을 확인하고 성적이 낮은 구단부터 기존 계약을 승계합니다.':
    filter==='add'?'산하 구단에서 40인 명단에 넣을 선수를 선택합니다. 시즌이 끝날 때 산하 구단에서 뛴 선수는 옵션 1년을 사용합니다.':
    '현역 선수는 기용 명단에서 먼저 제외해 주세요. 양도 지명하면 즉시 40인 명단에서 빠지고 다른 구단이 영입할 수 있습니다.';
  const extra=n-groups.on.length;
  return ovgmPanel('40인 명단 · '+n+'/40',`
    <p>남은 자리 ${Math.max(0,open)}명${extra?' · 별도 계약 선수 '+extra+'명 포함':''} · 남은 예산 ${ovgmDollars(ovgmFinance('MLB',c).left)}</p>
    <p class="muted">${note}</p>
    ${!G.ovr?.fm?'<p>첫 주의 명단이 확정된 뒤 변경할 수 있습니다.</p>':''}
    <div class="ovgm-detail">${bar}${page.bar}</div>${rows||emptyState('해당하는 선수가 없습니다.')}`);
}
A.ovgmFortyFilter=function(v){UI.ovgmFortyFilter=v;render();};
A.ovgmFortyDo=function(v){
  const [lg,c,i,kind]=ovgmParseKey(v),id=+i,e=wpsGet(id);
  if(lg!=='MLB'||!ovgmOwn(lg,c)||!e)return;
  if(kind==='cancel')return ovgmChange(ovgmClaim(c,id,false),'신청을 철회했습니다.');
  const offer=kind==='claim',add=kind==='protect';
  if(!offer&&!add&&kind!=='dfa')return;
  const label=offer?'웨이버 영입 신청':add?'40인 명단 등록':'양도 지명';
  const note=offer?'결정일에 자리가 남아 있고 예산과 웨이버 순위 조건을 충족하면 계약을 승계합니다.':
    add?'이후 40인 명단에서 제외하려면 웨이버 절차를 거칩니다.':'선수가 즉시 명단에서 빠집니다. 다른 구단이 영입하거나 선수가 방출될 수 있습니다.';
  ovgmConfirm(e.n+' · '+label,[ovlNm(e.lg,e.c)+' · '+wpsPos(e),e.ct.y+'년 · 연 '+ovgmDollars(e.ct.amt)],
    note,label,()=>ovgmChange(offer?ovgmClaim(c,id,true):ovgmFortyAction(c,id,add),label+' 처리 완료'));
};

function ovusDateNote(y){
  const a=ovusStart(y),b=a+OVUS_DAYS.length-1;
  return `<details class="ovgm-rules"><summary>${y===2026?'2026년 정규시즌 편성표':'2026년 기반 생성 일정'} · ${dmd(a)}~${dmd(b)}</summary>
    <p>홈 81경기 · 원정 81경기 · 올스타전 ${dmd(a+111)} · 트레이드 마감 ${dmd(ovgmDeadline('MLB',y))}</p>
    <p>2026년은 개막 전 발표된 대진과 휴식일을 따릅니다. 이후 시즌은 요일과 개최지를 조정합니다.</p>
    <small>The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at www.retrosheet.org.</small></details>`;
}

function ovjpDateNote(y){
  const start=ovjpStart(y),end=start+OVJP_DAYS.length-1;
  return `<details class="ovgm-rules"><summary>${y===2026?'2026년 정규시즌 일정':'2026년 기반 생성 일정'} · ${dmd(start)}~${dmd(end)}</summary>
    <p>리그 내 125경기 · 교류전 18경기 · 올스타전 ${dmd(start+123)}~${dmd(start+124)} · 트레이드 마감 ${dmd(ovgmDeadline('NPB',y))}</p>
    <p>${y===2026?'순연된 경기는 실제 개최일로 편성했습니다. 시간은 일본 현지 기준입니다.':'2026년 대진의 요일을 유지하고 홈과 원정 구단을 바꿉니다.'}</p>
    <p>퍼스트 스테이지 ${dmd(end+2)} · 파이널 ${dmd(end+6)} · 일본 챔피언십 ${dmd(end+16)} 개막</p></details>`;
}
function ovjpRosterNote(c,registered,active,limit){
  const bySide=rows=>{
    const list=rows.filter(p=>ovgmImport(p,limit)),arms=list.filter(p=>p.p).length;
    return '투수 '+arms+'명 · 야수 '+(list.length-arms)+'명';
  };
  const signed=ovgmCompact().filter(p=>p.lg==='NPB'&&p.c===c&&!p.dfa&&!p.fa);
  const total=signed.length+ovjpAbroad(c);
  return `<p>지배하 선수 ${total}/${OVJP_ORG}명 · 외국인 보유 인원에는 별도 제한이 없습니다.</p>
    <p>외국인 1군 등록 ${registered.filter(p=>ovgmImport(p,limit)).length}/5명 (${bySide(registered)})<br>
    경기 명단 ${active.filter(p=>ovgmImport(p,limit)).length}/4명 (${bySide(active)})</p>
    <p class="muted">1군 등록을 말소하면 10일 뒤 재등록합니다. 일본 신인 지명 선수와 등록 8년을 채운 선수는 국내 선수로 봅니다. 1년은 145일이며 이전 경력은 추정치입니다.</p>`;
}

function ovjpRecruitPanel(c){
  const open=ovgmWindow('NPB');
  if(!open)return ovgmPanel('외국인 영입','<p>7월 31일 등록을 마감했습니다. 시즌이 끝나면 다시 계약할 수 있습니다.</p>');
  const room=ovgmWinterRoom('NPB',c),available=ovjpCandidates();
  const list=available.map(e=>ovjpQuote(c,e,room)).filter(Boolean).sort((a,b)=>b.amt-a.amt||a.e.i-b.e.i);
  const page=pager('ovjpFree'+c,list,6);
  const rows=page.items.map(q=>`<div class="ovgm-person">
    ${ovgmPerson(q.e,false)}
    <span>${q.years}년 계약<small>연 ${ovgmDollars(q.amt)}</small></span>
    ${q.why?`<span class="warn">${q.why}</span>`:ovgmLink('ovjpContract',c+':'+q.token,'영입')}
  </div>`).join('');
  return ovgmPanel('외국인 영입 · '+list.length+'명',`<p>미국 구단에서 방출된 자유계약 선수를 영입합니다. 7월 31일까지 등록할 수 있습니다. 지배하 선수 명단에 ${Math.max(0,room.room)}자리 남았습니다.</p>
    ${rows||'<p class="muted">지금은 계약 가능한 선수가 없습니다.</p>'}`,page.bar);
}
A.ovjpContract=function(v){
  const [key,token]=String(v).split(':'),c=+key;
  if(!ovgmOwn('NPB',c))return;
  const q=ovjpQuote(c,wpsGet(+String(token).split('.')[0]));
  if(!q||q.token!==token||q.why)return toast(q?.why||'선수의 소속이나 계약 조건이 달라졌습니다.',{error:true});
  ovgmConfirm(q.e.n+' 외국인 영입',[q.years+'년 계약 · 연봉 '+ovgmDollars(q.amt),'보장 총액 '+ovgmDollars(q.amt*q.years)],
    '지배하 선수 명단에 등록합니다. 1군 등록과 경기 명단에는 외국인 한도가 적용됩니다.','계약 확정',()=>ovgmChange(ovjpSign(c,token),'외국인 선수와 계약했습니다.'));
};
