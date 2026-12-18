/* Capital authority is separate from cash, payroll and already committed construction. */
const OWNER_MOVE_TRUST=35 /* owner 12-14: no yearly count on owner-approved moves (was 2); trust gate and per-move cap stay */, OWNER_MOVE_SHARE=.20;
const OWNER_OCC={win:.62,pr:.68,profit:.60}, OWNER_SUPPORT={win:1,pr:.90,profit:.80};
const OWNER_GOAL_DELTA=[-5,-3,-1,1,2], OWNER_GOAL_MIN=3, OWNER_GOAL_BONUS=500;

function ownerRealOn(){ return !WORLD_BUILD&&Number.isFinite(finFirstYear()); }
function ownerCapitalInit(t,r){
  if(!ownerRealOn()||!G.cal||(G.year<finFirstYear()||G.year===finFirstYear()&&G.day<G.cal.open)||r.cx)return;
  // New capital authority cannot spend FA-only support or an open award.
  // Neither the cash gate nor the signing budget may use that money.
  const available=Math.max(0,b3TransferLimit(t.id,r)-(r.fab||0)-r.uS-faCompReserve(t.id)-faTransferHeld(t.id));
  const base=Math.max(0,Math.round(Math.min(available*.10,2500*ecoIdx(r.fy),Math.max(0,t.cash-b3Hold(t)))));
  r.cx={d:G.day,base,net:0,used:0,moves:[]};
}
function ownerCapitalLeft(tid,transferable=false){
  const t=team(tid), r=t?.b3, x=r?.cx;
  if(!x)return null;
  const dedicated=sum((G.grants||[]).filter(g=>g.ok&&g.pur?.k==='fac'&&(g.tid??G.user)===tid&&g.y===r.fy&&
    (g.st==='open'||g.st==='done'&&g.until>=x.d)).map(g=>g.amt||0));
  const total=x.base+x.net+dedicated-x.used;
  return transferable?Math.min(x.base+x.net,total):total;
}
function ownerCapitalUse(tid,amount){
  const r=team(tid)?.b3;
  if(WORLD_BUILD||!r?.cx)return null;
  r.cx.used=Math.max(0,Math.round(r.cx.used+amount));
  return r.fy;
}
function ownerTransferCheck(tid,from,to,amt){
  const t=team(tid), r=t?.b3, x=r?.cx;
  if(!x||r.fy!==sponSeason())return '시설 예산은 개막일부터 확정합니다.';
  if(!['s','o','x'].includes(from)||!['s','o','x'].includes(to)||from===to)return '서로 다른 예산을 선택하세요.';
  if(!Number.isSafeInteger(amt)||amt<=0)return '전용할 금액을 입력하세요.';
  const free=!!t.indie; /* cafe 12-13: an independent club's budgets are all its own money, so moving between them needs no owner approval: no count, trust gate or per-move cap (user and AI alike). Spent/committed money still cannot move */
  if(!free&&(t.trust??55)<OWNER_MOVE_TRUST)return '구단주 신뢰가 35 미만입니다.';
  if(!free&&amt>ownerMoveCap(r))return `한 번에 최대 ${money(ownerMoveCap(r))}까지 옮길 수 있습니다.`; /* checked before anything is recorded: a refused request never uses a count */
  const left=from==='x'?ownerCapitalLeft(tid,true):b3Left(tid,from);
  return left==null||amt>left?'지출·약정했거나 용도가 지정된 금액은 옮길 수 없습니다.':'';
}
function ownerMovesUsed(x){ return ((x&&x.moves)||[]).filter(m=>!m.free).length; } /* approvals used this year (independent clubs' free moves are not approvals) */
function ownerMoveCap(r){ return Math.round((r.sign+r.D)*OWNER_MOVE_SHARE); }
function ownerTransfer(tid,from,to,amt){
  if(WORLD_BUILD)return '시즌 예산이 아직 없습니다.';
  const why=ownerTransferCheck(tid,from,to,amt); if(why)return why;
  const r=team(tid).b3;
  r.mo=(r.mo||0)+(to==='o'?amt:0)-(from==='o'?amt:0);
  r.cx.net+=(to==='x'?amt:0)-(from==='x'?amt:0);
  r.cx.moves.push({d:G.day,from,to,amt,...(team(tid).indie?{free:1}:{})});
  if(from==='o'||to==='o')b3RevenueDraw(tid);
  return '';
}
function ownerOpsMove(tid,delta){
  if(!delta||!team(tid)?.b3?.cx)return '';
  return ownerTransfer(tid,delta>0?'s':'o',delta>0?'o':'s',Math.abs(delta));
}
const OWNER_CAPITAL_SHORT='시설 예산 잔액이 부족합니다. 구단주 화면에서 전용을 요청할 수 있습니다.';
function ownerCapitalOK(tid,amount,auto=false){
  const left=ownerCapitalLeft(tid);
  if(WORLD_BUILD||left==null||left>=amount)return true;
  return auto&&!ownerTransfer(tid,'s','x',Math.ceil(amount-left));
}

function ownerOperatingBalance(fin){
  return Number.isFinite(fin?.net)?fin.net+(fin.back||0)-(fin.capital||0)-(fin.support||0):null;
}
function ownerPlanFor(t,resources,projections){
  /* two leagues (plan stage 2): n, projected and previous are league values, the plan carries lg:1. Last season counts as a league rank only when it was played split */
  const lg=goalLg(), n=goalN(t.id,lg), recent=(G.history||[]).findLast(h=>h.y===G.year-1);
  const projected=goalList(t.id,projections,lg).indexOf(t.id)+1||Math.ceil(n/2);
  const previous=Math.min(n,goalPlace(t.id,lg,(recent?.order||[]).findIndex(x=>x.tid===t.id)+1||null,recent)||projected);
  const finances=recent?.fins?.[t.id], gate=recent?.fanSeason?.[t.id];
  const rebuilding=projected>=Math.ceil(n/2)&&previous>=n-2;
  const historyLimit=rebuilding?2:1;
  const expected=clamp(Math.round(.65*projected+.35*previous),Math.max(1,projected-historyLimit),Math.min(n,projected+historyLimit));
  const ambition=t.owner==='win'||resources>1.15?1:0;
  const attainable=rebuilding?Math.min(n-1,expected+1):expected;
  const rank=clamp(Math.max(expGraceRank(t.id)??1,attainable-ambition,projected-2),projected===1?1:2,n);
  const marketCrowd=clamp(.76*Math.sqrt(t.market??1),.56,.91);
  const crowdBase=gate?.cap>0?(gate.att??gate.sum)/gate.cap:marketCrowd;
  const crowdChange=(t.owner==='pr'?.005:0)-(rebuilding?.02:0);
  const crowd=clamp(Math.round((crowdBase*.85+marketCrowd*.15+crowdChange)*100)/100,.48,.96);
  const youthBefore=t.ownerResult?.y===G.year-1?t.ownerResult.goals.youth.value:null;
  const youth=clamp(Math.round((youthBefore??2)*.6+(resources<.85?2:3)*.4)+1,2,5);
  const unit=ecoIdx(G.year), operating=ownerOperatingBalance(finances);
  const budgetFloor=(t.indie?-800:Math.round((resources-1)*2200)-1000)*unit;
  const finance=operating==null?Math.round(budgetFloor):Math.round(operating+clamp((budgetFloor-operating)*.25,-800*unit,800*unit));
  return {y:G.year,owner:t.owner,rank,...(lg?{lg:1}:{}),crowd,finance,youth,expected,v:2,
    difficulty:{crowd:crowd<crowdBase-.01?'easy':crowd>crowdBase+.02?'hard':'normal',
      youth:youthBefore!=null&&youth<=youthBefore?'easy':youth>=4?'hard':'normal',
      finance:operating==null?'normal':finance>operating+400*unit?'hard':finance<operating-400*unit?'easy':'normal'}};
}
function ownerRatingDelta(met,raw){
  const adjustment=clamp(Math.round(raw/5),-4,4);
  if(met>=3)return clamp((met===4?7:5)+adjustment,3,8);
  if(met<=1)return clamp((met===0?-24:-18)+adjustment,-25,-10);
  return clamp(adjustment-3,-9,2);
}
// Display only. Keep the original trust value for all decisions and saves.
function ownerTrustText(v){ return Number.isFinite(v)?String(Math.round(v*100)/100):'—'; }
function ownerFireNotice(t){
  if(gmJoinedAfterSeason(t.id))return '시즌 종료 뒤 부임해 이번 결산의 경질 평가에서 제외됩니다.';
  const ex=expYr(t.id);
  if(ex&&!expFinDisaster(t.id))return expGraceTxt(t.id)+' 다만 구단 자금이 바닥나는 재정 사고는 책임을 묻습니다.';
  return (ex?'재정 사고로 창단 유예가 적용되지 않습니다. ':'')+'시즌 결산 때 신뢰가 '+ownerFireFloor(t)+' 미만이면 경질됩니다.';
}
function ownerFireFloor(t,y=G.year){
  return t.ownerPlan?.y===y&&t.ownerPlan.v===2?20:12;
}
/* cafe 12-13 (12 straight titles, fired at contract end for 2/4 goals): a title season (KS champion or regular-season 1st) is judged by the title, not the goal count.
   The goal-count base never lowers trust then (the raw season adjustment, e.g. deficits, still counts) and a goal shortfall alone does not end the contract. Same rule for user and AI GMs */
function ownerTitleSeason(result,tid,champ){ return champ!=null&&champ===tid||result?.goals?.rank?.value===1||result?.goals?.rank?.lgTop===1; } /* two leagues: a league's regular-season 1st counts as well (lgTop is stored by ownerSeasonStatus, also for a goal still judged on the overall rank) */
function ownerSeasonDelta(result,raw,title=false){
  const d=result?.v===2?ownerRatingDelta(result.met,raw):ownerGoalTrust(raw);
  return title&&result?.v===2?Math.max(d,clamp(Math.round(raw/5),-4,4)):d;
}

function ownerSeasonStart(day,announce=false){
  if(!ownerRealOn()||!G.cal)return;
  const start=Math.min(G.cal.open,G.cal.exh??G.cal.open);
  if(day<start||G.last?.y===G.year||G.teams.every(t=>t.ownerPlan?.y===G.year))return;
  // An existing save loaded after preseason retains the original plan for that season.
  if(!announce&&day>start){
    for(const t of G.teams)if(t.ownerPlan?.y!==G.year){
      const existing=t.id===ME()&&G.goals?.y===G.year?G.goals:null;
      t.ownerPlan={y:G.year,owner:t.owner,rank:existing?.rank??goalRankOf(t.id),...((existing?existing.lg:goalLg())?{lg:1}:{}),
        crowd:OWNER_OCC[t.owner]??.62,support:OWNER_SUPPORT[t.owner]??.90,youth:1};
    }
    return;
  }
  if(!G.proj?.length&&announce)projSet();
  const projections=G.proj?.length?G.proj:G.teams.map(t=>[t.id,projRating(t.id)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const budgets=Object.fromEntries(G.teams.map(t=>[t.id,capPay(t.id)+supportCap(t)]));
  const median=Object.values(budgets).sort((a,b)=>a-b)[Math.floor(G.teams.length/2)];
  for(const t of G.teams){
    if(t.ownerPlan?.y===G.year)continue;
    const existing=t.id===ME()&&G.goals?.y===G.year?G.goals:null;
    const p=ownerPlanFor(t,clamp(budgets[t.id]/Math.max(1,median),.6,1.5),projections);
    t.ownerPlan=p;
    if(existing&&!existing.talk){ existing.rank=p.rank; if(p.lg)existing.lg=1; else delete existing.lg; }
    if(announce&&t.id===ME()){
      const fin=`지원·출자 제외 구단 수지 ${money(p.finance)} 이상`;
      mail('구단주실',`${p.y}시즌 결산 목표와 보상`,
        `정규시즌 ${goalTxt(p.lg,t.id,p.rank)} 이내 · 홈 관중 점유율 ${Math.round(p.crowd*100)}% 이상 · 국내 24세 이하 선수 ${p.youth}명 이상(223타석 또는 80이닝) · ${fin}. 네 가지 중 ${OWNER_GOAL_MIN}개를 달성하면 계약 연장 심사${t.indie?'를 받습니다.':' 자격과 다음 시즌 추가 영입 예산을 받습니다.'}`,
        {kind:'구단주',acts:[{l:'목표 보기',a:'go',v:'club:owner'}]});
    }
  }
}
function ownerYouthCount(tid,y){
  const rows=p=>seasonTotalT(p,y,'1군',tid);
  const P=Object.values(G.players).filter(p=>!p.foreign&&p.age<=24&&(p.hist||[]).some(h=>h.y===y&&h.t===tid&&h.lvl==='1군'));
  const n=P.filter(p=>{const h=rows(p);return h&&(p.isP?h.outs>=240:h.pa>=223);}).length;
  return n+Object.values(G.arch||{}).filter(p=>p&&!G.players[p.id]&&!p.foreign&&p.age<=24&&p.y===y).filter(p=>{
    const rows=(p.rows||[]).filter(h=>h.y===y&&h.t===tid);
    return p.isP?sum(rows.map(h=>h.outs||0))>=240:sum(rows.map(h=>h.pa||0))>=223;
  }).length;
}
function ownerSeasonStatus(tid,rank,fin,attendance,projection,y=G.year){
  const t=team(tid), p=t?.ownerPlan;
  if(!p||p.y!==y)return null;
  const g=tid===ME()&&G.goals?.y===p.y?G.goals:null;
  /* rank arrives as the overall rank. A goal with lg:1 is judged on the league rank of the same season (live race, or the archived season once it is over) */
  const lg=g?g.lg:p.lg, psLive=!!(G.ps&&G.ps.order&&G.ps.order.length&&!(G.ps.y<G.year)), row=(G.history||[]).findLast(h=>h.y===y)||(G.last?.y===y?G.last:null), hist=row&&(y!==G.year||!psLive)?row:null;
  const lgTop=rank!=null&&goalPlace(tid,1,rank,hist)===1&&(hist?!!hist.ps?.seedsL:goalLg())?1:0;
  rank=goalPlace(tid,lg,rank,hist);
  const rankGoal=g?.rank??p.rank, A=attendance??G.sea?.att?.[tid], occ=A?.cap>0?(A.att??A.sum)/A.cap:null;
  const operating=p.v===2, target=operating?p.finance:t.indie?0:p.support;
  const money=fin?operating?ownerOperatingBalance(fin):t.indie?fin.net+(fin.back||0)-(fin.capital||0):fin.supCap>0?fin.support/fin.supCap:0:projection??null;
  const youth=ownerYouthCount(tid,p.y);
  return {
    rank:{target:rankGoal,value:rank??null,ok:rank!=null&&rank<=rankGoal,...(lg?{lg:1}:{}),...(lgTop?{lgTop:1}:{}),...(p.v===2?{difficulty:rankGoal<p.expected?'hard':rankGoal>p.expected?'easy':'normal'}:{})},
    crowd:{...(p.difficulty?{difficulty:p.difficulty.crowd}:{}),target:p.crowd,value:Number.isFinite(occ)?occ:null,ok:Number.isFinite(occ)&&Math.round(occ*100)>=Math.round(p.crowd*100)}, /* 12-18: judged on the whole percent the mail and screen show (75.96% shows as 76%) */
    youth:{...(p.difficulty?{difficulty:p.difficulty.youth}:{}),target:p.youth,value:youth,ok:youth>=p.youth},
    finance:{...(p.difficulty?{difficulty:p.difficulty.finance}:{}),target,value:money,ok:Number.isFinite(money)&&(operating||t.indie?money>=target:money<=target)}
  };
}
/* 12-18 owner/GM QC: the plan that judges this season (null: old goal set G.goals), and its goal lines in the same wording as the settlement mail */
function ownerPlanNow(t,y=G.year){ const p=t&&ownerRealOn()?t.ownerPlan:null; return p&&p.y===y?p:null; }
function ownerPlanLines(t,p){ return [`홈 관중 점유율 ${Math.round(p.crowd*100)}% 이상`,`국내 24세 이하 선수 ${p.youth}명 이상(223타석 또는 80이닝)`,p.v===2?`지원·출자 제외 구단 수지 ${money(p.finance)} 이상`:t.indie?'구단 수지 흑자 또는 균형':`모기업 지원 비율 ${Math.round((p.support??0)*100)}% 이하`]; }
function ownerGoalNames(t){ return ownerPlanNow(t)?'순위·관중·육성·수지':'순위·재정·여론'; }
function ownerGoalsMet(goals){ return Object.values(goals).filter(x=>x.ok).length; }
function ownerGoalTrust(delta){ return Math.min(delta,4); }
function ownerSeasonSettle(t,y,rank,fin,attendance){
  if(!ownerRealOn()||t.ownerPlan?.y!==y)return null;
  if(t.ownerResult?.y===y)return t.ownerResult;
  const goals=ownerSeasonStatus(t.id,rank,fin,attendance,null,y);
  const met=ownerGoalsMet(goals), earned=met>=OWNER_GOAL_MIN;
  const bonus=earned&&!t.indie?Math.round(OWNER_GOAL_BONUS*ecoIdx(y+1)):0;
  if(bonus)b3GiftNext(t,bonus,'s');
  return t.ownerResult={y,goals,met,earned,bonus,...(t.ownerPlan.v===2?{v:2}:{}),delta:OWNER_GOAL_DELTA[met]};
}
