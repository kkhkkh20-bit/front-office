/* ---------- FM식 메뉴: 섹션과 하위 탭 ---------- */
const ICO2={dumbbell:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',home:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',swap:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>',
 search:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
 clip:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>',
 club:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/></svg>',
 cog:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>', /* 톱니바퀴(Lucide settings, ISC). 예전 해 모양은 화면 밝기로 읽혔다(사용자 11-06) */
 menu:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>',
 ladder:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3 6 21M16 3l2 18M7.6 7h8.8M7.1 12h9.8M6.6 17h10.8"/></svg>'}; /* 래더: 사다리 모양(카페 11-17, 위 오른쪽 아이콘 줄) */
const NAV=[['inbox','소식함','mail'],['home','홈','home'],['roster','선수단','users'],['trade','트레이드','swap'],['transfer','영입·계약','brief'],['staff','스태프·육성','clip'],['league','리그','trophy'],['overseas','해외 리그','globe'],['uld','래더','ladder'],['club','구단·재정','club']]; /* 래더를 주 메뉴로(사용자 11-17 "하나의 메인화면 탭으로 뺄수도 있으니까") */
/* owner 12-03: phone menus use the same filled icons as the PC side menu (FM_SIDE), not the old line icons */
const NAV_F={mail:'f_mail',home:'f_home',users:'f_jersey',swap:'f_swap',brief:'f_pen',clip:'f_cap',trophy:'f_trophy',globe:'f_globe',club:'f_shield',search:'f_radar'};
function navIco(i){ return (typeof ICO4!=='undefined'&&ICO4[NAV_F[i]])||ICO[i]||ICO2[i]||ICO3[i]||''; }
const BNAV=['inbox','home','roster','trade','transfer','league']; /* 하단 탭에 리그(순위·기록·통계) 추가(사용자 2026-11-01 20:48) */
const SUBS={
  trade:[['market','데려올 선수 찾기'],['sell','내 선수를 제안하기'],['block','받은 제안 확인'],['hist','거래 기록']], /* cafe 12-10: trade history was hidden under 받은 제안 확인 */
  transfer:[['fa','FA 시장'],['free','무적 선수'],['tryout','트라이아웃'],['foreign','외국인'],['draft','신인 드래프트'],['contract','계약'],['agents','에이전트'],['kbo','웨이버·2차'],['moves','이적 현황']],
  train:[['camp','훈련장'],['dev','육성'],['lead','리더십']],
  staff:[['mgr','감독'],['coach','코치진'],['train','훈련·육성'],['scouts','스카우트'],['data','전력분석'],['anl','분석원 관리'],['front','프런트'],['smkt','스태프 시장'],['med','부상 관리']],
  cfg:[['set','게임 설정'],['auth','업무 권한'],['save','저장·기기'],['uld','래더'],['traits','특성 도감'],['info','정보']], /* 래더(구단주 11-18 래더 v4): 자동 참가 끄기·닉네임·다시 등록 */ /* 설정 정리(사용자 11-17): 저장·기기와 정보(카페·패치 노트·관리자)를 따로 */
  league:[['stand','순위'],['score','일정·결과'],['rec','기록'],['stat','통계'],['fut','퓨처스리그'],['wire','리그 뉴스'],['world','해외 뉴스'],['assoc','협회'],['nt','국가대표'],['am','고교·대학'],['asg','올스타'],['hist','역사']], /* 올스타(cafe 12-02, 77b_all_star_hub) */
  club:[['info','구단 정보'],['charts','기록·차트'],['owner','구단주·목표'],['fans','팬·언론'],['fin','재정'],['spon','스폰서'],['inv','시설 투자'],['chron','연대기'],['share','팀 카드'],['cup','프런트컵']],
  uld:[['mine','내 덱'],['squad','선수단'],['plan','작전'],['ch','대전'],['rank','주간 순위'],['hist','우승 기록']]}; /* ladder v6 (owner 12-19): 08_lad5_ui.js + 09_lad6_ui.js; old keys map through L5_OLD */ /* 래더 v2 하위 탭(src/ui/uladder/02_uladder_pages.js), 기록실(사용자 11-18) */
/* 탭 정리: 보이는 탭 하나가 예전 화면 여러 개를 이어서 보여 준다 */
const MERGE={trade:{block:['block']},staff:{train:['tc','camp','sc','dev','lead']}, /* 예전 '훈련' 메뉴는 스태프·육성 > 훈련·육성 안쪽 탭 */
  league:{hist:['hist','feat','retp'],stat:['lrep','players','gg','tdata','dist','park','fanrank'],assoc:['assoc','kpa','ovb','hsb','city']},club:{owner:['owner','rel'],fans:['hub','fans','ops','crew','news','media'],chron:['build','chron','result','ob','log']}};
const ALIAS={}; for(const t in MERGE){ ALIAS[t]={}; for(const v in MERGE[t])for(const k of MERGE[t][v])ALIAS[t][k]=v; } ALIAS.trade.offers='block';
/* 합친 탭에서 부가 화면은 접어 둔다(제목만 보이고 누르면 펼침) */
const MFOLD={'league:fanrank':'관중·팬 현황','league:players':'전체 선수','league:gg':'골든글러브 후보','trade:find':'선수 찾기','trade:report':'트레이드 성적표','trade:hist':'역대 트레이드','league:teams':'구단 둘러보기','league:feat':'대기록 연표','league:dist':'리그 분포','league:tdata':'구단 지표','league:lrep':'리그 리포트','league:park':'구장 효과','league:abroad':'해외파','club:rel':'관계도','club:ob':'OB·레전드','club:log':'구단 일지','club:result':'지난 시즌 결산','staff:mil':'병역','staff:coach':'코치진'};
/* 합쳐진 메뉴는 세로로 쌓지 않고 안쪽 탭으로 나눈다: 한 화면에 한 주제 */
const MLBL={'staff:tc':'코치 배정','staff:camp':'훈련장','staff:sc':'스프링캠프','staff:lead':'리더십','club:media':'여론·기자','club:hub':'뉴스 허브','club:fans':'야구 갤러리','club:ops':'마케팅·이벤트','club:crew':'응원단장·치어리더','club:build':'내가 꾸린 팀','club:news':'우리 구단 기사','club:mkt':'마케팅','trade:market':'데려올 선수 찾기','trade:gms':'단장들','staff:mgr':'감독','staff:dev':'육성','staff:med':'부상 관리','league:stand':'순위','league:rec':'기록','league:hist':'역대 시즌','league:retp':'은퇴 선수','league:assoc':'리그 협회','league:city':'도시·시장','league:kpa':'선수협회','league:ovb':'해외 기구','league:hsb':'고교 기구','club:owner':'목표·요청','club:fin':'재정','club:chron':'구단 연혁'};
function mergedBody(tab,s,H){ const ks=((MERGE[tab]&&MERGE[tab][s])||[s]).filter(k=>H[k]); if(!ks.length)return H[SUBS[tab][0][0]]?H[SUBS[tab][0][0]]():'';
  const why=ks.map(k=>{ try{ return alertWhy(tab,k); }catch(e){ return ''; } }).join('');
  if(ks.length===1)return why+H[ks[0]]();
  if(tab==='club'&&s==='owner'&&fmOn()&&H.owner&&H.rel){ /* owner 12-04 (관계도를 누르면 다른 탭 줄로 바뀜): 목표·요청 · 평가 기록·재정 · 관계도를 한 줄 세 칸으로. 어느 칸에서도 줄이 그대로 */
    const cur=UI.it&&UI.it.mg_club_owner==='rel'?'rel':UI.ownView==='rec'?'rec':'main'; UI._ownMerged=true;
    const bar=`<div class="seg itabs own-g" role="tablist">${[['main','목표·요청'],['rec','평가 기록·재정'],['rel','관계도']].map(([k,l])=>`<button type="button" role="tab" data-a="ownGo" data-v="${k}" class="${k===cur?'on':''}" aria-selected="${k===cur}">${l}</button>`).join('')}</div>`;
    let body; try{ body=cur==='rel'?H.rel():H.owner(); } finally{ UI._ownMerged=false; } return why+bar+body; }
  const lab=k=>MLBL[tab+':'+k]||MFOLD[tab+':'+k]||((SUBS[tab].find(x=>x[0]===k)||[])[1])||k;
  const it=inTabs(`mg_${tab}_${s}`,ks.map(k=>[k,lab(k)]),tab==='club'&&s==='fans'?(UI.fbo?'fans':'hub'):s); /* owner 12-08: 팬·언론 opens on 뉴스 허브 */ return why+it.bar+H[it.cur](); }
const GW={구장:['club','stad'],감독:['staff','mgr'],코치진:['staff','coach'],외국인선수:['transfer','foreign'],'부상방지·병원':['staff','med'],'2군연수':['staff','dev'],트레이드:['trade','block'],병역:['staff','mil'],비FA다년계약:['transfer','contract'],드래프트후보:['transfer','draft'],스카우트팀:['staff','scouts'],해외스카우트망:['scout','intl'],전력분석:['staff','data'],마케팅:['club','mkt'],일지:['club','log'],연봉협상:['transfer','contract'],신인드래프트:['transfer','draft'],FA시장:['transfer','fa'],시즌결산:['club','result'],스프링캠프:['staff','sc'],순위:['league','stand']};
function curSub(tab){ if(tab==='league')return (ALIAS.league[UI.lseg]||UI.lseg); UI.sub=UI.sub||{}; const raw=UI.sub[tab]||(SUBS[tab]?SUBS[tab][0][0]:''); return (ALIAS[tab]&&ALIAS[tab][raw])||raw; } /* GA4 12-19: the 12-09/12-10 builds threw SUBS[tab][0] here for the roster tab (137 players, fixed in fmSecTitle on 12-10). A tab without sub-tabs (roster, home, inbox...) now simply has no current sub */
function faLive(){ return !!(G.fa&&!G.fa.closed&&(G.fa.open||G.day>=dnum(G.fa.y0??G.year,11,1))); } /* 해가 바뀐 1월에도 열린 시장(검수 11-08 카페 제보: 1월에 FA 예정자 화면이 떠서 미계약 FA와 협상할 수 없던 원인) */
/* 하위 탭 알림 점: 묻는 항목 하나만 계산한다(성능: 한 화면에 80~100번 불린다). 후원 초기화(sponInit)는 예전처럼 매번 먼저 해 둔다(처음 부를 때 난수를 쓴다) */
const SUB_ALERT={
  'trade:block':()=>!!(G.offers&&G.offers.length),
  'transfer:foreign':()=>foreignOpen()&&foreignOf(G.user).length<4&&period()!=='season',
  'transfer:fa':()=>faLive(),
  'transfer:contract':()=>!!(G.contract&&!G.contract.done),
  'transfer:draft':()=>!!(G.draft&&!G.draft.done),
  'transfer:kbo':()=>!!(G.sd2&&G.sd2.y===G.year&&G.sd2.stage!=='done'&&!G.unemp),
  'staff:scouts':()=>scoutWorkStatus().needs,
  'staff:mgr':()=>!G.mgr[G.user]&&!staffOff(),
  'staff:coach':()=>!!G.coach&&!staffOff()&&CKEYS.some(k=>!coachesOf(G.user)[k]),
  'train:dev':()=>!!(G.camp&&!G.camp.done&&!G.camp.seen),
  'staff:dev':()=>!!(G.camp&&!G.camp.done&&!G.camp.seen),
  'staff:med':()=>!G.medSet,
  'club:spon':()=>sponKeys().some(k=>!sponDef(k).indie&&sponOpen(k)&&(!sponV2On()||(G.spon&&G.spon.off||[]).some(o=>o.slot===k&&o.exp>=G.day))), /* v2 (33 slots): only an empty slot with an offer waiting */
  'staff:mil':()=>!!sangmuWave()&&domestic(G.user).some(p=>milFree(p)&&p.age>=27&&!(p.mil&&p.mil.app))};
function subAlert(tab,k){
  let sp=true; try{ sponInit(); }catch(e){ sp=false; }
  const j=ovgmJob();
  if(j){
    const p=ovgmSlot(j.lg,j.c)?.incoming;
    return tab==='trade'&&k==='block'&&!!p&&p.end>=G.day;
  }
  const key=tab+':'+k, f=SUB_ALERT[key]; if(!f)return false;
  if(key==='club:spon'){ if(!sp)return false; try{ return !!f(); }catch(e){ return false; } }
  return !!f();
}
function tabAlert(tab){ return (SUBS[tab]||[]).some(([k])=>((MERGE[tab]&&MERGE[tab][k])||[k]).some(x=>subAlert(tab,x))); }
function subTabs(tab){ return fmOn()?'':subTabsRaw(tab); } /* PC(FM식)에서는 위 두 번째 줄이 하위 탭이다 */
function subTabsRaw(tab){
  const s=curSub(tab),cur=tab==='trade'?(s==='gms'||s==='table'?'sell':s==='report'||s==='hist'?'hist':s==='offers'?'block':s):s;
  const sec=typeof fmSecSubs==='function'?fmSecSubs(tab,cur):null, L=sec?SUBS[tab].filter(([k])=>sec.includes(k)):SUBS[tab]; if(sec&&L.length<=1)return ''; /* PC section (01b FM_SEC): a one-screen section has no sub row; its in-page tabs take the row */
  return `<nav class="subtabs" aria-label="${TITLE[tab]} 하위 메뉴">${L.map(([k,l])=>`<button data-a="${tab==='league'?'lseg':'sub'}" data-v="${tab==='league'?k:tab+':'+k}" class="${cur===k?'on':''}">${l}${tab==='trade'&&k==='block'?` ${(G.offers||[]).length}`:''}${((MERGE[tab]&&MERGE[tab][k])||[k]).some(x=>subAlert(tab,x))?'<i class="sdot"></i>':''}</button>`).join('')}</nav>`;
}
/* 부가설명은 화면에 펼치지 않고 제목·라벨 옆 i 말풍선으로 */
/* 초보자용 용어 풀이(플레이테스트 4 #14): 점선 밑줄 글자를 누르면(마우스는 올리면) 설명이 뜬다 */
const GLOSS={
  '시장 규모':'연고 지역의 인구·소득으로 본 시장 크기입니다. 100이 리그 평균이고, 클수록 관중·광고·굿즈 수입이 많습니다.',
  'WAR':'대체 선수 대비 승리 기여(Wins Above Replacement). 그 선수 대신 쉽게 구할 수 있는 선수가 뛰었을 때보다 팀이 몇 승을 더 했는지입니다. 한 시즌 2 이상이면 주전급, 5 이상이면 리그 정상급입니다.',
  'OPS':'출루율 + 장타율. 타자의 공격력을 한 숫자로 봅니다. .700 안팎이 리그 평균, .800 이상이면 좋은 타자, .900 이상이면 리그 정상급입니다.',
  '보류권 해제 조항':'재계약하지 않으면 보류권을 풀어 이 선수가 국내 다른 구단과 계약할 수 있게 하는 약속입니다. 선수에게는 매력이지만, 결별하면 경쟁 구단으로 갈 수 있습니다.',
  '흑자 조정':'시즌 흑자가 나면 모기업이 그만큼 광고·후원을 덜 집행합니다. 어려움 난이도에서는 회수되는 몫이 더 크고 쉬움에서는 작습니다.',
  '언론 평점':'언론이 매긴 트레이드 평가입니다. 받은 선수와 내준 선수의 가치를 견줘 A(가장 좋음)부터 F(가장 나쁨)까지 매기고, C는 무난하다는 뜻입니다.',
  '주장':'C는 주장(Captain)입니다. 선수단 분위기와 팀 케미스트리에 영향을 줍니다.'};
function gl(term,txt){ const t=GLOSS[term]; return t?`<span class="gl" tabindex="0" role="button" data-tip="${esc(t)}">${esc(txt??term)}</span>`:esc(txt??term); }
/* 상태 칩(owner 12-01 UI 정리): 문장 대신 짧은 칩, 누르면 설명 말풍선. cls: good|bad|warn|acc */
function tpill(label,tip,cls){ return `<span class="pill${cls?" "+cls:""}"${tip?` data-tip="${esc(tip)}" tabindex="0" role="button"`:""}>${esc(label)}</span>`; }
function hiI(t){ return `<button type="button" class="hi-i" aria-label="설명 보기" data-tip="${esc(t)}">?</button>`; }
/* 긴 설명 줄: 첫 문장만 보이고 나머지는 i로 */
function tipRest(x){ const i=x.length>=45?x.search(/\. (?=\S)/):-1; return i<0?esc(x):esc(x.slice(0,i+1))+' '+hiI(x.slice(i+2)); }
const csec=(title,body,extra)=>`<section class="card"><div class="row between"><h2 class="sec">${title}</h2>${extra||''}</div>${body}</section>`;
/* scouting as its own menu group (owner 12-02: the scout pages were buried under staff) */
const MENU_SC=[['focus','영입 집중'],['watch','관찰 명단'],['board','스카우트 배치'],['team','스카우트 팀'],['center','스카우트 센터'],['map','지역 정보망'],['am','아마추어 야구'],['agc','해외 에이전시'],['ovs','해외 구단 교류']];
function menuScoutSec(){ const on=UI.tab==='staff'&&curSub('staff')==='scouts'; return `<div class="menu-sec"><button class="menu-h ${on?'on':''}" data-a="go" data-v="staff:scouts">${navIco("search")}<b>스카우트</b>${subAlert('staff','scouts')?'<i class="sdot"></i>':''}</button><div class="menu-subs">${MENU_SC.map(([k,l])=>`<button data-a="goSc" data-v="${k}">${l}</button>`).join('')}</div></div>`; }
function menuSheet(){
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut menu-sheet" data-stop="1" role="dialog" aria-label="전체 메뉴"><div class="sheet-head"><h2 class="sec">전체 메뉴</h2><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
  <div class="menu-quick">${NAV.filter(([k])=>!SUBS[k]&&(!ovgmJob()||['home','inbox','overseas'].includes(k))).map(([k,l,i])=>`<button class="menu-q ${UI.tab===k?'on':''}" data-a="tab" data-v="${k}">${navIco(i)}<span>${l}</span>${tabAlert(k)?'<i class="sdot"></i>':''}</button>`+(k==='roster'?`<button class="menu-q ${UI.tab==='roster'&&UI.it&&UI.it.roster==='gplan'?'on':''}" data-a="go" data-v="roster:gplan">${(typeof ICO4!=='undefined'&&ICO4.f_board)||navIco(i)}<span>경기 운영</span></button>`:'')).join('')}${edrSeatOk()?edrLockMenuBtn():''}<button class="menu-q menu-help${helpOn()?' on':''}" data-a="help" aria-label="설명 ${helpOn()?'숨기기':'보기'}"><b class="menu-help-i" aria-hidden="true">?</b><span>설명 ${helpOn()?'숨기기':'보기'}</span></button></div><div class="menu-grid">${ovgmJob()?ovgmMenu():''}${NAV.filter(([k])=>SUBS[k]&&(!ovgmJob()||k==='league')).flatMap(x=>x[0]==='staff'?[x,['scouts','스카우트','search']]:[x]).map(([k,l,i])=>k==='scouts'?menuScoutSec():`<div class="menu-sec"><button class="menu-h ${UI.tab===k?'on':''}" data-a="tab" data-v="${k}">${navIco(i)}<b>${l}</b>${tabAlert(k)?'<i class="sdot"></i>':''}</button>${SUBS[k]?`<div class="menu-subs">${SUBS[k].map(([s,sl])=>`<button data-a="go" data-v="${k}:${s}">${sl}${subAlert(k,s)?'<i class="sdot"></i>':''}</button>`).join('')}</div>`:''}</div>`).join('')}</div><button class="btn block" data-a="tab" data-v="me" style="margin-top:8px">${avImg(meAv())} 내 프로필 · 경력</button>${fullOk()&&!appAlone()?`<button class="btn block menu-full${fullOn()?' on':''}" data-a="fullTg" style="margin-top:8px">${ICO.full} 전체 화면 켜기·끄기 (주소창 숨기기)</button>`:''}<button class="btn block" data-a="go" data-v="cfg:set" style="margin-top:8px">${ICO2.cog} 설정 · 권한 (새 게임·저장·업무 맡기기)</button>${FEEDBACK_URL?`<button class="btn block menu-cafe" data-a="cafeGo" style="margin-top:8px">${(typeof ICO4!=='undefined'&&ICO4.f_cafe)||''} 공식 카페 — 공략·노하우·건의·버그 제보</button>`:''}</div></div>`;
}

