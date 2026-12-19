/* ---------- 올스타 행사 카드(팬 투표 중간 발표·홈런 더비·올스타전 결과와 박스) · 시상·올스타 역대 ---------- */
const ASG_SLOT_ORD=['SP','MR','CP','C','1B','2B','3B','SS','OF','DH'];
const asgMine=(tid,y)=>!G.unemp&&tid!=null&&tid===G.user&&(y==null||finCurrentSeason(tid,y));
const asgSlotName=s=>({SP:'선발',MR:'중간',CP:'마무리',OF:'외야'})[s]||POSS[s]||s;
/* 명단 표: 자리 순(선발→지명), 같은 자리는 베스트12 먼저 */
function asgSortRoster(L){ const i=s=>{ const k=ASG_SLOT_ORD.indexOf(s); return k<0?99:k; }; return [...L].sort((a,b)=>i(a.slot)-i(b.slot)||(b.starter?1:0)-(a.starter?1:0)); }
function asgWho(id,name,t,y){ const p=G.players[id], n=tshort(t,y), current=y==null||(t!=null&&finCurrentSeason(t,y)&&n===tshort(t)); return `<button class="lnk asg-w"${asgHas(id)?` data-a="player" data-v="${id}"`:''}>${p?avImg(p):''}<span>${esc(name)}</span>${t!=null&&G.teams[t]?` <em>${current?badge(t,14)+' ':''}${esc(n)}</em>`:''}</button>`; } /* QC 12-18: y = the season shown, so a renamed club keeps its name of that year (tshort(id,y)) */
/* 더비 한 줄: 옛 4명(예선·결승) / v2 대진표(8강·4강·결승, 93c) */
function asgHrdTxt(H,x){ if(H.v!==2)return `예선 ${x[3]}${x[4]!=null?` · 결승 ${x[4]}`:''}`; const R=(H.rd||[]).length, L=['8강','4강','결승'].slice(3-R); return [x[3],R>2?x[5]:null,R>1?x[4]:null].map((n,i)=>n==null?'':`${L[i===0?0:i===1?1:R-1]} ${n}`).filter(Boolean).join(' · '); }
function asgEventCard(A,y=A&&A.y){ if(y==null)return ''; const V=(G.asVote||{})[y], parts=[];
  if(A?.hrd){ const H=A.hrd; parts.push(`<div class="asg-ev"><h3 class="awb-t">홈런 더비</h3><div class="asg-hrd">${H.L.map(x=>`<div class="asg-hr${x[0]===H.w?' win':''}${asgMine(x[2],y)?' me':''}">${asgWho(x[0],x[1],x[2],y)}<span class="num">${asgHrdTxt(H,x)}</span>${x[0]===H.w?'<b class="pill good">우승</b>':''}</div>`).join('')}</div></div>`); }
  if(A?.hrdNo&&!A.hrd)parts.push('<div class="asg-ev"><h3 class="awb-t">홈런 더비</h3><p class="small muted">홈런 더비는 열리지 않았습니다.</p></div>');
  if(A?.game){ const g=A.game, m=g.mvp, bx=g.box;
    const side=(k,lab)=>{ const s=bx&&bx[k]; if(!s)return ''; const B=s.bat.filter(r=>r.ab||r.bb||r.hbp||r.rbi||r.r||r.sb), P=s.pit;
      return `<div><div class="eyebrow">${lab}</div><div class="tw"><table class="sqt asg-bx"><thead><tr><th>타자</th><th>타수</th><th>안타</th><th>홈런</th><th>타점</th></tr></thead><tbody>${B.map(r=>`<tr><td>${asgWho(r.id,r.n,r.t,y)}</td><td>${r.ab||0}</td><td>${r.h||0}</td><td>${r.hr||0}</td><td>${r.rbi||0}</td></tr>`).join('')}</tbody></table><table class="sqt asg-bx"><thead><tr><th>투수</th><th>이닝</th><th>자책</th><th>삼진</th><th></th></tr></thead><tbody>${P.map(r=>`<tr><td>${asgWho(r.id,r.n,r.t,y)}</td><td>${ipStr(r.outs||0)}</td><td>${r.er||0}</td><td>${r.so||0}</td><td>${esc(r.d||'')}</td></tr>`).join('')}</tbody></table></div></div>`; };
    parts.push(`<div class="asg-ev"><h3 class="awb-t">올스타전 <span class="asg-sc num">${esc(asgGN(g,'나눔'))} ${g.hs} : ${g.as} ${esc(asgGN(g,'드림'))}</span> <span class="pill">${g.win?esc(asgGN(g,g.win))+' 승리':'무승부'}</span></h3>${m?`<p class="asg-mvp"><b class="gm-mvp">올스타전 MVP</b> ${asgWho(m.id,m.n,m.t,y)} <span class="muted">${esc(asgGN(g,m.side))} · ${esc(m.line)}</span></p>`:''}${bx?`<details class="asg-box"><summary class="eyebrow">박스스코어</summary><div class="asg-bxs">${side('h',esc(asgGN(g,'나눔')))}${side('a',esc(asgGN(g,'드림')))}</div></details>`:''}<p class="small muted">올스타전·홈런 더비 기록은 정규시즌 기록·피로·부상에 넣지 않습니다.</p></div>`); }
  for(const phase of [1,2]){ const v=V&&V[phase]; if(!v)continue;
    parts.push(`<details class="asg-ev"><summary class="eyebrow">팬 투표 ${phase}차 중간 발표 (${dmd(v.d)})</summary><div class="asg-vote">${ASG_SIDES.map(side=>`<div><b>${esc(A?.lg?asgGN(A,side):asgSideName(side,y))}</b>${(v.top[side]||[]).map(([slot,id,votes,name,t])=>{ const p=G.players[id],a=G.arch&&G.arch[id],nm=typeof name==='string'&&name?name:p?.name||a?.name||`이름 기록 없음 (#${id})`,tid=t!=null?t:null; return `<p class="small">${asgSlotName(slot)} ${asgWho(id,nm,tid,y)} <span class="muted num">${votes.toLocaleString()}표</span></p>`; }).join('')}</div>`).join('')}</div></details>`); }
  return parts.length?`<section class="card asg-evs"><div class="row between"><h2 class="sec">${y} 올스타 행사</h2></div>${parts.join('')}</section>`:''; }
/* 리그 → 역사 → 시상·올스타 역대 */
function awardHistView(){ const R=[...awardHistoryRows(),...rsAwardHistory()]; if(!R.length)return csec('시상·올스타 역대','<p class="small muted">첫 올스타·시상이 끝나면 해마다 쌓입니다.</p>');
  const nm=(x,y)=>x?`${G.players[x.id]||(G.arch&&G.arch[x.id])?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button>`:esc(x.name||'')}${x.t!=null&&G.teams[x.t]?` <span class="muted">${esc(tshort(x.t,y))}</span>`:''}`:'<span class="muted">-</span>';
  const ggN=k=>k.startsWith('OF')?'외야수':k==='P'?'투수':POSK[k];
  const lgT=(o,i)=>o.L1?((o.lgN||[])[i]||lg2Name(i))+' ':'', sets=o=>o.L1?[[o,lgT(o,0)],[o.L1,lgT(o,1)]]:[[o,'']]; /* plan stage 7: division seasons list both leagues */
  const row=(o,i)=>o.rs?rsAwardHistoryView(o,i):`<details class="awh-y"${i===0?' open':''}><summary><b class="awh-yr">${o.y}</b>${sets(o).map(([a,t])=>`<span>${esc(t)}MVP ${nm(a.mvp,o.y)}</span>`).join('')}${sets(o).map(([a,t])=>`<span>${esc(t)}신인왕 ${nm(a.roy,o.y)}</span>`).join('')}<span>한국시리즈 MVP ${nm(o.ps&&o.ps.ks,o.y)}</span><span>올스타전 ${o.as&&o.as.game?`${o.as.game.hs}:${o.as.game.as}${o.as.game.mvp?` · MVP ${esc(o.as.game.mvp.n)}`:''}`:o.as?'명단 발표':'-'}</span></summary>
    <div class="awh-b">${sets(o).map(([a,t])=>a.gg?`<div><div class="eyebrow">${esc(t)}골든글러브</div>${a.gg.map(x=>`<p class="small${asgMine(x.t,o.y)?' me':''}"><b>${ggN(x.k)}</b> ${nm(x,o.y)}</p>`).join('')}</div>`:'').join('')}
    ${o.ps?`<div><div class="eyebrow">포스트시즌 시리즈 MVP</div>${PS_RD_ALL.filter(k=>o.ps[k]).map(k=>`<p class="small"><b>${esc(psRoundName(k,o.y))}</b> ${nm(o.ps[k],o.y)}</p>`).join('')}</div>`:''}
    ${o.as?`<div><div class="eyebrow">올스타 베스트12 ${o.as.hrd?`· 홈런 더비 ${esc(o.as.hrd[1])}`:''}</div>${ASG_SIDES.map(s=>`<p class="small"><b>${esc(asgSideName(s,o.y))}</b> ${(o.as.st[s]||[]).map(x=>`${asgSlotName(x.slot)} ${esc(x.name)}`).join(' · ')||'-'}</p>`).join('')}<button class="btn small" data-a="leagueEvents" data-v="${o.y}">올스타 명단</button></div>`:''}
    ${o.mvp||o.gg?`<div><button class="btn small" data-a="awOpen" data-v="${o.y}">시상 결과</button></div>`:''}</div></details>`;
  return csec('시상·올스타 역대',`<p class="small muted">해마다 MVP·신인왕·골든글러브·포스트시즌 MVP·올스타(베스트12·올스타전·홈런 더비). 이 업데이트 전 시즌은 남아 있는 기록만 보입니다.</p><div class="awh">${R.map(row).join('')}</div>`); }

// Imported honours retain their historical club even after a move or rebrand.
function rsAwardHistoryView(o,i){
  const who=x=>{
    const link=x.id!=null&&(G.players[x.id]||G.arch?.[x.id]);
    return (link?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button>`:esc(x.name))+(x.club?` <span class="muted">${esc(x.club)}</span>`:'');
  };
  return `<details class="awh-y"${i===0?' open':''}><summary><b class="awh-yr">${o.y}</b><span>${o.mvps.length?'리그 MVP '+o.mvps.map(who).join(' · '):'리그 MVP 미입력'}</span><span>골든글러브 ${o.gg.length}명</span><span class="muted">시작 전 기록</span></summary>
    <div class="awh-b"><div><div class="eyebrow">리그 MVP</div>${o.mvps.map(x=>`<p class="small">${who(x)}</p>`).join('')||'미입력'}</div>
    <div><div class="eyebrow">골든글러브</div>${o.gg.map(x=>`<p class="small"><b>${esc(x.pos)}</b> ${who(x)}</p>`).join('')||'미입력'}</div>${(o.more||[]).length?`<div><div class="eyebrow">그 밖의 수상</div>${o.more.map(x=>`<p class="small"><b>${esc(x.l)}</b> ${who(x)}</p>`).join('')}</div>`:''}</div></details>`;
}
