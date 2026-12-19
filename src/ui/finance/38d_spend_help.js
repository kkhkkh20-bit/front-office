/* A project needs both financing and spending authority. A loan adds funds,
   a budget transfer changes authority. Neither action starts construction. */
const SPEND_TIP='조달 가능액은 보유 현금, 구단주 지원 여유와 추가 예상 수입을 반영하고 결산에 남겨 둘 돈을 뺀 금액입니다. 시설 예산이 확정되면 두 금액 중 적은 쪽까지 쓸 수 있습니다. 독립구단은 자체 자금만 씁니다. 완공 후 유지비는 운영비에서 냅니다. 포스팅 수입은 시설 예산에 자동으로 배정되지 않습니다.';

/* One quote for a venue, a phone card and the final confirmation. Never
   accept a cost, a split, a team or a transfer amount from the button. */
function buildProject(kind,k){
  if(!G||G.unemp)return null;
  const tid=G.user, room=finBuildRoom(tid);
  let lv,c,label,ways;
  if(kind==='stad'){
    const it=STAD_ITEMS.find(x=>x.k===k), st=stadOf(tid);
    if(!it||!stadWindow()||st.lv[k]>=STAD_MAX||st.build?.some(x=>x.k===k))return null;
    lv=st.lv[k]; c=STAD_COST[lv+1]; label=it.l;
    const wait=stadCityWait(tid);
    ways={cash:{ok:true},city:{ok:!wait,why:wait?`${dmd(wait)}부터 다시 협의할 수 있습니다.`:'',p:capexOdds('stad',c)}};
  }else if(kind==='fac'&&Object.hasOwn(FACI,k)&&!facCanStart(tid,k)){
    lv=facOf(k); c=FACI[k].c[lv+1]; label=FACI[k].l;
    ways=facRouteInfo(tid,k);
  }else return null;
  if(!(c>0))return null;
  for(const [route,x] of Object.entries(ways)){
    if(route==='cap')continue; // parent pays in full
    x.due=route==='cash'?c:kind==='stad'?Math.round(c/2):facOwnPart(route,c);
    if(x.ok&&room.funds<x.due){ x.ok=false; x.why=`구단 부담금 ${money(x.due)}을 조달할 수 없습니다.`; }
    x.open=x.ok; // all conditions except capital authority
    if(x.open&&room.available<x.due){ x.ok=false; x.why=`시설 예산이 ${money(x.due-ownerCapitalLeft(tid))} 부족합니다.`; }
  }
  return {kind,k,tid,lv,c,label,ways,room};
}
const BUILD_WAY={cash:'구단 전액',spon:'명명권 후원',city:'지자체 분담'};
function buildMovePlan(p,route){
  const way=p?.ways[route];
  if(!way?.open||way.ok||WORLD_BUILD||!Object.hasOwn(BUILD_WAY,route))return null;
  const {tid}=p,t=team(tid),r=t.b3,raw=ownerCapitalLeft(tid);
  if(raw==null||!r.cx||r.fy!==sponSeason())return null;
  const gap=Math.ceil(way.due-raw),sign=b3Left(tid,'s'),ops=b3Left(tid,'o');
  if(ops==null||sign==null)return null;
  // Never transfer money earmarked for ongoing expenses or the new
  // project. Training upkeep starts on completion, so keep a full year.
  let upkeep=0;
  if(ops>0){
    if(p.kind==='stad'){
      const q=stadOpsEstimate(p);
      if(q)upkeep=Math.max(0,q.delta,q.before-q.after);
    }
    else{
      const up=FACI[p.k].up;
      upkeep=Math.max(0,up[p.lv+1]-up[p.lv])+(route==='city'?Math.round(up[p.lv+1]*FAC_CITY.up):0);
    }
  }
  const spare=Math.max(0,finOpsAccess(t,ops).own-upkeep);
  // Prefer a single approval. Only split across sources if neither
  // can cover the whole gap, with a separate consent for each source.
  const from=spare>=gap||sign<gap&&spare>0?'o':'s';
  const room=from==='o'?spare:Math.max(0,sign);
  const amt=Math.min(room,gap,t.indie?gap:ownerMoveCap(r));
  const why=ownerTransferCheck(tid,from,'x',amt||gap);
  if(why)return {why};
  if(spare+Math.max(0,sign)<gap)return {why:`고정비와 유지비를 남기면 운영비 ${money(spare)}, 영입 예산 ${money(Math.max(0,sign))}까지 옮길 수 있습니다.`};
  return {amt,gap,sign,ops,from,upkeep,raw,due:way.due};
}
function buildMoveButtons(p){
  if(!p)return '';
  const items=[],blocks=new Set();
  for(const route of Object.keys(BUILD_WAY)){
    const q=buildMovePlan(p,route);
    if(!q)continue;
    if(q.why){ blocks.add(q.why); continue; }
    const label=q.amt<q.gap?`먼저 ${money(q.amt)}`:money(q.amt);
    items.push(`<button class="btn small" data-a="buildBudgetMove" data-v="${p.kind}:${p.k}:${route}">${BUILD_WAY[route]} · ${q.from==='o'?'운영비':'영입'}에서 ${label} 옮기기</button>`);
  }
  return items.join('')||[...blocks].map(s=>`<span class="sph-x">${esc(s)}</span>`).join('');
}

/* Only consent to this project's current shortfall, separately from
   paying a contractor or asking a city for a contribution. */
function buildBudgetRequest(v){
  if(!G||proLocked())return;
  const [kind,k,route]=String(v).split(':'), p=buildProject(kind,k), q=buildMovePlan(p,route);
  const stale=()=>{ render(); toast('공사 조건이나 예산이 바뀌었습니다. 다시 확인해 주세요.'); };
  if(!q?.amt)return stale();
  const game=G, day=G.day, fy=sponSeason(), {tid}=p, t=team(tid), x=t.b3.cx, free=!!t.indie;
  const {amt,raw,gap,sign,due,ops,from,upkeep}=q;
  const useOps=from==='o';
  saveConfirm(mvRun(()=>({
    head:free?'시설 예산 옮기기':'시설 예산 전용 요청',buildMove:true,primaryNo:false,
    subj:`${p.label} ${p.lv+1}단계 · ${BUILD_WAY[route]}`,
    lines:[`구단 부담 ${money(due)} · 시설 예산 ${money(gap)} 부족`,
      useOps?`운영비 잔액 ${money(ops)} → ${money(ops-amt)}`:`영입 예산 잔액 ${money(sign)} → ${money(sign-amt)}`,
      `시설 예산 잔액 ${money(raw)} → ${money(raw+amt)}`,
      gap>amt?`추가로 ${money(gap-amt)}을 더 옮겨야 합니다.${useOps&&ops-upkeep===amt?' 영입 예산은 따로 확인합니다.':''}`:'',
      useOps&&upkeep?`${p.kind==='stad'?'올해 예상':'완공 후 연간'} 유지비 증가분 ${money(upkeep)}을 남겨 둡니다.`:'',
      route!=='cash'?'분담이 성사돼야 공사를 시작합니다. 협의가 결렬되면 옮긴 예산은 시설 예산에 남습니다.':'',
      useOps?'보유 현금과 영입 예산은 그대로입니다.':'보유 현금과 운영 예산은 그대로입니다.'],
    warn:'예산만 옮깁니다. 공사는 시설 화면에서 따로 시작하세요.',
    ok:`${money(amt)} ${free?'옮기기':'전용 요청'}`
  })),()=>{
    if(G!==game||proLocked()||G.user!==tid||G.day!==day||sponSeason()!==fy||team(tid)!==t||t.b3?.cx!==x||!!t.indie!==free)return stale();
    const next=buildProject(kind,k), now=buildMovePlan(next,route);
    if(!now?.amt||next.lv!==p.lv||next.c!==p.c||now.from!==from||now.ops!==ops||now.upkeep!==upkeep||now.amt!==amt||now.sign!==sign||now.raw!==raw||now.due!==due)return stale();
    const why=ownerTransfer(tid,from,'x',amt);
    if(why){ toast(why); return; }
    UI.facMsg=UI.stadMsg=null;
    save(); render(); toast(mvRun(()=>`시설 예산으로 ${money(amt)} 옮겼습니다.${gap>amt?' 남은 부족액 '+money(gap-amt):''}`));
  });
}

function spendHelp(need,o={}){
  if(!G||G.unemp)return '';
  const p=o.project, tid=G.user, t=team(tid), {funds,approved,available}=p?.room||finBuildRoom(tid);
  const needed=need??1, cashShort=funds<needed, capShort=approved!=null&&approved<needed;
  const short=cashShort||capShort, limited=approved!=null&&approved<funds;
  if(o.compact&&!short)return '';
  const line=`<p class="sph-l sph-pair"><span>시설 공사 가용 자금 <b class="num ${short?'warn':'good'}">${money(available)}</b></span> <span>${need!=null?`필요 ${money(need)} `:''}${hiI(SPEND_TIP)}</span></p>`;
  const detail=approved!=null&&(short||limited)?`<p class="sph-w sph-pair"><span>조달 가능액 ${money(funds)}</span> <span>시설 예산 잔액 ${money(ownerCapitalLeft(tid))}</span></p>`:'';
  if(!short)return `<div class="sph">${line}${detail}</div>`;
  const B=[], H=[];
  if(cashShort&&need!=null)H.push(`조달 자금 ${money(need-funds)} 부족`);
  if(capShort){
    if(need!=null)H.push(`시설 예산 ${money(need-ownerCapitalLeft(tid))} 부족`);
    const moves=buildMoveButtons(p);
    if(moves)B.push(moves);
    B.push(`<button class="btn small" data-a="go" data-v="club:owner" data-owner-budget="1">${moves?'예산 조정':t.indie?'시설 예산 옮기기':'시설 예산 전용 요청'}</button>`);
  }
  if(cashShort&&!o.compact){
    if(!t.indie&&typeof ownAskLeft==='function')B.push(ownAskLeft()?'<button class="btn small" data-a="go" data-v="club:owner" data-owner-budget="1">구단주에게 자금 요청</button>':'<span class="sph-x">지금은 구단주에게 자금을 요청할 수 없습니다.</span>');
    const LT=['bank','parent'].map(k=>{ try{ return loanTerms(tid,k); }catch(e){ return null; } }).find(x=>x&&x.ok);
    if(LT)B.push(`<button class="btn small" data-a="spendLoan">대출 · 남은 한도 ${money(LT.room)}</button>`);
  }
  const post=capShort&&G.spend?.postIn>0&&(!o.compact||p?.kind==='stad');
  return `<div class="sph short"><span class="pill warn">자금 부족</span>${line}${detail}
    ${H.length?`<p class="sph-w warn">전액 부담 시 ${H.join(' · ')}</p>`:''}
    ${cashShort&&!o.noWhy&&!o.compact?`<p class="sph-w">${esc(spendWhy(tid))}</p>`:''}
    ${post?`<p class="sph-w">포스팅 수입의 ${Math.round(B3_SALE*100)}%는 영입 예산에 먼저 반영됩니다. 현금은 결산 때 들어옵니다.</p>`:''}
    ${B.length?`<div class="sph-b">${B.join('')}</div>`:''}</div>`;
}

/* A city only requires the club's half. Keep that option available even
   when the same project is too expensive to finance in full. */
function stadBuildButtons(k,compact=false){
  const p=buildProject('stad',k), {cash,city}=p?.ways||{};
  if(!p)return compact?'':'<p class="muted">구장 공사는 시즌이 끝난 뒤(10월~2월)에만 시작할 수 있습니다.</p>';
  const attr=x=>x.ok?'':` disabled title="${esc(x.why)}"`;
  const wait=stadCityWait(G.user);
  return `<div class="${compact?'sph-stad':'fvx-btn'}">
    <button class="btn small${cash.ok?' primary':''}" data-a="stadBuild" data-v="${k}"${attr(cash)}>구단 전액 · ${money(cash.due)}</button>
    <button class="btn small" data-a="capex" data-v="stad:${k}"${attr(city)}>지자체 분담 협의 · 구단 ${money(city.due)}${city.ok?`<br>${oddsShort(city.p)}`:''}</button></div>
    ${wait?`<p class="small muted">지자체와 ${esc(city.why)}</p>`:''}
    ${spendHelp(p.c,{project:p,compact})}`;
}
