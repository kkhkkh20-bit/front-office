/* ===== 트레이드 ===== */
/* ===== AI 단장이 보는 능력: 실제 능력 + 최근 성적에 섞인 운 =====
   AI 단장·감독도 능력치를 직접 보지는 못한다. 스카우트 평가와 함께 올해(가중 1)·작년(0.5) 1군 성적을 본다.
   운: 실제 성적 - 그 능력이면 기대되는 성적. 타자 OPS(기대 = -0.2346 + 0.01943 × 공격 능력), 투수 ERA(기대 = 13.85 - 0.1885 × 종합)·FIP(12.17 - 0.1616 × 종합).
   계수는 엔진으로 두 시즌을 돌려 맞췄다(규정 근처 타자 196명 OPS~공격 r=.90, 80이닝 이상 투수 100명 ERA~종합 r=-.70).
   표본이 클수록 더 믿는다(타자 타석/(타석+200), 투수 이닝/(이닝+60)). 남의 팀 선수는 성적 비중 최대 60%, 자기 팀 선수는 매일 보니 35%.
   데이터형 단장은 운에 덜 흔들리고(절반) ERA 대신 FIP를 본다. 우리 구단 평가(사용자 쪽)는 실제 능력 기준 그대로 */
let _lkC={k:'',m:new Map()};
function statLuck(p){ const k=G.year+':'+G.day; if(_lkC.k!==k||_lkC.g!==G)_lkC={k,g:G,m:new Map()}; if(_lkC.m.has(p.id))return _lkC.m.get(p.id); let r=null;
  try{ let num=0,num2=0,den=0; const o=ovr(p);
    for(const [y,wt] of [[G.year,1],[G.year-1,.5]]){ const h=seasonCounts(p,y,'1군'); if(!h)continue;
      if(p.isP){ const ip=(h.outs||0)/3; if(ip<5)continue; const era=(h.er||0)*27/h.outs, fip=(13*(h.hr||0)+3*((h.bb||0)+(h.hbp||0))-2*(h.so||0))/ip+3.1; num+=(era-(13.85-.1885*o))*ip*wt; num2+=(fip-(12.17-.1616*o))*ip*wt; den+=ip*wt; }
      else { const pa=h.pa||0; if(pa<20)continue; const ops=bRate(h).ops; num+=(ops-(-.2346+.01943*offV(p)))*pa*wt; den+=pa*wt; } }
    if(den>0)r=p.isP?{d:-(num/den)/.1885,dF:-(num2/den)/.1616,rel:den/(den+60)}:{d:(num/den)*40.9,dF:(num/den)*40.9,rel:den/(den+200)};
  }catch(e){}
  _lkC.m.set(p.id,r); return r; }
function seenDelta(t,p){ if(!t||!p||t.id===G.user||t.id===ME())return 0; const L=statLuck(p); if(!L)return 0; const tr=gmTrait(t.id);
  const ab=gmAbOf(t.id); const ew=ab?1.4-ab.eye/100*.8:1; /* 선수 보는 눈이 좋을수록 성적 운에 덜 속는다 */
  const w=(p.team===t.id?.2:.3)*(tr==='data'?.5:1)*L.rel*ew; return clamp((tr==='data'?L.dF:L.d)*w,-4,4); } /* 공략 방지: 사람은 운을 걸러 보는데 AI만 크게 속지 않게(예전 .35/.6·±8) */
/* AI 단장이 보는 잠재력(사용자 11-16: AI도 유저와 같은 정보로 판단). 자기 선수는 매일 보니 실제 잠재력 그대로(우리도 우리 선수는 안다),
   남의 선수는 자기 스카우트 눈으로 본 추정: 구단 스카우트 오차(scoutSd, 드래프트·외국인 평가와 같은 값)만큼 어긋나고, 숨은 재능(hidT)은 지명 때처럼 대부분 놓친다.
   예전 tval(projO)은 남의 유망주 실제 잠재력을 그대로 읽었다. 구단·선수마다 고정된 값이라 난수 흐름을 건드리지 않는다 */
function potSeenD(t,p){ if(!t||!p||t.id===G.user||t.id===ME()||p.team===t.id)return 0; if(!WORLD_BUILD&&G.aiTruth&&HARD())return 0; /* owner 11-26 (cafe 449): forced omniscience is hard-only */ /* owner 11-26: AI clubs know every player's true potential (all difficulties) once the game is running (G.aiTruth, set by the first processed day). The 11-16 scout-noise view stays while the new game is built and set up (founding draft, 창단 보강), so the start world equals main */ const sd=Math.max(2.5,(t.scoutSd||6)*.7);
  const hid=p.hidT&&!p.hidR&&u01('aih'+t.id,p.id)>=.2?-p.hidT:0; /* 1군 기록으로 드러난 숨은 재능(hidR)은 모두가 안다: 우리 스카우트 평가(hidPen)도 그때부터 빼지 않는다 */ return clamp(hn('q'+t.id,p.id)*sd+hid,-12,8); }
/* 데려올 때 쓰는 값: 스카우트가 좋게 본 몫은 믿지 않고(파는 구단이 자기 선수를 더 잘 안다: 사람 단장도 남이 내놓는 유망주의 장밋빛 보고는 깎아 듣는다), 나쁘게 본 몫은 그대로 믿는다.
   그래서 AI는 남의 유망주를 실제보다 좋게 보고 주전을 내주는 일은 없고(공략 방지), 숨은 재능이나 저평가된 유망주는 놓칠 수 있다 */
function potSeenIn(t,p){ return Math.min(0,potSeenD(t,p)); }
function aiVal(t,p){
  const ps=pvShift(p); /* 같은 능력이면 유격·포수·2루가 귀하다 */ const o=ovr(p)+ps+hn('o'+t.id,p.id)*3+seenDelta(t,p), pt=potAI(p)+ps+potSeenIn(t,p); /* 예전: 자기 선수까지 모두 ±5 오차 */ /* potAI: same age rule as every potential read (cafe 12-13 pot-est) */
  const gw=aiGrowOn()?.4+.4*aiGrowW(t):t.mode==='rebuild'?.75:.5, /* owner 12-05: by club situation (contender .54, middle .64, rebuilding .76-.8); old .5/.75 while the world is built */ gf=aiGrowOn()?aiGrowF(p.age,aiGrowEnd(t,p)):p.age<=25?1:0; let eff=gf>0?o+Math.max(0,pt-o)*gw*gf:p.age>=32?o-(p.age-31)*1.3:o;
  let v=Math.pow(Math.max(0,eff-36),1.7)/10;
  v-=(p.sal/100)*(t.owner==='profit'?.45:.3)*(p.faC?Math.max(1,p.yrs)*.6:.6);
  if(milFree(p)&&p.age>=26)v*=.82;
  if(t.mode==='contend'&&p.age>=29)v*=1.1; if(t.mode==='rebuild'&&p.age>=30)v*=.75;
  if(G.cal&&period()==='season'&&G.day>G.cal.open+40){ // 시즌 중: 순위 경쟁 팀은 즉시 전력을 더 원한다
    const st=standingsNow(); const rk=raceEq(t.id,st.findIndex(x=>x.tid===t.id)+1)-1; /* two leagues: 10-club scale (plan stage 4) */ if(rk<5&&p.age>=27)v*=1.12; if(rk>=7&&p.age>=30)v*=.8; }
  return v;
}
/* ===== 트레이드 가치 (단위: 억 원 상당) =====
 능력(현재·잠재력·나이), 연봉과 남은 계약, 구단 형편(돈·우승 경쟁·리빌딩), 자리 필요도(주전을 내주면 비싸게), 감독 성향, 선수 불만, 컨디션을 함께 본다. */
function condOf(p){ const f=p.sf&&p.sf.y===G.year?p.sf.v*.5+(p.sf.m||0):0; return clamp(Math.round(f*.9+((p.mor??60)-60)/25-(p.fat||0)/40),-5,5); }
function seasonWorth(o){ return Math.pow(Math.max(0,o-40),1.6)/6; }
/* i시즌 뒤 예상 능력. 성장·노화는 1월 1일에 한 번에 적용되므로(develop), 개막 전·시즌 중의 '올해(i=0)'는 지금 능력 그대로다.
   예전에는 올해 값에도 노화(30세 넘은 나이 × 1.3)와 성장을 미리 반영해, 33세 주전은 올해 값이 4점 깎이고 21세 유망주는 부풀려졌다.
   그 결과 AI 구단이 주전 베테랑을 어린 백업과 바꿔 줘서 첫 시즌부터 손쉽게 전력을 끌어올릴 수 있었다. 시즌이 끝난 뒤(포스트시즌·비시즌)에는 다음 해 성장·노화가 한 번 남아 있다 */
/* Growth horizon (cafe 11-27 고양스톰, late bloomers sold cheap): players grow up to DT.grow (normal 28, early 25, late 30; 04_growth, +2 years
   since 11-07), but club valuation still assumed growth stopped at 26 (projO) / 25 (aiVal), so a club valued its own 26~27-year-old
   breakout at today's overall and let him go for little in trades, protection lists and the 2nd draft. A club knows its own player's
   development type (sees him daily); for anyone else it assumes the normal type, like an outside scout. Same rule for every club.
   Off while the world is built and before the first processed day (G.aiTruth), so the start world equals main. No RNG. */
function aiGrowOn(){ return !WORLD_BUILD&&!!(G&&G.aiTruth); }
function aiGrowEnd(t,p){ const own=p&&(t?p.team===t.id:true); return ((own&&DT[p.dt])||DT.norm).grow; }
function aiGrowing(t,p){ const E=aiGrowEnd(t,p); return potAI(p)-ovr(p)>=6&&p.age<=E&&aiGrowF(p.age,E)>0; } /* a club's own player who still has real room to grow */
/* Owner 12-05 (AI prospects): how much a club cares about a young player's growth, by its situation. Rebuilding / youth-collecting clubs
   most, contenders least (but never zero); a prospect-minded GM or a youth-minded manager adds a little. Same rule for every AI club, no RNG. */
function aiGrowW(t){ if(!t)return .6; const pl=planOf(t), hot=pl==='win'&&(t.allIn===sponSeason()||despOf(t)>=.5); let w=pl==='build'?1:pl==='tight'?.55:pl==='next'?.6:pl==='star'?.5:pl==='win'?(hot?.25:.35):t.mode==='rebuild'?.9:t.mode==='contend'?.4:.6;
  if(gmTrait(t.id)==='prospect')w+=.15; const m=G.mgr&&G.mgr[t.id]; if(m&&!m.interim&&m.youth>=65)w+=.1; return clamp(w,.2,1); }
/* Seasons past the valuation horizon a club still counts for a young player with real room to grow (through his age-28 season, at most 5).
   The old horizon (2-5 seasons) ended before a 20-year-old's prime, so clubs priced top prospects on their weak early years only. Off while the world is built. */
function prosTail(p,dp,HL){ if(!aiGrowOn()||!p||p.foreign||p.age>24)return 0; if((p.pot||0)+(dp||0)-ovr(p)<6)return 0; return clamp(28-(p.age+HL)+1,0,5); }
function aiGrowF(age,E){ return age<=25?1:clamp((E-age+.5)/3.5,0,1); } /* share of the youth potential weight: unchanged (1) through 25, then fades to 0 after E */
function projO(p,i,dp,E){ const o=ovr(p)+pvShift(p)+(i===0?condOf(p)*.3:0); const per=period(); const k=i+(per==='off'||per==='post'?1:0); if(k<=0)return o;
  if(E!=null&&p.age+k>26&&p.age<E){ const g=Math.max(0,potAI(p)+(dp||0)-ovr(p)), D=Math.max(1.5,(p.age<=25?26:E)-p.age+1.5); return o+g*Math.min(1,Math.min(k,E-p.age+1)/D)-Math.max(0,Math.min(k,p.age+k-30))*1.3; } /* growth no longer stops at 26: up to 25 the curve below is kept and simply reaches its end; from 26 even growth to E, then the 31+ decline */
  if(p.age+k<=26){ const g=Math.max(0,p.pot+(dp||0)-ovr(p)); /* dp: 보는 구단의 잠재력 추정 오차(potSeenD) */ return o+g*Math.min(1,k/Math.max(1.5,26-p.age+1.5)); } /* 성장 곡선(04_growth)과 같게: 정점(26세)까지 남은 해에 고르게 큰다 */
  const old=Math.max(0,Math.min(k,p.age+k-30)); /* 앞으로 31세 이상으로 보낼 해 수 */ return o-old*1.3; }
// A signed extension controls the seasons after the current one, even if
// the player is still finishing an earlier FA or non-FA contract. Legacy
// offer estimates that do not price that future deal use the current term.
function ctrlYears(p,currentFirst=false){
  if(p.foreign)return 1;
  const active=p.faC||p.ext;
  if(p.extNext&&!(currentFirst&&active))return 1+p.extNext.years;
  if(!active)return clamp(faLeft(p),1,6);
  return faRqHold(p)?Math.max(1,p.yrs||1,clamp(faLeft(p),1,6)):Math.max(1,p.yrs||1);
}
let _tcC={k:null,m:{}};
function teamCtx(t){ const k=G.year+':'+G.day; if(_tcC.k!==k||_tcC.g!==G)_tcC={k,g:G,m:{}}; if(_tcC.m[t.id])return _tcC.m[t.id];
  const per=period(); const st=per==='season'&&G.day>G.cal.open+20?standingsNow():null; const rk=st?st.findIndex(x=>x.tid===t.id)+1:null;
  const rq=rk?raceEq(t.id,rk):null; /* two leagues: league place on the 10-club scale (plan stage 4); v.rk stays the overall place */ const contend=rq?rq<=4||(t.mode==='contend'&&rq<=6):t.mode==='contend'; const ci=capInfo(t.id);
  const tr=gmTrait(t.id); const money=clamp((t.indie?1.5:t.owner==='profit'?1.25:t.owner==='win'?.85:1)*(ci.over>0?1.25:1)*(contend?.9:1.1)*(tr==='miser'?1.3:tr==='data'?1.15:tr==='gambler'?.9:1),.8,1.5); /* 여러 사정이 겹쳐도 연봉 부담은 1.5배까지(겹쳐서 2.2배가 되면 멀쩡한 고액 선수 값이 0이 됐다) */
  const strap=!WORLD_BUILD&&aiStrapped(t), shot=!strap&&!WORLD_BUILD&&t.id!==ME()&&aiTitleShot(t); /* owner 11-30: a club chasing the title cares less about salary (x0.8) */ /* owner 11-30: a cash-strapped AI club (spendable < 0, cash < 30억) weighs salary at least 1.4x and lets paid regulars go (floors below) */ const sw=!strap&&!WORLD_BUILD&&t.id!==ME()&&!(ci.over>0)?aiSweepPress(t):0; /* 12-18: under the cap with cash the parent company would sweep, money weighs up to 20% less (57_club_econ) */ const v={contend,money:strap?Math.min(1.5,Math.max(1.4,money*1.2)):Math.max(sw?.65:.6,(shot?Math.max(.6,money*.8):money)*(1-.2*sw)),strap,shot,H:contend?2:t.mode==='rebuild'?5:4,now:contend?1.15:.8,rk}; _tcC.m[t.id]=v; return v; }
function pSlot(p){ return p.isP?(isSPr(p)?'SP':'RP'):p.pos; }
/* 트레이드 평가 중 상대가 내주는 주전 자리: 같은 자리 선수를 받으면 그 빈자리를 메우므로 '쓸모없는 영입'으로 깎지 않는다 */
let _evOut=null, _evOutB=null; /* _evOutB: 중간급끼리 거래에서 상대가 내주는 비주전 자리(같은 자리 백업을 받으면 그 자리를 채운다, 11-18 4차) */
/* 주 포지션과 숙련된 보조 포지션을 함께 보되, 실제 빠지는 자리 하나는 영입 한 명만 채운다. */
function tradePositions(p){ return p.isP?[pSlot(p)]:[p.pos,...subsOf(p)]; }
function tradeSlotsOf(p){
  if(!p)return [];
  // subsOf is read-only and already excludes the primary position. During one
  // AI candidate search, positions and pitching roles cannot change.
  if(!_rosM?.get('tvOK'))return tradePositions(p);
  let slots=_rosM.get(tradeSlotsOf);
  if(!slots){ slots=new WeakMap(); _rosM.set(tradeSlotsOf,slots); }
  let list=slots.get(p);
  if(!list){ list=tradePositions(p); slots.set(p,list); }
  return list;
}
function tradeOutSlots(tid,ids){ const L=leagueSlots()[tid]||{}; return new Set(Object.keys(L).filter(k=>(L[k].ps||[]).some(p=>ids.includes(p.id)))); }
function tradeRoleAt(t,p,k,open,L=leagueSlots()[t.id]){ const sl=L&&L[k]; if(!sl)return 1;
  if(open&&open.has(k))return p.age<=23?.85:.6;
  const base=k==='SP'?(sl.ps.length<5?30:Math.min(...sl.ps.map(spV))):k==='RP'?(sl.ps.length<4?30:Math.min(...sl.ps.map(penV))):sl.v;
  const up=slotGain(k,p)-base; return up>0?1+Math.min(.35,up/20):p.age<=23?.85:.6; }
// Assign each departing starter's spot to at most one incoming player. Keep
// player-id and spot ordering stable, including ties in the assignment search.
function tradeRolePlan(t,give,get,mid,open=new Set()){
  const L=leagueSlots()[t.id]||{}, front={}, back={};
  for(const id of get){
    const p=G.players[id];
    if(!p)continue;
    let starter=false;
    for(const k of Object.keys(L))if((L[k].ps||[]).some(q=>q.id===id)){
      starter=true;
      front[k]=(front[k]||0)+1;
      open.add(k);
    }
    if(!starter&&mid){ const k=pSlot(p); back[k]=(back[k]||0)+1; }
  }
  const ps=[...new Set(give)].map(id=>G.players[id]).filter(Boolean)
    .sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0);
  const keys=[...Object.keys(front).map(k=>'s:'+k),...Object.keys(back).map(k=>'b:'+k)].sort();
  const cap=keys.map(k=>(k[0]==='s'?front:back)[k.slice(2)]);
  const slots=ps.map(tradeSlotsOf);
  const base=ps.map((p,i)=>Math.max(...slots[i].map(k=>tradeRoleAt(t,p,k,open,L)),p.age<=23?.85:.6));
  const memo=new Map();
  function solve(i,left){
    if(i===ps.length)return {v:0,a:[]};
    const key=i+':'+left.join(',');
    if(memo.has(key))return memo.get(key);
    const rest=solve(i+1,left);
    let best={v:base[i]+rest.v,a:[base[i],...rest.a]};
    for(let j=0;j<keys.length;j++){
      if(!left[j]||!slots[i].includes(keys[j].slice(2)))continue;
      const f=keys[j][0]==='s'?1.05:TR_TUNE.midSlot;
      if(f<=base[i])continue;
      const n=left.slice();
      n[j]--;
      const r=solve(i+1,n), v=f+r.v;
      if(v>best.v+1e-12)best={v,a:[f,...r.a]};
    }
    memo.set(key,best);
    return best;
  }
  const factors=keys.length?solve(0,cap).a:base;
  return new Map(ps.map((p,i)=>[p.id,factors[i]]));
}
let _evRole=null;
function roleFactor(t,p,dir){ const L=leagueSlots()[t.id]; if(!L)return 1;
  if(dir==='out'){ const starter=Object.values(L).some(sl=>sl.ps.some(q=>q.id===p.id)); if(!starter)return 1; return teamCtx(t).contend?1.38:1.22; }
  if(_evRole&&_evRole.tid===t.id&&_evRole.m.has(p.id))return _evRole.m.get(p.id);
  return Math.max(...tradeSlotsOf(p).map(k=>{ if(_evOut&&_evOut.has(k))return 1.05; const f=tradeRoleAt(t,p,k,null,L); return f<1&&_evOutB&&_evOutB.has(k)?Math.max(f,TR_TUNE.midSlot):f; }),p.age<=23?.85:.6); }
/* 성장 예측은 불확실하다: 지금 능력보다 높게 잡힌 몫은 깎아서 본다(유망주 한 명에 주전을 내주지 않도록).
   보류 기간이 끝난 뒤에도 KBO는 원 소속 구단 잔류가 많아 그 뒤 가치도 일부 인정한다 */
/* 11-12 커뮤니티(beeseo·마스터쉐프): 잠재력 가치가 너무 낮아 고잠재 유망주가 주전 한 명에 쉽게 오가고, 반대로 우리 유망주로는 스타를 못 데려왔다.
   성장 반영 .75/.55/.45→.85/.7/.6, 해마다 할인 .8→.85, 내다보는 기간 우승 경쟁 2년(그대로)·리빌딩 5년·그 밖 4년, 성장 반영은 리빌딩 구단이 더 크게(양쪽 방향 모두) */
/* 구단 상위 6명(국내, 육성 제외): 성능을 위해 AI 작업 하나(slotsHold) 동안은 구단마다 한 번만 고른다. 그 사이 트레이드·이동(mvN)이 있으면 다시(26_trade_ai leagueSlots와 같은 기준) */
function tvCore6(tid){ const pick6=()=>new Set(domestic(tid).filter(q=>!q.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,6).map(q=>q.id)); const H=typeof _slHold!=='undefined'?_slHold:null; if(!H)return pick6();
  const k0=G.year+':'+G.day+':'+(G.trades||[]).length+':'+(G.mvN||0); if(!H.c6||H.c6.k0!==k0||H.c6.g!==G)H.c6={k0,g:G,m:{}}; return H.c6.m[tid]||(H.c6.m[tid]=pick6()); }
function tval(t,p,dir){ return _slHold?tvalM(t,p,dir):slotsHold(()=>tvalM(t,p,dir)); } /* 성능(외부 검수 11-20 ①): 평가 하나 동안 리그 자리표 열쇠는 한 번만(읽기 전용) */
function tvalM(t,p,dir){
  if(!p||!t||!_rosM?.get('tvOK')||t.id===G.user)return tval0(t,p,dir);
  // Only the assigned role in roleFactor depends on the other players in a
  // package. Different packages with the same factor have the same tval0.
  // Unknown assignments must still execute the fallback vacancy rules.
  let key=p.id+':'+dir;
  if(dir==='in'&&(_evOut||_evOutB||_evRole)){
    if(_evRole?.tid!==t.id||!_evRole.m.has(p.id))return tval0(t,p,dir);
    key+='|'+_evRole.m.get(p.id);
  }
  let clubs=_rosM.get('tv');
  if(!clubs){ clubs=new WeakMap(); _rosM.set('tv',clubs); }
  let values=clubs.get(t);
  if(!values){ values=new Map(); clubs.set(t,values); }
  let v=values.get(key);
  if(v===undefined){ v=tval0(t,p,dir); values.set(key,v); }
  return v;
}
/* perf 12-10: tval0 split. tvalPre0 (projection over the years) does not depend on the trade package; only roleFactor('in') reads _evOut/_evRole.
   Inside the AI trade search (tvOK) the projection is computed once per club, player and direction; roleFactor and the factors after it stay per package, in the same order. */
function tvalPre0(t,p,dir){ const c=teamCtx(t);
  // An agreed extension replaces the arbitration estimate starting next
  // year, even if the player is still finishing a previous multi-year deal.
  const next=p.extNext&&aiRecruitOn(t.id)?p.extNext:null;
  const ny=ctrlYears(p,!next); let v=0; const sd=seenDelta(t,p), dp=dir==='in'?potSeenIn(t,p):potSeenD(t,p); /* 사 오는 쪽은 좋게 본 몫을 크게 깎는다: 파는 구단이 자기 선수를 더 잘 안다(사람 단장도 남이 내놓는 유망주는 의심한다). 공략 방지 */ const cur=ovr(p)+sd; /* sd: AI 단장 눈에 보이는 능력(성적의 운 반영), dp: 남의 선수 잠재력은 스카우트 추정 */
  const pw=trProsMul(p,dp)>1?TR_TUNE.prosW:0; /* 11-18 4차: 고잠재 유망주는 성장 반영을 +0.1, 내다보는 기간 +1년 */ const E=aiGrowOn()?aiGrowEnd(t,p):null; const HL=c.H+(pw?1:0), XT=prosTail(p,dp,HL), GW0=aiGrowOn()?aiGrowW(t):0, GW=XT?GW0*(dir==='in'?.6:1):1, OWN=!!GW0&&dir==='out'&&p.team===t.id&&p.age<=24; /* owner 12-05: prime years of a growing prospect, weighted by the club's growth weight; a buying club counts only 60% of it (another club's prospect is trusted less, anti-exploit) */ for(let i=0;i<HL+XT;i++){ const tw=i>=HL?GW:1; let o=projO(p,i,dp,E)+sd; if(o>cur){ const rb=t.mode==='rebuild'; let f=i===0?(rb?.85:.8):i<=1?(rb?.7:.62):(rb?.6:.5); if(OWN&&i>=1)f=Math.max(f,i<=1?.62+.15*GW0:.55+.25*GW0); o=cur+(o-cur)*Math.min(1,f+pw); } /* owner 12-05: a club trusts the growth of its OWN young player more (it sees him daily and knows his potential), by its growth weight; buying stays as before (anti-exploit) */ /* 먼 미래 성장일수록 더 불확실하다 */ const d=Math.pow(.85,i); const w=seasonWorth(o)*(i===0?c.now:1)*d; /* KBO 구단은 먼 미래보다 지금을 더 친다 */
    if(i>=ny){ v+=w*.55*tw; continue; }
    const sal=next&&i>0?aiExtensionCost(next)/100:
      p.faC||p.foreign?p.sal/100:Math.min(seasonWorth(o),p.sal/100*Math.pow(1.3,i)); v+=(w-sal*c.money*d)*tw; }
  if(dir==='in')v+=aiPayrollTradeValue(t,p,sd);
  return {v,sd,dp,c}; }
function tvalPre(t,p,dir){ if(!_rosM||!_rosM.get('tvOK')||t.id===G.user)return tvalPre0(t,p,dir); let W=_rosM.get('tvp'); if(!W){ W=new WeakMap(); _rosM.set('tvp',W); } let M=W.get(t); if(!M){ M=new Map(); W.set(t,M); } const k=p.id+':'+dir; let r=M.get(k); if(r===undefined){ r=tvalPre0(t,p,dir); M.set(k,r); } return r; }
function tval0(t,p,dir){ if(!p)return 0; const P=tvalPre(t,p,dir), c=P.c, sd=P.sd, dp=P.dp; let v=P.v;
  if(v>0)v*=roleFactor(t,p,dir);
  if(v>0&&dir==='in'&&p.rsMlb!=null){
    const risk=postTradeRisk(p);
    if(risk)v*=risk===1?.94:p.svc>=6?.76:.87;
  }
  if(v>0)v*=trProsMul(p,dp); /* 11-18 4차: 고잠재 유망주는 조금 더 비싸게(받을 때·지킬 때 모두) */
  const gt=gmTrait(t.id); if(v>0){ if(gt==='prospect'&&p.age<=24)v*=1.22; if(gt==='gambler'&&dir==='in'&&ovr(p)>=60)v*=1.15; if(gt==='data'){ const cd=condOf(p); v*=1-cd*.02; } }
  if(v>0)v*=planTradeMul(t,p,dir); /* 운영 전략(86_ai_plan): 유망주 수집 구단은 어린 선수를 높게·서른 가까운 주전을 낮게, 우승 도전은 반대 */
  const m=G.mgr[t.id]; if(m&&v>0){ if(m.youth>=65&&p.age<=25)v*=1.1; v*=mgrFitMul(t.id,p,dir); } /* 감독 야구에 맞는 역할, 특히 모자란 역할의 선수를 더 쳐준다(85_mgr_fit) */
  if(v>0)v*=chemTradeMul(t,p,dir); /* 팀 분위기(30_chemistry): 분위기를 잡는 리더는 아끼고 말썽 선수는 덜 쳐준다 */
  if(v>0&&p.mor!=null&&p.mor<30)v*=dir==='in'?.92:.85;
  if(v>0&&dir==='in'&&ovr(p)<40&&p.age<=24)v*=.8; /* 아직 1군 근처에도 못 온 유망주는 불확실하다 */
  if(v>0&&dir==='out'&&(p.listed||p.aiListed))v*=p.aiListed?(p.aiUrg?.7:.8):(p.urgent?.75:.85); /* 매물로 내놓은 선수는 정리하고 싶은 선수다(그래도 헐값은 아니다) */
  if(v>0&&milFree(p)&&p.age>=26)v*=.85;
  if(v>0)v*=medTradeF(p); /* 부상 체질·최근 부상·후유증·인대 이력·팔 부하 */
  if(v>0&&dir==='out'&&p.pledged&&p.pledged.tid===G.user&&G.day<=p.pledged.until&&p.team===t.id)v*=1.12; /* 우리 단장이 공개적으로 원한 선수: 값을 더 부른다 */
  if(p.injOut>20)v-=Math.abs(v)*(p.injOut>150?.55:p.injOut>60?.32:.2); /* 수술·장기 재활 선수는 값이 크게 깎인다 */
  if(dir==='out'){ const L=leagueSlots()[t.id]; const starter=L&&Object.values(L).some(sl=>sl.ps.some(q=>q.id===p.id))&&!p.aiListed; const fl=p.aiListed?Math.max(.6,seasonWorth(projO(p,0)+sd)*(p.aiUrg?.25:t.mode==='rebuild'?.35:.45)):starter?seasonWorth(projO(p,0)+sd)*(c.contend?1.5:t.mode==='rebuild'?.45:1.1)*(c.strap?.4:1):.4; /* 11-12: 유망주 가치를 올린 만큼 주전 하한도 함께 올림(예전 .8/.3/.6) */ /* 주전은 연봉이 많아도 그 자리 전력이라 쉽게 내주지 않는다(리빌딩 구단만 정리). 예전 .25는 고액 주전을 어린 백업 하나와 바꿔 줬다 */ v=Math.max(v,fl); }
  /* 연봉이 부담스러워도 주전급은 공짜로 내주지 않는다(다른 구단에 팔 수 있으므로) */
  if(dir==='out'){ const core=tvCore6(t.id).has(p.id); const w0=seasonWorth(projO(p,0)+sd);
    /* 팀 핵심(상위 6명)은 연봉과 상관없이 쉽게 내주지 않는다. 젊으면 더 비싸다 */
    if(p.aiListed){} else if(core)v=Math.max(v,w0*(c.contend?1:.8)*(p.age<=28?1.25:1)*(c.strap?.45:1)); else if(ovr(p)>=50)v=Math.max(v,w0*(c.contend?.45:.3)); } /* 매물로 내놓은 선수는 핵심 보호 하한을 두지 않는다 */
  // A club that just protected a core regular will listen to a real
  // upgrade, but not price him as a rental or an unwanted contract.
  if(dir==='out'&&aiKeepingMid(t,p)){
    const annual=Math.max(seasonWorth(projO(p,0)+sd),aiExtensionCost(p.extNext)/100);
    v=Math.max(v,annual*(1+Math.min(1,(p.extNext.years-1)*.25)));
  }
  return v; }
function stackIn(vals){ const pos=vals.filter(x=>x>0).sort((a,b)=>b-a), neg=vals.filter(x=>x<=0); const w=[1,.62,.42,.3,.25]; return sum(pos.map((x,i)=>x*(w[i]??.25)))+sum(neg); }
function tradeNeed(t,outVal,relOv){ const tr=gmTrait(t.id); const ab=gmAbOf(t.id); const rel=relOv??t.rel; /* relOv: AI끼리 거래는 두 단장 사이 친분(84b_person_rels) */ let n=.9+Math.max(0,outVal)*.075-(rel-50)/30*(tr==='loyal'?2:1) /* 친분 계수 절반(공략 방지) */+(ab?(ab.neg-60)/30:0); /* 협상력이 높을수록 더 받아 내려 한다 */ if(tr==='hard')n=n*1.35+.8; if(tr==='gambler')n-=.5; if(tr==='loyal'&&rel>=70)n-=1; return n; } /* 같은 친분은 우리·AI 모두 같은 요구치에 반영하며 최소 마진은 공통 최종 판정에서 적용한다. */
function trueVal(p){ const o=ovr(p); const gf=aiGrowOn()?aiGrowF(p.age,aiGrowEnd(null,p)):p.age<=25?1:0; const eff=gf>0?o+Math.max(0,potAI(p)-o)*.6*gf:p.age>=32?o-(p.age-31)*1.3:o; return Math.pow(Math.max(0,eff-36),1.7)/10-(p.sal/100)*.35; }
/* 한국시리즈가 끝나고 결산 전(이틀)에는 끝난 시즌 장부가 바뀌지 않게 막는다 */
function preSettle(){ return !!(G.ps&&G.ps.done&&G.ps.finDay!=null&&G.day<G.ps.finDay&&!(G.last&&G.last.y>=G.year)); }
function tradeOpen(){ const per=period(); if(per==='post'||preSettle())return false; if(per==='season')return G.day<=tradeDL(); return true; }
/* 현금: 백만 원 단위. 돈을 중시하는 구단(독립·수익형 구단주·캡 초과·리빌딩)일수록 가치가 크다 */
/* 상대가 부르는 현금은 어림으로만: 5억 단위 '안팎'(숨은 숫자는 숨긴다) */
function cashVague(c){ const v=Math.abs(c)/100; return v<3?'몇억 원 정도':`${Math.max(5,Math.round(v/5)*5)}억 안팎`; }
/* 트레이드 현금은 체감이 크다(공략 방지, 커뮤니티 11-14 '애매한 애들이랑 돈'으로 상위 지명권을 사던 것):
   한 거래 첫 5억은 거의 제값, 5억~15억은 35%, 15억 넘는 몫은 10%만 친다(30억을 얹어도 10억어치).
   그리고 현금으로 메울 수 있는 몫은 상대가 내주는 값의 22%까지(evalTrade CASH_SHARE, 값이 작으면 1.5로·비주전 거래는 3으로 보고 잰다: trCashCap). 우리·AI 같은 식 */
const CASH_FULL=500, CASH_MID=1500, CASH_SHARE=.22;
const cashEff=c=>c<=CASH_FULL?c:c<=CASH_MID?CASH_FULL+(c-CASH_FULL)*.35:CASH_FULL+(CASH_MID-CASH_FULL)*.35+(c-CASH_MID)*.1;
const cashInv=e=>{ const e1=CASH_FULL+(CASH_MID-CASH_FULL)*.35; return e<=CASH_FULL?e:e<=e1?CASH_FULL+(e-CASH_FULL)/.35:CASH_MID+(e-e1)/.1; };
function cashVal(t,cash){ return cash>0?cashEff(cash)/100*teamCtx(t).money*.9:0; }
/* 우리가 현금을 받는 쪽(cash<0): 상대에게는 나가는 값. 돈을 중시하는 구단일수록 아까워한다 */
function cashCost(t,cash){ return cash<0?(-cash)/100*teamCtx(t).money*.9:0; }
/* 부족분을 메우는 데 필요한 현금(100만 원 단위, 1천만 원 단위로 올림) */
function cashFor(t,gap,room){ if(!(gap>0))return 0; if(room!=null&&gap>room)return 0; /* 현금 한도(내주는 값의 22%)로 못 메우는 차이면 현금으로는 안 된다 */ const c=cashInv(gap/(teamCtx(t).money*.9)*100); return Math.ceil(c/10)*10; }
/* 그 구단의 지금 주전: 선발 라인업 9명(제 포지션이 아니어도), 선발 로테이션, 불펜 상위 4명. 포지션별 1순위만 보던 판정은 다른 자리에서 뛰는 주전을 놓쳤다 */
let _stC={k:'',m:{}};
function startersOf(tid){ const L=leagueSlots(); /* 실제 자리표가 바뀌면 날짜가 같아도 새로 고른다. 자리표는 저장·건강·라인업·보직을 함께 구분한다. */ if(_stC.g!==G||_stC.k!==L)_stC={g:G,k:L,m:{}}; if(_stC.m[tid])return _stC.m[tid]; const slots=L[tid]||{}; return _stC.m[tid]=new Set(Object.values(slots).flatMap(s=>s.ps||[]).map(p=>p.id)); }
/* 한 구단과 거래를 마치면 30일 동안은 그 구단과 다시 거래하지 않는다(받은 선수가 자리 잡는 걸 본다). 한 시즌 몇 건으로 막는 대신 간격을 둔다 */
const TRADE_COOL=30;
/* 같은 구단과는 한 시즌에 두 번까지: 그쪽 단장도 팬 여론과 받은 선수 적응을 먼저 본다 */
const TRADE_MAX_SAME=2;
/* 예외: 급매 매물만 받는 거래는 제한 없음(그쪽이 빨리 정리하고 싶다). 맞대결 기간(경기장에서 단장끼리 만난다)에는 30일 간격 없이 시즌 한 번 더(3번까지) */
/* 거래로 한도(한 시즌 2번)나 30일 간격에 걸린 구단의 받은 제안은 수락할 수 없으니 닫는다(카페 11-09: 수락해도 계속 불발) */
function offerDropCool(){ G.offers=(G.offers||[]).filter(x=>{ if(!tradeCool(x.from,x.give,x.cash||0,x.pk))return true; offerMailDone(x.id); return false; }); }
function tradeRecentMsg(ids,days){
  return ids.map(id=>G.players[id]).filter(p=>recentTr(p,days)).map(p=>
    `${p.name}: ${days==null&&!WORLD_BUILD?tradeHoldLabel(p):'최근 트레이드 영입'}`).join(' / ');
}
/* me 구단과 tid 구단 사이의 지난 거래({y,d}) */
function trPairs(x){ const me=x.me??G.user, L=[[me,x.with]]; if(x.tri&&x.tri.b!=null){ L.push([me,x.tri.b]); if(x.tri.ab)L.push([x.with,x.tri.b]); } return L; } /* club pairs one of our trade records covers: a three-way deal (16c_tri_trade) counts with both clubs, and between the two AI clubs when they swapped players */
function tradesBetween(me,tid){ return (G.trades||[]).filter(x=>trPairs(x).some(([p,q])=>(p===me&&q===tid)||(p===tid&&q===me))).concat((G.lgTrades||[]).filter(t=>(t.a===me&&t.b===tid)||(t.a===tid&&t.b===me))); } /* 누가 운영하든 두 장부(우리 G.trades·AI끼리 G.lgTrades)를 함께 센다: 이직해 온 구단의 올해 AI 시절 거래도, 우리가 떠난 구단의 우리 시절 거래도 한도에 든다(AI 규칙 동등 11-19) */
/* me: 거래 간격을 따지는 구단(기본 우리 구단). AI끼리 거래(16b_trade_rules TRADE_RULES.ai)도 같은 함수·같은 한도 */
function tradeCool(tid,get,cash=0,pk,me){ me=me??G.user; if(get?.length&&get.every(id=>tradeUrgent(tid,G.players[id]))&&cash>=0&&!pkNorm(pk).get.length)return null;
  const h2h=(me===G.user?seriesOpp():seriesOppOf(me))===tid; const cap=TRADE_MAX_SAME+(h2h?1:0); const T=tradesBetween(me,tid);
  const Y=T.filter(x=>x.y===G.year); if(Y.length>=cap){ const d=Math.max(...Y.map(x=>x.d??G.day)); return {d,until:dnum(G.year+1,1,1),cap:true,n:Y.length,max:cap}; }
  if(h2h)return null; const L=T.filter(x=>x.d!=null&&G.day-x.d<TRADE_COOL&&G.day>=x.d); /* 30일 간격은 해를 넘겨도 잇는다(12월 말 거래, 검수 11-09w) */ if(!L.length)return null; const d=Math.max(...L.map(x=>x.d)); return {d,until:d+TRADE_COOL}; }
/* 예산을 넘겨 연봉을 떠안는 트레이드는 구단주 승인이 필요하다. 연봉은 한 해 치로 이번 결산에 잡힌다(budget의 국내 선수 연봉).
   허용 폭: 성적 우선 구단주 15억·인기 10억·수익 5억, 신뢰 70 이상이면 1.5배, 50 미만이면 절반. 승인하면 신뢰 -2 */
/* 올해 결산에 잡히는 연봉 비율: 시즌 중이면 남은 정규시즌 기간만(payTeamFrac와 같은 기준) */
function tradeYrFrac(){ const C=G.cal, per=period(); if(per!=='season'||!C)return per==='post'?0:1; return clamp((C.end+1-G.day)/(C.end+1-C.open),0,1); }
/* 거래로 바뀌는 연봉: 겨울·개막 전은 합의한 다음 시즌 연봉(capInfo와 같게, 검수 11-08b), yr은 올해 예산에 잡히는 몫(시즌 중이면 남은 기간만, 검수 11-06). 확인창·결재 문서·구단주 승인이 같은 값을 쓴다(검수 11-09v) */
function tradeSalChg(give,get){ const P=id=>G.players[id]; const nx=preSeason(sponSeason()), sv=id=>P(id)?(nx?salNext(P(id)):P(id).sal):0; const fr=tradeYrFrac(); const d=sum(get.map(sv))-sum(give.map(sv)); return {d,yr:Math.round(d*fr),fr,nx}; }
/* 거래 전후 예산 여유: 선수를 잠시 옮겨 budget()을 다시 계산한다(확인창·결재 문서·구단주 승인이 같은 값을 쓴다) */
function roomAfter(give,get){ return viewMemo('ra'+give+'|'+get,()=>{ const rm=_rosM, pm=_pofM; _rosM=null; _pofM=null; try{ return roomAfter0(give,get); } finally{ _rosM=rm; _pofM=pm; } }); } /* 선수를 잠시 옮겨 계산하는 동안 명단 기억(rosterMemo)을 쓰지 않는다 */
function roomAfter0(give,get){ const b0=budget(); const sv=[]; const mv=(id,t)=>{ const p=G.players[id]; if(!p)return; sv.push([p,p.team,p.tLog]); if(!p.foreign&&period()==='season')p.tLog=(p.tLog||[]).concat({y:G.year,d:G.day,f:p.team,t}); p.team=t; }; /* 시즌 중이면 결산처럼 남은 기간 연봉만(검수 11-06) */
  const other=get.length&&G.players[get[0]]?G.players[get[0]].team:-9; give.forEach(id=>mv(id,other)); get.forEach(id=>mv(id,G.user));
  let b1=b0; try{ b1=budget(); }finally{ sv.reverse().forEach(([p,t,l])=>{ p.team=t; if(l===undefined)delete p.tLog; else p.tLog=l; }); } return {before:Math.round(b0.roomGoal),after:Math.round(b1.roomGoal),dE:Math.round(b1.E-b0.E),dI:Math.round(b1.I-b0.I),cash0:Math.round(b0.endCash),cash1:Math.round(b1.endCash)}; }
/* AI 구단의 올해 예산 여유(우리 budget().roomGoal과 같은 뜻): 확정한 지원 목표(목표율 × 확정 한도) - 적자 보전에 드는 지원.
   적자 = 지난 결산 적자(지원 - 순이익)를 올해 국내 선수 연봉(payYear)으로 고친 시즌 기준 + 그 뒤 쌓인 선수 이동·트레이드 현금. 보유 현금 30억 초과분 절반을 먼저 쓴다(결산과 같은 식).
   목표율 = 적자/한도 × 구단주 성향 + 5%. 결산 기록이 없으면(첫 시즌) 지원 한도의 60%를 적자로 본다 */
function aiTradeRoom(tid){ return aiTradeParts(tid).room; }
function aiTradeParts(tid){ const t=team(tid), fy=sponSeason(); let L=t.trRoom; if(!L||L.fy!==fy){ const cap=supportCap(t), f=capexLastFin(tid), lp=f&&(f.exp||[]).find(x=>x[0]==='국내 선수 연봉'), pay=payYear(tid,fy); const gap=f?(f.support||0)-(f.net||0)+(lp?pay-lp[1]:0):Math.round(cap*.6);
  L=t.trRoom={fy,gap,pay,cash:0,cap,gf:clamp((cap?Math.max(0,gap)/cap:0)*(t.owner==='profit'?.85:t.owner==='pr'?1:1.15)+.05,.2,1)}; } /* 시즌 기준(지원 목표율·한도)은 그 시즌 처음 따질 때 확정(우리 bLocks처럼) */
  const gap=L.gap+(payYear(tid,fy)-L.pay)+(L.cash||0); /* 확정 뒤 쌓인 선수 이동(국내 선수 연봉 = 우리 예산표와 같은 payYear)·트레이드 현금 */ const selfC=gap>0?Math.min(gap,Math.max(0,(t.cash||0)-3000)*.5):0;
  return {room:Math.round(L.gf*L.cap)-(gap-selfC),gap,selfC}; } /* parts: the three-budget record (19d) uses selfC like the user's spendable */
/* AI 구단 트레이드 현금(19_budget tradeCashPay): 낸 돈은 적자에, 받은 돈은 수입에(우리 예산표의 단장 결정 지출·트레이드 현금 수령과 같게) */
function aiRoomCash(tid,d){ const t=team(tid), L=t&&t.trRoom; if(tid!==ME()&&L&&L.fy===sponSeason())L.cash=(L.cash||0)+d; }
/* me: 결재를 받는 구단(기본 우리 구단). AI끼리 거래는 사는 쪽·파는 쪽 모두 자기 구단주에게 같은 식으로 받는다(AI 규칙 동등 11-19) */
/* Count pending domestic offers in a trade without dropping retained
   signing-bonus charges or selecting the franchise exemption twice. */
function tradeCapPay(tid,get=[],give=[]){
  const bids=faOpenBids(tid);
  if(!bids.length)return capPayAs(tid,get,give);
  const offers=new Map(bids.map(b=>[b.pid,b.charge]));
  return capPayAs0(tid,[...new Set([...get,...offers.keys()])],give,offers);
}
/* The transfer balance tracks the change in rounded whole-club pay.
   Project the same dated moves as mvLog on copies. A player may serve
   part of the year, and a previous move may have left fractional pay. */
function tradeWageChange(tid,give,get){
  if(!give.length&&!get.length)return 0;
  const y=sponSeason(), moved=new Map();
  const move=(id,to)=>{
    const p=G.players[id]; if(!p||p.foreign||p.joinY>y||p.team===to)return;
    const q={...p,team:to};
    if(y===G.year)q.tLog=(p.tLog||[]).concat({y,d:G.day,f:p.team,t:to,s:p.sal});
    moved.set(p.id,q);
  };
  for(const id of give)move(id,null);
  for(const id of get)move(id,tid);
  if(!moved.size)return 0;
  const after=apVals().map(p=>moved.get(p.id)||p);
  return payYear0(tid,y,after)-payYear(tid,y);
}
function tradeFunding(tid,give=[],get=[],cash=0){
  const before=signFunds(tid),wages=tradeWageChange(tid,give,get);
  const transfer=cash<0?-Math.round(-cash*B3_SALE):cash;
  const need=wages+transfer;
  return {before,wages,transfer,need,after:before-need};
}
// Second drafts and FA compensation also transfer an existing contract.
// Cash paid costs the full fee. Only the signing share of receipts is usable.
function inheritedFundsWhy(tid,p,cash){
  if(!p||!b3Of(tid))return '';
  const left=signFunds(tid),y=sponSeason();
  const fee=cash<0?-Math.round(-cash*B3_SALE):cash;
  // Avoid repricing the full roster for every affordable candidate.
  if(left>=fee+Math.max(0,preSeason(y)?salNext(p):p.sal))return '';
  const need=fee+tradeWageChange(tid,[],[p.id]);
  return need>0&&left<need?`이적자금 부족 · 승계 연봉과 ${cash<0?'보상금 수입':'양도금'}을 반영하면 ${money(need-left)}이 더 필요합니다.`:'';
}
function tradeFundsShort(tid,give,get,cash){
  if(!b3Of(tid))return null;
  const cost=tradeFunding(tid,give,get,cash);
  if(cost.need<=0||cost.after>=0)return null;
  return {ok:false,funds:true,over:-cost.after,msg:`${tid===ME()?'우리 구단':tshort(tid)} 이적자금 ${money(-cost.after)} 부족 · 올해 연봉 차액과 트레이드 현금을 합치면 ${money(cost.need)}이 필요합니다. 남은 이적자금은 ${money(cost.before)}입니다.`};
}
function tradeOwnerCheck(give,get,cash,after,me){ const mine=me==null||me===ME(); me=me??G.user; if((mine&&G.unemp)||!team(me))return null; { const r3=b3Of(me); if(r3)return tradePayCheck(give,get,me,r3,cash); } if(team(me).indie)return null; /* 실제 운영 주체로 가른다: 야인 기간 전 구단(G.user에 남은 번호)은 AI 구단으로 결재를 받는다(AI 규칙 동등 11-19) */
  const sc=tradeSalChg(give,get), fr=sc.fr; const dSal=sc.yr+(cash||0); if(dSal<=0)return null; let post;
  if(mine){ let b; try{ b=budget(); }catch(e){ return null; } post=b.roomGoal; if(!after){ try{ post=roomAfter(give,get).after-(cash||0); }catch(e){ post=b.roomGoal-dSal; } } } /* 거래 뒤 실제 예산 여유로 판정(플레이 테스트 3차: 확인창의 '거래 후 예산 여유'와 승인 판정 금액이 달랐다) */
  else post=aiTradeRoom(me)-dSal;
  const over=-post; if(over<=0)return null; const t=team(me);
  const lim=Math.round((t.owner==='win'?1500:t.owner==='pr'?1000:500)*(t.trust>=70?1.5:t.trust>=50?1:.5));
  if(over<=lim)return {ok:true,over,lim,dSal};
  return {ok:false,over,lim,dSal,msg:`구단주 승인 필요: 이 트레이드로 올해 부담이 ${money(dSal)}(선수 연봉 ${money(dSal-(cash||0))}${fr<1?`(남은 시즌 ${Math.round(fr*100)}% 몫)`:''}${cash?` + 일회성 현금 ${money(cash)}`:''}) 늘어 연봉 여유(예산 기준, 구단주 지원 목표 안)를 ${money(over)} 넘깁니다. 구단주가 지금 넘겨도 된다고 보는 폭은 ${money(lim)}입니다. 연봉이 적은 선수를 받거나, 우리 쪽에서 연봉이 많은 선수를 함께 보내거나, 구단주에게 보강 자금을 받아 오세요(구단 → 구단주).`}; }
/* owner 12-02 three budgets (19d): salary taken on in a trade must fit the 연봉 예산 (trade cash is checked against the 영입 예산 in cashMine/cashAi). Same rule for every club; a parent club's owner may still approve a small overrun (trust -2, and the overspend is cut from next year's 연봉 예산 at settlement) */
function tradePayCheck(give,get,me,r3,cash=0){
  const unfunded=tradeFundsShort(me,give||[],get||[],cash||0);
  if(unfunded)return unfunded;
  const before=Math.round(tradeCapPay(me)), aft=Math.round(tradeCapPay(me,get||[],give||[])); if(aft<=before)return null; const A=b3Allow(me,r3), over=aft-Math.round(A.p); if(over<=0)return null; const t=team(me);
  const lim=t.indie?0:Math.round((t.owner==='win'?1500:t.owner==='pr'?1000:500)*(t.trust>=70?1.5:t.trust>=50?1:.5)), dSal=aft-before;
  if(over<=lim)return {ok:true,over,lim,dSal};
  return {ok:false,over,lim,dSal,msg:`${t.indie?'연봉 예산 초과':'구단주 승인 필요'}: 이 트레이드로 연봉 총액이 ${money(aft)}(+${money(dSal)})가 되어 올해 연봉 예산 ${money(Math.round(A.p))}을 ${money(over)} 넘깁니다.${t.indie?'':` 구단주가 넘겨도 된다고 보는 폭은 ${money(lim)}입니다.`} 재정 화면에서 영입 예산을 연봉 예산으로 옮기거나, 연봉이 많은 선수를 함께 보내세요.`}; }
/* 트레이드의 상한 결재(13_roster capOwnerCheck): 받는 선수 계약으로 다음에 잴 상위 40명 합계(겨울은 다음 시즌 기준) */
function tradeCapCheck(give,get,me){ if(!(get||[]).length)return null; me=me??G.user; const s=sponSeason(); return capOwnerCheck(tradeCapPay(me,get,give),tradeCapPay(me),s,'tr'+[...get].sort((a,b)=>a-b).join(','),me); } /* me: 결재를 받는 구단(AI끼리 거래도 같은 함수) */
function tradeOwnerOk(oc,me){ me=me??G.user; const t=team(me); t.trust=clamp(t.trust-2,0,100); if(me!==G.user||G.unemp)return; /* AI 구단도 승인 대가로 신뢰가 같은 만큼 깎인다(소식함 편지는 우리 구단만) */ try{ const B=bossOf(G.user); mail('구단주실','구단주: 예산 초과 트레이드 승인',`${B&&B.own?B.own.name+' 구단주':'구단주'}: "이번 트레이드로 연봉이 예산을 ${money(oc.over)} 넘기지만 승인하겠습니다. 성적으로 보여 주세요." 구단주 신뢰 조금 하락.`,{kind:'구단주'}); }catch(e){} }
/* 정식 인원은 선수 신분(육성·복무·입단 예정 제외)으로 센다(rosterN과 같은 기준) */
function tradeCntN(id){ const q=G.players[id]; return !!q&&!q.ys&&!milServing(q)&&!(q.joinY>G.year); }
/* 우리 쪽 정원: 상대 쪽 초과는 막지만 우리 쪽은 넘어도 성사되고, 넘은 만큼 정리해야 진행된다. 확인창·받은 제안에 미리 보여 준다 */
function tradeRosterTxt(give,get){ const n=rosterN(G.user)-give.filter(tradeCntN).length+get.filter(tradeCntN).length;
  const d=rosterOpenDay(),y=dobj(d).y, counts=id=>{const p=G.players[id];return p&&!p.ys&&!(p.joinY>y)&&!milOn(p,d)&&!(p.frehab&&p.frehab!=='hold');};
  const projected=rosterProj(G.user)-give.filter(counts).length+get.filter(counts).length, over=projected-ROSTER_MAX;
  return `트레이드 후 정식 ${n}/${ROSTER_MAX}명 · 다음 개막 예상 ${projected}/${ROSTER_MAX}명${over>0?` · 개막 전까지 ${over}명 정리 필요`:''}`; }
/* 거래 한쪽에 오간 선수·지명권·현금(지명권만 준 거래가 '보냄 -'으로 보이지 않게, 검수 11-09w) */
function trSide(t,k){ const c=k==='get'?-(t.cash||0):(t.cash||0); return [...t[k],...((t.pk&&t.pk[k])||[]).map(x=>'지명권 '+x),...(c>0?['현금 '+money(c)]:[])].join(', ')||'-'; }
/* 우리 구단 독주 정도: 시즌 중(20경기 이후) 1위일 때 2위와 승차(5경기당 1, 최대 2), 시즌 밖에는 지난 시즌 우승이면 1. 아니면 0 */
function leaderGap(){ try{ if(period()==='season'){ const S=raceLgRows(G.user,standingsNow()); /* two leagues: lead inside our league (plan stage 4) */ if(!S.length||S[0].tid!==G.user)return 0; const r=G.sea.rec[G.user]; if(r.w+r.l<20)return 0; const a=S[0], b=S[1]; const gb=((a.w-b.w)+(b.l-a.l))/2; return Math.max(.5,Math.min(2,gb/5)); }
  const H=(G.history||[]).find(h=>h.y===G.year-1); return H&&H.champ===G.user?1:0; }catch(e){ return 0; } }
/* 현재 상대 구단이 실제로 내놓은 6주 이내 급매만 누적 웃돈에서 제외한다. 날짜 없는 옛 매물은 기존 할인만 유지한다. */
function tradeUrgent(tid,p){ return !!(p&&G.players[p.id]===p&&p.team===tid&&p.aiListed&&p.aiUrg&&Number.isFinite(p.aiLd)&&p.aiLd<=G.day&&G.day-p.aiLd<=42); }
/* 비주전 거래(피드백 11-18 "트레이드가 너무 어려워졌다"): 상대가 내주는 선수가 모두 주전(startersOf)도 구단 상위 6명(tvCore6)도 아니면 백업·2군끼리 바꾸는 작은 거래다.
   이런 거래는 독주 견제 웃돈을 1/4만(86b DOM_BENCH), 반복 거래 웃돈(같은 구단 +25%·건, 시즌 셋째 건부터 +12%·건)도 1/4만, 최소 마진은 3% 대신 1.5%(최소 0.15)만 붙인다.
   공략 방지는 그대로: 상대 눈에 받는 값이 내주는 값+요구치(need) 이상이어야 하고(작은 맞교환을 되풀이해 공짜로 값을 올릴 수 없다), 같은 구단 연 2건·30일 간격, 지명권·현금 한도도 그대로. 지명권을 받아 가는 거래는 해당 없음. 우리·AI 같은 식(27_other_gms도 같은 견제 할인) */
/* 피드백 11-18 3차(소유자 승인): 비주전 거래는 ① 독주 견제 웃돈을 1.5 바닥이 아니라 실제로 내주는 값(최소 0.4)에 붙이고, ② 현금 한도 바닥을 1.5에서 3으로(한도 0.33→0.66, 현금 체감은 그대로),
   ③ 거래 크기와 상관없이 붙던 기본 요구치(tradeNeed)를 (내주는 값+1)/3배(0.45~1)로 줄인다. 값 0.4짜리 백업에 30% 넘는 견제 웃돈·고정 요구치 3이 붙어 60짜리를 줘도 거절하던 문제. 우리·AI 같은 식(27_other_gms도 이 함수를 쓴다) */
const TR_BENCH={rep:.25,margin:.015,min:.15,cashB:3,domMin:.4,needLo:.45};
function trCashCap(outV,bench){ return CASH_SHARE*Math.max(bench?TR_BENCH.cashB:1.5,outV); }
function trDomBase(outV,bench){ return bench?Math.max(TR_BENCH.domMin,outV):Math.max(1.5,outV); }
function trNeedK(outV,bench){ return bench?clamp((Math.max(0,outV)+1)/3,TR_BENCH.needLo,1):1; }
function trNeedAs(t,outV,bench,relOv,mid){ const n=tradeNeed(t,outV,relOv); return n>0?n*trNeedK(outV,bench)*(bench&&mid?TR_TUNE.midNeed:1):n; }
/* 피드백 11-18 4차(소유자 지시): ① 유망주·지명권은 AI 눈에 조금 더 비싸다(받을 때도, 자기 선수를 지킬 때도: 24세 이하, 잠재력까지 남은 폭 10 이상이면 +5%, 폭 20이면 +15%까지. 지명권 ×1.15)
      고잠재 유망주는 성장 반영 비율 +0.1·내다보는 기간 +1년(남의 유망주 잠재력은 그대로 깎아 본다: potSeenIn)
   ② 비주전 거래 중 상대가 내주는 선수가 모두 성장 여지가 거의 없는 중간급(23세 이상·남은 폭 4 이하, 또는 28세 이상)이면 기본 요구치 ×0.75, 최소 마진 1%(최소 0.1),
      같은 자리 백업을 받으면 그 자리를 채우는 것으로 본다(쓸모 배율 0.6 대신 0.9)
   ③ 주전을 내주는 거래에서 받는 선수가 그 구단의 빈 자리(내주는 주전 자리 말고 다른 자리)를 메우면(그 자리 가장 약한 주전보다 3 이상) 기본 요구치 ×0.5·독주 견제 웃돈 ×0.75.
      받는 값이 내주는 값보다 커야 하는 조건(최소 마진)은 그대로. 우리·AI 같은 식(27_other_gms aiTradeTryRun도 이 함수를 쓴다) */
const TR_TUNE={lstDay:.02,prosW:.1,midSlot:.9,prosGap:10,prosLo:.05,prosHi:.15,pk:1.15,midAge:23,midGap:4,midOld:28,midNeed:.75,midMin:.1,midMargin:.01,fitUp:3,fitNeed:.5,fitDom:.75};
/* Owner 12-05: a club's core prospects = its designated core prospects (cpIds, 36_relations) plus its two young players (<=24) with the most growth room
   (true potential, the club sees its own players daily; gap >= 8). Off while the world is built. Same for every club the user or an AI club trades with. */
function trProsCore(t){ if(!t||!aiGrowOn())return new Set(); /* every club, ours included (cross-review 12-05: the user's club was left out) */ const L=domestic(t.id).filter(q=>!q.ys&&!q.foreign&&!q.aiListed&&q.age<=24&&(q.pot||0)-ovr(q)>=8&&(q.joinY==null||q.joinY<=G.year)).sort((a,b)=>(b.pot-a.pot)||a.id-b.id).slice(0,2).map(q=>q.id); return new Set([...cpIds(t.id),...L]); }
function trProsMul(p,dp){ if(!p||p.age>24)return 1; const g=(p.pot||0)+(dp||0)-ovr(p); return g>=TR_TUNE.prosGap?1+Math.min(TR_TUNE.prosHi,TR_TUNE.prosLo+(g-TR_TUNE.prosGap)*.01):1; }
function trMid(tid,p){ if(!p)return false; if(p.age>=TR_TUNE.midOld)return true; if(p.age<TR_TUNE.midAge)return false; return (p.pot||0)+potSeenD(team(tid),p)-ovr(p)<=TR_TUNE.midGap; }
function trMidOnly(tid,ids){ return !!(ids&&ids.length)&&ids.every(id=>trMid(tid,G.players[id])); }
function trFills(tid,p,skip){ if(!p)return false; const L=leagueSlots()[tid]; return tradeSlotsOf(p).some(k=>k!=='DH'&&!(skip&&skip.has(k))&&L&&L[k]&&slotGain(k,p)-slotBase(tid,k)>=TR_TUNE.fitUp); }
function trBenchOnly(tid,ids){ if(!ids||!ids.length)return false; const S=startersOf(tid), C=tvCore6(tid); return ids.every(id=>{ const p=G.players[id]; return !!p&&p.team===tid&&!S.has(id)&&!C.has(id); }); }
/* 같은 후보 탐색 안에서 변하지 않는 구단 기준값만 보관한다. 실제 묶음의 상위 40명은 capPayAs가 매번 다시 고른다. */
function tradeHoldState(){ const H=typeof _slHold!=='undefined'?_slHold:null; if(!H)return null;
  const sl=leagueSlots(), k=G.year+':'+G.day+':'+(G.trades||[]).length+':'+(G.lgTrades||[]).length+':'+(G.mvN||0)+':'+(G.acqSeq||0);
  if(!H.ev||H.ev.g!==G||H.ev.ps!==G.players||H.ev.k!==k||H.ev.sl!==sl)H.ev={g:G,ps:G.players,k,sl,base:new Map(),count:new Map(),core:new Map(),pros:new Map(),trN:new Map()}; return H.ev; }
/* trade-cadence 12-12 (perf, result-identical): evalTrade0 parts that depend only on the club (and the proposing club), not on the package.
   Kept for one search (tradeHoldState key: day, both trade ledgers, moves, acquisitions); computed exactly as before when no search is held. */
function trCore3(tid){ const f=()=>new Set(domestic(tid).filter(q=>!q.ys&&!q.aiListed).sort((a,b)=>ovr(b)-ovr(a)).slice(0,3).map(q=>q.id)); const H=tradeHoldState(); if(!H)return f(); let v=H.core.get(tid); if(!v){ v=f(); H.core.set(tid,v); } return v; }
function trProsCoreH(t){ const H=tradeHoldState(); if(!H||!t)return trProsCore(t); let v=H.pros.get(t.id); if(!v){ v=trProsCore(t); H.pros.set(t.id,v); } return v; }
function trPairCounts(tid,actor){ const f=()=>{ const trades=[...(G.trades||[]).flatMap(x=>trPairs(x).map(([a,b])=>({y:x.y,d:x.d,a,b}))),...(G.lgTrades||[])], mine=x=>x.y===G.year&&(x.a===actor||x.b===actor), mine365=x=>(x.a===actor||x.b===actor)&&(WORLD_BUILD?x.y===G.year:(x.d!=null?x.d>G.day-365:x.y===G.year)); return {nT:trades.filter(x=>mine(x)&&(x.a===tid||x.b===tid)).length,nA:trades.filter(mine365).length}; };
  const H=tradeHoldState(); if(!H)return f(); const k=tid+':'+actor+':'+(WORLD_BUILD?1:0); let v=H.trN.get(k); if(!v){ v=f(); H.trN.set(k,v); } return v; }
// Use the same short-lived snapshot as the trade evaluator. A club in the
// pennant race prices a real hole in the lineup, even for an offer with a big
// name at another position. Give credit for ready replacements and position
// changes. Prospects and picks keep their ordinary multi-year trade value.
function aiTradeBoard(tid,out=[]){
  const H=tradeHoldState(), cache=H?(H.needs??=new Map()):null;
  const key=tid+':'+out.join(',');
  return rosterMemo(key,()=>{
    if(!out.length)return aiRecruitBoard(tid);
    return aiRoleBoard(aiTradeBoard(tid).squad.filter(p=>!out.includes(p.id)),tid);
  },cache);
}
function aiTradeGap(t,give,get){
  const before=aiTradeBoard(t.id);
  if(!get.some(id=>before.core.has(id)))return 0;
  const after=aiTradeBoard(t.id,get);
  let loss=before.total-after.total;
  if(loss<=.75)return 0;
  const day=G.day+projBack(), additions=[];
  for(const id of give){
    const p=G.players[id];
    if(!p||!aiRecruitReady(p,day,t.id))continue;
    const adj=seenDelta(t,p), fit=aiRecruitFit(after,p,adj);
    if(fit.wins>0)additions.push({p,adj,fit});
  }
  if(additions.length===1)loss-=additions[0].fit.wins;
  else if(additions.length>1){
    // Two catchers cannot both fill the same vacancy. Use a joint lineup
    // only when several incoming players could actually start.
    const next=aiRoleBoard(after.squad.concat(additions.map(x=>x.p)),t.id);
    let credit=next.total-after.total;
    for(const {p,adj,fit} of additions)if(next.core.has(p.id))
      credit+=adj*aiJobRate(fit.k);
    loss-=Math.max(0,credit);
  }
  return Math.max(0,loss-.75);
}
// A signing bonus can make spendable cash negative even for a team below
// its salary target. Moving salary helps this year's books. It does not pay
// for a second lost season of an affordable, controlled regular.
// A defending champion can keep a new regular for several seasons while
// paying little against the cap. Price the lost control only if this trade
// creates an actual hole AND upgrades the buyer. This is not a veto.
function aiTradeControlLoss(t,actor,core,gap){
  if(actor==null||actor===t.id||!team(actor))return 0;
  const last=winAskY();
  if(!(last?.champ===actor&&last.y>=G.year-1)&&domOf(actor)<DOM_TH)return 0;
  let value=0;
  const year=sponSeason(), cap=capOf(year);
  for(const p of core){
    if(p.foreign||p.age>30||tradeUrgent(t.id,p)||p.age>28&&t.mode==='rebuild')continue;
    const years=ctrlYears(p);
    if(years<2)continue;
    const annual=Math.max(p.sal+capBAt(p,G.year),salNext(p)+capBAt(p,Math.max(G.year+1,year)));
    const market=marketSal(ovr(p)+pvShift(p));
    if(!(annual<Math.min(cap*.035,market*.65)))continue;
    const gain=aiRecruitFit(aiTradeBoard(actor),p).wins;
    if(gain<.6)continue;
    const discount=1-annual/market;
    value+=Math.min(gap,gain,2)*discount*Math.min(1,(years-1)*.5);
  }
  return Math.min(value,gap,2)*MKT.win*.6/100;
}
function aiTradeVacancy(t,give,get,pay,afterPay,strapped,actor){
  if(!get.length||!aiRecruitOn(t.id)||t.mode==='rebuild'&&actor==null)return 0;
  const gap=aiTradeGap(t,give,get);
  if(!gap)return 0;
  const before=aiTradeBoard(t.id);
  const core=get.filter(id=>before.core.has(id)).map(id=>G.players[id]);
  if(core.every(p=>tradeUrgent(t.id,p)))return 0;
  const control=aiTradeControlLoss(t,actor,core,gap);
  if(t.mode==='rebuild')return control;
  const price=gap*MKT.win, relief=strapped?Math.max(0,pay-afterPay):0;
  const controlled=core.filter(p=>ctrlYears(p)>1);
  const regular=controlled.some(p=>!strapped||p.age<=28);
  const retain=strapped&&t.cash>=0&&pay<.9*capOf(sponSeason())&&controlled.some(p=>p.age<=32);
  const future=regular?.85:retain?.5:0;
  // An old listing may now be in the starting lineup. Retain the listing
  // discount while still asking for a partial replacement.
  const weight=core.every(p=>p.aiListed)?.5:1;
  return (Math.max(0,price-relief)+price*future)*weight/100+control;
}
function tradeBaseOf(tid){ const H=tradeHoldState(); if(H&&H.base.has(tid))return H.base.get(tid); const v={n:rosterN(tid),pay:capInfo(tid).pay}; if(H)H.base.set(tid,v); return v; }
function tradeActorCount(tid){ const H=tradeHoldState(); if(H&&H.count.has(tid))return H.count.get(tid); const n=Object.values(G.players).filter(p=>p.team===tid).length; if(H)H.count.set(tid,n); return n; }
function evalTrade(tid,give,get,cash,pk,actorTid,relOv){ return _slHold?evalTrade0(tid,give,get,cash,pk,actorTid,relOv):slotsHold(()=>evalTrade0(tid,give,get,cash,pk,actorTid,relOv)); }
function evalTrade0(tid,give,get,cash,pk,actorTid,relOv){ const actor=actorTid??G.user; cash=cash||0; pk=pkNorm(pk); let domX=null; const bench=tid!==actor&&!pk.get.length&&trBenchOnly(tid,get); const parts={dom:0,rep:0,domV:0,repV:0,sub:false,core:false,bench}; /* parts: 거절 때 보여 줄 웃돈 내역(tradeGapNote) */
  const t=team(tid); const P=id=>G.players[id];
  const I=aiInterest(tid,actor); const hit=give.filter(id=>I.includes(id));
  const mid=bench&&trMidOnly(tid,get); const heldOut=_evOut,heldB=_evOutB,heldRole=_evRole; /* 11-18 4차: 중간급끼리 */
  let inV, outV, premiumV, listedV=0,plainV=0, outL=[]; try{ _evOutB=null; _evOut=new Set(); _evRole={tid,m:tradeRolePlan(t,give,get,mid,_evOut)}; inV=stackIn(give.map(id=>tval(t,P(id),'in')*(I.includes(id)?1.2:1)).concat(pk.give.map(k=>pkVal(t,k)))); /* 현금은 아래에서 상한을 두고 더한다 */ /* 지명권도 여러 장이면 덜 친다(stackIn, 공략 방지) */ const outs=get.map(id=>({p:P(id),v:tval(t,P(id),'out')})), other=sum(pk.get.map(k=>pkVal(t,k)*pkKeep(t,k)*pkHoard(actor,k,pk.give,pk.get)))+cashCost(t,cash); outV=sum(outs.map(x=>x.v))+other; outL=outs; listedV=sum(outs.filter(x=>x.p&&x.p.aiListed).map(x=>Math.max(0,x.v))); plainV=Math.max(0,sum(outs.filter(x=>!x.p||!x.p.aiListed).map(x=>x.v))+other); premiumV=get.some(id=>tradeUrgent(tid,P(id)))?sum(outs.filter(x=>!tradeUrgent(tid,x.p)).map(x=>x.v))+other:outV; /* 급매 선수만 제외: 함께 받는 일반 선수·지명권·현금에는 기존 웃돈을 붙인다 */ } finally { _evOut=heldOut; _evOutB=heldB; _evRole=heldRole; }
  const cashCap=trCashCap(outV,bench), cashV=Math.min(cashVal(t,cash),cashCap); inV+=cashV; /* 현금은 내주는 값의 22%까지만 메운다(바닥 1.5, 비주전 거래는 3) */
  const cashFull=cash>0&&cashVal(t,cash)>cashCap+1e-9, cashUse=cashFull?cashFor(t,cashCap):0; /* 한도를 넘긴 현금: 얼마부터 더 얹어도 값이 그대로인지(피드백 11-18: 30억을 붙여도 반응 막대가 안 움직였다) */
  const base=tradeBaseOf(tid), theirN=base.n+give.filter(tradeCntN).length-get.filter(tradeCntN).length;
  if(mid)parts.mid=true;
  const stOut=tid!==actor?get.map(P).filter(q=>q&&!q.aiListed&&startersOf(tid).has(q.id)):[]; const skip=stOut.length?tradeOutSlots(tid,stOut.map(p=>p.id)):null; const fit=!!skip&&give.some(id=>trFills(tid,P(id),skip)); if(fit)parts.fit=true; /* 11-18 4차: 주전을 내주고 빈 자리를 메우는 선수를 받는다 */
  const ov=Math.max(0,outV); let need=(n0=>fit&&n0>0?n0*TR_TUNE.fitNeed:n0)(trNeedAs(t,outV,bench,relOv??(actor===G.user?undefined:relAsRel(tid,actor)),mid))-Math.min(1.5,listedV*.3)-(hit.length?Math.min(.6,.2+ov*.1):0); /* 양보 폭은 선수 값에 비례(커뮤니티 피드백 11-11: 값 0.6짜리 급매 유망주를 1.5 고정 양보로 거의 공짜에 넘겼다) */ /* 매물로 내놓은 선수는 비슷한 값이면 넘긴다(정리하고 싶은 선수다) */ const lstOnly=!!get.length&&get.every(id=>P(id)&&P(id).aiListed)&&!pk.get.length&&cash>=0; /* 지명권·현금을 함께 받아 가면 그 몫에는 웃돈이 그대로(급매 면제와 같은 조건) */ if(lstOnly)parts.lst=true; /* 11-18 4차: 매물·급매만 데려가는 거래는 값이 같으면 대부분 넘긴다(독주 견제·반복 거래 웃돈을 붙이지 않고 그날 기분 폭도 줄인다). 헐값 방지는 그대로: 급매도 값의 70% 아래로는 안 판다(tval 하한) */ if(lstOnly)need=Math.min(need,get.every(id=>P(id).aiUrg)?-Math.min(.9,ov*.3):-Math.min(.3,ov*.12)); /* 급매는 손해를 조금 보더라도 넘긴다(받을 값의 30%까지) */ if(theirN>=ROSTER_MAX-1&&give.length>get.length)need+=.8*(give.length-get.length);
  const theirPay=capPayAs(tid,give,get); /* 연봉 차액을 더하지 않고 상위 40명을 다시 고른다 */
  const capT=tid!==actor?aiCapTake(tid,theirPay,base.pay):null; if(capT&&!capT.hard)need+=cashCost(t,-capT.tax); /* 상한을 넘겨 떠안으면 낼 세금만큼 값을 더 요구한다(소프트캡, 13_roster aiCapTake) */
  const c=actor===G.user?((G.gmc||{})[tid]||{}):{}; let anc=0; for(const id of get){ if(tradeUrgent(tid,P(id)))continue; const a=c.ask&&c.ask[id]; if(a&&a.until>=G.day)anc+=a.m; } need+=Math.max(0,premiumV)*Math.min(.25,anc)+hn('gmday'+tid,G.day)*(lstOnly?TR_TUNE.lstDay*Math.max(1,outV):.06*Math.max(3,outV));
  /* 같은 구단과 올해 거래를 반복할수록, 상대 핵심 선수를 데려갈수록 웃돈을 요구한다 */
  if(tid!==actor){ const TPC=trPairCounts(tid,actor); /* 지금 구단이 한 거래만(이직 전 구단 거래 제외, 검수 11-08c) */ const nT=TPC.nT; const urgentOnly=get.length&&get.every(id=>tradeUrgent(tid,P(id)))&&!pk.get.length&&cash>=0, repeatedV=urgentOnly||lstOnly?0:Math.max(1.5,premiumV); const rk=bench?TR_BENCH.rep:1; if(nT){ need+=repeatedV*.25*rk*nT; parts.repV+=repeatedV*.25*rk*nT; if(repeatedV)parts.rep+=.25*rk*nT; }
    /* 리그 전체 눈치: 한 시즌에 우리가 트레이드를 많이 할수록(세 번째부터) 다른 단장들도 값을 올린다. KBO는 구단당 한 해 트레이드가 몇 건 안 된다 */
    { const nA=TPC.nA, rA=WORLD_BUILD?rk:1; if(nA>=2){ need+=repeatedV*.12*rA*(nA-1); parts.repV+=repeatedV*.12*rA*(nA-1); if(repeatedV)parts.rep+=.12*rA*(nA-1); } } /* owner 11-26 (trade spam): the per-club count is the last 365 days (was the calendar year, reset on Jan 1) and bench-only deals pay it in full (was x.25). Same for every proposing club; old rule while the world is built */
    { const RV=rivTradeAdj(tid,actor,outV,bench); if(RV){ need+=RV.v; parts.riv=RV.sc; parts.rivV=RV.v; if(RV.refuse)parts.rivNo=true; } } /* club rivalry (84e, every proposing club the same): rivals ask a premium, strong rivals refuse minor deals */
    if(HARD())need+=Math.max(1.5,outV)*.4; /* 하드 모드: 다른 단장들이 40% 더 요구한다(구단주 11-26: 25%→40%) */
    if(SOFT()&&actor===G.user)need-=Math.max(1.5,outV)*.15; /* 쉬움: 우리와의 거래만 15% 덜 요구한다. 아래 최소 이득(plainV 3%)·관문·독주 견제는 그대로라 공짜 거래는 안 된다 */
    { const S=startersOf(tid); const D=domTradeTax(t,actor,get.some(id=>S.has(id)&&!(P(id)&&P(id).aiListed)),bench); if(D.k>0&&!lstOnly){ const dv=trDomBase(premiumV,bench)*D.k*(fit?TR_TUNE.fitDom:1); need+=dv; domX={k:D.k,refuse:D.refuse,v:dv}; parts.dom=D.k; parts.domV=dv; } } /* 독주 견제(86b_dynasty): 우리가 독주 구단이면 경쟁 구단은 값을 올리고, 우승 경쟁 중인 구단은 주전을 내주지 않는다. 리빌딩 구단은 팔되 비싸게 */
    const core=trCore3(tid); if(get.some(id=>core.has(id))){ need+=Math.max(1,outV)*.2; parts.core=true; }
    { const PC=trProsCoreH(t); if(PC.size&&get.some(id=>PC.has(id))){ need+=Math.max(1,outV)*(.12+.18*aiGrowW(t)); parts.core=true; parts.pros=true; } } } /* owner 12-05: the club's core prospects are not for sale unless clearly overpaid (more so for rebuilding clubs) */
  /* 한 명의 주축을 여러 명의 B급과 바꾸지 않는다: 받는 선수 중 가장 좋은 선수가 내주는 주축의 75%는 돼야 한다 */
  { const outs=get.map(id=>tval(t,P(id),'out')).filter(x=>x>0); const ins=give.map(id=>tval(t,P(id),'in')); const topO=outs.length?Math.max(...outs):0, topI=ins.length?Math.max(...ins):0;
    if(topO>=3&&give.length>get.length&&topI<topO*.75)need+=(topO*.75-topI)*1.3; }
  /* 올해 전력: 리빌딩이 아닌 구단은 주전을 내줄 때 올해 당장 그만큼 뛸 선수를 받아야 한다(연봉이 부담스러워도 순위 싸움을 포기하지 않는다).
     없으면 고액 주전을 어린 백업 하나와 바꿔 줘서, 첫 시즌부터 연봉만 떠안으면 손쉽게 전력을 끌어올릴 수 있었다. 매물로 내놓은 선수는 예외 */
  { const sp=!!teamCtx(t).strap, reb=t.mode==='rebuild'||sp; /* owner 11-30: a cash-strapped club sells its 29+ regulars like a rebuilding one (salary relief over this year's standings) */ const k=sp?.6:planOf(t)==='win'?.9:teamCtx(t).contend?.8:reb?.6:.7; /* 우승 도전 구단은 주전(에이스)을 지명권·유망주와 바꾸지 않는다 */ const S=startersOf(t.id); const st=get.map(P).filter(q=>q&&!q.aiListed&&S.has(q.id)&&(!reb||q.age<=28)); /* 리빌딩 구단은 서른 넘은 주전은 정리하지만 젊은 주전은 지킨다 */
    if(tid!==actor){
      const cost=aiTradeVacancy(t,give,get,base.pay,theirPay,sp,actor);
      if(cost>0){
        need+=cost*(teamCtx(t).contend||aiWinLv(t)===2?1:.75);
        parts.sub=true;
      }
    }
    if(st.length){
      const nowOut=Math.max(...st.map(q=>seasonWorth(projO(q,0)+seenDelta(t,q)))); const nowIn=Math.max(0,...give.map(id=>P(id)?seasonWorth(projO(P(id),0)+seenDelta(t,P(id))):0)); if(nowIn<nowOut*k){ need+=(nowOut*k-nowIn)*1.3; parts.sub=true; }
      /* 리빌딩이 아닌 구단은 주전을 포지션 가치까지 넣어 8점 넘게 처지는 선수와 바꾸지 않는다(밸런스 조정 뒤 32세 주전 3루수 58을 20세 투수 54 하나와 바꿔 줬다, 11-16). 사용자 단장도 순위 싸움 중에는 하지 않는 거래 */
      /* 리빌딩 구단도 더 어린 선수를 받는 게 아니면 같다(22세 주전 59를 22세 48 하나와 바꿔 줬다: 고액 연봉 주전은 값이 하한에 붙어 연봉 싼 백업이 더 비싸 보였다). 차이가 클수록 더 받아야 한다 */
      const ya=Math.min(...st.map(q=>q.age)); if(!reb||!give.some(id=>P(id)&&P(id).age<ya)){ const sv=x=>ovr(x)+pvShift(x)+seenDelta(t,x); const bo=Math.max(...st.map(sv)), bi=Math.max(-99,...give.map(P).filter(Boolean).map(sv)); if(bi<bo-8){ need+=Math.max(3,outV)*(.6+.3*(bo-8-bi)); parts.sub=true; } } } }
  /* 친분·관심·매물 할인은 비슷한 거래를 기울게 할 뿐이다: 내주는 가치의 10%를 넘게 손해 보는 거래는 하지 않는다(매물로 내놓은 선수는 예외).
     예전에는 친분이 높으면 손해 폭이 2~3을 넘어도 받아 줘서, 백업끼리 바꾸는 작은 거래를 여러 번 하면 공짜로 전력이 올라갔다 */
  if(plainV>0)need=bench?Math.max(need,plainV*(mid?TR_TUNE.midMargin:TR_BENCH.margin),mid?TR_TUNE.midMin:TR_BENCH.min):Math.max(need,plainV*.03); /* 공략 방지: 매물이 아니면 내주는 값의 3%(비주전 거래는 1.5%, 그래도 최소 0.15)는 더 받아야 한다(예전 -10%까지 손해 감수) */
  if(tid!==actor){ let fv=0, fl=0; for(const id of get){ const q=P(id), lv=tradeFaceLv(q,tid); if(!lv)continue; fl=Math.max(fl,lv); fv+=Math.max(1.5,seasonWorth(projO(q,0)+seenDelta(t,q)))*(lv>=2?.5:.25); } if(fv>0){ need+=fv; parts.face=fl; parts.faceV=fv; } }
  if(tid!==actor){ let sv=0, sl=0, sb=0, sn=''; for(const id of get){ const q=P(id), lv=tradeStarLv(q,tid); if(!lv)continue; const o=outL.find(x=>x.p===q), v=tradeStarPrem(t,q,o?o.v:0), shut=tradeStarShut(q,t); if(!(v>0)&&!shut)continue; if(shut&&!parts.starNo){ parts.starNo=true; sn=q.name; sl=Math.max(sl,lv); } sv+=v; if(!parts.starNo&&(lv>sl||lv===sl&&v>sb)){ sl=lv; sb=v; sn=q.name; } } if(sv>0){ need+=sv; parts.starV=sv; } if(sn){ parts.star=sl; parts.starN=sn; } } /* 12-18: a club star (16b tradeStarLv) is not sold at the ordinary price: about 1.7x (lv 1) or 2.2x (lv 2) of his value, less for a realistic exit (tradeStarK). After the listing/margin rules like the face cost */
  const pkLim=pkDealWhy(pk), pkGate=pkLim||(tid!==actor?pkGateWhy(t,pk.get,give):''); if(pkGate)parts.pkGate=true; /* cafe 12-12: 장수 한도(pkLim)와 상위 순번 관문을 화면에서 구분한다 */ /* 상위 5순번 지명권 관문: 값 비교 전에(소유자 11-18, 96_pick_trade) */
  const gain=inV-outV; const ok=!pkGate&&gain>=need&&!(domX&&domX.refuse)&&!(capT&&capT.hard)&&!parts.rivNo&&!parts.starNo; /* 12-18: a star his club will not discuss this season (16b tradeStarShut) */ /* 견제 집계는 실제 제출한 제안에만 남긴다(tradeEvalLog). */
  return {gain,need,ok,theirN,theirN0:base.n,theirPay,capT,inV,outV,hit,cashV,cashCap,cashFull,cashUse,parts,...(domX?{dom:domX}:{}),...(pkGate?{pkGate}:{}),...(pkLim?{pkLim:true}:{})};
}
/* FA 신청을 앞둔 선수: 시즌 결산 뒤 FA 공시(스토브리그 시작) 전까지는 트레이드할 수 없다. 데려가도 곧 FA로 나가는 선수를 지명권·유망주와 바꾸던 허점(커뮤니티 11-12) */
let _faLk={k:null,s:null};
/* FA로 계약한 선수는 다음 시즌 개막 전까지 트레이드할 수 없다(계약금 크게·연봉 작게 맺고 바로 넘기는 세탁 방지, 공략 방지). 우리·AI 같은 규칙 */
function faSignLock(p){ const y=p&&p.faTrY; if(y==null||p.team==null)return false; return G.year<y||(G.year===y&&!!G.cal&&G.day<G.cal.open); }
function faLock(p){ if(faSignLock(p))return true; if(!p||p.team==null||p.foreign||!(G.last&&G.last.y>=G.year)||G.rolled===G.year)return false; /* 한 선수만 현재 계약으로 확인한다. 날짜만 같은 다른 저장이나 당일 연장 합의가 잠금을 공유하지 않는다. */ const k=G.year+':'+G.day; let locked=false; try{ locked=faUpcoming(p).some(x=>x.why!=='svc'||x.sure); }catch(e){} _faLk={k,g:G,s:new Set(locked?[p.id]:[])}; return locked; }
function faLockMsg(ids){ { const S=ids.map(id=>G.players[id]).filter(faSignLock); if(S.length)return `${S.map(p=>p.name).join(', ')}: FA로 계약한 선수는 다음 시즌 개막 전까지 트레이드할 수 없습니다.`; } const L=ids.map(id=>G.players[id]).filter(faLock); return L.length?`${L.map(p=>p.name).join(', ')}: FA 신청을 앞둔 선수는 FA 공시(스토브리그 시작) 전까지 트레이드할 수 없습니다.`:''; }
/* 상대가 상한 때문에 연봉을 못 받는 이유(절대 한도·긴축) */
function aiCapMsg(t,c){ return `${tfull(t)} 단장: ${c.tight?'모기업이 지갑을 닫아 상한을 넘겨 가며 연봉을 받을 수는 없습니다.':`이 거래로 저희 상위 40명 연봉이 ${money(c.pay)}이 돼 구단주가 허락하는 한도(${money(c.lim)})를 넘습니다.`} 연봉이 적은 선수로 바꾸거나 저희 쪽 연봉을 함께 받아 가 주십시오.`; }
/* 상대 단장이 얹어 달라고 부를 수 있는 우리 선수(역제안 공통, 커뮤니티 점검 11-17): proposeTrade가 막는 선수(소속·외국인·육성·부상·거부권·FA 잠금·입단 전)는 빼고,
   상대가 거의 값을 치지 않는 선수(TRADE_ADD_MIN 이하)도 뺀다. 예전에는 값 0짜리 선수를 얹으라고 해 따라 해도 한 번도 성사되지 않았다 */
const TRADE_ADD_MIN=.5;
function tradeAddable(tid,give,p){ return !!p&&postOpenToTrade(p)&&!give.includes(p.id)&&tradeEligible(p,{tid:G.user,ntc:tid}); }
/* QC 12-18: why our player cannot be offered at all, by the same per-player rules a submitted proposal runs (TRADE_RULES.user: re-trade hold, second-draft duty, FA lock, foreign) plus a no-trade clause. '' = may be offered */
function marketWhy(pid){ const p=G.players[pid]; if(!p||p.team!==G.user)return '우리 구단 선수가 아닙니다.'; const d={from:G.user,to:null,give:[pid],get:[]}, x={cash:0};
  for(const k of ['recent','sd2','faLock','foreign']){ const r=TRADE_RULE[k](d,{path:'user'},x); if(r&&!r.ok)return r.msg; }
  return hasNtc(p)?`${p.name}: 트레이드 거부권이 있어 동의 없이 보낼 수 없습니다.`:''; }
/* 상대가 낸 역제안을 그대로 수락하면 proposeTrade의 모든 검사(FA 잠금·소속·거부권·외국인·현금·지명권·간격·구단주·연봉 상한·로스터)를 통과하고 받아들여지는지 */
function tradeCtrOk(tid,c){ const give=c.give||[], get=c.get||[], cash=Math.round(c.cash||0), pk=pkNorm(c.pk);
  if(!tradePreflight(tid,give,get,cash,pk,false,false,false).ok)return false; /* 역제안은 그대로 받으면 성사돼야 하므로 거부권 선수는 동의가 이미 있어야 한다 */
  const e=evalTrade(tid,give,get,cash,pk); if(!(e.ok&&tradeSizeOk(e)))return false; /* 값 판정을 먼저(구단주 검사는 예산을 다시 계산해 무겁다) */
  const oc=tradeOwnerCheck(give,get,cash); if(oc&&!oc.ok)return false; const cc=tradeCapCheck(give,get); return !(cc&&!cc.ok); }

/* 실제 제출·추천·역제안이 공유하는 자격 검사. 예산 승인은 값 판정 뒤 검사할 수 있다. */
function tradePreflight(tid,give,get,cash,pk,budget=true,ysMine=false,ntcAsk=true){ cash=Math.round(cash||0); pk=pkNorm(pk); return tradeLegal({from:G.user,to:tid,give,get,cash,pk},{path:'user',budget,ysMine,ntcAsk}); } /* 검사 목록·문구는 16b_trade_rules(TRADE_RULES.user) */
/* 조회 때가 아닌 실제 협상 제출 때만 견제로 바뀐 결과를 집계한다. */
function tradeEvalLog(tid,get,e){ if(!e||!e.dom||tid===G.user||!get.length)return; const k=G.user+':'+tid+':'+get.join(','); if(e.dom.refuse&&e.gain>=e.need)domLog('ref',k); else if(!e.ok&&e.gain>=e.need-e.dom.v)domLog('over',k); }
/* 한 번 협상에서 역제안을 주고받는 횟수: 이만큼 오가면 상대 단장이 협상을 접는다(강경파는 2번) */
const TRADE_ROUNDS=3;
/* owner 11-26 (cafe: trade spam): deals WE propose are capped per calendar season by difficulty (hard 6, normal 8, easy none).
   Not counted: urgent-sale (급매) deals that only take the other club's urgent players, and AI offers we accept. Old saves' records have no own flag, so the count starts fresh */
function tradeOwnMax(){ return HARD()?6:Infinity; } /* owner 11-26 (cafe 449): forced limits are hard-only; old: easy unlimited, normal 8, hard 6 */
function tradeOwnN(){ return (G.trades||[]).filter(x=>x&&x.own&&x.y===G.year&&(x.me??G.user)===G.user).length; }
function tradeOwnFree(tid,get,cash,pk){ return !!(get&&get.length&&get.every(id=>tradeUrgent(tid,G.players[id]))&&(cash||0)>=0&&!pkNorm(pk).get.length); }
function tradeOwnBlock(tid,get,cash,pk){ if(G.unemp||tradeOwnFree(tid,get,cash,pk))return ''; const m=tradeOwnMax(), n=tradeOwnN(); return n>=m?`이번 시즌 직접 제안한 트레이드 ${n}건으로 한도(${m}건, 난이도 ${HARD()?'어려움':'보통'})를 채웠습니다. 급매 매물 거래와 다른 구단이 먼저 걸어 온 제안은 계속 받을 수 있습니다. 내년 1월 1일에 다시 열립니다.`:''; }
function proposeTrade(tid,give,get,cash,pk,opt){ { const w=proRoleWhy(); if(w)return {ok:false,msg:w}; } /* audit 12-13: user-only */
  if(G.unemp)return {ok:false,msg:'맡은 프로 구단이 없어 트레이드를 할 수 없습니다.'}; /* cafe 12-13 */
  const t=team(tid); cash=Math.round(cash||0); pk=pkNorm(pk);
  const valid=tradePreflight(tid,give,get,cash,pk,true,!!(opt&&opt.ysRoom)); if(!valid.ok)return valid; const {oc0,cc0}=valid; /* opt.ysRoom: 단장이 확인한 우리 육성선수 정리(ysRoomPlan)를 성사될 때 함께 한다 */
  const gmn=`${tfull(t)} ${gmOf(tid).name} 단장`; const nt=negTurn(tid); const ni=negInfo(tid); const sig=tsig(give,get,cash)+pkSig(pk);
  const isCtr=!!(nt.ctr&&nt.ctr[sig]!=null&&nt.ctr[sig]<=G.day&&G.day-nt.ctr[sig]<=7); /* 상대가 직접 낸 역제안·보완안은 일주일 동안 횟수·중복 제한 없이 받는다 */
  if(!isCtr&&nt.seen[sig]!=null)return {ok:false,msg:`${gmn}: 그 안은 ${dsh(nt.seen[sig])}에 이미 답을 드렸습니다. 조건을 바꿔서 오시죠.`,dup:true};
  { const ob=tradeOwnBlock(tid,get,cash,pk); if(ob)return {ok:false,msg:ob,ownCap:true}; }
  if(!isCtr&&!ni.left)return {ok:false,msg:`${gmn}: 이번 달은 더 시간을 내기 어렵습니다. ${ni.next}에 다시 연락 주십시오.${ni.free?'':' (우리와 맞대결하는 기간에는 경기장에서 따로 만날 수 있습니다)'}`,closed:true};
  for(const id of get){ const q=G.players[id]; if(q&&q.team===tid&&ntcFor(q,G.user)&&!ntcAskAI(q,G.user))return {ok:false,ntcNo:q.id,msg:`${gmn}: ${q.name} 선수가 트레이드 거부권을 행사했습니다. ${tshort(G.user)}행에 동의하지 않습니다(30일 뒤 다시 물을 수 있습니다).`}; } /* 상대 거부권 선수: AI 구단끼리와 같은 동의 절차·확률(ntcAskAI, 따로 된 난수) */
  for(const id of give)traitObserve(G.players[id],tid,'trade');
  for(const id of get)traitObserve(G.players[id],G.user,'trade');
  const e=evalTrade(tid,give,get,cash,pk);
  if(!tradeSizeOk(e))return {ok:false,msg:e.theirN>ROSTER_MAX?`${tfull(t)} 로스터가 ${ROSTER_MAX}명을 넘게 됩니다(지금 ${e.theirN0}명 → ${e.theirN}명). 받을 선수를 늘리거나 보낼 선수를 줄여 주세요.`:`${tfull(t)} 로스터가 ${ROSTER_MIN}명 아래로 내려갑니다(지금 ${e.theirN0}명 → ${e.theirN}명).`};
  if(e.capT&&e.capT.hard)return {ok:false,cap:true,msg:aiCapMsg(t,e.capT)};
  if(e.pkGate)return {ok:false,gate:true,msg:`${gmn}: ${e.pkGate}${aiQ(tid,'no')}`}; /* 상위 지명권 관문: 친분을 깎지 않고 역제안도 하지 않는다 */
  if(isCtr&&!e.ok&&!(e.dom&&e.dom.refuse)&&!(e.capT&&e.capT.hard)&&e.gain>=e.need-Math.max(1.5,e.outV)*.15)e.ok=true; /* 자기가 낸 조건을 맞춰 오면 그날그날 기분(일일 변동)으로 뒤집지 않는다(커뮤니티 피드백 11-07) */
  tradeEvalLog(tid,get,e);
  // Only an evaluated proposal can go public. Do not turn preflight failures into rumors.
  const lead=galDeskAttempt(tid,give,get);
  if(e.ok){ const ysTx=ysRoomTxt(valid.ysTh); ysRoomApply(valid.ysMe); ysRoomApply(valid.ysTh); /* 받는 쪽 육성선수 자리(카페 11-25): 성사될 때만, 선수를 옮기기 전에 */ const mv=mgrTradeView(tid,give,get); const grade=tradeGrade(tid,give,get,cash,pk); const snap=tradeSnap([...give,...get]);
    give.forEach(id=>{ tradeTerms(G.players[id],tid); G.players[id].team=tid; story(G.players[id],`트레이드로 ${tname(tid)} 이적`,'move'); }); get.forEach(id=>{ tradeTerms(G.players[id],G.user); G.players[id].team=G.user; story(G.players[id],`트레이드로 ${tname(G.user)} 이적`,'move'); }); try{ leaveSweep(); }catch(e){} /* 보낸 선수에게 붙인 우리 구단 약속·명단 표시 정리 */
    for(const k in G.lineup) if(give.includes(G.lineup[k]))delete G.lineup[k];
    const diff=sum(get.map(id=>trueVal(G.players[id])))-sum(give.map(id=>trueVal(G.players[id])))-cashVal(t,cash)+cashCost(t,cash); /* 상대가 받은·준 현금도 손익에(검수 11-08b) */
    try{ frBacklash(give); }catch(e){}
    /* 선수별 양 구단 연대기는 아래 mvLog가 공통으로 남긴다. */
    G.trades.push({y:G.year,d:G.day,with:tid,gw:(team(tid).gm||{}).id,give:give.map(id=>G.players[id].name),get:get.map(id=>G.players[id].name),diff,revealed:false,gi:[...get],go:[...give],snap,grade,me:G.user,own:tradeOwnFree(tid,get,cash,pk)?0:1,...(cash?{cash}:{})}); /* me: 거래한 우리 구단(이직 뒤 시즌 평가 구분) */
    nt.chain=null; t.rel=clamp(t.rel+2,0,100); prTrade(give,get,tid); const tr=mvTr(), trNote=mvTradeNote(G.user,tid,cash,pk); give.forEach(id=>mvLog('트레이드',G.players[id],G.user,tid,trNote,0,tr)); try{ if(give.some(id=>ovr(G.players[id])>=55))ivRequest('trade',{}); }catch(e){} get.forEach(id=>mvLog('트레이드',G.players[id],tid,G.user,trNote,0,tr));
    if(cash>0)tradeCashPay(G.user,tid,cash); else if(cash<0)tradeCashPay(tid,G.user,-cash); /* 트레이드로 받은 현금은 보상금·양도금과 따로(검수 11-08d) */
    const pkT=(L,s)=>L.length?`${s}${L.map(pkName).join(', ')}`:''; const pkG=pkT(pk.give,' + 지명권 '), pkR=pkT(pk.get,' + 지명권 '); pkMove(pk,tid); if(pkG||pkR){ const T=G.trades[G.trades.length-1]; T.pk={give:pk.give.map(pkName),get:pk.get.map(pkName)}; T.pkk={y:pk.y,give:[...pk.give],get:[...pk.get]}; /* 실제 지명 선수를 찾는 열쇠(검수 11-09w) */ wire('트레이드',`${tshort(G.user)}·${tshort(tid)} 트레이드로 신인 지명권 이동: ${[...pk.give.map(k=>pkName(k)+' → '+tshort(tid)),...pk.get.map(k=>pkName(k)+' → '+tshort(G.user))].join(', ')}`,{tid}); }
    addLog(`${tname(tid)}와(과) 트레이드: ${give.map(id=>G.players[id].name).join(', ')||'없음'}${cash>0?` + 현금 ${money(cash)}`:''}${pkG} ↔ ${get.map(id=>G.players[id].name).join(', ')||'없음'}${cash<0?` + 현금 ${money(-cash)}`:''}${pkR}`);
    if(cc0&&cc0.ok)capOwnerOk(cc0,`${tname(tid)}와(과) 트레이드`);
    if(oc0&&oc0.ok&&oc0.over>0)tradeOwnerOk(oc0); /* 승인 판정은 거래 전 한 번으로(검수 11-06: 거래 뒤 다시 계산하면 승인 대상이 사라져 신뢰 차감이 빠짐) */
    offerDropMoved([...give,...get]); offerDropCool(); /* 직접 거래로 옮긴 선수가 걸린 받은 제안·메일은 닫는다(검수 11-08c) */ mgrTradeApply(mv); churnCheck(); mpickTraded(give); return {ok:true,grade,msg:`${gmn}이 제안을 받아들였습니다.${ysTx?` ${ysTx}`:''}${e.capT?` 상한을 넘겨 경쟁균형세 약 ${money(e.capT.tax)}를 감수합니다.`:''}${aiQ(tid,'yes')}${mv&&mv.r?` ${mv.r>0?'감독은 반깁니다':'감독은 못마땅해합니다'}.`:''}`};
  }
  const gap=e.need-e.gain; if(!isCtr)nt.neg++; /* 맞대결 기간도 횟수를 센다(그 기간은 한도 +2, negInfo) */ nt.seen[sig]=G.day; nt.ask=nt.ask||{}; for(const id of get){ if(tradeUrgent(tid,G.players[id]))continue; const a=nt.ask[id]||{m:0,until:0}; a.m=Math.min(.25,(a.until>=G.day?a.m:0)+.04); a.until=G.day+7; nt.ask[id]=a; }
  for(const id of give){ const q=G.players[id]; if(q&&R()<.12){ q.mor=clamp((q.mor??60)-4,0,100); if(R()<.5)wire('루머',`${q.name}, ${tfull(t)}와(과) 트레이드 대상으로 거론됐다는 소문`,{ref:q.id}); } } if(gmTrait(tid)==='hard'&&nt.neg>=3)t.rel=clamp(t.rel-1,0,100);
  if(e.parts&&e.parts.starNo){ galDeskReply(lead,'pass'); return {ok:false,msg:`${gmn}: ${tradeStarWhy(e.parts.starN)}이번 시즌에는 트레이드 대상으로 보지 않습니다.${aiQ(tid,'no')}`}; } /* 12-18 (16b tradeStarShut): no counter offer, no price helps */
  if(e.dom&&e.dom.refuse&&e.gain>=e.need){ galDeskReply(lead,'pass'); return {ok:false,msg:`${gmn}: 우승 경쟁팀을 도와줄 수는 없습니다. 주전은 시즌이 끝날 때까지 내주지 않겠습니다.${aiQ(tid,'no')}`}; }
  const why=((e.parts&&e.parts.starN?tradeStarWhy(e.parts.starN):'')+(e.dom&&e.dom.k>=.12?'선두를 달리는 팀에 전력을 보태 주는 거래라 값을 더 받아야겠습니다. ':'')+(e.capT?`이 연봉을 받으면 상한을 넘겨 경쟁균형세(약 ${money(e.capT.tax)})를 내야 해 그만큼 더 받아야 합니다. `:'')+tradeWhyNot(t,give,get,pk)+' '+tradeGapNote(e)).trim();
  if(gap>9){ galDeskReply(lead,'pass'); t.rel=clamp(t.rel-2,0,100); return {ok:false,msg:`${gmn}: 진지한 제안으로 보기 어렵습니다.${why?` ${why}`:''}${aiQ(tid,'no')} (친분 조금 하락)`}; }
  /* 상대 단장이 조건을 고쳐 다시 제안한다(사용자 11-17: 우리만 끌고 가지 않게). 한 협상에서 몇 번 오가면 접는다 */
  const ch=nt.chain&&G.day-nt.chain.d<=7?nt.chain.n:0; if(ch>=(gmTrait(tid)==='hard'?TRADE_ROUNDS-1:TRADE_ROUNDS)){ nt.chain=null; galDeskReply(lead,'drop'); return {ok:false,ended:true,msg:`${gmn}: 이 정도면 어렵겠습니다. 이번 건은 여기서 접고 다음에 다시 이야기하시죠.${why?` ${why}`:''}${aiQ(tid,'no')}`}; }
  const co=counterOffer(tid,give,get,cash,pk); nt.ctr=nt.ctr||{}; for(const k in nt.ctr)if(!Number.isFinite(nt.ctr[k])||nt.ctr[k]>G.day||G.day-nt.ctr[k]>7)delete nt.ctr[k]; for(const c of co)nt.ctr[tsig(c.give,c.get,c.cash||0)+pkSig(c.pk)]=G.day; /* 상대가 낸 조건 그대로면 7일 동안 받는다(isCtr) */
  galDeskReply(lead,co.length?'counter':'pass');
  if(co.length){ nt.chain={d:G.day,n:ch+1}; return {ok:false,msg:`${gmn}: 이대로는 어렵습니다.${why?` ${why}`:''} 저희 조건은 이렇습니다.${aiQ(tid,'short')}`,counters:co}; }
  return {ok:false,msg:`${gmn}: 조금 부족합니다.${why?` ${why}`:''} 저희가 맞춰 드릴 안이 마땅치 않습니다. 받는 선수를 바꾸거나 줄여 주세요.${aiQ(tid,'short')}`};
}


/* 거절 때 값 계산 요약(피드백 11-18): 상대 눈에 필요한 값(내주는 값+요구치)과 제시한 값(현금 포함), 붙은 웃돈.
   웃돈은 실제로 붙은 값으로 보여 준다: 독주 견제·반복 거래는 내주는 값이 1.5보다 작아도 1.5를 기준으로 붙어서, 비율(+8%)만 보이면 값 0.4짜리 백업에 실제로는 30% 넘게 붙는 걸 알 수 없었다(피드백 11-18 2차).
   현금이 한도(내주는 값의 22%, 최소 1.5 기준)를 넘었으면 얼마부터는 더 얹어도 그대로인지 알려 준다(30억을 붙여도 안 움직였다) */
function tradeGapNote(e){ if(!e||!Number.isFinite(e.inV)||!Number.isFinite(e.outV))return ''; if(e.parts&&e.parts.rivNo)return '라이벌 구단이라 주전급이 오가지 않는 작은 거래는 하지 않습니다.'; if(e.parts&&e.parts.starNo)return tradeStarWhy(e.parts.starN||'')+'이번 시즌에는 트레이드 대상으로 보지 않습니다.'; const P=e.parts||{}, s=[], pc=x=>Math.max(1,Math.round(x*100)), vf=x=>x<1?x.toFixed(2):x.toFixed(1);
  if(P.dom>=.005)s.push(P.domV>0?`독주 견제 +${vf(P.domV)}`:`독주 견제 +${pc(P.dom)}%`); if(P.rep>=.005)s.push(P.repV>0?`반복 거래 +${vf(P.repV)}`:`반복 거래 +${pc(P.rep)}%`); if(P.core)s.push('핵심 선수 +20%'); if(P.sub)s.push('주전 대체 요구'); if(P.rivV>0)s.push(`라이벌 구단 +${vf(P.rivV)}`); if(P.faceV>0)s.push(`팬 반발 +${vf(P.faceV)}`); if(P.starV>0)s.push(`간판 선수 +${vf(P.starV)}`);
  const cs=e.cashFull?` 현금은 이 거래에서 ${money(Math.max(10,e.cashUse||0))}어치(값 ${vf(e.cashCap)})까지만 칩니다. 더 얹어도 달라지지 않으니 선수를 바꾸거나 더해 주세요.`:'';
  const rq=Math.max(0,e.outV+e.need), dg=rq.toFixed(1)===e.inV.toFixed(1)?2:1; /* 반올림하면 같아 보이는데 거절이면 한 자리 더(1.1 대 1.1로 보여 '거의 됐다'고 오해) */
  const fill=rq>0?Math.round(clamp(e.inV/rq,0,1)*100):100, tip=fill<30?'주전급 선수가 들어가야 합니다':fill<70?'백업급 선수나 상위 지명권을 더해 주세요':'유망주나 하위 지명권을 조금 더 얹으면 됩니다'; /* Codex review 12-02: raw values read as internal numbers; lead with how far off and what to add */
  return `저희 기준의 ${fill}%만 채웠습니다. ${tip}. (필요한 값 ${rq.toFixed(dg)}, 제시하신 값 ${e.inV.toFixed(dg)}${s.length?` · ${s.join(', ')}${P.bench?', 비주전 거래라 웃돈 감면':''}${P.mid?', 중간급 거래라 요구치 할인':''}${P.fit?', 빈 자리를 메우는 선수라 요구치 할인':''}`:''})${cs}`; }
/* 거절 이유를 한마디로: 상대 구단 사정(리빌딩·우승 경쟁·연봉)과 맞지 않는 선수를 내밀 때 */
function tradeWhyNot(t,give,get,pk){ const P=id=>G.players[id]; const g=give.map(P).filter(Boolean), o=get.map(P).filter(Boolean); const pl=planOf(t); const npk=pk&&pk.give?pk.give.length:0;
  if(!g.length)return pl==='win'&&npk?'저희는 올해 우승을 보고 있습니다. 지명권보다 당장 1군에서 뛸 선수가 필요합니다.':'';
  const ag=sum(g.map(p=>p.age))/g.length, gs=sum(g.map(p=>p.sal)), os=sum(o.map(p=>p.sal)); const ctx=teamCtx(t);
  /* 운영 전략이 드러나는 답: 사용자가 그 구단이 무엇을 모으는지 알 수 있는 길 */
  if(pl==='build'&&(ag>=28||g.every(p=>p.age>=27)))return '저희는 몇 년 뒤를 보고 팀을 짓는 중입니다. 서른 가까운 선수보다 신인 지명권이나 어린 선수를 원합니다.';
  if(pl==='tight'&&gs>os+100)return '지금은 모기업이 지갑을 닫았습니다. 연봉이 늘어나는 거래는 어렵고, 연봉이 적은 어린 선수라면 이야기해 볼 수 있습니다.';
  if(pl==='win'&&o.some(p=>startersOf(t.id).has(p.id))&&g.every(p=>p.age<=24&&ovr(p)<52))return '저희는 올해 우승을 보고 있습니다. 유망주나 지명권을 받고 주전을 내줄 수는 없습니다. 당장 1군에서 뛸 선수를 주십시오.';
  if(pl==='next'&&ag>=32)return '저희는 내년에 승부를 걸 생각입니다. 서른을 넘긴 선수보다 20대 후반 주전감을 찾고 있습니다.';
  if(t.mode==='rebuild'&&(ag>=29||gs>os*1.3+100))return '저희는 리빌딩 중이라 나이 많고 연봉 큰 선수는 부담입니다. 젊은 선수를 원합니다.';
  if(ctx.contend&&g.every(p=>ovr(p)<ovr(o[0]||p)-3))return '저희는 지금 순위 싸움 중이라 당장 뛸 선수가 필요합니다.';
  if(gs>os+300&&(t.owner==='profit'||capPayAs(t.id,give,get)>capOf(G.year)*.95))return `연봉을 ${money(gs-os)} 더 떠안는 건 어렵습니다.`;
  { const bad=g.find(medRisky); if(bad)return `메디컬 검진에서 ${bad.name}의 몸 상태가 걸렸습니다. ${injDays2(bad)>=60?`최근 2년 동안 ${injDays2(bad)}일을 부상으로 빠졌습니다.`:'부상 위험이 크다는 소견입니다.'}${injGlass(bad).lv>=2?' '+injGlassTxt(bad):''}`; }
  if(o.some(p=>p.aiListed&&p.aiWhy==='room')&&g.every(p=>p.age>=26))return '저희가 내놓은 건 자리가 없는 유망주라, 받는 쪽도 앞으로 클 선수였으면 합니다.';
  return ''; }
