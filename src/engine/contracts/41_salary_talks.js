/* ===== 연봉 협상(보류권 국내 선수): 구단 산정안 → 선수 요구 → 단장 제시 → 합의, 안 되면 연봉조정 =====
   기준은 직전 시즌 성적이다. 구단은 1군 WAR로 인상 폭 상한을 정하고(newSalary), 같은 연차·능력 보류권 선수의 기준액 쪽으로 맞춘다.
   실제 KBO 연봉조정: 1984년 이후 신청 98건 중 조정위원회까지 간 20건에서 선수가 이긴 것은 2번(2002 류지현, 2021 주권)뿐이다.
   조정위원회는 구단안과 선수안 중 하나만 고른다. 게임에서는 1월 10일 신청 마감, 1월 20일 결정으로 둔다 */
const ARB_SVC=rule('arbSvc');
function salBasis(p){ const yh=G.contract&&G.contract.y!=null?G.contract.y:(dobj(G.day).m<=2?G.year-1:G.year);
  const hh=seasonTotal(p,yh,'1군'); const enough=hh&&(p.isP?hh.outs>=75:hh.pa>=120); const war=hh?warOf(hh,p):0;
  const cap=!enough?15:war<=0?0:Math.round(clamp(war*.4,.03,1.9)*100); /* 표본이 적으면 newSalary처럼 1군·2군 기여로 최대 +15%(사용자 피드백 11-05: 상한 +0%인데 인상) */
  const band=!enough?'1군 표본 부족 · 2군 기여 반영':war>=5?'리그 정상급':war>=3?'주전 핵심':war>=2?'주전급':war>=1?'쏠쏠한 활약':war>0?'기여 적음':'부진';
  return {h:hh,war,enough,band,cap,ref:round5(marketSal(ovr(p)+pvShift(p))*nonFaF(p,false))}; }
/* 선수 요구액: 깎는 안이면 동결 쪽을, 잘했으면 산정안보다 조금 더(야망이 클수록 더) 원한다 */
function salAsk(p,off){
  const ask=WORLD_BUILD?salAskBase(p,off):Math.max(MIN_SAL,minSalOf(ctSeason()),salAskBase(p,off)); /* 12-18: never below the minimum of the contract season (round5 can land under 36) */
  /* The club's assessment already passes the veteran cap before talks start. */
  return !WORLD_BUILD&&!p.foreign&&p.age>=34?Math.max(off,vetRenewLimit(p,ask)):ask;
}
function salAskBase(p,off){ const b=salBasis(p); initPers(p); const amb=p.pers.amb;
  if(off<p.sal&&!salReset(p)&&p.age<32)return round5(Math.max(off,p.sal*(b.war>=.5?1:.94)));
  if(off<p.sal&&!salReset(p)){ /* cafe 12-06 (인스타그램): a veteran (32+) offered a cut asks between the offer and the old salary by recent performance (good season: freeze), not the old big-deal salary */ const k=clamp((b.enough?(b.war>=2?1:b.war>=1?.6:b.war>=.5?.4:.2):.3)+(amb-12)*.01,0,1); return round5(Math.max(off,off+(p.sal-off)*k)); } /* 계약이 끝난 선수는 옛 계약 연봉이 아니라 산정안에서 요구한다 */
  const want=b.enough&&b.war>=1?.03+b.war*.045+(amb-12)*.007:(amb-12)*.003;
  /* 예비 FA는 시장을 알고 있어 조금 더 부른다 */
  const pf=preFA(p)&&b.war>=1?.05:0;
  const lim=Math.min(!p.faC&&!p.ext&&(p.svc||0)<faSvc(p)?Math.max(off,preCap(p)):Infinity,Math.max(off,p.foreign?Infinity:faAsk(p).annual)); /* 연봉 협상 요구도 시장가(구단들의 지불 의사)를 넘지 않는다(구단 제시액 아래로는 내려가지 않음) */ return round5(Math.min(lim,Math.max(off,off*(1+clamp(want+pf,0,.45))*agSalMul(p,p.team??G.user)*relWantMul(p,p.team??G.user)*winAskMul(p,domPrem(p.team??G.user,p))*frtOpsAskM(p.team??G.user)))); /* 12-13 운영팀 (95_front_office) */ } /* 12-06d winner's ask (29e) */ /* 에이전트 친분·기억은 그 선수 구단 기준(AI 연봉 협상도 같은 요구, 계약 2단계) */
function salMilLocked(p){ const m=p&&p.mil, C=G.contract; const y=(C&&C.y!=null?C.y:dobj(G.day).m<=2?G.year-1:G.year)+1; return !!(m&&m.until&&!m.done&&!m.exempt&&m.until>Math.max(G.day,payWin(y)[0])); }
function salMilFix(){ const C=G.contract; if(!C||!C.neg)return; for(const [id,n] of Object.entries(C.neg)){ const p=G.players[id]; if(p&&n.mil&&!salMilLocked(p))milNegBack(p,p.mil); } }
function salTalkInit(){ const C=G.contract; if(!C)return; if(C.neg){ salMilFix(); return; } if(C.y==null)C.y=dobj(G.day).m<=2?G.year-1:G.year; C.neg={};
  for(const id of C.ended){ const p=G.players[id]; if(!p||p.newSal==null)continue; const off=p.newSal; const n=C.neg[id]={off,ask:salAsk(p,off),cur:null,st:'open',wk:-1}; const m=p.mil; if(salMilLocked(p)){ n.milPrev={st:'open',ns:off,has:true}; n.st='ok'; n.mil=true; p.newSal=p.sal; } } } /* 복무 중·입대 예정 선수는 협상 개설 전에 예약했어도 입대 처리(enlist)와 같게 지금 연봉으로 잠근다. 예약 취소·특례면 milNegBack이 되돌린다(검수 11-09g) */
function salNeg(id){ const C=G.contract; if(!C)return null; salTalkInit(); return C.neg&&C.neg[id]||null; }
/* 단장이 금액을 제시한다. 한 선수에게는 한 주에 한 번. 요구액에 가까우면 받아들이고, 아니면 요구액을 조금 낮춰 답한다 */
/* 연봉 협상의 상한 결재: 구단 산정안까지는 보류 선수에게 줘야 하는 돈이라 결재가 없고, 산정안보다 더 주는 몫만 본다(13_roster capOwnerCheck) */
function salCapCheck(p,n,amt){ if(!p||!n||!(amt>n.off))return null; const s=sponSeason(); const bids=faOpenBids(G.user); return capOwnerCheck(capPayWith(G.user,p.id,amt,s,null,bids).tot,capPayWith(G.user,p.id,n.off,s,null,bids).tot,s,'sal'+p.id); }
function salOffer(id,amt,force){ const C=G.contract; const p=G.players[id]; const n=salNeg(id); if(!C||C.done||!p||!n)return '협상 대상이 아닙니다.'; if(n.st!=='open')return `${p.name}와(과)는 이미 ${n.st==='ok'?'합의했습니다':'연봉조정 중입니다'}.`;
  amt=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.round(+amt)); if(!Number.isSafeInteger(amt))return '올바른 연봉을 입력하세요.'; const wk=Math.floor(G.day/7); if(!force&&salWeekLocked(n,amt))return `${agWho(p)}: 이번 주에는 더 이야기하지 않겠습니다. 다음 주에 다시 만나시죠.`;
  const cc=salCapCheck(p,n,amt); if(cc&&!cc.ok)return cc.msg; /* 산정안보다 더 줘서 상한을 넘기면 구단주 결재(이번 주 제시 기회는 그대로) */
  n.wk=wk; n.cur=amt; const ag=hasAgent(p)?agentOf(p):null;
  if(salAccepts(p,n,amt)){ n.st='ok'; capOwnerOk(cc,`${p.name} 연봉 계약`); /* 요구액을 그대로 주면 친분과 상관없이 합의(검수 11-06) */ p.newSal=amt; if(amt>n.ask)p.salCompCap={y:sponSeason(),a:Math.max(n.ask,n.off)}; else delete p.salCompCap; /* 요구액을 넘겨 올려 준 몫은 FA 보상금 기준에 넣지 않는다(공략 방지: 예비 FA 연봉을 부풀려 다른 구단을 쫓던 것) */ if(amt>=n.ask)p.mor=clamp((p.mor??60)+2,0,100); if(preFA(p)&&amt>=preFAPremium(p,n.off)*.98){ p.prem=G.year; p.mor=clamp((p.mor??60)+3,0,100); } if(ag&&amt>=n.ask)agRelAdd(ag,1,`${p.name} 연봉 합의`); return `${ag?agWho(p):p.name}: ${money(amt)}에 합의했습니다.`; }
  /* 거절하면 요구를 조금 낮춘다. 구단 산정안 아래로는 내려가지 않고, 산정안보다 낮게 부를수록 내리는 폭이 줄고 선수가 불쾌해한다(검수 11-09s: 최저 연봉 반복 제시로 요구액이 무너짐) */
  const low=amt<n.off; if(low){ n.lows=(n.lows||0)+1; p.mor=clamp((p.mor??60)-2*n.lows,0,100); if(ag&&n.lows>=2){ agRelAdd(ag,-1,`${p.name} 연봉 헐값 제시`); agMemSet(ag,G.user,'low',p.id); } if(n.lows===2)relNegOut(p,G.user,'low'); }
  const prev=n.ask; salAskDown(n,amt); return `${agWho(p)}: ${money(amt)}으로는 어렵습니다.${amt<salCutFloor(p)?` 감액 한도(${money(salCutFloor(p))}) 아래 금액입니다.`:''}${low&&n.lows>=2?' 계속 이런 금액이면 선수가 불쾌해합니다.':''} ${n.ask<prev?`${money(n.ask)}이면 사인하겠습니다.`:`${money(n.ask)}을 원합니다.`}`; }
/* Once-per-week rule (QC 12-17 #4): after this week's offer only the ask or more is taken. The talks screen uses the same check for its hint and button */
function salWeekLocked(n,amt){ return !!n&&n.wk===Math.floor(G.day/7)&&Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.round(+amt||0))<n.ask; }
/* Talks screen reaction to an amount: same rules as salOffer, so a green hint never sits next to a locked button */
function salOfferHint(p,n,amt){ amt=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.round(+amt||0)); if(!p||!n)return ['warn','협상 대상이 아닙니다']; if(salWeekLocked(n,amt))return ['warn',`이번 주는 ${money(n.ask)} 이상만 제시 가능`]; return salAccepts(p,n,amt)?['good','요구액 수준입니다']:['warn',`요구까지 ${money(Math.max(0,n.ask-amt))} 남았습니다`]; }
/* Accepting the player's figure before the ruling is the club's own choice, so it needs the same owner approval as an offer of that amount (QC 12-17 #1). The committee's ruling (salArbDecide) stays mandatory and unchecked. AI clubs never file (no accept path) */
function salArbAccept(id){ const C=G.contract; const n=C&&C.neg&&C.neg[id]; const p=G.players[id]; if(!p||!n||n.st!=='arb'||!n.arb)return '연봉조정 중인 선수가 아닙니다.'; if(p.team!==G.user)return `${p.name}은(는) 이제 우리 선수가 아닙니다.`;
  const amt=n.arb.player; const cc=salCapCheck(p,n,amt); if(cc&&!cc.ok)return cc.msg;
  n.st='ok'; n.cur=amt; p.newSal=amt; capOwnerOk(cc,`${p.name} 연봉 계약`); p.mor=clamp((p.mor??60)+2,0,100); return `${p.name}: 선수안 ${money(amt)}을 받아들여 연봉조정 신청이 취하됐습니다.`; }
/* 거절한 뒤 요구를 낮춘다: 제시액과의 차이의 25%(헐값을 거듭할수록 덜). 산정안 아래로는 내려가지 않는다. 사용자·AI 같은 식 */
function salAskDown(n,amt){ n.ask=Math.min(n.ask,round5(Math.max(amt,n.off,n.ask-(n.ask-amt)*.25/(1+(n.lows||0))))); return n.ask; }
/* AI 구단 연봉 협상(계약 2단계 AI 동등성): 우리와 같은 요구(salAsk)·합의 판정(salAccepts)·요구 낮추기(salAskDown)·미계약 기준(HOLD_GAP).
   구단 산정안에서 시작해 주 1회씩 AI_SAL_WK번 제시하며, 올릴 수 있는 한도는 운영 방향·핵심 여부·돈 사정으로 정한다(산정안의 +2~+9%).
   요구액을 알면 그 금액까지만 낸다. 끝까지 차이가 15% 넘게 남으면 사용자처럼 미계약(holdDaily가 AI 일정으로 정리), 아니면 마지막 제시액에 사인한다.
   연봉조정 신청은 AI 구단에 두지 않는다(미계약으로 대신 정리) */
const AI_SAL_WK=4;
function aiSalRoom(p,t){ if(!t||t.cash<-3000)return 0; let k=t.mode==='contend'?.06:t.mode==='rebuild'?.02:.04; let core=false; try{ core=ovr(p)>=53&&isRegular(p); }catch(e){} /* perf 12-05f: rating first; the depth chart is built only when it can matter */ if(core){
    // More negotiating room for the regulars we can afford to retain.
    // The player's own ask and the existing acceptance test still set the pay.
    k+=.03+.07*(aiPayrollPlan(t)?.push||0);
  }
  if(t.cash<-1000)k/=2;
  return k;
}
function aiSalNeg(p){ if(salMilLocked(p))return {st:'mil',sal:p.sal,ask:p.sal}; const mn=(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))), off=Math.max(mn,p.newSal); const t=team(p.team); const n={off,ask:Math.max(mn,salAsk(p,off)),cur:null,st:'open',wk:-1}; /* 12-18: floor = the minimum of the contract season, also after round5 */ const hi=round5(off*(1+aiSalRoom(p,t)));
  let v=off; for(let i=0;i<AI_SAL_WK;i++){ v=Math.max(mn,Math.min(n.ask,round5(off+(hi-off)*i/Math.max(1,AI_SAL_WK-1)))); n.cur=v;
    if(salAccepts(p,n,v)){ if(v>=n.ask){ p.mor=clamp((p.mor??60)+2,0,100); try{ if(hasAgent(p))agRelAdd(agentOf(p),1,`${p.name} 연봉 합의`,p.team); }catch(e){} } return {st:'ok',sal:v,ask:n.ask}; }
    salAskDown(n,v); }
  woSalShort(p,n.ask,v); if(salHoldGap(n.ask,v))return {st:'hold',sal:v,ask:n.ask};
  if(n.ask>v*1.03)p.mor=clamp((p.mor??60)-4,0,100); return {st:'last',sal:v,ask:n.ask}; }
/* 합의 판정(협상 화면 미리보기와 실제 제시가 같은 기준): 요구액 이상이면 무조건, 아니면 충성심·에이전트 친분만큼 깎아도 받는다 */
function salAccepts(p,n,amt){ if(!n)return false; if(amt<salCutFloor(p))return false; /* 감액 한도 아래는 받지 않는다(다년계약과 같은 함수) */ if(amt>=n.ask)return true; initPers(p); const ag=hasAgent(p)?agentOf(p):null; const tol=.01+(p.pers.loy-4)*.002+(ag?(agRel(ag,p.team??G.user)-50)/2000:0)+frtOpsTol(p.team??G.user); return amt>=n.ask*(1-Math.max(0,tol)); }
/* 산정안 일괄 제시: 아직 한 번도 제시하지 않은 선수에게 구단 산정안을 낸다 */
function salOfferAll(){ salTalkInit(); const C=G.contract; let ok=0, no=0; for(const id of Object.keys(C.neg)){ const n=C.neg[id]; if(n.st!=='open'||n.cur!=null)continue; const r=salOffer(+id,n.off,true); if(C.neg[id].st==='ok')ok++; else no++; void r; }
  return `산정안을 제시했습니다. ${ok}명 합의${no?`, ${no}명은 더 원합니다`:''}.`; }
/* 1월 10일: 조건이 맞지 않는 3년차 이상 선수는 연봉조정을 신청할 수 있다 */
function salArbFile(){ const C=G.contract; if(!C||C.done||!C.neg)return; const L=[];
  for(const id of Object.keys(C.neg)){ const n=C.neg[id]; const p=G.players[id]; if(!p||p.team!==(C.tid??G.user)||n.st!=='open'||(p.svc||0)<ARB_SVC)continue; const club=n.cur??n.off; initPers(p);
    if(n.ask/club-1>=.05&&R()<.35+(p.pers.amb-10)*.03+(hasAgent(p)&&agentOf(p).style==='hard'?.12:0)){ /* the roll stays on the old pre-floor test so main R() calls are unchanged */
      const cf=Math.max(club,salCutFloor(p)); /* QC 12-17 #2: the club figure is the floored one. At or above the ask there is nothing to arbitrate: sign at it */
      if(cf>=n.ask){ n.st='ok'; n.cur=cf; p.newSal=cf; continue; }
      if(Math.round(n.ask*100)>=Math.round(cf*105)){ n.st='arb'; n.arb={club:cf,player:n.ask}; L.push(p); } } }
  if(L.length)mail('운영팀',`연봉조정 신청 ${L.length}명`,`${L.map(p=>`${p.name}: 구단 ${money(C.neg[p.id].arb.club)} / 선수 ${money(C.neg[p.id].arb.player)}`).join('\n')}\n\n${ASSOC.s} 연봉조정위원회는 두 금액 중 하나만 고릅니다. 1월 20일에 결정이 나옵니다. 그 전에 선수안을 받아들이면 신청은 취하됩니다. 실제 리그에서 선수가 이긴 경우는 20번 중 2번입니다.`,{kind:'연봉',imp:true,acts:[{l:'연봉 협상 보기',a:'go',v:'transfer:contract'}]}); }
/* 조정위원회: 직전 성적이 좋고 요구가 크지 않을수록 선수가 이길 가능성이 조금 오른다(그래도 대부분 구단이 이긴다) */
function arbWin(b,a){ return R()<clamp(.06+(b.war>=3?.07:0)+(a.player<=a.club*1.12+.5?.05:0) /* 정확히 12%가 부동소수 오차로 빠지지 않게 */,.04,.22); }
/* 단장이 떠난 구단의 조정 신청(arbP): 인계 때 앞당기지 않고 1월 20일에 같은 기준으로 판정한다(검수 11-09zzb) */
function arbLeftDecide(){ for(const p of Object.values(G.players)){ const a=p.arbP; if(!a)continue; delete p.arbP; if(p.team==null||(a.tid!=null&&a.tid!==p.team))continue; const win=arbWin(salBasis(p),a); applyRenewalPay(p,win?a.player:a.club,a.y??G.contract?.y??G.year-1); /* review10 12-12: same settlement path (and players' association review) as every renewal */ if(a.club<a.player)p.mor=clamp((p.mor??60)+(win?3:-8),0,100); /* QC 12-17 #2: equal figures filed before the fix have nothing to lose */ story(p,`연봉조정 ${win?'승리':'패배'} (${money(p.sal)})`,'move'); } }
function salArbDecide(){ const C=G.contract; if(!C||!C.neg)return; const out=[];
  for(const id of Object.keys(C.neg)){ const n=C.neg[id]; const p=G.players[id]; if(!p||p.team!==(C.tid??G.user)||n.st!=='arb')continue; const b=salBasis(p);
    const win=arbWin(b,n.arb); const v=win?n.arb.player:n.arb.club;
    n.st='ok'; p.newSal=v; if(n.arb.club<n.arb.player)p.mor=clamp((p.mor??60)+(win?3:-8),0,100); /* QC 12-17 #2: saves filed with equal figures before the fix lose no mood */ out.push(`${p.name}: ${win?'선수 승리':'구단 승리'} ${money(v)}`); story(p,`연봉조정 ${win?'승리':'패배'} (${money(v)})`,'move'); }
  if(out.length)mail('운영팀','연봉조정위원회 결정',`${out.join('\n')}\n\n조정에서 진 선수는 서운함이 남아 기분이 크게 떨어집니다.`,{kind:'연봉',acts:[{l:'연봉 협상 보기',a:'go',v:'transfer:contract'}]}); }
/* 일괄 확정 미리보기: 실제 확정(confirmContracts→salTalkClose)과 같은 규칙. 합의·제시액으로 정해지는 선수(fix)와 연봉조정 중이라 확정 순간 결과가 갈리는 선수(arb: 구단안/선수안)를 나눈다 */
function confirmPreview(){ const C=G.contract; if(!C)return null; const own=id=>{ const p=G.players[id]; return p&&p.team===G.user; }; const fix=[], arb=[], hold=[];
  for(const id of (C.ended||[]).filter(own)){ const p=G.players[id]; const n=C.neg&&C.neg[id]; if(n&&n.st==='arb'&&n.arb){ arb.push({p,from:p.sal,club:n.arb.club,player:n.arb.player}); continue; } const to=n&&n.st==='open'?Math.max(n.cur??n.off,salCutFloor(p)):p.newSal; if(to==null)continue; if(n&&n.st==='open'&&salHoldGap(n.ask,to)){ hold.push({p,from:p.sal,to:Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),to),ask:n.ask}); continue; } /* 확정 때 사인을 거부할 선수(salTalkClose와 같은 기준) */ fix.push({p,from:p.sal,to:Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),to)}); }
  const dFix=sum(fix.map(x=>x.to-x.from)); return {fix,arb,hold,dFix,dArbLo:sum(arb.map(x=>x.club-x.from)),dArbHi:sum(arb.map(x=>x.player-x.from))}; }
/* 마감(확정): 남은 선수는 구단의 마지막 제시액에 사인한다. 조정 중이면 바로 결정한다 */
function salTalkClose(quiet){ const C=G.contract; if(!C||!C.neg)return; if(Object.values(C.neg).some(n=>n.st==='arb'))salArbDecide();
  for(const id of Object.keys(C.neg)){ const n=C.neg[id]; const p=G.players[id]; if(!p||p.team!==(C.tid??G.user)||n.st!=='open')continue; const v=Math.max(n.cur??n.off,salCutFloor(p)); /* 마감 확정도 감액 한도 아래로는 사인하지 않는다(제보 11-17) */
    if(salHoldGap(n.ask,v)&&(C.tid??G.user)===G.user){ woSalShort(p,n.ask,v); holdStart(p,v,n.ask,quiet); n.st='hold'; continue; } /* 요구와 차이가 크면 사인하지 않고 미계약으로 버틴다(KBO: 미계약 선수는 참가활동 불가) */
    p.newSal=v; n.st='ok'; if(n.ask>v*1.03)p.mor=clamp((p.mor??60)-4,0,100); woSalShort(p,n.ask,v); } }
/* 연봉 미계약(홀드아웃): 구단 제시액과 선수 요구액 차이가 15% 넘게 남은 채 마감되면 사인하지 않는다. 미계약 선수는 훈련·경기 등 참가활동을 못 한다(healthy). 협상은 개막 전까지 이어진다 */
const HOLD_GAP=1.15;
/* "More than 15%" in whole percent points (QC 12-17 #3: 2억 vs 2.3억 is exactly 15%, but 20000*1.15 is 22999.999… in floating point). Every 15% check uses this */
function salHoldGap(ask,v){ return Math.round(ask*100)>Math.round(v*Math.round(HOLD_GAP*100)); }
function holdStart(p,off,ask,quiet){ p.hold={off:Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),off),ask,d:G.day}; delete p.newSal; if(quiet)return;
  mail('운영팀',`${p.name} 연봉 미계약`,`${p.name}(${posLabel(p)})이(가) 구단 제시액 ${money(p.hold.off)}에 사인하지 않았습니다. 요구액은 ${money(ask)}입니다.\n미계약 선수는 계약할 때까지 훈련과 경기에 참가할 수 없고, 시간이 갈수록 기분이 떨어집니다. 개막 직전까지 계약하지 못하면 중간 금액으로 계약합니다.`,{imp:true,kind:'연봉',acts:[{l:`요구액 ${money(ask)}으로 계약`,a:'holdPay',v:p.id},{l:`중간 금액 ${money(holdMidAmt(p))} 제시`,a:'holdMid',v:p.id}]}); }
function holdMidAmt(p){ return round5((p.hold.off+p.hold.ask)/2); }
function holdSign(p,sal,why){ if(!p||!p.hold)return '미계약 선수가 아닙니다.'; if(milServing(p))return '군 복무 중에는 연봉 미계약 협상을 진행하지 않습니다.'; applyRenewalPay(p,sal,G.contract?.y??G.year-1); delete p.hold; addLog(`${p.name} 연봉 ${money(p.sal)}에 계약(${why})`); return `${p.name}과(와) 연봉 ${money(p.sal)}에 계약했습니다.`; }
/* 미계약 선수에게 구단 제시액보다 더 주는 몫도 연봉 협상(salCapCheck)과 같은 상한 결재를 받는다. 개막 직전 자동 정리(holdDaily)는 의무 정리라 결재 없이 그대로(겨울 리뷰 12-02) */
function holdCapCheck(p,amt){ if(!p||!p.hold||!(amt>p.hold.off))return null; const s=sponSeason(); return capOwnerCheck(capPayWith(G.user,p.id,amt,s).tot,capPayWith(G.user,p.id,p.hold.off,s).tot,s,'sal'+p.id); }
function holdPay(id){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; const p=G.players[id]; if(!p||!p.hold||p.team!==G.user)return '미계약 선수가 아닙니다.'; if(milServing(p))return holdSign(p,p.hold.ask,'요구액 수용'); const cc=holdCapCheck(p,p.hold.ask); if(cc&&!cc.ok)return cc.msg; const r=holdSign(p,p.hold.ask,'요구액 수용'); if(!p.hold)capOwnerOk(cc,`${p.name} 연봉 계약`); return r; }
function holdMid(id){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; const p=G.players[id]; if(!p||!p.hold||p.team!==G.user)return '미계약 선수가 아닙니다.'; if(milServing(p))return '군 복무 중에는 연봉 미계약 협상을 진행하지 않습니다.'; if(p.hold.midNo!=null&&G.day<p.hold.midNo)return `${dmd(p.hold.midNo)}부터 다시 제시할 수 있습니다.`;
  const cc=holdCapCheck(p,holdMidAmt(p)); if(cc&&!cc.ok)return cc.msg; /* 결재가 막히면 제시 전에 멈춘다(난수를 쓰지 않음) */
  const wk=Math.floor((G.day-p.hold.d)/7); if(R()<.45+wk*.1){ const r=holdSign(p,holdMidAmt(p),'중간 금액 합의'); capOwnerOk(cc,`${p.name} 연봉 계약`); return r; } p.hold.midNo=G.day+3; p.mor=clamp((p.mor??60)-2,0,100); return `${p.name}이(가) 중간 금액을 거절했습니다. ${dmd(p.hold.midNo)}부터 다시 제시할 수 있습니다.`; }
/* AI 구단의 미계약 선수(AI 판단 점검 #7): 사용자처럼 쓸 선수(팀 내 국내 종합 9위 안)에게는 중간 금액을 제시한다. 성공 확률(45%+주당 10%)과 거절 뒤 3일 대기는 holdMid와 같다.
   예전에는 AI가 아무것도 하지 않고 선수가 날마다 낮은 확률로 굽히기만 기다렸다. 이 판정은 따로 씨앗을 둔 난수로 굴려 경기 난수 흐름을 바꾸지 않는다 */
function aiHoldMid(p,day){ const h=p.hold; if(!h||milServing(p)||(h.midNo!=null&&day<h.midNo))return false; const o=ovr(p), rk=domestic(p.team).filter(q=>!q.ys&&ovr(q)>o).length+1; if(rk>9)return false;
  const wk=Math.floor((day-h.d)/7); if(withRng(p.id*7919+day*104729+17,()=>R())<.45+wk*.1){ applyRenewalPay(p,holdMidAmt(p),G.contract?.y??G.year-1); delete p.hold; return true; } h.midNo=day+3; p.mor=clamp((p.mor??60)-2,0,100); return false; }
function holdDaily(day){ for(const p of Object.values(G.players)){ if(!p.hold||milOn(p,day))continue; if(p.team!==G.user||G.unemp){ if(p.team!=null&&day<G.cal.open-2&&aiHoldMid(p,day)){ R(); continue; } /* 난수 순서는 예전과 같게 */ if(day>=G.cal.open-2||R()<.015+.01*Math.floor((day-p.hold.d)/7)){ applyRenewalPay(p,day>=G.cal.open-2?holdMidAmt(p):p.hold.off,G.contract?.y??G.year-1); delete p.hold; } continue; } /* 이직 등으로 남의 선수가 되면 그 구단도 같은 일정으로 정리(우리와 같은 기준, 검수 11-09s·11-09zzb) */
    if((day-p.hold.d)%7===6)p.mor=clamp((p.mor??60)-3,0,100);
    if(day>=G.cal.open-2){ const r=holdSign(p,holdMidAmt(p),'개막 전 합의'); mail('운영팀',`${p.name} 연봉 계약`,`${r} 개막을 앞두고 중간 금액으로 합의했습니다.`,{kind:'연봉'}); continue; } /* 개막 이틀 전: 개막 엔트리(개막 전날)를 정하기 전에 계약 */ /* shortcut: 개막 뒤까지 버티는 경우·임의해지는 다루지 않음, 실제 사례가 생기면 확장 */
    if(R()<.015+.01*Math.floor((day-p.hold.d)/7)){ const r=holdSign(p,p.hold.off,'구단 제시액 수용'); mail('운영팀',`${p.name} 연봉 계약`,`${r} 선수가 구단 제시액을 받아들였습니다.`,{kind:'연봉'}); } } }
function salTalkDaily(day){ if(day===KD(1,20))arbLeftDecide(); const C=G.contract; if(!C||C.done||!C.neg)return; if(day===KD(1,8)){ const n=Object.values(C.neg).filter(x=>x.st==='open').length; if(n){ stop('연봉',`연봉 미계약 국내 선수 ${n}명. 1월 10일이 지나면 3년차 이상 선수는 연봉조정을 신청할 수 있습니다.`); if(G.mail[0])G.mail[0].auto=['sal']; } }
  if(day===KD(1,10))salArbFile(); if(day===KD(1,20))salArbDecide(); }
/* 예비 FA 보상금 미리 보기: 지금 연봉 순위로 등급을 어림하고, 이 금액을 내년 연봉으로 주면 떠날 때 받는 보상금을 계산한다 */
function preFAComp(p,amt){ let g='C'; const H=p.salH, fr=p.faRank; try{ const ny=(G.contract&&G.contract.y!=null?G.contract.y:G.year)+1; p.salH=(H||[]).filter(x=>x.y!==ny).slice(-2).concat([{y:ny,s:amt}]); /* 이 금액을 받은 다음 시즌까지 넣은 3년 평균으로 등급을 어림(검수 11-09s) */ g=faGradeOf(p,Object.values(G.players).filter(q=>q.team!=null)); }catch(e){} if(H===undefined)delete p.salH; else p.salH=H; if(fr===undefined)delete p.faRank; else p.faRank=fr; const c=COMP[g]; return {g,cash:Math.round(amt*c.cash),withP:Math.round(amt*c.withP)}; }
