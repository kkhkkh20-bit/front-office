/* ===== 아마추어 야구 화면(13_amateur_league): 시즌 요약·주말리그·전국대회·대학·선수·학교 =====
   스카우트 화면의 하위 탭. 학교를 누르면 학교 페이지, 저학년 선수를 누르면 선수 카드(능력 수치 없이 기록과 말)로 간다 */
function amSeasonOf(){ const y=G.year; if(G.amL&&G.amL.y===y)return G.amL; if(G.amLp)return G.amLp; return null; }
const amLnkS=n=>`<button class="lnk" data-a="amSch" data-v="${esc(n)}">${schBadge(n,20)}${esc(n)}</button>`;
function amAv(x,school,college,big=false){
 const player=G.players[x.id]||{id:x.id,name:x.n||x.name,school,college,age:x.age,race:x.race??G.amU?.L?.[x.id]?.race,am:1,prospect:true};
 return avImg(player,big);
}
function amLnkP(x){ if(x.kind==='p'&&G.players[x.id])return `<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.n)}</button>`; return `<button class="lnk" data-a="amP" data-v="${x.id}">${esc(x.n)}</button>`; }
function amEnvLine(y){ const w=amEnvWord(y,'hs'); if(!w)return ''; const c=w.c, m=w.m; return `<p><b>${y} 고교야구: ${esc(w.w)}</b></p><p class="small">타율 ${fmt3(c.avg)}${m?` (최근 평균 ${fmt3(m.avg)})`:''} · 평균자책점 ${c.era.toFixed(2)}${m?` (${m.era.toFixed(2)})`:''} · 타석당 홈런 ${c.hr.toFixed(2)}%${m?` (${m.hr.toFixed(2)}%)`:''} · ${c.g}경기</p>`; }
/* 기록 1위: 부문마다 작은 카드(위 5명)를 격자로(사용자 11-17: 넓은 표에 순위·이름·값이 화면 끝까지 퍼져 길게 이어졌다). keys로 부문을 고른다 */
const AM_LCATS=[['타율',0,'avg',x=>fmt3(x.v)],['OPS',0,'ops',x=>fmt3(x.v)],['홈런',0,'hr',x=>x.v],['도루',0,'sb',x=>x.v],['평균자책점',1,'era',x=>x.v.toFixed(2)],['탈삼진',1,'so',x=>x.v],['승리',1,'w',x=>x.v],['타점',0,'rbi',x=>x.v]];
function amLeadTbl(y,lvl,gr,keys,cls,n=5,sty){ /* sty: optional inline style for the grid (summary page uses 2 columns where the card is narrow) */ const C=keys?AM_LCATS.filter(c=>keys.includes(c[2])):AM_LCATS, c0=lvl==='col'?'대':'고';
  const card=([t,isP,k,f])=>{ const L=amLeaders(y,lvl,!!isP,k,n,gr); return `<div class="am-lc"><div class="am-lc-h">${t}</div>${L.length?`<table class="am-lt"><tbody>${L.map((x,i)=>`<tr><td class="r">${i+1}</td><td class="n">${amLnkP(x)} <span class="am-sc">${amLnkS(x.sch)} ${c0}${x.gr}</span></td><td class="num">${f(x)}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted am-none">기록 없음</p>'}</div>`; };
  return `<div class="am-lg${cls?' '+cls:''}"${sty?` style="${sty}"`:''}>${C.map(card).join('')}</div>`; }
/* 주말리그·U-리그 순위: 조마다 작은 카드 */
function amStandTbl(S,g,h){ const L=amStand(S,g,h); return `<div class="am-lc"><div class="am-lc-h">${esc(g)}</div><table class="am-lt am-st"><thead><tr><th class="r">#</th><th>학교</th><th class="num">승</th><th class="num">패</th><th class="num">무</th><th class="num">득실</th></tr></thead><tbody>${L.length?L.map((x,i)=>`<tr><td class="r">${i+1}</td><td class="n">${amLnkS(x.n)}</td><td class="num">${x.w}</td><td class="num">${x.l}</td><td class="num">${x.d}</td><td class="num">${x.rs-x.ra>0?'+':''}${x.rs-x.ra}</td></tr>`).join(''):'<tr><td colspan="6" class="small muted">경기 없음</td></tr>'}</tbody></table></div>`; }
function amTourBox(T){ if(!T)return ''; const nR=T.rd.length; const lab=i=>{ const left=(T.n0?Math.pow(2,Math.ceil(Math.log2(T.n0))):64)/Math.pow(2,i); return left===2?'결승':left===4?'4강':left===8?'8강':left+'강'; };
  const show=T.rd.map((r,i)=>({r,i})).filter(x=>x.i>=nR-3);
  return `<div class="am-lc am-tc"><div class="am-lc-h row between"><span>${esc(T.n)}</span><span class="small">${T.ch?`우승 ${amLnkS(T.ch)} · 준우승 ${T.ru?amLnkS(T.ru):'-'}`:`진행 중 · ${T.cur.filter(Boolean).length}개교 남음`}</span></div>${show.slice().reverse().map(({r,i})=>`<div class="am-rd"><b>${lab(i)}</b><span>${r.filter(x=>x[1]).map(x=>`<span class="am-gm">${esc(x[0])} <b>${x[2]}:${x[3]}</b> ${esc(x[1])}${x[4]<9?` <i>${x[4]}회 콜드</i>`:x[4]>9?` <i>${x[4]}회</i>`:''}</span>`).join('')}</span></div>`).join('')}</div>`; } /* 결승부터 위로, 경기마다 한 칸(사용자 11-17) */
function amHubPage(){ const S=amSeasonOf(), y=S?S.y:G.year-1;
  const jt=['dir',hsDir()?'내 학교':'운영 이사'], T0=[['sum','요약'],['local','지역 야구'],['lg','주말리그'],['tour','전국대회'],['rec','기록'],['aw','수상'],['col','대학'],['ply','유망주'],['sch','학교']]; /* 고교 운영 이사(13c_hs_dir): 맡고 있으면 맨 앞 */
  const it=inTabs('amhub',hsDir()?[jt,...T0]:[...T0,jt]);
  if(UI.amSch)return amSchoolView(UI.amSch); if(UI.amP)return amPlayerView(UI.amP);
  if(it.cur==='dir')return it.bar+hsDirView();
  if(it.cur==='local')return it.bar+amLocalView(S);
  if(!S&&!(G.amH||[]).length)return it.bar+amLocalStrip(S)+'<p class="small muted">시즌 기록 없음 · 3월 둘째 주말 개막</p>';
  let body='';
  /* 사용자 11-17: 하위 탭마다 작은 카드 격자로. PC는 바깥 화면이 스크롤되지 않고 이 칸(ws-scroll) 안에서만 */
  if(it.cur==='sum'){ const H=(G.amH||[]).slice(-6).reverse(); const ch=S?Object.values(S.tour).filter(T=>T.ch):[]; const lv=UI.amLv==='col'?'col':'hs';
    /* PC summary: the score strip used to sit alone at the left with the row empty, so the season line (progress + champions) moves to its right; leaders render 2x4 under 1500px because 4 narrow columns cut even 3-letter names. Inline styles only (no CSS edit) */
    const W=typeof innerWidth==='number'?innerWidth:0, strip=amHsStrip(S), env=amEnvLine(y)||'', prog=S&&!S.done&&S.y===G.year?`<p class="small muted">시즌 진행 중 · 고교 ${S.tot.hs.g}경기 · 대학 ${S.tot.col.g}경기</p>`:'', chl=ch.length?`<div class="am-chl">${ch.map(T=>`<span class="small">${esc(T.n)} <b>${amLnkS(T.ch)}</b></span>`).join('')}</div>`:'', side=!!(strip&&W>=980&&env&&(prog||chl));
    const info=csec(`${y} 아마추어 야구`,(side?env:`${prog}${env}${chl}`)+amRvSumLine(S))
      +(H.length?csec('지난 시즌 비교',`<table class="am-lt am-hist"><thead><tr><th>연도</th><th class="num">타율</th><th class="num">ERA</th><th class="num">HR%</th><th>경향</th></tr></thead><tbody>${H.map(h=>{ const w=amEnvWord(h.y,'hs'); return `<tr><td>${h.y}</td><td class="num">${fmt3(h.hs.avg)}</td><td class="num">${h.hs.era.toFixed(2)}</td><td class="num">${h.hs.hr.toFixed(2)}</td><td class="small">${w?esc(w.w):''}</td></tr>`; }).join('')}</tbody></table>`):'');
    const seg=`<div class="seg am-seg">${[['hs','고교 기록'],['col','대학 기록']].map(([v,l])=>`<button class="${lv===v?'on':''}" data-a="amLv" data-v="${v}">${l}</button>`).join('')}</div>`;
    body=amLocalStrip(S)+(side?`<div class="am-top" style="display:flex;gap:16px;align-items:center;min-width:0"><div style="flex:0 1 auto;min-width:0;max-width:68%">${strip}</div><div style="flex:1 1 0;min-width:0;margin:0 0 10px">${prog}${chl}</div></div>`:strip)+(()=>{ const rk=amRankBox(S), n2=!rk&&W>=1100, t2=!n2&&W>=700&&W<1500; /* owner 12-03 (오른쪽 절반이 비어): with no ranking box the leaders take the whole right side and spread into as many columns as fit */
      const mid=n2?amSumMid(S,y):'';
      return `<div class="am-sum am-sum3${n2?' am-sum2':''}${mid?' am-sum-x':''}"><div class="am-sum-l">${info}${n2?amSumTours(S):''}</div>${mid}${rk}${csec(`${y} ${lv==='col'?'대학':'고교'} 기록 1위`,amLeadTbl(y,lv,undefined,undefined,t2?'am-lg-2x4':'',n2?Math.max(5,Math.min(10,Math.floor(((typeof innerHeight==='number'?innerHeight:768)-170)/2/26)-2)):5,t2?'grid-template-columns:repeat(2,minmax(0,1fr))':''),seg)}</div>`; })(); }
  else if(it.cur==='lg'){ const h2=S&&S.rec2&&Object.keys(S.rec2).length>0, h=UI.amHalf||(h2?2:1);
    body=S?csec(`${S.y} 고교 주말리그`,`<div class="am-grid am-g4">${amHsGroupsOf(S).map(g=>amStandTbl(S,g,h)).join('')}</div><p class="small muted am-note">권역별로 전반기·후반기 한 바퀴씩 돕니다. 황금사자기는 전반기, 청룡기는 후반기 권역 상위 학교가 나갑니다(모두 32개교).</p>`,`<div class="seg am-seg">${[[1,'전반기'],[2,'후반기']].map(([v,l])=>`<button class="${h===v?'on':''}" data-a="amHalf" data-v="${v}">${l}</button>`).join('')}</div>`):''; }
  else if(it.cur==='tour'){ body=S?csec(`${S.y} 전국대회`,`<div class="am-grid am-g3">${AM_TOURS().map(t=>S.tour[t.k]?amTourBox(S.tour[t.k])+amTourLeadBox(S,S.tour[t.k]):`<div class="am-lc am-tc"><div class="am-lc-h">${esc(t.n)}</div><p class="small muted am-none">${t.a[0]}월 ${t.a[1]}일 시작</p></div>`).join('')}${amU18Box()}</div>`):''; }
  else if(it.cur==='col'){ body=S?`<div class="am-col">${csec(`${S.y} 대학야구`,`<div class="am-grid am-g3">${amColGroups().map(([g])=>amStandTbl(S,g)).join('')}${amCrownPanel(S)}${S.tour.ct?amTourBox(S.tour.ct):`<div class="am-lc am-tc"><div class="am-lc-h">${esc(AM_COLT.n)}</div><p class="small muted am-none">${AM_COLT.a[0]}월 ${AM_COLT.a[1]}일 시작</p></div>`}</div>`)}${csec('대학 기록 1위',amLeadTbl(S.y,'col'))}${colListCard()}</div>`:colListCard(); } /* college programs (91h) */
  else if(it.cur==='rec'){ body=amRecPage(S,y); }
  else if(it.cur==='aw'){ body=amAwardPage(S); }
  else if(it.cur==='ply'){ body=amPlyPage(y); }
  else if(it.cur==='sch'){ const SL=schList(); body=csec('고교 야구부',`<div class="am-grid am-g3">${AREA.map(a=>`<div class="am-lc"><div class="am-lc-h">${esc(a.k)} <span class="muted small">${a.hs.length}개교</span></div><div class="am-schg">${a.hs.map(n=>{ const o=SL[n]; const t=amLvTrend(o); return `<span class="am-si">${amLnkS(n)}<b class="${/▲/.test(t)?'up':/▼/.test(t)?'dn':''}">${o?o.lv:'-'}${t}</b></span>`; }).join('')}</div></div>`).join('')}</div><p class="small muted am-note">숫자는 팀 전력입니다. 성적·감독·신입생에 따라 해마다 바뀝니다. ▲▼는 최근 3년 사이 4 이상 오르내린 학교입니다.</p>`); }
  return it.bar+body; }
/* ===== 대회 기록·수상(사용자 11-21: 리그처럼 대회 OPS·타점 순위, 수상자, 역대 기록) ===== */
/* 대회 기록 줄의 선수 이름: 드래프트 후보(G.players)는 선수 창, 저학년은 아마 선수 카드, 그 밖(야구부원)은 이름만 */
function amLnkE(e){ if(!e)return '-'; if(e.ref&&G.players[e.ref])return `<button class="lnk" data-a="player" data-v="${e.ref}">${esc(e.n)}</button>`; if((e.kind==='e'||e.kind==='f')&&e.id!=null)return `<button class="lnk" data-a="amP" data-v="${e.id}">${esc(e.n)}</button>`; return esc(e.n); }
const amTlFmt=(k,v)=>k==='avg'||k==='ops'?fmt3(v):k==='era'?Number(v).toFixed(2):String(v);
const amWhoE=(e,lvl)=>`${amLnkE(e)} <span class="am-sc">${amLnkS(e.s)} ${lvl==='col'?'대':'고'}${e.g}${e.P?' 투수':''}</span>`;
function amTlCard(S,T,k,isP,t,n,lvl){ const L=amTlLeaders(S,T,k,isP,n); return `<div class="am-lc"><div class="am-lc-h">${t}</div>${L.length?`<table class="am-lt"><tbody>${L.map((e,i)=>`<tr><td class="r">${i+1}</td><td class="n">${amWhoE(e,lvl)}</td><td class="num">${amTlFmt(k,e.v)}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted am-none">기록 없음</p>'}</div>`; }
/* 전국대회 칸 아래: 최우수 선수와 대회 기록 1위(OPS·타점·홈런·평균자책점·탈삼진 위 3명) */
function amTourLeadBox(S,T){ if(!T||(!T.ld&&!(S.tl&&S.tl[T.k])))return ''; const lvl=amCollegeCup(T.k)?'col':'hs';
  const cats=[['ops',0,'OPS'],['rbi',0,'타점'],['hr',0,'홈런'],['era',1,'평균자책점'],['so',1,'탈삼진']];
  const row=([k,isP,t])=>{ const L=amTlLeaders(S,T,k,isP,3); return L.length?`<div class="am-rd"><b>${t}</b><span>${L.map(e=>`<span class="am-gm">${amLnkE(e)} <i>${esc(e.s)}</i> <b>${amTlFmt(k,e.v)}</b></span>`).join('')}</span></div>`:''; };
  return `<div class="am-lc am-tc"><div class="am-lc-h row between"><span>${esc(T.n)} 기록</span><span class="small">${T.mvp?`최우수 선수 ${amWhoE(T.mvp,lvl)}`:T.ch?'':'진행 중'}</span></div>${cats.map(row).join('')}</div>`; }
/* 기록 하위 탭: 시즌 전체(고교·대학, 학년별) 또는 대회 하나를 골라 부문별 위 10명 */
function amRecPage(S,y){ if(!S)return '<p class="small muted">아직 기록이 없습니다.</p>'; const lv=UI.amLv==='col'?'col':'hs', gr=UI.amGr||0;
  const Ts=amCups().filter(t=>S.tour[t.k]), sc=Ts.some(t=>t.k===UI.amRs)?UI.amRs:'sea';
  const seg1=`<div class="seg am-seg">${[['sea','시즌 전체'],...Ts.map(t=>[t.k,t.n])].map(([v,l])=>`<button class="${sc===v?'on':''}" data-a="amRs" data-v="${v}">${esc(l)}</button>`).join('')}</div>`;
  if(sc!=='sea'){ const T=S.tour[sc], tl=amCollegeCup(T.k)?'col':'hs'; return csec(`${S.y} ${esc(T.n)} 개인 기록`,`${T.mvp?`<p class="small">최우수 선수 ${amWhoE(T.mvp,tl)}${T.ch?` · 우승 ${amLnkS(T.ch)}`:''}</p>`:''}<div class="am-lg">${AM_TL_CATS.map(([k,isP,t])=>amTlCard(S,T,k,isP,t,10,tl)).join('')}</div><p class="small muted am-note">타율·OPS는 팀 경기당 2타석, 평균자책점은 팀 경기당 1이닝 이상 던진 선수만 순위에 넣습니다.</p>`,seg1); }
  const seg2=`<div class="seg am-seg">${[['hs','고교 기록'],['col','대학 기록']].map(([v,l])=>`<button class="${lv===v?'on':''}" data-a="amLv" data-v="${v}">${l}</button>`).join('')}</div><div class="seg am-seg">${[[0,'전체'],[1,'1학년'],[2,'2학년'],[3,'3학년'],...(lv==='col'?[[4,'4학년']]:[])].map(([v,l])=>`<button class="${gr===v?'on':''}" data-a="amGr" data-v="${v}">${l}</button>`).join('')}</div>`;
  return csec(`${y} ${lv==='col'?'대학':'고교'} 시즌 기록 순위`,amLeadTbl(y,lv,gr||null,null,'',10),seg1+seg2); }
/* 수상 하위 탭: 올해 대회 우승·최우수 선수, 지난 시즌 개인상, 역대 기록(G.amH 30년) */
function amAwardPage(S){ const H=(G.amH||[]).slice().reverse(), Tn=k=>((amCups().find(t=>t.k===k)||{}).n)||k;
  const cur=S&&S.y===G.year&&!S.done?csec(`${S.y} 전국대회`,`<div class="am-grid am-g3">${amCups().map(t=>{ const T=S.tour[t.k]; const lvl=amCollegeCup(t.k)?'col':'hs'; return `<div class="am-lc"><div class="am-lc-h">${esc(t.n)}</div>${T&&T.ch?`<p class="small">우승 <b>${amLnkS(T.ch)}</b> · 준우승 ${T.ru?amLnkS(T.ru):'-'}</p>${T.mvp?`<p class="small">최우수 선수 ${amWhoE(T.mvp,lvl)}</p>`:''}`:`<p class="small muted am-none">${T?'진행 중':`${t.a[0]}월 ${t.a[1]}일 시작`}</p>`}</div>`; }).join('')}</div>`):'';
  const awL=(A,lvl)=>AM_AW.filter(([k])=>A&&A[k]).map(([k,isP,t])=>`<span class="am-gm"><b>${t}</b> ${amWhoE(A[k],lvl)} ${amTlFmt(k,A[k].v)}</span>`).join('');
  const yr=h=>{ const ch=Object.keys(h.ch||{}); const mv=h.mvp||{}; return `<div class="am-lc"><div class="am-lc-h">${h.y}</div>${ch.map(k=>{ const m=mv[k]; return `<div class="am-rd"><b>${esc(Tn(k))}</b><span><span class="am-gm">우승 ${amLnkS(h.ch[k][0])}${h.ch[k][1]?` · 준우승 ${esc(h.ch[k][1])}`:''}</span>${m?`<span class="am-gm">최우수 ${esc(m[0])} <i>${esc(m[1])} ${m[2]}학년${m[3]?' 투수':''}</i></span>`:''}</span></div>`; }).join('')}${h.aw?`<div class="am-rd"><b>고교 개인상</b><span>${awL(h.aw.hs,'hs')}</span></div><div class="am-rd"><b>대학 개인상</b><span>${awL(h.aw.col,'col')}</span></div>`:''}</div>`; };
  return cur+(H.length?csec('역대 우승·수상',`<div class="am-grid am-g2">${H.map(yr).join('')}</div><p class="small muted am-note">개인상은 시즌 전체 기록 1위입니다(타율·평균자책점은 규정 타석·이닝 이상). 최우수 선수는 우승 학교에서 대회 활약이 가장 큰 선수입니다.</p>`):'<p class="small muted">지난 시즌 기록 없음</p>'); }
/* U-18 청소년 대표(68_u18): 명단·결과·지난 대회 */
function amU18Box(){ const U=G.u18&&G.u18.y>=G.year-1?G.u18:null, H=(G.u18H||[]).filter(h=>!U||h.y!==U.y).slice(0,3), rk=r=>r===1?'우승':r===2?'준우승':r===3?'3위':r===4?'4위':r===5?'슈퍼 라운드 탈락':'조별 탈락';
  const hist=H.length?`<p class="small muted">${H.map(h=>`${h.y} ${rk(h.rank)}`).join(' · ')}</p>`:'';
  if(!U)return `<div class="am-lc am-tc am-u18"><div class="am-lc-h">U-18 청소년 대표</div><p class="small muted am-none">8월 1일 명단 발표 · 9월 초 ${esc(U18_EV(G.year))}</p>${hist}</div>`;
  const R=U.res, GL=[['P','투수'],['C','포수'],['IF','내야'],['OF','외야']];
  return `<div class="am-lc am-tc am-u18"><div class="am-lc-h row between"><span>U-18 청소년 대표 · ${esc(U.ev)}</span><span class="small">${R?`<b>${rk(R.rank)}</b> · ${R.games.filter(g=>g.w).length}승 ${R.games.filter(g=>!g.w).length}패`:'9월 초 대회'}</span></div>
    ${R?`<p class="am-u18-r">${R.games.map(g=>`<span class="am-gm">${esc(g.st)} ${esc(g.o)} <b>${g.s[0]}:${g.s[1]}</b> ${g.w?'승':'패'}</span>`).join(' ')}</p><p class="small">눈에 띈 선수 ${amLnkP(R.star)}(${esc(R.star.sch)}) ${esc(R.star.line)}</p>`:''}
    ${GL.map(([g,l])=>`<div class="small"><b>${l}</b></div><ul>${U.L.filter(x=>x.g===g).map(x=>`<li>${amLnkP(x)} <span class="muted">${esc(x.sch)} ${x.gr}학년</span></li>`).join('')}</ul>`).join('')}
    <p class="small muted">협회가 공개 기록·언론 순위·측정 구속으로 뽑습니다. 대회는 모든 구단이 같은 중계를 봐서 대표 선수 관찰이 구단마다 1회씩 늘어납니다.</p>${hist}</div>`; }
function amLvTrend(o){ const L=o&&o.lh; if(!L||L.length<2)return ''; const d=L[L.length-1][1]-L[Math.max(0,L.length-4)][1]; return d>=4?' ▲':d<=-4?' ▼':''; }
/* 학교 페이지 */
function amSchoolView(n){ return schClubPageBody(n,'home'); } /* owner 12-03: schools open the full club page (16h_club_page.js); the old two-column view is gone */
const AM_STY_TXT={육성형:'겨울마다 선수들이 조금 더 자랍니다.',엄격형:'에이스를 규정 안에서 길게 던지게 합니다.',데이터형:'타자들이 공을 잘 고릅니다.',자율형:'장타가 많지만 성장 폭은 들쭉날쭉합니다.'};
/* 저학년 선수 카드: 능력 수치 없이 기록·체격·스카우트 한마디 */
function amWord(e){ const T=amTier(amEstU(e,G.user)); return T.lo===T.hi?`${T.t}(${T.w})`:`${T.t}(${T.lo}~${T.hi} · ${T.w})`; }
function amPlayerView(id){ const e=amPipe().L[id]||(typeof id==='string'&&id[0]==='f'?amDepE(id):null); /* 부원도 한 사람(13b_am_depth, 사용자 11-17) */ const back=fmOn()?'':`<button class="btn small" data-a="amBack">← 고교·대학</button>`; /* PC: the top-left ‹ goes back (owner 12-04) */
  if(!e){ /* cafe 12-04 (학생을 누르면 엉뚱한 구단 선수가 나옴): 아마추어 번호와 프로 선수 번호는 서로 다른 번호라, 같은 숫자의 프로 선수를 보여 주면 엉뚱한 사람이 나온다. 졸업·지명으로 사라진 학생은 안내만 */ const p=typeof id==='number'?null:G.players[id]; if(p){ UI.amP=null; return back+`<p class="small"><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button> 선수 화면에서 볼 수 있습니다.</p>`; } return back+emptyState('이 학생은 졸업했거나 지명되어 아마추어 명단에 없습니다. 지명된 선수는 선수 검색에서 이름으로 찾을 수 있습니다.'); }
  const p={isP:!!e.P,college:!!e.c,amY:e.y.map(r=>amRowObj(e,r)).sort((a,b)=>a.y-b.y)}; const K=e.P?AM_PK:AM_BK; p.am=p.amY.length?{}:null; if(p.am)for(const k of K)p.am[k]=p.amY.reduce((a,r)=>a+(r[k]||0),0); /* 기록이 없는 부원은 '기록 없음'(0 합계 줄을 만들지 않는다) */
  const fol=amFollowing(G.user,e.id);
  const image=amAv(e,e.s,!!e.c,true);
  const photo=typeof e.id==='number'?phWrap(image,'p:'+e.id):image;
  /* owner 12-04 ("왜 고교 선수는 일반 선수단 화면처럼 안 나와?"): the same player-card layout as a pro player — photo card left (school badge, 학년, 체격, 드래프트 대상),
     세부 능력 ranges in the middle (scout uncertainty kept), 스카우트 보고서 right; 능력 / 기록 tabs; 관심 선수 in the card actions */
  const gr=amGrade(e,G.year), top=e.c?4:3, grT=gr>top?'졸업':(e.c?'대':'고')+gr, posT=e.P?'투수':POSK[e.pos]||e.pos;
  const card=`<section class="card pf-fmcard am-pfcard"><div class="pf-fm-face">${photo}<span class="pf-fm-team">${typeof schBadge==='function'?schBadge(e.s,22):''}</span></div>
    <div class="pf-fm-name"><b>${esc(e.n)}</b><span>${esc(posT)} · ${grT}${e.dep?' 부원':''} · ${esc(e.t)}투${esc(e.b)}타<span class="pf-body" title="키·몸무게"> · ${e.ht}cm ${e.wt}kg</span></span></div>
    <div class="pf-fm-key"><div><span>학년</span><b>${grT}</b></div><div><span>드래프트 대상</span><b>${e.gy}</b></div></div></section>`; /* the scout grade is in the 세부 능력 card and the report, once each */
  const state=`<section class="card pr-readout pf-state"><h3>소속·관찰</h3><p class="small">${e.amFrom?amLnkS(e.amFrom.n)+' → ':''}${e.hs4School?amLnkS(e.hs4School)+' → ':''}${amLnkS(e.s)}${u18Of(e)?' <span class="pill acc">U-18 대표</span>':''}</p>${typeof famTag==='function'&&famText(e)?`<p class="small">${famTag(e)}</p>`:''}
    <p class="small">${esc(amObsTxt(e))}</p><p><button class="btn small${fol?'':' primary'}" data-a="amFollow" data-v="${e.id}">${fol?'관심 해제':'관심 선수'}</button> ${!e.c&&typeof edrInline==='function'?edrInline(edrWorld.amateurRef(e.id)):''}</p></section>`;
  const report=`<aside class="pf-insights">${traitPlayerBox(e)}<section class="card"><h3>스카우트 보고서</h3><p class="small">평가: ${amWord(e)}</p><p class="small">학년별: ${amTrendHtml(e,!!e.P,!!e.c,true)}</p>${e.gy-G.year>0?`<p class="small muted">졸업까지 ${e.gy-G.year}년이 남아 범위가 넓습니다.</p>`:''}${e.ai&&e.ig<=G.year?`<p class="small muted">${esc(e.ai)}</p>`:''}</section></aside>`;
  return `${back}<div class="pf-overview am-pf"><aside class="pf-sidebar">${card}${state}</aside><div class="am-pf-main">${amAbilCard(e)}${`<section class="card">${colCardHead('학년별 기록',p.amY&&p.amY.length?amYearKey(p):null)}${amYearTable(p,1)+amEarlierRows(e)}</section>`}</div>${report}</div>`; } /* owner 12-04: 학년별 기록 under the abilities fills the middle column (no 능력/기록 switch) */
// Desktop scouting has no amateur tab. Always open the real player card in the league hub there.
const amGoHub=()=>{ if(UI.tab==='league'&&UI.lseg==='am'&&!UI.modal){ render(); return; }
  if(fmOn())return A.go('league:am');
  UI.it=Object.assign(UI.it||{},{scoutpg:'am'}); if(UI.tab==='staff'&&UI.sub&&UI.sub.staff==='scouts'&&!UI.modal)render(); else A.go('staff:scouts'); };
Object.assign(A,{ amSch(v){ UI.amSch=v; UI.amP=null; amGoHub(); }, amP(v){ UI.amP=String(v)[0]==='f'?String(v):+v; UI.amSch=null; amGoHub(); },
  amBack(){ UI.amSch=null; UI.amP=null; render(); }, amHalf(v){ UI.amHalf=+v; render(); }, amRs(v){ UI.amRs=v; render(); }, amLv(v){ UI.amLv=v==='col'?'col':'hs'; render(); }, amGr(v){ UI.amGr=+v; render(); },
  amFollow(v){ const id=String(v).startsWith('s:')||String(v)[0]==='f'?String(v):+v; const on=amUserFollow(id); toast(on?'관심 목록에 넣었습니다.':'관심 목록에서 뺐습니다.'); save(); render(); } });
/* 학년별 흐름 한 줄: 고1 .812 · 고2 .905↑ · 고3 .701↓ (타자 OPS, 투수 ERA). full이면 타율·K/9까지 */
function amTrendHtml(x,isP,col,full){ const T=amTrend(x,isP); if(!T.length)return '<span class="muted">기록 없음</span>'; const c=col?'대':'고';
  return T.map(t=>`<span class="am-tr${t.d>0?' up':t.d<0?' dn':''}">${c}${t.gr} ${t.k?(isP?`${t.k.v.toFixed(2)}${full?` K/9 ${t.k.k9.toFixed(1)}`:''}`:`${fmt3(t.k.v)}${full?` 타율 ${fmt3(t.k.avg)}`:''}`):'<i class="muted">표본 적음</i>'}${t.d>0?'↑':t.d<0?'↓':''}</span>`).join(' · ')+`<i class="muted"> ${isP?'ERA':'OPS'}</i>`; }
const amSlTag=p=>amSlump(p)?` <span class="pill warn">${p&&(p.college||p.c)?'4학년':'3학년'} 부진</span>`:'';
/* ---------- 선수 탭: 1~3학년(대학 1~4학년) 전체 목록 ---------- */
const AM_GRS=[['all','전 학년'],['h1','고1'],['h2','고2'],['h3','고3'],['c1','대1'],['c2','대2'],['c3','대3'],['c4','대4']]; /* '전 학년'(카페 11-19): 고1~대4를 한 목록으로 */
const AM_PAGE=100; /* 목록 한 쪽에 보여 주는 수(수천 명이어도 한 번에 다 그리지 않는다) */
const AM_PGS=[['all','전체'],['P','투수'],['C','포수'],['IF','내야'],['OF','외야']];
const amPg=x=>x.isP?'P':x.pos==='C'?'C':['1B','2B','3B','SS','DH'].includes(x.pos)?'IF':'OF';
const amPosT=x=>x.isP?'투수':POSK[x.pos]||x.pos||'-';
/* 기록을 보여 줄 시즌: 올해 경기가 시작됐으면 올해, 아니면 지난 시즌 */
function amRecYear(){ const S=G.amL; return S&&S.y===G.year&&(S.tot.hs.g+S.tot.col.g)>0?G.year:G.year-1; }
function amRecLine(isP,h){ if(!h)return '<span class="muted">기록 없음</span>'; if(isP)return h.outs?`ERA ${(h.er*27/h.outs).toFixed(2)} · ${ipStr(h.outs)}이닝 · 탈삼진 ${h.so}`:'<span class="muted">등판 없음</span>';
  return h.pa?`타율 ${h.ab?fmt3(h.h/h.ab):'-'} · OPS ${fmt3(bRate(h).ops)} · 홈런 ${h.hr} · ${h.pa}타석`:'<span class="muted">출전 없음</span>'; }
const amRecScore=(isP,h)=>{ if(!h)return -10; if(isP)return h.outs<15?-9+h.outs*.01:(4.5-h.er*27/h.outs)*.6+(h.so*27/h.outs-7)*.25; return h.pa<20?-9+h.pa*.01:(bRate(h).ops-.8)*5; };
/* 학년 하나의 후보 행: 저학년(G.amU)·졸업 학년(드래프트 후보) */
function amProspectRows(gk){ if(gk==='all')return AM_GRS.slice(1).flatMap(g=>amProspectRows(g[0])); const col=gk[0]==='c', gr=+gk[1], Y=G.year, yy=amRecYear(), out=[];
  if(gr===(col?4:3)){ for(const id of G.draftClass||[]){ const p=G.players[id]; if(!p||!p.prospect||p.ovsRet||p.team!=null||!!p.college!==col)continue; const h=(p.amY||[]).find(r=>r.y===yy&&!r.syn);
      out.push({id,kind:'p',p,n:p.name,sch:p.school||'',a:areaOf(p),gr,c:col,isP:!!p.isP,pos:p.pos,t:p.th,b:p.bt,ht:p.ht,wt:p.wt,h}); } }
  else for(const e of Object.values(amPipe().L)){ if(!!e.c!==col||amGrade(e,Y)!==gr)continue; const r=e.y.find(x=>x[0]===yy); out.push({id:e.id,kind:'e',e,n:e.n,sch:e.s,a:e.a,gr,c:col,isP:!!e.P,pos:e.pos,t:e.t,b:e.b,ht:e.ht,wt:e.wt,h:r?amRowObj(e,r):null}); }
  return out; }
/* 스카우트 평가(우리 구단이 본 추정치만): 같은 화면 안에서 한 번만 계산한다 */
const amEstOf=x=>x.est||(x.est=x.kind==='e'?amEstU(x.e,G.user):amEstP(x.p,G.user));
/* Only a manual removal while automatic registration is on opts a prospect out.
   Save the choice per club. Drop departed prospects on the next manual edit.
   Schools and school members have string keys and never enter the automatic pool. */
function amAutoChoice(id,on){
  const tid=G.user;
  if(tid==null||G.unemp||typeof id!=='number')return;
  const previous=G.amAutoSkip?.[tid], skip=!on&&G.cfg?.amAuto;
  if(!previous&&!skip)return;
  const active=k=>G.amU?.L?.[k]||amFollowProspect(k);
  const next=(previous||[]).filter(k=>k!==id&&active(k));
  if(skip&&active(id))next.push(id);
  if(next.length){
    G.amAutoSkip=G.amAutoSkip||{};
    G.amAutoSkip[tid]=next;
  }else if(previous){
    delete G.amAutoSkip[tid];
    if(!Object.keys(G.amAutoSkip).length)delete G.amAutoSkip;
  }
}
function amUserFollow(id,on){
  const followed=amFollow(id,on);
  amAutoChoice(id,followed);
  return followed;
}
/* 대형 재목 자동 관심 등록(카페 11-19, 설정은 저장에 남고 기본은 꺼짐): 우리 스카우트 평가 등급이 '대형 재목'인 선수를 관심 목록에 넣는다.
   손으로 넣은 관심 선수가 밀려나지 않게 80명 상한 안에서만 넣고, 난수를 쓰지 않는다(평가는 결정적 해시). 넣은 수를 돌려준다 */
function amAutoFollow(){ if(!G.cfg||!G.cfg.amAuto||G.user==null||G.unemp)return 0;
  // Older slots can already have 80 manual picks on the draft board alone.
  const F=amFollowFix(G.user), skip=new Set(G.amAutoSkip?.[G.user]);
  if(F.length>=AM_FW_MAX)return 0;
  let n=0;
  for(const x of amProspectRows('all')){ if(F.length>=AM_FW_MAX)break; if(F.includes(x.id)||skip.has(x.id)||amTier(amEstOf(x)).t!==AM_TIERS[0][1])continue; amFollow(x.id,true); n++; }
  return n; }
function amPlyPage(y){ const f=UI.amF=Object.assign({gr:'h1',pg:'all',ar:'all',srt:'rec',p:0},UI.amF||{}); const yy=amRecYear(); const F=amFollowL(G.user);
  const t0=performance.now(); if(G.cfg&&G.cfg.amAuto)amAutoFollow();
  const L=amProspectRows(f.gr).filter(x=>(f.pg==='all'||amPg(x)===f.pg)&&(f.ar==='all'||x.a===f.ar)&&(f.srt!=='sl'||x.kind==='p'&&amSlump(x.p)));
  for(const x of L){ x.fol=F.includes(x.id); x.obs=amObsN(x.kind==='e'?x.e:x.p); x.rs=amRecScore(x.isP,x.h); }
  const est=amEstOf;
  const S0={rec:(a,b)=>b.rs-a.rs,est:(a,b)=>est(b).v-est(a).v,fol:(a,b)=>(b.fol-a.fol)||(b.obs-a.obs)||(b.rs-a.rs)}; S0.sl=S0.est; L.sort(S0[f.srt]||S0.rec);
  /* 쪽 나누기: 한 쪽 100명. 쪽 번호는 화면 상태(UI.amF.p)에만 둔다 */
  const N=L.length, pages=Math.max(1,Math.ceil(N/AM_PAGE)), pg=f.p=Math.min(Math.max(0,+f.p||0),pages-1), show=L.slice(pg*AM_PAGE,(pg+1)*AM_PAGE);
  const sel=(k,opts,l)=>`<select class="am-fsel" data-a="amF" aria-label="${l}">${opts.map(([v,t])=>`<option value="${k}:${v}"${f[k]===v?' selected':''}>${t}</option>`).join('')}</select>`; /* 12-03 owner (필터 네 줄이 표를 밀어냄): sort and region are selects beside the position chips */
  const chips=(k,opts)=>`<div class="chips">${opts.map(([v,l])=>`<button data-a="amF" data-v="${k}:${v}" class="${f[k]===v?'on':''}">${l}</button>`).join('')}</div>`;
  const pager=pages>1?`<nav class="am-pager" aria-label="목록 쪽"><button class="btn small" data-a="amF" data-v="p:${pg-1}" ${pg>0?'':'disabled'} aria-label="이전 쪽">◀</button><span class="small">${pg*AM_PAGE+1}~${Math.min(N,(pg+1)*AM_PAGE)} / ${N}명</span><button class="btn small" data-a="amF" data-v="p:${pg+1}" ${pg<pages-1?'':'disabled'} aria-label="다음 쪽">▶</button>${pages<=12?`<div class="chips am-pgs">${Array.from({length:pages},(_,i)=>`<button data-a="amF" data-v="p:${i}" class="${i===pg?'on':''}">${i+1}</button>`).join('')}</div>`:''}</nav>`:'';
  const senior=f.gr==='h3'||f.gr==='c4';
  const row=x=>{ const T=amTier(est(x)); return `<tr><td><button class="am-star${x.fol?' on':''}" data-a="amFollow" data-v="${x.id}" title="관심 선수" aria-label="관심 선수" aria-pressed="${!!x.fol}">${x.fol?'★':'☆'}</button> ${amLnkP(x)}<small class="block">${esc(amPosT(x))} · ${esc(x.t||'')}투${esc(x.b||'')}타 · ${x.ht||'-'}cm ${x.wt||'-'}kg</small></td><td>${hs4SchoolLine(x.p)?esc(hs4SchoolLine(x.p)):amLnkS(x.sch)}<small class="block">${esc(x.a||'')}${f.gr==='all'?` · ${x.c?'대':'고'}${x.gr}`:''}</small></td><td class="am-rec">${amRecLine(x.isP,x.h)}${x.kind==='p'?amSlTag(x.p):''}<small class="block">${amTrendHtml(x.kind==='e'?x.e:x.p,x.isP,!!x.c)}</small>${x.kind==='p'&&amSlHint(x.p)?`<small class="block">스카우트: ${esc(amSlHint(x.p))}</small>`:''}</td><td><span class="pill">${esc(T.t)}</span><small class="block">${T.lo===T.hi?esc(T.w):`${esc(T.lo)}~${esc(T.hi)} · ${esc(T.w)}`}${x.obs?` · 관찰 ${x.obs}회`:''}</small></td></tr>`; };
  const auto=!!(G.cfg&&G.cfg.amAuto);
  const list=`<section class="card am-plist candidate-list"><div class="row between wrapr"><h2 class="sec">선수 목록 · ${esc((AM_GRS.find(g=>g[0]===f.gr)||[,''])[1])}</h2><span class="small muted">${N}명${pages>1?` · ${pg+1}/${pages}쪽`:''} · ${yy} 기록</span></div>
    <div class="am-pfilt">${chips('gr',AM_GRS)}${chips('pg',AM_PGS)}${sel('srt',[['rec','기록순'],['est','스카우트 평가순'],['fol','관심순'],['sl','졸업반 부진']],'정렬')}${sel('ar',[['all','전 권역'],...AREA.map(a=>[a.k,a.k])],'권역')}<label class="am-auto small" title="우리 스카우트 평가가 '대형 재목'인 선수를 관심 목록(80명 상한 안)에 자동으로 넣습니다. 손으로 넣은 관심 선수는 밀어내지 않습니다. 자동 등록 중 직접 해제한 선수는 다시 관심을 표시할 때까지 자동 등록하지 않습니다."><input type="checkbox" data-a="amAuto" ${auto?'checked':''}> 대형 재목 자동 관심 등록</label></div>
    <div class="tw am-pscroll"><table class="sqt candidate-table am-ptable"><thead><tr><th>선수</th><th>학교</th><th>${yy} 기록 · 학년별</th><th>스카우트 평가</th></tr></thead><tbody>${show.map(row).join('')||`<tr><td colspan="4" class="small muted">${f.srt==='sl'?'졸업 학년 기록이 2학년보다 뚜렷이 나쁜 선수가 없습니다. 두 해 모두 40타석·15이닝 이상인 선수만 비교합니다.':'선수 없음'}</td></tr>`}</tbody></table></div>${pager}
    <p class="small muted">${senior?'졸업 학년은 드래프트 보드와 같은 평가입니다.':'저학년 능력은 등급·범위로 표시합니다. 졸업까지 오래 남을수록 추정 범위가 넓습니다.'} 관심 선수는 졸업 학년에 드래프트 관심 목록으로 이어집니다.</p></section>`;
  UI._amPlyMs=performance.now()-t0; /* 화면 점검용: 목록을 만드는 데 걸린 시간 */
  const fl=F.filter(id=>typeof id==='number').map(id=>{ const e=amPipe().L[id]; if(e)return {id,n:e.n,sch:e.s,gr:amGrade(e,G.year),c:e.c,kind:'e',o:e}; const p=G.players[id]; return p&&p.prospect?{id,n:p.name,sch:p.school||'',gr:p.college?4:3,c:p.college,kind:'p',o:p}:null; }).filter(Boolean).sort((a,b)=>b.gr-a.gr);
  const sg=amSuggest(y,amClubRegs(G.user),6,G.user).filter(x=>!F.includes(x.id));
  const side=`<aside class="am-pside">${csec(`관심 선수 ${fl.length}`,fl.length?fl.map(x=>`<p class="small">${amLnkP(x)} · ${amLnkS(x.sch)} ${x.c?'대':'고'}${x.gr} <span class="muted">${esc(amObsTxt(x.o))}</span> <button class="btn small am-fb" data-a="amFollow" data-v="${x.id}">해제</button></p>`).join(''):'<p class="small muted">관심 선수로 두면 그 선수 경기를 스카우트가 챙겨 봅니다.</p>')}
    ${csec('스카우트 추천',sg.length?sg.map(x=>`<p class="small">${amLnkP(x)} · ${amLnkS(x.sch)} ${x.gr}학년 · ${x.isP?`ERA ${(x.row.er*27/Math.max(1,x.row.outs)).toFixed(2)}`:`OPS ${fmt3(bRate(x.row).ops)}`} <button class="btn small am-fb" data-a="amFollow" data-v="${x.id}">관심</button></p>`).join(''):'<p class="small muted">눈에 띄는 기록 없음</p>')}
    ${csec(`${y} 고교 학년별 1위`,`<div class="seg am-seg">${[1,2,3].map(g=>`<button class="${(UI.amGr||1)===g?'on':''}" data-a="amGr" data-v="${g}">${g}학년</button>`).join('')}</div>${amLeadTbl(y,'hs',UI.amGr||1,['avg','hr','era','so'],'am-g2')}`)}</aside>`;
  return `<div class="am-ply">${list}${side}</div>`; }
/* 학교 선수단: 학년별 전체(드래프트 관심권 + 일반 부원). 저학년은 능력 수치 없이 기록만 */
function amRosterEnt(n,col,Ss,yy){ const Y=G.year, nG=col?4:3, lvl=col?'col':'hs', ent=[];
  for(const e of Object.values(amPipe().L))if(e.s===n){ const r=e.y.find(x=>x[0]===yy); ent.push({id:e.id,n:e.n,kind:'e',gr:amGrade(e,Y),isP:!!e.P,pos:e.pos,ht:e.ht,h:r?amRowObj(e,r):null,key:1}); }
  for(const p of Object.values(G.players))if(p.prospect&&p.school===n&&p.team==null&&!p.ovsRet)ent.push({id:p.id,n:p.name,kind:'p',gr:nG,isP:!!p.isP,pos:p.pos,ht:p.ht,h:(p.amY||[]).find(r=>r.y===yy&&!r.syn),key:1});
  const fs=Ss&&Ss.y===yy?Ss:G.amLp&&G.amLp.y===yy?G.amLp:null;
  for(const f of amFill(n,Y,lvl,amLvOf(n)))ent.push({id:f.id,n:f.n,kind:'f',gr:f.gr,isP:f.isP,pos:f.pos,ht:f.ht,h:amFRow(n,f.ey,f.isP,f.i,yy),key:amFollowing(G.user,f.id)?1:0}); /* 부원도 눌러 기록·평가를 본다 */
  // Use the official lineup even before the first graduating class exists.
  if(col){
    const team=amRosters(Y)[n], registered=new Set(team?[...team.B,...team.P].map(u=>u.id):[]);
    return {ent:ent.filter(x=>registered.has(x.id)),nG};
  }
  return {ent,nG}; }
function amRosterHtml(n,col,Ss,yy){ const {ent,nG}=amRosterEnt(n,col,Ss,yy);
  return Array.from({length:nG},(_,i)=>nG-i).map(g=>{ const R0=ent.filter(x=>x.gr===g).sort((a,b)=>(b.key||0)-(a.key||0)||(a.isP-b.isP)||a.n.localeCompare(b.n)); if(!R0.length)return '';
    return `<h4 class="small">${g}학년 ${R0.length}명${g===nG?' · 올해 드래프트 후보':''}</h4><div class="am-roster"><table class="am-lt"><tbody>${R0.map(x=>`<tr><td><div class="am-rn">${amAv(x,n,col)}${amLnkP(x)}${x.key&&x.kind!=='f'?' <span class="pill">관심권</span>':x.key?' <span class="pill">관심</span>':''}</div></td><td class="small">${esc(amPosT(x))}</td><td class="small num">${x.ht||'-'}cm</td><td class="small am-rl">${amRecLine(x.isP,x.h)}</td></tr>`).join('')}</tbody></table></div>`; }).join(''); }
Object.assign(A,{ amF(v){ const [k,x]=String(v).split(':'); UI.amF=Object.assign({gr:'h1',pg:'all',ar:'all',srt:'rec',p:0},UI.amF||{},{[k]:k==='p'?+x||0:x}); if(k!=='p')UI.amF.p=0; render(); }, /* 조건을 바꾸면 첫 쪽으로 */
  amAuto(){ G.cfg=G.cfg||{}; G.cfg.amAuto=!G.cfg.amAuto; const n=G.cfg.amAuto?amAutoFollow():0; toast(G.cfg.amAuto?`대형 재목 자동 관심 등록을 켰습니다${n?` · ${n}명 추가`:''}.`:'대형 재목 자동 관심 등록을 껐습니다. 관심 목록은 그대로 둡니다.'); save(); render(); } });

/* ---------- 고교리그 활성화(owner 12-01, 13d_hs_buzz): 고교 스코어 줄 · 전국 랭킹 ---------- */
function amHsStrip(S){ try{ if(!S||!S.res)return ''; const SL=G.schools||{}, by={};
  for(const n in S.res){ if(!SL[n])continue; for(const x of S.res[n]){ const [d,op,rs,ra,tag,inn]=x; const k=d+':'+[n,op].sort().join('|'); if(by[k])continue; by[k]={d,a:n,b:op,ra:rs,rb:ra,tag,inn}; } }
  const G0=Object.values(by); if(!G0.length)return ''; const days=[...new Set(G0.map(g=>g.d))].sort((a,b)=>a-b); let d=UI.amD; if(d==null||!days.includes(d))d=days[days.length-1]; const i=days.indexOf(d);
  const tn=k=>((AM_TOURS().find(t=>t.k===k)||{}).n)||'주말리그', fav=new Set(amFavSchools());
  const L=G0.filter(g=>g.d===d).sort((x,y)=>(fav.has(y.a)||fav.has(y.b))-(fav.has(x.a)||fav.has(x.b))||(x.tag?0:1)-(y.tag?0:1));
  const row=(n,s,o)=>`<span class="ls-t${s>o?' w':''}"><i><button class="lnk" data-a="amSch" data-v="${esc(n)}">${esc(n)}</button></i><b>${s}</b></span>`;
  const cards=L.map(g=>`<div class="ls-g${fav.has(g.a)||fav.has(g.b)?' me':''}"><em>${esc(tn(g.tag))}${g.inn&&g.inn<9?` · ${g.inn}회 콜드`:g.inn>9?` · ${g.inn}회`:''}</em>${row(g.a,g.ra,g.rb)}${row(g.b,g.rb,g.ra)}</div>`).join('');
  const nav=`<div class="ls-nav"><button class="btn small" data-a="amD" data-v="${days[i-1]??''}"${i>0?'':' disabled'}>‹</button><b>${dsh(d)}</b><button class="btn small" data-a="amD" data-v="${days[i+1]??''}"${i<days.length-1?'':' disabled'}>›</button></div>`;
  return `<div class="ls-strip am-strip">${nav}<div class="ls-list">${cards}</div></div>`; }catch(e){ return ''; } }
function amRankBox(S){ if(!S||S.y!==G.year)return ''; const L=amRankCalc(S).slice(0,10); if(!L.length||!L.some(x=>x.gp))return ''; const R0=G.amRk&&G.amRk.y===S.y?G.amRk:null, fav=new Set(amFavSchools());
  const mv=(n,i)=>{ if(!R0||!R0.prev||!Object.keys(R0.prev).length)return ''; const p=R0.prev[n]; if(p==null)return '<span class="am-rk-mv new">new</span>'; const dlt=p-(i+1); return dlt>0?`<span class="am-rk-mv up">▲${dlt}</span>`:dlt<0?`<span class="am-rk-mv dn">▼${-dlt}</span>`:'<span class="am-rk-mv">-</span>'; };
  return csec(`전국 고교 랭킹 ${hiI('주말리그 승패와 전국대회 승리·우승으로 매깁니다. 화살표는 지난주 월요일 순위와 비교입니다. ☆로 둔 관심 학교는 굵게 표시하고, 매주 월요일 지난 7일 경기 결과를 메일로 받습니다.')}`,
    `<table class="am-lt am-rk"><tbody>${L.map((x,i)=>`<tr class="${fav.has(x.n)?'fav':''}"><td class="num">${i+1}</td><td>${mv(x.n,i)}</td><td style="text-align:left">${amLnkS(x.n)}</td><td class="num">${x.w}-${x.l}${x.d?'-'+x.d:''}</td><td class="small">${x.ch?`우승 ${x.ch}`:x.tw?`대회 ${x.tw}승`:''}</td></tr>`).join('')}</tbody></table>`); }
Object.assign(A,{ amD(v){ if(v==='')return; UI.amD=+v; render(); } });

/* 1·2학년(저학년)·부원 능력치 카드(owner 12-02 "고교 선수들도 우리 선수처럼 능력치표"): 세부 능력을 100점 척도로, 스카우트가 아는 만큼 범위로 보인다.
   범위 폭은 잠재력 추정 오차(amEstU sd: 관찰·정보망·남은 학년)를 따른다. 값은 선수·연도 해시로 고정(난수 없음, 열 때마다 같다). 3학년(드래프트 후보)은 원래 선수 화면 */
const amRg=(a,b)=>a>=b?String(a>=99?'99+':a):a+'~'+(b>=99?'99+':b);
function amAbilCard(e){ if(!e||!e.r)return ''; let est={v:e.pot||40,sd:9}; try{ est=amEstU(e,G.user); }catch(x){} const Y=G.year, C=AMC[e.c?'col':'hs'], own=typeof hsDir==='function'&&hsDir()&&!e.c&&hsDir().n===e.s, sd=own?0:Math.max(1.2,(est.sd||9)*.5); /* owner 12-04: 운영 이사 sees his own school's players exactly */
  /* 고교 척도(아마 경기와 같은 식: 50 = 그 무대 평균, 13_amateur_league amUnit). 프로 100점 척도로는 고교생이 모두 바닥에 붙는다 */
  const gr0=amGrade(e,Y), top0=e.c?4:3, pen=gr0<top0&&C.yg?Math.pow(top0-gr0,C.ygp||1)*C.yg:0; /* 저학년 경기 경험 감점(amUnit과 같은 식): 지금 값에만 */ const am=(x,now)=>Math.round(Math.max(10,Math.min(99,50+(x-C.m)*C.s-(now?pen:0)))), grow=(e.gp||[]).reduce((a,b)=>a+(b||0),0);
  const K=e.P?['stf','ctl','sta']:['con','pow','eye','spd','def'], L=typeof OVS_TOOLN!=='undefined'?OVS_TOOLN:{};
  const row=k=>{ const t=e.r[k]; if(t==null)return ''; const c=t+hn('amab'+k+':'+G.user+':'+Y,e.id)*sd*.6, lo=am(c-sd*.7,1), hi=am(c+sd*.7,1), gl=am(c+grow-(own?3:sd)), gh=am(c+grow+(own?3:sd)), w=x=>Math.max(1,Math.min(99,x)), one=hi-lo<=1;
    return `<div class="amab-r"><span>${esc(L[k]||k)}</span><div class="amab-bar" title="졸업 때 예상 ${gl}~${gh}"><i class="amab-grw" style="left:${w(gl)}%;width:${Math.max(1,w(gh)-w(gl))}%"></i><i class="amab-rng" style="left:${w(lo)}%;width:${Math.max(2,w(hi)-w(lo))}%"></i><i class="amab-avg" style="left:50%"></i></div><b>${amRg(lo,hi)}</b><small>${amRg(gl,gh)}</small></div>`; };
  const ov=amOvr(!!e.P,e.r)+hn('amab-ov:'+G.user+':'+Y,e.id)*sd*.5, gr=amGrade(e,Y), top=e.c?4:3;
  const head=`<div class="amab-h"><div><span>${own?'지금 종합':'지금 종합(추정)'}</span><b>${amRg(am(ov-sd*.6,1),am(ov+sd*.6,1))}</b></div><div><span>졸업 때 예상</span><b>${amRg(am(ov+grow-(own?3:sd)),am(ov+grow+(own?3:sd)))}</b></div><div><span>잠재력 평가</span><b>${esc(amWord(e))}</b></div>${e.c?'':`<div><span>별 ${hiI(HSST_TIP)}</span><b>${hsStars(e)}</b></div>`}<div><span>${gr>top?'졸업':gr+'학년'}</span><b>${e.gy} 드래프트</b></div></div>`;
  return csec(`세부 능력 <small class="muted">${e.c?'대학':'고교'} 기준 · 50 = 평균${own?' · 우리 학교(정확한 값)':''}</small> ${hiI((e.c?'대학':'고교')+' 경기 기준 척도입니다(50 = 그 무대 평균, 프로 1군 척도와 다릅니다). 파란 막대는 지금 능력, 옅은 막대와 오른쪽 작은 숫자는 졸업 때 예상입니다. 스카우트가 직접 보거나 관찰이 쌓이면 범위가 좁아지고, 졸업까지 남은 해가 많을수록 넓습니다. 세로 선은 평균(50)입니다.')}`,head+`<div class="amab"><div class="amab-r amab-k"><span></span><span></span><b>지금</b><small>졸업 때</small></div>${K.map(row).join('')}</div>`); }

/* owner 12-04 ("요약정보가 허접하네"): a real summary from data already in the save (read-only, no RNG): our watch list, the best draft-year prospects, the national tournaments */
function amSumRow(x,i){ const T=amTier(amEstOf(x)); return `<tr><td class="n">${i+1}</td><td>${amLnkP(x)}<small class="block">${esc(amPosT(x))}</small></td><td>${amLnkS(x.sch)}<small class="block">${x.c?'대':'고'}${x.gr}</small></td><td><span class="pill">${esc(T.t)}</span></td></tr>`; }
function amSumMid(S,y){ try{ const F=new Set(((G.amFw||{})[G.user]||[]).map(String)), all=amProspectRows('all'); /* read-only: amFollowL would create the list */
  const mine=all.filter(x=>F.has(String(x.id))).sort((a,b)=>amEstOf(b).v-amEstOf(a).v).slice(0,6);
  const top=all.filter(x=>x.c?x.gr>=4:x.gr>=3).sort((a,b)=>amEstOf(b).v-amEstOf(a).v).slice(0,Math.max(6,Math.min(14,Math.floor(((typeof innerHeight==='number'?innerHeight:768)-420)/50)+3)));
  const tbl=L=>`<table class="am-lt am-sumt"><tbody>${L.map(amSumRow).join('')}</tbody></table>`;
  const w=csec(`우리 관심 선수 ${F.size}명`,mine.length?tbl(mine):`<p class="small muted">관심 선수가 없습니다. <button class="lnk" data-a="itab" data-v="amhub:ply">유망주에서 고르기 ›</button></p>`);
  const t=csec('올해 졸업반 유망주',top.length?tbl(top)+'<p class="small muted">우리 스카우트 평가순 · 고3·대4</p>':'<p class="small muted">아직 평가된 선수가 없습니다.</p>');
  return `<div class="am-sum-m">${w}${t}</div>`; }catch(e){ console.error(e); return ''; } }
function amSumTours(S){ if(!S||!S.tour)return ''; try{ const L=AM_TOURS().map(t=>{ const T=S.tour[t.k]; return `<tr><td>${esc(t.n)}</td><td class="small">${T&&T.ch?`우승 ${amLnkS(T.ch)}`:T?`진행 중 · ${T.cur?T.cur.filter(Boolean).length:''}개교 남음`:`${t.a[0]}월 ${t.a[1]}일 시작`}</td></tr>`; }).join('');
  return csec('전국대회',`<table class="am-lt am-sumt"><tbody>${L}</tbody></table>`); }catch(e){ return ''; } }
