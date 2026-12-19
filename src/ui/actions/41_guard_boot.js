/* ===== 결재: 되돌릴 수 없는 결정은 결재 문서로 한 번 더 확인하고, 결과를 소식함에 남긴다 ===== */
function roomWith(mut){ return viewMemoHold(()=>roomWith0(mut)); } /* moves a player for a moment: no read memo */
function roomWith0(mut){ const b0=budget(); const undo=mut(); let b1=b0; try{ b1=budget(); }finally{ undo(); } return [Math.round(b0.roomGoal),Math.round(b1.roomGoal)]; }
/* how a club-money payment c will be split (same split as spendPay in 94_second_draft: cash first, the rest booked to owner support); [] when cash covers it.
   Codex review 12-02: the facility cash route said 'cash' while 300 of 4000 came from owner support */
function spendSplitLines(c){ const t=team(G.user); if(!t||t.indie||!(c>0))return []; const k=clamp(Math.min(t.cash||0,sdCash(G.user)),0,c); return k<c?[`낼 돈: 현금 ${money(k)} + 구단주 지원 ${money(c-k)}`]:[]; }
const pnm=id=>{ const p=G.players[id]; return p?`${p.name}(${posLabel(p)}, ${p.age}세, ${money(p.sal)})`:''; };
function tradeDoc(tid,give,get,cash,pk){ cash=Math.round(cash||0); pk=pkNorm(pk); give=give.filter(id=>G.players[id]); get=get.filter(id=>G.players[id]); if(!give.length&&!get.length)return null;
  const ra=roomAfter(give,get), cw=catcherLeftWhy(G.user,give,get); /* 치명 실수 경고(사용자 11-21): 포수를 모두 내보내는 트레이드 */
  const sc=tradeSalChg(give,get), funds=tradeFunding(G.user,give,get,cash||0); const cp0=tradeCapPay(G.user) /* 겨울엔 다음 시즌 기준(cp1과 같게, 검수 11-09v) */, cp1=tradeCapPay(G.user,get,give), cap=capOf(sponSeason()); if(cash){ ra.after-=cash; } /* 얹는 현금도 예산 여유에서 나간다 */
  return {subj:`${tshort(tid)}와(과) 트레이드`,kind:'트레이드',lines:[`보내는 선수: ${give.map(pnm).join(', ')||'없음'}`,`받는 선수: ${get.map(pnm).join(', ')||'없음'}`,legBlLine(give),pk.give.length?`보내는 지명권: ${pk.give.map(pkName).join(', ')}`:'',pk.get.length?`받는 지명권: ${pk.get.map(pkName).join(', ')}`:'',`${cash>0?`현금 ${money(cash)} 얹음 · `:cash<0?`현금 ${money(-cash)} 받음 · `:''}${sc.nx?'다음 시즌 연봉':'연봉'} ${sc.d>=0?'+':''}${money(sc.d)}/년 · 이적자금 ${money(funds.before)} → ${money(funds.after)}`,Math.abs(ra.dI)>=10?`결산 전망 변화 · 올해 지출 ${ra.dE>=0?'+':'-'}${money(Math.abs(ra.dE))}, 예상 수입 ${ra.dI>=0?'+':'-'}${money(Math.abs(ra.dI))} (전력이 바뀌면 관중·광고 수입 전망도 바뀝니다)`:'',tradeRosterTxt(give,get),(()=>{ const P=ysRoomPlan(tid,get,give); return P.need&&P.ok?`육성선수: ${ysRoomTxt(P)}`:''; })(),cp1>cap&&cp1>cp0?`샐러리캡: 상위 40명 연봉 ${money(cp1)} / 상한 ${money(cap)} · ${capStateTxt(cp1)} (시즌 끝까지 넘으면 결산 때 냅니다)`:''],cw,ok:cw?'그래도 제안':undefined,warn:(cw?`이 트레이드로 ${cw} `:'')+'상대가 받아들이면 바로 성사되고 되돌릴 수 없습니다.',chk:()=>(G.trades||[]).length}; }
/* Recheck a quoted payment before running it, including after a club,
   date or budget change while the confirmation dialog was open. */
function buildApproval(p,route='cash'){
  const game=G, day=G.day, t=team(p.tid), cash=t.cash;
  return ()=>{
    if(G!==game||proLocked()||G.user!==p.tid||G.day!==day||team(p.tid)!==t||t.cash!==cash)return false;
    const next=buildProject(p.kind,p.k);
    return next?.ways[route].ok&&next.lv===p.lv&&next.c===p.c&&next.room.available===p.room.available;
  };
}
/* Use the same season forecast as the operating balance. The completed
   home schedule can make this year's increase smaller than a full year. */
function stadOpsEstimate(p){
  const {tid,k,lv}=p,t=team(tid),st=stadOf(tid);
  return viewMemoHold(()=>b3Quote(tid,()=>{
    const initial=b3Row(tid,'o');
    if(!initial)return null;
    const before=initial.left;
    const job={k,lv:lv+1,st:G.day,done:G.day+STAD_DAYS[lv+1]};
    t.stad={...st,lv:{...st.lv},build:[...(st.build||[]),job]};
    try{
      const final=b3Row(tid,'o'),after=final.left;
      return {before,after,delta:final.u-initial.u,revenue:final.a-initial.a};
    }finally{t.stad=st;}
  }));
}
function stadOpsPreview(p){
  const estimate=stadOpsEstimate(p);
  if(!estimate)return '';
  const {before,after,delta,revenue}=estimate;
  const amount=delta===0?'변동 없음':`${delta>0?'+':''}${money(delta)}`;
  return `${sponSeason()}년 유지비 ${amount}${revenue?` · 예상 수입 반영 ${revenue>0?'+':''}${money(revenue)}`:''} · 운영 잔액 ${money(before)} → ${money(after)}${after<0?' (예산 초과 예상)':''}`;
}
function stadApproval(k,split){
  const p=buildProject('stad',k),route=split?'city':'cash';
  if(!p?.ways[route].ok)return null;
  const {c,lv,label}=p,due=p.ways[route].due;
  const pay=split?`공사비 ${money(c)} 중 구단 ${money(due)} · 지자체 ${money(c-due)}`:`공사비 ${money(c)} · ${capexTxt()}`;
  return {checkBuild:buildApproval(p,route),noMail:split,kind:'구장',
    chk:()=>stadOf(p.tid).build?.some(x=>x.k===k&&x.lv===lv+1)?1:0,
    subj:`${label} ${lv+1}단계 ${split?'지자체 분담 협의':'공사'}`,
    lines:[pay,...spendSplitLines(due),`공사 ${STAD_DAYS[lv+1]}일 · 유지비 연 +${money(STAD_UP[lv+1]-STAD_UP[lv])}`,
      stadOpsPreview(p),split?`협의가 결렬되면 공사비는 나가지 않습니다. 다시 협의하려면 ${STAD_CITY_GAP}일을 기다려야 합니다.`:''],
    warn:split?'분담이 성사되면 구단 부담금을 내고 바로 공사를 시작합니다.':'공사비는 바로 나가고 되돌릴 수 없습니다.',
    ok:split?'분담 협의':'공사 시작'};
}
const GUARD={
  /* 카페 11-19: 지명 건너뛰기는 너무 쉽게 눌렸다. 이번 지명은 확인 창 1단계, 남은 지명 전부는 확인 버튼이 2초 뒤에 켜지는 확인 창. 저장·자동 진행 로직은 그대로(확인 뒤 원래 동작) */
  passPick(){ const d=G.draft, pk=d&&!d.done&&d.picks[d.cur]; if(!pk||pk.tid!==G.user)return null; if(draftColMust(G.user))return null; /* 막히는 건너뛰기는 확인 창 없이 바로 안내(A.passPick toast) */ const left=d.picks.slice(d.cur).filter(x=>x.tid===G.user).length;
    return {head:'신인 드래프트',kind:'드래프트',noMail:true,subj:`${dpkTxt(pk)}, 이번 지명을 건너뛸까요?`,ok:'이번 지명 건너뛰기',no:'취소',lines:[`우리 남은 지명 ${left}번 중 이번 1번을 건너뜁니다(그 뒤 ${left-1}번은 그대로).`,'건너뛴 순번은 다른 구단으로 넘어가지 않고 비어 있는 채 지나갑니다.'],warn:'지명권은 되돌릴 수 없습니다.'}; },
  draftRest(v){ if(String(v).split(':')[0]!=='pass')return null; const d=G.draft, live=d&&!d.done; const left=live?d.picks.slice(d.cur).filter(x=>x.tid===G.user).length:(draftPlan()||[]).filter(k=>k.tid===G.user).length; if(!left)return null;
    return {head:'신인 드래프트',kind:'드래프트',noMail:true,armMs:2000,subj:live?`남은 우리 지명 ${left}번을 모두 건너뛸까요?`:`드래프트가 열리면 우리 지명 ${left}번을 모두 건너뛰도록 정할까요?`,ok:`건너뛰기 ${left}번`,no:'취소',lines:[...(live&&(()=>{ const S=draftColState(G.user); return S&&!S.ok&&S.avail; })()?['리그 대졸 의무 지명: 대졸 선수를 아직 뽑지 않아 마지막 지명 1번은 대졸 선수로 자동 지명합니다.']:!live?['리그 대졸 의무 지명: 대졸 선수를 1명 이상 뽑아야 해 마지막 지명 1번은 대졸 선수로 자동 지명합니다.']:[]),`${live?'지금부터 끝까지':'올해 드래프트에서'} 우리 순번 ${left}개를 모두 비웁니다. 신인은 한 명도 들어오지 않습니다.`,live?"진행 중에는 '그만두고 직접 고르기'로 멈출 수 있지만, 이미 지나간 순번은 되살릴 수 없습니다.":"드래프트 전에는 '해제'로 되돌릴 수 있습니다. 드래프트가 열리면 바로 적용됩니다."],warn:'지명권은 되돌릴 수 없습니다. 확인 버튼은 2초 뒤에 켜집니다.'}; },
  enlist(v){ const p=G.players[+v]; if(!p||!milFree(p))return null; const d=depth(G.user); const role=[...d.start].some(x=>x.id===p.id)?'주전':d.sp.some(x=>x.id===p.id)?'선발 로테이션':d.pen.slice(0,4).some(x=>x.id===p.id)?'필승조':p.e1?'1군 백업':'2군';
    const from=G.day+14, to=from+MIL_DAYS; return {subj:`${p.name} 현역 입대`,kind:'병역',lines:[`${posLabel(p)} · ${p.age}세 · 지금 ${role}`,`입대 ${dmd(from)} · 전역 예정 ${dmd(to)}(1년 6개월)`,'복무 중에는 로스터·연봉 총액에서 빠지고, 1군 기록이 없어 FA 연차로 치지 않습니다.','입대일 전까지는 병역 화면에서 예약을 취소할 수 있습니다.']}; },
  signFc(v){ const p=G.players[+v]; if(!p||foreignCheck(G.user,p))return null;
    const F={g:p.ask,i:0};
    return {subj:`외국인 선수 ${p.name} 계약`,kind:'외국인',lines:[`${p.nat||''} · ${posLabel(p)} · ${p.age}세`,`연봉 ${money(p.ask)} (${usdT(p.ask)})`,foYearCostText(F),foRegistrationText(F,p),'외국인 연봉은 영입 예산·운영비와 별도로 결산합니다.'],warn:'계약하면 되돌릴 수 없습니다. 방출해도 보장액은 남습니다.'}; },
  signF(v){ return GUARD.signFc(v); },
  tsugGo(v){ const [src,i]=v.split(':'); const x=(src==='k'?UI._tsugK:src==='f'?UI._find:src==='r'?((UI._rec&&UI._rec.list)||[]):UI._tsug||[])[+i]; if(!x||!tsugValid(x))return null; return tradeDoc(x.tid,x.give,[x.id]); },
  mktGo(v){ const x=(UI._mkt||[])[+v]; const m=UI.findM; if(!x||m==null)return null; return tradeDoc(x.tid,[m],x.give); },
  tpropose(v){ const tr=UI.trade; if(!tr||(!tr.give.length&&!tr.get.length))return null; const d=tradeDoc(tr.tid,tr.give,tr.get,tr.cash,tr.pk); if(d&&v==='ys'){ const P=ysRoomPlan(G.user,tr.give,tr.get); if(P.need&&P.ok){ d.subj+=' · 우리 육성선수 정리'; d.lines.push(`육성선수 정리: ${ysRoomTxt(P)} 상대가 받아들일 때만 정리하고, 거절하면 그대로입니다.`); } } return d; },
  offerYes(v){ const o=(G.offers||[]).find(x=>x.id===v); if(!o)return null; const d=tradeDoc(o.from,o.get,o.give,o.cash,o.pk); if(d){ d.subj=`${tshort(o.from)} 제안 수락`; d.ok=d.cw?'그래도 수락':undefined; d.warn=(d.cw?`이 트레이드로 ${d.cw} `:'')+'수락하면 바로 성사되고 되돌릴 수 없습니다.'; if(offerMedStale(o))d.lines.push('메디컬 확인 뒤 받는 선수 몸 상태가 바뀌었습니다. 스카우트·메디컬을 다시 확인하세요.'); } return d; },
  confirmContracts(){ const C=G.contract; if(!C)return null; { const f=fReCapInfo(); if(f&&(f.over>0||f.mix))return null; } const V=confirmPreview(); if(!V)return null; /* 실제 확정과 같은 계산(confirmPreview) */ if(V.arb.length&&G.day<dnum((C.y??G.year)+1,1,20))return null; /* 1월 20일 전 조정 중이면 실제 확정이 막히므로 결재 문서 대신 그 안내가 나오게(검수 11-09s) */
    return {subj:'연봉 계약 일괄 확정',kind:'연봉',lines:[`계약 확정 ${V.fix.length}명 · 연봉 합계 ${V.dFix>=0?'+':''}${money(V.dFix)}`,...V.fix.sort((a,b)=>Math.abs(b.to-b.from)-Math.abs(a.to-a.from)).slice(0,5).map(x=>`${x.p.name}: ${money(x.from)} → ${money(x.to)}`),
      ...(V.hold.length?[`사인 거부 예상 ${V.hold.length}명(요구와 차이가 커서 미계약으로 남고, 계약 전까지 훈련·경기에 나갈 수 없습니다)`,...V.hold.map(x=>`${x.p.name}: 제시 ${money(x.to)} / 요구 ${money(x.ask)}`)]:[]),...(V.arb.length?[`연봉조정 중 ${V.arb.length}명(지금 확정하면 조정 결과도 함께 결정됩니다): 합계 ${V.dArbLo>=0?'+':''}${money(V.dArbLo)} ~ ${V.dArbHi>=0?'+':''}${money(V.dArbHi)}`,...V.arb.map(x=>`${x.p.name}: 구단안 ${money(x.club)} / 선수안 ${money(x.player)}`)]:[]),...fConfirmDropLines(C)],warn:'확정하면 올해 연봉이 정해지고 되돌릴 수 없습니다.'}; },
  hireMgr(v){ const [id,y,c]=v.split(':'); const m=mgrCandOf(id); if(!m)return null; if(mgrHireBlk(m))return null; /* 구단주 동의 없는 경질은 결재로 넘기지 않는다: 실행에서 이유를 알린다(검수 11-17 #244) */ const pl=UI.mplSel||[]; if(pl.some(k=>MPL[k]&&mplStance(m,k)==='no'))return null; const sal=mplSal(m,pl), plus=sal-m.sal; /* 약속 할증을 계약과 같은 계산으로(#251) */ const cur=G.mgr[G.user]; const cl=c==='1'&&m.clan&&m.clan.length?m.clan:null; const b=budget();
    return {subj:`${m.name} 감독 선임`,kind:'감독',lines:[`계약 ${y}년 · 연봉 ${money(sal)}${plus>0?` (영입 약속 할증 ${money(plus)} 포함, 기본 ${money(m.sal)})`:''}`,m.ipMine?`내부 승격: ${CROLE[m.ipMine]?CROLE[m.ipMine].l:'코치'} 자리가 비고, 코치진 화면에서 새로 채워야 합니다.${m.ipPref?' 희망 보직이 1군 감독이라 의욕이 큽니다.':''}`:'',cl?`사단 코치 ${cl.length}명 함께 영입 · 연봉 합계 ${money(sum(cl.map(x=>x.sal)))}`:'',`지금 예산 여유 ${money(b.roomGoal)} (올해 남은 기간 연봉 약 ${money(Math.round((sal+(cl?sum(cl.map(x=>x.sal)):0))*b.rem))}${cl?` + 밀려나는 코치 정산금 ${money(clanSev(m))}`:''} 추가)`,mgrPreAble(m)?`현 ${cur.name} 감독 계약이 올해 끝나므로 재계약하지 않고 새 감독을 미리 계약합니다. 11월 1일 계약이 끝나면 ${m.name} 감독이 부임해 ${G.year+1} 시즌부터 지휘합니다(경질 아님, 구단주 동의·정산금 없음).`:mgrDone(cur)?`현 ${cur.name} 감독은 계약을 마치고 ${(cur.age||0)>=STAFF_RET_AGE?'은퇴합니다':'떠납니다'}(경질 아님, 정산금 없음).`:cur&&!cur.interim?`현 ${cur.name} 감독은 경질되고 잔여 연봉 약 ${money(mgrSevPay(cur).pay)}${mgrSevPay(cur).brk?`(약속 위반 ${cur.plv.length}회로 계약 위반 조항 적용, 절반)`:''}을 냅니다.${(()=>{ const C=G.coach&&G.coach[G.user]; const L=C?CKEYS.map(k=>C[k]).filter(x=>x&&x.clan===cur.id):[]; return L.length?` 현 감독 사단 코치 ${L.length}명이 함께 떠날 수 있고, 떠나면 1명당 잔여 연봉 절반을 정산합니다(최대 ${money(sum(L.map(coachSev)))}).`:''; })()}`:'감독 자리가 비어 있습니다.'],warn:'선임하면 되돌릴 수 없습니다.'}; },
  extAcc(v){ const p=G.players[+v]; const c=p&&p.extCounter; if(!c)return null; return {subj:`${p.name} 비FA 다년계약 역제안 수락`,kind:'연봉',lines:[`${c.years}년 · 연 ${money(c.annual)} · 총 ${money(c.annual*c.years)}`,`지금 연봉 ${money(p.sal)}`],warn:'수락하면 바로 확정되고 되돌릴 수 없습니다.'}; },
  /* FA 협상 테이블 제안: 엔진과 같은 표(faPreview)로 결렬될 수 있거나 요구의 75% 미만이면 한 번 더 묻는다(운영 결정 11-17). 보이는 요구·분위기만 쓴다 */
  ngtSubmit(){ const N=UI.ngt; if(!N||N.k!=='fa')return null; const p=G.players[N.id]; const P=ngtPrev(N); if(!p||!P||!P.warn)return null; const T=ngtClean(N.T);
    return {head:'FA 협상',kind:'FA',subj:'이 조건이면 협상이 결렬될 수 있습니다. 보내시겠습니까?',noMail:true,ok:'그래도 보내기',no:'조건 다시 보기',
      lines:[`${p.name} · ${termsTxt(T,true)}`,`예상 반응: ${faPreviewTxt(P)}`,P.st==='bad'?'요구와 차이가 매우 큽니다(요구의 75% 미만). 에이전트 친분도 떨어집니다.':'',P.brk?(P.grace?`원소속 구단이라 이번 겨울 한 번은 결렬 대신 ${CT_COOL_DAYS}일 협상 중단으로 끝납니다(두 번째부터는 결렬).`:'결렬되면 걸어 둔 제안이 사라지고, FA 시장 개장 45일 뒤이면서 마지막 협상 14일 뒤에야 다시 제안할 수 있습니다.'):'',P.nAI?'다른 구단 제안이 앞서 있으면 실제 반응은 이보다 나쁠 수 있습니다.':''],
      warn:P.brk?`지금 분위기 ${P.mood}: 이 제안으로 ${FA_CLOSE_MOOD} 아래로 내려갑니다.`:''}; },
  extDlg(v){ const p=G.players[+v]; if(!p)return null; return {subj:`${p.name} 연장 협상을 운영팀에 맡기기`,kind:'연봉',lines:['운영팀이 다른 구단과 같은 기준으로 바로 협상합니다','한 선수당 시즌에 한 번 맡길 수 있습니다',`지금 연봉 ${money(p.sal)}`],warn:'운영팀이 합의하면 바로 확정되고 되돌릴 수 없습니다.'}; },
  extOffer(v){ const e=UI.ext; const p=G.players[+v]; if(!e||!p)return null; return {subj:`${p.name} 비FA 다년계약 제안`,kind:'연봉',lines:[`${e.years}년 · 연 ${money(e.annual)} · 총 ${money(e.annual*e.years)}`,`지금 연봉 ${money(p.sal)}`],warn:'선수가 받아들이면 바로 확정되고 되돌릴 수 없습니다.'}; },
  agPitchOk(v){ const id=+v; if(agPitchBlock(id))return null; const p=G.players[id],o=G.fa.pitch[id]; const g=COMP[p.faGrade]; const ps=p.faPrevSal||0;
    const comp=p.faGrade==='C'?`보상금 ${money(Math.round(ps*1.5))}`:`보호 ${g.prot}명 밖 선수 1명 + ${money(ps*g.withP)}, 또는 선수 없이 ${money(ps*g.cash)} (상대 구단 선택)`;
    return {subj:`FA ${p.name} 우선 제안 수락`,kind:'FA',lines:[`${posLabel(p)} · ${p.age}세 · ${p.faGrade}등급 · 원소속 ${tshort(p.faFrom)}`,`${o.years}년 · 연 ${money(o.annual)} · 총 ${money(o.annual*o.years)}`,`보상: ${comp}`,`정원: ${rosterSumTxt(G.user)}`],warn:'결재하면 바로 계약되고 되돌릴 수 없습니다.'}; },
  faLL(v){ const token=String(v),id=+(token.split(':')[0]); if(agLastLookBlock(id,token))return null; const p=G.players[id]; const mk=G.fa&&G.fa.mk&&G.fa.mk[id]; if(!p||!mk||!mk.ll)return null; return {subj:`${p.name} 라스트 룩`,kind:'FA',lines:[`${mk.ll.years}년 · 연 ${money(mk.ll.annual)} · 총 ${money(mk.ll.annual*mk.ll.years)}`,p.faFrom===G.user?'우리 구단 FA 잔류':`보상 대상: ${p.faGrade}등급 · 원소속 ${tshort(p.faFrom)}`,`정원: ${rosterSumTxt(G.user)}`],warn:'결재하면 바로 계약됩니다.'}; },
  signFree(v){ const p=G.players[+v]; if(!p||G.unemp||freeWhy(p,G.user))return null; const T=freeTerms(p,G.user); /* QC 12-17: same calculation as signFree/freeFaSettle */ return {subj:`무적 선수 ${p.name} 계약`,kind:'선수',lines:[`${posLabel(p)} · ${p.age}세 · ${ovrSeenTxt(p)}${(()=>{ try{ const rp=scoutReport(p), T=rp.ofp!=null?potTierP(rp,p):null; return T?` · 잠재력 ${T.s}`:''; }catch(e){ return ''; } })()}`,`1년 · 연 ${money(T.sal)}`,...(T.comp>0?[`보상금: ${tshort(T.from)}에 ${money(T.comp)} (${T.g}등급 미계약 FA · 계약 때 한 번)`,`계약 때 나가는 돈: 연봉 ${money(T.sal)} + 보상금 ${money(T.comp)}`]:[]),`정원: ${rosterSumTxt(G.user)}`,`계약하면 지금 ${rosterN(G.user)+1}명 · 다음 개막 ${rosterProj(G.user)+1}명 / 한도 ${ROSTER_MAX}명이 됩니다.`,...(()=>{ try{ const cc=domesticCapCheck(p,G.user,T.sal,'free'+p.id); return cc?[`샐러리캡: ${capOwnerTxt(cc)}`]:[]; }catch(e){ return []; } })(),'직접 영입한 선수는 그 시즌 끝까지(최소 30일) 운영팀 자동 정리 대상에서 빠집니다.'],warn:'계약하면 바로 등록됩니다.',chk:()=>G.players[+v]?.team===G.user?1:0}; },
  /* QC 12-18 #1: a tryout signing of another club's unsigned FA also pays a one-time compensation; confirm both amounts first (tryCost = trySign/freeFaSettle). No compensation: signs at once as before */
  trySign(v){ const [id,ys]=String(v).split(':'), p=G.players[+id], dev=ys==='1'; if(!p||G.unemp||tryWhy(p,G.user,dev))return null; const c=tryCost(p,dev,G.user); if(!(c.comp>0))return null; return {subj:`트라이아웃 ${p.name} ${dev?'육성선수':'정식 선수'} 계약`,kind:'선수',lines:[`${posLabel(p)} · ${p.age}세 · 미계약 FA(${c.g}등급) · 원소속 ${tshort(c.from)}`,`1년 · 연봉 ${money(c.sal)}`,`일시 보상금: ${tshort(c.from)}에 ${money(c.comp)} (계약 때 한 번)`,`계약 때 나가는 돈: 연봉 ${money(c.sal)} + 일시 보상금 ${money(c.comp)}`,`정원: ${rosterSumTxt(G.user)}`],warn:'결재하면 바로 계약하고 보상금이 나갑니다.',chk:()=>G.players[+id]?.team===G.user?1:0}; },
  ysSwap(v){ const [up,dn]=String(v).split(':').map(Number), c=G.players[up], w=G.players[dn]; if(!c||!w||G.unemp||ysSwapWhy(G.user,up,dn))return null; /* cafe 12-17: both moves in one approval */
    return {subj:`${c.name} ↔ ${w.name} 정식·육성 맞바꾸기`,kind:'선수',lines:[`정식 등록: ${pnm(up)}`,`육성 전환: ${pnm(dn)}${w.e1?' · 1군 엔트리에서 빠짐':''}${w.sal>MIN_SAL?` · 연봉 ${money(MIN_SAL)}로`:''}`,'인원: 정식·육성 각각 1명이 나가고 1명이 들어옵니다.']}; },
  offer(v){ const id=+v; const p=G.players[id]; if(!p||!G.fa||p.faFrom===G.user||G.fa.offers[id]||faOutBlocked(G.user,p))return null; const o=UI.offer&&UI.offer.id===id?UI.offer:p.ask; const g=COMP[p.faGrade]; const ps=p.faPrevSal||0;
    const comp=p.faGrade==='C'?`보상금 ${money(Math.round(ps*1.5))}`:`보호 ${g.prot}명 밖 선수 1명 + ${money(ps*g.withP)}, 또는 선수 없이 ${money(ps*g.cash)} (상대 구단 선택)`;
    return {subj:`FA ${p.name} 영입 제안`,kind:'FA',lines:[`${posLabel(p)} · ${p.age}세 · ${p.faGrade}등급 · 원소속 ${tshort(p.faFrom)}`,`제시 ${o.years}년 · 연 ${money(o.annual)} · 총 ${money(o.annual*o.years)}`,`계약하면 보상: ${comp}`,`정원: ${rosterSumTxt(G.user)}`,'보상금은 올해 결산 지출로 잡혀 예산 여유가 그만큼 줄어듭니다.'],warn:'선수가 받아들이면 바로 계약되고 되돌릴 수 없습니다. 첫 제안 때만 묻습니다.'}; },
  personalCollect(v){ const X=typeof PL_COLL!=='undefined'&&PL_COLL[v]; if(!X||personalCollectWhy(v))return null; return {head:'개인 지갑',subj:`${X.l}: ${money(X.cost)}`,kind:'개인',noMail:true,lines:[`개인 잔액 ${pmoney(personalState().cash)} → ${pmoney(personalState().cash-X.cost)}`,'기록으로만 남고 다른 효과는 없습니다.'],warn:'개인 돈이 바로 나가고 되돌릴 수 없습니다.',ok:'구입하기'}; },
  personalGive(v){ const X=typeof PL_GIVE!=='undefined'&&PL_GIVE[v]; if(!X||personalGiveWhy(v))return null; const c=personalGiveCost(v); if(c<1000)return null; return {head:'개인 지갑',subj:`${X.l}: ${money(c)}`,kind:'개인',noMail:true,lines:[`개인 잔액 ${pmoney(personalState().cash)} → ${pmoney(personalState().cash-c)}`,X.d],warn:'개인 돈이 바로 나가고 되돌릴 수 없습니다. 구단 돈은 쓰지 않습니다.',ok:'기부하기'}; }, /* 10억 이상 사비 기부는 한 번 더 묻는다 */
  buildFacItem(v){ facInit(); const p=buildProject('fac',v); if(!p?.ways.cash.ok)return null; const {lv,c}=p,D=FACI[v]; return {checkBuild:buildApproval(p),chk:()=>G.fac.bld[v]?.lv===lv+1?1:0,subj:`${D.l} 공사: ${D.lv[lv+1]}`,kind:'시설',lines:[`공사비 ${money(c)} · ${capexTxt()}`,...spendSplitLines(c),`공사 기간 ${D.days[lv+1]}일 · 완공 후 유지비 연 ${money(D.up[lv+1])}`,D.d],warn:'시작하면 되돌릴 수 없습니다.',ok:'공사 시작'}; },
  stadBuild(v){ return stadApproval(v,false); },
  capex(v){ const [kind,k]=String(v).split(':'); return kind==='stad'?stadApproval(k,true):null; },
  protSubmit(v){ if(G.unemp)return null; const c=(G.comp||[]).find(x=>x.id===v); if(!c)return null; const g=COMP[c.grade]; const ids=protOf(c); if(ids.length>g.prot)return null; const out=compPool(G.user).filter(q=>!ids.includes(q.id)).sort((a,b)=>ovr(b)-ovr(a)).slice(0,4);
    return {subj:`보호선수 ${ids.length}명 명단 제출`,kind:'FA',lines:[`${tshort(c.from)}이(가) 명단 밖에서 1명을 데려가거나 보상금을 받습니다.`,`명단 밖 주요 선수: ${out.map(q=>`${q.name}(${posLabel(q)}, ${dvo(q)})`).join(', ')||'없음'}`],warn:'제출하면 바꿀 수 없습니다.'}; },
  gmApply(v){ const tid=+v; if(G.unemp||gmApplyWhy(tid))return null; const t=team(tid); return {subj:`${tfull(t)} 단장 공모 지원`,kind:'경력',noMail:true,ok:'지원',no:'취소',lines:[`마감 ${dmd(t.gmVac.until)} · 3일 뒤 서류 결과가 메일로 옵니다.`,'서류를 통과하면 구단주 면접을 봅니다.'],warn:'현직 단장의 지원은 소문이 날 수 있고, 나면 지금 구단주 신뢰가 조금 떨어집니다.'}; }, /* 12-16 */
  jobYes(v){const j=jobGet(v);if(!j||j.done||G.day>=j.exp||jobIvNeed(j))return null;const tid=j.tid,t=team(tid),o=G.last&&G.last.order?G.last.order.findIndex(x=>x.tid===tid)+1:0;return {subj:`${tfull(t)} 단장 취임`,kind:'경력',tips:j.terms&&myCProText(j.terms.sal)?[[myCProText(j.terms.sal),MYC_PRO_HELP,'일할 지급']]:null /* owner 12-18 */,lines:[j.terms?`제시 조건: 연봉 ${money(j.terms.sal)}, ${j.terms.yrs}년`:'제시 조건은 제의 소식에서 확인해 주세요.',`지난 시즌 ${o||'-'}위 · ${needText(tid)}`,...jobBrief(tid),'선수단·감독·코치진·재정은 이 구단 것을 그대로 이어받습니다.'],warn:ovgmJob()?ovgmClubTitle(ovgmJob())+' 단장직을 내려놓습니다. 후임 AI 단장이 운영하며 남은 급여는 지급되지 않습니다.':'취임하면 되돌릴 수 없습니다.'}; },
  /* 단장 재계약: 거절(구단을 떠남)과, 신뢰가 낮을 때 인상 요구(제안을 거둘 수 있음)는 결재로 한 번 더 묻는다. 버튼이 밀려 잘못 누르는 일이 있었다 */
  evPick(v){ const [id,i0]=String(v).split(':'); const i=+i0; const e=(G.evs||[]).find(x=>String(x.id)===id); if(!e||e.done)return null;
    if(e.k==='expGm'&&i===0){ const E=G.exp||{}; return {subj:'창단 단장 수락',kind:'경력',lines:[G.unemp?`한국시리즈가 끝난 다음 날 ${tfull(E)} 단장으로 부임합니다.`:`한국시리즈가 끝난 다음 날 ${tname(G.user)}을(를) 떠나 ${tfull(E)} 단장으로 부임합니다.`,G.unemp?'':'지금 구단과의 단장 계약은 그날 끝납니다.','그 전에는 단장 정보나 소식함에서 수락을 취소할 수 있습니다.'].filter(Boolean),warn:'부임한 뒤에는 되돌릴 수 없습니다.',ok:'수락합니다'}; } /* 카페 11-17: 창단 수락인 줄 모르고 눌렀다 */
    if(e.k!=='gmRenew')return null; const tr=team(G.user)?team(G.user).trust:50;
    if(i===2)return {subj:'단장 재계약 거절',kind:'경력',lines:[`${tname(G.user)}과(와)의 계약이 이번 시즌으로 끝납니다.`,'구단을 떠나 야인이 되고, 명성에 따라 다른 구단 제의를 기다립니다.'],warn:'거절하면 되돌릴 수 없습니다.'};
    if(i===1&&tr<55)return {subj:'단장 연봉 인상 요구',kind:'경력',lines:[`구단주 신뢰 ${ownerTrustText(tr)}: 신뢰가 낮으면 구단주가 제안을 거두고 계약이 끝날 수 있습니다.`],warn:'제안이 거둬지면 구단을 떠나게 됩니다.'};
    return null; },
  expGmCancel(){ const E=G.exp; if(!expGmCanCancel())return null; return {subj:'창단 단장 수락 취소',kind:'경력',lines:[`${tfull(E)} 창단 단장은 ${E.parent}이(가) 다른 사람에게 맡깁니다.`,G.unemp?'야인으로 남습니다.':`${tname(G.user)} 단장으로 그대로 남고, 지금 계약도 그대로입니다.`,`${E.parent}과(와)의 관계가 조금 상합니다(명성 -10).`],warn:'취소하면 이번 창단 단장 제안은 다시 받을 수 없습니다.',ok:'수락 취소'}; },
  retireGM(){ return G.unemp?{subj:'단장 경력 마치기',kind:'경력',lines:[`단장 명성 ${gmFame()} · 야인 ${Math.floor((G.day-(G.unemp.since??G.day))/30)}개월`],warn:'경력을 마치면 이 게임은 끝납니다. 새 게임은 시작 화면에서 할 수 있습니다.'}:null; },
  nsDrop(){ const N=stadOf(G.user).proj; if(!N||N.stage!=='plan'||N.mr)return null; return {subj:'신구장 사업 접기',kind:'구장',lines:[`${team(G.user).city}시와 맺은 신구장 합의를 거둡니다. 아직 낸 분담금은 없습니다.`,'다시 추진하려면 내년에 시와 새로 협상해야 합니다.'],warn:'접으면 이번 합의는 되돌릴 수 없습니다.',ok:'사업 접기'}; },
  nsPick(v){ const o=NEWSTAD.find(x=>x.k===v); if(!o||newStadPickWhy(G.user,v))return null; if(o.mega){ const approved=newStadOk(stadOf(G.user).proj,v), indie=!!team(G.user).indie; return {subj:approved?`승인된 ${o.l} 신구장(${o.cap.toLocaleString('ko-KR')}석) 착공`:`시에 ${o.l} 신구장(${o.cap.toLocaleString('ko-KR')}석) 요청`,kind:'구장',lines:[approved?'이미 시 승인이 완료됐습니다. 다시 심사하지 않고 현재 착공 자금을 확인합니다.':`시가 ${NEWSTAD_MEGA.rv}일 동안 검토합니다. ${v==='giga'&&!newStadWhy(G.user,'mega')&&!newStadStartWhy(G.user,'mega')?'초대형(3만 석) 조건도 채워 함께 검토합니다. 메가 구장이 거절되고 초대형이 승인되면 초대형으로 착공합니다.':'거절되면 다른 규모를 고릅니다.'}`,indie?`착공일에 첫 분담금 ${money(Math.round(o.cost/3))}을 낼 가용 현금이 필요합니다. 승인 후 자금이 부족하면 착공을 보류하고, 자금을 확보한 뒤 같은 승인으로 착공할 수 있습니다.`:'시 승인 후 착공합니다.',`분담금 ${money(o.cost)}을 3년간 결산 때 나눠 냅니다(연 ${money(Math.round(o.cost/3))}${indie?', 독립구단 전액 부담':', 그중 70%는 모기업 출자'}). 유지비 연 ${money(v==='giga'?NEWSTAD_GIGA.up:NEWSTAD_MEGA.up)}.${v==='giga'?' 빈자리가 많으면 응원 분위기가 식어 관중이 더 줄어듭니다.':''}`],warn:'착공하면 되돌릴 수 없습니다.'}; } return {subj:`신구장 ${o.l}(${o.cap.toLocaleString('ko-KR')}석) 착공`,kind:'구장',lines:[`분담금 ${money(o.cost)}을 3년간 결산 때 나눠 냅니다(연 ${money(Math.round(o.cost/3))}, 그중 70%는 모기업 출자).`,'공사 3년 · 개장 후 시설 4단계 이상 · 개장 초 관중 크게 증가'],warn:'착공하면 되돌릴 수 없습니다.'}; },
  relNow(v){ const p=G.players[+v]; if(!p)return null; const rc=relCost(p), cost=rc.tot, W=relWarn(p), ow=fRelOwed(p); return {subj:`${p.name} 방출`,kind:'선수',ok:W?'그래도 방출':undefined,warn:W?`${W.join(' ')} 그래도 방출할까요? 되돌릴 수 없습니다.`:'방출하면 되돌릴 수 없습니다.',lines:[pnm(p.id),legBlLine([p.id]),...(p.stfOf&&p.stfOf.tid===G.user?[`은퇴 후 ${p.stfOf.l}(으)로 남기로 합의한 선수입니다. 방출하면 무적으로 풀리지 않고 지금 은퇴해 합의한 자리로 합류합니다(정산금 없음).`]:[]),...(p.foreign&&!p.ftmp&&period()==='season'?[G.day>foreignDL()?`대체 외국인 등록 마감(${dsh(foreignDL())})이 지나 올해는 대체 선수를 데려올 수 없습니다.`:fReplLeft(G.user,p.foreign)<=0?`이번 시즌 ${p.foreign==='아시아'?'아시아쿼터':'일반 외국인'} 교체 ${fReplMax(p.foreign)}회를 다 써서 대체 선수를 데려올 수 없습니다.`:`대체 외국인을 데려올 수 있습니다(남은 교체 ${fReplLeft(G.user,p.foreign)}회, ${dsh(foreignDL())}까지).`]:[]),...(p.ftmp?[`부상 대체 계약을 종료합니다. 월 보수 ${money(p.ftmp.fee||0)} 중 이미 지급한 금액은 돌려받지 않습니다. 추가 연봉 없음.`]:p.foreign?[period()==='season'?`남은 연봉 약 ${money(Math.round(p.sal*(()=>{ try{ return tradeYrFrac(); }catch(e){ return 1; } })()))}(올해 연봉 ${money(p.sal)} 중 남은 기간 몫)은 이미 지출로 잡혀 있어 돌려받지 못합니다.`:ow?`${sponSeason()}시즌 계약이 확정돼 있어 방출해도 보장 연봉 ${money(ow)}은(는) 그 시즌 외국인 지출로 남습니다.`:`정규시즌이 끝나 올해 연봉은 정산을 마쳤습니다. 다음 시즌 계약은 시작 전이라 추가 비용 없이 외국인 예산에서 빠집니다(${money(p.sal)}).`] /* 시즌 뒤 방출: 안내와 예산 계산을 맞춤(플레이 테스트 11-13) */:cost?[`현재 계약 정산금 ${money(rc.cur)}(이번 시즌 남은 연봉 전액${rc.fut?' · 남은 보장 연수 대부분':''})`,...(rc.next?[`다음 시즌 확정 계약 정산금 ${money(rc.next)}(${p.extNext.years}년 보장액 대부분)`]:[]),`방출해도 상한 산정에는 그 몫이 남습니다`,`총 방출 비용 ${money(cost)}`]:['정산금 없음'])]}; },
  advTo(){ return UI.advRun?null:pendDoc(); }, matchSim(v,el){ return el?pendDoc():null; }, watchNext(v,el){ return el?pendDoc():null; }, /* 달력 진행·결과만 보기·다음 경기 관전도 미결 결정을 확인(검수 11-08) */
  adv(v,el){ if(UI.advRun)return null;if(el&&G.advAsk&&!advBlk())return advAskDoc(v); /* '매번 묻기'는 버튼 진행에도(검수 11-09z) */ if(ovgmJob())return null; const pd=pendDoc(); if(pd)return pd; if(G.fOkY===G.year||period()!=='pre'||G.day<G.cal.open-35||blocker()||!G.mgr[G.user])return null; const f=foreignOf(G.user); const m=f.filter(p=>p.foreign==='용병').length, as=f.filter(p=>p.foreign==='아시아').length, mx=fMaxYB(G.user), am=asiaMax(); if(m>=mx&&as>=am)return null; /* new clubs: 4 (fMaxYB) */
    UI._advT=0; return {subj:m>=mx&&as<am?'아시아쿼터 자리가 비어 있습니다':m<mx&&as<am?'외국인 선수·아시아쿼터 자리가 비어 있습니다':'외국인 선수 자리가 비어 있습니다',kind:'외국인',lines:[`외국인 ${m}/${mx} · 아시아쿼터 ${as}/${am}`,'빈 자리는 시즌 중에도 채울 수 있지만, 좋은 후보는 다른 구단이 먼저 데려갑니다.','그대로 진행하려면 진행, 먼저 채우려면 취소 후 영입 → 외국인 시장으로 가세요.'],warn:'이번 시즌에는 다시 묻지 않습니다.',onOk:()=>{ G.fOkY=G.year; }}; }, /* 외국인 공석 확인만 이번 시즌 끄기(다른 진행 확인으로 꺼지지 않게, 검수 11-08) */
  fdAuto(){ const F=G.fd; if(!F||F.done)return null; const n=F.picks.slice(F.cur).filter(x=>x.tid===G.user).length; if(n<2||fdManDone())return null;
    return {subj:`남은 ${n}번 지명을 자동으로`,kind:'드래프트',lines:[`우리 남은 지명 ${n}번을 스카우트 추천대로 뽑습니다.`,'관심 선수(★)가 남아 있으면 먼저 고릅니다.','끝나면 지명 결과를 소식함으로 보고합니다.'],warn:'자동 지명은 되돌릴 수 없습니다.'}; },
  fdPick(v){ const p=G.players[+v]; const M=fdMoney(); if(!p||!M||p.sal<=M.room-M.W)return null;
    return {subj:`${p.name} 지명: 연봉 한도 확인`,kind:'드래프트',lines:[`${p.name} 연봉 ${money(p.sal)} · ${tContract(p)}`,`지명 후 국내 연봉 ${money(M.spent+p.sal)} / 한도 ${money(M.lim)}`,`남은 지명 ${Math.max(0,M.left-1)}번과 자동 배분 ${M.autoN}명(약 ${money(M.W)})을 더하면 한도를 넘을 수 있습니다.`,M.capBound?'샐러리캡을 넘기면 시즌 끝에 초과분의 30%를 경쟁균형세로 냅니다. 구단주 신뢰도 초과 폭만큼 떨어지고, 다음 시즌 모기업 지원 한도가 초과분의 절반만큼 줄어듭니다.':'재정 여력을 넘기면 적자가 나고 구단주 신뢰가 떨어집니다.',...(M.spent+p.sal>capOf(G.year)*1.1?[`지명하면 상한을 ${money(M.spent+p.sal-capOf(G.year))} 넘습니다(상한의 ${Math.round((M.spent+p.sal)/capOf(G.year)*100)}%).`]:[])],warn:'그래도 지명하려면 결재하세요.'}; },
  hireCoach(v){ const [id,y,pr,rl]=v.split(':'); const c0=(G.cmarket||[]).find(x=>x.id===id); if(!c0)return null; const to=rl&&CROLE[rl]?rl:c0.role; const c=to===c0.role?c0:Object.assign({},c0,{role:to},cRoleSkDv(c0,to)); /* 89e 다른 보직 제안: 그 보직 기준 지도·육성 */ const old=(G.coach[G.user]||{})[c.role]; const P=+pr||0;
    return {subj:`${CROLE[c.role].l} ${c.name} 영입${to!==c0.role?` (${CROLE[c0.role].l} 후보, 보직 ${CRP_L[cRolePref(c0,to)]})`:''}`,kind:'코치',lines:[`계약 ${y}년 · 연봉 ${money(cmPremSal(c,P))}${P?` (요구 연봉 ${money(c.sal)} +${Math.round(P*100)}%)`:''}`,old?`지금 ${CROLE[c.role].l} ${old.name}은(는) 계약을 끝내고 나갑니다. 잔여 연봉 정산 ${money(coachSev(old))}.`:'빈자리를 채웁니다.',...(ctStartS()>G.year?[G.day>=KD(11,5)?`바로 합류합니다. 연봉은 ${ctStartS()}시즌부터 나갑니다.`:`마무리캠프(11월 5일)부터 합류합니다. 그전까지 이 자리는 빈자리로 계산합니다(능력이 떨어진 것이 아닙니다). 연봉은 ${ctStartS()}시즌부터 나갑니다. 합류하면 지도 ${dv(effC(c,G.user,'sk',1))} · 육성 ${dv(effC(c,G.user,'dv',1))}로 일합니다.`]:[]),...(to!==c0.role?[`${CROLE[to].l}(으)로 일하면 지도 ${dv(c.sk)} · 육성 ${dv(c.dv)} (${CROLE[c0.role].l}에서는 ${dv(c0.sk)} · ${dv(c0.dv)}).`]:[]),...cmBidLines(c0,to,P)],warn:'계약하면 기간 동안 연봉이 나갑니다.'}; },
  hireScout(v){ const s=scoutMkt().find(x=>x.id===v); if(!s)return null; return {subj:`스카우트 ${s.name} 영입`,kind:'스카우트',lines:[`능력 ${s.skill} · ${s.region} 출신`,`연봉 ${money(s.sal||0)}`,`고용 ${scCount()+1}/${scoutMax()}명`,'아직 아무도 맡지 않은 업무가 있으면 그 자리에 먼저 배치합니다.'],warn:'처음 30일은 적응 기간입니다.'}; },
  anaHire(v){ const a=anaMarket().find(x=>x.id===v); if(!a)return null; return {subj:`분석원 ${a.name} 영입`,kind:'전력분석',lines:[`${AROLE[a.role].l} · 능력 ${a.skill}`,`연봉 ${money(a.sal)}`,`고용 ${anaList().length+1}/${ANA_MAX}명`],warn:'처음 30일은 적응 기간이라 효과가 절반입니다.'}; },
  buyBus(v){ const B=BUS[+v]; if(!B||+v<=busLv())return null; const t=team(G.user); return {subj:`구단 버스 교체: ${B.l}`,kind:'시설',lines:[`구입비 ${money(B.c)} · ${capexTxt()}`,`유지비 연 ${money(B.up)}`,`원정 경기 피로 ${B.f>0?'+':''}${Math.round(B.f*100)}%`],warn:t.indie?'구입비는 현금에서 바로 나갑니다.':'구입비는 현금에서 먼저 나가고, 모자란 몫은 결산 때 구단주 지원으로 메웁니다.'}; },
  setPrev(v){ const n=PREV[+v], o=PREV[G.med.prev]; if(!n||+v===G.med.prev)return null; return {subj:`부상 방지 프로그램: ${n.l}`,kind:'의무',lines:[`연 비용 ${money(o.c)} → ${money(n.c)}`,n.m<1?`부상 위험 ${effWord(1-n.m,.25,.15)} 감소`:'부상 위험 그대로'],warn:'바꾼 비용은 올해 예산에 바로 반영됩니다.'}; },
  setHosp(v){ const n=HOSP[v], o=HOSP[G.med.hosp]; if(!n||v===G.med.hosp)return null; return {subj:`제휴 병원: ${n.name}`,kind:'의무',lines:[`연 비용 ${money(o?o.c:0)} → ${money(n.c)}`,n.d],warn:'바꾼 비용은 올해 예산에 바로 반영됩니다.'}; },
  fireScout(v){ const s=(G.scouts||[]).find(x=>x.id===v); if(!s)return null; return {subj:`스카우트 ${s.name} 계약 해지`,kind:'스카우트',lines:[`${s.region} 담당 · 능력 ${s.skill}`],warn:'해지하면 그 지역 정보가 줄어듭니다.'}; },
  crewFire(v){ const c=crewOf()[v]; if(!c)return null; return {subj:`${CREW_JOB[v].l} ${c.name} 계약 해지`,kind:'팬 운영',lines:[`남은 기간 정산금 ${money(crewSettle(c))}`],warn:'해지하면 되돌릴 수 없습니다.'}; }, /* 위험 동작은 늘 확인(UI 2단계 2-5) */
  anaFire(v){ const a=anaList().find(x=>x.id===v); if(!a)return null; return {subj:`분석원 ${a.name} 계약 해지`,kind:'전력분석',lines:[`${AROLE[a.role].l} · 능력 ${a.skill}`],warn:'해지하면 되돌릴 수 없습니다.'}; },
  gplCancel1(v){ const s=gplMonthSpans().find(x=>x.a===+v); if(!s)return null; const D=gplCanDays(s); if(D.length<2)return null; /* 하루짜리는 그날 칸의 취소처럼 바로 지운다 */
    return {head:'단장 일정',kind:'일정',subj:`${gplLong({...s,days:D})} 취소`,noMail:true,ok:'취소하기',no:'그대로 두기',lines:[`${dmd(D[0])}~${dmd(D[D.length-1])} · ${gplLong({...s,days:D})}`,`모두 ${D.length}일의 일정을 지웁니다. 지난 날과 오늘은 그대로 둡니다.`]}; },
  gplCancel(){ const L=gplPicked(gplMonthSpans()); if(!L.length)return null; const n=L.reduce((x,s)=>x+gplCanDays(s).length,0);
    return {head:'단장 일정',kind:'일정',subj:`단장 일정 ${L.length}건 취소`,noMail:true,ok:'취소하기',no:'그대로 두기',lines:[...L.slice(0,12).map(s=>{ const D=gplCanDays(s); return `${D.length>1?`${dmd(D[0])}~${dmd(D[D.length-1])}`:dmd(D[0])} · ${gplLong({...s,days:D})}`; }),L.length>12?`외 ${L.length-12}건`:'',`모두 ${n}일의 일정을 지웁니다. 지난 날과 이미 다녀온 일정은 그대로 둡니다.`].filter(Boolean),warn:'지운 일정은 달력에서 다시 잡을 수 있습니다.'}; },
  relBatch(){ const L=relPick(UI.trimSel||[]); if(!L.length)return null; const cost=L.reduce((s,p)=>s+relCost(p).tot,0), n=rosterN(G.user), cw=catcherLeftWhy(G.user,L.map(p=>p.id));
    return {subj:`선수 ${L.length}명 방출`,kind:'선수',lines:[...L.slice(0,12).map(p=>pnm(p.id)+(relCost(p).tot?` · 정산 ${money(relCost(p).tot)}`:'')),L.length>12?`외 ${L.length-12}명`:'',`방출 정산금 합계 ${money(cost)}${cost?'(FA·다년 계약의 남은 보장액 50%)':''}`,`정식 로스터 ${n}명 → ${n-L.length}명`],ok:cw?'그래도 방출':undefined,warn:(cw?`방출하면 ${cw} 그래도 방출할까요? `:'')+'방출하면 되돌릴 수 없습니다. 웨이버 공시 기간에 다른 구단이 데려가면 남은 계약을 이어받습니다.'}; },
  ysRelBatch(){ const L=(UI.trimYsSel||[]).map(id=>G.players[id]).filter(p=>p&&p.ys&&p.team===G.user); if(!L.length)return null; const cost=L.reduce((s,p)=>s+relCost(p).tot,0);
    return {subj:`육성선수 ${L.length}명 방출`,kind:'선수',lines:[...L.slice(0,12).map(p=>pnm(p.id)+(relCost(p).tot?` · 정산 ${money(relCost(p).tot)}`:'')),L.length>12?`외 ${L.length-12}명`:'',cost?`방출 정산금 합계 ${money(cost)}`:'',`육성선수 ${ysN(G.user)}명 → ${ysN(G.user)-L.length}명 · 정식 로스터 ${rosterN(G.user)}명 그대로`].filter(Boolean),warn:'방출하면 되돌릴 수 없습니다.'}; },
  autoTrim(){ const n=rosterN(G.user)-ROSTER_MAX; if(n<=0)return null; const L=trimCands(n), cw=catcherLeftWhy(G.user,L.map(p=>p.id)); return {subj:`로스터 정리 ${L.length}명`,kind:'선수',lines:L.slice(0,12).map(p=>pnm(p.id)),ok:cw?'그래도 정리':undefined,warn:(cw?`정리하면 ${cw} 그래도 정리할까요? `:'')+'정리 대상은 방출되거나 육성선수로 돌아갑니다. 되돌릴 수 없습니다.'}; },
};
/* 영입 발표: 새로 온 선수가 왜 필요한지, 무엇을 맡고, 무엇을 감수하는지 한 장으로 */
function annCheck(){ if(!G||G.gameOver||G.unemp||G.fdWait||(G.fd&&!G.fd.done))return; if(navigator.webdriver&&!UI.annTest)return; /* 자동화 테스트에서는 끈다 */ const ids=[]; for(const p of Object.values(G.players))if(p.team===G.user)ids.push(p.id);
  if(!UI._annPrev||UI._annY!==G.user){ UI._annPrev=new Set(ids); UI._annY=G.user; return; } const nw=ids.filter(id=>!UI._annPrev.has(id)); UI._annPrev=new Set(ids); if(!nw.length)return;
  for(const id of nw){ const p=G.players[id]; const st=(p.story||[]).filter(x=>x.k==='move').slice(-1)[0]; if(!st||st.y!==G.year||st.d<G.day-14)continue; if(/드래프트|지명/.test(st.t)&&!/트레이드|FA/.test(st.t))continue; (UI.annQ=UI.annQ||[]).push(id); }
  if(UI.annQ&&UI.annQ.length)annRender(); }
function annRender(){ return mvRun(annRenderMv); }
function annRenderMv(){ let el=document.getElementById('ann'); if(!el){ el=document.createElement('div'); el.id='ann'; document.body.appendChild(el); }
  const id=(UI.annQ||[])[0]; const p=id!=null&&G.players[id]; if(!p||p.team!==G.user){ if(UI.annQ&&UI.annQ.length){ UI.annQ.shift(); return annRender(); } el.innerHTML=''; return; }
  const st=(p.story||[]).filter(x=>x.k==='move').slice(-1)[0]; const k=pSlot(p); let role='엔트리 경쟁', why='', blk=[];
  try{ const d=depth(G.user); const inS=d.start.some(x=>x.id===p.id), inSP=d.sp.some(x=>x.id===p.id), inP=d.pen.slice(0,4).some(x=>x.id===p.id);
    role=inS?`주전 ${posLabel(p)}`:inSP?'선발 로테이션':inP?'필승조':p.isP?'불펜 경쟁':'백업·대타'; const kk=p.isP?(inSP?'SP':'RP'):k; /* 보강 이유는 실제로 맡을 자리 기준(선발로 쓰면 선발진 순위) */
    const rk=slotRanks(G.user)[kk]; const others=kk==='SP'?d.sp.filter(x=>x.id!==p.id):kk==='RP'?d.pen.filter(x=>x.id!==p.id):[d.ln[kk],...d.bench.filter(x=>x.pos===kk)].filter(x=>x&&x.id!==p.id); const o2=others[0];
    why=`우리 ${SLOTK[kk]||posLabel(p)} 리그 ${rk.rank}위.${o2?` 기존 ${o2.name}(${dvo(o2)})${ovr(p)>ovr(o2)+1?'보다 낫습니다':ovr(p)<ovr(o2)-1?'의 뒤를 받칩니다':'와 비슷한 수준으로 경쟁합니다'}.`:''}`;
    blk=playersOf(G.user).filter(q=>q.id!==p.id&&!q.foreign&&q.age<=24&&q.isP===!!p.isP&&(q.isP?(kk==='SP'?isSPr(q):!isSPr(q)):pSlot(q)===kk)&&(potVal(scoutReport(q))||0)>=53).slice(0,2); }catch(e){}
  const risk=[medInj(p)>=.2?'메디컬: 부상이 잦은 편':'',p.foreign&&p.adapt!=null&&p.adapt<45?'한국 적응 변수':'',p.age>=33?`${p.age}세, 하락 시작 나이`:''].filter(Boolean);
  const h=curLine(p); const stat=h?yrTag(h)+' '+(p.isP?(h.outs?`ERA ${pRate(h).era.toFixed(2)} · ${ipStr(h.outs)}이닝`:''):(h.pa?`OPS ${fmt3(bRate(h).ops)} · ${h.hr}홈런`:'')):'';
  el.innerHTML=`<div class="cfm-w"><div class="cfm ann" role="dialog" aria-modal="true" aria-labelledby="ann-t" tabindex="-1"><div class="cfm-h"><span>영입 발표</span><span>${dsh(G.day)}</span></div>
    <div class="row" style="flex-wrap:nowrap;gap:12px">${avImg(p,true)}<div><h3 id="ann-t" style="margin:0">${esc(p.name)}</h3><p class="small muted" style="margin:2px 0">${posLabel(p)} · ${p.age}세 · ${hand(p)}${st?` · ${esc(st.t)}`:''}</p>${(()=>{ const cv=curView(p); return (cv.est?'<span class="small muted">예상</span> ':'')+rchipG(cv.v,cv.ex); })()}${stat?` <span class="small">${stat}</span>`:''}</div></div>
    <ul class="rec-w"><li><b>예상 역할</b> 감독은 ${esc(role)}(으)로 볼 것 같습니다.</li><li><b>보강 이유</b> ${esc(why)}</li><li><b>비용</b> 연봉 ${money(p.sal)} · ${ctText(p)}</li>${risk.length?`<li class="warn"><b>위험</b> ${risk.join(' · ')}</li>`:''}${blk.length?`<li><b>미래 경로</b> 같은 자리 유망주 ${blk.map(q=>`${esc(q.name)}(${posLabel(q)}, ${q.age}세)`).join(', ')}의 기회가 줄 수 있습니다.</li>`:''}</ul>
    <div class="cfm-b"><button class="btn" data-a="annPlayer" data-v="${p.id}">선수 보기</button><button class="btn primary" data-a="annClose">확인${UI.annQ.length>1?` (${UI.annQ.length-1}명 더)`:''}</button></div></div></div>`;
  try{ josaFix(el); }catch(e){} }
/* 계속을 누를 때 아직 보지 않은 결정·중요 소식·트레이드 제안이 있으면 한 번 알려 준다(같은 목록이면 다시 묻지 않는다) */
function pendEvents(){return (G.evs||[]).filter(e=>!e.done&&evStops(e)&&!evExpired(e)&&!G.mail.some(m=>m.id===e.mid&&mailDone(m)));}
function pendOffers(){return stopOn({kind:'트레이드'})?(G.offers||[]).filter(o=>!o.blk&&(o.exp==null||o.exp>=G.day)):[];}
function pendItems(){ const L=[]; const ev=pendEvents(); const key=ev.filter(e=>EV_KEY.has(e.k)), oth=ev.filter(e=>!EV_KEY.has(e.k));
  if(key.length)L.push({id:'k'+key.map(e=>e.id).join(','),t:`핵심 결정 ${key.length}건: ${key.slice(0,2).map(e=>`${e.title}(~${dmd(e.exp)})`).join(', ')}${key.length>2?' 외':''}`});
  if(oth.length)L.push({id:'e'+oth.map(e=>e.id).join(','),t:`결정 ${oth.length}건: ${oth.slice(0,2).map(e=>e.title).join(', ')}${oth.length>2?' 외':''}`});
  const of=pendOffers(); if(of.length)L.push({id:'o'+of.map(o=>o.id).join(','),t:`트레이드 제안 ${of.length}건(답하지 않으면 만료)`});
  const im=ibNeedList(); if(im.length)L.push({id:'m'+im.map(m=>m.id).join(','),t:`확인할 중요 소식 ${im.length}건: ${im.slice(0,2).map(m=>m.subj).join(', ')}${im.length>2?' 외':''}`});
  return L; }
/* 진행 버튼이 지울 경기 결과(G.res)는 막는 이유로 보지 않는다: 진행 전 확인을 건너뛰지 않게(검수 11-09z) */
function advBlk(){ const r=G.res; if(!G.live)G.res=null; try{ return blocker(); }finally{ G.res=r; } }
function pendDoc(){ if(G.unemp||advBlk())return null; const L=pendItems(); if(!L.length)return null; const sig=L.map(x=>x.id).join('|'); if(UI._pendAck===sig)return null;
  UI._advT=0; return {subj:'확인하지 않은 일이 있습니다',kind:'진행',head:'진행 전 확인',lines:[...L.map(x=>x.t),'그대로 진행하면 기한이 지난 결정은 기본안으로 처리됩니다.'],ok:'그대로 진행',no:'확인하러 가기',primaryNo:true /* UI audit 12-11 #7: 확인하러 가기 is the main button; 그대로 진행 secondary (keys unchanged) */,noGo:()=>{ const id=pendMailId(); if(id){ UI.mf='all'; A.openMail(id); return; } UI.pendGo=1; UI.tab='home'; UI.mail=null; render(); setTimeout(()=>{ const el=document.getElementById('todoCard'); if(el)el.scrollIntoView({block:'start'}); },60); } /* 확인하러 가기: 그 소식을 소식함에서 연다 */,onOk:()=>{ UI._pendAck=sig; },noMail:true}; }
/* 확인할 일이 담긴 소식: 안 읽은 확인할 소식 → 끝나지 않은 결정 → 살아 있는 트레이드 제안 순 */
function pendMailId(){ const n=ibNeedList(); if(n.length)return (n.find(m=>!m.read)||n[0]).id; /* 안 읽은 확인할 소식 먼저(검수 11-09za) */
  const ev=pendEvents(); for(const e of ev){ const m=G.mail.find(m=>(m.acts||[]).some(a=>a.a==='evPick'&&String(a.v).split(':')[0]===String(e.id))&&!mailDone(m)); if(m)return m.id; }
  const of=pendOffers(); for(const o of of){ const m=G.mail.find(m=>m.oid===o.id&&!mailDone(m)); if(m)return m.id; } return null; }
/* 스페이스바로 진행할 때 묻는 창: 어디까지 가는지 */
function advTargetTxt(v){ const per=period();
  if(ovgmJob()){
    const o=dobj(G.day),next=dnum(o.m===12?o.y+1:o.y,o.m===12?1:o.m+1,1);
    const day=v==='ovNext'?ovgmNextDay():v==='month'?next:G.day+(v==='day'?1:7);
    return dstr(day)+'까지 진행합니다. 중요한 소식이 오면 먼저 멈춥니다.';
  }
  if(G.unemp)return '제의가 오거나 1주일이 지날 때까지 진행합니다.';
  if(v==='event'&&(per==='off'||per==='pre')&&!nextGames(1).some(x=>x.d<=G.day+7))return `${dmd(G.day+7)}까지 최대 7일 진행합니다. 중요한 소식이나 결정이 생기면 그 전에 멈춥니다.`;
  if(v==='event'&&!G.unemp)return '최대 3경기를 자동으로 진행합니다. 휴식일은 경기 수에 넣지 않고, 예약한 직관이나 설정한 중단 조건이 오면 먼저 멈춥니다. 경기가 없는 비시즌에는 최대 7일 진행합니다.';
  if(v==='week')return `${dmd(G.day+7)}까지 최대 1주일 자동 진행합니다. 직접 예약한 경기와 우리 팀 포스트시즌 경기는 중계로 봅니다. 중요한 소식이나 결정이 생기면 먼저 멈춥니다.`;
  if(v==='day')return `${dmd(G.day+1)}(${WD[dobj(G.day+1).w]}) 하루를 진행합니다.`;
  const nl=nextLabel(); return `${nl?`다음 일정(${nl})까지`:'다음 소식이 올 때까지'} 진행합니다. 중요한 소식이 오면 그 전에 멈춥니다.${per==='off'||per==='pre'?` 비시즌·시즌 준비 기간에는 한 번에 최대 7일(${dmd(G.day+7)})까지 진행합니다.`:''}`; }
function advAskDoc(v){ const L=[advTargetTxt(v),`지금: ${dstr(G.day)}`]; let P=[]; try{ P=pendItems(); for(const x of P)L.push(x.t); }catch(e){}
  const sig=P.map(x=>x.id).join('|');
  return {subj:'진행할까요?',head:'진행',kind:'진행',lines:L,ok:'진행'+kbdHint('Space'),no:'취소'+kbdHint('Esc'),noMail:true,onOk:()=>{ if(P.length)UI._pendAck=sig; }}; }
function advAsk(v){ UI.cfm={k:'advSpace',v,doc:mvRun(()=>advAskDoc(v))}; cfmRender(); } /* 확인은 진행을 눌렀을 때만(취소하면 다음 진행 때 다시 묻는다, 검수 11-08) */
/* 결재 창 초점: 열 때 창 안으로 옮기고(Tab은 창 안에서만 돈다), 닫으면 창을 연 버튼으로 돌려준다(검수 11-17 #6) */
function cfmFocusIn(el){ const was=!!el.querySelector('[role="dialog"]'); return ()=>{ const ae=document.activeElement; if(!was&&ae&&ae!==document.body&&!el.contains(ae))UI._cfmRet={el:ae,a:ae.dataset&&ae.dataset.a,v:ae.dataset&&ae.dataset.v}; const d=el.querySelector('[role="dialog"]'); if(d&&!d.contains(document.activeElement))try{ d.focus({preventScroll:true}); }catch(e){} }; }
function cfmFocusBack(){ const r=UI._cfmRet; UI._cfmRet=null; if(!r)return; setTimeout(()=>{ if(UI.cfm||UI.advMore||document.querySelector('#cfm [role="dialog"]'))return; const ae=document.activeElement; if(ae&&ae!==document.body&&ae.isConnected)return; /* 다음 화면이 이미 초점을 잡았으면 그대로 */
  let t=r.el&&r.el.isConnected?r.el:null; if(!t&&r.a){ try{ t=document.querySelector(`[data-a="${CSS.escape(r.a)}"]${r.v!=null?`[data-v="${CSS.escape(r.v)}"]`:''}`); }catch(e){} } if(t&&!t.disabled&&t.getClientRects().length)try{ t.focus({preventScroll:true}); }catch(e){} },0); }
function cfmRender(){ return mvRun(cfmRenderMv); }
/* Read-only comparison for a pending batch. Every value is text, including edited names. */
function cfmChanges(d){
  const arrow='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true"><path d="M2 8h12m-5-5 5 5-5 5"/></svg>';
  return `<div class="cfm-changes"><ul>${d.changes.map(r=>`<li><b>${esc(r.label)}</b><div>${r.before?`<span>${esc(r.before)}</span>${arrow}`:''}<strong>${esc(r.after)}</strong></div></li>`).join('')}</ul>
    ${d.lines.filter(Boolean).map(l=>`<p>${esc(l)}</p>`).join('')}</div>`;
}
function cfmRenderMv(){ let el=document.getElementById('cfm'); if(!el){ el=document.createElement('div'); el.id='cfm'; document.body.appendChild(el); }
  const c=UI.cfm; if(!c){ const was=!!el.querySelector('[role="dialog"]'); el.innerHTML=''; if(was)cfmFocusBack(); return; } const d=c.doc; const fin=cfmFocusIn(el);
  el.innerHTML=`<div class="cfm-w${d.changes?' cfm-review':''}"><div class="cfm" role="dialog" aria-modal="true" aria-labelledby="cfm-t" tabindex="-1"><div class="cfm-h"><span>${d.changes?navIco('search'):''}${esc(d.head||'결재 요청')}</span><span>${d.head?'':'운영팀 · '}${G?dsh(G.day):''}</span></div><h3 id="cfm-t">${esc(d.subj)}</h3>${d.changes?cfmChanges(d):`<ul>${d.lines.filter(Boolean).map(l=>`<li>${esc(l)}</li>`).join('')}${(d.tips||[]).map(([l,h,n])=>`<li>${esc(l)} ${hq(h,n)}</li>`).join('')}</ul>`}${d.warn?`<p class="cfm-x">${esc(d.warn)}</p>`:''}<div class="cfm-b${d.buildMove||d.checkBuild?' cfm-build':''}">${d.primaryNo?`<button class="btn" data-a="cfmOk">${esc(d.ok||'진행(결재)')}</button><button class="btn primary" data-a="cfmNo">${esc(d.no||'취소')}</button>`:`<button class="btn" data-a="cfmNo">${esc(d.no||'취소')}</button><button class="btn primary" data-a="cfmOk">${esc(d.ok||'진행(결재)')}</button>`}</div></div></div>`;
  try{ josaFix(el); }catch(e){} if(d.armMs){ const b=el.querySelector('[data-a="cfmOk"]'), t0=Date.now(), ok=d.ok||'진행(결재)'; b.disabled=true; b.setAttribute('aria-disabled','true'); const tick=()=>{ if(UI.cfm!==c||!b.isConnected)return; const left=Math.ceil((d.armMs-(Date.now()-t0))/1000); if(left>0){ b.textContent=`${ok} (${left}초)`; setTimeout(tick,200); } else { b.disabled=false; b.removeAttribute('aria-disabled'); b.textContent=ok; } }; tick(); } /* 되돌릴 수 없는 일괄 처리: 확인 버튼을 잠깐 잠근다(카페 11-19) */ fin(); }
/* 길게 진행(플레이테스트 3: 시즌 한 번에 시리즈 단위 70번 클릭): 1주일 · 한 달 · 다음 주요 일정 전날까지. 중요한 소식·결정이 생기면 그 전에 멈춘다 */
function advKeyList(){ const c=G.cal||{}, d=G.day, y=G.year, L=[]; const add=(n,t)=>{ if(Number.isFinite(n)&&n-1>d&&!L.some(x=>x[0]===n))L.push([n,t]); };
  try{ add(tradeDL(),'트레이드 마감'); }catch(e){} add(c.end,'정규시즌 종료'); add(c.draft,'신인 드래프트'); add(G.fa&&!G.fa.closed&&Number.isFinite(G.fa.openDay)?G.fa.openDay:KD(11,6),'FA 시장 개장'); add(c.camp>d+1?c.camp:dnum(y+1,1,25),'스프링캠프'); add(c.open,'개막');
  return L.sort((a,b)=>a[0]-b[0]); }
function advMoreRender(){ return mvRun(advMoreRenderMv); }
function advMoreRenderMv(){ let el=document.getElementById('cfm'); if(!el){ el=document.createElement('div'); el.id='cfm'; document.body.appendChild(el); } if(!UI.advMore){ const was=!!el.querySelector('[role="dialog"]'); el.innerHTML=''; if(was)cfmFocusBack(); return; } const fin=cfmFocusIn(el);
  const K=advKeyList(), m1=G.day+30; const row=(a,v,t,s)=>`<button class="btn block advm-b" data-a="${a}" data-v="${v}"><b>${esc(t)}</b><span class="small muted">${esc(s)}</span></button>`;
  el.innerHTML=`<div class="cfm-w" data-a="advMoreX"><div class="cfm advm" role="dialog" aria-modal="true" aria-labelledby="advm-t" tabindex="-1" data-stop="1"><div class="cfm-h"><span>진행</span><span>${dsh(G.day)}</span></div><h3 id="advm-t">어디까지 진행할까요?</h3><p class="small muted">예약한 관전 경기는 경기 전에 엽니다.</p>${advSpeedControl()}<button class="btn small" data-a="advEssential" aria-pressed="${G.cfg?.advEssential===true}">꼭 필요한 결정에서만 멈춤 ${G.cfg?.advEssential===true?'켜짐':'꺼짐'}</button><div class="advm-l">${row('advPick','week','1주일',`${dmd(G.day+7)}까지`)}${row('advPick','mon','한 달',`${dmd(m1)}까지`)}${!(G.fa?.y0===G.year&&G.day>=G.fa.openDay-1)?row('advPick','fa','FA 시장 개장 전까지','포스트시즌 포함'):''}${K.filter(([,t])=>t!=='FA 시장 개장').slice(0,4).map(([n,t])=>row('advPick','key:'+n,`${t} 전날까지`,`${dmd(n-1)} · ${n-G.day-1}일`)).join('')}</div><div class="cfm-b"><button class="btn" data-a="advMoreX">취소</button></div></div></div>`; fin(); }
A.advSpeed=advSpeedSet;
A.advEssential=function(){ G.cfg=G.cfg||{}; G.cfg.advEssential=G.cfg.advEssential!==true; save(); advMoreRender(); };
A.advMore=function(){ if(UI.advRun||!G||G.unemp)return; UI.cfm=null; UI.advMore=true; advMoreRender(); };
A.advMoreX=function(v,el,e){ if(e&&e.target&&e.target.closest&&e.target.closest('[data-stop]')&&!(el&&el.matches&&el.matches('button')))return; UI.advMore=false; advMoreRender(); };
/* 진행 ▾ > 멈춤 조건: 설정 화면의 '진행 멈춤' 칸으로 바로 간다 */
A.stopCfg=function(){ closeSheets(); UI.it=Object.assign(UI.it||{},{setg:'run'}); /* 휴대폰 게임 설정 안쪽 탭: 진행 멈춤은 '진행' 탭 */ A.go('cfg:set'); const c=document.getElementById('stopCard'); if(c)try{ c.scrollIntoView({block:'start'}); }catch(e){} };
A.advPick=function(v){ UI.advMore=false; advMoreRender(); v=String(v); if(v==='week')return G.cfg?.advEssential!==true?A.adv('week'):A.advTo(G.day+7); if(v==='mon')return A.advTo(G.day+30); if(v==='fa')return A.advTo('fa'); if(v.startsWith('key:'))return A.advTo(+v.slice(4)-1); };
/* 결재창 감싸기: GUARD[k]가 있는 액션 A[k]는 결재 문서를 먼저 띄우고, 결재(cfmOk) 뒤 _cfmPass로 원래 동작을 한다.
   파일 순서와 상관없이 적용된다: 여기(41)에서 한 번, 모든 화면 파일을 읽은 뒤(99_boot guardAll) 한 번, 클릭·키 디스패치 때마다 한 번 더 확인한다.
   그래서 41보다 뒤 파일에서 정의한 액션(응원단 crewFire, 자매결연 sisEnd, 코치 연수 coachStudySend, 아카데미 acadUp)도 손으로 GUARD를 부르지 않는다.
   감싼 함수에는 _gw 표시가 붙어 두 번 감싸지 않는다(텔레메트리 teleActWrap은 이 표시를 물려받는다). */
function guardWrap(k){ const f=A[k]; if(typeof f!=='function'||f._gw||!GUARD[k])return; const w=function(v,el,e){ if(UI._cfmPass)return f.call(A,v,el,e); let d=null; try{ d=mvRun(()=>GUARD[k](v,el)); }catch(err){ d=null; } if(!d)return f.call(A,v,el,e); UI.cfm={k,v,doc:d}; cfmRender(); }; w._gw=1; A[k]=w; }
function guardAll(){ for(const k of Object.keys(GUARD))guardWrap(k); }
guardAll();
A.advSpace=function(v){ setTimeout(()=>{ A.adv(v); },0); }; /* 진행 확인 뒤 실제 진행은 버튼과 같은 경로(외국인 자리 결재 등)를 거친다 */
function saveConfirm(doc,run){
  UI.cfm={doc:{head:'저장',primaryNo:true,...doc},run};
  cfmRender();
}
A.cfmNo=function(){ const c=UI.cfm; UI.cfm=null; cfmRender(); if(c&&c.doc&&c.doc.noGo)c.doc.noGo(); };
A.cfmOk=function(){ const c=UI.cfm; if(!c)return; UI.cfm=null; cfmRender(); if(c.run)return c.run();
  if(c.doc.checkBuild&&!c.doc.checkBuild()){ render(); toast('공사 조건이나 예산이 바뀌었습니다. 다시 확인해 주세요.'); return; }
  if(c.doc.onOk)c.doc.onOk(); const n0=c.doc.chk?c.doc.chk():null; UI._cfmWhy=null; UI._cfmPass=c.doc; const s0=G.mailSeq||0; try{ A[c.k](c.v); }finally{ UI._cfmPass=false; }
  if(c.doc.noMail){ save(); return; } const done=c.doc.chk?c.doc.chk()>n0:true; const B=cfmBundle(s0);
  const m=mail('운영팀',`결재 ${done?'완료':'(불발)'}: ${c.doc.subj}`,c.doc.lines.filter(Boolean).join('\n')+(c.doc.chk&&!done?`\n\n${UI._cfmWhy||'상대 구단이 받아들이지 않아 성사되지 않았습니다.'}`:'')+B.txt,{kind:'결재',acts:B.acts}); m.read=!B.n; save(); };
/* 결재 한 번으로 여러 부서가 따로 보낸 소식(선임 안내·사단 합류·인기 상승 등)은 결재 완료 소식 하나로 묶는다.
   답이 필요한 소식(인터뷰 요청·중요 표시)은 따로 두고, 묶은 소식에 한 줄로 알린다 */
function cfmBundle(s0){ const nw=(G.mail||[]).filter(m=>+String(m.id).slice(1)>s0); const keep=nw.filter(m=>m.imp||/^\[인터뷰 요청\]/.test(m.subj)), mv=nw.filter(m=>!keep.includes(m));
  if(!nw.length)return {txt:'',acts:[],n:0}; const ids=new Set(mv.map(m=>m.id)); G.mail=G.mail.filter(m=>!ids.has(m.id)); G.stops=(G.stops||[]).filter(m=>!ids.has(m.id));
  const acts=[]; for(const m of mv)for(const x of (m.acts||[]))if(!acts.some(y=>y.l===x.l))acts.push(x);
  // Celebration popups became inbox reports. A one-line summary lost their grade and every fan reaction.
  const brief=m=>m.kind==='기록'&&m.from==='홍보팀'&&m.subj?.startsWith('[반응] ')?m.body:m.body.split('\n')[0];
  const L=mv.map(m=>`- ${m.from}: ${brief(m)}`).concat(keep.map(m=>`- ${m.from}: ${/인터뷰/.test(m.subj)?'인터뷰 답변이 필요합니다':m.subj} (소식함에 따로 있음)`));
  return {txt:'\n\n'+L.join('\n'),acts:acts.slice(0,3),n:mv.length+keep.length}; }
/* Phone back button (cafe 449, owner 11-26): the page keeps one guard history entry (pushed after the first user gesture so browsers do not skip it).
   Back pops the guard -> run the in-game back (same as Esc: close sheet/meeting/negotiation; else the header ‹ history), then push the guard again.
   With nothing left to go back to, a toast asks for one more press, and that press leaves the page. The cast view keeps its own entry on top of the guard. */
function foGuardPush(){ try{ if(!(history.state&&history.state.foGuard))history.pushState({...(history.state||{}),foGuard:1},''); }catch(e){} }
function foBackSig(){
  return JSON.stringify([UI.tcPhone,UI.gpMenu,!!UI.gpTacOpen,UI.sheet,UI.person,!!UI.meet,!!UI.negWin,!!UI.ngt,
    !!UI.cfm,!!UI.gmIv,!!UI.matchPreview,!!UI.cast,!!UI.advMore,!!UI.fmKeys,!!UI.menu,UI.game,!!UI.posSheet,UI._detailKey,
    UI.tab,UI.navI,UI.sub?.[UI.tab],document.querySelectorAll('#sheet .sheet,#sheet .cast,.rv-w').length]);
}
// Both the phone chevron and the system gesture close just the top layer.
// Only popstate handles the explicit second press to exit at the root.
function foAppBack(){
  if(!G||UI.title)return false;
  if(foBackground.closePreview()||tipHide())return true;
  const before=foBackSig();
  const escape=new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true});
  if(!document.dispatchEvent(escape)||foBackSig()!==before)return true;
  if(document.querySelector('#cfm [role="dialog"],#sheet .sheet,#sheet .cast,.rv-w'))return true;
  if(!fmOn()){
    if(UI.tab==='inbox'&&!ibWide()&&UI.ibOpen!=null){ A.ibBack(); return true; }
    if(UI.tab==='roster'&&document.querySelector('#app .trimc')){ A.trimClose(); return true; }
  }
  if(fmBackOn()){ A.fmBack(); return true; }
  if(!fmOn()&&UI.tab!=='home'){
    // A direct link may be the only entry. Don't put it back on the stack.
    UI.navH=[]; UI.navI=-1; A.tab('home'); return true;
  }
  return false;
}
window.addEventListener('pointerdown',()=>{ if(G&&!UI.title){ UI.backExit=0; foGuardPush(); } },{capture:true});
window.addEventListener('popstate',()=>{ try{ if(UI._castPop){ UI._castPop=0; if(G&&!UI.title)foGuardPush(); return; } /* the cast view popped its own entry (castView 'field'), not the user */
  // A real back also dispatches Escape below. Consume a pending edit exactly once.
  const pending=G&&!UI.title&&typeof scDraftCurrent==='function'&&scDraftCurrent();
  if(pending){ UI.backExit=0; foGuardPush(); scDraftBack(pending); return; }
  if(history.state&&history.state.foGuard){ if(UI.cast&&(UI.cast.view||'field')!=='field')A.castView('field',true); return; } /* 중계 기록·선수단 화면에서 휴대폰 뒤로 가기: 경기 화면으로(사용자 11-17) */
  if(!G||UI.title)return; if(foAppBack()){ UI.backExit=0; foGuardPush(); return; }
  if(UI.backExit&&Date.now()-UI.backExit<2500){ UI.backExit=0; history.back(); return; } UI.backExit=Date.now(); toast('한 번 더 누르면 게임을 닫습니다'); foGuardPush(); }catch(e){} });
document.addEventListener('keydown',e=>{if(!UI.advRun)return;e.stopImmediatePropagation();if(e.key==='Escape'||e.key===' '){e.preventDefault();if(!e.repeat)A.advStop();}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(UI.advRun.worker){ UI.advRun.flush=true; A.advStop(); }else saveNow();}},true);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');
  if(!el){
    const card=e.target.closest('[data-continue-slot]');
    if(card&&!e.target.closest('button,summary,input,select,textarea,a'))A.slotContinue(card.dataset.continueSlot);
    return;
  }
  const a=el.dataset.a;
  if(UI.advRun&&a!=='adv'&&a!=='advStop'){e.preventDefault(); const now=Date.now(); if(!(UI._advTapT>now-1500)){ UI._advTapT=now; toast(`${dmd(G.day)} 날짜를 진행하는 중이라 다른 버튼은 멈춘 뒤에 됩니다. 위의 "진행 멈추기"를 누르세요.`); } return;} /* 진행 중 누른 버튼이 말없이 무시돼 고장처럼 보였다(제보 11-15) */
  if(e.target.closest('.trait-preview'))return;
  { const mm=e.target.closest('.mmenu'); if(mm&&el!==mm&&el.contains(mm))return; } /* 12-20: a ⋯ inside a clickable row opens its menu, not the row */
  if(a==='start'&&el.matches('.tmk.open')&&!e.target.closest('.tp-h'))return;
  /* 값을 고르는 칸(선택 상자·슬라이더·파일·글상자)은 클릭이 아니라 아래 change/input 처리(selApply)가 맡는다. 클릭 쪽은 태그로만 거른다.
     (예전 이름 목록 19개는 이제 optRow 버튼(data-a="opt")으로 바뀌었거나 슬라이더·파일 칸이라 이 줄과 같은 일을 했다) */
  if(el.matches('select,input[type=range],input[type=file],textarea'))return;
  if(a==='closeSheet'){ if(e.target.closest('.x')||e.target.closest('button[data-a="closeSheet"]')||!e.target.closest('[data-stop]')){ if(UI.castRet&&!UI.castRet.parked&&UI.sheet!=null&&typeof A.detailBack==='function'){ A.detailBack(); return; } /* owner 12-02: closing a player opened from the broadcast goes back to the paused game */ /* 시트 안의 '닫기' 버튼도 닫는다(바깥 여백·× 말고) */ if(closeTop())return; const back=UI.sheet!=null&&UI.castRet&&!UI.castRet.parked&&UI.castRet; closeSheets(); if(back){ UI.cast=back; back.play=!!back.wasPlay&&back.k<G.games[back.g].pbp.length; renderSheet(); } /* 선수 창을 열기 전 재생 상태로 돌아간다(×·뒤로·Esc 같게, 검수 11-07) */ } return; }
  /* 연속 터치 보호: 방금 누른 자리(30px 안)에 0.4초 안에 다른 내용의 버튼이 새로 그려졌는데 또 눌리면 무시한다.
     예) 인터뷰 답을 누르고 손가락을 한 번 더 대면 다음 질문의 같은 자리 답이 나가던 문제(커뮤니티 제보 2026-10-31). 같은 버튼(＋/− 등)의 빠른 연타는 그대로 */
  { const now=performance.now(), L=UI._clk, sig=a+'|'+(el.dataset.v||'')+'|'+(el.textContent||'').trim().slice(0,40);
    const navigation=['ovgmTab','ovgmOpen','ovgmLeaguePage','ovgmPos','ovgmWinterFilter','ovgmFortyFilter','ovgmPickLeague','ovgmPickClub','ovgmTask','ovgmRole','ovgmDTab','ovgmTrading','ovgmAdjustTrade','ovClubTab',
      'hsalOpen','hsalLegend','hsalShow','hsalGroup','hsalPage','hsalClear','hsalFind','hsoGo','amDesk','amArea','amTrendSpan','amPick','amPathKind','amPathPage','amInning','amMatchKind','amMatchPick','amInviteGo','phoneBack','invSel','invPreview','secgo','secfold','secfoldm','ovGo', /* 12-04: shell tab row and its ▾ menus are navigation; a quick second tab tap was dropped */'ovlClub','ovlPlayer','ovlPerson','ovClubKind','publicRosterMode','publicRosterSort','lrec','stxSort','lsort','injSort','rseSort','ulDsSort','rcolPick','advStop','tab','sub','go','retiredGo','trophyGo','retT','atT','itab','ovsPick','ovsList','ovsFlt','ovsBulkOpen','ovsBulkClose','ovsBulkTog','ovsCenter','protOpt','cpPos','peopleStep','relGo','pgGo','ptab','cardFlip','cardNext','cardPrev','cardHome','stopTg','advAskTog','crole','csort','coachSlot','coachFind','smkGo','smkK','smkSrc','findPos','findTeam','findSort','tside','tpool','tsideGo','dpick','jumpTo','tradePick','tradeReview','tpartner','tradeGm','toTrade','toTradeGive','networkOpen','networkPerson','networkRecruit','networkFilter','networkSearch','networkReset','networkPage','coachStudyOpen','coachStudyProgram','coachStudyFocus','relBulkMode','relBulkToggle','relBulkAll','relBulkClear','relBulkTopic','freePage','freeSort','freeReset','fbarTog','fbarReset','fbqClear','freeOpt','gpTap','gpSplit','gpSort', /* The original and its follow-up share a link position. Replies remain guarded. */'galJump','galArticle','galHub','galMoment',
      /* A report can place the series link under the preceding mail row.
         These only navigate. Delivery settings and submissions stay guarded. */
      'fanMapR','fanLeague','gpBriefInbox','gpMatchup','gpPrepOpen','gpPanel','gpTab','gpSituation','gpAnalyze','gpLibrary','gpDetailed','gpReviewBox'].includes(a);
    // The view switch may appear directly under the report's discussion button.
    // Only navigation is exempt. Answers, visits and requests stay guarded.
    const topicNav=a==='meetDo'&&/^(?:desk:(mode|go|drill):|room:choose$)/.test(el.dataset.v||'');
    if(!navigation&&!topicNav&&L&&now-L.t<400&&Math.hypot((e.clientX||0)-L.x,(e.clientY||0)-L.y)<30&&L.r!==UI._rN&&L.sig!==sig){ e.preventDefault(); return; }
    UI._clk={t:now,x:e.clientX||0,y:e.clientY||0,r:UI._rN,sig}; }
  if(A[a]){ e.preventDefault(); guardWrap(a); UI._tapAnchor=tapAnchor(el); const rN0=UI._rN; try{ A[a](el.dataset.v,el,e); }finally{ UI._tapAnchor=null; if(UI._rN===rN0)try{ metaSync(); }catch(e){} } } /* 이 클릭으로 이미 다시 그렸으면 상단 칩(예산 계산)을 또 만들지 않는다(성능 11-18) */ /* 다시 그린 뒤 누른 버튼 위치 유지(52_reading_state) */
});
/* 선택 상자 대신 버튼 줄(optRow): 버튼을 누르면 같은 값을 고른 것처럼 아래 change 처리를 그대로 탄다 */
function optRow(a,cur,opts,x,cls){ return `<span class="chips optrow${cls?' '+cls:''}" role="group">${opts.map(([v,l])=>`<button type="button" data-a="opt" data-k="${a}"${x!=null?` data-x="${x}"`:''} data-v="${esc(String(v))}" class="${String(cur)===String(v)?'on':''}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</span>`; }
A.opt=(v,el,e)=>selApply({dataset:{a:el.dataset.k,v:el.dataset.x},value:v,tagName:'SELECT',files:null},e);
/* owner 12-13 (mobile-fix 10): iOS reopens a <select>'s picker whenever script focuses it (focus restored after a re-render: 외국인 보기, FA 보기,
   1군/2군, trade filters, stats season). On touch / coarse-pointer devices script never focuses a select; a finger tap still does. */
function touchUi(){ try{ return typeof matchMedia==='function'&&(matchMedia('(pointer:coarse)').matches||matchMedia('(hover:none)').matches); }catch(_){ return false; } }
if(typeof HTMLSelectElement!=='undefined'){ const f0=HTMLSelectElement.prototype.focus; HTMLSelectElement.prototype.focus=function(...a){ if(touchUi())return; return f0.apply(this,a); }; }
if(typeof document!=='undefined')document.addEventListener('change',e=>{ const t=e.target; if(t&&t.tagName==='SELECT'&&touchUi())setTimeout(()=>{ if(document.activeElement===t)t.blur(); },0); },true); /* and a changed select lets go of focus, so nothing can reopen it */
document.addEventListener('change',e=>{ const el=e.target.closest('[data-a]'); if(!el||UI.advRun?.fast)return; const sel=el.tagName==='SELECT'&&document.activeElement===el, k=el.dataset.a, v=el.dataset.v; selApply(el,e); if(sel&&!el.isConnected){ const n=[...document.querySelectorAll('select[data-a]')].find(x=>x.dataset.a===k&&x.dataset.v===v); if(n)try{ n.focus({preventScroll:true}); }catch(_){} } }); /* cafe 12-02: a select that re-renders keeps focus, so arrow keys step through its options (coach roles etc.) */
/* change 처리 이름 중 A 액션과 같은 이름(castSeek·analysisY·mkt·offA·extA·fdPol·fdLogT·troF·admSort·dsAx 등)이 있어도 겹쳐 실행되지 않는다:
   클릭 디스패치는 위에서 선택 상자·슬라이더·파일·글상자를 건너뛰고, 버튼(data-a)은 change를 내지 않는다. optRow 버튼은 data-a="opt"라 클릭만 탄다.
   evPick·start처럼 change 분기가 없는 이름은 여기서 아무것도 하지 않는다. troF·admSort는 SELECT일 때만 받는다 */
function selApply(el,e){ const a=el.dataset.a;
  if(a&&a.startsWith('lad')&&(el.tagName==='SELECT'||el.tagName==='INPUT')&&A[a]){A[a](el.value,el,e);return;}
  if(a&&/^ul[A-Z]/.test(a)&&el.tagName==='SELECT'&&A[a]){A[a](el.value,el,e);return;} /* 유저 래더 덱 고치기(src/ui/uladder) */
  if((a==='admSort'||a==='pixVer'||a==='fanLeagueYear'||a==='fanMapT'||a==='ggYear'||a==='flhY')&&el.tagName==='SELECT'&&A[a]){A[a](el.value,el,e);return;}
  if((a==='troF'||a==='stalkT'||a==='mvF'||a==='amF'||['hsalYear','hsalSort','amArea','amPick','amKind','amPathYear','amMatchPick','amTrendArea','hsoCoach','hsoPro','hsoStudent','hsoSeries','hsoPledgePro','hsrPlayer','hsrClub'].includes(a)||a==='hsdF'||a==='hsqFo'||a==='hsqGF'||a==='hsfPlanM'||a==='hs3Task'||a==='mfFrom'||a==='secsel')&&el.tagName==='SELECT'&&A[a]){A[a](el.value,el,e);return;} /* 받은 트레이드 제안 세부 필터(권한 탭) */ /* 프런트컵 관리자 접수 목록 정렬·검색 */ /* 단장 대전 구단 만들기(src/ui/ladder) */
  if((a==='tcashR'||a==='tcashN')&&el.tagName==='INPUT'){ const lo=+el.min, hi=+el.max, v=a==='tcashN'?Math.round((+el.value||0)*10)*10:Math.round(+el.value||0); A.tcash(clamp(v,lo*(a==='tcashN'?100:1),hi*(a==='tcashN'?100:1))); return; } /* cafe 12-05 (날두날두맥도날두): trade cash by bar or typed amount in 0.1억 steps */
  if(a==='playerTab'){A.ptab(el.value);return;}
  if(a==='psY'){UI.psY=+el.value;UI.psSel=null;render();return;}
  if(a==='personalTarget'||a==='personalGmTarget'){UI[a]=+el.value;render();return;}
  if(el.tagName==='SELECT'&&['crole','csort','coachSlot','findPos','tpartner','tcash','tseg','tsort','fanRetro'].includes(a)){if(A[a])A[a](el.value,el,e);return;}
  if(a==='ffpos'){ UI.ff=Object.assign({t:'yb',r:'all',s:'rk'},UI.ff||{}); UI.ff.pp=el.value; render(); return; }
  if(a==='intlFocus'){ setIntlFocus(el.dataset.r,el.value); save(); render(); return; }
  if(a==='obsPos'){ UI.obsPos=el.value; UI.obsSel=null; obsPickReset(); render(); return; }
  if(a==='agcF'){ UI.agcF=Object.assign({},UI.agcF||{},{[el.dataset.k]:el.value}); render(); return; } /* agency client filters (cafe 12-12) */
  if(a==='scgSet'){ scgSet(el.dataset.k,el.value); save(); render(); return; }
  if(a==='sbRole'||a==='sbWhere'){ A[a](el.dataset.v,el.value); return; } /* 스카우트 배치판 */
  if(a==='rfQ'){ UI.rfQ=UI.rfQ||{}; UI.rfQ[el.dataset.v]=el.value; render(); return; } /* 스카우트 직접 요청 고르기 */
  if(a==='rfSrc'){ UI.rfSrc=el.value; render(); return; } /* 영입 집중 출처 필터 */
  if(a==='rfF'){ const k=el.dataset.v; rfSet(k,k==='open'||k==='aq'?(el.checked?1:0):el.value); save(); render(); return; } /* 영입 집중 필터: 바꾸면 바로 적용(owner 12-01) */
  if(a==='coachMoveAsk'){ UI.cmv=el.value?{k:el.dataset.v,to:el.value}:null; render(); return; } /* 코치 보직 변경 제안 */
  if(a==='scgdSet'){ scgdSet(el.dataset.k,el.value); save(); render(); return; } /* 국내 스카우트 센터 */ /* 스카우트 센터 목표(owner 11-30) */
  if(a==='castSeek'){A.castSeek(el.value);return;}
  if(a==='analysisY'){ A.analysisY(el.value); return; }
  if(a==='svPick'&&el.tagName==='SELECT'){ savantReport.pick(el.dataset.v,el.value); return; }
  if(a==='deskPlayer'&&el.tagName==='SELECT'){ if(el.value&&UI.meet?.panel===el.dataset.v)A.meetDo('desk:'+el.dataset.v+':'+el.value); return; }
  if(a==='roomPlayer'&&el.tagName==='SELECT'){ if(el.value&&UI.meet?.room?.choose)A.meetDo('room:pick:'+el.value); return; }
  if(a==='tsel'||a==='mkt')A[a](el.dataset.v,el,e);
  if(a==='lfTeam'){UI.lf.team=el.value;render();}
  if(a==='anaRole'){ setAnaRole(el.dataset.v,el.value); save(); render(); return; }
  if(a==='recF'){ UI.rec=Object.assign({k:'SS',type:'now',age:'',sal:''},UI.rec||{}); UI.rec[el.dataset.v]=el.value; UI._rec=null; render(); }
  if(a==='findTeam'){UI.findTeam=el.value;render();}
  if(a==='findSort'){UI.findSort=el.value;render();}
  if(a==='stxSelect'){
    const key=el.dataset.k;
    if(key==='year')UI.stx={...UI.stx,y:+el.value,team:'all'};
    if(key==='league')UI.stx={...UI.stx,lvl:el.value,team:'all'};
    if(key==='team'||key==='side'||key==='dpos')UI.stx={...UI.stx,[key]:el.value};
    render();
  }
  if(a==='lrfT'){UI.lrf=Object.assign({q:true,t:'all'},UI.lrf,{t:el.value});render();}
  if(a==='impFile'){ const f=el.files&&el.files[0]; if(f){ const to={title:!!UI.title,slot:curSlot(),g:G,rev:SLOT_REV,j:G?prepG():null}; /* 파일 읽기를 시작한 게임·진행에만 가져온다 */ const r=new FileReader(); r.onload=()=>importText(String(r.result).trim(),to);r.onerror=()=>{UI.impMsg='파일을 읽지 못했습니다. 다시 선택해 주세요.';render();};r.readAsText(f); } }
  if(a==='blkWant'){ const p=G.players[+el.dataset.v]; if(p){p.lw=el.value; save(); render();} }
  if(a==='sAssign'){ const [r,k]=el.value.split(':'); const s0=(G.scouts||[]).find(x=>x.id===el.dataset.v), was=s0?(s0.role||'am')+':'+s0.region:''; assignScout(el.dataset.v,r,k);
    try{ if(s0&&r==='intl'&&s0.role==='intl'&&was!==s0.role+':'+s0.region&&s0.half==null){ const lg=sbLg(s0); if(lg&&WK_HALF[lg])sbAssign(s0.id,'intl',typeof scoutChiefUs==='function'?scoutChiefUs(s0):lg+':E'); } }catch(e){} /* a scout newly sent to a US league must get an East/West side (no side = both sides at full value); legacy scouts that did not move keep theirs */
    save(); render(); }
  if(a==='rosterTeam'){UI.rosterTeam=+el.value;render();window.scrollTo(0,0);}
  if(a==='fdPol'){ A.fdPol(el.value); }
  if(a==='fdSsel'){ UI.fdS=el.value; UI.fdD=0; UI.fdMore=60; render(); }
  if(a==='fdLogT'){ UI.fdLogT=el.value; render(); }
  if(a==='fdAge'){ UI[el.dataset.v==='1'?'fdA1':'fdA0']=+el.value; UI.fdMore=60; render(); }
  if(a==='ppRep'||a==='ppPid'){ UI.pp=UI.pp||{}; if(a==='ppRep')UI.pp.rep=el.value; else UI.pp.pid=el.value; UI.ppMsg=''; render(); }
  if(a==='lfSort'){UI.lf.sort=el.value;render();}
  if(a==='dsAx'){ UI.dsAx=el.value||null; if(el.value){ UI.dsX=null; UI.dsYk=null; } render(); }
  if(a==='dsX'||a==='dsYk'){ UI[a]=el.value; render(); }
  if(a==='dsPos'){ UI.dsPos=el.value||null; UI.dsSel=null; render(); }
  if(a==='dsMinS'){ UI.dsMin=+el.value; render(); }
  if(a==='tdT'){ UI.tdT=+el.value; render(); }
  if(a==='dmemo'){ dmemoOf(+el.dataset.v).t=el.value.slice(0,40); save(); }
  if(a==='drd'){ dmemoOf(+el.dataset.v).rd=+el.value; save(); render(); }
  if(a==='findName'||a==='findAge'||a==='findSal'||a==='findMil'||a==='findBlk'||a==='findNT'||a==='cLvl'||a==='cSea'||a==='bxY'||a==='bxSide'){ UI[a]=el.value; render(); }
  if(a==='slotMemo'){ const m=meta(); const n=+el.dataset.v; if(m.slots[n]){ m.slots[n].memo=el.value.slice(0,30); if(!setMeta(m)){ UI.slotMsg='저장 공간이 가득 차 메모를 저장하지 못했습니다. 안 쓰는 슬롯을 지운 뒤 다시 적어 주세요.'; render(); } } } } /* 공간이 차면 메모 쓰기도 실패해 예전 메모가 남던 것(커뮤니티 11-12) */
document.addEventListener('input',e=>{ const el=e.target.closest('[data-a]'); if(!el)return;
  if(el.dataset.a==='svSearch'){ savantReport.search(el); return; }
  if(el.dataset.a==='offA')A.offA(el.dataset.v,el);
  if(el.dataset.a==='extA')A.extA(el.dataset.v,el);
  if(el.dataset.a==='tcashR'){ const v=+el.value, n=document.querySelector('input[data-a=tcashN]'), l=document.getElementById('tcashL'); if(n)n.value=v/100; if(l)l.textContent=v>0?'주기':v<0?'받기':''; }
  if(el.dataset.a==='mkt'){
    const o=document.getElementById('mktv'),note=document.getElementById('mktimpact'),amount=+el.value;
    if(o)o.textContent=money(amount);
    if(note)note.innerHTML=marketingPreview(marketingPlan(amount===G.marketing?amount+(amount>=6000?-100:100):amount));
  } });
/* owner 12-04 예산 조정 ▾ panel (38_finance_tab b3PopHtml): one pool split 연봉 | 영입 | 운영 in 1% steps. Drag or arrow keys only preview (G untouched, no page render);
   확인 applies once through b3SplitSet; 취소, Esc or a click outside discards */
let _b3drag=null, _b3pv=null; /* _b3pv: pending preview of the open panel {bar,d,p,o,hit} (p = 연봉 share, o = 운영 share of the pool) */
// The popup and its drag handlers run outside the normal render pass.
function b3BarPaint(bar,d,p,o,hit){ return mvRun(()=>b3BarPaintView(bar,d,p,o,hit)); }
function b3BarPaintView(bar,d,p,o,hit){ const s=b3BarState(d,p,o,hit), q=k=>bar.querySelector(k), pc=v=>clamp(v,0,100).toFixed(2)+'%', T=Math.max(1,d.pool), on=d.pool>0;
  q('.b3-p').style.width=pc(s.x1); const bs=q('.b3-s'); bs.style.left=pc(s.x1); bs.style.width=pc(s.x2-s.x1); const bo=q('.b3-o'); bo.style.left=pc(s.x2); bo.style.right='0';
  const za=q('.b3no-a'), zb=q('.b3no-b'), A0=100-d.oHi/T*100, B0=100-d.oLo/T*100; /* right handle cannot go left of A0 (owner cap) nor right of B0 */
  za.style.left='0'; za.style.width=pc(on?A0:0); za.style.display=on&&A0>.2?'':'none'; zb.style.left=pc(B0); zb.style.right='0'; zb.style.display=on&&B0<99.8?'':'none';
  const L=b3BarRange(d,'l',p,o), R=b3BarRange(d,'r',p,o), hl=q('.b3h-l'), hr=q('.b3h-r'), P=v=>Math.round(v/T*100);
  const hs=(h,x,ok,mn,mx,now,txt)=>{ h.style.left=pc(x); h.classList.toggle('off',!ok); h.setAttribute('tabindex',ok?'0':'-1'); if(ok)h.removeAttribute('aria-disabled'); else h.setAttribute('aria-disabled','true'); h.setAttribute('aria-valuemin',mn); h.setAttribute('aria-valuemax',mx); h.setAttribute('aria-valuenow',now); h.setAttribute('aria-valuetext',txt); };
  bar.classList.toggle('b3ov',on&&(s.x2-s.x1)/100*(q('.b3track').offsetWidth||300)<20); /* cafe 12-07: handles on top of each other are drawn side by side (연봉 left, 운영 right) so each can be grabbed */
  hs(hl,s.x1,on&&L[1]>L[0],0,P(L[1]),P(p),s.lt); hs(hr,s.x2,on&&R[1]>R[0],P(d.pool-R[1]),P(d.pool-R[0]),P(d.pool-o),s.rt); /* values are bar positions in %: right handle right = less 운영 */
  const set=(k,v)=>{ const e=q(`[data-b3="${k}"]`); if(e)e.textContent=v; };
  set('pp',s.pp+'%'); set('ps',s.ps+'%'); set('po',s.po+'%'); for(const k of ['p','s','o']){ set('a'+k,s.a[k]); set('l'+k,s.l[k]); } set('hint',s.hint); set('chg',s.chg); set('cap',s.cap);
  const left={p:p-d.p,s:d.pool-p-o-d.s,o:o-d.o};
  for(const k of ['p','s','o'])q('[data-b3="l'+k+'"]').classList.toggle('bad',d.L[k]+left[k]<0);
  if(q('.fin-cover')){
    const gap=b3BarGap(d,p,o), btn=q('[data-b3pop="fill"]');
    set('gap',gap?'합계 '+money(gap)+' 부족':'부족한 예산 없음');
    if(btn){
      const fill=b3CoverSplit(d);
      btn.textContent=p===fill.p&&o===fill.o?'되돌리기':fill.rest?'가능한 만큼 채우기':'부족분 맞추기';
    }
  }
}
/* a bar position (% of the pool, snapped to whole %) to the wanted share of the dragged handle */
function b3BarAt(d,k,pct){ const a=clamp(Math.round(pct),0,100), T=d.pool; return k==='l'?Math.round(T*a/100):T-Math.round(T*a/100); }
/* k 'l': wanted 연봉 share, k 'r': wanted 운영 share (may push the 연봉 handle, b3BarMove) */
function b3PvSet(k,v){ const P=_b3pv; if(!P)return; const m=b3BarMove(P.d,k,P.p,P.o,v), hit=m.hit; P.p=m.p; P.o=m.o; P.hit=hit; b3BarPaint(P.bar,P.d,P.p,P.o,hit); P.bar.classList.toggle('b3act-l',k==='l'); P.bar.classList.toggle('b3act-r',k==='r'); }
function b3PopOff(e){ const t=e.target; if(t&&t.closest&&(t.closest('.b3pop')||t.closest('.b3adj')||t.closest('.tip,.gtip,[role="tooltip"]')))return; b3PopClose(); }
function b3PopClose(){ document.querySelectorAll('.b3pop').forEach(p=>p.remove()); _b3pv=null; _b3drag=null; document.querySelectorAll('.b3adj[aria-expanded="true"]').forEach(b=>b.setAttribute('aria-expanded','false'));
  removeEventListener('pointerdown',b3PopOff,true); removeEventListener('scroll',b3PopOff,true); }
function b3PopOpen(btn){ b3PopClose(); try{ secMenuClose(); }catch(e){} if(!btn)return;
  const shift=Number(btn.dataset.b3Shift||0), d=b3BarData();
  if(!d)return;
  if(!Number.isSafeInteger(shift)||shift>d.s||-shift>d.p){ toast('예산이 바뀌었습니다. 남은 금액을 다시 확인하세요.'); return; }
  const w=document.createElement('div');
  w.innerHTML=mvRun(()=>b3PopHtml(d,!!shift));
  const p=w.firstElementChild, bar=p.querySelector('.b3bar');
  document.body.append(p);
  _b3pv={bar,d,p:d.p+shift,o:d.o,hit:null,tid:G.user,y:sponSeason()};
  b3BarPaint(bar,d,d.p+shift,d.o,null);
  const r0=btn.getBoundingClientRect(), Z=+(document.documentElement.style.zoom||1)||1, VW=innerWidth/Z, VH=innerHeight/Z, r={right:r0.right/Z,top:r0.top/Z,bottom:r0.bottom/Z}; /* cafe 12-05 (마스터쉐프): big screens zoom the page (appZoom), so fixed boxes are placed in zoomed px */ if(innerWidth<700){ p.style.left='8px'; p.style.right='8px'; p.style.width='auto'; } else { const pw=p.offsetWidth; p.style.left=Math.max(8,Math.min(r.right-pw,VW-pw-8))+'px'; }
  // The three mobile rows make the button sit halfway down the screen.
  // Center once so dragging a handle never shifts it when the hint wraps.
  const h=p.offsetHeight, below=r.bottom+4, up=r.top-4-h;
  const top=innerWidth<700?Math.max(8,(VH-h)/2):
    below+h<=VH-8||up<8?Math.max(8,Math.min(below,VH-h-8)):up;
  p.style.top=Math.round(top)+'px';
  btn.setAttribute('aria-expanded','true'); const f=p.querySelector('.b3h:not(.off)')||p.querySelector('[data-b3pop="cancel"]'); if(f)f.focus({preventScroll:true});
  setTimeout(()=>{ if(!document.querySelector('.b3pop'))return; addEventListener('pointerdown',b3PopOff,true); addEventListener('scroll',b3PopOff,true); },0); }
function b3PopFill(){
  const P=_b3pv;
  if(!P)return;
  const next=b3CoverSplit(P.d);
  if(!next)return;
  const x=P.p===next.p&&P.o===next.o?P.d:next;
  P.p=x.p; P.o=x.o; P.hit=null;
  b3BarPaint(P.bar,P.d,P.p,P.o,null);
}
function b3PopApply(){
  const P=_b3pv;
  if(!P)return;
  const {d,p,o}=P;
  b3PopClose();
  if(p===d.p&&o===d.o)return;
  // A pending approval is only valid for the budget that was previewed.
  if(P.tid!==G.user||G.unemp||P.y!==sponSeason()||JSON.stringify(d)!==JSON.stringify(b3BarData())){
    toast('예산이 바뀌었습니다. 남은 금액을 다시 확인하세요.'); return;
  }
  const r=b3SplitSet(G.user,{p,o});
  if(typeof r==='string'){ toast(r); return; }
  save(); render();
}
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-b3pop]'); if(!b)return; e.preventDefault(); if(b.dataset.b3pop==='ok')b3PopApply(); else if(b.dataset.b3pop==='fill')b3PopFill(); else b3PopClose(); });
document.addEventListener('pointerdown',e=>{ const h=e.target.closest&&e.target.closest('.b3pop .b3h'); if(!h||h.classList.contains('off')||!_b3pv)return; const P=_b3pv, bar=P.bar;
  e.preventDefault(); try{ h.setPointerCapture(e.pointerId); }catch(err){} h.focus({preventScroll:true}); const k=h.dataset.b3h;
  const o=bar.querySelector('.b3h-'+(k==='l'?'r':'l')), cx=el=>{ const b=el.getBoundingClientRect(); return b.left+b.width/2; }, both=o&&!o.classList.contains('off')&&Math.abs(cx(o)-cx(h))<10; /* handles on top of each other: the first move direction picks the one that can move */
  _b3drag={k,id:e.pointerId,x0:e.clientX,both,rect:bar.querySelector('.b3track').getBoundingClientRect()}; });
document.addEventListener('pointermove',e=>{ const D=_b3drag, P=_b3pv; if(!D||!P||e.pointerId!==D.id)return; e.preventDefault(); const d=P.d;
  if(D.both){ const dx=e.clientX-D.x0; if(Math.abs(dx)<3)return; D.both=false; const L=b3BarRange(d,'l',P.p,P.o), R=b3BarRange(d,'r',P.p,P.o); D.k=dx>0?(P.o>R[0]||P.p>=L[1]?'r':'l'):(P.p>L[0]||P.o>=R[1]?'l':'r'); }
  const pct=(e.clientX-D.rect.left)/Math.max(1,D.rect.width)*100; b3PvSet(D.k,b3BarAt(d,D.k,pct)); });
const b3BarUp=e=>{ const D=_b3drag; if(!D||e.pointerId!==D.id)return; _b3drag=null; if(_b3pv)_b3pv.bar.classList.remove('b3act-l','b3act-r'); };
document.addEventListener('pointerup',b3BarUp); document.addEventListener('pointercancel',b3BarUp);
document.addEventListener('keydown',e=>{ if(!_b3pv)return; if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); b3PopClose(); const b=document.querySelector('.b3adj'); if(b)b.focus({preventScroll:true}); return; }
  const h=e.target.closest&&e.target.closest('.b3pop .b3h'); if(!h||h.classList.contains('off'))return; if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); b3PopApply(); return; }
  const k=h.dataset.b3h, P=_b3pv, d=P.d, st={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10}[e.key]; if(st==null&&e.key!=='Home'&&e.key!=='End')return; e.preventDefault(); e.stopPropagation();
  const T=Math.max(1,d.pool), pos=k==='l'?P.p/T*100:100-P.o/T*100; /* handle position in %, moved by whole % */
  const want=e.key==='Home'?(k==='l'?0:d.oHi):e.key==='End'?(k==='l'?d.pool:d.oLo):b3BarAt(d,k,(st>0?Math.floor(pos+1e-9):Math.ceil(pos-1e-9))+st); let m=b3BarMove(d,k,P.p,P.o,want);
  /* a handle a hair past a 1% mark rounds back onto its own value: take one more step so the key always moves it */
  let w=want; if(st!=null&&!m.hit&&(k==='l'?m.p===P.p:m.o===P.o))w=b3BarAt(d,k,(st>0?Math.floor(pos+1e-9):Math.ceil(pos-1e-9))+2*st); b3PvSet(k,w); },true);
window.__readingWidth=innerWidth;
window.addEventListener('resize',()=>{const zoomed=appZoom();const widthChanged=zoomed||Math.abs(innerWidth-window.__readingWidth)>1;window.__readingWidth=innerWidth;window.__rzWide=window.__rzWide||widthChanged;const touch=matchMedia('(pointer:coarse)').matches;window.__readingRedraw=window.__readingRedraw||widthChanged||!touch;clearTimeout(window.__rz);window.__rz=setTimeout(function rzRun(){if(textEntryHold('resize',rzRun)){window.__rzHeld=true;return;}/* typing: the keyboard resized the window. Wait for blur, then only a real width change redraws the page (a full redraw there would rebuild a form with unsaved typed values, cafe 12-12 IME) */const held=window.__rzHeld,wide=window.__rzWide;window.__rzHeld=false;window.__rzWide=false;const redraw=window.__readingRedraw;window.__readingRedraw=false;if(!G)return;if(held?wide:(redraw||!UI.title&&UI.tab==='home'&&!UI.homeFocus&&UI.sheet==null&&!document.querySelector('details[open]')))render();else{appFrameSync();workspaceRefit();if(UI.tab==='inbox')ibFit();if(UI.meet)meetWire();dayTickPosition(document.getElementById('dtick'));}},150);});
document.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.matches&&d.matches('details')){if(d.dataset.readingKey)(UI.readingOpen=UI.readingOpen||{})[d.dataset.readingKey]=d.open;if(d.dataset.k)UI.open[d.dataset.k]=d.open; if(d.open&&d.dataset.lazy==='1'){ const y=window.scrollY; render(); window.scrollTo(0,y); }else workspaceRefit(); } },true);
/* 결재·길게 진행·영입 발표 창이 떠 있으면 Tab/Shift+Tab은 그 창의 버튼 사이에서만 돈다(검수 11-17 #6) */
document.addEventListener('keydown',e=>{ if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return; const D=[...document.querySelectorAll('#cfm [role="dialog"][aria-modal="true"],#ann [role="dialog"][aria-modal="true"]')].filter(d=>d.getClientRects().length); const d=D[D.length-1]; if(!d)return;
  const F=[...d.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter(x=>x.getClientRects().length); e.preventDefault(); if(!F.length){ try{ d.focus(); }catch(x){} return; }
  const i=F.indexOf(document.activeElement); const n=i<0?(e.shiftKey?F.length-1:0):(i+(e.shiftKey?-1:1)+F.length)%F.length; F[n].focus(); },true);
document.addEventListener('keydown',e=>{
  /* 결재가 떠 있으면 뒤의 협상·면담·중계·소식함으로 키를 전달하지 않는다. */
  if(UI.cfm){
    if(e.key==='Escape'){e.preventDefault();A.cfmNo();return;}
    if((e.key===' '||e.key==='Enter')&&!(e.target.matches&&e.target.matches('input,select,textarea'))){e.preventDefault();if(!e.repeat){if(e.target.closest&&e.target.closest('#cfm [data-a="cfmNo"]'))A.cfmNo();else if(!UI.cfm?.run||e.target.closest?.('#cfm [data-a="cfmOk"]'))A.cfmOk();}}
    return;
  }
  if(UI.matchPreview&&e.key==='Escape'){e.preventDefault();A.matchLater();return;}
  if(UI.matchPreview&&e.key===' '){ if(!(e.target.closest&&e.target.closest('#sheet .match-entry button')))e.preventDefault(); return; } /* 경기 선택창: 스페이스바로 진행하지 않는다. 창 안 버튼에 초점이 있을 때만 그 버튼(검수 11-09z) */
  if(UI.fmKeys&&e.key==='Escape'){ UI.fmKeys=false; render(); return; }
  if((e.target?.dataset?.a==='invSel'||e.target?.dataset?.a==='invPreview'||e.target?.matches?.('#campst .cpp'))&&venueKey(e))return;
  try{ if(fmHotkey(e))return; }catch(x){} /* PC 단축키(FM식) */
  if(UI.cast&&UI.sheet==null){ if(e.key==='Escape'){ if(UI.cfm)return; const md=document.querySelector('.match-dashboard'); if(md&&md.hasAttribute('data-more')){ A.castMore('0'); return; } if((UI.cast.view||'field')!=='field'){ A.castView('field'); return; } A.castExit(); return; }if(e.target.matches&&e.target.matches('input,select,textarea'))return; if(e.key===' '){ e.preventDefault(); A.castPlay(); return; } if(e.key==='ArrowRight'){ A.castStep('1'); return; } if(e.key==='ArrowLeft'){ A.castStep('-1'); return; } }
  if(e.key==='Escape'&&UI.negWin&&!UI.ngt&&!UI.meet){ UI.negWin=null; renderSheet(); render(); return; }
  if(e.key==='Escape'&&UI.meet){e.preventDefault();A.detailBack();return;}
  if(e.key==='Escape'&&UI.ngt){ UI.ngt=null; UI.meet=null; renderSheet(); render(); return; }
  if(e.key==='Escape'&&UI.advMore){ A.advMoreX(); return; }
  if(e.key==='Escape'&&UI.gmIv&&!UI.cfm){ A.gmIvX(); return; }
  if(e.key==='Escape'&&(document.documentElement.classList.contains('detail-page-open')||UI.sheet!=null||UI.posSheet||UI.game!=null||UI.menu||UI.wkres)){A.detailBack();return;}
  if(e.key==='Escape'&&UI.tcPhone&&!UI.menu&&document.querySelector('.tc-board.showing-detail')){e.preventDefault();A.tcBack();return;}
  if(e.key==='Escape'&&clubPageOn()&&!UI.person&&!(e.target.matches&&e.target.matches('input,select,textarea'))){ e.preventDefault(); A.clubBack(); return; } /* another club's page: Esc = ‹ 이전 (owner 12-03) */
  if(e.key===' '&&UI.wkres&&UI.sheet==null&&UI.game==null&&!UI.menu&&!UI.cast&&!UI.cfm&&!(e.target.matches&&e.target.matches('input,select,textarea'))){ e.preventDefault(); if(!e.repeat)A.wkClose(); return; } /* 경기 결과 창: 스페이스바 = 확인 */
  if(UI.tab==='inbox'&&!UI.meet&&UI.sheet==null&&!UI.menu&&!UI.game&&!(e.target.matches&&e.target.matches('input,select,textarea'))&&(e.key==='j'||e.key==='k')){ e.preventDefault(); ibStep(e.key==='j'?1:-1); }
  /* 소식함: 스페이스바로 안 읽은 소식을 하나씩 열고, 다 읽었으면 계속 진행 */
  if(e.key===' '&&UI.ivSh&&G.iv&&G.iv.done){ e.preventDefault(); closeSheets(); render(); return; } /* 끝난 인터뷰는 스페이스바로 닫기 */
  /* 스페이스바(어느 화면에서나): 안 읽은 소식이 있으면 차례로 열고, 없으면 어디까지 진행할지 묻는다 */
  if(e.key===' '&&!document.documentElement.classList.contains('detail-page-open')&&UI.sheet==null&&!UI.menu&&UI.game==null&&!UI.cer&&!UI.ivSh&&!UI.cmpSh&&!UI.ngt&&!UI.meet&&!UI.negWin&&!UI.cast&&!UI.title&&!(e.target.matches&&e.target.matches('input,select,textarea,summary,[contenteditable]'))){ e.preventDefault(); if(e.repeat)return; /* 누르고 있어도 한 번만. 포커스된 버튼(계속 등)을 스페이스바가 직접 누르지 않게 막는다 */ if(e.target.blur&&e.target.matches&&e.target.matches('button'))e.target.blur(); ibSpace(); return; }
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('g.pos[data-a],.tcard[data-a]')){ e.preventDefault(); const a=e.target.dataset.a; guardWrap(a); A[a](e.target.dataset.v); }
});

/* 부팅(저장 불러오기·첫 화면)은 모든 화면 파일이 읽힌 뒤 실행되도록 99_boot.js로 옮겼다 */

/* ===== itch 껍데기에서 옛 저장 옮겨 오기 =====
   게임 본체를 고정 주소(Cloudflare)로 옮기면서, itch에 올리는 zip은 본체를 띄우는 껍데기만 남는다.
   껍데기는 예전 게임과 같은 itch 주소에서 열리므로, 그쪽 브라우저 저장(danjang-로 시작하는 항목)을 읽어 한 번 보내 준다.
   이 게임에 저장이 하나도 없을 때만 받아들인다(이미 여기서 하던 저장을 덮어쓰지 않는다) */
function ftMigrateAccept(e){ try{ const d=e&&e.data; if(!d||d.type!=='ft-migrate'||!d.items)return false; if(e.source&&e.source!==window.parent)return false;
    if(!/(^|\.)itch\.(zone|io)$/.test(String(e.origin||'').replace(/^https?:\/\//,'')))return false;
    const it=d.items; const m0=meta(); if(Object.keys(m0.slots||{}).length||SLOT_IDS.some(slotHas)||SaveStore.get(SAVE)!=null)return false; /* 목록 없이 본문만 있는 슬롯도 사용 중이다(검수 11-09: 비어 있다고 보고 덮어씀) */ let mm=null; try{ mm=JSON.parse(it[META]||'null'); }catch(x){} if(!mm||typeof mm!=='object')mm={}; const ms=mm.slots&&typeof mm.slots==='object'?mm.slots:{};
    const G4={}; for(const n of SLOT_IDS)if(typeof it[slotKey(n)]==='string'){ const h=unpack(it[slotKey(n)]); if(h)G4[n]=h; } const has=SLOT_IDS.filter(n=>G4[n]); if(!has.length)return false; /* 읽을 수 있는 슬롯 본문이 하나도 없으면 옮기지 않는다(검수 11-09: 목록만 와도 성공 처리). 목록에 빠진 정상 본문도 옮긴다(검수 11-09zr #18) */
    const mj=JSON.stringify(Object.assign({},mm,{slots:Object.fromEntries(has.map(n=>[n,ms[n]||slotInfoOf(G4[n])])),active:has.includes(+mm.active)?+mm.active:has[0]})); /* 목록에는 본문이 온 슬롯만 */
    { let meta0=null; try{ meta0=SaveStore.get(META); }catch(x){} const bad=new Set(SLOT_IDS.filter(n=>!G4[n]).map(slotKey)), ks=Object.keys(it).filter(k=>/^danjang-/.test(k)&&typeof it[k]==='string'&&k!==META&&!bad.has(k)&&SaveStore.get(k)==null), done=[]; /* 읽을 수 없는 슬롯 본문은 옮기지 않는다(검수 11-09zr #18: 손상 본문이 슬롯을 차지) */ /* 이미 있는 항목은 덮어쓰지 않는다 */
      try{ for(const k of ks){ SaveStore.set(k,it[k]); done.push(k); if(SaveStore.get(k)!==it[k])throw new Error('read-back'); } SaveStore.set(META,mj); if(SaveStore.get(META)!==mj)throw new Error('meta'); }
      catch(x){ for(const k of done)try{ SaveStore.remove(k); }catch(y){} try{ if(meta0==null)SaveStore.remove(META); else SaveStore.set(META,meta0); }catch(y){} try{ toast('itch 저장을 옮기다 저장 공간이 부족해 멈췄습니다. 이번에 옮기던 내용만 지웠습니다.',{error:true}); }catch(y){} return false; } } /* 슬롯 본문을 모두 쓴 뒤 목록을 마지막에. 되돌릴 때는 이번에 새로 쓴 항목만 지우고 목록은 원래대로(검수 11-06, 11-09: 기존 본문까지 지움) */
    try{ window.parent.postMessage({type:'ft-migrated'},e.origin); }catch(x){}
    try{ toast('itch에서 하던 저장을 옮겨 왔습니다. 처음 화면에서 이어하기를 누르세요.'); }catch(x){} try{ if(!G)UI.title=true; render(); }catch(x){} return true; }catch(err){ return false; } }
window.addEventListener('message',ftMigrateAccept);

/* 휴대폰: 화면을 옆으로 끌면 전체나 칸이 통째로 밀려 빈칸이 드러나던 문제(iOS 웹뷰는 overscroll-behavior를 무시). 가로로 끄는 동작은 실제로 옆으로 움직일 수 있는 칸이 있을 때만 허용하고 나머지는 막는다.
   축 잠금: 첫 8px로 방향을 정한다. 모바일 선수 명단은 반대 축을 먼저 닫아 브라우저가 한 방향으로만 밀게 한다.
   일부 웹뷰에서 이미 두 축이 움직이기 시작한 경우와 나머지 표는 기존 위치 보정을 유지한다.
   세로로 끌 때 위·아래 끝에서 더 당기면(움직일 칸이 없으면) 막아 화면이 튕기며 밀리지 않게 한다 */
if(typeof addEventListener!=='undefined'&&typeof document!=='undefined'){ let x0=0,y0=0,ax=null,lock=[],lockT=0,swX=0,swAt=0;
  let finger=false,roster=null;
  const unlock=()=>{
    clearTimeout(lockT);
    if(roster)delete roster.dataset.rosterPan;
    roster=null; lock=[]; ax=null;
  };
  const afterFling=()=>{ clearTimeout(lockT); lockT=setTimeout(unlock,roster?220:900); };
  const can=(el,a)=>{ const s=getComputedStyle(el), o=a==='x'?s.overflowX:s.overflowY; return (o==='auto'||o==='scroll')&&(a==='x'?el.scrollWidth>el.clientWidth+1:el.scrollHeight>el.clientHeight+1); };
  const free=(el,a,d)=>a==='x'?(d>0?el.scrollLeft>0:el.scrollLeft+el.clientWidth<el.scrollWidth-1):(d>0?el.scrollTop>0:el.scrollTop+el.clientHeight<el.scrollHeight-1);
  addEventListener('touchstart',e=>{
    unlock(); swX=0; swAt=0; finger=e.touches.length===1;
    if(!finger)return; /* 두 손가락 확대 중에는 방향을 고정하지 않는다. */
    const t=e.touches[0]; x0=t.clientX; y0=t.clientY;
    for(let el=e.target;el&&el.nodeType===1&&el!==document.documentElement;el=el.parentElement)if(can(el,'x')&&can(el,'y')){
      lock.push([el,el.scrollLeft,el.scrollTop]);
      /* 능력치 보기처럼 표 위에 안내가 있으면 .tw 대신 바깥 .ws-scroll이 움직인다. */
      if(el.matches('#app .roster-list > :is(.tw,.ws-scroll)')&&matchMedia('(max-width:1099px)').matches&&el.querySelector('table.rt-slot')&&
        !e.target.closest('input,textarea,select,canvas,[contenteditable=true],.fdt-w'))roster=el;
    }
  },{passive:true});
  /* 가로로 민 손가락을 뗄 때 눌림으로 치지 않는다(카페 11-25: 선수 화면 시즌 통계 표를 옆으로 밀다 다른 선수 창이 열림). 10px 넘게 가로로 끈 뒤 0.6초 안의 클릭은 버린다 */
  addEventListener('touchend',e=>{
    if(!finger)return;
    finger=false;
    const q=e.changedTouches&&e.changedTouches[0], mx=q?Math.abs(q.clientX-x0):0;
    if(swX||mx>=10&&mx>Math.abs(q.clientY-y0))swAt=Date.now(); /* touchmove 없이 탭으로 처리되는 짧은 끌기도 확인 */
    swX=0;
    if(ax&&lock.length)afterFling(); else unlock();
  },{passive:true});
  // OS interruptions send touchcancel without touchend. A cancelled drag
  // has no momentum to constrain and must not trap later wheel or key input.
  addEventListener('touchcancel',()=>{ finger=false; swX=0; swAt=0; unlock(); },{passive:true});
  addEventListener('click',e=>{ if(!swAt)return; const t=Date.now()-swAt; swAt=0; if(t>600||(e.target.closest&&e.target.closest('input,select,textarea,label')))return; e.preventDefault(); e.stopPropagation(); },true);
  addEventListener('scrollend',e=>{ if(!finger&&e.target===roster)unlock(); },{capture:true,passive:true});
  addEventListener('scroll',e=>{
    if(!ax)return;
    if(!finger&&e.target===roster)afterFling(); /* scrollend가 없는 웹뷰는 관성 이동이 멈춘 뒤 해제 */
    for(const [el,l,t] of lock)if(el===e.target){
      if(ax==='y'&&el.scrollLeft!==l)el.scrollLeft=l;
      else if(ax==='x'&&el.scrollTop!==t)el.scrollTop=t;
    }
  },{capture:true,passive:true});
  addEventListener('touchmove',e=>{
    if(!finger||e.touches.length!==1)return;
    const t=e.touches[0], dx=t.clientX-x0, dy=t.clientY-y0, mx=Math.abs(dx), my=Math.abs(dy);
    if(mx>=10&&mx>my)swX=1;
    if(!ax){
      if(Math.max(mx,my)<8)return;
      ax=mx>my*(roster?1.1:1)?'x':'y'; /* 대각선에 가까운 선수 탐색은 세로 우선 */
      if(roster){
        /* 바로 다시 밀면 touchstart 뒤에도 직전 관성이 한 프레임 더 간다.
           새 방향을 정한 순간의 위치에 고정해야 표가 직전 위치로 되튀지 않는다. */
        const pos=lock.find(([el])=>el===roster);
        if(ax==='y')pos[1]=roster.scrollLeft; else pos[2]=roster.scrollTop;
        roster.dataset.rosterPan=ax;
      }
    }
    if(!e.cancelable)return;
    if(e.target.closest&&e.target.closest('input,textarea,canvas,.fdt-w'))return; /* 슬라이더·3D·드래프트 표(자체 처리)는 그대로 */
    const d=ax==='x'?dx:dy;
    for(let el=e.target;el&&el.nodeType===1&&el!==document.documentElement;el=el.parentElement)if(can(el,ax)&&free(el,ax,d))return;
    if(ax==='y'){ const se=document.scrollingElement, hid=el=>/hidden|clip/.test(getComputedStyle(el).overflowY); if(se&&!hid(document.documentElement)&&!hid(document.body)&&free(se,'y',d))return; } /* 화면 전체 스크롤(막혀 있지 않을 때) */
    e.preventDefault(); },{passive:false}); }
