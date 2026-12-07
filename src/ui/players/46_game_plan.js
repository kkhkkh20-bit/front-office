/* ---------- 12-06g 경기 운영 계획 (선수단 > 전력 > 경기 운영 계획). Engine: 47d_game_plan.js ----------
   The screen opens with the manager's current plan (agreed lines + his own choices). The draft lives in UI.gpD (not saved) until the GM asks the
   manager; the odds per changed line are shown before submitting. Three columns on PC (lineup | rotation + bullpen | pitching plan + agreement),
   stacked on phones. Each column scrolls inside itself so the PC page never scrolls.
   Owner 12-06: lineup and late-relief board are edited by drag and drop (PC) or tap-to-select then tap-to-place (phones, also PC).
   Drag/tap tokens: b:<pid> bench bat, s:<i> batting slot, p:<i> slot position, pen:<pid> reliever, late:a|b|cl board slot (gpAct). */
function gpDraft(){ const tid=G.user; const D=UI.gpD; if(D&&D._day===G.day&&D._tid===tid&&D._mid===(G.mgr[tid]||{}).id)return D;
  const N=gplDefault(tid); N._day=G.day; N._tid=tid; N._mid=(G.mgr[tid]||{}).id; UI.gpD=N; return N; }
const gpP=id=>G.players[id];
const gpBt=p=>p?(p.bt==='양'?'양타':p.bt==='좌'?'좌타':'우타'):'';
/* pen membership follows the rotation: 1st-team pitchers not in the rotation; new arms enter as middle relief */
function gpNorm(D){ const tid=G.user; const d=depth(tid); const pit=[...new Set([...d.sp,...d.pen].map(p=>p.id).concat(D.rot))]; const rot=new Set(D.rot), on=new Set(pit.filter(id=>!rot.has(id)));
  const P=D.pen||{cl:null,su:[],mr:[],mu:[]}; const f=a=>(a||[]).filter(id=>on.has(id)); const o={cl:on.has(P.cl)?P.cl:null,su:f(P.su),mr:f(P.mr),mu:f(P.mu)};
  const seen=new Set([o.cl,...o.su,...o.mr,...o.mu]); for(const id of pit)if(on.has(id)&&!seen.has(id))o.mr.push(id); D.pen=o; return D; }
function gpView(){ const tid=G.user; if(G.unemp)return emptyState('맡은 구단이 없습니다.'); const m=G.mgr[tid]; if(!m)return emptyState('감독이 없습니다. 감독을 먼저 선임해 주세요.');
  const D=gpNorm(gpDraft()); const chk={err:gpCheck(D,tid,gpChanged(D,tid)).err,warn:gpCheck(D,tid).warn}; const odds=chk.err.length?[]:gpOdds(D,tid); const g=gpCur(tid); const hand=UI.gpH==='L'?'L':'R', key='ln'+hand;
  const bats=actOf(tid).filter(p=>!p.isP).sort((a,b)=>ovr(b)-ovr(a)), pits=actOf(tid).filter(p=>p.isP&&healthy(p)).sort((a,b)=>spV(b)-spV(a));
  const wOf=(k,id)=>chk.warn.filter(w=>w.k===k&&w.id===id);
  const sel=(act,x,cur,opts,lab,extra)=>`<select class="gp-sel" data-list-action="${act}" data-list-x="${x}" aria-label="${esc(lab)}"${extra||''}${UI.advRun?' disabled':''}>${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(cur)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const cur=gplDefault(tid), chg=k=>!gpSame(k,D,cur)?'<span class="gp-chg">변경</span>':g&&g.L[k]!=null?'<span class="gp-agr">합의</span>':'';
  /* two tabs (owner 12-06: "실행은 감독이 하되 플랜은 단장이"): 수비 = field positions + pitching plan, 공격 = batting order + pinch plan (phase 2) */
  const tab=UI.gpTab==='off'?'off':'def';
  const L=D[key], hd=hand==='L'?'좌':'우', selT=UI.gpSel||'';
  const tok=(t,cls,body,lab)=>`<button type="button" class="gp-tok ${cls}${selT===t?' sel':''}${selT&&gpFits(selT,t)?' tgt':''}" data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" draggable="true" aria-label="${esc(lab)}"${UI.advRun?' disabled':''}>${body}</button>`;
  const fitOf=(p,pos)=>{ if(pos==='DH')return {t:'지명',c:''}; const v=p.pos===pos?100:Math.round((pexpOf(p)||{})[pos]||0); return {t:'숙련 '+v,c:v>=80?'good':v>=50?'warn':'bad'}; };
  const spl=p=>{ const a=p.bt==='양'?'s':(hd==='우'?p.bt==='좌':p.bt==='우')?'a':'d'; return a==='s'?'<span class="gp-sp s" title="양타: 어느 쪽 투수든 유리한 타석">양타</span>':a==='a'?`<span class="gp-sp a" title="${gpBt(p)}: ${hd}투수 상대 유리">${hd}투↑</span>`:`<span class="gp-sp d" title="${gpBt(p)}: ${hd}투수 상대 불리">${hd}투↓</span>`; };
  const inLn=new Set(L.map(x=>x[0])); const bench=bats.filter(q=>!inLn.has(q.id));
  const benchH=`<div class="gp-bench"><div class="small muted">1군 벤치 ${bench.length}명 · 끌어서 넣거나 누른 뒤 놓을 곳을 누릅니다</div><div class="gp-bl">${bench.map(q=>tok('b:'+q.id,'bn',`<b>${esc(q.name)}</b><i>${esc(POSS[q.pos]||q.pos)} · ${gpBt(q)} · ${Math.round(ovr(q))}${healthy(q)?'':' · 부상'}</i>`,`벤치 ${q.name}`)).join('')||'<span class="small muted">벤치 야수가 없습니다.</span>'}</div></div>`;
  const lnWarn=chk.warn.filter(w=>w.k===key).map(w=>`<li class="${w.bad?'bad':''}">${esc(w.t)}</li>`).join('');
  const handSeg=`<div class="seg gp-hand" role="group" aria-label="상대 선발"><button type="button" data-a="gpH" data-v="R" class="${hand==='R'?'on':''}" aria-pressed="${hand==='R'}">우투 상대 ${chg('lnR')}</button><button type="button" data-a="gpH" data-v="L" class="${hand==='L'?'on':''}" aria-pressed="${hand==='L'}">좌투 상대 ${chg('lnL')}</button></div>`;
  const tip=`<p class="small muted gp-tip">${selT?'놓을 곳을 누르세요(같은 칸을 다시 누르면 취소).':'끌어서 옮기거나, 누른 뒤 놓을 곳을 누릅니다.'}</p>`;
  const copyB=`<div class="row gp-tools"><button type="button" class="btn small" data-a="gpCopy" data-v="${hand}">${hand==='R'?'좌투 상대에도 복사':'우투 상대에도 복사'}</button></div>`;
  /* 수비: field diagram, each position is a drop target (bench player replaces, another position swaps) */
  const FXY={CF:[50,10],LF:[17,22],RF:[83,22],SS:[33,43],'2B':[67,43],'3B':[17,62],'1B':[83,62],C:[50,86],DH:[83,86]};
  const fieldH=`<div class="gp-field" role="group" aria-label="수비 배치"><div class="gp-dia" aria-hidden="true"></div><span class="gp-mound" aria-hidden="true">투수</span>${ORDER.map(pos=>{ const e=L.find(x=>x[1]===pos), q=e&&gpP(e[0]); if(!q)return ''; const f=fitOf(q,pos), w=wOf(key,q.id)[0], [x,y]=FXY[pos];
    return `<div class="gp-fp${w?(w.bad?' bad':' warn'):''}" style="left:${x}%;top:${y}%">${tok('f:'+pos,'fd',`<i>${esc(POSS[pos])}</i><b>${esc(q.name)}</b><i class="gp-fit ${f.c}">${w?(w.bad?'부적합':'낯섦'):f.t}</i>`,`${POSS[pos]} ${q.name}`)}</div>`; }).join('')}</div>`;
  const colField=`<section class="card gp-col" data-wsl="수비 배치"><div class="row between gp-h"><h2 class="sec">수비 배치 ${hiI('자리에 벤치 선수를 끌어 넣으면 그 자리 선수와 바뀌고(타순은 그대로), 자리끼리 끌면 두 선수의 자리가 바뀝니다. 숙련은 그 자리 경험(본래 자리 100)입니다. 휴대폰은 하나를 누른 뒤 놓을 곳을 누릅니다.')}</h2>${chg(key)}</div>${handSeg}${tip}${fieldH}${lnWarn?`<ul class="gp-warn small">${lnWarn}</ul>`:''}${benchH}${copyB}</section>`;
  /* 공격: batting order 1-9 */
  const lnRows=L.map(([id,pos],i)=>{ const p=gpP(id), w=wOf(key,id)[0]; if(!p)return ''; const f=fitOf(p,pos);
    return `<div class="gp-r gp-ln${w?(w.bad?' bad':' warn'):''}"><span class="gp-n">${i+1}</span>${tok('s:'+i,'pl',`<b>${esc(p.name)}</b><i>${gpBt(p)} · 종합 ${Math.round(ovr(p))}${healthy(p)?'':' · 부상'}</i>`,`${i+1}번 ${p.name}`)}<span class="gp-pos">${esc(POSS[pos])}</span><span class="gp-fit ${f.c}"${w?` title="${esc(w.t)}"`:''}>${w?(w.bad?'부적합':'낯섦'):f.t}</span>${spl(p)}</div>`; }).join('');
  const colOrder=`<section class="card gp-col" data-wsl="타순"><div class="row between gp-h"><h2 class="sec">타순 ${hiI('상대 선발이 우투수면 우투 상대, 좌투수면 좌투 상대 타순으로 나갑니다. 타순끼리 끌면 순서가 바뀌고, 벤치 선수를 끌어 넣으면 그 타순 선수와 바뀝니다(자리는 그대로). 다친 선수·쉬는 날·2군에 내려간 선수 자리는 감독이 채웁니다.')}</h2>${chg(key)}</div>${handSeg}${tip}<div class="gp-list">${lnRows}</div>${lnWarn?`<ul class="gp-warn small">${lnWarn}</ul>`:''}${benchH}${copyB}</section>`;
  /* 12-06g2 tactics: three levels per item, the manager's default marked; one 'tac' line for the agreement */
  const TN=gpTacNat(tid), T=D.tac||TN, TIP={st:'도루 시도 빈도(자제 약 절반, 적극 약 1.7배). 8회 이후 5점 차 이상이면 시도하지 않습니다.',bu:'무사 1루·1·2루 희생번트 빈도(자제 약 1/4, 적극 약 1.8배).',ph:'대타: 자제는 7회부터 경기당 2명, 확실히 나을 때만 / 적극은 5회부터 4명까지.',pr:'대주자: 자제는 7회부터 한 번, 아주 느린 주자만 / 적극은 세 번까지, 더 자주.',hook:'선발 교체 기준 투구 수(빠르게 -12구, 길게 +10구). 빠르게는 3실점 이후 일찍, 길게는 실점으로 일찍 바꾸지 않습니다.',ibb:'1루가 비고 득점권 주자가 있을 때 강타자를 거르고 다음 타자와 승부. 상황별은 후반 접전·2아웃, 적극은 5회부터 더 넓게.',al:'정석: 병살 수비만. 상황별: 7회 이후 동점·1점 리드에 3루 주자면 내야 전진, 후반 리드 시 라인·외야 장타 방지, 9회 동점 2루 주자면 외야 전진. 적극: 5회부터 전진 수비, 더 넓게.',cl:'세이브 상황만 / 감독 성향(홈 동점 9회에 가끔) / 동점 9회 이후 늘 마무리.'};
  const tacH=(keys,title)=>`<div class="gp-tac"><div class="row between gp-h"><h2 class="sec">${title} ${hiI('경기에서 감독이 이 기준으로 작전을 냅니다. 바꾸면 작전 성향 한 항목으로 감독과 합의합니다. 점(•)은 감독 기본값입니다.')}</h2>${chg('tac')}</div>${keys.map(k=>`<div class="gp-r gp-tr"><span class="gp-lab">${esc(GP_TAC[k][0])} ${hiI(TIP[k]||'')}</span><div class="seg gp-tseg" role="group" aria-label="${esc(GP_TAC[k][0])}">${GP_TAC[k][1].map((l,i)=>`<button type="button" data-a="gpTac" data-v="${k}:${i}" class="${T[k]===i?'on':''}" aria-pressed="${T[k]===i}"${UI.advRun?' disabled':''}>${esc(l)}${TN[k]===i?'<i class="gp-dot" title="감독 기본값" aria-hidden="true">•</i>':''}</button>`).join('')}</div></div>`).join('')}</div>`;
  const laterH=t=>`<div class="gp-later small muted" aria-disabled="true">추후 추가: ${t}</div>`;
  const PH=D.php||{R:null,L:null}, phW=chk.warn.filter(w=>w.k==='php');
  const phH=`<div class="row between gp-h"><h2 class="sec">대타 1순위 ${hiI('대타를 낼 때 감독이 먼저 고르는 선수입니다. 벤치 선수를 칸으로 끌거나, 누른 뒤 칸을 누릅니다. 칸 카드를 벤치로 끌면 비웁니다. 그 선수가 지금 타자보다 조금 못해도 먼저 나가고, 수비·몸 상태가 안 되면 감독이 다른 선수를 냅니다.')}</h2>${chg('php')}</div>${['R','L'].map(h=>{ const p=PH[h]!=null?gpP(PH[h]):null; return `<div class="gp-r gp-phr"><span class="gp-lab">${h==='R'?'우투':'좌투'} 상대</span>${tok('ph:'+h,'pl ph',p?`<b>${esc(p.name)}</b><i>${gpBt(p)} · 종합 ${Math.round(ovr(p))}${healthy(p)?'':' · 부상'}</i>`:'<b>감독에게 맡김</b><i>벤치 선수를 끌어 놓기</i>',`${h==='R'?'우투':'좌투'} 상대 대타 1순위 ${p?p.name:''}`)}${p?`<button type="button" class="btn small" data-a="gpPhClr" data-v="${h}" aria-label="${h==='R'?'우투':'좌투'} 상대 대타 1순위 비우기"${UI.advRun?' disabled':''}>×</button>`:''}</div>`; }).join('')}${phW.length?`<ul class="gp-warn small">${phW.map(w=>`<li>${esc(w.t)}</li>`).join('')}</ul>`:''}`;
  const advN=L.filter(([id])=>{ const q=gpP(id); return q&&(q.bt==='양'||(hd==='우'?q.bt==='좌':q.bt==='우')); }).length;
  const colPinch=`<section class="card gp-col" data-wsl="대타·대주자"><div class="row between gp-h"><h2 class="sec">${hd}투 상대 짜임새</h2></div><p class="small">${hd}투수 상대 유리한 타자 <b>${advN}</b>명 / 9명 (좌타·양타는 우투, 우타·양타는 좌투 상대 유리)</p>
    ${phH}${tacH(GP_TAC_OFF.filter(k=>k!=='pr'),'공격 작전')}${laterH('대주자 · 주루 플레이')}</section>`;
  /* rotation + bullpen + pitching plan (수비 tab) */
  const rotRows=D.rot.map((id,i)=>{ const p=gpP(id), w=wOf('rot',id)[0];
    return `<div class="gp-r${w?' warn':''}"><span class="gp-n">${i+1}</span>${tok('r:'+i,'pn',p?`<b>${esc(p.name)}</b><i>${p.th==='좌'?'좌투':'우투'} · 선발 ${Math.round(spV(p))} · 체력 ${p.r.sta}${healthy(p)?'':' · 부상'}</i>`:'<b>비어 있음</b>',`${i+1}선발 ${p?p.name:''}`)}${w?`<span class="gp-w" title="${esc(w.t)}">체력</span>`:''}</div>`; }).join('');
  const P=D.pen, roleOf=id=>id===P.cl?'cl':P.su.includes(id)?'su':P.mu.includes(id)?'mu':'mr';
  const penIds=[...(P.cl!=null?[P.cl]:[]),...P.su,...P.mr,...P.mu];
  const penCard=(id,r,si)=>{ const p=gpP(id); if(!p)return ''; return tok('pen:'+id,'pn',`<b>${r==='su'?`<span class="gp-ab">${'ABC'[si]||''}</span> `:''}${esc(p.name)}</b><i>${p.th==='좌'?'좌':'우'} · 구원 ${Math.round(penV(p))}${(p.fat||0)>=50?` · 피로 ${Math.round(p.fat)}`:''}${healthy(p)?'':' · 부상'}</i>`,`${GP_PEN[r]} ${p.name}`); };
  const zoneH=r=>{ const ids=r==='cl'?(P.cl!=null?[P.cl]:[]):P[r]; return `<div class="gp-zone z-${r}${selT&&gpFits(selT,'role:'+r)?' tgt':''}" data-gpt="role:${r}"><button type="button" class="gp-zh" data-a="gpTap" data-v="role:${r}"${UI.advRun?' disabled':''}>${esc(GP_PEN[r])}${r==='su'?` <i>${P.su.length}/${GP_SU_MAX} · A→B→C</i>`:''}</button><div class="gp-zl">${ids.map((id,i)=>penCard(id,r,i)).join('')||'<span class="small muted">여기로 끌어 놓기</span>'}</div></div>`; };
  const penRows=penIds.length?`<div class="gp-pens">${['cl','su','mr','mu'].map(zoneH).join('')}</div>`:'';
  const A=gpP(P.su[0]), B=gpP(P.su[1]), C=gpP(P.cl);
  const pcOpts=[[0,'감독에게 맡김'],...GP_PC.map(v=>[v,v+'구'])];
  const colPit=`<section class="card gp-col" data-wsl="투수 운용"><div class="row between gp-h"><h2 class="sec">선발 로테이션 ${hiI('선발끼리 끌면 순번이 바뀝니다. 불펜 투수를 선발 칸에 끌어 놓으면 선발로 들어가고, 원래 선발은 중간계투로 갑니다.')}</h2>${chg('rot')}</div><div class="gp-list">${rotRows}</div>
    <div class="gp-r"><span class="gp-lab">선발 투구 수 한도</span>${sel('gpPc','pc',D.pc||0,pcOpts,'선발 투구 수 한도')}${chg('pc')}</div>
    ${tacH(GP_TAC_DEF.filter(k=>k!=='al'),'수비 작전')}${laterH('시프트 · 전진/후진 수비')}
    <div class="row between gp-h"><h2 class="sec">후반 계투</h2>${chg('late')}</div>
    <div class="gp-board${D.late?' on':''}"><button type="button" class="gp-late${D.late?' on':''}" data-a="gpLate" aria-pressed="${!!D.late}"${UI.advRun?' disabled':''}><span class="gp-box" aria-hidden="true">${D.late?'✓':''}</span><span><b>7회+ 1~3점 리드</b> ${D.late?'이 순서대로':'감독에게 맡김'}</span></button>
      <div class="gp-seq">${[['a',A,'7회 · 필승 A'],['b',B,'8회 · 필승 B'],['cl',C,'9회 · 마무리']].map(([k,p,l],i)=>`${i?'<span class="gp-arr" aria-hidden="true">→</span>':''}${tok('late:'+k,'lt',`<i>${l}</i><b>${esc(p?p.name:'비어 있음')}</b>`,`${l} ${p?p.name:''}`)}`).join('')}</div>
      <p class="small muted">불펜 투수를 칸으로 끌거나 누른 뒤 칸을 누릅니다. 지쳤으면 다음 투수, 모두 지쳤으면 감독 판단입니다.</p></div>
    <div class="row between gp-h"><h2 class="sec">불펜 역할 ${hiI('마무리는 9회 1~3점 리드, 필승조는 7회 이후 접전, 중간계투는 그 앞, 추격조는 지거나 크게 벌어진 경기에 나갑니다. 카드를 역할 칸으로 끌거나, 카드끼리 끌어 자리를 바꿉니다(필승조는 앞에서부터 A·B·C). 지쳤거나 연투 제한에 걸린 투수는 감독이 다른 투수로 대신합니다.')}</h2>${chg('pen')}</div><div class="gp-list">${penRows||emptyState('1군 불펜 투수가 없습니다.')}</div></section>`;
  /* agreement (both tabs) */
  const rel=gpRel(m), ego=gpEgo(m);
  const oddsH=odds.length?odds.map(o=>`<li><span class="gp-ol">${esc(o.l)}</span><b class="${o.back?'good':o.fix&&o.fix.length?'warn':o.p>=GP_DIS?'good':'bad'}">${o.back?'감독 방식':o.fix&&o.fix.length?'조정해서 따름':o.p>=GP_DIS?'동의':'반대 의견 · 관계 -1'}</b>${o.fix&&o.fix.length?`<span class="small muted gp-why">${esc(o.fix.join(', '))}: 그날은 감독이 대신</span>`:''}${o.why.length?`<span class="small muted gp-why">${esc(o.why.slice(0,3).join(' · '))}</span>`:''}</li>`).join(''):'';
  const res=UI.gpRes; const resH=res?`<div class="gp-res ${res.res}"><b>${esc(m.name)} 감독 ${res.res==='agree'?'동의':res.res==='note'?'의견을 남기고 따름':res.res==='modify'?'조정해서 따름':res.res==='none'?'':'확인 필요'}</b>${res.err&&res.err.length?`<ul class="small">${res.err.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:''}${res.lines&&res.lines.length?`<ul class="small">${res.lines.map(x=>`<li class="${x.dis?'no':'ok'}">${x.dis?'!':'✓'} ${esc(x.l)}: ${esc(x.msg)}</li>`).join('')}</ul>`:''}${res.msg?`<p class="small">${esc(res.msg)}</p>`:''}</div>`:'';
  const rev=g&&g.rev?`<div class="gp-rev small"><b>감독 수정 요청</b> ${esc(g.rev.why.join(' / '))} · ${Math.max(0,GP_REV_DAYS-(G.day-g.rev.d))}일 안에 다시 맞추지 않으면 관계가 나빠집니다(계획은 그대로).</div>`:'';
  const recent=gpRecent(30);
  const colPlan=`<section class="card gp-col" data-wsl="감독과 합의"><div class="row between gp-h"><h2 class="sec">감독과 합의 ${hiI('규칙에 맞는 계획은 감독이 그대로 따릅니다. 관계·고집·근거(능력·최근 성적·수비 숙련)에 따라 감독이 반대 의견을 말하면 관계가 조금 나빠집니다. 다쳤거나 지친 선수는 그날 감독이 다른 선수로 바꿉니다. 자주 바꾸거나 계획이 실패하면 관계가 나빠지고, 간섭이 잦으면 프런트 개입 기사가 날 수 있습니다.')}</h2></div>
    <p class="small muted gp-motto">플랜은 단장이, 실행은 감독이 합니다. 합의한 계획대로 감독이 경기를 운영합니다.</p>
    <div class="gp-mgr small"><b>${esc(m.name)} 감독</b> · 관계 ${Math.round(rel)} · ${ego>=65?'고집 셈':ego<=35?'유연함':'보통 성향'}${m.interim?' · 대행':''}${recent?` · 최근 30일 수정 ${recent}회`:''}</div>${rev}
    ${chk.err.length?`<ul class="gp-warn small">${chk.err.map(e=>`<li class="bad">${esc(e)}</li>`).join('')}</ul>`:odds.length?`<ul class="gp-odds">${oddsH}</ul>`:`<p class="small muted">${g?'합의한 계획대로 운영 중입니다. 바꿀 항목을 고치면 감독 의견이 여기에 나옵니다.':'지금은 감독 본래 계획입니다. 바꿀 항목을 고치면 감독 의견이 여기에 나옵니다.'}</p>`}
    <div class="row gp-go"><button type="button" class="btn small primary" data-a="gpSend"${!odds.length||chk.err.length||UI.advRun?' disabled':''}>감독과 합의하기</button><button type="button" class="btn small" data-a="gpReset"${odds.length?'':' disabled'}>되돌리기</button>${g?'<button type="button" class="btn small" data-a="gpClearAll">모두 감독에게</button>':''}</div>${resH}</section>`;
  const tabs=`<div class="seg gp-tabs" role="tablist" aria-label="경기 운영 계획"><button type="button" role="tab" data-a="gpTab" data-v="def" class="${tab==='def'?'on':''}" aria-selected="${tab==='def'}">수비 ${chg('rot')||chg('pen')||chg('pc')||chg('late')}</button><button type="button" role="tab" data-a="gpTab" data-v="off" class="${tab==='off'?'on':''}" aria-selected="${tab==='off'}">공격</button></div>`;
  return `<div class="gp-wrap ws-own">${tabs}<div class="gp gp-${tab}">${tab==='def'?colField+colPit:colOrder+colPinch}${colPlan}</div></div>`; }
/* which drop is legal: players onto slots/bench, positions onto positions, relievers onto the late board (and back) */
function gpFits(a,b){ const k=x=>String(x).split(':')[0]; const A0=k(a), B0=k(b); if(a===b)return false; if((A0==='b'||A0==='s')&&B0==='s')return true; if(A0==='s'&&B0==='b')return true; if((A0==='b'||A0==='f')&&B0==='f')return true; if(A0==='f'&&B0==='b')return true;
  if(A0==='p'&&B0==='p')return true; if(A0==='b'&&B0==='ph'||A0==='ph'&&(B0==='ph'||B0==='b'))return true; if(A0==='r'&&(B0==='r'||B0==='pen')||A0==='pen'&&(B0==='r'||B0==='pen'||B0==='role'))return true; if(A0==='pen'&&B0==='late'||A0==='late'&&B0==='pen'||A0==='late'&&B0==='late')return true; return false; }
function gpAct(a,b){ if(!gpFits(a,b))return; const D=gpNorm(gpDraft()), key='ln'+(UI.gpH==='L'?'L':'R'), L=D[key]; const [ka,va]=String(a).split(':'), [kb,vb]=String(b).split(':');
  if((ka==='s'||ka==='f')&&kb==='b')return gpAct(b,a);
  if(ka==='ph'||kb==='ph'){ const Q=D.php=Object.assign({R:null,L:null},D.php); if(ka==='b')Q[vb]=+va; else if(kb==='b')Q[va]=null; else { const t=Q[va]; Q[va]=Q[vb]; Q[vb]=t; } UI.gpRes=null; render(); return; }
  if(ka==='r'||kb==='r'||kb==='role'||ka==='pen'&&kb==='pen'){ gpPitAct(D,ka,va,kb,vb); UI.gpRes=null; render(); return; }
  if(kb==='f'){ const j=L.findIndex(x=>x[1]===vb); if(j<0)return; if(ka==='f'){ const i=L.findIndex(x=>x[1]===va); if(i<0)return; L[i]=[L[i][0],vb]; L[j]=[L[j][0],va]; } else { const id=+va; if(!L.some(x=>x[0]===id))L[j]=[id,vb]; } UI.gpRes=null; render(); return; }
  if(kb==='s'){ const n=+vb; if(!L[n])return; if(ka==='s'){ const j=+va, t=L[n]; L[n]=L[j]; L[j]=t; } else { const id=+va; if(!L.some(x=>x[0]===id))L[n]=[id,L[n][1]]; } }
  else if(ka==='p'&&kb==='p'){ const i=+va, j=+vb; if(!L[i]||!L[j])return; const t=L[i][1]; L[i]=[L[i][0],L[j][1]]; L[j]=[L[j][0],t]; }
  else { const P=D.pen, at=k=>k==='cl'?P.cl:P.su[k==='a'?0:1]; let slot, id; if(ka==='late'&&kb==='late'){ slot=vb; id=at(va); } else if(ka==='late'){ slot=va; id=+vb; } else { slot=vb; id=+va; } if(id==null)return; gpLateSet(P,slot,id); D.late=1; }
  UI.gpRes=null; render(); }
/* 12-07 cards: rotation slot r:i, reliever pen:id, role zone role:cl|su|mr|mu */
function gpPenAt(P,id){ return id===P.cl?['cl',0]:P.su.includes(id)?['su',P.su.indexOf(id)]:P.mr.includes(id)?['mr',P.mr.indexOf(id)]:P.mu.includes(id)?['mu',P.mu.indexOf(id)]:null; }
function gpPenOut(P,id){ P.su=P.su.filter(x=>x!==id); P.mr=P.mr.filter(x=>x!==id); P.mu=P.mu.filter(x=>x!==id); if(P.cl===id)P.cl=P.su.length?P.su.shift():null; }
function gpPitAct(D,ka,va,kb,vb){ const P=D.pen;
  if(ka==='r'&&kb==='r'){ const i=+va, j=+vb, t=D.rot[i]; D.rot[i]=D.rot[j]; D.rot[j]=t; return; }
  if(ka==='r'||kb==='r'){ const i=+(ka==='r'?va:vb), id=+(ka==='pen'?va:vb), old=D.rot[i], w=gpPenAt(P,id); if(id==null||old==null)return;
    if(w&&(w[0]==='mr'||w[0]==='mu'))P[w[0]][w[1]]=old; else { gpPenOut(P,id); P.mr.unshift(old); } D.rot[i]=id; gpNorm(D); const Q=D.pen; if(Q.cl==null&&Q.su.length)Q.cl=Q.su.shift(); return; }
  if(kb==='role'){ const id=+va, r=vb; if(!['cl','su','mr','mu'].includes(r)||gpPenAt(P,id)==null)return; if(r==='cl'){ if(P.cl===id)return; const old=P.cl; gpPenOut(P,id); if(old!=null)P.su.unshift(old); P.cl=id; } else { gpPenOut(P,id); if(r==='su'&&P.su.length>=GP_SU_MAX)P.mr.unshift(P.su.pop()); P[r].push(id); } } /* a full setup group: the new arm takes the last place, that arm goes to middle relief */
  else { const a=+va, b=+vb, wa=gpPenAt(P,a), wb=gpPenAt(P,b); if(!wa||!wb)return; const set=(w,v)=>{ if(w[0]==='cl')P.cl=v; else P[w[0]][w[1]]=v; }; set(wa,b); set(wb,a); }
  if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); }
/* put reliever id on the late board slot (a = setup A, b = setup B, cl = closer); whoever held it takes id's old place */
function gpLateSet(P,slot,id){ const where=x=>x===P.cl?['cl']:P.su.includes(x)?['su',P.su.indexOf(x)]:P.mr.includes(x)?['mr']:P.mu.includes(x)?['mu']:null; const from=where(id);
  if(slot==='cl'){ const old=P.cl; if(old===id)return; if(from&&from[0]==='su'){ P.su[from[1]]=old; } else { if(from)P[from[0]]=P[from[0]].filter(x=>x!==id); if(old!=null)P.su.unshift(old); } P.cl=id; }
  else { const k=slot==='a'?0:1; const old=P.su[k]; if(old===id)return; if(from&&from[0]==='cl'){ P.cl=old!=null?old:null; if(old==null)P.su.splice(k,0,id); else P.su[k]=id; }
    else if(from&&from[0]==='su'){ P.su[from[1]]=old; P.su[k]=id; if(old==null)P.su=P.su.filter(x=>x!=null); }
    else { if(from)P[from[0]]=P[from[0]].filter(x=>x!==id); if(old!=null){ P.su[k]=id; P.mr.unshift(old); } else P.su.splice(Math.min(k,P.su.length),0,id); } }
  P.su=P.su.filter(x=>x!=null); if(P.cl==null&&P.su.length)P.cl=P.su.shift(); if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); }
/* HTML5 drag and drop (PC). Touch devices use the tap path (gpTap). Registered once. */
if(typeof document!=='undefined'&&!globalThis._gpDnd){ globalThis._gpDnd=1;
  const tgt=e=>e.target&&e.target.closest?e.target.closest('[data-gpt]'):null;
  document.addEventListener('dragstart',e=>{ const el=e.target&&e.target.closest?e.target.closest('[data-gpd]'):null; if(!el)return; UI._gpDrag=el.dataset.gpd; try{ e.dataTransfer.setData('text/plain',el.dataset.gpd); e.dataTransfer.effectAllowed='move'; }catch(_){} el.classList.add('drag'); });
  document.addEventListener('dragover',e=>{ const t=tgt(e); if(t&&UI._gpDrag&&gpFits(UI._gpDrag,t.dataset.gpt)){ e.preventDefault(); t.classList.add('over'); } });
  document.addEventListener('dragleave',e=>{ const t=tgt(e); if(t)t.classList.remove('over'); });
  document.addEventListener('drop',e=>{ const t=tgt(e); const s=UI._gpDrag; if(!t||!s)return; e.preventDefault(); UI._gpDrag=null; UI.gpSel=null; gpAct(s,t.dataset.gpt); });
  document.addEventListener('dragend',()=>{ UI._gpDrag=null; document.querySelectorAll('.gp-tok.drag,[data-gpt].over').forEach(x=>x.classList.remove('drag','over')); }); }
function gpLnSet(h,i,f){ const D=gpDraft(), k='ln'+(h==='L'?'L':'R'); const L=D[k]; if(!L||!L[i])return; f(L); UI.gpRes=null; render(); }
Object.assign(A,{
  gpH(v){ UI.gpH=v==='L'?'L':'R'; UI.gpSel=null; render(); },
  gpTab(v){ UI.gpTab=v==='off'?'off':'def'; UI.gpSel=null; render(); },
  gpTap(v){ if(UI.advRun)return; const s=UI.gpSel; if(!s&&/^role:/.test(v))return; if(!s||s===v){ UI.gpSel=s===v?null:v; render(); return; } if(gpFits(s,v)){ UI.gpSel=null; gpAct(s,v); return; } UI.gpSel=v; render(); },
  gpPhClr(v){ const D=gpDraft(); if(v==='R'||v==='L'){ D.php=Object.assign({R:null,L:null},D.php); D.php[v]=null; } UI.gpRes=null; render(); },
  gpCopy(v){ const D=gpDraft(); const a=v==='L'?'lnL':'lnR', b=v==='L'?'lnR':'lnL'; D[b]=D[a].map(x=>[...x]); UI.gpRes=null; render(); },
  gpRot(v,el){ const D=gpDraft(), n=+(el&&el.dataset.listX), id=+v; const j=D.rot.indexOf(id); if(j>=0&&j!==n){ const t=D.rot[n]; D.rot[n]=D.rot[j]; D.rot[j]=t; } else if(j<0)D.rot[n]=id; gpNorm(D); UI.gpRes=null; render(); },
  gpRole(v,el){ const D=gpNorm(gpDraft()), id=+(el&&el.dataset.listX); const P=D.pen; P.su=P.su.filter(x=>x!==id); P.mr=P.mr.filter(x=>x!==id); P.mu=P.mu.filter(x=>x!==id);
    if(v==='cl'){ if(P.cl!=null&&P.cl!==id)P.su.unshift(P.cl); P.cl=id; } else { if(P.cl===id)P.cl=null; (P[v]||P.mr).push(id); } if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); UI.gpRes=null; render(); },
  gpSuUp(v){ const D=gpDraft(), id=+v, S=D.pen.su, i=S.indexOf(id); if(i>0){ S[i]=S[i-1]; S[i-1]=id; } UI.gpRes=null; render(); },
  gpPc(v){ gpDraft().pc=+v||0; UI.gpRes=null; render(); },
  gpLate(){ const D=gpDraft(); D.late=D.late?0:1; UI.gpRes=null; render(); },
  gpTac(v){ const [k,l]=String(v).split(':'); if(!GP_TAC[k])return; const D=gpDraft(); D.tac=Object.assign(tacFix(D.tac||gpTacNat(G.user)),{[k]:clamp(+l|0,0,2)}); UI.gpRes=null; render(); },
  gpReset(){ UI.gpD=null; UI.gpRes=null; UI.gpSel=null; render(); },
  gpSend(){ if(UI.advRun){ toast('진행을 먼저 멈춰 주세요.'); return; } const D=gpNorm(gpDraft()); const r=gpSubmit(D,G.user); UI.gpRes=r; if(r.res!=='err'&&r.res!=='none'){ UI.gpD=null; const m=G.mgr[G.user]; note('감독',`경기 운영 계획: ${m?m.name+' 감독 ':''}${r.res==='agree'?'동의':r.res==='partial'?'일부 동의':'거절'} (${r.lines.filter(x=>x.ok).length}/${r.lines.length}항목)`); try{ roleSync(G.user); }catch(e){} save(); } render(); },
  gpClearAll(){ if(UI.advRun)return; const msg=gpClear(); UI.gpD=null; UI.gpRes={res:'none',err:[],lines:[],msg}; try{ roleSync(G.user); }catch(e){} save(); render(); }
});
