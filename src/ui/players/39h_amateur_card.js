/* ===== Amateur (high school / university) player card, laid out like the pro card (owner 12-05) =====
   Tabs: 능력 = photo card + compact profile + estimated ratings as ranges; 보고서 = scout opinion; 기록 = 학년별 기록; 일대기 unchanged.
   Every number here is the scout's estimate (scoutShow ranges). Confidence and risk come from amConf/amRisk (88_draft_view). */
function amGradeTxt(p){ return draftOrigin(p)||(p.college?'대학 4학년':'고교 3학년'); }
function amOverview(p,rp){
  const SS=scoutShow(p,rp), rg=v=>showRg(SS.rg(v)), keys=p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
  const tools=keys.map(k=>(rp.tools||[]).find(t=>t.k===k)).filter(Boolean);
  const fact=(l,v)=>`<div class="pf-fact"><span>${l}</span><b>${v}</b></div>`;
  const ph=!!portraitUploaded(p)||!!face6Src(p);
  const cur=SS.cur?(SS.cur.lo!=null?`${SS.cur.mid}<small class="pf-rg-s">${SS.cur.lo}~${SS.cur.hi}</small>`:SS.cur.mid):'?';
  const hsx=!draftOrigin(p)&&!p.college&&typeof hsStarN==='function'?(()=>{ try{ return hsStarN(p); }catch(e){ return null; } })():null; /* cafe 12-06h3: HS seniors: 현재 on the HS-stage scale (gold), 잠재 on the pro scale (sky), one glyph per star */
  const pot=rp.ofp!=null?(hsx?hsStarRow(potTierP(rp,p).st,'pot'):potStars(potTierP(rp,p).st)):'<span class="muted">관찰 후 판단</span>';
  const card=`<section class="card pf-fmcard am-fmcard${ph?' ph':''}"><div class="pf-fm-face">${avImg(p,true)}${p.school?`<span class="pf-fm-team" title="${esc(schNm(p.school))}">${schBadge(p.school,22)}</span>`:''}${cimgBtns(cimgKey(p))}</div>
    <div class="pf-fm-name"><b>${esc(p.name)} <button class="pe-b" data-a="pEditOpen" data-v="${p.id}" title="이름·얼굴 바꾸기">고치기</button></b><span>${esc(posLabel(p))} · ${pAgeHtml(p)} · ${esc(handFull(p))}</span><span class="am-grade">${p.school?esc(schNm(p.school))+' · ':''}${amGradeTxt(p)}</span></div>
    <div class="pf-fm-key"><div><span>현재 능력 추정${hsx?' <small>고교 무대</small>':''}</span><b class="pf-fm-pot">${hsx?hsStarRow(hsx.cur,'cur'):currentAbilityStars(rp)}</b><b class="pf-current-score" style="color:${rp.cur!=null?rcol(rp.cur):'var(--muted)'}">${cur}</b><small>스카우트 추정</small></div><div><span>잠재력 추정${hsx?' <small>프로 기준</small>':''}</span><b class="pf-fm-pot">${pot}</b></div></div></section>`;
  const sc=bestScout(p.region,p);
  const prof=`<section class="card am-prof"><h3>아마추어 프로필</h3>${p.ndraft?fact('입단 경로',esc(NDRAFT[p.ndraft.kind][1])):''}${fact('학교',`${schBadge(p.school,16)}${esc(schNm(p.school)||'-')}`)}${fact('학년',`${amGradeTxt(p)} · 드래프트 대상`)}${fact('체격',`${p.ht||'-'}cm · ${p.wt||'-'}kg`)}${fact(p.isP?'최고 구속':'1루 도달',p.isP?`${amVmax(p)}km/h <small class="muted">아마 대회</small>`:`${p.amRun||runOf(p)}초`)}${fact('언론 순위',`${p.press||'-'}위`)}${fact('의료 기록',p.amInj?esc(p.amInj):'특이 사항 없음')}${fact('지역',esc(p.region||'-'))}${fact('경기 관찰',esc(amObsTxt(p)))}${sc&&sc.skill>=3?fact('면담 평가',esc(mentalSum(p))):''}</section>`;
  // Use the same range midpoint and first-team reference as the radar.
  const small=dv20(), ref=radarReference();
  const pct=v=>clamp(small?(v-20)*100/60:v,0,100);
  const bar=t=>{
    const r=SS.rg(t.cur), label=showRg(r);
    if(!r)return `<div class="am-bar"><span class="am-bl">${TOOLK[t.k]}</span><span class="am-bt"></span><b>?</b></div>`;
    const lo=pct(r.lo??r.mid), hi=pct(r.hi??r.mid), mid=pct(ratingMid(label));
    const width=Math.max(1.5,hi-lo), left=Math.min(lo,100-width);
    return `<div class="am-bar" title="${esc(TOOLK[t.k])} 추정 ${label}"><span class="am-bl">${TOOLK[t.k]}</span><span class="am-bt"><i class="am-bb" style="left:${left}%;width:${width}%;background:${rcol(t.cur)}"></i><i class="am-bm" style="left:${mid}%"></i><i class="am-ba" style="left:${pct(ref)}%"></i></span><b style="color:${rcol(t.cur)}">${label}</b></div>`; };
  const core=`<section class="card am-core"><div class="pf-section-title"><h3>핵심 능력 추정 <span class="small muted">${small?'20–80':'100점'} · 1군 기준 ${ref}</span></h3></div>${tools.length?tools.map(bar).join(''):'<p class="small muted keep">평가 자료가 없습니다.</p>'}<p class="small muted keep">막대 폭이 스카우트 추정 범위입니다. 관찰이 늘고 스카우트가 정확할수록 좁아집니다.</p></section>`;
  /* 세부 능력: only rows derived from the estimated tools (no measured or hidden values). */
  const d=tools.length?detailOf(p,{...rp,tools:rp.tools}):null;
  const G2=d?d.groups.filter(g=>!['구종','투구 정보'].includes(g[0])).map(g=>[g[0],g[1].filter(r=>!r[2]&&(g[0]!=='수비'||r[0]==='종합 수비')&&r[0]!=='내구성'&&r[0]!=='회복력')]).filter(g=>g[1].length):[];
  const row=([l,v])=>profileMetric(l,rg(v),{help:attrHelp(l),range:true});
  const attrs=`<section class="card pf-attributes am-attrs"><div class="pf-section-title"><h3>세부 능력 추정 <button class="tc-i" data-a="attrHelp" aria-label="능력치 설명" title="능력치마다 어디에 영향을 주는지">${ICO.info}</button></h3></div><div class="am-attr-grid">${G2.length?G2.map(g=>`<section class="pf-attribute-group"><h3>${g[0]}</h3>${g[1].map(row).join('')}</section>`).join(''):'<p class="small muted keep">평가 자료가 없습니다. 스카우트 관찰이 필요합니다.</p>'}</div>${UI.attrHelpOpen?`<div class="note">${attrHelpList()}</div>`:''}</section>`;
  const radar=d?`<section class="card pf-radar am-radar"><h3>능력 차트</h3>${radarSVG(d.radar,false,true,SS.rg&&!rp.exact?rg:null,d.exact)}${radarKey(!rp.exact)}</section>`:'';
  return `<div class="am-ov"><aside class="am-side">${card}${prof}</aside><main class="am-main">${core}${attrs}</main><aside class="am-ins">${traitPlayerBox(p)}${radar}</aside></div>`;
}
/* 보고서: scout opinion (outlook, risk, confidence, evidence). Tags appear only here. */
function amReportTab(p){ const rp=rpOwnView(p,scoutReport(p)); const V=draftView(p,rp), R=amRisk(p,rp), C=amConf(p,rp), n=obsCount(p,G.user), cl=draftClaim(p);
  const pill=(t,c)=>`<span class="pill${c?' '+c:''}">${esc(t)}</span>`;
  const tags=`${pill(rp.arch,'acc')}${rp.role?pill('장래 '+rp.role):pill('잠재력 판단 전')}${pill('위험도 '+R.lv,R.lv==='높음'?'bad':R.lv==='낮음'?'good':'')}${rp.ofp!=null?pill('확신 '+C):''}${rp.eta?pill(`1군까지 약 ${rp.eta}년`):''}`;
  const row=(l,v)=>`<div class="am-rp-row"><span>${l}</span><p>${esc(v)}</p></div>`;
  const log=(typeof obsLogList==='function'?obsLogList(p):[]).slice(-4).reverse();
  return `<section class="card am-report"><div class="row between"><h2 class="sec">스카우트 의견</h2><span class="small muted">${esc(rp.who)}</span></div><div class="row am-tags">${tags}</div>
    ${row('성장 전망',V.fut)}${row('관찰 의견',V.obs)}${row('위험도 '+R.lv,R.txt)}${row('확신 '+(rp.ofp!=null?C:'-'),rp.ofp==null?'관찰 전이라 잠재력과 확신을 판단하지 않았습니다.':`관찰 ${n}회 · 스카우트 정확도 ${rp.conf}. 관찰이 2회 미만이면 '낮음', 4회 미만이면 '보통'까지만 줍니다.`)}${cl?row('스카우트 주장',draftClaimTxt(cl)+'. 틀릴 수 있습니다.'):''}</section>
    <section class="card am-evidence"><h3>근거</h3>${row('확인된 기록',V.rec)}${row('경기 관찰',amObsTxt(p))}${log.length?`<div class="am-rp-row"><span>최근 관찰</span><p>${log.map(r=>`<span class="muted">${dmd(r[0])} · ${esc(r[1]||'')}</span> ${esc(r[2]||'')}`).join('<br>')}</p></div>`:''}${(()=>{ const sc=bestScout(p.region,p); return sc&&sc.skill>=3?row('면담 평가',mentalSum(p)):''; })()}<p class="small muted keep">아마추어 선수의 능력치는 스카우트 추정입니다. 지명하면 우리 코치진이 정확히 파악합니다.</p></section>`; }
/* 기록: 학년별 기록 */
function amRecTab(p){ return `<section class="card am-rec">${colCardHead('학년별 기록',p.amY&&p.amY.length?amYearKey(p):null)}${p.amSim?`<p class="small">${amTrendHtml(p,!!p.isP,!!p.college,true)}${amSlTag(p)}</p>${amSlHint(p)?`<p class="small">스카우트: ${esc(amSlHint(p))}</p>`:''}`:''}${amYearTable(p,1)}${typeof cvHsTable==='function'?cvHsTable(p):''}${amEarlierRows(p)}${amNotes(p).map(t=>`<p class="small amn">${esc(t)}</p>`).join('')}</section>`; }
