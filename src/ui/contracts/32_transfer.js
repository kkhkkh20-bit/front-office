/* 관찰 소문(사용자 11-17): 다른 구단 스카우트가 3주 넘게 지켜본 후보. AI 관찰도 우리 관찰도 같은 규칙으로 몸값에 실린다 */
const fRumPill=p=>{ const n=fRumorN(p,G.user); return n?`<span class="pill warn" title="다른 구단 스카우트가 3주 넘게 지켜본 후보입니다(${n}개 구단). 관심이 몰리면 요구액과 경쟁 제시액이 오릅니다. 우리 관찰도 3주가 넘으면 다른 구단에 같은 소문이 납니다.">다른 구단 관심(관찰 ${n})</span>`:''; };
/* 외국인 후보 카드의 계약 불가 사유를 짧게: 자리 없음 / 포지션 / 총액 한도 / 기간 */
function fErrShort(e){ e=e||''; return /한국행을 생각하지 않/.test(e)?'한국행 거절':/보장 계약|계약 해제|바이아웃|무상 방출/.test(e)?'원 구단 계약 남음':/검토 기간이 아닙니다|검토 기한/.test(e)?'원 구단 검토 대기':/소속이 바뀌|계약이 바뀌|기회가 끝/.test(e)?'조건 바뀜 · 다시 확인':/확인할 수 없어/.test(e)?'계약 상태 미확인':/[0-9]명까지입니다|1명까지/.test(e)?'자리 없음 · 방출 필요':/모두 (투수|타자)/.test(e)?'투수·타자 한쪽만 3명 불가':/총액/.test(e)?'총액 한도 초과':/기간/.test(e)?'영입 기간 아님':/선수단이/.test(e)?`선수단 ${ROSTER_MAX}명 꽉 참`:/보류권/.test(e)?'다른 구단 보류권':/연봉은/.test(e)?'연봉 상한 초과':/교체/.test(e)?'교체 소진':'계약 불가'; } /* 사용자 제보 11-14: 선수단이 꽉 차 막혔는데 이유 없이 '계약 불가'만 보임. cafe 11-29: overseas-contract reasons (MLB-track prospect, guaranteed deal, review window) were all '계약 불가'; checked before /기간/ because '검토 기간' also matches it */
function foFullNote(){ if(G.unemp)return ''; const n=rosterN(G.user)-(foreignOf(G.user).length-fStayOf(G.user).length); return n>=ROSTER_MAX?`<p class="small bad">선수단이 ${ROSTER_MAX}명이라 외국인 선수를 더 등록할 수 없습니다. 방출하거나 육성선수로 돌려 자리를 비우세요.</p>`:''; }
/* ---------- 영입·계약 ---------- */
function transferView(){
  const s=curSub('transfer');
  const focus=s==='draft'&&draftFocusOn(); /* 카페 11-19 드래프트 집중 모드: 하위 탭 줄 대신 '← 영입·계약' 한 줄 */
  return (focus?(fmOn()?'':draftFocusBar()):subTabs('transfer')+(s==='draft'?draftFocusEnter():''))+({foreign:foreignView,fa:faCenter,free:freeWorkspace,tryout:tryView,contract:contractPage,agents:agentsView,draft:draftPage,kbo:kboView,moves:movesView}[s]||faCenter)();
}
/* 외국인 후보 조사 단계: 추정 범위와 함께 한 칸에 */
function fsPill(p,rp,f){ f=f||fScout(p,rp); return `<span class="pill fsp ${f.cls}" title="${esc(f.d+' 근거: '+f.why.join(', '))}">${f.l}</span>`; } /* 예상·범위는 카드 왼쪽 숫자에, 여기는 조사 단계만 */
/* cafe 12-02: arrival decline risk for 30+ overseas veterans (band only, the draw is hidden until signing) */
/* adaptation pill for candidate rows: scout-known worry, or 'unknown' when scouts have not read it yet (cafe report 12-11). The public flaw tag already says '적응 우려', so no second pill then */
function fAdaptPill(p,rp){ if(!p||!p.foreign||p.team!=null||p.flaw==='adapt')return ''; const a=fAdaptView(p,rp); if(!a.known)return '<span class="pill fadp" title="스카우트가 아직 한국 생활·리그 적응을 파악하지 못했습니다. 관찰 명단에 올려 조사가 쌓이면 보고서에 나옵니다.">적응 미확인</span>'; return a.worry?'<span class="pill bad fadp" title="스카우트 보고: 한국 생활 적응이 변수입니다. 첫 두 달 성적이 기대보다 낮을 수 있습니다.">적응 우려</span>':''; }
function aRiskPill(p){ const a=typeof aRiskLv==='function'?aRiskLv(p):null; if(!a)return ''; const L={high:['노쇠 위험 큼','bad'],mid:['노쇠 위험','warn'],low:['노쇠 위험 작음','']}[a.lv]; return `<span class="pill ${L[1]}" data-tip="${esc(aRiskTxt(p))}">${L[0]}</span>`; }
function netPill(r){ const lv=intlLv(r); return `<span class="pill net${lv}" title="${esc(INET[lv].d)}">${IREG[r].l} · ${INET[lv].l}</span>`; }
function foreignView(){
  const fs=fStayOf(G.user); const yb=fs.filter(p=>p.foreign==='용병'); const as=fs.filter(p=>p.foreign==='아시아'); const {tot,cap:capT}=fgnSlots();
  const per=period(); const mid=per==='season'; const open=foreignOpen();
  const ff=Object.assign({t:'yb',r:'all',s:'rk'},UI.ff||{}); const asia=ff.t==='asia'; const kind=asia?'아시아':'용병', used=fReplUsed(G.user,kind), max=fReplMax(kind);
  const regs=Object.keys(IREG).filter(r=>IREG[r].asia===asia);
  let market=(G.fmarket||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&fKnows(G.user,p)&&(p.foreign==='아시아')===asia)
    .filter(p=>ff.r==='all'||(ff.r==='p'?p.isP:ff.r==='b'?!p.isP:ff.r==='mine'?fMineFind(p):origOf(p)===ff.r)).filter(p=>fFocusMatch(p,ff.pp||'all'))
    .map(p=>{ const rp=scoutReport(p); return {p,rp,fs:fScout(p,rp)}; });
  market.sort(fSortBy(ff.s)); { const key=[ff.t,ff.r,ff.s,ff.pp||'all',G.day].join('|'), O=UI.fmOrd&&UI.fmOrd.k===key?UI.fmOrd.ids:null; if(O){ const ix=new Map(O.map((id,i)=>[id,i])), at=x=>ix.has(x.p.id)?ix.get(x.p.id):1e9; market.sort((a,b)=>at(a)-at(b)); } UI.fmOrd={k:key,ids:market.map(x=>x.p.id)}; } /* 계약·관찰 뒤에도 같은 날 같은 조건이면 순서를 그대로(플레이테스트 4 #12) */ /* 고른 기준 하나로만 줄 세운다. 우리 발굴 후보는 '우리 발굴' 칩으로 따로 본다 */
  const tabs=`<div class="seg fr-ty"><button data-a="ffset" data-v="t:yb" class="${!asia?'on':''}">외국인 선수 ${yb.length}/${fMaxYB(G.user)}</button><button data-a="ffset" data-v="t:asia" class="${asia?'on':''}">아시아쿼터 ${as.length}/${asiaMax()}</button></div>`;
  const renewalBonus=capT-fTotCap()-(fNewBonus(G.user)?100*USD:0); const pct=Math.min(100,tot/capT*100);
  const step=usdT(Math.round(10*USD*fEcoK())),limit=fMaxYB(G.user);
  const ruleTip=asia?`아시아쿼터 ${asiaMax()}명은 일반 외국인 ${limit}명과 총액 한도에서 제외됩니다. 시즌 중 교체는 별도로 ${fReplMax('아시아')}회까지입니다. 신규 계약은 ${usdT(asiaCap())}(${money(asiaCap())})까지입니다. 재계약 상한은 국내 연차당 ${step}씩 올라가며 직전 연봉에 ${step}를 더한 금액까지도 제안할 수 있습니다.`:
    `신규 계약은 보장액과 인센티브 등 총액이 1인 ${usdT(fNewCap())}까지입니다. 일반 외국인 ${limit}명의 총액 한도는 현재 ${usdT(capT)}입니다. 기본 한도 ${usdT(fTotCap())}에 재계약 연차당 ${step}가 더해집니다(현재 가산액 ${usdT(renewalBonus)}). 신생 구단은 1군 첫 ${EXP_GRACE}시즌 동안 정원 4명과 한도 ${usdT(100*USD)} 추가 혜택을 받습니다. 모두 투수나 모두 타자로 채울 수 없습니다. 일반 외국인 재계약에는 신규 계약의 개인 상한이 없습니다. 원소속 구단의 재계약 제의를 거절하면 원소속 구단의 동의 없이 5년 동안 국내 다른 구단에 입단할 수 없습니다.`;
  const rule=asia
    ?`<dl class="tsum"><div><dt>아시아쿼터</dt><dd class="num" style="color:${as.length?'var(--good)':'var(--warn)'}">${as.length} / ${asiaMax()}</dd></div><div><dt>연봉 상한</dt><dd class="num">신규 ${usdT(asiaCap())} · 재계약 연차당 +${step}</dd></div><div><dt>대상</dt><dd>일본·대만·호주</dd></div></dl>
      <p class="small muted">아시아쿼터 규정 ${hiI(ruleTip)}</p>`
    :`<dl class="tsum"><div><dt>외국인</dt><dd class="num" style="color:${yb.length<fMaxYB(G.user)?'var(--warn)':'var(--good)'}">${yb.length} / ${fMaxYB(G.user)}</dd></div><div><dt>투수 · 타자</dt><dd class="num">${yb.filter(p=>p.isP).length} · ${yb.filter(p=>!p.isP).length}</dd></div><div style="grid-column:1/-1"><dt>총액 / 한도</dt><dd class="num">${foTotalSummary(tot,capT)}</dd></div></dl>
      <div class="bar"><i class="${tot>capT?'over':''}" style="width:${pct}%"></i></div>
      <p class="small muted">외국인 선수 규정 ${hiI(ruleTip)}</p>${(()=>{ const L=(G.fRes||[]).filter(x=>x.until>=G.year); return L.length?`<details class="frule"><summary class="small">보류권으로 묶인 외국인 ${L.length}명</summary><ul class="small muted">${L.slice(0,12).map(x=>`<li>${esc(x.name)}(${esc(x.nat||'')} ${esc(x.pos)}) · ${esc(tshort(x.tid))} 보류 · ${x.until}년까지</li>`).join('')}</ul></details>`:''; })()}`;
  const summary=`<section class="card">${rule}
    <p class="small muted">${mid?`${asia?'아시아쿼터':'일반 외국인'} 시즌 중 교체 ${used}/${max}회 · 연봉은 남은 경기 비율만큼. `:''}${open?'후보는 매달 1일 일부 교체 · 8월 15일 이후 영입 불가':'<b>영입 기간 아님</b> (12월~8월 15일)'}</p>
    <div class="netrow">${regs.map(netPill).join('')}<button class="tc-i" data-a="itab" data-v="fview:net">해외 스카우트망 관리</button></div>
    ${(()=>{ const x=foBudgetView(); if(!x.total)return ''; return `<p class="small" data-foreign-reserve><b>외국인 배정 예산</b> ${money(x.total)} 중 보장액 ${money(x.used)} · ${x.over?'배정 초과 '+money(x.over):'남은 배정 '+money(x.left)} <button type="button" class="hi-i" data-tip="${esc(foBudgetExplain())}">i</button></p>`; })()}
    ${UI.fmsg2?`<div class="note bad">${esc(UI.fmsg2)}</div>`:''}</section>`;
  const mine=(asia?as:yb).map(p=>{ const terms=foRosterTerms(p); return pcard(p,{sub:`${uiCountry(p.nat||'미상')} · ${p.age}세 · ${hand(p)}`,tags:p.fy===G.year||p.fy===G.year+1?'<span class="pill">리그 첫 시즌</span>':'',foot:`<b class="num" data-registered>${usdT(terms.total)}</b><span>${terms.label}</span><button class="tc-i" data-a="player" data-v="${p.id}">상세</button><button class="tc-i" data-a="relNow" data-v="${p.id}">방출</button>`}); }).join('');
  const cards=market.map(({p,rp,fs})=>{ const est=fs.mid!=null?{v:fs.mid,raw:fs.raw,lo:fs.lo,hi:fs.hi}:null; const err=open?foListErr(p):'영입 기간이 아닙니다.'; const repl=mid&&fReplLeft(G.user,p.foreign)<=0&&!foYBOk(p); const pay=mid?Math.round(p.ask*remainFrac()):p.ask;
    const srcP=p.fsrc==='scout'?((p.fknow||[]).includes(G.user)?(G.day<(p.fpub||0)?'<span class="pill good">우리 스카우트 발굴 · 아직 우리만 앎</span>':'<span class="pill">우리 발굴 · 소문 퍼짐</span>'):'<span class="pill">다른 구단 발굴 · 소문으로 앎</span>'):'<span class="pill">에이전트 제안</span>';
    const fn=fFindNote(p,rp); return pcard(p,{rp,est,stat:fn?`<span class="fnote">${esc(fn)}</span>`:'',sub:`${uiCountry(p.nat||'미상')} · ${p.age}세 · ${hand(p)} · ${bodyTxt(p)} · ${foreignMarketClub(p)}${foreignCareerSum(p)?` · <span class="foreign-career-sum">${esc(foreignCareerSum(p))}</span>`:''}`,
      tags:aqTyPill(p)+fsPill(p,rp,fs)+aRiskPill(p)+glassPill(p)+(p.isP?`<span class="pill">${isSPr(p)?'선발형':'불펜형'}</span>`:'')+(p.mlbG?`<span class="pill good" title="빅리그 통산 출전 경기 수. 콜업 경험이 많을수록 실력이 검증된 선수입니다">빅리그 ${p.mlbG}경기</span>`:'')+(G.mgrWant&&G.mgrWant.y===G.year&&G.mgrWant.tid===G.user&&G.mgrWant.mid===G.mgr[G.user]?.id&&!G.unemp&&mgrFitF(p,{want:G.mgrWant})?`<span class="pill good" title="감독이 원한 유형: ${esc(G.mgrWant.style||'')}">감독 선호</span>`:'')+srcP+foWinTag(p)+(p.flaw?`<span class="pill bad">${FFLAW[p.flaw]}</span>`:'')+fAdaptPill(p,rp)+(p.inj>.24&&rp.sd<=7.5&&p.flaw!=='inj'?'<span class="pill bad">부상 체질</span>':'')+(()=>{ const n=fInterest(p); return n>=2?`<span class="pill bad">인기 · ${n}개 구단 관심</span>`:n===1?'<span class="pill">1개 구단 관심</span>':''; })()+fRumPill(p)+(p.ask0&&p.ask>p.ask0?`<span class="pill warn">몸값 +${Math.round((p.ask/p.ask0-1)*100)}%</span>`:''),
      foot:`<b class="num">${money(p.ask)}</b><span>${Math.round(mvAdj(p.ask)/USD)}만 달러${mid?` · 실지급 ${money(pay)}`:''}</span>${err||repl?`<span class="pill bad" title="${esc(repl?'교체 횟수 소진':err)}">${repl?'교체 소진':fErrShort(err)}</span>`:''}${fBudgetTag(pay)}<span class="tc-bt">${fwatchOn(p.id)?`<span class="pill acc">관찰 ${fwatchK(p.id)}%</span>`:''}<button class="tc-i" data-a="negOpen" data-v="fm:${p.id}" ${(err&&!foRefuse(err))||repl?'disabled':''}>협상</button></span>`}); });
  const nMine=(G.fmarket||[]).filter(id=>{ const q=G.players[id]; return q&&q.team==null&&(q.foreign==='아시아')===asia&&fMineFind(q); }).length;
  const fchips=[['all','전체'],...(!asia?[['p','투수'],['b','타자']]:[]),...regs.map(r=>[r,IREG[r].l]),...(nMine?[['mine',`우리 발굴 ${nMine}`]]:[])];
  const fbar=side=>filterBar({id:'foreign',quick:fmOn()?2:0,cls:'fo-fbar',side,groups:[{l:'구분',a:'ffset',vp:'r:',cur:ff.r,def:'all',opts:fchips},{l:'포지션',k:'ffpos',cur:ff.pp||'all',def:'all',opts:FFOC.map(([k,l])=>[k,k==='all'?'모든 포지션':l])},{l:'정렬',a:'ffset',vp:'s:',cur:ff.s,def:'rk',nochip:true,opts:[['rk','예상 능력순'],['stat','지난 리그 기록순'],['ask','연봉 낮은순'],['age','어린 순']]}]});
  if(fmOn())return scDraftBar()+scDraftView(()=>foreignFM({asia,yb,as,tot,capT,mid,open,ff,regs,used,max,market,fchips,ruleTip,fbar}));
  const full=asia?as.length>=asiaMax():yb.length>=fMaxYB(G.user); const ft=inTabs('fview',[['center','스카우트 센터'],['market',`후보 ${market.length}`],['mine',`우리 선수 ${asia?as.length+'/'+asiaMax():yb.length+'/'+fMaxYB(G.user)}`],['watch','관찰 명단'],['net','스카우트망'],['rule','규정']],full?'mine':'market');
  const mineS=`<section class="card"><div class="row between"><h2 class="sec">우리 ${asia?'아시아쿼터':'외국인 선수'}</h2><span class="small muted">${asia?as.length+'/'+asiaMax():yb.length+'/'+fMaxYB(G.user)}</span></div>${mine?`<div class="tgrid">${mine}</div>`:'<p class="small muted">아직 없습니다.</p>'}</section>`;
  const PG=pager('fm'+(asia?'a':'')+ff.r+ff.s,cards,cardPageSize());
  const mkS=`<section class="card foreign-candidates" data-pg="${'fm'+(asia?'a':'')+ff.r+ff.s}"><div class="row between"><h2 class="sec">${asia?'아시아쿼터 후보':'외국인 후보'} <span class="small muted">${market.length}명</span></h2>${foFullNote()}</div>
    ${fbar(`<span class="fbar-side"><span class="seg smk-vw"><button data-a="fview2" data-v="t" class="${UI.fview2!=='c'?'on':''}">목록</button><button data-a="fview2" data-v="c" class="${UI.fview2==='c'?'on':''}">카드</button></span></span>`)}
    <details class="candidate-help"><summary class="small muted">예상 능력·조사 단계 읽는 법</summary><p class="small muted">카드의 <b>예상</b>은 지난 리그 기록(리그 수준과 그 리그 기록이 믿을 만한지 감안)·미국 프로야구 경력·스카우트 평가를 합친 예상 능력이고, <b>예상 능력순</b>은 이 숫자 순서입니다. <b>범위</b>는 실제 능력이 10명 중 8명꼴로 들어가는 폭입니다. 조사 단계가 <b>조사 전 → 기초 조사 → 정밀 조사 → 확인 완료</b>로 오를수록 범위가 좁아집니다. 조사 전 후보는 추정보다 지난 리그 기록을 더 믿으세요(리그 수준 차이는 감안). <b>관찰</b>을 누르면 매주 조사가 쌓이고, 지역 스카우트망을 넓혀도 정확해집니다. 영입하면 코치진이 정확히 파악합니다.</p></details>
    ${UI.fview2==='c'?`<div class="tgrid">${PG.items.join('')||'<p class="small muted">후보 없음</p>'}</div>${PG.bar}`:fRows(market,open,mid)}</section>`;
  const ftb=fTmpBox(market);
  const fgc=fgnCalBar(); /* fgn-guide 12-12: signing calendar */
  return (fgc?`<section class="card fgc-card">${fgc}</section>`:'')+tabs+(ftb?`<section class="card">${ftb}</section>`:'')+ft.bar+(ft.cur==='center'?scgBox(false):ft.cur==='net'?intlView():ft.cur==='market'?mkS:ft.cur==='mine'?mineS:ft.cur==='watch'?(fwatchBox(asia)||'<section class="card"><p class="small muted">관찰 명단 없음 · 후보 목록에서 관찰을 눌러 담습니다.</p></section>'):summary);
}

function scNetButtons(r){
  const nv=intlNet(r);
  return `<span class="chips tf-lv">${INET.map((x,i)=>{
    const why=scNetWhy(G.user,r,i), title=why||x.l;
    return `<button data-a="setIntl" data-v="${r}:${i}" class="${nv===i?'on':''}" aria-label="${r==='dom'?'국내':IREG[r].l} 정보망 ${i}단계" aria-pressed="${nv===i}" title="${esc(title)}"${why||G.unemp?' disabled':''}>${i}</button>`;
  }).join('')}</span>`;
}
function intlEffectText(r,short=false){
  const lv=intlLv(r), best=intlScoutFor(r);
  const I={lv,r,k:0,isc:best,isc0:scAdapting(best)?null:best,weak:scAdapting(best)};
  const band=dvSd(50,fCandSd(null,I)*.9);
  const discover=scFindChance(lv,best);
  const delta=discover-scFindChance(0,null);
  return `${short?'오차':'미관찰 후보 도구 오차 기준'} ±${band} · 주간 발굴 ${Math.round(discover*100)}% (${short?'':'기본 대비 '}+${Math.round(delta*100)}%p)`;
}
function scNetStateLine(){
  return `${scNetYear()}시즌 확정 · ${scNetWinter()?'다음 시즌 단계 선택 가능':'올리기만 가능 · 11~12월에 다음 시즌 조정'}`;
}
/* The select and level buttons share a wrapping row on desktop and phones.
   Region, observed quality and the booked fee are separate from those controls. */
function intlRegion(r){
  const region=IREG[r],lv=intlLv(r),nv=intlNet(r),focus=G.intlFocus?.[r]||'all';
  const n=(G.fmarket||[]).filter(id=>{ const p=G.players[id];return p&&p.team==null&&origOf(p)===r; }).length;
  const cost=scNetRecord(G.user,scNetYear())?.cost?.[r]??INET[nv].c;
  const posted=G.scouts.some(s=>s.role==='intl'&&s.region===r);
  const tag=posted?(lv!==nv?'파견 +1단계':'스카우트 파견'):'';
  const options=FFOC.map(([k,l])=>`<option value="${k}"${focus===k?' selected':''}>${l}</option>`).join('');
  return `<section class="intl-region" aria-label="${region.l} 정보망">
    <header><b title="${esc(region.lg)}">${region.l}</b><span>후보 ${n}명</span>${tag?`<span class="good">${tag}</span>`:''}<b class="num">${cost?money(cost):'무료'}</b></header>
    <div class="intl-controls"><label>포지션<select class="tf-focus" data-a="intlFocus" data-r="${r}" aria-label="${region.l} 찾을 포지션" title="그 지역에서 발굴하는 새 후보의 약 4분의 3이 이 포지션입니다.">${options}</select></label><div role="group" aria-label="${region.l} 투자 단계"><span>단계</span>${scNetButtons(r)}</div></div>
    <div class="intl-effects" title="${esc(intlEffectText(r))}"><span>${INET[lv].l}</span> · ${intlEffectText(r,true)}</div>
  </section>`;
}
function intlInfo(){
  return `<p class="sc-net-state">${scNetStateLine()}.${hiI('겨울에 1년 비용을 확정합니다. 시즌 중 단계를 올리면 남은 기간 차액만 냅니다. 선택한 포지션은 이 지역에서 새로 발굴하는 후보의 약 4분의 3을 차지합니다. 스카우트 적응이 끝나면 정보 수준이 1단계 오릅니다(최대 3단계). 오차는 미관찰 후보의 능력 50을 기준으로 표시하며, 발굴 확률은 기본 단계와 비교합니다.')}</p>`;
}
function intlViewBody(){
  const tot=scNetSeasonCost(G.user,scNetYear())??intlCost();
  return csec('해외 스카우트망',`${intlInfo()}
    <dl class="tsum intl-summary"><div><dt>연간 비용</dt><dd class="num">${money(tot)}</dd></div><div><dt>최고 단계 오차</dt><dd class="num">±${dvSd(50,INET[3].sd*.9)}</dd></div><div><dt>외국인 후보</dt><dd class="num">${(G.fmarket||[]).length}명</dd></div></dl>
    <div class="eyebrow">외국인 시장</div>${['us','la'].map(intlRegion).join('')}
    <div class="eyebrow">아시아쿼터 시장</div>${['jp','tw','au'].map(intlRegion).join('')}`);
}
function contractPage(){
  if(fmOn())return contractFM();
  return (G.contract&&!G.contract.done?contractView():'')+csec('비FA 다년계약',extBody())+(G.contract&&!G.contract.done?'':'<p class="small muted keep" style="margin:4px 2px">연봉 협상은 시즌이 끝난 뒤 12월~1월에 이곳에서 열립니다.</p>');
}


/* PC 외국인(FM 선수 검색처럼): 위 한도 요약, 왼쪽 후보 표(능력은 스카우트가 아는 만큼 범위로), 오른쪽 우리 외국인 · 관찰 명단 · 해외 스카우트망 */
function foreignFM(o){ const {asia,yb,as,tot,capT,mid,open,ff,regs,used,max,market,fchips,ruleTip,fbar}=o, b=budget(), mine=asia?as:yb, cap=asia?1:fMaxYB(G.user), allocation=foBudgetView(b);
  const tabs=`<div class="tf-q" role="tablist" aria-label="외국인 구분"><button role="tab" aria-selected="${!asia}" data-a="ffset" data-v="t:yb" class="tf-qb${!asia?' on':''}"><span>외국인 선수</span><b class="${yb.length<fMaxYB(G.user)?'warn':'good'}">${yb.length}<i>/${fMaxYB(G.user)}</i></b></button><button role="tab" aria-selected="${asia}" data-a="ffset" data-v="t:asia" class="tf-qb${asia?' on':''}"><span>아시아쿼터</span><b class="${as.length?'good':'warn'}">${as.length}<i>/${asiaMax()}</i></b></button></div>`;
  const top=tfKpi([fgnCalBar(),tabs,...(asia?[['연봉 상한',`신규 ${usdT(asiaCap())}`,'',`연차당 +${usdT(Math.round(10*USD*fEcoK()))} · 일반 총액과 별도`],['대상','일본·대만·호주']]
      :[...(fNewBonus(G.user)?[['신생 구단 혜택','외국인 4명','',`1군 첫 ${EXP_GRACE}시즌 · 총액 +${usdT(100*USD)}`]]:[]),['투수 · 타자',`${yb.filter(p=>p.isP).length} · ${yb.filter(p=>!p.isP).length}`,'',`같은 유형은 최대 ${cap-1}명`],['총액 / 한도',`${foTotalSummary(tot,capT)}`,tot>capT?'bad':'',`신규 계약 1인 ${usdT(fNewCap())}까지`]]),
    mid?[`시즌 중 ${asia?'아시아쿼터':'일반 외국인'}`,`교체 ${used}/${max}회`,used>=max?'bad':'','영입하면 남은 경기 비율만큼 연봉']:null,['영입 기간',open?'열림':'닫힘',open?'good':'warn',open?'8월 15일까지 · 매달 1일 후보 교체':'12월~8월 15일'],b.fR?[allocation.over?'연봉 배정 초과':'보장액 / 연봉 배정',allocation.over?money(allocation.over):money(allocation.used)+' / '+money(allocation.total),allocation.over?'warn':'',`보장 ${money(allocation.used)} · 배정 ${money(allocation.total)}. ${foBudgetExplain()}`]:null],true);
  const rows=market.map(({p,rp,fs})=>{ const err=open?foListErr(p):'영입 기간이 아닙니다.', repl=mid&&fReplLeft(G.user,p.foreign)<=0&&!foYBOk(p), pay=mid?Math.round(p.ask*remainFrac()):p.ask, n=fInterest(p), now=ovsPlatePublicNow(p), h=now?.y===G.year?now:p.prev, fn=fFindNote(p,rp);
    return `<tr${rowTap('player',p.id)}><td>${rowQuiet(tfP(p))}</td><td class="tf-pos">${esc(posLabel(p))}${p.isP?(isSPr(p)?' 선발형':' 불펜형'):''}<span class="scn-s">${hand(p)}</span></td><td>${uiCountry(p.nat||'미상')}</td><td class="num">${p.age}</td>
      <td>${fs.mid!=null?`${ratingChip(fs.mid)} <span class="muted">${fs.lo}~${fs.hi}</span>`:'<span class="muted">조사 전</span>'}<span class="scn-s">${aqTyPill(p)}${fsPill(p,rp,fs)}${aRiskPill(p)?' '+aRiskPill(p):''}${p.flaw?` <span class="pill bad">${FFLAW[p.flaw]}</span>`:''}${fAdaptPill(p,rp)?' '+fAdaptPill(p,rp):''}${p.fkbo?` <span class="pill acc" title="${esc(fKboTxt(p))}">국내 리그 경력</span>`:''}${p.fopt?` <span class="pill warn" title="${esc(`마이너 계약 옵트아웃 ${dmd(p.fopt)} · 올해 트리플A 기록이 있습니다`)}">옵트아웃</span>`:''}${foWinTag(p)?' '+foWinTag(p):''}${fn?` <span class="pill good" title="${esc(fn)}">우리 발굴</span>`:''}</span></td>
      <td class="small"${lgLv(h&&h.lvl||p.prevLvl)?` title="${esc(lgLv(h&&h.lvl||p.prevLvl)+(lgKboHint(h&&h.lvl||p.prevLvl)?' · '+lgKboHint(h&&h.lvl||p.prevLvl):''))}"`:''}>${foreignMarketClub(p)}<span class="scn-s">${foreignCareerSum(p)?`<span class="foreign-career-sum">${esc(foreignCareerSum(p))}</span> · `:''}${h?.sim?'누적 · ':''}${lineTxt(h,p.isP)}${p.mlbG?` · 빅리그 ${p.mlbG}경기`:''}</span></td>
      <td>${Math.round(mvAdj(p.ask)/USD)}만 달러<span class="scn-s">${money(p.ask)}${mid?` · 실지급 ${money(pay)}`:''}${p.ask0&&p.ask>p.ask0?` · 몸값 +${Math.round((p.ask/p.ask0-1)*100)}%`:''}</span></td>
      <td class="wrap">${n?`<b class="${n>=2?'bad':''}">${n}개 구단 관심</b>`:'<span class="muted">관심 구단 없음</span>'}${fRumPill(p)}<span class="scn-s">${err||repl?`<span class="pill bad" title="${esc(repl?'교체 횟수 소진':err)}">${repl?'교체 소진':fErrShort(err)}</span>`:fBudgetTag(pay)}</span></td>
      <td class="fo-act"><button class="tc-i fo-watch${fwatchIntent(p.id)?' on':''}" data-a="fwatch" data-v="${p.id}" aria-pressed="${fwatchIntent(p.id)}" title="${fwatchOn(p.id)?`스카우트 현장 관찰 ${fwatchK(p.id)}% · 누르면 관찰 명단에서 뺍니다`:fwatchIntent(p.id)?'시장 관찰 이전을 기다리고 있습니다. 누르면 관찰을 그만둡니다':'관찰 명단에 올리면 매주 스카우트 조사가 쌓입니다(8명까지)'}">${fwatchOn(p.id)?`관찰 ${fwatchK(p.id)}%`:fwatchIntent(p.id)?'이전 대기':'관찰'}</button><button class="tc-i" data-a="negOpen" data-v="fm:${p.id}" ${(err&&!foRefuse(err))||repl?'disabled':''}>협상</button></td></tr>`; });
  const cand=tfBox('foreign-candidates','영입 후보',`${market.length}명`,`${foFullNote()}<div class="market-tools"><p class="small keep fo-links"><button class="btn small" data-a="rfOpen" data-v="1">영입 집중 ›</button><button class="btn small" data-a="go" data-v="league:ovs">해외 리그 ›</button>${hiI('이 목록은 FA·무상 방출에 동의한 선수입니다. 에이전트·스카우트·직접 관찰 후보는 영입 집중에서, 해외 리그 구단 선수는 해외 리그에서 직접 찾습니다.')}</p>${fbar('')}</div>`
    +(t=>t?`<div class="tf-tmp">${t}</div>`:'')(fTmpBox(market))+(UI.fmsg2?`<div class="note bad">${esc(UI.fmsg2)}</div>`:'')+tfT(['선수','포지션','국적','나이','예상 능력 · 조사','해외 리그 기록','요구 연봉','영입 경쟁 · 예산',''],rows,'후보 없음')
    +'<p class="small muted tipme">예상 능력은 지난 리그 기록(리그 수준 감안)·미국 프로야구 경력·스카우트 평가를 합친 값이고, 옆 범위에 실제 능력이 10명 중 8명꼴로 들어갑니다. 조사 단계가 오를수록 범위가 좁아집니다. 후보 줄을 눌러 선수 화면에서 관찰을 켜면 매주 조사가 쌓입니다.</p>');
  const signed=mine.map(p=>{
    const terms=foRosterTerms(p);
    return `<li>
      ${tfP(p)}<span class="fr-estimate">${rchipRep(scoutReport(p))}</span>
      <b class="fr-pay num" data-registered title="${esc(terms.label)}">${usdT(terms.total)}</b>
      <button class="tc-i" data-a="relNow" data-v="${p.id}" aria-label="${esc(p.name)} 방출">방출</button>
      <span class="fr-meta">${esc(posLabel(p))} · ${uiCountry(p.nat||'미상')} · ${p.age}세 · ${terms.label}${!terms.pending&&(p.fy===G.year||p.fy===G.year+1)?' · 리그 첫 시즌':''}</span>
    </li>`;
  });
  if(mine.length<cap)signed.push(`<li class="fr-empty">빈자리 ${cap-mine.length}명</li>`);
  const our=tfBox('tf-our',`우리 ${asia?'아시아쿼터':'외국인 선수'}`,`${mine.length}/${cap}`,
    `<ul class="fr-short ui-scroll" aria-label="계약 선수">${signed.join('')}</ul>`,hiI(ruleTip));
  const W=(G.fwatch||[]).map(w=>({w,p:G.players[w.id]})).filter(x=>x.p&&(x.p.foreign==='아시아')===asia);
  const watched=W.map(({w,p})=>{
    const f=fScout(p),eta=fwatchEta(w);
    return `<li>
      ${tfP(p)}<span class="fr-estimate num" title="예상 능력">${f.mid!=null?`${f.lo}~${f.hi}`:'평가 전'}</span>
      <span class="fr-pg num" title="현장 관찰 ${w.k}%"><span><i style="width:${w.k}%"></i></span>${w.k}%</span>
      <button class="tc-i" data-a="fwatch" data-v="${p.id}" aria-label="${esc(p.name)} 관찰 명단에서 빼기">빼기</button>
      <span class="fr-meta">${esc(posLabel(p))} · ${uiCountry(p.nat||'미상')} · ${money(p.ask)}${w.auto?' · 스카우트 발굴':''}${w.dk?` · 이번 주 +${w.dk}%${eta?` · 약 ${eta}주 남음`:''}`:''}</span>
    </li>`;
  });
  const watch=tfBox('tf-watch','관찰 명단',`${(G.fwatch||[]).length}/8명`,`<ul class="fr-short ui-scroll" aria-label="관찰 중인 후보">${watched.join('')||'<li class="fr-empty">관찰 중인 후보가 없습니다.</li>'}</ul>`);
  const net=tfBox('tf-net','해외 스카우트망',`연 ${money(scNetSeasonCost(G.user,scNetYear())??intlCost())}`,
    `<div class="intl-list ui-scroll" role="region" aria-label="지역별 해외 스카우트망" tabindex="0">${regs.map(intlRegion).join('')}</div>${intlInfo()}`);
  const ctr=(UI.it||{}).fview==='center', sw=`<div class="seg scg-sw"><button data-a="itab" data-v="fview:market" class="${ctr?'':'on'}">외국인 후보 ${market.length}</button><button data-a="itab" data-v="fview:center" class="${ctr?'on':''}">스카우트 센터</button></div>`; /* owner 11-30: the left pane switches between the market and the scout center */
  const right=[mine.length?'minmax(0,1.15fr)':'auto',W.length?'minmax(0,1fr)':'auto','minmax(0,1.62fr)'];
  return tfWrap(top,`<div class="scg-pane">${sw}${ctr?scgBox(false):cand}</div>`,our+watch+net,'',right.join(' ')); }
/* 스카우트 센터(owner 11-30): 목표 → 매주 스카우트가 관찰 명단에 후보를 올리고, 조사도(1/3~3/3)가 쌓인다. 집중 스카우트는 한 명 두 배 빠르게 */
function scgBox(compact){ const g=Object.assign({on:false,pos:'all',type:'any',hand:'any',a0:0,a1:0,usd:0},G.scg||{});
  const sel=(k,opts,cur,l)=>`<label class="scg-f"><span>${l}</span><select data-a="scgSet" data-k="${k}" aria-label="스카우트 목표 ${l}">${opts.map(([v,t])=>`<option value="${v}"${String(cur)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const isP=['P','SP','RP'].includes(g.pos), types=Object.entries(SCG_T).filter(([k])=>k==='any'||(isP?['stuff','control'].includes(k):g.pos==='all'||!['stuff','control'].includes(k)));
  const ages=[[0,'제한 없음'],...[24,26,28,30,32,34].map(a=>[a,a+'세'])], usd=[[0,'제한 없음'],...[60,80,100,120,150].map(u=>[u,u+'만 달러 이하'])];
  const C=g.on?scgCands(g):[], W=(G.fwatch||[]).map(w=>({w,p:G.players[w.id]})).filter(x=>x.p), auto=W.filter(x=>x.w.auto);
  const lvP=k=>`<span class="scg-lv l${scgLv(k)}" title="현장 관찰 ${k}%">${[1,2,3].map(i=>`<i class="${i<=scgLv(k)?'on':''}"></i>`).join('')}<b>${scgLv(k)}/3</b></span>`;
  const rows=W.slice(0,compact?6:8).map(({w,p})=>{ const f=fScout(p), foc=G.scgFocus===p.id; return `<tr${foc?' class="me"':''}><td>${lvP(w.k)}</td><td>${tfP(p,`${esc(posLabel(p))} · ${esc(p.nat||'')} · ${p.age}세`)}${w.auto?' <span class="pill">스카우트 발굴</span>':''}</td><td>${f.mid!=null?`${ratingChip(f.mid)} <span class="muted">${f.lo}~${f.hi}</span>`:'<span class="muted">조사 전</span>'}</td><td>${Math.round(mvAdj(p.ask)/USD)}만 달러</td><td><button class="tc-i${foc?' on':''}" data-a="scgFocus" data-v="${p.id}" aria-pressed="${foc}" title="조사 속도 두 배(한 명만)">${foc?'집중 중':'집중'}</button></td></tr>`; });
  const head=`<div class="scg-goal">${sel('pos',FFOC,g.pos,'포지션')}${sel('type',types,g.type,'유형')}${sel('hand',Object.entries(SCG_H),g.hand,'투타')}${sel('a1',ages,g.a1,'나이 상한')}${sel('usd',usd,g.usd,'몸값')}</div>
    <p class="small ${g.on?'':'muted'} keep">${g.on?`목표 <b>${esc(scgGoalTxt(g))}</b> · 시장에서 조건에 맞는 후보 ${C.length}명 · 스카우트가 매주 2명까지 관찰 명단에 올립니다(발굴 ${auto.length}/5)`:'목표를 정하면 스카우트가 매주 조건에 맞는 후보를 찾아 관찰 명단에 올리고 보고합니다. 지금은 감독이 원하는 유형을 찾습니다.'} ${g.on?'<button class="lnk" data-a="scgOff">목표 끄기</button>':''}</p>`;
  return tfBox('tf-scg','스카우트 센터',`관찰 ${W.length}/8 · 조사도는 3단계`,head+tfT(['조사도','후보','추정 능력','요구',''],rows,'관찰 중인 후보가 없습니다. 목표를 정하면 다음 주부터 스카우트가 채웁니다.')+'<p class="small muted tipme">조사도 1/3 → 3/3으로 오를수록 추정 범위가 좁아집니다. 유형은 지난 리그 공개 기록(홈런·타율·도루·볼넷, 탈삼진·볼넷)으로 고릅니다.</p>'); }
/* cafe 12-16: 'FA 임박' uses the season-end FA check (faUpcoming), not the contract wording. A deal ending this year without FA eligibility is a
   reserve (보류), shown apart. 2 = FA this winter, 1 = FA if he reaches this year's 1군 registration days, 0 = not an FA. Winter after the roll: faLeft. */
function ctFaSoon(p){ if(!p||p.foreign)return 0; if(G.rolled===G.year||(G.fa&&G.fa.y0===G.year))return faLeft(p)===1&&!faRqHold(p)&&ctText(p).includes('FA')&&!/FA 신분|미계약/.test(ctText(p))?2:0;
  const u=faUpcoming(p)[0]; return u?(u.sure===false?1:2):0; }
function ctFaPill(p){ const k=ctFaSoon(p); if(k===2)return ' <span class="pill warn">올해 FA 가능</span>'; if(k===1)return ' <span class="pill">등록일 채우면 FA</span>';
  const c=!p.foreign&&typeof ctInfo==='function'?ctInfo(p):null; return c&&c.last&&G.rolled!==G.year?' <span class="pill">올해 계약 만료 · 보류</span>':''; }
/* PC 계약(FM 계약 화면처럼): 위 연봉 요약, 왼쪽 우리 선수 계약 표(연봉 협상 기간에는 위에 협상 칸), 오른쪽 구단별 연봉 · 비FA 다년계약 */
function contractFM(){ const live=!!(G.contract&&!G.contract.done), ps=playersOf(G.user).filter(p=>!p.prospect), dom=ps.filter(p=>!p.foreign), fr=ps.filter(p=>p.foreign), f=UI.ctF||'all';
  const soon=p=>ctFaSoon(p)>0, ci=capInfo(G.user), tids=G.teams.map(t=>t.id), done=dom.filter(p=>p.extNext);
  const L=ps.filter(p=>f==='all'||(f==='ext'?canExtend(p):f==='fa'?soon(p):f==='f'?!!p.foreign:!p.e1)).sort((a,c)=>(c.sal||0)-(a.sal||0));
  const top=tfKpi([['남은 이적자금',money(signFunds(G.user)),signFunds(G.user)<0?'bad':'good',`국내 연봉 ${money(ci.all)} 차감`],['외국인 연봉',`${Math.round(sum(fr.map(p=>p.sal||0))/USD)}만 달러`,'',`${fr.length}명 · ${money(sum(fr.map(p=>p.sal||0)))}`],['샐러리캡 기준',money(ci.pay),ci.over>0?'bad':'',`상한 ${money(ci.cap)}${ci.over>0?` · ${money(ci.over)} 초과`:''}`],['연장 협상 가능',`${dom.filter(canExtend).length}명`],['FA 임박',`${ps.filter(soon).length}명`,ps.filter(soon).length?'warn':''],['다년계약 합의',`${done.length}명`,done.length?'good':''],['연봉 협상',live?'진행 중':'시즌 뒤',live?'warn':'',live?'1월 10일 조정 신청 · 1월 31일 마감':'12월~1월에 열림']]);
  const tbl=tfBox('tf-ct','우리 선수 계약',`${L.length}명 · 연봉순`,tfChips('ctF',f,[['all','전체'],['ext','연장 협상 가능'],['fa','FA 임박'],['f','외국인'],['e2','2군']])+tfT(['선수','포지션','나이','연차','종합','잠재력','올해 기록','연봉','계약',''],L.map(p=>{ const rp=scoutReport(p);
    return `<tr><td>${tfP(p,'',p.e1?'':'<span class="pill">2군</span>')}</td><td class="tf-pos">${esc(posLabel(p))}</td><td class="num">${p.age}</td><td>${p.foreign?(p.rsy?`재계약 ${p.rsy}년`:'첫해'):(p.svc||0)+'년'}</td><td>${rchipG(rp.cur,rp.exact)}</td><td>${tfPot(rp,p)}</td><td class="small">${tfRec(p)}</td><td>${money(p.sal||0)}</td><td class="small${soon(p)?' warn':''}">${esc(ctText(p))}${ctFaPill(p)}${p.extNext?`<span class="scn-s good">다년 합의 ${p.extNext.years}년 연 ${money(p.extNext.annual)}</span>`:''}${!p.foreign&&preFA(p)?'<span class="scn-s">예비 FA</span>':''}</td><td>${canExtend(p)?`<button class="tc-i" data-a="extOpen" data-v="${p.id}">연장 협상</button>${extDlgBtn(p)}`:''}</td></tr>`; }),'선수 없음'));
  const sal=live?contractView(true):'';
  const C=tids.map(t=>({t,pay:capInfo(t).pay})).sort((a,c)=>c.pay-a.pay), mx=Math.max(1,...C.map(x=>x.pay));
  const lg=tfBox('tf-pay','구단별 연봉 총액',`샐러리캡 기준 · 상한 ${money(ci.cap)}`,tfT(['순위','구단','연봉 총액',''],C.map((x,i)=>`<tr class="${x.t===G.user?'me':''}"><td>${i+1}</td><td>${badge(x.t,16)} ${esc(tshort(x.t))}</td><td>${money(x.pay)}</td><td><span class="scn-pg"><i class="scn-k tf-pay-k"><u style="width:${Math.round(x.pay/mx*100)}%"></u></i>${Math.round(x.pay/ci.cap*100)}%</span></td></tr>`))+'<p class="small muted tipme">오른쪽 %는 경쟁균형세 상한 대비입니다. 상한을 넘으면 경쟁균형세를 냅니다.</p>');
  const c=dom.filter(canExtend).sort((a,b2)=>(scoutReport(b2).ofp??0)-(scoutReport(a).ofp??0)).slice(0,8);
  const ext=tfBox('tf-ext','비FA 다년계약',`합의 ${done.length}명`,(done.length?`<div class="note good">합의 완료: ${done.map(p=>`${esc(p.name)} ${p.extNext.years}년 연 ${money(p.extNext.annual)}`).join(', ')}</div>`:'')+tfT(['추천 대상',''],c.map(p=>{ const rp=scoutReport(p); return `<tr><td>${tfP(p,`${esc(posLabel(p))} · ${p.age}세 · ${p.svc}년차 · ${money(p.sal)}`)}<div class="tf-ext-sub">${tfPot(rp,p)}<span class="scn-s">${esc(ctText(p))}</span></div></td><td><button class="tc-i" data-a="extOpen" data-v="${p.id}">연장 협상</button>${extDlgBtn(p)}</td></tr>`; }),'지금 연장 협상할 수 있는 선수가 없습니다.')+'<p class="small muted tipme">FA가 되기 전에 핵심 선수를 묶어 둘 수 있습니다. 선수는 자기 실력을 알고 요구하므로, 스카우트 평가가 높을수록 비쌉니다. 한 선수와는 일주일에 한 번 협상할 수 있습니다.</p>');
  return tfWrap(top,sal+tbl,lg+ext,live?'minmax(0,0.9fr) minmax(0,1.1fr)':'','minmax(0,1fr) minmax(0,1fr)'); }
/* 부상 대체 외국인(KBO 2024~): 6주 이상 부상인 일반 외국인 대신 쓸 선수를 후보 중에서 고른다. 교체 횟수는 쓰지 않는다 */
function fTmpBox(market){ const mine=playersOf(G.user).filter(q=>q.ftmp).map(fTmpCard).join('');
  const hurt=foreignOf(G.user).filter(o=>o.injOut>0), inj=hurt.filter(o=>o.foreign==='용병'&&!fTmpErr(G.user,o)); const asia=UI.ff&&UI.ff.t==='asia', sel=!asia&&UI.ftmpFor!=null&&inj.find(o=>o.id===UI.ftmpFor);
  if(!mine&&!hurt.length)return '';
  const unavailable=hurt.filter(o=>!inj.includes(o)).map(o=>`<p class="small muted keep">${esc(o.name)} · ${esc(o.foreign==='아시아'?'아시아쿼터 선수는 부상 대체 외국인 대상이 아닙니다.':fTmpErr(G.user,o))}</p>`).join('');
  const pick=sel?`<div class="note">${esc(sel.name)}(${esc(posLabel(sel))}, ${fTmpDx(sel)}일 진단 · 남은 재활 ${sel.injOut}일) 대신 등록할 후보를 고르세요. 보수는 월 10만 달러(${money(fTmpMonthlyCap())})까지이고 교체 횟수는 쓰지 않습니다.</div>
    ${(C=>(UI.ftmpAll?C:C.slice(0,8)).map(({p})=>{ const ask=UI.ftmpAsk===p.id; return `<div class="row between wrapr"><span><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button> <span class="small muted keep">${esc(posLabel(p))} · ${p.age}세 · 월 ${money(fTmpFee(p))}</span></span>${ask?'':`<button class="btn small primary" data-a="fTmpAsk" data-v="${p.id}">부상 대체로 등록</button>`}</div>${ask?`<div class="note warn ftmp-ok" role="alert"><div class="row wrapr"><b>첫 6주 지급액 ${money(fTmpFirstPay(p))}</b><span class="small">교체권 차감 없음</span><button type="button" class="hi-i" aria-label="지급 설명" data-tip="${esc(`등록하면 첫 6주(${F_TMP_DAYS}일)치를 바로 지급합니다. 6주가 지나도 대체 선수가 남아 있으면 30일마다 한 달치를 냅니다.`)}">?</button></div><div class="btns"><button class="btn small primary" data-a="fTmpSign" data-v="${p.id}">등록 확정</button><button class="btn small" data-a="fTmpAskCancel">취소</button></div></div>`:''}`; }).join('')+(!UI.ftmpAll&&C.length>8?`<button class="btn small" data-a="fTmpMore">등록 가능 ${C.length}명 · ${C.length-8}명 더 보기</button>`:'')||'<p class="small muted keep">후보 없음</p>')(market.filter(x=>!fTmpErr(G.user,sel,x.p)))}
    <div class="btns"><button class="btn small" data-a="fTmpStart" data-v="">고르기 취소</button></div>`:'';
  return `<details class="foreign-temp" ${mine||inj.length||sel?'open':''}><summary class="small">부상 대체 외국인${inj.length?` · 등록 가능 ${inj.length}명`:' · 등록 조건 확인'}</summary><p class="small muted keep">6주(42일) 이상 치료 진단을 받은 일반 외국인 대체, 스프링캠프 시작일부터 8월 15일까지 등록(최초 진단 기준).</p>${mine}${unavailable}${sel?'':inj.map(o=>`<div class="row between wrapr"><span class="small">${esc(o.name)}(${esc(posLabel(o))}) ${fTmpDx(o)}일 치료 진단(남은 재활 ${o.injOut}일) · 6주 이상이라 대체 선수를 쓸 수 있습니다</span><button class="btn small" data-a="fTmpStart" data-v="${o.id}">대체 선수 고르기</button></div>`).join('')}${pick}</details>`; }

/* QC 12-17: once the original player leaves (or the rehab link breaks) the card points at the pending fate decision. */
function fTmpCard(q){ const o=G.players[q.ftmp.o], linked=!!(o&&o.team===q.team&&o.frehab===q.id), ev=(G.evs||[]).find(e=>!e.done&&e.k==='ftmp2'&&e.data&&e.data.qid===q.id);
  const st=linked?`${esc(o.name)} 대신 · 월 ${money(q.ftmp.fee)} · 정규시즌 끝에 계약 종료`:`${o&&o.team===q.team?'재활 명단 연결 오류':'원 선수 이탈'} · 정식 전환/계약 종료 결정 대기${ev?` <button class="lnk" data-a="openMail" data-v="${ev.mid}">결정하기</button>`:''}`;
  return `<p class="small${linked?'':' warn'}"><span class="pill">부상 대체</span> <button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button> · ${st}</p>`; }
/* 휴대폰 외국인 후보 목록: 한 줄에 이름·포지션·예상 능력(범위)·요구 연봉·관심 구단·협상 버튼, 아래 줄에 지난 리그 기록. 이름을 누르면 선수 정보 */
/* 12-12 Asia-quota role type (aqShape): one strength, its weakness and the origin league in the tip */
function aqTyPill(p){ const k=typeof aqTyOf==='function'?aqTyOf(p):''; if(!k)return ''; return `<span class="pill acc" title="${esc(AQ_TY[k].d+(p.prevLvl?' · '+p.prevLvl+' 출신':''))}">${esc(aqTyLabel(p))}</span> `; }
function fRows(market,open,mid){ if(!market.length)return '<p class="small muted">후보 없음</p>';
  const row=({p,rp,fs})=>{ const err=open?foListErr(p):'영입 기간이 아닙니다.', repl=mid&&fReplLeft(G.user,p.foreign)<=0&&!foYBOk(p), n=fInterest(p), now=ovsPlatePublicNow(p), h=now?.y===G.year?now:p.prev;
    return `<div class="fr-r"${rowTap('player',p.id)}><span class="st-n">${avImg(p)}<span><b>${esc(p.name)}</b><i>${esc(posLabel(p))}${p.isP?(isSPr(p)?' 선발':' 불펜'):''} · ${uiCountry(p.nat||'미상')} · ${p.age}세</i></span></span>
      <span class="fr-est">${fs.mid!=null?`${ratingChip(fs.mid)}<i>${fs.lo}~${fs.hi}</i>`:'<i>조사 전</i>'}</span>
      <span class="fr-act"><button class="btn small fo-watch${fwatchIntent(p.id)?' on':''}" data-a="fwatch" data-v="${p.id}" aria-pressed="${fwatchIntent(p.id)}">${fwatchOn(p.id)?'관찰 중':fwatchIntent(p.id)?'이전 대기':'관찰'}</button>${!open?'':err||repl?`<button class="btn small" data-a="negOpen" data-v="fm:${p.id}" ${repl||!foRefuse(err)?'disabled':''} title="${esc(repl?'교체 횟수 소진':err)}">${repl?'교체 소진':esc(fErrShort(err))}</button>`:`<button class="btn small primary" data-a="negOpen" data-v="fm:${p.id}">협상</button>`}</span>
      <span class="fr-rec">${aqTyPill(p)?aqTyPill(p)+' ':''}<b>${Math.round(mvAdj(p.ask)/USD)}만$</b>${n?` · <span class="${n>=2?'bad':''}">관심 ${n}구단</span>`:''}${fRumorN(p,G.user)?' · <span class="warn">다른 구단 관찰</span>':''}${p.fkbo?` · ${esc(fKboTxt(p))}`:''}${p.fopt?` · 옵트아웃 ${dmd(p.fopt)}`:''}${foWinTag(p)?' '+foWinTag(p):''} · ${foreignMarketClub(p)}${foreignCareerSum(p)?` · <span class="foreign-career-sum">${esc(foreignCareerSum(p))}</span>`:''} · ${h?.sim?'누적 · ':''}${lineTxt(h,p.isP)}${p.mlbG?` · 빅리그 ${p.mlbG}경기`:''}${aRiskPill(p)?' '+aRiskPill(p):''}${glassPill(p)?' '+glassPill(p):''}${p.flaw?` <span class="pill bad">${FFLAW[p.flaw]}</span>`:''}${fAdaptPill(p,rp)?' '+fAdaptPill(p,rp):''}</span></div>`; }; /* 12-11: flaw tag (as on PC rows and cards) + scout-known adaptation */
  return `${open?'':'<p class="small muted fr-off">영입 기간 아님(12월~8월 15일) · 관찰하면 조사가 쌓입니다</p>'}<div class="fr-list">${market.map(row).join('')}</div>`; }

function intlView(){return scDraftBar()+scDraftView(intlViewBody);}
