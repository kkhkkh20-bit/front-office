/* Overseas contract talks (12-19): the domestic negotiation sheet layout (.ngt rows, demand pills, action bar) for the
   overseas desk's contract tab. Engine: 35zt (ovnAsk / ovnTalk / ovnCounterOk / ovnPlanSet). The 16j contract panel is
   wrapped here, not edited: a talk button beside each standard extension and a card for signed options and clauses. */
const ovnContractPanelBase=ovgmContractPanel;
ovgmContractPanel=function(lg,c){
  const html=ovnContractPanelBase(lg,c).replace(/<button type="button" class="btn" data-a="ovgmRenew" data-v="([^"]+)">계약 연장<\/button>/g,
    (m,v)=>`<div class="ui-tools">${ovgmLink('ovnOpen',v,'협상','btn primary')}${m}</div>`);
  return ovnTermsPanel(lg,c)+ovnMovePanel(lg,c)+html;
};
/* Cross-league plans (35v ovx*, 35zr r5Want): the AI applies the same tests without a plan. */
function ovnMovePanel(lg,c){
  if(!r40On())return '';
  const P=ovgmCompact(),key=ovgmClubKey(lg,c),rows=[],tog=(a,id,on,l0,l1)=>ovgmLink(a,key+':'+id+':'+(on?0:1),on?l1:l0,on?'btn primary':'btn');
  const row=(e,info,btn)=>`<div class="ovgm-person"><div>${ovgmPerson(e,false)}</div><div>${info}</div>${btn}</div>`;
  if(lg==='NPB')for(const e of P.filter(e=>e.lg==='NPB'&&e.c===c&&ovxJapanese(e)&&e.a<=OVX.postAge&&ovjpRight(e)!=='해외 FA'&&(e.jp?.days??ovjpPrior(e,G.year))>=OVX.postY*OVJP_YEAR).slice(0,12)){
    const on=e.jp?.post?.y===G.year&&e.jp.post.c===c;
    rows.push(row(e,`포스팅 자격 · ${esc(ovjpLabel(e))}`,tog('ovnPost',e.i,on,'포스팅 허용','허용함')));
  }
  if(lg==='MLB'){
    for(const e of P.filter(e=>e.lg==='MLB'&&e.c===c&&ovusBig(e)&&e.ct?.y===1&&!e.qo&&e.a<=35&&ovusRight(e)==='FA')){
      const on=e.qoPlan?.c===c&&e.qoPlan.y===G.year;
      rows.push(row(e,`시즌 뒤 FA · 퀄리파잉 오퍼 1년 ${ovgmDollars(ovxQOAmt())}`,tog('ovnQo',e.i,on,'오퍼 예정','오퍼 예정됨')));
    }
    const x=G.ovgm?.xfer;
    if(x&&G.day<x.close)for(const r of x.list){
      const e=wpsGet(r.id);if(!e)continue;const on=!!r.bids?.includes(c);
      rows.push(row(e,`${r.k==='post'?'포스팅':'해외 FA'} · ${r.y}년 연 ${ovgmDollars(r.amt)}${r.fee?' · 포스팅 비용 '+ovgmDollars(r.fee):''}`,tog('ovnBid',r.id,on,'영입 제안','제안함')));
    }
    if(G.day>=dnum(G.year,11,1)&&G.day<=dnum(G.year,R5.m,R5.d)&&G.ovr?.r5y!==G.year){
      const want=G.ovr?.r5want;
      for(const e of r40People().filter(e=>e.c!==c&&r5Eligible(e)).sort((a,b)=>r40Score(b)-r40Score(a)||a.i-b.i).slice(0,8)){
        const on=want?.y===G.year&&want.c===c&&want.id===e.i;
        rows.push(row(e,`룰 5 지명 가능 · ${esc(ovlNm('AAA',e.c))} 40인 밖 · 지명료 ${ovgmDollars(R5.fee)}`,tog('ovnR5',e.i,on,'지명 예정','지명 예정됨')));
      }
    }
  }
  if(!rows.length)return '';
  const rule=lg==='NPB'?`등록 ${OVX.postY}년 이상 ${OVX.postAge}세 이하 선수는 겨울에 포스팅할 수 있습니다. 미국 구단이 계약하면 포스팅 비용을 받습니다.`:
    `퀄리파잉 오퍼를 거절한 FA가 다른 구단과 계약하면 다음 드래프트 보상 지명권을 받습니다. 룰 5 드래프트는 ${R5.m}월 ${R5.d}일이며, 40인 명단이 차 있으면 가장 약한 선수를 양도 지명하고, 지명 선수는 다음 시즌 내내 현역 명단에 두지 않으면 원소속 구단으로 돌아갑니다.`;
  return ovgmPanel('리그 간 이적 · '+rows.length+'건',`<p>${rule}</p>${rows.join('')}`);
}
function ovnTermsPanel(lg,c){
  const rows=ovgmCompact().filter(e=>e.c===c&&e.lg===lg&&(e.ct?.opt||e.ct?.cl)).sort((a,b)=>a.i-b.i);
  if(!rows.length)return '';
  const plan=ovnState().plan,key=ovgmClubKey(lg,c);
  return ovgmPanel('옵션 · 특약 계약 · '+rows.length+'명',`<p>구단 옵션은 옵션 시즌 전 10월 1일에 정합니다. 포기하면 연봉의 ${Math.round(OVN.buy*100)}%를 바이아웃으로 내고 그 시즌 뒤 계약이 끝납니다.</p>
    ${rows.map(e=>{
      const o=e.ct.opt,cl=e.ct.cl||{},p=plan[e.i];
      const opt=o?`${o.k==='club'?'구단 옵션':'선수 옵트아웃'} · ${o.y-1}년 10월 결정`:'';
      const extra=[cl.bonus?`성적 보너스 연 ${ovgmDollars(Math.round(e.ct.amt*OVN.bonus))}`:'',cl.nomin?'마이너 거부권':'',ovlegInfo(e).veto==='ntc'?'트레이드 거부권':''].filter(Boolean).join(' · ');
      return `<div class="ovgm-person"><div>${ovgmPerson(e,false)}</div><div>${esc([opt,extra].filter(Boolean).join(' · '))}</div>
        ${o?.k==='club'?ovgmChoice(e.n+' 구단 옵션','ovnPlan',[['auto','구단 판단'],['keep','실행'],['drop','포기']],p?.y===o.y?p.mode:'auto',key+':'+e.i+':'):'<span></span>'}</div>`;
    }).join('')}`);
}
function ovnSheetData(){
  const N=UI.ovn,e=N&&wpsGet(N.id);
  if(!e||!ovgmOwn(N.lg,N.c))return null;
  const A=ovnAsk(N.lg,N.c,e,N.T);
  return A?{N,e,A}:null;
}
function ovnRow(l,sub,ctl,dem,ok,seg=true){
  return `<div class="ngr ${ok==null?'':ok?'ok':'lo'}"><div class="ngl">${hqLab(l,sub)}</div><div class="ngc${seg?' seg':''}">${ctl}</div><div class="ngd">${dem}</div></div>`;
}
function ovnSeg(f,list,cur){
  return list.map(([v,l])=>`<button type="button" data-a="ovnSet" data-v="${f}:=${v}" class="${String(cur)===String(v)?'on':''}" aria-pressed="${String(cur)===String(v)}">${esc(l)}</button>`).join('');
}
function ovnSheet(){
  const D=ovnSheetData();
  if(!D)return '';
  const {N,e,A}=D,T=N.T,ymax=ovnYmax(N.lg,e),talk=ovnTalkOf(e.i),closed=talk?.n>=OVN.tries,ctr=talk?.ctr;
  const step=T.amt>=1000?50:T.amt>=300?10:5,ok=T.amt>=A.amt,gap=T.amt-A.amt;
  const rows=[
    ovnRow('계약 기간',{v:'추가 시즌',t:'희망보다 짧으면 연봉 요구가 오르고, 길면 젊은 선수는 FA를 미루는 만큼 더 요구합니다. 31세 이상은 긴 보장을 반깁니다.'},
      ovnSeg('y',Array.from({length:ymax},(_,i)=>[i+1,(i+1)+'년']),T.y),`<span class="pill ${T.y===A.W?'good':''}">희망 ${A.W}년</span>`,null),
    ovnRow('연봉',{v:'매 시즌 지급',t:'선수 요구 이상이면 바로 합의합니다. 요구의 '+Math.round(OVN.near*100)+'% 이상이면 역제안을 받습니다.'},
      `<button type="button" class="ngb" data-a="ovnSet" data-v="amt:${-step}" aria-label="연봉 내리기">−</button><b class="num">${ovgmDollars(T.amt)}</b><button type="button" class="ngb" data-a="ovnSet" data-v="amt:${step}" aria-label="연봉 올리기">+</button>`,
      `<span class="pill ${ok?'good':'warn'}">요구 ${ovgmDollars(A.amt)}</span>`,ok,false),
    ovnRow('옵션',{v:'구단 옵션은 요구 +'+Math.round(OVN.cOpt*100)+'% · 옵트아웃은 −'+Math.round(OVN.pOpt*100)+'%',t:'구단 옵션: 보장 기간 뒤 1년을 구단이 같은 연봉으로 더 쓸지 고릅니다. 선수 옵트아웃: 마지막 시즌 전에 선수가 FA로 나갈 수 있습니다(2년 이상).'},
      ovnSeg('opt',[['','없음'],['club','구단 옵션 +1년'],...(T.y>=2?[['player','선수 옵트아웃']]:[])],T.opt||''),'<span class="small muted">요구 없음</span>',null),
    ovnRow('성적 보너스',{v:'연봉의 '+Math.round(OVN.bonus*100)+'% · 요구 −'+Math.round(OVN.bonusD*100)+'%',t:'10월 1일에 1군 명단에 있으면 그해 보너스를 지급합니다.'},
      ovnSeg('bonus',[[0,'없음'],[1,'포함']],T.bonus?1:0),'<span class="small muted">요구 없음</span>',null),
    ...(N.lg==='MLB'?[ovnRow('마이너 거부권',{v:'요구 −'+Math.round(OVN.noMin*100)+'%',t:'계약 기간 동안 이 선수를 산하 구단으로 강등할 수 없습니다.'},
      ovnSeg('nomin',[[0,'없음'],[1,'부여']],T.nomin?1:0),'<span class="small muted">요구 없음</span>',null)]:[])
  ];
  const arb=N.lg==='MLB'&&ovusLive()&&e.us&&ovusRight(e)==='연봉조정'?ovusArb(e):null;
  const total=T.y+(T.opt==='club'?1:0);
  return `<div class="scrim" data-a="ovnClose"><div class="sheet gut ngt ovn" data-stop="1" role="dialog" aria-label="해외 계약 협상">
    <div class="sheet-head"><div class="ng-h">${ovPortrait(e,false)}<div><span class="eyebrow">${esc(lgName(N.lg))} · ${esc(ovlNm(N.lg,N.c))} · ${esc(wpsPos(e))} · ${e.a}세</span><h2 class="sec">${esc(e.n)}</h2>
      <span class="small muted">지금 연 ${ovgmDollars(e.ct.amt)} · 남은 계약 ${e.ct.y}년${N.lg==='NPB'&&ovjpLive()?' · '+esc(ovjpLabel(e)):N.lg==='MLB'&&e.us?' · '+esc(ovusLabel(e)):''}</span></div></div>
      <button type="button" class="x" data-a="ovnClose" aria-label="닫기">×</button></div>
    ${N.msg?`<div class="note ${N.st==='ok'?'good':N.st==='counter'?'warn':'bad'}" role="status">${esc(N.msg)}</div>`:''}
    <section class="ng-mid"><h3 class="ctw-h">조건</h3>
      <p>표준 연장안: ${A.q.extra}년 · 연 ${ovgmDollars(A.q.amt)}. 선수는 같은 규칙으로 모든 구단의 제안에 답합니다.${arb?` 연봉조정 기준: 구단 ${ovgmDollars(arb.club)} · 선수 ${ovgmDollars(arb.ask)}.`:''}</p>
      <div class="ng-rows">${rows.join('')}</div>
      <div class="ng-tot ng-gap ${ok?'good':'warn'}"><span><i>제안서</i><b class="num">${total}년 총 ${ovgmDollars(T.amt*total)}</b></span><span><i>요구 대비</i><b>${gap>=0?'+':''}${ovgmDollars(gap)}</b></span>${talk?`<span class="small muted">거절 ${talk.n}/${OVN.tries}회</span>`:''}</div>
    </section>
    <div class="ng-acts">
      ${closed?'<span class="note bad small">선수가 올해 협상을 끝냈습니다.</span>':''}
      <button type="button" class="btn" data-a="ovnFill"${closed?' disabled':''}>요구대로 채우기</button>
      <button type="button" class="btn ng-close" data-a="ovnClose">닫기</button>
      <button type="button" class="btn" data-a="ovnCtr"${ctr&&!closed?'':' disabled'}>역제안 수락${ctr?' · '+ovgmDollars(ctr.amt):''}</button>
      <button type="button" class="btn primary" data-a="ovnSubmit"${closed?' disabled':''}>제안</button>
    </div></div></div>`;
}
const ovnRenderSheet0Base=renderSheet0;
renderSheet0=function(){
  if(G&&UI.ovn&&!UI.menu){
    const el=$('#sheet'),html=ovnSheet();
    if(html){el.innerHTML=html;return;}
    UI.ovn=null;
  }
  return ovnRenderSheet0Base();
};
function ovnClose(){ UI.ovn=null;renderSheet();render(); }
Object.assign(A,{
  ovnOpen(v){
    const [lg,c,id]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c))return;
    const e=wpsGet(+id),q=e&&ovgmExtendOffer(lg,c,e);
    if(!q)return toast('계약 조건이 달라졌습니다.');
    const W=ovnWant(lg,e,q);
    UI.ovn={lg,c,id:e.i,T:{y:W,amt:q.amt,opt:'',bonus:0,nomin:0},msg:null};
    renderSheet();
  },
  ovnSet(v){
    const N=UI.ovn;if(!N)return;
    const [f,x]=String(v).split(':'),T=N.T;
    if(x[0]==='='){const raw=x.slice(1);T[f]=f==='opt'?raw:+raw;}
    else if(f==='amt')T.amt=Math.max(1,T.amt+(+x));
    if(T.opt==='player'&&T.y<2)T.opt='';
    N.msg=null;renderSheet();
  },
  ovnFill(){
    const D=ovnSheetData();if(!D)return;
    D.N.T.amt=D.A.amt;D.N.msg=null;renderSheet();
  },
  ovnSubmit(){
    const N=UI.ovn;if(!N)return;
    const r=ovnTalk(N.lg,N.c,N.id,N.T);
    if(r.st==='ok'){UI.ovn=null;save();renderSheet();render();toast('계약 합의 · '+r.msg);return;}
    N.msg=r.msg;N.st=r.st;save();renderSheet();
  },
  ovnCtr(){
    const N=UI.ovn;if(!N)return;
    const r=ovnCounterOk(N.lg,N.c,N.id);
    if(r.st==='ok'){UI.ovn=null;save();renderSheet();render();toast('계약 합의 · '+r.msg);return;}
    N.msg=r.msg;N.st=r.st;renderSheet();
  },
  ovnClose(v,el,ev){
    if(el&&el.classList.contains('scrim')&&ev&&ev.target.closest('[data-stop]'))return;
    ovnClose();
  },
  ovnPost(v){const [lg,c,id,on]=ovgmParseKey(v);ovgmChange(ovxPostSet(c,+id,on==='1'),'포스팅 방침을 저장했습니다.');},
  ovnQo(v){const [lg,c,id,on]=ovgmParseKey(v);ovgmChange(ovxQoSet(c,+id,on==='1'),'퀄리파잉 오퍼 방침을 저장했습니다.');},
  ovnBid(v){const [lg,c,id,on]=ovgmParseKey(v);ovgmChange(ovxBidSet(c,+id,on==='1'),'영입 제안을 저장했습니다.');},
  ovnR5(v){const [lg,c,id,on]=ovgmParseKey(v);ovgmChange(r5Want(c,on==='1'?+id:null),'룰 5 지명 계획을 저장했습니다.');},
  ovnPlan(v){
    const [lg,c,id,mode]=ovgmParseKey(v);
    ovgmChange(ovnPlanSet(lg,c,+id,mode),'옵션 결정 방침을 저장했습니다.');
  }
});
if(typeof document!=='undefined')document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&UI.ovn){ev.preventDefault();ev.stopImmediatePropagation();ovnClose();}
},true);
