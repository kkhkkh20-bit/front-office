/* ===== Other clubs use our own 구단 정보 page (owner 11-27, FM-style other-club menu) =====
 KBO clubs: clubFm(tid) (35_club.js) renders the same cards read-only (public values only, navigation buttons only), with the
 FM-style other-club menu 개요 · 선수단 · 스태프 · 일정·결과 · 이적 기록 · 시즌·명예 · 연대기 (teamProfile) and, from the roster
 tab, 개요 · 선수 명단 · 전력 구성 · 스태프. Overseas clubs: the same card frames (fxc-*) filled from the overseas public data;
 cards without a data source show '정보 없음' inside the same frame. */
const chNone=t=>`<p class="fx-none">${t||'정보 없음'}</p>`;
/* 일정·결과: whole season, results (public box scores) and the remaining schedule */
function clubSchedView(tid){ const tl=tlOf(tid), md=d=>{ const o=dobj(d); return `${o.m}/${o.d}`; };
  const res=tl.slice().reverse().map(x=>`<tr><td>${md(x[5])}</td><td>${x[3]===1?'홈':'원정'}</td><td><span class="ch-op">${badge(x[4],16)}${esc(tnick(x[4]))}</span></td><td class="${x[0]>0?'good':x[0]<0?'bad':''}"><b>${x[0]>0?'승':x[0]<0?'패':'무'}</b> ${x[1]}-${x[2]}</td></tr>`).join('');
  let fut=[]; try{ fut=teamGames(tid,G.day+1,200); }catch(e){}
  const nx=fut.map(g=>`<tr><td>${md(g.d)}</td><td>${g.ps?esc(g.ps):g.home?'홈':'원정'}</td><td><span class="ch-op">${badge(g.op,16)}${esc(tnick(g.op))}</span></td><td class="muted">예정</td></tr>`).join('');
  const r=G.sea&&G.sea.rec&&G.sea.rec[tid];
  return `<div class="ch-sched"><section class="card"><h3>결과 <span class="small muted">${r?`${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''}`:''}</span></h3>${res?`<div class="ch-tw"><table class="tbl"><thead><tr><th>날짜</th><th>장소</th><th>상대</th><th>결과</th></tr></thead><tbody>${res}</tbody></table></div>`:chNone('아직 치른 경기가 없습니다.')}</section><section class="card"><h3>남은 일정 <span class="small muted">${fut.length}경기</span></h3>${nx?`<div class="ch-tw"><table class="tbl"><thead><tr><th>날짜</th><th>장소</th><th>상대</th><th></th></tr></thead><tbody>${nx}</tbody></table></div>`:chNone('남은 경기가 없습니다.')}</section></div>`; }
/* 이적 기록: public moves in and out of the club (G.moves) */
function clubMovesView(tid){ const L=(G.moves||[]).filter(m=>m.from!==m.to&&(m.to===tid||m.from===tid)).slice(0,120);
  const row=m=>{ const inn=m.to===tid, other=inn?m.from:m.to; return `<tr><td>${m.y}</td><td><span class="pill ${inn?'good':''}">${inn?'영입':'이탈'}</span></td><td>${G.players[m.pid]?`<button class="lnk" data-a="player" data-v="${m.pid}">${esc(m.n)}</button>`:esc(m.n)}</td><td>${esc(m.pos||'')}</td><td>${esc(m.t)}</td><td>${other!=null&&G.teams[other]?`<span class="ch-op">${badge(other,16)}${esc(tshort(other))}</span>`:m.t==='해외 진출'||m.t==='해외 복귀'?'해외 구단':'-'}</td><td class="ch-note">${esc(m.note||'')}</td></tr>`; };
  return `<section class="card ch-moves"><h3>이적 기록 <span class="small muted">최근 ${L.length}건 · 공개된 이동</span></h3>${L.length?`<div class="ch-tw"><table class="tbl"><thead><tr><th>연도</th><th>구분</th><th>선수</th><th>포지션</th><th>방식</th><th>상대 구단</th><th>조건</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`:chNone('보관된 이적 기록이 없습니다.')}</section>`; }
/* ---------- overseas club: the same cards ---------- */
function ovClubFm(lg,c,y,players){ const F=fxFact, r=ovlTeamRec(lg,c,y), years=G.ovl&&G.ovl[lg]?ovlYears(lg):[], titles=(G.ovl?.[lg]?.h||[]).filter(h=>h.ch===c).map(h=>h.y);
  const info=fxBox('fxc-info',fxHead(ovBadge(lg,c,32)+esc(ovlNm(lg,c)),esc(OVL_LBL[lg]||lg)),`<div class="fx-facts">${F('리그',esc(OVL_LBL[lg]||lg))}${F('지구',r?esc(r.dn):'-')}${F('구단 명성',(()=>{ try{ return ovClubFame(lg,c)+hiI(OV_CLUB_FAME_HELP); }catch(x){ return '-'; } })())}${F('홈 평균 관중','정보 없음')}</div><div class="fx-facts">${F('리그 순위',r?`${r.rk}위<small>${r.w}승 ${r.l}패</small>`:'-')}${F('우승',titles.length?titles.length+'회':'없음')}${F('공개 선수',players.length+'명')}${F('한국 선수',players.filter(p=>p.abr).length+'명')}</div>`);
  const fac=fxBox('fxc-fac',fxHead('훈련 시설'),chNone('해외 구단 시설 자료가 없습니다.'));
  const fin=fxBox('fxc-fin',fxHead('재정'),chNone('해외 구단 재정 자료가 없습니다.'));
  let L=null; try{ L=y===G.year?ovrClubLineup(lg,c):null; }catch(e){}
  const pm=new Map(players.map(p=>[String(p.id),p])), nm=x=>{ const p=pm.get(String(x.id)); return p?`<button class="lnk" data-a="ovlPlayer" data-v="${esc(String(p.id))}">${esc(p.name)}</button>`:''; };
  const li=(rows,lab)=>rows.map((x,i)=>{ const n=nm(x); return n?`<div><span>${lab?lab(x,i):i+1}</span>${n}<b class="muted">${esc(x.pos?POSK[x.pos]||x.pos:'')}</b></div>`:''; }).join('');
  const form=fxBox('fxc-form',fxHead('선발 명단'),L?`<div class="ibd-form"><div class="ibd-plist"><h4>선발 타순</h4>${li(L.batting)||chNone()}</div><div class="ibd-plist"><h4>선발진</h4>${li(L.rotation.slice(0,5))||chNone()}<h4>불펜 핵심</h4>${li(L.bullpen.slice(0,3),(x,i)=>i?'':'마무리')||chNone()}</div></div>`:chNone('선발 명단은 현재 시즌만 공개됩니다.'),`<button class="btn small" data-a="ovClubTab" data-v="roster">선수단 ›</button>`);
  const stad=fxBox('fxc-stad',fxHead('홈구장'),chNone('해외 구단 구장 자료가 없습니다.'));
  const bat=players.filter(p=>!p.isP&&p.h&&(p.h.pa||0)>=30).sort((a,b)=>bRate(b.h).ops-bRate(a.h).ops), pit=players.filter(p=>p.isP&&p.h&&(p.h.outs||0)>=30).sort((a,b)=>pRate(a.h).era-pRate(b.h).era), young=players.filter(p=>Number.isFinite(p.age)&&p.age<=23).sort((a,b)=>a.age-b.age||String(a.id).localeCompare(String(b.id)));
  const who=(role,p,line)=>p?`<button class="fx-who" data-a="ovlPlayer" data-v="${esc(String(p.id))}"><div><i>${role}</i><b>${esc(p.name)}</b><span>${esc(p.pos||'')}${Number.isFinite(p.age)?` · ${p.age}세`:''}</span><span>${line||''}</span></div></button>`:`<div class="fx-who"><div><i>${role}</i><b class="muted">정보 없음</b></div></div>`;
  const ppl=fxBox('fxc-ppl',fxHead('주요 인물'),`<div class="fx-who"><div><i>감독</i><b class="muted">정보 없음</b></div></div>`+who('핵심 타자',bat[0],bat[0]?`OPS ${fmt3(bRate(bat[0].h).ops)} · ${bat[0].h.hr||0}홈런`:'')+who('핵심 투수',pit[0],pit[0]?`ERA ${pRate(pit[0].h).era.toFixed(2)} · ${ipStr(pit[0].h.outs)}이닝`:'')+who('유망주',young[0],''));
  const col=(h,X,none)=>`<div class="fx-col"><h4>${h}</h4>${X.length?X.join(''):`<p class="fx-none">${none}</p>`}</div>`;
  const pers=fxBox('fxc-pers',fxHead('인물'),`<div class="fx-cols">${col('한국 선수',players.filter(p=>p.abr).map(p=>`<button class="fx-li" data-a="ovlPlayer" data-v="${esc(String(p.id))}"><b>${esc(p.name)}</b><span>${esc(p.pos||'')}</span></button>`),'없음')}${col('타격 상위',bat.slice(1,5).map(p=>`<button class="fx-li" data-a="ovlPlayer" data-v="${esc(String(p.id))}"><b>${esc(p.name)}</b><span>OPS ${fmt3(bRate(p.h).ops)}</span></button>`),'공개 기록 없음')}${col('투구 상위',pit.slice(1,5).map(p=>`<button class="fx-li" data-a="ovlPlayer" data-v="${esc(String(p.id))}"><b>${esc(p.name)}</b><span>ERA ${pRate(p.h).era.toFixed(2)}</span></button>`),'공개 기록 없음')}${col('부상 선수',[],'정보 없음')}</div>`);
  const hof=fxBox('fxc-hof',fxHead('명예의 전당'),`<div class="fx-tros"><div class="fx-tro${titles.length?'':' none'}">${trophyImg(44)}<b>${titles.length}</b><span>리그 우승</span><i>${titles.slice(-3).join(', ')}</i></div></div>`,`<button class="btn small" data-a="ovClubTab" data-v="rec">기록 ›</button>`);
  const uni=fxBox('fxc-uni',fxHead('유니폼'),chNone('유니폼 그림이 없습니다.'));
  const seas=years.slice(0,6).map(yy=>{ const q=ovlTeamRec(lg,c,yy); return q?`<div class="fx-g ${q.ch?'w':''}"><b>${yy}</b><span>${q.w}승 ${q.l}패</span><em>${q.live?`${q.rk}위 · 진행 중`:q.ch?'우승':q.ru?'준우승':`${esc(q.dn)} ${q.rk}위`}</em></div>`:''; }).join('');
  const sch=fxBox('fxc-sch',fxHead('시즌 성적'),`<div class="fx-gs">${seas||chNone('보관된 시즌 기록이 없습니다.')}</div>`);
  return `<div class="fmx fmx-club nolink ws-own ov-fmx" data-club-view="ovs:${esc(lg)}:${c}">${info}${fac}${fin}${form}${stad}${ppl}${pers}${hof}${uni}${sch}</div>`; }
function ovClubRecords(lg,c){ const years=G.ovl&&G.ovl[lg]?ovlYears(lg):[]; const rows=years.map(y=>{ const q=ovlTeamRec(lg,c,y); return q?`<tr><td>${y}</td><td>${esc(q.dn)}</td><td>${q.rk}위</td><td>${q.w}-${q.l}</td><td>${q.w+q.l?fmt3(q.w/(q.w+q.l)):'-'}</td><td>${q.live?'진행 중':q.ch?'우승':q.ru?'준우승':q.po?'포스트시즌':'-'}</td><td><button class="tc-i" data-a="ovClubYear" data-v="${y}">선수단</button></td></tr>`:''; }).join('');
  return `<section class="card ch-rec"><h3>시즌별 성적</h3>${rows?`<div class="ch-tw"><table class="tbl"><thead><tr><th>시즌</th><th>지구</th><th>순위</th><th>승-패</th><th>승률</th><th>결과</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:chNone('보관된 시즌 기록이 없습니다.')}</section>`; }
/* opening another club (an action) assigns its photos once, the same rule as clubFaceAssign; renders stay pure */
function chFaces(tid){ try{ if(tid==null||tid===G.user&&!G.unemp)return; clubFaceAssign(tid); const m=G.mgr&&G.mgr[tid]; if(m)avImg({persona:'mgr',pid:m.id,name:m.name,age:m.age,team:tid},true); }catch(e){} }
{ const L0=A.lteam, R0=A.lteamRos, T0=A.teamInspect; Object.assign(A,{ lteam(v){ if(v!=='')chFaces(+v); return L0.call(A,v); }, lteamRos(v){ if(v!=='')chFaces(+v); return R0.call(A,v); }, teamInspect(v){ chFaces(Number(v)); return T0.call(A,v); } }); }
Object.assign(A,{
  chTab(v){ const insp=UI.clubInspect!=null&&UI.clubInspect!==G.user;
    if(insp){ A.teamInspectTab(v==='home'?'overview':v==='list'||v==='depth'?'roster':v); return; }
    if(v==='chron'){ const tid=UI.rosterTeam; if(tid!=null){ A.teamInspect(tid); A.teamInspectTab('chron'); } return; }
    UI.it=UI.it||{}; UI.it.roster=v; render(); },
  ovClubTab(v){ UI.ovClubTab=['home','roster','rec'].includes(v)?v:'home'; renderSheet(); }
});
