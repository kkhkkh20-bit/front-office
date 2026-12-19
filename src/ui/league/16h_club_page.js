/* ===== One full club page for every club (owner 12-03: "타구단 들어가면 탭 안에 탭이 아니라 풀 정보") =====
 Domestic other club (UI.clubInspect=tid), overseas club (UI.clubExt='ovs:LG:C[:Y]') and high-school/university team
 (UI.clubExt='sch:NAME') all render as the 구단 정보 page: the shell header shows the club (badge, name, league/standing),
 the shell's second row is the club's own top tab bar (PC; phones get the same head + tab bar at the top of the page),
 and the body is the same card grid as our 구단 정보 page. Deep views (roster, history ...) are top tabs, never nested.
 Back (‹ 이전 / Esc) returns to where the club was opened from, including a player card that was open (UI.clubFrom). */
function clubExtParse(){ const x=String(UI.clubExt||'');
  if(x.startsWith('ovs:')){ const [,lg,c,y]=x.split(':'); return {k:'ovs',lg,c:Number(c),y:y?Number(y):null}; }
  if(x.startsWith('sch:'))return {k:'sch',n:x.slice(4)};
  return null; }
const clubExtOn=()=>UI.tab==='club'&&UI.clubInspect==null&&!!clubExtParse();
function clubPageOn(){ return UI.tab==='club'&&(UI.clubInspect!=null||clubExtOn()); }
function ovClubPageKey(){ const p=clubExtOn()?clubExtParse():null; return p&&p.k==='ovs'?p.lg+':'+p.c:null; }
function schPageName(){ const p=clubExtOn()?clubExtParse():null; return p&&p.k==='sch'?p.n:null; }
const CLUB_EXT_TABS={ovs:[['home','구단 정보'],['gm','단장실'],['roster','선수단'],['lineup','라인업'],['staff','운영진·스태프'],['sched','일정·결과'],['rec','역사']],sch:[['home','학교 정보'],['roster','선수단'],['res','경기·대회'],['dev','육성·투수'],['career','진로'],['alumni','졸업생 근황'],['heritage','역사'],['tie','구단과의 관계']]};
function clubPageTabList(){
  if(UI.tab==='club'&&UI.clubInspect!=null)return {list:CLUB_PROFILE_TABS,cur:UI.clubInspectTab||'overview',act:'teamInspectTab'};
  const p=clubExtOn()?clubExtParse():null; if(!p)return null;
  if(p.k==='sch'&&amSleeping(p.n))return {list:[['home','휴부 기록'],['alumni','졸업생 근황']],cur:UI.clubExtTab==='alumni'?'alumni':'home',act:'schTab'};
  const L=CLUB_EXT_TABS[p.k].filter(x=>x[0]==='gm'||x[0]==='staff'?ovgmLeague(p.lg)&&(!p.y||p.y===G.year):!(p.k==='sch'&&(((['tie','career','alumni','heritage'].includes(x[0]))&&!schList()[p.n])||(x[0]==='dev'&&(!schList()[p.n]||!hs3On()))))); /* universities have no club ties */
  return {list:L,cur:L.some(x=>x[0]===UI.clubExtTab)?UI.clubExtTab:'home',act:p.k==='ovs'?'ovClubTab':'schTab'}; }
function clubPageTabsH(){ const T=clubPageTabList(); if(!T)return '';
  return `<nav class="subtabs club-page-tabs" aria-label="구단 화면 메뉴">${T.list.map(([k,l])=>`<button data-a="${T.act}" data-v="${k}" class="${T.cur===k?'on':''}"${T.cur===k?' aria-current="page"':''}>${l}</button>`).join('')}</nav>`; }
/* header facts: name, one line of league/standing, badge */
function clubPageInfo(){ if(UI.tab!=='club')return null;
  if(UI.clubInspect!=null){ const tid=UI.clubInspect; if(!team(tid))return null; const rk=ibdRank(tid), R=G.sea?.rec?.[tid];
    return {name:tname(tid),sub:`${uiRace(tid)?ibdRankT(tid):`국내 리그${rk?` ${rk}위`:''}`}${R?` · ${R.w}승 ${R.l}패${R.t?` ${R.t}무`:''}`:''} · 공개 구단 자료`,badge:badge(tid,40)}; }
  const p=clubExtOn()?clubExtParse():null; if(!p)return null;
  if(p.k==='ovs'){ if(!OVL_C[p.lg]||!OVL_C[p.lg][p.c])return null; const ys=G.ovl&&G.ovl[p.lg]?ovlYears(p.lg):[], y=Number.isInteger(p.y)&&p.y>0&&p.y<=G.year?p.y:(ys[0]??G.year), r=ovlTeamRec(p.lg,p.c,y);
    return {name:ovlNm(p.lg,p.c),sub:`${OVL_LBL[p.lg]||p.lg}${r?` · ${p.lg==='CPBL'||lgName(p.lg)===lgTxt(r.dn)?'':r.dn+' '}${r.rk}위 · ${ovgmRecord(r)}`:''}${y!==G.year?` · ${y}년`:''}`,badge:ovBadge(p.lg,p.c,40)}; }
  const dormant=amSleeping(p.n);
  if(dormant)return {name:p.n,sub:`고교 야구부 · ${dormant.area} · ${dormant.paused}년부터 휴부`,badge:schBadge(p.n,40)};
  const S=schList()[p.n], o=S||amCols()[p.n];
  return {name:p.n,sub:o?`${S?'고교':'대학'} 야구부 · ${o.area} · 전력 ${o.lv}`:'학교 정보 없음',badge:schBadge(p.n,40)}; }
/* phones (no shell second row): the same head + tab bar at the top of the page */
function clubPageHeadH(){ if(fmOn())return ''; const I=clubPageInfo(); if(!I)return '';
  const T=clubPageTabList(), tl=T?((T.list.find(x=>x[0]===T.cur)||[])[1]||''):'';
  return `<button type="button" class="club-page-mini" data-a="clubUnfold" aria-label="${esc(I.name)} 구단 메뉴 펼치기"><b>${esc(I.name)}</b>${tl?`<span>${esc(tl)}</span>`:''}<i aria-hidden="true">▾</i></button><header class="club-page-head"><button class="btn small" data-a="clubBack">‹ 뒤로</button>${I.badge}<div><span class="eyebrow">${esc(I.sub)}</span><h1>${esc(I.name)}</h1></div>${typeof edrInline==='function'?edrInline(UI.clubInspect!=null?'c:'+UI.clubInspect:edrWorldHere()):''}</header>${clubPageTabsH()}`; }
/* owner 12-19 (phones): pushing up a long table inside a club page (선수단, 라인업, 기록·차트 ...) folds the club card and the tab rows into one thin
   line (club name + current tab), so the table gets most of the screen; back at the table's top, or a tap on that line, unfolds them.
   Only inner scrollers the shared header slide (wsMain, 51_table_pager) does not drive. A class toggle: no scroll position is taken from the table,
   so the 12-15/12-18 touch rules (one axis, no outer drag, pinned header and name column) are unchanged. A short table gets an empty spacer at its end while
   folded so its scroll position is not clamped back to the top by the taller box (no fold/unfold loop). Pure view, no G. */
const CP_FOLD_AT=24;
function clubFoldMain(el){ const m=el&&el.closest&&el.closest('#app main.content'); return m&&m!==el&&m.querySelector(':scope > .club-page-head')?m:null; }
function clubFoldScroll(e){ const el=e.target; if(!el||el.nodeType!==1||typeof innerWidth!=='number'||innerWidth>=1100)return; const m=clubFoldMain(el); if(!m||(typeof wsMain==='function'&&wsMain(el)))return;
  const y=el.scrollTop, on=m.classList.contains('cp-fold');
  if(!on&&y>CP_FOLD_AT){ const h=[...m.querySelectorAll(':scope > :is(.club-page-head,nav.club-page-tabs,.ws-navigation)')].reduce((a,x)=>a+x.offsetHeight,0); if(el.scrollHeight-el.clientHeight<h+CP_FOLD_AT*2&&!el.querySelector(':scope > .cp-pad')){ const pad=document.createElement('div'); pad.className='cp-pad'; pad.setAttribute('aria-hidden','true'); pad.style.height=(h+CP_FOLD_AT*2)+'px'; el.append(pad); } m._cpFold=el; m.classList.add('cp-fold'); }
  else if(on&&y<=2&&m._cpFold===el)clubUnfoldOf(m); }
function clubUnfoldOf(m){ const el=m._cpFold; m._cpFold=null; m.classList.remove('cp-fold'); if(el)el.querySelectorAll(':scope > .cp-pad').forEach(x=>x.remove()); return el; }
if(typeof addEventListener!=='undefined')addEventListener('scroll',clubFoldScroll,{capture:true,passive:true});
Object.assign(A,{ clubUnfold(){ const m=document.querySelector('#app main.content.cp-fold'); if(!m)return; const el=clubUnfoldOf(m); if(el&&el.isConnected)el.scrollTo({top:0}); } });
/* PC shell second row */
function clubPageSubRow(){ return clubPageTabsH(); } /* owner 12-04: the top-left ‹ (fmBack -> clubBack) and Esc go back */
function extClubPage(){ const p=clubExtParse(); if(!p)return ''; const T=clubPageTabList(), tab=T?T.cur:'home';
  return clubPageHeadH()+(p.k==='ovs'?ovClubPageBody(String(UI.clubExt).slice(4),tab):schClubPageBody(p.n,tab)); }
/* where the club was opened from: the page key plus any open card (player card, overseas card trail) */
function clubPageFrom(){ const fr={nav:fmNavKey(),person:UI.person||null,sheet:UI.sheet,ptab:UI.ptab,trail:UI.ovCardTrail||null}; UI.clubFrom=(UI.clubFrom||[]).concat([fr]).slice(-20); }
/* The school team page and the person card refer to the same coach. */
const schCoachAvO=(n,c)=>({persona:'coach',pid:c.id,school:n,name:c.name,age:c.age,female:c.female});
function schCoachAv(n,c){ return avImg(schCoachAvO(n,c),true); }
function clubPageOpen(ext,tab,noFrom){ const same=UI.tab==='club'&&UI.clubInspect==null&&UI.clubExt===ext;
  if(!same&&!noFrom)clubPageFrom(); closeSheets(); UI.fromMail=null; UI.clubInspect=null; UI.clubExt=ext; UI.clubExtTab=tab||'home'; UI.tab='club'; render(); try{ window.scrollTo(0,0); }catch(e){} }
/* ---------- high-school / university team ---------- */
// Recent games are capped at 12. The season record is stored separately,
// including tournament rounds and last season summaries without recent games.
function schClubSeasonRecord(S,n,rows){
  let w=0,l=0,t=0,league=false;
  const count=(rs,ra)=>{if(rs>ra)w++;else if(rs<ra)l++;else t++;};
  for(const group of Object.values(S?.rec||{})){
    const r=group?.[n]; if(!r)continue;
    league=true; w+=r[0]||0; l+=r[1]||0; t+=r[2]||0;
  }
  const cups=new Set();
  for(const [k,T] of Object.entries(S?.tour||{})){
    if(!Array.isArray(T?.rd))continue;
    cups.add(k);
    for(const round of T.rd)for(const g of round||[]){
      const [h,a,hs,as]=g||[];
      if(!h||!a||!Number.isFinite(hs)||!Number.isFinite(as))continue;
      // Tied knockout games advance the home school (same as amGame).
      if(h===n){if(hs===as)w++;else count(hs,as);}
      else if(a===n){if(hs===as)l++;else count(as,hs);}
    }
  }
  for(const r of rows)if(r[4]?!cups.has(r[4]):!league)count(r[2],r[3]);
  return {w,l,t,g:w+l+t,txt:`${w}승 ${l}패${t?` ${t}무`:''}`};
}
function schClubPageBody(n,tab){
  if(tab==='alumni')return hsalView(n,`data-club-view="sch:${esc(n)}"`);
  if(amSleeping(n))return amPausedSchool(amSleeping(n));
  const S=schList()[n], C=amCols()[n], o=S||C; if(!o)return emptyState('학교 정보가 없습니다.');
  const col=!S, Y=G.year, Ss=amSeasonOf(), yy=Ss&&Ss.y===Y?Y:Y-1, F=fxFact, cP=col&&typeof colProg==='function'?colProg(n):null, c=S?S.coach:cP?.coach, fol=amFollowing(G.user,'s:'+n), V=`data-club-view="sch:${esc(n)}"`;
  const roster=amRosterHtml(n,col,Ss,yy)||emptyState('선수 정보가 없습니다.');
  const res=Ss&&Ss.res&&Ss.res[n]||[], TN=Object.fromEntries(amCups().map(t=>[t.k,t.n]));
  const nY=Ss?.y??Y, rec=schClubSeasonRecord(Ss,n,res);
  const noGames=rec.g?'개별 경기 결과는 저장되어 있지 않습니다.':`${nY}년 경기 자료가 없습니다.`;
  const game=r=>`<p class="small">${dmd(r[0])} ${r[2]>r[3]?'<b>승</b>':r[2]<r[3]?'패':r[4]?'승부 결정':'무'} ${r[2]}:${r[3]} ${amLnkS(r[1])} <span class="muted">${r[4]?esc(TN[r[4]]||'대회'):'리그'}${r[5]<9?' · 콜드':''}</span></p>`;
  const hist=(G.amH||[]).filter(h=>Object.values(h.ch||{}).some(x=>x[0]===n||x[1]===n)).reverse().slice(0,8).map(h=>`${h.y} ${Object.entries(h.ch).filter(([k,x])=>x[0]===n||x[1]===n).map(([k,x])=>`${TN[k]||k} ${x[0]===n?'우승':'준우승'}`).join(', ')}`);
  const al=Object.values(G.players).filter(p=>(p.school===n||p.hs4School===n)&&!p.prospect&&p.team!=null&&!p.retired).sort((a,b)=>ovr(b)-ovr(a));
  const alH=k=>al.length?al.slice(0,k).map(p=>`<button class="fx-li" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b><span>${esc(tshort(p.team))}</span></button>`).join(''):chNone('지금 프로에 있는 졸업생이 없습니다.');
  const histH=hist.length?hist.map(x=>`<p class="small">${esc(x)}</p>`).join(''):chNone('최근 전국대회 결승 기록이 없습니다.');
  if(tab==='roster')return `<section class="club-page-body ws-own card sch-page" ${V}><h2 class="sec">선수단 · ${yy} 기록</h2><div class="am-sch-r sch-scroll" tabindex="0" role="region" aria-label="${esc(n)} 선수단">${roster}</div></section>`;
  if(tab==='res')return `<section class="club-page-body ws-own sch-page" ${V}><div class="club-profile-grid panel-flow">${csec(`${nY}년 경기 <span class="small muted">${rec.txt}</span>`,res.length?res.slice().reverse().map(game).join(''):emptyState(noGames))}${amRvCard(n)}${csec('대회 성적',histH)}</div></section>`;
  if(tab==='dev'&&S&&hs3On())return `<section class="club-page-body ws-own sch-page" ${V}><div class="hsd-grid2">${hs3TaskView(n,false)}${hsdPitchView({n},hsdOfficialSeason())}</div></section>`;
  if(tab==='career'&&S)return `<section class="club-page-body ws-own sch-page" ${V}>${hs4CareersView(n)}</section>`;
  if(tab==='heritage'&&S)return hs5SchoolView(S,V);
  if(tab==='tie'&&S)return `<section class="club-page-body ws-own sch-page" ${V}><div class="club-profile-grid panel-flow">${schTieCard(S)}${schSupportCard(S)}${csec(`프로 졸업생 ${al.length}`,alH(40))}</div></section>`;
  /* 학교 정보: the same card frames as our 구단 정보 page */
  const lh=o.lh||[], rel=S&&!G.unemp?schRelPeek(S,G.user):null, pres=S?hsPrestige(n):cP?colPrestige(n):null;
  const info=fxBox('fxc-info',fxHead(esc(n),`${col?'대학':'고교'} 야구부 · ${esc(o.area)}`),`<div class="fx-id">${F('지역',esc(o.area))}${schBadge(n,104)}${F('전력',`${o.lv}${amLvTrend(o)}`)}</div><div class="fx-facts">${F('구분',col?'대학':'고교')}${F(`${nY}년 성적`,rec.g?rec.txt:'-')}${F('학교 명성',pres!=null?(S?`${pres}<small>${esc(hsLineLabel(S,pres))}</small>`:esc(colPresLbl(pres))):'-')}${F('우리 친분',rel!=null?`${rel}<small>${esc(schRelLbl(rel))}</small>`:'-')}</div><div class="fx-facts">${F('감독',c?esc(c.name):'-')}${F('지도 성향',c?esc(c.sty):'-')}${F('프로 졸업생',al.length+'명')}</div>`,
    `<button class="btn small" data-a="amFollow" data-v="s:${esc(n)}">${fol?'관심 학교 해제':'관심 학교'}</button>${typeof edrSchList==='function'&&edrSchList().some(x=>x.n===n)?` <button class="btn small" data-a="schRename" data-v="${esc(n)}" title="학교 이름·로고 바꾸기">이름·로고</button>`:''}${S&&typeof schoolParkButton==='function'?' '+schoolParkButton(n):''}${S&&!G.unemp?(schGave(S)?' <span class="small muted">올해 후원함</span>':` <button class="btn small" data-a="schGift" data-v="${esc(n)}">야구부 후원 ${money(10)}</button>`):''}`);
  const {ent,nG}=amRosterEnt(n,col,Ss,yy), draftPool=new Set(G.draftClass||[]), top=ent.filter(x=>x.gr===nG&&x.kind==='p'&&draftPool.has(x.id)).sort((a,b)=>(b.key||0)-(a.key||0)||(a.isP-b.isP)||a.n.localeCompare(b.n));
  const form=fxBox('fxc-form',fxHead(`${nG}학년 · 드래프트 후보`,`${top.length}명`),top.length?top.slice(0,10).map(x=>`<div class="fx-li"><b>${amLnkP(x)}</b><span>${esc(amPosT(x))}</span></div>`).join(''):chNone('올해 지명 대상 선수가 없습니다.'),`<button class="btn small" data-a="schTab" data-v="roster">선수단 ›</button>`);
  const stad=fxBox('fxc-stad',fxHead('최근 경기',res.length?`${nY}년 · 최근 ${Math.min(res.length,6)}경기`:`${nY}년`),res.length?res.slice(-6).reverse().map(game).join(''):chNone(noGames),`<button class="btn small" data-a="schTab" data-v="res">경기·대회 ›</button>`);
  const best=al[0];
  const ppl=fxBox('fxc-ppl',fxHead('주요 인물'),(c?`<div class="fx-who">${schCoachAv(n,c)}<div><i>감독</i><b>${esc(c.name)}</b><span>${c.age}세 · ${esc(c.sty)}</span><span>${esc(AM_STY_TXT[c.sty]||HS_STY_D[c.sty]||'')}</span></div></div>`:`<div class="fx-who"><div><i>감독</i><b class="muted">정보 없음</b></div></div>`)
    +(best?`<button class="fx-who" data-a="player" data-v="${best.id}">${clubProfileAvatar(best)}<div><i>대표 프로 졸업생</i><b>${esc(best.name)}</b><span>${esc(tshort(best.team))} · ${posLabel(best)}</span></div></button>`:`<div class="fx-who"><div><i>대표 프로 졸업생</i><b class="muted">없음</b></div></div>`)
    +`<div class="fx-who"><div><i>관심권 선수</i><b>${ent.filter(x=>x.key).length}명</b><span>스카우트가 지켜보는 부원</span></div></div>`);
  const fac=fxBox('fxc-fac',fxHead(S?'명성·시설·지원 '+hiI(schSupportHelp()):cP?'야구부 운영':'명성·시설·지원'),S?schSupportBody(S):cP?colPageCard(n):chNone('대학 야구부 시설 자료가 없습니다.'),amLocalLink(n));
  const fin=fxBox('fxc-fin',fxHead('전력 추이'),lh.length?lh.slice(-8).reverse().map(x=>`<div class="fx-li"><b>${x[0]}년</b><span>전력 ${x[1]}</span></div>`).join(''):chNone('전력 기록이 없습니다.'));
  const pers=fxBox('fxc-pers',fxHead(`선수단 · ${yy} 기록`),`<div class="am-sch-r">${roster}</div>`,`<button class="btn small" data-a="schTab" data-v="roster">선수단 전체 ›</button>`);
  const hof=fxBox('fxc-hof',fxHead('대회 성적'),histH,S?`<button class="btn small" data-a="schTab" data-v="heritage">역사·시즌 결산 ›</button>`:'');
  const uni=fxBox('fxc-uni',fxHead('유니폼'),kitRow(kitSchool(n)),S&&rel!=null?`<button class="btn small" data-a="schTab" data-v="tie">구단과의 관계 · 친분 ${rel} ${schRelLbl(rel)} ›</button>`:'');
  const sch=S?hsalLegendBox(n):fxBox('fxc-sch',fxHead(`프로 졸업생 ${al.length}`),alH(8));
  return `<div class="fmx fmx-club nolink ws-own sch-fmx" ${V}>${info}${S?sch:""}${fac}${fin}${form}${stad}${ppl}${pers}${hof}${uni}${S?"":sch}</div>`; }
/* ---------- actions ---------- */
{ const P0=A.amP, B0=A.amBack;
Object.assign(A,{
  ovlClub(v){ const [lg,c0,y0]=String(v).split(':'), c=Number(c0); if(!OVL_C[lg]||!Number.isInteger(c)||c<0||c>=OVL_C[lg].length)return toast('구단을 찾을 수 없습니다.');
    clubPageOpen('ovs:'+lg+':'+c+(y0?':'+y0:''),y0?'roster':'home'); }, /* a season link opens that season's 선수단 tab; a plain club link opens 구단 정보 first (owner 12-02) */
  amSch(v){ const n=String(v); if(!schList()[n]&&!amCols()[n]&&!amSleeping(n))return toast('학교 정보가 없습니다.'); clubPageOpen('sch:'+n,'home'); },
  schTab(v){ if(!schPageName())return; UI.clubExtTab=clubPageTabList()?.list.some(([k])=>k===v)?v:'home'; render(); },
  clubBack(){ const L=UI.clubFrom||[], fr=L.pop();
    // The club may have been reopened from history without its original card.
    if(!fr&&fmHistoryBack())return;
    if(!fr){ const p=clubExtOn()?clubExtParse():null; UI.clubInspect=null; UI.clubExt=null; UI._navSkip=true; return p&&p.k==='ovs'?A.tab('overseas'):A.go(p&&p.k==='sch'?'league:am':'league:stand'); }
    fmGoKey(fr.nav);
    if(fr.person||fr.sheet!=null){ UI.person=fr.person; UI.sheet=fr.sheet; UI.ptab=fr.ptab; if(fr.trail)UI.ovCardTrail=fr.trail; renderSheet(); } },
  /* a school's player opens the amateur player view; its back button returns to the school page with the same back trail */
  amP(v){ const n=schPageName(), from=n?(UI.clubFrom||[]).slice():null, fr=from&&from[from.length-1];
    if(n&&fr&&/^league(:|$)/.test(fr.nav)){ UI.clubExt=null; UI.tab='league'; UI.lseg='am'; } /* opened from 리그 › 고교·대학: the player view stays there (else 스카우트 › 아마추어 야구) */
    const tab=UI.clubExtTab; P0.call(A,v); UI.amRet=n?{n,from,tab}:null; },
  amBack(){ const r=UI.amRet; UI.amRet=null; if(r&&UI.amP!=null){ UI.amP=null; UI.clubFrom=r.from; return clubPageOpen('sch:'+r.n,r.tab==='alumni'?'alumni':'home',true); } return B0.call(A); }
}); }
