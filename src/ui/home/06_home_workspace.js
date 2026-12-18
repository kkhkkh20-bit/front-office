/* Public postseason view only: never read raw future participants/results for the main card. */
const PS_MAIN_PHOTOS={stadium:true,regular:true};
function psMainData(){
  if(!G.ps||typeof bkData!=='function')return null;
  if(G.ps.lg2&&typeof psLg2Pub==='function')return psMainDataLg2(); /* plan stage 5: two-league series (league tie games use the shared 'tb' path below) */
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
/* two leagues: the live series (or one that ended within two days) from psLg2Pub, in the same shape as psMainData. s.wh/s.wl are real wins; advT names the 1st's head start */
function psMainDataLg2(){ const X=psLg2Pub(psYearOf(G.ps)); if(!X||X.D.seedHid)return null; const {D,rows}=X;
  const held=spoilG(); if(held&&!['tb',...rows.map(r=>r.k)].some(k=>(held.kind||'').startsWith(ROUNDK[k]+' ')))return null;
  let v=rows.find(r=>r.live); if(!v){ v=rows.slice().reverse().find(r=>r.win!=null); if(!v)return null; const end=(G.ps.resD||{})[v.k]??v.games.slice(-1)[0]?.d; if(end==null||G.day>end+2)return null; }
  const g=v.games.find(x=>x.hidden)||v.games.find(x=>x.st==='now')||v.games.filter(x=>x.p).slice(-1)[0]; if(!g||g.h==null||g.a==null)return null;
  const my=G.unemp?null:lg2Of(G.user), top=my!=null&&((D.seedsL||[])[my]||[])[0]===G.user;
  return {D,r:[v.k],s:{hi:v.a,lo:v.b,wh:v.wa??0,wl:v.wb??0},games:v.games,g,advT:v.adv!=null?`${bkNick(D,v.adv)} 1승 안고 시작`:'',
    title:top&&v.k===rows[0].k&&g.i===0&&!g.p&&!g.hidden,titleT:top?`${D.y} ${(D.lgN||[])[my]||lg2Name(my)} 1위`:''}; }
function psMainCard(compact){
  const V=psMainData();if(!V)return '';const {D,r,s,g,title}=V;
  const status=g.hidden?'미확인':g.p?'경기 종료':'경기 예정',score=g.p?`${g.p.as}:${g.p.hs}`:'VS';
  const club=t=>`<span class="ps-main-team">${badge(t,compact?30:64)}<b>${esc(bkNick(D,t))}</b></span>`;
  sceneProbe();const stadium=SCENE_OK===true&&PS_MAIN_PHOTOS.stadium?'<img class="ps-match-photo" src="assets/v2_1/stadiums/city_night.webp" width="1672" height="941" alt="야간 야구장 분위기 이미지" decoding="async" onerror="PS_MAIN_PHOTOS.stadium=false;this.remove()">':'';const photo=title&&SCENE_OK===true&&PS_MAIN_PHOTOS.regular?'<img class="ps-title-photo" src="assets/v16/champ/moment/moment_06_day_dugout.webp" width="1600" height="900" alt="정규시즌 우승을 축하하는 선수단 장면" decoding="async" onerror="PS_MAIN_PHOTOS.regular=false;this.remove()">':'';
  const last=V.games.filter(x=>x.p).slice(-1)[0],lastLine=!g.p&&last?`<p class="ps-main-last">${last.i+1}차전 ${esc(bkNick(D,last.a))} ${last.p.as} : ${last.p.hs} ${esc(bkNick(D,last.h))}</p>`:'';
  const regular=title?`<div class="ps-main-title">${photo}<div><span>${V.titleT||D.y+' 정규시즌 우승'}</span><strong>${esc(bkNick(D,G.user))}, 축하합니다!</strong><p>가을야구에서 이어갈 도전을 기대합니다.</p></div></div>`:'';
  return `<section class="ps-main${compact?' hw-panel hw-postseason':''}" aria-label="가을야구 메인">${regular}<div class="ps-main-match">${stadium}<header><span>${D.y} 가을야구</span><i class="ps-main-state${g.hidden?' held':''}">${status}</i></header><h2 class="ps-main-round">${ROUNDK[r[0]]} ${g.i+1}차전</h2><div class="ps-main-duel">${club(g.a)}<strong class="ps-main-score">${score}</strong>${club(g.h)}</div><p class="ps-main-series">시리즈 ${esc(bkNick(D,s.hi))} ${s.wh??0}승 · ${esc(bkNick(D,s.lo))} ${s.wl??0}승${V.advT?` · ${esc(V.advT)}`:''}</p>${lastLine}<footer><span>${dmd(g.d)} · ${esc(bkNick(D,g.h))} 홈</span>${gpFallLinks(g,r[0])}<button class="btn small" data-a="psOpen">대진표</button></footer></div></section>`;
}
/* 가을야구 진행 중 홈: 라운드별 대진·시리즈 전적과 지금 진행 중인 시리즈를 한눈에 */
function homePsPanel(){ { const D2=(G.ps.lg2||G.ps.lg2Pend)&&typeof psLg2Data==='function'?psLg2Data(psYearOf(G.ps)):null; /* plan stage 5: also during the league tie games (lg2Pend) */ if(D2){ /* 12-15 two leagues: the league series in playing order (same hidden-result rules as the bracket, psl2S) */
    const t=x=>x!=null?`${badge(x,17)}<b>${esc(tshort(x))}</b>`:'<b class="muted">미정</b>', nm=k=>psl2Name(D2,k,null,1), L=psl2Order(D2).map(k=>psl2S(D2,k)), c=L.find(S=>S.live);
    const rows=L.map(S=>{ const sh=S.win!=null||S.live, w=(x,v)=>!sh?'':v==null?'?':v+(x===S.adv?1:0); return `<tr class="${S.live?'own':''}${S.a===G.user||S.b===G.user?' me':''}"><td>${esc(nm(S.k))}</td><td><span class="hw-ps-t${S.win!=null&&S.win!==S.a?' lose':''}">${t(S.a)}</span></td><td class="num">${sh?`${w(S.a,S.wa)}-${w(S.b,S.wb)}`:'-'}</td><td><span class="hw-ps-t${S.win!=null&&S.win!==S.b?' lose':''}">${t(S.b)}</span></td><td class="muted">${S.win!=null?'종료':S.live?'진행 중':'대기'}</td></tr>`; }).join('');
    return `<section class="hw-panel hw-stand hw-ps"><header><h2>${D2.y} 포스트시즌 <small class="muted">${c?esc(nm(c.k))+' 진행 중':D2.pend?'리그 순위 결정전 진행 중':''}</small></h2><button class="tc-i" data-a="psOpen">대진표</button></header><table><thead><tr><th>라운드</th><th>상위</th><th>전적 ${hiI('최종 단계의 1위 구단 승수에는 안고 시작한 1승이 들어 있습니다.')}</th><th>하위</th><th></th></tr></thead><tbody>${rows}</tbody></table></section>`; } }
  const D=bkData(psYearOf(G.ps)); const nm={wc:'와일드카드',spo:'준플레이오프',po:'플레이오프',ks:'한국시리즈'};
  const rows=BK_R.map(r=>{ const S=bkSeries(D,r); const cur=!!S.c; const st=S.win!=null?'종료':cur?'진행 중':'대기'; const t=x=>x!=null?`${badge(x,17)}<b>${esc(tshort(x))}</b>`:'<b class="muted">미정</b>';
    return `<tr class="${cur?'own':''}${S.hi===G.user||S.lo===G.user?' me':''}"><td>${nm[r[0]]}</td><td><span class="hw-ps-t${S.win!=null&&S.win!==S.hi?' lose':''}">${t(S.hi)}</span></td><td class="num">${S.wh??0}-${S.wl??0}</td><td><span class="hw-ps-t${S.win!=null&&S.win!==S.lo?' lose':''}">${t(S.lo)}</span></td><td class="muted">${st}</td></tr>`; }).join('');
  const c=BK_R.map(r=>bkSeries(D,r).c).find(Boolean)||D.cur; const head=c&&c.round==='tb'?'순위 결정전':c?`${nm[c.round]||''} ${c.gi+1}차전 예정`:'';
  return `<section class="hw-panel hw-stand hw-ps"><header><h2>${psYearOf(G.ps)} 포스트시즌 <small class="muted">${esc(head)}</small></h2><button class="tc-i" data-a="psOpen">대진표</button></header><table><thead><tr><th>라운드</th><th>상위</th><th>전적</th><th>하위</th><th></th></tr></thead><tbody>${rows}</tbody></table></section>`; }
/* 노트북 홈: 오늘 할 일·기사·순위·다음 경기를 고정된 본문 안에 배치한다. */
/* 12-15 two leagues: the home table is split per league (ours first), each with its own rank, games behind and qualifying line. null in a single league.
   L = clubs in overall order ({tid,...}); row(x,i,G0) builds one <tr> (i = place inside the league, G0 = that league's list). Divisions: the four qualifiers are marked instead of a line. */
function homeLg2Body(L,cols,row,y){ if(!(typeof lg2Split==='function'&&lg2Split(y)))return null; const my=G.unemp?null:lg2Of(G.user), dv=typeof lg2DivOn==='function'&&lg2DivOn(y);
  return (my===1?[1,0]:[0,1]).map(i=>{ const O=L.filter(x=>lg2Of(x.tid)===i), q=dv?psDvSeeds(O,i):null;
    return `<tr class="hw-lg"><th colspan="${cols}">${esc(lg2Name(i))} ${hiI(dv?'● 표시가 가을야구 진출권입니다. 리그마다 두 지구 1위와 그 밖의 승률 상위 두 팀(와일드카드)이 나갑니다. 순위와 승차는 이 리그 안에서 셉니다.':'점선 위 1~3위가 클라이맥스에 나갑니다. 순위와 승차는 이 리그 안에서 셉니다.')}</th></tr>`+O.map((x,j)=>row(x,j,O,q?q.includes(x.tid):null)).join(''); }).join(''); }
const HW_Q='<i class="hw-q" title="가을야구 진출권" aria-label="가을야구 진출권">●</i>';
function homeStandingPanel(){
  if(G.ps&&!G.ps.done&&typeof bkData==='function')try{ return homePsPanel(); }catch(e){} /* 가을야구 중에는 순위 대신 대진(사용자 11-08) */
  { const py=preSeasonY(); if(py){ /* 결산 뒤·개막 전: 새 시즌 0승 0패와 예상 순위(사용자 11-09) */
    const prow=(x,i,O,q)=>`<tr class="${x.tid===G.user?'own':''}${(O?q==null&&i===2:i===4)?' cut':''}"><td>${i+1}</td><td><button data-a="lteamGo" data-v="${x.tid}">${badge(x.tid,17)}<b>${esc(tnick(x.tid))}</b>${q?HW_Q:''}</button></td><td>0-0</td></tr>`;
    const rows=homeLg2Body(projNow(),3,prow,py)||projNow().map((x,i)=>prow(x,i)).join('');
    return `<section class="hw-panel hw-stand"><header><h2>${py} 시즌 <small class="muted">예상 순위</small></h2><button class="tc-i" data-a="go" data-v="league:stand">전체</button></header><table><thead><tr><th>예상</th><th style="text-align:left">구단</th><th>승-패</th></tr></thead><tbody>${rows}</tbody></table></section>`; } }
  /* 리그 순위 + 팀 지표(득실·최근 5경기). 시즌 중엔 올해, 비시즌엔 지난 시즌 최종(사용자 11-06: 리그 팀 지표를 홈으로) */
  let {order,live,y}=standOrder(); if(!live&&!(order&&order.length)){ order=standingsNow(); live=true; } const ranks=[], L=order.map((x,i)=>{ ranks[i]=live&&i&&tieOf(order[i-1],x)?ranks[i-1]:i+1; return {...x,rank:ranks[i]}; });
  const FS0=finalStandSrc(), FS=FS0&&(FS0.cur||!live)?FS0:null; /* 한국시리즈가 끝나면 KBO 최종 순위(우승 1위·준우승 2위, 나머지는 정규시즌 순서, 카페 11-21) */
  if(FS){ const R=finalStandRows(FS); return `<section class="hw-panel hw-stand"><header><h2>${FS.y} 최종 순위</h2><button class="tc-i" data-a="go" data-v="league:stand">전체</button></header><table><thead><tr><th>순위</th><th>구단</th><th>승-패</th><th>비고</th></tr></thead><tbody>${R.map(r=>`<tr class="${r.tid===G.user?'own':''}${r.rank===5?' cut':''}"><td>${r.rank}</td><td><button data-a="lteamGo" data-v="${r.tid}">${badge(r.tid,17)}<b>${esc(tnick(r.tid))}</b></button></td><td>${r.o.w!=null?`${r.o.w}-${r.o.l}${r.o.t?'-'+r.o.t:''}`:'-'}</td><td>${FS.champ===r.tid?'우승':FS.runner===r.tid?'준우승':'정규 '+r.reg+'위'}</td></tr>`).join('')}</tbody></table></section>`; }
  const lrow=(x,i,O,q)=>{ const sp=live?splitOf(x.tid):null, d=sp?sp.rs-sp.ra:null, T=O||L; return `<tr class="${x.tid===G.user?'own':''}${(O?q==null&&i===2:i===4)?' cut':''}"><td>${O?stRank(O,x.tid):x.rank}</td><td><button data-a="lteamGo" data-v="${x.tid}">${badge(x.tid,17)}<b>${esc(tnick(x.tid))}</b>${q?HW_Q:''}</button></td><td>${x.w}-${x.l}${x.t?'-'+x.t:''}</td><td>${i?gbStr(gbOf(T[0],x)):'-'}</td><td class="${d>0?'pos':d<0?'neg':''}">${sp&&sp.n?(d>0?'+':'')+d:'-'}</td><td>${live?strkPill(x.tid):'-'}</td><td>${live?fxForm(tlOf(x.tid).slice(-5)):''}</td></tr>`; };
  const rows=(live?homeLg2Body(L,7,lrow):null)||L.map((x,i)=>lrow(x,i)).join('');
  return `<section class="hw-panel hw-stand"><header><h2>${live?'리그 순위':y+' 최종 순위'}</h2><button class="tc-i" data-a="go" data-v="league:stand">전체</button></header><table><thead><tr><th>순위</th><th>구단</th><th>승-패</th><th>차</th><th>득실</th><th title="연승·연패">연속</th><th>최근 5</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}
/* 경기 일정·결과: 지난 3경기 결과 + 다음 4경기(장소·상대 순위·우리 예상 선발). 중계로 볼 경기 결과는 숨긴다 */
/* team form (UI audit 12-10): last 10 games + home/away split. Record, rank, streak and run differential are already on our standings row, so they are not repeated here */
function homeFormLine(past){ if(!standOrder().live||!past.length)return ''; const L=past.slice(-10), n=k=>L.filter(x=>Math.sign(x[0])===k).length, wl=h=>{ const H=past.filter(x=>x[3]===h), w=H.filter(x=>x[0]>0).length, l=H.filter(x=>x[0]<0).length; return `${w}-${l}`; };
  return `<div class="hw-form-s"><span class="hw-form-10"><i>최근 ${L.length}경기</i>${fxForm(L)}<b>${n(1)}승 ${n(-1)}패${n(0)?' '+n(0)+'무':''}</b></span><span><i>홈</i>${wl(1)}</span><span><i>원정</i>${wl(0)}</span></div>`; }
function homeSchedPanel(){ const sg=spoilG(), SO=standOrder(), st=SO.order, rk=tid=>{ const i=SO.live?st.findIndex(x=>(x.tid??x)===tid)+1:priorStandRank(tid); return i?(SO.live?uiRaceTxt(tid,i+'위',st,true,1):`작년 ${i}위`):''; }, /* two-league plan stage 1: the opponent's league place */ /* 시즌 전에는 지난 시즌 순위라고 밝힌다(리뷰 11-08) */ md=d=>{ const o=dobj(d); return `${o.m}/${o.d} ${WD[o.w]}`; };
  const all=tlOf(G.user).filter(x=>!(sg&&sg.day===x[5]&&(sg.home===G.user||sg.away===G.user))), past=all.slice(-2);
  let spm={}; try{ for(const g of projStarters(G.user,10))if(g.sp)spm[g.d]=g.sp; }catch(e){}
  const fut=nextGames(4), /* old: 10 rows scrolling inside the card; new (audit 12-10): 2 past + up to 4 next, the calendar has the rest */ row=(d,home,op,mid,end,cls)=>`<button class="hw-sr${cls?' '+cls:''}" data-a="calJump" data-v="${d}"><span>${md(d)}</span><i>${home?'홈':'원정'}</i><span class="hw-sr-op">${badge(op,16)}<b>${esc(tnick(op))}</b></span><em>${mid}</em><small>${end}</small></button>`;
  const P=past.map(x=>row(x[5],x[3]===1,x[4],`<span class="${x[0]>0?'good':x[0]<0?'bad':'muted'}">${x[0]>0?'승':x[0]<0?'패':'무'} ${x[1]}:${x[2]}</span>`,'','past')).join(''), F=fut.map(g=>row(g.d,g.home,g.op,rk(g.op)||'-',spm[g.d]?`선발 ${esc(spm[g.d].name)}`:'')).join('');
  return `<section class="hw-panel hw-sched"><header><h2>${standOrder().live&&all.length?'팀 흐름·일정':'경기 일정·결과'}</h2><button class="tc-i" data-a="calOpen">달력</button></header>${homeFormLine(all)}${P||F?`<div class="hw-sl">${P}${P&&F?'<hr>':''}${F}</div>`:'<p class="hw-hint">시즌 일정이 확정되면 표시합니다.</p>'}</section>`; }
/* 리그 부문별 1위: 리그 기록 화면과 같은 항목·기준(규정 타석·이닝) */
/* 결과를 가린 중계가 있으면 그날 기록이 든 패널은 잠시 가린다(플레이테스트 4 #1) */
function spoilPanel(cls,title){ return spoilG()?`<section class="hw-panel ${cls}"><header><h2>${esc(title)}</h2></header><p class="hw-hint">보던 중계를 마치면 오늘 경기 기록까지 반영해 보여 드립니다.</p>${UI.castRet&&UI.castRet.parked?'<button class="btn small" data-a="castResume">중계 이어 보기</button>':''}</section>`:''; }
function homeLeagueTopPanel(sw){ { const sp=spoilPanel('hw-ltop','리그 부문별 1위'); if(sp)return sp; } const {y,live}=standOrder(), yy=live?G.year:y; const rows=playerRows(yy); const want=['타율','홈런','타점','안타','도루','OPS','평균자책점','승리','탈삼진','세이브','홀드','WHIP']; /* 12개 부문, 얼굴과 함께(사용자 11-07) */
  const C=leaderCats(rows,yy).filter(c=>want.includes(c[0])).map(([l,L,f,show])=>{ const x=L.length?L.reduce((a,b)=>f(b)>f(a)?b:a):null; return {l,x,v:x?(show?show(x):f(x)):null}; });
  return `<section class="hw-panel hw-ltop"><header><h2>리그 부문별 1위 <small class="muted">${yy}</small></h2><span class="row" style="gap:4px">${sw?'<button class="tc-i" data-a="homeLg" data-v="score">스코어보드</button>':''}<button class="tc-i" data-a="go" data-v="league:rec">기록</button></span></header><div class="hw-lt${C.some(c=>c.x&&String(c.x.p.name).length>5)?' hw-lt-long':''}">${C.map(c=>{ const t=c.x?(c.x.h.t??c.x.p.team):null; return c.x?`<button class="hw-lr${t===G.user?' own':''}" data-a="player" data-v="${c.x.p.id}"><span class="hw-lr-f">${avImg(c.x.p)}</span><i>${c.l==='평균자책점'?'평균자책':c.l}</i><b>${esc(c.x.p.name)}</b>${t!=null?badge(t,14):''}<em class="num">${c.v}</em></button>`:`<div class="hw-lr"><i>${c.l}</i><b class="muted">기록 없음</b></div>`; }).join('')}</div></section>`; }
/* 우리 팀 선수: 부문별 팀 1위(리그 화면과 같은 기준) */
function homeLeadersPanel(){ { const sp=spoilPanel('hw-leaders','우리 팀 선수'); if(sp)return sp; } const {y,live}=standOrder(), yy=live?G.year:y; const mine=playerRowsT(yy,G.user), B=mine.filter(x=>!x.p.isP), P=mine.filter(x=>x.p.isP);
  return `<section class="hw-panel hw-leaders"><header><h2>우리 팀 선수 <small class="muted">${yy}</small></h2><button class="tc-i" data-a="recGo" data-v="bat:ops">기록</button></header><div class="fx-pls">${fxStar('최다 홈런',fxTop(B,x=>x.h.hr),x=>x.h.hr+'홈런')}${fxStar('타자 최고 WAR',fxTop(B,x=>x.w),x=>'WAR '+x.w.toFixed(1))}${fxStar('최다 승리',fxTop(P,x=>x.h.w||0),x=>(x.h.w||0)+'승')}${fxStar('투수 최고 WAR',fxTop(P,x=>x.w),x=>'WAR '+x.w.toFixed(1))}${fxStar('최다 안타',fxTop(B,x=>x.h.h||0),x=>(x.h.h||0)+'안타')}${fxStar('최다 탈삼진',fxTop(P,x=>x.h.so||0),x=>(x.h.so||0)+'탈삼진')}</div></section>`; }
function homeNewsPanel(){
  const N=(G.news||[]).filter(n=>!n.oth).slice(0,4),n=N.find(n=>n.id===UI.homeNews)||N[0],p=n?.ref!=null?G.players[n.ref]:null;
  return `<section class="hw-panel hw-news"><header><h2>구단 뉴스</h2><button class="tc-i" data-a="go" data-v="club:hub" title="스포츠 뉴스 · 야구 커뮤니티 · 구단 공식 SNS">뉴스 허브</button></header>${n?`<article><div class="hw-news-art">${p?avImg(p,true):badge(G.user,60)}<span><b>${esc(n.o)}</b><small>${n.by?esc(n.by)+' 기자 · ':''}${dsh(n.d)}</small></span></div><span class="hw-kicker">${esc(n.k||'구단 소식')}</span><h3>${esc(n.t)}</h3><p>${esc(n.b||'')}</p><button class="btn small" data-a="go" data-v="club:news">기사 전체 읽기</button></article><div class="hw-news-list">${N.filter(x=>x.id!==n.id).slice(0,2).map(x=>`<button data-a="homeNews" data-v="${x.id}"><span>${esc(x.k||'소식')} · ${dsh(x.d)}</span><b>${esc(x.t)}</b></button>`).join('')}</div>`:'<p class="hw-hint">구단 소식이 들어오면 여기에 표시합니다.</p>'}</section>`;
}
/* FM 홈처럼 예산 카드 세 장(이용 가능 금액·이번 시즌 지출·진행 막대, 피드백 11-09q). 수입·지출 그래프는 재정 화면에 */
function homeFinancePanel(){const b=budget(),t=team(G.user);
  return `<section class="hw-panel hw-finance"><header><h2>예산</h2><button class="tc-i" data-a="go" data-v="club:mkt">재정</button></header>${bspCards(true)}<p class="small hw-fx">보유 현금 ${money(t.cash)} · 결산 후 예상 <span class="${b.endCash<0?'bad':''}">${money(Math.round(b.endCash))}</span> · 구단주 신뢰 ${Math.round(t.trust)}</p></section>`;}
/* 경기가 없는 기간(시즌 끝): 다음 경기 칸에 올 시즌 결산과 구단 연대기 최근 일 */
function homeSeasonEnd(){ const C=clubChron(G.user).filter(c=>c.y===G.year), se=C.filter(c=>c.k==='season').pop(), rec=C.filter(c=>c.k!=='season').slice(-4).reverse();
  return `<div class="hw-season"><span class="hw-kicker">${G.year} 시즌 결산</span><b>${esc(se?se.t:(r=>`${r.w}승 ${r.l}패${r.t?' '+r.t+'무':''}`)(G.sea.rec[G.user]))}</b>${rec.length?`<ul>${rec.map(c=>`<li><i>${c.d==null?'일자 기록 없음':dsh(c.d)}</i> ${esc(c.t)}</li>`).join('')}</ul>`:''}<p class="hw-hint">다음 시즌을 준비하고 있습니다.</p></div>`; }
/* Recent starts come from the player's log. A save can have both tagged new games and untagged legacy games. */
function hwLastStarts(p){
  const rows=p?.gl?.y===G.year?p.gl.g||[]:[], out=[], legacyDays=new Set(), taggedDays=new Set();
  for(let i=rows.length-1;i>=0&&out.length<3;i--){
    const r=rows[i];
    if(r.length<=11){ legacyDays.add(r[0]); continue; }
    taggedDays.add(r[0]);
    if(r[11])out.push({outs:r[2]||0,r:r[8]??r[7]??0,er:r[7]||0});
  }
  if(out.length>=3||(taggedDays.size&&!legacyDays.size))return out;
  for(const game of G.games||[]){
    if(out.length>=3)break;
    const box=game?.box;
    if(!box||(taggedDays.size&&(!legacyDays.has(game.day)||taggedDays.has(game.day))))continue;
    for(const side of ['h','a']){
      const q=box[side]?.pit?.[0];
      if(q&&q.id===p.id){ out.push(q); break; }
    }
  }
  return out;
}

function homeMatchPanel(){const ps=psMainCard(true);if(ps)return ps;const n=nextGames(1)[0],recent=G.res&&G.games[G.res.i],planned=gmWatchSameNext(n,G.watchPlanned);
  return `<section class="hw-panel hw-match"><header><h2>${G.matchAwait?'경기 시작 대기':'다음 경기'}</h2><button class="tc-i" data-a="go" data-v="league:score">일정</button></header>${n?`<div class="hw-match-main"><span class="hw-kicker">${dmd(n.d)} · ${n.home?'홈':'원정'}${planned?' · 중계 예정':gmWatchSameNext(n,G.simPlanned)?' · 결과만 보기 예정':''}</span>${homeSpDuel(n)||`<div class="hw-match-teams"><span class="hw-mt">${badge(G.user,64)}<b>${esc(tshort(G.user))}</b></span><small>vs</small><span class="hw-mt">${badge(n.op,64)}<b>${esc(tshort(n.op))}</b></span></div>`}<button class="btn${G.matchAwait?' primary':''}" data-a="matchOpen">${G.matchAwait?'중계 선택하고 경기 시작':'경기 중계 선택'}</button><span class="small muted">계속은 3경기씩 진행 · 이 경기만 선택 관전</span></div>`:homeSeasonEnd()}${recent?.pbp?.length?`<button class="hw-recent" data-a="cast" data-v="${G.res.i}">최근 경기 다시 보기 · ${esc(tshort(recent.away))} vs ${esc(tshort(recent.home))}</button>`:''}</section>`;}
/* 다음 경기 선발 예상(양 팀): 로테이션 순번·휴식일 기준 예상이라 바뀔 수 있다 */
function homeSpDuel(n){ const guess=tid=>{ const d=depth(tid), rest=p=>p.lastStart==null?99:n.d-p.lastStart; return [...d.sp].filter(healthy).sort((a,b)=>(rest(b)>=4)-(rest(a)>=4)||spV(b)-spV(a))[0]||null; }; /* 예상 로테이션이 없을 때(포스트시즌 등): 충분히 쉰 선발 중 가장 강한 투수(사용자 11-07) */
  const sp=tid=>{ try{ return (projStarters(tid,4).find(g=>g.d===n.d)||{}).sp||guess(tid); }catch(e){ try{ return guess(tid); }catch(e2){ return null; } } }; const a=sp(G.user), b=sp(n.op); if(!a&&!b)return '';
  /* 선발 맞대결: 얼굴을 크게, 구단 엠블럼은 얼굴 모서리에, 능력은 얼굴 위 숫자. 구단 이름 줄은 엠블럼이 대신한다(사용자 11-06: 휴대폰에서 글자가 많았다) */
  const c=(p,tid)=>p?`<button class="hw-sp" data-a="player" data-v="${p.id}" aria-label="${esc(tshort(tid))} 선발 예정 ${esc(p.name)} 능력 ${dvSeen(p)}"><span class="hw-sp-face">${avImg(p,true)}<i class="hw-sp-bd">${badge(tid,22)}</i><em class="num">${dvSeen(p)}</em></span><b>${esc(p.name)}</b></button>`:`<div class="hw-sp none"><span class="hw-sp-face">${badge(tid,40)}</span><b>선발 미정</b></div>`;
  /* owner 12-12: each side is a team block (logo, rank, record, home/away) with the starter's recorded season line, last 3 starts and rest days; head-to-head and last-5 form below. Every number comes from recorded games; hidden while a broadcast result is still unseen */
  const hide=typeof spoilG==='function'&&spoilG(), so=standOrder(), live=so.live&&!hide, rec=tid=>(G.sea&&G.sea.rec&&G.sea.rec[tid])||null;
  const head=(tid,home)=>{ const r=live?rec(tid):null, rk=live?stRank(so.order,tid):0; return `<div class="hw-sx-tm">${badge(tid,20)}<b>${esc(tnick(tid))}</b><small class="${home?'h':''}">${home?'홈':'원정'}</small>${r&&r.w+r.l+(r.t||0)?`<em>${rk?uiRaceTxt(tid,rk+'위',so.order,true,1)+' · ':''}${r.w}-${r.l}${r.t?'-'+r.t:''}</em>`:''}</div>`; };
  const starts=p=>hwLastStarts(p);
  const stat=(p,tid)=>{ if(!p||hide)return ''; const h=G.sea&&G.sea.y===G.year?seasonTotalT(p,G.year,'1군',tid):null, R=h&&h.outs?pRate(h):null, rest=p.lastStart!=null&&n.d>p.lastStart?n.d-p.lastStart-1:null, L=starts(p);
    return `<dl class="hw-sx-st"><div><dt>${p.th==='좌'?'좌투':'우투'}</dt><dd>${R?`<span>${h.w||0}승 ${h.l||0}패</span><i class="sep"> · </i><span>ERA ${R.era.toFixed(2)}</span>`:'올 시즌 등판 없음'}</dd></div>${R?`<div><dt>${ipStr(h.outs)}이닝</dt><dd><span>WHIP ${R.whip.toFixed(2)}</span><i class="sep"> · </i><span>K/9 ${R.k9.toFixed(1)}</span></dd></div>`:''}${L.length?`<div class="l3"><dt>최근</dt><dd>${L.map(q=>`<span>${ipStr(q.outs||0)}이닝 ${q.r??q.er??0}실점</span>`).join('')}</dd></div>`:''}${rest!=null?`<div><dt>휴식</dt><dd>${rest}일</dd></div>`:''}</dl>`; };
  const side=(p,tid,home)=>`<div class="hw-sx">${head(tid,home)}${c(p,tid)}${stat(p,tid)}</div>`;
  const H=live?tlOf(G.user).filter(x=>x[4]===n.op):[], hw=H.filter(x=>x[0]>0).length, hl=H.filter(x=>x[0]<0).length, ht=H.length-hw-hl;
  const F=tid=>{ const L=tlOf(tid).slice(-5); return L.length?`<span>${badge(tid,14)}${fxForm(L)}</span>`:''; };
  const vs=live&&tlOf(G.user).length?`<div class="hw-sx-vs"><span>상대 전적 <b>${H.length?`${hw}승 ${hl}패${ht?' '+ht+'무':''}`:'첫 맞대결'}</b></span><span class="f"><i>최근 5경기</i>${F(G.user)}${F(n.op)}</span></div>`:'';
  return `<div class="hw-spduel hw-spx">${side(a,G.user,n.home)}<span class="hw-sp-vs">VS<small>선발</small></span>${side(b,n.op,!n.home)}</div>${vs}`; }
/* 선수단 현황: 1군·2군 포지션별 인원과 주요 상태 */
function homeRosterPanel(){ const P=playersOf(G.user), g=p=>p.isP?'투수':p.pos==='C'?'포수':['1B','2B','3B','SS'].includes(p.pos)?'내야수':['LF','CF','RF'].includes(p.pos)?'외야수':'지명타자', K=['투수','포수','내야수','외야수'];
  const out=p=>milServing(p)||isAway(p), act=new Set(actOf(G.user).map(p=>p.id)), one=P.filter(p=>act.has(p.id)&&!out(p)), two=P.filter(p=>!act.has(p.id)&&!out(p)&&!p.prospect), /* 엔트리 등록 전(비시즌)은 1군 후보 기준(사용자 11-06: 1군 0명) */ cnt=(L,sc)=>K.map(k=>`<button class="hw-rs-b" data-a="homeRos" data-v="${sc}:${k==='투수'?'pit':'bat'}:${k}"><dt>${k}</dt><dd>${L.filter(p=>g(p)===k||(k==='내야수'&&g(p)==='지명타자')).length}명</dd></button>`).join('');
  const inj=P.filter(p=>p.injOut>0).length, mil=Object.values(G.players).filter(p=>p.team===G.user&&milServing(p)).length, /* playersOf already leaves out players away on service (cafe review 11-22: 0 shown for 3) */ fr=P.filter(p=>p.foreign&&!p.frehab).length;
  return `<section class="hw-panel hw-roster"><header><h2>선수단 현황</h2><button class="tc-i" data-a="tab" data-v="roster">선수단</button></header><div class="hw-rs"><dl><dt class="hd">${entryOn()?'1군':'1군 후보'} <b>${one.length}명</b></dt>${cnt(one,'one')}</dl><dl><dt class="hd">2군 <b>${two.length}명</b></dt>${cnt(two,'two')}</dl><dl><dt class="hd">주요 상태</dt><div><dt>부상</dt><dd class="${inj?'bad':''}">${inj}명</dd></div><div><dt>군 복무</dt><dd>${mil}명</dd></div><div><dt>외국인</dt><dd>${fr}명</dd></div><div><dt>분위기</dt><dd>${chemLine(G.user)}</dd></div></dl></div></section>`; }

/* 첫 30분 체크리스트(플레이테스트 4 #13): 취임 첫해 개막 전까지 홈 맨 앞에 해야 할 일과 진행 상황을 한눈에. 비서 업무 안내와 같은 기준으로 체크한다 */
/* No glyph baseline. Tick bounds and circle share the exact same centre. */
function homeTaskMark(ok=false){
  return `<svg class="hw-ck-m${ok?' is-done':''}" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.5" fill="${ok?'currentColor':'none'}"/>${ok?'<path d="M5 10l3.5 3.5L15 6.5" stroke="var(--bg)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>':''}</svg>`;
}
function homeWinPanel(L=guideItems()){
  const eligible=L.filter(x=>!x.na), n=eligible.filter(x=>x.ok).length;
  if(n===eligible.length)return '';
  const fold=!!G.cfg?.winFold, all=UI.winAll===G.tut.win, active=L.filter(x=>x.actionable);
  const row=x=>{
    const act=x.actionable&&!fold, first=x===active[0], hand=x.dAct||x.deleg?.length;
    const hint=act&&hand?(x.dAct?'운영팀이 다른 구단과 같은 기준으로 보류 명단을 정리합니다.':x.deleg.map(k=>(AUTO_WHO[k]||'비서')+' · '+(AUTO_AREAS.find(a=>a[0]===k)?.[1]||k)).join(' / ')):'';
    return `<li class="hw-wn-${x.st}${first?' now':''}" data-task="${esc(x.k)}">
      ${homeTaskMark(x.ok&&!x.na)}
      <div class="hw-wn-t"><b>${esc(x.t)}</b>${all?`<span class="hw-wn-st">${esc(x.status)}</span>`:''}${x.prog?`<span class="hw-wn-dl">${esc(x.prog)}</span>`:''}</div>
      ${act?`<span class="hw-wn-b"><button class="btn small" data-a="guideGo" data-v="${esc(x.k)}" aria-label="${esc(x.t)} 하기">하기</button>${hand?`<button class="btn small" data-a="guideDeleg" data-v="${esc(x.k)}" aria-label="${esc(x.t)} 직원에게 맡기기" title="${esc(hint)}">직원에게 맡기기</button>`:''}</span>`:''}
      ${act&&first&&!all&&x.why?`<p class="hw-ck-why">${esc(x.why)}</p>`:''}</li>`;
  };
  const list=all?L:active, soon=L.filter(x=>x.st==='upcoming').sort((a,b)=>a.start-b.start)[0];
  const empty=`<div class="hw-wn-empty"><b>지금 처리할 일이 없습니다.</b>${soon&&!fold?`<span>다음 일정은 ${dmd(soon.start)}에 열립니다.</span>`:''}</div>`;
  return `<section class="hw-panel hw-start hw-win${fold?' fold':''}${all?' win-all':''}"><header><h2>첫 겨울 할 일 <small class="muted">${n}/${eligible.length}</small></h2>
    <span class="hw-wn-tools"><button class="tc-i" data-a="winAll" data-v="${all?'0':'1'}" aria-pressed="${all}">${all?'할 일만':'전체 보기'}</button>
    <button class="tc-i" data-a="winFold" data-v="${fold?'0':'1'}" aria-expanded="${!fold}">${fold?'펼치기':'접기'}</button>
    <button class="tc-i" data-a="guideOff" data-v="1" title="설정에서 다시 켤 수 있습니다">숨기기</button></span></header>
    ${list.length?`<ol class="hw-ck hw-wn">${list.map(row).join('')}</ol>`:empty}</section>`;
}
function homeStartPanel(winter){ if(!guideOn())return ''; if(guidePhase()==='win')return homeWinPanel(winter); const L=guideItems(); if(!L.length)return '';
  const n=L.filter(x=>x.ok).length; if(n===L.length)return ''; const done=L.filter(x=>x.ok), todo=L.filter(x=>!x.ok), ph=guidePhase()||'pre';
  /* 이번 시즌 할 일(UI 3단계 3-7, 사용자 11-17 첫 시즌 안내): 단계마다 할 일. 지금 할 일 하나만 '왜'와 '비서에게 맡기기'를 펼치고, 나머지는 한 줄, 끝낸 일은 한 줄로 접어 카드가 잘리지 않게 */
  const row=(x,i)=>`<li${i===0?' class="now"':''}>${homeTaskMark()}<b>${esc(x.t)}</b>${x.prog?`<small>${esc(x.prog)}</small>`:''}${x.go?`<button class="btn small" data-a="guideGo" data-v="${esc(x.k)}">하기</button>`:''}${i===0&&x.why?`<p class="hw-ck-why">${esc(x.why)}</p>`:''}${i===0&&x.deleg&&x.deleg.length?`<button class="btn small hw-ck-deleg" data-a="guideDeleg" data-v="${esc(x.k)}" title="${esc(x.deleg.map(k=>(AUTO_WHO[k]||'비서')+': '+((AUTO_AREAS.find(a=>a[0]===k)||[])[1]||k)).join(' · '))}">비서에게 맡기기</button>`:''}</li>`;
  const foot=ph==='win'?'첫 시즌 전 겨울 일입니다. 스프링캠프 전까지 차례로 하면 됩니다.':ph==='pre'?`개막(${dmd(G.cal.open)}) 전까지 끝내면 됩니다.`:ph==='season'?'마감이 지나면 저절로 지워집니다.':ph==='post'?'포스트시즌이 끝나면 스토브리그 할 일이 나옵니다.':'첫 스토브리그가 끝나면 이 카드는 사라집니다.';
  return `<section class="hw-panel hw-start"><header><h2>이번 시즌 할 일 <small class="muted">${GUIDE_PH[ph]||''} · ${n}/${L.length}</small></h2><span class="row" style="gap:4px">${guideEasy()?'':'<button class="tc-i hw-easy-b" data-a="easyMode" data-v="1" title="연봉·재계약·일상 결정·감독 요청·스카우트 배치·받은 트레이드 제안·코치 빈자리 보강을 비서와 팀장에게 맡깁니다. 드래프트·FA·외국인 영입·트레이드 협상은 계속 단장이 합니다.">쉬운 진행</button>'}<button class="tc-i" data-a="guideOff" data-v="1" title="설정에서 다시 켤 수 있습니다">숨기기</button></span></header><ol class="hw-ck">${todo.map(row).join('')}${done.length?`<li class="ok hw-ck-done">${homeTaskMark(true)}<b>${done.map(x=>esc(x.t)).join(' · ')}</b></li>`:''}</ol>${guideEasyLine()}<p class="small muted">${foot}</p></section>`; }
/* league scoreboard on home (owner-approved cafe request 12-10): every game of one day with score and state, a day stepper, attendance under the games
   that have a saved per-game record (ours: G.games att/cap/so; other clubs keep only season totals), and the home average attendance ranking from the
   real season totals (fanSeasonRows, same source as 리그 > 관중·팬 현황). Read only, no RNG. */
function homeSbDays(){ const c=G.cal; if(!c||!c.sched)return []; const S=new Set(); for(let d=c.open;d<=c.end;d++)if((c.sched[d]||[]).length)S.add(d); for(const t of G.teams)for(const z of tlOf(t.id))S.add(z[5]); return [...S].sort((a,b)=>a-b); }
function homeScorePanel(sw){ { const sp=spoilPanel('hw-score','리그 스코어보드'); if(sp)return sp; }
  const D=homeSbDays(), sg=spoilG(), me=G.user, md=d=>{ const o=dobj(d); return `${o.m}/${o.d} ${WD[o.w]}`; };
  let d=UI.homeSbd; if(d==null||!D.includes(d)){ const t=D.filter(x=>x<=G.day); d=D.includes(G.day)?G.day:t.length?t[t.length-1]:D[0]; }
  const di=D.indexOf(d), played=[]; if(d!=null)for(const t of G.teams)for(const z of tlOf(t.id))if(z[5]===d&&z[3]===1)played.push({h:t.id,a:z[4],hs:z[1],as:z[2]});
  const L=played.slice(); if(d!=null)for(const [h,a] of (G.cal.sched[d]||[]))if(!played.some(x=>x.h===h&&x.a===a))L.push({h,a});
  const fmt=v=>Math.round(v).toLocaleString('ko-KR'), used=new Set(); /* TODO(per-game attendance, planned engine change): when G.sea.gatt[day]=[[h,a,att,cap],...] exists, read att/cap for every game from it here instead of only our G.games records */
  const row=x=>{ const held=sg&&sg.day===d&&sg.home===x.h&&sg.away===x.a, gi=G.games.findIndex((g,i)=>!used.has(i)&&g.day===d&&g.home===x.h&&g.away===x.a); if(gi>=0)used.add(gi); const g=gi>=0?G.games[gi]:null, done=x.hs!=null&&!held;
    const st=held?'중계 중':done?'종료':'예정', tag=gi>=0&&done?`button data-a="openGame" data-v="${gi}"`:'div', att=done&&g&&g.att?`<small class="hw-sb-att">관중 ${fmt(g.att)}명${g.so||(g.cap&&g.att>=g.cap)?' <b class="hw-sb-so">매진</b>':''}</small>`:'';
    return `<${tag} class="hw-sb-g${x.h===me||x.a===me?' me':''}"><span class="hw-sb-t">${badge(x.a,16)}<b>${esc(tnick(x.a))}</b></span><em>${done?`<i class="${x.as>x.hs?'w':''}">${x.as}</i> : <i class="${x.hs>x.as?'w':''}">${x.hs}</i>`:'vs'}</em><span class="hw-sb-t"><b>${esc(tnick(x.h))}</b>${badge(x.h,16)}</span><i class="hw-sb-st${done?' end':held?' live':''}">${st}</i>${att}</${tag.split(' ')[0]}>`; };
  const step=`<div class="hw-sb-day"><button class="tc-i" data-a="homeSbd" data-v="${di>0?D[di-1]:''}" ${di>0?'':'disabled'} aria-label="이전 경기일">‹</button><b>${d!=null?md(d):'일정 없음'}${d===G.day?' · 오늘':''}</b><button class="tc-i" data-a="homeSbd" data-v="${di>=0&&di<D.length-1?D[di+1]:''}" ${di>=0&&di<D.length-1?'':'disabled'} aria-label="다음 경기일">›</button></div>`;
  let R=[]; try{ const F=fanSeasonRows(); R=G.teams.map(t=>({id:t.id,v:F[t.id]&&F[t.id].g?F[t.id].att/F[t.id].g:null})).filter(x=>Number.isFinite(x.v)).sort((a,b)=>b.v-a.v); }catch(e){}
  const top=R.slice(0,5), mi=R.findIndex(x=>x.id===me); if(mi>=5)top.push(R[mi]);
  const rank=top.length?`<div class="hw-sb-rk"><h3>홈 평균 관중 <small class="muted">${G.year} 정규시즌</small></h3>${top.map(x=>`<div class="${x.id===me?'me':''}"><i>${R.indexOf(x)+1}</i>${badge(x.id,14)}<b>${esc(tnick(x.id))}</b><em>${fmt(x.v)}명</em></div>`).join('')}${(()=>{ let f=''; try{ f=fan30Txt(); }catch(e){} return `<button class="btn small" data-a="go" data-v="league:fanrank"${f?` title="우리 구단 활동 팬 최근 변화 (관중·팬 현황 › 최근 30일)"`:''}>관중·팬 현황${f?` · ${f}`:''} ›</button>`; })()}</div>`:'';
  return `<section class="hw-panel hw-score"><header><h2>리그 스코어보드</h2>${sw?'<button class="tc-i" data-a="homeLg" data-v="ltop">부문별 1위</button>':''}</header>${step}<div class="hw-sb-l">${L.length?L.map(row).join(''):'<p class="hw-hint">이날은 경기가 없습니다.</p>'}</div>${rank}</section>`; }
/* Recent champions (owner 12-11): last 5 Korean Series winners, newest first, as a one-line footer of the standings card (keeps the PC 3x2 grid).
   The year opens that postseason bracket, or the champions history when the bracket was not kept. Read-only. */
function homeChampYears(){ return histList().filter(h=>h&&!h.psD&&h.champ!=null&&Number.isFinite(h.y)) /* post-review 12-11: stored champions only; a start season without a postseason (psD, derived from the regular-season order) is not a real champion */.sort((a,b)=>b.y-a.y).slice(0,5).map(h=>({y:h.y,tid:h.champ})); }
function homeChampStrip(){ const L=homeChampYears(); if(!L.length)return '';
  return `<div class="hw-champs" aria-label="최근 한국시리즈 우승"><span class="hw-champs-h">최근 한국시리즈 우승</span>${L.map(c=>`<button data-a="homeChamp" data-v="${c.y}" title="${c.y} 포스트시즌 결과 보기"><i class="num">${c.y}</i>${badge(c.tid,16)}<b>${esc(String(tshort(c.tid,c.y)).split(" ").pop())}</b></button>`).join('')}</div>`; }
const homeWithChamps=h=>{ if(!h)return h; const k=h.lastIndexOf('</section>'); return k<0?h:h.slice(0,k)+homeChampStrip()+h.slice(k); };
function homeWorkspace(){
  /* clean home (owner 12-07 / UI audit 12-10 item 4): 6 cards in a fixed 3x2 grid on PC (no pager, no page scroll), one vertical scroll list on phones and tablets.
     Row 1 = today: season to-do (first season) or our leaders, next game, standings. Row 2 = team form + schedule, club news, league leaders.
     Alerts (decisions, injuries, FA-to-be) live in the strip above the grid. Budget and roster counts left home: the header budget chip, 재정 and 선수단 show them (audit C4). */
  const device=innerWidth>=1100?'desktop':innerWidth>=700?'tablet':'mobile', cols=device==='desktop'?3:device==='tablet'?2:1, view='overview';
  UI.homeCards=[];UI.homePage=0;UI.homeFocus=null;
  let summary='';
  const cards=spoilStand(()=>{
    const winter=guideOn()&&guidePhase()==='win'?guideItems():undefined;
    let guide=homeStartPanel(winter);
    /* Keep the full grid when there is no work. The compact summary can still open every date. */
    if(device==='desktop'&&winter&&UI.winAll!==G.tut.win&&!winter.some(x=>x.actionable)){
      summary=guide; guide='';
    }
    const first=guide||homeLeadersPanel(), match=homeMatchPanel(), L=psMainData()?[match,first]:[first,match];
    L.push(homeWithChamps(homeStandingPanel()),homeSchedPanel(),homeNewsPanel()); if(device==='desktop')L.push(UI.homeLg==='ltop'?homeLeagueTopPanel(true):homeScorePanel(true)); else L.push(homeScorePanel(),homeLeagueTopPanel()); if(guide&&device!=='desktop')L.push(homeLeadersPanel()); return L; }).filter(Boolean);
  const dec=typeof decStrip==='function'?decStrip():''; /* owner 12-08: 먼저 처리할 결정 (07_home_decisions), now with injury / FA alerts */
  const scn=typeof scnStrip==='function'?scnStrip():''; /* scenarios 12-12: goal strip */
  return `<div class="home-workspace hw-clean${dec?' has-dec':''}${scn?' has-scn':''}" data-view="${view}" data-device="${device}" data-columns="${cols}" data-rows="${device==='desktop'?2:'list'}">${scn}${dec}${summary}<div class="home-priority home-dashboard home-grid">${cards.join('')}</div></div>`;
}
/* 홈 리그 순위 칸(PC)이 줄을 다 담지 못하면 아래 순위부터 줄인다(우리 구단 줄은 남긴다). 전체는 칸 머리의 '전체'(UI 3단계 3-4: 앞 N줄 + 전체 보기) */
function homeStandFit(){ if(typeof document==='undefined')return; const s=document.querySelector('#app .home-workspace .hw-stand'); if(!s)return; const rows=[...s.querySelectorAll('tbody tr')]; rows.forEach(r=>r.classList.remove('hw-cut')); if(innerWidth<1100)return;
  const ch=s.querySelector('.hw-champs'), over=()=>{ const v=rows.filter(r=>!r.classList.contains('hw-cut')); const last=v[v.length-1]; return last&&last.getBoundingClientRect().bottom>s.getBoundingClientRect().bottom-(ch?ch.offsetHeight:0)+1; }; /* 12-11: leave room for the champions footer */
  for(let i=rows.length-1;i>=1&&over();i--){ const r=rows[i]; if(r.classList.contains('own')||r.classList.contains('me'))continue; r.classList.add('hw-cut'); }
  { const v=rows.filter(r=>!r.classList.contains('hw-cut')), last=v[v.length-1]; if(last&&v.length>1&&last.classList.contains('hw-lg'))last.classList.add('hw-cut'); } /* 12-15 two leagues: no league heading left without a club under it */ }
