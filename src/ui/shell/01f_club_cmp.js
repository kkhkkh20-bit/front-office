/* Club pick screens (owner 12-11): a patch or roster-mode start shows that world's names and logos; any other start shows the
   built-in clubs, never the logos of a save that happens to be loaded. */
function pickWorld(){ return (UI.patchStart||UI.rsStart)&&UI.world&&UI.world.teams?UI.world:null; }
function pickTeam(tid){ const w=pickWorld(); return (w&&w.teams[tid])||TEAM_DEF[tid]||pickNew(tid); }
/* league16 scenario (12-14): a planned new club exists only in the pick screen's plan (scnPicks().league16 list) until the game starts */
function pickNew(tid){ const P=UI.scn&&UI.world&&UI.world.scnPick&&UI.world.scnPick[UI.scn], c=P&&P.list&&P.list.find(x=>x.tid===tid&&x.nw); return c?c.nw:null; }
/* ===== 구단 고르기 비교표 (owner 12-08) =====
   Every number comes from the built world: last season (preview.prev/w/l), the analysts' projection (proj), money from fdFin (fin: expected
   income I, parent support limit sup, available avail, cap) and the first-year budget room (room), and clubCmpOf (engine 15_newgame: expected
   average attendance, popularity, fan mood, channel subscribers, operating costs). A column whose value is the same for every club is left out
   (e.g. popularity is equal for all clubs in a new league). Rows pick the club like the cards (data-a="start"). */
function cmpEok(v){ return v==null?'-':`${Math.round(v/100).toLocaleString()}억`; }
function cmpMan(v){ return v==null?'-':v>=10000?`${(v/10000).toFixed(1)}만`:v.toLocaleString(); }
function clubCmpCols(fd,fin){ const C=[
  !fd&&{k:'prev',l:'지난 시즌',v:x=>x.prev,s:x=>`${x.prev}위`,lo:1,tip:'지난 시즌 순위'},
  !fd&&{k:'proj',l:'예상',v:x=>x.proj,s:x=>`${x.proj}위`,lo:1,tip:'전력분석팀 예상 순위'},
  {k:'bud',l:'연간 예산',v:x=>{ const f=fin(x); return (f.I||0)+(f.sup||0); },s:x=>{ const f=fin(x); return cmpEok((f.I||0)+(f.sup||0)); },tip:'예상 수입 + 모기업 지원 한도(1년)'},
  fd?{k:'room',l:'연봉 여유',v:x=>{ const f=fin(x); return (f.avail||0)-(f.cap||0); },s:x=>{ const f=fin(x), d=(f.avail||0)-(f.cap||0); return `${d>=0?'+':'-'}${cmpEok(Math.abs(d))}`; },tip:'샐러리캡까지 채웠을 때 남거나 모자라는 돈'}
    :{k:'room',l:'연봉 여유',v:x=>x.room,s:x=>x.room==null?'-':x.room<0?`-${cmpEok(-x.room)}`:`+${cmpEok(x.room)}`,tip:'첫해 예산 여유(구단주 지원 목표 기준)'},
  {k:'ops',l:'운영비',v:x=>x.cmp&&x.cmp.ops,s:x=>cmpEok(x.cmp&&x.cmp.ops),lo:1,tip:'선수 연봉 밖 1년 운영 지출(구단 운영·스카우트·마케팅·시설 유지 등)'},
  {k:'att',l:'평균 관중',v:x=>x.cmp&&x.cmp.att,s:x=>x.cmp?`${cmpMan(x.cmp.att)}명`:'-',tip:'올해 일정·구장·시장으로 본 홈경기 평균 관중 예상'},
  {k:'seat',l:'좌석',v:x=>x.cmp&&x.cmp.seats,s:x=>x.cmp?cmpMan(x.cmp.seats):'-',tip:'홈구장 좌석 수'},
  {k:'pop',l:'구단 인기',v:x=>x.cmp&&x.cmp.pop,s:x=>x.cmp?String(x.cmp.pop):'-',tip:'구단 인기(100 = 리그 보통)'},
  {k:'fan',l:'팬 여론',v:x=>x.cmp&&x.cmp.fan,s:x=>x.cmp?String(x.cmp.fan):'-',tip:'취임 때 팬 여론'},
  {k:'sub',l:'채널 구독자',v:x=>x.cmp&&x.cmp.sub,s:x=>x.cmp?cmpMan(x.cmp.sub):'-',tip:'구단 공식 채널 구독자(시작 값)'}].filter(Boolean);
  return C; }
/* columns where clubs differ; best value per column is marked */
function clubCmpUse(L,cols){ return cols.filter(c=>{ const V=L.map(c.v).filter(v=>v!=null); return V.length&&new Set(V).size>1; }); }
function clubCmpTable(L,fd,fin){ if(!L||!L.length||!L.some(x=>x.cmp||x.fin))return ''; const cols=clubCmpUse(L,clubCmpCols(fd,fin)); if(!cols.length)return '';
  const best=cols.map(c=>{ const V=L.map(c.v).filter(v=>v!=null); return c.lo?Math.min(...V):Math.max(...V); }); const open=!UI.tpCmpOff;
  return `<details class="tpcmp"${open?' open':''} ontoggle="UI.tpCmpOff=!this.open"><summary><b>구단 비교표</b><span class="small muted">${cols.map(c=>c.l).join(' · ')}</span></summary>
    <div class="tw tpcmp-w"><table class="tpcmp-t"><thead><tr><th>구단</th>${cols.map(c=>`<th title="${esc(c.tip)}">${c.l}</th>`).join('')}<th></th></tr></thead><tbody>${L.map(x=>`<tr${UI.fdTid===x.tid?' class="on"':''}><td class="tpcmp-n">${badge(x.tid,18,pickWorld())} <b>${esc(tnick(pickTeam(x.tid)))}</b></td>${cols.map((c,i)=>`<td class="num${c.v(x)===best[i]?' top':''}">${c.s(x)}</td>`).join('')}<td><button class="btn small" data-a="start" data-v="${x.tid}">선택</button></td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">모두 시작 리그에서 계산한 값입니다. 모든 구단이 같은 값인 항목(새 리그의 인기·여론 등)은 표에서 뺐습니다. 굵은 칸이 그 항목 1위입니다.</p></details>`; }
/* 창단: money with the picked founding slot's support change and starting cash (same as the founding cards) */
function cmpFdAdj(x){ const f=x.fin||{}, A=UI.fdPk&&typeof FD_SLOT!=='undefined'?fdSlotA(UI.fdPk,!!UI.fdStr):null; if(!A)return f; const ds=TEAM_DEF[x.tid].indie?0:Math.round((f.sup||0)*A.d); return {...f,sup:(f.sup||0)+ds,avail:(f.avail||0)+ds,cash:A.cash}; }
/* the picked club against the league on the GM profile step: each value with its league rank */
function clubCmpCard(tid){ const W=UI.world; if(!W||!W.preview)return ''; const fd=UI.smode!=='take', L=fd?W.preview:(W.previewTake||W.preview); const x=L.find(y=>y.tid===tid); if(!x)return '';
  const fin=fd?cmpFdAdj:(y=>y.fin||{}); const cols=clubCmpUse(L,clubCmpCols(fd,fin)); if(!cols.length)return '';
  const rk=c=>{ const V=L.map(c.v).filter(v=>v!=null).sort((a,b)=>c.lo?a-b:b-a); const v=c.v(x); return v==null?null:V.indexOf(v)+1; };
  return `<section class="card tpcmp-me"><h2 class="sec">${badge(tid,20,pickWorld())} ${esc(tfull(pickTeam(tid)))} 한눈에 보기</h2><div class="tpcmp-g">${cols.map(c=>{ const r=rk(c); return `<span title="${esc(c.tip)}"><i>${c.l}</i><b>${c.s(x)}</b>${r&&!['prev','proj'].includes(c.k)?`<em>리그 ${r}위</em>`:''}</span>`; }).join('')}</div>${fd&&UI.fdPk?`<p class="small muted">돈은 고른 창단 ${UI.fdPk}순위 조건을 반영한 값입니다.</p>`:''}</section>`; }
