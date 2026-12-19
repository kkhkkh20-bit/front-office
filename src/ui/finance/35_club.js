/* ---------- 구단·재정 ---------- */

/* ---------- 구장 ---------- */
/* 구장 시설 한 단계 올렸을 때 수입 효과 문장(올해 예상 관중·가격 기준, 효과가 이어진다고 가정·공사 기간 제외). stadView·PC 시설 화면 공용 */
function stadGainTxt(k){ const tid=G.user, S=stadOf(tid); if(k==='turf')return '홈경기 부상 계수 '+((turfM(S.lv[k])-turfM(S.lv[k]+1))*100).toFixed(2)+'%p 감소'; /* 실제 경기 계수와 같은 식 */ const yr=x=>x.ticket+x.fnb+x.prem+x.ad, lv=S.lv[k], nx=lv+1; let g=0; if(lv<STAD_MAX){ const base=yr(stadProj(tid,true)); S.lv[k]=lv+1; try{ g=Math.round(yr(stadProj(tid,true))-base); }finally{ S.lv[k]=lv; } } const up=nx<=STAD_MAX?STAD_UP[nx]-STAD_UP[lv]:0, net=g-up; const pay=net>0&&nx<=STAD_MAX?STAD_COST[nx]/net:null;
    return `연 수입 약 +${money(g)}${k==='prem'?'(일반석 '+Math.round((stadPower(nx)-stadPower(lv))*300)+'석 감소분 반영)':''} · 연 순수익 ${net>=0?'+':''}${money(net)}${pay?` · 회수 약 ${pay<1?'1년 안':pay.toFixed(1)+'년'}`:' · 돈으로는 회수 어려움'}${k==='seat'?' · 팬 여론 상승':''}${(k==='seat'||k==='vis')&&g<200?' (매진이 잦아 효과 작음)':''}`; }
function stadView(part){ const tid=G.user, S=stadOf(tid), cap=stadCap(tid), P=stadProj(tid), A=(G.sea.att&&G.sea.att[tid])||{n:0,sum:0,so:0,best:0}; const per=period(); const can=stadWindow();
  const occ=A.n?Math.min(1,A.sum/(A.cap||A.n*cap)):0; /* 경기 당시 좌석 수 기준 */
  const lg=G.teams.map(t=>{ const x=(G.sea.att&&G.sea.att[t.id])||{n:0,sum:0,so:0}; const c=stadCap(t.id); return {t,c,avg:x.n?Math.round(x.sum/x.n):0,occ:x.n?Math.min(1,x.sum/(x.cap||x.n*c)):0, /* 경기 당시 좌석 수 합으로(홈구장 화면과 같은 기준) */so:x.so,n:x.n}; }).sort((a,b)=>b.avg-a.avg||b.c-a.c);
  const top=bgHero('city_day',`<dl class="tsum"><div><dt>수용 인원</dt><dd class="num">${cap.toLocaleString('ko-KR')}석</dd></div><div><dt>올해 홈 평균</dt><dd class="num">${A.n?Math.round(A.sum/A.n).toLocaleString('ko-KR')+'명':P.n?'예상 '+P.avg.toLocaleString('ko-KR')+'명':'-'}</dd></div><div><dt>좌석 점유율</dt><dd class="num">${A.n?Math.round(occ*100)+'%':'-'}</dd></div><div><dt>매진</dt><dd class="num">${A.so}회 / ${A.n}경기</dd></div></dl>
    <p class="small sdesc">시즌 예상 관중 ${P.att.toLocaleString('ko-KR')}명(홈 ${P.n}경기) · 표값 수입 ${money(P.ticket)}${P.fnb+P.prem+P.ad>0?` · 구장 부대 수입 ${money(P.fnb+P.prem+P.ad)}`:''}${P.up?` · 시설 유지비 ${money(P.up)}`:''}</p>${starDrawTxt(tid)}`,'stad-hero');
  const price=`<div class="eyebrow">티켓 가격</div><div class="chips">${PRICE.map((x,i)=>`<button data-a="stadPrice" data-v="${i}" class="${S.price===i?'on':''}">${x.l}</button>`).join('')}</div><p class="small sdesc">${PRICE[S.price].l}: ${PRICE[S.price].d} 언제든 바꿀 수 있고, 다음 홈경기부터 반영됩니다.</p>`;
  const gtxt=stadGainTxt;
  const premise='<p class="small muted">수입 효과는 올해 예상 관중·가격으로, 효과가 계속 이어진다고 보고 셈했습니다(공사 기간·팬 여론 변화는 뺌). 6단계부터 효과 증가폭이 완만해지고 공사비·기간·유지비가 커집니다.</p>';
  const items=STAD_ITEMS.map(it=>{ const lv=S.lv[it.k]; const b=(S.build||[]).find(x=>x.k===it.k); const nx=lv+1;
    return `<div class="stad-i venue-card"><div class="venue-name"><b>${it.l}</b></div>${venueFigure('stad:'+it.k,'mobile','fold')}<p class="small sdesc">${it.d}${it.k==='prem'?` 단계당 일반석이 5단계까지 300석, 6~8단계 135석, 9단계부터 90석 줄고(${lv<STAD_MAX?`다음 단계 ${Math.round((stadPower(lv+1)-stadPower(lv))*300)}석 감소, `:''}지금 수용 ${stadCap(tid).toLocaleString('ko-KR')}석) 프리미엄석 수입이 생깁니다.`:''}</p>
      <div class="row between"><span class="small">${b?`${b.lv}단계 공사 중 · ${dmdA(b.done)} 완공`:lv>=STAD_MAX?'최고 단계':`${nx}단계 공사비 <b class="num">${money(STAD_COST[nx])}</b> · ${STAD_DAYS[nx]}일 · 유지비 연 +${money(STAD_UP[nx]-STAD_UP[lv])} · 효과: ${gtxt(it.k)}`}</span></div>${!b&&lv<STAD_MAX?stadBuildButtons(it.k,true):''}</div>`; }).join('');
  const lgT=`<table class="tbl venue-attendance"><thead><tr><th>구단</th><th class="num">평균</th><th class="num">점유율</th><th class="num">매진</th></tr></thead><tbody>${lg.map(x=>`<tr class="${x.t.id===tid?'me':''}"><td>${badge(x.t.id,16)} ${esc(tshort(x.t.id))}</td><td class="num">${x.n?x.avg.toLocaleString('ko-KR'):'-'}</td><td class="num">${x.n?Math.round(x.occ*100)+'%':'-'}</td><td class="num">${x.so}</td></tr>`).join('')}</tbody></table>`;
  const sv={cur:part||'now',bar:''};
  if(sv.cur==='now')return sv.bar+csec(esc(stadName(tid)),stadIsoPic(tid)+(tid===G.user&&!G.unemp?`<div class="row stad-rn"><input class="stad-rn-in" maxlength="16" value="${esc(stadName(tid))}" aria-label="구장 이름"><button type="button" class="btn small" data-a="stadRename">구장 이름 바꾸기</button></div>`:'')+top+price+fenceBox(tid));
  if(sv.cur==='fac')return sv.bar+csec('구장 시설',`<p class="small muted">구장은 시 소유이고 구단이 임대해 운영합니다. 공사는 시즌이 끝난 뒤(10월~2월)에 시작할 수 있습니다. 공사비는 보유 현금에서 먼저 나가고, 모기업 구단은 모자란 몫을 구단주 지원 여유 안에서 결산 때 메웁니다.</p>${spendHelp(null)}${can?'':'<p class="small bad keep">지금은 시즌 중이라 공사를 시작할 수 없습니다.</p>'}${UI.stadMsg?`<div class="note bad">${esc(UI.stadMsg)}</div>`:''}<div class="stad-l">${stadXpCard(tid)}${premise}${items}</div>`);
  if(sv.cur==='new')return sv.bar+csec('신구장',(()=>{ const N=S.proj, NSB=NEWSTAD.filter(o=>!o.mega); const age=G.year-stadBuilt(tid); const head=(N?stadIsoPic(tid):'')+`<p class="small">${esc(stadName(tid))} · ${stadBuilt(tid)}년 개장(${age}년째)${age>=30?' · <b class="bad">노후 구장: 관중 수요 -4%</b>':age<3?' · 새 구장 효과로 관중 증가':''}</p>`;
      if(!N){ if(age<20)return head+'<p class="small sdesc">개장 20년이 지나야 신구장을 추진할 수 있습니다.</p>'; { const w=newStadXpWhy(tid); if(w)return head+`<p class="small sdesc keep">${esc(w)}</p><button class="btn" disabled>시에 신구장 협상 제안</button>`; } if(S.retry&&G.year<S.retry)return head+`<p class="small sdesc">협상이 결렬됐습니다. ${S.retry}년에 다시 시도할 수 있습니다.</p>`;
        return head+`<p class="small sdesc expl">시와 협상해 새 구장을 짓습니다. 시가 공사비 대부분을 내고 구단은 분담금(${NSB.map(o=>money(o.cost)).join('·')})을 3년에 나눠 냅니다. ${team(G.user).indie?'<b>독립구단이라 모기업 출자가 없어 분담금 전액을 구단 현금으로 냅니다.</b> 착공하려면 첫 회차 분담금을 낼 현금이 있어야 합니다.':`<b>모기업 출연(70%)을 빼면 구단 실부담은 약 ${NSB.map(o=>money(Math.round(o.cost*.3))).join('·')}, 해마다 ${NSB.map(o=>money(Math.round(o.cost*.1))).join('·')}</b>입니다. 분담금의 70%는 모기업이 출자합니다.`} 협상은 6개월 걸리고, 구단주 신뢰·연고 시장 크기·단장 명성에 따라 성사 가능성이 달라집니다. 구단주 신뢰가 45 이상이어야 합니다. 관중이 몇 해째 넘치는 큰 시장 구단은 3만 석 초대형, 팬층이 아주 두꺼우면 4만 석 메가 구장도 고를 수 있습니다. 지금 구장과 같은 규모는 고를 수 없습니다.</p><p class="small keep">${esc(newStadLimTxt(tid))}</p>${newStadOpen(tid).length?'<button class="btn primary" data-a="nsTalk">시에 신구장 협상 제안</button>':'<p class="small keep bad">지금 구장과 달라지는 규모가 없어 신구장을 추진할 수 없습니다.</p><button class="btn" disabled>시에 신구장 협상 제안</button>'}`; }
      if(N.stage==='talk')return head+`<div class="note">협상 중 · ${dmd(N.res)}쯤 결과</div>`;
      if(N.stage==='plan'&&N.mr)return head+`<div class="note">${esc(team(tid).city)}시가 ${N.mrk==='giga'?'메가 구장 규모(4만 석)':'초대형 규모(3만 석)'}를 검토하고 있습니다 · ${dmd(N.mr)}쯤 결과 · ${oddsShort(N.mp??newStadMegaOdds(tid,N.mrk||'mega'))}</div><p class="small muted">거절되면 신구장 합의는 그대로이고 다른 규모를 고르면 됩니다.</p>`;
      if(N.stage==='plan')return head+`<div class="note good">${N.megaOk?NEWSTAD.find(x=>x.k===newStadOkK(N)).l+' 규모 승인이 완료됐습니다. 자금을 확보하면 다시 심사받지 않고 착공할 수 있습니다.':'시와 합의했습니다. 규모를 고르세요.'}</div><p class="small keep">${esc(newStadLimTxt(tid))}. 지금 구장과 같은 규모나 좌석이 늘지 않는 규모는 고를 수 없습니다.</p><div class="stad-l">${NEWSTAD.map(o=>{ const why=newStadPickWhy(tid,o.k); return `<div class="stad-i" id="ns-${o.k}"><b>${o.l} · ${o.cap.toLocaleString('ko-KR')}석${o.mega?` <button type="button" class="hi-i" aria-label="${o.l} 조건 보기" data-tip="${esc(newStadMegaTip(o.k))}">i</button>`:''}</b><p class="small sdesc">${o.d} 공사 3년, 개장 후 시설은 모두 4단계 이상.</p><p class="small">구단 분담금 <b>${money(o.cost)}</b> · 결산 때 3년에 나눠 냄(첫 회차 ${money(Math.round(o.cost/3))}) · 지금 구단 현금 ${money(team(G.user).cash||0)}</p>${why?`<p class="small keep bad">${esc(why)}</p>`:''}<button class="btn small${why?'':' primary'}" data-a="nsPick" data-v="${o.k}" ${why?'disabled':''}>${o.mega&&!newStadOk(N,o.k)?'시에 '+o.l+' 요청':o.l+'으로 착공'}</button></div>`; }).join('')}</div><p class="small muted">고를 규모가 마땅치 않으면 사업을 접을 수 있습니다. 분담금은 착공 뒤 결산 때부터 내므로 아직 낸 돈은 없습니다.</p><button class="btn small" data-a="nsDrop">신구장 사업 접기</button>`;
      return head+`<div class="note">${NEWSTAD.find(o=>o.k===N.k).l} 신구장 공사 중 · ${dmd(N.done)} ${dobj(N.done).y}년 개장 예정 · 분담금 ${money(N.paid||0)} / ${money(N.cost)} 납부 · 공사 기간 관중 수요 -2%</div>`; })());
  return sv.bar+csec('리그 관중',lgT+'<p class="small muted">2025년 실제 한국 프로야구는 경기당 평균 17,101명, 좌석 점유율 82.9%였습니다.</p>');
}
/* ---------- 구단 연대기 ---------- */
const CHK={chsum:'기록 요약',season:'시즌',trade:'트레이드',fa:'FA',draft:'신인 지명',found:'창단',mgr:'감독',stad:'구장',cap:'주장',award:'수상',star:'프랜차이즈',legend:'레전드',fired:'단장',join:'단장',spon:'스폰서',gm:'단장',staff:'스태프',fac:'시설',retNo:'영구결번',move:'이적·계약',contract:'계약',retire:'은퇴',owner:'구단주',coach:'코치',scout:'스카우트',analyst:'전력분석원',manager:'감독',mil:'병역',champ:'우승',lore:'구단 역사'};
/* Pre-start history (cafe 12-04: 연대기에 단장 시작 전 우승 기록이 없다): clubLoreFor() titles/events/figures as read-only chronicle rows, year only.
   Nothing from CLUB_LORE_SIM_FROM on (those seasons are simulated). A title year with its own lore event shows once, as that event. */
function clubLoreRecs(tid){ const L=typeof clubLoreShow==="function"?clubLoreShow(tid):null; if(!L)return []; const lim=typeof CLUB_LORE_SIM_FROM!=='undefined'?CLUB_LORE_SIM_FROM:2025, ok=x=>x&&(x.y<lim||x.der), out=[], ty=new Set((L.titles||[]).filter(ok).map(x=>x.y));
  for(const e of (L.events||[]).filter(ok)){ const champ=ty.has(e.y)&&/우승/.test(e.text||''); if(champ)ty.delete(e.y); out.push({y:e.y,k:champ?'champ':'lore',t:e.text,pre:true}); }
  const own=y=>(G.history||[]).some(h=>h&&h.y===y&&h.champ===tid); /* winter start (cafe 12-12): the stored Y1 title already has its played chronicle rows */
  for(const x of (L.titles||[]).filter(t=>ok(t)&&ty.has(t.y)&&!(t.der&&own(t.y))))out.push({y:x.y,k:'champ',t:x.kind==='ks'?'한국시리즈 우승':'전·후기 통합우승',pre:true});
  /* roster start (cafe 12-11): the seasons stored before the first played one (last season's champion and runner-up from the file) */
  const y0=G.rosterSet&&G.rosterSet.y; if(y0)for(const h of (G.history||[]).filter(h=>h&&h.y<y0&&h.y>=lim)){ const c=typeof histChamp==='function'?histChamp(h):h.champ, d=typeof histDisp==='function'?histDisp(h):h;
    if(c===tid&&!out.some(x=>x.y===h.y&&x.k==='champ'))out.push({y:h.y,k:'champ',t:'한국시리즈 우승',pre:true}); else if(d.runner===tid)out.push({y:h.y,k:'lore',t:'한국시리즈 준우승',pre:true}); }
  for(const p of L.legends||[])for(const e of (p.events||[]).filter(ok))out.push({y:e.y,k:'lore',t:`${p.name}${p.no!=null?`(${p.no}번)`:''} · ${e.text}`,pre:true,lore:p.id});
  return out.sort((a,b)=>a.y-b.y); }
/* 구단 기록 조회는 소유권과 분리한다. 조회를 위해 G.user를 바꾸거나 운영 데이터를 만들지 않는다. */
/* 최근 기록 요약(owner 12-01 UI 정리): 같은 해 같은 종류의 "창단 추가 지명 …"처럼 머리말이 같은 줄이 이어지면 한 줄(N명)로 묶고 이름은 ⓘ로 */
function chronCompact(L){ const out=[], key=t=>{ let m=/^창단 (?:\d+라운드 \d+순위 |추가 지명 )([^(]+)/.exec(t); if(m)return ['창단 지명',m[1].trim()]; m=/^(자유계약 영입|방출) ([^(·]+)/.exec(t); return m?[m[1],m[2].trim()]:null; };
  for(const x of L){ const k=key(x.t||''), last=out[out.length-1]; if(k&&last&&last._p===k[0]&&last.y===x.y){ last._n.push(k[1]); last.t=`${k[0]} ${last._n.length}명`; last.tip=last._n.join(', '); continue; } out.push(k?{...x,_p:k[0],_n:[k[1]]}:x); } return out; }
function clubRecords(tid){ return typeof clubChron==='function'?clubChron(tid):(G.chron||[]).filter(x=>x.tid===tid).slice().sort((a,b)=>(a.d??dnum(a.y,1,1))-(b.d??dnum(b.y,1,1))); }
function clubArchiveState(tid){ const all=UI.clubArchive||{}; return all[tid]||{year:'all',kind:'all',page:0}; }
function clubArchiveControls(tid,C){ const f=clubArchiveState(tid), ys=[...new Set(C.map(x=>x.y))].sort((a,b)=>b-a), ks=[...new Set(C.map(x=>x.k))].sort((a,b)=>(CHK[a]||a).localeCompare(CHK[b]||b,'ko'));
  const opts=(key,L)=>[['all','전체'],...L].map(([v,l])=>`<button class="btn small ${String(f[key])===String(v)?'on':''}" data-a="clubChronFilter" data-v="${tid}:${key}:${v}" aria-pressed="${String(f[key])===String(v)}">${esc(l)}</button>`).join('');
  return `<details class="club-archive-filters"${fmOn()||f.year!=='all'||f.kind!=='all'?' open':''}><summary>연도·유형으로 찾기${f.year!=='all'||f.kind!=='all'?` · ${f.year!=='all'?f.year+'년':''}${f.kind!=='all'?' '+(CHK[f.kind]||f.kind):''}`:''}</summary><div class="club-profile-chips" aria-label="기록 연도">${opts('year',ys.map(y=>[y,y+'년']))}</div><div class="club-profile-chips" aria-label="기록 유형">${opts('kind',ks.map(k=>[k,CHK[k]||k]))}</div></details>`; }
function clubRecordLink(x){ const id=x.ref, live=id!=null&&(G.players[id]||G.arch?.[id]); return live?`<button class="lnk" data-a="player" data-v="${id}">${esc(x.t)}</button>`:esc(x.t); }
function clubRecordRow(x){ if(x.pre)return `<article class="club-archive-event pre" data-record-kind="${esc(x.k)}"><div><time>${x.y}년</time><span class="pill">${esc(CHK[x.k]||x.k)}</span><span class="small muted">시작 전 기록</span></div><p>${x.lore?`<button class="lnk" data-a="clubLore" data-v="${esc(x.lore)}">${esc(x.t)}</button>`:esc(x.t)}</p></article>`; const extra=x.detail||x.note||x.body; return `<article class="club-archive-event" data-record-kind="${esc(x.k)}"><div><time>${x.d!=null?`${x.y}년 ${dmd(x.d)}`:x.y+'년'+(x.dateUnknown?' · 일자 기록 없음':'')}</time><span class="pill">${esc(CHK[x.k]||x.k)}</span></div><p>${clubRecordLink(x)}</p>${x.imported&&x.basis?`<p class="small muted">기록 근거: ${esc(x.basis)}</p>`:''}${typeof extra==='string'&&extra!==x.t?`<details><summary>기록 상세</summary><p>${esc(extra)}</p></details>`:''}</article>`; }
function chronView(tid,embedded){ tid=tid??G.user; const t=team(tid); if(!t)return ''; const P=clubRecords(tid), pre=clubLoreRecs(tid), C=[...pre,...P], f=clubArchiveState(tid), L=(f.kind==='all'?chronSumMerge(C):C).filter(x=>(f.year==='all'||String(x.y)===String(f.year))&&(f.kind==='all'||x.k===f.kind)).slice().reverse(), pages=Math.max(1,Math.ceil(L.length/40)), page=clamp(+f.page||0,0,pages-1);
  const count=new Set(P.map(x=>x.y)).size, preL=clubLoreShow(tid), pe=preL&&typeof clubPreEnd==="function"?clubPreEnd():-Infinity, champs=(G.history||[]).filter(h=>h.champ===tid&&h.y>=pe).map(h=>h.y) /* pre-start seasons are counted in preT */, preT=(preL?.titles||[]).filter(x=>x.kind==='ks').length, pg=L.slice(page*40,(page+1)*40), cut=pg.findIndex(x=>x.pre);
  const era=G.ownership?.clubs?.[tid]?.successors?.at(-1);
  const titles=era?`${era.fromYear}년 창단 후 우승 ${champs.filter(y=>y>=era.fromYear).length}회 · 전신 포함 ${champs.length+preT}회`:`한국시리즈 우승 ${champs.length+preT}회${preT?` (시작 전 ${preT}회)`:''}`;
  return `<section class="club-archive${embedded?' embedded':' ws-own'}" aria-label="${esc(tname(tid))} 연대기"><header class="club-archive-head"><h2>${esc(tname(tid))} 연대기</h2><p class="small muted keep">플레이 중 기록 ${count}개 연도 · 전체 ${C.length.toLocaleString('ko-KR')}건 · ${titles}</p><p class="small muted">최신순입니다. ${pre.length?'단장 시작 전 구단 역사는 연도만 표시합니다.':''}</p></header>${clubArchiveControls(tid,C)}<div class="club-archive-list" tabindex="0" role="region" aria-label="구단 연대기 기록">${f.year==='all'&&f.kind==='all'&&!page?clubLoreIntro(tid)+clubPreStats(tid)+clubErasBlock(tid):''}${pg.map((x,i)=>(i===cut&&pre.length?'<h3 class="club-lore-played">시작 전 기록</h3>':'')+clubRecordRow(x)).join('')||'<p class="small muted">선택한 조건의 기록이 없습니다.</p>'}</div><footer class="club-archive-pager"><button class="btn small" data-a="clubChronPage" data-v="${tid}:${page-1}" ${page?'':'disabled'}>이전</button><span class="small">${page+1} / ${pages} · ${L.length.toLocaleString('ko-KR')}건</span><button class="btn small" data-a="clubChronPage" data-v="${tid}:${page+1}" ${page+1<pages?'':'disabled'}>다음</button></footer></section>`; }
const CLUB_PROFILE_TABS=[['overview','구단 정보'],['roster','선수단'],['dc','뎁스 차트'],['lineup','라인업'],['staff','운영진·스태프'],['sched','일정·결과'],['stats','기록·차트'],['moves','영입·이적'],['fin','재정·시설'],['honors','시즌·명예'],['chron','연대기']]; /* owner 12-03 (FM other-club tabs): 라인업 and 영입·이적 like our own screens */ /* owner 12-03: one flat top tab bar (the shell's second row on PC; was 개요 · … · 역사▾ with a sub-menu inside the page) */
function teamProfileTabs(){ return clubPageTabsH(); } /* 16h_club_page.js: the same flat tab bar for every club kind */
function clubProfileFact(l,v){ return `<div><dt>${esc(l)}</dt><dd>${v==null?'<span class="muted">기록 없음</span>':v}</dd></div>`; }
/* 결산 때 보존한 실제 장부만 모은다. 옛 저장은 마지막 결산 장부를 중복 없이 보충한다. */
function clubProfileFinances(tid){
  const rows=[], byYear=new Map();
  for(const h of G.history||[]){
    const fin=h.fins?.[tid];
    if(fin&&!byYear.has(h.y)){ const row={y:h.y,d:h.d??null,fin}; rows.push(row); byYear.set(h.y,row); }
  }
  const last=G.last, recent=last?.fins?.[tid];
  if(recent){
    const row=byYear.get(last.y);
    if(row){
      const fin={...row.fin};
      for(const k of ['inc','exp','net','cash'])if(fin[k]==null&&recent[k]!=null)fin[k]=recent[k];
      row.fin=fin;
      row.d??=last.d??null;
    }else rows.push({y:last.y,d:last.d??null,fin:recent});
  }
  return rows.sort((a,b)=>b.y-a.y);
}
function clubProfileFinanceHistory(rows,tid){ if(!rows.length)return '<p class="small muted">이 구단의 결산 장부가 아직 없습니다.</p>'; const amount=L=>Array.isArray(L)?money(sum(L.map(x=>x[1]))):'기록 없음';
  return `<h3>연도별 실제 결산</h3><p class="small muted keep">${rows.length}개 연도</p><div class="club-profile-table"><table class="tbl"><thead><tr><th>연도</th><th>수입</th><th>지출</th><th>손익</th><th>기말 현금</th></tr></thead><tbody>${rows.map(({y,fin:f})=>`<tr><td>${y}${tid!=null&&G.ownership?.clubs?.[tid]?.successors?.length?`<br><small>${esc(tshort(tid,y))}</small>`:''}</td><td>${amount(f.inc)}</td><td>${amount(f.exp)}</td><td>${Number.isFinite(f.net)?money(f.net):'기록 없음'}</td><td>${Number.isFinite(f.cash)?money(f.cash):'기록 없음'}</td></tr>`).join('')}</tbody></table></div>${rows.map(({y,d,fin:f})=>`<details class="club-profile-fin-year"><summary>${y}년 수입·지출 세부 장부</summary><p class="small muted keep">${d!=null?'결산일 '+dobj(d).y+'년 '+dmd(d):'결산 일자 기록 없음'}</p><h4>수입</h4><div class="club-profile-ledger">${(f.inc||[]).map(([l,v])=>`<p><span>${esc(l)}</span><b>${money(v)}</b></p>`).join('')||'<p>세부 항목 없음</p>'}</div><h4>지출</h4><div class="club-profile-ledger">${(f.exp||[]).map(([l,v])=>`<p><span>${esc(l)}</span><b>${money(v)}</b></p>`).join('')||'<p>세부 항목 없음</p>'}</div></details>`).join('')}`; }
function clubProfileFinView(tid){ const t=team(tid), ci=capInfo(tid), fins=clubProfileFinances(tid); return `<div class="club-profile-grid panel-flow">${csec('재정 요약',`<dl class="club-profile-facts">${(tid===G.user&&!G.unemp?clubProfileFact('현재 보유 현금',Number.isFinite(t.cash)?money(t.cash):null):'')}${clubProfileFact('샐러리캡 산정 연봉',money(ci.pay)+' / '+money(ci.cap))}${clubProfileFact('연고 시장 규모',`리그 ${G.teams.filter(x=>x.market>t.market).length+1}위${(()=>{ const x=popClubTxt(tid); return x?` · ${x}`:''; })()}`)}</dl><p class="small muted keep">예상 수입·지출·예산은 구단 내부 자료라 보이지 않습니다. 공개된 결산만 보입니다.</p>${clubProfileFinanceHistory(fins,tid)}`)}</div>`; }
function clubProfileOverview(tid,inFm){ const t=team(tid), own=tid===G.user&&!G.unemp, F=clubProfileFact, R=G.sea?.rec?.[tid], A=G.sea?.att?.[tid], S=t.stad, fac=own?G.fac:t.fi, B=G.boss?.[tid], ownership=typeof ownershipView==='function'?ownershipView(tid):null, pr=own?G.pr:G.clubT?.[tid]?.pr, fins=clubProfileFinances(tid), fin=fins[0]?.fin, finYear=fins[0]?.y, ci=capInfo(tid);
  const identity=csec('구단 개요',`<dl class="club-profile-facts">${F('연고지',esc(t.patchIdentity?.displayCity||t.city)+(t.region?' · '+esc(t.region):''))}${F('구단 명성',clubFameH('KBO',clubPrestige(tid)))}${F('운영 방침',modeLabel(t))}${F('구단주',ownership?.owner?esc(ownership.owner):B?.own?.name?esc(B.own.name):null)}${F('구단주 성향',esc(OWNER[t.owner]?.label||t.owner))}${F('구단주 신뢰',t.trust!=null?String(Math.round(t.trust)):null)}${F('팬 여론',pr?.fan!=null?String(Math.round(pr.fan))+(own?'':' <small>마지막 보관값</small>'):null)}${F('구단 인기 지수',t.pop!=null?t.pop.toFixed(2):null)}${F('올해 성적',R?`${R.w}승 ${R.l}패 ${R.t||0}무`:null)}${F('홈 평균 관중',Number.isFinite(A?.n)&&A.n>0&&Number.isFinite(A.sum)?Math.round(A.sum/A.n).toLocaleString('ko-KR')+'명':null)}</dl>`);
  const cash=csec('재정',`<dl class="club-profile-facts">${own?F('현재 보유 현금',Number.isFinite(t.cash)?money(t.cash):null):''}${F('샐러리캡 산정 연봉',money(ci.pay)+' / '+money(ci.cap))}${F('마지막 결산',fin?finYear+'년':null)}${F('결산 수입',Array.isArray(fin?.inc)?money(sum(fin.inc.map(x=>x[1]))):null)}${F('결산 지출',Array.isArray(fin?.exp)?money(sum(fin.exp.map(x=>x[1]))):null)}${F('결산 손익',fin&&Number.isFinite(fin.net)?money(fin.net):null)}</dl>${clubProfileFinanceHistory(fins,tid)}`);
  const stadium=csec('홈구장',S?`<h3>${esc(S.name||STAD_NM[tid]||t.city+' 야구장')}</h3><dl class="club-profile-facts">${F('개장',(S.built||STAD_BUILT[tid]||2000)+'년')}${F('수용 인원',Math.round((S.cap||STAD_CAP[tid])+stadXpSeats(S,G.day)-(stadPower(S.lv?.prem??2)-2)*300).toLocaleString('ko-KR')+'석')}${F('티켓 가격',esc(PRICE[S.price]?.l||'기록 없음'))}${F('올해 매진',A?.n?`${A.so||0}회 / ${A.n}경기`:null)}</dl><dl class="club-profile-facts">${STAD_ITEMS.map(it=>F(it.l,S.lv?.[it.k]!=null?S.lv[it.k]+'단계':null)).join('')}</dl>`:emptyState('구장 시설 기록이 없습니다.'));
  const training=csec('훈련 시설',`<dl class="club-profile-facts">${FACKA.map(k=>{const lv=fac?.it?(fac.it[k]||0):null, b=fac?.bld?.[k]; return F(FACI[k].l,lv!=null?`${lv}단계 · ${esc(FACI[k].lv[lv]||'')}${b?`<small>${b.lv}단계 공사 중 · ${dmdA(b.done)} 완공 예정</small>`:''}`:null);}).join('')}${F('구단 버스',own?esc(BUS[G.bus??1]?.l||''):t.bus!=null?esc(BUS[t.bus]?.l||''):null)}</dl>${fac?.hist?.length?`<details><summary>시설 투자 이력 ${fac.hist.length}건</summary><div class="club-profile-ledger">${fac.hist.slice().reverse().map(h=>`<p><span>${h.d!=null?`${dobj(h.d).y} ${dmd(h.d)}`:''} ${esc(facHistLbl(h))}</span><b>${h.c!=null?(h.d!=null?moneyY(h.c,dobj(h.d).y):money(h.c)):''}</b></p>`).join('')}</div></details>`:''}`);
  return `${inFm?'<h3 class="club-profile-more">공개 구단 기록 · 상세</h3>':''}<div class="club-profile-grid panel-flow">${ownershipCard(tid)}${identity}${inFm?'':clubLoreView(tid)}${cash}${stadium}${training}${uniRow(tid)?csec('유니폼',uniRow(tid)):''}</div>`; }
/* Public cards read every assigned family, including an amateur picture
   or a mentor's former player ID, without booking a new slot on render. */
function clubProfileAvatar(p){ return avImg({...p,portraitReadOnly:true}); }
/* 카페 11-21(타구단 선수단 얼굴이 이름 첫 글자로만 나옴): 공개 구단 기록을 열거나 선수단 탭을 누를 때(동작) 그 구단 선수 사진을 선수 창·명단과 같은 규칙으로 미리 배정한다. 난수·경기 결과와 무관 */
function clubFaceAssign(tid){ try{ if(typeof face6Idx!=='function'||G.f6off)return; for(const p of playersOf(tid))if(!p.img)avImg(p); }catch(e){} }
function clubProfileRoster(tid,mode){ return pwKeep(()=>publicDomesticRoster(tid,mode)); }
/* staff photos: assigned when the staff tab is opened (an action, like clubFaceAssign); the render only reads assigned photos */
function clubStaffPeople(tid){ const t=team(tid), B=G.boss?.[tid], mine=tid===G.user&&!G.unemp, gm=mine?G.gmP:t&&t.gm, mgr=G.mgr?.[tid], C=coachesOf(tid), other=G.orgT?.[tid]||{}, staff=G.lgStaff?.[tid], L=[];
  const add=(persona,s,role)=>{ if(s&&s.id!=null)L.push({persona,pid:s.id,team:tid,age:s.age,name:s.name,...(s.f||s.female?{female:true}:{}),...(role?{role}:{})}); };
  const ow=typeof ownershipView==='function'?ownershipView(tid):null, owner=ow?.owner?(B?.own?.id===ow.ownerId?B.own:{id:ow.ownerId,name:ow.owner,age:B?.own?.age}):B?.own; /* the same owner the staff list shows */
  add('own',owner); if(B&&!B.ceo?.self)add('staff',B.ceo); /* 단장 겸 사장은 단장 사진(meAv)이라 직원 사진을 배정하지 않는다 */ if(gm&&!mine)add('gm',gm); add('mgr',mgr); for(const k of CKEYS)add('coach',C[k]); for(const c of (mine?(G.coachX||[]):other.coachX||[]))add('coach',c);
  for(const s of (mine?G.scouts:staff?.sc)||[])add('staff',s,'scout'); for(const s of (mine?G.analysts:staff?.an)||[])add('staff',s,'ana'); return L; }
function clubStaffFaceAssign(tid){ try{ if(G.f6off)return; for(const o of clubStaffPeople(tid))avImg(o,true); }catch(e){} }
function clubStaffAv(o,big=true){
  if(o.persona==='mgr'||o.persona==='coach'||G.f6off||G.obFace?.[o.pid]!=null||
    G.patchEdits?.staff?.[o.pid]?.values?.face!=null||portraitUploaded(o))return avImg({...o,portraitReadOnly:true},big);
  return G.f7&&G.f7[o.persona+':'+o.pid]!=null?avImg(o,big):`<span class="av ini big" aria-hidden="true">${esc((o.name||'?').slice(0,1))}</span>`; }
/* 영입·이적 (owner 12-03 FM 이적 tab): only what the game already shows in public: the club's trade-block listings (trade screen 매물 tags),
   the positions it wants (trade partner cards), FA players it is bidding on (FA screen 영입 경쟁 badges, no terms) and its public moves */
function clubTransferView(tid){ const P=Object.values(G.players).filter(p=>p.team===tid&&p.aiListed&&!p.retired).sort((a,b)=>(b.aiUrg?1:0)-(a.aiUrg?1:0)||(b.sal||0)-(a.sal||0)||a.id-b.id);
  let need=''; try{ need=needText(tid); }catch(e){}
  const open=!!(G.fa&&G.fa.open&&!G.fa.closed&&G.fa.ai), F=open?Object.keys(G.fa.ai).filter(id=>G.fa.ai[id]&&G.fa.ai[id][tid]!=null&&G.players[id]).map(id=>G.players[id]):[];
  const row=(p,tag)=>`<button type="button" class="gl-r" data-a="player" data-v="${p.id}"><span class="gl-l">${tag}</span><span class="gl-a"></span>${clubProfileAvatar(p)}<span class="gl-m"><b>${esc(p.name)}</b><i>${esc(posLabel(p))} · ${p.age}세 · ${money(p.sal)}${p.faFrom!=null&&p.team==null?' · 전 소속 '+esc(tshort(p.faFrom)):''}</i></span><span class="gl-o">${rchipRep(scoutReport(p))}</span></button>`;
  const block=csec(`트레이드 매물 <span class="small muted">${P.length}명</span>`,`${need?`<p class="small"><b>구단 방향</b> · ${esc(need)}</p>`:''}<div class="gl1">${P.map(p=>row(p,p.aiUrg?'급매':'매물')).join('')||chNone('지금 매물로 올린 선수가 없습니다.')}</div><p class="small muted">트레이드 화면에 공개된 매물과 보강 희망 자리입니다.</p>`);
  const fa=csec(`FA 영입 경쟁 <span class="small muted">${F.length}명</span>`,open?`<div class="gl1">${F.map(p=>row(p,p.faGrade?p.faGrade+'등급':'FA')).join('')||chNone('이번 FA 시장에서 이 구단이 제안한 선수가 없습니다.')}</div><p class="small muted">FA 시장에 공개된 영입 경쟁만 보입니다. 제시 조건은 공개되지 않습니다.</p>`:chNone('FA 시장이 열려 있을 때 이 구단이 영입 경쟁 중인 선수가 보입니다.'));
  return `<div class="club-transfer"><div class="club-profile-grid panel-flow">${block}${fa}</div>${clubMovesView(tid)}</div>`; }
function clubStaffRow(label,s,kind,AV,pay){const F=clubProfileFact;if(!s)return `<div class="club-profile-vacancy"><b>${esc(label)}</b> · 공석</div>`;const P=kind&&typeof staffProfile==='function'?staffProfile(s,kind):null, history=s.hist||s.history||[], o=(AV||[]).find(x=>x.pid===s.id&&x.name===s.name);
    return `<details class="club-profile-person"><summary>${clubStaffAv(o||{persona:'-',pid:'-',name:s.name})}<span><b>${esc(label)} · ${esc(s.name)}</b><small>${s.age!=null?s.age+'세 · ':''}${s.sal!=null?'연 '+(pay||money)(s.sal):''}${s.yrs!=null?' · 계약 잔여 '+Math.max(0,s.yrs)+'년':''}</small></span><i>상세</i></summary><dl class="club-profile-facts">${F('부임',s.since!=null&&s.since>=0?(s.since>10000?`${dobj(s.since).y}년 ${dmd(s.since)}`:s.since+'년'):s.cs!=null?s.cs+'년':null)}${F('경력',s.career||s.car?esc(s.career||s.car):null)}${s.skill!=null?F('능력',s.skill+' / 5'):''}${s.sk!=null?F('기본 지도',String(dv(s.sk))):''}${s.dv!=null?F('기본 육성',String(dv(s.dv))):''}${s.region?F('담당 지역',esc(IREG[s.region]?.l||s.region)):''}${P?Object.entries(STAFF_MENTAL).map(([k,l])=>F(l,staffTraitWord(P.mental[k]))).join('')+F('희망 보직',esc(staffRoleLabel(kind,P.pref))):''}</dl>${history.length?`<details><summary>보관된 경력 ${history.length}건</summary>${history.map(h=>`<p class="small">${esc(typeof h==='string'?h:[h.y,h.t||h.note||h.role||''].filter(x=>x!=null).join(' · '))}</p>`).join('')}</details>`:''}</details>`; };
/* 12-18 league parity: the staff row of the club page is shared, so the same component draws any club from clubDepts (96_club_common).
   clubDeptView(d) renders the departments of a domestic, overseas or school club; not linked from a menu yet (stage 1). */
function clubDeptView(d,opt){
  if(!d)return ''; const skip=new Set(opt?.skip||[]);
  const pay=d.unit==='usd10k'?ovgmDollars:money, row=(l,s,k)=>clubStaffRow(l,s,k,[],pay), none=t=>'<p class="small muted">'+esc(t)+'</p>';
  const coaches=csec('감독·코치진',row(d.mgr?.interim?'감독대행':'감독',d.mgr)+Object.keys(d.coach).map(k=>row(CROLE[k]?.l||k,d.coach[k],'coach')).join('')+(d.coachX||[]).map(c=>row('보조 코치',c,'coach')).join(''));
  const med=Object.keys(d.med).length?csec('의무·트레이닝',Object.keys(d.med).map(k=>row(MEDROLE[k]?.l||k,d.med[k])).join('')):'';
  const front=Object.keys(d.front).length?csec('프런트',Object.keys(d.front).map(k=>row(FRT_D[k]?.h||k,d.front[k]?.h)).join('')):'';
  const scouts=d.lg==='hs'?'':csec('스카우트팀',d.scouts.map(s=>row(SROLE[s.role||'am']||'스카우트',s,'scout')).join('')||none('현재 스카우트가 없습니다.'));
  const ana=d.lg==='hs'?'':csec('전력분석팀',d.analysts.map(s=>row(AROLE[s.role]?.l||'분석원',s,'analyst')).join('')||none('현재 분석원이 없습니다.'));
  return `<div class="club-profile-grid panel-flow" data-club-lg="${esc(d.lg)}">${skip.has('coach')?'':coaches}${skip.has('med')?'':med}${skip.has('front')?'':front}${skip.has('scouts')?'':scouts}${skip.has('analysts')?'':ana}</div>`; }
function clubProfileStaff(tid){ const t=team(tid), B=G.boss?.[tid], ownership=typeof ownershipView==='function'?ownershipView(tid):null, ownerPerson=ownership?.owner?(B?.own?.id===ownership.ownerId?B.own:{id:ownership.ownerId,name:ownership.owner}):B?.own, mine=tid===G.user&&!G.unemp, gm=mine?G.gmP:t.gm, mgr=G.mgr?.[tid], C=coachesOf(tid), other=G.orgT?.[tid]||{}, staff=G.lgStaff?.[tid], F=clubProfileFact;
  const AV=clubStaffPeople(tid);
  const role=(label,s,kind)=>clubStaffRow(label,s,kind,AV);
  const management=csec('구단주·사장·단장',role('구단주',ownerPerson)+role(B?.ceo?.self?'사장(단장 겸임)':'사장',B?.ceo)+role(gm?.interim||!mine&&t.gmVac?'단장대행':'단장',gm));
  const coaches=csec('감독·코치진',role(mgr?.interim?'감독대행':'감독',mgr)+CKEYS.map(k=>role(CROLE[k].l,C[k],'coach')).join('')+(mine?(G.coachX||[]):other.coachX||[]).map(c=>role('보조 코치',c,'coach')).join(''));
  const scouts=mine?G.scouts||[]:staff?.sc, analysts=mine?G.analysts||[]:staff?.an;
  return `<div class="club-profile-grid panel-flow">${management}${coaches}${csec('스카우트팀',scouts?scouts.map(s=>role(SROLE[s.role||'am']||'스카우트',s,'scout')).join('')||'<p class="small muted">현재 스카우트가 없습니다.</p>':'<p class="small muted">보관된 스카우트팀 기록이 없습니다.</p>')}${csec('전력분석팀',analysts?analysts.map(s=>role(AROLE[s.role]?.l||AROLE[s.role]||'분석원',s,'analyst')).join('')||'<p class="small muted">현재 분석원이 없습니다.</p>':'<p class="small muted">보관된 전력분석팀 기록이 없습니다.</p>')}</div>`; }
/* 이적 전후 구간·현역/은퇴를 같은 구단 기준으로 합친다. 타팀에서 낸 기록과 y2 합계 줄은 포함하지 않는다. */
function clubProfileLeaders(tid){ const seen=new Set(), list=[];
  const add=p=>{if(!p||seen.has(String(p.id)))return;seen.add(String(p.id));const hs=(p.hist||[]).filter(h=>h.src!=='import'&&h.t===tid&&h.lvl==='1군'&&!h.y2), wp=Object.assign({},p,{pw:Object.assign({},p.pw)});if(!hs.length)return;const q={id:p.id,name:p.name,isP:!!p.isP,n:new Set(hs.map(h=>h.y)).size,from:Math.min(...hs.map(h=>h.y)),to:Math.max(...hs.map(h=>h.y)),s:{},war:0};for(const h of hs){for(const k of ['ab','h','hr','rbi','sb','outs','w','l','sv','hld','so','er','bb','pa'])q.s[k]=(q.s[k]||0)+(h[k]||0);q.war+=warOf(h,wp);}list.push(q);};
  for(const p of Object.values(G.players))add(p);for(const a of Object.values(G.arch||{}))if(a?.rows&&!seen.has(String(a.id)))add(archP(a));return list; }
function clubProfileRecordTable(tid){ const L=clubProfileLeaders(tid), labels={war:'WAR',h:'안타',hr:'홈런',rbi:'타점',sb:'도루',w:'승리',sv:'세이브',so:'탈삼진',outs:'이닝'};
  const table=isP=>{const kind=isP?'pit':'bat', fields=isP?['war','w','sv','so','outs']:['war','h','hr','rbi','sb'], state=UI.clubRecordViews?.[tid]?.[kind]||{sort:'war',page:0}, sort=fields.includes(state.sort)?state.sort:'war', value=x=>sort==='war'?x.war:x.s[sort]||0, rows=L.filter(x=>x.isP===isP).sort((a,b)=>value(b)-value(a)||b.war-a.war||String(a.id).localeCompare(String(b.id))), pages=Math.max(1,Math.ceil(rows.length/20)), page=clamp(+state.page||0,0,pages-1);
    const body=rows.slice(page*20,(page+1)*20).map((x,i)=>`<tr><td>${page*20+i+1}</td><td><button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button><small>${x.from}~${x.to} · ${x.n}시즌</small></td>${isP?`<td>${ipStr(x.s.outs)}</td><td>${x.s.w}</td><td>${x.s.sv}</td><td>${x.s.so}</td><td>${x.s.outs?((x.s.er||0)*27/x.s.outs).toFixed(2):'—'}</td>`:`<td>${x.s.h}</td><td>${x.s.hr}</td><td>${x.s.rbi}</td><td>${x.s.sb}</td><td>${x.s.ab?fmt3(x.s.h/x.s.ab):'—'}</td>`}<td>${x.war.toFixed(1)}</td></tr>`).join('');
    return `<section class="club-profile-records" aria-label="${isP?'투수':'타자'} 구단 통산 기록"><h3>${isP?'투수':'타자'} 통산 · ${rows.length}명</h3><div class="club-profile-chips" aria-label="${isP?'투수':'타자'} 기록 정렬">${fields.map(k=>`<button class="btn small ${sort===k?'primary':''}" data-a="clubRecordSort" data-v="${tid}:${kind}:${k}" aria-pressed="${sort===k}">${labels[k]}순</button>`).join('')}</div><div class="club-profile-table"><table class="tbl"><caption>${labels[sort]} 내림차순 · ${page+1}/${pages}쪽</caption><thead><tr><th>#</th><th>선수·재임</th>${(isP?['이닝','승','세이브','탈삼진','ERA']:['안타','홈런','타점','도루','타율']).map(l=>'<th>'+l+'</th>').join('')}<th>WAR</th></tr></thead><tbody>${body||'<tr><td colspan="8">보관된 1군 기록이 없습니다.</td></tr>'}</tbody></table></div><div class="club-archive-pager"><button class="btn small" data-a="clubRecordPage" data-v="${tid}:${kind}:${page-1}" ${page?'':'disabled'}>이전 선수</button><span class="small">${page+1} / ${pages}</span><button class="btn small" data-a="clubRecordPage" data-v="${tid}:${kind}:${page+1}" ${page+1<pages?'':'disabled'}>다음 선수</button></div></section>`;};
  return csec(finClubEra(tid)?'전신 구단 포함 통산 기록':'이 구단에서 쌓은 통산 기록',`<p class="small muted">현역과 은퇴 선수의 1군 기록을 합쳤습니다. 같은 해 이적한 선수는 이 구단에서 뛴 기록만 셉니다. 남아 있지 않은 옛 기록은 추정해 채우지 않습니다.</p>${table(false)}${table(true)}`); }
function clubProfileHonors(tid){ const H=histList().filter(h=>h.order?.some(o=>o.tid===tid)).slice().reverse(), gm=(typeof legRec==='function'?legRec().L:[]).filter(x=>x.t===tid).slice().sort((a,b)=>b.y0-a.y0), events=clubRecords(tid).filter(x=>['award','retNo','star','legend','gm','fired','join','mgr','staff'].includes(x.k)).slice().reverse();
  const seasons=`<div class="club-profile-table"><table class="tbl"><thead><tr><th>시즌</th><th>최종</th><th>정규</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>최종 결과</th></tr></thead><tbody>${H.map(h=>{const rank=h.order.findIndex(o=>o.tid===tid)+1,o=h.order[rank-1];return `<tr><td>${h.y}${finCurrentSeason(tid,h.y)?'':` <small>${esc(tshort(tid,h.y))}</small>`}</td><td>${kboFinalRank(h,tid)||rank}</td><td>${rank}</td><td>${o.w??'—'}</td><td>${o.l??'—'}</td><td>${o.t??0}</td><td>${o.w+o.l?fmt3(o.w/(o.w+o.l)):'—'}</td><td>${typeof clubSeasonResult==='function'?esc(clubSeasonResult(h,tid)):h.champ===tid?'한국시리즈 우승':h.runner===tid?'한국시리즈 준우승':Object.values(h.ps||{}).some(r=>Array.isArray(r)&&r.slice(0,2).includes(tid))?'포스트시즌 진출':'PS 기록 없음'}</td></tr>`;}).join('')||'<tr><td colspan="8">끝난 시즌 기록이 없습니다.</td></tr>'}</tbody></table></div>`;
  return csec('우승 트로피·영구결번',trophyCase(tid,true))+csec('역대 시즌 성적',seasons)+clubProfileRecordTable(tid)+csec('역대 단장',gm.length?`<div class="club-profile-table"><table class="tbl"><thead><tr><th>단장</th><th>기록 기간</th><th>시즌</th><th>승</th><th>패</th><th>우승</th></tr></thead><tbody>${gm.map(g=>`<tr><td>${esc(g.n)}</td><td>${g.y0}~${g.y1}</td><td>${g.s}</td><td>${g.w}</td><td>${g.l}</td><td>${g.c}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">시즌 결산에 기록된 역대 단장이 아직 없습니다. 임명·퇴임 내역은 연대기에서 확인할 수 있습니다.</p>')+csec('수상·주요 인사 기록',events.length?events.slice(0,40).map(clubRecordRow).join('')+`<button class="btn small" data-a="teamInspectTab" data-v="chron">연대기 전체 ${clubRecords(tid).length}건 보기</button>`:'<p class="small muted">수상·인사 기록이 없습니다.</p>'); }
function teamProfile(tid){ const t=team(tid);if(!t)return '<p>구단을 찾을 수 없습니다.</p>';const tab=UI.clubInspectTab||'overview'; /* owner 12-03: full club page (shell header + one top tab bar), no tabs inside the page */
  if(tab==='overview')return clubPageHeadH()+clubFm(tid,false);
  if(tab==='dc')return clubPageHeadH()+pwKeep(()=>dcView(tid,'',{noPick:1,cls:'club-dc'})); /* owner 12-19: 뎁스 차트 right after 선수단 (76b_depth_chart, read-only for other clubs) */
  const body=tab==='roster'?clubProfileRoster(tid,'list'):tab==='lineup'?clubProfileRoster(tid,'depth'):tab==='staff'?clubProfileStaff(tid):tab==='honors'?clubProfileHonors(tid):tab==='chron'?chronView(tid,true):tab==='sched'?clubSchedView(tid):tab==='stats'?pwKeep(()=>clubChartsView(tid)):tab==='moves'?pwKeep(()=>clubTransferView(tid)):tab==='fin'?clubProfileOverview(tid,false):'';
  return `${clubPageHeadH()}<section class="club-profile ws-own" data-club-id="${tid}" aria-label="${esc(tname(tid))} 공개 구단 정보"><div class="club-profile-body${tab==='stats'?' cch-body0':tab==='chron'?' archive-body':tab==='roster'||tab==='lineup'?' roster-body':''}" tabindex="0" role="region" aria-label="${esc(CLUB_PROFILE_TABS.find(x=>x[0]===tab)?.[1]||'구단 정보')}">${body}</div></section>`; }
function clubView(){ return subTabs('club')+clubBody(curSub('club')); }
/* PC(FM '구단 정보' 배치): 구단 기본 정보·시설·재정·선발 명단·구장·주요 인물·인물·명예의 전당·유니폼·경기 일정. 모두 지금 게임 데이터(없는 값은 지어내지 않음) */
/* Team ability polygon (owner 12-06): six league-relative axes (teamRadar, 03_depth) on the player radar (radarSVG). vs: compare club id; else the league average is the dashed polygon */
function teamRadarH(tid,vs){ let R=null; try{ R=teamRadar(); }catch(e){} const v=R&&R.by[tid], w=R&&(vs!=null?R.by[vs]:R.lg); if(!v||!w)return '<p class="fx-none">정보 없음</p>';
  const ax=R.ax.map((l,i)=>[l,v[i],w[i],String(v[i])]);
  return `<div class="dradar trad">${radarSVG(ax,true,false,null,true)}<div class="trad-k"><span class="lg" style="background:var(--acc)"></span>${esc(tnick(tid))}<span class="lg" style="background:var(--chart-cmp)"></span>${vs!=null?esc(tnick(vs)):'리그 평균'}(점선)<i>50 = 리그 평균</i></div></div>`; }
function clubFm(tid0,noOwn){ const tid=tid0??G.user; if(tid===G.user&&!G.unemp)return clubFm0(tid); /* other clubs: reading keeps every lazy WAR memo (p.pw) untouched, like the public profile reads */
  return pwKeep(()=>clubFm0(tid,noOwn)); }
/* Reading another club must not write the lazy per-season WAR memo (p.pw, warPub): run fn and put every player's memo back */
function pwKeep(fn){ const P=Object.values(G.players).filter(Boolean), S=P.map(p=>p.pw===undefined?undefined:JSON.stringify(p.pw)); try{ return fn(); } finally{ P.forEach((p,n)=>{ if(S[n]===undefined){ if(p.pw!==undefined)delete p.pw; } else if(JSON.stringify(p.pw)!==S[n])p.pw=JSON.parse(S[n]); }); } }
function clubFm0(tid0,noOwn){ const tid=tid0??G.user, mine=tid===G.user&&!G.unemp, t=team(tid), F=fxFact, H=G.history||[], ob=fxBtn; /* owner 11-27: other clubs (KBO) render this same page read-only: public values only, navigation buttons only */
  const fb=(a,v,l)=>mine?ob(a,v,l):''; const avP=(o,big)=>mine?avImg(o,big):o.persona==='mgr'?clubStaffAv(o,big):clubProfileAvatar(o); /* reading another club never assigns photos (pure render); photos are assigned when the club is opened (chFaces) */ const pubFan=mine?Math.round(G.pr.fan):(G.clubT?.[tid]?.pr?.fan!=null?Math.round(G.clubT[tid].pr.fan):'-');
  const A=(G.sea.att&&G.sea.att[tid])||{n:0,sum:0,so:0}, pv=clubPrestige(tid), prk=G.teams.filter(x=>clubPrestige(x.id)>pv).length+1, mrk=G.teams.filter(x=>x.market>t.market).length+1, rk=ibdRank(tid);
  const info=fxBox('fxc-info',fxHead(esc(tname(tid)),`구단 명성 ${pv}점 · 리그 ${prk}위 · 글로벌 ${clubWorldFame('KBO',pv)}점`),
    `<div class="fx-id">${F('연고지',esc(t.patchIdentity?.displayCity||t.city)+(()=>{ const x=popClubTxt(tid,true); return t.region||x?`<small>${[t.region?esc(t.region):'',x].filter(Boolean).join(' · ')}</small>`:''; })())}${badge(tid,104)}${F('리그 순위',rk?`${ibdRankT(tid)}<small>${ibdRec(tid)}</small>`:'-')}</div><div class="fx-facts">${F('구단 명성',`<em class="stars-t">${starTxt(prestigeStars(pv))}</em>`)}${F('구단주 성향',OWNER[t.owner]?OWNER[t.owner].label:'-')}${F('운영 방침',modeLabel(t))}${F('홈 평균 관중',A.n?Math.round(A.sum/A.n).toLocaleString('ko-KR')+'명':'-')}</div>
    
    <div class="fx-facts">${F('홈구장',esc(stadName(tid)))}${typeof rivFactH==='function'?rivFactH(tid):''}${F('구단주 신뢰',t.trust??'-')}${F('팬 여론',pubFan)}${F('연고 시장 규모',`리그 ${mrk}위`)}</div>${noOwn?'':ownershipCard(tid,true)}${clubLoreView(tid,true)}`);
  const stars=lv=>`<em class="stars-t" title="${lv}/${FAC_MAX}단계">${starTxt(clamp(Math.round(lv/FAC_MAX*5),0,5))}</em>`;
  const fac=fxBox('fxc-fac',fxHead('훈련 시설',FAC[facLv(tid)]?FAC[facLv(tid)].l:''),FACK.map(k=>`<div class="fx-fac"><span>${FACI[k].l}</span>${stars(facLvK(tid,k))}<i>${esc(FACI[k].lv[facLvK(tid,k)]||'')}</i></div>`).join('')+`<div class="fx-fac"><span>구단 버스</span><em></em><i>${BUS[busLv(tid)]?BUS[busLv(tid)].l:'-'}</i></div>`,fb('go','club:inv','시설 투자'));
  const ci=capInfo(tid), mo=v=>`<span class="${v<0?'neg':''}">${v<0?'-'+money(-v):money(v)}</span>`;
  const fin=mine?(b=>fxBox('fxc-fin',fxHead('재정',`${sponSeason()}년 예상`),F('보유 현금',mo(t.cash))+F('예상 수입',mo(b.I))+F('예상 지출',mo(b.E))+F('모기업 지원',mo(b.support))+F('연말 예상 현금',mo(b.endCash))+F('예산 여유',mo(b.roomGoal))+F('연봉(샐러리캡 기준)',`${money(ci.pay)} / ${money(ci.cap)}`),fb('go','club:fin','재정')))(budget()):(()=>{ const L=clubProfileFinances(tid), f=L[0]&&L[0].fin, tot=a=>sum((a||[]).map(x=>x[1])); return fxBox('fxc-fin',fxHead('재정',f?`${L[0].y}년 결산 공개분`:'공개 자료'),F('공개 연봉 총액',`${money(ci.pay)} / ${money(ci.cap)}`)+F('홈 평균 관중',A.n?Math.round(A.sum/A.n).toLocaleString('ko-KR')+'명':'-')+F('훈련 시설 등급',FAC[facLv(tid)]?FAC[facLv(tid)].l:'-')+(f?F('결산 수입',mo(tot(f.inc)))+F('결산 지출',mo(tot(f.exp)))+(Number.isFinite(f.net)?F('결산 손익',mo(f.net)):''):'')+'<p class="fx-none">예상 수입·지출·예산은 구단 내부 자료라 보이지 않습니다.</p>'); })();
  const ft=inTabs('clubform',[['form','선발 명단'],['radar','전력 다각형']],'form'), form=fxBox('fxc-form',ft.bar,ft.cur==='radar'?teamRadarH(tid):ibdForm(tid,''),mine?fb('go','roster:depth','전력 구성'):ob('chTab','depth','전력 구성'));
  const S=stadOf(tid), cap=stadCap(tid), D=stadDim(tid);
  const stad=fxBox('fxc-stad',fxHead(esc(stadName(tid)),`${stadBuilt(tid)}년 개장 · ${Math.max(0,G.year-stadBuilt(tid))}년째`),`<div class="fx-pic">${stadIsoPic(tid)}</div>${mine?'':`<div class="fx-facts">${F('수용 인원',cap.toLocaleString('ko-KR')+'석')}${F('좌석 점유율',A.n?Math.round(A.sum/A.n/cap*100)+'%':'-')}${F('매진',`${A.so||0}회`)}${F('담장(좌·중·우)',`${D.lf}·${D.cf}·${D.rf}m`)}${F('티켓 가격',PRICE[S.price].l)}${F('올해 홈경기',`${A.n||0}경기`)}</div>`}`,fb('go','club:stad','구장'));
  /* 주요 인물: 감독·주장·핵심 선수(우리 선수 중 종합 최고)·유망주(23세 이하 잠재력 최고) */
  const m=G.mgr[tid], c=captainOf(tid), own=playersOf(tid).filter(p=>!hideOvr(p)&&(mine||!scoutReport(p).unseen||publicP(p))), ovK=p=>mine?ovr(p):(scoutReport(p).cur??0), key=[...own].sort((a,b)=>ovK(b)-ovK(a)||a.id-b.id).find(p=>p!==c); /* other clubs: our scouts' estimate */
  const yp=own.filter(p=>p.age<=23&&p!==c&&p!==key).map(p=>({p,rp:scoutReport(p)})).sort((a,b)=>(b.rp.ofp??0)-(a.rp.ofp??0))[0];
  const who=(role,p,extra)=>p?`<button class="fx-who" data-a="player" data-v="${p.id}">${avP(p,true)}<div><i>${role}</i><b>${esc(p.name)}</b><span>${posLabel(p)} · ${p.age}세 · ${money(p.sal)}</span><span>${mine?'종합':'종합 추정'} <em style="color:${rcol(ovK(p))}">${dv(ovK(p))}</em>${extra?' · '+extra:''}</span></div></button>`:`<div class="fx-who"><div><i>${role}</i><b class="muted">없음</b></div></div>`;
  const ppl=fxBox('fxc-ppl',fxHead('주요 인물'),(m?`<button class="fx-who" data-a="${mine?'go':'person'}" data-v="${mine?'staff:mgr':'omgr:'+tid}">${avP({persona:'mgr',pid:m.id,name:m.name,age:m.age,team:tid},true)}<div><i>감독</i><b>${esc(m.name)}</b><span>${m.age}세 · 연봉 ${money(m.sal)}</span><span>${m.interim?'감독대행':`계약 잔여 ${Math.max(0,m.yrs)}년`}</span></div></button>`:`<div class="fx-who"><div><i>감독</i><b class="muted">공석</b></div></div>`)
    +who('주장',c)+who('핵심 선수',key)+who('유망주',yp&&yp.p,yp&&yp.rp.ofp!=null?'잠재 '+potTierP(yp.rp,yp.p).s:''));
  /* 인물·여론 탭 */
  const pt=inTabs('clubppl',[['ppl','인물'],['fig','구단 인물'],['leg','레전드'],['pr','팬·여론']],'ppl'); /* fig: FM club profile three tiers (owner 12-03) */
  const col=(h,L,none)=>`<div class="fx-col"><h4>${h}</h4>${L.length?L.join(''):`<p class="fx-none">${none}</p>`}</div>`;
  const pers=fxBox('fxc-pers',pt.bar,pt.cur==='fig'?figColsBlock(tid):pt.cur==='leg'?legendsBlock(tid,mine):pt.cur==='pr'&&!mine?`<div class="fx-cols"><div class="fx-prs"><div class="fx-facts">${F('팬 여론',pubFan)}${F('구단주 신뢰',t.trust??'-')}${F('구단주 성향',OWNER[t.owner]?OWNER[t.owner].label:'-')}${F('운영 방침',modeLabel(t))}</div></div><div class="fx-col fx-col2"><h4>구단주 평가 기록</h4><p class="fx-none">구단 내부 자료라 보이지 않습니다.</p></div></div>`:pt.cur==='pr'?(()=>{ const g=G.goals||{}, h=(G.pr.hist||[]).slice(-12), lg=(G.ownerLog||[]).slice(0,6);
    return `<div class="fx-prs"><div class="fx-facts">${F('팬 여론',Math.round(G.pr.fan)+(g.fan!=null?`<small>구단주 목표 ${g.fan}</small>`:''))}${F('언론 논조',Math.round(G.pr.press))}${F('구단주 신뢰',t.trust??'-')}${F('목표 순위',g.rank?(GC=>`${GC.goal}<small>${GC.detail}</small>`)(goalRankCell(g)):'-')}</div>${h.length?`<h4>월별 팬 여론</h4>${fmArea(h.map(x=>({v:x.fan,l:x.m.split('.')[1]+'월'})),'var(--team-hi)',v=>Math.round(v))}`:''}</div><div class="fx-col fx-col2"><h4>구단주 평가 기록</h4>${lg.map(x=>`<div class="fx-li"><span>${x.m}월</span><b>${esc(x.mood)} · 신뢰 ${ownerTrustText(x.trust)} (${x.delta>=0?'+':''}${x.delta})</b></div>`).join('')||'<p class="fx-none">아직 없음</p>'}</div>`; })().replace(/^/,'<div class="fx-cols">')+'</div>':`<div class="fx-cols">${col('구단 전설',(G.ob||[]).filter(o=>o.tys?!!(o.tys[tid]&&o.tys[tid].ys):o.team===tid).sort((a,b)=>((b.tys?.[tid]?.war)??(b.team===tid?b.mineWar||0:0))-((a.tys?.[tid]?.war)??(a.team===tid?a.mineWar||0:0))).slice(0,12).map(o=>`<div class="fx-li"><b>${esc(o.name)}</b><span>${esc(o.pos)}${o.retNo?' · 영구결번':''}</span></div>`),'아직 없음')}
    ${col('프랜차이즈 스타',(mine?domestic(tid).filter(isFranchise):(()=>{ const D=domestic(tid), S=D.map(p=>p.pw===undefined?undefined:JSON.stringify(p.pw)); try{ return D.filter(isFranchise); } finally{ D.forEach((p,n)=>{ if(S[n]===undefined)delete p.pw; else p.pw=JSON.parse(S[n]); }); } })()).map(p=>`<button class="fx-li" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b><span>${posLabel(p)}</span></button>`),'아직 없음')}
    ${col('영구결번',retNosOf(tid).map(r=>`<div class="fx-li"><b>${r.no}번 ${esc(r.name)}</b><span>${r.y}년</span></div>`),'아직 없음')}
    ${col('부상 선수',playersOf(tid).filter(p=>p.injOut>0).sort((a,b)=>b.injOut-a.injOut).map(p=>`<button class="fx-li fx-li-v" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b><span class="neg">${esc(injNow(p))} ${p.injOut}일</span></button>`),'없음')}
    <div class="fx-col fx-col2"><h4>최근 구단 기록</h4>${chronCompact(clubRecords(tid).slice(-60)).slice(-12).reverse().map(x=>`<div class="fx-li"><span>${x.y} ${CHK[x.k]||esc(x.k)}</span><b>${esc(x.t)}${x.tip?` ${hiI(x.tip)}`:''}</b></div>`).join('')||'<p class="fx-none">아직 없음</p>'}</div></div>`,
    (mine?fb('go','club:chron','연대기')+fb('go','club:rel','관계도'):ob('chTab','chron','연대기')));
  /* 명예의 전당: 지금까지 쌓인 리그 역사(G.history)와 구단 기록 */
  const yrs=f=>H.filter(f).map(h=>h.y), tro=(ic,ys,l,n)=>`<div class="fx-tro${(n??ys.length)?'':' none'}">${ic}<b>${n??ys.length}</b><span>${l}</span><i>${ys.slice(-3).join(', ')}</i></div>`;
  const hof=fxBox('fxc-hof',fxHead('명예의 전당'),`<div class="fx-tros">${tro(trophyImg(44),yrs(h=>h.champ===tid),'한국시리즈 우승')}${tro(cupImg('r',44),yrs(h=>h.runner===tid),'한국시리즈 준우승')}${tro(cupImg('f',44),yrs(h=>h.order&&seasonFirst(h,tid)),'정규시즌 1위')}${tro(compMark('ps',40)||ART.trophy(36),yrs(h=>h.order&&psQualified(h,tid)),'가을야구 진출')}${tro(`<span class="fx-no">${retNosOf(tid).length}</span>`,[],'영구결번',retNosOf(tid).length)}</div>`,fb('trophyGo','','트로피 진열장'));
  const uni=fxBox('fxc-uni',fxHead('유니폼'),uniRow(tid,{sz:120})||'<p class="fx-none">유니폼 그림이 없습니다.</p>');
  /* 경기 일정 및 결과: 다음 5경기·최근 5경기 */
  const gt=(op,a,bt,cls,act)=>`<${act?'button':'div'} class="fx-g ${cls||''}"${act||''}>${badge(op,22)}<b>${esc(tnick(op))}</b><span>${a}</span><em>${bt}</em></${act?'button':'div'}>`;
  const sch=fxBox('fxc-sch',fxHead('경기 일정 및 결과'),`<div class="fx-gs"><h4>다음</h4>${(mine?nextGames(5):teamGames(tid,G.day+1,5)).map(x=>gt(x.op,(x.ps?esc(x.ps):x.home?'홈':'원정')+' '+dsh(x.d),'')).join('')||'<p class="fx-none">남은 경기 없음</p>'}<h4>최근</h4>${mine?G.games.slice(0,5).map((g,i)=>{ const h=g.home===tid, op=h?g.away:g.home; return gt(op,h?'홈':'원정',`${g.res} ${h?g.hs:g.as}-${h?g.as:g.hs}`,g.res==='승'?'w':g.res==='패'?'l':'',` data-a="openGame" data-v="${i}"`); }).join(''):tlOf(tid).slice(-5).reverse().map(x=>gt(x[4],(x[3]===1?'홈':'원정')+' '+dsh(x[5]),`${x[0]>0?'승':x[0]<0?'패':'무'} ${x[1]}-${x[2]}`,x[0]>0?'w':x[0]<0?'l':'')).join('')||'<p class="fx-none">아직 없음</p>'}</div>`);
  /* UI audit 12-10 item 10: our own club page keeps identity only. Facility levels, money and the lineup each have one home
     (시설, 재정, 전력 구성); here they are links. Other clubs keep the public number cards (they have no such pages). */
  if(mine){ const links=fxBox('fxc-go',fxHead('구단 운영'),clubOpsLinks(tid,false));
    return `<div class="fmx fmx-club fmx-club-own nolink ws-own">${info}${links}${stad}${ppl}${pers}${hof}${uni}${sch}</div>`; }
  return `<div class="fmx fmx-club nolink ws-own"${mine?'':` data-club-view="${tid}"`}>${info}${fac}${fin}${form}${stad}${ppl}${pers}${hof}${uni}${sch}</div>`; }
/* UI audit 12-10 item 10: one home per number; the club page links to it (PC card and phone section) */
function clubOpsLinks(tid,stad){ const go=(v,l,s)=>`<button class="fx-go" data-a="go" data-v="${v}"><b>${l}</b><span>${s}</span><i aria-hidden="true">›</i></button>`;
  return go('roster:depth','전력 구성','선발 명단 · 수비 위치 · 전력 다각형')+go('club:inv','시설',`훈련·육성 시설 ${FAC[facLv(tid)]?FAC[facLv(tid)].l:''} · 구장 시설`)+go('club:fin','재정','수입 · 지출 · 올해 예산')+(stad?go('club:stad','구장',`${esc(stadName(tid))} · 관중 · 티켓 가격`):''); }
/* Keep the old grouping available on this device. Only mount the selected
   controls once, so both layouts use the same game state and unsaved edits. */
const CFG_LAYOUT_KEY='fronttime-settings-layout';
function cfgLegacy(){
  if(UI.cfgLayout)return UI.cfgLayout==='legacy';
  try{ return localStorage.getItem(CFG_LAYOUT_KEY)==='legacy'; }catch(e){ return false; }
}
function setCfgLayout(v){
  if(v!=='legacy'&&v!=='tabs')return;
  UI.cfgLayout=v;
  try{ localStorage.setItem(CFG_LAYOUT_KEY,v); }catch(e){}
  render();
}
/* Show the rule or editing consequences next to the action when there is room. */
function cfgNoteClass(){ return fmOn()&&!cfgLegacy()?'small muted keep':'small muted'; }
function gameSettingsView({psc,ivf,dif,ret,scl},col){
  const pc=fmOn(), old=cfgLegacy();
  const icons={
    view:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3M8 20h8"/>',
    run:'<path d="M6 16v-6a6 6 0 0 1 12 0v6l2 1H4zM10 20a3 3 0 0 0 4 0"/>',
    rule:'<path d="M6 3h12a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 19a2 2 0 0 1 2-2h14M9 8h6M9 12h4"/>',
    team:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3 3 0 0 1 0 6M18 14q4 1 4 6"/>'
  };
  const tabs=old?(pc?[]:[['run','진행'],['rule','경기·규칙'],['view','표시']]):
    pc?[['view','화면·표시'],['run','진행·알림'],['rule','경기·규칙'],['team','구단·인물']]:
       [['view','표시'],['menu','메뉴'],['run','진행'],['rule','규칙'],['team','구단']];
  let key=UI.it?.setg;
  if((key==='menu'&&(pc||old))||(key==='team'&&old))key='view';
  if(!tabs.some(([k])=>k===key))key=old&&!pc?'run':'view';
  const bar=tabs.length?`<div class="seg ptabs cfg-tabs" role="group" aria-label="게임 설정 분류">${tabs.map(([k,label])=>
    `<button type="button" data-a="itab" data-v="setg:${k}" class="${k===key?'on':''}" aria-pressed="${k===key}">${pc?SV(icons[k]):''}${label}</button>`).join('')}</div>`:'<b class="cfg-old-title">게임 설정</b>';
  const layout=`<div class="seg ptabs cfg-layout" role="group" aria-label="설정 배치">${[['tabs','탭별'],['legacy','기존']].map(([v,label])=>{
    const on=old===(v==='legacy');
    return `<button type="button" data-a="cfgLayout" data-v="${v}" class="${on?'on':''}" aria-pressed="${on}" aria-label="${label} 보기">${label} 보기</button>`;
  }).join('')}</div>`;
  const pace=()=>typeof expPaceCard==='function'?expPaceCard():'';
  const editor=()=>typeof edrCard==='function'?edrCard():'';
  const secretary=()=>typeof secNameCard==='function'?secNameCard():'';
  const menu=()=>tabStyleCard()+edrEntryCard()+(typeof sideMenuCard==='function'?sideMenuCard():'')+rosterStartCard()+actModeCard();
  let body;
  if(old){
    const legacy={
      run:()=>advSetCard()+stopCard()+castDefCard()+jobOfferCfgCard()+guideCfgCard(),
      rule:()=>psc+ivf+dif+staffOffCard()+pace()+editor()+ret+trHintCfgCard(),
      view:()=>foSkinCard()+fullCard()+moneyViewCard()+menu()+decorPhotosCard()+scl+teamNameCard()+secretary()+cosmCard()+bdayCfgCard()
    };
    body=pc?`<div class="setx setp panel-flow cfg-scroll">${col('진행',legacy.run())+col('경기·규칙',legacy.rule())+col('표시·구단 이름',legacy.view())}</div>`:
      `<div class="setx setp set-tabs cfg-scroll cfg-page-${key}"><div class="setc">${legacy[key]()}</div></div>`;
  }else{
    const groups={
      view:()=>pc?[foSkinPicker()+foRatingCard()+scl+moneyViewCard()+(typeof hcardPrefCard==='function'?hcardPrefCard():''),foBackground.card()+decorPhotosCard(),menu()+fullCard()]:[foSkinCard()],
      menu:()=>[menu()+scl+moneyViewCard()+fullCard()+decorPhotosCard()],
      run:()=>[stopCard()+(pc?'':castDefCard()),advSetCard()+(pc?castDefCard():'')+jobOfferCfgCard()+guideCfgCard()+bdayCfgCard()],
      rule:()=>[psc+ivf+trHintCfgCard(),dif+staffOffCard()+pace()+ret],
      team:()=>[teamNameCard(pc),secretary()+cosmCard()+editor()]
    };
    body=`<div class="cfg-scroll cfg-page-${key}"><div class="cfg-grid cfg-${key}">${groups[key]().map(c=>`<div class="cfg-column">${c}</div>`).join('')}</div></div>`;
  }
  return `<div class="cfg-hub ws-own${old?' cfg-legacy':''}"><div class="cfg-toolbar">${bar}${layout}</div>${body}</div>`;
}
function clubBody(s){
  const H0={auth:authView,rel:relView,ob:obView,owner:()=>fmOn()?ownerDash():fmCols(ownerView()+prestigeCard()+starPanel()+ownerAskView()),media:()=>wsStack(mediaView()),hub:()=>newsHubView(),fans:galleryView,ops:()=>wsStack(fanOpsCard()+promoCard()),crew:()=>G.unemp?'':wsStack(csec('응원단장 · 치어리더 팀장',crewView())+csec('치어리더 단원',cheerView())), /* 팬·언론(UI 3단계 3-9): 팬 게시판과 마케팅을 안쪽 탭 한 줄로 나누고, 휴대폰은 한 탭 안 카드를 세로로 이어 붙여 묶음 버튼 줄을 없앤다 */build:teamBuildView,news:ourNewsView,fin:moneyView,spon:sponView,stad:()=>stadView('now'),inv:invView,chron:chronView,ach:achView,legacy:legacyView,
    result:()=>G.last?csec(`${G.last.y} 시즌 결산`,resultBody()):csec('시즌 결산','<p class="small muted">첫 시즌을 마치면 결산이 올라옵니다.</p>'),
    share:()=>teamShareView(),
    charts:()=>G.unemp?'<p class="small muted">구단에 소속되면 우리 구단 기록·차트를 볼 수 있습니다. 다른 구단은 구단 정보에서 볼 수 있습니다.</p>':clubChartsView(G.user), /* 기록·차트 (owner 12-06, 35d_club_charts) */
    cup:()=>cupView(), /* 유저 대회(src/ui/cup) */
    uld:()=>{ UI.tab='uld'; UI.sub=UI.sub||{}; UI.sub.uld=UI.sub.uld||'lobby'; return ulView(); }, /* 예전 자리: 래더는 주 메뉴로 옮겼다(사용자 11-17) */
    cupadm:()=>cupAdminView(), /* 프런트컵 관리자(키가 맞을 때만, 메뉴에 없음) */
    mkt:()=>csec('마케팅 예산',period()==='pre'?marketingBody():`<p>올 시즌 예산 <b class="num">${money(G.marketing)}</b></p><p class="small muted">개막 전에만 변경 가능</p>`),
    log:()=>csec('구단 일지',`<div class="log club-log">${G.log.filter(l=>!/만료되었습니다|만료됐습니다/.test(l.t)).slice(0,60).map(l=>`<p><span class="ticker">${l.d!=null?`${String(l.y).slice(2)}년 ${dsh(l.d)}`:l.y}</span> ${lk(l.t)}</p>`).join('')||'<p class="small muted">기록이 없습니다.</p>'}</div>`),
    set:g=>{ /* 설정(사용자 11-17 '설정칸 좀 정리해야할듯'): 한 페이지 세 줄이 길어 PC에서 페이지가 내려가고 빈 칸이 컸다. 위 하위 탭을 게임 설정·저장·기기·정보·업무 권한으로 나누고, 탭마다 같은 폭 세 칸·칸 안에서만 스크롤 */
      const fb=`<section class="card set-cafe"><div class="set-cafe-t"><span class="eyebrow">공식 카페</span><h2>프런트야구 네이버 카페</h2><p>육성 공략·운영 노하우, 내 구단 자랑, 건의와 버그 제보까지 카페에서 함께 나눕니다. 버그는 '제보용 정보 복사' 내용을 붙여 넣어 주세요.</p></div><div class="set-cafe-b"><a class="btn text" href="${FEEDBACK_URL}" target="_blank" rel="noopener">카페 가기 ›</a><button class="btn small" data-a="fbInfo">제보용 정보 복사</button>${UI.fbOk?`<span class="set-cafe-ok" role="status">게임 정보를 복사했습니다.</span>${cafeLink('카페에 붙여 넣기 ›')}`:''}</div><div class="set-ver"><span>버전 ${GAME_VER} · 진행은 자동 저장</span><button class="btn small" data-a="toTitle">처음 화면으로</button></div></section>`;
      const dif=`<section class="card"><h2 class="sec">난이도</h2><p class="small keep">${HARD()?'<b>어려움</b> '+hiI('트레이드 요구 많음, FA 선호 낮음, 스폰서·광고 수입 줄어듦, 흑자 조정 커짐, 구단주 신뢰 하락 빠름, 지원 승인 어려움'):SOFT()?'<b>쉬움</b> '+hiI('트레이드 요구 적음, FA 선호 조금 높음, 스폰서·광고 수입 조금 늘어남, 흑자 조정 작아짐, 구단주 신뢰 하락 느림, 지원 승인 조금 쉬움'):G.cfg&&G.cfg.hardOffY?`보통 (${G.cfg.hardOffY}년 어려움에서 낮춤)`:G.cfg&&G.cfg.softOffY?`보통 (${G.cfg.softOffY}년 쉬움에서 올림)`:'보통'}</p>${G.weakS&&G.weakS.tid===G.user?`<p class="small keep"><b>꼴찌팀으로 시작</b> · ${G.weakS.y}년 예상 ${G.weakS.rank}위 ${hiI(`${G.weakS.y}년 리그 최약체 전력에서 출발. 주축 ${G.weakS.swaps.length}명을 내주고 약한 선수를 받았고, 구단 인기·팬 여론·시작 자금이 낮습니다.`)}</p>`:''}${HARD()?(G.cfg.hardOnY?`<span class="small muted">${G.cfg.hardOnY}년 어려움으로 올림(고정)</span>`:''):`<button class="btn small" data-a="hardOn">${UI.hardArm?'한 번 더 누르면 어려움으로 · 되돌릴 수 없음':'어려움으로 올리기 · 되돌릴 수 없음'}</button>`}${SOFT()?'<button class="btn small" data-a="softOff">보통으로 올리기 · 되돌릴 수 없음</button>':''}</section>`;
      const ivf=`<section class="card"><h2 class="sec">인터뷰 후속 질문</h2><p class="sc-net-state tipme">홍보팀은 후속 질문의 답변 중 팬 여론·언론 논조와 선수단 반응을 합산한 점수가 높은 답을 고릅니다. 별도 홈 승률 보정은 0%p이며 후속 질문에 답할 수 있는 기간은 ${IV_FOLLOW_DAYS}일입니다.</p><div class="chips">${[['0','직접 답하기'],['1','홍보팀에 맡기기']].map(([v,l])=>`<button data-a="ivFolDel" data-v="${v}" class="${(G.cfg&&G.cfg.ivFolDel?'1':'0')===v?'on':''}">${l}</button>`).join('')}</div><p class="${cfgNoteClass()}">인터뷰 발언이 화제가 되면 다른 매체가 후속 질문을 합니다. 홍보팀에 맡기면 팬·언론 손해가 가장 적은 답을 고르고 결과만 알려 줍니다.</p></section>`;
      const psc=`<section class="card"><h2 class="sec">가을야구 중계</h2><div class="chips">${[['0','우리 경기는 중계로 열기'],['1','결과만 보기']].map(([v,l])=>`<button data-a="psNoCast" data-v="${v}" class="${(G.cfg&&G.cfg.psNoCast?'1':'0')===v?'on':''}">${l}</button>`).join('')}</div><p class="${cfgNoteClass()}">포스트시즌 우리 경기의 자동 중계 여부를 정합니다. ‘결과만 보기’로 설정해도 일정에서 직접 관전할 수 있습니다.</p></section>`; /* 플레이 테스트 11-13 */
      const scl=`<section class="card"><h2 class="sec">능력치 표기</h2><div class="chips">${[['100','100점 척도'],['2080','20-80 스카우트 척도']].map(([v,l])=>`<button data-a="ratScale" data-v="${v}" class="${((G.cfg&&G.cfg.scale)||'100')===v?'on':''}">${l}</button>`).join('')}</div><p class="small muted">100점 척도는 모든 리그가 같은 기준인 절대 척도입니다. 국내 1군 주전은 50대(평균 약 55), 상급 60대 초반, 특급 60대 후반, 국내 최정상 70대이고, 메이저 주전은 80대 후반, 메이저 올스타는 90대, 메이저 MVP급은 95 이상입니다. 트리플A는 60~80점, 일본 1군은 70~80점 리그이고, 더블A·일본 2군·윈터리그는 국내와 비슷하거나 조금 위, 대만은 국내보다 조금 아래입니다. 국내에서 80을 넘는 선수는 몇십 년에 한 명입니다.</p><p class="small muted">20-80은 미국 스카우트가 쓰는 척도입니다. 여기서는 국내 1군 주전 평균을 50으로 맞춥니다. 60이면 리그 상위권, 70 이상은 리그 최정상급이고 위아래는 20과 80에서 멈춥니다. 표시만 바뀌고 실제 능력과 계산은 같습니다(100점 척도 ${FrontOfficeCore.dv(51)} = 20-80 ${50+51-DV_K}, ${FrontOfficeCore.dv(58)} = ${50+58-DV_K}, ${FrontOfficeCore.dv(65)} = ${50+65-DV_K}).</p></section>`;
      const ret=`<section class="card"><h2 class="sec">영구결번 기준</h2><div class="chips">${[[40,'WAR 40 · 8시즌'],[60,'WAR 60 · 10시즌'],[100,'WAR 100 · 10시즌']].map(([v,l])=>`<button data-a="retWar" data-v="${v}" class="${retWarT()===v?'on':''}">${l}</button>`).join('')}</div><p class="${cfgNoteClass()}">우리 구단에서 쌓은 WAR와 시즌 수가 기준을 넘는 선수가 은퇴하면 영구결번을 지정할 수 있습니다. 시즌 WAR는 리그 1위가 7~9 정도라, 100은 15년 내내 최상위급이어야 닿습니다.</p></section>`;
      const col=(h,c)=>c?`<div class="setc">${h?`<h3 class="set-g">${h}</h3>`:''}${c}</div>`:'', wrap=(cols,x,pre)=>`<div class="setx panel-flow setp${x?' '+x:''} ws-own">${pre||''}${cols}</div>`;
      if(g==='save')return wrap(col('',slotsCard(false))+col('',`<div class="svdev">${deviceCard()+saveAdvCard()}</div>`),'setp-sv'); /* the cards carry their own titles: no column label above them (owner 12-16) */ /* 12-16 owner: slots | other devices + 고급 fold */
      if(g==='uld')return wrap(col('자동 참가',typeof ulAutoCard==='function'?ulAutoCard():'')+col('닉네임',typeof ulNickCard==='function'?ulNickCard():'')+col('다시 등록·기록',typeof ulAutoNowCard==='function'?ulAutoNowCard():''),'setp-uld'); /* 설정 › 래더(구단주 11-18 래더 v4 §1) */
      if(g==='info'){ /* 정보: 카페·버전 | 패치 노트 | 대회 기록·크레딧·플레이 기록·관리자. 관리자 들어가는 길은 '설정 › 정보 › 관리자' 그대로(docs) */
        const pn=fmOn()?patchCard():`<section class="card"><details class="mfold"><summary>패치 노트</summary>${patchCard()}</details></section>`;
        return wrap(col('공식 카페',fb)+col('패치 노트',pn)+col('기록·개인정보',cupHofCard()+`<section class="card">${creditsLine()}</section>`+teleCard()+cupAdminLink()),'setp-info'); }
      return gameSettingsView({psc,ivf,dif,ret,scl},col); },
    setsave:()=>H0.set('save'), setuld:()=>H0.set('uld'), setinfo:()=>H0.set('info')}; if(s==='info')return fmOn()?clubFm():ownershipCard(G.user)+prestigeCard()+(typeof rivCardH==='function'?rivCardH(G.user):'')+(G.unemp?'':csec('구단 운영',`<div class="fx-gos">${clubOpsLinks(G.user,true)}</div>`))+clubLoreView(G.user)+csec('구단 인물',figColsBlock(G.user))+csec('구단 레전드',legendsBlock(G.user,!G.unemp))+csec('우승 트로피 진열장',trophyCase(G.user))+(uniRow(G.user)?csec('유니폼',uniRow(G.user)):''); /* UI audit 12-10: the stadium view lives in 시설(구장) and is linked above; */ /* 구단 정보: 하위 메뉴로 따로(사용자 11-08). 휴대폰은 FM 배치 대신 카드로 */
  const h=mergedBody('club',s,H0);
  return h;
}
/* 설정 · 권한: 구단 메뉴에서 빼서 톱니(사이드바 아래·전체 메뉴 아래)로 */
function cfgView(){ const s=curSub('cfg'); if(s==='traits')return subTabs('cfg')+traitBook(); return subTabs('cfg')+clubBody({auth:'auth',save:'setsave',uld:'setuld',info:'setinfo'}[s]||'set'); } /* 설정 하위 탭 넷(사용자 11-17) */
function gamesView(){
  if(!G.games.length)return csec('우리 경기','<p class="small muted">아직 치른 경기가 없습니다.</p>');
  return csec('우리 경기',`<div class="list">${G.games.slice(0,30).map((g,i)=>{ const home=g.home===G.user; const op=home?g.away:g.home; return `<button class="item wa" data-a="openGame" data-v="${i}">${badge(op,26)}<span class="nm"><span class="pill ${g.res==='승'?'good':g.res==='패'?'bad':''}">${g.res}</span> ${home?'vs':'@'} ${tname(op)}${g.kind?` <span class="small muted">${esc(g.kind)}</span>`:''}</span><span class="sub">${dmd(g.day)}${g.inn>9?` · 연장 ${g.inn}회`:''}</span><span class="rt num">${home?g.hs:g.as} : ${home?g.as:g.hs}</span></button>`; }).join('')}</div>`);
}

function tradeMood(tid,give,get,cash,pk){
  if(!give.length&&!get.length)return null;
  { let cd=null; try{ cd=tradeCool(tid,get,cash,pk); }catch(e){} if(cd)return {k:'no',l:'거래 제한',s:cd.cap?`올해 이 구단과 거래 한도(${cd.max}번)를 채웠습니다`:`최근 거래해 ${dsh(cd.until)}부터 다시 거래할 수 있습니다`,c:'var(--bad)',w:3,sd:0}; } /* 보내기 전에 거래 제한을 반응 막대에(플레이 테스트 11-13) */
  { const m=sdLockMsg([...give,...get]); if(m)return {k:'no',l:'트레이드 불가',s:m,c:'var(--bad)',w:3,sd:0}; }
  if(faLockMsg([...give,...get]))return {k:'no',l:'트레이드 불가',s:[...give,...get].some(id=>faSignLock(G.players[id]))?'FA로 계약한 선수는 다음 시즌 개막 전까지 트레이드할 수 없습니다':'FA 신청을 앞둔 선수는 FA 공시 전까지 트레이드할 수 없습니다',c:'var(--bad)',w:3,sd:0};
  const e=evalTrade(tid,give,get,cash,pk);
  if(e.pkLim)return {k:'no',l:'지명권 장수',s:e.pkGate,c:'var(--bad)',w:3,sd:0}; /* cafe 12-12: 4장째 지명권을 넣으면 상위 지명권 문구가 나왔다 */
  if(e.pkGate)return {k:'no',l:'상위 지명권',s:'1라운드 1~5순번 지명권은 리그 A급 선수(1순위는 특급)를 받고 그 자리가 필요할 때만 검토합니다',c:'var(--bad)',w:3,sd:0};
  if(e.capT&&e.capT.hard)return {k:'no',l:'연봉 한도',s:'상대 구단 연봉이 구단주 허용 한도를 넘습니다',c:'var(--bad)',w:3,sd:0};
  const {x,sd}=trMoodRead(tid,e); /* 관계가 좋을수록 상대 속내를 정확히 읽는다. 읽기 오차는 구단마다 하나라 선수를 넣고 빼도 막대가 실제 평가만큼만 움직인다(카페 11-25 마스터쉐프: 힌트와 막대가 반대로 움직임) */
  /* 세 단계로만: 수락 가능 · 추가 대가 필요 · 거절 가능. 경계 근처(0~3)는 예측 오차 때문에 추가 대가 쪽으로 본다 */
  const lv=x>=3?{k:'ok',l:'수락 가능',s:'이 조건이면 받아들일 것 같습니다',c:'var(--good)'}:x>=-12?{k:'more',l:'추가 대가 필요',s:e.cashFull&&x>=-4?`현금은 ${money(Math.max(10,e.cashUse||0))}어치까지만 칩니다. 더 얹어도 그대로라 선수를 바꾸거나 더해야 합니다`:x>=0?'조금만 더 얹으면 됩니다':x>=-4?'선수 한 명 정도 더 원할 것 같습니다':'차이가 커서 큰 대가가 필요합니다',c:x>=-4?'var(--warn)':'var(--r35)'}:{k:'no',l:'거절 가능',s:'불쾌하게 여길 수 있습니다',c:'var(--bad)'};
  return {...lv,w:trMoodW(x),sd};
}
function tContract(p){ if(!p.faC&&!p.extNext&&p.team==null&&G.fa&&(G.fa.pool||[]).includes(p.id))return 'FA 시장'; const t=ctText(p); return t==='올 시즌 뒤 FA'&&G.last&&G.last.y>=G.year?'FA 자격 취득':t; }
function trow(p,side,on,hot,tid,hint){ const rp=scoutReport(p); const tag=(hot?`<em class="good">상대 관심 · ${esc(hot)}</em>`:'')+tradeTags(p,tid); /* 매물·급매·트레이드 불가 표시(국사왕 11-15) */
  const flags=(p.injOut>0?' · <b class="bad">부상</b>':'')+(p.mor!=null&&p.mor<35?' · <b class="warn">불만</b>':'');
  return `<div class="trw${on?' on':''}"><button class="mr-p" data-a="player" data-v="${p.id}">${avImg(p)}<span><b>${esc(p.name)} <small>${posLabel(p)} · ${p.age}세</small></b><i>${money(p.sal)} · ${tContract(p)}${flags}</i>${tag?`<i>${tag}</i>`:''}${hint?`<i class="trh-i">${hint}</i>`:''}</span></button><span class="trw-r">${rchipG(rp.cur,rp.exact)}${potChip(rp,p)}</span><button class="tc-i trw-b${on?' on':''}" data-a="tpick" data-v="${side}:${p.id}">${on?'빼기':(side==='give'?'보내기':'받기')}</button></div>`; }
function tmini(p,side,tid){ const rp=scoutReport(p);
  return `<div class="tmini">${avImg(p)}<div class="tm-id"><b>${esc(p.name)}</b><span>${posLabel(p)} · ${p.age}세 · ${money(p.sal)}</span>${tradeTags(p,tid)?`<span class="tm-tags">${tradeTags(p,tid)}</span>`:''}</div><span class="tm-r">${rchipG(rp.cur,rp.exact)}${potChip(rp,p)}</span><button class="x" data-a="tpick" data-v="${side}:${p.id}" aria-label="${esc(p.name)} 빼기">×</button></div>`; }
/* 협상 선수 목록 정렬: 상대·우리 선수 모두 같은 목록·같은 정렬(제보 11-17). 정렬은 쪽마다 따로 기억한다 */
const TPOOL_SORTS=[['cur','현재 능력'],['fut','잠재력'],['sal','연봉 높은'],['salLo','연봉 낮은'],['age','어린'],['ageHi','나이 많은'],['pos','포지션']];
function tsortOf(side){ const m=UI.tsortBy||{}, v=m[side||'get']; return TPOOL_SORTS.some(x=>x[0]===v)?v:'cur'; }
function tposIx(p){ const i=PSLOTS.indexOf(p.pos); return i<0?99:i; }
/* Use the same list actions as the chips. Native selects keep the full filter
   vocabulary accessible without a second horizontal drag inside the list. */
// On short touch screens two independent side-by-side lists only fit a
// fraction of a player row. Use the single list there in either orientation.
function tradePhoneDesk(){
  return matchMedia('(max-width:699px), (pointer:coarse) and (max-height:499px) and (max-width:1099px)').matches;
}
function tradePhoneSelect(action,label,value,options){
  return `<select data-list-action="${action}" aria-label="${label}">${options.map(([v,l])=>`<option value="${esc(String(v))}"${value===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
}
function tradePhoneFilters(side,sort){
  const order=tradePhoneSelect('tsort','선수 정렬',sort,TPOOL_SORTS);
  if(side==='give')return order;
  return order+tradePhoneSelect('findBlk','매물 보기',UI.findBlk==='blk'?'blk':'all',[['all','전체'],['blk','매물만']])
    +tradePhoneSelect('findNT','트레이드 불가 선수',UI.findNT==='show'?'show':'hide',[['hide','불가 숨김'],['show','불가 포함']]);
}
function tradeView(intro=''){
  const tr=UI.trade; if(tr){ const sy=sponSeason(); if(tr.yr!=null&&tr.yr!==sy){ tr.give=[]; tr.get=[]; tr.cash=0; } tr.yr=sy; } /* 시즌이 바뀌면 만들다 만 트레이드안을 비운다(플레이 테스트 11-13: 1년 전 안이 그대로 남음) */
  if(!tradeOpen())return intro+`<section class="card"><h2 class="sec">트레이드 기간이 아닙니다</h2><p class="small muted">7월 31일 마감 · 포스트시즌 후 재개</p></section>`;
  if(UI.tri)return intro+triView(); /* three-way trade mode (44b_tri_trade) */
  const phone=tradePhoneDesk();
  const partner=phone?tradePhoneSelect('tpartner','상대 구단',tr.tid,G.teams.filter(t=>t.id!==G.user).map(t=>[t.id,tfull(t)]))
    :`<span class="small muted">상대 구단</span>${optRow('tpartner',tr.tid,G.teams.filter(t=>t.id!==G.user).map(t=>[t.id,`${badge(t.id,14)} ${esc(tnick(t))}`]),null,'wsx')}`;
  const strip=`<div class="trade-partner">${partner}<button class="btn small" data-a="tradeGm">상대 단장</button><button class="btn small" data-a="triOpen">삼각 트레이드</button></div>`;
  /* 상대를 고르기 전: 선택 상자 대신 구단 카드(순위·단장 성향·친분·보강 원하는 자리)를 눌러 고른다 */
  /* PC: 카드에 그 구단 주요 선수 3명과 매물 수(칸을 정보로 채움) */
  const tpStars=tid=>{ const L=domestic(tid).filter(p=>!p.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,3), n=Object.values(G.players).filter(p=>p.team===tid&&p.aiListed).length;
    return `<span class="tp-st">${L.map(p=>`<span>${rchipRep(scoutReport(p))}<b>${esc(p.name)}</b><i>${posLabel(p)} · ${p.age}세 · ${money(p.sal)}</i></span>`).join('')}<i>매물 ${n}명</i></span>`; };
  const pick=()=>{ const st=standingsNow?standingsNow():[]; return `<div class="tp-grid">${G.teams.filter(t=>t.id!==G.user).map(t=>{ const rk=st.findIndex(x=>x.tid===t.id)+1, r=G.sea&&G.sea.rec&&G.sea.rec[t.id];
    const g=gmOf(t.id)||{}; return `<button class="tp-card" data-a="opt" data-k="tpartner" data-v="${t.id}"><span class="tp-h">${gmAv(t.id)}<span><b>${badge(t.id,16)} ${esc(tfull(t))}</b><i>${g.interim?'단장대행':t.gmVac?esc(g.name||'')+' 단장대행':esc(g.name||'')+' 단장'+(g.age?` ${g.age}세`:'')}${rk?` · ${uiRaceTxt(t.id,rk+'위',st,true,1)}${r?` ${r.w}승 ${r.l}패`:''}`:''}</i></span>${g.trait&&GMT[g.trait]?`<span class="pill ${g.trait==='hard'||g.trait==='miser'?'warn':g.trait==='loyal'?'good':'acc'}">${GMT[g.trait].l}</span>`:''}</span><span class="tp-rel"><i>친분</i>${relBar(t.rel)}<b>${relLabel(t.rel)}</b></span><span class="tp-meta"><i>${esc(needText(t.id))}</i></span>${fmOn()?tpStars(t.id):''}<em>이 구단과 협상 ›</em></button>`; }).join('')}</div>`; };
  if(tr.tid==null){ const gv0=tr.give.map(id=>G.players[id]).filter(p=>p&&p.team===G.user);
    return intro+`${gv0.length?`<section class="card"><div class="eyebrow">보낼 선수 · ${gv0.length}명</div>${gv0.map(p=>tmini(p,'give')).join('')}<p class="small muted">협상할 구단을 고르세요.</p></section>`:''}<section class="card"><div class="eyebrow">상대 구단</div>${pick()}<p class="small muted">상대 구단을 고르면 그 팀 선수 목록이 펼쳐집니다. 상대 단장과 가까울수록 반응을 정확히 읽을 수 있습니다.</p><button class="btn small" data-a="triOpen">삼각 트레이드(두 구단과 한 번에)</button></section>`; }
  if(tr.tid===G.user||!G.teams.some(x=>x.id===tr.tid)){ tr.tid=null; tr.give=[]; tr.get=[]; tr.cash=0; tr.pk=null; return tradeView(intro); } /* 상대 구단이 우리 구단이 된 작업안(새 게임에서 그 구단을 고름 등)은 비우고 상대부터 다시 고른다 */
  const t=team(tr.tid);
  const ok=p=>p&&!p.foreign&&!(p.joinY>G.year);
  const lostP=[...tr.give.filter(id=>!(ok(G.players[id])&&G.players[id].team===G.user)),...tr.get.filter(id=>!(ok(G.players[id])&&G.players[id].team===tr.tid))];
  tr.give=tr.give.filter(id=>!lostP.includes(id)); tr.get=tr.get.filter(id=>!lostP.includes(id));
  const gv=tr.give.map(id=>G.players[id]), gt=tr.get.map(id=>G.players[id]);
  const transfer=tradeFunding(G.user,tr.give,tr.get,tr.cash||0), dPay=transfer.wages; /* 겨울엔 다음 시즌 연봉 기준(결재 문서와 같게) */
  const afterLabel=transfer.after<0?money(-transfer.after)+' 부족':money(transfer.after);
  const capAfter=tradeCapPay(G.user,tr.get||[],tr.give||[]), cap=capOf(sponSeason()); /* 엔진과 같이 상위 40명을 다시 고른다 */
  const thAfter=capPayAs(tr.tid,tr.give||[],tr.get||[]), th0=capInfo(tr.tid).pay, thT=aiCapTake(tr.tid,thAfter,th0), my0=capInfo(G.user).pay; /* 상대 쪽 상한 영향(소프트캡: 넘기면 세금만큼 값을 더 요구, 한도를 넘으면 거절) */
  const myN=rosterN(G.user)-tr.give.filter(tradeCntN).length+tr.get.filter(tradeCntN).length, thN=rosterN(tr.tid)+tr.give.filter(tradeCntN).length-tr.get.filter(tradeCntN).length; /* 엔진·확인창과 같은 정식 선수 기준(육성·복무 제외, 검수 11-08c) */
  { const P=pkNorm(tr.pk), hm=pkHeldF(G.user), ht=pkHeldF(tr.tid), same=P.y===pkYear(); tr.pk={give:same?P.give.filter(k=>hm.includes(k)):[],get:same?P.get.filter(k=>ht.includes(k)):[],y:pkYear()}; /* 지명권 보유가 바뀌었으면 뺀다 */
    const lostK=P.give.length+P.get.length-tr.pk.give.length-tr.pk.get.length; /* 빠진 조건은 말없이 넘기지 않는다(검수 11-09v) */
    if(lostP.length||lostK){ tr.msg=`거래안이 바뀌었습니다: ${[lostP.length?`${lostP.map(id=>G.players[id]?G.players[id].name:'선수').join(', ')}(소속·신분이 바뀌어 거래할 수 없음)`:'',lostK?(same?`보유 구단이 바뀐 지명권 ${lostK}장`:`${P.y} 드래프트 지명권 ${lostK}장(지금은 ${pkYears().join('·')} 드래프트 지명권을 주고받을 수 있음)`):''].filter(Boolean).join(', ')}을(를) 뺐습니다. 남은 조건을 다시 확인하고 제안하세요.`; tr.ok=false; tr.want=null; tr.counters=null; } }
  const mood=tradeMood(tr.tid,tr.give,tr.get,tr.cash||0,tr.pk);
  const tgm=gmOf(t.id)||{};
  const board=`<section class="card tboard">
    <div class="tgm">${gmAv(t.id,mood?(mood.k==='ok'?'smile':mood.k==='more'?'flat':'angry'):null)}<div><b>${badge(t.id,16)} ${esc(tname(t.id))}${tgm.name?` · ${esc(tgm.name)} 단장`:''}${tgm.age?` · ${tgm.age}세`:''}</b><span class="small muted">${GMT[tgm.trait]?GMT[tgm.trait].l+' · ':''}친분 ${relLabel(t.rel)} · ${esc(needText(t.id))}</span>${trNeedBarHtml(t.id)}</div></div>
    ${(()=>{ if(!interestKnown(t.id))return '<p class="small muted">아직 친분이 얕아 상대가 원하는 선수를 알기 어렵습니다.</p>'; const L=aiInterest(t.id).map(id=>G.players[id]).filter(Boolean); return L.length?`<div class="intl"><span class="small muted">상대가 원하는 우리 선수</span>${L.map(p=>`<button class="pill ${tr.give.includes(p.id)?'acc':'good'}" data-a="tpick" data-v="give:${p.id}">${tr.give.includes(p.id)?'보냄 ':'+ '}${esc(p.name)} · ${esc(interestWhy(t.id,p))}</button>`).join('')}</div><p class="small muted">이 선수를 넣으면 상대가 더 후하게 봅니다.</p>`:''; })()}
    <div class="tcols">
      <div><div class="eyebrow">보냄 · ${gv.length}명</div>${gv.map(p=>tmini(p,'give',tr.tid)).join('')||'<button class="btn small tempty" data-a="tsideGo" data-v="give">우리 선수에서 고르기</button>'}</div>
      <div><div class="eyebrow">받음 · ${gt.length}명</div>${gt.map(p=>tmini(p,'get',tr.tid)).join('')||'<button class="btn small tempty" data-a="tsideGo" data-v="get">상대 선수에서 고르기</button>'}</div>
    </div>
    ${galDeskInquiryBox(tr.tid,tr.get)}${trFitPanel(tr)}<dl class="tsum"><div><dt>올해 연봉 차액</dt><dd class="num" style="color:${dPay>0?'var(--warn)':dPay<0?'var(--good)':'inherit'}">${dPay>=0?'+':''}${money(dPay)}</dd></div><div><dt>트레이드 후 캡 ${hiI(capRuleTxt())}</dt><dd class="num" style="color:${capAfter>cap?'var(--bad)':'inherit'}">${money(capAfter)} / ${money(cap)}</dd></div><div><dt>상대 캡</dt><dd class="num" style="color:${thT&&thT.hard?'var(--bad)':thAfter>cap?'var(--warn)':'inherit'}">${money(thAfter)} / ${money(cap)}</dd></div><div><dt>거래 후 이적자금</dt><dd class="num${transfer.after<0?' bad':''}">${afterLabel}</dd></div><div><dt>로스터</dt><dd class="num">우리 ${myN} · 상대 ${thN}</dd></div></dl>
    ${(()=>{ const d=capDeadRel(G.user); return d>0?`<p class="small muted tcap-dead">트레이드 후 캡에는 방출 선수 잔여 연봉 ${money(d)}이 포함됩니다. 시즌 중 방출한 선수의 그해 연봉은 그 시즌 상한 합계에 남고(웨이버로 다른 구단이 데려가면 빠짐), 다음 시즌 합계에서는 빠집니다.</p>`:''; })()}
    ${(gv.length||gt.length)&&(capAfter>cap&&capAfter>my0||thT)?`<p class="small muted tcap-n">${capAfter>cap&&capAfter>my0?`우리: 상한 ${esc(capStateTxt(capAfter))}. `:''}${thT?(thT.hard?`상대: 구단주 허용 한도(${money(thT.lim)})를 넘어 받을 수 없습니다.`:`상대: 상한을 넘겨 세금 약 ${money(thT.tax)}를 내야 해 그만큼 값을 더 요구합니다.`):''}</p>`:''}
    ${mood?`<div class="tmood"><div class="row between"><span class="small muted">상대 단장 반응 예상</span><b style="color:${mood.c}">${mood.l}</b></div><p class="small" style="margin:2px 0">${mood.s}</p><div class="tbarm"><span style="width:${mood.w}%;background:${mood.c}"></span><i></i></div><p class="small muted">관계 ${relLabel(t.rel)} 기준 예측입니다. ${mood.sd>3.5?'관계가 낮아 오차가 큽니다.':'비교적 정확합니다.'}</p>${gt.some(p=>tradeUrgent(tr.tid,p))?`<p class="small muted">급매 선수는 싸게 데려올 수 있습니다. ${hiI('급매 선수는 일반 매물보다 낮게 평가하고, 거절 이력이나 거래 횟수에 따른 웃돈도 붙이지 않습니다. 함께 받는 일반 선수·지명권·현금은 따로 평가합니다. 받는 선수가 모두 급매이고 상대에게서 현금이나 지명권을 받지 않으면 같은 구단 간 거래 횟수와 30일 간격 제한이 풀립니다. 월별 협상 횟수는 남아 있어야 합니다. 맞대결 기간에는 두 번 더 협상할 수 있고, 유효한 역제안은 예외입니다. 선수 옆 금액은 연봉이며 이적료가 아닙니다.')}</p>`:''}</div>`:''}
    ${tradeYsNotes(tr)}
    ${tr.tid!=null&&tr.tid!==G.user?(tr.give||[]).map(id=>G.players[id]).filter(p=>p&&hasNtc(p)).map(p=>ntcFor(p,tr.tid)?`<div class="note warn"><b>${esc(p.name)}</b>: 트레이드 거부권(${p.ntc}년까지) — ${esc(tshort(tr.tid))}행 동의가 필요합니다. <button class="btn small" data-a="ntcAsk" data-v="${p.id}:${tr.tid}:0">선수에게 동의 구하기</button> <button class="btn small" data-a="ntcAsk" data-v="${p.id}:${tr.tid}:1" title="연봉의 30%를 거부권 포기 대가로 주고 묻습니다. 동의할 때만 냅니다">포기 대가 ${money(round5(Math.max(MIN_SAL,p.sal*NTC_BONUS_F)))} 걸고 묻기</button></div>`:`<div class="note good"><b>${esc(p.name)}</b>: ${esc(tshort(tr.tid))}행 동의(${dmd(p.ntcOk.until)}까지)</div>`).join(''):''}
    ${tr.msg?`<div class="note ${tr.ok?'good':''}">${esc(tr.msg)}</div>`:''}
    ${tr.counters&&tr.counters.length?`<div class="ctr"><span class="eyebrow">${esc(tshort(tr.tid))} 단장의 수정 제안</span>${tr.counters.map((c,i)=>{ const nt=negTurn(tr.tid), d0=nt.ctr&&nt.ctr[tsig(c.give,c.get,c.cash||0)+pkSig(c.pk)], live=d0!=null&&G.day-d0<=7; const K=pkNorm(c.pk), cs=c.cash||0; /* 현금·지명권도 카드에서 보이게, 유효기간(엔진 isCtr와 같은 7일)이 지나면 수락 버튼을 내린다(검수 11-09v) */
      return `<div class="ctr-o"><p>${esc(c.why)}</p><span class="small muted">보냄 ${c.give.map(id=>G.players[id]?G.players[id].name:'?').join(', ')||'-'}${cs>0?` + 현금 ${money(cs)}`:''}${K.give.length?` + 지명권 ${K.give.map(pkName).join(', ')}`:''} · 받음 ${c.get.map(id=>G.players[id]?G.players[id].name:'?').join(', ')||'-'}${cs<0?` + 현금 ${money(-cs)}`:''}${K.get.length?` + 지명권 ${K.get.map(pkName).join(', ')}`:''}</span><span class="small ${live?'muted':'bad'}">${live?`${dsh(d0+7)}까지 유효`:'유효기간이 지났습니다. 다시 제안해야 합니다.'}</span><div class="row">${live?`<button class="btn small primary" data-a="tcounter" data-v="${i}">수락</button>`:''}<button class="btn small" data-a="tctrNo">거절</button><button class="btn small" data-a="tctrEdit" data-v="${i}">다시 수정해서 제안</button></div></div>`; }).join('')}</div>`:''}
    ${tradeFin(tr,my0,capAfter,th0,thAfter,cap)}${tradeChat(tr,t)}
    <details class="trade-analysis"><summary>선수 비교·메디컬·검토 의견</summary>${tradeInsight(tr.tid,tr.give,tr.get)}</details>
    ${gt.length||gv.length?`<div class="tcash"><span class="small">현금</span><div class="chips">${[...(gv.length?[-3000,-1000,-500,-300,-100]:[]),0,...(gt.length?[100,300,500,1000,2000,3000]:[])].map(v=>`<button data-a="tcash" data-v="${v}" class="${(tr.cash||0)===v?'on':''}">${v>0?money(v)+' 주기':v<0?money(-v)+' 받기':'없음'}</button>`).join('')}</div>${(()=>{ const lo=gv.length?-3000:0, hi=gt.length?3000:0, c=clamp(tr.cash||0,lo,hi); return `<div class="tcash-in"><input type="range" data-a="tcashR" min="${lo}" max="${hi}" step="10" value="${c}" aria-label="현금 조절"><label class="small"><input type="number" data-a="tcashN" min="${lo/100}" max="${hi/100}" step="0.1" value="${c/100}" inputmode="decimal" aria-label="현금 억 원"> 억 <span class="muted" id="tcashL">${c>0?'주기':c<0?'받기':''}</span></label></div><span class="small muted">+는 주는 돈, -는 받는 돈입니다(0.1억 단위, 최대 30억).</span>`; })()}<span class="small muted">실제 한국 프로야구도 선수와 현금을 섞은 트레이드가 있습니다. 돈을 중시하는 구단(독립구단·수익형 구단주·샐러리캡 초과·리빌딩)일수록 현금을 높게 치고, 내주기는 아까워합니다. 주는 현금은 예산 여유에서 빠집니다. 받는 현금(상대 보유 현금 안에서)은 이번 시즌 결산 수입으로 잡히고, 보유 현금에는 결산 때 들어옵니다. 그 전에는 시설 투자 같은 보유 현금 지출에 쓸 수 없습니다.${gt.length?` 지금 얹을 수 있는 돈: ${esc(spendTxt())}.`:''}</span></div>`:''}
    ${pkRow(tr)}
    ${(()=>{ const ni=negInfo(tr.tid); const nt=negTurn(tr.tid); const sg=tsig(tr.give,tr.get,tr.cash||0)+pkSig(tr.pk); const isC=!!(nt.ctr&&nt.ctr[sg]!=null&&G.day-nt.ctr[sg]<=7); const dup=!isC&&(gv.length||gt.length)&&nt.seen[sg]!=null; const left=ni.left||isC; return `<div class="row tprop-bar"><button class="btn primary" data-a="tpropose" ${(gv.length||gt.length)&&left&&!dup?'':'disabled'}>제안하기</button><button class="btn" data-a="treset">비우기</button>${negChip(tr.tid)}</div>${dup?'<p class="small" style="color:#ffb547">이미 거절된 안과 같습니다. 선수를 바꾸거나 더해야 제안할 수 있습니다.</p>':''}${(()=>{ const cd=tradeCool(tr.tid,tr.get,tr.cash||0,tr.pk); if(cd)return `<p class="small" style="color:#ffb547">${cd.cap?`${esc(tshort(tr.tid))}와(과)는 올해 이미 ${cd.n}번 거래했습니다(같은 구단과는 한 시즌 ${cd.max}번까지, 맞대결 기간에는 한 번 더). 급매 선수만 받고 상대 현금·지명권을 받지 않는 거래는 예외입니다.`:`${esc(tshort(tr.tid))}와(과)는 ${dsh(cd.d)}에 거래했습니다. ${dsh(cd.until)}부터 다시 거래할 수 있습니다. 맞대결 기간이거나 급매 선수만 받고 상대 현금·지명권을 받지 않는 거래는 예외입니다.`}</p>`; const oc=(gv.length||gt.length)?tradeOwnerCheck(tr.give,tr.get,tr.cash||0):null; const cc=(gv.length||gt.length)?tradeCapCheck(tr.give,tr.get):null; return (oc?`<p class="small" style="color:${oc.ok?'#ffb547':'#ff6b6b'}">연봉 ${money(oc.dSal)} 증가 · 예산 초과 ${money(oc.over)} (구단주 허용 ${money(oc.lim)}) — ${oc.ok?'성사되면 구단주가 승인하지만 신뢰 조금 하락':'구단주가 승인하지 않습니다'}</p>`:'')+(cc?`<p class="small" style="color:${cc.ok?'#ffb547':'#ff6b6b'}">샐러리캡: ${esc(capOwnerTxt(cc))}</p>`:''); })()}`; })()}
  </section>`;
  const side=tr.side||'get', seg=tr.seg||'bat', sort=tsortOf(side);
  const pool0=(side==='get'?domestic(tr.tid):domestic(G.user)).filter(p=>ok(p)&&(seg==='bat'?!p.isP:p.isP)&&(side!=='get'||tradeFindOk(p,'',true)));
  let pool=pool0.filter(p=>side!=='get'||tradeFindOk(p,'')||tr.get.includes(p.id)).map(p=>({p,rp:scoutReport(p)})); const nHid=pool0.length-pool.length, fk=side==='get'?(UI.findBlk==='blk'?'b':'')+(UI.findNT==='show'?'s':''):''; /* 상대 선수: 매물만·트레이드 불가 숨김(기본). 우리 선수는 숨기지 않고 표시만 */
  const sf={cur:(a,b)=>(b.rp.cur??-1)-(a.rp.cur??-1)||(b.rp.ofp??0)-(a.rp.ofp??0),fut:(a,b)=>(b.rp.ofp??0)-(a.rp.ofp??0)||(b.rp.cur??-1)-(a.rp.cur??-1),sal:(a,b)=>b.p.sal-a.p.sal,salLo:(a,b)=>a.p.sal-b.p.sal,age:(a,b)=>a.p.age-b.p.age,ageHi:(a,b)=>b.p.age-a.p.age,pos:(a,b)=>tposIx(a.p)-tposIx(b.p)||(b.rp.cur??-1)-(a.rp.cur??-1)}[sort]||((a,b)=>(b.rp.cur??-1)-(a.rp.cur??-1));
  pool.sort(sf); const INT=side==='give'&&interestKnown(tr.tid)?aiInterest(tr.tid):[]; if(INT.length)pool.sort((a,b)=>(INT.includes(b.p.id)?1:0)-(INT.includes(a.p.id)?1:0));
  const sel=tr[side]; const PGt=pager('tpool'+side+seg+sort+tr.tid+fk,pool,phone?tradeListSize():wide()?16:8); let HN={}; try{ HN=trHintsFor(tr.tid,side,PGt.items.map(x=>x.p.id),tr); }catch(e){ HN={}; } /* 카페 11-23 FC서울: 보이는 줄만, 단계로만(숫자 없음), 설정에서 끔 */
  const pageKey=`tpool${side}${seg}${sort}${tr.tid}${fk}`;
  const poolBody=`
    <div class="tpool-head"><div class="seg tpool-pick" id="tpick" role="group" aria-label="협상 선수 고르기">${[['get','bat','상대 야수'],['get','pit','상대 투수'],['give','bat','우리 야수'],['give','pit','우리 투수']].map(([a,b,l])=>`<button data-a="tpool" data-v="${a}:${b}" class="${side===a&&seg===b?'on':''}" aria-pressed="${side===a&&seg===b}">${l}</button>`).join('')}</div>
    <div class="trade-pool-options">${phone?tradePhoneFilters(side,sort):`<div class="seg tpool-sort" role="group" aria-label="${side==='get'?'상대':'우리'} 선수 정렬"><span class="tpool-sl">정렬</span>${TPOOL_SORTS.map(([v,l])=>`<button data-a="tsort" data-v="${v}" class="${sort===v?'on':''}" aria-pressed="${sort===v}">${l}</button>`).join('')}</div>${side==='get'?tradeFindBar():''}`}</div></div>
    <p class="small muted">"${side==='get'?'받기':'보내기'}"를 누르면 위 협상안에 올라갑니다. 이름을 누르면 선수 정보가 열립니다. 현재 능력은 정확한 값이고, 잠재력은 우리 선수와 프로 담당 스카우트가 있는 지역 구단만 보입니다. 외국인 선수와 올해 입단 신인은 제외됩니다.${nHid?` 트레이드 불가 ${nHid}명 숨김.`:''}${trHintOn()?` 선수 밑 반응(${side==='get'?'상대 구단 태도':'상대가 원하는 정도'}·▲▼ 지금 안에 넣으면 성사 쪽인지)은 대략적인 분위기입니다. 설정 › 경기·규칙에서 끌 수 있습니다.`:''}</p>
    <div class="trws" ${phone?'':`data-pg="${pageKey}"`}><div class="trw-h"><span>선수</span><span>현재 · 잠재력</span><span></span></div>${PGt.items.map(({p})=>trow(p,side,sel.includes(p.id),INT.includes(p.id)?interestWhy(tr.tid,p):'',tr.tid,trHintHtml(HN[p.id]))).join('')||`<p class="small muted">${side==='get'&&UI.findBlk==='blk'?'이 구단 매물이 없습니다.':'대상 선수가 없습니다.'}</p>`}</div>${PGt.bar}`;
  // One scroll owner for the partner, filters, players and pager. The shell
  // must not spend a player's first swipe sliding the entire work area.
  if(phone){
    const review=tr.stage==='review';
    const tools=review?'<button class="btn" data-a="tradePick">‹ 선수 다시 고르기</button>'
      :`<span>보냄 <b>${gv.length}</b> · 받음 <b>${gt.length}</b></span><button class="btn small primary" data-a="tradeReview" ${gv.length||gt.length?'':'disabled'}>제안 확인</button>`;
    const content=review?board:`<div class="trade-pick-set" data-pg="${pageKey}">${poolBody}</div>`;
    return `<section class="card trade-phone-desk" data-ws-fixed data-wsl="트레이드 협상" data-ws-key="${review?'review'+tr.tid:pageKey}">
      <header class="ui-bar trade-basket"><b>${badge(t.id,16)} ${esc(tnick(t))}</b>${tools}</header>
      <div class="trade-phone-flow">${!review&&(gv.length||gt.length||tr.cash)?`<div class="row between small muted" data-trade-funds><span>연봉 차액 ${dPay>0?'+':''}${money(dPay)}</span><span>거래 후 이적자금 <b class="${transfer.after<0?'bad':'good'}">${afterLabel}</b></span></div>`:''}${intro}${strip}${content}</div></section>`;
  }
  const poolCard=`<section class="card">${poolBody}</section>`;
  const both=tradeBoth(tr,ok); /* owner 12-01 (농구 FM류 트레이드 화면 참고): PC는 양쪽 선수단을 나란히, 자세히 고르기는 버튼으로 */
  return intro+strip+`<div class="tlay">${board}${tr.det?poolCard.replace('<section class="card">',`<section class="card"><div class="row between"><span class="small muted">자세히 고르기</span><button class="btn small" data-a="tradeDet" data-v="0">양쪽 선수단 보기</button></div>`):both}</div>`;
}
/* 양쪽 선수단(우리 · 상대) 나란히: 야수/투수, 능력·나이·연봉·계약, ±로 바로 담기 */
function tradeBoth(tr,ok){ const seg=tr.seg||'bat', col=(tid,side)=>{ const L=domestic(tid).filter(p=>ok(p)&&(seg==='bat'?!p.isP:p.isP)&&(side!=='get'||tradeFindOk(p,'',true))).map(p=>({p,rp:scoutReport(p)})).sort((a,b)=>(b.rp.cur??-1)-(a.rp.cur??-1)), sel=tr[side]||[];
    const pay=capInfo(tid).pay, cap=capOf(sponSeason());
    return `<div class="tb-col"><div class="tb-h">${badge(tid,18)}<b>${esc(tname(tid))}</b><span class="small muted">${side==='give'?'보낼 선수':'받을 선수'}</span></div><div class="tb-list"><table class="tbl tb-t"><thead><tr><th></th><th>능력</th><th style="text-align:left">선수</th><th>포지션</th><th>나이</th><th>연봉</th></tr></thead><tbody>${L.map(({p,rp})=>{ const on=sel.includes(p.id); return `<tr class="${on?'on':''}"><td><button class="tb-pm${on?' on':''}" data-a="tpick" data-v="${side}:${p.id}" aria-label="${esc(p.name)} ${on?'빼기':'담기'}">${on?'−':'+'}</button></td><td>${rchipRep(rp)}</td><td style="text-align:left"><button class="lnk" data-a="player" data-v="${p.id}" title="${esc(posLabel(p)+' · '+ctText(p))}">${esc(p.name)}</button>${tradeTags(p,side==='get'?tid:tr.tid)}</td><td class="small">${esc(posLabel(p))}</td><td class="num">${p.age}</td><td class="num">${money(p.sal)}</td></tr>`; }).join('')||`<tr><td colspan="6" class="small muted">${seg==='bat'?'야수':'투수'} 가운데 고를 수 있는 선수가 없습니다.</td></tr>`}</tbody></table></div><div class="tb-f small">상위 40명 연봉 ${money(pay)} · 상한 ${money(cap)} · 여유 <b class="${cap-pay<0?'bad':''}">${money(cap-pay)}</b></div></div>`; };
  return `<section class="card tb-card"><div class="row between"><div class="seg" role="group" aria-label="야수·투수">${[['bat','야수'],['pit','투수']].map(([v,l])=>`<button data-a="tradeSeg" data-v="${v}" class="${seg===v?'on':''}" aria-pressed="${seg===v}">${l}</button>`).join('')}</div><button class="btn small" data-a="tradeDet" data-v="1">자세히 고르기(정렬·반응 힌트)</button></div><div class="tb-grid">${col(G.user,'give')}${col(tr.tid,'get')}</div><p class="small muted">+를 누르면 위 협상안에 담깁니다. 상대 쪽은 트레이드 불가 선수를 뺀 명단입니다. 외국인과 올해 입단 신인은 제외됩니다.</p></section>`; }
/* 거래 전후 재정(우리·상대): 상위 40명 연봉과 상한 여유 */
function tradeFin(tr,my0,my1,th0,th1,cap){ if(!(tr.give.length||tr.get.length))return ''; const r=(l,a,b,inv)=>`<tr><td>${l}</td><td class="num">${money(a)}</td><td class="num">${money(b)}</td><td class="num ${(inv?a-b:b-a)>0?'warn':(inv?a-b:b-a)<0?'good':''}">${b-a>0?'+':''}${money(b-a)}</td></tr>`;
  return `<div class="tfin"><table class="tbl"><thead><tr><th style="text-align:left">거래 뒤 재정</th><th>지금</th><th>거래 뒤</th><th>차이</th></tr></thead><tbody>${r('우리 상위 40명 연봉',my0,my1)}${r('우리 상한 여유',cap-my0,cap-my1,1)}${r(esc(tshort(tr.tid))+' 상위 40명 연봉',th0,th1)}${r(esc(tshort(tr.tid))+' 상한 여유',cap-th0,cap-th1,1)}</tbody></table></div>`; }
/* 협상 대화(owner 12-01 "트레이드에 대사를 넣는 건 좋네"): 제안마다 우리 말과 상대 단장 답을 말풍선으로 쌓는다(UI.trade.log, 상대가 바뀌면 새 대화) */
function tradeChat(tr,t){ const L=(tr.log||[]).filter(x=>x.tid===tr.tid); if(!L.length)return ''; const g=gmOf(t.id)||{};
  return `<div class="tchat">${L.slice(-6).map(x=>x.w==='sys'?`<p class="small muted">${esc(x.t)}</p>`:x.w==='me'?`<div class="tc-b me"><i>우리</i><p>${esc(x.t)}</p></div>`:`<div class="tc-b gm">${gmAv(t.id,x.f||null)}<div><i>${esc(g.name||tshort(t.id))} 단장</i><p>${esc(String(x.t).replace(/^[^:]{2,40}단장(대행)?: /,''))}</p></div></div>`).join('')}</div>`; }
function extBody(){
  const c=domestic(G.user).filter(canExtend).sort((a,b)=>scoutReport(b).ofp-scoutReport(a).ofp).slice(0,6);
  const done=domestic(G.user).filter(p=>p.extNext);
  return `<p class="small muted">FA가 되기 전에 핵심 선수를 묶어 둘 수 있습니다. 선수는 자기 실력을 알고 요구하므로, 스카우트 평가가 높을수록 비쌉니다. 한 선수와는 일주일에 한 번 협상할 수 있습니다.</p>
    ${done.length?`<div class="note good">합의 완료: ${done.map(p=>`${esc(p.name)} ${p.extNext.years}년 연 ${money(p.extNext.annual)}`).join(', ')}</div>`:''}
    ${cgrid(c,p=>({sub:`${p.age}세 · ${p.svc}년차`,foot:`<b class="num">${money(p.sal)}</b><span>${ctText(p)}</span><button class="tc-i" data-a="extOpen" data-v="${p.id}">연장 협상</button>${typeof extDlgBtn==='function'?extDlgBtn(p):''}`}))}`;
}
function standingsTable(order,live=true){
  return `<table><thead><tr><th>순위 · 구단</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>차</th></tr></thead><tbody>${order.map((o,i)=>{ const rank=live?i+1:priorStandRank(o.tid); return `<tr class="${o.tid===G.user?'me':''}"><td><button class="lnk tname" data-a="lteamGo" data-v="${o.tid}"><span class="ticker">${rank??'-'}</span>${badge(o.tid,18)}${tname(o.tid)}</button></td><td>${o.w}</td><td>${o.l}</td><td>${o.t||0}</td><td>${o.w+o.l?fmt3(o.w/(o.w+o.l)):'-'}</td><td>${i&&rank!=null?((order[0].w-o.w-(order[0].l-o.l))/2).toFixed(1):'-'}</td></tr>`; }).join('')}</tbody></table>`;
}
function psBody(){
  { const X=G.ps&&typeof psLg2Pub==='function'?psLg2Pub(psYearOf(G.ps)):null; if(X)return psBodyLg2(X); } /* plan stage 5: two-league series and league seeds */
  const P=G.ps; const PY=(()=>{ const d=Object.values(P.resD||{})[0]; return d!=null?dobj(d).y:(P.cur&&P.cur.days?dobj(P.cur.days[0]).y:G.year); })(); /* 해가 바뀐 뒤에도 그 포스트시즌의 해 */ const rows=[]; const tm=t=>`<span class="ps-t${t===G.user?' me':''}">${badge(t,24)}${esc(tshort(t))}</span>`;
  const D=bkData(PY), hid=k=>bkHid(D,k); /* 중계로 볼 마지막 경기는 요약에서도 숨긴다(대진표와 같게, 검수 11-09l) */
  for(const k of ['wc','spo','po','ks']){ const r=P.res[k]; if(r&&hid(k)){ const c=bkSeries(D,BK_R.find(x=>x[0]===k)).c; if(c)rows.push(`<div class="item ps-r${k==='ks'?' ks':''}" style="cursor:default">${k==='ks'?compMark('ks',28):''}<span class="nm">${ROUNDK[k]} 진행 중</span><span class="sub ps-m">${tm(c.hi)}<b class="num">${c.wh}-${c.wl}</b>${tm(c.lo)}</span></div>`); } else if(r)rows.push(`<div class="item ps-r${k==='ks'?' ks':''}" style="cursor:default">${k==='ks'?compMark('ks',28):''}<span class="nm">${ROUNDK[k]}</span><span class="sub ps-m">${tm(r[0])}<b class="num">${r[2]}-${r[3]}</b>${tm(r[1])}</span></div>`); }
  const s=P.cur; if(s&&!['wc','spo','po','ks'].some(hid))rows.push(`<div class="item ps-r${s.round==='ks'?' ks':''}" style="cursor:default">${s.round==='ks'?compMark('ks',28):''}<span class="nm">${ROUNDK[s.round]} 진행 중</span><span class="sub ps-m">${tm(s.hi)}<b class="num">${s.wh}-${s.wl}</b>${tm(s.lo)}<span class="small muted">다음 경기 ${dmd(s.days[s.gi])}</span></span></div>`);
  const RL=['한국시리즈 직행','플레이오프 직행','준플레이오프 직행','와일드카드(1승 어드밴티지)','와일드카드'];
  const seeds=(P.seeds||[]).length?`<div class="ps-seeds">${psSeedsNow(P).map((t,i)=>t==null?`<div class="ps-seed"><span class="num">${i+1}위</span><b>결정전 승자</b><i>${RL[i]||''}</i></div>`:`<div class="ps-seed${t===G.user?' me':''}"><span class="num">${i+1}위</span>${badge(t,40)}<b>${esc(tshort(t))}</b><i>${RL[i]||''}</i></div>`).join('')}</div>`:'';
  const ks=P.res.ks&&!hid('ks')?P.res.ks:null; const champ=ks?`<div class="ps-champ">${trophyImg(64)}<div><span class="eyebrow">${PY} 한국시리즈</span><b>${badge(ks[0],32)} ${esc(tname(ks[0]))} 우승</b><span class="small">${esc(tshort(ks[1]))} 상대 ${ks[2]}승 ${ks[3]}패</span></div></div>`:'';
  return bgHero('city_night',`<div class="ps-head">${compMark('ps',40)}<div><b>${PY} 포스트시즌</b><span class="small">진출 ${(P.seeds||[]).length}개 구단 · ${P.done&&ks?'종료':P.done?'한국시리즈 진행 중':P.cur?ROUNDK[P.cur.round]+' 진행 중':'대기'}</span></div></div>`,'ps-hero')+champ+seeds+`<div class="list">${rows.join('')}</div><p class="small muted">정규시즌 1~5위가 진출합니다. 4위는 와일드카드에서 1승만 하면 올라갑니다. 한국시리즈는 2-3-2 방식입니다.</p>`;
}
/* two leagues (plan stage 5): series rows from psLg2Pub (held broadcast hidden like the bracket), seeds per league */
function psBodyLg2(X){ const {D,rows,lg}=X, P=G.ps, tm=t=>`<span class="ps-t${t===G.user?' me':''}">${badge(t,24)}${esc(tshort(t))}</span>`, row=(r,nm,body)=>`<div class="item ps-r${r.k==='ks'?' ks':''}" style="cursor:default">${r.k==='ks'?compMark('ks',28):''}<span class="nm">${esc(nm)}</span><span class="sub ps-m">${body}</span></div>`;
  const L=[]; for(const r of rows){ if(r.win!=null)L.push(row(r,r.name,`${tm(r.win)}<b class="num">${r.win===r.a?r.wa:r.wb}-${r.win===r.a?r.wb:r.wa}</b>${tm(r.lose)}${r.adv!=null&&r.win===r.adv?'<span class="small muted">1승 안고 시작</span>':''}`));
    else if(r.live&&r.a!=null&&r.b!=null){ const g=r.games.find(x=>x.hidden)||r.games.find(x=>x.st==='now'); L.push(row(r,r.name+' 진행 중',`${tm(r.a)}<b class="num">${r.wa??0}-${r.wb??0}</b>${tm(r.b)}${g&&!g.hidden?`<span class="small muted">다음 경기 ${dmd(g.d)}</span>`:''}`)); } }
  const RL=D.dv?['지구 1위','지구 1위','와일드카드','와일드카드']:['최종 단계(1승 안고 시작)','1단계 홈','1단계'];
  const seeds=[0,1].map(i=>{ const S=(D.seedsL||[])[i]||[]; return S.length?`<div class="eyebrow">${esc(lg[i])}</div><div class="ps-seeds">${S.map((t,j)=>t==null?`<div class="ps-seed"><span class="num">${psl2Seed(D,t)||(D.dv?`${j+1}번`:`${j+1}위`)}</span><b>결정전 승자</b><i>${RL[j]||''}</i></div>`:`<div class="ps-seed${t===G.user?' me':''}"><span class="num">${psl2Seed(D,t)}</span>${badge(t,40)}<b>${esc(tshort(t))}</b><i>${RL[j]||''}</i></div>`).join('')}</div>`:''; }).join('');
  const ks=rows.find(r=>r.k==='ks'), champ=ks&&ks.win!=null?`<div class="ps-champ">${trophyImg(64)}<div><span class="eyebrow">${D.y} 한국시리즈</span><b>${badge(ks.win,32)} ${esc(tname(ks.win))} 우승</b><span class="small">${esc(tshort(ks.lose))} 상대 ${ks.win===ks.a?ks.wa:ks.wb}승 ${ks.win===ks.a?ks.wb:ks.wa}패</span></div></div>`:'';
  const c=X.cur, n=(D.seedsL||[]).reduce((a,S)=>a+(S||[]).length,0), st=champ?'종료':D.pend?'리그 순위 결정전 진행 중':c?c.name+' 진행 중':P&&P.done?'한국시리즈 진행 중':'대기';
  const rule=D.dv?'리그마다 두 지구 1위와 와일드카드 두 팀이 나갑니다. 와일드카드 시리즈(3전 2선승)는 비기면 상위 시드가 올라가고, 승자끼리 챔피언십(5전 3선승)을 치릅니다. 두 리그 우승팀이 한국시리즈에서 만납니다.':'리그마다 1~3위가 나갑니다. 2·3위가 1단계(3전 2선승, 비기면 2위 진출)를 치르고, 승자가 1위와 최종 단계(6전 4선승)를 치릅니다. 1위는 1승을 안고 시작하고 승수가 같으면 올라갑니다. 두 리그 우승팀이 한국시리즈에서 만납니다.';
  return bgHero('city_night',`<div class="ps-head">${compMark('ps',40)}<div><b>${D.y} 포스트시즌</b><span class="small">진출 ${n}개 구단 · ${esc(st)}</span></div></div>`,'ps-hero')+champ+seeds+`<div class="list">${L.join('')}</div>${D.tb&&D.tb.length?`<p class="small">리그 순위 결정전 · ${esc(D.tb.join(' · '))}</p>`:''}<p class="small muted">${rule}</p>`; }
function resultBody(){ return champHero()+resultBody0(); }
function champHero(){ const L=G.last; if(!L)return ''; const me=L.tid??G.user; const h=G.history.find(x=>x.y===L.y); if(!h||h.champ!==me)return ''; const n=G.history.filter(x=>x.champ===me&&x.y<=L.y).length;
  return `<div class="champ-hero">${trophyImg(96)}<div><span class="eyebrow">${L.y} 한국시리즈</span><b>${esc(tname(me))} 우승</b><span>구단 통산 ${n}번째 우승</span></div></div>`; }
function resultBody0(){
  const L=G.last; const me=L.tid??G.user; /* 결산 뒤 이직해도 성적·월별·신뢰·결산표 모두 결산한 구단 기준(검수 11-09h) */ const ps=L.ps; const f=L.fins[me]; const uo=L.order.find(o=>o.tid===me);
  const rank=L.order.findIndex(o=>o.tid===me)+1; const tr=L.trust;
  const PM=(()=>{ try{ return psMvpOf(L.y); }catch(e){ return null; } })(), psK={'와일드카드':'wc','준플레이오프':'spo','플레이오프':'po','한국시리즈':'ks'};
  const two=!!(ps&&ps.lg2&&typeof psRoundKeys==='function'), rankT=two&&typeof seasonTxt==='function'?seasonTxt(L,me,rank):rank+'위', inPs=two&&typeof psQualified==='function'?psQualified(L,me):rank<=5; /* plan stage 5: two-league seasons read the league place and the real seeds */
  const psRowK=k=>{ const s=ps[k]; if(!s)return ''; const m=PM&&PM.s[k], nm=typeof psl2Name==='function'?psl2Name({dv:ps.dv,lgN:ps.lgN},k):ROUNDK[k]; return `<div class="item" style="cursor:default"><span class="nm">${esc(nm)}</span><span class="sub">${tname(s[0])} ${s[2]}-${s[3]} ${tname(s[1])}${m?` · MVP ${esc(m.n)}`:''}</span></div>`; };
  const psRow=(label,s)=>{ if(!s)return ''; const m=PM&&PM.s[psK[label]]; return `<div class="item" style="cursor:default"><span class="nm">${label}</span><span class="sub">${tname(s[0])} ${s[2]}-${s[3]} ${tname(s[1])}${m?` · MVP ${esc(m.n)}`:''}</span></div>`; }; /* 시리즈 MVP(93_award_race) */
  return `<div class="res2"><div class="res2-a"><p>${me!==G.user?`${esc(tname(me))} · `:''}<b>${recStr(uo)} · ${(()=>{ const fr=ps?kboFinalRank({order:L.order,champ:ps.champ,runner:ps.runner},me):0; return fr&&fr!==rank?`최종 ${fr}위(정규시즌 ${rankT})`:rankT; })()}</b> · ${ps.champ===me?'한국시리즈 우승':inPs?'가을야구 진출':'가을야구 탈락'}</p>
    <div class="months">${(L.months||[]).map(x=>`<div><span>${x.m}</span><b>${x.w}-${x.l}${x.t?`-${x.t}`:''}</b></div>`).join('')}${(()=>{ const M=L.months||[]; if(!M.length)return ''; const w=sum(M.map(x=>x.w)), l=sum(M.map(x=>x.l)), t=sum(M.map(x=>x.t||0)); return `<div class="tot"><span>합계</span><b>${w}-${l}${t?`-${t}`:''}</b></div>`; })()}</div>
    <p class="small">구단주 신뢰 ${ownerTrustText(tr.before)} → <b>${ownerTrustText(tr.after)}</b> <span class="pill ${tr.delta>=0?'good':'bad'}">${tr.delta>=0?'+':''}${ownerTrustText(tr.delta)}</span></p>
    ${L.notes.map(n=>`<div class="note bad">${esc(n)}</div>`).join('')}
    ${L.awards&&awShown(L.awards,'mvp')?`<div class="eyebrow">시상</div><p class="small">${awSets(L.awards).map((S,i)=>{ const t=esc(awLgName(L.awards,i)); return `${t}MVP ${S.mvp?esc(S.mvp.name)+'('+tshort(S.mvp.t)+')':'-'} · ${t}신인왕 ${S.roy?esc(S.roy.name)+'('+tshort(S.roy.t)+')':'-'}`; }).join(' · ')} · 우리 골든글러브 ${!awShown(L.awards,'gg')?'12월 발표':awSets(L.awards).flatMap(S=>Object.values(S.gg)).filter(x=>x&&x.t===me).map(x=>esc(x.name)).join(', ')||'없음'}</p>`:''}
    ${L.goals&&L.goals.length?`<div class="eyebrow">구단주 목표 평가</div><div class="list">${L.goals.map(g=>`<div class="item" style="cursor:default"><span class="nm">${esc(g)}</span></div>`).join('')}</div>`:''}${L.pr?`<p class="small">시즌 말 팬 여론 ${L.pr.fan} · 언론 논조 ${L.pr.press}</p>`:''}
    <div class="eyebrow">포스트시즌</div><div class="list">${two?psRoundKeys(ps).map(psRowK).join(''):`${psRow('와일드카드',ps.wc)}${psRow('준플레이오프',ps.spo)}${psRow('플레이오프',ps.po)}${psRow('한국시리즈',ps.ks)}`}</div>
    <p class="small muted">포스트시즌 입장 수입 ${money(L.gate)} 중 운영비를 뺀 ${money(L.pool)}을 배당. 정규시즌 1위 20%, 나머지는 우승 50%, 준우승 24%, 플레이오프 14%, 준플레이오프 9%, 와일드카드 3%.</p>
    </div><div class="res2-b"><div class="eyebrow">결산</div>${finTable(f)}${L.mch&&L.mch.length?`<div class="eyebrow">유니폼 판매 순위</div>${merchRankHtml(L.mch.slice(0,5))}`:''}
    </div><div class="res2-c"><div class="eyebrow">시즌 리더</div><div class="list">${L.leaders.map(l=>{const p=G.players[l.id]; return `<button class="item" data-a="player" data-v="${l.id}" ${p||(G.arch&&G.arch[l.id])?'':'disabled'}><span class="nm">${l.k} · ${esc(l.nm||(p?p.name:'은퇴 선수'))}</span><span class="sub">${l.t!=null&&G.teams[l.t]?tname(l.t):p&&p.team!=null?tname(p.team):''}</span><span class="rt num">${l.v}</span></button>`}).join('')}</div></div></div>`;
}
/* 결산 요약(11-20): 보유 현금 전후와 적자를 누가 메웠는지, 회수·다음 시즌 한도 축소 이유, 우승 특별 자금. 옛 결산 기록(cash0 없음)은 표만 */
function finSummary(f){ if(!f||f.cash0==null)return ''; const L=[], sup=f.support||0;
  const op=f.opsClose;
  if(op){
    L.push(`정기 수입 · 예산 편성 때 ${money(op.base)} → 실제 ${money(op.actual)}`);
    if(op.used>0)L.push(`추가 운영 예산 사용·전용 ${money(op.used)} · 실제 수입 증가로 충당 ${money(op.earned)}${op.short?` · 부족 ${money(op.short)} (위 현금에 반영됨)`:''}`);
  }
  const relief=sum((f.inc||[]).filter(x=>/부채 정리/.test(x[0])).map(x=>x[1]));
  const investment=(f.inc||[]).some(x=>x[0]==='투자사 증자(부채 정리)');
  const cover=Math.max(0,sup-(investment?0:relief));
  const gap=Math.max(0,cover+relief+(f.capital||0)-(f.net||0)-(f.back||0)), own=Math.max(0,gap-cover);
  if(gap>0)L.push(`운영 적자 ${money(gap)} 중 구단 부담 ${money(own)}${f.supCap||cover?` · 모기업 보전 ${money(cover)}(${cover>(f.supCap||0)?'긴급 지원 포함 · ':''}기본 한도 ${money(f.supCap||0)})`:''}`);
  if(relief>0)L.push(`기존 부채 정리 등 추가 ${investment?'투자사 출자':'모기업 지원'} ${money(relief)}`);
  if(f.postEar>0)L.push(`포스팅 보강 자금 ${money(f.postEar)}만큼 유보금 상한을 높였습니다. 수입을 받은 해에는 전액, 다음 해에는 절반을 보호합니다.`);
  if(f.sweep>0)L.push(`모기업 유보금 회수 ${money(f.sweep)}(쓰지 않고 쌓인 현금이 상한을 넘은 몫)`);
  if(f.back>0)L.push(`흑자 조정 ${money(f.back)}(흑자가 난 만큼 모기업 광고·후원을 덜 집행)`);
  const C=f.cutN; if(C&&C.amt>0)L.push(`다음 시즌 지원 한도 ${money(C.amt)} 축소: 보유 현금${f.ear>0?'(우승 특별 자금 제외)':''} ${money(C.basis)}이 기준 ${money(C.th)}을 넘었습니다${C.self>0?`. 올해 구단 현금으로 적자를 메운 ${money(C.self)}만큼 덜 줄였습니다`:''}`);
  else if(C&&C.raw>0)L.push(`올해 구단 현금으로 적자를 메워 다음 시즌 지원 한도는 줄이지 않습니다`);
  if(f.supB>0)L.push(`재정 성과: 영업 흑자의 30%인 ${money(f.supB)}만큼 다음 시즌 모기업 지원 한도 증액`);
  const F=f.champF; if(F&&F.amt>0)L.push(`우승 포상 FA 특별 자금 ${money(F.amt)}${F.open?`(이번 겨울 FA(우리 구단 출신 재계약 포함)와 계약하지 않으면 2월 1일에 절반 ${money(F.half)} 반환)`:'(FA 영입에 사용)'}`);
  return `<p class="fin-sum">보유 현금 ${money(f.cash0)} → <b>${money(f.cash)}</b></p>${L.length?`<ul class="fin-why small">${L.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}`; }
/* investor dividend lines (cafe 12-04 indieDivCalc): the whole calculation, also when it is zero. Old records (before 12-04) keep the old one-line label */
function finDivTxt(D){ const m=v=>v<0?'-'+money(-v):money(v); return `결산 뒤 현금 ${m(D.avail)} − 운영 준비금 ${money(D.res)}(다음 시즌 기본 운영비의 ${Math.round(INDIE_RES_K*100)}% ${money(D.ops)} + 캠프 ${money(D.camp)}${D.hold?` + 지급 예정 ${money(D.hold)}`:''}) = 넘는 돈 ${money(D.ex)} × ${Math.round(D.rate*100)}%${D.capped?` → 올해 영업 이익 ${money(D.prof)} 한도`:''} = ${money(D.div)}`; }
function finDivRows(f){ const D=f.divI; if(!D)return f.div?`<dt>투자사 배당(${money(INDIE_DIV_T)} 초과분의 ${Math.round(INDIE_DIV_R*100)}%)</dt><dd>${money(f.div)}</dd>`:'';
  return `<dt>투자사 배당</dt><dd>${money(D.div)}</dd><dt class="small muted">배당 계산</dt><dd class="small muted">${finDivTxt(D)}</dd>`; }
function finTable(f){
  return finSummary(f)+`<dl class="kv">${f.inc.map(x=>`<dt>${x[0]}</dt><dd>+${money(x[1])}</dd>`).join('')}${f.exp.map(x=>`<dt>${x[0]}</dt><dd>-${money(x[1])}</dd>`).join('')}
    <dt class="tot">순이익</dt><dd class="tot" style="color:${f.net>=0?'var(--good)':'var(--bad)'}">${f.net>=0?'+':''}${money(f.net)}</dd>${f.selfC?`<dt>적자 자체 충당(보유 현금)</dt><dd>${money(f.selfC)}</dd>`:''}${finDivRows(f)}
    <dt>관중</dt><dd>${Math.round(f.att/1e4)}만 명</dd>${f.supCap?`<dt>모기업 적자 보전 한도</dt><dd>${money(f.supCap)}${f.supCut?` <span class="small muted">(쌓인 현금 때문에 ${money(f.supCut)} 줄어든 한도)</span>`:''}</dd>`:''}<dt>시즌 후 보유 현금</dt><dd>${money(f.cash)}</dd></dl>${f.div||f.sweep||(f.exp||[]).some(x=>/조정|배당|회수/.test(x[0]))?`<p class="small muted">${FIN_RET_NOTE}</p>`:''}`;
}
/* 국내 선수 연봉 협상 표: 직전 성적 → 구단 산정안 → 선수 요구 → 단장 제시 */
function salTalkView(ended,order,risk){ salTalkInit(); const C=G.contract; const wk=Math.floor(G.day/7);
  const rank={open:0,arb:1,ok:2};
  const L=ended.map(p=>({p,n:C.neg[p.id],b:salBasis(p),pay:salNext(p)})).filter(x=>x.n);
  L.sort((a,b)=>{
    const group=rank[a.n.st]-rank[b.n.st];
    if(group)return group;
    if(order==='war')return Number(!!b.b.h)-Number(!!a.b.h)||b.b.war-a.b.war;
    if(order==='raise')return (b.pay-b.p.sal)-(a.pay-a.p.sal);
    return (b.n.ask-b.n.off)-(a.n.ask-a.n.off);
  });
  const row=({p,n,b,pay})=>{ const d=pay-p.sal; const lock=n.wk===wk;
    const label=n.st==='ok'?'합의액':n.st==='arb'?'조정 구단안':n.cur==null?'구단 산정안':'제시액';
    const growth=d?`${d>0?'+':''}${money(d)} (${d>0?'+':''}${p.sal?Math.round(d/p.sal*100):0}%)`:'동결';
    const mid=round5((Math.max(n.cur??n.off,n.off)+n.ask)/2);
    const pfa=preFA(p),pc=pfa?preFAComp(p,pay):null,prem=pfa?preFAPremium(p,n.off):0;
    if(pc&&p.salCompCap?.y===sponSeason()){
      const base=Math.min(pay,p.salCompCap.a);
      pc.cash=Math.round(base*COMP[pc.g].cash);
      pc.withP=Math.round(base*COMP[pc.g].withP);
    }
    const st=n.mil?`<span class="pill">입대 · 연봉 동결 ${money(p.newSal)}</span>`:n.st==='ok'?`<span class="pill good">합의 ${money(p.newSal)}</span>`:n.st==='arb'?`<span class="pill warn">연봉조정 · 구단 ${money(n.arb.club)} / 선수 ${money(n.arb.player)}</span>`:n.cur==null?'<span class="pill">미제시</span>':`<span class="pill bad">미합의 · 요구 ${money(n.ask)}</span>`;
    const acts=n.st==='open'?(lock?`<span class="small muted">이번 주 협상 끝</span><button class="btn small primary" data-a="salOff" data-v="${p.id}:${n.ask}">요구 수용 ${money(n.ask)}</button>`:`${n.cur==null?`<button class="btn small" data-a="salOff" data-v="${p.id}:${n.off}">산정안 ${money(n.off)}</button>`:''}${n.ask>(n.cur??n.off)&&mid<n.ask?`<button class="btn small" data-a="salOff" data-v="${p.id}:${mid}">중간안 ${money(mid)}</button>`:''}<button class="btn small primary" data-a="salOff" data-v="${p.id}:${n.ask}">요구 수용 ${money(n.ask)}</button>${pfa&&prem>n.ask?`<button class="btn small" data-a="salOff" data-v="${p.id}:${prem}">예비 FA 대우 ${money(prem)}</button>`:''}`)
      :n.st==='arb'?`<button class="btn small primary" data-a="salArbAccept" data-v="${p.id}">선수안 수용 ${money(n.arb.player)}</button>`:'';
    const adjust=n.st==='open'&&!lock?`<button type="button" class="btn small" data-a="ngtOpen" data-v="sal:${p.id}" aria-label="${esc(p.name)} 연봉 금액 조정">금액 조정</button>`:'';
    const warn=risk.has(p.id);
    const score=b.h?`WAR ${b.war.toFixed(1)}`:'1군 기록 없음';
    const card=`<div class="salr"${order==='all'?` data-renew-player="${p.id}"`:''}><div class="salr-h"><button class="lnk" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b></button>${potChipP(p)}<span class="small muted">${posLabel(p)} · ${p.age}세 · ${p.svc}년차${(p.svc||0)>=ARB_SVC&&!(dobj(G.day).m<=3&&G.day>KD(1,10))?' · 조정 신청 가능':''} · ${hasAgent(p)?`협상 ${esc(agentOf(p).name)} 에이전트`:'본인 협상'}</span>${pfa?'<span class="pill acc">예비 FA</span>':''}${st}</div>
      ${pfa?`<p class="small salr-fa">다음 시즌 뒤 FA입니다. 지금 연봉 순위로는 ${pc.g}등급 예상. 지금 기준으로 다른 구단이 데려갈 때 보상금 ${pc.withP?`${money(pc.withP)}+선수 1명 또는 `:''}${money(pc.cash)}을 받습니다. 선수 요구액을 초과해 올려 준 금액은 보상금에 포함되지 않습니다.</p>`:''}
      <div class="salr-b"><span><i>직전 시즌</i><b>${b.h?(()=>{ const t=statLine(b.h,p); return /WAR/.test(t)?t:`${t} · WAR ${b.war.toFixed(1)}`; })():'1군 기록 없음'}</b><em>${b.band}</em></span><span><i>기존 연봉 → ${label}</i><b class="num">${money(p.sal)} → ${money(pay)}</b><em class="${d>0?'warn':d<0?'good':''}">${growth}</em>${pay===n.off?'':`<em>구단 산정안 ${money(n.off)}</em>`}</span></div>
      <div class="row salr-a">${acts}${order==='all'?adjust:''}<button class="btn small danger" data-a="relNow" data-v="${p.id}">방출</button></div></div>`;
    if(order==='all')return card;
    return `<div class="renew-player" data-renew-player="${p.id}">
      <div class="renew-person"><button type="button" class="lnk" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b></button><small>${esc(posLabel(p))} · ${score}</small></div>
      <div class="renew-pay"><span>연봉 ${money(p.sal)} → <b>${money(pay)}</b></span><small class="${d>0?'warn':d<0?'good':''}">${growth}</small></div>
      <div class="renew-want"><small class="${warn?'bad':'muted'}">${warn?'거부 예상':n.st==='arb'?'조정 중':'선수 요구'}</small><b>${warn?'요구 ':''}${money(n.arb?.player??n.ask)}</b></div>
      <div class="renew-edit">${adjust||acts}</div>
      <details class="renew-more"><summary aria-label="${esc(p.name)} 협상 상세">상세</summary>${card}</details>
    </div>`;
  };
  return `<div class="salrs">${L.filter(x=>x.n.st!=='ok').map(row).join('')||'<p class="small muted">모든 국내 선수와 합의했습니다. ‘전체 확정’을 누르면 끝납니다.</p>'}</div>
    ${(()=>{ const ok=L.filter(x=>x.n.st==='ok'); return ok.length?`<details class="frule"><summary class="small">합의 완료 ${ok.length}명 · 합계 ${money(sum(ok.map(x=>x.p.newSal)))}</summary><div class="salok">${ok.map(({p,b})=>`<div class="salok-r"><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><span class="small muted">${posLabel(p)} · WAR ${b.war.toFixed(1)}</span><span class="num">${money(p.sal)} → <b>${money(p.newSal)}</b></span></div>`).join('')}</div></details>`:''; })()}`; }
function contractImportSummary(C,fEnd,f){
  // Renewal salaries already appear in budget(). Never apply the change twice.
  const stay=fEnd.filter(p=>p.team===G.user&&!C.foreignDrop.includes(p.id));
  const guaranteed=sum(stay.map(p=>p.newSal??p.sal));
  const change=guaranteed-sum(stay.map(p=>p.sal));
  const delta=change===0?'변동 없음':money(Math.abs(change))+(change>0?' 인상':' 삭감');
  const room=f.over?`${money(f.over)} 초과`:`${money(f.cap-f.tot)} 남음`;
  return `<div data-renew-budget>
    <p class="small ${f.over?'bad':''}"><b>${C.y+1}시즌 일반 외국인 ${f.n}명 / 정원 ${f.max}명 · 등록 한도 ${room}</b><br>보장액과 인센티브 ${money(f.tot)} / ${money(f.cap)} (${usdT(f.tot)} / ${usdT(f.cap)})${f.over?' · 재계약 인원을 줄이거나 조건을 낮춰야 확정됩니다.':''}</p>
    <p class="small">재계약 대상 ${stay.length}명 보장액 <b>${money(guaranteed)}</b> · 전년 대비 ${delta} (아시아쿼터 포함)<br>제시한 보장액은 연봉 지출 예상액에 이미 포함돼 있습니다. 영입 예산과 운영비는 그대로입니다.</p>
  </div>`;
}
function contractView(desk=false){
  const C=G.contract;
  const ended=C.ended.map(id=>G.players[id]).filter(Boolean).sort((a,b)=>b.newSal-a.newSal);
  const fEnd=C.foreignEnd.map(id=>G.players[id]).filter(Boolean);
  const registration=fEnd.length?fReCapInfo():null;
  salTalkInit();
  const raise=sum(ended.map(p=>salNext(p)-p.sal));
  const open=ended.filter(p=>C.neg[p.id]?.st==='open');
  const fresh=open.filter(p=>C.neg[p.id].cur==null);
  const risk=new Set((confirmPreview()?.hold||[]).map(x=>x.p.id));
  const views=[['war','성적순'],['raise','인상액순'],...(fEnd.length?[['foreign','외국인 '+fEnd.length]]:[]),['all','전체']];
  const order=!ended.length?'foreign':UI.salListOrder==='risk'&&risk.size?'risk':views.some(([k])=>k===UI.salListOrder)?UI.salListOrder:'war';
  const focused=order!=='all'&&order!=='foreign';
  const left=signFunds(G.user),moneyLeft=left<0?money(-left)+' 부족':money(left);
  const funds=`<span class="renew-funds" data-contract-funds>이적자금 <b class="${left<0?'bad':'good'}">${moneyLeft}</b> · 연봉 증감 ${raise>0?'+':''}${money(raise)}</span>`;
  const tab=(k,l)=>`<button type="button" data-a="salListOrder" data-v="${k}" aria-pressed="${order===k}" class="${order===k?'on':''}${k==='risk'?' warn':''}">${l}</button>`;
  const tools=`<div class="renew-tools">
    ${ended.length?`<div class="chips" role="group" aria-label="연봉 협상 보기" data-renew-orders>${views.map(([k,l])=>tab(k,l)).join('')}</div>`:''}
    <div class="renew-buttons">
      ${risk.size?tab('risk','거부 예상 '+risk.size+'명'):''}
      ${fresh.length&&order!=='foreign'&&order!=='risk'?`<button class="btn small" data-a="salOffAll" title="미제시 국내 선수 ${fresh.length}명에게 각자의 구단 산정안을 제시합니다">산정안 ${fresh.length}명 제시</button>`:''}
      <button class="btn small primary" data-a="confirmContracts">전체 확정</button>
    </div></div>`;
  const guide=`<details class="frule renew-help"><summary>산정 기준·일정</summary><div class="small">
      <div class="lim-line">${limChip(limDl(limWinter(1,10),{l:'연봉조정 신청 마감'}))}${limChip(limDl(limWinter(1,31),{l:'연봉 계약 마감'}))}</div>
      <p>국내 연봉 ${money(payYear(G.user,sponSeason()))}을 이적자금에서 미리 뺐습니다. 미합의 선수는 1월 31일에 구단의 최종 제시액으로 계약합니다. 요구액과 차이가 크면 사인을 거부해 훈련과 경기에 나갈 수 없습니다.</p>
      <p><b>구단 산정안</b>은 기존 연봉과 직전 시즌 기여도(WAR)를 바탕으로 정합니다. 타자 120타석, 투수 25이닝 미만이면 2군 성적도 반영합니다. 연차와 나이, 포지션에 따라 같은 성적이어도 금액이 달라집니다.</p>
      <p>기본 인상 폭은 WAR 1일 때 최대 40%, 2일 때 80%, 3일 때 120%입니다. 연차별 한도와 우승 프리미엄 등도 적용합니다. 보류 선수의 감액 한도는 기존 연봉 1억 미만 ${Math.round(salCutRate(50)*100)}%, 1억 이상 2억 미만 ${Math.round(salCutRate(100)*100)}%, 2억 이상 ${Math.round(salCutRate(200)*100)}%입니다. FA·다년계약 만료 직후에는 시장가를 기준으로 다시 산정할 수 있습니다.</p>
      <p><b>금액 조정</b>에서 선수별로 제시액을 바꿀 수 있습니다. 이미 예산에 반영된 금액과의 차이만큼 이적자금이 바뀝니다. 일괄 제시는 아직 제시하지 않은 선수에게 각자의 구단 산정안을 보냅니다.</p>
      <p>선수마다 요구액이 다릅니다. 협상은 주 1회 가능하며 요구액 수용은 바로 할 수 있습니다. 1월 10일까지 합의하지 못한 ${ARB_SVC}년차 이상 선수는 연봉조정을 신청할 수 있습니다. 1월 20일에 구단안과 선수안 중 하나로 결정됩니다.</p></div></details>`;
  const body=`${UI.ctMsg?`<div class="note ${/넘습니다|거절/.test(UI.ctMsg)?'bad':''}">${esc(UI.ctMsg)}</div>`:''}
    ${order==='risk'?'<p class="small warn">지금 확정하면 사인을 거부할 선수입니다. 제시액과 요구액을 비교해 보세요.</p>':''}
    ${!focused&&fEnd.length?`<div class="eyebrow">외국인 재계약</div>${contractImportSummary(C,fEnd,registration)}<details class="frule"><summary class="small">외국인 재계약 규칙(요구액·보류권)</summary><p class="small muted">잘한 선수는 더 달라고 합니다(최대 1.7배). 일반 외국인 재계약에는 신규 계약의 개인 상한이 없습니다. 최대 ${registration.max}명의 보장액과 인센티브 합계는 ${usdT(registration.cap)} 이내여야 합니다. 우리가 재계약을 제안한 외국인은 국내 다른 구단과 협상할 수 없어서, 경쟁 상대는 해외 제안뿐입니다. 제안은 세 번까지이고 끝내 거절하면 선수는 해외로 떠나며 5년 동안 국내 다른 구단에 갈 수 없습니다. 재계약하지 않을 때 보류명단에서 빼 주면 자유계약이 되어 다른 구단이 데려갈 수 있습니다.</p></details><div class="list fre-l">${fEnd.map(p=>{const drop=C.foreignDrop.includes(p.id); return `<div class="item fre-i" style="cursor:default"><button class="nm lnk" data-a="player" data-v="${p.id}">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세</span></button><span class="sub">${statLine(curLine(p),p)}</span><span class="rt"><span class="num">${money(p.sal)} → <b>${money(p.newSal)}</b></span><br>${(()=>{ const N=(C.fre||{})[p.id]; return !drop&&!(N&&N.ok)?`<span class="small ${fReIdleOut(p)?'bad':'muted'}">그냥 두면: ${fReIdleOut(p)?'해외 제안이 더 좋아 떠납니다':`요구액 ${money(p.newSal)}으로 재계약`}</span><br><button class="btn small primary" data-a="foRe" data-v="${p.id}">재계약 협상</button> `:N&&N.ok?`<span class="pill good">합의${p.fInc?` · 인센티브 ${usdT(p.fInc)}`:''}</span> `:''; })()}${p.fleft?'<span class="pill bad">떠남 · 보류권 유지</span>':`<button class="btn small ${drop?'':'danger'}" data-a="fdrop" data-v="${p.id}">${drop?'재계약 제의로 변경':'재계약 안 함'}</button>${drop?` <button class="btn small" data-a="ffree" data-v="${p.id}">${(C.fFree||[]).includes(p.id)?'보류명단 제외(자유계약)':'보류권 유지(재계약 의사 통보·5년 묶음)'}</button>`:''}`}</span></div>`}).join('')}</div>`:''}
    ${order==='foreign'?'':salTalkView(order==='risk'?ended.filter(p=>risk.has(p.id)):ended,order,risk)}`;
  const count=`미합의 ${open.length}명 · 1/31 마감`;
  if(desk)return tfBox('tf-sal','연봉 협상',count,`${tools}<div class="tf-scroll" data-renew-list>${body}</div>`,`${funds}${guide}`);
  return `<section class="card hero renew-phone" data-k="연봉협상">
    <div class="eyebrow">연봉 협상 · ${count}</div>
    <div class="renew-info">${funds}${guide}</div>
    ${tools}<div data-renew-list>${body}</div></section>`;
}

/* 진행 설정: 스페이스바·계속 버튼으로 진행할 때 확인 창 */
/* hiI() escapes its text, so tooltips take plain text only (no gl()/badge() HTML): the difficulty line above uses the bare term. */
/* Stop rows: data-hgrp keeps one tooltip per row (mergeHints would fold them into one per card). The i button stays inside the label: the global tooltip click handler (23_trade_compare.js) calls preventDefault+stopPropagation in capture, so the checkbox does not toggle. Tooltip no longer repeats the visible '기본 꺼짐'. */
/* 진행 멈춤 조건(위임과 별개): 어떤 소식에서 진행을 멈출지 고른다. 끈 분류는 소식함에만 남고, 결정은 기한이 지나면 기본안으로 처리된다 */
function stopCard(){ const S=G.stopCfg||{}; return `<section class="card" id="stopCard"><h2 class="sec">진행 멈춤</h2><p class="small muted tipme">'진행하기'를 눌렀을 때 어떤 소식에서 멈출지 고릅니다. 업무 위임(누가 처리하나)과는 따로입니다. 끈 분류는 소식함에 중요 표시로 남고 진행만 멈추지 않습니다. 그 안의 결정은 기한이 지나면 적힌 기본안으로 처리됩니다.</p>
  <div class="stop-l">${STOP_CATS.map(([k,l,d])=>{ const lock=k==='must'; const on=lock||(S[k]!=null?!!S[k]:STOP_DEF[k]); return `<label class="chk stop-r${lock?' lock':''}" data-hgrp="1"><input type="checkbox" ${lock?'checked disabled':`data-a="stopTg" data-v="${k}" ${on?'checked':''}`}> <b>${l}</b> ${hiI(d)}${lock||STOP_DEF[k]?'':' <span class="small muted">기본 꺼짐</span>'}</label>`+(k==='inj'?`<label class="chk stop-r" data-hgrp="1"><input type="checkbox" data-a="injDelegTg" ${G.injDeleg===true?'checked':''}> <b>부상 처리는 팀닥터에게 맡기기</b> ${hiI('기본 치료안을 즉시 적용하고 부상과 복귀를 주간 소식 한 통으로 알려 드립니다. 개별 소식은 소식함의 전체 탭과 의무 화면에서 볼 수 있습니다.')} <span class="small muted">기본 꺼짐</span></label>`:''); }).join('')}</div></section>`; }
/* owner 12-12: 다른 구단 단장 제의 받기 (engine 07_gm_career jobMuted). Required condition (unemployed still get offers) stays in the body text */
function jobOfferCfgCard(){ const off=!!G.noJobOffer; return `<section class="card" id="jobOfferCfg"><h2 class="sec">다른 구단 단장 제의 받기</h2><div class="chips">${[['1','받기 (기본)'],['0','받지 않기']].map(([v,l])=>`<button data-a="jobOfferCfg" data-v="${v}" class="${(off?'0':'1')===v?'on':''}" aria-pressed="${(off?'0':'1')===v}">${l}</button>`).join('')}</div><p class="small tipme">받지 않기로 두면 단장으로 일하는 동안 다른 구단의 단장직 제의가 오지 않습니다. 이미 온 제의는 기한까지 답할 수 있습니다. 경질·구단주 신뢰는 그대로이며, 야인이 되면 이 설정과 상관없이 제의를 받습니다.</p></section>`; }
function advSetCard(){ const on=!!G.advAsk; return `<section class="card"><div class="row between"><h2 class="sec">진행 방식</h2><button class="btn small" data-a="advAskTog">${on?'묻지 않기':'매번 묻기'}</button></div><p class="small muted keep">${on?'매번 확인 창':'남은 결정·중요 소식이 있을 때만 알림'} ${hiI(on?'진행할 때마다 어디까지 갈지 확인 창을 띄웁니다.':'남은 결정·트레이드 제안·읽지 않은 중요 소식이 있으면 진행 전에 알려 줍니다. 없으면 바로 진행합니다.')}</p>${advSpeedControl()}</section>`; }

/* 신인 지명권 얹기(KBO 2020~): 다음 드래프트와 그다음 드래프트 지명권(카페 11-18), 선수와 맞바꿀 때만. 연도별로 나눠 보이고, 고른 지명권은 '(구단) 연도 N라운드'로 적는다 */
function pkRow(tr){ if(G.draft&&!G.draft.done)return ''; const P=pkNorm(tr.pk);
  const chip=(side,k,on)=>{ const {rd,o}=pkParse(k); const own=side==='give'?G.user:tr.tid; const N=pkDispNo(k); return `<button data-a="pkT" data-v="${side}:${k}" class="${on?'on':''}" title="${esc(pkName(k)+' · '+N.why)}">${rd}R${o!==own?`(${esc(tshort(o))})`:''} <span class="pk-no${N.fixed?'':' muted'}">${N.fixed?'':'~'}${N.n}번</span></button>`; }; /* 카페 11-20 23152152: 상대 지명권이 몇 번째 순번인지 보이게(확정이면 그 순번, 아니면 예상 ~N번) */
  const rows=(side,tid)=>{ const H=pkHeldF(tid); return pkYears().map(y=>{ const L=H.filter(k=>pkParse(k).y===y); return `<div class="pk-y"><span class="small muted">${y}</span><div class="chips">${L.map(k=>chip(side,k,P[side].includes(k))).join('')||'<span class="small muted">없음</span>'}</div></div>`; }).join(''); };
  /* owner 11-27: 지명권 버튼을 펼침 메뉴로 접어 둔다(고른 게 있으면 열린 채, 연 상태는 UI.pkOpen에 기억) */
  const box=(side,lb,tid)=>{ const O=UI.pkOpen||(UI.pkOpen={}), n=P[side].length, open=O[side]!=null?O[side]:n>0; return `<details class="pk-box"${open?' open':''} ontoggle="(UI.pkOpen||(UI.pkOpen={}))['${side}']=this.open"><summary><span>${lb}</span><span class="small muted">${n?n+'장 고름':'펼쳐서 고르기'}</span></summary>${rows(side,tid)}</details>`; };
  const sel=[...P.give.map(k=>'보냄 '+pkName(k)),...P.get.map(k=>'받음 '+pkName(k))];
  return `<div class="tcash"><span class="small">신인 지명권 · ${pkYears().join('·')} 드래프트</span>
    ${box('give','우리 지명권 보내기',G.user)}
    ${box('get','상대 지명권 받기',tr.tid)}
    ${sel.length?`<div class="small"><b>고른 지명권</b> ${esc(sel.join(' · '))}</div>`:''}
    <span class="small muted">리그 규약: 다음 드래프트와 그다음 드래프트 지명권까지 주고받을 수 있고(그다음 드래프트 자기 지명권은 구단당 ${PK_FUT_OUT}장까지), 지명권은 선수와 맞바꿀 때만 넘길 수 있습니다. 넘겨받은 지명권은 원래 구단 순번에 씁니다. 상위 순번일수록, 리빌딩 구단일수록 지명권을 높게 치고, 먼 해 지명권은 순번과 후보를 아직 몰라 낮게 칩니다.</span></div>`; }
