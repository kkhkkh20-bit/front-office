/* 포지션별 리그 순위 칸: click이면 누르면 전력 비교로 간다 */
/* 리그 주전 평균과 우리 주전 비교(화면 100점 척도) */
function startAvgBox(tid){ tid=tid??G.user; let A; try{ A=lgStartAvg(); }catch(e){ return ''; } const cell=(k,l)=>{ const lg=A[k], me=teamStartAvg(tid,k==='BAT'?'BAT':k); if(lg==null)return ''; const d=me==null?null:dv(me)-dv(lg); return `<span class="sa-c" title="${esc(l)}: 리그 주전 평균 ${dv(lg)}${me!=null?` · 우리 ${dv(me)}`:''}"><i>${esc(l)}</i><b>${dv(lg)}</b>${d==null?'':`<em class="${d>=0?'up':'dn'}">${d>=0?'+':''}${d}</em>`}</span>`; };
  return `<div class="eyebrow">리그 주전 평균 능력 <span class="muted">(${G.teams.length}개 구단 주전 · 초록/빨강은 우리 주전과의 차이)</span></div><div class="sa-box">${cell('BAT','야수 전체')}${PSLOTS.map(k=>cell(k,SLOTS_S[k]||SLOTK[k])).join('')}</div>`; }
function slotBar(rk,click){ return `<div class="slotbar">${PSLOTS.map(k=>click?`<button class="sl ${rkCls(rk[k].rank)}" data-a="cmpGo" data-v="${k}"><span>${SLOTS_S[k]}</span><b>${rk[k].rank}위</b></button>`:`<span class="sl ${rkCls(rk[k].rank)}"><span>${SLOTS_S[k]}</span><b>${rk[k].rank}위</b></span>`).join('')}</div>`; }
/* ---------- 카드 공용 ---------- */
/* The compact card, roster, profile and field share the same five readings.
   Keep the actual signed score separate from its visual band. */
const CND=[
  {min:2,level:4,deg:-90,l:'최상'}, {min:1,level:3,deg:-45,l:'좋음'},
  {min:-1,level:2,deg:0,l:'보통'}, {min:-2,level:1,deg:45,l:'나쁨'},
  {min:-5,level:0,deg:90,l:'최악'}
];
function condLv(p){
  const v=condOf(p);
  if(!Number.isFinite(v))return null;
  const band=CND.find(b=>v>=b.min);
  return band?{...band,v,text:v>0?'+'+v:String(v)}:null;
}
function conditionArt(L){
  return `<g color="var(--state-${L.level})"><circle cx="8" cy="8" r="7.4" fill="var(--state-ink)"/><circle cx="8" cy="8" r="7.1" stroke="currentColor" stroke-opacity="var(--form-ring)" stroke-width="1.15" fill="currentColor" fill-opacity="var(--form-disc)"/><path d="M3.9 8h8.2M8.6 4.5l3.5 3.5-3.5 3.5" transform="rotate(${L.deg} 8 8)" fill="none" stroke="var(--glyph-ink)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function moraleArt(level){
  const mouth=['M4.7 11.7Q8 6.6 11.3 11.7','M5.3 11.2Q8 9 10.7 11.2','M5.5 10.7h5','M4.9 9.8Q8 13.7 11.1 9.8','M4.3 9.1a3.8 3.8 0 0 0 7.4 0Z'][level];
  const eyes=level===4?'<path d="M4.4 6.4q1-2.3 2 0m3.2 0q1-2.3 2 0" fill="none" stroke="var(--glyph-ink)" stroke-width="1.4" stroke-linecap="round"/>':'<circle cx="5.5" cy="6" r="1.05"/><circle cx="10.5" cy="6" r="1.05"/>';
  return `<g color="var(--state-${level})" fill="var(--glyph-ink)"><circle cx="8" cy="8" r="6.85" stroke="currentColor" stroke-width="1.35" fill="currentColor" fill-opacity="var(--mood-disc)"/>${eyes}<path d="${mouth}" fill="${level===4?'var(--glyph-ink)':'none'}" stroke="var(--glyph-ink)" stroke-width="1.4" stroke-linecap="round"/></g>`;
}
function stateGlyph(art){
  return `<svg class="state-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">${art}</svg>`;
}
function condChip(p,place=''){
  if(!p||p.team==null)return '';
  const L=condLv(p);
  if(!L)return '<i class="p-state-unknown" aria-label="컨디션 정보 없음">—</i>';
  const f=p.sf&&p.sf.y===G.year?p.sf.v*.5+(p.sf.m||0):0;
  const label=`컨디션 ${L.l} (${L.text})`;
  const tip=p.team!==G.user?label:`${label} · 폼 ${f>=0?'+':''}${f.toFixed(1)} · 기분 ${moodLabel(p.mor??60)} · 피로 ${Math.round(p.fat||0)}`;
  return `<i class="cnd ca${place?' '+place:''}" role="img" aria-label="${label}" title="${tip}">${stateGlyph(conditionArt(L))}</i>`;
}
function playerStateIcon(p,kind){
  if(!p||p.team!==G.user)return '<span class="p-state-unknown" aria-label="상태 정보 없음">—</span>';
  const num=(v,fallback)=>v==null?fallback:Number.isFinite(+v)?+v:fallback;
  if(kind==='mor'){
    const m=clamp(num(p.mor,60),0,100),level=m>=80?4:m>=65?3:m>=45?2:m>=30?1:0;
    const label=`사기 ${Math.round(m)} · ${moodLabel(m)}`;
    return `<span class="p-state p-state-mor" data-state-kind="mor" data-value="${m}" role="img" aria-label="${label}" title="${label}">${stateGlyph(moraleArt(level))}<b>${Math.round(m)}</b></span>`;
  }
  if(kind==='cond'){
    const L=condLv(p);
    if(!L)return '<span class="p-state-unknown" data-state-kind="cond" aria-label="컨디션 정보 없음">—</span>';
    const label=`컨디션 ${L.l} (${L.text}) · -5~+5`;
    return `<span class="p-state p-state-cond" data-state-kind="cond" data-value="${L.v}" role="img" aria-label="${label}" title="${label}">${stateGlyph(conditionArt(L))}<b>${L.text}</b></span>`;
  }
  if(kind==='fat'){const f=clamp(num(p.fat,0),0,100),c=f>=70?'var(--bad)':f>=45?'var(--warn)':'var(--good)',n=Math.ceil(f/20),label=`피로 ${Math.round(f)} · ${fatText({...p,fat:f})}`;return `<span class="p-state p-state-fat" data-state-kind="fat" data-value="${f}" style="--state-c:${c}" role="img" aria-label="${esc(label)}" title="${esc(label)}"><b>${Math.round(f)}</b><svg viewBox="0 0 48 8" width="40" height="8" aria-hidden="true">${Array.from({length:5},(_,i)=>`<rect x="${i*10}" y="1" width="8" height="6" rx="1" fill="${i<n?'currentColor':'var(--line)'}"/>`).join('')}</svg></span>`;}
  return '';
}
function playerStateStrip(p){return `<div class="player-state-strip">${[['mor','사기'],['cond','컨디션'],['fat','피로']].map(([k,l])=>`<div><span>${l}</span>${playerStateIcon(p,k)}</div>`).join('')}</div>`;}
function rosterFoot(p){ const m=p.mor??60; const own=p.team===G.user;
  return `<span class="pc-sal"><b class="num">${money(p.sal)}</b> ${p.foreign?(p.foreign==='아시아'?'아시아쿼터':'외국인'):tContract(p)}</span>${p.injOut>0?`<span class="pill bad">부상 ${p.injOut}일</span>`:''}${p.listed?'<span class="pill warn">매물</span>':''}${own?`<span class="mood" style="--c:${m>=65?'var(--good)':m>=45?'var(--r50)':m>=30?'var(--warn)':'var(--bad)'}" title="기분: ${moodLabel(m)}"></span>`:''}`; }
function cgrid(ps,o){ o=o||{}; return `<div class="tgrid">${ps.map(p=>pcard(p,Object.assign({foot:rosterFoot(p)},typeof o==='function'?o(p):o))).join('')}</div>`; }
function sqCards(groups){
  return groups.filter(g=>g[1].length).map(([g,arr,posf])=>`<div class="grp-h"><span>${g}</span><i>${arr.length}명</i></div>${cgrid(arr,p=>({sub:`${posf&&p.isP?posf(p)+' · ':''}${p.age}세 · ${hand(p)}`}))}`).join('');
}
/* 로스터 정리: 한도를 넘으면 늘 보이고, 아니면 '정리 모드'를 켰을 때. 카드를 눌러 여러 명 고른 뒤 한 번에 방출(카페 피드백 11-09v) */
function trimNeed(){ const n=rosterN(G.user); return n>ROSTER_MAX||n+milReturns(7).length>ROSTER_MAX; }
/* 잠재력 별로 빠르게 고르기(카페 랄프111112 11-19 '잠재력 별 1,2개는 자동 방출'): 자동 방출은 만들지 않는다(되돌릴 수 없다).
   정리 모드에서 별 n개 이하를 미리 골라 주기만 하고, 방출은 늘 하던 결재(명단·정산금)를 거친다. 별은 화면에 보이는 스카우트 추정(potTierP)이고 숨은 실제 잠재력은 쓰지 않는다.
   대상은 방출 후보 풀(trimPool: 우리 국내 정식 선수) 그대로라 외국인·육성선수는 들어가지 않는다 */
function trimPotSt(p){ try{ const rp=scoutReport(p); if(!rp||rp.ofp==null)return null; const T=potTierP(rp,p); return T?T.st:null; }catch(e){ return null; } }
function trimPotIds(n){ return trimPool().filter(p=>{ const st=trimPotSt(p); return st!=null&&st<=n; }).map(p=>p.id); }
/* 방출 후보 추천(카페 12-06y): 코치진·스카우트팀이 3~8명을 한 줄 이유와 함께 권한다(relAdvice, 읽기 전용). 고르기만 하고 방출은 아래 결재에서 */
function trimDraftTag(p){
  const d=p.draft;
  let pick=d?.terr?'1차 지명':d?.pri||d?.rd===0?'우선지명':Number.isInteger(d?.rd)&&d.rd>0?d.rd+'라운드':'';
  if(pick&&Number.isInteger(d.y))pick=d.y+' '+pick;
  if(!pick){
    const origin=originOf(p);
    if(/^창단 [0-9]+R$/.test(origin))pick=origin.replace(/R$/,'라운드');
    else if(/신인 ([0-9]+R|1차|우선)$/.test(origin))pick=origin;
  }
  return pick?`<span class="pill trim-draft">${esc(pick)}</span>`:'';
}
function relAdvBox(){ let L=[]; try{ L=relAdvice(G.user); }catch(e){} if(!L.length)return ''; const m=G.mgr&&G.mgr[G.user], S=UI.trimSel||[];
  return `<details class="rel-adv" data-k="relAdv" ${UI.open&&UI.open.relAdv===false?'':'open'}><summary class="small"><b>방출 후보 추천</b> · ${m&&m.name?`${esc(m.name)} 감독과 `:''}스카우트팀 의견 ${L.length}명</summary><ul>${L.map(x=>`<li><button class="lnk" data-a="player" data-v="${x.id}">${esc(x.p.name)}</button><span class="muted small">${esc(posLabel(x.p))} · ${x.p.age}세 ${trimDraftTag(x.p)}</span><span class="small rel-adv-why">${esc(x.why)}</span><button class="btn small${S.includes(x.id)?' on':''}" data-a="trimSel" data-v="${x.id}" aria-pressed="${S.includes(x.id)}">${S.includes(x.id)?'고름':'고르기'}</button></li>`).join('')}</ul><p class="small muted">추천만 합니다. 방출은 고른 뒤 아래 버튼의 결재에서 직접 합니다.</p></details>`; }
function trimCard(){
  const need=trimNeed(); if(UI.trimHidden&&!UI.trimOn||!need&&!UI.trimOn)return '';
  const n=rosterN(G.user), over=n-ROSTER_MAX; const ret=milReturns(14); const overAll=over+ret.length; const inSea=period()==='season';
  const pool=trimPool(), show=Math.max(need?overAll+4:10,UI.trimN||0);
  const sel=relPick(UI.trimSel); UI.trimSel=sel.map(p=>p.id); const cost=sel.reduce((s,p)=>s+relCost(p).tot,0);
  const c0=pool.slice(0,show), c=c0.concat(sel.filter(p=>!c0.includes(p))); /* 잠재력으로 고른 선수는 추천 순서 밖이어도 카드로 보인다(고른 사람을 못 보고 방출하지 않게) */
  const pq=[1,2].map(n=>[n,trimPotIds(n).length]), potBar=`<div class="trim-q" aria-label="잠재력으로 빠르게 고르기"><span class="small muted">잠재력으로 고르기</span>${pq.map(([n,k])=>`<button class="btn small" data-a="trimPot" data-v="${n}" ${k?'':'disabled'}>잠재력 ★${n} 이하 선택 · ${k}명</button>`).join('')}<span class="small muted trim-qn">화면에 보이는 별(스카우트 추정) 기준입니다. 고르기만 하고, 방출은 아래 버튼의 결재에서 명단과 정산금을 확인한 뒤 됩니다.</span></div>`;
  /* 육성선수도 정리 모드에서(카페 리아네트 11-18): 정식 로스터 인원과 따로 고르고, 방출하거나 정식 선수로 올린다 */
  const ysL=domestic(G.user).filter(p=>p.ys&&p.team===G.user).sort((a,b)=>keepScore(a)-keepScore(b)); UI.trimYsSel=(UI.trimYsSel||[]).filter(id=>ysL.some(p=>p.id===id)); const ysSel=ysL.filter(p=>UI.trimYsSel.includes(p.id)), ysCost=ysSel.reduce((s,p)=>s+relCost(p).tot,0);
  const ysFoot=p=>`<span class="pill warn">육성선수</span>${trimDraftTag(p)}${rosterFoot(p)}<button class="tc-i" data-a="player" data-v="${p.id}">상세</button><button class="tc-i" data-a="trimYsUp" data-v="${p.id}">정식 등록</button>${relCost(p).tot?`<span class="small warn">정산 ${money(relCost(p).tot)}</span>`:''}`;
  const ysBox=`<div class="grp-h trim-ys"><span>육성선수</span><i>${ysL.length}/${YS_MAX}명 · 정식 로스터 인원에 들지 않음</i></div>${ysL.length?`<div class="tgrid">${ysL.map(p=>pcard(p,{act:'trimYsSel',on:UI.trimYsSel.includes(p.id),foot:ysFoot(p)})).join('')}</div>`:'<p class="small muted">육성선수가 없습니다.</p>'}`;
  const foot=p=>`${trimUnsigned(p)?'<span class="small muted">연봉 미계약 · 방출하면 재계약하지 않음</span>':''}${trimDraftTag(p)}${rosterFoot(p)}<button class="tc-i" data-a="player" data-v="${p.id}">상세</button>${!p.ys&&!p.foreign&&!p.faC&&p.sal<=100&&ysN(G.user)<YS_MAX?`<button class="tc-i" data-a="ysNow" data-v="${p.id}">육성 전환</button>`:''}${relCost(p).tot?`<span class="small warn">정산 ${money(relCost(p).tot)}</span>`:''}`;
  return `<section class="card${need?' hero':''} trimc"><header class="trim-h"><h2 class="sec">${need?'로스터 정리':'정리 모드'}</h2><button class="btn small" data-a="trimClose">‹ 선수단으로 · 정리 종료</button><button class="btn small" data-a="go" data-v="roster:mil">병역 관리 · 상무 지원</button><span class="pill${need?' bad':''}">${n}/${ROSTER_MAX}${need?` · ${over>0?`${over}명 초과`:`복귀 후 ${overAll}명 초과`}`:''}</span></header>
    ${ret.length&&need?`<p class="small warn"><b>군 복귀 예정 ${ret.length}명</b>: ${esc(milRetTxt(ret))}. 복귀까지 고려하면 <b>${overAll}자리</b>를 비워야 다시 막히지 않습니다.</p>`:''}<p class="small">${need?`${inSea?'지금':'개막 전까지'} ${ROSTER_MAX}명 이하로 줄여야 ${inSea?'진행할 수 있습니다':'합니다'}. `:''}코치진이 꼽은 방출 추천 후보입니다(현재 기량과 성장 여지가 낮은 순). <b>카드를 눌러 여러 명 고른 뒤 한 번에 방출</b>하세요. FA·다년계약 선수는 남은 계약의 절반을 정산합니다.${need?' 연봉 1억 원 이하 선수는 방출 대신 육성선수(정식 로스터 밖, 최대 15명)로 돌릴 수 있습니다.':''} ${hiI('육성선수는 정식 로스터 인원에 들지 않아 위 추천 후보에서 빠지고, 아래 육성선수 칸에 따로 모았습니다. 연봉 협상 중인 선수를 방출하면 재계약하지 않고 내보냅니다.')}</p>
    ${relAdvBox()}${potBar}<div class="tgrid">${c.map(p=>pcard(p,{act:'trimSel',on:UI.trimSel.includes(p.id),foot:foot(p)})).join('')}</div>${ysBox}
    <div class="pgr trim-a" aria-label="로스터 정리 실행"><button class="btn danger" data-a="relBatch" ${sel.length?'':'disabled'}>고른 ${sel.length}명 방출${cost?` · 정산 ${money(cost)}`:''}</button>${over>0?`<button class="btn" data-a="autoTrim">추천대로 ${over}명 방출</button>`:''}${pool.length>show?`<button class="btn small" data-a="trimMore">후보 더 보기</button>`:''}${(()=>{ const ys=sel.filter(p=>!p.ys&&!p.foreign&&!p.faC&&p.sal<=100); const room=Math.max(0,YS_MAX-ysN(G.user)); return ys.length&&room?`<button class="btn" data-a="ysBatch">고른 ${Math.min(ys.length,room)}명 육성선수 전환</button>`:''; })()}${sel.length?`<button class="btn" data-a="blkBatch">고른 ${sel.length}명 트레이드 매물 등록</button>`:''}${ysSel.length?`<button class="btn danger" data-a="ysRelBatch">고른 육성선수 ${ysSel.length}명 방출${ysCost?` · 정산 ${money(ysCost)}`:''}</button>`:''}${sel.length||ysSel.length?'<button class="btn small" data-a="trimClr">선택 해제</button>':''}<button class="btn small" data-a="trimClose">정리 종료</button></div>${UI.trimMsg?`<div class="note">${esc(UI.trimMsg)}</div>`:''}</section>`;
}
/* 다른 구단 요약: 리그 화면을 벗어나지 않고 본다 */
function teamSheet(tid){ const t=team(tid); if(!t)return ''; const g=gmOf(tid); const m=G.mgr[tid]; const rk=slotRanks(tid);
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut ts-sheet" data-stop="1" role="dialog" aria-label="${esc(tname(tid))}">
    <div class="sheet-head"><div><div class="eyebrow">구단 정보</div><h2 class="sec">${esc(tname(tid))}</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${(()=>{ /* 한 화면에(UI 3단계 3-0): 개요·사람들·우승 트로피를 탭으로. 아래 동작 버튼 줄은 늘 보인다 */
      const ppl=teamPeople(tid), T=[['main','개요'],['pos','포지션 순위'],...(ppl?[['ppl','구단 사람들']]:[]),['tro','우승 트로피']], cur=T.some(x=>x[0]===UI.tsTab)?UI.tsTab:'main';
      const body=cur==='ppl'?ppl:cur==='tro'?trophyCase(tid,true):cur==='pos'?`<div class="eyebrow">포지션별 리그 순위</div>${slotBar(rk)}${startAvgBox(tid)}`:`${teamCard(t).replace(/ data-a="[a-zA-Z]+" data-v="[^"]*" role="button" tabindex="0"/,'').replace(/<button[^>]*data-a="tpartnerGo"[^>]*>[^<]*<\/button>/g,'')}
    <dl class="kv"><dt>단장</dt><dd>${g?`${esc(g.name)}${g.age?` (${g.age}세)`:''} · ${GMT[g.trait].l} · 친분 ${relLabel(t.rel)}`:'-'}</dd><dt>구단 사정</dt><dd>${esc(needText(tid))}</dd><dt>팀 분위기</dt><dd>${chemLine(tid)}</dd><dt>신인 지명권</dt><dd>${esc(pkSummary(tid))}</dd></dl>`;
      return `<div class="chips ps-tabs" role="tablist" aria-label="구단 정보 구역">${T.map(([k,l])=>`<button type="button" role="tab" data-a="tsTab" data-v="${k}" class="${k===cur?'on':''}" aria-selected="${k===cur}">${l}</button>`).join('')}</div><div class="ts-body ts-${cur}">${body}</div>`; })()}
    <div class="row" style="margin-top:10px"><button class="btn primary" data-a="teamInspect" data-v="${tid}">구단 정보·연대기</button><button class="btn" data-a="lteamRos" data-v="${tid}">선수단 보기</button>${tradeOpen()?`<button class="btn" data-a="tpartnerGo" data-v="${tid}">트레이드 협상</button>`:''}</div>
  </div></div>`; }
/* 다른 구단 사람들(카페 11-09c): 구단주 성향·시즌 목표, 감독, 코치진. 감독·OB 출신 코치는 누르면 인물 창 */
function teamPeople(tid){ const t=team(tid); if(!t||tid===G.user)return ''; const B=bossOf(tid), m=G.mgr[tid], C=coachesOf(tid), ow=OWNER[t.owner];
  const it=(av,nm,sub,rt,at)=>`<div class="item wa"${at||' style="cursor:default"'}>${av}<span class="nm">${nm}</span><span class="sub">${sub}</span>${rt?`<span class="rt">${rt}</span>`:''}</div>`;
  const own=it(avImg({persona:'own',pid:B.own.id,team:tid,age:B.own.age,name:B.own.name}),`구단주 ${esc(B.own.name)} <span class="pill">${esc(ow.label)}</span>`,esc(OWNTRAIT[t.owner]||ow.msg),`<span class="small">목표 ${goalRankOf(tid)}위 이내</span><br><span class="small muted">${modeLabel(t)}</span>`,` data-a="person" data-v="oown:${tid}" role="button" tabindex="0"`)+it(avImg(B.ceo.self?Object.assign(meAv(),{team:tid}):{persona:'staff',pid:B.ceo.id,team:tid,age:B.ceo.age,name:B.ceo.name}),`사장 ${esc(B.ceo.name)}${B.ceo.self?' (겸 단장)':''}`,esc(B.ceo.car||''),'',` data-a="person" data-v="oceo:${tid}" role="button" tabindex="0"`);
  const mg=m?(mgrFix(m),it(avImg({persona:'mgr',pid:m.id,team:tid,age:m.age,name:m.name}),`감독 ${esc(m.name)} <span class="small muted">${m.age}세</span>${obTag(m.ob)}`,esc(mgrType(m).n+(m.career?' · '+m.career:'')),'',` data-a="person" data-v="omgr:${tid}" role="button" tabindex="0"`)):it('','감독 빈자리','','');
  const cs=CKEYS.filter(k=>C[k]).map(k=>{ const c=C[k]; return it(avImg({persona:'coach',pid:c.id,name:c.name,age:c.age,team:tid}),`${esc(c.name)} <span class="small muted">${c.age}세</span>${obTag(c.ob)}`,`${esc(CROLE[k].l)} · 기본 지도 ${dv(c.sk)} · 기본 육성 ${dv(c.dv)}`,'',` data-a="person" data-v="oc:${tid}:${k}" role="button" tabindex="0"`); }); /* 모든 코치를 카드로(카드 안에 OB면 선수 시절 버튼) */
  return `<div class="eyebrow" style="margin-top:10px">구단주 · 감독</div><div class="list">${own}${mg}</div><div class="eyebrow" style="margin-top:10px">코치진 ${cs.length}명</div>${cs.length?`<div class="list">${cs.join('')}</div>`:'<p class="small muted">코치가 없습니다.</p>'}`; }
function teamCard(t){
  const live=period()==='season'||period()==='post'; const st=live?standingsNow():(G.history[G.history.length-1]||{}).order||[];
  const rk=tieRank(st,t.id); const rec=st.find(o=>o.tid===t.id);
  const top=playersOf(t.id).map(p=>({p,v:ovr(p)})).sort((a,b)=>b.v-a.v).slice(0,3).map(x=>x.p);
  const m=G.mgr[t.id]; const ci=capInfo(t.id); const me=t.id===G.user;
  return `<div class="tcard teamc${me?' me':''}" data-a="${me?'tab':'lteam'}" data-v="${me?'roster':t.id}" role="button" tabindex="0" style="--th:${tpal(t)[0]}">
    <div class="tc-top">${badge(t.id,46)}<div class="tc-id"><b>${esc(tfull(t))}</b><span>${rk?`${live?'현재':'지난 시즌'} ${uiRaceTxt(t.id,rk+'위',st,live)} · ${rec.w}승 ${rec.l}패${rec.t?` ${rec.t}무`:''}`:''}</span></div>
      <div class="tc-rt"><div><span>전력</span>${(()=>{const k=preSeasonY()?projNow().findIndex(x=>x.tid===t.id)+1:(()=>{ const PR=new Map(G.teams.map(x=>[x.id,projRating(x.id)])); return [...G.teams].sort((x,y)=>PR.get(y.id)-PR.get(x.id)).findIndex(x=>x.id===t.id)+1; })(); /* 개막 전에는 홈·구단주 목표 예상 순위와 같은 값(검수 11-14) */ return `<b class="rc" style="--c:${k<=2?'var(--r65)':k<=5?'var(--r55)':k<=8?'var(--r45)':'var(--r35)'}">${k}위</b>`;})()}</div></div></div>
    <div class="tc-arch"><span class="pill ${t.mode==='contend'?'good':'warn'}">${modeLabel(t)}</span><span class="pill">구단주 ${OWNER[t.owner].label}</span>${me?'<span class="pill acc">우리 구단</span>':''}</div>
    <div class="teamc-top">${top.map(p=>`<span>${avImg(p)}<b>${esc(p.name)}</b><i>${posLabel(p)}</i></span>`).join('')}</div>
    <dl class="tsum"><div><dt>감독</dt><dd>${m?esc(m.name):'빈자리'}</dd></div><div><dt>캡 산정액</dt><dd class="num" style="color:${ci.over?'var(--bad)':'inherit'}">${money(ci.pay)}</dd></div><div><dt>${me?'현금':'단장 관계'}</dt><dd class="num">${me?money(t.cash):t.rel}</dd></div></dl>
    ${me?'':`<div class="tc-ft"><span class="relbar"><i style="width:${t.rel}%"></i></span><button class="tc-i go" data-a="tpartnerGo" data-v="${t.id}">트레이드</button></div>`}
  </div>`;
}
function scoutCard(s,btn){
  return `<div class="tcard" style="cursor:default"><div class="tc-top">${avImg({persona:'staff',role:'scout',pid:s.id,name:s.name,age:s.age,team:staffOwned('scout',s.id)===s?G.user:null})}<div class="tc-id"><b>${staffNameLink(s,'scout')}${s.age?` <span class="small muted" style="white-space:nowrap">${s.age}세</span>`:''}${obTag(s.ob)}</b><span>${SROLE[s.role||'am']} · ${(s.role==='intl'?IREG[s.region].l:s.region)} 담당${s.role!=='intl'&&typeof scHomeTxt==='function'?` · 고향 ${esc(scHomeTxt(s))}${typeof scHomeReg==='function'&&scHomeReg(s)===s.region?' · 고향 권역 인맥 보너스':''}`:''} · 연봉 ${money(s.sal)}</span>${s.car||s.spec?`<span class="small muted">${esc(s.car||'')}${s.spec?` <span class="pill acc">${SC_SPEC[s.spec]}</span>`:''}</span>`:''}</div>
    <div class="tc-rt"><div><span>능력</span><b class="stars">${'★'.repeat(s.skill)}<i>${'★'.repeat(5-s.skill)}</i></b></div></div></div>
    <p class="dnote">${['','오차가 매우 큽니다.','오차가 큰 편입니다.','평균적인 눈썰미입니다.','정확한 편입니다. 면담 평가도 가능합니다.','리그 최고 수준의 눈입니다.'][s.skill]}${s.skill>=3?' 담당 지역 선수 면담 평가를 받을 수 있습니다.':''}</p>
    ${staffBioBox(s,'scout',staffOwned('scout',s.id)===s?G.user:null)}<div class="tc-ft">${btn}</div></div>`;
}

