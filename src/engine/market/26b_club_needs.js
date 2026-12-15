// The front office plans around the next playable roster. A demotion, short injury
// or national-team call-up is not a vacancy. Do not edit player.team to try a move.
// The championship before a winter appointment runs processDay outside
// buildWorld. Its temporary vacancy is still part of the starting world.
function aiRecruitOn(tid){ return aiWinOn()&&G.unemp?.k!=='world'&&tid!=null&&tid!==ME(); }

function aiRecruitReady(p,day,tid,year=dobj(day).y){
  return !p.ys&&!p.prospect&&!p.fleft&&!(p.joinY>year)&&!milOn(p,day)&&
    healthyAt(p,day)&&!(p.isP&&p.team===tid&&rpPlanOf(tid,p)==='sp2');
}

function aiBatRoles(p){
  // The manager reserves catcher for catchers. A bat can always compete for DH.
  if(p.pos==='C')return ['C','DH'];
  return [p.pos,...subsOf(p)].filter(k=>k!=='C'&&FIELD.includes(k)).concat('DH');
}

function aiRecruitBoard(tid,out){
  const build=()=>{
    const day=G.day+projBack(), year=dobj(day).y, drop=fDropIds(tid);
    const squad=rosterFilter(tid,p=>p.id!==out&&!drop.includes(p.id)&&aiRecruitReady(p,day,tid,year));
    return aiRoleBoard(squad,tid);
  };
  // A held roster and an FA round already have scopes invalidated by moves.
  // Never keep a global depth cache through an injury, reload or temporary deal.
  const key='aiNeeds:'+tid+':'+(out??'');
  const C=faPC();
  return rosterMemo(key,build,C?.dep instanceof Map?C.dep:_rosM);
}

// Reading a defensive grade can initialize split fielding ratings on old saves.
// Do that on a temporary player when the stored split is missing.
const aiRecruitView=p=>p.isP||!DEF_SPLIT||p.dsb?.rng!=null?p:{...p};

function aiRoleBoard(squad,tid){
  const bats=squad.filter(p=>!p.isP), arms=squad.filter(p=>p.isP);
  const grades=bats.map(p=>{
    const roles=aiBatRoles(p), view=aiRecruitView(p);
    return ORDER.map(k=>roles.includes(k)?posScore(view,k):-1000);
  });
  // The manager fills fielding positions before DH. Give empty jobs their
  // own rows so an unqualified bat is still available to hit, even when the
  // club has fewer than nine healthy batters.
  const empty=Array(ORDER.length).fill(0);
  const ln=FrontOfficeCore.assignLineup(ORDER,grades.concat(ORDER.map(()=>empty)));
  const bar={}, core=new Set();
  for(let i=0;i<ORDER.length;i++){
    const k=ORDER[i], idx=ln[k], v=grades[idx]?.[i];
    bar[k]=v>0?v:40;
    if(v>0)core.add(bats[idx].id);
  }
  // Credit one slide, e.g. the existing SS can cover 2B when a better SS arrives.
  // Read from the original grades throughout so the same vacancy is never added twice.
  const direct={...bar};
  for(const k of ORDER){
    const row=grades[ln[k]];
    if(!row||!row[ORDER.indexOf(k)])continue;
    for(let j=0;j<ORDER.length;j++)if(ORDER[j]!==k&&row[j]>direct[ORDER[j]])
      bar[k]=Math.min(bar[k],Math.max(40,direct[k]-(row[j]-direct[ORDER[j]])));
  }

  const rotation=spRotationSize(tid);
  const sp=arms.filter(p=>{
    const plan=rpPlanOf(tid,p);
    return plan!=='rp'&&(isSP(p)||isSPr(p)||plan==='sp');
  })
    .sort((a,b)=>spV(b)-spV(a)).slice(0,rotation);
  const rp=arms.filter(p=>!sp.includes(p)).sort((a,b)=>penV(b)-penV(a)).slice(0,4);
  bar.SP=sp.length===rotation?spV(sp.at(-1)):42;
  bar.RP=rp.length===4?penV(rp[3]):42;
  for(const p of [...sp,...rp])core.add(p.id);
  // Total above the same replacement levels used for an empty job. Use direct
  // grades, never the discounted thresholds for a possible position change.
  const total=sum(ORDER.map(k=>direct[k]-40))*MKT.hit+sum(sp.map(p=>spV(p)-42))*MKT.sp+
    sum(rp.map(p=>penV(p)-42))*MKT.rp;
  return {bar,core,squad,total,direct:{...direct,SP:bar.SP,RP:bar.RP}};
}

const aiJobRate=k=>k==='SP'?MKT.sp:k==='RP'?MKT.rp:MKT.hit;

// Compare like jobs on the same projected date. A strong player who can
// slide elsewhere lowers the hiring threshold but does not create a hole.
// Keep this calculation local to an auction round or one trade search.
function aiTitleRace(t){
  const plan=planOf(t);
  return aiRecruitOn(t.id)&&plan!=='tight'&&plan!=='build'&&(plan==='win'||aiWinLv(t)===2);
}
function aiPriorityNeeds(t,board){
  if(!aiTitleRace(t))return null;
  const cache=faPC()?.dep;
  const league=rosterMemo('aiJobMedian',()=>{
    const grades=G.teams.map(q=>aiRecruitBoard(q.id).direct);
    const mid=Math.floor((grades.length-1)/2);
    return Object.fromEntries(PSLOTS.map(k=>[k,grades.map(d=>d[k]).sort((a,b)=>a-b)[mid]]));
  },cache);
  const jobs=(board||aiRecruitBoard(t.id)).direct;
  const gaps={};
  for(const k of PSLOTS){
    const wins=(league[k]-jobs[k])*aiJobRate(k);
    if(wins>=.6)gaps[k]={grade:jobs[k],wins};
  }
  return gaps;
}
function aiPriorityGain(needs,fit){
  const gap=needs?.[fit.k];
  if(!gap||fit.wins<.6)return 0;
  // Only count the part of the improvement that actually closes the gap.
  const gain=Math.min(gap.wins,(fit.value-gap.grade)*aiJobRate(fit.k));
  return gain>=.6?gain:0;
}

// Compare a single arrival with the job he could actually take. Use the club's
// scout estimate for an international candidate, never his hidden batting line.
function aiRecruitFit(board,p,adjust=0,estimate=null){
  const roles=p.isP?(isSPr(p)||estimate==null&&isSP(p)?['SP','RP']:['RP']):aiBatRoles(p);
  const view=estimate==null?aiRecruitView(p):p;
  let best=null;
  for(const k of roles){
    const value=(estimate??slotGain(k,view))+adjust;
    const gain=value-board.bar[k], wins=gain*aiJobRate(k);
    if(!best||wins>best.wins)best={k,value,gain,wins};
  }
  return best;
}

// Cap the effect of a hot/cold season. The club is paying for the job he can
// fill next year, not for the weakest hitter at an unrelated position.
function aiFaFit(tid,p){
  const board=aiRecruitBoard(tid);
  const fit=aiRecruitFit(board,p,clamp(mktBase(p)-ovr(p),-4,4));
  if(!aiRecruitReady(p,G.day+projBack(),tid))return {...fit,gain:0,wins:0};
  return fit;
}
