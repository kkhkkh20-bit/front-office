/* AI 구단이 매기는 FA의 값: 요구액이 아니라 능력·나이로 정한다(인플레이션 억제) */
/* AI 구단의 비FA 다년계약: 상한 여유가 있으면 FA를 앞둔(또는 막 자격을 얻은) 핵심 선수를 미리 묶는다(실제 KBO의 비FA 다년계약 흐름).
   선수풀이 작아 시장에 내보내면 잡기 어렵다는 계산이다. 새 계약은 다음 시즌부터(extNext) */
/* AI 비FA 다년계약 협상(계약 2단계 AI 동등성): 사용자와 같은 판정(extJudge)·라운드 한도(ctRoundsMax)·요구(extDemandAll, 그 구단과의 친분·기억).
   요구의 94%에서 시작해 거절되면 요구의 98%까지 올리고, 역제안은 낼 수 있는 한도(wtp) 안이면 받는다. 한도를 넘으면 반쯤 맞춰 다시 낸다.
   wtp: 예전 AI 지급액(요구 그대로) × 운영 방향(우승 도전 1.05·그 밖 1.02) × 간판(능력 62+ 1.03) × 시장 평가 웃돈(1.08, 그 선수만). 리그 최고 연봉·남은 상한 여유 안.
   라운드를 다 쓰면 접고(친분 -1, 기억 '접음'), 시장 평가를 원하는 대어는 한도가 모자라면 FA로 나간다 */
/* Owner 12-05: a club with money keeps its franchise player before FA more reliably: for a domestic top-3 player aged 30 or younger it stretches
   its ceiling (wtp) by 4% (cash 50억+) or 8% (100억+). An MVP-class player (ovr AI_MVP_O+) counts up to age 36: aging stars were let go. Still the same judgement/rounds as the user's talks. Ordinary winter rounds use faTop. A funded in-season star can reach salCeil. No RNG; off while the world is built. */
const AI_MVP_O=62;
function aiExtStarMul(t,p){ if(WORLD_BUILD||!t||!p||p.foreign||p.age>(ovr(p)>=AI_MVP_O?36:30))return 1; const c=t.cash||0; if(c<5000)return 1; const top=domestic(t.id).filter(q=>!q.ys&&!q.foreign).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,3); return top.some(q=>q.id===p.id)?(c>=10000?1.08:1.04):1; }
/* 12-19: what a club will pay in extension talks (before cap room). Young core: avoiding the FA bidding is worth up to the top of the market range,
   scaled by cash and plan (contend 1, otherwise .97, rebuild .94 for 28+; cash under 50억 .97, under 0 .94). 30: 2% over his ask. 31+: his ask but never
   above the likely FA deal (range mid). Same ask as our club (extDemandAll); the player decides in extJudge */
function aiExtPay(p,t,years){ const d=extDemandAll(p,years,t.id); let X=null; try{ X=extParts(p,years); }catch(e){} if(!X)return d;
  if(p.age<=29){ const cf=(t.cash||0)>=5000?1:(t.cash||0)>=0?.97:.94, mf=t.mode==='contend'?1:t.mode==='rebuild'&&p.age>=28?.94:.97; return Math.max(d,(X.hiB??X.expFA)*cf*mf); }
  if(p.age>=31)return Math.min(d,X.midB??X.expFA); return d*1.02; }
function aiExtNeg(p,t,years,room,tried,priority=0){ if(tried)tried.add(p.id); if(extDoneNow(p)||relNoTalk(p,t.id)||woExtNo(p,t.id))return null; /* 12-06d: a player who wants out will not extend (29e) */ /* 12-03: he will not extend with a GM he strongly dislikes (same as ours) */ const ag=hasAgent(p)?agentOf(p):null; const RM=ctRoundsMax(ag); const base=round5(Math.min(salCeil(),extDemandW(p,years)*(ag?agExtMul(p,t.id):1))); /* 12-06d: the club knows a winner's core player asks more (29e) */ /* 에이전트 웃돈을 얹어도 한 선수 연평균 상한(리그 상한의 25%)을 넘지 않는다: 우리 구단 요구(extDemandAll)와 같은 안전선(구단주 검수 11-19) */
  if(!WORLD_BUILD&&sponSeason()===G.year+1&&t.b3?.fy===G.year+1)
    room=Math.min(room,Math.max(0,signFunds(t.id))+salNext(p)-p.sal);
  const top=extRiskOn()?salCeil():priority?Math.min(salCeil(),Math.max(faTop(),priority)):faTop(); /* 12-19: FA bids reach the league ceiling (faWorthBase), so the club's extension pay is held by aiExtPay, not the old faTop line */
  const po=aiPostClauseN(p,t,years), pcm=1+postCost(p,years,po).c; /* 12-17 posting clause (61p): the club knows the premium his overseas will asks for the blocked winters */
  const wtp=Math.min(top,Math.max(priority,round5(extRiskOn()?aiExtPay(p,t,years)*pcm*aiExtStarMul(t,p):base*pcm*(t.mode==='contend'?1.05:1.02)*(ovr(p)>=62?1.03:1)*(agExtTestMarket(p,t.id)?1.08:1)*aiExtStarMul(t,p))),p.sal+room,vetExtLimit(p,years)); /* 시장 평가를 원하는 선수는 사용자처럼 그 웃돈까지 내야 묶인다(측정: 웃돈 없이 다년계약 수가 절반으로 줄었다) */
  let a=round5(Math.min(wtp,extDemandAll(p,years,t.id)*.94));
  for(let i=0;i<RM;i++){ const j=extJudge(p,a,years,t.id,false,undefined,po);
    if(j.st==='ok')return {a};
    if(j.st==='market'&&j.hold)break; /* 12-19: he wants the market; the club does not chase */
    if(j.st==='post')break;
    if(j.st==='counter'){ if(j.c<=wtp)return {a:j.c,ctr:true}; const na=Math.min(wtp,round5((a+j.c)/2)); if(na<=a)break; a=na; continue; }
    if(j.st==='min')break;
    const meet=priority?Math.ceil(j.d*.98/5)*5:round5(j.d*.98);
    const na=Math.min(wtp,Math.max(round5(a*1.04),meet)); if(na<=a)break; a=na; }
  if(ag){ agRelAdd(ag,-1,`${p.name} 다년계약 협상 지연`,t.id); agMemSet(ag,t.id,'fold',p.id); } relNegOut(p,t.id,'fold'); return null; }
/* AI 비FA 다년계약 판단(AI 판단 점검 #5): 무작위가 아니라 사용자가 볼 수 있는 같은 정보로 정한다.
   핵심(국내 종합 상위 5위 안 또는 종합 60 이상)이고, 연장 요구액이 FA 시장 예상 연봉(extParts.expFA)보다 비싸지 않을 때 묶는다.
   FA 1년 전(ytf 0): 핵심이면 묶는다. 우승 도전이거나 연봉 여유가 큰 구단은 상위 8위까지 본다.
   FA 2년 전(ytf 1): 30세 이하 종합 60 이상 프랜차이즈 스타만 일찍 묶는다(우승 도전 구단은 핵심도, 예상 몸값보다 3% 넘게 쌀 때) */
/* 12-19: the ask an AI club reads when it picks extension targets = our negotiation screen (extDemandAll with that club). Old formula while the world is built */
function aiExtAsk(p,years,tid){ return round5(Math.min(extRiskOn()?salCeil():faTop(),extRiskOn()?extDemandAll(p,years,tid):Math.max(extFloor(p,years),extDemand(p,years)*(hasAgent(p)?agExtMul(p,tid):1)))); }
/* 12-19: the most a club will consider before talks. A young (29 or younger) core player is worth up to the top of his market range (no bidding war
   later); 30 up to 3% over the likely FA deal (range mid); 31+ no more than the likely FA deal (short or discounted deals only). The player still decides in extJudge */
function aiExtLimit(p,years){ let X=null; try{ X=extParts(p,years); }catch(e){ return Infinity; } if(!X)return Infinity; const mid=X.midB??X.expFA; return p.age<=29?(X.hiB??X.expFA):p.age>=31?mid:mid*1.03; }
function aiExtWant(t,p,ytf,d0,years){ const ps=domestic(t.id).filter(q=>!q.ys), o=ovr(p), rk=ps.filter(q=>ovr(q)>o).length+1; let fa=Infinity; try{ fa=extParts(p,years).expFA; }catch(e){}
  const retain=!WORLD_BUILD&&ytf===0&&o>=58&&p.age<=32&&startersOf(t.id).has(p.id);
  if(extRiskOn()?d0>aiExtLimit(p,years):d0>fa*(retain?1.12:1))return false; /* 12-19: the old retain stretch (x1.12) is folded into the age limit; no deal without the player's yes (extJudge) */ const core=rk<=5||o>=60, wide=t.mode==='contend'||faRoomPush(t)>=1.15;
  if(ytf===0)return core||(wide&&rk<=8); return o>=60&&p.age<=30||(t.mode==='contend'&&core&&d0<=fa*.97); }
/* AI 비FA 다년계약 조항(조항 점검 11-21, 사용자와 같은 값): 거부권을 요구한 선수에게는 거부권을 주고(AI 제안은 요구 조항을 들어준 값으로 비교), 해외 진출 의지가 큰 선수(포스팅 허용 가치 5%)는
   리빌딩·긴축 구단이 첫 포스팅 가능 해에 포스팅 허용을 넣고 선수가 쳐 주는 만큼(pmVal과 같은 식) 연봉을 낮춘다. 감액 한도(extFloor) 아래로는 내리지 않는다. 난수를 쓰지 않는다 */
function aiExtTerms(p,t,d,years){ const ntc=ntcWant(p,'ext'); let po=0; const a=d; try{ po=aiPostClauseN(p,t,years); }catch(e){} /* 12-17: the same clause choice the negotiation priced (aiExtNeg); the agreed pay already holds its value */
  if(!ntc&&!po)return null; return {years,annual:a,bonus:0,opt:0,...(ntc?{ntc:true}:{}),...(po?{pm:{po}}:{})}; }
// Each fall pass used to start again at the current payroll. Once there is
// an agreement for next year, count it before using the same room a second
// time. Keep the existing participation draws upstream of this check.
function aiFallExtension(t,p,years,room,ask,tried){
  if(aiRecruitOn(t.id)&&domestic(t.id).some(q=>q.extNext)){
    const year=G.year+1, pay=capPayWith(t.id,null,null,year).tot;
    const plan=aiPayrollPlan(t,year);
    const line=Math.min(plan?.limit??Infinity,capOf(year)*Math.max(1.02,aiCapMul(t)));
    room=Math.min(room,line-pay);
    if(ask-p.sal>room)return null;
    room=Math.floor((p.sal+room)/5)*5-p.sal;
  }
  return aiExtNeg(p,t,years,room,tried);
}
function aiExtensions(all,only,tried0){ const done=[],tried=tried0||new Set(); /* tried0 (12-19 delegateExtOne): the caller reads who was negotiated with */
  for(const t of G.teams){ if(t.id===ME()||(only!=null&&t.id!==only)||t.cash<-3000)continue; let room=capOf(G.year+1)*(t.mode==='contend'?1.0:.96)*aiCapMul(t)-capPay(t.id); let n=0;
    const C=all.filter(p=>p.team===t.id&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age<=33&&ovr(p)>=56&&faSvc(p)-(p.svc||0)<=1&&faSvc(p)-(p.svc||0)>=0).sort((a,b)=>ovr(b)-ovr(a));
    const pl=planOf(t); for(const p of C){ if(n>=2)break; if(pl==='build'&&p.age>=29&&(WORLD_BUILD||p.age>31||ovr(p)<60||!startersOf(t.id).has(p.id)))continue; /* 유망주 수집 구단은 젊은 핵심만 묶는다 */ const ytf=faSvc(p)-(p.svc||0); const years=Math.max(extMinY(p),ovr(p)>=64&&p.age<=30?(R()<.5?6:5):ovr(p)>=60&&p.age<=30?5:p.age<=29?4:p.age<=32?3:2); /* 프랜차이즈 스타는 비FA 장기계약(5~6년, 카페 11-13 dddddd). 에이전트 최소 기간은 지킨다 */ const d00=round5(Math.min(faTop(),Math.max(extFloor(p,years),extDemand(p,years)*(hasAgent(p)?agExtMul(p,t.id):1)))); /* 감액 한도는 AI 구단도 같다(제보 11-17) */
      if(d00-p.sal>room||(pl==='tight'&&d00>=500))continue; R(); /* 예전 무작위 판정 자리: 난수 순서만 지킨다 */ const d0=extRiskOn()?aiExtAsk(p,years,t.id):d00; /* 12-19: after the old random slot the club reads the same ask as our negotiation screen */ if(extRiskOn()&&(d0-p.sal>room||(pl==='tight'&&d0>=500)))continue; if(!aiExtWant(t,p,ytf,d0,years))continue; /* AI 판단 2차(#5): 사람 단장처럼 핵심인지·FA 예상 몸값보다 싼지·계획으로 정한다 */
      const ng=aiFallExtension(t,p,years,room,d0,tried); if(!ng)continue; const d=ng.a; /* 사용자와 같은 판정·라운드로 협상(계약 2단계). 못 맞추면 묶지 않는다 */
      const AT=aiExtTerms(p,t,d,years); p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; woSalRaise(p,p.extNext.annual); extCutMood(p,p.extNext.annual,p.sal); extMark(p); room-=p.extNext.annual-p.sal; n++; if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); } relNegOut(p,t.id,'ok',d,years); /* 사용자 다년계약과 같은 친분·실적·기억 */ story(p,`비FA 다년계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years}); } }
  if(!WORLD_BUILD)try{ aiExtEarly(all,done,only,tried); }catch(e){}
  if(!WORLD_BUILD&&!SOFT())try{ aiExtYoung(all,done,only,tried); }catch(e){}
  if(!WORLD_BUILD)try{ aiExtVet(all,done,only,tried); }catch(e){}
  for(const x of done.filter(x=>x.d>=800).slice(0,4))wire('계약',`${tname(x.t.id)}, ${x.p.name}와(과) 비FA 다년계약 ${x.years}년 총 ${money(x.d*x.years)}`,{tid:x.t.id,ref:x.p.id});
  if(!WORLD_BUILD)aiCoreRetention(all,done,only,tried);
  return done.length; }
function delegatedExtensions(all,manual=new Set()){
  const ids=new Set();
  if(!marketDelegated('ownct'))return ids;
  const tid=G.user;
  // Leave any in-progress manual multi-year negotiation to the GM.
  const own=all.filter(p=>p.team===tid&&!p.extNext&&!manual.has(p.id));
  withRng(rngHash('delegateExtensions',G.year,tid),()=>withDelegateAiOffice(()=>aiExtensions(own,tid)));
  for(const p of own)if(p.extNext){
    ids.add(p.id);
  }
  return ids;
}
/* 12-19 (cafe 1154): the GM hands one of our players to the front office for an extension talk, in season too, even with ownct off.
   Same judgement and negotiation as the AI clubs and the winter delegation (aiExtensions inside withDelegateAiOffice), this player only.
   Own hashed stream (no main R()). Once a season per player, so a refusal cannot be re-rolled day by day; blocked while the GM's own talk is live.
   A deal is extNext like any in-season extension (starts next season, 03_fa_eligibility extStaleFix). The result is a 운영팀 letter. */
function delegateExtBlock(p){ if(!p||G.unemp||p.team!==G.user)return '우리 구단 선수가 아닙니다.'; if(!canExtend(p))return '지금은 비FA 다년계약을 맺을 수 없는 선수입니다.';
  if(p.dlgExt&&p.dlgExt.y===extSeasonKey())return `이번 시즌에 이미 운영팀이 협상했습니다(${p.dlgExt.ok?'합의':'결렬'}).`;
  const S=p.extNg; if(S&&S.tid===p.team){ if(S.fold!=null&&G.day<S.fold)return `선수 측이 ${dsh(S.fold)}까지는 다년계약 이야기를 원하지 않습니다.`; if(S.d0!=null&&(S.rounds||0)>0&&G.day-S.d0<=CT_ROUND_DAYS)return '단장님이 직접 협상 중입니다. 직접 협상이 끝난 뒤 맡길 수 있습니다.'; }
  if(p.extCounter&&p.extCounter.until>=G.day)return '선수 측 역제안이 남아 있습니다. 직접 답하거나 기한이 지난 뒤 맡길 수 있습니다.';
  return ''; }
function delegateExtWhy(p,t){ if(t.cash<-3000)return '구단 현금이 바닥이라 지금은 다년계약으로 묶지 않습니다.';
  const ytf=Math.max(0,faSvc(p)-(p.svc||0)), years=Math.max(extMinY(p)||1,3); let room=0, d=0; try{ room=capOf(G.year+1)*(t.mode==='contend'?1.0:.96)*aiCapMul(t)-capPay(t.id); d=extDemandAll(p,years,t.id); }catch(e){}
  if(d&&d-p.sal>room)return `요구액(${years}년 기준 연 ${money(d)})이 내년 샐러리캡 여유(${money(Math.max(0,Math.floor(room)))}) 밖입니다.`;
  const who=`종합 ${Math.round(ovr(p))}, ${p.age}세`;
  return ytf<=1?`FA를 앞두고 있지만 지금은 시장 평가에 맡기는 편이 낫다고 봅니다(${who}). 다른 구단도 팀의 핵심이고 FA 예상 몸값보다 싸게 묶을 수 있을 때만 미리 계약합니다.`
    :`FA까지 ${ytf}시즌 남아 아직 묶을 때가 아닙니다(${who}). 다른 구단도 이렇게 일찍은 팀의 핵심 선수만 묶습니다.`; }
function delegateExtOne(id){ const p=G.players[+id], b=delegateExtBlock(p); if(b)return {ok:false,st:'block',msg:b};
  const t=team(G.user), tried=new Set();
  withRng(rngHash('delegateExtOne',G.year,G.day,p.id),()=>withDelegateAiOffice(()=>aiExtensions([p],G.user,tried)));
  const X=p.extNext, ok=!!X, st=ok?'ok':tried.has(p.id)?'fail':'skip', from=(period()==='season'||period()==='post')?'다음 시즌부터':'다가오는 시즌부터';
  const msg=ok?`${p.name}와(과) 비FA 다년계약 ${X.years}년 연 ${money(X.annual)}에 합의했습니다. ${from} 적용됩니다.`
    :st==='fail'?`${p.name} 측과 협상했지만 합의하지 못했습니다. 운영팀 판단: 선수 측 요구가 우리가 낼 수 있는 한도를 넘거나, 선수가 지금은 연장을 원하지 않습니다.`
    :`${p.name}: 운영팀 판단으로 협상하지 않았습니다. ${delegateExtWhy(p,t)}`;
  p.dlgExt={y:extSeasonKey(),d:G.day,ok:ok?1:0,st,msg};
  mail('운영팀',`${p.name} 연장 협상 결과`,`단장님 지시로 다른 구단과 같은 기준을 적용해 ${p.name}의 비FA 다년계약을 검토했습니다. ${msg}`,{kind:'계약',ref:p.id});
  return {ok,st,msg}; }
// A four-year deal five seasons before FA guarantees a raise but secures
// no free-agent seasons. When funded, price two extra years of control for
// an established regular. Never start another negotiation if he declines.
function aiEarlyControl(t,p,years,room){
  if(!aiRecruitOn(t.id)||p.age>28)return null;
  const left=faSvc(p)-(p.svc||0), term=Math.min(7,left+2);
  if(term<=years||term+p.age>34)return null;
  const plan=aiPayrollPlan(t,G.year+1);
  if(!plan||plan.push<.4||!aiRecruitBoard(t.id).core.has(p.id))return null;
  const budget=Math.floor(Math.min(room,plan.room,marketSal(ovr(p)+pvShift(p))*1.15-p.sal)/5)*5;
  if(budget<5||extDemandAll(p,term,t.id)>p.sal+budget)return null;
  return {years:term,budget};
}
/* owner 11-26: AI clubs lock up good players early with long multi-year deals (2nd pass, after the unchanged pass above so its R() order stays).
   Who: domestic, 29 or younger, ovr>=62 or club top-5 with ovr>=58, 1..3 seasons before FA, no deal yet. Up to 2 per club a year, room up to 102% of next year's cap
   (owner support; easy mode keeps the old 96-100% line). Years: ovr>=66 6, ovr>=62 5, else 4 (agent minimum kept). Same negotiation as everyone (aiExtNeg); no RNG */
function aiExtEarly(all,done,only,tried){ const got=new Set(done.map(x=>x.p.id));
  for(const t of G.teams){ if(t.id===ME()||(only!=null&&t.id!==only)||(SOFT()&&t.cash<-3000))continue; let room=capOf(G.year+1)*(SOFT()?(t.mode==='contend'?1.0:.96)*aiCapMul(t):1.02)-capPay(t.id); let n=0;
    const ps=domestic(t.id).filter(q=>!q.ys), top5=new Set(ps.slice().sort((a,b)=>ovr(b)-ovr(a)).slice(0,5).map(q=>q.id));
    const C=all.filter(p=>p.team===t.id&&!got.has(p.id)&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age<=29&&(ovr(p)>=62||(top5.has(p.id)&&ovr(p)>=58))).filter(p=>{ const y=faSvc(p)-(p.svc||0); return y>=1&&y<=(SOFT()?3:5); }) /* owner 11-26: normal/hard lock regulars up to 5 seasons before FA (easy keeps 1-3) */.sort((a,b)=>ovr(b)-ovr(a));
    for(const p of C){ if(n>=2)break;
      const regular=Math.max(extMinY(p),ovr(p)>=66?6:ovr(p)>=62?5:4);
      const control=aiRecruitOn(t.id)&&withRng(rngHash('extraControl',G.year,p.id),()=>aiEarlyControl(t,p,regular,room));
      const years=control?.years??regular, budget=control?.budget??room;
      const d0=aiExtAsk(p,years,t.id); if(d0-p.sal>budget)continue;
      const ng=aiFallExtension(t,p,years,budget,d0,tried); if(!ng)continue; const d=ng.a; const AT=aiExtTerms(p,t,d,years);
      p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; woSalRaise(p,p.extNext.annual); extCutMood(p,p.extNext.annual,p.sal); extMark(p); room-=p.extNext.annual-p.sal; n++; got.add(p.id);
      if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); } relNegOut(p,t.id,'ok',d,years);
      story(p,`비FA 장기계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years}); } } }
/* Owner 11-26: with no good unsigned FAs left, AI cap use stalled at ~75%. Normal/hard clubs now buy out the future of their own young
   high-potential players (real pre-FA multi-year deals): age <=26, true potential (AI knows it, G.aiTruth) among the club's best, 5-7 years,
   priced by the same extDemand/aiExtNeg as user extensions (young players are valued at ovr+(pot-ovr)*.4). The lower the club's cap use,
   the more deals (<80%: 3, <90%: 2, <97%: 1). Room up to the cap. Seeded randomness only; off in world build and on easy. */
/* Owner 11-26: a club that has just ended a rebuild (plan build -> win/next this or last offseason) spends its saved cap room in FA at once. */
function aiTurnFA(t){ if(WORLD_BUILD||SOFT()||!t||t.id===ME()||!t.plan||t.plan.prev!=='build')return false; const k=t.plan.k; return (k==='win'||k==='next')&&sponSeason()-(t.plan.y??-9)<=1; }
/* How a club reads its OWN young player's potential (owner 11-26): hard knows it (G.aiTruth); normal/easy read it through their own coaches and
   scouts, so a club can lock up a player who only looks like a future star. Error ~ club scouting x .6 (own player, seen every day), fixed per
   club/player/year (hn, no RNG); it narrows with pro experience (svc). */
function aiOwnPot(t,p){ if(HARD()&&G.aiTruth)return p.pot; const sd=Math.max(1.5,(t.scoutSd||6)*.6*(p.svc>=4?.6:p.svc>=2?.8:1)); return p.pot+hn('ownPot'+t.id+':'+G.year,p.id)*sd; }
// A cheaper starter can be difficult to replace on an otherwise deep roster.
// Extend only a proven regular for a few seasons across FA eligibility. Leave
// long prospect deals and players reaching this year's FA market alone.
function aiPayrollCore(t,ps){
  const plan=aiPayrollPlan(t,G.year+1);
  if(!plan||plan.push<.4)return null;
  const board=aiRecruitBoard(t.id), offers=new Map();
  for(const p of ps){
    if(p.faC||p.ext||p.extNext||p.age>29||p.foreign||p.ys||!board.core.has(p.id))continue;
    const remaining=faSvc(p)-(p.svc||0), o=ovr(p);
    // The earlier star round has already approached players at 58 and above.
    if(remaining<1||remaining>3||o<53||o>=58||Math.max(o,aiOwnPot(t,p))<56)continue;
    const cost=board.total-aiRecruitBoard(t.id,p.id).total;
    if(cost<.8)continue;
    const years=Math.max(extMinY(p),remaining+(p.age<=27?3:2));
    const max=Math.min(faTop(),round5(Math.max(marketSal(o+pvShift(p)),cost*MKT.win)*1.1));
    offers.set(p.id,{years,max});
  }
  return {offers,room:plan.room};
}
function aiExtYoung(all,done,only,tried){ const got=new Set(done.map(x=>x.p.id));
  for(const t of G.teams)if(only==null||t.id===only)withRng(rngHash('aiExtYoung',G.year,t.id),()=>{ if(t.id===ME()||t.cash<-3000)return; const cap=capOf(G.year+1), use=capPay(t.id)/cap; let lim=use<.8?3:use<.9?2:use<.97?1:0; if(!lim)return; let room=cap-capPay(t.id);
    const ps=domestic(t.id).filter(q=>!q.ys&&!q.foreign), seen=q=>aiOwnPot(t,q), potTop=ps.slice().sort((a,b)=>seen(b)-seen(a)).slice(0,6).map(q=>q.id), top=new Set(potTop);
    const ytf=q=>faSvc(q)-(q.svc||0), star=q=>q.age<=25&&ytf(q)>=3&&ovr(q)>=dvInv(68)&&seen(q)>=70; /* owner 11-29: clubs extend core players 1-2 years before FA; only a player who is already a domestic star is locked for ~10 years early (노시환 type). A prospect with potential alone is not locked years ahead */
    const C=all.filter(p=>p.team===t.id&&!got.has(p.id)&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age<=30&&(star(p)||(ytf(p)>=1&&ytf(p)<=2&&ovr(p)>=dvInv(58)&&(seen(p)>=64||top.has(p.id))))).sort((a,b)=>(star(b)-star(a))||seen(b)-seen(a)||ovr(b)-ovr(a));
    const extra=aiPayrollCore(t,ps);
    if(extra?.offers.size){
      // Preserve the existing queue and don't reopen a negotiation.
      for(const p of C)extra.offers.delete(p.id);
      C.push(...all.filter(p=>p.team===t.id&&!got.has(p.id)&&!tried?.has(p.id)&&extra.offers.has(p.id))
        .sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id));
    }
    for(const p of C){
      if(lim<=0)break;
      const add=extra?.offers.get(p.id);
      const years=add?.years??Math.max(extMinY(p),star(p)?Math.min(10,ytf(p)+5):ytf(p)+(p.age<=27?4:p.age<=29?3:2)); /* star: 8-10 years; core near FA: covers 2-4 FA years (4-6 in total) */
      const budget=add?Math.min(room,extra.room,add.max-p.sal):room;
      const d0=aiExtAsk(p,years,t.id); if(d0<=p.sal||d0-p.sal>budget)continue;
      const ng=aiFallExtension(t,p,years,budget,d0,tried); if(!ng)continue; const d=ng.a; const AT=aiExtTerms(p,t,d,years);
      p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; woSalRaise(p,p.extNext.annual); extCutMood(p,p.extNext.annual,p.sal); extMark(p); room-=p.extNext.annual-p.sal; lim--; got.add(p.id);
      if(extra)extra.room-=p.extNext.annual-p.sal;
      if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); } relNegOut(p,t.id,'ok',d,years);
      story(p,`유망주 장기계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years,young:1}); } }); } /* helpers (initPers, agent terms) may draw randomness: seeded per club/year, never the main R() */
// One week before Opening Day the winter roster and the salary awards are
// known. A funded club can keep a proven regular through his first FA years.
// It never changes a signed FA, a rookie, an outstanding option or a promise.
function aiSpringTarget(t,p,board){
  if(p.foreign||p.ys||p.prospect||isRookie(p)||!(p.svc>0)||p.age>31||p.svc>faSvc(p)||
     p.extNext||extDoneNow(p)||p.faC&&(!p.ext||p.yrs!==1)||faSignLock(p)||p.hold||p.newSal!=null||
     p.extNg||p.extCounter||p.capB||p.opt||p.cOpt||p.pOut||p.ntc||p.roleProm||p.cprom||
     !board.core.has(p.id)||milOn(p,G.day)||relNoTalk(p,t.id)||woExtNo(p,t.id))return null;
  const left=faSvc(p)-p.svc, o=ovr(p);
  if(o<52||left>=4&&o<55||left>=6&&o<60)return null;
  const war=seasonWar(p,G.year-1)||0;
  if(o<56&&war<1||left>=4&&o<60&&(war<1.25||aiOwnPot(t,p)<60))return null;
  const memory=hasAgent(p)?agMemOf(agentOf(p),t.id):null;
  if(memory?.pid===p.id&&memory.c==='fold'&&memory.y>=G.year-1)return null;
  const loss=board.total-aiRecruitBoard(t.id,p.id).total;
  if(loss<.75)return null;
  const years=Math.max(extMinY(p),Math.min(o>=60?EXT_YMAX:7,left+(p.age<=27?3:2)));
  if(years<left+2||p.age+years>34)return null;
  const ask=extDemandAll(p,years,t.id);
  const value=Math.max(marketSal(o+pvShift(p)),MKT.win*Math.max(loss,Math.min(3,war)));
  const max=Math.min(extRiskOn()?salCeil():faTop(),Math.max(Math.floor(value*1.1/5)*5,extRiskOn()?Math.floor(aiExtLimit(p,years)/5)*5:0)); /* 12-19: up to the same limit as the other extension passes (young core: top of the market range) */
  if(ask*.98<=p.sal||ask>max)return null;
  return {p,years,ask,max,score:loss+Math.min(3,war)*.3-ask/MKT.win*.35};
}

function aiKeepAgreement(t,p,years,annual,now){
  const terms=aiExtTerms(p,t,annual,years), pay=terms?.annual??annual;
  p.extNext={annual:pay,years,...(terms?{terms}:{})};
  woSalRaise(p,pay);
  extCutMood(p,pay,p.sal);extMark(p);
  if(now)extNextApply(p,G.year);
  if(hasAgent(p)){
    agRelAdd(agentOf(p),3,p.name+' 다년계약',t.id);
    agDealAdd(p,t.id);
    agMemSet(agentOf(p),t.id,'ok',p.id);
  }
  relNegOut(p,t.id,'ok',pay,years);
  story(p,'비FA 다년계약 '+years+'년 연 '+money(pay)+' ('+tshort(t.id)+')'+(now?'':' · 다음 시즌부터'),'move');
  if(!now||pay>=800)wire('계약',tname(t.id)+', '+p.name+'와(과) '+(now?'개막 전':'FA를 앞두고')+' 다년계약 '+years+'년 총 '+money(pay*years),{tid:t.id,ref:p.id});
}

const aiExtensionCost=x=>x.annual+(x.terms?.bonus||0)/Math.max(1,x.years);
// Keep the player off the selling club's shopping list until the new
// contract starts. This is a valuation decision, not a trade restriction.
function aiKeepingMid(t,p){
  return !!(p?.extNext&&p.team===t.id&&t.aiKeepMid?.y===G.year&&
    t.aiKeepMid.ids?.includes(p.id)&&aiRecruitOn(t.id)&&t.cash>=0&&planOf(t)!=='tight'&&
    p.aiWhy!=='mood'&&!woActive(p,t.id));
}

// In July and September look for a breakout player one season from free
// agency. His new salary starts next year. Include expiring contracts, but
// never take away an option or reopen a pending negotiation.
function aiPreFaTarget(t,p,board){
  if(!board.core.has(p.id)||p.age>33||p.foreign||isRookie(p)||p.extNext||extDoneNow(p)||
     p.faC&&p.yrs!==1||p.ext&&p.yrs>1||p.cOpt&&!p.cOpt.used||p.pOut&&!p.pOut.used||
     p.hold||p.newSal!=null||p.extNg||p.extCounter||p.arbP||lastSeason(p)||
     faLeft(p)!==1||faSignLock(p)||milOn(p,G.day)||milOn(p,faAssessDay())||
     p.injOut>14||p.aiWhy==='mood'||relNoTalk(p,t.id)||woExtNo(p,t.id))return null;
  const h=seasonCounts(p,G.year,'1군');
  if(!h||!(p.isP?h.outs>=75:h.pa>=180))return null;
  const war=seasonWar(p,G.year), o=ovr(p);
  const relief=p.isP&&!isSPr(p);
  const dominant=relief&&h.g>=25&&pRate(h).era<=2.75&&(h.so||0)>=(h.outs||0)*.30;
  if(!(war>=2||o>=60&&war>=1.4||dominant&&war>=1))return null;
  const loss=board.total-aiRecruitBoard(t.id,p.id).total;
  if(loss<.4&&o<58&&war<3)return null;
  const years=Math.max(extMinY(p),p.age<=28?5:p.age<=30?4:p.age<=32?3:2);
  const ask=extDemandAll(p,years,t.id);
  // An excellent half-season earns a premium, with a limit informed by
  // earlier years, his position and the cost of the next available starter.
  // Limit a July pace to 50% further growth. In September only project
  // the remaining fraction of the calendar. An exceptional regular can
  // justify the same individual ceiling that applies to the human GM.
  const elapsed=Math.max(1,G.day-G.cal.open), span=(G.cal.end||G.day)-G.cal.open;
  const production=Math.max(loss,Math.min(5.5,war*clamp(span/elapsed,1,1.5)),faExpWar(p)||0);
  const value=Math.max(marketSal(o+pvShift(p)),production*MKT.win*ecoIdx(G.year+1));
  const max=Math.min(war>=3?salCeil():faTop(),Math.floor(value*injGlassF(p)*1.18/5)*5);
  if(ask>max||!(ask>0))return null;
  return {p,years,ask,max,score:war+loss*.65+(o-50)*.1-ask/MKT.win*.24};
}

function aiPreFaKeep(t){
  if(!t||!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||period()!=='season'||
     t.cash<0||planOf(t)==='tight'||t.aiKeepMid?.d===G.day)return 0;
  return withRng(rngHash('preFaKeep',G.day,t.id),()=>{
    const y=G.year+1, plan=aiPayrollPlan(t,y);
    if(!plan)return 0;
    const prior=t.aiKeepMid?.y===G.year?t.aiKeepMid.ids:[];
    const board=aiRecruitBoard(t.id);
    const targets=board.squad.filter(p=>!prior.includes(p.id)).map(p=>aiPreFaTarget(t,p,board))
      .filter(Boolean).sort((a,b)=>b.score-a.score||a.p.id-b.p.id);
    const line=Math.min(plan.limit,plan.cap*(planOf(t)==='win'?.99:.96));
    for(const {p,years,ask,max} of targets){
      const ceiling=Math.min(max,round5(ask*1.06),Math.floor((line-plan.pay+p.sal)/5)*5);
      if(ceiling<ask)continue;
      const pay=capPayWith(t.id,p.id,ceiling,y).tot, E=extCapPay(t.id,p.id,ceiling,y);
      // 12-17: the owner limit reads the same next-season projection as our owner's extension approval (pending FAs off).
      if(pay>line||aiCapTake(t.id,E.tot,E.before,y)?.hard)continue;
      t.aiKeepMid={y:G.year,d:G.day,ids:[...prior,p.id]};
      const deal=aiExtNeg(p,t,years,ceiling-p.sal,null,ask);
      if(!deal)return 0;
      aiKeepAgreement(t,p,years,deal.a,false);
      delete p.aiListed;delete p.aiWhy;delete p.aiLd;delete p.aiUrg;
      return 1;
    }
    return 0;
  });
}

function aiSpringKeep(t){
  if(!t||!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||period()!=='pre'||
     t.aiKeepY===G.year||t.cash<1000||spendable(t.id)<0)return 0;
  const first=aiPayrollPlan(t);
  if(!first||first.push<.4)return 0;
  return withRng(rngHash('springKeep',G.year,t.id),()=>{
    const board=aiRecruitBoard(t.id);
    const targets=board.squad.map(p=>aiSpringTarget(t,p,board)).filter(Boolean)
      .sort((a,b)=>b.score-a.score||a.p.id-b.p.id);
    const limit=first.room>=first.cap*.18?2:1;
    let n=0;
    for(const {p,years,ask,max} of targets){
      if(n>=limit)break;
      // A previous contract can change both the top forty and the franchise
      // deduction. Check the complete proposed payroll and leave a cushion.
      const plan=aiPayrollPlan(t);
      const line=Math.min(plan.target,plan.limit,plan.cap*.985*aiCapMul(t))-plan.cap*.03;
      // A spring extension starts now, so this year's transfer balance
      // must cover the wage increase even below the top-40 cap.
      const funds=Math.max(0,signFunds(t.id));
      const high=Math.min(max,p.sal+funds,p.sal+Math.floor(line-plan.pay),Math.ceil(ask*1.06/5)*5);
      const ceiling=Math.floor(high/5)*5;
      if(ceiling<ask||capPayWith(t.id,p.id,ceiling,G.year).tot>line)continue;
      t.aiKeepY=G.year;
      const ng=aiExtNeg(p,t,years,ceiling-p.sal);
      if(!ng)continue;
      aiKeepAgreement(t,p,years,ng.a,true);
      n++;
    }
    return n;
  });
}
/* cafe 12-13 (마인2라): the 34-age cap on 비FA 다년계약 is gone for every club. AI clubs may extend a 34+ pre-FA core player by the same
   judgement as the main pass (aiExtWant: core and not dearer than his expected FA price) and the same talks (aiExtNeg); at most one a club a year,
   2 years (agent minimum kept). Veteran economics stay in the shared functions (extDec/extFloor/extWill), so few deals happen. Separate pass after
   the unchanged ones so the main R() order stays; seeded per club/year; off in world build */
function aiExtVet(all,done,only,tried){ const got=new Set(done.map(x=>x.p.id));
  for(const t of G.teams)if(only==null||t.id===only)withRng(rngHash('aiExtVet',G.year,t.id),()=>{ if(t.id===ME()||t.cash<-3000)return; const pl=planOf(t); if(pl==='build')return; let room=capOf(G.year+1)*(t.mode==='contend'?1.0:.96)*aiCapMul(t)-capPay(t.id);
    const C=all.filter(p=>p.team===t.id&&!got.has(p.id)&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age>=34&&ovr(p)>=56&&faSvc(p)-(p.svc||0)<=1&&faSvc(p)-(p.svc||0)>=0).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id);
    for(const p of C){ const ytf=faSvc(p)-(p.svc||0), years=Math.max(extMinY(p),2); const d0=aiExtAsk(p,years,t.id);
      if(d0-p.sal>room||(pl==='tight'&&d0>=500)||!aiExtWant(t,p,ytf,d0,years))continue; const ng=aiFallExtension(t,p,years,room,d0,tried); if(!ng)continue; const d=ng.a; const AT=aiExtTerms(p,t,d,years);
      p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; woSalRaise(p,p.extNext.annual); extCutMood(p,p.extNext.annual,p.sal); extMark(p); got.add(p.id);
      if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); } relNegOut(p,t.id,'ok',d,years);
      story(p,`비FA 다년계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years,vet:1}); break; } }); }
