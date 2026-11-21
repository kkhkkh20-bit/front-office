/* Public postseason view only: never read raw future participants/results for the main card. */
const PS_MAIN_PHOTOS={stadium:true,regular:true};
function psMainData(){
  if(!G.ps||typeof bkData!=='function')return null;
  const held=spoilG();if(held&&!['tb',...BK_R.map(r=>r[0])].some(k=>(held.kind||'').startsWith(ROUNDK[k]+' ')))return null; /* a held regular-season result may still decide these seeds */
  const D=bkData(psYearOf(G.ps)); if(!D.now||D.tbHid?.length)return null;
  const rounds=BK_R.map(r=>({r,s:bkSeries(D,r),games:bkGames(D,r)||[]}));
  let v=rounds.find(x=>x.s.c); /* includes the held game's pre-result series, before raw cur */
  if(!v&&D.cur&&D.cur.round==='tb'){const c=D.cur,i=c.gi,h=c.homes?.[i]??c.hi,d=c.days?.[i];if(d==null)return null;v={r:['tb'],s:c,games:[{i,d,h,a:h===c.hi?c.lo:c.hi,st:'now'}]};} /* seeds[0] remains null until a first-place tiebreaker is disclosed */
  if(!v){v=rounds.slice().reverse().find(x=>x.s.r);if(!v)return null;const end=D.resD[v.r[0]]??v.games.slice(-1)[0]?.d;if(end==null||G.day>end+2)return null;}
  const g=v.games.find(x=>x.hidden)||v.games.find(x=>x.st==='now')||v.games.filter(x=>x.p).slice(-1)[0];
  if(!g||g.h==null||g.a==null)return null;
  return {D,...v,g,title:!G.unemp&&D.seeds[0]===G.user&&(v.r[0]==='tb'||v.r[0]==='wc'&&g.i===0&&!g.p&&!g.hidden)};
}
function psMainCard(compact){
  const V=psMainData();if(!V)return '';const {D,r,s,g,title}=V;
  const status=g.hidden?'미확인':g.p?'경기 종료':'경기 예정',score=g.p?`${g.p.as}:${g.p.hs}`:'VS';
  const club=t=>`<span class="ps-main-team">${badge(t,compact?30:64)}<b>${esc(bkNick(D,t))}</b></span>`;
  sceneProbe();const stadium=SCENE_OK===true&&PS_MAIN_PHOTOS.stadium?'<img class="ps-match-photo" src="assets/v2_1/stadiums/city_night.webp" width="1672" height="941" alt="야간 야구장 분위기 이미지" decoding="async" onerror="PS_MAIN_PHOTOS.stadium=false;this.remove()">':'';const photo=title&&SCENE_OK===true&&PS_MAIN_PHOTOS.regular?'<img class="ps-title-photo" src="assets/v16/champ/moment/moment_06_day_dugout.webp" width="1600" height="900" alt="정규시즌 우승을 축하하는 선수단 장면" decoding="async" onerror="PS_MAIN_PHOTOS.regular=false;this.remove()">':'';
  const last=V.games.filter(x=>x.p).slice(-1)[0],lastLine=!g.p&&last?`<p class="ps-main-last">${last.i+1}차전 ${esc(bkNick(D,last.a))} ${last.p.as} : ${last.p.hs} ${esc(bkNick(D,last.h))}</p>`:'';
  const regular=title?`<div class="ps-main-title">${photo}<div><span>${D.y} 정규시즌 우승</span><strong>${esc(bkNick(D,G.user))}, 축하합니다!</strong><p>가을야구에서 이어갈 도전을 기대합니다.</p></div></div>`:'';
  return `<section class="ps-main${compact?' hw-panel hw-postseason':''}" aria-label="가을야구 메인">${regular}<div class="ps-main-match">${stadium}<header><span>${D.y} 가을야구</span><i class="ps-main-state${g.hidden?' held':''}">${status}</i></header><h2 class="ps-main-round">${ROUNDK[r[0]]} ${g.i+1}차전</h2><div class="ps-main-duel">${club(g.a)}<strong class="ps-main-score">${score}</strong>${club(g.h)}</div><p class="ps-main-series">시리즈 ${esc(bkNick(D,s.hi))} ${s.wh??0}승 · ${esc(bkNick(D,s.lo))} ${s.wl??0}승</p>${lastLine}<footer><span>${dmd(g.d)} · ${esc(bkNick(D,g.h))} 홈</span><button class="btn small" data-a="psOpen">대진표</button></footer></div></section>`;
}
/* 가을야구 진행 중 홈: 라운드별 대진·시리즈 전적과 지금 진행 중인 시리즈를 한눈에 */
function homePsPanel(){ const D=bkData(psYearOf(G.ps)); const nm={wc:'와일드카드',spo:'준플레이오프',po:'플레이오프',ks:'한국시리즈'};
  const rows=BK_R.map(r=>{ const S=bkSeries(D,r); const cur=!!S.c; const st=S.win!=null?'종료':cur?'진행 중':'대기'; const t=x=>x!=null?`${badge(x,17)}<b>${esc(tshort(x))}</b>`:'<b class="muted">미정</b>';
    return `<tr class="${cur?'own':''}${S.hi===G.user||S.lo===G.user?' me':''}"><td>${nm[r[0]]}</td><td><span class="hw-ps-t${S.win!=null&&S.win!==S.hi?' lose':''}">${t(S.hi)}</span></td><td class="num">${S.wh??0}-${S.wl??0}</td><td><span class="hw-ps-t${S.win!=null&&S.win!==S.lo?' lose':''}">${t(S.lo)}</span></td><td class="muted">${st}</td></tr>`; }).join('');
  const c=BK_R.map(r=>bkSeries(D,r).c).find(Boolean)||D.cur; const head=c&&c.round==='tb'?'순위 결정전':c?`${nm[c.round]||''} ${c.gi+1}차전 예정`:'';
  return `<section class="hw-panel hw-stand hw-ps"><header><h2>${psYearOf(G.ps)} 포스트시즌 <small class="muted">${esc(head)}</small></h2><button class="tc-i" data-a="psOpen">대진표</button></header><table><thead><tr><th>라운드</th><th>상위</th><th>전적</th><th>하위</th><th></th></tr></thead><tbody>${rows}</tbody></table></section>`; }
/* 노트북 홈: 오늘 할 일·기사·순위·다음 경기를 고정된 본문 안에 배치한다. */
function homeStandingPanel(){
  if(G.ps&&!G.ps.done&&typeof bkData==='function')try{ return homePsPanel(); }catch(e){} /* 가을야구 중에는 순위 대신 대진(사용자 11-08) */
  { const py=preSeasonY(); if(py){ /* 결산 뒤·개막 전: 새 시즌 0승 0패와 예상 순위(사용자 11-09) */
    const rows=projNow().map((x,i)=>`<tr class="${x.tid===G.user?'own':''}${i===4?' cut':''}"><td>${i+1}</td><td><button data-a="lteamGo" data-v="${x.tid}">${badge(x.tid,17)}<b>${esc(tnick(x.tid))}</b></button></td><td>0-0</td></tr>`).join('');
    return `<section class="hw-panel hw-stand"><header><h2>${py} 시즌 <small class="muted">예상 순위</small></h2><button class="tc-i" data-a="go" data-v="league:stand">전체</button></header><table><thead><tr><th>예상</th><th style="text-align:left">구단</th><th>승-패</th></tr></thead><tbody>${rows}</tbody></table></section>`; } }
  /* 리그 순위 + 팀 지표(득실·최근 5경기). 시즌 중엔 올해, 비시즌엔 지난 시즌 최종(사용자 11-06: 리그 팀 지표를 홈으로) */
  let {order,live,y}=standOrder(); if(!live&&!(order&&order.length)){ order=standingsNow(); live=true; } const ranks=[], L=order.map((x,i)=>{ ranks[i]=live&&i&&tieOf(order[i-1],x)?ranks[i-1]:i+1; return {...x,rank:ranks[i]}; });
  const rows=L.map((x,i)=>{ const sp=live?splitOf(x.tid):null, d=sp?sp.rs-sp.ra:null; return `<tr class="${x.tid===G.user?'own':''}${i===4?' cut':''}"><td>${x.rank}</td><td><button data-a="lteamGo" data-v="${x.tid}">${badge(x.tid,17)}<b>${esc(tnick(x.tid))}</b></button></td><td>${x.w}-${x.l}${x.t?'-'+x.t:''}</td><td>${i?gbStr(gbOf(L[0],x)):'-'}</td><td class="${d>0?'pos':d<0?'neg':''}">${sp&&sp.n?(d>0?'+':'')+d:'-'}</td><td>${live?fxForm(tlOf(x.tid).slice(-5)):''}</td></tr>`; }).join('');
  return `<section class="hw-panel hw-stand"><header><h2>${live?'리그 순위':y+' 최종 순위'}</h2><button class="tc-i" data-a="go" data-v="league:stand">전체</button></header><table><thead><tr><th>순위</th><th>구단</th><th>승-패</th><th>차</th><th>득실</th><th>최근 5</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}
/* 경기 일정·결과: 지난 3경기 결과 + 다음 4경기(장소·상대 순위·우리 예상 선발). 중계로 볼 경기 결과는 숨긴다 */
function homeSchedPanel(){ const sg=spoilG(), SO=standOrder(), st=SO.order, rk=tid=>{ const i=st.findIndex(x=>(x.tid??x)===tid)+1; return i?(SO.live?i+'위':`작년 ${i}위`):''; }, /* 시즌 전에는 지난 시즌 순위라고 밝힌다(리뷰 11-08) */ md=d=>{ const o=dobj(d); return `${o.m}/${o.d} ${WD[o.w]}`; };
  const past=tlOf(G.user).filter(x=>!(sg&&sg.day===x[5]&&(sg.home===G.user||sg.away===G.user))).slice(-2);
  let spm={}; try{ for(const g of projStarters(G.user,10))if(g.sp)spm[g.d]=g.sp; }catch(e){}
  const fut=nextGames(10), /* 남은 일정을 최대한(칸 안에서 스크롤, 사용자 11-07) */ row=(d,home,op,mid,end,cls)=>`<button class="hw-sr${cls?' '+cls:''}" data-a="calJump" data-v="${d}"><span>${md(d)}</span><i>${home?'홈':'원정'}</i><span class="hw-sr-op">${badge(op,16)}<b>${esc(tnick(op))}</b></span><em>${mid}</em><small>${end}</small></button>`;
  const P=past.map(x=>row(x[5],x[3]===1,x[4],`<span class="${x[0]>0?'good':x[0]<0?'bad':'muted'}">${x[0]>0?'승':x[0]<0?'패':'무'} ${x[1]}:${x[2]}</span>`,'','past')).join(''), F=fut.map(g=>row(g.d,g.home,g.op,rk(g.op)||'-',spm[g.d]?`선발 ${esc(spm[g.d].name)}`:'')).join('');
  return `<section class="hw-panel hw-sched"><header><h2>경기 일정·결과</h2><button class="tc-i" data-a="calOpen">달력</button></header>${P||F?`<div class="hw-sl">${P}${P&&F?'<hr>':''}${F}</div>`:'<p class="hw-hint">시즌 일정이 확정되면 표시합니다.</p>'}</section>`; }
/* 리그 부문별 1위: 리그 기록 화면과 같은 항목·기준(규정 타석·이닝) */
/* 결과를 가린 중계가 있으면 그날 기록이 든 패널은 잠시 가린다(플레이테스트 4 #1) */
function spoilPanel(cls,title){ return spoilG()?`<section class="hw-panel ${cls}"><header><h2>${esc(title)}</h2></header><p class="hw-hint">보던 중계를 마치면 오늘 경기 기록까지 반영해 보여 드립니다.</p>${UI.castRet&&UI.castRet.parked?'<button class="btn small" data-a="castResume">중계 이어 보기</button>':''}</section>`:''; }
function homeLeagueTopPanel(){ { const sp=spoilPanel('hw-ltop','리그 부문별 1위'); if(sp)return sp; } const {y,live}=standOrder(), yy=live?G.year:y; const rows=playerRows(yy); const want=['타율','홈런','타점','안타','도루','OPS','평균자책점','승리','탈삼진','세이브','홀드','WHIP']; /* 12개 부문, 얼굴과 함께(사용자 11-07) */
  const C=leaderCats(rows,yy).filter(c=>want.includes(c[0])).map(([l,L,f,show])=>{ const x=L.length?L.reduce((a,b)=>f(b)>f(a)?b:a):null; return {l,x,v:x?(show?show(x):f(x)):null}; });
  return `<section class="hw-panel hw-ltop"><header><h2>리그 부문별 1위 <small class="muted">${yy}</small></h2><button class="tc-i" data-a="go" data-v="league:rec">기록</button></header><div class="hw-lt">${C.map(c=>{ const t=c.x?(c.x.h.t??c.x.p.team):null; return c.x?`<button class="hw-lr${t===G.user?' own':''}" data-a="player" data-v="${c.x.p.id}"><span class="hw-lr-f">${avImg(c.x.p)}</span><i>${c.l}</i><b>${esc(c.x.p.name)}</b>${t!=null?badge(t,14):''}<em class="num">${c.v}</em></button>`:`<div class="hw-lr"><i>${c.l}</i><b class="muted">기록 없음</b></div>`; }).join('')}</div></section>`; }
/* 우리 팀 선수: 부문별 팀 1위(리그 화면과 같은 기준) */
function homeLeadersPanel(){ { const sp=spoilPanel('hw-leaders','우리 팀 선수'); if(sp)return sp; } const {y,live}=standOrder(), yy=live?G.year:y; const mine=playerRowsT(yy,G.user), B=mine.filter(x=>!x.p.isP), P=mine.filter(x=>x.p.isP);
  return `<section class="hw-panel hw-leaders"><header><h2>우리 팀 선수 <small class="muted">${yy}</small></h2><button class="tc-i" data-a="recGo" data-v="bat:ops">기록</button></header><div class="fx-pls">${fxStar('최다 홈런',fxTop(B,x=>x.h.hr),x=>x.h.hr+'홈런')}${fxStar('타자 최고 WAR',fxTop(B,x=>x.w),x=>'WAR '+x.w.toFixed(1))}${fxStar('최다 승리',fxTop(P,x=>x.h.w||0),x=>(x.h.w||0)+'승')}${fxStar('투수 최고 WAR',fxTop(P,x=>x.w),x=>'WAR '+x.w.toFixed(1))}${fxStar('최다 안타',fxTop(B,x=>x.h.h||0),x=>(x.h.h||0)+'안타')}${fxStar('최다 탈삼진',fxTop(P,x=>x.h.so||0),x=>(x.h.so||0)+'탈삼진')}</div></section>`; }
function homeNewsPanel(){
  const N=(G.news||[]).filter(n=>!n.oth).slice(0,4),n=N.find(n=>n.id===UI.homeNews)||N[0],p=n?.ref!=null?G.players[n.ref]:null;
  return `<section class="hw-panel hw-news"><header><h2>구단 뉴스</h2><button class="tc-i" data-a="go" data-v="club:news">전체</button></header>${n?`<article><div class="hw-news-art">${p?avImg(p,true):badge(G.user,60)}<span><b>${esc(n.o)}</b><small>${n.by?esc(n.by)+' 기자 · ':''}${dsh(n.d)}</small></span></div><span class="hw-kicker">${esc(n.k||'구단 소식')}</span><h3>${esc(n.t)}</h3><p>${esc(n.b||'')}</p><button class="btn small" data-a="go" data-v="club:news">기사 전체 읽기</button></article><div class="hw-news-list">${N.filter(x=>x.id!==n.id).slice(0,2).map(x=>`<button data-a="homeNews" data-v="${x.id}"><span>${esc(x.k||'소식')} · ${dsh(x.d)}</span><b>${esc(x.t)}</b></button>`).join('')}</div>`:'<p class="hw-hint">구단 소식이 들어오면 여기에 표시합니다.</p>'}</section>`;
}
/* FM 홈처럼 예산 카드 세 장(이용 가능 금액·이번 시즌 지출·진행 막대, 피드백 11-09q). 수입·지출 그래프는 재정 화면에 */
function homeFinancePanel(){const b=budget(),t=team(G.user);
  return `<section class="hw-panel hw-finance"><header><h2>예산</h2><button class="tc-i" data-a="go" data-v="club:fin">재정</button></header>${bspCards(true)}<p class="small hw-fx">보유 자금 ${money(t.cash)} · 연말 예상 <span class="${b.endCash<0?'bad':''}">${money(Math.round(b.endCash))}</span> · 구단주 신뢰 ${Math.round(t.trust)}</p></section>`;}
/* 경기가 없는 기간(시즌 끝): 다음 경기 칸에 올 시즌 결산과 구단 연대기 최근 일 */
function homeSeasonEnd(){ const C=clubChron(G.user).filter(c=>c.y===G.year), se=C.filter(c=>c.k==='season').pop(), rec=C.filter(c=>c.k!=='season').slice(-4).reverse();
  return `<div class="hw-season"><span class="hw-kicker">${G.year} 시즌 결산</span><b>${esc(se?se.t:(r=>`${r.w}승 ${r.l}패${r.t?' '+r.t+'무':''}`)(G.sea.rec[G.user]))}</b>${rec.length?`<ul>${rec.map(c=>`<li><i>${c.d==null?'일자 기록 없음':dsh(c.d)}</i> ${esc(c.t)}</li>`).join('')}</ul>`:''}<p class="hw-hint">다음 시즌을 준비하고 있습니다.</p></div>`; }
function homeMatchPanel(){const ps=psMainCard(true);if(ps)return ps;const n=nextGames(1)[0],recent=G.res&&G.games[G.res.i],planned=n&&G.watchPlanned?.day===n.d;
  return `<section class="hw-panel hw-match"><header><h2>${G.matchAwait?'경기 시작 대기':'다음 경기'}</h2><button class="tc-i" data-a="go" data-v="league:score">일정</button></header>${n?`<div class="hw-match-main"><span class="hw-kicker">${dmd(n.d)} · ${n.home?'홈':'원정'}${planned?' · 중계 예정':n&&G.simPlanned?.day===n.d?' · 결과만 보기 예정':''}</span>${homeSpDuel(n)||`<div class="hw-match-teams"><span class="hw-mt">${badge(G.user,64)}<b>${esc(tshort(G.user))}</b></span><small>vs</small><span class="hw-mt">${badge(n.op,64)}<b>${esc(tshort(n.op))}</b></span></div>`}<button class="btn primary" data-a="matchOpen">${G.matchAwait?'중계 선택하고 경기 시작':'경기 중계 선택'}</button><span class="small muted">계속은 3경기씩 진행 · 이 경기만 선택 관전</span></div>`:homeSeasonEnd()}${recent?.pbp?.length?`<button class="hw-recent" data-a="cast" data-v="${G.res.i}">최근 경기 다시 보기 · ${esc(tshort(recent.away))} vs ${esc(tshort(recent.home))}</button>`:''}</section>`;}
/* 다음 경기 선발 예상(양 팀): 로테이션 순번·휴식일 기준 예상이라 바뀔 수 있다 */
function homeSpDuel(n){ const guess=tid=>{ const d=depth(tid), rest=p=>p.lastStart==null?99:n.d-p.lastStart; return [...d.sp].filter(healthy).sort((a,b)=>(rest(b)>=4)-(rest(a)>=4)||spV(b)-spV(a))[0]||null; }; /* 예상 로테이션이 없을 때(포스트시즌 등): 충분히 쉰 선발 중 가장 강한 투수(사용자 11-07) */
  const sp=tid=>{ try{ return (projStarters(tid,4).find(g=>g.d===n.d)||{}).sp||guess(tid); }catch(e){ try{ return guess(tid); }catch(e2){ return null; } } }; const a=sp(G.user), b=sp(n.op); if(!a&&!b)return '';
  /* 선발 맞대결: 얼굴을 크게, 구단 엠블럼은 얼굴 모서리에, 능력은 얼굴 위 숫자. 구단 이름 줄은 엠블럼이 대신한다(사용자 11-06: 휴대폰에서 글자가 많았다) */
  const c=(p,tid)=>p?`<button class="hw-sp" data-a="player" data-v="${p.id}" aria-label="${esc(tshort(tid))} 선발 예정 ${esc(p.name)} 능력 ${dv(ovr(p))}"><span class="hw-sp-face">${avImg(p,true)}<i class="hw-sp-bd">${badge(tid,22)}</i><em class="num">${dv(ovr(p))}</em></span><b>${esc(p.name)}</b></button>`:`<div class="hw-sp none"><span class="hw-sp-face">${badge(tid,40)}</span><b>선발 미정</b></div>`;
  return `<div class="hw-spduel">${c(a,G.user)}<span class="hw-sp-vs">VS<small>선발</small></span>${c(b,n.op)}</div>`; }
/* 선수단 현황: 1군·2군 포지션별 인원과 주요 상태 */
function homeRosterPanel(){ const P=playersOf(G.user), g=p=>p.isP?'투수':p.pos==='C'?'포수':['1B','2B','3B','SS'].includes(p.pos)?'내야수':['LF','CF','RF'].includes(p.pos)?'외야수':'지명타자', K=['투수','포수','내야수','외야수'];
  const out=p=>milServing(p)||isAway(p), act=new Set(actOf(G.user).map(p=>p.id)), one=P.filter(p=>act.has(p.id)&&!out(p)), two=P.filter(p=>!act.has(p.id)&&!out(p)&&!p.prospect), /* 엔트리 등록 전(비시즌)은 1군 후보 기준(사용자 11-06: 1군 0명) */ cnt=(L,sc)=>K.map(k=>`<button class="hw-rs-b" data-a="homeRos" data-v="${sc}:${k==='투수'?'pit':'bat'}:${k}"><dt>${k}</dt><dd>${L.filter(p=>g(p)===k||(k==='내야수'&&g(p)==='지명타자')).length}명</dd></button>`).join('');
  const inj=P.filter(p=>p.injOut>0).length, mil=P.filter(milServing).length, fr=P.filter(p=>p.foreign&&!p.frehab).length;
  return `<section class="hw-panel hw-roster"><header><h2>선수단 현황</h2><button class="tc-i" data-a="tab" data-v="roster">선수단</button></header><div class="hw-rs"><dl><dt class="hd">${entryOn()?'1군':'1군 후보'} <b>${one.length}명</b></dt>${cnt(one,'one')}</dl><dl><dt class="hd">2군 <b>${two.length}명</b></dt>${cnt(two,'two')}</dl><dl><dt class="hd">주요 상태</dt><div><dt>부상</dt><dd class="${inj?'bad':''}">${inj}명</dd></div><div><dt>군 복무</dt><dd>${mil}명</dd></div><div><dt>외국인</dt><dd>${fr}명</dd></div><div><dt>분위기</dt><dd>${chemLine(G.user)}</dd></div></dl></div></section>`; }

/* 미리보기 글: 칸마다 띄어 쓰고(붙어 버리던 '1234567891011RHE' 같은 점수표 방지), 제목·표·버튼 글자는 뺀다. 표는 '보고 열기'에서 본다 */
function homeCardInfo(html){const t=document.createElement('template');t.innerHTML=html;const c=t.content,h=c.querySelector('h2,h3,.sec,.eyebrow'),title=h?.textContent.trim()||'구단 보고';h?.remove();c.querySelectorAll('table,svg,.hi-i,button:not(.lnk)').forEach(e=>e.remove());
  const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT),L=[];for(let n=w.nextNode();n;n=w.nextNode()){const x=n.textContent.replace(/\s+/g,' ').trim();if(x)L.push(x);}return {title,text:L.join(' ').slice(0,220)};}
/* 첫 30분 체크리스트(플레이테스트 4 #13): 취임 첫해 개막 전까지 홈 맨 앞에 해야 할 일과 진행 상황을 한눈에. 비서 업무 안내와 같은 기준으로 체크한다 */
function homeStartPanel(){ if(!guideOn())return ''; const L=guideItems(); if(!L.length)return '';
  const n=L.filter(x=>x.ok).length; if(n===L.length)return ''; const done=L.filter(x=>x.ok), todo=L.filter(x=>!x.ok), ph=guidePhase()||'pre';
  /* 이번 시즌 할 일(UI 3단계 3-7, 사용자 11-17 첫 시즌 안내): 단계마다 할 일. 지금 할 일 하나만 '왜'와 '비서에게 맡기기'를 펼치고, 나머지는 한 줄, 끝낸 일은 한 줄로 접어 카드가 잘리지 않게 */
  const row=(x,i)=>`<li${i===0?' class="now"':''}><span class="hw-ck-m" aria-hidden="true"></span><b>${esc(x.t)}</b>${x.prog?`<small>${esc(x.prog)}</small>`:''}${x.go?`<button class="btn small" data-a="guideGo" data-v="${esc(x.k)}">하기</button>`:''}${i===0&&x.why?`<p class="hw-ck-why">${esc(x.why)}</p>`:''}${i===0&&x.deleg&&x.deleg.length?`<button class="btn small hw-ck-deleg" data-a="guideDeleg" data-v="${esc(x.k)}" title="${esc(x.deleg.map(k=>(AUTO_WHO[k]||'비서')+': '+((AUTO_AREAS.find(a=>a[0]===k)||[])[1]||k)).join(' · '))}">비서에게 맡기기</button>`:''}</li>`;
  const foot=ph==='pre'?`개막(${dmd(G.cal.open)}) 전까지 끝내면 됩니다.`:ph==='season'?'마감이 지나면 저절로 지워집니다.':ph==='post'?'포스트시즌이 끝나면 스토브리그 할 일이 나옵니다.':'첫 스토브리그가 끝나면 이 카드는 사라집니다.';
  return `<section class="hw-panel hw-start"><header><h2>이번 시즌 할 일 <small class="muted">${GUIDE_PH[ph]||''} · ${n}/${L.length}</small></h2><span class="row" style="gap:4px">${guideEasy()?'':'<button class="tc-i hw-easy-b" data-a="easyMode" data-v="1" title="연봉·재계약·일상 결정·감독 요청·스카우트 배치·받은 트레이드 제안·코치 빈자리 보강을 비서와 팀장에게 맡깁니다. 드래프트·FA·외국인 영입·트레이드 협상은 계속 단장이 합니다.">쉬운 진행</button>'}<button class="tc-i" data-a="guideOff" data-v="1" title="설정에서 다시 켤 수 있습니다">숨기기</button></span></header><ol class="hw-ck">${todo.map(row).join('')}${done.length?`<li class="ok hw-ck-done"><span class="hw-ck-m" aria-hidden="true">✓</span><b>${done.map(x=>esc(x.t)).join(' · ')}</b></li>`:''}</ol>${guideEasyLine()}<p class="small muted">${foot}</p></section>`; }
function homeWorkspace(){
  // 메뉴·요약·페이지 버튼을 먼저 확보하고 카드 한 줄에 최소 220px을 배정한다.
  const device=innerWidth>=1100?'desktop':innerWidth>=700?'tablet':'mobile';
  const cols=device==='desktop'?3:device==='tablet'?2:1;
  const reserved=device==='desktop'?280:device==='tablet'?290:320;
  const rows=device==='mobile'?2:device==='desktop'&&innerHeight>=640?3:innerHeight-reserved>=440?2:1, /* PC 현황은 9장을 한 화면에 3줄로(사용자 11-06: 넘기기 없이) */ /* 휴대폰은 한 화면에 카드 2장(3장은 잘림, 사용자 11-06) */size=cols*rows,view='overview', /* 홈 하위 탭(업무·보고·선수단) 없앰: 할 일은 소식함과 계속 버튼, 선수단은 선수단 메뉴(사용자 11-08) */t=team(G.user);
  const work=view==='work'?[todoCard(),champHomeCard(),cerHomeCard(),resultHome(),digestCard(),fdBudgetCard(),gapCard(),autoCard(),rebuildCard(),offPrepCard(),decisionCard(),tutCard(),reqHomeCard(),mgrChatCard(true),faHomeCard(),campCard()].filter(Boolean):[];
  const raw=view==='work'?work:view==='team'?[myLeaders(),formCard(),clubCard(),deskCard()].filter(Boolean):[];UI.homeCards=raw;
  const overview=view==='overview'?spoilStand(()=>[...(psMainData()?[homeMatchPanel(),homeStartPanel()]:[homeStartPanel(),homeMatchPanel()]),homeLeagueTopPanel(), /* 오늘 할 일은 '업무·보고' 탭과 상단 계속 버튼에 있다. 홈은 리그 기록(사용자 11-06) */homeStandingPanel(),homeSchedPanel(),homeNewsPanel(),homeLeadersPanel(),homeRosterPanel(),homeFinancePanel()]) /* 멈춰 둔 중계 경기는 순위·전적에서 뺀다(플레이테스트 4 #1) */ /* 사용자 11-06: 한눈에 보는 홈. 순위(팀 지표 포함)는 오른쪽 두 칸 높이, 일정·결과는 한 카드로 합침 */:[]; /* 이번 주 일정·최근 10경기·선수단 현황(사용자 11-06: 참고 홈에서 빠진 패널) */
  const cards=view==='overview'?overview.filter(Boolean):raw.map((html,i)=>{const x=homeCardInfo(html);return `<section class="hw-panel hw-report"><header><h2>${esc(x.title)}</h2></header><p>${esc(x.text)}</p><button class="btn small" data-a="homeOpenCard" data-v="${i}">보고 열기</button></section>`;});
  if(!cards.length)cards.push('<section class="hw-panel"><p class="hw-hint">현재 확인할 보고가 없습니다.</p></section>');
  /* 장 나누기: 휴대폰 현황은 높이가 짧은 카드(이번 주 일정·최근 경기·다가오는 일정)를 한데 모아 한 장에 3개(사용자 11-06). 나머지는 한 장에 2개 */
  const PG=[]; if(device==='mobile'&&view==='overview'){ const sh=c=>/hw-roster|hw-finance|hw-leaders/.test(c.slice(0,80)), big=c=>/hw-stand/.test(c.slice(0,80)), L=[...cards.filter(c=>!sh(c)),...cards.filter(sh)]; let cur=[],u=0; for(const c of L){ const w=big(c)?6:sh(c)?2:3; if(u+w>6){ PG.push(cur); cur=[]; u=0; } cur.push(c); u+=w; } if(cur.length)PG.push(cur); } else for(let i=0;i<cards.length;i+=size)PG.push(cards.slice(i,i+size));
  const pages=Math.max(1,PG.length),page=clamp(UI.homePage||0,0,pages-1);UI.homePage=page; const pc=PG[page]||[];
  const focused=UI.homeFocus&&UI.homeFocus.view===view&&raw[UI.homeFocus.index],heading=`<div class="hw-heading"><div>${badge(G.user,30)}<span><b>${esc(tshort(G.user))}</b><small>${G.year} ${PERIOD[period()]}</small></span></div></div>`;
  return `<div class="home-workspace" data-view="${view}" data-device="${device}" data-columns="${cols}" data-rows="${device==='mobile'&&view==='overview'?pc.length:Math.min(rows,Math.ceil(pc.length/cols))}">${heading}${focused?`<div class="hw-full-report"><button class="btn small" data-a="homeCloseCard">‹ 카드 목록으로</button>${focused}</div>`:`<div class="${view==='overview'?'home-priority home-dashboard home-grid':'hw-work'}">${pc.join('')}</div>`}<nav class="hw-pager" aria-label="홈 카드 페이지"><button class="btn small" data-a="homePage" data-v="-1" ${page>0&&!focused?'':'disabled'}>이전</button><span aria-live="polite">${focused?'보고 상세':`${page+1} / ${pages} · ${cards.length}개 카드`}</span><button class="btn small" data-a="homePage" data-v="1" ${page<pages-1&&!focused?'':'disabled'}>다음</button></nav></div>`;
}
/* 휴대폰 홈: 카드 칸을 옆으로 밀어 다음·이전 장으로(사용자 11-06). 세로 스크롤·표 가로 스크롤과 헷갈리지 않게 가로로 충분히 밀었을 때만 */
if(typeof document!=='undefined'&&!window._hwSwipe){ window._hwSwipe=1; let x0=null,y0=null;
  document.addEventListener('touchstart',e=>{ const t=e.target&&e.target.closest&&e.target.closest('.home-workspace .home-grid,.home-workspace .hw-work'); if(!t||e.target.closest('.hw-stand,.hw-wk')){ x0=null; return; } x0=e.touches[0].clientX; y0=e.touches[0].clientY; },{passive:true});
  document.addEventListener('touchend',e=>{ if(x0==null)return; const t=e.changedTouches[0], dx=t.clientX-x0, dy=t.clientY-y0; x0=null; if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){ try{ A.homePage(dx<0?1:-1); }catch(err){} } },{passive:true}); }

/* 홈 리그 순위 칸(PC)이 줄을 다 담지 못하면 아래 순위부터 줄인다(우리 구단 줄은 남긴다). 전체는 칸 머리의 '전체'(UI 3단계 3-4: 앞 N줄 + 전체 보기) */
function homeStandFit(){ if(typeof document==='undefined')return; const s=document.querySelector('#app .home-workspace .hw-stand'); if(!s)return; const rows=[...s.querySelectorAll('tbody tr')]; rows.forEach(r=>r.classList.remove('hw-cut')); if(innerWidth<1100)return;
  const over=()=>{ const v=rows.filter(r=>!r.classList.contains('hw-cut')); const last=v[v.length-1]; return last&&last.getBoundingClientRect().bottom>s.getBoundingClientRect().bottom+1; };
  for(let i=rows.length-1;i>=1&&over();i--){ const r=rows[i]; if(r.classList.contains('own')||r.classList.contains('me'))continue; r.classList.add('hw-cut'); } }
