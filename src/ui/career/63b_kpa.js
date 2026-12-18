/* ---------- 리그 > 협회 > 선수협회 (68b_kpa): 회장, 사무총장, 구단별 선수 대표, 안건, 성명, 우리 관계 ----------
   Render is pure: reading never creates G.kpa (it is created on the first played day). */
function kpaPl(id,fb){ const p=id!=null&&G.players[id]; return p?`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>`:esc(fb||'-'); }
function kpaView(){ const S=G.kpa;
  if(!S||typeof S!=='object')return `<div class="ws-scroll kpa-wrap">${csec(KPA.name,'<p class="small muted">하루를 진행하면 선수협 현황(회장·선수 대표·안건)이 정리됩니다.</p>')}</div>`;
  const P=S.pres, st=P&&KPA_ST[P.st], pp=P&&P.pid!=null?G.players[P.pid]:null, ptid=kpaPresTid(P); /* QC 12-18: today's club; records keep the club at election time */
  const info=hiI(`선수들이 만든 단체입니다. 구단마다 고참 선수 1명이 선수 대표(이사)를 맡습니다. 국내 현역 선수들이 2년마다 12월 1일 정기총회에서 ${KPA.head}을 뽑습니다(과반이 없으면 결선). 사무총장은 선수가 아닌 전문가로 사무국을 이끕니다.\n해마다 12월 20일 협회와 간담회를 열어 최저 연봉·FA 연한·경쟁균형세 상한·휴식일·ABS·피치 클락을 협상합니다. 최저 연봉은 한 번에 ${money(KPA_MIN_STEP)}, 모두 ${money(KPA_MIN_MAX)}까지 오를 수 있고, FA 연한 단축은 두 번 넘게 무산된 뒤에야 한 번만 가능합니다.\n리그 표결(1차 지명 부활·폐지, 신생 구단 창단)에도 입장을 내며, 모든 구단의 판단이 같은 만큼 조금 기웁니다. 선수협과 같은 쪽에 표를 던진 구단은 관계가 1 오르고, 반대쪽은 1 내려갑니다.\n선수협은 과도한 연봉 삭감과 혹사에 성명을 내고, 해당 구단의 팬과 언론 여론이 내려갑니다. 7월과 11월에는 각 단장이 선수 대표와 면담하며, 대표와의 관계에 따라 선수단 사기가 조금 달라집니다. 모든 구단에 같은 규칙입니다.`);
  const my=G.unemp?null:kpaRel(G.user);
  const meeting=G.unemp?null:S.meet?.[G.user];
  const head=`<div class="kpa-box"><h3>${esc(KPA.name)} ${info}</h3><div class="aslist">
    <div><span class="muted">${KPA.head}${P&&P.acting?'(직무대행)':''}</span><b>${P&&(P.pid!=null||P.acting)?kpaPl(P.pid,P.name):'공석'}</b>${P&&P.pid!=null?` · ${ptid!=null?esc(tshort(ptid)):'무소속'}${pp?` · ${pp.age}세`:''}`:''}</div>
    ${st?`<div><span class="muted">성향</span><b>${st.l}</b> · ${st.d}</div>`:''}
    ${P?`<div><span class="muted">임기</span>${P.since===P.until?`${P.until}년 12월까지`:`${P.since}~${P.until}년 12월`}${(P.terms||1)>1?` (${P.terms}선)`:''}${P.acting&&P.prev?` · ${esc(P.prev.name)} 회장 ${P.prev.why==='scandal'?'사퇴':'은퇴'}`:''}</div>`:''}
    <div><span class="muted">사무총장</span>${S.sg?`<b>${esc(S.sg.name)}</b> · ${S.sg.age}세 · ${esc(S.sg.car)}`:'공석'}</div>
    <div><span class="muted">복지기금</span>${money(S.fund?S.fund.bal:0)}</div>
    ${my!=null?`<div><span class="muted">우리 구단과</span><b class="${my>=65?'good':my<30?'bad':''}">${kpaRelWord(my)}</b> · ${my}점</div>`:''}</div>
    ${meeting?`<p class="kpa-line small"><b>최근 선수 대표 면담</b> · ${dsh(meeting.day)} · ${esc(meeting.name)} · 관계 ${meeting.score}점<br>${esc(meeting.topic)}${meeting.mood?` · 선수단 사기 ${meeting.mood>0?'+':''}${meeting.mood}`:''}</p>`:''}
    ${S.el?`<p class="small">${S.el.by==='reg'?'정기 선거':'보궐선거'} ${dmd(S.el.day)}: ${S.el.c.map(c=>`${esc(c.name)}(${esc(tshort(c.tid))}, ${KPA_ST[c.st].l})`).join(' · ')}</p>`:''}</div>`;
  const reps=G.teams.map(t=>{ const id=S.reps[t.id], p=id!=null?G.players[id]:null; const r=kpaRel(t.id), meeting=S.meet?.[t.id];
    return `<div class="kpa-rep${t.id===G.user?' me':''}"><span>${badge(t.id,14)} ${esc(tshort(t.id))}</span><span class="kpa-nm">${p?`${kpaPl(p.id)} <small class="muted">${p.age}세${P&&P.pid===p.id?' · 회장':''}</small>`:'<small class="muted">없음</small>'}</span><em class="${r>=65?'good':r<30?'bad':''}" title="선수협과의 관계">${r}</em>${meeting?`<small class="kpa-rep-meeting muted">면담 ${dsh(meeting.day)} · 대표 관계 ${meeting.score}점</small>`:''}</div>`; }).join('');
  const repBox=`<div class="kpa-box"><h3>이사회 · 구단별 선수 대표 ${hiI('해마다 2월 1일, 또는 선수 대표가 팀을 떠나면 그 구단 고참 가운데 다시 정합니다. 오른쪽 숫자는 선수협과 구단의 관계(50이 보통)입니다.')}</h3><div class="kpa-reps">${reps}</div></div>`;
  const ag=(S.agenda||[]).map(a=>{ const n=S.fails&&S.fails[a.k]||0; return `<p class="kpa-line small"><b>${KPA_AG[a.k]?KPA_AG[a.k].l:esc(a.k)}</b>${n?` <span class="muted">· ${n}번 무산</span>`:''}${a.k==='aq'?` <span class="muted">· 지금 ${esc(kpaAqTxt(kpaAqLvAt(S,kpaAqSeason())))} · 구단 측은 확대 요구</span>`:''}</p>`; }).join('');
  const deals=(S.deals||[]).slice(0,4).map(d=>`<details class="item"><summary><b>${d.y}년 간담회</b> <span class="small muted">${d.r.filter(x=>x.ok).length}건 합의${d.r.some(x=>x.chg&&!x.ok)?` · 리그 규정 변경 ${d.r.filter(x=>x.chg&&!x.ok).length}건`:''}</span></summary><p class="small keep">${d.r.map(x=>esc(x.t)).join('<br>')}</p></details>`).join('');
  const rules=[]; { const m=kpaMinAdd(9999); if(m)rules.push(`최저 연봉 +${money(m)} (${Object.keys(S.minAdd).sort().map(k=>`${k}시즌 +${money(S.minAdd[k])}`).join(', ')})`); if(S.faCut)rules.push(`FA 연한 1년 단축(${S.faCut.from}시즌을 마친 뒤부터)`); if(S.postCut)rules.push(`포스팅 자격 ${POST_SVC}년 → ${POST_SVC-1}년(${S.postCut.from}시즌을 마친 뒤 겨울부터)`); { const ks=Object.keys(S.aqLv||{}).map(Number).sort((a,b)=>a-b); if(ks.length)rules.push(`아시아 쿼터: ${ks.map(k=>`${k}시즌부터 ${kpaAqTxt(S.aqLv[k])}`).join(' → ')}`); } }
  const pos=[]; { const T=G.terrD, TP=T&&T.prop; if(TP&&TP.y===G.year&&!TP.done){ const v=kpaPos('terr',TP.kind); pos.push(`1차 지명 ${TP.kind==='on'?'부활':'폐지'}(12월 10일 표결): <b class="${v>0?'good':v<0?'bad':''}">${kpaPosWord(v)}</b>`); }
    const E=G.exp; if(E&&E.stage==='talk'&&E.city)pos.push(`${esc(E.city)} 신생 구단 창단: <b class="good">${kpaPosWord(kpaPos('exp'))}</b>`);
    if(G.assoc&&G.assoc.cur&&G.assoc.cur.on&&G.assoc.cur.y===G.year+1&&(S.agenda||[]).some(a=>a.k==='cap'))pos.push(`${G.year+1}년 경쟁균형세 상한: <b class="good">인상 요구</b>`); }
  const posP=pos.length?`<p class="small"><b>리그 표결 입장</b><br>${pos.join('<br>')}</p>`:'';
  const agBox=`<div class="kpa-box"><h3>안건과 협상 ${hiI('12월 20일 간담회에서 다룹니다. 무산된 안건은 다음 겨울 다시 오르고, 거듭될수록 합의 가능성이 조금씩 커집니다.')}</h3>${ag||'<p class="small muted">안건이 없습니다.</p>'}${posP}${rules.length?`<p class="small"><b>지금까지 얻어낸 것</b><br>${rules.map(esc).join('<br>')}</p>`:''}${deals}</div>`;
  const log=(S.log||[]).slice(0,10).map(r=>`<p class="kpa-line small${r.tid!=null&&r.tid===G.user?' me':''}"><span class="muted">${dsh(r.d)}</span> ${esc(r.t)}</p>`).join('');
  const els=(S.els||[]).slice(0,4).map(E=>{ const w=E.c.find(c=>c.pid===E.win); return `<details class="item"><summary><b>${E.y}년 ${E.by==='reg'?'선거':'보궐선거'}</b> ${w?`${esc(w.name)}(${esc(tshort(w.tid))}) 당선`:'당선자 없음'}</summary><p class="small">${E.c.some(c=>c.out)?`사퇴: ${E.c.filter(c=>c.out).map(c=>`${esc(c.name)}(${esc(tshort(c.tid))})`).join(', ')}<br>`:''}${E.rounds.map(r=>`${r.l}: ${E.c.filter(c=>r.cn[c.pid]!=null).map(c=>`${esc(c.name)} ${r.cn[c.pid]}`).join(' / ')}`).join('<br>')} · ${E.member?'국내 현역 선수':'선수 대표'} ${E.n}명</p></details>`; }).join('');
  const known=(S.presHist||[]).slice();
  for(const E of S.els||[]){
    const winner=E.c.find(c=>c.pid===E.win);
    if(winner&&!known.some(r=>r.pid===winner.pid&&r.since<=E.y&&r.until>=E.y))known.push({...winner,since:E.y,until:null});
  }
  const former=known.filter(r=>r.pid!==P?.pid||r.since!==(P?.since??null)).sort((a,b)=>b.since-a.since);
  const presidents=[...(P&&!P.acting?[{...P,tid:ptid,current:true}]:P?.prev?[{...P.prev,since:P.since,until:G.year}]:[]),...former];
  const histBox=`<div class="kpa-box"><h3>역대 회장</h3>${presidents.length?presidents.map(r=>`<p class="kpa-line small"><b>${kpaPl(r.pid,r.name)}</b> · ${r.tid!=null?esc(tshort(r.tid)):'무소속'} · ${r.since??'-'}년${r.current?'부터 재임 중':r.until!=null&&r.until!==r.since?`~${r.until}년`:''}</p>`).join(''):'<p class="small muted">기록이 없습니다.</p>'}</div>`;
  const A=S.award;
  const awardBox=`<div class="kpa-box"><h3>겨울 선수 투표 시상식</h3>${A?`<p class="small muted">${A.y}년 결과</p>${A.winners.map(x=>`<p class="kpa-line small">${esc(x.label)} · <b>${kpaPl(x.id,x.name)}</b></p>`).join('')||'<p class="small muted">수상자가 없습니다.</p>'}`:'<p class="small muted">겨울 시상식에서 선수 투표 결과를 발표합니다.</p>'}</div>`;
  const logBox=`<div class="kpa-box"><h3>최근 성명·소식</h3>${log||'<p class="small muted">아직 성명이 없습니다.</p>'}${els?`<h3 class="kpa-sub">선거 기록</h3>${els}`:''}</div>`;
  return `<div class="ws-scroll kpa-wrap"><div class="kpa-grid">${head}${repBox}${agBox}${logBox}${histBox}${awardBox}</div></div>`; }
