/* ---------- 리그 > 협회: 협회장, 실행위원회 상한 표결, 선거 기록 ---------- */
function assocView(){ const A=asInit(); const H=A.head; const S=AS_STANCE[H.stance]; const cap=capOf(G.year); const near=cmtNear();
  const elTxt=A.next?`차기 ${ASSOC.head}: ${esc(A.next.name)}(${A.next.since}년 1월 취임).`:H.until===G.year?'올해 선거가 있습니다: 11월 10일 후보 발표, 12월 15일 이사회 추천.':`다음 선거는 ${H.until}년 12월입니다.`; /* PC·모바일 같은 문구(검수 11-09zzd) */
  const head=csec(`${ASSOC.name}(${ASSOC.s}) ${hiI(`협회장 임기는 3년입니다. ${G.teams.length}개 구단 사장 중 4분의 3 이상이 추천하면 구단주 총회에서 선출합니다.`)}`,`<div class="aslist">
    <div><span class="muted">${ASSOC.head}</span><b>${esc(H.name)}</b> · ${H.age}세 · ${esc(H.car)}</div>
    <div><span class="muted">성향</span><b>${S.l}</b> · ${S.d}</div>
    <div><span class="muted">임기</span>${H.since}~${H.until}년${H.terms>1?` (${H.terms}선)`:''}</div>
    ${G.unemp?'':`<div><span class="muted">우리 구단과</span>${asRelLabel()}</div>`}</div>
    <p class="small">${elTxt}</p>`);
  const ruleText=G.teams.length+'개 구단 단장이 먼저 표결합니다. 과반이 지지한 안만 이사회에 올립니다. '+finCapRules();
  const policy=finCapPolicy(G.year+1), floor=G.year>=2027?floorOf(G.year):0;
  const floorTxt=floor?moneyY(floor,G.year):'2027년 도입', capTxt=moneyY(cap,G.year);
  const ownPay=G.unemp?0:Math.round(cmtRatio(team(G.user))*cap);
  const ownFloor=!floor?'미적용':fNewBonus(G.user,G.year)?'유예':ownPay>=floor?'충족':moneyY(floor-ownPay,G.year);
  const rule=csec(`실행위원회(단장 회의) ${hiI(ruleText)}`,`
    <p class="small keep">${policy}</p>
    <div class="tiles"><div class="tile"><span class="g">${near.length}곳</span><span class="l">${asInit().snap&&asInit().snap.y===G.year?'올 시즌':'지금'} 상한 90% 이상</span></div><div class="tile"><span class="g">${capTxt}</span><span class="l">${G.year}년 상한</span></div><div class="tile"><span class="g">${floorTxt}</span><span class="l">하한</span></div></div>
    ${near.length?`<p class="small muted">${near.map(t=>`${esc(tshort(t.id))} ${cmtPct(cmtRatio(t))}`).join(' · ')}</p>`:''}`);
  const rows=A.cmt.map(r=>!r.held?`<div class="item"><b>${r.y}년</b> ${r.idx&&(r.fin??.03)>0?`자동 조정 +${Math.round((r.fin??.03)*100)}%`:"동결"} <span class="small muted">· 소집 요건 미달(90% 이상 ${r.n}곳)</span></div>`:
    `<details class="item"><summary><b>${r.y}년</b> ${pctTxt(r.fin)} <span class="small muted">· 90% 이상 ${r.n}곳${r.kpa?' · 선수협 요구로 임시 소집':''} · 1차 ${Object.keys(r.t1||{}).map(Number).filter(o=>r.t1[o]).sort((a,b)=>a-b).map(o=>`${pctTxt(o)} ${r.t1[o]}`).join(' / ')}${r.run?` · 결선 ${pctTxt(r.run.a)} ${r.run.ca} : ${pctTxt(r.run.b)} ${r.run.cb}`:''}${r.adj?` · 이사회 ${r.adj==='down'?'하향':'상향'} 조정(${esc(r.head)})`:''}</span></summary>
      ${r.brake?`<p class="small keep">인상 한도 적용 · ${pctTxt(r.brake.from)} → ${pctTxt(r.brake.to)}${r.brake.reason?' · '+cmtReason({...r.brake,y:r.y}):''}</p>`:''}
      <div class="list">${G.teams.map(t=>{ const v=r.vote[t.id]; return `<div class="row between small"><span>${badge(t.id,18)} ${esc(tshort(t.id))}${t.id===G.user?' (우리)':''}</span><span>${v==null?'기권':pctTxt(v)}${(r.sw||[]).includes(t.id)?' · 우리 안에 동조':''}</span></div>`; }).join('')}</div></details>`).join('');
  const hist=csec('상한 결정 기록',rows||'<p class="small muted">2028년 12월 첫 회의 전입니다. 2026~2028년 상한은 이미 정해져 있습니다.</p>');
  const els=A.els.map(E=>`<details class="item"><summary><b>${E.y}년 선거</b> ${E.win!=null?`${esc(E.c[E.win].name)} 당선(${AS_STANCE[E.c[E.win].stance].l})`:'추천 무산'}${E.uv!=null?` <span class="small muted">· ${E.uvT==null||E.uvT===G.user?'우리':esc(tshort(E.uvT))+'(전 소속)'} 지지: ${esc(E.c[E.uv].name)}</span>`:''}</summary>
    <p class="small">${E.rounds.map(r=>r.yes!=null?`${r.l}: 찬성 ${r.yes} / 반대 ${r.no}`:`${r.l}: ${E.c.map((c,j)=>`${esc(c.name)} ${r.cn[j]}`).join(' / ')}`).join('<br>')} · 추천 기준 ${Math.ceil(G.teams.length*.75)}표</p></details>`).join('');
  if(fmOn()){ /* PC(FM식): 협회장 | 경쟁균형세(상한·하한·구단별 상한 대비 연봉) | 상한 결정 기록 · 협회장 선거 기록 */
    const R=G.teams.map(t=>({t,r:cmtRatio(t)})).sort((a,b)=>b.r-a.r);
    const ratio=R.map((x,i)=>`<div class="fx-odd${x.t.id===G.user?' me':''}"><span>${i+1}</span>${badge(x.t.id,16)}<b>${esc(tnick(x.t))}</b><p class="fx-bar"><i class="${x.r>1?'bad':x.r>=CMT_TH?'warn':''}" style="width:${clamp(x.r/1.2*100,2,100)}%"></i></p><em class="${x.r>=CMT_TH?'neg':''}">${cmtPct(x.r)}</em></div>`).join('');
    return `<div class="fmx fmx-fit fmx-as nolink ws-own">${fxBox('fxa-hd',fxHead(`${ASSOC.name}(${ASSOC.s})`,`${ASSOC.head} 임기 ${H.since}~${H.until}년`),`<div class="fx-facts">${fxFact(ASSOC.head,`${esc(H.name)}<small>${H.age}세 · ${esc(H.car)}</small>`)}${fxFact('성향',S.l)}${fxFact('임기',`${H.since}~${H.until}년${H.terms>1?` (${H.terms}선)`:''}`)}${G.unemp?'':fxFact('우리 구단과',asRelLabel())}</div><p class="fx-none">${S.d}</p>`)}${fxBox('fxa-ru',fxHead('회의와 선거','이사회 · 실행위원회'),`<h4>선출 방식 ${hiI('협회장 임기는 3년입니다. 10개 구단 사장 중 4분의 3 이상이 추천하면 구단주 총회에서 선출합니다.')}</h4><p class="fx-none">${elTxt}</p><h4>실행위원회(단장 회의) ${hiI('10개 구단 단장이 먼저 표결합니다. 과반이 지지하면 이사회(사장단)에 올라가며, 대부분 그대로 의결됩니다.')}</h4><p class="fx-none">단장 과반 지지 → 이사회 의결</p>${terrMini()}${lg2Mini()}`)}${fxBox('fxa-cap',fxHead(`경쟁균형세 ${hiI(ruleText)}`,`${G.year}년 상한 ${capTxt} · 하한 ${floorTxt}`),`<div class="fx-facts">${fxFact(`${G.year}년 상한`,capTxt)}${fxFact('하한',floorTxt)}${fxFact(`${A.snap?.y===G.year?'올 시즌':'지금'} 상한 90% 이상`,near.length+'곳')}</div>${G.unemp?'':`<div class="fx-facts">${fxFact('우리 캡 산정액',moneyY(ownPay,G.year))}${fxFact('상한까지',moneyY(cap-ownPay,G.year))}${fxFact('하한까지',ownFloor)}</div>`}<p class="fx-none">${policy}</p><h4>구단별 상한 대비 연봉</h4>${ratio}`,fxBtn('go','club:fin','재정'))}${fxBox('fxa-hi',fxHead('상한 결정 기록',A.cmt.length?A.cmt.length+'건':'회의 전'),rows||'<p class="fx-none">2028년 12월 첫 회의 전입니다. 2026~2028년 상한은 이미 정해져 있습니다.</p>')}${fxBox('fxa-el',fxHead('협회장 선거 기록',A.els.length?A.els.length+'회':'선거 전'),els||'<p class="fx-none">아직 선거가 없었습니다.</p>')}</div>`; }
  return head+rule+terrBox()+(lg2Mini()?csec('양대 리그',lg2Mini(true)):'')+hist+csec('협회장 선거 기록',els||'<p class="small muted">아직 선거가 없었습니다.</p>');
}

/* ---------- 신인 1차 지명(연고 지명) 부활·폐지 안건(10b_terr_pick) ---------- */
function terrBox(){ const S=terrSt(), on=terrOn(G.year+1)||S.on, P=S.prop&&S.prop.y===G.year&&!S.prop.done?S.prop:null, why=terrCanPropose();
  const rows=G.teams.map(t=>({t,sh:terrShare(t.id)})).sort((a,b)=>b.sh-a.sh).map(({t,sh})=>`<tr class="${t.id===G.user?'me':''}"><td style="text-align:left">${badge(t.id,14)} ${esc(tshort(t.id))}</td><td>${esc(terrLabel(t.id))}</td><td class="num ${sh>=1.1?'good':sh<=.9?'bad':''}">${Math.round(sh*100)}%</td></tr>`).join('');
  const hist=(S.hist||[]).slice().reverse().slice(0,4).map(h=>`<div class="item row between"><span>${h.y} ${h.kind==='on'?'부활':'폐지'} 안건 <span class="small muted">${esc(tshort(h.by))} 상정</span></span><b class="${h.pass?'good':'bad'}">${h.pass?'가결':'부결'} ${h.yes}:${h.no}</b></div>`).join('');
  return csec(`신인 1차 지명(연고 지명) ${hiI('1라운드 앞에서 구단마다 연고 권역 출신 후보 1명을 먼저 지명하는 제도입니다(건너뛸 수 있음). 지금은 전면 드래프트가 기본이고, 단장이 실행위원회에 안건을 올려 12월 10일 표결에서 과반이면 다음 해 드래프트부터 바뀝니다. 연고 유망주 몫(권역 고교 비중 ÷ 그 권역 구단 수)이 큰 구단일수록 찬성하고, 안건을 올린 단장과 친한 구단은 조금 기웁니다. 표결 뒤 ${TERR_GAP}년은 다시 올릴 수 없습니다.')}`,
    `<div class="row between wrap gap"><span>지금 제도 <b>${S.on?`1차 지명 시행${S.from>G.year?` (${S.from}년부터)`:''}`:'전면 드래프트(1차 지명 없음)'}</b></span>${P?`<span class="pill warn">${P.kind==='on'?'부활':'폐지'} 안건 상정됨 · 12월 10일 표결</span>`:`<button class="btn small" data-a="terrProp"${why?' disabled title="'+esc(why)+'"':''}>${S.on?'폐지':'부활'} 안건 상정</button>`}</div>${why&&!P?`<p class="small muted keep">${esc(why)}</p>`:''}
    <div class="tblwrap terr-t"><table class="tbl"><thead><tr><th style="text-align:left">구단</th><th>연고 권역</th><th title="리그 평균 100%">연고 유망주 몫</th></tr></thead><tbody>${rows}</tbody></table></div>${hist?`<div class="list">${hist}</div>`:''}`); }
Object.assign(A,{ terrProp(){ const e=terrPropose(); toast(e||'안건을 올렸습니다. 12월 10일 실행위원회에서 표결합니다.'); save(); render(); } });
Object.assign(GUARD,{ terrProp(){ if(terrCanPropose())return null; const S=terrSt(); return {head:'실행위원회 안건',kind:'리그',noMail:true,subj:`신인 1차 지명(연고 지명) ${S.on?'폐지':'부활'} 안건을 올릴까요?`,ok:'상정',no:'취소',lines:[`우리 연고 유망주 몫: 리그 평균의 ${Math.round(terrShare(G.user)*100)}%`,'12월 10일 단장 회의에서 표결합니다. 결과와 상관없이 3년은 다시 올릴 수 없습니다.']}; } });

/* 12-10 two leagues (89b_two_leagues): status, agenda button, league names. Empty below 14 clubs (dormant) */
function lg2Mini(box){ if(G.teams.length<LG2_PROP&&!G.lg2)return ''; const S=G.lg2||{}, P=S.prop&&S.prop.y===G.year&&!S.prop.done?S.prop:null, why=lg2CanPropose(), h=(S.hist||[]).slice(-1)[0];
  const tip=hiI(`${LG2_PROP}구단부터 실행위원회에 양대 리그 전환 안건을 올릴 수 있고, ${LG2_MUST}구단이 되면 협회가 해마다 표결에 부칩니다(12월 12일, 기권을 뺀 과반). 부결되면 이듬해 다시 표결하고, 그때까지 신생 구단은 더 들어오지 않습니다. 가결되면 지역(북쪽·남쪽)으로 반씩 나누고, 그 뒤 신생 구단은 리그마다 하나씩 두 구단이 함께 들어옵니다(최대 ${EXP_MAX}구단).
정규시즌 144경기(같은 리그와 더 많이, 다른 리그와는 인터리그), 리그별 클라이맥스 뒤 한국시리즈, 올스타전은 리그 대항. 드래프트·FA·트레이드·연봉 상한은 하나입니다.`);
  const now=S.on?`<b>양대 리그</b>${S.from>G.year?` (${S.from}시즌부터)`:''} · ${[0,1].map(i=>`${esc(lg2Name(i))} ${G.teams.filter(t=>S.L&&S.L[t.id]===i).length}구단`).join(' · ')}${lg2Split()||S.from>G.year?'':' · 구단 수가 짝수가 되는 시즌부터'}`:'<b>단일 리그</b>';
  const ren=S.on&&!G.unemp?`<div class="row wrap gap lg2-ren">${[0,1].map(i=>`<input id="lg2n${i}" maxlength="8" value="${esc(lg2Name(i))}" aria-label="리그 ${i+1} 이름" style="width:7.5em"><button class="btn small" data-a="lg2Ren" data-v="${i}">이름 바꾸기</button>`).join('')}</div>`:'';
  const btn=S.on?'':P?`<span class="pill warn">양대 리그 전환 안건 상정됨 · 12월 12일 표결</span>`:G.unemp?'':`<button class="btn small" data-a="lg2Prop"${why?' disabled title="'+esc(why)+'"':''}>전환 안건 상정</button>${why?` <span class="small muted">${esc(why)}</span>`:''}`;
  const body=`<p class="${box?'small':'fx-none'}">지금: ${now}${h?` · ${h.y} 전환안 ${h.pass?'가결':'부결'} ${h.yes}:${h.no}`:''}</p>${btn}${ren}`;
  return box?body:`<h4>양대 리그 ${tip}</h4>${body}`; }
Object.assign(A,{ lg2Prop(){ const e=lg2Propose(); toast(e||'안건을 올렸습니다. 12월 12일 실행위원회에서 표결합니다.'); save(); render(); },
  lg2Ren(v){ const el=typeof document!=='undefined'?document.getElementById('lg2n'+v):null, e=lg2Rename(+v,el&&el.value); toast(e||'리그 이름을 바꿨습니다.'); save(); render(); } });
/* PC 협회 화면 '회의와 선거' 칸의 1차 지명 줄 */
function terrMini(){ const S=terrSt(), P=S.prop&&S.prop.y===G.year&&!S.prop.done?S.prop:null, why=terrCanPropose(), h=(S.hist||[]).slice(-1)[0];
  const top=G.teams.map(t=>({t,sh:terrShare(t.id)})).sort((a,b)=>b.sh-a.sh);
  return `<h4>신인 1차 지명(연고 지명) ${hiI('1라운드 앞에서 구단마다 연고 권역 출신 후보 1명을 먼저 지명하는 제도입니다(건너뛸 수 있음). 단장이 안건을 올리면 12월 10일 표결하고, 과반이면 다음 해 드래프트부터 바뀝니다. 연고 유망주 몫이 큰 구단일수록 찬성하고, 안건을 올린 단장과 친한 구단은 조금 기웁니다. 표결 뒤 '+TERR_GAP+'년은 다시 올릴 수 없습니다. 연고 유망주 몫(리그 평균 100%): '+top.map(x=>tshort(x.t.id)+' '+terrLabel(x.t.id)+' '+Math.round(x.sh*100)+'%').join(' · '))}</h4>
    <p class="fx-none">지금: <b>${S.on?`1차 지명 시행${S.from>G.year?` (${S.from}년부터)`:''}`:'전면 드래프트'}</b>${G.unemp?'':` · 우리 연고 몫 ${Math.round(terrShare(G.user)*100)}%`}${h?` · ${h.y} ${h.kind==='on'?'부활':'폐지'}안 ${h.pass?'가결':'부결'} ${h.yes}:${h.no}`:''}</p>
    ${P?`<span class="pill warn">${P.kind==='on'?'부활':'폐지'} 안건 상정됨 · 12월 10일 표결</span>`:`<button class="btn small" data-a="terrProp"${why?' disabled title="'+esc(why)+'"':''}>${S.on?'폐지':'부활'} 안건 상정</button>${why?` <span class="small muted">${esc(why)}</span>`:''}`}`; }

/* ---------- 리그 > 협회 > 도시·시장 (88c_city_pop): city population, fan share, ballpark readiness, clubs, expansion candidate score.
   Pure render: popGet/popExpScores never write G. Grouped by region (header rows) so phones keep 6 narrow columns. ---------- */
function popArrow(d){ return d>=.5?'<i class="good">▲</i>':d<=-.5?'<i class="bad">▼</i>':''; }
/* club page line: "울산 인구 108만▼ · 야구 팬 27%" (short: without the city; ▲▼ = last 10 seasons) */
function popClubTxt(tid,short){ const t=team(tid), T=t&&popTrend(t.city); return T?`${short?'':esc(t.city)+' '}인구 ${Math.round(T.pop)}만${T.yrs?popArrow(T.dp):''} · 야구 팬 ${Math.round(T.fan*100)}%${T.yrs?popArrow(T.df):''}`:''; }
/* 12-08 virtuous cycle: school programs opened since expansion (13_amateur_league) */
function amNewLine(){ if(typeof amNewInfo!=='function')return ''; const I=amNewInfo(); if(!I.L.length&&!I.due)return ''; const pct=x=>Math.round((x-1)*100);
  const nx=I.P.length?Math.min(...I.P.map(x=>x.y)):null, rec=I.L.slice(-4).reverse().map(x=>`${esc(x.n)}(${x.y})`).join(', ');
  return `<p class="small">새 야구부: 고교 ${I.hs}곳 · 대학 ${I.col}곳 개설(신입생 고교 +${pct(I.sH)}% · 대학 +${pct(I.sC)}%)${I.due?` · ${I.due}곳 개설 예정(${nx}년부터)`:''}${rec?` · 최근 ${rec}`:''}. 신입생이 졸업하는 3~4년 뒤부터 드래프트 후보가 늘어납니다.</p>`; }
function expNextTxt(){ const E=G.exp||{}, pace=expPace();
  const uvT=V=>V&&V.ut!=null?` · 우리 구단 ${expUvTxt(V.u==='a'?null:V.u)}`:'', tal=V=>V?` (찬성 ${V.yes}${V.no!=null?` · 반대 ${V.no}`:''}${V.abs?` · 기권 ${V.abs}`:''}, 필요 ${V.need}${uvT(V)})`:''; /* 12-07: our ballot + tally */
  const hd=E.stage==='talk'||E.stage==='approved'?expStatus().hold:null, hold=hd?` · <b class="warn">짝 도시 대기</b> ${hiI(hd+'. 짝 도시가 생기면 두 구단이 함께 들어오고, 한국시리즈가 끝날 때까지 없으면 1군 진입이 1년 미뤄집니다.')}`:''; /* 12-16 two leagues stage 3 */
  if(E.stage==='talk'){ const vd=expVd(E); return `${esc(expCities(E))} 창단안 ${dobj(vd).y}년 ${dmd(vd)} 구단 표결${E.re?'(한 표 차 부결 뒤 재표결)':''}`+hold+(!G.unemp&&E.uvT===G.user?` · 우리 구단 ${expUvTxt(E.uv)} 예정`:!G.unemp&&E.ask===G.user?` · <b class="warn">우리 구단 표 미정(${dmd(vd-1)}까지, 정하지 않으면 기권)</b>`:!G.unemp?` · ${dmd(vd-14)} 우리 구단 표결 안내`:''); }
  if(E.stage==='approved')return `${esc(expCities(E))} 창단 ${E.man?'확정(수동)':'승인'+tal(E.votes)} · ${E.ay+1}시즌 1군 진입`+hold;
  if(G.teams.length>=EXP_MAX)return `최대 ${EXP_MAX}구단이라 더 늘리지 않습니다`;
  if(typeof lg2ExpBlock==='function'&&lg2ExpBlock())return `${LG2_MUST}구단부터는 양대 리그로 나눈 뒤에 신생 구단이 들어옵니다(협회가 해마다 12월 12일 전환 표결)`;
  if(pace==='none')return '창단 속도 없음: 신생 구단을 만들지 않습니다';
  if(pace==='manual')return `창단 속도 수동: 아래에서 도시와 1군 진입 시즌을 고릅니다(후보 점수 ${EXP_MIN}점 이상, 그 아래는 표결 제안)`;
  /* 12-06c: name what is still unmet. The old line only moved the date a year on (a past 12-20 stayed shown until New Year) and never said that no city reached the bar */
  const S=expStatus(), b=S.best, V=S.lastVote&&E.votes&&S.lastVote.city===E.city?E.votes:null;
  return `창단 속도 ${EXP_PACE[pace].l} · 다음 검토 가능 ${S.y}년 12월 20일${S.wait.length?` (${esc(S.wait.join(', '))})`:''}${S.rev<1?' · 검토 해에도 협회가 바로 추진하지 않을 수 있습니다':''}`
    +(S.below?` · <b class="warn">기준 ${S.bar}점을 넘는 도시가 없어 그때도 추진되지 않습니다${b?`(1위 ${esc(b.city)} ${b.score.toFixed(1)}점)`:''}</b>`:b?` · 지금이면 ${esc(b.city)} 추진(${b.score.toFixed(1)}점) → 다음 해 6월 30일 구단 표결(3분의 2 찬성)`:'')
    +(S.lastVote?` · ${S.lastVote.y}년 ${esc(S.lastVote.city)} 창단안 부결${tal(V)}`:''); }
/* 12-07 manual pace: pick a city (score >= EXP_MIN) and a join season */
function expManPanel(){ if(expPace()!=='manual')return ''; const E=G.exp||{};
  if(E.stage==='approved'&&E.man){ const can=E.pre==null&&!(E.ay===G.year&&G.day>=dnum(G.year,11,20)); /* 12-12: a club founded after the Korean Series cannot be undone */ return `<div class="exp-man"><p class="small">${esc(E.city)} 창단 계획 · ${E.ay}년 한국시리즈 다음 날 단장 부임 · 11월 20일 특별지명 · ${E.ay+1}시즌 1군 진입</p>${can?'<button class="btn small" data-a="expManX">창단 계획 취소</button>':''}</div>`; }
  const w=expManWhy(); if(w)return `<p class="small muted">${esc(w)}</p>`;
  const L=expManCands(), Y=expManYears(); UI.expMC=L.some(x=>x.city===UI.expMC)?UI.expMC:(L[0]&&L[0].city); UI.expMY=Y.includes(UI.expMY)?UI.expMY:Y[0];
  if(!L.length)return `<p class="small muted">후보 점수 ${EXP_MIN}점 이상인 도시가 없습니다.</p>`+expDirPanel();
  return `<div class="exp-man"><div class="chips">${L.slice(0,8).map(x=>`<button data-a="expMC" data-v="${esc(x.city)}" class="${UI.expMC===x.city?'on':''}">${esc(x.city)} ${x.score.toFixed(1)}</button>`).join('')}</div>
    <div class="chips">${Y.map(y=>`<button data-a="expMY" data-v="${y}" class="${UI.expMY===y?'on':''}">${y}시즌 1군</button>`).join('')}</div>
    <button class="btn primary small" data-a="expManGo">${esc(UI.expMC)} 창단 확정</button> <span class="small muted">단장은 1군 진입 전해 한국시리즈 다음 날 부임하고, 특별지명은 11월 20일입니다. 한 해에 한 구단까지.</span></div>`+expDirPanel(); }
/* 12-14 direct proposal: a city under the manual bar goes to a harder vote (89_league_expansion expDirGo) */
function expDirPanel(){ const lv=EXP_INV[UI.expInv|0]?UI.expInv|0:0, D=expDirCands(lv);
  const invC=`<div class="chips">${EXP_INV.map((I,k)=>`<button data-a="expInv" data-v="${k}" class="${lv===k?'on':''}">${I?`${I.l} ${Math.round(expInvCost(k)/100)}억`:'투자 없음'}</button>`).join('')}</div>`;
  const invH=`<h4>구장 투자 ${hiI(`창단 기업이 연고 도시와 구장 투자 협약을 맺고 제안합니다. 구장 여건이 ${EXP_INV.filter(Boolean).map(I=>I.l).join('·')} 좋아진 것으로 쳐서 후보 점수가 오르고, 표결도 덜 어려워집니다(투자해도 ${EXP_MIN}점 확정 기준은 넘지 않음).\n비용은 표결이 통과해 구단이 생길 때 신생 구단 첫 현금에서 나가고, 그만큼 새 구장으로 시작합니다. 부결되면 비용은 없습니다.`)}</h4>`;
  if(!D.length)return `<div class="exp-man"><h4>직접 제안(표결)</h4>${invH}${invC}<p class="small muted">${lv?"이 투자로도 ":""}직접 제안할 수 있는 도시가 없습니다.</p></div>`; const w=expDirWhy(null,lv); UI.expDC=D.some(x=>x.city===UI.expDC)?UI.expDC:D[0].city; const x=D.find(q=>q.city===UI.expDC), N=G.teams.length, pr=expDirPair(x), need=expNeed({dir:1,score:pr?Math.min(x.sd,expDirPairScore(pr)):x.sd},N);
  const tip=hiI(`후보 점수가 ${EXP_MIN}점에 못 미쳐도, 후보 점수에 야구 기반(그 도시 이름을 단 고교·대학 야구부. 다른 구단 창단 뒤 새로 생긴 야구부도 셉니다)을 더해 ${EXP_DIR_MIN}점 이상이면 창단안을 구단 표결에 올릴 수 있습니다.\n점수가 낮을수록 찬성해야 하는 구단이 늘고, 구단들도 시장이 작다며 더 망설입니다.\n통과하면 첫 몇 시즌은 팬과 시장 규모가 작게 시작해 5시즌에 걸쳐 회복합니다.\n양대 리그에서는 리그마다 한 구단씩 들어오도록 게임이 짝 도시(협회 기준을 넘는 1위 도시, 없으면 직접 제안 점수 1위)를 골라 한 안건으로 표결합니다. 필요한 찬성 수는 두 도시 가운데 낮은 점수로 정합니다. 부결되면 3년 동안 직접 제안을 할 수 없습니다.`);
  return `<div class="exp-man"><h4>직접 제안(표결) ${tip}</h4>${invH}${invC}<div class="chips">${D.slice(0,8).map(q=>`<button data-a="expDC" data-v="${esc(q.city)}" class="${UI.expDC===q.city?'on':''}">${esc(q.city)} ${q.sd.toFixed(1)}</button>`).join('')}</div>
    ${pr!=null?`<p class="small keep">${pr?`함께 창단: ${esc(pr.city)} ${expDirPairScore(pr).toFixed(1)}(자동 선정)`:'함께 창단할 짝 도시 없음'}</p>`:''}<p class="small keep">${esc(x.city)}: 야구 기반 ${popBaseWord(x.bb)} · 표결 찬성 ${need}/${N} 필요${x.wide?` · 광역(홈 ${esc(x.rep)})`:''}${lv&&x.sd0!=null?` · 투자 전 ${x.sd0.toFixed(1)}`:''}</p>${w?`<p class="small keep">${esc(w)}</p>`:`<button class="btn small" data-a="expDirGo">${esc(x.city)} 창단 표결 제안</button>`}</div>`; }
Object.assign(A,{ expDC(v){ UI.expDC=v; render(); }, expInv(v){ UI.expInv=+v||0; render(); }, expDirGo(){ toast(expDirGo(UI.expDC,UI.expInv|0)); save(); render(); }, expMC(v){ UI.expMC=v; render(); }, expMY(v){ UI.expMY=+v; render(); },
  expManGo(){ toast(expManGo(UI.expMC,UI.expMY)); save(); render(); }, expManX(){ toast(expManCancel()); save(); render(); },
  expPace(v){ toast(expPaceSet(v)); save(); render(); }, popTr(v){ toast(popTrSet(v)); save(); render(); }, sexp(v){ UI.expPace=EXP_PACE[v]?v:'base'; render(); } });
/* game settings card (rule column) */
function expPaceCard(){ const cur=expPace(), why=expPaceCan(), nx=G.cfg&&EXP_PACE[G.cfg.expPaceNext]?G.cfg.expPaceNext:null; return `<section class="card"><h2 class="sec">창단 속도</h2><div class="chips">${['none','base','fast','manual'].map(k=>`<button data-a="expPace" data-v="${k}" class="${cur===k?'on':''}"${nx===k?' aria-pressed="true"':''}>${EXP_PACE[k].l}${nx===k?' (예약)':''}</button>`).join('')}</div><p class="${cfgNoteClass()}">${esc(EXP_PACE_D[cur])}.${why?' 시즌 중에 고르면 이번 시즌이 끝난 뒤(포스트시즌 종료)부터 적용됩니다.':''}${nx?' 예약: '+esc(EXP_PACE[nx].l)+'.':''}</p><h2 class="sec">인구 추세 ${hiI('바꾸면 올해 겨울 인구 갱신부터 적용되고, 이미 지난 해의 인구는 그대로입니다. 한 해에 한 번만 바꿀 수 있습니다. 야구 붐은 인구와 야구 팬이 함께 늘고, 창단 후보 점수에 야구 기반이 더해집니다.')}</h2><div class="chips">${['dec','flat','grow','boom'].map(k=>{ const pn=G.cfg&&G.cfg.popTrNext, on=(pn||popTrMode())===k; return `<button data-a="popTr" data-v="${k}" class="${on?'on':''}">${POP_TR[k].l}${pn===k?' (예약)':''}</button>`; }).join('')}</div><p class="${cfgNoteClass()}">${esc(POP_TR[(G.cfg&&G.cfg.popTrNext)||popTrMode()].d)}.${G.cfg&&G.cfg.popTrY===G.year?` 올해는 이미 정했습니다(${G.year+1}년부터 다시).`:''}</p></section>`; }
function cityView(){ const P=popGet(), L0=popExpScores(), S={}; for(const x of L0)S[x.city]=x;
  const tip=hiI(`창단 후보 점수 = 야구 팬 수(인구 × 야구 팬 비율, 만 명) × 구장 여건 × 권역 여유(그 권역 팬을 구단 수+1로 나눈 몫. 같은 권역에 구단이 많을수록 낮습니다).\n창단 속도(게임 설정) ${EXP_PACE[expPace()].l}: ${EXP_PACE_D[expPace()]}. 기준(지금 ${expBar()}점, 구단이 늘수록 낮아져 16구단째 6점, 양대 리그 뒤 두 구단씩 5·4점)을 넘는 도시 가운데 점수가 높은 곳을 협회가 창단 후보로 올리고, 다음 해 6월 30일 구단 표결(3분의 2 찬성)로 정합니다. 한 표 차 부결이면 이듬해 다시 표결하고, 더 크게 부결되면 그해 8월 31일 차점 도시를 한 번 더 표결에 올립니다(최대 ${EXP_MAX}구단, 한 해 한 구단).\n인구는 해마다 조금씩 바뀝니다(전국 고령화·감소, 수도권 신도시 성장, 지방 감소). 야구 팬 비율은 지역 구단의 성적·우승·새 구장에 따라 움직입니다.\n구단 시장 규모(관중·광고·후원 수입)는 원래 값에 이 모형을 조금씩 섞습니다: 첫해 10%, 해마다 1%p씩. ▲▼는 최근 10년 변화입니다.\n야구 붐(새 게임 인구 추세)에서는 후보 점수에 야구 기반(그 도시 이름을 단 고교·대학 야구부, 한 곳에 0.5점, 최대 2점)이 더해집니다.\n구단이 하나도 없는 권역은 도시들을 묶은 광역 후보도 나옵니다: 팬을 모두 더하되 도시가 흩어져 있어 4분의 3만 치고, 구장 여건은 가장 큰 도시(홈구장) 값입니다.`);
  const rows=POP_REG.map(r=>{ const L=Object.keys(P.c).filter(n=>P.c[n].r===r).sort((a,b)=>P.c[b].pop-P.c[a].pop); if(!L.length)return '';
    const tot=sum(L.map(n=>P.c[n].pop)), cl=G.teams.filter(t=>popReg(t.city,t)===r).length;
    return `<tr class="cp-reg"><th colspan="6">${r} <span class="small muted">인구 ${Math.round(tot).toLocaleString('ko-KR')}만 · 구단 ${cl}</span></th></tr>`+L.map(n=>{ const c=P.c[n], T=popTrend(n), C=popClubs(n), sc=S[n];
      return `<tr class="${C.some(t=>t.id===G.user)&&!G.unemp?'me':''}"><td class="cp-c">${esc(n)}</td><td class="num">${Math.round(c.pop).toLocaleString('ko-KR')}만${T.yrs?popArrow(T.dp):''}</td><td class="num">${Math.round(c.fan*100)}%</td><td class="num">${Math.round(c.st*100)}</td><td class="cp-t">${C.length?C.map(t=>`<button class="lnk" data-a="lteamGo" data-v="${t.id}">${badge(t.id,14)}<span>${esc(tnick(t))}</span></button>`).join(''):'<span class="muted">-</span>'}</td><td class="num${sc&&sc.score>=expBar()?' good':''}">${sc?sc.score.toFixed(1):'-'}</td></tr>`; }).join('')+L0.filter(x=>x.wide===r).map(x=>`<tr><td class="cp-c">광역 ${esc(r)}</td><td class="num">${Math.round(sum(x.cities.map(n=>P.c[n].pop))).toLocaleString('ko-KR')}만</td><td class="num">-</td><td class="num">${Math.round(x.st*100)}</td><td class="cp-t small muted">${esc(x.cities.join('·'))}</td><td class="num${x.score>=expBar()?' good':''}">${x.score.toFixed(1)}</td></tr>`).join(''); }).join('');
  const best=L0[0];
  return `<div class="ws-scroll city-wrap">${csec(`도시·시장 ${tip}`,`<p class="small">지금 ${G.teams.length}구단(최대 ${EXP_MAX}) · 창단 기준 ${expBar()}점${best?` · 1위 후보 ${esc(best.city)} ${best.score.toFixed(1)}점`:''} · ${expNextTxt()}</p>${amNewLine()}
    <div class="tblwrap city-t"><table class="tbl"><thead><tr><th>도시</th><th>인구</th><th title="야구 팬 비율">야구 팬</th><th title="0~100, 프로 구장이 있으면 100">구장 여건</th><th>연고 구단</th><th title="기준 ${expBar()}점">창단 후보</th></tr></thead><tbody>${rows}</tbody></table></div>${expManPanel()}`)}</div>`; }
