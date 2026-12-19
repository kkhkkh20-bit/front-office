/* PC: 왼쪽은 업무 이동, 위는 현재 위치·하위 탭·날짜·진행. */
const fmOn=()=>typeof matchMedia!=='undefined'&&matchMedia('(min-width:1100px)').matches;
/* 왼쪽 바로 가기 줄(FM 측면 사이드바): 자주 가는 화면을 묶음별로 */
const SV=(d)=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICO3={list:SV('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),med:SV('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>'),
 star:SV('<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>'),coin:SV('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>'),
 chart:SV('<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-8"/>'),flag:SV('<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>'),user:SV('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
 target:SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),globe:SV('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
 file:SV('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),act:SV('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
 net:SV('<circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="12" cy="18" r="3"/><path d="M8.5 7.5 10.5 16M15.5 7.5 13.5 16M9 6h6"/>'),clock:SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
 grid:SV('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'),news:SV('<path d="M4 4h13v16H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3"/>')};
/* owner 11-30 (cafe: the left menu looked like a stock AI template, line icons included): filled baseball icons drawn for this game, used by the PC side menu */
const ICO4={f_home:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 9.5V21h6.5v-6h5v6H21V9.5z"/></svg>',
 f_mail:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1.4 2L12 12.2 19.6 7H4.4Z"/></svg>',
 f_jersey:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M8 2.5 3 5 1.5 10l3.5 1.3V21h14v-9.7l3.5-1.3L21 5l-5-2.5c-.4 1.7-2 3-4 3s-3.6-1.3-4-3Zm2.2 7.5h3.6v1.6h-1v5.4h-1.6v-5.4h-1z"/></svg>',
 f_board:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 3h18v18H3zm2 2v14h14V5zm2.3 1.9 1.4-1.4L10 6.8l1.3-1.3 1.4 1.4-1.3 1.3 1.3 1.3-1.4 1.4L10 9.6l-1.3 1.3-1.4-1.4 1.3-1.3zM15.5 13a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM7 17.5l6.5-6.5-1.8-.4 3.8-1.6-1.6 3.8-.4-1.8L7 17.5z"/></svg>',
 f_swap:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5h12.6l-3-3L14 3l5.5 5.5L14 14l-1.4-1.5 3-3H3zM21 16.5H8.4l3 3L10 21l-5.5-5.5L10 10l1.4 1.5-3 3H21z"/></svg>',
 f_pen:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M5 2h9l5 5v6.2l-2 2V8h-4V4H7v16h5.5l-.5 2H5V2Z"/><path d="M20.6 12.6 22 14l-7.6 7.6-2.4.6.6-2.4zM9 11h6v1.6H9zm0 3.5h4.5v1.6H9z"/></svg>',
 f_radar:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 21 21"/><path d="M7.6 8.2c1.3 1 1.3 3.6 0 4.6M13.4 8.2c-1.3 1-1.3 3.6 0 4.6"/></svg>',
 f_cap:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c-4.7 0-8 3.3-8 7.6V14h16v-2.4C20 7.3 16.7 4 12 4Zm-.8 1.7h1.6v4.6h-1.6z"/><path d="M2 15.5h14.5c2.6 0 4.6.9 5.5 2.5H4.2c-1.3 0-2.2-1-2.2-2.5z"/></svg>',
 f_bat:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.3 2.7a2.3 2.3 0 0 0-3.3 0L7.6 13.2l3.2 3.2L21.3 6a2.3 2.3 0 0 0 0-3.3ZM6.5 14.3l3.2 3.2-1.4 1.4-1-1-2.6 2.6-1.8-1.8 2.6-2.6-1-1z"/><circle cx="17.5" cy="17.5" r="3.5"/></svg>',
 f_med:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M9 2h6v2h4a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4zm1 7v3H7v3h3v3h4v-3h3v-3h-3V9z"/></svg>',
 f_bars:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18v2H3zM4 12h3.5v6.5H4zm6-5h3.5v11.5H10zm6 3h3.5v8.5H16zM4.5 8.6 9.6 4.5l4 2.6 4.8-4 1.2 1.5-5.9 4.9-4-2.6-3.9 3.2z"/></svg>',
 f_cal:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3zm-2 7v10h14V9zm2 2h3v3H7z"/></svg>',
 f_trophy:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6 2h12v2h3v3a5 5 0 0 1-4.7 5A6 6 0 0 1 13 15.9V18h3.5v4h-9v-4H11v-2.1A6 6 0 0 1 7.7 12 5 5 0 0 1 3 7V4h3zm0 4H5v1a3 3 0 0 0 1.4 2.5A7 7 0 0 1 6 7zm12 0v1a7 7 0 0 1-.4 2.5A3 3 0 0 0 19 7V6z"/></svg>',
 f_globe:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-5.6 4.5A7.9 7.9 0 0 0 4.1 11c1.6.3 2.9 1.4 3.3 3l.4 1.6 2 .8V19a8 8 0 0 0 1.2.1V17l2.4-2.6-1-2.4H9.2L8 10.4l1.6-2.3V6.3a8 8 0 0 0-3.2.2Zm9.5-.6-1.4 2 1.3 2.4h2.9a8 8 0 0 0-2.8-4.4Zm3.9 6.9h-2.6l-1.6 2.9 1 2.9a8 8 0 0 0 3.2-5.8Z"/></svg>',
 f_school:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1.5 7.5 12 13l8.5-4.45V15H22V7.5z"/><path d="M5.5 11.8v4.4C5.5 18.3 8.4 20 12 20s6.5-1.7 6.5-3.8v-4.4L12 15.2z"/></svg>',
 f_crown:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5 7.5 11 12 4l4.5 7L21 7.5 19.5 17h-15zM4.5 18.5h15V21h-15z"/></svg>',
 f_coins:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="9" cy="6" rx="6" ry="2.6"/><path d="M3 7.8c1 1.4 3.5 2.3 6 2.3s5-.9 6-2.3v2.6c0 1.4-2.7 2.6-6 2.6s-6-1.2-6-2.6zM9 14.6c1.2 0 2.3-.1 3.3-.4V17c-1 .3-2.1.4-3.3.4-3.3 0-6-1.2-6-2.6v-2.6c1 1.4 3.5 2.4 6 2.4Z"/><ellipse cx="17" cy="14" rx="4.5" ry="2"/><path d="M12.5 15.4c.9 1 2.6 1.6 4.5 1.6s3.6-.6 4.5-1.6v2.3c0 1.1-2 2.1-4.5 2.1s-4.5-1-4.5-2.1z"/></svg>',
 f_shield:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2 4 5v6.5c0 5 3.4 8.7 8 10.5 4.6-1.8 8-5.5 8-10.5V5zm0 4.2 1.4 3 3.3.3-2.5 2.2.8 3.2L12 13.2l-3 1.7.8-3.2-2.5-2.2 3.3-.3z"/></svg>',
 f_cafe:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M16.5 8.2h1.3a3.1 3.1 0 0 1 0 6.2h-1.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 20.2h14v1.8H3z"/></svg>', /* cafe link (monochrome like the other menu icons; the green mark stays in the 정보 card) */
 f_stadium:'<svg class="ico ico-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 2h3v1.6h-3zm13.8 0h3v1.6h-3zM4.4 3.6H5.8V9H4.4zm13.8 0h1.4V9h-1.4z"/><path d="M2 21v-8.4C2 10.6 6.5 9 12 9s10 1.6 10 3.6V21h-6.8v-3.3a3.2 3.2 0 0 0-6.4 0V21z"/></svg>'};
/* FM처럼 자주 가는 화면을 왼쪽에 바로 둔다(2026-11-04 사용자 결정: 15개 안팎). 'go:탭:하위'는 그 하위 화면으로 바로 간다. */
const FM_SIDE=[[['tab:home','홈','f_home'],['tab:inbox','소식함','f_mail'],['tab:roster','선수단','f_jersey'],['go:roster:gplan','경기 운영','f_board']], /* owner 12-07: the game plan gets its own main side item */
  [['tab:trade','트레이드','f_swap'],['tab:transfer','영입·계약','f_pen'],['go:staff:scouts','스카우트','f_radar']],
  [['go:staff:coach','스태프','f_cap',1],['go:staff:train','훈련·육성','f_bat'],['go:staff:med','의료','f_med'],['go:staff:data','데이터 분석','f_bars']],
  [['tab:cal','일정','f_cal'],['tab:league','리그','f_trophy'],['tab:overseas','해외 리그','f_globe'],['go:league:am','고교·대학','f_school']], /* owner 12-03: 고교·대학 was hard to find under 리그 › sub tabs */ /* 래더는 위 오른쪽 아이콘 줄(설정 옆)로 옮김(카페 11-17) */
  [['go:club:owner','구단주·목표','f_crown'],['go:club:fin','재정','f_coins'],['go:club:info','구단 정보','f_shield'],['go:club:inv','시설','f_stadium']]];
const fmPlanOn=()=>UI.tab==='roster'&&UI.it&&UI.it.roster==='depth'&&UI.it.rdepth==='glance';
function fmSideOn(k){ const [a,t,s]=k.split(':'); if(a==='x')return fmPlanOn(); if(t==='roster'){ const gp=UI.tab==='roster'&&UI.it&&UI.it.roster==='gplan'&&(UI.rosterTeam==null||UI.rosterTeam===G.user); if(a==='go')return gp&&s==='gplan'; if(a==='tab'&&gp)return false; } if(a==='tab'){ if(UI.tab!==t)return false; const sub=SUBS[t]?curSub(t):null; return !(sub&&FM_SIDE.flat().some(x=>x[0]==='go:'+t+':'+sub)); } /* a sub screen with its own side item lights only that item */
  if(a==='go'){ if(UI.tab!==t||!SUBS[t])return false; const cur=curSub(t); if(cur===s)return true; { const PAR={'club:spon':'fin','club:chron':'info','club:share':'info','club:charts':'info','club:fans':'owner'}; const pr=PAR[t+':'+cur]; if(pr)return pr===s; } /* 왼쪽에 없는 하위 화면은 가까운 항목에(플레이 테스트 11-13: 스폰서 화면에서 '구단주·목표'에 불) */ const items=FM_SIDE.flat().filter(([x])=>x.startsWith('go:'+t+':')),mine=items.map(([x])=>x.split(':')[2]),home=(items.find(x=>x[3])||items[0])[0].split(':')[2]; if(FM_SIDE.flat().some(x=>x[0]==='tab:'+t))return false; /* 12-03: league has its own 리그 item, so 순위·국가대표 no longer also light 고교·대학 */ return !mine.includes(cur)&&home===s; } /* 네 번째 값 1 = 그 탭의 대표 항목 */ /* 왼쪽에 없는 하위 화면(감독·스태프 시장 등)은 그 탭의 첫 항목에 불을 켠다 */
  return false; }
/* 12-11 owner (UI reference mockup 5): named menu groups, folding is opt-in. Default (on:false) renders exactly the old menu: every group open, no headers.
   With 묶음 접기 on (settings › 게임 설정) each group after the first gets a header; clicking it folds only that group (others never change).
   A folded group still shows the item for the current screen. Stored in localStorage (UI preference, not the game save). Actions: 40a sideFoldG / sideFoldMode */
const FM_SIDE_L=[null,'선수 영입','스태프·육성','리그·일정','구단'];
function sideFold(){ try{ const o=JSON.parse(localStorage.getItem('fo-side-fold')||'null'); if(o&&typeof o==='object')return {on:!!o.on,c:Array.isArray(o.c)?o.c.filter(x=>Number.isInteger(x)):[]}; }catch(e){} return {on:false,c:[]}; }
function sideMenuCard(){ if(!fmOn())return ''; const o=sideFold(); return `<section class="card"><h2 class="sec">왼쪽 메뉴</h2><div class="chips">${[['0','모두 펼치기 (기본)'],['1','묶음 접기 허용']].map(([v,l])=>`<button data-a="sideFoldMode" data-v="${v}" class="${(o.on?'1':'0')===v?'on':''}" aria-pressed="${(o.on?'1':'0')===v}">${l}</button>`).join('')}</div><p class="small muted">묶음 접기를 허용하면 메뉴 묶음마다 이름이 붙고, 이름을 누른 묶음만 접히거나 펼쳐집니다. 다른 묶음은 저절로 접히지 않습니다. 이 기기에만 기억합니다.</p></section>`; }
function sideFoldSet(o){ try{ localStorage.setItem('fo-side-fold',JSON.stringify(o)); }catch(e){} }
function fmSide(unread){ const ic=i=>ICO4[i]||ICO[i]||ICO2[i]||ICO3[i]||''; const SF=sideFold();
  const job=ovgmJob(),tasks=job?ovgmSideTasks(job):[];
  const section=job&&UI.tab==='home'?ovgmSectionOf(UI.ovgmTab):null; /* 12-19 desk menu merge: a desk tab lights its domestic menu entry */
  const active=k=>section?k.split(':')[1]===section:fmSideOn(k);
  const groups=FM_SIDE.map((g,gi)=>{
    let items=g.filter(([k])=>!G.unemp||job&&['tab:roster','tab:trade','tab:transfer'].includes(k)||['home','inbox','league','overseas','cal'].includes(k.split(':')[1]));
    if(tasks[gi])items.push(...tasks[gi]);
    if(!items.length)return '';
    const lab=SF.on&&FM_SIDE_L[gi], shut=!!lab&&SF.c.includes(gi); if(shut)items=items.filter(([k])=>active(k));
    const hd=lab?`<button class="fms-h${shut?' shut':''}" data-a="sideFoldG" data-v="${gi}" aria-expanded="${!shut}" title="${shut?'펼치기':'접기'}"><span>${esc(lab)}</span><i aria-hidden="true">${shut?'▸':'▾'}</i></button>`:'';
    return `<div class="fms-g${lab?' fms-gh':''}">${hd}${items.map(([k,l,i])=>{const t=k.split(':')[1],on=active(k);
      const [a,,s]=k.split(':');
      if(a==='ovgmTask'){
        const alert=t==='draft'&&ovgmDraftDue();
        return `<button data-a="ovgmTask" data-v="${t}" class="${on?'on':''}"${on?' aria-current="page"':''}>${ic(i)}<span>${esc(l)}</span>${alert?'<i class="sdot"></i>':''}</button>`;
      }
      const lg=k==='tab:league'&&curSub('league')==='am'; /* owner 12-03: 리그 after 고교·대학 kept the am sub tab, so the click looked dead */
      const gpSub=false&&k==='go:roster:gplan'&&on?`<div class="fms-sub">${[['def','수비'],['off','공격'],['pit','투수']].map(([v,l2])=>{ const o2=on&&(UI.gpTab||'def')===v; return `<button data-a="gpSide" data-v="${v}" class="${o2?'on':''}"${o2?' aria-current="page"':''}><span>${l2}</span></button>`; }).join('')}</div>`:''; /* owner 12-10: 수비·공격·투수 belong in the top tab row, not the sidebar (was owner 12-07) */
      return `<button data-a="${a==='go'||lg?'go':'tab'}" data-v="${lg?'league:stand':a==='go'?t+':'+s:t}"${k==='tab:league'||k==='go:league:am'?' data-first="1"':''} class="${on?'on':''}"${on?' aria-current="page"':''}>${ic(i)}<span>${esc(l)}</span>${t==='inbox'&&unread?`<i class="cnt">${unread>99?'99+':unread}</i>`:(a==='go'?subAlert(t,s):tabAlert(t))?'<i class="sdot"></i>':''}</button>${gpSub}`;
    }).join('')}</div>`;
  }).join('');
  const hs=hsMode()?(()=>{ const on=UI.tab==='league'&&curSub('league')==='am'&&(UI.it||{}).amhub==='dir'&&!UI.amSch&&UI.amP==null; return `<div class="fms-g fms-hs"><button data-a="hsdGo" data-v="sq" class="${on?'on':''}"${on?' aria-current="page"':''} title="우리 학교 선수단">${ic('f_school')}<span>우리 학교</span></button></div>`; })():''; /* cafe 12-06h3: HS director's own squad one click away */
  const cafe=FEEDBACK_URL?`<div class="fms-g fms-cafe"><button data-a="cafeGo" title="공식 카페 — 공략·노하우·건의·버그 제보" aria-label="공식 카페 (새 창) — 공략·노하우·건의·버그 제보">${ic('f_cafe')}<span>공식 카페</span></button></div>`:''; /* owner 12-19: the cafe one click away from any screen, last menu item */
  return `<aside class="fmside${SF.on?' fms-fold':''}" aria-label="주 메뉴">${hs}${groups}${cafe}</aside>`;
}
/* 뒤로·앞으로: 메뉴와 하위 탭 이동을 기억한다(최근 40개) */
function fmKey(){ if(UI.tab==='club'&&UI.clubInspect!=null)return 'clubInspect:'+UI.clubInspect+':'+(UI.clubInspectTab||'overview'); if(typeof clubExtOn==='function'&&clubExtOn())return 'clubX|'+UI.clubExt+'|'+(UI.clubExtTab||'home'); /* overseas / school club page (16h_club_page.js) */ const t=UI.tab; if(t==='roster'&&(UI.rosterTeam==null||UI.rosterTeam===G.user))return 'roster:'+((UI.it||{}).roster||'list'); /* 12-06: sub-tab in the key so back steps through 선수 명단 > 포지션 진단 */ if(!SUBS[t])return t;
  const s=curSub(t), k=t+':'+s;
  // Device sizes can change on a foldable. Use one key for both shells.
  if(k==='staff:scouts')return k+':'+(UI.it?.scoutpg||'focus');
  if(k==='cfg:set')return k+':'+(UI.it?.setg||'view');
  if(k==='club:owner')return k+':'+(UI.it?.mg_club_owner==='rel'?'rel':UI.ownView==='rec'?'rec':'main');
  if(typeof MERGE==='undefined')return k;
  const options=MERGE[t]?.[s],child=UI.it?.['mg_'+t+'_'+s];
  const fallback=k==='club:fans'?'hub':s;
  return options?.length>1?k+':'+(options.includes(child)?child:options.includes(fallback)?fallback:options[0]):k;
}
function fmNavRec(){
  const H=UI.navH=UI.navH||[];
  if(UI.navI==null)UI.navI=-1;
  const k=fmNavKey(), skip=UI._navSkip;
  UI._navSkip=false;
  if(H[UI.navI]===k)return;
  UI.backExit=0;
  if(skip&&UI.navI>=0){
    // A club page can restore its own caller via fmGoKey outside fmBack.
    const at=H.lastIndexOf(k,UI.navI);
    if(at!==-1)UI.navI=at;
    else H[UI.navI]=k; // Direct entry or an old caller beyond the history limit.
    return;
  }
  H.length=UI.navI+1;
  H.push(k);
  if(H.length>40)H.shift();
  UI.navI=H.length-1;
}
function fmNavKey(){
  // The table key deliberately has no sub-tab for an opponent. Remember
  // which roster to reopen without changing the user's own roster setting.
  const k=fmKey();
  return k==='roster'&&UI.rosterTeam!=null?'roster:team:'+UI.rosterTeam:k;
}
function fmHistoryBack(){
  if(!(UI.navI>0))return false;
  fmGoKey(UI.navH[--UI.navI]);
  return true;
}
function fmGoKey(k){ if(String(k).startsWith('clubX|')){ const [,ext,tab]=String(k).split('|'); UI.clubInspect=null; UI.clubExt=ext; UI.clubExtTab=tab||'home'; UI.tab='club'; UI._navSkip=true; closeSheets(); render(); return; }
  const [t,s,p]=k.split(':');
  if(p&&t!=='clubInspect'&&t!=='roster'){
    UI.it=UI.it||{};
    if(t==='staff'&&s==='scouts')UI.it.scoutpg=p;
    else if(t==='cfg'&&s==='set')UI.it.setg=p;
    else if(t==='club'&&s==='owner'){
      if(p==='rel')UI.it.mg_club_owner=p;
      else{ delete UI.it.mg_club_owner; UI.ownView=p==='rec'?'rec':'main'; }
    }else if(MERGE[t]?.[s]?.includes(p))UI.it['mg_'+t+'_'+s]=p;
  }
  if(t!=='clubInspect')UI.clubFrom=[];
  UI.clubExt=null;
  if(t==='clubInspect'){ UI.clubInspect=+s; UI.clubInspectTab=p||'overview'; UI.clubInspectTabs=UI.clubInspectTabs||{}; UI.clubInspectTabs[s]=UI.clubInspectTab; UI.tab='club'; UI._navSkip=true; closeSheets(); render(); return; }
  UI.clubInspect=null; UI.tab=t;
  if(t==='roster'){
    UI.rosterTeam=s==='team'&&p!=null?+p:null;
    if(s&&s!=='team'){ UI.it=UI.it||{}; UI.it.roster=s; }
  }else if(s){
    if(t==='league')UI.lseg=s;
    else{ UI.sub=UI.sub||{}; UI.sub[t]=s; }
  }
  UI._navSkip=true; closeSheets(); render(); try{ scrollTo(0,0); }catch(e){}
}
/* the top-left ‹ is live whenever it has somewhere to go (history, a detail page, a club page, an amateur page, the inbox return, another club's roster) */
function fmBackOn(){ try{ return !!(UI.meet||UI.navI>0||document.documentElement.classList.contains('detail-page-open')||(typeof clubPageOn==='function'&&clubPageOn())||(UI.tab==='league'&&(UI.amP!=null||UI.amSch))||(UI.fromMail&&UI.tab!=='inbox')||(UI.tab==='roster'&&UI.rosterTeam!=null&&UI.rosterTeam!==G.user)); }catch(e){ return UI.navI>0; } }
function fmPhoneBackOn(){return UI.tab!=='home'||fmBackOn();}
function fmBackSync(){
  const b=document.querySelector('#app .phone-back');
  if(b)b.disabled=!fmPhoneBackOn();
  document.querySelectorAll('#app [data-a="fmBack"]').forEach(x=>x.disabled=!fmBackOn());
}
function fmBack(){ if(UI.meet){A.detailBack();return;}if(document.documentElement.classList.contains('detail-page-open')){ A.detailBack(); return; }
  /* owner 12-04 ("뒤로가기 버튼이 좌측 상단에 있으니 따로 돌아가기 버튼은 빼"): the top-left ‹ now does what the in-page back buttons did */
  if(typeof clubPageOn==='function'&&clubPageOn()&&A.clubBack){ A.clubBack(); return; }
  if(UI.tab==='league'&&(UI.amP!=null||UI.amSch)&&A.amBack){ A.amBack(); return; }
  if(UI.fromMail&&UI.tab!=='inbox'&&A.ibReturn){ A.ibReturn(); return; }
  if(fmHistoryBack())return;
  if(UI.tab==='roster'&&UI.rosterTeam!=null&&UI.rosterTeam!==G.user&&A.lteamGo){
    UI._navSkip=true; A.lteamGo(String(G.user));
  }
}
function fmFwd(){ const H=UI.navH||[]; if(UI.navI==null||UI.navI>=H.length-1)return; UI.navI++; fmGoKey(H[UI.navI]); }
/* 카드가 세로로 길게 쌓이는 화면은 PC에서 두 칸으로(FM 대시보드처럼). 표가 넓은 화면에는 쓰지 않는다 */
function fmCols(h){ return fmOn()?`<div class="fmcols">${h}</div>`:h; }
const FM_SUBROW={roster:()=>rosterSubRow(),inbox:()=>inboxSubRow()};
/* owner 12-03 (이중탭 · "다 탭을 메인으로 넘겨"): on PC every side-menu item is its own section. The shell's second row shows only that
   section's sub screens, and every in-page tab strip (.seg.itabs from inTabs) is lifted into the same row after them, so no tab row sits
   inside the page. Routes, sub keys and A.itab keys are unchanged; only where the buttons are drawn moves. Phones keep the old layout. */
const FM_SEC={staff:{scouts:['scouts'],train:['train'],med:['med'],data:['data']},league:{am:['am']},club:{owner:['owner','fans','cup'],fin:['fin','spon'],info:['info','charts','chron','share'],inv:['inv']}};
function fmSecTitle(){ const t=UI.tab,S=FM_SEC[t]; if(t==='roster'&&G&&!UI.title&&(UI.it&&UI.it.roster)==='gplan'&&(UI.rosterTeam??G.user)===G.user)return '경기 운영'; /* 12-10 hotfix: roster has no SUBS entry, so FM_SEC cannot hold it */ if(!S||!G||UI.title)return null; const cur=curSub(t); for(const k in S)if(S[k].includes(cur))return (FM_SIDE.flat().find(x=>x[0]==='go:'+t+':'+k)||[])[1]||null; return t==='staff'?'스태프':null; } /* the page title names the section (스카우트, 재정 …) */
function fmSecSubs(tab,cur){ const S=FM_SEC[tab], all=SUBS[tab].map(x=>x[0]); if(!S)return null; for(const k in S)if(S[k].includes(cur))return S[k]; const used=Object.values(S).flat(); return all.filter(k=>!used.includes(k)); }
function fmTabBars(mc){ mc.querySelectorAll('.seg.itabs').forEach(b=>{ if(b.querySelectorAll(':scope>button').length===1&&!b.closest('.fbox,.hw-panel,.sf-c,.tc-card'))b.remove(); }); /* 12-03: a strip with one choice (국가대표 › 대표팀·명단) is just a dead row */ const bars=UI.tab==='inbox'?[]:[...mc.querySelectorAll('.seg.itabs,[role="tablist"]')].filter(b=>!b.closest('details:not([open]),dialog,.no-hoist,[hidden],.fbox,.hw-panel,.sf-c,.tc-card')&&b.querySelector(':scope>button[data-a]')&&b.querySelector(':scope>button.on')&&b.querySelectorAll(':scope>button').length>1&&!(b.previousElementSibling&&b.previousElementSibling.matches('h1,h2,h3,.fmd-h'))); /* a strip right under a card title switches that card (구단주 평가 기록 연도) and stays there */ return bars; }
/* one flat row (owner 12-04 "탭 누르면 다른 창으로 넘어가면 안 돼"): the section's own tabs always stay; a deeper strip is added right AFTER its active tab, after a thin rule, never replacing it. Items whose name is already in the row are skipped (no repeats) */
function tabsFlatten(nav,bars){ const nm=x=>String(x.textContent||'').replace(/\s+/g,' ').trim(), btn=(x,inn)=>({a:x.dataset.a,v:x.dataset.v||'',on:x.classList.contains('on'),h:x.innerHTML,t:nm(x),inn}); let row=nav?[...nav.querySelectorAll(':scope>button')].map(x=>btn(x,0)):[];
  bars.forEach((b,d)=>{ const have=new Set(row.filter(x=>!x.sep).map(x=>x.t)); const items=[...b.querySelectorAll(':scope>button')].map(x=>btn(x,d+1)).filter(x=>!have.has(x.t)); if(!items.length)return; if(!row.length){ row=items; return; }
    let at=-1; row.forEach((x,k)=>{ if(x.on)at=k; }); let end=at; while(end>=0&&row[end+1]&&row[end+1].inn>row[at].inn)end++; const ins=[{sep:1},...items,{sep:1}]; if(at>=0)row.splice(end+1,0,...ins); else row.push({sep:1},...items); });
  while(row.length&&row[row.length-1].sep)row.pop(); row=row.filter((x,k)=>!(x.sep&&row[k+1]&&row[k+1].sep));
  bars.forEach(b=>b.remove()); return `<nav class="subtabs fm-hoist" aria-label="화면 메뉴">${row.map(x=>x.sep?'<span class="fm-hsep" aria-hidden="true"></span>':`<button data-a="${x.a}" data-v="${esc(x.v)}" class="${x.on?'on':''}${x.inn?' fm-in':''}">${x.h}</button>`).join('')}</nav>`; }
/* owner 12-04 ("탭 정리", "FM처럼 ▾ 눌러 선택창"): each section's shell row is a FIXED list of its pages that never changes with selection.
   - one tab per page; a page with sub-pages (a merged group, 구단주 목표·요청/평가/관계도, or the page's own first strip) gets a ▾ that opens an FM-style menu
   - a single-page section (스카우트, 고교·대학, 훈련·육성 …) and the first page of a two-page section (재정 + 스폰서) show their sub-pages as tabs instead
   - every other strip in the page becomes a compact control (select when >3, chips otherwise) at the right end of the first card header
   - exactly one tab is highlighted; clicking only moves the highlight. Phones get the same row at the top of the page */
const SEC_OWN=[['ownGo','main','목표·요청'],['ownGo','rec','평가 기록·재정'],['ownGo','rel','관계도']];
function secLabel(tab,k){ return MLBL[tab+':'+k]||MFOLD[tab+':'+k]||((SUBS[tab].find(x=>x[0]===k)||[])[1])||k; }
function secItems(tab,s){ const R=(UI._pgReg=UI._pgReg||{})[tab+':'+s]; if(R)return R; if(tab==='club'&&s==='owner')return SEC_OWN.map(([a,v,l])=>({a,v,l}));
  const M=MERGE[tab]&&MERGE[tab][s]; if(M&&M.length>1)return M.map(k=>({a:'itab',v:`mg_${tab}_${s}:${k}`,l:secLabel(tab,k)})); return null; }
function secCtl(b){ /* a non-navigation strip -> compact control in the first card header after it */
  const bt=[...b.querySelectorAll(':scope>button')], on=bt.find(x=>x.classList.contains('on'));
  const ctl=bt.length>3?`<select class="in-ctl" data-a="secsel" aria-label="${esc(b.getAttribute('aria-label')||'보기')}">${bt.map(x=>`<option value="${esc(x.dataset.a+'|'+(x.dataset.v||''))}"${x===on?' selected':''}>${esc(x.textContent.replace(/\s+/g,' ').trim())}</option>`).join('')}</select>`
    :`<span class="in-ctl chips">${bt.map(x=>`<button type="button" data-a="${x.dataset.a}" data-v="${esc(x.dataset.v||'')}" class="${x===on?'on':''}">${x.innerHTML}</button>`).join('')}</span>`;
  let card=null; for(let n=b.nextElementSibling;n&&!card;n=n.nextElementSibling)card=n.matches('.card,section')?n:n.querySelector('.card,section.card');
  if(!card){ const all=[...b.closest('main.content').querySelectorAll('.card')]; card=all.find(c=>b.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)||null; }
  const hd=card&&[...card.children].find(c=>c.matches('h1,h2,h3,.row,header,.fx-h'));
  if(hd){ if(hd.matches('.row,header,.fx-h'))hd.insertAdjacentHTML('beforeend',ctl); else { hd.insertAdjacentHTML('beforebegin','<div class="row between in-hd"></div>'); const w=hd.previousElementSibling; w.append(hd); w.insertAdjacentHTML('beforeend',ctl); } b.remove(); }
  else b.outerHTML=`<div class="in-ctl-row">${ctl}</div>`; }
/* 해외 리그 (owner 12-04 "리그별·미국 프로야구 같은 고정 칸은 왜 들어간 거야? 빼"): one fixed row = the league pages + the world views; the league choice is a select in the content */
const OVS_ROW=[['h','stand','순위'],['h','gm','단장실'],['h','games','경기 결과'],['h','ps','포스트시즌'],['h','clubs','구단·선수단'],['h','pl','주요 선수'],['h','rec','기록 순위'],['h','hist','우승·역대'],['v','world','세계 선수'],['v','top','주목 선수'],['v','alum','국내 리그 출신'],['v','moves','진출 기록']];
function ovsRow(mc){ const it=UI.it||{}, v=it.ovlv&&it.ovlv!=='avail'?it.ovlv:'stand', h=it.ovlh||'stand';
  fmTabBars(mc).forEach(b=>{ if(b.querySelector(':scope>button[data-v^="ovlv:"],:scope>button[data-v^="ovlh:"]'))b.remove(); else secCtl(b); });
  return `<nav class="subtabs sec-row" aria-label="해외 리그 화면">${OVS_ROW.map(([k,x,l])=>`<button type="button" data-a="ovGo" data-v="${k}:${x}" class="${(k==='h'?v==='stand'&&h===x:v===x)?'on':''}">${l}</button>`).join('')}<button type="button" data-a="ovlnGo" data-v="">리그 뉴스</button><button type="button" data-a="lgbGo" data-v="">리그 기구</button></nav>`; } /* 12-19: league news lives under 리그 › 뉴스 › 해외 뉴스 (95d) */ /* 12-19: league bodies live under 리그 › 협회 › 해외 기구 (16o) */
/* owner 12-04 ("탭에 ▾ 메뉴 많이 넣어서 폴더링 제대로"): sections with many pages get at most ~6 top tabs; related pages share one ▾ folder.
   A page ref is [label, sub, action, value]: sub '' = the tab itself; action '' = just open the sub; 'itab' = open the sub and pick 'key:val'.
   R(label,sub) = a folder of that sub's own page strip (items learned when the page is drawn, e.g. 순위표 / 파워랭킹 …).
   Clicking a folder label opens its last-used (else first) page; clicking ▾, or the active folder's label, opens the menu. Exactly one top tab is lit. */
const SP=(l,s,a='',v='')=>({l,s,a,v}), SF=(l,m)=>({l,m}), SR=(l,s)=>({l,r:s});
const SEC_FOLD={
 roster:()=>[SP('선수 명단','','itab','roster:list'),SP('뎁스 차트','','itab','roster:dc'), /* owner 12-13 (mobile-fix 8-9): 특성 도감 opens from a player's 특성 box and 데이터 분석; 경기 운영 is a main menu item (PC side, phone 메뉴), so neither sits in this row */SP('엔트리 관리','','itab','roster:ent'),SF('전력',[SP('포지션 진단','','itab','roster:diag'),SP('전력 구성','','itab','roster:depth'),SP('출전 시간','','itab','roster:ptime')]),SF('선수단 관리',[SP('선수단 계획','','itab','roster:plan'),SP('만족도','','itab','roster:sat'),SP('병역','','itab','roster:mil')])],
 transfer:()=>[SF('FA·자유계약',[SP('FA 시장','fa'),SP('무적 선수','free'),SP('트라이아웃','tryout'),SP('웨이버·2차','kbo')]),SP('외국인','foreign'),SP('신인 드래프트','draft'),SF('계약',[SP('연봉·다년계약','contract'),SP('에이전트','agents')]),SP('이적 현황','moves')],
 'staff:scouts':()=>[SP('영입 집중','scouts','itab','scoutpg:focus'),SP('관찰 명단','scouts','itab','scoutpg:watch'),SF('스카우트 운영',[SP('스카우트 배치','scouts','itab','scoutpg:board'),SP('스카우트 팀','scouts','itab','scoutpg:team'),SP('스카우트 센터','scouts','itab','scoutpg:center')]),SP('지역 정보망','scouts','itab','scoutpg:map'),SF('해외',[SP('해외 에이전시','scouts','itab','scoutpg:agc'),SP('해외 구단 교류','scouts','itab','scoutpg:ovs'),...(fmOn()?[]:[SP('아마추어 야구','scouts','itab','scoutpg:am')])])],
 'staff:train':()=>[SP('코치 배정','train','itab','mg_staff_train:tc'),SF('훈련',[SP('훈련장','train','itab','mg_staff_train:camp'),SP('스프링캠프','train','itab','mg_staff_train:sc')]),SP('육성','train','itab','mg_staff_train:dev'),SP('리더십','train','itab','mg_staff_train:lead')],
 league:()=>[SR('순위','stand'),SP('일정·결과','score'),SF('기록·통계',[SP('기록','rec'),...MERGE.league.stat.map(k=>SP(secLabel('league',k),'stat','itab','mg_league_stat:'+k))]),SP('퓨처스리그','fut'),SF('뉴스',[SP('리그 뉴스','wire'),SP('해외 뉴스','world')]),SF('협회',MERGE.league.assoc.map(k=>SP(secLabel('league',k),'assoc','itab','mg_league_assoc:'+k))),SF('대표팀·올스타',[SP('국가대표','nt'),SP('올스타','asg')]),SF('역사',MERGE.league.hist.map(k=>SP(secLabel('league',k),'hist','itab','mg_league_hist:'+k)))],
 overseas:()=>[SF('순위·결과',[SP('순위','','ovGo','h:stand'),SP('경기 결과','','ovGo','h:games'),SP('포스트시즌','','ovGo','h:ps')]),SP('단장실','','ovGo','h:gm'),SP('구단·선수단','','ovGo','h:clubs'),SF('선수',[SP('주요 선수','','ovGo','h:pl'),SP('세계 선수','','ovGo','v:world'),SP('주목 선수','','ovGo','v:top')]),SF('기록',[SP('기록 순위','','ovGo','h:rec'),SP('시상','','ovGo','h:aw'),SP('올스타','','ovGo','h:as'),SP('기록실','','ovGo','h:rm'),SP('우승·역대','','ovGo','h:hist')]),SP('리그 뉴스','','ovlnGo',''),SP('리그 기구','','lgbGo',''),SF('국내 리그 출신',[SP('진출 선수','','ovGo','v:alum'),SP('진출 기록','','ovGo','v:moves')])],
 'league:am':()=>[SP('요약','am','itab','amhub:sum'),SP('지역 야구','am','itab','amhub:local'),SF('대회',[SP('주말리그','am','itab','amhub:lg'),SP('전국대회','am','itab','amhub:tour')]),SF('기록',[SP('기록','am','itab','amhub:rec'),SP('수상','am','itab','amhub:aw')]),SF('선수·학교',[SP('유망주','am','itab','amhub:ply'),SP('학교','am','itab','amhub:sch')]),SP('대학','am','itab','amhub:col'),SP(typeof hsDir==='function'&&hsDir()?'내 학교':'운영 이사','am','itab','amhub:dir')],
 'club:fin':()=>[SP('올해 예산','fin','itab','fin:bud'),SP('영입 계산기','fin','itab','fin:plan'),SP('재정 전망','fin','itab','fin:out'),SF('보고서',[SP('재정 보고서','fin','itab','fin:rep'),SP('구단별 재정','fin','itab','fin:clubs'),SP('수입·지출','fin','itab','fin:flow'),SP('지난 결산','fin','itab','fin:last')]),SF('연봉·한도',[SP('한도·캡','fin','itab','fin:lim'),SP('향후 연봉','fin','itab','fin:fut'),SP('약정 지출','fin','itab','fin:cmt')]),SP('대출','fin','itab','fin:loan'),SF('수입원',[...(fmOn()?[SP('선수 홍보','fin','itab','fin:star')]:[]),SP('스폰서','spon')])]};
function secKeyOf(tab,cur){ const S=FM_SEC[tab]; if(S)for(const k in S)if(S[k].includes(cur))return tab+':'+k; return tab; }
function foldMembers(x){ if(x.m)return x.m; if(x.r){ const R=(UI._pgReg||{})['league:'+x.r]||(UI._pgReg||{})[UI.tab+':'+x.r]; return R?R.map(y=>SP(y.l,x.r,y.a,y.v)):[SP(x.l,x.r)]; } return null; }
/* owner 12-06 (설정 › 상위 탭 보기): 'flat' = every page of a SEC_FOLD section is a plain top tab (pre-12-04); a merged page group (통계·협회·역사) and an
   R() strip (순위) stay one tab with ▾, as before folders. 'fold' = ▾ folders + second row. Per device (localStorage); unset: flat on PC (>=1100), fold on phones. Pure UI */
const TAB_STYLE_KEY='fronttime-tab-style';
function tabStyleSaved(){ try{ const v=localStorage.getItem(TAB_STYLE_KEY); return v==='flat'||v==='fold'?v:''; }catch(e){ return ''; } }
function tabFlat(){ return (tabStyleSaved()||(fmOn()?'flat':'fold'))==='flat'; }
/* owner 12-06 (카페 "선수단 첫 화면"): which 선수단 page opens from the side menu / bottom nav. Per device (localStorage), pure UI, no G / RNG */
const ROSTER_START_KEY='fronttime-roster-start', ROSTER_LAST_KEY='fronttime-roster-last', ROSTER_START_OPTS=[['list','선수 명단'],['diag','포지션 진단'],['ent','엔트리 관리'],['last','마지막으로 본 화면']], ROSTER_PAGES=['dc','list','ent','diag','depth','ptime','plan','sat','mil'];
function rosterStartSaved(){ try{ const v=localStorage.getItem(ROSTER_START_KEY); return ROSTER_START_OPTS.some(x=>x[0]===v)?v:'list'; }catch(e){ return 'list'; } } /* owner 12-19 (second round): back to 선수 명단 first; 뎁스 차트 is the next tab ('last' can still reopen it) */
function rosterStartSub(){ const v=rosterStartSaved(); if(v!=='last')return v; try{ const l=localStorage.getItem(ROSTER_LAST_KEY); return ROSTER_PAGES.includes(l)&&l!=='dc'?l:'list'; }catch(e){ return 'list'; } } /* owner 12-19 (재확인): 뎁스 차트 never opens first, not even as the last page seen */
function rosterStartCard(){ const v=rosterStartSaved(); return `<section class="card"><h2 class="sec">선수단 첫 화면</h2><div class="chips">${ROSTER_START_OPTS.map(([k,l])=>`<button data-a="rosterStart" data-v="${k}" class="${v===k?'on':''}">${l}</button>`).join('')}</div><p class="small muted">사이드 메뉴나 아래 메뉴에서 선수단을 열 때 가장 먼저 보이는 화면입니다. 이 기기에만 저장됩니다.</p></section>`; }
/* owner 12-11 (설정 › 금액 표시): 그해 금액(default) or 실질 가치 (2026 prices). Display only, per device; core in 17_scouting (money/mvAdj) */
function moneyViewCard(){ const r=moneyRealPref(); let k=''; try{ const ix=mvIdx(); k=ix>1.0005?` 올해 물가 지수는 ${MV_BASE_Y}년의 ${ix.toFixed(3)}배입니다.`:''; }catch(e){} return `<section class="card"><h2 class="sec">금액 표시</h2><div class="chips">${[['nominal','그해 금액 (기본)'],['real','실질 가치']].map(([v,l])=>`<button data-a="moneyView" data-v="${v}" class="${(r?'real':'nominal')===v?'on':''}" aria-pressed="${(r?'real':'nominal')===v}">${l}</button>`).join('')}</div><p class="small muted">실질 가치를 고르면 연봉·재정·계약·기록의 금액을 리그 물가 지수로 나눠 ${MV_BASE_Y}년 가치로 보여 줍니다.${k} 화면 표시만 바뀌고 실제 금액과 저장 파일은 그대로이며, 계약 금액 입력칸과 이미 받은 소식함 글은 그해 금액입니다. 이 기기에만 저장됩니다.</p></section>`; }
function moneyViewChip(){ return moneyRealPref()&&G?`<button class="chipn lk mvchip" data-a="moneyCfg" title="${MV_BASE_Y}년 가치 기준 금액입니다(설정 › 금액 표시)" aria-label="금액은 ${MV_BASE_Y}년 가치 기준, 누르면 설정">${MV_BASE_Y}년 가치</button>`:''; }
function tabStyleCard(){ const f=tabFlat(); return `<section class="card"><h2 class="sec">상위 탭 보기</h2><div class="chips">${[['flat','펼침형'],['fold','폴더형']].map(([v,l])=>`<button data-a="tabStyle" data-v="${v}" class="${(f?'flat':'fold')===v?'on':''}">${l}</button>`).join('')}</div><p class="small muted">펼침형은 메뉴 안 화면을 위 탭 한 줄에 모두 나란히 보여 줍니다. 폴더형은 관련 화면을 ▾ 폴더로 묶고, 고른 폴더의 화면을 아래 줄에 보여 줍니다. 기본은 PC 펼침형, 휴대폰 폴더형이며 이 기기에만 저장됩니다.</p></section>`; }
/* flat entries of a SEC_FOLD def: {i,r,js} = plain page (js: member indexes, null = the def item itself); {i,s,l,m,js} = one ▾ tab for sub s */
function foldFlat(t,key,def,mem){ const out=[], grp=!key.includes(':'), lab=s=>((SUBS[t]||[]).find(y=>y[0]===s)||[])[1]||(SUBS[t]?secLabel(t,s):s);
  def.forEach((x,i)=>{ const m=mem(x); if(!m){ out.push({i,r:x,js:null}); return; }
    if(x.r){ out.push({i,s:x.r,l:x.l,m:m.slice(),js:m.map((_,j)=>j)}); return; }
    m.forEach((r,j)=>{ const g=grp&&r.a==='itab'&&String(r.v).startsWith('mg_'+t+'_'+r.s+':'), last=out[out.length-1];
      if(g&&last&&last.i===i&&last.s===r.s){ last.js.push(j); last.m.push(r); return; }
      out.push(g?{i,s:r.s,l:lab(r.s),m:[r],js:[j]}:{i,r,js:[j]}); }); });
  return out; }
function refEnc(r){ return [UI.tab,r.s,r.a,r.v].join('|'); }
/* owner 12-05 (통합검색 '화면'): every reachable page as a path of on-screen labels (side item › folder/tab › page). a/v = the same action the tab or ▾ menu uses. Pure UI */
function screenIndex(){ const out=[], seen=new Set();
  const add=(path,a,v)=>{ const p=path.filter((x,i)=>x&&x!==path[i-1]), k=p.join(' › '); if(!p.length||seen.has(k))return; seen.add(k); out.push({path:p,a,v:String(v)}); };
  const enc=(t,r)=>[t,r.s||'',r.a||'',r.v||''].join('|');
  const mem=(t,x)=>{ if(x.m)return x.m; if(x.r){ const R=(UI._pgReg||{})['league:'+x.r]||(UI._pgReg||{})[t+':'+x.r]; return R?R.map(y=>SP(y.l,x.r,y.a,y.v)):[SP(x.l,x.r)]; } return null; };
  const sect=(t,s,L)=>{ const F=SEC_FOLD[secKeyOf(t,s)];
    if(F&&tabFlat()){ for(const e of foldFlat(t,secKeyOf(t,s),F(),x=>mem(t,x))){ if(!e.s){ add([L,e.r.l],'secgo',enc(t,e.r)); continue; } add([L,e.l],'secgo',enc(t,e.m[0])); for(const r of e.m)add([L,e.l,r.l],'secgo',enc(t,r)); } return; }
    if(F){ for(const x of F()){ const m=mem(t,x); if(!m){ add([L,x.l],'secgo',enc(t,x)); continue; } add([L,x.l],'secgo',enc(t,m[0])); for(const r of m)add([L,x.l,r.l],'secgo',enc(t,r)); } return; }
    if(!SUBS[t])return;
    for(const k of fmSecSubs(t,s)||SUBS[t].map(x=>x[0])){ const lab=((SUBS[t].find(x=>x[0]===k)||[])[1])||secLabel(t,k); add([L,lab],'secgo',[t,k,'',''].join('|')); for(const it of secItems(t,k)||[])add([L,lab,it.l],'secgo',[t,k,it.a||'',it.v||''].join('|')); } };
  for(const g of FM_SIDE)for(const [route,L] of g){ const [a,t,s]=route.split(':'); if(a!=='go'&&a!=='tab')continue; add([L],a,a==='go'?t+':'+s:t); sect(t,a==='go'?s:(SUBS[t]?SUBS[t][0][0]:''),L); }
  for(const [t,L] of NAV||[])add([L],'tab',t);
  /* cafe 12-09 (NC다이노스): report pages reached only from in-page menus were missing from search */ if(G&&!G.unemp){ add(['트레이드','트레이드 성적표'],'go','trade:report'); add(['트레이드','역대 트레이드'],'go','trade:hist'); add(['트레이드','트레이드 내역'],'go','trade:hist'); if(typeof draftYears!=='function'||draftYears().length)add(['영입·계약','신인 드래프트','지난 드래프트 성적표'],'draftHistGo',''); }
  if(!G||!G.unemp){ add([TITLE.cfg],'tab','cfg'); sect('cfg',SUBS.cfg[0][0],TITLE.cfg); add([TITLE.me],'tab','me'); }
  return out; }
function screenRows(q){ const n=x=>String(x).normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/g,''); q=n(q); if(!q)return [];
  let L=[]; try{ L=screenIndex(); }catch(e){ console.error(e); return []; }
  return L.map((x,i)=>{ const last=n(x.path[x.path.length-1]); const sc=last===q?0:last.includes(q)?1:n(x.path.join('')).includes(q)?2:-1; return {x,i,sc}; }).filter(o=>o.sc>=0)
   .sort((a,b)=>a.sc-b.sc||a.x.path.length-b.x.path.length||a.i-b.i).slice(0,12)
   .map(({x})=>({key:'screen:'+x.path.join('›'),name:x.path[x.path.length-1],label:'화면'+(x.path.length>1?' · '+x.path.slice(0,-1).join(' › '):''),a:x.a,v:x.v,screen:1})); }
// Only the mouse layout opens a popup. Touch users see the folder's
// member pages in a second row or go straight to its single destination.
function secPopupAttr(){ return secHovPC()?' aria-haspopup="menu"':''; }
function foldRow(mc,key){
  const popup=secPopupAttr(); const def=SEC_FOLD[key](), cur=SUBS[UI.tab]?curSub(UI.tab):'', on={};
  const bars=fmTabBars(mc); [...bars,...document.querySelectorAll('#app .fm-sub nav.subtabs')].forEach(b=>b.querySelectorAll('button.on[data-v]').forEach(x=>{ const [k,v]=String(x.dataset.v).split(':'); if(x.dataset.a==='itab'&&v!=null)on[k]=v; }));
  if(UI.tab==='overseas'){ const it=UI.it||{}, v=it.ovlv&&it.ovlv!=='avail'?it.ovlv:'stand'; on.__ov=v==='stand'?'h:'+(it.ovlh||'stand'):'v:'+v; }
  /* the current page's own strip is remembered for R() folders (순위 ▾) */
  const nb=bars[0]; if(nb&&cur){ UI._pgReg=UI._pgReg||{}; const ks=[...nb.querySelectorAll(':scope>button')]; if(ks.length&&ks.every(x=>x.dataset.a==='itab')&&!String(ks[0].dataset.v).startsWith('mg_'))UI._pgReg[UI.tab+':'+cur]=ks.map(x=>({a:'itab',v:x.dataset.v,l:x.textContent.replace(/\s+/g,' ').trim()})); }
  const hit=r=>{ if(r.a==='ovGo')return on.__ov===r.v; if(r.s&&r.s!==cur)return false; if(r.a==='itab'){ const [k,v]=r.v.split(':'); return on[k]===v; } return !!r.s; };
  let act=null; const items=def.map((x,i)=>{ const mem=foldMembers(x); if(!mem){ if(!act&&hit(x))act={i}; return {i,x}; } const j=mem.findIndex(hit); if(!act&&j>=0)act={i,j}; return {i,x,mem}; });
  if(!act){ const i=items.findIndex(o=>(o.mem||[o.x]).some(r=>r.s&&r.s===cur&&!r.a)); if(i>=0)act={i,j:0}; }
  { const ao=act&&items[act.i]; _sr2=ao&&ao.mem&&ao.mem.length>1?ao.mem.map((r,j)=>({v:refEnc(r),l:r.l,on:j===act.j})):null; } /* owner 12-05: the lit folder's pages as a second row */
  UI._foldAct={key,i:act?act.i:-1,j:act&&typeof act.j==='number'?act.j:-1}; if(act&&typeof act.j==='number'){ (UI._foldLast=UI._foldLast||{})[key+'|'+act.i]=act.j; }
  bars.forEach(b=>{ if(key==='overseas'&&b.querySelector(':scope>button[data-v^="ovlv:"],:scope>button[data-v^="ovlh:"]')){b.remove();return;} const ks=[...b.querySelectorAll(':scope>button')]; const nav=ks.length&&ks.every(x=>x.dataset.a==='itab'||x.dataset.a==='ownGo'||x.dataset.a==='ovGo')&&def.some(d=>(foldMembers(d)||[d]).some(r=>ks.some(x=>x.dataset.v===r.v)))||b===nb&&(UI._pgReg||{})[UI.tab+':'+cur]&&def.some(d=>d.r===cur); if(nav)b.remove(); else secCtl(b); });
  if(tabFlat()){ const T=UI.tab; _sr2=null; return `<nav class="subtabs sec-row flat-row" aria-label="${esc(TITLE[T]||'')} 화면">${foldFlat(T,key,def,foldMembers).map(e=>{ const lit=!!act&&act.i===e.i&&(e.js==null||e.js.includes(act.j));
      if(!e.s)return `<button type="button" data-a="secgo" data-v="${esc(refEnc(e.r))}" class="${lit?'on':''}">${esc(e.r.l)}</button>`;
      const it=secItems(T,e.s), menu=!!(it&&it.length>1); if(lit&&e.m.length>1)_sr2=e.m.map((r,k)=>({v:refEnc(r),l:r.l,on:e.js[k]===act.j})); /* phones have no ▾ menu: the lit group's pages stay reachable in the second row */
      return `<button type="button" data-a="secgo" data-v="${esc([T,e.s,'',''].join('|'))}" class="${lit?'on':''}${menu?' has-menu':''}"${menu?popup:''}>${esc(e.l)}${menu?`<i class="sec-dd" data-a="secmenu" data-v="${esc(T+'|'+e.s)}" aria-label="하위 화면" role="button"></i>`:''}</button>`; }).join('')}</nav>`; }
  return `<nav class="subtabs sec-row fold-row" aria-label="${esc(TITLE[UI.tab]||'')} 화면">${items.map(o=>{ const lit=act&&act.i===o.i; if(!o.mem)return `<button type="button" data-a="secgo" data-v="${esc(refEnc(o.x))}" class="${lit?'on':''}">${esc(o.x.l)}</button>`;
    return `<button type="button" data-a="secfold" data-v="${esc(key+'|'+o.i)}" class="has-menu${lit?' on':''}"${popup}>${esc(o.x.l)}<i class="sec-dd" data-a="secfoldm" data-v="${esc(key+'|'+o.i)}" aria-label="${esc(o.x.l)} 화면 목록" role="button"></i></button>`; }).join('')}</nav>`; }
function foldMenu(key,i,anchor){ const x=SEC_FOLD[key]()[i]; const mem=x&&foldMembers(x); if(!mem)return; const a=UI._foldAct||{};
  menuShow(anchor,mem.map((r,j)=>({a:'secgo',v:refEnc(r),l:r.l,on:a.key===key&&a.i===i&&a.j===j}))); }
function secRow(mc){ const tab=UI.tab; _sr2=null;
  // 경기 운영 owns its navigation. On smaller layouts the board already
  // supplies the buttons, and a vacant manager slot shows only the hiring link.
  if(tab==='roster'&&UI.it?.roster==='gplan'&&(UI.rosterTeam??G.user)===G.user&&!clubPageOn()
     &&(fmOn()||mc.querySelector('.gp-wrap,.gp-nomgr')))return null;
  { const fk=secKeyOf(tab,SUBS[tab]?curSub(tab):''); if(SEC_FOLD[fk]&&!clubPageOn()&&!(tab==='roster'&&UI.rosterTeam!=null&&UI.rosterTeam!==G.user)){ const r=foldRow(mc,fk); return tab==='roster'&&!wide()&&typeof r==='string'&&typeof rEditBtn==='function'?r.replace(/<\/nav>$/,rEditBtn(' r-edit-m')+'</nav>'):r; } } if(!SUBS[tab]||clubPageOn())return null; const cur=curSub(tab), subs=fmSecSubs(tab,cur)||SUBS[tab].map(x=>x[0]);
  const bars=fmTabBars(mc), isM=s=>(tab==='club'&&s==='owner')||(MERGE[tab]&&MERGE[tab][s]&&MERGE[tab][s].length>1);
  const navBar=isM(cur)?bars.find(b=>b.classList.contains('own-g')||b.querySelector(`:scope>button[data-v^="mg_${tab}_${cur}:"]`)):bars[0];
  if(navBar){ UI._pgReg=UI._pgReg||{}; (UI._pgOn=UI._pgOn||{})[tab+':'+cur]=(navBar.querySelector(':scope>button.on')||{dataset:{}}).dataset.v; UI._pgReg[tab+':'+cur]=[...navBar.querySelectorAll(':scope>button')].map(x=>({a:x.dataset.a,v:x.dataset.v||'',l:x.textContent.replace(/\s+/g,' ').trim()})); }
  const onV=navBar?(navBar.querySelector(':scope>button.on')||{}).dataset:null, exp=s=>subs.length===1||(subs.length===2&&s===subs[0]);
  const popup=secPopupAttr(), row=[]; for(const s of subs){ const it=secItems(tab,s);
    if(exp(s)&&it){ it.forEach((x,k)=>row.push({s,a:x.a,v:x.v,l:x.l,on:s===cur&&(onV?onV.v===x.v:k===0)})); continue; }
    row.push({s,l:((SUBS[tab].find(x=>x[0]===s)||[])[1])||secLabel(tab,s),menu:!!it,on:s===cur}); } /* a tab is named by its section page (팬·언론), its menu by the member pages */
  bars.forEach(b=>{ if(b===navBar)b.remove(); else secCtl(b); });
  let one=false; row.forEach(x=>{ if(x.on){ if(one)x.on=false; one=true; } }); if(!one){ const f=row.find(x=>x.s===cur); if(f)f.on=true; }
  { const ax=row.find(x=>x.on&&x.menu), it=ax&&secItems(tab,ax.s); if(it&&it.length>1){ const cv=(UI._pgOn||{})[tab+':'+ax.s], hasOn=it.some(x=>x.v===cv); _sr2=it.map((x,k)=>({v:[tab,ax.s,x.a||'',x.v||''].join('|'),l:x.l,on:hasOn?x.v===cv:k===0})); } }
  // One label per task on every viewport. Keep the full search wording in title.
  if(tab==='trade'){
    const labels={market:'선수 찾기',sell:'선수 제안',block:'받은 제안'};
    for(const x of row)if(!x.a&&labels[x.s])x.short=labels[x.s];
  }
  return `<nav class="subtabs sec-row" aria-label="${esc(TITLE[tab]||'')} 화면">${row.map(x=>`<button type="button" data-a="secgo" data-v="${esc([tab,x.s,x.a||'',x.v||''].join('|'))}" class="${x.on?'on':''}${x.menu?' has-menu':''}"${x.menu?popup:''}${x.short?' title="'+esc(x.l)+'"':''}>${esc(x.short||x.l)}${x.menu?'<i class="sec-dd" data-a="secmenu" data-v="'+esc(tab+'|'+x.s)+'" aria-label="하위 화면" role="button"></i>':''}</button>`).join('')}</nav>`; }
/* owner 12-05 ("하위 화면 찾기 어렵다"): FM-style second row = the member pages of the active folder / ▾ tab, current one lit. Not a .subtabs/.sec-row nav,
   so the shell-row logic (fmTabBars, hover menus, check-tab-row-stable ROW) never sees it. PC: sticky strip at the top of .fmmain; phones: chip row under the section row */
let _sr2=null;
function sec2Html(){ return _sr2&&_sr2.length>1?`<nav class="sec-row2" aria-label="${esc(TITLE[UI.tab]||'')} 하위 화면">${_sr2.map(x=>`<button type="button" data-a="secgo" data-v="${esc(x.v)}" class="${x.on?'on':''}"${x.on?' aria-current="page"':''}>${esc(x.l)}</button>`).join('')}</nav>`:''; }
function fmHoistTabs(app){ try{
  // Touch and desktop pages can have different inner tabs. Keep the menu
  // while navigating in one layout, but never reuse it across a breakpoint.
  const desktop=fmOn();
  if(UI._pgDesktop!==desktop){
    UI._pgDesktop=desktop; UI._pgReg={}; UI._pgOn={};
    secMenuClose();
  }
  { const m=document.querySelector('.sec-menu'); if(m&&m.dataset.screen!==secMenuScreen())secMenuClose(); } const mc=app.querySelector('main.content'); app.querySelectorAll('nav.sec-row2').forEach(n=>n.remove()); _sr2=null; if(!mc||clubPageOn()||UI.meet||UI.cast)return;
  if(!fmOn()){ const tb=app.querySelector('.top .club b'); if(tb){ let f=13; while(tb.scrollWidth>tb.clientWidth+1&&f>10.5){ f-=.5; tb.style.fontSize=f+'px'; } } /* phone title fits on one line, whole (owner 12-04) */
    const html=secRow(mc); if(html==null){ fmTabBars(mc).forEach(secCtl); return; } const nav=[...mc.querySelectorAll('nav.subtabs')].find(n=>!n.closest('.card,.fbox')); const h=html.replace('subtabs sec-row','subtabs sec-row ph-hoist'); if(nav)nav.outerHTML=h; else mc.insertAdjacentHTML('afterbegin',h); { const s2=sec2Html(), r=s2&&mc.querySelector('nav.ph-hoist'); if(r)r.insertAdjacentHTML('afterend',s2); } return; }
  const sub=app.querySelector('.fm-sub'); if(!sub)return;
  const html=secRow(mc); if(html==null){ fmTabBars(mc).forEach(secCtl); return; } const nav=sub.querySelector(':scope>nav.subtabs:not(.pf-subtabs)'); if(nav)nav.outerHTML=html; else sub.insertAdjacentHTML('beforeend',html); sub.classList.add('fm-hoisted'); { const s2=tabFlat()&&secHovPC()?'':sec2Html(), fm=app.querySelector('.fmmain'); /* review 12-06: a wide touch-only screen has no ▾ hover menu, so flat mode keeps the second row there */ if(s2&&fm)fm.insertAdjacentHTML('afterbegin',s2); } }catch(e){ console.error(e); } }
/* FM-style ▾ menu under a tab: vertical list of the page's sub-pages, current one marked; arrows/Enter/Esc; closes on outside click, scroll or choice */
/* 12-04 phone regress: an open ▾ menu closed by itself a moment after opening. Two causes: (1) every render (late photo refresh, metaSync) ran
   fmHoistTabs, which closed it; (2) any scroll event anywhere (a list restoring its position, the phone header sliding) closed it. Now a render keeps
   the menu while the screen (tab + page) is the same, and only a scroll that moves the tab row (an ancestor of the anchor) closes it. */
function secMenuScreen(){ try{ return UI.tab+':'+(SUBS[UI.tab]?curSub(UI.tab):'')+':'+JSON.stringify(UI.it||{}); }catch(e){ return ''; } }
function secMenuOff(anchor){
  const m=document.querySelector('.sec-menu'); if(!m)return;
  m.dataset.screen=secMenuScreen();
  m._menuAnchor=anchor;
  // Escape and menu commands close without an outside pointer event. Remove their listeners too,
  // or the next tap on this anchor gets mistaken for a request to close the previous menu.
  const off=ev=>{
    if(!m.isConnected){ m._detachMenu(); return; }
    if(ev.target.closest&&ev.target.closest('.sec-menu'))return;
    if(ev.type==='pointerdown'&&anchor?.contains?.(ev.target))anchor._menuShut=Date.now();
    if(ev.type==='scroll'&&!(ev.target===document||ev.target.contains&&anchor&&ev.target.contains(anchor)))return;
    secMenuClose();
  };
  const timer=setTimeout(()=>{
    if(!m.isConnected)return;
    addEventListener('pointerdown',off,true); addEventListener('scroll',off,true);
  },0);
  m._detachMenu=()=>{
    clearTimeout(timer);
    removeEventListener('pointerdown',off,true); removeEventListener('scroll',off,true);
  };
}
let _secHov=null, _secHovT=0;
function secMenuClose(){
  // A click or Escape can finish before the pointer-over delay expires.
  clearTimeout(_secHovT);
  _secHovT=0;
  _secHov=null;
  if(typeof document==='undefined')return;
  document.querySelectorAll('.sec-menu').forEach(m=>{m._detachMenu?.();m.remove();});
  document.removeEventListener('keydown',secMenuKey,true);
}
function secMenuKey(e){ const m=document.querySelector('.sec-menu'); if(!m)return; const L=[...m.querySelectorAll('button')], i=L.indexOf(document.activeElement);
  if(e.key==='Escape'){
    e.preventDefault(); e.stopPropagation();
    const anchor=m._menuAnchor;
    secMenuClose();
    if(anchor?.isConnected)anchor.focus?.({preventScroll:true});
  } else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); const n=L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length]; n&&n.focus(); } }
function menuShow(anchor,items){ secMenuClose(); if(!anchor||!items||!items.length)return; if(anchor._menuShut&&Date.now()-anchor._menuShut<600){ anchor._menuShut=0; return; } const r=anchor.getBoundingClientRect(), m=document.createElement('div'); m.className='sec-menu'; m.setAttribute('role','menu');
  m.innerHTML=items.map(x=>x.sep?`<div class="sec-mh">${esc(x.l||'')}</div>`:`<button type="button" role="menuitemradio" aria-checked="${!!x.on}" data-a="${x.a}" data-v="${esc(x.v||'')}" class="${x.on?'on':''}">${esc(x.l)}</button>`).join('');
  document.body.append(m); const w=Math.max(180,m.offsetWidth); m.style.left=Math.max(4,Math.min(r.right-w,innerWidth-w-4))+'px'; m.style.top=Math.round(r.bottom+2)+'px'; if(innerWidth<700){ m.style.left='8px'; m.style.right='8px'; }
  document.addEventListener('keydown',secMenuKey,true); (m.querySelector('button.on')||m.querySelector('button')).focus({preventScroll:true});
  secMenuOff(anchor); }
function secMenuOpen(tab,s,anchor){ secMenuClose(); const it=secItems(tab,s); if(!it||!anchor)return; const r=anchor.getBoundingClientRect(), curV=curSub(tab)===s?(UI._pgOn||{})[tab+':'+s]:null;
  const m=document.createElement('div'); m.className='sec-menu'; m.setAttribute('role','menu');
  m.innerHTML=it.map(x=>`<button type="button" role="menuitem" data-a="secgo" data-v="${esc([tab,s,x.a,x.v].join('|'))}" class="${curV===x.v?'on':''}">${esc(x.l)}</button>`).join('');
  document.body.append(m); const w=Math.max(180,m.offsetWidth), left=Math.max(4,Math.min(r.left,innerWidth-w-4)); m.style.left=left+'px'; m.style.top=Math.round(r.bottom+2)+'px'; if(innerWidth<700){ m.style.left='8px'; m.style.right='8px'; }
  document.addEventListener('keydown',secMenuKey,true); (m.querySelector('button.on')||m.querySelector('button')).focus({preventScroll:true});
  secMenuOff(anchor); }

/* owner 12-03 ("이것도 한 줄 공간을 차지해야해?"): a lone row of buttons above the page's first card moves to the right end of the shell row */
/* UI audit 12-10 #8: on PC the sub-tab row (재정 has 11 tabs) ran under the record/budget chips and the last tabs were cut with no hint.
   When the row does not fit: 1) tighter tab spacing, 2) the budget chip switches to its short form (full text stays in its tooltip and on 재정),
   3) the row keeps its horizontal scroll and shows a fade at the cut edge. */
function fmSubFit(){ try{ const f2=document.querySelector('#app .fm2'), sub=f2&&f2.querySelector('.fm-sub'); if(!sub)return; f2.classList.remove('fm-tight','fm-tight2','fm-cut');
  if(innerWidth<1100)return; const over=()=>[sub,...sub.querySelectorAll('nav.subtabs')].some(e=>e.scrollWidth>e.clientWidth+1);
  if(over())f2.classList.add('fm-tight'); if(over())f2.classList.add('fm-tight2'); if(over())f2.classList.add('fm-cut'); }catch(e){} }
if(typeof window!=='undefined'&&!window._fmSubFitR){ window._fmSubFitR=1; window.addEventListener('resize',()=>{ clearTimeout(window._fmSubFitT); window._fmSubFitT=setTimeout(fmSubFit,120); }); }
function fmLiftLoneRow(app){ try{ if(!fmOn())return; const mc=app.querySelector('main.content'), sub=app.querySelector('.fm-sub'); if(!mc||!sub||clubPageOn())return;
  // The trade toolbar contains a select and a menu. Moving its buttons alone strands the menu below the results.
  for(const r of mc.querySelectorAll('.fm-lone')){ if(r.closest('.card'))continue; const btns=[...r.querySelectorAll(':scope>button[data-a],:scope>a[data-a],:scope>label,:scope>select')]; if(!btns.length||r.querySelector(':scope>:not(button):not(a):not(details):not(span):not(label):not(select)'))continue;
   { const html=`<span class="in-ctl in-tools">${btns.map(b=>b.outerHTML).join('')}</span>`; let card=null; for(let n=r.nextElementSibling;n&&!card;n=n.nextElementSibling)card=n.matches('.card,section')?n:n.querySelector('.card'); const hd=card&&[...card.children].find(c=>c.matches('h1,h2,h3,.row,header')); if(hd){ if(hd.matches('.row,header'))hd.insertAdjacentHTML('beforeend',html); else { hd.insertAdjacentHTML('beforebegin','<div class="row between in-hd"></div>'); const w=hd.previousElementSibling; w.append(hd); w.insertAdjacentHTML('beforeend',html); } } else if(card)card.insertAdjacentHTML('afterbegin',`<div class="in-ctl-row">${html}</div>`); else continue; } btns.forEach(b=>b.remove()); /* owner 12-04: the shell row holds tabs only; page tools sit at the right of the first card header */ const det=r.querySelector(':scope>details'); if(det){ const c=mc.querySelector('.card'); if(c){ c.after(det); det.classList.add('fm-lone-det'); } } if(!r.querySelector('button,a,details,span:not(:empty)'))r.remove(); } }catch(e){ console.error(e); } }
/* owner 12-03 ("선수찾기 글씨가 중복 아닐까?"): a heading that only repeats the active tab's name is dropped; its counts, (i) and buttons stay */
function fmDropDupHeads(app){ try{ const mc=app.querySelector('main.content'), sub=app.querySelector('.fm-sub')||mc; if(!mc||clubPageOn())return; /* phones too (owner 12-04: say each thing once) */
  const norm=t=>String(t||'').replace(/▾/g,'').replace(/\s+/g,' ').trim(), act=new Set([...sub.querySelectorAll(fmOn()?'button.on,.fm-ttl':'nav.subtabs button.on'),...app.querySelectorAll('.fm-context strong,.top .club b'),...mc.querySelectorAll('.seg>button.on,[role="tablist"]>button.on')].map(b=>norm(b.textContent)).filter(Boolean)); if(!act.size)return; let n=0;
  for(const h of mc.querySelectorAll('h1,h2,h3')){ if(n>=2)break; const tn=[...h.childNodes].find(x=>x.nodeType===3&&norm(x.textContent)); const t=tn?norm(tn.textContent):''; const same=a=>t===a||t.length>=3&&(a.endsWith(' '+t)||a.replace(/\s*[0-9]+$/,'')===t); if(!t||![...act].some(same)||norm([...h.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join(' ')).replace(t,'').match(/[가-힣A-Za-z]{2,}/))continue; /* a count or note in a child element (em, small) may stay */
   tn.remove(); n++; const row=h.parentElement; if(!h.textContent.trim()&&!h.querySelector('button,img,svg'))h.remove(); else h.classList.add('fm-dup-cut'); if(row&&row!==mc&&row.matches('.row,.row.between,header')&&!row.querySelector('button,select,input,a,[data-a]')&&row.textContent.trim().length<40)row.remove(); } }catch(e){ console.error(e); } }
function fmSubRow(){ if(UI.meet)return `<button class="fm-ib" data-a="meetClose">‹ 이전 화면으로</button><span class="fm-ttl">${esc(meetWho(UI.meet)?.place||'면담')} · 대화</span>`;if(UI.cast)return '<span class="fm-ttl">경기 중계</span>'; /* 중계 중에는 홈 하위 탭(눌러도 중계가 그대로)을 숨긴다 */ const tab=UI.tab; if(clubPageOn())return clubPageSubRow(); /* owner 12-03: another club's own top tab bar (16h_club_page.js) */ const back=''; /* owner 12-04: the top-left ‹ returns to the inbox (fmBack -> ibReturn) */
  if(draftFocusOn()){ const d=G.draft, pk=d.picks[d.cur]; return back+`<button class="fm-ib dfocus-x" data-a="dfocusOff" title="영입·계약 하위 탭과 왼쪽 메뉴를 다시 펼칩니다">← 영입·계약</button><span class="fm-ttl">${d.y||G.year} 신인 드래프트 · ${dpkTxt(pk)}${pk.tid===G.user?' · 우리 차례':''}</span>`; } /* 드래프트 집중 모드(카페 11-19) */
  if(SUBS[tab])return back+subTabsRaw(tab);
  { const f=FM_SUBROW[tab], h=f&&f(); if(h)return back+h; } /* 화면이 자기 하위 탭(UI.it)을 이 줄에 건다(사용자 11-17: 선수단 탭이 본문 아래에 묻혔다) */
  return back+`<span class="fm-ttl">${esc(TITLE[tab]||'')}</span>`; }
/* The sidebar owns the inbox and unread badge. Keep the shortcut during broadcasts without a sidebar. */
function fmMoreMenu(){ const ic=i=>ICO[i]||ICO2[i]||ICO3[i]||'';
  const mi=(a,v,i,l,on,kb)=>`<button class="fm-mi${on?' on':''}" data-a="${a}"${v?` data-v="${v}"`:''}><span class="fm-mi-i">${i?ic(i):''}</span><span>${l}</span>${kb?`<kbd>${kb}</kbd>`:''}</button>`;
  const it=[G.unemp?'':mi('calOpen','','cal','캘린더 · 마감과 일정',false,'F10'), mi('tab','me','users','단장 프로필'+(G.gmP&&!G.unemp?` · ${esc(G.gmP.name)}`:''),UI.tab==='me','Shift+G'), G.unemp?'':mi('tab','uld','ladder','래더',UI.tab==='uld'),
    fullOk()?mi('fullTg','','full','전체 화면 켜기·끄기',fullOn()):'', mi('fmKeysOpen','','','단축키 목록',false,'F1')].filter(Boolean).join('');
  return `<details class="fm-more"><summary class="fm-i" aria-label="더 보기: 캘린더·프로필·래더·전체 화면·단축키" title="더 보기">⋯</summary><div class="fm-more-m" role="group" aria-label="도구 더 보기">${it}</div></details>`; }
/* Both disclosures live above the content. Leave native summary/Tab behaviour intact. */
function closeFrameDisclosure(ev){
  const escKey=ev.type==='keydown'&&ev.key==='Escape';
  if(ev.type==='keydown'&&!escKey)return;
  for(const menu of document.querySelectorAll('#app :is(details.fm-more,details.analyst-role-help)[open]')){
    if(!escKey&&menu.contains(ev.target)&&!(ev.type==='click'&&ev.target.closest?.('.fm-mi')))continue;
    menu.open=false;
    if(escKey){ev.preventDefault();ev.stopPropagation();menu.querySelector('summary')?.focus();return;}
  }
}
for(const type of ['pointerdown','focusin','click','keydown'])document.addEventListener(type,closeFrameDisclosure,true);
function fmShell(t,per,unread,b){ const ic=i=>ICO[i]||ICO2[i]||ICO3[i]; const H=UI.navH||[];
  const cpI=!UI.cast&&clubPageOn()?clubPageInfo():null; /* another club's page: the header names that club (badge, name, league · standing) */
  const location=UI.cast?'경기 중계':cpI?cpI.name:draftFocusOn()?'신인 드래프트':fmSecTitle()||TITLE[UI.tab]||NAV.find(x=>x[0]===UI.tab)?.[1]||'단장실';
  const ico=(a,v,i,l,on,n)=>`<button class="fm-i${on?' on':''}" data-a="${a}"${v?` data-v="${v}"`:''} aria-label="${l}" title="${l}">${ic(i)}${n?`<i>${n>99?'99+':n}</i>`:''}</button>`;
  const d=dobj(G.day);
  return `<div class="shell fmsh${draftFocusOn()?' dfocus':''}${UI.tab==='home'&&!UI.meet&&!G.unemp&&!G.gameOver&&!G.demoEnd&&!G.live?' fm-home':''}">
  <header class="fmtop"><div class="fm1">
    <div class="fm-nav"><button class="fm-a" data-a="fmBack" ${fmBackOn()?'':'disabled'} aria-label="뒤로">‹</button><button class="fm-a" data-a="fmFwd" ${UI.navI!=null&&UI.navI<H.length-1?'':'disabled'} aria-label="앞으로">›</button></div>
    <button class="fm-club" ${G.unemp&&!ovgmJob()?'':'data-a="tab" data-v="home" title="홈으로" aria-label="홈으로"'}>${ovgmJob()?ovBadge(ovgmJob().lg,ovgmJob().c,36):G.unemp&&G.hsDir?schBadge(G.hsDir.n,36):G.unemp?'<span class="tdi">야</span>':badge(G.user,36)}</button>
    ${cpI?`<span class="fm-cp" aria-hidden="true">${cpI.badge}</span>`:''}<div class="fm-context" data-club="${esc(cpI?cpI.sub:ovgmJob()?ovgmClubTitle(ovgmJob()):G.unemp?(G.hsDir?G.hsDir.n+' 운영 이사':'자유 계약 단장'):tshort(G.user))}" data-loc="${esc(location)}"><small>${cpI?esc(cpI.sub):`${esc(ovgmJob()?ovgmClubTitle(ovgmJob()):G.unemp?(G.hsDir?G.hsDir.n+' 운영 이사':'자유 계약 단장'):tshort(G.user))}${G.gmP&&meAge()?`<span class="fm-age"> · ${esc(G.gmP.name)} 단장 ${meAge()}세</span>`:''}`}</small><strong>${esc(location)}</strong></div>
    <div class="fm-meta">${clubPageOn()?'<span class="small muted">공개 구단 자료</span>':metaChips(true)}<button class="helpbtn${helpOn()?' on':''}" data-a="help" aria-pressed="${helpOn()?'true':'false'}" aria-label="설명 ${helpOn()?'숨기기':'보기'}" title="설명 ${helpOn()?'숨기기':'보기'}">${ICO.help}</button></div>
    ${globalSearchHeader()}
    <div class="fm-r">${UI.cast?ico('tab','inbox','mail','소식함'+(unread?` · 확인할 중요 소식 ${unread}건`:''),UI.tab==='inbox',unread):''}${edrSeatOk()?edrLockIco():''}${ico('go','cfg:set','cog','설정 · 권한 (Shift+P)',UI.tab==='cfg')}${fmMoreMenu()}
      <div class="fm-date"><b>${WD[d.w]} ${d.m}월 ${d.d}일</b><span>${d.y} · ${esc(ovgmJob()?`해외 단장 · 명성 ${gmFame()}`:G.unemp?`${G.hsDir?'운영 이사':'야인'} · 명성 ${gmFame()}`:PERIOD[per])}</span></div>${goSet(per,b)}</div>
  </div><div class="fm2"><div class="fm-sub">${fmSubRow()}</div></div></header>
  <div class="fmbody">${fmSide(unread)}<div class="fmmain">${UI.meet?saveStatusHost():topBlocks(b)}
  <div class="gut"><div class="wrap fmwrap"><main class="content">${tabBody()}</main>${UI.stamp?stampView():''}${patchPop()}${updChip()}</div></div></div></div>
  </div>`; }
/* ---------- PC 단축키(FM 기본 단축키를 우리 화면에 맞춤) ----------
   FM24 기본: F1 도움말 · F2 홈 · F3 선수단 · F4 받은 편지함 · F5 선수 검색 · F6 관심 명단 · F7 스카우트 · F8 스태프 · F9 이적 · F10 일정(우리는 캘린더), Space 계속, Backspace·←/→ 뒤로/앞으로,
   Ctrl+S 저장 · Ctrl+T 전술 · Ctrl+R 훈련 · Ctrl+J 스태프 업무 · Ctrl+M 구단 정보 · Ctrl+L 팀 분위기, Shift+C 달력 · Shift+O 재정 · Shift+V 의료 · Shift+D 육성 · Shift+P 설정 · Shift+G 상태.
   브라우저가 막는 키(F11 전체 화면·F12 개발 도구·Ctrl+W/N/T/Q 등)는 쓰지 않는다 */
const FM_KEYS=[
  ['F1','단축키 목록','keys'],['F2','홈','tab:home'],['F3','선수단','tab:roster'],['F4','소식함','tab:inbox'],['Shift+F4','리그 뉴스','go:league:wire'],['F5','선수 찾기','go:trade:market'],['F6','트레이드 매물','go:trade:block'],
  ['F7','스카우트','go:staff:scouts'],['F8','스태프(코치진)','go:staff:coach'],['F9','이적 현황','go:transfer:moves'],['Ctrl+F9','FA 시장','go:transfer:fa'],['F10','캘린더(일정)','cal'],
  ['Space','계속(안 읽은 소식이 있으면 먼저 열기)',''],['Backspace · Alt+←','뒤로','back'],['Alt+→','앞으로','fwd'],['Esc','창 닫기',''],
  ['Ctrl+S','저장','save'],['Ctrl+T','전력 구성(라인업·배치)','x:depth'],['Ctrl+R','훈련·육성','go:staff:train'],['Ctrl+J','업무 권한(위임)','go:cfg:auth'],['Ctrl+M','구단 정보(구단주·목표)','go:club:owner'],['Ctrl+L','관계도','go:club:rel'],
  ['Shift+C','달력','cal'],['Shift+O','재정','go:club:fin'],['Shift+W','계약(연봉)','go:transfer:contract'],['Shift+V','의료(부상 관리)','go:staff:med'],['Shift+D','육성','go:staff:train'],['Shift+P','설정','go:cfg:set'],['Shift+G','단장 프로필','tab:me'],['Shift+E','지금 화면 편집 (쉬움·보통)','edr'],['Shift+F2','에디터 · 편집 대상 찾기','edrFind'],
  ['Ctrl+Shift+K','순위','go:league:stand'],['Ctrl+Shift+E','일정·결과','go:league:score'],['Ctrl+Shift+G','선수 기록','go:league:rec'],['Ctrl+Shift+D','구단 지표·통계','go:league:stat'],['Ctrl+Shift+B','구단 비전','go:club:owner']];
function fmKeyName(e){ const k=e.key==='ArrowLeft'?'←':e.key==='ArrowRight'?'→':e.key.length===1?e.key.toUpperCase():e.key; return (e.ctrlKey||e.metaKey?'Ctrl+':'')+(e.shiftKey?'Shift+':'')+(e.altKey?'Alt+':'')+k; }
function fmRun(act){ if(!act)return false; const [a,t,s]=act.split(':');
  if(a==='keys'){ UI.fmKeys=!UI.fmKeys; render(); return true; }
  if(a==='back'){ fmBack(); return true; } if(a==='fwd'){ fmFwd(); return true; }
  if(a==='save'){ try{ saveNow(); note('저장','지금까지 진행을 저장했습니다.'); }catch(e){} return true; }
  if(a==='cal'){ if(ovgmJob())A.tab('cal');else if(!G.unemp)A.calOpen(); return true; }
  if(a==='edrFind'){ A.edrFind?.(); return true; }
  if(a==='edr'){ if(typeof edrSeatOk==='function'?edrSeatOk():!G.unemp)A.edrLock(); return true; } /* top-bar editor lock (72f_editor_lock.js) */
  if(a==='x'){ UI.tab='roster'; UI.rosterTeam=null; UI.it=UI.it||{}; UI.it.roster='depth'; closeSheets(); render(); return true; }
  if(G.unemp&&!(ovgmJob()&&['cal','roster','trade','transfer'].includes(t))&&!['home','inbox','league','overseas','me','cfg'].includes(t))return true; /* 야인도 설정(저장 슬롯)은 연다(플레이테스트 3) */
  if(a==='tab'){ closeSheets(); A.tab(t); return true; } if(a==='go'){ closeSheets(); A.go(t+':'+s); return true; } return false; }
function fmHotkey(e){ if(!G||UI.title||!fmOn())return false; if((G.fd&&!G.fd.done)||G.fdWait)return false; if(UI.cast||UI.cfm||UI.ngt||UI.negWin||UI.game!=null)return false;
  if(e.target&&e.target.matches&&e.target.matches('input,select,textarea,[contenteditable]'))return false;
  const nm=fmKeyName(e); let act=null;
  if(nm==='Backspace'||nm==='Alt+←')act='back'; else if(nm==='Alt+→')act='fwd'; else { const r=FM_KEYS.find(x=>x[0]===nm); act=r&&r[2]; }
  if(!act)return false; e.preventDefault(); if(e.repeat)return true; return fmRun(act); }
function fmKeysSheet(){ if(!UI.fmKeys)return ''; return `<div class="scrim" data-a="fmKeysX"><div class="sheet gut fmkeys" data-stop="1" role="dialog" aria-label="단축키"><div class="sheet-head"><h2 class="sec">단축키</h2><button class="x" data-a="fmKeysX" aria-label="닫기">×</button></div>
  <p class="small muted">PC 스포츠 단장 게임에서 흔히 쓰는 단축키를 이 게임 화면에 맞췄습니다. 글자를 입력하는 칸에서는 동작하지 않고, 브라우저가 쓰는 키(F11 전체 화면·F12·Ctrl+W 등)는 그대로 둡니다.</p>
  <div class="fmk-l">${FM_KEYS.map(([k,l])=>`<div class="fmk"><kbd>${esc(k)}</kbd><span>${esc(l)}</span></div>`).join('')}</div></div></div>`; }
/* 마우스 뒤로·앞으로 버튼(FM처럼 화면 기록 이동) */
if(typeof document!=='undefined')document.addEventListener('mouseup',e=>{ try{ if(!G||UI.title||!fmOn())return; if(e.button===3){ e.preventDefault(); fmBack(); } else if(e.button===4){ e.preventDefault(); fmFwd(); } }catch(x){} });

/* FM처럼 선수 정보를 열면 상단 제목이 '등번호. 이름', 작은 줄이 '포지션 - 소속'이 된다(상세는 renderSheet만 다시 그리므로 여기서 맞춘다) */
function fmTitleSync(){ const ctx=typeof document!=='undefined'&&document.querySelector('#app .fm-context'); if(!ctx)return; const st=ctx.querySelector('strong'),sm=ctx.querySelector('small'),p=UI.sheet!=null&&!UI.cast?G.players[UI.sheet]:null;
  const ov=!p&&UI.sheet==null&&!UI.cast&&String(UI.person||'').startsWith('ovp:')?document.querySelector('#sheet .ov-full'):null;
  const put=(e,t)=>{ if(e&&(e.textContent!==t||e.firstElementChild))e.textContent=t; }; /* 같은 글이면 건드리지 않는다: 매번 다시 쓰면 화면 전체 스타일 계산이 한 번 더 돈다(카페 11-17 코치 채용 렉) */
  if(p){ put(st,(p.team!=null?jno(p)+'. ':'')+p.name); put(sm,posLabel(p)+' - '+(p.team!=null?tshort(p.team):p.prospect?'드래프트 대상':'소속 없음')+(typeof bdText==='function'&&bdText(p)?' · 생년월일 '+bdText(p):'')); } /* 생년월일(구단주 11-19): PC 선수 카드는 사진 칸이 좁아 상단 작은 줄에 */
  else if(ov){ put(st,ov.dataset.ovTitle||''); put(sm,ov.dataset.ovSub||''); } /* overseas full profile (owner 11-26): same title line and player tabs */
  else { put(st,ctx.dataset.loc||''); put(sm,ctx.dataset.club||''); }
  /* 상단 하위 탭 줄도 선수 탭(능력·육성·요약…)으로 바꾼다. 원래 줄은 보관했다가 닫으면 되돌린다 */
  const sub=document.querySelector('#app .fm-sub'),tabs=(p||ov)&&fmOn()?document.querySelector('#sheet .pf-topnav .ptabs'):null; if(!sub)return;
  if(sub.dataset.orig==null)sub.dataset.orig=sub.innerHTML;
  if(tabs){ sub.innerHTML=`<nav class="subtabs pf-subtabs" aria-label="선수 화면">${[...tabs.querySelectorAll('button')].map(b=>`<button data-a="ptab" data-v="${b.dataset.v}" class="${b.classList.contains('on')?'on':''}">${esc(b.textContent)}</button>`).join('')}</nav>`; document.documentElement.classList.add('fm-ptabs'); }
  else { if(sub.querySelector('.pf-subtabs'))sub.innerHTML=sub.dataset.orig; document.documentElement.classList.remove('fm-ptabs'); } }

/* A short hover opens desktop folders. Touch uses the second row. */
function secHovPC(){ try{ return innerWidth>=700&&matchMedia('(hover:hover) and (pointer:fine)').matches; }catch(e){ return false; } }
document.addEventListener('pointerover',e=>{ if(e.pointerType&&e.pointerType!=='mouse'||!secHovPC())return; const t=e.target;
  if(t.closest&&t.closest('.sec-menu')){ clearTimeout(_secHovT); return; }
  const b=t.closest&&t.closest('nav.sec-row button.has-menu');
  clearTimeout(_secHovT);
  if(!b){
    if(_secHov)_secHovT=setTimeout(secMenuClose,220);
    return;
  }
  if(_secHov===b&&document.querySelector('.sec-menu'))return;
  _secHovT=setTimeout(()=>{
    if(!b.isConnected||!secHovPC()||!b.matches(':hover'))return;
    const dd=b.querySelector('.sec-dd'); if(!dd)return;
    const [k,i]=String(dd.dataset.v).split('|');
    if(dd.dataset.a==='secfoldm')foldMenu(k,+i,b); else secMenuOpen(k,i,b);
    const m=document.querySelector('.sec-menu');
    if(m){ _secHov=b; m.classList.add('sec-hov'); }
  },120);
});
