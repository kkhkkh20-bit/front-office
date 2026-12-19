/* ===== 외국인 선수 협상: 보장 연봉 + 인센티브, 다른 구단과의 경쟁, 우리 구단 매력 =====
 신규 외국인 계약은 1인 100만 달러(아시아쿼터 20만 달러) 상한이 있어서, 돈만으로는 차이를 크게 벌릴 수 없다.
 선수는 보장액을 인센티브보다 훨씬 크게 본다(인센티브는 55% 가치). 같은 금액이면 구단 매력이 높은 쪽을 고른다.
 - 구단 매력: 명성, 우승 가능성, 출전 기회(같은 자리 경쟁), 도시 규모, 외국인 선수 대우(재계약해 오래 뛴 외국인), 우리 해외 스카우트망(에이전트 인맥)
 - 다른 구단: 이 선수를 노리는 구단은 보장 85% + 인센티브 15% 수준으로 요구액을 맞춰 준다.
 - 우리 제안의 값(보장 + 인센티브 x 0.55) x 우리 매력이 선수 기준선과 가장 강한 경쟁 구단 제안보다 높으면 사인한다.
 - 처음 제안하면 에이전트가 경쟁 상황을 알려 주고 3일을 기다려 준다. 그 안에 못 잡으면 가장 강한 경쟁 구단으로 간다. */
const FO_INC_W=.55;
function foCap(q){ return q.foreign==='아시아'?asiaCap():fNewCap(); }
function foRep(tid){ const L=foreignOf(tid).filter(p=>p.foreign==='용병'||p.foreign==='아시아'); return L.filter(p=>p.fy!=null&&p.fy<=G.year-1).length; }
/* 선수 선호(사람마다 하나): 우승·도시(수도권)·출전 기회·돈·보류권 해제(다음 해 자유) 중 무엇을 크게 보는지. 에이전트가 알려 준다 */
const FO_PREF={win:'우승 가능성을 가장 중시',city:'수도권·큰 도시를 선호',play:'확실한 주전 자리를 원함',money:'돈(보장액)을 가장 중시',free:'1년 뒤 자유(보류권 해제 조항)를 원함'};
function foPref(q){ if(!q.fpref){ const k=['win','city','play','money','free']; q.fpref=k[Math.floor(u01('fpref',q.id)*k.length)%k.length]; } return q.fpref; }
function foAppeal(q,tid,o){ o=o||{}; const t=team(tid); const P=[]; let C=null; try{ C=faCtx(); }catch(e){} const pf=foPref(q), W=k=>pf===k?2:1;
  const pres=C?C.pres[tid]:clubPrestige(tid); P.push([`구단 명성 ${starTxt(prestigeStars(pres))}`,(pres-550)/4000]);
  const rk=C?C.rank[tid]||5.5:5.5; P.push(['우승 가능성',.03*(5.5-rk)/4.5*W('win')]);
  let pt=0; if(C){ const s=C.slot[tid]||{}; if(q.isP)pt=spV(q)>(s.SP5||0)+1?.03:-.01; else { const inc=s[q.pos]; pt=inc==null?.03:ovr(q)>inc+2?.03:ovr(q)<inc-4?-.04:0; } } P.push(['출전 기회',pt*W('play')]);
  P.push([`도시 규모`,((t.market||1)-1)*.08*W('city')]); if((TEAM_DEF[tid]||{}).region==='수도권')P.push(['수도권 구단',.015*(pf==='city'?2.5:1)]);
  const rep=foRep(tid); if(rep)P.push([`외국인 대우(재계약한 외국인 ${rep}명)`,Math.min(.045,rep*.015)]);
  if(tid===G.user){ try{ const lv=intlLv(q.orig==='la'?'la':q.orig==='jp'?'jp':q.orig==='tw'?'tw':q.orig==='au'?'au':'us'); if(lv>0)P.push(['해외 스카우트망(에이전트 인맥)',Math.min(.04,lv*.02)]); }catch(e){} }
  { const lk=facXLv(tid,'locker'); if(lk)P.push(['선수 라커룸·클럽하우스',lk*FACX_FX.lockFo]); } /* 모든 구단 같은 식 */
  /* 에이전트 친분: 우리 구단은 실제 관계(협상·계약 이력), 다른 구단은 구단마다 조금씩 다르다 */
  P.push(['에이전트 친분',hn('fag'+tid,q.id)*.012]); /* 외국인은 국내 에이전시 고객이 아니다(hasAgent): 국내 에이전시 친분을 쓰지 않고 모든 구단이 같은 식(계약 1단계) */
  const contact=agcLink(q.id,tid);
  if(contact>0)P.push(['해외 에이전시 협상 지원',.04*contact]);
  if(o.rel)P.push(['보류권 해제 조항',.025*(pf==='free'?2.2:1)]);
  let f=1+sum(P.map(x=>x[1])); if(pf==='money')f=1+(f-1)*.5; /* 돈을 중시하는 선수는 구단 매력을 덜 본다 */
  f=clamp(f,.85,1.25); return {f,parts:P.filter(x=>Math.abs(x[1])>=.003),pref:pf}; }
/* 이 후보를 노리는 다른 구단: AI 영입 후보 상위 3명(fTop3, 계약할 수 있는 후보만)에 든 구단과, 관찰 명단 끼어들기를 일으킨 구단(foCutIn, 검수 11-09zl) */
function foRivalTeams(q,includeUser=false){ const c=q.fneg&&q.fneg.cut; const L=[]; for(const t of G.teams){ if((!includeUser&&t.id===G.user)||!fKnows(t.id,q))continue;
    if(c&&c.tid===t.id){ if(!foreignCheck(t.id,q,foUp(t.id,q)))L.push(t.id); continue; }
    const nd=fNeed(t.id); if(!nd||nd.kind!==q.foreign||(nd.isP!=null&&nd.isP!==q.isP)||(nd.up&&fAiEst(t.id,q)<nd.upO+6))continue; if(fTop3(t.id,nd,q).includes(q)&&!aiImportWait(t.id,q))L.push(t.id); } return L; }
/* 이 구단이 계약하면서 내보낼 선수: 끼어들기를 일으킨 교체 대상, 아니면 겨울 교체 대상 */
function foUp(tid,q){ const c=q&&q.fneg&&q.fneg.cut; if(c&&c.tid===tid)return c.up!=null&&G.players[c.up]&&G.players[c.up].team===tid?c.up:undefined; const nd=fNeed(tid); return nd&&nd.up?nd.up:undefined; }
function foVal(g,i){ return g+i*FO_INC_W; }
/* 목록의 협상 버튼: 요구액이 아니라 가장 낮은 제안(최소 보장)으로도 막히는지 본다. 낮춰 부르면 풀리는 총액 한도로는 협상 자체를 막지 않는다(검수 11-09b) */
function foListErr0(q){ const a0=q.ask; q.ask=MIN_SAL; const e=foreignCheck(G.user,q); q.ask=a0; return e; }
/* 아시아쿼터 후보는 아시아쿼터 자리가 막혀도 일반 외국인 슬롯이 비어 있으면 협상할 수 있다(카페 11-21) */
function foYBOk(q){ return !!(q&&q.foreign==='아시아'&&q.team==null)&&!fAsYB(q,()=>foListErr0(q)); }
/* 12-19 교체 영입: a full slot does not block talks when releasing one of our same-slot players would make the lowest offer valid */
function foSwapOk(q){ if(!q||q.team!=null||G.unemp||!foreignOpen())return false; const a0=q.ask; q.ask=MIN_SAL; try{ return fStayOf(G.user).some(o=>!foOutWhy(q,o.id)&&!foreignCheck(G.user,q,o.id)); }finally{ q.ask=a0; } }
function foListErr(q){ const e=foListErr0(q); return e&&(foYBOk(q)||foSwapOk(q))?'':e; }
/* Refusal kind (kor/ct/win/chg/gone/unk) of a negotiation error text; '' = a club-side block we can fix. Shared by the negotiation card and the scout list filter (cafe 12-06b). */
function foRefuseKind(e){ e=e||''; return /한국행을 생각하지 않/.test(e)?'kor':/보장 계약|계약 해제|바이아웃|무상 방출/.test(e)?'ct':/검토 기간이 아닙니다|검토 기한/.test(e)?'win':/명단에서 빠져/.test(e)?'gone':/소속이 바뀌|계약이 바뀌|기회가 끝|다시 문의해야/.test(e)?'chg':/확인할 수 없어/.test(e)?'unk':''; }
/* 경쟁 구단 제안(가장 강한 순) */
/* 경쟁 구단 제시액: 관심 구단이 많을수록 값이 오른다(실제 KBO: S급 신규 외국인은 대부분 상한 100만 달러 근처). 3주 넘게 지켜본 구단(우리·AI 같은 규칙, 사용자 11-17 관찰 소문)도 관심 구단으로 센다. 예전: 우리가 관찰만 하면 한 곳 더 */
function foRivals(q,includeUser=false,manual=0,extra=null){
  if(q.fge||q.team!=null)return [];
  const cap=foCap(q),watched=fWatchers(q),live=q.fneg?.bids||{};
  const ids=new Set([...foRivalTeams(q,includeUser),...foEliteTeams(q,includeUser)]);
  if(extra)ids.add(extra.tid);
  // A funded response remains in play until its deadline. Never replace
  // somebody else if the named incumbent left during the wait.
  for(const [id,b] of Object.entries(live)){
    if(b.kind===q.foreign&&(+id!==G.user||includeUser)&&team(+id)&&fKnows(+id,q))ids.add(+id);
  }
  const upgrades=new Map();
  for(const t of G.teams){
    if(ids.has(t.id)||t.id===G.user&&!includeUser)continue;
    let up=aiImportChallenge(t,q);
    if(up==null&&foEliteOn(q)&&aiRecruitOn(t.id)&&fKnows(t.id,q)&&
       !foOtherBid(t.id,q)&&foEliteBid(t.id,q)>0&&q.fneg?.cut?.tid!==t.id)
      up=aiImportOpportunity(t.id,[q],true)?.old.id;
    if(up!=null){ids.add(t.id);upgrades.set(t.id,up);}
  }
  const plans=[];
  for(const tid of ids){
    if(!team(tid)||!fKnows(tid,q))continue;
    const held=live[tid]?.kind===q.foreign?live[tid]:null;
    const up=held?held.up:extra?.tid===tid?extra.up:upgrades.get(tid)??foUp(tid,q);
    if(up!=null&&G.players[up]?.team!==tid||foOtherBid(tid,q))continue;
    plans.push({tid,up,held});
  }
  let active=plans;
  for(;;){
    const n=new Set([...active.map(x=>x.tid),...watched]).size;
    const mul=1+.07*Math.max(0,n-1),books=[];
    for(const {tid,up,held} of active){
      const opening=Math.min(cap,Math.max(Math.round(q.ask*mul*(1+.03*hn('fr'+tid,q.id))),foEliteBid(tid,q)));
      const bids=foBidLadder(tid,q,up,opening,held);
      if(bids.length)books.push(bids);
    }
    if(books.length===active.length)return foBidRace(books,manual);
    const funded=new Set(books.map(b=>b[0].tid));
    active=active.filter(x=>funded.has(x.tid));
  }
}
/* 선수가 받아들이는 기준: 요구액을 보통 구단에서 보장 85% + 인센티브 15%로 받는 정도 */
/* Personal cash terms bound appeal discounts; this is a quoted player demand,
   not a KBO regulation. Old active talks, renewals and Asia quota retain terms. */
function foPackageMin(q){if(q?.fpkg!==1||q.foreign!=='용병'||q.team!=null)return 0;const ask=Math.min(q.ask||0,foCap(q)),ratio=kboWillFloor(q.ovRecruit?.will,ask>=foCap(q)*.85?.93:.88);return Math.ceil(ask*ratio/USD)*USD;}
function foPackageWhy(q,g,i){const min=foPackageMin(q);return g+i<min?`선수 측이 요구하는 보장·인센티브 총액은 최소 ${usdT(min)}(${money(min)})입니다. 구단 선호와 보장 비중을 함께 비교합니다.`:'';}
/* one non-mutating acceptance test for the preview and the submission: value beats the target AND the package minimum is met (spring review 12-02: preview said signable, submission refused on the minimum and spent a turn) */
function foSignable(q,g,i,v,target){ return v>=target&&!foPackageWhy(q,g,i); }
function foFloor(q){ return foVal(q.ask*.85,q.ask*.15)*.98; }
function foNeg(q){if(!q.fneg&&!WORLD_BUILD&&q.foreign==='용병'){if(q.fprice!==1){q.ask=fAsk(q);q.sal=q.ask;q.fprice=1;}q.fpkg=1;} q.fneg=q.fneg||{n:0,mood:70,since:G.day,wk:G.day}; if(G.day-q.fneg.wk>=7){ q.fneg.wk=G.day; q.fneg.n=0; } return q.fneg; }
/* 이기려면 필요한 보장액(인센티브 i 고정). 한도를 넘으면 null */
/* 추천 조건(12-05b playtest): keep the GM's incentive when a deal fits with it, else try a guarantee-only deal; null = no deal possible, the caller keeps the current terms (it used to zero the incentive and leave a worse offer). need(i) -> guarantee or null. No RNG */
function foRecPick(i,need){ i=Math.max(0,+i||0); const g=need(i); if(g!=null)return {i,g}; if(i>0){ const g0=need(0); if(g0!=null)return {i:0,g:g0}; } return null; }
function foNeedG(q,i,target,f){ const g=Math.max(Math.ceil((target/f-i*FO_INC_W)/USD)*USD,Math.ceil((foPackageMin(q)-i)/USD)*USD,(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason())))); /* 1만 달러 단위로 올림, 최소 보장을 먼저 적용한 뒤 상한 검사(검수 11-06) */ return g+i<=foCap(q)?g:null; }
/* 12-19: a live negotiation keeps the original club's release consent (35g ovrHoldFor). Same call for our offers and an AI club's deadline. */
function foHoldTalks(q,until){ const r=q&&q.ovRecruit; if(!r||r.joined||q.team!=null)return 0; const e=wpsGet(q.id); return e?ovrHoldFor(e,Math.max(OVQ_HOLD_NEG,(until??G.day)-G.day+1),r.window):0; }
/* 12-19 교체 영입: out = our current foreign player of the same slot to release only if this offer signs (the AI path aiImportExchange does
   the same release+sign as one step). Valid only for our own active, healthy, non-temporary foreign player who frees the needed slot. */
function foOutWhy(q,out){ if(out==null)return ''; const o=G.players[out]; if(!o||o.team!==G.user||!o.foreign)return '교체할 우리 외국인 선수를 찾을 수 없습니다.'; if(o.ftmp||o.frehab)return `${o.name}은(는) 지금 교체 대상으로 고를 수 없습니다.`;
  if(o.foreign!==q.foreign)return `${o.name}은(는) 같은 외국인 슬롯의 선수가 아닙니다.`; return ''; }
function foOffer(id,g,i,rel,yb,out){ rel=!!rel; out=out==null||out===''?null:+out; { const q0=G.players[id]; if(yb&&q0&&q0.foreign==='아시아'&&q0.team==null)return fAsYB(q0,()=>foOffer(id,g,i,rel,false,out)); } /* yb: 아시아쿼터 후보를 일반 외국인 슬롯으로(카페 11-21) */ const q=G.players[id]; if(!q||q.team!=null)return {ok:false,msg:'이미 다른 곳과 계약했습니다.'}; if(!foreignOpen())return {ok:false,msg:'지금은 외국인 선수를 영입할 수 없습니다.'};
  g=Math.round(g); i=Math.round(Math.max(0,i)); const cap=foCap(q); if(g+i>cap)return {ok:false,msg:`신규 계약은 보장과 인센티브를 합쳐 ${Math.round(cap/USD)}만 달러(${money(cap)})까지입니다.`};
  { const ow=foOutWhy(q,out); if(ow)return {ok:false,msg:ow}; } const ask0=q.ask; q.ask=g+i; const err=foreignCheck(G.user,q,out??undefined); q.ask=ask0; if(err)return {ok:false,msg:err};
  const N=foNeg(q); { const pw=foPackageWhy(q,g,i); if(pw)return {ok:false,msg:pw}; } /* 최소 총액 미달은 제안 횟수를 쓰기 전에 알린다(봄 리뷰 12-02) */ if(N.cool>G.day)return {ok:false,msg:`${q.name} 측이 ${dmd(N.cool)}까지 협상을 쉬자고 합니다.`}; if(N.n>=3)return {ok:false,msg:`이번 주 제안은 세 번까지입니다. ${dmd(N.wk+7)}에 다시 제안할 수 있습니다.`};
  N.n++; N.last=G.day; N.yb=!!q._fyb; foHoldTalks(q); /* 마지막 제안의 슬롯: 기한이 지나면 경쟁 구단도 그 슬롯 기준으로 */ const me=foAppeal(q,G.user,{rel}); const v=foVal(g,i)*me.f; const R0=foRivals(q,false,v); const best=R0[0]; const floor=foFloor(q); const target=Math.max(floor,best?best.v*1.01:0),packageWhy=foPackageWhy(q,g,i);
  const riv=best?`${R0.length}개 구단이 관심을 보이고 있고, 가장 적극적인 곳은 ${tshort(best.tid)}(보장 ${usdT(best.g)} + 인센티브 ${usdT(best.i)}, 구단 매력 ${Math.round((best.f-1)*100)>=0?'+':''}${Math.round((best.f-1)*100)}%)입니다.`:'아직 다른 구단 제안은 없습니다.';
  if(foSignable(q,g,i,v,target)){ const o=out!=null?G.players[out]:null, err=out!=null?foSwapSign(out,()=>signForeignT(G.user,id,g,i)):signForeignT(G.user,id,g,i); if(err)return {ok:false,msg:err}; delete q.fneg; if(rel){ q.fRel=true; story(q,'계약 조항: 재계약하지 않으면 보류권 해제(국내 다른 구단과 계약 가능)','move'); } /* 외국인 계약은 국내 에이전시 친분을 올리지 않는다(계약 1단계: 예전에는 agentOf로 국내 에이전시가 붙어 친분이 올랐다) */ return {ok:true,msg:`${q.name} 측이 사인했습니다. 보장 ${usdT(g)}(${money(g)})${i?` + 인센티브 ${usdT(i)}`:''}.${o?` ${o.name}은(는) 방출했습니다.`:''}${best?` ${tshort(best.tid)}도 노렸지만 우리를 택했습니다.`:''}`}; }
  /* 낮게 부르면 분위기가 나빠진다 */
  const r=v/target; if(r<.85){ N.mood-=12; } else if(r<.95)N.mood-=4;
  if(N.mood<40){ N.cool=N.dl>G.day?Math.min(G.day+7,N.dl):G.day+7; /* 기다려 주는 기한 안에 한 번은 답할 수 있게(검수 11-09zl) */ N.mood=55; return {ok:false,msg:`${q.name} 측: "조건 차이가 너무 큽니다. 일주일 뒤에 다시 이야기하시죠." ${riv}`}; }
  if(best&&!N.dl&&foDL()>G.day){ N.dl=foDL(); N.dlT=best.tid; } /* 등록 마감 뒤로 약속하지 않는다(검수 11-09b) */
  const okT=(g,ii)=>{ if(g==null)return null; const a0=q.ask; q.ask=g+ii; const e=foreignCheck(G.user,q,out??undefined); q.ask=a0; return e?null:g; }; /* 구단 외국인 총액 한도로 다시 막히는 금액은 안내하지 않는다(검수 11-09s) */
  // An offer high enough to win has to survive every remaining counter.
  // An infinite fixed bid visits those same finite, funded steps.
  foBidLock(q,R0);
  const last=best?foRivals(q,false,Infinity)[0]:null,finalTarget=Math.max(floor,last?last.v*1.01:0);
  const ng=okT(foNeedG(q,i,finalTarget,me.f),i), ng0=i>0?okT(foNeedG(q,0,finalTarget,me.f),0):null;
  const why=packageWhy?packageWhy:best&&best.v>floor?`${tshort(best.tid)} 조건이 더 좋습니다`:'요구 조건에 못 미칩니다';
  const pfT=`${q.name}은(는) ${String(FO_PREF[me.pref]||'').replace(/원함$/,'원')}합니다.`;
  const how=ng!=null?`${i>0?'인센티브를 그대로 두면 ':''}보장 ${usdT(ng)}(${money(ng)}) 이상이면 사인하겠다고 합니다.${ng0!=null&&ng0<ng+i?` 인센티브를 빼면 보장 ${usdT(ng0)}로도 됩니다.`:''}`:ng0!=null?`보장을 늘리고 인센티브를 줄여야 합니다. 인센티브 없이 보장 ${usdT(ng0)}면 사인합니다.`:`상한 ${Math.round(cap/USD)}만 달러와 남은 외국인 총액 한도 안에서는 ${best?tshort(best.tid)+' 조건을':'요구 조건을'} 넘기 어렵습니다. 우리 구단 매력이 부족합니다.`;
  return {ok:false,need:ng,msg:`${q.name} 측: ${why}. ${how} ${riv} ${pfT}${N.dl?` ${dmd(N.dl)}까지 답을 기다려 준다고 합니다.`:''}`}; }
/* 계약 반영: 보장은 연봉, 인센티브는 계약 옵션(규정 출전을 채우면 시즌 결산에 지급) */
function signForeignT(tid,id,g,i){ const p=G.players[id]; if(!p)return '외국인 계약 대상이 아닙니다.';
  const a0=p.ask; p.ask=g+i; const check=foreignCheck(tid,p); p.ask=a0; if(check)return check;const packageWhy=foPackageWhy(p,g,i);if(packageWhy)return packageWhy;
  p.ask=g; const err=signForeign(tid,id); p.ask=a0; if(err)return err; p.sal=g; if(i>0){ const fr=period()==='season'?remainFrac(tid):1; p.ctT=p.team; p.opt={a:Math.round(i*fr),from:p.fy,until:p.fy,c:optCrit(p),fr}; if(!WORLD_BUILD&&fr<1)p.opt.registered=i; /* 시즌 중 계약은 인센티브도 남은 기간분(안내와 같게, 검수 11-06) */ /* 달성 기준은 계약 때 보직으로 고정(검수 11-05) */ }
  if(tid===G.user)story(p,`계약 조건: 보장 ${money(g)}${i?` + 인센티브 ${money(i)}(규정 출전 시)`:''}`,'move'); return ''; }
/* 12-19: release our player and sign the new one as one step; any failure restores the release (same undo as aiImportExchange) */
function foSwapSign(out,sign){ const undo=settlementUndo(); let done=false; try{ releasePlayer(out); if(G.players[out]?.team===G.user)return '교체할 선수를 방출하지 못했습니다.'; const err=sign(); done=!err; return err; }finally{ if(!done){ undo(); apDirty(); worldReset(); } } }
/* 기다려 준 기한이 지나면 가장 강한 경쟁 구단으로 간다 */
/* 12-19 (owner: a deal lapsed without a word): when the original club's review (with any talks hold) ends before a market recruit we
   asked for, or watch, has signed, tell why and when the club can next reconsider. Once per window (kop.lapN), mail only, RNG-free. */
function foLapseDaily(){ if(WORLD_BUILD||G.unemp)return 0; let n=0; for(const id of G.fmarket||[]){ const q=G.players[id], r=q&&q.ovRecruit; if(!r||r.joined||q.team!=null||r.window==null||!(q.inq?.tid===G.user||fwatchOn(q.id)))continue;
    const e=wpsGet(q.id), w=e&&e.kop; if(!w||w.id!==r.window||w.lapN||e.fa||!e.ct||e.ct.y<=0||G.day<=ovrWinEnd(e)||ovqRosterContractWhy(e))continue; w.lapN=1; n++;
    const end=ovrWinEnd(e), held=w.hold>w.end;
    mail('스카우트팀장',`${q.name} 영입 기회 종료: 원 구단 검토 기한 만료`,`${ovlNm(e.lg,e.c)}이(가) ${q.name}의 해외 이적(무상 방출 동의)을 ${dmd(end)}까지만 검토했습니다${held?`(문의·협상으로 ${dmd(w.end)}에서 연장)`:''}. 그 안에 계약하지 못해 지금은 영입할 수 없습니다. ${ovqNextTxt(e)}`,{kind:'외국인',ref:q.id,acts:[{l:`${q.name} 보기`,a:'player',v:q.id},{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); }
  return n; }
function foDaily(){ try{ foLapseDaily(); }catch(e){} for(const id of [...(G.fmarket||[])]){ const q=G.players[id]; if(!q||q.team!=null||!q.fneg||!q.fneg.dl||q.fneg.dl>=G.day)continue; const dl=q.fneg.dl; delete q.fneg.dl;
    const yb=!!q.fneg.yb, Y=f=>yb?fAsYB(q,f):f(); /* 일반 슬롯으로 줄다리기한 아시아쿼터 후보는 경쟁도 일반 슬롯 기준(카페 11-21) */ const R0=Y(()=>foRivals(q)); let b=null; if(foreignOpen())for(const r of R0){ G._foNegSign=true; try{ Y(()=>aiForeignSign(r.tid,q,'',r)); }finally{ G._foNegSign=false; } if(q.team===r.tid){ b=r; break; } } /* 우리와 줄다리기하던 후보의 계약은 아래 결과 알림 하나로(플레이 리뷰 11-12: 같은 계약에 메일 3통) */ if(q.fneg){delete q.fneg.cut;delete q.fneg.bids;} if(!b)continue; /* 1순위가 한도 등으로 못 하면 다음 구단(검수 11-06). 아무도 못 하면 시장에 남는다. 경쟁 소식 전에 낸 제안은 답으로 세지 않는다(검수 11-09zl) */ note('외국인',`${q.name}이(가) ${tname(b.tid)}과(와) 계약했습니다. ${q.fcut!=null&&!(q.fneg.last>=q.fcut)?`${dmd(dl)}까지 끼어들 기회가 있었지만 우리는 제안하지 않았습니다.`:`${dmd(dl)}까지 기다려 줬지만 우리 조건이 ${tshort(b.tid)}보다 못했습니다.`}`); } }
/* 우리 관찰 명단 후보를 AI 구단이 데려가려 하면 바로 끝내지 않고 사흘 끼어들 기한을 준다(사용자 피드백 11-09f: '하이재킹 당했습니다'로 끝나 허무함).
   기한에는 다른 구단도 못 데려가고(foHeld), 기한이 지나면 foDaily가 기존 점수로 가장 강한 구단에 보낸다. 관찰 명단만, 한 선수당 한 번만 */
function foCutIn(tid,q,up){ if(G.unemp||tid===ME()&&delegatedForeign()||!q||q.team!=null||q.fcut!=null||!fwatchOn(q.id)||foHeld(q))return false; const dl=foDL(); if(dl<=G.day)return false;
  if(foOtherBid(tid,q)||q.fge)return false;
  // Set a deadline and lift a cooling period only for a funded offer.
  const cut={tid,up:up??(fNeed(tid)||{}).up},prior=q.fneg;
  if(prior)q.fneg={...prior};
  const N=foNeg(q),book=foRivals(q,false,0,cut),r=book.find(x=>x.tid===tid);
  if(!r){if(prior)q.fneg=prior;else delete q.fneg;return false;}
  q.fcut=G.day;N.dl=dl;N.dlT=tid;N.yb=!!q._fyb;N.cut=cut;delete N.cool;foHoldTalks(q,dl+1);
  foBidLock(q,book);const tot=r.g+r.i;
  mail('스카우트팀장',`${tshort(tid)}, 관찰 후보 ${q.name}와(과) 협상 중`,`${tname(tid)}이(가) 관찰 명단의 ${q.name}(${posLabel(q)}, ${q.age}세)과(와) 계약을 앞두고 있습니다. 제시액은 약 ${Math.round(tot/USD/5)*5}만 달러 수준으로 들립니다. 관심 있으면 ${dmd(dl)}까지 제안하세요. 선수가 두 구단 조건을 비교해 고릅니다.`,{imp:true,easyOk:true,kind:'외국인',ref:q.id,acts:[{l:`${q.name} 보고 제안`,a:'player',v:q.id},{l:'외국인 시장',a:'go',v:'transfer:foreign'}]});
  return true; }
/* AI 구단은 우리와 협상 중인(기다려 주는) 선수를 그 기간에는 데려가지 않는다 */
function foHeld(q){ return q&&q.fneg&&q.fneg.dl&&q.fneg.dl>=G.day; }
/* 기다려 주는 기한: 사흘 뒤, 시즌 중에는 등록 마감 전날까지(그다음 날 처리가 마감일 안에 돌게, 검수 11-09zl: 8월 15일 기한이 16일에 처리돼 아무도 계약 못 함) */
function foDL(){ return period()==='season'?Math.min(G.day+3,foreignDL()-1):G.day+3; }
const usdT=v=>usdT0(mvAdj(v)), usdT0=v=>`${(v/USD).toFixed(2).replace(/\.?0+$/,'')}만 달러`;

/* ===== 우리 외국인 선수 재계약과 보류권 =====
 실제 규정(외국인 선수 고용 규정 '독점 교섭 기간: 보류권'): 원소속 구단이 재계약을 제안했는데 선수가 받아들이지 않으면 5년 동안 국내 다른 구단에 입단할 수 없다.
 원소속 구단이 동의(보류권 해제)하면 다른 구단과 계약할 수 있다. 그래서 재계약 협상의 경쟁 상대는 국내 구단이 아니라 해외(일본·미국) 제안뿐이다.
 - 재계약은 1인 100만 달러 상한이 없고, 3명 총액 한도만 있다.
 - 선수는 국내에 남으려면 우리와 계약해야 하므로, 해외 제안이 없으면 요구액보다 조금 낮아도 받아들인다(적응력·충성심이 높을수록).
 - 결별할 때 보류권을 쥐고 있으면 그 선수는 해외로 떠나고, 풀어 주면 시장에 나와 다른 구단이 데려갈 수 있다. */
function foReOut(p){ const C=G.contract; const y=C?C.y:G.year; if(p.fout&&p.fout.y===y)return p.fout; const h=seasonTotal(p,y,'1군'); const war=h?warOf(h,p):0; let o=null;
  if(war>=3&&p.age<=33&&R()<.55)o={k:R()<.7?'일본':'미국',v:Math.round(p.newSal*rnd(1.05,1.45))};
  else if(war>=1.5&&p.age<=32&&R()<.25)o={k:R()<.6?'일본':'대만',v:Math.round(p.newSal*rnd(.8,1.05))};
  p.fout=o?Object.assign(o,{y}):{y,none:true}; return p.fout; }
function foReComfort(p){ initPers(p); return clamp(1+((p.adapt||50)-50)/500+(p.rsy||0)*.01+((p.pers.loy||10)-10)*.004,.95,1.12); }
function foReBase(p){ const N=G.contract&&G.contract.fre&&G.contract.fre[p.id]; return N&&N.base!=null?N.base:p.newSal; } /* 12-06m market review: the renewal floor is anchored on the demand before talks, not on the last accepted (re-cut) figure */
function foReFloor0(p){ initPers(p); const O=foReOut(p); const stay=foReBase(p)*clamp(.9-((p.pers.loy||10)-10)*.01-((p.adapt||50)-50)/1000,.78,.95); return Math.max(stay,O&&!O.none?O.v*.97:0); }
/* 12-12 (84e): a loyal favourite takes up to 25% less when the 3-player total cap binds (AI clubs: fAiRePrune, same rule) */
function foReCutK(p){ try{ const k=affForeignCutK(p,p.team); if(!k)return 0; const f=fReCapInfo(); return f&&f.over>0?k:0; }catch(e){ return 0; } }
function foReFloor(p){ return foReFloor0(p)*(1-foReCutK(p)); }
function foReOffer(id,g,i){ const C=G.contract; const p=G.players[id]; if(!C||C.done||!p||!C.foreignEnd.includes(id))return {ok:false,msg:'재계약 기간이 아닙니다.'};
  if(C.foreignDrop.includes(id))return {ok:false,msg:'이미 결별하기로 한 선수입니다.'}; C.fre=C.fre||{}; const N=C.fre[id]=C.fre[id]||{n:0,mood:70}; if(N.base==null)N.base=p.newSal; /* 12-06m: pre-talk demand (old saves: the agreed figure) */
  const re=!!N.ok; if(re){ const fc=fReCapInfo(); if(p.foreign!=='용병'||!(fc&&fc.over>0))return {ok:false,msg:'이미 합의했습니다.'}; if(N.reD===G.day)return {ok:false,msg:`${p.name} 측: 오늘 이미 조건을 한 번 바꿨습니다. 다른 날 다시 이야기하자고 합니다.`}; } /* 12-06m: one re-cut per day */ else if(N.n>=3)return {ok:false,msg:'재계약 제안은 세 번까지입니다.'}; /* 합의 뒤 총액 한도를 넘으면 낮춘 조건으로 다시 제안할 수 있다(횟수 제한 없음, 검수 11-09zl) */
  g=Math.round(g); i=Math.round(Math.max(0,i)); if(re){ const cur=(p.newSal||0)+(p.fInc||0); if(!(g+i<cur))return {ok:false,msg:`낮춘 조건만 다시 제안할 수 있습니다. 보장·인센티브 합계가 기존 합의 ${usdT(cur)}(${money(cur)})보다 낮아야 합니다.`}; } /* 12-17 QC #3: reduce-only, on the figure the cap counts (guarantee + incentive) */ if(p.foreign==='아시아'&&g+i>asiaReCap(p))return {ok:false,msg:`아시아쿼터 재계약은 보장·인센티브 합계 ${usdT(asiaReCap(p))}(${money(asiaReCap(p))})까지입니다(직전 연봉 ${usdT(p.sal)} + 10만 달러, 신규 상한 20만 달러 중 큰 쪽).`}; /* 화면 안내 상한과 같게(검수 11-06) */ if(!re)N.n++; const f=foReComfort(p); const v=foVal(g,i)*f; const target=foReFloor(p); const O=foReOut(p);
  const out=O&&!O.none?`${O.k} 구단이 ${usdT(O.v)} 수준을 제시했다고 합니다.`:'해외 제안은 없다고 합니다. 국내 다른 구단은 보류권 때문에 접촉할 수 없습니다.';
  if(v>=target){ if(v<foReFloor0(p))try{ affCutNews(p,p.team,Math.round(foReFloor0(p)/f),g); }catch(e){} /* pay cut for the club (84e) */ if(re)N.reD=G.day; N.ok=true; p.newSal=g; if(i>0)p.fInc=i; else delete p.fInc; if(p.fMulti>C.y)delete p.fMulti; /* 새 조건은 1년 계약으로 */ return {ok:true,msg:`${p.name} 측이 재계약에 합의했습니다. 보장 ${usdT(g)}(${money(g)})${i?` + 인센티브 ${usdT(i)}`:''}. ${O&&!O.none?out:''}`}; }
  if(re){ const need=Math.ceil((target/f-i*FO_INC_W)/USD)*USD; return {ok:false,need,msg:`${p.name} 측: 보장 ${usdT(need)}(${money(need)})${i?` + 인센티브 ${usdT(i)}`:''} 이상이어야 조건을 바꾸겠다고 합니다. 기존 합의(보장 ${usdT(p.newSal)}${p.fInc?` + 인센티브 ${usdT(p.fInc)}`:''})는 그대로입니다.`}; }
  const r=v/target; N.mood-=r<.85?15:r<.95?6:2;
  if(N.mood<40||N.n>=3){ C.foreignDrop.includes(id)||C.foreignDrop.push(id); p.fleft=true; return {ok:false,msg:`${p.name} 측이 재계약을 거절했습니다. ${out} ${(C.fFree||[]).includes(id)||p.fRel?'계약에 보류권 해제 조항이 있어 국내 다른 구단과도 계약할 수 있는 자유계약 선수가 됩니다.':`보류권은 우리에게 있으니 5년 동안 국내 다른 구단에는 갈 수 없고, ${O&&!O.none?O.k+'으로':'해외로'} 떠납니다.`}`}; } /* 해제 조항이 있으면 실제 처리(자유계약)와 같은 안내(검수 11-08) */
  let need=Math.ceil((target/f-i*FO_INC_W)/USD)*USD, ii=i; if(p.foreign==='아시아'&&need+i>asiaReCap(p)){ const n0=Math.ceil(target/f/USD)*USD; if(n0>asiaReCap(p))return {ok:false,msg:`${p.name} 측: 아시아쿼터 재계약 상한 ${usdT(asiaReCap(p))} 안에서는 사인할 조건이 없다고 합니다. ${out} 남은 제안 ${3-N.n}번.`}; need=n0; ii=0; } /* 상한을 넘는 금액은 조건으로 내놓지 않는다(검수 11-09s) */
  return {ok:false,need,msg:`${p.name} 측: 보장 ${usdT(need)}(${money(need)})${ii?` + 인센티브 ${usdT(ii)}`:i?'(인센티브 없이)':''} 이상이면 사인하겠다고 합니다. ${out} 남은 제안 ${3-N.n}번.`}; }
/* 보류 명단: 보류권을 쥐고 결별한 외국인(5년간 국내 다른 구단 입단 불가) */
const foResMatch=(p,x)=>!!p&&(x.pid!=null?x.pid===p.id:x.name===p.name&&x.nat===p.nat);
function foResFor(p){ if(!p)return null; return (G.fRes||[]).find(x=>x.until>=G.year&&foResMatch(p,x))||null; }
/* 현재 구단이 해제하면 같은 선수의 옛 중복 권리도 끝난다. 명시된 다른 선수 ID는 동명이인이어도 보존한다. */
function foResRelease(p,tid){ if(!p||!G.fRes||(p.team!=null&&tid!=null&&p.team!==tid))return 0; const n=G.fRes.length; G.fRes=G.fRes.filter(x=>!foResMatch(p,x)); return n-G.fRes.length; }
function foResAdd(p,tid){ if(!p)return; const prior=(G.fRes||[]).find(x=>x.until>=G.year&&x.tid===tid&&foResMatch(p,x)), rsy=Number.isFinite(p.rsy)&&p.team===tid?p.rsy:prior&&prior.rsy;
  G.fRes=(G.fRes||[]).filter(x=>x.until>=G.year&&!foResMatch(p,x));
  G.fRes.unshift({pid:p.id,name:p.name,pos:posLabel(p),nat:p.nat,tid,y:G.year,d:G.day,until:G.year+5,...(Number.isFinite(rsy)?{rsy:Math.max(0,Math.floor(rsy))}:{})}); } /* 새 결별의 권리와 해당 구단 재계약 연차를 한 건으로 보존한다. */
/* 이미 해제한 옛 시장 후보는 실제 마지막 이동 기록으로 확인되는 경우만 정리한다. */
function foResFix(){ if(!G||!G.fRes?.length)return 0; let n=0; for(const id of G.fmarket||[]){ const p=G.players[id]; if(!p?.foreign||p.team!=null)continue;
  const m=(G.moves||[]).filter(x=>x.pid===p.id).sort((a,b)=>(b.y??0)-(a.y??0)||(b.d??-1)-(a.d??-1)||(b.seq??0)-(a.seq??0))[0], H=G.fRes.filter(x=>foResMatch(p,x));
  if(m&&m.t==='외국인 계약 종료'&&m.to==null&&(m.note||'').includes('보류권 해제')&&H.length&&H.every(x=>Number.isFinite(x.y)&&x.y<=m.y))n+=foResRelease(p,m.from);
  } return n; }

/* 외국인 2년 계약(커뮤니티 요청 11-07, KBO도 재계약 외국인 다년 계약을 허용): 재계약에 합의한 뒤 2년으로 묶으면 연봉 5%를 더 주고, 다음 겨울 재계약 협상 없이 같은 연봉으로 한 해 더 뛴다 */
function fReMulti(id){ const C=G.contract; const p=G.players[id]; if(!C||C.done||!p||p.team!==G.user||!C.foreignEnd.includes(id))return '재계약 기간이 아닙니다.'; const N=(C.fre||{})[id]; if(!(N&&N.ok))return '먼저 1년 재계약에 합의해야 합니다.'; if(p.fMulti>C.y)return '이미 2년 계약입니다.'; if(p.age>=35)return `${p.age}세라 다년 계약은 하지 않습니다.`;
  const s0=p.newSal; p.newSal=round5(s0*1.05); if(p.foreign==='아시아'&&p.newSal+(p.fInc||0)>asiaReCap(p)){ /* 보장·인센티브 합계로 본다(검수 11-09s) */ p.newSal=s0; return `아시아쿼터 재계약 상한 ${money(asiaReCap(p))}을(를) 넘어 2년 계약(5% 인상)으로 바꿀 수 없습니다.`; } /* 검수 11-08 */ p.fMulti=C.y+2; const f=fReCapInfo(); if(f&&f.over>0){ p.newSal=s0; delete p.fMulti; return `외국인 3명 연봉 총액 한도를 ${money(f.over)} 넘어 2년 계약으로 바꿀 수 없습니다.`; }
  story(p,`${C.y+1}~${C.y+2} 2년 계약 (연 ${money(p.newSal)})`,'move'); return `${p.name}과(와) ${C.y+1}~${C.y+2} 2년 계약으로 바꿨습니다. 연봉 ${money(s0)} → ${money(p.newSal)}, 다음 겨울에는 재계약 협상 없이 같은 연봉입니다.`; }
