/* ===== 퓨처스리그 화면 (owner 12-18: "우리 2군리그 정보가 없다. 2군리그 성적이랑 정보도 보게 해주게 만들어야 해.")
   리그 › 퓨처스리그. Read-only: standings and games from G.fl (current or last season), finished seasons from G.flHist (92b),
   player season lines from the futures records (92b flPlayerSeason). Older seasons show only what those records still hold. */
const FLH_RULE='북부리그는 수도권·강원 구단, 남부리그는 그 밖의 구단과 상무입니다. 1군 경기가 있는 주의 화·수·목·토·일에 열리고, 순위는 무승부를 뺀 승률 순(같으면 득실 차)입니다.';
const FLH_QUAL='타율·OPS는 규정타석(구단 경기 수×3.1), 평균자책점은 규정이닝(구단 경기 수×1)을 채운 선수만 순위에 듭니다. 상무 복무 중 기록은 상무 소속으로 표시합니다. 시즌 중 구단을 옮긴 선수는 두 구단 기록을 합쳐 순위를 매기고 구단을 \'A→B\'로 적습니다(구단별 기록은 부문 이름 옆 ?).';
/* This season's futures schedule exists but G.fl still holds last season (or has no games yet): QC 12-18 #4. */
function flhPlanned(){ if(G.last&&G.last.y>=G.year||typeof flCalendarDays!=='function')return false; let days=[]; try{ days=flCalendarDays(); }catch(e){ days=[]; }
  return days.length>0&&dobj(days[0]).y===G.year&&Math.max(...days)>=G.day; }
function flhYears(){ const S=new Set(); const F=G.fl; if(F&&F.games&&F.games.length)S.add(F.y); if(flhPlanned())S.add(G.year);
  for(const k of Object.keys(G.flHist||{}))S.add(+k); for(const [k,v] of Object.entries(G.bxLg||{}))if(v&&v.퓨처스)S.add(+k);
  return [...S].filter(Number.isInteger).sort((a,b)=>b-a); }
function flhYear(){ const ys=flhYears(); return ys.includes(+UI.flhY)?+UI.flhY:ys.length?ys[0]:G.year; }
/* One season: live G.fl when it is that year, else the stored summary. */
function flhSeason(y){ const H=G.flHist?.[y]||null;
  let F=G.fl&&G.fl.y===y?G.fl:null; if(!F&&!H&&y===G.year&&flhPlanned()){ const ids=G.teams.map(t=>t.id), rec={};
    F={y,div:{N:ids.filter(id=>FL_NORTH_REG.has(team(id).region)),S:ids.filter(id=>!FL_NORTH_REG.has(team(id).region)).concat([FL_SM])},rec,games:[],plan:1};
    for(const t of F.div.N.concat(F.div.S))rec[t]={w:0,l:0,d:0,rs:0,ra:0}; }
  const div=F?{N:flStandRows(F,'N'),S:flStandRows(F,'S')}:H?H.div:null;
  const me=typeof flSeasonClub==='function'?flSeasonClub(y):F?(G.unemp?null:G.user):H?H.me:null;
  const days=F&&typeof flCalendarDays==='function'&&F.y===G.year?flCalendarDays():[];
  const done=!!H||!!F&&(F.y<G.year||!!(G.last&&G.last.y>=F.y)||days.length>0&&Math.max(...days)<G.day);
  return {y,F,H,div,me,done}; }
function flhForm(F){ const R={}; for(const x of F.games||[]){ const res=x.hs>x.as?['W','L']:x.hs<x.as?['L','W']:['D','D']; (R[x.h]=R[x.h]||[]).push(res[0]); (R[x.a]=R[x.a]||[]).push(res[1]); } return R; }
function flhStreak(L){ if(!L||!L.length)return '-'; const last=L[L.length-1]; let n=0; for(let i=L.length-1;i>=0&&L[i]===last;i--)n++; return n+(last==='W'?'연승':last==='L'?'연패':'무'); }
function flhL10(L){ if(!L||!L.length)return '-'; const s=L.slice(-10), w=s.filter(x=>x==='W').length, l=s.filter(x=>x==='L').length, d=s.length-w-l; return `${w}-${l}${d?'-'+d:''}`; }
const flhPct=r=>r[1]+r[2]?fmt3(r[1]/(r[1]+r[2])):'-';
const flhObpDen=h=>(h.ab||0)+(h.bb||0)+(h.hbp||0)+(h.sf||0);
const flhGB=(top,r)=>(((top[1]-r[1])+(r[2]-top[2]))/2).toFixed(1);
function flhBadge(t,y,size){ return t==null||t===FL_SM||t==='sm'||y!=null&&(tshort(t,y)!==tshort(t)||typeof finCurrentSeason==='function'&&!finCurrentSeason(t,y))?'':badge(t,size); }
function flhTeam(t,y){ return t===FL_SM||t==='sm'?'<span class="tname flh-sm"><b>상무</b></span>':`<button class="lnk tname" data-a="lteamGo" data-v="${t}">${flhBadge(t,y,16)}${esc(tshort(t,y))}</button>`; }
function flhDivName(k){ return k==='N'?'북부리그':'남부리그'; }
/* Standings table. full = every column (순위 tab); otherwise the compact summary. */
function flhStandTbl(S,k,full){ const L=S.div?.[k]||[]; if(!L.length)return `<p class="flh-note">${flhDivName(k)} 기록 없음</p>`; const top=L[0], form=full&&S.F?flhForm(S.F):null;
  const head=`<th class="stk">${flhDivName(k)}</th><th>경기</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>승차</th>${full?`<th>득점</th><th>실점</th><th>득실</th>${form?'<th>연속</th><th>최근 10</th>':''}`:''}`;
  const rows=L.map((r,i)=>{ const champ=S.done&&i===0&&r[1]+r[2]+r[3]>0, diff=r[4]-r[5];
    return `<tr class="${r[0]===S.me?'me':''}"><td class="stk"><span class="ticker">${i+1}</span>${flhTeam(r[0],S.y)}${champ?' <span class="pill good">우승</span>':''}</td><td>${r[1]+r[2]+r[3]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td class="key">${flhPct(r)}</td><td>${i?flhGB(top,r):'-'}</td>${full?`<td>${r[4]}</td><td>${r[5]}</td><td class="${diff>0?'pos':diff<0?'neg':''}">${diff>0?'+':''}${diff}</td>${form?`<td>${flhStreak(form[r[0]])}</td><td>${flhL10(form[r[0]])}</td>`:''}`:''}</tr>`; }).join('');
  return `<div class="tw" data-tw-scroll><table class="stt flh-st"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`; }
/* Our row: [rank, row, division] */
function flhMine(S){ if(S.me==null||!S.div)return null; for(const k of ['N','S']){ const L=S.div[k]||[]; const i=L.findIndex(r=>r[0]===S.me); if(i>=0)return {rank:i+1,r:L[i],k,top:L[0]}; } return null; }
/* Player season rows of one club (lines of that club only). */
function flhClubRows(y,t){ const out=[]; for(const x of flPlayerSeason(y)){ const L=x.lines.filter(h=>flLineClub(x.p,h)===t); if(!L.length)continue; const h=Object.assign({},x.p.isP?ZP:ZB); for(const l of L)addTo(h,l); out.push({p:x.p,h,t}); } return out; }
function flhCardOpen(id){ const p=G.players[id]; return p?!p.flTemp:!!G.arch?.[id]; }
function flhPlayerName(id,name){ const p=G.players[id], nm=p&&!p.flTemp?p.name:name||G.arch?.[id]?.name||'-'; return flhCardOpen(id)?`<button class="lnk" data-a="player" data-v="${id}">${esc(nm)}</button>`:esc(nm); }
function flhWhere(p,act){ if(!p||p.team==null)return p?'무소속':''; if(typeof milServing==='function'&&milServing(p))return '군 복무'; if(p.team!==G.user)return tshort(p.team); if(p.ntAway>G.day&&p.ntFrom<=G.day)return '대표팀 차출'; if(!act)return period()==='pre'?'엔트리 미확정':'비시즌'; if(p.e1&&!psOk(p))return '1군 등록 · 포스트시즌 출전 불가'; return act.has(p.id)?'1군':'2군'; }
/* Top performers of our 2군 (records only): batters by OPS, pitchers by ERA, over a small sample floor. */
function flhNotable(S){ if(S.me==null)return ''; const g=flClubGames(S.me,S.y), R=flhClubRows(S.y,S.me);
  const pa=Math.max(15,g), outs=Math.max(30,Math.round(g*1.5));
  const B=R.filter(x=>!x.p.isP&&(x.h.pa||0)>=pa).sort((a,b)=>bRate(b.h).ops-bRate(a.h).ops).slice(0,4);
  const P=R.filter(x=>x.p.isP&&(x.h.outs||0)>=outs).sort((a,b)=>pRate(a.h).era-pRate(b.h).era).slice(0,4);
  if(!B.length&&!P.length)return '<p class="flh-note">기준 표본을 채운 선수가 아직 없습니다.</p>';
  const ag=p=>flAgeAt(p,S.y), tag=p=>{ const a=ag(p); return a!=null&&a<=24?' <span class="pill good">유망</span>':''; }; /* QC2 12-18 #5: age in that season */
  const li=(x,v)=>`<li><span>${flhPlayerName(x.p.id,x.p.name)}${ag(x.p)!=null?` <span class="small muted">${ag(x.p)}세</span>`:''}${tag(x.p)}</span><b class="num">${v}</b></li>`;
  return `<div class="flh-two"><div><h4>타자 <span class="small muted">OPS</span></h4><ol class="flh-ol">${B.map(x=>li(x,`${fmt3(bRate(x.h).ops)} · ${x.h.pa}타석`)).join('')||''}</ol>${B.length?'':'<p class="flh-note">기록 없음</p>'}</div>
    <div><h4>투수 <span class="small muted">평균자책점</span></h4><ol class="flh-ol">${P.map(x=>li(x,`${pRate(x.h).era.toFixed(2)} · ${ipStr(x.h.outs)}이닝`)).join('')||''}</ol>${P.length?'':'<p class="flh-note">기록 없음</p>'}</div></div>`; }
/* Next futures games of our club (fixture rules are RNG-free: flGameOn). */
function flhNext(S,n){ if(G.unemp||S.y!==G.year||S.done||S.me==null||S.me!==G.user||typeof flGameOn!=='function')return []; const out=[]; for(let d=G.day+1;d<=G.day+21&&out.length<n;d++){ let m=null; try{ m=flGameOn(S.me,d); }catch(e){ m=null; } if(m)out.push({d,...m}); } return out; }
function flhClubCard(S){ const M=flhMine(S); const t=S.me;
  if(t==null)return csec('우리 2군','<p class="flh-note">이 시즌에 맡은 구단이 없습니다.</p>');
  const current=!G.unemp&&S.F&&S.F.y===G.year&&t===G.user, off=current&&staffOff(), C=current&&!off?coachesOf(G.user).fm:null;
  const mgr=current?`<div class="flh-kv"><span>2군 감독</span>${C?`<button class="lnk" data-a="go" data-v="staff:coach">${staffIdentity(C,{role:'2군 감독'})}</button>`:off?'<b class="muted">스태프 운영 꺼짐</b>':'<b class="muted">공석</b>'}</div>`:'';
  const rec=M&&!(M.r[1]+M.r[2]+M.r[3])&&S.F?'<div class="flh-kv"><span>성적</span><b>첫 경기 전</b></div>':M?`<div class="flh-kv"><span>성적</span><b>${M.r[1]}승 ${M.r[2]}패${M.r[3]?' '+M.r[3]+'무':''} · 승률 ${flhPct(M.r)}</b></div><div class="flh-kv"><span>순위</span><b>${flhDivName(M.k)} ${M.rank}위${M.rank>1?` · 1위와 ${flhGB(M.top,M.r)}경기 차`:''}</b></div>`:'<p class="flh-note">이 시즌 순위 기록이 없습니다.</p>';
  const form=S.F?flhForm(S.F)[t]:null; const fm=form&&form.length?`<div class="flh-kv"><span>흐름</span><b>최근 10경기 ${flhL10(form)} · ${flhStreak(form)}</b></div>`:'';
  const nx=flhNext(S,3); const next=nx.length?`<div class="flh-kv"><span>다음 경기</span><b>${nx.map(x=>`${dmd(x.d)} ${x.home?'홈':'원정'} vs ${esc(flName(x.op))}`).join(' · ')}</b></div>`:'';
  return csec(`${flhBadge(t,S.y,18)} ${esc(tshort(t,S.y))} 2군`,`<div class="flh-club">${mgr}${rec}${fm}${next}</div><h4 class="flh-h4">눈에 띄는 선수 ${hiI('우리 2군 기록만 봅니다. 타자는 OPS(구단 경기 수 이상 타석, 최소 15타석), 투수는 평균자책점(구단 경기 수의 절반 이상 이닝, 최소 10이닝) 순입니다. 그 시즌 나이로 24세 이하는 유망으로 표시합니다.')}</h4>${flhNotable(S)}`); }
function flhSummary(S){ const recent=S.F&&S.F===G.fl&&S.me===G.user?flRecent(6):'';
  return `<div class="flh-grid"><div class="flh-col">${flhClubCard(S)}${recent}</div><div class="flh-col">${csec(`${S.y} 순위 ${hiI(FLH_RULE)}`,flhStandTbl(S,'N',false)+flhStandTbl(S,'S',false),`<button class="btn small" data-a="itab" data-v="flh:stand">전체 순위 ›</button>`)}${flhLeadCard(S,3,true)}</div></div>`; }
function flhStand(S){ if(!S.div)return csec(`${S.y} 순위`,'<p class="flh-note">이 시즌의 퓨처스리그 순위는 보관되어 있지 않습니다.</p>');
  return csec(`${S.y} 퓨처스리그 순위 ${hiI(FLH_RULE)}`,flhStandTbl(S,'N',true)+flhStandTbl(S,'S',true)+(S.F?'':'<p class="flh-note">지난 시즌은 최종 순위만 보관합니다(연속·최근 10경기 제외).</p>')); }
/* Results by date: all games of the chosen day; our game opens its box score when stored. */
function flhGames(S){ const F=S.F; if(!F)return csec(`${S.y} 일정·결과`,'<p class="flh-note">경기별 결과는 그 시즌 동안만 보관합니다. 지난 시즌은 순위와 개인 기록을 보세요.</p>');
  const days=[...new Set(F.games.map(x=>x.d))].sort((a,b)=>a-b); const ours=UI.flhOurs===1;
  const seg=`<div class="seg"><button data-a="flhOurs" data-v="0" class="${ours?'':'on'}">날짜별 전체</button><button data-a="flhOurs" data-v="1" class="${ours?'on':''}">우리 경기</button></div>`;
  const nx=flhNext(S,5), up=nx.length?`<p class="flh-note flh-ink">다음 우리 경기: ${nx.map(x=>`${dmd(x.d)} ${x.home?'홈':'원정'} vs ${esc(flName(x.op))}`).join(' · ')}</p>`:'';
  if(ours){ const L=F.games.filter(x=>x.h===S.me||x.a===S.me).reverse(); const pg=pager('flhG-'+S.y,L,15);
    return csec(`${S.y} 우리 2군 경기 ${L.length}경기 ${hiI('박스스코어는 우리 경기 최근 40경기만 보관합니다.')}`,up+(L.length?`<div class="fl-g">${pg.items.map(x=>flGameRow(x,S.me,F)).join('')}</div>${pg.bar}`:'<p class="flh-note">아직 경기가 없습니다.</p>'),seg); }
  if(!days.length)return csec(`${S.y} 일정·결과`,up+'<p class="flh-note">아직 경기가 없습니다.</p>',seg);
  let d=+UI.flhD; if(!days.includes(d))d=days[days.length-1]; const i=days.indexOf(d);
  const nav=`<div class="flh-dnav"><button class="btn small" data-a="flhDay" data-v="${days[i-1]??''}"${i>0?'':' disabled'} aria-label="이전 경기일">‹</button><b>${dmd(d)}</b><button class="btn small" data-a="flhDay" data-v="${days[i+1]??''}"${i<days.length-1?'':' disabled'} aria-label="다음 경기일">›</button></div>`;
  const nm=id=>esc(flGameNm(id,F)||'육성 선수'); /* QC2 12-18 #3: kept name first, then roster / archive */
  const rows=F.games.filter(x=>x.d===d).map(x=>{ const mine=x.h===S.me||x.a===S.me; if(mine)return flGameRow(x,S.me,F); /* QC2 12-18 #1: result and home/away for that season's club */
    const dec=[x.w!=null?`승 ${nm(x.w)}`:'',x.l!=null?`패 ${nm(x.l)}`:'',x.sv!=null?`세 ${nm(x.sv)}`:''].filter(Boolean).join(' · ');
    const hr=(x.hr||[]).map(([id,n])=>`${nm(id)}${n>1?' '+n:''}`).join(', ');
    return `<div class="fl-r flh-g${mine?' me':''}"><span class="flh-sc"><span class="${x.as>x.hs?'w':''}">${esc(flhClubLabel(x.a,S.y))} ${x.as}</span> : <span class="${x.hs>x.as?'w':''}">${x.hs} ${esc(flhClubLabel(x.h,S.y))}</span>${x.inn>9?` <span class="small muted">(${x.inn}회)</span>`:''}</span> <span class="small muted">${dec}${hr?` · 홈런 ${hr}`:''}</span></div>`; }).join('');
  return csec(`${S.y} 일정·결과 ${hiI('원정 팀이 왼쪽, 홈 팀이 오른쪽입니다. 우리 경기를 누르면 박스스코어가 열립니다(최근 40경기 보관).')}`,up+nav+`<div class="fl-g">${rows}</div>`,seg); }
/* Team batting / pitching comes from appearances for that club, including Sangmu while serving. */
function flhTeams(S){ const y=S.y, T={}; if(S.F&&!S.F.games.length)return csec(`${y} 팀 기록`,'<p class="flh-note">아직 경기가 없습니다.</p>');
  /* QC2 12-18 #2: a settled season uses the club totals stored at settlement; without them (old saves, older seasons) the kept lines may be only part */
  const kept=S.H&&S.H.tm&&typeof S.H.tm==='object'?S.H.tm:null, part=!kept&&(!!S.H||!S.F);
  for(const [t,o] of Object.entries(kept||flClubTotals(y)))if(o&&typeof o==='object')T[t]={b:Object.assign({},ZB,o.b||{}),p:Object.assign({},ZP,o.p||{}),nb:o.b?1:0,np:o.p?1:0};
  const partial=part&&Object.values(T).some(o=>o.nb||o.np);
  const rs={}; for(const k of ['N','S'])for(const r of S.div?.[k]||[])rs[r[0]]={rs:r[4],ra:r[5],g:r[1]+r[2]+r[3]};
  const ids=[...new Set([...Object.keys(T),...Object.keys(rs)])].map(t=>t===FL_SM?FL_SM:Number(t)).filter(t=>t===FL_SM||Number.isFinite(t));
  if(!ids.length)return csec(`${y} 팀 기록`,'<p class="flh-note">기록 없음</p>');
  /* QC 12-18 #3: a club whose player lines are no longer kept shows — (not stored), a real 0 stays 0 */
  const rows=ids.map(t=>{ const o=T[t]||{b:Object.assign({},ZB),p:Object.assign({},ZP),nb:0,np:0}, b=bRate(o.b), p=pRate(o.p), kb=o.nb>0, kp=o.np>0; return {tid:t,avg:o.b.ab?b.avg:null,obp:flhObpDen(o.b)?b.obp:null,slg:o.b.ab?b.slg:null,ops:o.b.ab?b.ops:null,hr:kb?o.b.hr||0:null,sb:kb?o.b.sb||0:null,rs:rs[t]?.rs??null,era:o.p.outs?p.era:null,whip:o.p.outs?p.whip:null,so:kp?o.p.so||0:null,hra:kp?o.p.hr||0:null,ra:rs[t]?.ra??null}; });
  const gap=rows.some(r=>r.hr==null||r.so==null);
  const f3=k=>r=>r[k]==null?'—':fmt3(r[k]), f2=k=>r=>r[k]==null?'—':r[k].toFixed(2), nn=k=>r=>r[k]==null?'—':r[k];
  const tm={k:'tm',l:'구단',v:r=>flhClubLabel(r.tid,y),f:r=>flhTeam(r.tid,y),cls:'stk'};
  const bat=[tm,{k:'avg',l:'타율',v:r=>r.avg,f:f3('avg')},{k:'obp',l:'출루율',v:r=>r.obp,f:f3('obp')},{k:'slg',l:'장타율',v:r=>r.slg,f:f3('slg')},{k:'ops',l:'OPS',v:r=>r.ops,f:f3('ops')},{k:'hr',l:'홈런',v:r=>r.hr,f:nn('hr')},{k:'sb',l:'도루',v:r=>r.sb,f:nn('sb')},{k:'rs',l:'득점',v:r=>r.rs,f:nn('rs')}];
  const pit=[tm,{k:'era',l:'ERA',v:r=>r.era,f:f2('era'),asc:1},{k:'whip',l:'WHIP',v:r=>r.whip,f:f2('whip'),asc:1},{k:'so',l:'탈삼진',v:r=>r.so,f:nn('so')},{k:'hra',l:'피홈런',v:r=>r.hra,f:nn('hra'),asc:1},{k:'ra',l:'실점',v:r=>r.ra,f:nn('ra'),asc:1}];
  const sm=(gap?'<p class="flh-note">— 선수 기록 미보관</p>':'')+(partial?'<p class="flh-note flh-ink">일부 기록: 결산 합계가 없는 시즌이라 남아 있는 선수 기록만 더했습니다. 은퇴·정리된 선수의 기록은 빠져 있습니다.</p>':'')+(rs[FL_SM]?`<p class="flh-note">상무: ${rs[FL_SM].g}경기 · 득점 ${rs[FL_SM].rs} · 실점 ${rs[FL_SM].ra}</p>`:'');
  const pt=partial?' · 일부 기록':'';
  return `<div class="flh-grid">${csec(`${y} 팀 타격${pt} ${hiI('선수 퓨처스 기록을 구단별로 더했습니다. 상무 복무 중 기록은 상무 팀에 합칩니다. 득점·실점은 경기 결과 기준입니다.')}`,stbl('flhB',bat,rows,{def:{k:'ops',dir:-1},me:r=>r.tid===S.me,rank:true}))}${csec(`${y} 팀 투구${pt}`,stbl('flhP',pit,rows,{def:{k:'era',dir:1},me:r=>r.tid===S.me,rank:true})+sm)}</div>`; }
/* Leaders: live lines when they are still kept, else the stored summary, else 기록 없음. */
/* QC 12-18 #1: a finished season keeps its stored final leaders; live lines only fill a category the summary lacks. */
function flhLeaders(S){ const kept=S.H&&S.H.lead&&typeof S.H.lead==='object'?S.H.lead:null, st=kept&&!S.H.tm?flhLeadSplitOld(S.y,kept):kept; const has=st&&FL_LEAD.every(c=>Array.isArray(st[c.k]));
  if(has)return st; const rows=flPlayerSeason(S.y); if(!rows.length)return st; const live=flLeaders(S.y,5,rows);
  return st?Object.fromEntries(FL_LEAD.map(c=>[c.k,Array.isArray(st[c.k])?st[c.k]:live[c.k]])):live; }
/* QC2 12-18 #4: a summary stored before club splits (no tm) gets them from the kept lines; a player whose lines are gone keeps one club. */
function flhLeadSplitOld(y,st){ let R=null; try{ R=new Map(flPlayerSeason(y).filter(x=>(x.ts||[]).length>1).map(x=>[String(x.p.id)+':'+(x.p.isP?1:0),x])); }catch(e){ R=null; } if(!R||!R.size)return st;
  return Object.fromEntries(Object.entries(st).map(([k,L])=>{ const c=FL_LEAD.find(z=>z.k===k); if(!c||!Array.isArray(L))return [k,L];
    return [k,L.map(e=>{ const x=Array.isArray(e)&&e.length<5?R.get(String(e[0])+':'+(c.p?1:0)):null; return x?[...e,flLeadSplit(c,x)]:e; })]; })); }
/* Club text of a leader line: 'A→B' (2 clubs, in order played) or 'N개 구단'; one club = that club. */
function flhClubLabel(t,y){ return t===FL_SM?'상무':tshort(t,y); }
function flhLeadClub(t,sp,y,b){ if(Array.isArray(sp)&&sp.length>1)return sp.length===2?`${esc(flhClubLabel(sp[0][0],y))}→${esc(flhClubLabel(sp[1][0],y))}`:`${sp.length}개 구단`; return t!=null?`${b?flhBadge(t,y,14)+' ':''}${esc(flhClubLabel(t,y))}`:''; }
function flhLeadCard(S,n,compact){ const L=flhLeaders(S), name=(id,saved)=>S.y<G.year&&saved?saved:G.players[id]?.name||saved;
  const tile=c=>{ const s=(L&&L[c.k]||[]).slice(0,n); const fm=v=>c.f?c.f(v):v;
    const mine=e=>e[2]===S.me||Array.isArray(e[4])&&e[4].some(z=>z[0]===S.me);
    const sp=s.filter(e=>Array.isArray(e[4])&&e[4].length>1), spHelp=sp.length?' '+hiI('구단별 기록 · '+sp.map(e=>`${name(e[0],e[1])}: ${e[4].map(([t,v])=>`${flhClubLabel(t,S.y)} ${v==null?'-':fm(v)}`).join(' → ')}`).join(' / ')):'';
    if(!s.length)return `<div class="ltile"><div class="lh">${c.l}</div><p class="flh-note flh-none">${c.q&&!flClubGames(S.me??-1,S.y)&&!S.F&&!S.H?'기록 없음 (구단 경기 수 미보관)':'기록 없음'}</p></div>`;
    const [id,nmv,t,v,sp1]=s[0], p=G.players[id];
    const team=flhLeadClub(t,sp1,S.y,true);
    return `<div class="ltile"><div class="lh">${c.l}${spHelp}</div><button class="l1${mine(s[0])?' me':''}"${flhCardOpen(id)?` data-a="player" data-v="${id}"`:' disabled'}>${p?avImg(p,true):''}<span><b>${esc(name(id,nmv))}</b><i>${team}</i></span><em class="num">${fm(v)}</em></button>
      <ol>${s.slice(1).map(e2=>{ const [id2,nm2,t2,v2,sp2]=e2; const rk=s.findIndex(z=>Math.abs(z[3]-v2)<1e-9)+1; return `<li class="${mine(e2)?'me':''}"><button${flhCardOpen(id2)?` data-a="player" data-v="${id2}"`:' disabled'}><i>${rk}</i>${esc(name(id2,nm2))} <span class="muted">${flhLeadClub(t2,sp2,S.y,false)}</span><b class="num">${fm(v2)}</b></button></li>`; }).join('')}</ol></div>`; };
  const cats=compact?FL_LEAD.filter(c=>['avg','hr','era','so'].includes(c.k)):FL_LEAD;
  const btn=`<button class="btn small" data-a="flhStats" data-v="${S.y}">전체 기록 표 ›</button>`;
  return csec(`${S.y} 개인 순위 ${hiI(FLH_QUAL)}`,`<div class="ltiles flh-lt">${cats.map(tile).join('')}</div>`,compact?`<button class="btn small" data-a="itab" data-v="flh:lead">더 보기 ›</button>`:btn); }
/* Our 2군 players' season lines, with a link to each player. */
function flhOurs(S){ if(S.me==null)return csec('우리 2군 기록','<p class="flh-note">이 시즌에 맡은 구단이 없습니다.</p>');
  const R=flhClubRows(S.y,S.me); if(!R.length)return csec(`${S.y} 우리 2군 기록`,'<p class="flh-note">기록 없음</p>');
  const nm={k:'name',l:'선수',v:r=>r.p.name,f:r=>{ const a=flAgeAt(r.p,S.y); return `${flhPlayerName(r.p.id,r.p.name)}${a!=null?` <span class="small muted">${a}</span>`:''}`; },cls:'stk'}; /* QC2 12-18 #5: age in that season */
  let act=null; try{ act=entryOn()?new Set(actOf(G.user).map(p=>p.id)):null; }catch(e){ act=null; } /* QC 12-18 #5: off-season pool is not the 1군 entry */
  const where=r=>flhWhere(G.players[r.p.id],act), wh={k:'where',l:'지금',v:where,f:r=>esc(where(r))||'-'};
  const B=R.filter(x=>!x.p.isP).map(x=>({...x,r:bRate(x.h)})), P=R.filter(x=>x.p.isP).map(x=>({...x,r:pRate(x.h)}));
  const bat=[nm,{k:'pos',l:'포지션',v:r=>POSS[r.h.pos||r.p.pos]||r.h.pos||r.p.pos||''},wh,{k:'g',l:'경기',v:r=>r.h.g||0},{k:'pa',l:'타석',v:r=>r.h.pa||0},{k:'avg',l:'타율',v:r=>r.h.ab?r.r.avg:null,f:r=>r.h.ab?fmt3(r.r.avg):'-'},{k:'obp',l:'출루율',v:r=>flhObpDen(r.h)?r.r.obp:null,f:r=>flhObpDen(r.h)?fmt3(r.r.obp):'-'},{k:'slg',l:'장타율',v:r=>r.h.ab?r.r.slg:null,f:r=>r.h.ab?fmt3(r.r.slg):'-'},{k:'ops',l:'OPS',v:r=>r.h.ab?r.r.ops:null,f:r=>r.h.ab?fmt3(r.r.ops):'-'},{k:'hr',l:'홈런',v:r=>r.h.hr||0},{k:'rbi',l:'타점',v:r=>r.h.rbi||0},{k:'sb',l:'도루',v:r=>r.h.sb||0}];
  const pit=[nm,wh,{k:'g',l:'경기',v:r=>r.h.g||0},{k:'gs',l:'선발',v:r=>r.h.gs||0},{k:'ip',l:'이닝',v:r=>r.h.outs||0,f:r=>ipStr(r.h.outs||0)},{k:'era',l:'ERA',v:r=>r.h.outs?r.r.era:null,f:r=>r.h.outs?r.r.era.toFixed(2):'-',asc:1},{k:'wl',l:'승-패',v:r=>r.h.w||0,f:r=>`${r.h.w||0}-${r.h.l||0}`},{k:'sv',l:'세이브',v:r=>r.h.sv||0},{k:'hld',l:'홀드',v:r=>r.h.hld||0},{k:'so',l:'탈삼진',v:r=>r.h.so||0},{k:'whip',l:'WHIP',v:r=>r.h.outs?r.r.whip:null,f:r=>r.h.outs?r.r.whip.toFixed(2):'-',asc:1}];
  const help=hiI('이 시즌 우리 구단 2군 경기 기록입니다. 1군에 있는 선수도 2군에서 뛴 경기만 셉니다. 상무 복무 중에 상무에서 뛴 기록은 제외합니다. 이름을 누르면 선수 화면이 열립니다.');
  return `<div class="flh-grid">${csec(`${S.y} 우리 2군 타자 ${B.length}명 ${help}`,stbl('flhOB',bat,B,{def:{k:'pa',dir:-1}}))}${csec(`${S.y} 우리 2군 투수 ${P.length}명`,stbl('flhOP',pit,P,{def:{k:'ip',dir:-1}}))}</div>`; }
function futHubView(){ const ys=flhYears(), y=flhYear(), S=flhSeason(y);
  const it=inTabs('flh',[['sum','요약'],['stand','순위'],['games','일정·결과'],['lead','개인 순위'],['team','팀 기록'],['ours','우리 2군']],'sum');
  const status=S.F&&!S.F.games.length&&!S.done?'개막 전':S.F?(S.done?`시즌 종료 · ${S.F.games.length}경기`:`진행 중 · ${S.F.games.length}경기`):S.H?`시즌 종료 · ${S.H.n}경기`:'보관된 선수 기록';
  const champ=S.done&&S.div?['N','S'].map(k=>{ const row=S.div[k]?.[0]; return row&&row[1]+row[2]+row[3]>0?`${flhDivName(k)} ${row[0]===FL_SM?'상무':esc(tshort(row[0],y))}`:''; }).filter(Boolean).join(' · '):'';
  const chips=ys.length>1?`<label class="stx-select"><span>시즌</span><span class="stx-value" aria-hidden="true">${y}년</span><select data-a="flhY" aria-label="시즌">${ys.map(v=>`<option value="${v}"${v===y?' selected':''}>${v}년</option>`).join('')}</select></label>`:'';
  const head=`<div class="row between wrapr flh-top"><div class="row wrapr"><h2 class="sec">${y} 퓨처스리그 ${hiI(FLH_RULE)}</h2><span class="flh-stat">${status}${champ?` · 우승 ${champ}`:''}</span></div><div class="row wrapr">${chips}</div></div>`;
  if(!ys.length&&!G.fl)return `<div class="flh ws-own">${head}${csec('퓨처스리그','<p class="flh-note">아직 퓨처스리그 기록이 없습니다. 정규시즌이 열리면 1군 경기 주간의 화·수·목·토·일에 2군 경기가 열립니다.</p>')}</div>`;
  const body=it.cur==='stand'?flhStand(S):it.cur==='games'?flhGames(S):it.cur==='lead'?flhLeadCard(S,5,false):it.cur==='team'?flhTeams(S):it.cur==='ours'?flhOurs(S):flhSummary(S);
  return `<div class="flh ws-own">${head}<div class="no-hoist flh-nav">${it.bar}</div><div class="flh-body">${body}</div></div>`; }
Object.assign(A,{
  flhY(v){ UI.flhY=+v; UI.flhD=null; render(); },
  flhDay(v){ if(v!==''&&v!=null){ UI.flhD=+v; render(); } },
  flhOurs(v){ UI.flhOurs=+v===1?1:0; render(); },
  flhStats(v){ UI.stx=Object.assign({},UI.stx||{},{lvl:'퓨처스',y:+v||G.year,team:'all'}); UI.lrec='bat'; A.go('league:rec'); }
});
