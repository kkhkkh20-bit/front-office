/* ===== KBO 2차 드래프트 (2023년 부활, 격년: 홀수 해 시즌 뒤 11월) =====
   출처: KBO 이사회 2023.7 부활 결정(뉴스서울·inews24 보도), 2025.11.19 시행 보도(시대일보·뉴시스 2025.11.18~19).
   - 구단마다 35명을 보호하고, 나머지 중에서 다른 구단이 직전 시즌 성적 역순으로 3라운드까지 지명한다. 하위 3개 구단은 4·5라운드도 있다(최대 5명).
   - 앞 라운드를 건너뛰어도 다음 라운드에 지명할 수 있다. 한 구단에서는 최대 4명까지만 데려갈 수 있다.
   - 양도금(지명 구단 → 원소속 구단): 1라운드 4억, 2라운드 3억, 3라운드 2억, 4라운드 이하 1억. 계약은 그대로 이어진다.
   - 지명 대상 제외: 외국인, 입단 1~3년 차(올해 지명 신인 포함), 육성선수, 군 보류 선수, 이번 겨울 FA 계약 선수.
   - KBO 규약 제182조(2025 개정): 1라운드 지명자는 다음 두 시즌 중 한 시즌에 1군 50일, 2라운드는 30일 이상 등록(한 시즌 부상자·재활 명단 30일 이상이면 인정). 채우기 전에는 트레이드 금지.
     보상선수·다음 2차 드래프트로 옮기면 마지막 보유 구단이 의무를 진다. 못 채우면 원소속 구단으로 돌아가고 원소속 구단이 양도금 50%를 처음 지명 구단에 돌려준다(원하지 않으면 자유계약, 반환 없음) */
const SD_PROT=35, SD_RD=3, SD_XRD=2, SD_LOSS=4, SD_FEE=[400,300,200,100], SD_REG=[50,30], SD_OPEN=[11,12], SD_DAY=[11,19];
const sdYear=y=>y>=2023&&y%2===1;
const sdFee=rd=>SD_FEE[Math.min(rd,4)-1];
/* shortcut: 게임 시작 때 만든 선수는 지명 기록이 없어 만 21세 이하를 입단 3년 차 이내로 본다. 시작 선수가 다 지명 기록을 갖게 되면 지운다 */
/* cafe 12-18: a roster-file player with a 지명 연도 (p.rsDraft.y) is judged by that year, like a game draft */
function sdExempt(p){ const y=G.year; return !!(p.foreign||p.ys||p.prospect||p.joinY>y||(p.draft?p.draft.y>=y-3||(p.draft.y===y-4&&p.mil&&p.mil.pf!=null):proDraftY(p)!=null?proDraftY(p)>=y-3:p.age<=21)||milServing(p)||(p.lastFA!=null&&p.lastFA>=y)||sdCompIn(p)||sdLate(p)); }
/* KBO: 2차 드래프트 실시 전 FA 보상선수로 옮긴 선수는 지명 자동 제외(보호명단 제출 뒤 합류해도 같고, 원소속 구단도 되찾을 수 없다). 이번 시즌이 끝난 뒤 옮겨 지금 그 구단에 있는 선수만(카페 11-21). 영입 기록(acqStamp)으로 본다 */
function sdCompIn(p){ const a=p.acq; return !!a&&a.k==='보상선수'&&a.y===G.year&&a.tid===p.team&&a.d>(G.cal&&G.cal.end!=null?G.cal.end:dnum(G.year,10,1)); }
function sdWhyOut(p){ return sdCompIn(p)?'이번 겨울 FA 보상선수로 합류 · 자동 보호':sdLate(p)?'보호 명단 제출 뒤 합류 · 자동 보호':''; } /* 2차 드래프트 화면 안내 */
/* cafe 12-14: a club's list is confirmed when it is first submitted (user) or on the start day (AI, unsubmitted). A player who was not on the eligible list it chose from
   (joined later: overseas return, FA, tryout, trade, or became eligible later) is not draftable this round and takes no protection slot, like an FA compensation player (sdCompIn).
   KBO hands the clubs the unprotected list made from the submitted lists, so a later signing is not on it. snap = first-submission pool ids; saves without one keep the old rule. Also used by the expansion draft (89) */
function protLate(snap,p){ return !!snap&&!!p&&!snap.includes(p.id); }
function sdLate(p){ const S=typeof G!=='undefined'&&G&&G.sd2; return !!S&&S.y===G.year&&S.stage!=='done'&&p.team!=null&&protLate(S.snap&&S.snap[p.team],p); }
function sdPool(tid){ return Object.values(G.players).filter(p=>p.team===tid&&!sdExempt(p)); }
function sdProtAI(tid){ const L=new Map(sdPool(tid).map(p=>[p.id,legKeep(p)?1:0])); return sdPool(tid).sort((a,b)=>(L.get(b.id)||0)-(L.get(a.id)||0)||keepScore(b)-keepScore(a)).slice(0,SD_PROT).map(p=>p.id); } /* 보호는 전력 순(연봉 비용을 빼지 않는다): 비싼 주전이 명단 밖으로 나오지 않게(카페 11-08) */
function sdSeq(order){ const s=[]; for(let rd=1;rd<=SD_RD+SD_XRD;rd++)(rd<=SD_RD?order:order.slice(0,3)).forEach(tid=>s.push({rd,tid})); return s; }
function sdLost(tid){ return G.sd2.seq.filter(s=>s.pid&&s.from===tid).length; }
/* 지명 후보: 다른 구단의 보호명단 밖 선수. 이번 드래프트로 이미 옮긴 선수와 4명을 잃은 구단 선수는 뺀다 */
function sdCands(tid){ const S=G.sd2; const taken=new Set(S.seq.map(s=>s.pid).filter(Boolean)); /* 지명이 시작되면 보호명단은 확정: 후보 조회가 명단을 다시 짜지 않는다(검수 11-06). AI 명단은 지명 시작 때(sdStart) 한 번 새로 짠다 */
  return G.teams.filter(t=>t.id!==tid&&sdLost(t.id)<SD_LOSS).flatMap(t=>sdPool(t.id).filter(q=>!taken.has(q.id)&&!(S.prot[t.id]||[]).includes(q.id)&&(!S.pool||(S.pool[t.id]||[]).includes(q.id)))); } /* 지명 시작 뒤 영입한 선수는 새 구단이 보호할 기회가 없었다: 시작 때 명단 대상만(검수 11-08) */
function sdCash(tid){ let c=team(tid).cash||0; if(tid===ME()){ const P=G.spend||{}; c+=(P.compIn||0)+(P.coachCompIn||0)+(P.tradeIn||0)-(P.comp||0)-(P.rel||0)-(P.faB||0)-(P.trC||0); } return c-(team(tid).faBDue||0)-(typeof faCompReserve==='function'?faCompReserve(tid):0)-champFundReserve(tid)-loanHold(tid); } /* loanHold: loan principal the next settlement takes (19b) */ /* 우리 양도금·보상금은 결산 장부에 쌓이고 트레이드 약정 현금도 이미 쓴 돈이다. 이직 때 장부는 옛 구단 현금으로 정산되므로 장부만 보면 이중 계산이 없다(검수 11-09f) */ /* 단장 결정 지출 장부(etc) 전체를 여기서 빼지 않는다: 모기업 구단의 etc는 구단주 지원 예산이 메우는 몫이라 빼면 spendPay가 현금이 있어도 전액을 지원 예산으로 돌려 시설 투자 이력이 어긋났고(검수 11-09zza), 독립구단 행사·연수 자금(fanCashWhy·coachStudyFunds 등)은 etc-trC를 따로 빼므로 두 번 빠졌다. 약정 트레이드 현금(trC)만 뺀다(검수 308~429 회귀 수정) */
/* 쓸 수 있는 돈: 모기업 구단은 보유 현금 + 구단주 지원 목표 안의 예산 여유(실제 KBO처럼 모기업이 예산 안에서 대 준다). 약정 현금·양도금 장부는 이미 예산 여유에 들어 있다. 독립구단은 현금만(피드백 11-09j) */
/* cafe 11-27 (spend did not lower cash or 영입 가능액): two pools, goal room first, then own cash. (a) settlement first covers the deficit from cash (finSelfCover), so that share (selfCL) is no longer free cash;
   before, spending inside the self-cover band left both numbers unchanged. (b) Over the owner goal the overrun comes out of own cash; the old max(0,roomGoal) clamp let every further spend leave the chip unchanged until the support cap.
   Equivalent: cash + goal support - projected net deficit. Settlement is unchanged (the owner still covers up to the cap with the trust penalty), so this is a budget limit, not a cash forecast */
/* Operating funds (owner 12-02, cafe 마스터쉐프: 104억 in cash but no 4억 spring camp because 영입 가능액 was 0). Running costs such as camps and coach study are paid from cash the way a real club runs its year: the projected-deficit hold and the owner budget room only limit signings. Hard obligations stay held (loan repayment due, FA compensation, champion-fund return, deferred FA bonus). AI clubs: spendable is already cash-based, unchanged (parity: both pay from cash) */
// The user's unpaid operating commitments reduce free cash at an
// independent club. Trade cash is already held in sdCash. Immediate
// payments already left the bank. Merchandise offsets its own event only.
function opsUnpaid(S){
  return Math.max(0,(S.etc||0)-(S.trC||0))+Math.max(0,S.xinc||0)+Math.max(0,S.dev||0)+
    Math.max(0,(S.fan||0)-(S.goods||0)-(S.merch||0));
}
/* Only the annual operating account can use predicted receipts. Hold
   immediately payable obligations and any additional marketing expense.
   Actual cash, FA holds and the salary cap do not change on a quote. */
function opsRevenueRoom(t,credit,marketing){
  const r=t.b3;
  if(!r?.rev)return 0;
  const mk=G.mktT?.[t.id];
  marketing=marketing??(b3MeRun(t.id)?G.marketing:mk?.fy===r.fy?mk.v:2000);
  return Math.max(0,credit-Math.max(0,marketing-r.rev.marketing)-Math.max(0,-(r.mo||0)));
}
function opsFunds(tid,refund=0,cashRefund=refund){
  const t=team(tid);
  if(!t)return 0;
  const x=b3OpsFungible(tid);
  if(x!=null){
    // Apply a cancellation before flooring a negative balance at zero.
    // Returning a booking first pays down any uncovered shortfall.
    if(tid===ME()&&!t.indie)return Math.max(0,x+refund);
    const booked=tid===ME()?opsUnpaid(G.spend||{}):0;
    const cash=sdCash(tid)-(t.indie?newStadDue(tid):0)-booked;
    const advance=opsRevenueRoom(t,b3Revenue(tid,t.b3)?.credit||0);
    return Math.max(0,Math.min(x+refund,cash+cashRefund+advance));
  }
  // Keep the pre-budget pool during world construction.
  const sp=spendable(tid);
  if(tid!==ME()||t.indie)return Math.max(0,sp)+refund;
  const hold=(t.faBDue||0)+(typeof faCompReserve==='function'?faCompReserve(tid):0)+champFundReserve(tid)+loanHold(tid);
  return Math.max(0,sp,(t.cash||0)-hold)+refund;
}
/* A renewed owner budget can already include part of the increase. Do
   not count it again. The cash test for an independent stadium stays. */
function spendForecast(t,b){
  if(t.indie||t.id!==ME()||!t.b3?.rev)return 0;
  return Math.min(Math.max(0,b.extra||0),b3Revenue(t.id,t.b3,b)?.credit||0);
}
function spendable(tid){ const t=team(tid); if(tid!==ME()||t.indie)return sdCash(tid)-(t.indie?newStadDue(tid):0); /* 독립구단은 결산 때 낼 신구장 분담금도 쓸 수 없는 돈(AI 포함, 검수 11-09zza) */ const b=budget(); return (t.cash||0)-(b.selfCL||0)+Math.min(b.roomGoal,b.roomCap)+spendForecast(t,b)-(t.faBDue||0)-(typeof faCompReserve==='function'?faCompReserve(tid):0)-champFundReserve(tid)-loanHold(tid); }
/* cash-display 12-12 (cafe: 운영 75억 left but 쓸 수 있는 돈 0원): spendable() split into its terms for screens. Same terms, same order, so the sum equals spendable() exactly. Display only */
function spendableParts(tid){ const t=team(tid), P=[], add=(k,l,v)=>P.push({k,l,v}), fc=typeof faCompReserve==='function'?faCompReserve(tid):0; add('cash','보유 현금',t.cash||0);
  if(tid!==ME()||t.indie){ if(tid===ME()){ const S=G.spend||{}; add('book','결산 장부 정산분',(S.compIn||0)+(S.coachCompIn||0)+(S.tradeIn||0)-(S.comp||0)-(S.rel||0)-(S.faB||0)-(S.trC||0)); } }
  else { const b=budget(); add('self','결산 때 현금으로 메울 적자',-(b.selfCL||0)); add('room','예산 여유(구단주 지원)',Math.min(b.roomGoal,b.roomCap)); const inc=spendForecast(t,b); if(inc)add('forecast','추가 예상 수입',inc); }
  add('faB','FA 계약금 미지급',-(t.faBDue||0)); add('faComp','FA 보상금 유보',-fc); add('champ','특별 자금 반환금',-champFundReserve(tid)); add('loan','올해 대출 상환',-loanHold(tid));
  if(t.indie)add('stad','신구장 분담금',-newStadDue(tid)); return P; }
/* one-line reason for a refusal: "쓸 수 있는 돈 0원 = 보유 현금 -178.44억 · 예산 여유 -7.44억 · 유보금 0원" */
function spendWhy(tid=G.user){ const P=spendableParts(tid), tot=P.reduce((a,x)=>a+x.v,0), sm=v=>v<0?'-'+money(-v):money(v), g=k=>P.find(x=>x.k===k);
  const rs=P.filter(x=>!['cash','book','self','room','forecast'].includes(x.k)&&x.v), rsv=-rs.reduce((a,x)=>a+x.v,0);
  const L=[`보유 현금 ${sm(g('cash').v)}`]; if(g('book')&&Math.round(g('book').v))L.push(`결산 장부 정산분 ${sm(g('book').v)}`); if(g('self')&&Math.round(g('self').v))L.push(`결산 때 현금으로 메울 적자 ${sm(g('self').v)}`); if(g('room'))L.push(`예산 여유 ${sm(g('room').v)}`);
  if(g('forecast'))L.push(`추가 예상 수입 ${money(g('forecast').v)}`);
  L.push(`유보금 ${money(rsv)}${rs.length?`(${rs.map(x=>`${x.l} ${money(-x.v)}`).join(', ')})`:''}`);
  return `쓸 수 있는 돈 ${money(Math.max(0,tot))}${tot<0?`(합계 ${sm(tot)})`:''} = ${L.join(' · ')}`; }
function spendRoom(){ const t=team(G.user); return t.indie?0:Math.max(0,spendable(G.user)-(t.cash||0)); } /* 그중 구단주 지원 여유(화면 안내용) */
/* 지출: 보유 현금에서 먼저, 모자란 몫은 단장 결정 지출로 장부에 올려 결산 때 구단주 지원(적자 보전)이 메운다 */
function spendTxt(){ const t=team(G.user), a=Math.max(0,spendable(G.user)), r=typeof faCompReserve==='function'?faCompReserve(G.user):0;
  const held=(r?` · 미결 FA 보상금 ${money(r)} 유보`:'')+(champFundReserve(G.user)?` · 특별 자금 반환금 ${money(champFundReserve(G.user))} 유보`:'');
  if(b3Of(G.user)){ const m=v=>v<0?'-'+money(-v):money(v); return `영입 예산 ${m(b3Left(G.user,'s'))} 남음 · 연봉 예산 ${m(b3Left(G.user,'p'))} 남음${held}`; } /* owner 12-02 three budgets (19d) */
  return t.indie?`영입 가능액(확정 지출을 뺀 가용 현금) ${money(a)}${newStadDue(G.user)?' · 신구장 분담금 제외':''}${held}`:`영입 가능액 ${money(a)} · 보유 현금 ${money(Math.max(0,t.cash||0))} · 구단주 지원 여유 ${money(spendRoom())}${held}`; }

function spendPay(c,cx){ const t=team(G.user), k=t.indie?c:clamp(Math.min(t.cash||0,sdCash(G.user)),0,c); t.cash-=k; if(c>k){ G.spend.etc=(G.spend.etc||0)+c-k; if(cx)G.spend.etcCx=(G.spend.etcCx||0)+c-k; } return k; } /* cx: capex (stadium/facility) overflow, kept out of the 운영비 budget (19d) */ /* 돌려주는 값: 현금에서 낸 몫. 트레이드 약정 현금·양도금처럼 이미 장부에 잡힌 돈은 현금에서 다시 쓰지 않는다(검수 11-09zza) */
const sdSubd=tid=>{ const S=G.sd2; return !!S&&(!!(S.subs&&S.subs[tid])||S.sub===tid); }; /* 구단별 제출 여부: 이직해도 전 구단 제출 명단이 남는다(검수 11-09f) */
function sdBackWhy(o){ if(Math.max(rosterN(o.from),rosterProj(o.from))>=ROSTER_MAX)return `다음 개막 예상 인원이 정원 ${ROSTER_MAX}명에 찼습니다. 선수를 정리한 뒤 복귀를 받으세요.`;
  const r=Math.round(o.fee/2); return signFunds(o.from)<r?`반환금 ${money(r)}을(를) 낼 자금이 모자랍니다.`:''; }
/* 12-17 QC: whether the original club wants him back. A full roster or short cash does not refuse him (sdBackDo waits for room, then keeps him where he is) */
const sdBackAI=(p,o)=>aiVal(team(o.from),p)>=0;
/* Days of grace when the return is blocked (full roster/cash). User: the 5-day decision, then one extension of SD_BACK_EXT days. AI: the same window, retried daily (sdBackQ) */
const SD_BACK_EXP=5, SD_BACK_EXT=7;
const sdBackEnd=o=>(o.bd??G.day)+SD_BACK_EXP+SD_BACK_EXT;
/* Final fallback when the return is still blocked at the end of the window: the obligation ends and he stays with the club that holds him (no release, no settlement) */
function sdBackStay(p,o){ sdObMark(p,o,'stay');
  if(o.to===G.user||o.from===G.user||o.dt===G.user)note('드래프트',`${p.name}의 2차 드래프트 복귀 기한(${dmd(sdBackEnd(o))})까지 ${tname(o.from)}이(가) 복귀를 받을 수 없어(${sdBackWhy(o)||'복귀 기한 경과'}) ${tname(o.to)}에 그대로 남습니다. 의무 등록은 끝나고, 양도금 반환·방출 정산은 없습니다.`,p.id); }
/* AI-side waiting returns (same window as the user's extended decision) */
function sdBackQ(){ const Q=G.sd2bq; if(!Q||!Q.length)return; G.sd2bq=Q.filter(x=>{ const p=G.players[x.pid], o=x.o;
  if(!p||p.team!==o.to){ sdObMark(p||{id:x.pid},o,p&&p.team===o.from?'home':!p||p.team==null?'rel':'moved'); return false; }
  // Anchor undated saves once. The deadline itself is still playable.
  if(o.bd==null)o.bd=G.day;
  if(G.day>sdBackEnd(o)){ sdBackStay(p,o); return false; }
  if(!sdBackWhy(o)){ sdBackDo(p,o,true); return false; }
  return true; }); if(!G.sd2bq.length)delete G.sd2bq; }
function sdOpen(){ if(G.sd2&&G.sd2.y!==G.year){ const o=G.sd2; (G.sd2h=G.sd2h||{})[o.y]={y:o.y,stage:'done',done:o.done,seq:o.seq.filter(s=>s.pid)}; } /* 지난 회차는 지명 결과만 보관 */ const order=(G.last&&G.last.y===G.year&&G.last.order?kboFinalOrder({order:G.last.order,champ:G.last.ps&&G.last.ps.champ,runner:G.last.ps&&G.last.ps.runner}):standingsNow()).map(x=>x.tid).reverse(); /* 성적 역순 = KBO 최종 순위의 역순(카페 11-21) */
  const prot={}; for(const t of G.teams)if(t.id!==ME())prot[t.id]=sdProtAI(t.id);
  G.sd2={y:G.year,stage:'protect',exp:Math.max(dnum(G.year,...SD_DAY),G.day+5),order,prot,seq:sdSeq(order),cur:0};
  wire('2차 드래프트',`${G.year} 2차 드래프트: 구단별 보호선수 ${SD_PROT}명 명단 제출`,{});
  if(G.unemp)return; const my=order.indexOf(G.user)+1;
  mail('운영팀',`${G.year} 2차 드래프트: 보호선수 최대 ${SD_PROT}명을 정하세요`,`격년으로 열리는 2차 드래프트입니다. ${dmd(G.sd2.exp-1)}까지 보호선수를 최대 ${SD_PROT}명 내세요. 1명부터 낼 수 있고, 빈자리는 자동으로 채우지 않습니다. 다른 구단은 명단 밖 선수를 지명해 데려가며, 우리 구단에서는 최대 ${SD_LOSS}명이 나갈 수 있습니다.\n\n저절로 빠지는 선수: 외국인, 입단 1~3년 차, 군 복무를 마친 4년 차, 육성선수, 군 보류, 이번 겨울 FA 계약.\n지명 순서는 지난 시즌 성적 역순이고 우리는 ${my}번째입니다.${my<=3?' 하위 3개 구단이라 4·5라운드까지 최대 5명을 뽑을 수 있습니다.':''} 양도금은 1라운드 4억, 2라운드 3억, 3라운드 2억, 4라운드 이하 1억입니다.`,{imp:true,kind:'드래프트',acts:[{l:'보호명단 정하기',a:'go',v:'transfer:kbo'}]});
  mail(FROM['드래프트']||'프런트',`2차 드래프트 보호선수 최대 ${SD_PROT}명을 정하세요`,`2차 드래프트 보호선수 최대 ${SD_PROT}명을 정하세요. ${dmd(G.sd2.exp)}에 지명이 시작되며, 그 전날까지 고칠 수 있습니다.`,{imp:true,kind:'드래프트',acts:[{l:'보호명단 정하기',a:'go',v:'transfer:kbo'}]}); } /* 요약 알림도 웨이버·2차 드래프트 화면으로(검수 11-07: 신인 드래프트로 감) */
function sdSubmit(ids){ const S=G.sd2; if(!S||S.stage!=='protect'||G.unemp)return '보호선수 명단을 낼 때가 아닙니다.'; const pool=new Set(sdPool(G.user).map(q=>q.id));
  const L=[...new Set(ids)].filter(x=>pool.has(x)).slice(0,SD_PROT); if(!L.length&&pool.size)return `보호선수를 한 명 이상 고르세요. 내지 않으면 ${dmd(S.exp)}에 운영팀이 대신 정합니다.`; /* 빈 명단은 제출로 보지 않는다(검수 11-06) */ if(!(S.snap&&S.snap[G.user]))(S.snap=S.snap||{})[G.user]=[...pool]; S.prot[G.user]=L; S.sub=G.user; (S.subs=S.subs||{})[G.user]=1; /* 제출한 구단: 이직하면 새 구단에는 따라가지 않는다(검수 11-08d) */ return `보호선수 ${S.prot[G.user].length}명 명단을 냈습니다.${L.length<Math.min(SD_PROT,pool.size)?' 빈자리는 추가로 보호하지 않아 나머지는 명단 밖에 남습니다.':''} ${dmd(S.exp)}에 지명이 시작됩니다. 그 전까지는 고칠 수 있습니다.`; }
function sdStart(){ const S=G.sd2;
  for(const t of G.teams){ if(sdSubd(t.id)){ const L0=S.prot[t.id]||[], ids=new Set(sdPool(t.id).map(q=>q.id)), L=L0.filter(x=>ids.has(x)); for(const id of sdProtAI(t.id)){ if(L.length>=Math.min(L0.length,SD_PROT))break; if(!L.includes(id))L.push(id); } S.prot[t.id]=L; } /* 제출한 명단은 이직해도 지킨다(검수 11-09f). 그사이 떠난 보호 선수 자리는 운영팀 순서로 채운다 */
    else if(t.id!==ME())S.prot[t.id]=sdProtAI(t.id); } /* 보호 기간에 바뀐 AI 선수단을 반영해 지명 시작 때 확정 */
  if(!sdSubd(G.user)&&!G.unemp){ S.prot[G.user]=sdProtAI(G.user); note('드래프트','2차 드래프트 보호선수 명단을 운영팀 기준(현재 능력·성장 여지·나이·계약)으로 냈습니다.'); }
  S.pool={}; for(const t of G.teams)S.pool[t.id]=sdPool(t.id).map(q=>q.id); S.stage='pick'; sdRun(); }
/* 지명할 수 없는 이유(정원·양도금 현금·다음 시즌 상한): AI 지명·우리 지명·지명 화면이 같은 판정(검수 11-09ze). pid 없으면 구단 전체 조건만 */
function sdWhy(tid,rd,pid){ if(Math.max(rosterN(tid),rosterProj(tid))>=ROSTER_MAX)return {k:'정원 초과',t:`다음 개막 예상 인원이 정원 ${ROSTER_MAX}명에 찼습니다. 한 명을 정리해야 지명할 수 있습니다.`};
  if(Math.min(signFunds(tid),tid===ME()?Infinity:sdCash(tid))<sdFee(rd))return {k:'현금 부족', /* 19d: AI pays the fee in cash at once, so it needs the cash and the 영입 예산 */t:`양도금 ${money(sdFee(rd))}을(를) 낼 돈이 모자랍니다(${tid===ME()?spendTxt():'영입 예산 '+money(Math.max(0,signFunds(tid)))}).`}; /* 양도금을 낼 현금(검수 11-07·11-08) */
  if(pid!=null){ const pw=wvPayWhy(tid,G.players[pid]); if(pw)return {k:'연봉 예산',t:pw}; } /* 12-06m market review: the inherited contract needs the 연봉 예산 (same check as a waiver claim), every club */
  if(pid!=null){
    const why=inheritedFundsWhy(tid,G.players[pid],sdFee(rd));
    if(why)return {k:'이적자금 부족',t:why};
  }
  if(pid!=null){ const a=capPayAs(tid,[pid],[]), c=capOf(sponSeason())*aiCapMul(team(tid)); if(a>c){ const sy=sponSeason(), over=a-capOf(sy), x=capTaxEst(over,tid,sy); /* 12-17 QC: the expected tax (13_roster capTaxEst: rate by consecutive overages, exemption), not the whole overage */
    return {k:'상한 초과',t:over>0?`상한 ${money(over)} 초과 · 예상 세금 ${money(x.tax)}`:`구단 연봉 상한 ${money(c)} 초과`,h:`지명하면 다음 시즌 샐러리캡 반영액이 ${money(a)}(으)로 상한 ${money(capOf(sy))}을(를) ${money(over)} 넘습니다. ${x.n}회째 초과라 과세분${x.exempt?`(면제 ${money(x.exempt)} 뺀 ${money(x.taxable)})`:''}의 ${Math.round(capRate(x.n)*100)}%인 ${money(x.tax)}을(를) 경쟁균형세로 냅니다(시즌 결산 기준 예상).${x.pen?' 3회 연속 초과라 다음 해 1라운드 지명 순서도 밀립니다.':''}`,soft:tid===G.user}; } } return null; } /* 상한 초과는 실제 규정처럼 막지 않고 세금을 낸다(우리 구단은 경고만, AI는 상한 안에서만 지명) */
/* 12-17 QC: how many candidates this club can pick now (hard reasons only; the cap warning still allows a pick). k: the most common blocking reason */
function sdPickN(tid,rd){ const W0=sdWhy(tid,rd), C=sdCands(tid); if(W0)return {n:0,all:C.length,k:W0.k}; let n=0; const K={}; for(const q of C){ const w=sdWhy(tid,rd,q.id); if(!w||w.soft)n++; else K[w.k]=(K[w.k]||0)+1; } return {n,all:C.length,k:Object.keys(K).sort((a,b)=>K[b]-K[a])[0]||''}; }
const sdPickNTxt=P=>`지명 가능 0명 · ${P.k==='연봉 예산'?'연봉 예산 부족':P.k||'조건 미충족'}`;
function sdAiPick(tid,rd){ if(sdWhy(tid,rd))return null; const t=team(tid); let best=null,bv=-1e9; for(const q of sdCands(tid)){ if(sdWhy(tid,rd,q.id))continue; /* 다음 시즌 샐러리캡 안에서만 */ const v=aiVal(t,q); if(v>bv){ bv=v; best=q; } } return best&&bv>=sdFee(rd)/100?best.id:null; }
function sdTake(s,pid){ const q=G.players[pid]; const from=q.team, fee=sdFee(s.rd); termsCarry(q,s.tid); /* 계약은 이어진다: 성과 옵션·구단 옵션·옵트아웃·거부권도 승계(계약금 상한 반영·주전 약속은 원구단 몫) */ q.listed=false; if(from===G.user&&G.lineup)for(const k in G.lineup)if(G.lineup[k]===pid)delete G.lineup[k];
  payOut(s.tid,fee,'comp'); payIn(from,fee); Object.assign(s,{pid,from,fee,nm:q.name});
  if(s.rd<=SD_REG.length)q.sd2={y:G.year,d:G.day,rd:s.rd,from,to:s.tid,dt:s.tid,fee,need:SD_REG[s.rd-1],reg:0};
  story(q,`${G.year} 2차 드래프트 ${s.rd}라운드로 ${tname(s.tid)} 이적`,'move'); acqStamp(q,'2차 드래프트',s.tid,{rd:s.rd}); mvLog('2차 드래프트',q,from,s.tid,`${s.rd}라운드 · 양도금 ${money(fee)}`,fee);
  wire('2차 드래프트',`${tshort(s.tid)}, ${s.rd}라운드 ${q.name}(${posLabel(q)}, 전 ${tshort(from)}) 지명`,{tid:s.tid,ref:pid});
  if(from===G.user)note('드래프트',`2차 드래프트: ${tname(s.tid)}이(가) ${s.rd}라운드로 ${q.name}을(를) 데려갔습니다. 양도금 ${money(fee)}을(를) 받습니다.`,pid); }
/* 우리 차례에서 멈춘다. quiet: 화면에서 지명한 직후라 따로 알리지 않는다 */
function sdRun(quiet){ const S=G.sd2; if(!S||S.stage!=='pick')return;
  while(S.cur<S.seq.length){ const s=S.seq[S.cur];
    if(s.tid===ME()){ const can=Math.max(rosterN(s.tid),rosterProj(s.tid))<ROSTER_MAX&&sdCands(s.tid).length; if(can&&signFunds(s.tid)<sdFee(s.rd))note('드래프트',`2차 드래프트 ${s.rd}라운드: 양도금 ${money(sdFee(s.rd))}을(를) 낼 현금이 없어 건너뛰었습니다.`); /* 아무도 지명할 수 없으면 멈추지 않는다(검수 11-09f) */
      else if(can){ if(S.wait!==S.cur){ S.wait=S.cur; S.exp=G.day+1; if(!quiet){ const P=sdPickN(s.tid,s.rd), t=`2차 드래프트 ${s.rd}라운드, 우리 차례입니다. ${P.n?'지명하거나 건너뛰세요':`${sdPickNTxt(P)}. ${P.k==='연봉 예산'?'예산을 조정해 지명하거나 건너뛰세요':'조건을 맞춰 지명하거나 건너뛰세요'}`}(내일까지 정하지 않으면 건너뜁니다).`; /* 12-17 QC: say when nobody is pickable (no auto-skip) */ mail(FROM['드래프트']||'운영팀',headline(t),t,{imp:true,kind:'드래프트',acts:[{l:'2차 드래프트에서 지명',a:'go',v:'transfer:kbo'}]}); } /* 신인 드래프트 화면이 아니라 웨이버·2차 화면으로(사용자 제보 11-15) */ } return; } }
    else { const id=sdAiPick(s.tid,s.rd); if(id)sdTake(s,id); }
    if(!s.pid)s.pass=true; S.cur++; }
  S.stage='done'; S.done=G.day; const P=S.seq.filter(s=>s.pid);
  news('드래프트',`${G.year} 2차 드래프트 ${P.length}명 이동`,P.length?P.map(s=>`${s.rd}라운드 ${tshort(s.tid)}: ${s.nm}(전 ${tshort(s.from)})`).join('\n'):'지명된 선수가 없습니다.',0);
  if(!G.unemp){ const got=P.filter(s=>s.tid===G.user), lost=P.filter(s=>s.from===G.user); note('드래프트',`2차 드래프트가 끝났습니다. 데려온 선수 ${got.length}명${got.length?`(${got.map(s=>s.nm).join(', ')})`:''}, 내준 선수 ${lost.length}명${lost.length?`(${lost.map(s=>s.nm).join(', ')})`:''}.`); } }
function sdPick(pid){ const S=G.sd2; if(!S||S.stage!=='pick')return '2차 드래프트 지명 시간이 아닙니다.'; const s=S.seq[S.cur]; if(!s||s.tid!==G.user)return '우리 차례가 아닙니다.';
  if(pid!=null){ if(!sdCands(G.user).some(q=>q.id===pid))return '지명할 수 없는 선수입니다(보호선수이거나 원소속 구단이 이미 4명을 잃음).'; const w=sdWhy(G.user,s.rd,pid); if(w&&!w.soft)return w.t; sdTake(s,pid); } /* 검수 11-08: 플레이어만 현금 없이 지명하던 차이 */ else s.pass=true;
  S.cur++; sdRun(true); return pid!=null?`${s.rd}라운드에서 ${G.players[pid].name}을(를) 지명했습니다. 양도금 ${money(s.fee)}.`:`${s.rd}라운드 지명을 건너뛰었습니다.`; }
/* 정규시즌이 끝난 다음 날: 1·2라운드 지명자의 1군 등록일수를 더하고, 두 시즌 안에 못 채우면 원소속 구단으로 돌려보낸다 */
/* 올해 원소속 구단이 아닌 곳에서 1군에 등록한 날. 등록 기록이 없는 옛 저장은 1군 경기 수로 어림한다(검수 11-09f: 전부 채운 것으로 보던 것) */
function sdRegN(p,o){ if(G.regTrk===G.year){ const R=p.regD&&p.regD.y===G.year?p.regD:null; if(!R)return 0;
    /* 구단 구분 없는 옛 기록(R.n, 구단별 기록을 시작한 뒤에는 그 전 몫 R.n0): 올해 원소속 구단을 거치지 않았으면 모두 다른 구단 몫. 다른 두 구단 사이 이적으로 0일이 되지 않게(검수 11-09ze) */
    const old=R.tm?(R.n0||0):R.n, home=(p.tLog||[]).some(x=>x.y===G.year&&G.cal&&x.d>=G.cal.open&&x.d<=G.cal.end&&(x.f===o.from||x.t===o.from));
    return (R.tm?Object.keys(R.tm).reduce((a,k)=>a+(+k===o.from?0:R.tm[k]||0),0):0)+(home?0:old); }
  /* shortcut: 투수 1경기=3일·야수 1경기=1.2일 어림. 옛 저장이 사라지면 지운다 */ return Math.round(p.hist.filter(h=>h.y===G.year&&!h.y2&&h.lvl==='1군'&&h.t!==o.from).reduce((a,h)=>a+(h.g||0)*(p.isP?3:1.2),0)); }
function sdObMark(p,o,v){ const S=sdRounds()[o.y]||(G.sd2&&G.sd2.y===o.y?G.sd2:null); const s=S&&S.seq.find(x=>x.pid===p.id); if(s){ s.ob=v; s.obN=Math.min(o.reg||0,o.need); } } /* 결과표에 의무 결과와 그때 등록일을 남긴다(지난 회차 포함, 검수 11-09ze) */
/* 끝난 회차 결과: 해마다 따로 보관한다. 새 회차가 열려도 지난 결과·의무 이력을 덮어쓰지 않는다(검수 11-09ze) */
function sdRounds(){ const o=Object.assign({},G.sd2h||{}); if(G.sd2&&G.sd2.stage==='done')o[G.sd2.y]=G.sd2; return o; }
function sdRegCheck(day){ if(!G.cal||day!==G.cal.end+1)return;
  for(const p of Object.values(G.players)){ const o=p.sd2; if(!o||o.y>=G.year||o.ly===G.year)continue; if(p.team==null||p.team===o.from){ sdSeason(p,o); delete p.sd2; sdObMark(p,o,o.reg>=o.need||o.ok?'ok':p.team==null?'rel':'home'); continue; } /* 방출되거나 원소속으로 돌아가면 의무도 끝: 결과표에 사유를 남긴다(검수 11-09ze) */
    sdSeason(p,o); o.ly=G.year; o.to=p.team; /* KBO 규약: 의무 미달 선수는 트레이드할 수 없다(sdLock). 보상선수·다음 2차 드래프트로 옮기면 의무는 마지막 보유 구단이 진다. 양도금 반환은 처음 2차 지명 두 구단(from·dt) 사이(카페 11-21) */
    if(o.reg>=o.need||o.ok){ delete p.sd2; sdObMark(p,o,'ok'); continue; } if(G.year<o.y+2)continue; delete p.sd2;
    o.bd=G.day; if(o.from===G.user&&!G.unemp){ sdObMark(p,o,'wait'); /* 복귀 결정 대기도 결과표에(검수 11-09ze) */ evNew('sd2back',`${p.name} 2차 드래프트 복귀 여부`,`${p.name}(${posLabel(p)}, ${p.age}세, 능력 ${dvSeen(p)})이(가) ${tname(o.to)}에서 의무 등록(두 시즌 중 한 시즌 1군 ${o.need}일)을 채우지 못했습니다. 원소속 구단으로서 복귀를 받을지 정해야 합니다.${sdBackWhy(o)?`\n\n지금은 복귀를 받을 수 없습니다: ${sdBackWhy(o)}`:''}\n\n기한까지 정원·반환금 때문에 복귀를 받을 수 없으면 기한을 ${SD_BACK_EXT}일 한 번 늘립니다. 그때도 받을 수 없으면 선수는 ${tname(o.to)}에 그대로 남습니다(자유계약으로 풀지 않습니다).`,[{l:'복귀를 받는다',fx:`양도금 절반 ${money(Math.round(o.fee/2))}을(를) ${tshort(o.dt??o.to)}에 돌려줍니다.`},{l:'받지 않는다',fx:'선수는 자유계약으로 풀립니다.'}],{def:0,exp:SD_BACK_EXP,from:'운영팀',cat:'must',ref:p.id,data:{pid:p.id,o}}); continue; } /* 우리 구단으로 돌아오는 선수는 단장이 정한다 */
    sdBackDo(p,o,sdBackAI(p,o)); } } /* 야인이면 전 구단도 AI 기준(검수 11-09f) */
function sdBackDo(p,o,back){
  if(back&&sdBackWhy(o)){ /* 12-17 QC: blocked, not refused. Wait for room (sdBackQ), never release him for it */ const Q=G.sd2bq=G.sd2bq||[]; if(o.bd==null)o.bd=G.day; /* old saves: the window starts now, so it still ends */ if(!Q.some(x=>x.pid===p.id))Q.push({pid:p.id,o}); sdObMark(p,o,'wait'); return 'wait'; }
  sdObMark(p,o,back?'back':'free');
  if(back){ const r=Math.round(o.fee/2); payOut(o.from,r,'comp'); payIn(o.dt??o.to,r); /* 반환은 처음 2차 지명 두 구단 사이(KBO 규약) */ termsCarry(p,o.from); /* 지명 이적 때처럼 남은 계약 조건(옵션·거부권)은 이어진다(검수 11-06) */ p.listed=false; if(o.to===G.user&&G.lineup)for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k];
      story(p,`2차 드래프트 의무 등록(1군 ${o.need}일) 미달로 ${tname(o.from)} 복귀`,'move'); mvLog('2차 드래프트',p,o.to,o.from,`의무 등록 미달 복귀 · 양도금 반환 ${money(r)}`,r);
      if(o.to===G.user||o.from===G.user||o.dt===G.user)note('드래프트',`${p.name}이(가) 2차 드래프트 의무 등록(두 시즌 중 한 시즌 1군 ${o.need}일)을 채우지 못해 ${tname(o.from)}(으)로 돌아갑니다. 양도금 절반 ${money(r)}을(를) ${tname(o.from)}이(가) ${tname(o.dt??o.to)}에 돌려줍니다.`,p.id);
      if(p.team===G.user&&G.cal&&G.day>=G.cal.end&&G.rolled!==G.year)try{ cOptAsk([p.id]); }catch(e){} /* review 12-05 #69: he came back after the season-end option scan; ask our club's option decision now (as when taking over a club after the season) */ }
    else { const c=relCost(p).tot; payOut(o.to,c,'rel'); if(o.to===G.user&&G.lineup)for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; /* 일반 방출과 같은 보장계약 정산(검수 11-09f) */
      toFree(p,`2차 드래프트 의무 등록 미달 · ${tname(o.from)} 복귀 거부`,c,true); if(o.to===G.user)note('드래프트',`${p.name}이(가) 의무 등록을 채우지 못했고 ${tname(o.from)}이(가) 복귀를 원하지 않아 자유계약 선수가 됐습니다.${c?` 남은 보장계약 정산금 ${money(c)}을(를) 지급합니다.`:''}`,p.id); }
}
/* 12-17 QC: at the deadline a blocked return (full roster/cash) is not taken as a refusal. First deadline: extend once by SD_BACK_EXT days and say why. Second: he stays with his club (sdBackStay). Refusal only when the GM picks it */
EVH.sd2back={ canAuto:true,
  can(e,i){ if(i!==0||G.unemp)return ''; const o=e.data.o, p=G.players[e.data.pid];
    if(!p||p.team!==o.to)return '';
    const why=sdBackWhy(o); if(!why)return ''; if(!evExpired(e))return why;
    if(e.data.ext)return ''; /* closed elsewhere, or the extension is over: pick() handles it */
    e.data.ext=1; e.exp=G.day+SD_BACK_EXT; e.warn=false; const t=`${p.name} 복귀 기한을 ${dmd(e.exp)}까지 늘렸습니다. ${why} 기한까지도 받을 수 없으면 ${tname(o.to)}에 그대로 남습니다(자유계약으로 풀지 않습니다).`;
    const m=mailById(e.mid); if(m){ m.body+=`\n\n[기한 연장] ${t}`; m.read=false; m.imp=true; if(stopOn(m)&&!(G.stops||[]).some(x=>x.id===m.id))(G.stops=G.stops||[]).push(m); } /* stop on it again, as when it was first sent */ note('드래프트',`2차 드래프트 복귀 보류: ${t}`,p.id); return why; },
  pick(e,i){ const p=G.players[e.data.pid], o=e.data.o;
    if(!p||p.team!==o.to){ e.actualChoice={i,l:'복귀 결정 종료 · 소속 변경'}; sdObMark(p||{id:e.data.pid},o,p&&p.team===o.from?'home':!p||p.team==null?'rel':'moved'); return '이미 정리된 일입니다.'; }
    if(!G.unemp&&i===0&&sdBackWhy(o)){ sdBackStay(p,o); e.actualChoice={i:0,l:'복귀 불가 · 현 구단 잔류'}; return `${p.name}은(는) 복귀를 받을 수 없어 ${tname(o.to)}에 남습니다.`; } /* final fallback after the extension */
    const back=G.unemp?sdBackAI(p,o):i===0; e.pick=back?0:1; const r=sdBackDo(p,o,back);
    return r==='wait'?`${p.name}: 복귀를 받을 자리가 날 때까지 기다립니다.`:back?`${p.name}이(가) ${tname(o.from)}(으)로 돌아옵니다.`:`${p.name}은(는) 자유계약 선수가 됐습니다.`; } };
/* 방출·은퇴는 계약 승계가 아니다. 의무를 즉시 닫고 결과표에 남긴다. */
function sdObEnd(p,why){ const o=p&&p.sd2; if(!o)return; if(o.ly!==G.year&&o.y<G.year)sdSeason(p,o); sdObMark(p,o,o.reg>=o.need||o.ok?'ok':why); delete p.sd2; }
/* KBO 규약 제182조(2025 개정): 다음 두 시즌 가운데 한 시즌에 1군 등록 1라운드 50일·2라운드 30일. 두 시즌을 더하지 않는다. 한 시즌 부상자·재활 명단 30일 이상이면 채운 것으로 본다. o.reg는 가장 많이 등록한 시즌 값(결과표 표시) */
function sdSeason(p,o){ const n=sdRegN(p,o), R=p.regD&&p.regD.y===G.year?p.regD:null; o.reg=Math.max(o.reg||0,n); if(n>=o.need||(R&&(R.il||0)>=30))o.ok=1; }
/* 2025 개정 규약: 의무를 채우기 전 1·2라운드 지명 선수는 다른 구단으로 트레이드할 수 없다(3라운드 이하는 의무가 없어 p.sd2가 없다). 우리·AI 같은 검사 */
function sdBackPending(p){ if(WORLD_BUILD||!p||p.team==null)return false; const match=x=>x?.pid===p.id&&x.o?.to===p.team; return (G.sd2bq||[]).some(match)||(G.evs||[]).some(e=>e.k==='sd2back'&&!e.done&&match(e.data)); }
function sdLock(p){ if(expSdLock(p)||sdBackPending(p))return true; const o=p&&p.sd2; return !!(o&&o.rd<=SD_REG.length&&!o.ok&&!(o.reg>=o.need)&&!sdLiveOk(p,o)); }
/* Expansion special-draft picks (89 expSdTake, longrun 12-12): no trade through the new club's first season (KBO new-club rule). Same for user and AI clubs; saves without p.expSd are unaffected */
function expSdLock(p){ const o=p&&p.expSd; return !!(o&&p.team===o.t&&sponSeason()<=o.y); } /* review10 12-12: fiscal season, so the lock ends at the first season's settlement (trades reopen then), not on Jan 1 */
/* this season alone already meets the obligation (registration days counted daily by regDaily, or 30 injured-list days); never adds two seasons. The season-end snapshot (sdSeason) still records it (draft/military review 12-02: 50/50 days still blocked trades until season end) */
function sdLiveOk(p,o){ if(!o||o.y>=G.year)return false; const R=p.regD&&p.regD.y===G.year?p.regD:null; return sdRegN(p,o)>=o.need||!!(R&&(R.il||0)>=30); }
function sdLockWhy(p){ if(expSdLock(p))return `신생 구단 특별지명 선수는 ${p.expSd.y}시즌이 끝날 때까지 트레이드할 수 없습니다(KBO 규약).`; if(sdBackPending(p))return '2차 드래프트 복귀 결정·처리가 끝날 때까지 트레이드할 수 없습니다.'; return `2차 드래프트 ${p.sd2.rd}라운드 지명 선수는 의무 등록(한 시즌 1군 ${p.sd2.need}일)을 채우기 전에는 트레이드할 수 없습니다(KBO 규약).`; }
function sdLockMsg(ids){ const L=ids.map(id=>G.players[id]).filter(sdLock); if(!L.length)return ''; const M=new Map(); for(const p of L){ const w=sdLockWhy(p); M.set(w,[...(M.get(w)||[]),p.name]); } return [...M].map(([w,n])=>`${n.join(', ')}: ${w}`).join(' '); } /* 12-17 QC: each player's own reason (same reasons grouped) */
/* 구버전: 의무 계약 뒤 방출 이력이 있으면 새 계약에 의무를 되살리지 않는다. */
/* 지금 구단에 일반 트레이드로 왔는지: 지명 뒤 마지막 이동 기록(없으면 이력 문구) */
function sdViaTrade(p,since){ const M=(G.moves||[]).filter(m=>m.pid===p.id&&m.d>=since&&m.to===p.team&&m.from!==m.to); if(M.length)return M[M.length-1].t==='트레이드';
  const S=(p.story||[]).filter(x=>x.k==='move'&&x.d!=null&&x.d>=since); const L=S[S.length-1]; return !!L&&/트레이드로/.test(L.t)&&!/보상선수|2차 드래프트/.test(L.t); }
function sdObFix(){ for(const p of Object.values(G.players||{})){ const o=p.sd2; if(!o)continue;
  const moved=(G.moves||[]).find(m=>m.pid===p.id&&m.t==='2차 드래프트'&&m.y===o.y&&m.from===o.from&&m.to!=null);
  const since=o.d??moved?.d??dnum(o.y+1,1,1);
  const released=p.team==null||(p.tLog||[]).some(x=>x.t==null&&x.d>=since)||(p.relD!=null&&p.relD>=since&&p.relT===o.to);
  if(released){ sdObEnd(p,'rel'); continue; }
  /* 카페 11-21 구버전: 양도금 반환 상대(처음 지명 구단 dt)를 지명 기록에서 되찾는다. 규약상 막혔어야 할 일반 트레이드로 지금 구단에 온 선수는 벌하지 않고 의무를 끝낸다(보상선수·2차 드래프트로 옮긴 선수는 의무 유지) */
  if(o.dt==null){ const pk=Object.values(sdRounds()).map(S=>S.y===o.y&&(S.seq||[]).find(x=>x.pid===p.id&&x.from===o.from)).find(Boolean); o.dt=pk?pk.tid:moved?moved.to:o.to; }
  if(sdViaTrade(p,since))sdObEnd(p,'trade'); }
  for(const S of Object.values(sdRounds()))for(const s of S.seq||[])if(s.pid&&!s.ob&&!G.players[s.pid]&&G.arch&&G.arch[s.pid])s.ob='ret'; }
function sd2Daily(day){ try{ sdRegCheck(day); }catch(e){} try{ sdBackQ(); }catch(e){}
  if(sdYear(G.year)&&day>=dnum(G.year,...SD_OPEN)&&!(G.sd2&&G.sd2.y===G.year)&&G.last&&G.last.y===G.year&&period()==='off')sdOpen();
  const S=G.sd2; if(!S||S.y!==G.year)return;
  if(S.stage==='protect'&&day>=S.exp)sdStart();
  else if(S.stage==='pick'&&S.wait===S.cur&&S.seq[S.cur].tid!==ME())sdRun(); /* 우리 차례에서 멈춘 뒤 이직: 전 구단 차례는 AI가 지명한다(검수 11-08d) */
  else if(S.stage==='pick'&&S.wait===S.cur&&day>S.exp){ /* '내일까지' 안내한 날까지는 고를 수 있다(검수 11-06) */ const s=S.seq[S.cur]; s.pass=true; note('드래프트',`2차 드래프트 ${s.rd}라운드 지명 기한이 지나 건너뛰었습니다.`); S.cur++; sdRun(); } }

/* 옛 2차 이적에서 지워진 계약금: 계약 총액·원계약 기간·구조화 이동 기록이 모두 있을 때만 남은 시즌을 복원한다. */
function sdContractFix(){ for(const p of Object.values(G.players)){ const b=p.ctB, years=b?.years||p.cyrs;
  if(!b||!(b.b>0)||!Number.isInteger(b.sy)||!Number.isInteger(years)||years<1||p.capB)continue;
  const moves=(G.moves||[]).filter(m=>m.pid===p.id&&m.t==='2차 드래프트'&&m.y>=b.sy&&m.from!=null&&m.to!=null).sort((a,b)=>a.d-b.d);
  if(!moves.length)continue; const from=b.tid??moves[0].from, until=b.sy+years-1+(p.milClausePause||0), a=Math.round(b.b/years);
  for(let y=Math.max(G.year,sponSeason());y<=until;y++)if(!(G.capDeadF||[]).some(x=>x.pid===p.id&&x.t===from&&x.y===y&&x.k==='b'))capDeadF({pid:p.id,t:from,y,a,k:'b'});
 }
 /* 시상 전인 지난 시즌 옵션만 원소속 구단으로 귀속한다. 이미 끝난 결산은 되돌리지 않는다. */
 for(const p of Object.values(G.players)){ const o=p.opt;if(!o||o.c!=='gg'||o.from>G.year||o.until<G.year||o.paidY===G.year||(G.optLed||[]).some(x=>x.pid===p.id&&x.y===G.year)||G.awards?.[G.year]?.cd?.gg!=null)continue;
  const m=[...(G.moves||[])].reverse().find(m=>m.pid===p.id&&m.t==='2차 드래프트'&&m.y===G.year&&m.d>=G.cal.end&&m.from!=null&&m.to!=null);
  if(m)(G.optLed=G.optLed||[]).push({pid:p.id,y:G.year,tid:m.from,a:o.a,paid:false});
 } }
