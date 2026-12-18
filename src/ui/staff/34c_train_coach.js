/* 훈련 · 코치 배정. 선수 집중 항목은 trnPlan(p), 담당 코치는 TRN의 c 역할. */
const TC_GROUPS=[['타격',[['con','B','bc'],['pow','B','bc'],['eye','B','bc']]],['투구',[['stf','P','pc'],['ctl','P','cc'],['sta','P','pc']]],['수비·주루',[['def','B','dc'],['spd','B','rc'],['cat','C','cc']]],['2군',[['f:B','F','fb'],['f:P','F','fp'],['f:all','F','fm']]]];
const TC_SUPPORT={stf:[['ap','pitch']],ctl:[['ap','mech']],def:[['ic','ifd'],['oc','ofd']],sta:[['cn','sta'],['rh','rehab']],'f:all':[['fh','teach'],['fr','spd'],['fn','sta'],['rd','def']]};
const tcStars=v=>{ const n=clamp(Math.round((v-20)/12),0,5); return `<span class="tc-st" title="지도 능력 ${dv(v)}">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`; };
/* One workload per job, one headcount per training area. A coach can cover
   several areas. The allocation and the players' focus are read-only here. */
function trainCoachView(){
  const C=coachesWork(G.user), ps=playersOf(G.user).filter(p=>!p.ys), on=ps.filter(trnFirst), off=ps.filter(p=>!trnFirst(p));
  const who=(k,g)=>g==='C'?on.filter(p=>p.pos==='C'):g==='F'?off.filter(p=>k==='f:all'||(k==='f:P')===!!p.isP):on.filter(p=>(g==='P')===!!p.isP&&trnPlan(p)===k);
  const load={}, pc=fmOn();
  const rows=TC_GROUPS.flatMap(([group,items])=>items.map(([k,g,r],j)=>{
    const coach=C[r], players=who(k,g);
    const label=g==='F'?{'f:B':'타격','f:P':'투구','f:all':'전체 육성'}[k]:CAB[k].replace(' 지도','');
    const ability=coach?(g==='F'?coachShowV(coach,G.user,'dv'):cAb(coach)[k]):null;
    load[r]=(load[r]||0)+players.length;
    return {group,k,g,r,label,players,coach,ability,first:j===0};
  }));
  const loadLevel=r=>r==='fm'?(load[r]<=20?0:load[r]<=30?1:2):(load[r]<=6?0:load[r]<=12?1:2);
  /* Start with the first vacancy or heavy workload. Keep manual selection. */
  const active=rows.find(x=>x.k===(pc?UI.tcFocus:UI.tcPhone))||(pc?rows.find(x=>!coachActiveNow(x.coach)||loadLevel(x.r)===2)||rows[0]:null);
  const coachLink=(role,c)=>c?`<button class="ui-person-hit" data-a="sfCoach" data-v="${role}" title="${esc(c.name)} · 보직 관리">${staffIdentity(c,{role:CROLE[role].l})}</button>`
    :`<button class="btn" data-a="coachFind" data-v="${role}">채용</button>`;
  const status=c=>({none:'빈자리',pending:'합류 전',away:'연수 중'})[coachDuty(c)]||''; /* 12-17 연수 QC #3: shared on-duty test */
  const row=x=>{
    const {group,k,r,label,players,coach,ability}=x;
    const count=load[r], level=loadLevel(r);
    const note=status(coach), burden=note||['적음','보통','많음'][level];
    const id='tc-detail-'+k.replace(':','-');
    return `<div class="tc-item${x.first?' group-start':''}${x===active?' selected':''}" role="row"${rowProxy()}>
      <span class="tc-kind" role="cell"><button type="button" data-a="tcFocus" data-v="${k}" data-rowgo aria-${pc?'pressed':'expanded'}="${x===active}" aria-controls="${id}"><small>${group}</small><b>${label}</b></button></span>
      <span class="tc-assigned" role="cell">${pc||!coach?coachLink(r,coach):staffIdentity(coach,{meta:''})}</span>
      <span class="tc-level num" role="cell">${ability==null?'—':rchip(ability)}</span>
      <span class="tc-count num" role="cell">${players.length}명</span>
      <span role="cell" class="tc-load${level===2||note?' warn':''}" title="${esc(CROLE[r].l)} · 전체 담당 ${count}명${note?' · '+note:''}">${burden}</span>
      <span class="tc-more" aria-hidden="true">›</span></div>`;
  };
  const support=([role,key])=>{
    const c=C[role], note=status(c);
    return `<div class="tc-specialty${coachActiveNow(c)?'':' inactive'}" data-coach-role="${role}">
      <span>${c?coachLink(role,c):esc(CROLE[role].l)}${note?`<small>${note}</small>`:''}</span>
      <span title="${esc(typeof COACH_AB_HELP!=='undefined'?COACH_AB_HELP[key]||'':'')}"><i>${esc(CAB[key])}</i>${c?coachAbChip(key,coachUiAb(c)[key]):'—'}</span></div>`;
  };
  const panel=x=>{
    const {k,g,r,players,coach,ability,label}=x;
    const value=p=>g==='F'?ovr(p):g==='C'?defAt(p,'C'):p.r[k];
    const field=g==='F'?'종합':g==='C'?'포수 수비':label;
    const order=g==='F'?[...players].sort((a,b)=>ovr(b)-ovr(a)):players;
    const helpers=(TC_SUPPORT[k]||[]).filter(([role,key])=>CROLE[role]&&CAB[key]);
    const title=(g==='F'?'2군 ':'')+label+' 훈련';
    const heading=g==='F'?'2군 선수':g==='C'?'포수':'집중 선수';
    const workload=loadLevel(r), note=status(coach);
    return `<section class="tc-detail ui-scroll" id="tc-detail-${k.replace(':','-')}" aria-label="${title}"${x!==active?' hidden':''}>
      <header class="ui-bar tc-title">${pc?'':'<button type="button" class="btn" data-a="tcBack">‹ 목록</button>'}<h3>${title}</h3></header>
      <section class="tc-section">
        <h4>담당 코치${ability==null?'':tcStars(ability)}</h4>
        <div class="tc-lead">
          ${coach?`<button class="ui-person-hit" data-a="person" data-v="c:${r}">${staffIdentity(coach,{role:CROLE[r].l})}</button>`:coachLink(r,null)}
          <span>${ability==null?'공석 · 기본 훈련만 진행':`${g==='F'?'육성':'지도'} 능력 ${rchip(ability)}`}</span>
        </div>
        ${coach?`<div class="tc-work"><span>전체 담당 <b>${load[r]}명</b></span><span>업무 부담 <b class="${note||workload===2?'warn':''}">${note||['적음','보통','많음'][workload]}</b></span></div>`:''}
      </section>
      ${helpers.length?`<section class="tc-section"><h4>지원 코치 <small>${helpers.length}자리</small></h4>${helpers.map(support).join('')}</section>`:''}
      <section class="tc-section"><h4>${heading} <small>${players.length}명</small></h4>
      ${order.length?`<table class="tc-roster"><thead><tr><th>선수</th><th>포지션</th><th>나이</th><th>${field}</th></tr></thead>
       <tbody>${order.map(p=>`<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button></td><td>${esc(posLabel(p))}</td><td>${p.age}세</td><td>${hideOvr(p)?'—':rchip(value(p))}</td></tr>`).join('')}</tbody></table>`
       :'<p class="small muted">이 훈련에 배정된 선수가 없습니다.</p>'}
      </section>
    </section>`;
  };
  const nC=CKEYS.filter(k=>C[k]).length, counts=[1,2].map(g=>`${g===1?'1군':'2군·잔류'} ${CKEYS.filter(k=>CROLE[k].g===g&&C[k]).length}/${CKEYS.filter(k=>CROLE[k].g===g).length}명`).join(' · ');
  const help='훈련 항목을 선택하면 담당 선수와 지원 코치를 확인할 수 있습니다. 지도력은 그 항목의 지도 능력이며 2군은 육성 능력입니다. 부담은 한 코치가 맡은 모든 항목의 인원으로 계산합니다. 합류 전이나 연수 중인 코치는 지원하지 않습니다.';
  return `<div class="tc tc-board ws-own${!pc&&active?' showing-detail':''}">
    <header class="ui-bar tc-top"><h2>코치 배정</h2><b>코치 ${nC}/${CKEYS.length}명</b><span class="sf-meta">${counts}</span>${hiI(help)}
      <div class="ui-tools"><button class="btn" data-a="go" data-v="staff:coach">코치진</button><button class="btn" data-a="itab" data-v="mg_staff_train:dev">선수별 훈련 방향</button></div></header>
    <div class="tc-matrix${pc?' split':''}">
      <div class="tc-list ui-scroll" role="table" aria-label="훈련별 코치 배정">
        <div class="tc-item tc-labels" role="row"><span role="columnheader">훈련 항목</span><span role="columnheader">담당 코치</span><span role="columnheader">지도력</span><span role="columnheader">인원</span><span role="columnheader">부담</span></div>
        ${rows.map(row).join('')}
      </div>${rows.map(panel).join('')}
    </div></div>`;
}
