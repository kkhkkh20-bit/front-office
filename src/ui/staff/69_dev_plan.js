/* ===== 훈련 방향(선수 화면 육성 탭, 스태프·육성 > 훈련·육성 > 훈련 방향) ===== */
const TRN_L={stf:'구위',ctl:'제구',sta:'체력',con:'컨택',pow:'장타',eye:'선구',def:'수비',spd:'주루'};
function trnCard(p){ if(p.team!==G.user||p.prospect||(p.joinY>G.year))return ''; /* 외국인도 엔진에서 집중 훈련을 한다: 카드를 보여 준다(검수 11-09o) */
  if(p.age>33){ const T=G.trn&&G.trn[p.id], on=T&&T.by==='gm'&&T.f!=='bal'&&TRN[trnG(p)][T.f], o=on?trnObs(p):null; /* 33세에 내린 집중 지시는 34세에도 이어진다: 보여 주고 풀 수 있게(검수 11-09o) */
    return `<section class="card"><span class="eyebrow">훈련 방향</span><p class="small muted">34세 이상은 코치진이 몸 관리 위주로 운영합니다.</p>${on?`<p class="small">단장 요청 <b>${TRN[trnG(p)][T.f].l}</b> 집중이 이어지고 있습니다${o?` (${o.w}주 · 코치 평가: ${esc(o.lv)})`:''}. 나이 때문에 효과는 작습니다.</p><div class="talk"><button class="btn small" data-a="trnSet" data-v="${p.id}:coach">코치진 계획으로</button></div>`:''}${trnIBox(p)}${UI.trnMsg&&UI.trnMsg.id===p.id?`<div class="note">${esc(UI.trnMsg.t)}</div>`:''}</section>`; }
  const T=G.trn&&G.trn[p.id]; const mine=T&&T.by==='gm'&&trnOk(p,T); /* an old-role order (before a 투타 전향) is skipped, not read */ const rec=trnCoachPick(p); const f=mine?T.f:rec; const D=TRN[trnG(p)];
  const chips=Object.entries(D).map(([k,v])=>`<button class="btn small ${f===k?'on':''}" data-a="trnSet" data-v="${p.id}:${k}">${v.l}${k===rec?'<i class="trn-rec">코치안</i>':''}</button>`).join('');
  const o=trnObs(p);
  return `<section class="card trn"><div class="row between"><span class="eyebrow">훈련 방향</span><span class="small muted">${mine?'단장 요청':'감독·코치진 계획'}</span></div>
  <div class="talk">${chips}${mine?`<button class="btn small" data-a="trnSet" data-v="${p.id}:coach">코치진 계획으로</button>`:''}</div>
  <p class="small">${(()=>{const k=(D[f]&&D[f].k[0])||(p.isP?'stf':'con'),group=p.isP?(k==='ctl'?'투수·배터리코치진':'투수코치진'):k==='def'?(p.pos==='C'?'배터리·수비코치진':'수비코치진'):k==='spd'?'주루·작전코치진':'타격코치진';return `<b>${group}</b> · ${TRN_L[k]||k} 지도 수준 ${rchip(coachToolV(p,k))} <span class="muted">(1·2군 출전 비중, 세부 지도·유망주 육성·소통·멘탈·협업 반영)</span>`;})()}</p>
  <div class="mop"><b>코치 의견</b><span>${esc(trnOpinion(p))}</span>${!mine&&rec!=='bal'?`<span class="small muted">요청 없으면 코치진 계획(${D[rec].l} 집중)대로</span>`:''}</div>
  ${trnIBox(p)}
  ${o?`<div class="trn-rep"><b>최근 보고</b><div class="small">${D[T.f].l} 집중 ${o.w}주(${dmd(o.since)}부터) · 코치 평가: ${esc(o.lv)} · ${TOOLK[o.k]||''} 시작 당시 ${o.g0} → 지금 ${esc(o.prog)}</div><div class="small">실전 확인: ${esc(o.real)}</div>${o.stat?`<div class="small muted">경기 기록: ${esc(o.stat)}</div>`:''}<div class="small muted">능력 변화는 코치 관찰 ${hiI('능력 변화는 코치 관찰이고, 경기 기록은 운과 상대에 따라 따로 움직입니다.')}</div></div>`:''}
  ${p.age<=28&&!p.foreign?trnEnvBox(p):''}
  <p class="small muted">한 항목에 집중하면 몇 주~몇 달에 걸쳐 그 항목이 오르고, 겨울 성장 때 다른 항목의 오름폭이 그만큼 줄어듭니다. 항목마다 늘 수 있는 여력이 달라 약점 보완이 늘 정답은 아닙니다.${p.isP?' 체력 집중은 부상 위험을 조금 낮추고, 구위 집중은 조금 높입니다.':' 수비 집중은 포지션 전환과 별개입니다.'}</p>
  ${UI.trnMsg&&UI.trnMsg.id===p.id?`<div class="note">${esc(UI.trnMsg.t)}</div>`:''}</section>`; }
/* 운영 > 육성: 우리 선수 훈련 방향 한눈에. 줄마다 버튼으로 바로 고르고, 바꾼 것을 모아 한 번에 감독에게 제안한다 */
function trnListBody(){ const ps=domestic(G.user).filter(p=>p.age<=33&&!(p.joinY>G.year)).sort((a,b)=>(a.isP-b.isP)||(ovr(b)-ovr(a)));
  const pend=UI.trnPend||{}; const nP=Object.keys(pend).length;
  const row=p=>{ const T=G.trn&&G.trn[p.id]; const mine=T&&T.by==='gm'&&trnOk(p,T); const rec=trnCoachPick(p); const cur=mine?T.f:rec; const pk=pend[p.id]; const D=TRN[trnG(p)]; const o=mine?trnObs(p):null;
    const sel=pk||cur;
    return `<div class="trn-row${pk?' pend':''}"><div class="trn-h"><button class="nm lnk" data-a="trnOpen" data-v="${p.id}">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세</span></button><span class="trn-gr small">${TRN_TOOLS[trnG(p)].filter(k=>k in p.r).map(k=>`${TOOLK[k]||k} <b class="g${dvGrade(p.r[k])}">${dvGrade(p.r[k])}</b>`).join(' · ')}</span>
      <span class="small">${mine?'<span class="pill good">단장 요청</span>':'<span class="pill">코치진</span>'} 지금 <b>${D[cur].l}</b>${o?` · ${o.w}주 · 코치 평가: ${esc(o.prog)} · 실전: ${o.real.startsWith('기록 없음')?'기록 없음':'기록 있음'}`:''}${mine&&rec!==cur?` · <span class="muted">코치진 권장 ${D[rec].l}</span>`:''}</span></div>
      <div class="seg trn-seg">${Object.entries(D).map(([k,v])=>`<button data-a="trnPick" data-v="${p.id}:${k}" class="${sel===k?'on':''}"${k===rec?' title="코치진 권장"':''}>${v.l}${k===rec?'<i class="trn-rec">코치안</i>':''}</button>`).join('')}</div>
      <span class="small muted">훈련 강도 <b>${TRNI[trnI(p)].l}</b> · ${trnIByGm(p)?'<span class="pill good">단장 건의</span>':esc(trnIAuto(p).w)}</span></div>`; };
  const bar=nP?`<div class="trn-bar"><span>${nP}명 바꿈</span><button class="btn small" data-a="trnPendClear">되돌리기</button><button class="btn small primary" data-a="trnApply">감독에게 제안하기</button></div>`:'';
  return `<p class="small muted">훈련의 주안점은 감독과 코치진이 상의해 선수마다 하나씩 정합니다(다른 구단도 같은 방식). 바꾸고 싶은 선수의 버튼을 누른 뒤 '감독에게 제안하기'로 한 번에 요청하세요. 점(·)은 코치진 추천안입니다. 이름을 누르면 코치 의견과 최근 보고를 볼 수 있습니다.</p>
  ${UI.trnApplyMsg?`<div class="note">${esc(UI.trnApplyMsg).replace(/\n/g,'<br>')}</div>`:''}${bar}
  ${(()=>{ const mineL=ps.filter(p=>G.trn&&G.trn[p.id]&&G.trn[p.id].by==='gm'&&trnOk(p,G.trn[p.id])); const v=inTabs('trnv',[['B',`야수 ${ps.filter(p=>!p.isP).length}`],['P',`투수 ${ps.filter(p=>p.isP).length}`],['M',`단장 요청 ${mineL.length}`]],'B');
    const L=v.cur==='M'?mineL:ps.filter(p=>v.cur==='P'?p.isP:!p.isP); return trnPolBox()+v.bar+`<div class="trn-list">${L.map(row).join('')||'<p class="small muted">없습니다.</p>'}</div>`; })()}${nP>3?bar:''}`; }
Object.assign(A,{ trnPick(v){ const [id,f]=v.split(':'); const p=G.players[+id]; if(!p)return; const T=G.trn&&G.trn[p.id]; const cur=T&&T.by==='gm'&&trnOk(p,T)?T.f:null; UI.trnPend=UI.trnPend||{}; if(f===cur)delete UI.trnPend[id]; else UI.trnPend[id]=f; /* 코치 추천과 같은 항목을 골라도 단장 요청으로 고정(선수별 화면과 같은 뜻) */ UI.trnApplyMsg=''; render(); },
  trnPendClear(){ UI.trnPend={}; render(); },
  trnApply(){ const L=trnSetMany(UI.trnPend||{}); UI.trnPend={}; UI.trnApplyMsg=L.join('\n'); save(); render(); } });
Object.assign(A,{ trnSet(v){ const [id,f]=v.split(':'); const t=trnSet(+id,f); UI.trnMsg=t?{id:+id,t}:null; save(); if(UI.sheet!=null)renderSheet(); render(); },
  trnOpen(v){ A.player(v); UI.ptab='dev'; renderSheet(); },
  trnISet(v){ const [id,i]=v.split(':'); const t=trnISet(+id,i); UI.trnMsg=t?{id:+id,t}:null; save(); if(UI.sheet!=null)renderSheet(); render(); },
  trnPolSet(v){ UI.trnPolMsg=trnPolSet(v); save(); render(); } });
/* 팀 육성 방침(단장이 정하는 것은 이것 하나): 코치진이 이 안에서 선수별 강도를 나눈다 */
function trnPolBox(){ const cur=trnPol(); const ps=domestic(G.user).filter(p=>!milServing(p)&&!(p.joinY>G.year)); const n=[0,0,0,0]; for(const p of ps)n[trnI(p)]++;
  return `<div class="trn-env"><b>육성 방침</b>${hiI('선수별 훈련 강도는 코치진이 정합니다.')}
  <div class="seg trn-seg">${Object.entries(TRNPOL).map(([k,v])=>`<button data-a="trnPolSet" data-v="${k}" class="${cur===k?'on':''}">${v.l}${injLvTag({rec:.93,bal:1,grow:1.15}[k]||1)}</button>`).join('')}</div>
  <div class="small tipme">${esc(TRNPOL[cur].d)}</div><div class="small muted">지금 배분: ${TRNI.map((t,i)=>`${t.l} ${n[i]}명`).join(' · ')}</div>${UI.trnPolMsg?`<div class="note">${esc(UI.trnPolMsg)}</div>`:''}</div>`; }
/* 훈련 강도(선수 화면 육성 탭): 코치가 정한 결과를 보여 주고, 단장 건의는 접힌 예외 항목. 부상 위험은 체력(선수 화면 세부 능력의 체력)·나이를 반영한 전체 위험 */
function trnIBox(p){ const cur=trnI(p), gm=trnIByGm(p), a=trnIAuto(p); const lv=i=>{ const r=injStam(p)*trnIRisk(p,i); return r<.95?'낮음':r<1.25?'보통':'높음'; }; const T=TRNI[cur];
  return `<div class="trn-env"><b>훈련 강도</b> <span class="small muted">육성 방침 ${TRNPOL[trnPol()].l}</span>
  <div class="small">${gm?`단장 건의로 <b>${T.l}</b> <span class="muted">(코치진 판단은 ${TRNI[a.i].l} · ${esc(a.w)})</span>`:`코치가 정한 강도: <b>${T.l}</b> (${esc(a.w)})`}</div>
  <div class="small muted">성장 ×${T.g.toFixed(2)} · 부상 위험 ${lv(cur)} · 체력 ${rchip(trnDur(p))}${p.age>=32?' '+tpill('위험 가중',p.age+'세라 부상 위험이 가중됩니다.','warn'):''}</div>
  <details class="trn-adv"${gm||(UI.trnMsg&&UI.trnMsg.id===p.id)?' open':''}><summary class="small">코치에게 강도 건의(예외)</summary>
  <div class="seg trn-seg">${TRNI.map((t,i)=>`<button data-a="trnISet" data-v="${p.id}:${i}" class="${gm&&cur===i?'on':''}">${t.l}</button>`).join('')}</div>${gm?`<div class="talk"><button class="btn small" data-a="trnISet" data-v="${p.id}:coach">코치진 판단으로 돌리기</button></div>`:''}
  ${TRNI.map((t,i)=>`<div class="small muted">${t.l} · 성장 ×${t.g.toFixed(2)} · 부상 위험 ${lv(i)}${i===0?' '+tpill('회복 빠름','피로·재활 회복이 빠릅니다.','good'):i>=2?' '+tpill('회복 느림','피로 회복이 느립니다.','warn'):''}</div>`).join('')}
  <div class="small muted">강할수록 주중 집중 훈련과 겨울 성장이 커지지만 경기·2군 부상이 늘고 피로가 덜 풀립니다. 시즌 중 고강도 개인 훈련은 국내 리그에서 드문 편이라 코치진은 보통 몸이 받쳐 주는 선수만 올립니다.</div></details></div>`; }
/* 성장 환경: 일반 훈련 속도를 정하는 것들 */
function trnEnvBox(p){ const f=tbFactors(p,isRegular(p)?new Set([p.id]):null); const g=potGapEst(p); const lv=(v,a,b)=>v>=a?'좋음':v>=b?'보통':'아쉬움';
  const m=G.mgr[G.user]; const tg=p.tg&&p.tg.y===G.year?p.tg.s:0;
  const L=[['1군 출장',isRegular(p)?'주전: 훈련 시간이 적은 대신 겨울 성장 때 출전량으로 큽니다':'훈련 시간이 많아 주중 훈련 효과가 큽니다'],
    ['잠재력 여지',g>=8?'많음(스카우트 추정)':g>=4?'보통(스카우트 추정)':g>=1?'적음(스카우트 추정)':'거의 없음(스카우트 추정)'],
    ['성장 의지',f.will>=1.1?'강함':f.will>=.92?'보통':'약함'],
    ['훈련 시설',`${esc(facEff(p).l)} · ${lv(f.fac,1.04,.97)}`],
    ['코치 수준',lv(f.coach,1.08,.97)],
    ['감독 육성 성향',m?`${esc(m.name)} · ${mgrYouthWord(m.youth)}`:'감독 없음']];
  return `<div class="trn-env"><b>성장 환경</b>${L.map(([k,v])=>`<div class="small"><span class="muted">${k}</span> ${v}</div>`).join('')}<div class="small muted">올해 일반 훈련 성장: ${tg>=1.2?'많이 쌓임':tg>=.6?'보통':tg>=.15?'조금':'아직 거의 없음'}</div></div>`; }
/* 운영 > 육성 > 해외 연수 */
/* 연수 후보 줄에 주요 능력치(카페 11-15: 선수마다 열어 보기 번거롭다). 우리 선수라 코치진이 아는 값 그대로 */
/* cafe 12-19 (1167): 이도류 연수 방향 — same small toggle buttons as the 전체/투수/타자 filter */
function ovsSideTg(p,sd,act){ return `<span class="talk ovs-sd" role="group" aria-label="연수 방향">${['P','B'].map(s=>`<button class="btn small ${sd===s?'on':''}" data-a="${act}" data-v="${p.id}:${s}" aria-pressed="${sd===s}">${ovsSideWord(s)}</button>`).join('')}</span>`; }
function ovsActs(tg,btn){ return tg?`<span class="ovs-act">${tg}${btn}</span>`:btn; } /* toggle and the row button share the row's button cell */
function ovsAbLine(p){ const r=p.r||{}; const L=p.isP?[['구위','stf'],['제구','ctl'],['체력','sta']]:[['컨택','con'],['파워','pow'],['선구','eye'],['주루','spd'],['수비','def']]; return L.filter(([l,k])=>r[k]!=null).map(([l,k])=>`<span class="small muted">${l}</span> ${rchip(r[k])}`).join(' '); }
function ovsBody(){ const y=G.year; const T={big:'크게 늘어 옴',good:'성장 확인',flat:'변화 없음',form:'폼 흐트러짐',inj:'부상'};
  const decision=fallDecision(), fk=decision?decision.k:undefined; const fo=fallOpen();
  const fdl=dnum(y,10,10)-G.day, fwin=fo?`신청 기간 9월 1일~10월 10일 ${limChip(limDl(dnum(y,10,10)))}`:`신청 기간 9월 1일~10월 10일${dobj(G.day).m<9?' · 아직 열리지 않음':' · 마감됨'}`;
  const fall=`<section class="card fall-card${fo&&fk===undefined?' fall-open':''}"><div class="row between"><span class="eyebrow">가을 교육리그 · 구단 단위</span><span class="small ${fo&&fk===undefined?'warn':'muted'}">${fwin}</span></div>
    ${fo&&fk===undefined?`<p class="small warn"><b>아직 신청하지 않았습니다.</b> 정하지 않으면 불참합니다.${autoOn('fall')?' 자동 신청이 켜져 있어 육성팀이 쓸 수 있는 돈 안에서 신청합니다.':''}</p>`:''}
    <p class="small">25세 이하 선수 20명 안팎이 10월 중순부터 한 달 실전을 치릅니다. 대부분 작은 성장이고, 가끔 눈에 띄게 좋아지는 선수가 나옵니다.</p>
    ${fo?`<div class="talk">${Object.entries(FALL).map(([k,v])=>{const why=fk===k?'':fallEntryWhy(G.user,k,true);return `<button class="btn small ${fk===k?'on':''}" data-a="fallSet" data-v="${k}"${why?` disabled title="${esc(why)}"`:''}>${v.l} ${money(v.c)}</button>`;}).join('')}<button class="btn small ${fk===null?'on':''}" data-a="fallSet" data-v="">불참 · 자체 마무리 훈련</button></div>`:`<p class="small muted">올해: ${fk?FALL[fk].l:fk===null?'불참':'정하지 않음(불참)'}</p>`}
    ${fo?`<p class="small fall-why" role="status">${Object.entries(FALL).map(([k,v])=>{const why=fk===k?'':fallEntryWhy(G.user,k,true);return why?`${v.l}: ${esc(why)}`:'';}).filter(Boolean).join(' ')}</p>`:''}<p class="small muted">${Object.values(FALL).map(v=>`${v.l}: ${v.d}`).join(' ')}</p></section>`;
  const mode=inTabs('ovsMode',[['program','연수 프로그램'],['support','교육리그·지원'],['history','지난 연수']], 'program');
  const message=UI.devMsg?`<div class="note${UI.devOk?'':' bad'}">${esc(UI.devMsg)}</div>`:'';
  const fban=mode.cur!=='support'&&fo&&fk===undefined?`<div class="note fall-ban"><span>가을 교육리그 신청 기간입니다(10월 10일까지 · ${fdl>0?`D-${fdl}`:'오늘 마감'}). 25세 이하 선수가 한 달 실전으로 성장합니다.</span> <button class="btn small primary" data-a="fallGo">교육리그 신청하기</button></div>`:''; /* 국사왕 11-18: 교육리그가 다른 탭 아래에 있어 몇 해를 놓침 */
  const A=G.ovsAi&&G.ovsAi.y===y?G.ovsAi:null;
  const lg=A?`<section class="card"><span class="eyebrow">올해 다른 구단</span>${G.teams.filter(t=>t.id!==G.user).map(t=>{ const f=A.fall[t.id]; const SH={abl:'호주',us:'미국 랩',jpl:'일본 연수',cnd:'미국 컨디셔닝',kac:'국내 아카데미'}; const L=[f?(f==='jp'?'미야자키':'울산'):'교육리그 불참',...OVSK.map(k=>{ const n=((A[k]||{})[t.id]||[]).length; return n?`${SH[k]||OVS[k].l} ${n}명`:''; })].filter(Boolean); return `<div class="small"><b>${esc(tshort(t.id))}</b> ${L.join(' · ')}</div>`; }).join('')}</section>`:'';
  const past=domestic(G.user).filter(p=>(p.ovsH||[]).length).flatMap(p=>p.ovsH.map(h=>({p,h}))).sort((a,b)=>b.h.y-a.h.y).slice(0,10);
  const ps=past.length?`<section class="card"><span class="eyebrow">지난 연수 결과</span>${past.map(({p,h})=>`<div class="small">${h.y} ${esc(h.k)} · ${esc(p.name)}${h.s?`(${ovsSideWord(h.s)})`:''}: ${T[h.t]||''}</div>`).join('')}</section>`:'';
  if(mode.cur!=='program')return `<div class="ovs-center">${mode.bar}${fban}<div class="ovs-support ws-scroll" tabindex="0" role="region" aria-label="${mode.cur==='support'?'교육리그·지원':'지난 연수'} 내용">${message}${mode.cur==='support'?fall+campCard()+acadCard():ps||'<p class="small muted">아직 기록된 연수 결과가 없습니다.</p>'}${lg}</div></div>`;
  const key=OVS[UI.ovsProgram]?UI.ovsProgram:OVSK[0], o=OVS[key], mine=(G.ovs||[]).filter(x=>x.prog===key), open=ovsOpen(key), used=new Set((G.ovs||[]).map(x=>x.pid));
  /* 특수 아카데미 선수 고르기(고양스톰 20년차 11-11): 추천 6명만이 아니라 보낼 수 있는 선수 전부를 이 화면에서 고른다 */
  const flt=UI.ovsFlt||'all', full=mine.length>=ovsLim(o);
  const cdv=ovsCoachDv(key,G.user);
  const enlBlk=open?domestic(G.user).filter(p=>!used.has(p.id)&&ovsElig(p)&&ovsEnlBlock(p,key)):[]; const pool=open?domestic(G.user).filter(p=>ovsElig(p,key)&&!used.has(p.id)&&(flt==='all'||(flt==='P')===!!p.isP)).sort((a,b)=>potGapEst(b)-potGapEst(a)):[];
  const rec=new Set(pool.filter(p=>p.age<=27&&(key!=='us'||p.isP||p.r.pow<60)).slice(0,3).map(p=>p.id));
  const photo=k=>OPS_OVS_ART[k], targets=v=>`투수 ${v.P.map(k=>OVS_TOOLN[k]).join('·')} / 타자 ${v.B.map(k=>OVS_TOOLN[k]).join('·')}`;
  const list=Object.entries(OVS).map(([k,v])=>{ const n=(G.ovs||[]).filter(x=>x.prog===k).length;return `<button class="ovs-choice${k===key?' on':''}" data-a="ovsPick" data-v="${k}" aria-pressed="${k===key}">${opsPhoto(photo(k),'ops-thumb',true)}<span class="ovs-choice-text"><b>${esc(v.l)}</b><span>${targets(v)}</span><small>1인 ${money(v.c)} · ${n}/${ovsLim(v)}명${ovsOpen(k)?' · 신청 가능':''}</small></span><span aria-hidden="true">›</span></button>`; }).join('');
  const assigned=mine.length?`<section class="ovs-assigned"><h3>신청 선수 ${mine.length}/${ovsLim(o)}명</h3><div class="list">${mine.map(x=>{ const p=G.players[x.pid];const tw=ovsSideOk(p), sd=ovsSideOf(p,x.side); return p?`<div class="item wa">${avImg(p)}<button class="nm lnk" data-a="player" data-v="${p.id}">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세</span></button><span class="sub">${x.go?'연수 중':'출발 대기'}${tw&&x.go?` · ${ovsSideWord(sd)}로`:''}</span>${ovsActs(tw&&!x.go?ovsSideTg(p,sd,'ovsSdSet'):'',x.go?'':`<button class="btn small danger" data-a="ovsSet" data-v="${p.id}:">취소</button>`)}</div>`:''; }).join('')}</div></section>`:'';
  const fbar=`<div class="talk ovs-flt">${[['all','전체'],['P','투수'],['B','타자']].map(([k,l])=>`<button class="btn small ${flt===k?'on':''}" data-a="ovsFlt" data-v="${k}">${l}</button>`).join('')}</div>`;
  const row=p=>{ const tw=ovsSideOk(p), sd=ovsSideOf(p,UI.ovsSd&&UI.ovsSd[p.id]), q=ovsSideP(p,sd); let F=null; try{ F=ovsForecast(q,o,cdv); }catch(e){} const r=scoutReport(p)||{};
    return `<div class="item wa">${avImg(p)}<button class="nm lnk" data-a="player" data-v="${p.id}">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세${r.cur!=null?` · 능력 ${dv(r.cur)}`:''}</span>${rec.has(p.id)?' <span class="pill">추천</span>':''}${potChipP(p)}${p.mil&&p.mil.app?' <span class="pill warn" title="상무에 합격하면 입대 일정이 연수와 겹칠 수 있습니다. 그때는 신청이 바로 취소되고 참가비를 돌려받습니다">상무 지원 중</span>':''}</button><span class="sub ovs-ab">${ovsAbLine(q)}</span><span class="sub">${F?`${ovsOutlookWord(F)} · 위험 ${ovsRiskWord(F)}`:''}</span>${ovsActs(tw?ovsSideTg(p,sd,'ovsSdPick'):'',full?'':`<button class="btn small" data-a="ovsSet" data-v="${p.id}:${key}${tw?':'+sd:''}">보내기</button>`)}</div>`; };
  const bulkBtn=open&&!full&&pool.length>1?` <button class="btn small" data-a="ovsBulkOpen" data-v="${key}">여러 명 한 번에</button>`:'';
  const candidates=!open?`<p class="small muted">신청 기간: 9월 1일~${o.close[0]}월 ${o.close[1]}일</p>`:UI.ovsBulk===key&&!full?ovsBulkPanel(key):`<section class="ovs-candidates"><h3>보낼 수 있는 선수 ${pool.length}명 <span class="small muted">더 클 여지가 큰 순 · 남은 자리 ${Math.max(0,ovsLim(o)-mine.length)}명</span>${bulkBtn}</h3>${fbar}${full?'<p class="small muted">이 프로그램의 신청 정원이 찼습니다. 신청 선수를 취소하면 다른 선수를 보낼 수 있습니다.</p>':''}${pool.length?`<div class="list">${pool.map(row).join('')}</div>`:'<p class="small muted">조건에 맞는 선수가 없습니다(30세 이하 국내 선수, 부상·입대 예정·연봉 미계약·다른 연수 신청 선수 제외).</p>'}${enlBlk.length?`<p class="small warn">연수 기간 중 입대 예정이라 보낼 수 없는 선수: ${enlBlk.map(p=>`${esc(p.name)}(입대 ${dmd(p.mil.from)})`).join(', ')}</p>`:''}</section>`;
  return `<div class="ovs-center">${mode.bar}${fban}<div class="ovs-grid${UI.ovsDetail?' detail-open':''}"><section class="ovs-list ws-scroll" tabindex="0" role="region" aria-label="연수 프로그램 목록"><div class="ovs-list-head">프로그램 · ${OVSK.length}종</div>${list}<p class="small muted ovs-list-note">아카데미 제휴·가을 교육리그는 ‘교육리그·지원’에서 신청하세요.</p></section>
    <article class="ovs-detail ws-scroll" tabindex="0" role="region" aria-label="선택한 연수 상세"><div class="ovs-detail-head"><button class="btn small ovs-back" data-a="ovsList">‹ 목록으로</button><span class="small muted">선택한 연수 상세</span></div><div class="ovs-visual">${opsPhoto(photo(key),'ops-hero')}</div><div class="ovs-detail-body">${message}<h3>${esc(o.l)}</h3><p class="ovs-targets">${targets(o)}</p><p class="small">${esc(o.d)}</p><dl class="ovs-facts"><div><dt>1인 참가비</dt><dd>${money(o.c)}</dd></div><div><dt>프로그램 동행비</dt><dd>${money(o.fix)}</dd></div><div><dt>현재 신청</dt><dd>${mine.length}/${ovsLim(o)}명</dd></div><div><dt>신청 마감</dt><dd>${o.close[0]}월 ${o.close[1]}일</dd></div><div><dt>출발</dt><dd>${o.go[0]}월 ${o.go[1]}일</dd></div><div><dt>귀국</dt><dd>${o.end[0]<o.go[0]?'다음 해 ':''}${o.end[0]}월 ${o.end[1]}일</dd></div></dl><p class="small muted">성장은 보장되지 않습니다. 개인별 성장·부상·폼 변화 확률은 선수 정보 → 훈련·해외연수에서 확인하세요.</p>${assigned}${candidates}</div></article></div></div>`;
}
/* 일괄 보내기(커뮤니티 11-17): 고를 수 있는 선수만 체크 목록으로, 합계 비용을 보고 한 번에 신청한다. 입대 예정·상무 지원·부상 선수는 이유와 함께 뺀다 */
function ovsBulkPanel(k){ const V=ovsBulkView(k), on=new Set((UI.ovsBulkSel||[]).filter(id=>V.rows.some(r=>r.id===id))), n=on.size, over=n>V.left;
  const rows=V.rows.map(r=>`<label class="ovs-bulk-row${on.has(r.id)?' on':''}"><input type="checkbox" data-a="ovsBulkTog" data-v="${r.id}" ${on.has(r.id)?'checked':''} aria-label="${esc(r.name)} 선택"><b>${esc(r.name)}</b><small>${esc(r.pos)} · ${r.age}세</small></label>`).join('');
  return `<section class="ovs-candidates ovs-bulk"><h3>여러 명 보내기 <span class="small muted">남은 자리 ${V.left}명 · 기본은 25세 이하 중 더 클 여지가 큰 순</span></h3>
    <div class="ovs-bulk-list">${rows||'<p class="small muted">보낼 수 있는 선수가 없습니다.</p>'}</div>
    ${V.skip.length?`<p class="small muted">제외: ${V.skip.map(x=>`${esc(x.name)}(${esc(x.why)})`).join(', ')}</p>`:''}
    <p class="small"><b>${n}명 · 참가비 ${money(n*V.c)}</b>${V.fix&&n?` <span class="muted">+ 동행비 ${money(V.fix)}(출발 때 한 번)</span>`:''}${over?` <span class="bad">남은 자리보다 많습니다.</span>`:''}</p>
    <div class="row wrapr"><button class="btn small primary" data-a="ovsBulkGo" data-v="${k}"${n&&!over?'':' disabled'}>${n}명 신청</button><button class="btn small" data-a="ovsBulkClose">닫기</button>${typeof autoScopeBtn==='function'?autoScopeBtn('ovsb',k,'기본 선택으로'):''}</div></section>`; }
/* 선택·목록 복귀는 화면 상태만 바꾼다. 신청·환급은 기존 ovsSet 엔진을 사용한다. */
function ovsRestoreList(){ const list=document.querySelector('.ovs-list');if(list)list.scrollTop=UI.ovsListScroll||0; }
Object.assign(A,{
  ovsPick(k){ if(!OVS[k])return;const list=document.querySelector('.ovs-list');UI.ovsListScroll=list?list.scrollTop:UI.ovsListScroll||0;UI.ovsProgram=k;UI.ovsDetail=true;render();ovsRestoreList(); },
  ovsFlt(v){ UI.ovsFlt=v||'all'; render(); },
  ovsSdPick(v){ const [id,s]=String(v).split(':'); (UI.ovsSd=UI.ovsSd||{})[id]=s; render(); },
  ovsSdSet(v){ const [id,s]=String(v).split(':'), x=(G.ovs||[]).find(z=>z.pid===+id); if(!x||x.go)return; UI.devOk=false; UI.devMsg=setOvs(+id,x.prog,s); save(); render(); },
  ovsBulkOpen(k){ UI.ovsBulk=k; UI.ovsBulkSel=ovsBulkView(k).rows.filter(r=>r.on).map(r=>r.id); UI.devMsg=''; render(); },
  ovsBulkClose(){ UI.ovsBulk=null; render(); },
  ovsBulkTog(v){ const id=+v, L=UI.ovsBulkSel||[]; UI.ovsBulkSel=L.includes(id)?L.filter(x=>x!==id):L.concat(id); render(); },
  ovsBulkGo(k){ const r=ovsBulk(k,UI.ovsBulkSel||[]); UI.devMsg=r.msg; UI.devOk=r.n>0&&!r.fail.length; if(r.n){ UI.ovsBulk=null; UI.ovsBulkSel=[]; } save(); render(); },
  ovsCenter(id){ UI.it=UI.it||{}; UI.it.devv='ovs'; const c=(G.ovs||[]).find(x=>x.pid===+id); if(c)UI.ovsProgram=c.prog; UI.ovsDetail=true; closeSheets(); A.go('staff:dev'); },
  ovsList(){ UI.ovsDetail=false;render();ovsRestoreList();document.querySelector('.ovs-choice.on')?.focus({preventScroll:true}); }
});
/* 투수 보직(선수 화면 육성 탭) */
function roleCard(p){ if(!p.isP||p.team!==G.user||(p.joinY>G.year))return ''; const g=G.prole&&G.prole[p.id]; const cur=g?g.k:'auto'; const m=G.mgr[G.user]; const v=m&&!m.interim?rpMgrView(p):null;
  const chips=Object.entries(PROLE).filter(([k])=>k!=='sp2'||p.age<=27).map(([k,l])=>`<button class="btn small ${cur===k?'on':''}" data-a="proleSet" data-v="${p.id}:${k}">${l}</button>`).join('');
  return `<section class="card trn"><div class="row between"><span class="eyebrow">보직</span><span class="small muted">지금: ${esc(rpNow(p))}</span></div>
  <div class="talk">${chips}</div>
  ${v?`<div class="mop"><b>감독 의중${g?'':' · 지금 적용 중'}</b><span>"${esc(v.t)}"</span>${g?`<span class="small muted">단장 요청(${PROLE[g.k]})이 적용 중입니다.</span>`:''}</div>`:''}
  <p class="small muted">감독이 체력·투구 내용으로 선발 5명을 정합니다. 선발진은 쉽게 바꾸지 않고, 최근 선발 내용이 좋으면 부상·휴식이 아니면 빼지 않습니다. 여러 경기 계속 부진하면 다시 경쟁시킵니다. 체력 기준은 스몰볼 감독이 낮고, 불펜 의존이 큰 감독이 높습니다. 신인은 보통 1군 계투나 2군 선발 수업으로 시작합니다. 2군 선발 수업 중에는 체력을 키우며 1군에 올라오지 않습니다.</p>
  ${UI.roleMsg&&UI.roleMsg.id===p.id?`<div class="note">${esc(UI.roleMsg.t)}</div>`:''}${bpenCard(p)}</section>`; }
/* 불펜 역할: 마무리·필승조·추격조·롱릴리프(일고회장 11-12) */
function bpenCard(p){ if((p.role==='SP'||depth(G.user).sp.some(x=>x.id===p.id))&&!(G.bprole&&G.bprole[p.id]))return ''; /* 선발 5명에게는 보이지 않는다 */ const b=bproleOf(G.user,p)||'auto'; const chips=Object.entries(BROLE).map(([k,l])=>`<button class="btn small ${b===k?'on':''}" data-a="bproleSet" data-v="${p.id}:${k}">${l}</button>`).join('');
  return `<div class="row between" style="margin-top:10px"><span class="eyebrow">불펜 역할</span><span class="small muted">지금: ${esc(squadRole(p)||'-')}</span></div><div class="talk">${chips}</div><p class="small muted">마무리는 9회 3점 차 이내 리드, 필승조는 7회 이후 박빙, 추격조는 지고 있거나 점수 차가 큰 경기에 나옵니다. 롱릴리프는 선발이 5회 전에 내려가면 먼저 나와 여러 이닝을 던집니다. 감독에게 맡기면 감독이 구위·컨디션을 보고 정합니다. 마무리는 한 명입니다.</p>${UI.bpMsg&&UI.bpMsg.id===p.id?`<div class="note">${esc(UI.bpMsg.t)}</div>`:''}`; }
Object.assign(A,{ bproleSet(v){ const [id,k]=v.split(':'); const t=bproleSet(+id,k); UI.bpMsg=t?{id:+id,t}:null; save(); if(UI.sheet!=null)renderSheet(); render(); } });
Object.assign(A,{ proleSet(v){ const [id,k]=v.split(':'); const t=proleSet(+id,k); UI.roleMsg=t?{id:+id,t}:null; if(UI.mail!=null&&t)toast(t); save(); if(UI.sheet!=null)renderSheet(); render(); } });
/* 수비 위치(선수 화면 능력 탭 정보, 육성 탭 전환 훈련): 자리별 숙련도와 수비 평가, 전환 훈련 */
// The compact roster report also uses this diamond and its field coordinates.
/* 상자가 가로로 넓어 구장도 가로로 넓힌 비율(가로 1.45배)로 그린다. 점·글자는 원형 그대로 */
const PFX=x=>150+(x-100)*1.45;
const POS_XY=Object.fromEntries(Object.entries({C:[100,201],'1B':[139,141],'2B':[119,115],SS:[81,115],'3B':[61,141],LF:[52,66],CF:[100,40],RF:[148,66]}).map(([k,[x,y]])=>[k,[PFX(x),y]]));
const POS_FIELD=(()=>{ const X=PFX, d=(pts)=>pts.map(([x,y],i)=>`${i?'L':'M'}${X(x)} ${y}`).join(' ')+' Z', R=88*1.45;
  return `<defs><linearGradient id="pfg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3f8152"/><stop offset="1" stop-color="#245a38"/></linearGradient><linearGradient id="pfe" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c49a6c"/><stop offset="1" stop-color="#9a7149"/></linearGradient><pattern id="pfs" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(40 150 188)"><rect width="9" height="18" fill="#ffffff" opacity=".045"/></pattern><clipPath id="pff"><path d="M150 188 L${X(12)} 100 A${R} 88 0 0 1 ${X(188)} 100 Z"/></clipPath></defs>
<rect x="0" y="0" width="300" height="222" rx="6" fill="#16271d"/><path d="M150 197 L${X(4)} 100 A${96*1.45} 96 0 0 1 ${X(196)} 100 Z" fill="#1d3527"/>
<g clip-path="url(#pff)"><rect width="300" height="222" fill="url(#pfg)"/><rect width="300" height="222" fill="url(#pfs)"/><path d="M${X(12)} 100 A${R} 88 0 0 1 ${X(188)} 100" fill="none" stroke="url(#pfe)" stroke-width="12" opacity=".85"/><ellipse cx="150" cy="150" rx="${47*1.45}" ry="47" fill="url(#pfe)"/><path d="${d([[100,182],[130,152],[100,122],[70,152]])}" fill="url(#pfg)"/><path d="${d([[100,182],[130,152],[100,122],[70,152]])}" fill="url(#pfs)"/></g>
<path d="M${X(12)} 100 A${R} 88 0 0 1 ${X(188)} 100" fill="none" stroke="#2b4e3a" stroke-width="3"/><path d="M150 188 L${X(12)} 100 M150 188 L${X(188)} 100" stroke="#f1ece0" stroke-width="1.2"/><path d="${d([[100,188],[134,154],[100,120],[66,154]])}" fill="none" stroke="#f1ece0" stroke-width=".9" opacity=".8"/>
<ellipse cx="150" cy="186" rx="12" ry="9" fill="url(#pfe)"/><ellipse cx="150" cy="152" rx="8" ry="6" fill="url(#pfe)"/><rect x="148" y="150.5" width="4" height="1.2" fill="#fff"/>${[[134,154],[100,120],[66,154]].map(([x,y])=>`<rect x="${X(x)-2.6}" y="${y-2.6}" width="5.2" height="5.2" fill="#fff" transform="rotate(45 ${X(x)} ${y})"/>`).join('')}<path d="M147.5 186.5h5v2l-2.5 2-2.5-2z" fill="#fff"/>`; })();
// Keep the inbox drawing unchanged. Player names and scores are HTML so
// reducing the height of the field never scales the type down with the SVG.
const PF_TURF=POS_FIELD.replace(/(id="|#)pf([gesf])(?=[")])/g,'$1pf-map-$2');
const PF_ZONES={CF:[50,12],LF:[18,27],RF:[82,27],SS:[32,49],'2B':[68,49],'3B':[18,70],'1B':[82,70],C:[50,87]};
function posFieldBox(p,rp){
  const view=positionReportPlayer(p,rp), hid=!view, v=view&&versOf(view), labels=[];
  const past={};
  for(const r of p.rsField||[])if(POS_F.includes(r.pos))past[r.pos]=(past[r.pos]||0)+r.g;
  const spots=POS_F.map(k=>{
    const [x,y]=PF_ZONES[k],main=p.pos===k,e=posExp(p,k),ok=main||e>=50;
    const val=ok&&!hid?dvG(clamp(r5(defAt(view,k)+hn('pf'+k,p.id)*2),20,80)):null;
    const detail=val!=null?'수비 '+val:hid?'평가 미확인':e>0?'익히는 중 '+Math.round(e):'경험 없음';
    const tip=POSK[k]+(main?' (주 포지션)':'')+' · '+detail+(past[k]?' · 시작 전 '+past[k]+'경기':'');
    labels.push(tip);
    return `<span class="pf-place${main?' is-main':''}${ok?' ready':''}" style="--px:${x}%;--py:${y}%" title="${esc(tip)}">
      ${POSS[k]}${val!=null?`<b style="color:${ratingTextInk(val)}">${val}</b>`:past[k]?`<b class="pf-games">${past[k]}경기</b>`:''}</span>`;
  }).join('');
  return `<section class="card pf-posfield">
    <div class="row between"><h3>${navIco('target')}수비 위치</h3><span class="small muted">다재다능 ${hid?'?':dvGrade(v)}</span></div>
    <div class="pf-diamond" role="img" aria-label="${esc(labels.join(', '))}">
      <svg viewBox="0 0 300 222" aria-hidden="true" preserveAspectRatio="none">${PF_TURF}</svg>${spots}
    </div>
    <p class="small muted keep">${p.use&&p.use.y===G.year&&p.use.g?'1군 '+esc(useText(p))+' · ':''}흰 테두리가 주 포지션${p.rsField?.length?' · 시작 전 출장은 아래 수비 탭':''}</p>
  </section>`;
}
function posCard(p,info,rp){
  const own=p.team===G.user&&!(p.joinY>G.year), C=p.pconv;
  const view=positionReportPlayer(p,rp), hid=!view, v=view&&versOf(view);
  const cells=POS_F.map(k=>{ const main=p.pos===k, e=posExp(p,k), ok=main||e>=50; const val=ok&&!hid?clamp(r5(defAt(view,k)+hn('pf'+k,p.id)*2),20,80):null;
    return `<div class="${main?'main':ok?'sub':''}${C&&C.pos===k?' conv':''}"><span>${POSS[k]}</span>${val!=null?rchipG(val):`<b class="rc q">${ok?'○':e>0?Math.round(e):'-'}</b>`}<i>${main?'주':ok?`숙련 ${Math.round(e)}`:e>0?'익히는 중':''}</i></div>`; }).join('');
  const conv=info?(own&&C?`<p class="small">${POSK[C.pos]} 전환 훈련 중 · 숙련 ${Math.round(posExp(p,C.pos))}/90 <span class="muted">(육성 탭에서 관리)</span></p>`:''):own&&p.age<33?`<div class="eyebrow" style="margin-top:8px">전환 훈련 ${C?`· ${POSK[C.pos]} 숙련 ${Math.round(posExp(p,C.pos))}/90`:''}</div><div class="talk">${POS_F.filter(k=>k!==p.pos).map(k=>`<button class="btn small ${C&&C.pos===k?'on':''}" data-a="posConv" data-v="${p.id}:${k}" ${versOf(p)<POS_NEED[k]||milServing(p)?'disabled':''}>${POSK[k]}</button>`).join('')}${C?`<button class="btn small danger" data-a="posConv" data-v="${p.id}:">멈춤</button>`:''}</div>`:'';
  return `<section class="card"><div class="row between"><span class="eyebrow">수비 위치</span><span class="small muted">다재다능 ${hid?'?':dvGrade(v)}</span></div>${(p.use&&p.use.y===G.year&&p.use.g)||futText(p)?`<p class="small muted">${[p.use&&p.use.y===G.year&&p.use.g?'1군 '+esc(useText(p)):'',esc(futText(p))].filter(Boolean).join(' / ')}</p>`:''}<div class="posfit">${cells}</div>
  <p class="small muted">숫자는 그 자리 수비 평가입니다. 숙련 50 이상인 자리는 감독이 무리 없이 맡기고, 경기에 뛰거나 전환 훈련을 하면 숙련이 오릅니다. 다재다능이 높을수록 낯선 자리에서 덜 흔들리고 빨리 배웁니다. 어려운 자리(포수·유격수·중견수·2루수)는 다재다능이 받쳐 줘야 전환할 수 있습니다.</p>
  ${conv}${own&&C?`<p class="note small">${esc(posConvStatus(p,C.pos))}</p>`:''}${own&&milServing(p)?'<p class="small muted">복무 중 구단 포지션 전환 지시는 적용되지 않습니다. 상무 실전에서 쌓는 숙련에는 원소속 구단 코치 보정이 붙지 않습니다.</p>':''}${UI.posMsg&&UI.posMsg.id===p.id?`<div class="note">${esc(UI.posMsg.t)}</div>`:''}</section>`; }
// Position grades use both defense and speed (through versatility). Keep
// the familiar positions visible even when there is no grade to display.
function positionReportPlayer(p,rp){
  if(hideOvr(p))return null;
  if(!rp&&p.team===G.user&&!G.unemp)return p;
  const r=rp||scoutReport(p);
  if(!['def','spd'].every(k=>r?.tools?.some(t=>t.k===k&&Number.isFinite(t.cur))))return null;
  return reportPlayerView(p,r);
}
/* 한 번 누르면 끝나는 메일 버튼: 누른 뒤 버튼 대신 결과 문구를 남긴다 */
const MAIL_ONCE=/^(posConv|posReqOk|posReqNo|fcampSet|agPardon)$/;
Object.assign(A,{ agPardon(v){ const t=agPardon(+v); UI.actRes=t; if(!/^[^:]+: "/.test(t))UI.actFail=true; else note('면담',t,+v); save(); render(); }, fcampSet(v){ UI.actRes=fcampSet(v); save(); render(); }, posReqOk(v){ const t=posReqAnswer(+v,true); UI.actRes=t; { const q=G.players[+v]; if(q&&q.posReq&&q.posReq.open)UI.actFail=true; } if(t)note('면담',t,+v); save(); render(); }, posReqNo(v){ const t=posReqAnswer(+v,false); UI.actRes=t; if(t)note('면담',t,+v); save(); render(); }, posConv(v){ const [id,k]=v.split(':'); const t=posConv(+id,k||null); UI.posMsg=t?{id:+id,t}:null; UI.actRes=t||null; save(); if(UI.sheet!=null)renderSheet(); render(); } });
/* 선수 화면 요약: 올해 2군 기록과 2군에서 뛴 자리 */
function fut2Card(p){ if(p.prospect||p.team==null)return ''; const y=period()==='pre'?G.year-1:G.year; const h=seasonTotal(p,y,'퓨처스'); if(!h||!(p.isP?h.outs:h.pa))return '';
  const T=p.isP?[['경기',`${h.g||0}${h.gs?` (선발 ${h.gs})`:''}`],['ERA',pRate(h).era.toFixed(2)],['이닝',ipStr(h.outs)],['삼진',h.so],['볼넷/9',pRate(h).bb9.toFixed(1)]]
    :[['경기',h.g||0],['타율',fmt3(bRate(h).avg)],['OPS',fmt3(bRate(h).ops)],['홈런',h.hr],['볼넷',h.bb]];
  const ft=!p.isP&&p.fuse&&p.fuse.y===y?futText(p):''; const sp2=p.isP&&p.team!=null&&rpPlanOf(p.team,p)==='sp2';
  return `<section class="card"><div class="row between"><span class="eyebrow">${y} 2군 성적</span>${ft||sp2?`<span class="small muted">${esc(ft||'2군 선발 수업 중')}</span>`:''}</div><div class="tiles">${T.map(t=>`<div class="tile"><b>${t[1]}</b><span>${t[0]}</span></div>`).join('')}</div></section>`; }
/* 감독 영입 면담: 받을 약속 고르기 */
function mplPickCard(){ const sel=UI.mplSel||[];
  return `<section class="card"><span class="eyebrow">영입 면담: 받아 둘 약속 ${hiI('단장은 감독에게 건의만 할 수 있고 기용 권한은 없습니다. 영입할 때 약속을 받아 두면 계약 기간 동안 지킵니다. 후보마다 그대로 수용하거나, 연봉 10%를 더 요구하거나, 거절합니다.\n\n'+Object.values(MPL).map(v=>`${v.l}: ${v.d}`).join('\n'))}</span>
  <div class="chips">${Object.entries(MPL).map(([k,v])=>`<button data-a="mplSel" data-v="${k}" class="${sel.includes(k)?'on':''}">${v.l}</button>`).join('')}</div>${UI.mgrMsg?`<div class="note bad">${esc(UI.mgrMsg)}</div>`:''}</section>`; }
/* owner 12-03: the promises are picked inside the chosen candidate's contract box, not in a card above the list */
function mplPickInline(){ const sel=UI.mplSel||[]; return `<div class="mpl-pick"><span class="small muted">받아 둘 약속 ${hiI('단장은 감독에게 건의만 할 수 있고 기용 권한은 없습니다. 영입할 때 약속을 받아 두면 계약 기간 동안 지킵니다. 후보마다 그대로 수용하거나, 연봉 10%를 더 요구하거나, 거절합니다.\n\n'+Object.values(MPL).map(v=>`${v.l}: ${v.d}`).join('\n'))}</span><div class="chips">${Object.entries(MPL).map(([k,v])=>`<button data-a="mplSel" data-v="${k}" class="${sel.includes(k)?'on':''}">${v.l}</button>`).join('')}</div>${UI.mgrMsg?`<div class="note bad">${esc(UI.mgrMsg)}</div>`:''}</div>`; }
function mplStanceBox(x){ const sel=UI.mplSel||[]; if(!sel.length)return ''; const st=sel.map(k=>[k,mplStance(x,k)]); const pay=st.filter(s=>s[1]==='pay').length;
  return `<div class="mpl">${st.map(([k,s])=>`<div class="small"><span class="pill ${s==='ok'?'good':s==='pay'?'warn':'bad'}">${MPL_ST[s]}</span> ${MPL[k].l}</div>`).join('')}${st.some(s=>s[1]==='no')?'<div class="small muted">거절한 약속을 빼야 계약할 수 있습니다.</div>':pay?`<div class="small muted">연봉 ${money(round5(x.sal*(1+.1*pay)))}로 계약됩니다.</div>`:''}</div>`; }
Object.assign(A,{ mplSel(v){ const s=new Set(UI.mplSel||[]); s.has(v)?s.delete(v):s.add(v); UI.mplSel=[...s]; UI.mgrMsg=''; render(); } });
/* 선수단 > 전력 구성의 2군·부상 칸: injC는 1군 쪽(배치도·1군 옆), farm은 2군 야수·2군 투수·육성선수를 한 묶음으로(카페 국사왕 11-17: 2군 유망주를 한 탭에서) */
function futSquadView(tid,showMilitary=true){ const own=tid===G.user; const d=depth(tid); const vis=p=>own||!scoutReport(p).unseen||publicP(p);
  const FL=futLnOf(tid); const B=d.futB.filter(p=>!p.ys&&vis(p)), P=d.futP.filter(p=>!p.ys&&vis(p));
  const ln=FL?futLnPlayers(FL,tid):futLineup(B);
  const inLn=new Set(Object.values(ln).map(p=>p.id)); const R=(p,l)=>glanceRow(p,l,own,'2');
  const conv=p=>p.pconv?` ${POSS[p.pconv.pos]} 전환 중`:'';
  const lnRows=FGPOS.filter(k=>ln[k]).map(k=>R(ln[k],`${POSS[k]}${ln[k].pconv&&ln[k].pconv.pos===k?'*':''}`)).join('');
  const rest=B.filter(p=>!inLn.has(p.id)).map(p=>R(p,'대기')).join('');
  const sp=P.filter(p=>FL&&FL.rot?FL.rot.includes(p.id):isSPr(p)), rp=P.filter(p=>!sp.includes(p)); /* 실제 2군 선발 배정(검수 11-09zi) */
  const spRows=sp.map(p=>R(p,rpPlanOf(tid,p)==='sp2'?'수업':'선발')).join(''), rpRows=rp.map(p=>R(p,'불펜')).join('');
  let rk=null; if(own)try{ rk=slotRanks(G.user); }catch(e){}
  const W=own?playersOf(tid).map(p=>({p,w:callWish(p,rk)})).filter(x=>x.w):[];
  const wish=own&&entryOn()?`<div class="fsq-wish"><div class="row between"><span class="eyebrow">1군에 올려 달라는 선수</span><span class="small muted">단장은 건의만, 결정은 감독</span></div>
    ${W.length?W.map(({p,w})=>`<div class="item wa">${avImg(p)}<button class="nm lnk" data-a="player" data-v="${p.id}">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세</span></button><span class="sub">${esc(w.t)}${(p.wishW||0)>3?' · 기다림이 길어져 기분이 떨어지는 중':''}${w.cs?` · 1군 ${esc(w.cs.w.name)} ${esc(callLine(w.cs.w,w.cs.wf))}`:''}</span><span class="row" style="gap:4px;flex-wrap:wrap;grid-column:2/-1"><button class="btn small" data-a="reqUp" data-v="${p.id}">감독에게 콜업 건의</button>${w.cs?`<button class="btn small" data-a="wishTalk" data-v="${p.id}:explain" title="1군 자리가 없다고 설명합니다. 1군 경쟁자가 확실히 낫다면 받아들이고 한동안 요청하지 않습니다.">자리가 없다고 설명</button><button class="btn small" data-a="wishTalk" data-v="${p.id}:stats" title="1군 경쟁자 성적을 보여 주며 타박합니다. 경쟁자가 확실히 낫다면 더 오래 조용해지지만, 이 선수가 더 낫다면 크게 반발합니다.">1군 성적 보여 주며 타박</button>`:''}</span></div>`).join(''):'<p class="small muted">지금은 없습니다. 2군에서 잘하고 1군 같은 자리와 견줄 만한 선수 가운데 욕심이 있거나 나이가 찬 선수가 올려 달라고 합니다.</p>'}
    ${UI.entMsg?`<div class="note">${esc(UI.entMsg.t)}</div>`:''}<p class="small muted">감독이 건의를 자주 거절하면 관계가 떨어집니다. 영입 면담에서 '단장 건의 존중'을 약속받은 감독은 거의 받아들입니다. 끝내 맞지 않으면 경질할 수 있습니다.</p></div>`:'';
  const away=playersOf(tid).filter(p=>!healthy(p)&&vis(p)); /* 검수 11-17 #179: 1군에 등록된 채 다친 선수도 넣는다(전엔 빠져서 '지금은 없습니다') */
  const injC=`<section class="card" data-wsl="부상·재활"><h2 class="sec">부상·재활${away.length?` ${away.length}명`:''}</h2>${away.length?`<p class="small">${away.map(p=>`${esc(p.name)}(${outTxt(p)}${p.e1?' · 1군 등록':''})`).join(', ')}</p>`:'<p class="small muted">지금은 없습니다.</p>'}${wish}${showMilitary&&own&&!G.unemp?milPanel():''}</section>`; /* 아래 절반은 병역 현황(카페 11-19: 칸이 길고 비어 있었다) */
  const farm=`<section class="card" data-wsl="2군 야수"><div class="row between"><h2 class="sec">2군 야수 ${B.length}명</h2><span class="small muted">${FL?`${dobj(FL.d).y}년 ${dmd(FL.d)} 2군 라인업`:'예상 라인업'}</span></div>${own&&!G.unemp?futReqBox(tid):''}
    <div class="eyebrow">2군 라인업</div>${lnRows||'<p class="small muted">야수가 없습니다.</p>'}${rest?`<div class="eyebrow">대기 · 주 1경기쯤</div>${rest}`:''}
    <p class="small muted">자리 옆 *는 전환 훈련 중인 자리입니다. 라인업에 든 선수는 한 주 3경기에 나가고, 2군에서 뛴 자리는 숙련으로 쌓입니다. 2군 감독은 24세 이하에게 기회를 더 주며 조금씩 돌려 씁니다.</p></section>
  <section class="card" data-wsl="2군 투수"><h2 class="sec">2군 투수 ${P.length}명</h2><div class="eyebrow">선발${sp.some(p=>rpPlanOf(tid,p)==='sp2')?' (수업 = 2군 선발 수업)':''}</div>${spRows||'<p class="small muted">없습니다.</p>'}<div class="eyebrow">불펜</div>${rpRows||'<p class="small muted">없습니다.</p>'}</section>
  ${own&&d.futB.concat(d.futP).some(p=>p.ys)?`<section class="card" data-wsl="육성선수"><h2 class="sec">육성선수 ${d.futB.concat(d.futP).filter(p=>p.ys).length}명</h2>${d.futB.concat(d.futP).filter(p=>p.ys).map(p=>R(p,'육성')).join('')}</section>`:''}`;
  return {injC,farm}; }
/* 지난 시즌과 비교: 무엇이 올랐고 내렸는지만(화살표) */
function cmpCard(p){ if(p.team!==G.user||p.prospect||!p.rh)return ''; const y0=p.rh[G.year-1]?G.year-1:p.rh[G.year]?G.year:null; if(y0==null)return ''; const R0=p.rh[y0];
  const ks=(p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def']).filter(k=>R0[k]!=null);
  const ar=k=>{ const d=p.r[k]-R0[k]; return d>=.5?'<em class="gr up">▲</em>':d<=-.5?'<em class="gr dn">▼</em>':'<em class="gr">-</em>'; };
  return `<section class="card"><div class="row between"><span class="eyebrow">${y0===G.year?'올 시즌 시작과 비교':'지난 시즌 시작과 비교'}</span><span class="small muted">${y0}년 1월 기준</span></div>
  <div class="cmpt">${ks.map(k=>`<div><span>${OVS_TOOLN[k]}</span>${ar(k)}</div>`).join('')}</div></section>`; }
/* 선수 화면 '육성' 탭: 보직·훈련 방향·포지션 전환·해외 연수·성장 기록을 한곳에 */
function devTab(p){ const mt=milTrainTxt(p); return `${mt?`<p class="note small">${esc(mt)}</p>`:''}${cmpCard(p)}${p.isP?roleCard(p):''}${trnCard(p)}${!p.isP?posCard(p):''}${typeof cvCard==='function'?cvCard(p):''}${!p.foreign&&p.age<=30?devForm(p):''}${growthCard(p)}`; }
