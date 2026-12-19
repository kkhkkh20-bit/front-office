/* ---------- 외국인 선수 협상 패널(선수 상세): 보장·인센티브 정하기, 우리 매력과 경쟁 구단 비교 ---------- */
/* 아시아쿼터 후보의 영입 슬롯(카페 11-21): '외국인 슬롯으로 영입'을 고르면 협상 화면·버튼·추천이 모두 일반 외국인 기준(fAsYB)으로 계산한다 */
/* Owner 11-29 (FM style): candidates who refuse Korea for now (MLB-track prospect, guaranteed deal, original club not reviewing) open the negotiation window
   and the player's side turns us down at once, with the reason and what would change it. Club-side blocks we can fix ourselves (roster full, cap, quota) stay disabled buttons. Display only */
function foRefuse(e){ return foRefuseKind(e); }
function foRefuseCard(p,why){ const k=foRefuse(why), me=tshort(G.user);
  const say={kor:`지금은 ${me} 쪽 이야기를 들을 생각이 없습니다. ${p.name} 선수는 아직 빅리그 도전이 먼저라, 한국 구단 제안은 받지 않겠다고 합니다.`,ct:`원 소속구단과 계약이 남아 있어 지금은 협상 테이블에 앉을 수 없습니다. 계약이 풀리면 그때 다시 이야기하시죠.`,win:`원 구단이 지금은 이 선수의 이적을 검토하지 않습니다. 검토 기간이 열리면 연락드리겠습니다.`,chg:`그사이 소속이 바뀌었습니다. 새 소속 조건으로 다시 문의해 주시면 답을 드리겠습니다.`,gone:`${p.name} 선수는 해외 리그 명단에서 빠져 이 문의로는 더 이야기할 수 없습니다.`,unk:`원 구단과의 계약 상태가 확인되지 않아 지금은 이야기를 진행할 수 없습니다.`}[k]||'지금은 협상할 수 없습니다.';
  const w=fwatchIntent(p.id);
  /* cafe 12-09: a club/league move after the inquiry asks again from here (ovqReask: window, inquiry count and contract rules apply) */
  const mv=k==='chg'&&ovqRecruitStale(p)==='move', mvWhy=mv?ovqReaskWhy(G.user,p.id):'';
  return `<section class="card fo fo-refuse"><div class="eyebrow">선수 측 에이전트</div><p class="keep">"${esc(say)}"</p><p class="small muted keep">${esc(why)}</p>
    <p class="small keep">관찰을 이어 가면 강등·방출·계약 만료·이적 검토처럼 상황이 바뀔 때 알 수 있습니다.</p>
    <div class="row"><button class="btn small${w?' on':''}" data-a="fwatch" data-v="${p.id}" aria-pressed="${w}">${fwatchOn(p.id)?'관찰 중':w?'이전 대기':'관찰 명단에 올리기'}</button>${mv?`<button class="btn small primary" data-a="ovqAgain" data-v="${p.id}"${mvWhy?` disabled title="${esc(mvWhy)}"`:""}>새 조건으로 다시 문의</button>`:""}<button class="btn small" data-a="negClose">닫기</button></div>${mv&&mvWhy?`<p class="small muted keep">${esc(mvWhy)}</p>`:""}</section>`; }
function foSlotRun(p,fn){ const F=UI.fo; return F&&p&&F.id===p.id&&F.slot==='yb'?fAsYB(p,fn):fn(); }
function foPanel(p){ if(p&&p.foreign==='아시아'&&p.team==null){ let F0=UI.fo&&UI.fo.id===p.id?UI.fo:null; if(!F0)F0=UI.fo={id:p.id,msg:'',g:null,i:null,slot:foListErr0(p)&&foYBOk(p)?'yb':'asia'}; if(F0.slot==='yb')return fAsYB(p,()=>foPanel(p)); } /* 아시아쿼터 자리가 막히고 일반 슬롯이 비어 있으면 일반 슬롯부터 */
  const per=period(); const mid=per==='season'; const repl=mid&&fReplLeft(G.user,p.foreign)<=0; const open=foreignOpen();
  const cap=foCap(p); let F=UI.fo&&UI.fo.id===p.id?UI.fo:null; if(!F||F.g==null){ const g=Math.min(cap,Math.round(p.ask*.85/USD)*USD); F=UI.fo=Object.assign(F||{id:p.id,msg:''},{g,i:Math.max(0,Math.min(cap-g,p.ask-g))}); }
  const slotH=p.foreign==='아시아'||p._fyb?`<div class="fo-slot" role="group" aria-label="영입 슬롯">${[['asia','아시아쿼터로 영입'],['yb','외국인 슬롯으로 영입']].map(([k,l])=>`<button class="btn small${(F.slot||'asia')===k?' on':''}" data-a="foSlot" data-v="${k}" aria-pressed="${(F.slot||'asia')===k}">${l}</button>`).join('')}</div><p class="small muted keep fo-slot-d">${p._fyb?`일반 외국인 규정으로 계약합니다: 1인 상한 ${usdT(foCap(p))} · 일반 외국인 ${fMaxYB(G.user)}명·총액 한도 · 시즌 중 교체 ${fReplMax('용병')}회. 아시아쿼터 자리는 쓰지 않습니다. 아시아쿼터 상한이 없어져 요구액이 일반 외국인 시장 수준으로 오릅니다.`:`아시아쿼터 규정으로 계약합니다: 신규 상한 ${usdT(asiaCap())} · 1명 · 시즌 중 교체 ${fReplMax('아시아')}회. 일반 외국인 자리가 비어 있으면 외국인 슬롯으로도 영입할 수 있습니다.`}</p>`:'';
  const me=foAppeal(p,G.user,{rel:!!F.rel}); const Rv=foRivals(p,false,foVal(F.g,F.i)*me.f); const best=Rv[0]; const N=p.fneg; const known=!!N||Rv.length===0;
  const pct=f=>{ const v=Math.round((f-1)*100); return `${v>=0?'+':''}${v}%`; };
  const parts=me.parts.map(x=>`<div class="row between small"><span>${esc(x[0])}</span><b class="${x[1]>0?'good':x[1]<0?'bad':''}">${x[1]>0?'+':''}${Math.round(x[1]*100)}%</b></div>`).join('');
  const v=foVal(F.g,F.i)*me.f, floor=foFloor(p), tgt=Math.max(floor,best?best.v*1.01:0), pkW=foPackageWhy(p,F.g,F.i), signOk=foSignable(p,F.g,F.i,v,tgt); /* 제출과 같은 판정(최소 총액 포함, 봄 리뷰 12-02) */
  const room=foRoom(p), atTop=F.g+F.i>=room;
  const step=(k,d,l)=>`<button class="btn small" data-a="foStep" data-v="${k}:${d}"${d>0&&atTop?` disabled title="${esc(foRoomWhy(p,room))}"`:''}>${l} 달러</button>`;
  const chk=out=>{ const a0=p.ask; p.ask=F.g+F.i; const e=foOutWhy(p,out)||foreignCheck(G.user,p,out??undefined); p.ask=a0; return e; };
  const outL=foOutList(p,chk); if(F.out!=null&&!outL.some(o=>o.id===F.out))F.out=null; /* 12-19 교체 영입: our player of the same slot to release only when this deal signs */
  const err=!open?'지금은 외국인 선수를 영입할 수 없습니다.':repl?'이번 시즌 외국인 교체 횟수를 다 썼습니다.':chk(F.out);
  const outH=outL.length?`<div class="fo-slot fo-out" role="group" aria-label="교체할 선수"><span class="small">교체 영입: 계약되면 방출할 선수</span>${outL.map(o=>`<button class="btn small${F.out===o.id?' on':''}" data-a="foOut" data-v="${o.id}" aria-pressed="${F.out===o.id}">${esc(o.name)} · ${esc(posLabel(o))}</button>`).join('')}</div><p class="small keep">자리가 차 있으면 교체할 선수를 고르고 제안하세요. 선수가 사인할 때만 방출하고, 계약이 안 되면 그대로 남습니다(방출 정산은 평소와 같음).</p>`:'';
  const ovW=foWinLine(p);
  return `<section class="card fo"><div class="row between"><h2 class="sec">계약 협상</h2><span class="small muted">상한 ${Math.round(mvAdj(cap)/USD)}만 달러</span></div>${slotH}
    <p class="small">요구 총액 <b>${usdT(p.ask)}</b>(${money(p.ask)}) · 보장 85% + 인센티브 15% 선호${mid?` · 남은 기간분 ${Math.round(remainFrac()*100)}%만 지급`:''} ${hiI(`보통 보장 85% + 인센티브 15%로 받기를 원합니다. 선수는 인센티브를 보장의 절반 정도 가치로 봅니다.${mid?` 시즌 중 계약이라 남은 기간분 ${Math.round(remainFrac()*100)}%만 지급합니다.`:''}`)}</p>
    ${p.ovRecruit?`<p class="small keep">${esc(ovlNm(p.ovRecruit.lg,p.ovRecruit.c))}에서 직접 문의 · ${p.ovRecruit.mode==='fa'?'FA':'원 구단 무상 방출 동의'} · 이적료 없음. 보장액에는 계약금이 포함됩니다.${p.ovRecruit.rf!=null?` ${dmd(p.ovRecruit.rf)} 원 구단 계약이 바뀌어 현재 계약 기준으로 조건을 다시 맞췄습니다.`:""}${p.ovRecruit.will!=null?` 문의 때 한국행 의향 ${p.ovRecruit.will}${p.ovRecruit.will<30?' · 의향이 낮아 요구 총액 기준이 높습니다':p.ovRecruit.will>=70?' · 의향이 높아 요구 총액 기준이 조금 낮습니다':''}.`:''}</p>`:''}${ovW}${outH}
    ${foBidNote(F,room,Rv,known,err,p)}
    <p class="small muted">외국인 연봉은 영입 예산·운영비와 별도로 결산합니다.</p>
    <div class="fo-in">
      <div><span class="muted small">보장 연봉</span>${contractMoneyInput('fo','g','보장 연봉',F.g,true)}<div class="row">${step('g',-5,'-5만')}${step('g',-1,'-1만')}${step('g',1,'+1만')}${step('g',5,'+5만')}</div></div>
      <div><span class="muted small">인센티브(규정 출전 시)</span>${contractMoneyInput('fo','i','인센티브',F.i,true)}<div class="row">${step('i',-5,'-5만')}${step('i',5,'+5만')}</div></div>
    </div>${atTop?`<p class="small muted fo-room">더 올릴 수 없습니다: ${esc(foRoomWhy(p,room))}</p>`:''}
    <p class="small">선수 성향: <b>${esc(FO_PREF[me.pref]||'')}</b>${(()=>{ const a=fAdaptView(p); return ` · 한국 적응: ${a.known?`<b class="${a.worry?'bad':''}">${a.l}</b>${a.worry?' (첫 두 달 성적이 기대보다 낮을 수 있습니다)':''}`:'<b class="muted">적응 미확인</b> (스카우트 조사가 더 필요합니다)'}`; })()}</p>
    <div class="row small" style="gap:6px;align-items:center"><button class="btn small${F.rel?' on':''}" data-a="foRel" aria-pressed="${!!F.rel}">${F.rel?'보류권 해제 조항 넣음':'보류권 해제 조항 넣기'}</button>${hiI('재계약하지 않으면 보류권을 풀어 국내 다른 구단과 계약할 수 있게 합니다. 선수의 선호도가 높고, 1년 뒤 자유를 원하는 선수에게는 효과가 두 배입니다. 재계약 때 다른 구단과 경쟁하거나 선수를 내줄 수 있습니다.')}</div>
    <p class="small fo-total">총액 ${usdT(F.g+F.i)} · 선수가 느끼는 가치 ${usdT(foVal(F.g,F.i))} x 우리 구단 매력 ${pct(me.f)}</p>
    <details class="small"${UI.foOpen?' open':''}><summary>우리 구단 매력 ${pct(me.f)} 근거</summary>${parts||'<p class="small muted">특별한 장단점이 없습니다.</p>'}</details>
    <div class="fo-cmp small"><div class="row between"><span>경쟁</span><b>${Rv.length?`${Rv.length}개 구단 관심`:'관심 구단 없음'}</b></div>
      ${best?(known?`<div class="row between"><span>가장 강한 곳: ${badge(best.tid,16)} ${esc(tshort(best.tid))}</span><span>보장 ${usdT(best.g)} + ${usdT(best.i)} · 매력 ${pct(best.f)}</span></div>`:'<p class="muted">한 번 제안하면 에이전트가 경쟁 구단 조건을 알려 줍니다.</p>'):''}
      <div class="row between"><span>지금 조건으로</span><b class="${!err&&signOk?'good':'bad'}">${err?'제안 불가':signOk?'사인 가능':pkW?'최소 총액 모자람':known||!best?'모자람':'경쟁 조건에 따라 다름'}</b></div>${pkW?`<p class="bad">${esc(pkW)}</p>`:''}
      ${N&&N.dl?`<p class="warn">${dmd(N.dl)}까지 기다려 준다고 했습니다. ${best?`그 뒤에는 지금 가장 강한 ${esc(tshort(best.tid))}로 갈 가능성이 큽니다(그사이 경쟁 구단 사정이 바뀌면 달라집니다).`:'지금은 데려갈 구단이 없어 기한 뒤에도 시장에 남습니다.'}${mid?' 기한 중에도 미국·일본 구단과 계약하면 협상이 끝날 수 있습니다.':''}</p>`:''}${N?`<p class="muted">이번 주 제안 ${N.n}/3 · 분위기 ${N.mood}</p>`:''}</div>
    <div class="fo-error">${err?`<div class="note bad">${esc(err)}</div>`:''}</div>
    <div class="row" style="gap:6px"><button class="btn" data-a="foRec" data-v="${p.id}">추천 조건</button><button class="btn primary" style="flex:1" data-a="foGo" data-v="${p.id}" ${err?'disabled':''}>이 조건으로 제안</button></div>${F.msg?`<div class="note">${esc(F.msg)}</div>`:''}</section>`; }
/* 12-19: our players who would free the slot for this offer (same slot, active, healthy, not temporary); only when the slot is full now */
function foOutList(p,chk){ if(G.unemp||p.team!=null||!chk(null)||!foreignOpen())return []; const L=fStayOf(G.user).filter(o=>!foOutWhy(p,o.id)); return L.some(o=>!chk(o.id)||chk(o.id)!==chk(null))?L:[]; }
/* 12-19: compact list tag for the same deadline (market rows/cards) */
function foWinTag(p){ const r=p.ovRecruit; if(!r||r.joined||r.mode!=='release'||p.team!=null)return ''; const e=wpsGet(p.id); if(!e||!e.kop)return ''; const end=ovrWinEnd(e), left=end-G.day;
  return ovrOpportunityActive(e)?`<span class="pill${left<=7?' warn':''}">원 구단 검토 ${dmd(end)}까지</span>`:'<span class="pill bad">원 구단 검토 끝</span>'; }
/* 12-19: the original club's review deadline for a release recruit (with the talks hold), or the reason it ended. Required info, always shown. */
function foWinLine(p){ const r=p.ovRecruit; if(!r||r.joined||r.mode!=='release')return ''; const e=wpsGet(p.id); if(!e||!e.kop)return '';
  const end=ovrWinEnd(e), left=end-G.day, held=(e.kop.hold||0)>e.kop.end;
  if(ovrOpportunityActive(e))return `<p class="small keep fo-win"><b class="${left<=7?'warn':''}">원 구단 검토 기한 ${dmdA(end)}(${left<=0?'오늘까지':`${left}일 남음`})</b>${held?` · 문의·협상으로 ${dmd(e.kop.end)}에서 연장`:''}. 제안할 때마다 원 구단이 마지막 제안 뒤 ${OVQ_HOLD_NEG}일까지 기다려 줍니다.</p>`;
  return `<p class="small keep fo-win bad">원 구단 검토 기한(${dmdA(end)})이 지나 지금은 계약할 수 없습니다. ${esc(ovqNextTxt(e))}</p>`; }
/* 이 선수에게 지금 줄 수 있는 최대 총액: 1인 상한과 외국인 3명 총액 한도에서 남은 몫 중 작은 쪽 */
function foRoom(p){return p.foreign==='용병'?Math.max(0,Math.min(foCap(p),foTotalRoom())):foCap(p);}
function foRoomWhy(p,room){ const c=foCap(p); return room<c?`일반 외국인 총액 한도에서 남은 몫이 ${usdT(room)}입니다(1인 상한 ${usdT(c)}). 보장액과 인센티브를 합산합니다.`:`신규 계약은 보장과 인센티브를 합쳐 1인 ${usdT(c)}까지입니다.`; }
Object.assign(A,{ foRe(v){ UI.negWin={k:'fre',id:+v}; renderSheet(); }, /* 재계약 협상도 협상 창으로 */
  foStep(v){ const [k,d]=String(v).split(':'); const F=UI.fo; if(!F)return; const p=G.players[F.id]; if(!p)return;
    const top=F.re?Math.round(p.newSal*2):foSlotRun(p,()=>foRoom(p)), g0=F.g, i0=F.i; if(k==='g')F.g=clamp(F.g+(+d)*USD,Math.max(MIN_SAL,minSalOf(ctSeason())),Math.max(Math.max(MIN_SAL,minSalOf(ctSeason())),top-F.i)); else F.i=clamp(F.i+(+d)*USD,0,Math.max(0,top-F.g)); F.msg=+d>0&&F.g===g0&&F.i===i0&&!F.re?'더 올릴 수 없습니다: '+foSlotRun(p,()=>foRoomWhy(p,top)):''; renderSheet(); },
  foSlot(v){ const F=UI.fo; if(!F||F.re)return; const s=v==='yb'?'yb':'asia'; if(F.slot===s)return; F.slot=s; F.g=null; F.i=null; F.msg=''; renderSheet(); }, /* 슬롯을 바꾸면 요구액·상한이 달라 조건을 새로 잡는다 */ /* 막히면 이유를 적는다(플레이테스트 4 #11) */
  foRel(){ const F=UI.fo; if(!F)return; F.rel=!F.rel; F.msg=''; renderSheet(); },
  foOut(v){ const F=UI.fo; if(!F||F.re)return; F.out=F.out===+v?null:+v; F.msg=''; renderSheet(); },
  foGo(v){ if(!contractMoneyValid())return; const F=UI.fo; if(!F||F.id!==+v)return;
    if(!F.re&&!UI._cfmPass){ const p=G.players[+v]; if(p){ UI.cfm={k:'foGo',v,doc:{head:'외국인 계약',subj:`${p.name}에게 이 조건으로 제안할까요?`,lines:[`보장 ${usdT(F.g)}(${money(F.g)})${F.i?` + 인센티브 ${usdT(F.i)}(규정 출전 시)`:''}`,foYearCostText(F),foSlotRun(p,()=>foRegistrationText(F,p)),F.out!=null&&G.players[F.out]?`계약되면 ${G.players[F.out].name}을(를) 방출합니다(방출 정산은 평소와 같음). 계약이 안 되면 방출하지 않습니다.`:'','외국인 연봉은 영입 예산·운영비와 별도로 결산합니다.',F.rel?'보류권 해제 조항 포함: 재계약하지 않으면 국내 다른 구단과 계약할 수 있습니다.':'',F.slot==='yb'&&p.foreign==='아시아'?'외국인 슬롯(일반 외국인 규정)으로 계약합니다. 아시아쿼터 자리는 쓰지 않습니다.':'',`선수가 받아들이면 바로 계약됩니다. 계약 뒤에는 되돌릴 수 없습니다.`],ok:'제안하기',no:'취소',noMail:true}}; cfmRender(); return; } } /* 계약 전 확인(플레이테스트 4 #12) */ const r=F.re?foReOffer(+v,F.g,F.i):foOffer(+v,F.g,F.i,!!F.rel,F.slot==='yb',F.out); if(F.re){ F.msg=r.msg; save(); render(); return; } F.msg=r.msg; if(r.ok){ UI.fo=null; toast(r.msg); UI.sheet=null; save(); render(); return; } save(); renderSheet(); } });
/* 우리 외국인 재계약 협상(보류권: 경쟁 상대는 해외 제안뿐) */
function foRePanel(p){ const C=G.contract; const N=(C.fre||{})[p.id]; let F=UI.fo&&UI.fo.id===p.id?UI.fo:null;
  if(!F){ F=UI.fo={id:p.id,g:Math.round(p.newSal*.85/USD)*USD,i:0,msg:'',re:true}; }
  const O=foReOut(p); const f=foReComfort(p); const v=foVal(F.g,F.i)*f, tgt=foReFloor(p); const reOver=p.foreign==='아시아'&&F.g+F.i>asiaReCap(p); const reCap=p.foreign==='용병'?fReCapInfo():null; /* 실제 제안 검사와 같은 상한(검수 11-09b) */
  const step=(k,d,l)=>`<button class="btn small" data-a="foStep" data-v="${k}:${d}">${l} 달러</button>`; const h=seasonTotal(p,C.y,'1군');
  return `<section class="card fo"><div class="row between"><h2 class="sec">재계약 협상</h2><span class="small muted">보류권 · 국내 경쟁 없음</span></div>
    <p class="small">지금 ${usdT(p.sal)} · 요구 ${usdT(p.newSal)}(${money(p.newSal)}) · 지난 시즌 ${h?statLine(h,p):'기록 없음'}${h?` · WAR ${warOf(h,p).toFixed(1)}`:''}</p>
    ${p.foreign==='아시아'?`<p class="small">아시아쿼터 재계약 상한 <b>${usdT(asiaReCap(p))}</b> ${hiI(`신규 계약은 ${Math.round(mvAdj(asiaCap())/USD)}만 달러까지입니다. 재계약 상한은 국내 연차당 ${usdT(Math.round(10*USD*fEcoK()))}씩 늘고, 직전 연봉에 같은 금액을 더한 조건까지도 제안할 수 있습니다.`)}</p>`:''}
    ${p.foreign==='아시아'?(()=>{ const e=fReYBErr(G.user,p,C.y+1,fReRoster(G.user,C.y+1,C)); return `<div class="fo-slot fo-re-slot"><button class="btn small" data-a="foReYB" data-v="${p.id}"${e?` disabled title="${esc(e)}"`:''}>외국인 슬롯으로 재계약</button></div><p class="small muted keep fo-slot-d">${e?esc(e):`일반 외국인 규정(정원·총액 한도)으로 바꾸면 아시아쿼터 상한이 없어지고 요구액이 ${usdT(fYBReAsk(p))}(으)로 다시 정해집니다. 아시아쿼터 자리는 비어 다른 선수를 영입할 수 있습니다.`}</p>`; })():p.fAsiaRe===C.y?`<div class="fo-slot fo-re-slot"><button class="btn small on" data-a="foReYB" data-v="${p.id}" aria-pressed="true">외국인 슬롯으로 재계약 중 · 아시아쿼터로 되돌리기</button></div><p class="small muted keep fo-slot-d">일반 외국인 규정으로 재계약합니다. 아시아쿼터 자리는 비어 있습니다.</p>`:''}
    <p class="small">보류권 때문에 국내 다른 구단은 이 선수와 협상할 수 없습니다. 경쟁 상대는 해외 제안뿐입니다: <b>${O&&!O.none?`${O.k} 구단 ${usdT(O.v)} 수준`:'해외 제안 없음'}</b></p>
    <div class="fo-in">
      <div><span class="muted small">보장 연봉</span>${contractMoneyInput('fo','g','보장 연봉',F.g,true)}<div class="row">${step('g',-5,'-5만')}${step('g',-1,'-1만')}${step('g',1,'+1만')}${step('g',5,'+5만')}</div></div>
      <div><span class="muted small">인센티브(규정 출전 시)</span>${contractMoneyInput('fo','i','인센티브',F.i,true)}<div class="row">${step('i',-5,'-5만')}${step('i',5,'+5만')}</div></div>
    </div>
    <div class="fo-cmp small"><div class="row between"><span>남고 싶은 마음</span><b>${f>=1?'+':''}${Math.round((f-1)*100)}%</b></div>
      <div class="row between"><span>지금 조건으로</span><b class="${v>=tgt&&!reOver?'good':'bad'}">${reOver?'상한 초과':v>=tgt?'합의 가능':'모자람'}</b></div>
      ${N?`<p class="muted">제안 ${N.n}/3 · 분위기 ${N.mood}</p>`:''}</div>
    ${N&&N.ok&&reCap&&reCap.over>0?`<div class="note">일반 외국인 연봉 총액이 한도를 ${money(reCap.over)} 넘습니다. 낮춘 조건으로 다시 제안해 합의를 바꿀 수 있습니다(거절돼도 기존 합의는 남습니다).</div><button class="btn primary block" data-a="foGo" data-v="${p.id}">낮춘 조건으로 다시 제안</button>`:''}
    ${N&&N.ok?`<div class="note">이미 합의했습니다. 연봉 계약 확정 때 반영됩니다.${p.fMulti>C.y?` ${C.y+1}~${p.fMulti} 2년 계약입니다.`:''}</div>${p.fMulti>C.y||p.age>=35?'':`<button class="btn small" data-a="foMulti" data-v="${p.id}" title="연봉 +5%, 다음 겨울 협상 없음">2년 계약으로 바꾸기 · 연봉 +5%</button>`}`:`<div class="row" style="gap:6px"><button class="btn" data-a="foRec" data-v="${p.id}">추천 조건</button><button class="btn primary" style="flex:1" data-a="foGo" data-v="${p.id}">이 조건으로 재계약 제안</button></div>`}${F.msg?`<div class="note">${esc(F.msg)}</div>`:''}</section>`; }
Object.assign(A,{
  foReYB(v){ const m=fReToYB(+v); if(UI.fo&&UI.fo.id===+v){ const p=G.players[+v]; UI.fo.g=Math.round(p.newSal*.85/USD)*USD; UI.fo.i=0; UI.fo.msg=m; } toast(m); save(); renderSheet(); render(); }, /* 카페 11-21: 아시아쿼터 → 일반 외국인 재계약 */
  foMulti(v){ const m=fReMulti(+v); if(UI.fo)UI.fo.msg=m; toast(m); save(); render(); },
  fTmpStart(v){ UI.ftmpFor=v===''||v==null?null:+v; UI.ftmpAsk=null; UI.ftmpAll=false; UI.ff=Object.assign({},UI.ff||{},{t:'yb'},UI.ftmpFor!=null?{r:'all',pp:'all'}:{}); if(UI.ftmpFor!=null){ UI.it=UI.it||{}; UI.it.fview='market'; } /* Clear position filters and reopen candidates as well as the foreign category. */ if(UI.tab==='transfer'&&curSub('transfer')==='foreign')render(); else A.go('transfer:foreign'); },
  /* QC 12-17: first click shows the 6-week payment; only the confirm button signs. */
  fTmpAsk(v){ UI.ftmpAsk=+v; render(); },
  fTmpAskCancel(){ UI.ftmpAsk=null; render(); },
  fTmpMore(){ UI.ftmpAll=true; render(); },
  fTmpSign(v){ if(UI.ftmpAsk!==+v){ UI.ftmpAsk=+v; render(); return; } const err=signTempForeign(G.user,UI.ftmpFor,+v); UI.ftmpAsk=null; toast(err||'부상 대체 외국인을 등록했습니다.'); if(!err){ UI.ftmpFor=null; UI.ftmpAll=false; } save(); render(); },
});
