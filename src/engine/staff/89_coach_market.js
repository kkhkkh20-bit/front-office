/* ===== 코치 시장 경쟁 (사용자 11-08c: 스태프 경쟁과 뺏고 뺏기는 시장) =====
   1) AI 구단도 매달 1일 코치 시장에서 사람을 데려간다. 구단 위상(명성)과 돈(재정·시장 규모)이 좋은 구단이 좋은 코치를 먼저 잡는다.
      그래서 좋은 후보에는 '노리는 구단'이 붙고, 다음 달 1일 전에 잡지 않으면 그쪽으로 갈 수 있다.
   2) 계약 정리 기간(포스트시즌 뒤~12월 31일, 89d staffMoveOpen)에는 부유한 AI 구단이 다른 AI 구단 코치를 승격 조건으로 빼 간다. 그 밖의 때는 계약 중인 코치가 움직이지 않는다(구단주 11-19).
   3) 11월 20일·12월 20일, 다른 구단이 우리 좋은 코치에게 영입 제안을 한다. 7일 안에 붙잡을지(연봉 맞추기·설득) 보낼지 정한다.
   4) 우리가 다른 구단 코치를 빼 오려 할 때 원 소속 구단이 역제안으로 붙잡을 수 있다. 며칠 안에 더 높은 조건으로 다시 제의하면 데려온다.
   눈에 띄는 이동은 리그 소식(wire)에 남는다 */
const CM_TIER={hc:4,pc:3,bc:3,fm:3,bp:2,ab:2,cc:2,rc:2,dc:2,cn:2,fp:1,fb:1,fd:1,fc:1};
const cmVal=c=>c?(c.sk||45)+(c.dv||45):80;
/* Ratings S2 parity (12-16): every AI hiring judgment reads the value the coach market screen shows for that club: 지도+육성 as he would work there
   (effC plan: the manager's clan +6, an ego-heavy manager -2), as cvacVal (89c) and aiDevCoach/aiWinCoach (99d) already did. Before, the monthly market,
   the rivals list and the bid ladder used the raw sk+dv, so an AI club would replace its manager's clan coach for a candidate the screen shows as worse.
   cand: a hired coach leaves his clan (cmAiTake), so the candidate is valued without it. A coach away on study (sisAway) is valued as he returns.
   k: the role he is offered (89e cRoleSkDv0 for another role). An empty seat stays 80. Raw values in world build: the new-game world is unchanged. No RNG. */
function cmValAt(c,tid,k,cand){ if(!c)return 80; k=k||c.role; let x=k===c.role?c:{...c,...cRoleSkDv0(c,k),role:k}; if(WORLD_BUILD||tid==null||!G.coach)return (x.sk||45)+(x.dv||45);
  if(cand||x.sisAway)x={...x,clan:cand?null:x.clan,sisAway:0}; return effC(x,tid,'sk',1)+effC(x,tid,'dv',1); }
/* 코치가 어느 구단·보직 제안을 더 좋게 보는가: 스태프 공통 점수(연봉·구단 위상·야망·충성도) + 보직 승격 */
function cmScore(c,tid,sal,role,cur){ if(!c||typeof c!=='object'||!CKEYS.includes(c.role))return -Infinity; stAttr(c); return stScore(c,tid,sal,cur,coachLoyalty(c,tid))+((CM_TIER[role]||2)-(CM_TIER[c.role]||2))*14; }
/* AI 구단이 이 코치를 원할까: 그 자리 현직보다 확실히 낫고, 연봉을 감당할 수 있어야 한다 */
function cmCanPay(t,c,cur){ const P=stAiPlan(t); return (c.sal||0)<=Math.max(140,170+P.rich*90+(cur?cur.sal*.5:0)); }
/* 화면의 경쟁 구단과 월간 채용이 같은 후보·교체 기준을 본다. 월간 스타급 두 명 한도는 그 달 실제 영입 때만 적용한다. */
function cmMarketCanHire(tid,c,cur,off){ if(!c||(typeof schMarketWhy==='function'&&schMarketWhy(c))||c.age>=66||(c.from===tid&&c.fromY===G.year)||(c.bid&&c.bid.exp>=G.day))return false;
  const gain=cmValAt(c,tid,c.role,1)-cmValAt(cur,tid,c.role); return gain>=8&&(!cur||(off?(cur.yrs||0)<=0||gain>=14:gain>=16))&&coachCanHire(tid,c,{auto:true,cur})&&cmBidFunds(tid,c.role,c.sal).ok; }
/* cmMarketCanHire for another role k (89e): value as role k, the same thresholds, and the seat rules of role k */
function cmMarketCanHireAs(tid,c,k,cur,off,sal){ if(!c||(typeof schMarketWhy==='function'&&schMarketWhy(c))||c.age>=66||(c.from===tid&&c.fromY===G.year)||(c.bid&&c.bid.exp>=G.day))return false;
  const gain=cmValAt(c,tid,k,1)-cmValAt(cur,tid,k); return gain>=8&&(!cur||(off?(cur.yrs||0)<=0||gain>=14:gain>=16))&&coachCanHire(tid,c,{auto:true,cur,to:k,sal})&&cmBidFunds(tid,k,sal).ok; }
function cmRivals(c){
  if(!c)return [];
  const m=dobj(G.day).m,off=m>=11||m<=2,out=[];
  for(const t of G.teams){
    if(t.id===ME())continue;
    const r=cmChallenge(t.id,c,off);
    if(r)out.push({...r,v:cmScore(c,t.id,r.sal,r.role,false)+cRolePrefAdj(c,r.role)});
  }
  out.sort((a,b)=>b.v-a.v||a.tid-b.tid);
  return cmVal(c)>=128?out:out.slice(0,3);
}
/* 경쟁 영입 한 가지 규칙(11-19 스태프 영입 점검, 구단주 원칙: 사용자 = AI). 예전: 우리 영입(hireCoach)은 경쟁 없이 바로 성사돼 첫 시즌에 모든 보직 최고 코치를 살 수 있었고, AI 구단은 한 달 한 명·시즌 중 +16·연봉 여력·스타 한도에 묶여 있었다.
   같은 코치를 여러 구단이 원하면 코치가 고른다: 구단별 선호 점수(cmScore: 연봉·구단 위상·야망·충성도·보직)에 그 달·그 코치·그 구단으로 고정된 편차(표준편차 CM_CONTEST_SD)를 더해 가장 높은 구단.
   우리가 제안할 때는 그 코치를 실제로 데려갈 수 있는 구단(cmRivals: 화면의 '노리는 구단'과 같은 목록)이 경쟁자가 되고, 매달 AI 영입도 같은 함수로 승자를 정한다. 주 난수는 쓰지 않는다 */
const CM_CONTEST_SD=6;
/* 연봉 얹기(카페 11-23 일고회장: 하위권 구단은 위상에 밀려 코치를 못 데려온다, 연봉으로 붙을 수 없다). 어느 구단이든 후보 요구 연봉에 0·10·20·30%를 얹어 제안할 수 있다(같은 규칙).
   일반 월간 영입과 별도 육성 보강은 운영비 안에서 경쟁 상대가 앞설 때만 연봉을 올린다. 경쟁 점수는 각 구단이 실제로 제시한 연봉으로 본다(stScore: 요구 대비 10% = 12점, 위상 10점 차이 ≈ 6점) */
const CM_PREM=[0,.1,.2,.3];
// Only an added premium is negotiated in five-million steps. With no
// premium, the same asking price must reach the quote, budget and hire.
const cmPremSal=(c,prem)=>{
  const ask=c.sal||0;
  if(!prem||!CM_PREM.includes(prem))return WORLD_BUILD?round5(ask):ask;
  return round5(ask*(1+prem));
};
function cmContest(c,tids,offer,roles){ const key=G.year*100+dobj(G.day).m; const rows=tids.map(tid=>{ const rl=roles&&roles[tid]||c.role; const v=cmScore(c,tid,offer&&offer[tid]!=null?offer[tid]:c.sal,rl,false)+cRolePrefAdj(c,rl); /* 89e: an offer for another role carries the coach's preference */ return {tid,v,s:v+withRng(rngHash('cmContest',c.id,key,tid),()=>N(0,CM_CONTEST_SD))}; }); const w=rows.slice().sort((a,b)=>b.s-a.s||a.tid-b.tid)[0]; return {win:w?w.tid:null,rows}; }
/* AI 구단이 시장 코치와 계약한다(월간 영입·경쟁 승리 공통 절차) */
function cmAiTake(tid,c,cur,sal){ const C=G.coach[tid]; cmBidBook(tid,c.role,sal??c.sal); G.cmarket=G.cmarket.filter(x=>x!==c); if(cur)coachRelease(tid,cur); /* 계약 중인 코치를 바꾸면 AI도 잔여 연봉 절반을 정산한다(검수 11-09zv #11) */
  if(!WORLD_BUILD){const m=G.year*100+dobj(G.day).m;team(tid).coachHireM=m;if(team(tid).indie)b3IndieCover(tid);const A=G.cmTaken?.m===m?G.cmTaken:(G.cmTaken={m,top:0});if(cmVal(c)>=128)A.top++;} if(sal!=null)c.sal=sal;
  c.clan=null; delete c.res; delete c.folM; delete c.gmFol; staffCt(c,Math.min(ri(1,3),coachMaxYrs(c)),ctStartS()); C[c.role]=c; /* 우리 영입(hireCoach)과 같은 합류 시즌 규칙: 정규시즌이 끝난 뒤 계약은 다음 시즌 합류 */ staffHistory('coach',c,'영입',tid,`${c.yrs}년 · 연 ${money(c.sal)}`); stAttr(c); c.loy=20; if(typeof schStaffJoined==='function')schStaffJoined(c,tid); try{ if(c.ob)obTaken(c.ob,c); }catch(e){}
  return `${tshort(tid)}, ${CROLE[c.role].l}(으)로 ${c.name} 영입${c.star?' (스타 코치)':''}`; }
/* 우리 제안이 경쟁에서 졌는가: 졌으면 그 코치는 이긴 구단과 계약하고, 누구에게 왜 졌는지 돌려준다(빈 문자열이면 우리가 데려온다) */
function cmUserContest(c,prem,to){ if(!c||G.unemp||!G.coach)return ''; prem=CM_PREM.includes(prem)?prem:0; const mySal=cmPremSal(c,prem); if(c.gmFol&&c.gmFol.k==='me')return ''; /* 우리 단장을 따라오기로 한 동반 합류 후보(89b_staff_loyalty)는 이미 우리를 골랐다: 경쟁 없이 안내된 조건 그대로([검수 11-18 #515]) */ let riv=[]; try{ riv=cmRivals(c); }catch(e){ riv=[]; } if(!riv.length)return ''; const r=cmMyRace(c,prem,to,riv);
  if(r.win===G.user||r.win==null)return '';
  const w=r.win, me=r.rows.find(x=>x.tid===G.user), ot=r.rows.find(x=>x.tid===w);
  const pm=clubPrestige(G.user), po=clubPrestige(w);
  const why=r.winner.sal>mySal?'더 많은 연봉을 제안받았습니다':po>pm?`구단 위상을 더 높게 봤습니다(${tshort(w)} ${po} · 우리 ${pm})`:ot.v>me.v?'그 구단의 조건과 자리를 더 좋게 봤습니다':'조건은 비슷했지만 그 구단을 골랐습니다';
  // Work out the counterfactual before the winner replaces its incumbent
  // and changes the coach's asking salary. Never recommend an unfunded bid.
  const need=CM_PREM.find(x=>x>prem&&cmBidFunds(G.user,to||c.role,cmPremSal(c,x)).ok&&cmMyRace(c,x,to,riv).win===G.user);
  // The winning club will replace c.sal with its own bid. Quote a viable
  // alternative against the original asking salary, including rounding.
  const counter=need==null?null:cmPremSal(c,need);
  withRng(rngHash('cmTake',c.id,G.year*100+dobj(G.day).m,w),()=>cmTakeWinner(c,r.winner));
  (G.cmLost=G.cmLost||[]).push({d:G.day,id:c.id,name:c.name,role:c.role,tid:w,sal:c.sal,raises:r.winner.raises});
  if(G.cmLost.length>20)G.cmLost.shift();
  const rival=`${tshort(w)} 연 ${money(c.sal)}${r.winner.raises?`(${r.winner.raises}회 인상)`:''}`;
  const mine=`우리 제안 연 ${money(mySal)}${prem?`(요구 연봉 +${Math.round(prem*100)}%)`:''}`;
  const hint=counter!=null
    ?` 상대의 재입찰까지 고려하면 당시 운영비로 연 ${money(counter)}(요구 연봉 +${Math.round(need*100)}%)을 제시해 영입할 수 있었습니다. 우리 제안보다 연 ${money(counter-mySal)} 더 듭니다.`
    :prem<.3?' 남은 운영비 안에서는 조건을 더 올려도 이기기 어려웠습니다.':'';
  const msg=`${c.name} 코치는 ${tname(w)}의 ${CROLE[c.role].l} 제안을 선택했습니다. ${why}. ${mine} · ${rival}. 선호 점수는 ${tshort(w)} ${Math.round(ot.s)}점 · 우리 ${Math.round(me.s)}점입니다.${hint}`;
  addLog(msg); try{ wire('코치',`${tshort(w)}, ${CROLE[c.role].l} 자리에 ${c.name} 영입 · 경쟁 구단 ${tshort(G.user)}`,{tid:w}); }catch(e){} return msg;
}
/* 매달 1일: AI 구단 코치 영입. 비시즌에 활발하고, 리그 전체에서 한 달에 스타급(지도+육성 128 이상)은 두 명까지만 */
const CM_XROLE_GAIN=15;
// Resolve comparable upgrades by the skills that the job uses. Keep
// eligibility, severance, competition and the shared monthly limits intact.
function cmAiFitGain(t,c,cur,k){
  if(!aiRecruitOn(t.id))return 0;
  const next=k===c.role?c:cRoleSkDv(c,k);
  const dev=CROLE[k]?.g===2, build=planOf(t)==='build';
  const sk=(next.sk||45)-(cur?.sk||40), dv=(next.dv||45)-(cur?.dv||40);
  const role=dev?dv-sk:sk-dv;
  return clamp(role*(dev&&build?.65:.4),-12,12);
}
function cmAiMonthly(){ if(CRP_MEMO)return cmAiMonthly0(); CRP_MEMO=new WeakMap(); try{ return cmAiMonthly0(); } finally{ CRP_MEMO=null; } } /* perf 12-07: role preferences are read once per coach for the whole pass (89e) */
function cmAiMonthly0(){ if(!G.coach||!G.cmarket)return []; const m=dobj(G.day).m, off=m>=11||m<=2, xr=!WORLD_BUILD&&!!G.aiTruth; /* xr: cross-role offers (89e), off during world build so the new-game world is unchanged */ const moved=[]; let top=!WORLD_BUILD&&G.cmTaken?.m===G.year*100+m?G.cmTaken.top:0;
  try{ coachVacRound('코치진 공백 보강'); }catch(e){} /* 빈자리부터: AI와 (맡겼으면) 우리 구단이 같은 규칙으로(89c_coach_vacancy) */
  const ids=legacyDrawOrder(G.teams.map(t=>t.id).filter(id=>id!==ME())); /* 사임했으면 전 구단도 후임 단장이 채용(검수 11-09zw #20) */
  const took=new Set(); /* 한 달에 구단마다 한 명 */ for(let tid of ids){ const t=team(tid), C=G.coach[tid]; if(!C)continue; R(); if(took.has(tid)||(!WORLD_BUILD&&t.coachHireM===G.year*100+m))continue; /* 경쟁에서 이겨 이미 이번 달 영입을 마친 구단(난수 자리는 그대로) */ /* 예전 무작위(비시즌 55%·시즌 12%) 자리: 난수 순서만 지킨다. AI 판단 점검 #19: 비시즌에는 매달 시장을 보고, 시즌 중에는 빈자리이거나 확실히 나은(값 +16) 코치만 데려온다. 계약이 남은 코치를 바꾸면 잔여 연봉 절반을 내니(coachPaySev) 비시즌에도 +14 이상일 때만 */
    let best=null; for(const c of G.cmarket){ if(cpMarketExtra(c))continue; const cur=C[c.role], gain=cmValAt(c,tid,c.role,1)-cmValAt(cur,tid,c.role);
      if(xr&&!(top>=2&&cmVal(c)>=128))for(const k of CKEYS){ if(k===c.role||top>=2&&cmValAs(c,k)>=128||cRoleTerms(c,k).no)continue; const cu=C[k]; if(cmValAs(c,k)<cmVal(c)+CM_XROLE_GAIN)continue; /* tune 12-15 (cross-role AI hires were x4 main): AI offers another role only when he is clearly better there than in his own role (지도+육성 +15) */ const sal=cmPremSal(c,cRoleMinPrem(c,k)); if(!cmMarketCanHireAs(tid,c,k,cu,off,sal)||!cRoleAccepts(c,k,cRoleMinPrem(c,k),tid))continue; /* 12-14: he may turn the other role down this month, same roll as ours */ /* 89e: the same free-role offer as ours; liked roles at the asking salary, others with their premium (cRoleTerms) */ const sc=(cmValAt(c,tid,k,1)-cmValAt(cu,tid,k))*2+cmScore(c,tid,sal,k,false)*.3+cRolePrefAdj(c,k)-4+relHireBias(tid,c,'coach')+cmAiFitGain(t,c,cu,k); if(!best||sc>best.sc)best={c,cur:cu,sc,k,sal}; }
      if(!cmMarketCanHire(tid,c,cur,off)||(top>=2&&cmVal(c)>=128))continue; /* 공통 규칙(89d): 다른 구단 우선 협상 후보·합류 전 코치가 있는 자리·연봉 여력(검수 11-17 #256·#258) */ const sc=gain*2+cmScore(c,tid,c.sal,c.role,false)*.3+relHireBias(tid,c,'coach')+cmAiFitGain(t,c,cur,c.role); /* 단장과의 관계(84b_person_rels) */ if(!best||sc>best.sc)best={c,cur,sc,k:c.role}; }
    if(!best)continue; const {c}=best;
    /* 같은 코치를 데려갈 수 있는 다른 구단(이번 달 아직 영입하지 않은 구단)이 있으면 코치가 고른다: 우리 제안 때와 같은 cmContest */
    let win=tid,xs=null;
    if(WORLD_BUILD){
      const riv=ids.filter(o=>o!==tid&&!took.has(o)&&G.coach[o]&&cmMarketCanHire(o,c,G.coach[o][c.role],off));
      if(riv.length)win=cmContest(c,[tid,...riv]).win;
    }else{
      const rivals=ids.filter(o=>o!==tid&&!took.has(o)).map(o=>cmChallenge(o,c,off)).filter(Boolean);
      const roles={...cmChallengeRoles(rivals),[tid]:best.k};
      const race=cmBidRace(c,[tid,...rivals.map(x=>x.tid)],roles);
      if(!race.winner)continue;
      win=race.win;
      xs=race.winner.sal;
      cRoleSet(c,race.winner.role);
    }
    if(cmVal(c)>=128)top++;
    took.add(win);
    const txt=cmAiTake(win,c,G.coach[win][c.role],xs); tid=win; moved.push(txt); if(c.star||cmVal(c)>=122)try{ wire('코치',txt,{tid}); }catch(e){} }
  /* 계약 정리 기간: 부유한 구단이 다른 AI 구단 코치를 한 단계 높은 자리로 빼 간다. 1월 1일은 기간 밖이라 coachCanHire(from)가 모두 막는다(주 난수 자리는 그대로) */
  if(m>=11||m<=1)for(const tid of ids){ const t=team(tid), P=stAiPlan(t); if(poachN(tid)>=POACH_MAX||R()>(P.rich>=.4?.2:P.rich>=0?.1:.04))continue; /* 비시즌 2건 한도(우리와 같게) */ /* 우리와 같은 조건: 돈이 적어도 승격 자리를 내걸면 빼 갈 수 있다 */ const C=G.coach[tid]; const pool=[];
    for(const o of ids){ if(o===tid)continue; const OC=G.coach[o]; if(!OC)continue; for(const k in OC){ const c=OC[k]; const to=PROMO[k]; if(!c||!to||!coachCanHire(tid,c,{from:o,to})||(c.clan&&G.mgr[o]&&c.clan===G.mgr[o].id))continue; /* 재계약 보호·합류 전·은퇴 나이: 우리 빼 오기와 같은 규칙(89d) */ /* 막 계약해 아직 합류 전인 코치는 빼 가지 않는다 */ if(cmValAt(c,tid,c.role,1)>=cmValAt(C[to],tid,to)+6)pool.push([o,k,to,c]); } }
    const tg=pool.sort((a,b)=>cmVal(b[3])-cmVal(a[3]))[0]; if(!tg)continue; const [o,k,to,c]=tg; const sal=round5(c.sal*(WORLD_BUILD?1.2:cRolePayMul(c,to,1.2))); /* 89e premium for a 괜찮음/싫어함 seat (owner 12-15) */
    if(cmScore(c,tid,sal,to,false)<=cmScore(c,o,c.sal*1.05,k,true))continue; if(!WORLD_BUILD&&cRolePoachNo(c,to,tid))continue; /* 89e: a seat he does not like lowers his acceptance or is refused (side roll, owner 12-15) */
    const cur=C[to]; if(!cmCanPay(t,{sal},cur))continue; /* 시장 영입과 같은 연봉 여력 검사: 형편이 어려운 구단은 비싼 코치를 빼 가지 못한다 */ if(cur&&staffPending(cur))continue; /* 그 자리에 막 계약해 합류를 기다리는 코치가 있으면(같은 달 시장 영입 포함) 바로 밀어내지 않는다 */
    const comp=coachPoachComp(c);
    if(!cmBidFunds(tid,to,sal,comp).ok)continue;
    cmBidBook(tid,to,sal,comp);
    if(cur)coachRelease(tid,cur);
    coachCompPay(tid,o,comp); /* 원 소속 구단에 보상금: 우리가 빼 올 때와 같은 금액(검수 11-17 #262) */ G.coach[o][k]=null; coachInterimLeft(o,c); cRoleSet(c,to); c.sal=sal; c.clan=null; c.from=o; c.loy=15; staffCt(c,coachContractYears(c,2),G.year+1); C[to]=c; staffHistory('coach',{...c,role:k},'이적',o,`${tshort(tid)} ${CROLE[to].l}(으)로 승격 영입`); staffHistory('coach',c,'영입',tid,`${tshort(o)}에서 ${CROLE[to].l}(으)로 승격 · 연 ${money(sal)}`); try{ coachVacFill(o,`${c.name} 코치 이적에 따른 후임 선임`,[k],G.year+1); }catch(e){} /* 후임도 시장에서(89c_coach_vacancy) */ poachAdd(tid);
    const txt=`${tshort(tid)}, ${tshort(o)} ${CROLE[k].l} ${c.name}을(를) ${CROLE[to].l}(으)로 영입`; moved.push(txt); try{ wire('코치',txt,{tid}); }catch(e){} }
  try{ for(const tid of ids)aiAsstMonthly(tid,off); }catch(e){} /* 보조 코치 자리도 우리와 같은 정원(시설 4단계 이상)으로 채운다(99_ai_parity) */
  return moved.concat(cpRecruit(off)); }
/* 다른 구단이 우리 코치를 노린다(11월 20일·12월 20일). 감독 사단 코치는 감독 곁에 남는다 */
const CM_RAID_M=[11,12], CM_RAID_K=.5; /* 구단주 11-19: 계약 정리 기간(포스트시즌 뒤~12월 31일)의 11월 20일·12월 20일 두 번만. 1·2월 제안은 없앴다(확률은 그대로라 한 해 건수는 절반쯤) */
function cmRaid(){ if(G.unemp||!G.coach||!G.coach[G.user]||!staffMoveOpen())return []; /* 계약 정리 기간에만(89d) */ const C=G.coach[G.user], um=G.mgr[G.user]; G.cmRaid=G.cmRaid||[]; const out=[];
  const L=CKEYS.map(k=>[k,C[k]]).filter(([k,c])=>c&&!(c.raidSafe>G.day)&&!staffPending(c)&&!staffSignedThisYear(c)&&cmVal(c)>=104&&!(um&&c.clan&&c.clan===um.id)&&!G.cmRaid.some(r=>r.id===c.id)).filter(([k,c])=>{ stAttr(c); return R()<clamp((cmVal(c)-98)/70,0,.45)*(c.amb/55)*(1-coachLoyalty(c,G.user)/150)*CM_RAID_K; }); /* 비시즌 매달(11~2월 네 번)로 늘린 만큼 한 번 확률은 절반: 해마다 1~3건 안팎 그대로 */ /* 사용자 11-13: 타 구단에 코치도 뺏겨야 한다. 코치 값 104 이상부터 노리는 구단이 생기고, 확률은 (값-98)/70(최대 45%)에 야망·충성도를 곱한다(전에는 112·연 0.3~0.9건) */
  for(const [k,c] of legacyDrawOrder(L).slice(0,3)){ const opts=[]; for(const t of G.teams){ if(t.id===G.user)continue; const TC=G.coach[t.id]; if(!TC)continue; const to=PROMO[k]&&cmVal(TC[PROMO[k]])<cmVal(c)?PROMO[k]:k; if(to===k&&cmVal(TC[k])>=cmVal(c))continue; if(clubPrestige(t.id)<clubPrestige(G.user)-120&&to===k)continue; if(poachN(t.id)>=POACH_MAX||G.cmRaid.some(r=>r.tid===t.id)||staffPending(TC[to]))continue; opts.push({t,to}); }
    if(!opts.length)continue; const {t,to}=pick(opts); const sal=round5(c.sal*(to!==k?cRolePayMul(c,to,1.2):rnd(1.25,1.4))); if(to!==k&&!cRoleAccepts(c,to,cRoleMinPrem(c,to),t.id))continue; /* 89e: same terms as every offer (side roll, owner 12-15) */ if(!coachCanHire(t.id,c,{from:G.user,to,years:coachContractYears(c,2),sal,auto:true}))continue; const r={key:'cr'+(G.cmRaidSeq=(G.cmRaidSeq||0)+1),id:c.id,role:k,tid:t.id,to,sal,exp:G.day+7,from:G.user,occ:coachSeatId(t.id,to)}; /* occ: 제안 때 그 자리 코치. 바뀌면 제안은 없던 일(검수 11-17 #263) */ G.cmRaid.push(r); out.push(r);
    mail('운영팀',`${tshort(t.id)}, 우리 ${CROLE[k].l} ${c.name}에게 영입 제안`,`${tname(t.id)}이(가) ${c.name}(기본 지도 ${dv(c.sk)} · 기본 육성 ${dv(c.dv)})에게 ${to!==k?`${CROLE[to].l} 자리(승격)와 `:''}연 ${money(sal)}을 제시했습니다(현재 ${money(c.sal)}).\n${(()=>{ const d=clubPrestige(t.id)-clubPrestige(G.user); return d>=80?`${tshort(t.id)}의 위상이 우리보다 높습니다.`:d<=-80?`위상은 우리가 더 높습니다.`:'두 구단 위상은 비슷합니다.'; })()} ${staffLoyWord(coachLoyalty(c,G.user))}${coachSupportView(c,G.user).bonus>0?', 구단 연수 지원 인연도 있습니다':''}.\n\n7일 안에 답하지 않으면 본인이 결정합니다.`,
      {imp:true,kind:'코치',acts:[{l:`연봉 맞춰 붙잡기(연 ${money(sal)})`,a:'cmKeep',v:cmRaidValue(r,'1')},{l:'조금 올려 설득(+10%)',a:'cmKeep',v:cmRaidValue(r,'0')},{l:'보내 주기',a:'cmLet',v:cmRaidValue(r)}]}); }
  return out; }
/* 메일은 고유 제안 번호와 구단·보직·조건·기한·당시 현직까지 묶는다. 같은 날 같은 조건을 다시 내도 옛 메일은 새 제안에 적용되지 않는다(#502). */
const cmRaidValue=(r,f='')=>[r.id,f,r.exp,r.tid,r.from??G.user,r.to,r.sal,r.occ??'',r.key??''].join(':');
function cmRaidFind(id){ const v=String(id), p=v.split(':'); return (G.cmRaid||[]).find(r=>p.length===1?r.id===id:cmRaidValue(r,p[1])===v); }
/* 제안받은 코치: 제안받은 구단(from)에서 찾는다. 단장이 옮겨도 그 구단 코치의 일이고, 승격으로 보직이 바뀌어도 같은 사람이다(검수 11-09zv #13·14) */
function cmMine(r){ const C=G.coach&&G.coach[r.from??G.user]; const k=C&&CKEYS.find(k=>C[k]&&C[k].id===r.id); if(!k)return null; r.role=k; return C[k]; }
const cmOurs=r=>(r.from??G.user)===ME();
function cmLeave(r){ G.cmRaid=(G.cmRaid||[]).filter(x=>x!==r); const c=cmMine(r); if(!c)return ''; const TC=G.coach[r.tid]; if(!TC)return '';
  const fr=r.from??G.user; const st=cmRaidStale(r,c); if(st)return `${st} ${tshort(r.tid)}의 제안은 없던 일이 됐고 ${c.name} 코치는 남습니다.`; /* 수락 때 다시 본다: 한도·자리·합류 전(검수 11-17 #261·#263·#266) */
  const comp=coachPoachComp(c); cmBidBook(r.tid,r.to,r.sal,comp); G.coach[fr][r.role]=null; const old=TC[r.to]; if(old)coachRelease(r.tid,old); coachCompPay(r.tid,fr,comp); /* 보상금: 우리가 빼 올 때와 같은 금액을 원 소속 구단(우리 포함)이 받는다(#262) */
  c.role=r.to; coachSync(c); c.sal=r.sal; c.clan=null; c.from=fr; c.loy=15; staffCt(c,coachContractYears(c,2)); TC[r.to]=c; poachAdd(r.tid); staffHistory('coach',{...c,role:r.role},'이적',fr,`${tshort(r.tid)} ${CROLE[r.to].l}(으)로 영입`); staffHistory('coach',c,'영입',r.tid,`${tshort(fr)}에서 이적 · 연 ${money(r.sal)}`);
  try{ wire('코치',`${tshort(r.tid)}, ${tshort(fr)} ${CROLE[r.role].l} ${c.name} 영입${r.to!==r.role?` (${CROLE[r.to].l} 승격)`:''}`,{tid:r.tid}); }catch(e){} coachInterimLeft(fr,c); /* 감독대행이던 코치가 떠나면 대행을 다시 정한다: 우리(검수 11-09zv #7)·단장이 떠난 구단도(검수 11-17 #264) */
  if(fr!==ME()){ try{ coachVacFill(fr,`${c.name} 코치 이적에 따른 후임 선임`,[r.role]); }catch(e){} return ''; } /* AI가 된 원 소속 구단도 후임은 시장에서(#265) */ addLog(`${CROLE[r.role].l} ${c.name}이(가) ${tname(r.tid)} ${CROLE[r.to].l}(으)로 떠났습니다.${comp?` 보상금 ${money(comp)}을 받았습니다.`:''}`);
  return `${c.name} 코치가 ${tshort(r.tid)} ${CROLE[r.to].l}(으)로 떠났습니다. ${CROLE[r.role].l} 자리가 비었습니다.${comp?` 보상금 ${money(comp)}을 받았습니다.`:''}`; }
/* full: 상대 연봉에 맞춘다(단장이 직접 붙잡아 +12). 아니면 10%만 올려 설득 */
function cmKeep(id,full){ const r=cmRaidFind(id); if(!r||G.unemp||!cmOurs(r))return '이미 끝난 일입니다.'; const c=cmMine(r); if(!c){ G.cmRaid=G.cmRaid.filter(x=>x!==r); return '이미 끝난 일입니다.'; }
  { const st=cmRaidStale(r,c); if(st){ G.cmRaid=G.cmRaid.filter(x=>x!==r); return `${st} 제안은 없던 일이 됐고 ${c.name} 코치는 남습니다.`; } }
  const sal=full?Math.max(c.sal,r.sal):round5(c.sal*1.1);
  const cost=cmBidFunds(G.user,r.role,sal,0,true);if(!cost.ok)return cmBidWhy(cost);
  const stay=cmScore(c,G.user,sal,r.role,true)+(full?12:0), go=cmScore(c,r.tid,r.sal,r.to,false);
  if(stay>=go){ c.sal=sal; c.raidSafe=G.day+365; /* 붙잡은 뒤 1년은 다른 구단이 다시 흔들지 않는다(커뮤니티 11-15: 재계약·잔류 뒤에도 두 달 새 다섯 번 제안) */ staffHistory('coach',c,'잔류 계약',G.user,`타 구단 영입 제안 대응 · 연 ${money(sal)}`); c.loy=clamp((c.loy||20)+10,0,100); G.cmRaid=G.cmRaid.filter(x=>x!==r); addLog(`${CROLE[r.role].l} ${c.name}을(를) 연 ${money(sal)}에 붙잡았습니다.`); return `${c.name}: "믿어 주셔서 감사합니다. 남겠습니다." 연 ${money(sal)}.`; }
  return `${c.name}: "${r.to!==r.role?`${CROLE[r.to].l} 자리는 쉽게 오지 않는 기회라서요.`:'죄송합니다. 마음이 이미 기울었습니다.'}" `+cmLeave(r); }
function cmLet(id){ const r=cmRaidFind(id); return r&&cmOurs(r)?cmLeave(r):'이미 끝난 일입니다.'; }
/* 우리가 다른 구단 코치를 빼 올 때의 역제안: poachCoach가 성공 판정을 받은 뒤 원 소속 구단이 붙잡으려 할 수 있다 */
function cmCounter(tid,c,T){ const t=team(tid), P=stAiPlan(t); stAttr(c); if(T.ctr||cmVal(c)<110||P.rich<-.3)return null; if(R()>clamp(.6+P.rich*.1+(coachLoyalty(c,tid)-20)/200,.5,.8))return null; /* 좋은 코치는 원 소속 구단이 잘 놓아주지 않는다(공략 방지: 예전 .1~.5) */
  const keep=round5(c.sal*1.12);
  if(!WORLD_BUILD&&(!aiMarketReady(t)||!cmBidFunds(tid,c.role,keep,0,true).ok))return null;
  const need=round5(T.sal*1.15); (G.poachCtr=G.poachCtr||{})[c.id]={tid,keep,need,exp:G.day+5,by:G.user,to:T.toRole}; /* 협상 조건과 실제 계약은 별개(#505). 역제안은 그 구단·그 보직 제의에만(검수 11-09zv #15·16) */ t.rel=clamp((t.rel??50)-1,0,100);
  return `${tshort(tid)}이(가) ${c.name} 코치에게 연 ${money(keep)}로 역제안해 붙잡으려 합니다. ${dmd(G.day+5)}까지 연 ${money(need)}로 다시 제의하면 우리 쪽으로 옵니다.`; }
function cmCtrOf(c){ const X=G.poachCtr&&c&&G.poachCtr[c.id]; return X&&X.exp>=G.day?X:null; }
/* 매일: 코치 시장 경쟁 */
/* 같은 은퇴 선수(OB)에서 나온 코치가 두 구단에 동시에 있으면(예전 빼 오기 버그로 생긴 저장본) 우리 쪽을 남기고 다른 구단 쪽은 새 코치로 바꾼다(사용자 11-11) */
function coachDedupe(){ if(!G.coach)return 0; const seen=new Map(); let n=0; const ids=[G.user,...G.teams.map(t=>t.id).filter(x=>x!==G.user)];
  for(const tid of ids){ const C=G.coach[tid]; if(!C)continue; for(const k of CKEYS){ const c=C[k]; if(!c||!c.ob)continue; if(!seen.has(c.ob)){ seen.set(c.ob,c); continue; } if(seen.get(c.ob)===c)continue; if(tid===G.user&&!G.unemp)continue;
    const r=mkCoach(k); staffCt(r,ri(1,2)); C[k]=r; coachInterimLeft(tid,c); n++; } } return n; }
function cmDaily(){ try{ coachDedupe(); }catch(e){} try{ pcDaily(); }catch(e){} /* 플레잉코치(99c_playing_coach) */ if(!staffOff()){ try{ mgrReqDaily(); }catch(e){} try{ mgrOffice.daily(); }catch(e){} } try{ ownReqDaily(); }catch(e){} try{ schDaily(); }catch(e){} try{ coachStaySettle(); }catch(e){} /* 12-18 QC #1: incumbent leaves once the joiner works */ if(!G.coach||staffOff())return; /* 12-16 staff off (24n): no AI coach market, raids or manager requests */ const o=dobj(G.day);
  if(o.d===1)try{ cmAiMonthly(); }catch(e){}
  if(CM_RAID_M.includes(o.m)&&o.d===20&&poachOff())try{ cmRaid(); }catch(e){} /* 비시즌 매달(공략 방지: 11·12월 두 번만 피하면 끝나던 것) */
  try{ staffMoveClean(); }catch(e){} /* 계약 정리 기간이 끝나면 걸려 있던 제안은 없던 일(89d) */
  for(const r of (G.cmRaid||[]).filter(r=>r.exp<G.day)){ const c=cmMine(r); if(!c){ G.cmRaid=G.cmRaid.filter(x=>x!==r); continue; } const mine=cmOurs(r); /* 단장이 떠나도 제안은 그 구단에서 기한에 본인이 정한다(검수 11-09zv #14) */
    if(cmScore(c,r.from??G.user,c.sal,r.role,true)>=cmScore(c,r.tid,r.sal,r.to,false)){ G.cmRaid=G.cmRaid.filter(x=>x!==r); if(mine)note('코치',`${c.name} 코치는 고민 끝에 남기로 했습니다.`); } else { const s=cmLeave(r); if(mine)note('코치',s); } }
  if(G.poachCtr)for(const k in G.poachCtr)if(G.poachCtr[k].exp<G.day)delete G.poachCtr[k]; }
/* 옛 저장: AI 구단 스카우트가 4명보다 적으면 채운다(스카우트 정원이 늘었다) */
function stFill(){ if(!G.lgStaff)return 0; let n=0; for(const tid in G.lgStaff){ const L=G.lgStaff[tid]; if(!L||!team(+tid))continue; while(L.sc.length<ST_SC_N[0]){ const s=stAttr(mkScout(ri(1,2))); s.loy=ri(20,50); L.sc.push(s); n++; } stSync(+tid); } return n; }
/* 효과: 컨디셔닝코치 지도력이 부상 위험을 조금 줄인다(±5% 안). 빈자리면 약간 늘어난다 */
function coachCondMult(tid){if(tid==null||!G.coach?.[tid])return 1;const C=coachesOf(tid),v=k=>coachSpecialtyV(C[k],tid,'sta')*.65+coachSpecialtyV(C[k],tid,'rehab')*.35;return clamp(1-(v('cn')*.55+v('fn')*.2+v('rh')*.25-55)/500,.95,1.04);} /* 기존 예방 효과의 몫을 세 보직이 나눈다. */
/* 무작위로 만든 코치·감독도 선수 출신처럼 보이게(초기 세계·후보가 모자랄 때만 만든다) */
function exCareer(role){ const pos=['pc','fp','bp','rs','ap'].includes(role)?pick(['투수','투수','불펜 투수']):['cc','fc'].includes(role)?'포수':pick(['내야수','외야수','내야수']); let t=''; try{ t=G&&G.teams&&G.teams.length?tshort(pick(G.teams).id)+' ':''; }catch(e){} return `전 ${t}${pos}(통산 ${ri(3,15)}시즌)`; }
