/* ---------- 리그 탭 ---------- */
/* 예전 하위 탭 이름 → 지금 자리 */
function lsegFix(s){ if(s==='board'||!s)return 'stand'; if(s==='sched'){ UI.it=UI.it||{}; UI.it.sres='cal'; return 'score'; } if(s==='games')return 'score'; if(s==='lead')return 'rec'; return s; }
function leagueView(){ UI.lseg=lsegFix(UI.lseg); UI.lseg=ALIAS.league[UI.lseg]||UI.lseg; if(!SUBS.league.some(x=>x[0]===UI.lseg))UI.lseg='stand';
  const s=UI.lseg;
  return (s!=='am'&&(G.patchLeagueName||patchImage('league'))?'<p class="row lg-id">'+(patchImage('league')?'<img width="36" height="36" alt="" src="'+esc(patchImage('league'))+'">':'')+'<b>'+esc(G.patchLeagueName||'리그')+'</b></p>':'') /* cafe 12-16: a <p> stays a header line; as a <div> workspaceFit (51) made it the first PC panel, an empty half-screen box beside every league page. 고교·대학 is not the pro league: no name line there */+subTabs('league')+(s==='stand'||s==='score'?lgStrip():'')+mergedBody('league',s,{feat:featView,retp:retiredView,abroad:abroadView,hist:histView,stand:standView,score:scoreHub,wire:wireView,world:worldNewsView,teams:teamsView,rec:recView,dist:distView,tdata:teamDataView,fanrank:leagueFanView,gg:ggNomineesView,players:playerDirectory.view,lrep:lrView,park:parkView,assoc:assocView,kpa:kpaView,ovb:lgbOverseasView,hsb:lgbSchoolView,city:cityView,asg:asgHubView,fut:futHubView,nt:ntView,am:()=>`<div class="ws-scroll lg-am-scroll" tabindex="0">${amHubPage()}</div>`,ovs:ovlView}); /* 고교·대학(사용자 11-21): 스카우트 화면의 아마추어 야구를 리그 탭에서도 리그처럼 본다 */
}
/* 리그 스코어 줄(owner 12-01, 농구 FM류 리그 홈 참고): 최근 경기일 점수 + 오늘 예정 경기. 우리 경기 강조, 누르면 박스스코어. 날짜는 ‹ › 로 */
function lgStrip(){ try{ const days=[...new Set(G.teams.flatMap(t=>tlOf(t.id).map(x=>x[5])))].sort((a,b)=>a-b); const today=(typeof dayGames==='function'?dayGames(G.day):[]).filter(x=>x[0]!=null&&x[1]!=null);
  if(!days.length&&!today.length)return ''; let d=UI.lsd; if(d==null||!days.includes(d))d=days[days.length-1]; const i=days.indexOf(d);
  const gs=[]; if(d!=null)for(const t of G.teams)for(const x of tlOf(t.id))if(x[5]===d&&x[3]===1)gs.push({h:t.id,a:x[4],hs:x[1],as:x[2]});
  const res=gs.map(s=>{ const gi=G.games.findIndex(g=>g.day===d&&g.home===s.h&&g.away===s.a), me=s.h===G.user||s.a===G.user; const r=(tid,a,b)=>`<span class="ls-t${a>b?' w':''}">${badge(tid,14)}<i>${esc(tshort(tid))}</i><b>${a}</b></span>`;
    return `<div class="ls-g${me?' me':''}"${gi>=0?` data-a="openGame" data-v="${gi}" role="button" tabindex="0" title="박스스코어 보기"`:''}><em>종료</em>${r(s.a,s.as,s.hs)}${r(s.h,s.hs,s.as)}</div>`; }).join('');
  const done=days.includes(G.day), up=done?'':today.map(([h,a])=>{ const me=h===G.user||a===G.user; return `<div class="ls-g up${me?' me':''}"><em>오늘</em><span class="ls-t">${badge(a,14)}<i>${esc(tshort(a))}</i></span><span class="ls-t">${badge(h,14)}<i>${esc(tshort(h))}</i></span></div>`; }).join('');
  const nav=`<div class="ls-nav"><button class="btn small" data-a="lsDay" data-v="${days[i-1]??''}"${i>0?'':' disabled'}>‹</button><b>${d!=null?dsh(d):'-'}</b><button class="btn small" data-a="lsDay" data-v="${days[i+1]??''}"${i>=0&&i<days.length-1?'':' disabled'}>›</button></div>`;
  return `<div class="ls-strip">${nav}<div class="ls-list">${res}${d===days[days.length-1]?up:''}</div></div>`; }catch(e){ return ''; } }
/* 리그 분포(FM식 산점도): 같은 시즌·같은 군 기록으로 두 지표를 함께. 리그 선수는 회색, 우리 선수는 강조와 이름. 기록에 있는 지표만 쓰고 숨은 능력은 쓰지 않는다 */
/* ===== 리그 분포(선수 산점도): 가로·세로 지표를 따로 고르고(같은 지표 금지), 포지션·최소 표본으로 비교 집단을 좁힌다.
   기본 차트(DS_AX)는 자주 쓰는 조합을 한 번에 고르는 바로가기. 점선은 표시된 선수의 산술 평균(리그 공식 합산 기록과 다름).
   축은 실제 최소~최대(이상치 포함)로 잡아 점을 가장자리로 붙이지 않는다. 연봉은 그 시즌 연봉(salOfY), 기록 없는 선수는 0으로 채우지 않고 빼고 안내한다 */
const DS_AX={B:[['obp_slg','출루와 장타'],['bb_k','볼넷과 삼진'],['sal_war','연봉과 성과']],P:[['bb9_k9','삼진과 볼넷'],['era_whip','실점과 출루 허용'],['sal_war','연봉과 성과']]};
const DS_M={B:['avg','obp','slg','ops','hr','sb','bb','k','pa','sal','war'],P:['era','whip','k9','bb9','hr9','ip','sal','war']};
const DS_L={avg:'타율',obp:'출루율',slg:'장타율',ops:'OPS',hr:'홈런',sb:'도루',bb:'볼넷%',k:'삼진%',pa:'타석',sal:'연봉',war:'WAR',bb9:'BB/9',k9:'K/9',era:'ERA',whip:'WHIP',hr9:'HR/9',ip:'이닝'};
const DS_LOW={era:1,whip:1,bb9:1,hr9:1,k:1}; /* 낮을수록 좋은 지표(축 방향은 그대로, 설명만 붙인다) */
function dsVal(p,h,k,y){ if(k==='sal')return p.arch?null:salOfY(p,y==null?statY():y); /* 보관 기록엔 연봉이 없다: 0으로 그리지 않는다 */ if(k==='war')return wOf(h,p);
  if(p.isP){ if(!h.outs)return k==='ip'?0:null; const r=pRate(h); return {bb9:r.bb9,k9:r.k9,era:r.era,whip:r.whip,hr9:h.hr*27/h.outs,ip:h.outs/3}[k]; }
  if(k==='pa')return h.pa||0; if(k==='hr')return h.hr||0; if(k==='sb')return h.sb||0; if(!h.pa)return null; const r=bRate(h); return {avg:r.avg,obp:r.obp,slg:r.slg,ops:r.ops,bb:h.bb/h.pa*100,k:h.so/h.pa*100}[k]; }
function dsFmt(k,v){ return v==null?'-':k==='sal'?money(v):['avg','obp','slg','ops'].includes(k)?fmt3(v):k==='bb'||k==='k'?v.toFixed(1)+'%':k==='war'?(Math.abs(v)<.05?0:v).toFixed(1):k==='ip'?ipStr(Math.round(v*3)):['hr','sb','pa'].includes(k)?String(Math.round(v)):v.toFixed(2); }
function dsAxes(g){ const pre=(DS_AX[g].find(x=>x[0]===UI.dsAx)||DS_AX[g][0])[0].split('_'); const M=DS_M[g]; let kx=M.includes(UI.dsX)?UI.dsX:pre[0], ky=M.includes(UI.dsYk)?UI.dsYk:pre[1];
  if(kx===ky)ky=pre[1]!==kx?pre[1]:M.find(k=>k!==kx); return [kx,ky]; }
const DS_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
/* 내 차트: 설정만 저장 슬롯(G.dsCharts)에 남긴다(선수 목록·좌표·성적은 저장하지 않고 열 때마다 최신 기록으로 다시 그림). 최대 20개, 최근 사용 순 */
function dsCfg(){ const g=UI.dsG==='P'?'P':'B'; const [x,y]=dsAxes(g); const mins=g==='P'?[0,10,30,60,100]:[0,50,100,200,400]; const min=UI.dsMin!=null&&mins.includes(+UI.dsMin)?+UI.dsMin:(g==='P'?30:100);
  return {g,x,y,pos:UI.dsPos||null,min,lv:UI.dsLv==='퓨처스'?'퓨처스':'1군',sea:UI.dsY==='prev'?'prev':null}; } /* 시즌은 이번·지난 시즌(상대값)으로 남긴다. 옛 차트는 sea가 없어 이번 시즌 */
function dsSame(a,b){ return a&&b&&['g','x','y','pos','min','lv','sea'].every(k=>(a[k]??null)===(b[k]??null)); }
function dsMine(){ const L=(G.dsCharts||[]).slice().sort((a,b)=>(b.used||0)-(a.used||0)); const curId=UI.dsCurG===G?UI.dsCur:null; /* 슬롯마다 차트 번호가 c1부터라 다른 세이브에서 고른 번호를 쓰지 않는다(검수 11-09zg) */ const cur=L.find(c=>c.id===curId); const mod=cur&&!dsSame(cur,dsCfg());
  return `<div class="ds-mine"><div class="row wrapr" style="gap:6px"><span class="small muted">내 차트</span>${L.length?L.map(c=>`<span class="chip-x"><button data-a="dsLoad" data-v="${esc(c.id)}" class="tc-i${c.id===curId?' on':''}">${esc(c.name)}${c.id===curId&&mod?' · 변경됨':''}</button><button class="tc-i" data-a="dsDel" data-v="${esc(c.id)}" aria-label="${esc(c.name)} 삭제">×</button></span>`).join(''):'<span class="small muted">아직 없음</span>'}</div>
    ${UI.dsOver?`<p class="small warn">'${esc(UI.dsOver)}' 이름이 이미 있습니다. <button class="tc-i go" data-a="dsSave" data-v="over">덮어쓰기</button> <button class="tc-i" data-a="dsOverNo">다른 이름으로</button></p>`:''}
    ${UI.dsSaveOn||UI.dsOver?`<div class="row" style="gap:6px;margin-top:6px"><input type="text" id="dsName" maxlength="30" placeholder="차트 이름" aria-label="차트 이름" style="flex:1;min-width:120px"><button class="tc-i go" data-a="dsSave">저장</button><button class="tc-i" data-a="dsSaveOpen">취소</button></div>`:`<button class="tc-i" data-a="dsSaveOpen">＋ 내 차트 저장</button>`}</div>`; }
function distView(){ const g=UI.dsG==='P'?'P':'B'; const [kx,ky]=dsAxes(g); const lv=UI.dsLv==='퓨처스'?'퓨처스':'1군'; const y=UI.dsY==='prev'?statY()-1:statY();
  const mins=g==='P'?[0,10,30,60,100]:[0,50,100,200,400]; const mn=UI.dsMin!=null&&mins.includes(+UI.dsMin)?+UI.dsMin:(g==='P'?30:100); const watch=new Set([...(G.shortlist||[]),...((G.pwatch||[]).map(x=>x&&x.id!=null?x.id:x))]);
  const posF=g==='B'&&DS_POS.includes(UI.dsPos)?UI.dsPos:null, roleF=g==='P'&&(UI.dsPos==='SP'||UI.dsPos==='RP')?UI.dsPos:null;
  const pts=[]; let miss=0; const arc=lv==='1군'?Object.keys(G.arch||{}).filter(id=>!G.players[id]).map(id=>archP(G.arch[id])):[]; /* 리그를 떠난 선수의 그 시즌 1군 기록도 기록표처럼 넣는다(검수 11-09zg) */ for(const p of [...Object.values(G.players),...arc]){ if(!!p.isP!==(g==='P'))continue; const h=seasonTotal(p,y,lv); if(!h)continue; const n=g==='P'?(h.outs||0)/3:(h.pa||0); if(n<mn)continue;
    if(posF&&p.pos!==posF)continue; if(roleF&&(roleF==='SP')!==isSPr(p))continue;
    const vx=dsVal(p,h,kx,y), vy=dsVal(p,h,ky,y); if(vx==null||vy==null||!isFinite(vx)||!isFinite(vy)){ miss++; continue; } pts.push({p,vx,vy,n,me:p.team===G.user,w:watch.has(p.id)}); }
    const pre=DS_AX[g].find(x=>{ const [a,b]=x[0].split('_'); return a===kx&&b===ky; });
  const dsSumTxt=`${y} · ${lv==='1군'?'1군':'2군'} · ${DS_L[kx]} × ${DS_L[ky]} · ${posF?(POSK[posF]||posF):roleF?(roleF==='SP'?'선발':'불펜'):'전체'} · ${mn}${g==='P'?'이닝':'타석'}+ <span class="muted">(설정 바꾸기)</span>`; /* 휴대폰은 설정을 한 줄 요약으로 접는다(리뷰 2026-11-01) */
  const ctl=`<div class="row wrapr ds-ctl"><div class="seg sm"><button data-a="dsSet" data-v="G:B" class="${g==='B'?'on':''}">타자</button><button data-a="dsSet" data-v="G:P" class="${g==='P'?'on':''}">투수</button></div>
<div class="chips ds-pre" role="group" aria-label="기본 차트"><span class="small muted">기본 차트</span>${DS_AX[g].map(([k,l])=>{ const [a,b]=k.split('_'); return `<button data-a="dsAx" data-v="${k}" class="${pre&&pre[0]===k?'on':''}" title="${DS_L[a]} × ${DS_L[b]}">${l}</button>`; }).join('')}${pre?'':'<span class="small muted">· 직접 고른 축</span>'}</div></div><details class="ds-set"${typeof innerWidth==='number'&&innerWidth>=980?' open':''}><summary class="ds-sum">${dsSumTxt}</summary><div class="row wrapr ds-ctl">
    <div class="ds-f"><span>가로축</span>${optRow('dsX',kx,DS_M[g].filter(k=>k!==ky).map(k=>[k,DS_L[k]]))}</div>
    <div class="ds-f"><span>세로축</span>${optRow('dsYk',ky,DS_M[g].filter(k=>k!==kx).map(k=>[k,DS_L[k]]))}</div>
    <div class="ds-f"><span>${g==='P'?'현재 보직':'현재 포지션'}</span>${optRow('dsPos',posF||roleF||'',[['','전체'],...(g==='P'?[['SP','선발'],['RP','불펜']]:DS_POS.map(k=>[k,POSK[k]||k]))])}</div>
    <div class="ds-f"><span>최소 ${g==='P'?'이닝':'타석'}</span>${optRow('dsMinS',mn,mins.map(v=>[v,v+(g==='P'?'이닝':'타석')+'+']))}</div>
    <div class="seg sm"><button data-a="dsSet" data-v="Y:cur" class="${UI.dsY!=='prev'?'on':''}">${statY()} 시즌</button><button data-a="dsSet" data-v="Y:prev" class="${UI.dsY==='prev'?'on':''}">${statY()-1} 시즌</button></div><div class="seg sm"><button data-a="dsSet" data-v="L:1군" class="${lv==='1군'?'on':''}">1군</button><button data-a="dsSet" data-v="L:퓨처스" class="${lv==='퓨처스'?'on':''}">2군</button></div></div></details>`;
  const missTxt=miss?` 두 지표 중 기록이 없는 ${miss}명은 빼고 그렸습니다${kx==='sal'||ky==='sal'?'(그 시즌 연봉 기록이 없는 선수 포함. 연봉 기록은 2026-11-01 업데이트부터 시즌마다 남깁니다)':''}.`:'';
  if(pts.length<2)return csec('리그 분포',ctl+dsMine()+`<p class="small muted">조건에 맞는 선수가 ${pts.length}명입니다.${missTxt}</p><button class="btn small" data-a="dsLoosen">조건 넓히기</button>`);
  const nar=typeof innerWidth==='number'&&innerWidth<600; const W=nar?400:560,H=nar?340:380,ml=nar?44:52,mr=nar?10:16,mt=14,mb=40; /* 휴대폰은 좌표 폭을 줄여 글자·점이 작아지지 않게 */ const ext=a=>{ let lo=Math.min(...a), hi=Math.max(...a); if(hi-lo<1e-9){ const d=Math.abs(lo)*.1||1; lo-=d; hi+=d; } const pad=(hi-lo)*.05; return [lo-pad,hi+pad]; };
  const [x0,x1]=ext(pts.map(d=>d.vx)), [y0,y1]=ext(pts.map(d=>d.vy)); const X=v=>ml+(v-x0)/(x1-x0)*(W-ml-mr), Yp=v=>H-mb-(v-y0)/(y1-y0)*(H-mt-mb);
  const ticks=(a,b)=>{ const st=(b-a)/4; return [0,1,2,3,4].map(i=>a+st*i); }; const avg=a=>a.reduce((s,v)=>s+v,0)/a.length; const mx=avg(pts.map(d=>d.vx)), my=avg(pts.map(d=>d.vy));
  const sel=pts.find(d=>d.p.id===UI.dsSel)||null;
  const mark=(d,cx,cy)=>d.w&&!d.me?(()=>{ const x=+cx, y=+cy, f=v=>v.toFixed(1); return `<path d="M${f(x)} ${f(y-6)} L${f(x+6)} ${f(y)} L${f(x)} ${f(y+6)} L${f(x-6)} ${f(y)} Z"></path>`; })():`<circle cx="${cx}" cy="${cy}" r="${d.me?5:4}"></circle>`;
  const dot=d=>{ const cx=X(d.vx).toFixed(1), cy=Yp(d.vy).toFixed(1); return `<g class="ds-p${d.me?' me':d.w?' w':''}${sel===d?' sel':''}" data-a="dsPick" data-v="${d.p.id}" data-x="${d.vx}" data-y="${d.vy}"><title>${esc(d.p.name)} · ${esc(d.p.team!=null?tshort(d.p.team):'소속 없음')} · ${DS_L[kx]} ${dsFmt(kx,d.vx)} · ${DS_L[ky]} ${dsFmt(ky,d.vy)} · ${g==='P'?ipStr(Math.round(d.n*3))+'이닝':d.n+'타석'}</title><circle cx="${cx}" cy="${cy}" r="${d.me?5:4}" class="pt"></circle>${d.w&&!d.me?mark(d,cx,cy):''}<circle class="hit" cx="${cx}" cy="${cy}" r="11"></circle>${sel===d||(d.me&&UI.dsNames)?`<text x="${(+cx+8).toFixed(1)}" y="${(+cy+4).toFixed(1)}">${esc(d.p.name)}</text>`:''}</g>`; };
  const order=[...pts.filter(d=>!d.me&&!d.w&&d!==sel),...pts.filter(d=>d.w&&!d.me&&d!==sel),...pts.filter(d=>d.me&&d!==sel),...(sel?[sel]:[])];
  const low=k=>DS_LOW[k]?' (낮을수록 좋음)':'';
  const svg=`<svg class="ds" viewBox="0 0 ${W} ${H}" role="img" aria-label="${DS_L[kx]}와 ${DS_L[ky]} 분포">
    ${ticks(x0,x1).map(v=>`<line class="gr" x1="${X(v)}" x2="${X(v)}" y1="${mt}" y2="${H-mb}"></line><text class="tk" x="${X(v)}" y="${H-mb+14}" text-anchor="middle">${dsFmt(kx,v)}</text>`).join('')}
    ${ticks(y0,y1).map(v=>`<line class="gr" x1="${ml}" x2="${W-mr}" y1="${Yp(v)}" y2="${Yp(v)}"></line><text class="tk" x="${ml-6}" y="${Yp(v)+4}" text-anchor="end">${dsFmt(ky,v)}</text>`).join('')}
    <line class="md" x1="${X(mx)}" x2="${X(mx)}" y1="${mt}" y2="${H-mb}"></line><line class="md" x1="${ml}" x2="${W-mr}" y1="${Yp(my)}" y2="${Yp(my)}"></line>
    <text class="al" x="${(ml+W-mr)/2}" y="${H-6}" text-anchor="middle">${DS_L[kx]}${low(kx)} →</text><text class="al" x="12" y="${(mt+H-mb)/2}" text-anchor="middle" transform="rotate(-90 12 ${(mt+H-mb)/2})">${DS_L[ky]}${low(ky)} →</text>
    ${order.map(dot).join('')}</svg>`;
  const mine=pts.filter(d=>d.me).sort((a,b)=>b.vy-a.vy);
  const dd=d=>Math.hypot(X(d.vx)-X(sel.vx),Yp(d.vy)-Yp(sel.vy)), near=sel?pts.filter(d=>d!==sel&&dd(d)<12).sort((a,b)=>dd(a)-dd(b)).slice(0,20):[]; /* 터치 영역 안에 겹친 선수: 좌표를 흩뜨리지 않고 목록으로 고른다 */
  const nearBox=near.length?`<div class="ds-near small"><span class="muted">가까운 선수 ${near.length}명</span> ${near.map(d=>`<button class="tc-i" data-a="dsPick" data-v="${d.p.id}">${esc(d.p.name)} · ${esc(d.p.team!=null?tshort(d.p.team):'-')} · ${dsFmt(kx,d.vx)} / ${dsFmt(ky,d.vy)}</button>`).join('')}</div>`:'';
  const cmp=UI.pcmp||[]; const selBox=sel?`<div class="ds-sel"><div class="row between"><b>${esc(sel.p.name)}</b><button class="tc-i" data-a="dsPick" data-v="${sel.p.id}" aria-label="선택 해제">×</button></div><p class="small">${esc(sel.p.team!=null?tshort(sel.p.team):'소속 없음')} · ${posLabel(sel.p)} · ${sel.p.age}세 · ${DS_L[kx]} <b>${dsFmt(kx,sel.vx)}</b> · ${DS_L[ky]} <b>${dsFmt(ky,sel.vy)}</b> · ${g==='P'?ipStr(Math.round(sel.n*3))+'이닝':sel.n+'타석'}</p><div class="row wrapr"><button class="btn small" data-a="player" data-v="${sel.p.id}">선수 정보</button><button class="btn small" data-a="dsCmp" data-v="${sel.p.id}">${cmp.includes(sel.p.id)?'비교에서 빼기':'비교에 담기'}</button>${cmp.length>=2?`<button class="btn small primary" data-a="dsCmpOpen">비교 보기(${cmp.length}명)</button>`:`<span class="small muted">${cmp.length?'한 명 더 담으면 비교할 수 있습니다':''}</span>`}</div>${nearBox}</div>`:`<p class="small muted">점을 누르면 아래에 기록 요약이 나옵니다. 겹친 점은 누른 뒤 '가까운 선수' 목록에서 고릅니다.</p>`;
  const basis=`<p class="small ds-basis">성적: ${y}시즌 ${lv==='1군'?'1군':'2군'} · 소속팀·포지션: 현재 기준 <label class="chk small"><input type="checkbox" data-a="dsNamesTg" ${UI.dsNames?'checked':''}> 우리 선수 이름 모두 표시</label></p>`;
  const leg=`<p class="small"><span class="ds-k"><i class="lg"></i>리그 선수 ${pts.length-mine.length}명</span> <span class="ds-k"><i class="me"></i>현재 우리 선수 ${mine.length}명</span> <span class="ds-k"><i class="w dia"></i>관심 선수(마름모)</span> · 점선은 표시 선수 평균(${DS_L[kx]} ${dsFmt(kx,mx)} · ${DS_L[ky]} ${dsFmt(ky,my)})</p>`;
  const mineT=`<div class="tw"><table class="sqt"><thead><tr><th>선수</th><th>${DS_L[kx]}</th><th>${DS_L[ky]}</th><th>${g==='P'?'이닝':'타석'}</th></tr></thead><tbody>${mine.map(d=>`<tr class="click" data-a="player" data-v="${d.p.id}"><td>${esc(d.p.name)}</td><td>${dsFmt(kx,d.vx)}</td><td>${dsFmt(ky,d.vy)}</td><td>${g==='P'?ipStr(Math.round(d.n*3)):d.n}</td></tr>`).join('')}</tbody></table></div>`;
  const foot=`<p class="small muted">${y} 시즌 ${lv==='1군'?'1군':'2군'} 기록, ${mn?(g==='P'?mn+'이닝':mn+'타석')+' 이상':'표본 제한 없음'}${posF?` · ${POSK[posF]||posF}`:roleF?` · ${roleF==='SP'?'선발':'불펜'}`:''}. ${missTxt} ${hiI('시즌 중 이적한 선수는 그 시즌 기록을 합친 점 하나로 그리고, 포지션·보직은 지금 기준입니다. 축은 실제 최소~최대 값이라 이상치도 그대로 보입니다. 기록에 남은 지표만 쓰고 순위·추천은 매기지 않습니다.')}</p>`;
  /* PC(FM식): 왼쪽 설정·내 차트, 가운데 산점도, 오른쪽 고른 선수와 우리 선수 표 */
  if(fmOn())return `<div class="fmx fmx-fit fmx-ds nolink ws-own">${fxBox('fxd-c',fxHead('차트 설정',`<span class="ds-sum">${dsSumTxt.replace(/ <span class="muted">.*$/,'')}</span>`),ctl.replace(/<details class="ds-set"[^>]*><summary[^>]*>[\s\S]*?<\/summary>/,'<div class="ds-set">').replace(/<\/details>$/,'</div>')+dsMine())}${fxBox('fxd-p',fxHead(`${DS_L[kx]} × ${DS_L[ky]}`,`${pts.length}명`),basis+`<div class="ds-w">${svg}</div>`+leg)}${fxBox('fxd-s',fxHead(sel?esc(sel.p.name):'우리 선수',sel?'고른 선수':`${mine.length}명 · ${DS_L[ky]} 순`),(sel?selBox:'')+mineT+`<h4>${DS_L[ky]} 상위 10명${low(ky)}</h4>`+[...pts].sort((a,b)=>DS_LOW[ky]?a.vy-b.vy:b.vy-a.vy).slice(0,10).map((d,i)=>`<button class="fx-rk${d.me?' me':''}" data-a="dsPick" data-v="${d.p.id}"><i>${i+1}</i><b>${esc(d.p.name)}</b><span>${d.p.team!=null?esc(tnick(d.p.team)):'-'}</span><em>${dsFmt(ky,d.vy)}</em></button>`).join('')+foot)}</div>`;
  return csec('리그 분포',ctl+basis+dsMine()+`<div class="ds-w">${svg}</div><p class="small"><span class="ds-k"><i class="lg"></i>리그 선수 ${pts.length-mine.length}명</span> <span class="ds-k"><i class="me"></i>현재 우리 선수 ${mine.length}명</span> <span class="ds-k"><i class="w dia"></i>관심 선수(마름모)</span> · 점선은 표시 선수 평균(${DS_L[kx]} ${dsFmt(kx,mx)} · ${DS_L[ky]} ${dsFmt(ky,my)})</p>${selBox}
    <details class="small"><summary>우리 선수 표</summary><div class="tw"><table class="sqt"><thead><tr><th>선수</th><th>${DS_L[kx]}</th><th>${DS_L[ky]}</th><th>${g==='P'?'이닝':'타석'}</th></tr></thead><tbody>${mine.map(d=>`<tr class="click" data-a="player" data-v="${d.p.id}"><td>${esc(d.p.name)}</td><td>${dsFmt(kx,d.vx)}</td><td>${dsFmt(ky,d.vy)}</td><td>${g==='P'?ipStr(Math.round(d.n*3)):d.n}</td></tr>`).join('')}</tbody></table></div></details>
    <p class="small muted">${y} 시즌 ${lv==='1군'?'1군':'2군'} 기록, ${mn?(g==='P'?mn+'이닝':mn+'타석')+' 이상':'표본 제한 없음'}${posF?` · ${POSK[posF]||posF}`:roleF?` · ${roleF==='SP'?'선발':'불펜'}`:''}. ${missTxt} ${hiI('시즌 중 이적한 선수는 그 시즌 기록을 합친 점 하나로 그리고, 포지션·보직은 지금 기준입니다. 축은 실제 최소~최대 값이라 이상치도 그대로 보입니다. 기록에 남은 지표만 쓰고 순위·추천은 매기지 않습니다.')}</p>`); }
/* ===== 구단 지표: 득점×실점, 피타고리안 기대 승률, 경기별 득실차와 최근 10경기 승률 (정규시즌 경기 기록 G.sea.tl) ===== */
/* 구단 산점도: 가로 좋은 지표(오른쪽이 많음), 세로 나쁜 지표(위가 적음). diag면 두 축을 같은 눈금으로 두고 대각선, avg면 리그 평균 점선, nick이면 이름표를 별칭만. 점을 누르면 구단 */
function tdScatter(P,o){ P=P.filter(p=>isFinite(p.x)&&isFinite(p.y)); /* 0경기 구단(0÷0)은 축 범위에 넣지 않고 뺀다(검수 11-09zg) */ const me=o.me??G.user; const W=o.W||560,H=o.H||360,ml=58,mr=o.mr??16,mt=14,mb=40, fx=o.fx||(v=>v.toFixed(2)), fy=o.fy||(v=>v.toFixed(2)), xs=P.map(p=>p.x), ys=P.map(p=>p.y);
  const rg=a=>{ const lo=Math.min(...a), hi=Math.max(...a), pd=(hi-lo||Math.abs(hi)||1)*.08; return [lo-pd,hi+pd]; };
  const [xl,xh]=o.diag?rg([...xs,...ys]):rg(xs), [yl,yh]=o.diag?[xl,xh]:rg(ys);
  const X=v=>ml+(v-xl)/(xh-xl)*(W-ml-mr), Y=v=>mt+(v-yl)/(yh-yl)*(H-mt-mb); /* 세로는 위쪽이 적다(위로 갈수록 좋음) */
  const t5=(a,b)=>[0,1,2,3,4].map(i=>a+(b-a)*i/4), ax=avg(xs), ay=avg(ys);
  return `<svg class="ds" viewBox="0 0 ${W} ${H}" role="img" aria-label="구단별 ${o.xl}과 ${o.yl}">
    ${t5(xl,xh).map(v=>`<line class="gr" x1="${X(v)}" x2="${X(v)}" y1="${mt}" y2="${H-mb}"></line><text class="tk" x="${X(v)}" y="${H-mb+14}" text-anchor="middle">${fx(v)}</text>`).join('')}${t5(yl,yh).map(v=>`<line class="gr" x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}"></line><text class="tk" x="${ml-6}" y="${Y(v)+4}" text-anchor="end">${fy(v)}</text>`).join('')}
    ${o.diag?`<line class="md" x1="${X(xl)}" y1="${Y(xl)}" x2="${X(xh)}" y2="${Y(xh)}"></line><text class="tk" x="${X(xh)-4}" y="${Y(xh)-6}" text-anchor="end">${o.diag}</text>`:''}${o.avg?`<line class="md" x1="${X(ax)}" x2="${X(ax)}" y1="${mt}" y2="${H-mb}"></line><line class="md" x1="${ml}" x2="${W-mr}" y1="${Y(ay)}" y2="${Y(ay)}"></line><text class="tk" x="${X(ax)+4}" y="${mt+10}">리그 평균</text>`:''}
    <text class="al" x="${(ml+W-mr)/2}" y="${H-6}" text-anchor="middle">${o.xl} →</text><text class="al" x="11" y="${(mt+H-mb)/2}" text-anchor="middle" transform="rotate(-90 11 ${(mt+H-mb)/2})">← ${o.yl}(위가 적음)</text>
    ${P.map(p=>`<g class="ds-p${p.tid===me?' me':''}" data-a="lteamGo" data-v="${p.tid}"><title>${esc(tshort(p.tid))} · ${o.xl} ${fx(p.x)} · ${o.yl} ${fy(p.y)}</title><circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="6" style="${p.tid===me?'':'opacity:.75'}"></circle><text x="${(X(p.x)+8).toFixed(1)}" y="${(Y(p.y)+4).toFixed(1)}">${esc(o.nick?tnick(p.tid):tshort(p.tid))}</text></g>`).join('')}</svg>`; }
function teamDataView(){ const T=G.teams.map(t=>({t,s:teamRuns(t.id)})); const g=Math.max(0,...T.map(x=>x.s.g)); if(g<3)return csec('구단 지표','<p class="small muted">정규시즌 경기가 3경기 이상 쌓이면 보입니다.</p>');
  const sc=tdScatter(T.map(x=>({tid:x.t.id,x:x.s.rs/x.s.g,y:x.s.ra/x.s.g})),{xl:'경기당 득점',yl:'경기당 실점',diag:'득점 = 실점',mr:fmOn()?70:16});
  const rows=[...T].sort((a,b)=>(b.s.rs-b.s.ra)-(a.s.rs-a.s.ra)).map(x=>{ const s=x.s; const d=s.w-s.exW; return `<tr class="${x.t.id===G.user?'me':''}"><td>${badge(x.t.id,16)} ${esc(tshort(x.t.id))}</td><td class="num">${s.w}-${s.l}${s.t?`-${s.t}`:''}</td><td class="num">${s.rs}</td><td class="num">${s.ra}</td><td class="num"><b class="${s.rs-s.ra>0?'good-t':s.rs-s.ra<0?'bad-t':''}">${s.rs-s.ra>0?'+':''}${s.rs-s.ra}</b></td><td class="num">${fmt3(s.py)}</td><td class="num">${s.exW.toFixed(1)}</td><td class="num">${d>0?'+':''}${d.toFixed(1)}</td></tr>`; }).join('');
  const tid=UI.tdT??G.user; const s=teamRuns(tid); const n=s.L.length;
  const gw=fmOn()?1000:560,gh=fmOn()?210:150,gl=36,gr=10,gt=10,gb=22; const md=Math.max(3,...s.L.map(x=>Math.abs(x[1]-x[2]))); const bx=i=>gl+(gw-gl-gr)*(i+.5)/n, bw=Math.max(1.5,(gw-gl-gr)/n-2), by=v=>gt+(gh-gt-gb)*(md-v)/(2*md);
  const bars=`<svg class="ds" viewBox="0 0 ${gw} ${gh}" role="img" aria-label="경기별 득실차"><line class="gr" x1="${gl}" x2="${gw-gr}" y1="${by(0)}" y2="${by(0)}"></line>${[md,-md].map(v=>`<text class="tk" x="${gl-4}" y="${by(v)+4}" text-anchor="end">${v>0?'+':''}${v}</text>`).join('')}
    ${s.L.map((x,i)=>{ const d=x[1]-x[2]; const y0=by(Math.max(0,d)), h=Math.max(1,Math.abs(by(d)-by(0))); return `<rect class="gl-b ${d>0?'w':d<0?'l':'t'}" x="${(bx(i)-bw/2).toFixed(1)}" y="${y0.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1"><title>${i+1}번째 경기 · ${dmd(x[5])} ${x[3]?'홈':'원정'} ${esc(tshort(x[4]))}전 ${x[1]}:${x[2]}</title></rect>`; }).join('')}
    <text class="tk" x="${gl}" y="${gh-6}">1경기</text><text class="tk" x="${gw-gr}" y="${gh-6}" text-anchor="end">${n}경기</text></svg>`;
  const roll=s.L.map((x,i)=>{ const w=s.L.slice(Math.max(0,i-9),i+1); const a=w.filter(z=>z[0]>0).length, b=w.filter(z=>z[0]<0).length; return a+b?a/(a+b):.5; });
  const ry=v=>gt+(gh-gt-gb)*(1-v); const line=`<svg class="ds" viewBox="0 0 ${gw} ${gh}" role="img" aria-label="최근 10경기 승률"><line class="md" x1="${gl}" x2="${gw-gr}" y1="${ry(.5)}" y2="${ry(.5)}"></line>${[0,.5,1].map(v=>`<text class="tk" x="${gl-4}" y="${ry(v)+4}" text-anchor="end">${v===.5?'.500':v?'1.000':'0'}</text>`).join('')}
    <polyline class="gl-l" points="${roll.map((v,i)=>`${bx(i).toFixed(1)},${ry(v).toFixed(1)}`).join(' ')}"></polyline>${roll.length?`<circle class="gl-d" cx="${bx(n-1).toFixed(1)}" cy="${ry(roll[n-1]).toFixed(1)}" r="4"><title>지금 최근 10경기 승률 ${fmt3(roll[n-1])}</title></circle>`:''}</svg>`;
  const tdSel=optRow('tdT',tid,G.teams.map(t=>[t.id,esc(tnick(t.id))]),null,'wsx');
  if(fmOn()){ /* PC(FM 데이터 허브식): 위 산점도·표·우리 팀 리그 비교, 아래 경기 흐름과 최근 10경기 승률 추이(점 찍힌 선) */
    const D=dhTeams(), m=D.T.find(t=>t.tid===G.user), R=(l,k,f,low)=>({l,v:m[k],all:D.T.map(t=>t[k]),f,low}), f2=v=>v.toFixed(2), st=Math.max(1,Math.ceil(n/12));
    const cmp=m&&m.g?sfChart('',[R('경기당 득점','rpg',f2),R('경기당 실점','rapg',f2,true),R('득실차','rd',v=>(v>0?'+':'')+v),R('기대 승률','px',fmt3),R('팀 OPS','ops',fmt3),R('팀 ERA','era',f2,true),R('팀 WHIP','whip',f2,true)]):'<p class="fx-none">경기를 치르면 비교합니다.</p>';
    const rl=roll.map((v,i)=>({v:v*1000,l:dmd(s.L[i][5])})).filter((x,i)=>i%st===0||i===n-1); /* fmArea 여백(최소 1)이 승률 눈금을 넓히지 않게 천 배로 그리고 표시만 되돌린다 */
    return `<div class="fmx fmx-fit fmx-td nolink ws-own">${fxBox('fxt-sc',fxHead('경기당 득점 × 실점'),`<div class="ds-w">${sc}</div>`)}${fxBox('fxt-tb',fxHead(`${D.y} 구단별 득실 ${hiI('피타고리안 승률 = 득점^1.83 ÷ (득점^1.83 + 실점^1.83). 득점과 실점으로 본 기대 승률입니다.')}`,'득실차 순'),`<div class="fx-scr"><table class="fx-t fx-tdt"><thead><tr><th>구단</th><th>승-패</th><th>득점</th><th>실점</th><th>득실차</th><th>피타고리안</th><th>기대 승</th><th>실제-기대</th></tr></thead><tbody>${rows}</tbody></table></div><p class="fx-none tipme">실제 승수가 기대보다 많으면 접전 운·불펜 운용이 따랐다고 봅니다. 시즌이 길수록 둘이 가까워집니다.</p>`)}${fxBox('fxt-cm',fxHead(`${tshort(G.user)} 리그 비교`),cmp,fxBtn('go','staff:data','데이터 허브'))}${fxBox('fxt-fl',`${fxHead(`${esc(tshort(tid))} 경기 흐름`,`경기별 득실차 · ${n}경기`)}`,tdSel+`<div class="ds-w">${bars}</div><p class="small"><span class="ds-k"><i class="me"></i>승</span><span class="ds-k"><i class="lsq"></i>패</span></p>`)}${fxBox('fxt-rl',fxHead('최근 10경기 승률',`${esc(tshort(tid))} · 경기마다 직전 10경기`),n>=2?fmArea(rl,'var(--team-hi)',v=>fmt3(clamp(v/1000,0,1))):'<p class="fx-none">경기가 더 쌓이면 그립니다.</p>')}</div>`; }
  return csec('구단 지표',`<div class="eyebrow">경기당 득점 × 실점</div><div class="ds-w">${sc}</div><p class="small muted">오른쪽 위로 갈수록 점수를 많이 내고 적게 줍니다. 대각선 오른쪽 위는 득실차가 플러스인 구단입니다. 점을 누르면 그 구단을 봅니다.</p>
    <div class="tw"><table class="sqt"><thead><tr><th>구단</th><th>승-패</th><th>득점</th><th>실점</th><th>득실차</th><th>피타고리안 승률</th><th>기대 승수</th><th>실제-기대</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="small muted">피타고리안 승률 = 득점^1.83 ÷ (득점^1.83 + 실점^1.83). 득실점으로 본 '실력만큼의' 승률이고, 실제 승수가 기대 승수보다 많으면 접전 운·불펜 운용이 따랐다고 봅니다(반대면 그만큼 덜 따름). 시즌이 길어질수록 둘이 가까워집니다.</p>
    <div class="row between" style="margin-top:10px"><span class="eyebrow">경기 흐름</span>${tdSel}</div>
    <p class="small">경기별 득실차 <span class="ds-k"><i class="me"></i>승</span><span class="ds-k"><i class="lsq"></i>패</span></p><div class="ds-w">${bars}</div><p class="small">최근 10경기 승률(점선 .500)</p><div class="ds-w">${line}</div>
    <p class="small muted">정규시즌 경기만 셉니다. 막대에 마우스를 올리면 그 경기 상대와 점수가 보입니다.</p>`); }
/* 구장 효과(Savant식 평균 100): 설정(담장 치수로 계산한 홈런 지수)과 관측(이번 시즌 홈 경기 vs 원정 경기의 경기당 득점·홈런)을 나눠 보여 준다 */
/* 구장 성격(커뮤니티 11-12): 엔진의 구장 효과는 담장으로 정해지는 홈런 지수 하나다(안타·2루타 지수는 따로 없음) */
function pkLbl(v){ return v>=106?'타자 친화(홈런↑)':v<=94?'투수 친화(홈런↓)':'중립'; }
function parkView(){ const L=G.teams.map(t=>{ const D=stadDim(t.id); const tl=((G.sea&&G.sea.tl)||[])[t.id]||[]; const H=tl.filter(x=>x[3]), A=tl.filter(x=>!x[3]); const pg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:null;
    const rH=pg(H,x=>x[1]+x[2]), rA=pg(A,x=>x[1]+x[2]); const H8=H.filter(x=>x.length>=8), A8=A.filter(x=>x.length>=8), hH=pg(H8,x=>x[6]+x[7]), hA=pg(A8,x=>x[6]+x[7]); /* 홈런 지수는 홈런 기록이 남은 경기만(구형 경기 제외) */
    return {t,D,set:Math.round((parkHRM(t.id,'R')+parkHRM(t.id,'L'))/2*100),setR:Math.round(parkHRM(t.id,'R')*100),setL:Math.round(parkHRM(t.id,'L')*100),nH:H.length,nA:A.length,hN:H8.length,aN:A8.length,run:rH!=null&&rA?Math.round(rH/rA*100):null,hr:hH!=null&&hA?Math.round(hH/hA*100):null}; /* 홈 0점·0홈런은 지수 0(경기 없음 아님, 검수 11-09zg) */; }).sort((a,b)=>b.set-a.set);
  const bar=(v,sub)=>{ const s=sub?`<span class="pk-s">${sub}</span>`:''; if(v==null)return `<span class="pk-v"><span class="pk-b"><em></em></span><b class="mu">경기 없음</b></span>${s}`; const d=clamp(v-100,-40,40); return `<span class="pk-v"><span class="pk-b"><i class="${d>=0?'up':'dn'}" style="${d>=0?'left:50%':`left:${50+d/80*100}%`};width:${Math.abs(d)/80*100}%"></i><em></em></span><b>${v}</b></span>${s}`; };
  const tbl=`<table class="sqt pk"><thead><tr><th>구장</th><th>좌·중·우(m)</th><th>담장 높이(m)</th><th>설정 홈런 지수</th><th>관측 득점 지수</th><th>관측 홈런 지수</th></tr></thead><tbody>${L.map(x=>`<tr class="${x.t.id===G.user?'me':''}"><td>${badge(x.t.id,16)} ${esc(stadName(x.t.id))} <span class="small muted">${pkLbl(x.set)}</span></td><td class="num">${x.D.lf}·${x.D.cf}·${x.D.rf}</td><td class="num">${x.D.wl===x.D.wr&&x.D.wl===x.D.wc?x.D.wl:`${x.D.wl}·${x.D.wc}·${x.D.wr}`}</td><td>${bar(x.set,`우타 ${x.setR} · 좌타 ${x.setL}`)}</td><td>${bar(x.run,`홈 ${x.nH} · 원정 ${x.nA}경기`)}</td><td>${bar(x.hr,`홈 ${x.hN} · 원정 ${x.aN}경기`)}</td></tr>`).join('')}</tbody></table>`;
  if(fmOn()){ const u=L.find(x=>x.t.id===G.user), i=L.indexOf(u)+1; /* PC: 왼쪽 10개 구장 표, 오른쪽 우리 구장 요약 */
    return `<div class="fmx fmx-fit fmx-pk nolink ws-own">${fxBox('fxk-tb',fxHead(`구장 효과 ${hiI('지수 100이 리그 평균입니다. 설정 홈런 지수는 담장 거리·높이로 정해지고, 관측 지수는 실제 경기 결과입니다.')}`),`<div class="fx-scr">${tbl}</div>`)}${fxBox('fxk-me',fxHead(esc(stadName(G.user)),`우리 홈구장 · 설정 홈런 지수 리그 ${i}위`),`<div class="fx-facts">${fxFact('좌·중·우',`${u.D.lf}·${u.D.cf}·${u.D.rf}m`)}${fxFact('설정 홈런 지수',u.set)}${fxFact('관측 득점 지수',u.run??'-')}${fxFact('관측 홈런 지수',u.hr??'-')}${fxFact('우타 · 좌타',`${u.setR} · ${u.setL}`)}${fxFact('홈 · 원정 경기',`${u.nH} · ${u.nA}`)}</div>${(()=>{ const T=tlOf(G.user), Hm=T.filter(x=>x[3]), Aw=T.filter(x=>!x[3]), pg=(a,k)=>a.length?(sum(a.map(x=>x[k]))/a.length).toFixed(2):'-'; return T.length?`<h4>우리 팀 홈·원정</h4><div class="fx-facts">${fxFact('홈 성적',splitOf(G.user).home)}${fxFact('원정 성적',splitOf(G.user).away)}${fxFact('홈 경기당 득점 · 실점',`${pg(Hm,1)} · ${pg(Hm,2)}`)}${fxFact('원정 경기당 득점 · 실점',`${pg(Aw,1)} · ${pg(Aw,2)}`)}</div>`:''; })()}<p class="fx-none tipme">설정 홈런 지수는 담장 거리·높이로 정해집니다. 관측 지수는 이번 시즌 홈과 원정의 경기당 득점·홈런 비율입니다. ${hiI('우타자는 좌측, 좌타자는 우측으로 당겨 칩니다. 관측 지수에는 타자 구성과 상대가 섞이고, 경기가 적을 때는 크게 흔들립니다.')}</p>`,fxBtn('go','club:inv','시설'))}</div>`; }
  return csec('구장 효과',`<div class="tw"><table class="sqt pk"><thead><tr><th>구장</th><th>좌·중·우(m)</th><th>담장 높이(m)</th><th>설정 홈런 지수</th><th>관측 득점 지수</th><th>관측 홈런 지수</th></tr></thead><tbody>${L.map(x=>`<tr class="${x.t.id===G.user?'me':''}"><td>${badge(x.t.id,16)} ${esc(stadName(x.t.id))} <span class="small muted">${pkLbl(x.set)}</span></td><td class="num">${x.D.lf}·${x.D.cf}·${x.D.rf}</td><td class="num">${x.D.wl===x.D.wr&&x.D.wl===x.D.wc?x.D.wl:`${x.D.wl}·${x.D.wc}·${x.D.wr}`}</td><td>${bar(x.set,`우타 ${x.setR} · 좌타 ${x.setL}`)}</td><td>${bar(x.run,`홈 ${x.nH} · 원정 ${x.nA}경기`)}</td><td>${bar(x.hr,`홈 ${x.hN} · 원정 ${x.aN}경기`)}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">평균 100. 설정 홈런 지수는 담장 거리·높이로 정해집니다. 관측 지수는 이번 시즌 홈과 원정의 경기당 득점·홈런 비율입니다. ${hiI('우타자는 좌측, 좌타자는 우측으로 당겨 칩니다. 관측 지수에는 타자 구성과 상대가 섞이고, 경기가 적을 때는 크게 흔들립니다. 구장을 고친 해는 그 전후를 나눠 보세요.')}</p>`); }
function teamsView(){
  const sel=UI.leagueTeam;
  const list=`<section class="card"><div class="row between"><h2 class="sec">${G.teams.length}개 구단</h2><span class="small muted">구단을 누르면 선수단을 봅니다</span></div><div class="tgrid">${[...G.teams].sort((a,b)=>(a.id===G.user?-1:b.id===G.user?1:0)).map(teamCard).join('')}</div></section>`;
  if(sel==null)return list;
  const t=team(sel); const d=depth(sel);
  const grp=(title,arr)=>arr.length?`<div class="grp-h"><span>${title}</span><i>${arr.length}명</i></div>${cgrid(arr)}`:'';
  return `<section class="card"><div class="row between"><h2 class="sec">${tname(sel)}</h2><button class="x" data-a="lteam" data-v="" aria-label="닫기">×</button></div>
    <p class="small muted">${t.mode==='contend'?'우승 경쟁':'리빌딩'} · 캡 산정액 ${money(capPay(sel))} ${hiI('구단주 '+OWNER[t.owner].label+' · 관계 '+relLabel(t.rel))}</p>
    ${(()=>{ const tt=inTabs('team',[['field','배치·라인업'],['cards','선수 목록']]); return tt.bar+(tt.cur==='field'?fieldSVG(sel,false)+lineupCard(sel):`${grp('주전',d.start)}${grp('선발 로테이션',d.sp)}${grp('불펜',d.pen)}${grp('백업',d.bench)}${grp('2군',d.futB.concat(d.futP))}${grp('부상',d.inj)}`); })()}
  </section>`+list;
}


/* League attendance by season (owner 12-11): regular-season home totals from saved season rows only (G.history[].fanSeason, live rows for this season).
   Seasons with no games are left out; a change in the number of clubs with home games is flagged. Read-only. */
function leagueAttYears(H,cur){
  const L=Object.keys(H||{}).map(Number).sort((a,b)=>a-b).map(y=>{ const R=Object.values(H[y]||{}).filter(r=>r&&r.g>0&&Number.isFinite(r.att)), inc=Object.values(H[y]||{}).some(r=>r&&r.unk); /* post-review 12-11: a club's regular-season share is unknown -> no league total for that season */
    const att=R.reduce((a,r)=>a+r.att,0), g=R.reduce((a,r)=>a+r.g,0); return inc?{y,att:null,g:0,n:R.length,avg:null,live:y===cur,inc:true}:{y,att,g,n:R.length,avg:g?att/g:null,live:y===cur}; }).filter(r=>r.g>0||r.inc);
  L.forEach((r,i)=>{ const p=L[i-1]; if(!p||r.live||r.inc||p.inc)return; if(p.n!==r.n)r.n0=p.n; /* a season in progress is partial: no change or club-count flag yet */ if(p.y===r.y-1){ r.d=r.att-p.att; r.pct=p.att?r.d/p.att*100:null; } });
  return L;
}
function leagueAttTrend(H){
  const live=!(G.history||[]).some(h=>h.y===G.year), L=leagueAttYears(H,live?G.year:null);
  if(!L.length)return '';
  const fmt=v=>Math.round(v).toLocaleString('ko-KR'), sg=v=>(v>0?'+':v<0?'−':'')+fmt(Math.abs(v));
  /* review 12-11: at most the last 10 seasons as bars (older ones stay in the table); with more than 6 bars the year label is two digits and bar values move to the tooltip, so 390px labels never overlap */
  const B=L.filter(r=>!r.inc).slice(-10), narrow=B.length>6;
  const chart=!B.length?"":cchCols(B.map(r=>({l:(narrow?"'"+String(r.y).slice(-2):String(r.y))+(r.n0!=null?'*':''),v:[r.att],t:[`${r.y}${r.live?' (진행 중)':''} ${fmt(r.att)}명 · ${r.n}개 구단`],c:[r.live?'var(--muted)':CCH_C1]})),[CCH_C1],{val:!narrow,fmt:v=>Math.round(v/10000).toLocaleString('ko-KR')+'만',aria:'리그 연도별 정규시즌 총관중'});
  const rows=[...L].reverse().map(r=>`<tr><th scope="row">${r.y}${r.live?' <span class="muted small">진행 중</span>':''}${r.n0!=null?` <span class="pill warn" title="홈경기를 치른 구단 수가 바뀐 해입니다">구단 ${r.n0}→${r.n}</span>`:''}${r.inc?' <span class="pill warn" title="포스트시즌 중 불러온 예전 저장이라 일부 구단의 정규시즌 관중을 나눌 수 없습니다">집계 불완전</span>':''}</th><td>${r.inc?'–':fmt(r.att)}</td><td class="${r.d>0?'pos':r.d<0?'neg':''}">${r.d!=null?sg(r.d)+(r.pct!=null?` (${r.pct>0?'+':''}${r.pct.toFixed(1)}%)`:''):'–'}</td><td>${r.avg!=null?fmt(r.avg):'–'}</td></tr>`).join('');
  return `<h3>리그 연도별 총관중${L.filter(r=>!r.inc).length>B.length?` <span class="small muted">그래프는 최근 ${B.length}시즌 · 이전 시즌은 아래 표</span>`:''}</h3><div class="lg-att-chart">${chart}</div><div class="tw"><table class="sqt lg-att-trend"><thead><tr><th>연도</th><th>총관중</th><th>전년 대비</th><th>경기당 평균</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small muted">시뮬레이션으로 치른 정규시즌 홈경기만 셉니다. 기록이 없는 해는 빠지고, 전년 기록이 없으면 증감은 –로 둡니다. *는 구단 수가 바뀐 해입니다.</p>`;
}
/* Last 30 game days (cafe request 12-13): active fans per club from G.fan30 (37c_fan30), growth ranking, our club highlighted and its causes. Read only. */
function fan30Txt(){ const R=fan30Rows(), u=R&&R.rows.find(r=>r.id===G.user); if(!u||u.pct==null)return ''; return `팬 ${R.days}경기일 ${u.pct>0?'+':u.pct<0?'−':''}${Math.abs(u.pct).toFixed(1)}%`; }
function fan30View(){
  const R=fan30Rows(), fmt=v=>Number.isFinite(v)?Math.round(Math.abs(v)).toLocaleString('ko-KR'):'–', sg=v=>Number.isFinite(v)?(v>0?'+':v<0?'−':'')+fmt(v):'–', pc=v=>Number.isFinite(v)?(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+'%':'–', cl=v=>v>0?'pos':v<0?'neg':'';
  const md=d=>{ const o=dobj(d); return `${o.m}/${o.d}`; };
  const help=hiI('활동 팬은 연고 도시 추정 팬(팬 현황과 같은 값)에 구단 인기, 이번 시즌 승률(시즌 초반에는 5할 쪽으로 완만하게 반영), 팬 여론, 스타 효과를 곱한 값입니다. 관중 계산에 쓰는 구단 요인과 같고 모든 구단에 같은 식을 씁니다. 정규시즌 경기가 있었던 날마다 기록해 최근 30경기일 전과 비교합니다. 새 시즌이 시작되면 처음부터 다시 모읍니다.');
  if(!R)return `<h3>최근 30경기일 팬 변화 ${help}</h3><p class="muted">아직 기록이 없습니다. 정규시즌 경기가 이틀 이상 지나면 보입니다.</p>`;
  const tbl=`<div class="tw"><table class="sqt fan-rank fan30"><thead><tr><th title="변화율 순위">순위</th><th data-tw-pin>구단</th><th title="지금 활동 팬">활동 팬</th><th title="${md(R.from)} 대비 늘어난 팬">변화</th><th>변화율</th></tr></thead><tbody>${R.rows.map(r=>`<tr${r.id===G.user?' class="fan-own"':''}><td>${r.rk??'–'}</td><th scope="row">${esc(tshort(r.id))}</th><td>${r.now!=null?fmt(r.now):'–'}</td><td class="${cl(r.d)}">${sg(r.d)}</td><td class="${cl(r.pct)}">${pc(r.pct)}</td></tr>`).join('')}</tbody></table></div>`;
  const C=fan30Causes(), LB={win:'성적(승률)',pop:'구단 인기',mood:'팬 여론',star:'스타 효과'};
  const cause=C?`<h3>우리 구단 변화 이유 ${hiI('같은 기간 우리 구단 활동 팬 변화를 요인별로 나눈 값입니다. 유튜브 채널·팬 행사·서포터즈·기사는 팬 여론을 통해, 스타 마케팅과 대기록 도전은 스타 효과를 통해 반영됩니다. 반올림 때문에 합계가 1~2명 다를 수 있습니다.')}</h3><table class="sqt fan30-why"><tbody>${C.parts.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).map(x=>`<tr><th scope="row">${LB[x.k]}</th><td class="${cl(x.v)}">${sg(x.v)}명</td></tr>`).join('')}<tr><th scope="row">합계</th><td class="${cl(C.d)}"><b>${sg(C.d)}명</b></td></tr>${C.subNow||C.sub?`<tr><th scope="row">유튜브 구독자</th><td class="${cl(C.sub)}">${sg(C.sub)}명 <span class="muted">(지금 ${fmt(C.subNow)}명)</span></td></tr>`:''}</tbody></table>`:'';
  return `<h3>최근 ${R.days}경기일 팬 변화 <span class="muted">${md(R.from)}~${md(R.to)}</span> ${help}</h3>${tbl}${cause}`;
}
function leagueFanView(){
  const H=Object.fromEntries((G.history||[]).map(h=>[h.y,h.fanSeason]));
  if(!Object.hasOwn(H,G.year))H[G.year]=fanSeasonRows();
  const years=Object.keys(H).map(Number).sort((a,b)=>b-a), y=years.includes(UI.fanLeagueYear)?UI.fanLeagueYear:years[0];
  const mode=UI.fanLeague||'total', fans=mode==='fans', A=H[y], ranks=fanSeasonRanks(A), prev=fanSeasonRanks(H[y-1]);
  const segTop=`<div class="seg sm">${[['total','관중 현황'],['fans','팬 현황'],['fan30','최근 30일'],['map','지역별 팬']].map(([k,l])=>`<button data-a="fanLeague" data-v="${k}" class="${(k==='total'?mode==='total'||mode==='avg':k===mode)?'on':''}">${l}</button>`).join('')}</div>`;
  if(mode==='map')return `<div class="ws-scroll fan-league" tabindex="0">${csec('관중·팬 현황',fmMapView(segTop))}</div>`; /* 12-16 지역별 팬 (37f_fan_map) */
  if(mode==='fan30')return `<div class="ws-scroll fan-league" tabindex="0">${csec('관중·팬 현황',`<div class="row wrapr">${segTop}</div>`+fan30View())}</div>`;
  const avg=r=>r?.g?r.att/r.g:null, fmt=v=>Number.isFinite(v)?Math.round(v).toLocaleString('ko-KR'):'기록 없음';
  const delta=(a,b,s='')=>Number.isFinite(a)&&Number.isFinite(b)?(a>b?'+':'')+fmt(a-b)+s:'기록 없음';
  const value=r=>fans?r.fans:mode==='avg'?avg(r):r.att;
  const rows=Object.entries(A||{}).map(([id,r])=>({id:+id,r,v:value(r)})).sort((a,b)=>(b.v??-1)-(a.v??-1)||a.id-b.id);
  const label=fans?'팬 현황':mode==='avg'?'경기당 평균':'누적 관중';
  const ctl=`<div class="row wrapr">${segTop}
    <select data-a="fanLeagueYear" aria-label="시즌">${years.map(x=>`<option value="${x}"${x===y?' selected':''}>${x} 시즌</option>`).join('')}</select></div>
    ${fans?'':`<div class="seg sm">${[['total','누적 관중'],['avg','경기당 평균']].map(([k,l])=>`<button data-a="fanLeague" data-v="${k}" class="${k===mode?'on':''}">${l}</button>`).join('')}</div>`}`;
  const known=rows.filter(x=>Number.isFinite(x.v));
  const chart=!fans&&known.length?cchCols(known.map(x=>({l:tnick(x.id),v:[x.v],t:[`${tshort(x.id)} ${fmt(x.v)}명`],c:[x.id===G.user?CCH_C1:'var(--muted)']})),[CCH_C1],{val:true,fmt,aria:label}):'';
  const headings=fans?['추정 팬','전년 대비','순위 변화']:['누적 관중','경기당 평균','좌석 점유율'];
  const table=rows.length?`<div class="tw"><table class="sqt fan-rank"><thead><tr><th>순위</th><th data-tw-pin>구단</th>${headings.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(({id,r,v},i)=>{
    const cells=fans?[fmt(r.fans),delta(r.fans,H[y-1]?.[id]?.fans),delta(prev[id],ranks[id],'위')]:[fmt(r.att),fmt(avg(r)),r.cap&&r.g?(r.att/r.cap*100).toFixed(1)+'%':'기록 없음'];
    return `<tr${id===G.user?' class="fan-own"':''}><td>${Number.isFinite(v)?fans?ranks[id]:i+1:'–'}</td><th scope="row">${esc(tshort(id))}</th>${cells.map(x=>`<td>${x}</td>`).join('')}</tr>`;
  }).join('')}</tbody></table></div>`:'<p class="muted">기록 없음</p>';
  const first=[...years].reverse().find(x=>H[x]?.[G.user]);
  const timeline=[...years].reverse().filter(x=>x>=first);
  const trend=[[ '평균 관중',x=>avg(H[x]?.[G.user])],['추정 팬',x=>H[x]?.[G.user]?.fans],['팬 순위',x=>fanSeasonRanks(H[x])[G.user]]].map(([title,read],i)=>{
    const v=timeline.map(read), last=v.filter(Number.isFinite).at(-1);
    const line=v.filter(Number.isFinite).length>=2?cchPlot({n:v.length,S:[{v,c:CCH_C1,smooth:false}],inv:i===2,fmt,h:95,aria:title,xl:cchXl(v.length,j=>String(timeline[j]),4),tip:j=>`${timeline[j]}년 ${fmt(v[j])}`}):`<p>${fmt(last)}</p>`;
    return cchCard(title,'',line);
  }).join('');
  return `<div class="ws-scroll fan-league" tabindex="0">${csec('관중·팬 현황',ctl+chart+table+
    `<p class="small muted">${fans?'연고 도시 팬 규모, 같은 연고지 구단 수, 지역별 팬 분포로 추정합니다. 순위 변화의 +는 상승입니다.':'정규시즌 홈경기 집계입니다. 점유율은 경기 당시 좌석 수 합계로 계산합니다.'}</p><h3>우리 구단 연도별 추이</h3><div class="cch-grid">${trend}</div>${fans?'':leagueAttTrend(H)}`)}</div>`;
}
