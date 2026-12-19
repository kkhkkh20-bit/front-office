/* ===== 연봉 ===== */
function perfOf(h,isP){
  if(!h)return null;
  if(isP){ if(h.outs<75)return null; return clamp(35+(6.2-pRate(h).era)/3.2*33,20,80); }
  if(h.pa<120)return null; return clamp(35+(bRate(h).ops-.55)/.35*30,20,80);
}
function perfOvr(p,n){
  const ys=[...new Set(p.hist.filter(h=>h.src!=='import'&&h.lvl==='1군').map(h=>h.y))].slice(-n);
  /* 표본이 적은 시즌은 능력치 쪽으로 당긴다: 투수 이닝/(이닝+60), 타자 타석/(타석+250) */
  const vals=ys.map(y=>{ const h=seasonCounts(p,y,'1군'); const v=perfOf(h,p.isP); if(v==null)return null; const w=p.isP?h.outs/(h.outs+180):h.pa/(h.pa+250); return v*w+ovr(p)*(1-w); }).filter(v=>v!=null);
  if(!vals.length)return null; if(vals.length===1)return vals[0];
  const w=vals.map((_,i)=>i+1); return sum(vals.map((v,i)=>v*w[i]))/sum(w);
}
/* 감액 한도(제보 11-17 다년 감액): 보류 선수 연봉은 한 번에 2억 이상 40%, 1억~2억 30%, 1억 미만 25%까지만 깎는다(KBO 규약 연봉 감액 제한, 확인 필요).
   비FA 다년계약은 따로 extFloor(지금 연봉 × 보장 기간 할인, 카페 11-21)이고, 하락세 베테랑만 이 한도를 쓴다. FA·다년계약이 끝나는 선수(salReset·FA 계약 중)와 외국인은 시장가로 다시 매기므로 한도가 없다.
   연봉 협상(newSalary 산정안 하한·salAccepts·마감 확정), 비FA 다년계약(요구·판정·역제안), AI 구단 다년계약이 모두 이 함수를 쓴다 */
function salCutRate(sal){ return sal>=200?.4:sal>=100?.3:.25; }
function salCutFloor(p,multi){ if(!p||p.foreign||p.faC||salReset(p))return 0; return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(p.sal*(1-salCutRate(p.sal)))); } /* multi(다년계약): 하락세 베테랑의 다년 하한(extFloor) */
function newSalary(p){ return vetRenewLimit(p,newSalaryBase(p)); }
function newSalaryBase(p){
  const pf=perfOvr(p,2); const base=(pf==null?ovr(p):pf)+(p.foreign?0:pvShift(p)); /* 국내 선수 연봉은 포지션 가치까지 */
  if(p.foreign&&p.kept&&p.kept.y===G.year)return p.kept.sal;
  if(p.foreign){ if(p.foreign==='아시아')return round5(clamp(100+(base-44)*16,p.sal*.8,p.sal+10*USD)); /* 지난 시즌 WAR이 좋으면 능력 기준 금액보다 더 달라고 한다(사용자 11-11: WAR 2~4 용병이 동결·삭감 수준을 요구).
     현재 연봉 대비 최소 인상률: WAR 2 +4%, 3 +12%, 4 +20%, 5 이상 +28~35%. WAR 4 이상은 인상 상한을 1.3배에서 1.4배로 */
    const wy=(G.contract&&G.contract.y)??(period()==='pre'?G.year-1:G.year); let w=0; try{ const h=seasonTotal(p,wy,'1군'); w=h?warOf(h,p):0; }catch(e){}
    const up=Math.max(p.sal,Math.min(p.sal*(w>=4?1.4:1.3),200*USD)), fl=w>=1.5?p.sal*(1+clamp((w-1.5)*.08,0,.35)):0;
    return round5(clamp(Math.max((700+(base-46)*70)*fEcoK(),Math.min(fl,up)),p.sal*.7,up)); }
  /* FA 전에는 보류권 때문에 시장가보다 훨씬 낮다(NONFA_F). 실제 KBO: 3년차 필승조 평균자책점 1점대 → 1억2천, 첫 주전 시즌 → 1억 안팎,
     4년차 MVP급 → 5억이 최고 기록. 연차별 상한(PRE_CAP)은 그 최고 기록 수준이다 */
  /* FA 자격이 있어도 신청하지 않고 남은 선수는 여전히 보류 선수다: 인상 50% 이내, 7억 상한 */
  const skip=p.svc>=faSvc(p)&&!p.faC&&!p.ext;
  const f=nonFaF(p,skip);
  /* FA·다년계약이 끝난 뒤 첫 연봉은 계약 연봉이 아니라 지금 시장가(성적·나이, faAsk)로 다시 매긴다. 올리지는 않는다(실제 FA 종료 뒤 84% 삭감 사례가 있다) */
  if(salReset(p))return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.min(p.sal,faAsk(p).annual))));
  /* 삭감 폭: 감액 한도(salCutFloor, 연봉 협상·비FA 다년계약·AI 같은 함수) */
  const lo=salCutFloor(p);
  /* 올해 1군 표본이 적으면(120타석·25이닝 미만) 시장가가 아니라 올해 기여로 소폭만 움직인다 */
  const h=seasonTotal(p,G.year,'1군'); const enough=h&&(p.isP?h.outs>=75:h.pa>=120); const war=h?warOf(h,p):0;
  if(!enough){ const fu=seasonTotal(p,G.year,'퓨처스'); const fw=fu?warOf(fu,p):0; const s1=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),clamp(p.sal*(1+clamp(war*.15+fw*.05,-.1,.15)),lo,p.sal*1.15))));
    /* cafe 12-06 (인스타그램): an aging bench veteran on an old big salary is offered his current value, not 90% of the old deal (cut limit still holds) */ if(p.age>=32&&war<=0&&fw<1){ const mv=round5(marketSal(ovr(p)+pvShift(p))*f); if(mv<s1)return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),lo,mv))); } return s1; }
  /* 인상 폭 상한은 올해 WAR로 정한다: WAR 0 이하 동결, 0.5면 +20%, 1이면 +40%, 3이면 +120%, 5 이상이면 +190% */
  const up=war<=0?1.0:1+clamp(war*.4,.03,1.9);
  /* 잘한 선수는 깎지 않고 올려 준다: WAR 3 이상 +15% 이상, 2 이상 +8% 이상, 1 이상 동결 이상, 0 이상 최대 -15% */
  const lo2=war>=3?p.sal*1.15:war>=2?p.sal*1.08:war>=1?p.sal:war>=0&&p.age<32?p.sal*.85:lo; /* cafe 12-06: a declining veteran (32+, WAR under 1) can be cut to the league limit when his value fell */
  const v=round5(clamp(marketSal(base)*f,Math.max(lo,lo2),Math.max(p.sal*up,lo2))*(war>=1?domPrem(p.team,p):1)); /* 우승 프리미엄: 독주 구단에서 잘한 선수는 더 오른다 */
  if(skip)return round5(Math.min(v,Math.max(p.sal,Math.min(700,p.sal*1.5))));
  return p.svc<faSvc(p)&&!p.faC?Math.min(v,Math.max(p.sal,preCap(p))):v;
}
/* 보류권 선수 연봉 상한(다음 시즌 기준). FA 전에는 5억을 넘기 어렵다(4년차 5억이 최고 수준). 마지막 해만 6~7억까지 */
const PRE_CAP=[30,80,150,300,400,500,600,700];
/* 예비 FA: 다음 시즌을 마치면 FA 자격을 얻는 보류권 선수 */
/* FA·다년계약이 이번 겨울 끝난 보류 선수(카페 11-09c: 30억 FA가 끝나도 27억으로 남았다). 예전 저장본은 FA 이력(lastFA)으로 한 번 인정 */
function salReset(p){ if(!p||p.foreign||p.faC||p.ext)return false; const y=G.contract&&!G.contract.done&&G.contract.y!=null?G.contract.y:G.year; return p.ctEnd===y; }
function preFA(p){ return !!p&&!p.foreign&&!p.faC&&!p.ext&&(p.svc||0)===faSvc(p)-1; }
/* 예비 FA 프리미엄: 실제 KBO 구단들은 FA를 앞둔 핵심 선수의 마지막 보류 시즌 연봉을 크게 올린다.
   잡고 싶다는 신호이기도 하고, 떠나면 받는 보상금(직전 연봉의 150~300%)을 키워 다른 구단이 쉽게 데려가지 못하게 하려는 계산이다
   (2015년 1.7억→4억, 2.35억→4억 사례 등). 연차 상한(7억)은 넘지 않는다 */
function preFAPremium(p,base){ return vetRenewLimit(p,round5(Math.max(base,Math.min(preCap(p),Math.max(base*1.5,p.sal*1.3))))); }
/* 보류권 연봉 비율: 시장가(marketSal) 대비. 3년 미만 18%, 6년 미만 30%, FA 직전 42%, FA 미신청 잔류 55% */
const NONFA_F=[.16,.21,.34,.5];
function nonFaF(p,skip){ if(p.faC||p.ext)return 1; if(skip)return NONFA_F[3]; return p.svc<3?NONFA_F[0]:p.svc<6?NONFA_F[1]:p.svc<faSvc(p)?NONFA_F[2]:1; }
function preCap(p){ return PRE_CAP[clamp(p.svc||0,0,PRE_CAP.length-1)]; }
/* Expected market value across the first two contract seasons, using the skill and physical aging curves. */
function vetValue(p,years){
  if(WORLD_BUILD||p.foreign||p.age<34)return Infinity;
  const o=ovr(p), shift=pvShift(p), span=dtSpan(p), ment=ageMent(p);
  const physical=p.isP?.44*AGE_PW.stf+.12:.3*AGE_PW.con+.25*AGE_PW.pow+.1+.2*AGE_PW.def;
  const skillFade=o>=AGE_ELITE_OV?AGE_ELITE_FV:1;
  const n=clamp(years||1,1,2);
  let projected=o, total=0;
  for(let i=0;i<n;i++){
    const age=p.age+i;
    const skill=Math.max(0,age-span.fall+1)*AGE_DECL_KV+(age>=37?AGE_37_V:0);
    projected-=skill*ageEliteF(skillFade,age)+agePhys(age+1,ment)*(1-AGE_MENT_PH*ment)*physical;
    total+=marketSal(projected+shift);
  }
  const y=p.team==null&&G.fa?.pool?.includes(p.id)?G.fa.y0:(G.contract&&!G.contract.done?G.contract.y:G.year);
  const previous=p.sal??p.faPrevSal??0;
  const ceiling=previous>MIN_SAL&&seasonWar(p,y)<3?previous:Infinity;
  return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.min(total/n,ceiling))));
}
function vetRenewLimit(p,annual){
  if(WORLD_BUILD||p.foreign||p.age<34)return annual;
  const value=vetValue(p,1), reset=salReset(p);
  const f=reset?1:nonFaF(p,p.svc>=faSvc(p));
  return Math.max(salCutFloor(p),Math.min(annual,round5(value*f)));
}
function vetExtLimit(p,years){ const value=vetValue(p,years); return value===Infinity?value:Math.max(extFloor(p,years),value); }
/* 12-19b: the 34+ value cap on a veteran's own ask; a security-seeker takes up to 15% under it for the guarantee (FA asks keep the plain cap) */
function extVetAsk(p,years){ const L=vetExtLimit(p,years); if(L===Infinity||!extRiskOn()||!p||p.foreign)return L; const r=extRisk(p).r; return r>=0?L:Math.max(extFloor(p,years),round5(vetValue(p,years)*(1+.15*r))); }
/* FA 자존심 하한(카페 11-23 클리파스: 화면 58 베테랑이 FA 마지막 날 최저 연봉 3,300만원에 계약). 시장가는 원하는 구단이 없으면 최저 연봉까지 내려가지만(08_market_engine mktClear),
   선수는 기량 시장가의 25% 또는 무적 선수 하한(freeAsk: 시장가 35%와 직전 연봉 60% 중 작은 값) 아래로는 FA 계약하지 않는다. 우리·AI 같은 규칙, 난수 없음.
   아무도 이 값을 내지 않으면 마감 때 원소속 헐값 계약·무적·은퇴 경로(기존 faClose)를 탄다 */
function faResv(p){ const mv=marketSal(ovr(p)+pvShift(p)), ps=p.faPrevSal??p.sal??MIN_SAL; return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),mv*.25,Math.min(mv*.35,ps*.6)))); }
function faAsk(p){
  const pf=perfOvr(p,3); const base=(pf==null?ovr(p):pf*.7+ovr(p)*.3)+(p.foreign?0:pvShift(p));
  const af=p.age<30?1.15:p.age<=30?1.05:p.age<=31?.97:p.age<=33?.9:p.age<=34?.8:.65; /* 31세는 전성기 끝 해라 30세보다 낮게(커뮤니티 피드백 11-08) */
  const tier=base>=62?1:clamp(.7+(base-50)*.025,.7,1); /* 특급(화면 80 안팎) 아래 중간층 FA는 요구액을 덜 부풀린다: 화면 70대가 총액 100억을 넘지 않게(커뮤니티 피드백 11-08) */
  const years=p.age<=28&&base>=62?5:p.age<=31?4:p.age<=33?(base>=55?4:3):p.age<=35?(base>=55?3:2):1;
  /* 거품이 껴도 연평균은 30억(2026년 기준, 상한이 오르면 같이 오름) 안에서 멈춘다 */
  /* 성적이 한 해 꺾였어도 능력 기준 요구액의 70% 아래로는 내려가지 않는다(카페 11-13 beeseo: 화면 60후반~70대 FA 요구액이 연 1~3억으로 나왔다) */
  const b2=ovr(p)+(p.foreign?0:pvShift(p)); const t2=b2>=62?1:clamp(.7+(b2-50)*.025,.7,1); const fl=marketSal(b2)*1.05*af*t2*faMktNow()*.7;
  const tab=Math.max(marketSal(base)*1.05*af*tier*faMktNow(),fl);
  /* 요구액은 시장가에서 시작한다(시장 엔진: 두 번째로 높은 지불 의사). 표 기준 금액은 하한(45%)·상한(2배)으로만 남겨 이상값을 막는다 */
  /* 요구액 = 시장가(구단주 원칙 11-19: 모든 값은 실제 시장 값). 원하는 구단이 적으면 잘하는 선수도 싸고, 많으면 덜한 선수도 비싸다.
     예전에는 능력표(tab)의 0.45~2배로 묶어 선수가 스스로 매긴 값이 남았다. 이제 국내 선수는 시장가 그대로이고, 최저 연봉과 리그 상한의 25%(salCeil)만 넘지 않는다. 표는 외국인(시장 엔진 밖)에만 쓴다 */
  let ann=tab; if(!p.foreign&&typeof mktPrice==='function'){ try{ ann=mktPrice(p); }catch(e){ ann=tab; } }
  { const dp=domPrem(p.team??p.faFrom); ann*=dp*(p.foreign?1:winAskMul(p,dp)); } if(typeof faRzAskAdj==='function')ann=faRzAskAdj(p,ann); if(typeof winterAwardAskMul==='function')ann*=winterAwardAskMul(p); /* 12-11 winter awards: +1% each, up to 4% (22e) */ /* raise market (owner 11-26): about 5-10억 per expected WAR by age, injuries, scarcity (42c; FA pool only) */ /* 우승 프리미엄: 독주 구단 선수는 시장에서 더 부른다 */
  if(!p.foreign&&!(WORLD_BUILD>0))ann=Math.max(ann,faResv(p)); /* 자존심 하한(카페 11-23 클리파스): 찾는 구단이 없어도 기량 있는 베테랑이 최저 연봉으로 내려가지 않는다 */
  return {annual:Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(clamp(ann,(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.min(salCeil(),vetValue(p,years))))),years};
}
/* 한 선수 연평균 상한: 리그 연봉 상한의 25%(실제 KBO 최고 연봉은 상한의 20~25%). 시장가·다년계약 요구·연봉 협상 요구가 모두 넘지 않는 안전선(우리·AI 같은 값) */
const SAL_CEIL_R=.25; function salCeil(s){ return round5(capOf(s??sponSeason())*SAL_CEIL_R); }
/* FA 시장 분위기(겨울마다 다름): 지난해 분위기를 절반쯤 이어받고, 리그 구단들의 상한 여유가 클수록 과열된다. FA 요구액·구단 평가액에 함께 곱한다 */
const FA_MKT_MIN=.92;
function faMktOf(y){ G.faMkt=G.faMkt||{}; if(G.faMkt[y]!=null)return G.faMkt[y]; const prev=G.faMkt[y-1]!=null?G.faMkt[y-1]:1.08;
  const rooms=G.teams.map(t=>Math.max(0,capOf(y)-capPay(t.id))/capOf(y)); const room=sum(rooms)/rooms.length;
  return Math.round(clamp(1.08+(prev-1.08)*.35+((G.faMkR=G.faMkR||{})[y]??(G.faMkR[y]=clamp(N(0,1),-2.5,2.5)))*.045+clamp((room-.2)*.4,-.04,.04),FA_MKT_MIN,1.18)*1000)/1000; } /* 과열 상한 1.25 → 1.18(커뮤니티 피드백 11-08) */
function faMktNow(){ return G.fa&&!G.fa.closed&&G.fa.y0!=null?faMktOf(G.fa.y0):faMktOf(G.year); }
function faMktFix(y){ G.faMkt=G.faMkt||{}; G.faMkt[y]=faMktOf(y); return G.faMkt[y]; }
function faMktLabel(v){ return v>=1.15?'과열':v>=1.06?'뜨거움':v>.99?'보통':v>.95?'차가움':'냉각'; }
/* 12-19 owner: "young players dislike multi-year deals and want the market; old players like them. Clubs want to lock young players up and skip the
   bidding. Nobody is held by force. Is an expected market price meaningful? Who knows if a raise comes?"
   - The market is a range, not one price (measured 12-19: the FA forecast hit +-20% only 38% of the time; movers got +17% from bidding): see extRange.
   - Risk preference r (-1 security .. +1 market) from age (29 or younger wants the market, 31+ wants security), ambition, loyalty, agent style/size,
     injury history, seasons to FA and form. No RNG. The ask sits at mid + r x (high - mid), or toward the low end and below for r<0.
     Years: market-seekers ask a little more per year for a long deal (FA seasons given up); security-seekers take less per year the longer it runs.
   - The agent's style and the old +8% market premium live only in r (agExtMul keeps the relationship part).
   Same functions for our club and AI clubs. Off while the world is built (start world = main): extParts falls back to the old formula. */
const extRiskOn=()=>!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0);
const EXT_MKT_R=.45; /* market-seeking level from which a player near FA wants to test the market (agExtTestMarket) */
const extGrowF=a=>a<=21?1:a>=26?0:(26-a)/5; /* realised growth by age (12-19 measure: 26+ grew 0.6-1.0 a season, below the potential gap the old share assumed) */
function extRisk(p){ initPers(p); const ytf=Math.max(0,faSvc(p)-(p.svc||0)); const T=[]; let r=clamp((30-p.age)/2,-1,1)*.6;
  T.push(p.age>=34?`30대 중반 ${p.age}세`:p.age!==30?`${p.age}세`:'');
  const pe=(p.pers.amb-11)*.03-(p.pers.loy-10)*.03-(p.pers.loy>=16?.15:0); r+=pe; if(pe>=.06)T.push('야망'); else if(pe<=-.06)T.push('구단 애착');
  const ag=hasAgent(p)?agentOf(p):null; if(ag&&!ag.self){ const a=(ag.style==='auction'?.15:ag.style==='hard'?.08:ag.style==='rel'?-.08:ag.style==='fast'?-.1:0)+(ag.size==='big'?.07:0); r+=a; if(a>=.07)T.push(ag.style==='auction'?'경매형 에이전트':ag.size==='big'?'대형 에이전트':'강경형 에이전트'); else if(a<=-.07)T.push('실속·관계형 에이전트'); }
  if(p.inj>.2){ r-=.25; T.push('부상 이력'); }
  r+=ytf<=1?.1:ytf===2?0:-.1*Math.min(3,ytf-2); if(ytf>=3)T.push(`FA까지 ${ytf}시즌`);
  { let pf=null,pf1=null; try{ pf=perfOvr(p,3); pf1=perfOvr(p,1); }catch(e){} if(pf!=null&&pf1!=null){ if(pf1<=pf-2){ r-=.15; T.push('하락세'); } else if(pf1>=pf+2){ r+=.08; T.push('상승세'); } } }
  r=clamp(r,-1,1); const L=T.filter(Boolean).join(', ');
  return {r,ytf,txt:r>=.25?`시장 평가를 원합니다(${L})`:r<=-.25?`보장을 원합니다(${L})`:`시장과 보장 사이(${L})`}; }
/* calibrated on the 12-19 measure (3 seeds x 6 seasons): actual FA pay / forecast had median 1.12 (FA this winter) to 1.23 (next winter), quartiles ~.85-1.8.
   mid = the likely deal, low = a cold market, high = a bidding war (wider with more clubs bidding near the price and more seasons to FA) */
/* 12-19b: a veteran's value at his FA winter is below today's (decline): 31 -> 33+ scales to 7% a season until FA, at most two */
const extAgeF=(p,ytf)=>{ const pd=typeof period==='function'?period():'off', h=(ytf||0)-(pd==='season'||pd==='post'?1:0); return 1-.07*Math.min(2,Math.max(0,h))*clamp(((p&&p.age)-30)/3,0,1); }; /* in season the service credit is still ahead: ytf 1 is FA this winter */
function extRange(p,faP,ytf){ let n=1; try{ n=mktComp(p); }catch(e){} const yc=Math.min(2,Math.max(0,ytf)), c=1.10+.05*yc; faP*=extAgeF(p,ytf);
  const hi=round5(Math.min(salCeil(),faP*(c+.24+.16*yc+.05*Math.min(3,Math.max(0,n-1))))), mid=Math.min(hi,round5(faP*c)); return {lo:Math.min(mid,round5(faP*(c-.22-.06*yc))),mid,hi,n}; } /* the league ceiling caps the whole range */
/* a market-seeking player close to FA (r minus .25 when two seasons out) holds out for the market some of the time whatever the offer: per player/season hash, no RNG */
function extMktHold(p){ const ytf=Math.max(0,faSvc(p)-(p.svc||0)); const m=extRisk(p).r-(ytf>=2?.25:0); return u01('extMkt'+extSeasonKey(),p.id)<clamp((m-EXT_MKT_R)*1.2,0,.7); }
function extPartsRisk(p,years,ytf,base,faP,mkt){ const MS=Math.max(MIN_SAL,minSalOf(ctSeason())); const R=extRisk(p), r=R.r, M=extRange(p,faP,ytf);
  const tgt=r>=0?M.mid+r*(M.hi-M.mid):Math.max(M.lo*.8,M.mid+r*1.9*(M.mid-M.lo)); /* security-seekers go to the low end or below (12-19b: steeper, measured 31+ ask/FA 1.00-1.12) */
  let preY=0, pre=0; if(ytf>0){ preY=Math.min(ytf,years); let ps=0; for(let i=1;i<=preY;i++){ const sv=(p.svc||0)+i-1; ps+=Math.min(PRE_CAP[clamp(sv,0,PRE_CAP.length-1)],marketSal(base)*NONFA_F[sv<3?0:sv<6?1:2]); } pre=ps/preY*EXT_PRE_PREM; }
  const bl=v=>preY?(pre*preY+v*(years-preY))/years:v;
  const k=r>=0?.01-.015*r:.01-.02*r, yadj=clamp(1-k*(Math.max(1,years)-1),.8,1.06);
  const why=[years<=1?'1년 계약은 기간 조정이 없습니다':yadj<.995?`${years}년 보장이면 연 ${Math.round((1-yadj)*100)}% 덜 받아도 됩니다`:yadj>1.005?`${years}년이면 FA 기회를 내주는 만큼 연 ${Math.round((yadj-1)*100)}% 더 원합니다`:`${years}년 기간 조정 없음`];
  why.push(R.txt);
  why.push(`에이전트가 보는 시장 평가 연 ${money(M.lo)}~${money(M.hi)}(${M.n>=2?`비슷한 값을 낼 구단 ${M.n}곳`:'경쟁 구단 적음'})`);
  const sa=typeof sqExtAdj==='function'?sqExtAdj(p):0; if(sa)why.push(`위상이 실력보다 낮아 남는 데 더 받으려 함 +${Math.round(sa*100)}%`);
  if(preY)why.push(ytf>=years?`FA까지 ${ytf}시즌이 남아 계약 기간 전체가 보류권 연봉(+${Math.round((EXT_PRE_PREM-1)*100)}% 보장 웃돈) 기준`:`FA 전 ${ytf}시즌은 보류권 연봉(+${Math.round((EXT_PRE_PREM-1)*100)}%) 기준, 나머지 ${years-ytf}년은 시장 평가 기준`);
  const expFA=bl(faP), disc=(bl(tgt)/Math.max(1,expFA))*(1+sa), mood=1-((p.mor??60)-60)/400;
  const lim=Math.min(salCeil(),Math.max(MS,faAsk(p).annual*1.1,M.hi)), raw=expFA*disc*yadj*mood; if(raw>lim)why.push(`시장 평가 상단 연 ${money(round5(lim))}을 넘지 않습니다`);
  const F=extFut(p,years,ytf,yadj); if(F.v>0)why.push(F.txt);
  return {ytf,mkt,expFA:round5(expFA),faP:round5(faP),disc,elite:false,yadj,mood,why,lim:round5(lim),capped:raw>lim,fut:F.v,futPost:F.post,futIn:ytf<=2,
    r,mLo:M.lo,mMid:M.mid,mHi:M.hi,mN:M.n,loB:round5(bl(M.lo)),midB:round5(bl(M.mid)),hiB:round5(bl(M.hi)),tgt:round5(bl(tgt))}; }
/* 비FA 다년계약 요구의 근거: 예상 FA 시장가 × 다년 할인(안정을 사는 값). 초특급은 할인 대신 웃돈(시장 과열을 기대) */
function extParts(p,years){ const ytf=Math.max(0,faSvc(p)-(p.svc||0)); const ageF=p.age+ytf; initPers(p);
  const pf=perfOvr(p,3), pf1=perfOvr(p,1); const self=p.age<=27?ovr(p)+(p.pot-ovr(p))*.4:ovr(p)-Math.max(0,p.age-31); const base=(pf==null?self:self*.6+pf*.4)+(p.foreign?0:pvShift(p));
  const af=ageF<30?1.15:ageF<=32?1:ageF<=34?.8:.6; const mkt=faMktNow(); const tabFA=marketSal(base)*1.05*af*mkt;
  /* 예상 FA 시장가: 능력표가 아니라 지금 구단들의 지불 의사(시장가, 분위기 포함)를 FA가 될 해 나이로 옮긴 값. 외국인은 표 */
  const amk=a=>a<30?1.12:a<=32?1:a<=34?.75:.55; let expFA=tabFA; if(!p.foreign&&typeof mktPrice==='function'){ try{ expFA=mktPrice(p)*amk(ageF)/amk(p.age); }catch(e){ expFA=tabFA; } }
  /* cafe 11-29 인스타그램: a 19-year-old got 7 years at the FA-market price (30억+). Years before FA eligibility are not worth the market price: the club holds his
     rights and pays the reserve-clause salary (PRE_CAP by service year, NONFA_F share of market). Those years are priced on that path times EXT_PRE_PREM (he gives up
     yearly raises for a guarantee); only years after FA eligibility use the market price. Same function for our club and AI. Old rule during world build (start world unchanged) */
  const faP=expFA; if(extRiskOn()&&!p.foreign)return extPartsRisk(p,years,ytf,base,faP,mkt); /* 12-19 owner: asks by risk preference (below) */ /* 12-05b: the expected FA market price itself (same mktPrice as the FA ask), before the reserve-clause years are blended in: the screen shows this as 시장가 */
  if(!p.foreign&&ytf>0&&!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)){ const preY=Math.min(ytf,years); let ps=0; for(let i=1;i<=preY;i++){ const sv=(p.svc||0)+i-1; ps+=Math.min(PRE_CAP[clamp(sv,0,PRE_CAP.length-1)],marketSal(base)*NONFA_F[sv<3?0:sv<6?1:2]); } const pre=ps/preY*EXT_PRE_PREM; expFA=(pre*preY+expFA*(years-preY))/years; }
  const elite=ovr(p)>=65&&p.age<=31; const why=[]; const preWhy=(!p.foreign&&ytf>0&&!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0))?(ytf>=years?`FA까지 ${ytf}시즌이 남아 계약 기간 전체가 보류권 연봉(+${Math.round((EXT_PRE_PREM-1)*100)}% 보장 웃돈) 기준`:`FA 전 ${ytf}시즌은 보류권 연봉(+${Math.round((EXT_PRE_PREM-1)*100)}%) 기준, 나머지 ${years-ytf}년은 시장가 기준`):'';
  let disc;
  if(elite&&ytf<=1){ disc=1.04; why.push('초특급이라 시장에 나가면 경쟁이 붙는다고 봅니다(+4%)'); } /* 시장 분위기는 예상 FA 시장가에 이미 들어 있다(예전: 분위기를 한 번 더 더해 과열 +18%가 초특급 +22%로 겹쳤다) */
  else { /* 구단주 보충(11-17): 선수는 길게 받기보다 빨리 많이 받기를 원한다. 다년 보장을 이유로 연봉을 깎아 주지 않는 것이 기본이고,
       30대 중반·부상 이력·하락세만 안정을 조금 더 원한다(각 -3~4%). 에이전트 성향: 경매형·강경형은 연봉 극대화 +2%, 관계형·실속형은 기간을 조금 봐 -2% */
    disc=1; { const W=extWill(p,years); why.push(W.w>0?`${years}년 보장이면 요구액 산정에 ${Math.round(W.w*100)}% 할인을 적용합니다(${W.why.join(', ')}${W.w>=EXT_WMAX?', 상한 28%':''})`:'1년 계약은 보장 할인이 없습니다'); } /* 카페 11-21·구단주 보충: 모든 나이가 보장 기간만큼 덜 받는다(extWill) */
    if(ytf>=2){ const k=.015*Math.min(ytf-1,3); disc-=k; why.push(`FA까지 ${ytf}시즌 남음 -${(k*100).toFixed(1).replace(/\.0$/,'')}%`); }
    if(p.age>=34){ disc-=.04; why.push('30대 중반, 안정 선호 -4%'); }
    if(p.inj>.2){ disc-=.03; why.push('부상 이력, 안정 선호 -3%'); }
    if(pf!=null&&pf1!=null&&pf1<=pf-2){ disc-=.03; why.push('하락세라 안정 선호 -3%'); }
    { const ag=hasAgent(p)?agentOf(p):null; const s=ag?ag.style:null; if(s==='auction'||s==='hard'){ disc+=.02; why.push('에이전트가 연봉 극대화를 노림 +2%'); } else if(s==='rel'||s==='fast'){ disc-=.02; why.push('에이전트가 기간도 봄 -2%'); } }
    const pa=(p.pers.amb-12)*.006, pl=-(p.pers.loy-10)*.004; disc+=pa+pl; if(Math.abs(pa+pl)>=.015)why.push(pa+pl>0?'야망이 커서 덜 깎음':'구단 애착이 커서 더 깎음');
    { const sa=typeof sqExtAdj==='function'?sqExtAdj(p):0; if(sa){ disc+=sa; why.push(`위상이 실력보다 낮아 남는 데 더 받으려 함 +${Math.round(sa*100)}%`); } } /* rebuild 11-27: agreed status below what his level earns (30b_squad_status) */
    disc=clamp(disc,.86,1.06); }
  const yadj=(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)?(p.age<=29?1+.025*(years-1):p.age>=34?1-.025*(years-1):1-.01*(years-1)):1-extWill(p,years).w; /* 보장 기간 할인(구단주 11-21). 새 게임 세계를 만드는 동안은 예전 식(시작 세계가 main과 같게) */ /* 예전 식: 젊은 선수는 길수록 연평균을 더 불렀다 */ const mood=1-((p.mor??60)-60)/400;
  if(preWhy)why.push(preWhy); /* after the guarantee-discount line, which stays first */
  const lim=Math.min(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),faAsk(p).annual)*1.1,salCeil()), raw=expFA*disc*yadj*mood; if(raw>lim)why.push(`시장가 상한 연 ${money(round5(lim))}(지금 FA 시장가의 110%, 리그 상한의 25% 이내)`);
  const F=extFut(p,years,ytf,yadj); if(F.v>0)why.push(F.txt);
  return {ytf,mkt,expFA:round5(expFA),faP:round5(faP),disc,elite,yadj,mood,why,lim:round5(lim),capped:raw>lim,fut:F.v,futPost:F.post}; }
/* 성장 기대 몫(카페 11-25 노르디: 잠재력 큰 유망주가 10년을 최저 연봉에 받아 줬다). 선수는 FA 자격을 파는 값을 안다:
   계약 해마다 '계약하지 않았으면 받았을 연봉'에서 성장 몫만 더한다 = 예상 능력(잠재력까지 남은 차이의 EXT_POT_R, 26세에 정점)으로 본 값 − 지금 능력으로 본 값.
   FA 전 해는 보류권 연봉(NONFA_F 비율·연차 상한 PRE_CAP), FA 자격 이후 해는 시장가(능력표 × 1.05 × 나이 × 시장 분위기). 평균에 보장 할인의 절반을 곱한다(못 크는 위험은 실현 비율에 이미 들어 있다).
   성장 여지가 없는 기존 주전·베테랑은 0(구단주 11-21 보장 할인 그대로), 잠재력이 낮은 유망주는 작다. 난수 없음, 사용자·AI 같은 함수(extDemand).
   새 게임 세계를 만드는 동안(WORLD_BUILD)은 0: 시작 세계의 AI 다년계약을 main과 같게 */
const EXT_PRE_PREM=1.3; /* pre-FA years in an extension: reserve-clause salary +30% for giving up yearly raises (cafe 11-29) */
const EXT_POT_R=.7; /* 잠재력 실현 기대(못 크는 위험을 선수도 안다) */
/* 선수 스스로 보는 잠재력(구단주 11-25: 요구액이 진짜 잠재력을 그대로 드러내지 않게). 선수마다 고정된 오차(선수 번호 해시, 최대 ±5, 난수·저장 없음).
   성장 여지가 작을수록 오차도 작다(여지 5 이상이면 전부): 잠재력=능력인 자리 잡은 선수는 0 그대로. 사용자·AI 같은 값 */
function extPotSelf(p){ const gap=Math.max(0,(p.pot||0)-ovr(p)); if(gap<=0)return p.pot||0; return ovr(p)+Math.max(0,gap+clamp(hn('extSelf',p.id)*2.5,-5,5)*Math.min(1,gap/5)); }
function extFut(p,years,ytf,yadj){ const Z={v:0,post:0,txt:''}; if(!p||p.foreign||(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0))return Z;
  const o0=ovr(p)+pvShift(p), g=Math.max(0,extPotSelf(p)-ovr(p))*EXT_POT_R*(extRiskOn()?extGrowF(p.age):1); if(g<.5)return Z; /* 12-19: growth by the measured curve (26+ grew 0.6-1.0 a year while the old share assumed ~3.7) */ const svc=p.svc||0, mk=faMktNow();
  const val=(o,i)=>{ const a=p.age+i; if(i<=ytf){ const s=svc+i-1; return Math.min(PRE_CAP[clamp(s,0,PRE_CAP.length-1)],marketSal(o)*NONFA_F[s<3?0:s<6?1:2]); } return marketSal(o)*1.05*(a<30?1.15:a<=32?1:a<=34?.8:.6)*mk; };
  let tot=0, post=0; for(let i=1;i<=years;i++){ const grow=g*Math.min(1,i/Math.max(1.5,26-p.age+1.5)); const ex=Math.max(0,val(o0+grow,i)-val(o0,i)); tot+=ex; if(i>ytf)post+=ex; }
  const r5=x=>Math.round(x/5)*5, sk=1-(1-yadj)/2, v=r5(tot/years*sk); if(v<5)return Z; /* round5는 최저 연봉 바닥이 있어 쓰지 않는다 */ const n=Math.max(0,years-ytf);
  return {v,post:r5(post/years*sk),txt:`성장 기대 반영 연 +${money(v)}(${n?`FA 자격 이후 ${n}년은 시장가 기준으로 요구`:'FA 전 연봉 인상 기대'}, 잠재력 실현 ${Math.round(EXT_POT_R*100)}%·보장 할인 절반)`}; }
const extCore=(x,d)=>x.futIn?Math.min(d+x.fut,x.lim):Math.min(d,x.lim)+x.fut; /* 12-19: near FA (ytf<=2) the growth share sits inside the market cap */
function extDemand(p,years){ const x=extParts(p,years); const d=x.expFA*x.disc*x.yadj*x.mood; return round5(Math.min(extCore(x,d),extVetAsk(p,years))); } /* 초특급도 시장가 상한을 넘지 않는다(예전: 초특급만 상한이 없어 연 120억까지 불렀다) */
/* cafe 12-15 (인스타그램): an offseason extension takes effect at once and replaces the coming season's guaranteed pay, so repeated 1-year pay cuts drove
   a veteran down to ~4,000만. Rules (every club, same functions):
   - a player whose contract still pays him next season (extHeld) does not extend below his current salary;
   - voluntary cut (extVolOk): a declining veteran near retirement (36+, or 34+ with last season 2+ below his 3-year level) sometimes (per player/season hash,
     ~30%, no RNG) takes up to EXT_VOL_CUT less, only on 2+ guaranteed years;
   - one extension per player per season (p.extY = extSeasonKey() at agreement, user and AI deals; never set while the world is built);
   - a player who signs for less loses morale and keeps a salary grievance (extCutMood). */
const EXT_VOL_CUT=.2;
const extNowWin=()=>(G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre';
const extSeasonKey=()=>extNowWin()?ctSeason():G.year;
const extHeld=p=>!!(p&&!p.foreign&&p.faC&&(p.yrs||0)>=1&&extNowWin());
function extVolOk(p){ if(!p)return false; let dec=false; try{ const a=perfOvr(p,1),c=perfOvr(p,3); dec=a!=null&&c!=null&&a<=c-2; }catch(e){} return (p.age>=36||(p.age>=34&&dec))&&hn('extVol'+extSeasonKey(),p.id)>.5; }
function extHeldFloor(p,years){
  if(!extHeld(p))return 0;
  // Contract inputs accept whole millions. A lower bound cannot round down to the nearest five.
  return (years||1)>=2&&extVolOk(p)?Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.ceil(p.sal*(1-EXT_VOL_CUT))):p.sal;
}
const extDoneNow=p=>!!p&&p.extY!=null&&p.extY===extSeasonKey();
function extMark(p){ if(p&&!WORLD_BUILD)p.extY=extSeasonKey(); }
function extCutMood(p,pay,old){ if(!p||WORLD_BUILD||!(old>0)||!(pay<old))return; const c=1-pay/old; if(c<.02)return; if(typeof p.mor==='number')p.mor=clamp(p.mor-clamp(Math.round(c*40),2,10),0,100); try{ grvAdd(p,'sal',clamp(Math.round(c*150)/10,1,4)); }catch(e){} }
function canExtend(p){ return p&&p.team===G.user&&!p.foreign&&!p.ys&&!p.extNext&&!extDoneNow(p)&&!(p.joinY>G.year)&&(!p.faC||p.yrs<=1)&&!p.prospect; } /* cafe 12-13 (마인2라): no age limit, as in the real league. Veterans still get short, cheap offers (extDec/extFloor/extWill) */ /* 연봉 협상 기간에도 다년계약은 따로 제안할 수 있다 */
/* 다년계약(연장 협상)을 지금 열 수 없는 이유. 열 수 있으면 ''(canExtend와 같은 조건). 연장 요구 결정·면담 계약 이야기에서 버튼 대신 이유를 보여 준다(피드백 11-17 연장) */
function extWhy(p){ if(!p)return '선수가 없습니다.'; if(G.unemp||p.team!==G.user)return `${p.name}은(는) 우리 구단 선수가 아닙니다.`;
  if(p.foreign)return '외국인 선수는 비FA 다년계약 대상이 아닙니다. 재계약은 시즌 뒤 외국인 재계약에서 정합니다.';
  if(p.prospect||p.joinY>G.year)return '아직 입단하지 않은 선수입니다. 입단한 뒤 협상할 수 있습니다.';
  if(p.ys)return '육성선수는 다년계약을 맺을 수 없습니다. 정식 선수로 등록한 뒤 제안하세요.';
  if(p.extNext)return `이미 다음 시즌부터 ${p.extNext.years}년 연 ${money(p.extNext.annual)} 다년계약에 합의했습니다.`;
  if(p.faC&&p.yrs>1)return `FA 계약이 ${p.yrs}년 남아 있습니다. 계약 마지막 해부터 연장 협상을 할 수 있습니다.`;
  if(extDoneNow(p))return `이미 ${p.extY}시즌 계약을 연장했습니다. 재연장은 ${p.extY}시즌이 끝난 뒤에 할 수 있습니다.`;
  return canExtend(p)?'':'지금은 다년계약을 제안할 수 없는 선수입니다.'; }
/* 다년계약 제안 결과: st = ok(합의) · counter(역제안, 7일 안에 수락 가능) · no(거절) · market(FA 시장을 보겠다며 거절) · locked(이번 주 협상 끝) · na(대상 아님).
   결과는 선수에게 남겨(p.extLast) 협상 창을 닫았다 열어도, 선수 정보에서도 볼 수 있게 한다 */
function offerExtension(id,annual,years,acc,T,lock){ if(userRole()!=='pro')return {ok:false,st:'na',msg:'맡은 프로 구단이 없습니다.'}; /* cafe 12-13 */ const r=offerExtension0(id,annual,years,acc,T,lock); const p=G.players[id];
  if(p&&!r.ok&&r.st&&r.st!=='na'&&r.st!=='owner'&&p.team===G.user){ const S=extNgOf(p); const L=S.log=S.log||[]; L.push({d:G.day,w:'구단',...(T?{tm:{...T,years}}:{a:annual,y:years}),...(acc?{acc:true}:{})},{d:G.day,w:'에이전트',t:r.msg.replace(/^[^:]+: /,'')}); if(L.length>12)L.splice(0,L.length-12); } /* 협상 대화 기록(계약 1단계): 합의하면 extNg째로 지운다 */
  if(p&&r.st&&r.st!=='na'&&r.st!=='locked'&&r.st!=='owner')p.extLast={d:G.day,st:r.st,t:r.msg.replace(/^[^:]+: /,''),next:r.st==='ok'||r.st==='counter'?null:extNextDay(p)};
  if(r.st==='locked'&&p)r.next=extNextDay(p); return r; }
/* 강경형·대형 에이전트가 요구하는 최소 기간(없으면 0). 협상 화면의 '요구 조건 충족' 표시도 같은 기준(검수 11-09s) */
/* 다년계약 요구(연평균): 에이전트 배수와, FA 시장 평가를 원하는 선수의 웃돈(8%)까지 — 협상 화면의 요구와 판정이 같은 값을 쓴다 */
/* 비FA 다년계약 실제화(구단주 11-17, 확인 필요: 나무위키 '비FA 다년계약'·구단 발표): 선수는 '길게 + 많이'를 원한다. 기간은 연봉을 깎는 대가가 아니라 높은 연봉을 길게 보장받는 것.
   - 연 연봉 하한(extFloor) = 지금 연봉 × (1 − 보장 기간 할인 extWill). KBO에 '다년은 지금 연봉 이상' 규정은 없다(합의 사항, 카페 11-21 리아네트):
     보장 1년 늘 때마다 2.7%(31세+ 3.7%, 34세+ 4.7%, +부상·하락세·애착, −야망·강경 에이전트), 최대 28%, 최저 연봉 아래로는 없음. 기간은 최대 10년.
     하락세 베테랑(35세 이상, 또는 33세 이상이면서 최근 성적이 3년 평균보다 처짐)은 연봉 협상 감액 한도(salCutFloor)
   - 요구 총액은 예상 FA 시장가(남은 FA까지 연수 할인)에 맞추고, 기간이 길면 총액이 커진다
   - 계약금은 없다(KBO 규약 제81조: 신인·자유계약선수 외 계약금 불가). 옵션은 보통 총액의 10~30%. 베테랑은 1+1·2+1(구단 연장 옵션)
   - 사용자·AI 구단 같은 함수(extJudge·extDemandAll). 이미 맺은 계약은 그대로 */
/* 보장 기간 할인(카페 11-21, 구단주 11-21 보충): k = 보장 1년 늘 때마다 깎아 주는 비율(기본 2.7%, 31세+ 1%, 34세+ 2%, 부상·하락세·성격·에이전트), w = years년 계약의 할인(최대 28%).
   지금 연봉 하한(extFloor)과 시장가 요구(extParts yadj)에 같이 곱한다. 난수 없음(성격은 initPers 고정값).
   새 게임 세계를 만드는 동안(WORLD_BUILD)은 0: 시작 세계의 AI 다년계약을 main과 같게 */
function extWill(p,years){ const y=Math.max(1,years||1), Z={k:0,w:0,why:[]}; if(y<=1||!p||p.foreign||(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0))return Z;
  const a=p.age>=34?.02:p.age>=31?.01:0; initPers(p); let k=.027+a; const why=[`1년에 2.7%${a?` + ${p.age}세 ${a*100}%`:''}`]; /* 구단주 11-21: 모든 나이에 보장 할인(노시환 10년 305억처럼 젊은 스타도 안정을 산다) */
  if(p.inj>.2){ k+=.01; why.push('부상 이력 +1%'); }
  { let pf=null,pf1=null; try{ pf=perfOvr(p,3); pf1=perfOvr(p,1); }catch(e){} if(pf!=null&&pf1!=null&&pf1<=pf-2){ k+=.01; why.push('하락세 +1%'); } }
  { const pe=(p.pers.loy-10)*.002-(p.pers.amb-12)*.002; k+=pe; if(Math.abs(pe)>=.005)why.push(pe>0?'구단 애착':'야망'); }
  { const ag=hasAgent(p)?agentOf(p):null; const s=ag?ag.style:null; if(s==='auction'||s==='hard'){ k-=.005; why.push('에이전트 강경'); } else if(s==='rel'||s==='fast'){ k+=.005; } }
  k=clamp(k,.01,.07); return {k,w:Math.min(EXT_WMAX,k*(y-1)),why}; }
const EXT_WMAX=.28, EXT_YMAX=10; /* 보장 할인 상한 28% · 비FA 다년 최대 10년(KBO에 기간 상한 없음: 노시환 11년) */
function extDec(p){ let pf=null,pf1=null; try{ pf=perfOvr(p,3); pf1=perfOvr(p,1); }catch(e){} return p.age>=35||(p.age>=33&&pf!=null&&pf1!=null&&pf1<=pf-2); } /* 하락세 베테랑: 다년 하한이 감액 한도 */
/* FA 계약 선수의 연장 하한(카페 12-01 마스터쉐프 "연 40억 선수가 14억 연장을 받았다"): 큰 계약을 했던 선수는 시장 가치가 떨어져도 지금 연봉의 일정 비율 아래로는 연장하지 않는다(31세 이하 55% · 32~34세 45% · 그 이상 35%). 모든 구단 같은 규칙 */
const extFaAnchor=p=>p.age<=31?.55:p.age<=34?.45:.35;
function extFloor(p,years){ if(!p||p.foreign||salReset(p))return 0; const veteran=!WORLD_BUILD&&p.age>=34;
  const hf=extHeldFloor(p,years); if(p.faC)return Math.max(hf,veteran?0:Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(p.sal*extFaAnchor(p)))); /* 12-01 FA-contract anchor stays: the 12-19 cap is for non-FA deals */
  return Math.max(hf,extFloorCap(p,years,extFloorBase(p,years))); } /* years 없으면 1년(할인 없음) */
/* the non-FA salary floor before the 12-19 market cap: guarantee discount (owner 11-21), cut limit for declining and 34+ veterans */
function extFloorBase(p,years){ if(!p||p.foreign||salReset(p)||p.faC)return 0; const floor=extDec(p)?salCutFloor(p,true):Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(p.sal*(1-extWill(p,years).w)));
  return !WORLD_BUILD&&p.age>=34?Math.min(floor,salCutFloor(p,true)):floor; }
/* 12-19: the non-FA salary floor never asks above the top of the market range (a player paid above his market does not demand more than FA would pay).
   The FA-contract anchor (12-01) and the held floor (next season already guaranteed, 12-15) stays: that is pay he has. Old rule while the world is built */
function extFloorCap(p,years,v){ if(!extRiskOn()||!v)return v; const c=extFloorTop(p,years); return c==null?v:Math.min(v,c); }
/* 12-19b: a security-seeker (r <= -.25) does not hold out for more than his own target either; the reserve cut limit (11-17) still holds for the reserve years left in the deal. Between -.25 and .25 it moves to the range top */
function extFloorTop(p,years){ let x=null; try{ x=extParts(p,years||1); }catch(e){} if(!x||x.mHi==null)return null; const MS=(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason())));
  const pd=typeof period==='function'?period():'off', h=Math.max(0,(x.ytf||0)-(pd==='season'||pd==='post'?1:0)), y=Math.max(1,years||1), pw=h>=y?1:Math.min(h,y)/y*clamp(1+Math.min(0,x.r||0),0,1); /* the cut limit protects only the reserve years left in the deal; when the deal also buys FA years, a risk-averse player (r<0) trades part of that protection for their guarantee (12-19b). A deal inside the reserve years keeps the full cut floor */
  const tg=round5(x.tgt*x.yadj), own=Math.max(tg,round5(salCutFloor(p,true)*pw+tg*(1-pw))), k=clamp(x.r/.5,0,1); /* 12-19b: only a market-seeking player (r>0) keeps his pay floor above his target; a neutral veteran accepts the cut to it */ return Math.max(MS,Math.min(x.mHi,round5(own+k*Math.max(0,x.mHi-own)))); }
/* 12-06d review: the winner's ask once. The market cap (lim, from faAsk) already carries it, so it goes on the uncapped demand before the cap */
function extDemandW(p,years){ const x=extParts(p,years); return round5(Math.min(extCore(x,x.expFA*x.disc*x.yadj*x.mood*winAskMul(p)),extVetAsk(p,years))); }
function extDemandAll(p,years,tid){
  const floor=extFloor(p,years);
  const ask=round5(Math.max(floor,Math.min(salCeil(),extVetAsk(p,years),extDemandW(p,years)*(hasAgent(p)?agExtMul(p,tid):1)*(!extRiskOn()&&agExtTestMarket(p,tid)?1.08:1)*affWantMul(p,tid??G.user,extDemandW(p,years))*relWantMul(p,tid??G.user))));
  return extHeld(p)?Math.max(floor,ask):ask;
} /* 에이전트 웃돈을 얹어도 리그 상한의 25%를 넘지 않는다 */ /* 요구는 감액 한도 아래로 내려가지 않는다(제보 11-17: 예상 FA 시장가 × 다년 할인만 보고 4억 선수가 3,500만 원을 요구했다) */
/* 다년계약 판정(계약 2단계: 사용자·AI 구단이 같은 함수). annual: 환산 연평균(조건 묶음이면 termsVal). 순서도 사용자 판정과 같다:
   최소 기간 → 감액 한도(eq: 연봉+계약금 연평균, 제보 11-17) → FA 시장 확인(요구의 98% 미만이면 거절) → 에이전트 역제안(요구의 90~98%) → 합의(98% 이상 또는 보여 준 역제안 수락) → 거절 */
function extJudge(p,annual,years,tid,acc,eq,po){ const ag=hasAgent(p)?agentOf(p):null; const pc=postCost(p,years,po||0); const d=pc.c?round5(extDemandAll(p,years,tid)*(1+pc.c)):extDemandAll(p,years,tid); /* 12-17 posting clause (61p): an ambitious player asks more for the winters the deal blocks */
  if(years<extMinY(p))return {st:'min',d};
  if(pc.no)return {st:'post',d,pc};
  { const fl=extFloor(p,years); if(fl&&(eq??annual)<fl)return {st:'cut',d,fl}; }
  { const tm=agExtTestMarket(p,tid); if(tm&&!acc&&extRiskOn()&&extMktHold(p))return {st:'market',d,low:false,hold:true}; /* 12-19: a market-seeking young player near FA turns the talk down whatever the money (no forced deal) */
    if(tm&&annual<d*.98&&!acc)return {st:'market',d,low:annual<d*.85}; }
  if(ag&&!acc&&annual>=d*.9&&annual<d*.98)return {st:'counter',d,c:Math.min(vetExtLimit(p,years),round5(d*(ag.style==='hard'?1.06:ag.style==='fast'?1.01:1.04)))};
  if(annual>=d*.98||acc)return {st:'ok',d};
  return {st:'no',d,low:annual<d*.8}; }
/* 감액 한도 판정용 환산 연봉: 연봉 + 계약금 연평균(옵션·약속은 못 받을 수도 있어 넣지 않는다) */
const extCutEq=(T,years,annual)=>T?(T.annual||0)+(T.bonus||0)*CT_BON/Math.max(1,years||T.years||1):annual;
/* 역제안 묶음이 감액 한도 아래면 잠기지 않은 금액(연봉→계약금)으로 메운다. 둘 다 잠겼으면 null */
function extCutFit(ft,fl,years,lk){ if(!ft||!fl)return ft; const gap=fl-extCutEq(ft,years); if(gap<=0)return ft; const L=lk||[];
  if(!L.includes('annual'))return {...ft,annual:Math.ceil((ft.annual+gap)/5)*5}; if(!L.includes('bonus'))return {...ft,bonus:Math.ceil(((ft.bonus||0)+gap*years/CT_BON)/5)*5}; return null; }
function extMinY(p){ const ag=hasAgent(p)?agentOf(p):null; return ag&&(ag.style==='hard'||ag.size==='big')?(p.age<=29?4:p.age<=32?3:2)-1:0; }
const extNextDay=p=>p&&p.extNg&&p.extNg.fold!=null&&p.extNg.fold>G.day?p.extNg.fold:null; /* 에이전트가 협상을 접었으면 다시 제안할 수 있는 날(계약 1단계: 한 주 한 번 대신 라운드 한도) */
/* folding costs the same wherever it happens (offer after the window, daily settle, screen open) */
function extFoldFx(p,ag){ delete p.extCounter; if(ag){ agRelAdd(ag,-1,`${p.name} 다년계약 협상 지연`); agMemSet(ag,G.user,'fold',p.id); } relNegOut(p,G.user,'fold'); }
/* 12-18 cafe: settle a user extension talk whose 7-day window passed (ctExpire, same rule as AI bids). Logs the fold reply once. RNG-free */
function extNgSettle(p){ const S=p&&p.extNg; if(!S||G.unemp||p.team!==G.user)return false; const e=ctExpire(S); if(e==null)return false; const ag=hasAgent(p)?agentOf(p):null; extFoldFx(p,ag);
  const t=`${ctFoldTxt('days')}${S.fold!=null?` ${dsh(S.fold)}부터 다시 제안해 주십시오.`:''}`; const L=S.log=S.log||[]; L.push({d:Math.min(G.day,e),w:'에이전트',t}); if(L.length>12)L.splice(0,L.length-12);
  p.extLast={d:Math.min(G.day,e),st:'fold',t,next:S.fold??null}; return true; }
function extNgDaily(){ if(WORLD_BUILD||G.unemp||G.user==null)return; for(const p of Object.values(G.players))if(p.extNg&&p.extNg.d0!=null)extNgSettle(p); }
const extNgOf=p=>{ if(p.extNg&&p.extNg.tid!=null&&p.extNg.tid!==p.team){delete p.extNg;delete p.extCounter;} const S=p.extNg||(p.extNg={}); S.tid=p.team;return S; };
/* 다년계약의 상한 결재(13_roster capOwnerCheck): 계약이 시작하는 시즌 기준, 계약금은 연평균. 시즌 중 연장은 올 시즌 뒤 FA 예정 선수를 뺀 다음 시즌 명단으로 잰다(카페 12-17) */
function extCapCheck(p,pay,bonus,years){ const now=(G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre'; const s=now?ctSeason():G.year+1; const a=pay+Math.round((bonus||0)/Math.max(1,years||1)); const bids=s===sponSeason()?faOpenBids(G.user):[]; const E=extCapPay(G.user,p.id,a,s,bids); return faCapNote(capOwnerCheck(E.tot,E.before,s,'ext'+p.id),E.X); } /* 12-17: pending FAs who are not re-signed are off next season's books (extCapPay) */
function offerExtension0(id,annual,years,acc,T,lock){
  if(!(years>=1&&years<=EXT_YMAX))return {ok:false,st:'na',msg:`비FA 다년계약 기간은 1~${EXT_YMAX}년입니다.`};
  const p=G.players[id]; if(p&&p.ys)return {ok:false,st:'na',msg:'육성선수는 다년계약을 맺을 수 없습니다(연봉 1억 이하, FA·다년계약이 아닌 선수만 육성선수). 정식 선수로 등록한 뒤 제안하세요.'}; if(!canExtend(p))return {ok:false,st:'na',msg:'다년계약을 제안할 수 없는 선수입니다.'};
  if(relNoTalk(p,G.user))return {ok:false,st:'locked',msg:`${agWho(p)}: 지금 단장님과는 다년계약 이야기를 하고 싶지 않습니다. 그동안 있었던 일을 선수가 잊지 않았습니다.`};
  if(woExtNo(p,G.user))return {ok:false,st:'locked',msg:`${agWho(p)}: 트레이드를 요구한 선수입니다. 지금은 다년계약을 논의하지 않겠습니다. 신뢰를 되찾는 데는 시간이 걸립니다.`}; /* 12-06d: wants out (29e), AI clubs the same in aiExtNeg */ /* 12-03: strongly disliked GM (84c), AI clubs the same in aiExtNeg */
  const lk=Array.isArray(lock)?lock.filter(k=>typeof k==='string').slice(0,8):[]; if(T){ T={...T}; delete T.ov; }
  const contractYear=(G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre'?ctSeason():G.year+1;
  const need=(T?.bonus||0)+b3RenewChange(p,T?T.annual:annual,contractYear);
  if(need>0&&b3Of(G.user)){
    const left=signFunds(G.user);
    if(need>left)return {ok:false,st:'owner',msg:`이적자금 ${money(need-left)} 부족 · 올해 연봉 차액과 계약금을 합쳐 ${money(need)}이 필요합니다.`};
  }
  const cc=extCapCheck(p,T?T.annual:annual,T?T.bonus:0,years); if(cc&&!cc.ok)return {ok:false,st:'owner',msg:cc.msg}; /* 결재가 안 나면 선수에게 내밀지 못한다(라운드·역제안 그대로) */
  const who=agWho(p); const ag=hasAgent(p)?agentOf(p):null; const S=extNgOf(p); const RM=ctRoundsMax(ag);
  const ec=p.extCounter&&p.extCounter.until>=G.day?p.extCounter:null;
  // The form sends guaranteed base pay. ec.annual includes the value of options and promises.
  // Identical terms are an acceptance even on the final round.
  const same=ec&&T&&ec.terms&&termsSame({...T,years},ec.terms);
  if(ec&&years===ec.years&&(same||(acc&&annual>=ec.annual))){ acc=true; delete p.extCounter; annual=Math.max(annual,0); }
  else { acc=false; const g=ctGate(S,RM); /* 유효한 역제안이 아니면 일반 제안으로 본다 */
    if(g==='cool')return {ok:false,st:'locked',msg:`${who}: 지금은 더 이야기하지 않겠습니다. ${dsh(S.fold)}부터 다시 제안해 주십시오.`};
    if(g){ ctFold(S); extFoldFx(p,ag); return {ok:false,st:'fold',msg:`${who}: ${ctFoldTxt(g)} ${dsh(S.fold)}부터 다시 제안해 주십시오.`}; }
    ctStep(S); }
  const d=(c=>c?round5(extDemandAll(p,years)*(1+c)):extDemandAll(p,years))(postCost(p,years,T&&T.pm&&postClauseOk(p,years,T.pm.po)?T.pm.po:0).c); /* 12-17: with the posting-clause premium, as ngtExtDem and extJudge */ /* 화면 '요구 조건'과 같은 값: 시장 평가를 원하는 선수는 그 웃돈까지 요구에 들어 있다(플레이 테스트 11-13: 요구대로 채웠는데 거절) */
  let D=null; if(T){ T={...T,years,role:T.role===0?0:null}; /* 다년계약은 '보장' 약속만(약속 탭, 계약 2단계) */ D=termsDemand(p,'ext',{annual:d,years}); annual=Math.round(termsVal(T,D)); }
  const fin=(r)=>{ if(r.st==='counter')r.msg+=ctLastTxt(S,RM); else if((S.rounds||0)>=RM){ ctFold(S); if(ag)agMemSet(ag,G.user,'fold',p.id); relNegOut(p,G.user,'fold'); r.st=r.st==='market'?'market':'fold'; r.msg+=` 정해 둔 협상 횟수(${RM}회)를 다 썼습니다. ${dsh(S.fold)}부터 다시 제안해 주십시오.`; } else r.msg+=ctLastTxt(S,RM); return r; };
  /* 강경형·대형 에이전트는 원하는 기간보다 짧으면 받지 않는다 */
  if(T)T={...T,bonus:0}; /* 비FA 다년계약은 계약금이 없다(실제화) */ const po=T&&T.pm&&T.pm.po>0?T.pm.po:0; if(T&&T.pm&&po&&!postClauseOk(p,years,po)){ T={...T,pm:{...T.pm,po:0}}; } const J=extJudge(p,annual,years,G.user,acc,extCutEq(T,years,annual),T&&T.pm?T.pm.po:0); /* AI 다년계약과 같은 판정(계약 2단계) · 감액 한도(제보 11-17) */
  if(J.st==='min')return fin({ok:false,st:'no',msg:`${who}: ${years}년으로는 이야기가 안 됩니다. 최소 ${extMinY(p)}년은 보장해 주셔야 합니다.`});
  if(J.st==='post'){ const fy=postFreeYears(p); return fin({ok:false,st:'no',post:true,msg:`${who}: 해외 진출 꿈이 큰 선수입니다. 포스팅 특약 없이 ${years}년 묶이는 계약은 하지 않겠습니다. 특약을 넣거나 ${fy}년 이하로 제안해 주십시오.`}); } /* 12-17 (61p) */
  /* 감액 한도(제보 11-17): 보장 기간이 있어도 지금 연봉에서 한도 넘게 깎는 다년계약은 받지 않는다. 역제안을 받아들인 경우도 같다 */
  if(J.st==='cut'&&extHeld(p)&&J.fl>=extHeldFloor(p,years)){ if(ag)agRelAdd(ag,-1,`${p.name} 다년계약 감액 한도 초과 제안`); return fin({ok:false,st:'no',cut:true,held:true,msg:`${who}: 계약이 남아 있습니다. ${J.fl>=p.sal?`지금 연봉 ${money(p.sal)} 아래로는 연장하지 않습니다.${extVolOk(p)&&years<2?` 2년 이상 보장하면 최대 ${EXT_VOL_CUT*100}%까지는 낮춰 받겠습니다.`:''}`:`${years}년 보장이면 연 ${money(J.fl)}(최대 ${EXT_VOL_CUT*100}% 삭감)까지는 받겠습니다.`}`}); }
  if(J.st==='cut'){ if(ag)agRelAdd(ag,-1,`${p.name} 다년계약 감액 한도 초과 제안`); return fin({ok:false,st:'no',cut:true,msg:`${who}: 지금 연봉이 ${money(p.sal)}입니다. ${J.fl>=p.sal?`${years}년 보장으로는 지금보다 낮게 받지 않습니다. 연 ${money(J.fl)} 이상이어야 이야기가 됩니다.`:extFloor(p,1)>=p.sal?`${years}년 보장이면 지금보다 ${Math.round((1-J.fl/p.sal)*100)}% 낮은 연 ${money(J.fl)}까지는 받겠지만 그 아래로는 안 됩니다.`:`다년계약이라도 연 ${money(J.fl)} 아래로는 받을 수 없습니다(감액 한도).`}`});  }
  /* FA를 1년 앞둔 대어: 시장 평가를 받아 보겠다며 요구보다 확실히 높아야 움직인다 */
  if(J.st==='market'&&J.hold)return fin({ok:false,st:'market',msg:`${who}: 선수가 FA 시장에서 평가를 받아 보고 싶어 합니다. 금액과 관계없이 이번에는 다년계약을 하지 않겠습니다.`}); /* 12-19 hold-out (extMktHold) */
  if(J.st==='market'){ if(J.low)agRelAdd(ag,-1,`${p.name} 다년계약 낮은 제안`); return fin({ok:false,st:'market',msg:`${who}: 선수가 FA 시장 평가를 받아 보고 싶어 합니다. 연 ${money(d)} 이상이 아니면 시즌 뒤 시장에 나가겠습니다.`}); }
  /* 에이전트는 첫 제안을 그대로 받지 않는다: 요구에 가까우면 조금 올린 역제안을 낸다(카드에서 수락 가능, 그대로 다시 내도 수락) */
  if(J.st==='counter'){ const c=J.c; let ft=null; if(T){ ft=extCutFit(termsFit(T,D,c,years,[...lk,'bonus'],agPref(ag)),extFloor(p,years),years,[...lk,'bonus']); /* 계약금 없이 연봉으로 맞춘다 */ if(!ft)return fin({ok:false,st:'no',msg:`${who}: 거의 다 왔지만 잠그신 조건만으로는 차이를 메울 수 없습니다. ${ctUnlockTip(ag,lk)}`}); }
    p.extCounter={annual:ft?Math.ceil(termsVal(ft,D)):c,years,until:G.day+7,y:G.year,...(ft?{terms:ft}:{})}; return fin({ok:false,counter:true,st:'counter',msg:`${who}: ${agSay(ag,'ctr',p.id*7+(S.rounds||0))} ${ft?termsTxt(ft,false):`${years}년 연 ${money(c)}(총 ${money(c*years)})`}이면 바로 사인하겠습니다.`}); }
  if(J.st==='ok'){ delete p.extCounter; ctReset(S); delete p.extNg; const now=(G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre'; /* 시즌이 끝난 뒤~개막 전 합의는 다가오는 시즌부터 */
    if(G.contract&&!G.contract.done&&G.contract.ended.includes(p.id)){ G.contract.ended=G.contract.ended.filter(x=>x!==p.id); if(G.contract.neg)delete G.contract.neg[p.id]; delete p.newSal; }
    if(T&&T.pm)T={...T,pm:{...T.pm,d:G.day}}; /* 보강 약속은 합의한 날부터의 영입을 센다 */
    const pay=T?T.annual:annual; const tx=T?termsTxt(T,false):`${years}년 연 ${money(annual)}(총 ${money(annual*years)})`;
    woSalRaise(p,pay); extCutMood(p,pay,p.sal); extMark(p);
    if(now){ p.sal=pay; p.yrs=years; p.cyrs=years; p.faC=true; p.ext=true; { const C=G.contract; if(C&&C.neg)delete C.neg[p.id]; if(C&&C.ended)C.ended=C.ended.filter(x=>x!==p.id); delete p.newSal; delete p.hold; } } /* 다년계약을 맺었으면 연봉 미계약 협상은 끝(개막 직전 자동 합의가 덮어쓰지 않게) */ else p.extNext={annual:pay,years,...(T?{terms:T.opt>0?{...T,optC:T.optC||optCrit(p)}:T}:{})};
    if(T&&now)termsApply(p,T,'ext',ctSeason()); else if(T&&T.bonus>0)ledgerMe('faB',T.bonus); /* 다음 시즌 계약: 계약금만 지금 주고 나머지 조건은 새 계약이 시작될 때 반영 */
    if(now&&!T)termsClear(p); story(p,`비FA 다년계약 ${T?termsTxt(T,true):`${years}년 연 ${money(annual)}`}`,'move');
    addLog(`${p.name}와(과) 비FA 다년계약에 합의했습니다. ${tx}.`);
    if(ag){ agRelAdd(ag,3,`${p.name} 다년계약`); agDealAdd(p,G.user); agMemSet(ag,G.user,'ok',p.id); } relNegOut(p,G.user,'ok',pay,years);
    capOwnerOk(cc,`${p.name} 다년계약`);
    return {ok:true,st:'ok',now,msg:`${who}: ${T?termsTxt(T,true):`${years}년 연 ${money(annual)}`}에 합의했습니다. ${now?'바로 적용됩니다.':'다음 시즌부터 적용됩니다.'}${p.postPromise?` 앞서 한 ${p.postPromise}년 포스팅 허락 약속은 그대로 남습니다(그해 포스팅 요청 때 지키거나 어겨야 합니다).`:''}`}; }
  if(ag&&J.low){ agRelAdd(ag,-2,`${p.name} 다년계약 무리한 제안`); agMemSet(ag,G.user,'low',p.id); } if(J.low)relNegOut(p,G.user,'low');
  /* 에이전트는 정확한 하한 대신 조금 높여 부른다(친하면 더 정확히) */
  const pad=ag?(agRel(ag)>=60?.01:agRel(ag)>=40?.03:.06):.02; const hint=Math.min(vetExtLimit(p,years),round5(d*(1+pad+hn('x'+G.year,p.id)*.03)));
  return fin({ok:false,st:'no',msg:`${who}: ${T?`${years}년이면 ${termsTxt(termsDemand(p,'ext',{annual:hint,years}),true)}${D&&D.ntc?' · 트레이드 거부권':''} 안팎`:`${years}년이면 연 ${money(hint)} 안팎`}은 되어야 생각해 보겠습니다.${ag&&ag.style==='hard'?' 그 아래로는 내려가지 않습니다.':''}`});
}
/* cafe 11-27: growth runs to the development type's end (normal 28), so 25~27-year-olds with room keep more of the youth weight (aiGrowOn/aiGrowEnd in 16_trade: own player, off in world build) */
function keepScore(p){ return ovr(p)+Math.max(0,potAI(p)-ovr(p))*(p.age<=22?.4:p.age<=24?.28:aiGrowOn()?Math.max(.1,.28*clamp((aiGrowEnd(null,p)-p.age+.5)/3.5,0,1)):.1)+(p.faC?3:0)+(p.age>=26&&p.age<=33?1.2:0); }
/* 방출 후보 풀: 육성선수는 빼고, 남길 가치가 낮은 순. 연봉 협상 중(미계약) 선수도 넣는다: 겨울에는 재계약 대상 대부분이 미계약이라 빼면 신입·주력만 남는다(커뮤니티 제보 11-11). 방출하면 협상 목록에서도 빠진다(toFree) */
/* Release decisions (owner 11-28, cafe 고양스톰 김태환: a 100-defense 2B/SS was cut as a weak bat): cut lists rank by keepScore (overall + potential room)
   plus position value (pvShift, the same value lineups/trades/FA/waivers use), so glove-first middle infielders and catchers are not cut on the bat alone.
   Every club the same; off while the new-game world is built (start world unchanged). */
function relKeep(p){ return keepScore(p)+(WORLD_BUILD?0:pvShift(p)); }
function trimPool(){ return domestic(G.user).filter(p=>!p.ys).sort((a,b)=>relKeep(a)-relKeep(b)); }
const trimUnsigned=p=>!!(G.contract&&!G.contract.done&&(G.contract.ended||[]).includes(p.id));
/* 방출 후보 추천 (cafe 12-06y "방출명단 ai가 추려서"): staff advice only, the user still releases by hand. Read-only (no G writes, no RNG).
   Order = the same keep ranking as the 정리 list (relKeep); reasons use only what the screens show: current rating (scout view), scout star,
   this season's 2군 line, depth rank at the position, salary. 3~8 candidates, one line each. */
const REL_ADV_SLOT={C:3,'1B':2,'2B':2,'3B':2,SS:2,LF:2,CF:2,RF:2,DH:1,SP:7,RP:10};
const relAdvGrp=p=>p.isP?(isSPr(p)?'SP':'RP'):p.pos;
function relAdvice(tid){ tid=tid??G.user; if(tid==null||!G.teams||!G.teams[tid]||(tid===G.user&&G.unemp))return [];
  const all=domestic(tid).filter(p=>p.team===tid&&!p.ys); if(all.length<4)return [];
  const pool=all.slice().sort((a,b)=>relKeep(a)-relKeep(b)||a.id-b.id);
  const rep=p=>{ try{ return scoutReport(p)||null; }catch(e){ return null; } };
  const cur=p=>{ const rp=rep(p), c=rp&&rp.cur; return Number.isFinite(c)?c:ovr(p); };
  const star=p=>{ const rp=rep(p); if(!rp||rp.ofp==null)return null; try{ const T=potTierP(rp,p); return T&&T.st!=null?T.st:null; }catch(e){ return null; } };
  const C=new Map(all.map(p=>[p.id,cur(p)])), by={}; for(const p of all)(by[relAdvGrp(p)]=by[relAdvGrp(p)]||[]).push(p);
  for(const k in by)by[k].sort((a,b)=>C.get(b.id)-C.get(a.id)||a.age-b.age||a.id-b.id);
  const V=all.map(p=>C.get(p.id)).sort((a,b)=>a-b), med=V[Math.floor(V.length/2)], out=[];
  for(const p of pool.slice(0,Math.max(16,Math.ceil(pool.length*.3)))){ const c=Math.round(C.get(p.id)), st=star(p), g=relAdvGrp(p), rk=by[g].indexOf(p)+1, slot=REL_ADV_SLOT[g]||2, cost=relCost(p).tot, R=[];
    if(p.age>=31&&c<med&&(st==null||st<=2))R.push(`${p.age}세 · 현재 ${c}${st!=null?` · 잠재력 ★${st}`:''} · 더 성장하기 어렵습니다`);
    if(rk>slot+(p.isP?2:1))R.push(`${posLabel(p)} ${rk}번째 · 앞에 ${rk-1}명이 있어 1군 기회가 적습니다`);
    const h=p.hist?seasonTotal(p,G.year,'퓨처스'):null; if(h){ if(p.isP&&(h.outs||0)>=45){ const e=pRate(h).era; if(e>=6)R.push(`2군 ERA ${e.toFixed(2)}(${Math.floor(h.outs/3)}이닝) · 최근 2군 성적이 나쁩니다`); } else if(!p.isP&&(h.pa||0)>=60){ const o=bRate(h).ops; if(o<.6)R.push(`2군 ${h.pa}타석 OPS ${fmt3(o)} · 최근 2군 성적이 나쁩니다`); } }
    if((p.sal||0)>=200&&c<med)R.push(`연봉 ${money(p.sal)}에 비해 기량이 낮습니다${cost?` · 방출 정산 ${money(cost)}`:''}`);
    if(R.length)out.push({id:p.id,p,why:R[0],more:R.slice(1),cost});
    if(out.length>=8)break; }
  for(const p of pool){ if(out.length>=3)break; if(out.some(x=>x.id===p.id))continue; const c=Math.round(C.get(p.id)), st=star(p); out.push({id:p.id,p,why:`현재 ${c}${st!=null?` · 잠재력 ★${st}`:''} · 팀 안에서 남길 가치가 가장 낮은 편입니다`,more:[],cost:relCost(p).tot}); }
  return out; }
function trimCands(n){ return n>0?trimPool().slice(0,n):[]; } /* 한도 이하(음수)면 아무도 고르지 않는다: slice(0,-k)는 거의 전원을 돌려준다 */
/* 일괄 방출(카페 피드백 11-09v): 후보 풀 안의 선수만, 한 명씩 방출과 같은 releasePlayer로(정산금·웨이버 그대로) */
function relPick(ids){ const S=new Set((ids||[]).map(Number)); return trimPool().filter(p=>S.has(p.id)); }
function releaseMany(ids){ const L=relPick(ids), cost=L.reduce((s,p)=>s+relCost(p).tot,0); L.forEach(p=>releasePlayer(p.id)); return {n:L.length,cost}; }
/* 방출 정산금(KBO: 웨이버 공시한 선수의 그 시즌 잔여 연봉은 구단이 준다, 다년·FA 보장액도 남는다. 공략 방지 11-14):
   그 시즌 남은 연봉 100%(시즌 중이면 남은 기간 몫, 개막 전이면 계약한 연봉 전부) + 그 뒤 보장 연수 80% + 이미 합의한 다음 시즌 다년계약 80%.
   결산 뒤 겨울에는 올해 연봉을 다 줬고, 해마다 협상하는 연봉은 아직 계약 전이라 보장이 아니다. 우리·AI 같은 식 */
const REL_FUT=.8;
const relSettled=()=>!!(G.last&&G.last.y>=G.year); /* 올해 결산을 마쳤다(올해 연봉은 다 줬다) */
function relAgreedPrePay(p){ const C=G.contract; return !WORLD_BUILD&&period()==='pre'&&trimUnsigned(p)&&(C.tid??G.user)===p.team&&C.y+1===G.year&&C.neg?.[p.id]?.st==='ok'&&Number.isFinite(p.newSal)?Math.max(MIN_SAL,minSalOf(G.year),p.newSal):null; }
function relCurFrac(p){ if(relSettled())return 0; const per=period(); if(per==='pre'&&(p.hold||(trimUnsigned(p)&&relAgreedPrePay(p)==null)))return 0; if(per==='season'||per==='pre'){ const [a,b]=payWin(G.year), start=per==='season'?Math.max(a,G.day):a, m=milPeriod(p); const away=m?Math.max(0,Math.min(b,m.until)-Math.max(start,m.from)):0; return clamp((b-start-away)/(b-a),0,1); } return 0; }
function relCost(p){ if(!p||p.foreign||(p.stfOf&&p.stfOf.tid===G.user))return {cur:0,next:0,fut:0,tot:0}; /* stfOf: 방출 대신 은퇴(stfRelease) */ const c0=Math.round((relAgreedPrePay(p)??p.sal??0)*relCurFrac(p)); const left=(p.yrs||1)-(relSettled()&&G.rolled===G.year?0:1); /* 계약 넘김(rolled) 뒤 겨울에는 남은 연수가 모두 다음 시즌부터 */ const fut=p.faC?Math.round(p.sal*Math.max(0,left)*REL_FUT):0, next=p.extNext?Math.round(p.extNext.annual*p.extNext.years*REL_FUT):0; const cur=c0+fut; return {cur,next,fut,tot:cur+next}; }
function releasePlayer(id){
  const p=G.players[id]; if(!p||p.team!==G.user||userRole()!=='pro')return; /* audit 12-13: not while out of a pro job */
  if(p.foreign){ releaseForeign(id); return; }
  if(p.stfOf&&p.stfOf.tid===G.user&&typeof stfRelease==='function'){ stfRelease(p); return; } /* 은퇴 후 스태프 합의 선수: 무적으로 풀지 않고 지금 은퇴해 합의한 자리로 */
  const c=relCost(p), cost=c.tot, cd=capDeadAmt(p,G.user); payOut(G.user,cost,'rel'); /* 상한에 남는 금액은 방출 전 계약으로 미리 잰다 */
  addLog(`${p.name}을(를) 방출했습니다.${cost?` 정산금 ${money(cost)}${c.next?`(다음 시즌 확정 계약 ${money(c.next)} 포함)`:''}.`:''}${cd?` ${cd.y}시즌 경쟁균형세 상한 합계에는 연봉 ${money(cd.a)}이 그대로 남습니다.`:''} ${wvNeed(p)?`${WV_DAYS}일 동안 웨이버 공시되고, 다른 구단이 데려가면 남은 계약을 이어받아 정산금은 돌려받습니다.`:'다른 구단과 계약할 때까지 무적 선수로 남습니다.'}`);
  /* 연봉 협상 명단(ended)은 toFree의 mvLog가 합의액을 연봉으로 확정한 뒤 정리한다(검수 11-09g: 먼저 빼서 합의 연봉을 잃고 옛 연봉으로 승계) */
  for(const k in G.lineup) if(G.lineup[k]===id)delete G.lineup[k];
  toFree(p,`${tname(G.user)}에서 방출`,cost); /* 웨이버 공시 뒤 아무도 데려가지 않으면 무적 선수로 남는다 */
}
/* 치명 실수 경고(사용자 11-21: 교체할 수 없는 기간에 외국인 방출을 알려 달라). 확인 창이 보여 줄 '되돌릴 수 없는 숨은 결과'만 고른다. 모두 읽기 전용: G를 바꾸지 않고 난수도 쓰지 않는다 */
function fRelNoRepl(p){ if(!p||!p.foreign||period()!=='season')return null; const kind=p.foreign==='아시아'?'아시아쿼터':'외국인';
  if(G.day>foreignDL())return `올 시즌에는 ${kind} 선수를 새로 데려올 수 없습니다(등록 마감 ${dmd(foreignDL())} 지남).`;
  if(fReplLeft(p.team??G.user,p.foreign)<=0){ if(p.ftmp)return '정식 계약 교체 횟수를 모두 사용했습니다. 자격을 충족하는 부상 대체는 별도입니다.'; return `올 시즌에는 ${kind} 선수를 새로 데려올 수 없습니다(시즌 중 교체 ${fReplMax(p.foreign)}회를 다 씀).`; }
  return null; }
/* 방출해도 내는 외국인 보장 연봉: releaseForeign·fDeadAdd와 같은 조건(개막 전, 결산 뒤 다음 시즌 계약이 확정된 선수). 개막 뒤에는 이미 올해 지출에 들어 있어 0 */
function fRelOwed(p){ if(!p||!p.foreign||p.ftmp||p.team==null)return 0; const y=sponSeason(); if(p.joinY>y||!fNextOwed(p))return 0; if(G.sea&&G.sea.y===y&&G.cal&&G.day>=G.cal.open)return 0; return p.sal||0; }
/* 포수를 모두(또는 뛸 수 있는 포수를 모두) 내보내는지: 주 포지션 포수와 포수 숙련 50 이상만 포수로 센다. 육성선수는 뺀다 */
const canC=p=>!p.isP&&!p.ys&&(p.pos==='C'||((pexpOf(p)||{}).C||0)>=50);
function catcherLeftWhy(tid,outIds,inIds){ const out=new Set((outIds||[]).map(Number)); const L=playersOf(tid); if(!L.some(p=>out.has(p.id)&&canC(p)))return null;
  const stay=[...L.filter(p=>!out.has(p.id)),...(inIds||[]).map(id=>G.players[id]).filter(Boolean)].filter(canC);
  if(!stay.length)return '우리 팀에 포수가 한 명도 남지 않아 다른 포지션 선수가 포수를 봅니다.';
  if(!stay.some(p=>healthyAt(p)))return `남는 포수 ${stay.length}명이 모두 부상 등으로 뛸 수 없어 당분간 다른 포지션 선수가 포수를 봅니다.`;
  return null; }
/* 방출 경고 문장 목록(없으면 null). 선수 상세·외국인 시장 방출 확인이 같은 문장을 쓴다 */
function relWarn(p){ if(!p||p.team==null)return null; const W=[]; const nr=fRelNoRepl(p); if(nr)W.push(`지금 방출하면 ${nr}`);
  const ow=fRelOwed(p); if(ow)W.push(`방출해도 ${sponSeason()}시즌 보장 연봉 ${money(ow)}(${Math.round(ow/USD)}만 달러)은 그대로 냅니다.`);
  const c=catcherLeftWhy(p.team,[p.id]); if(c)W.push(`방출하면 ${c}`);
  return W.length?W:null; }
function needScore(tid,p){
  if(aiRecruitOn(tid)&&p.team==null&&!p.foreign&&p.faFrom!=null)return aiFaFit(tid,p).gain>2?1:0;
  const C=faPC(); let d=C&&C.dep.get(tid); if(!d){ d=_rosM&&_rosM.get('tvOK')&&tid!==G.user?rosterMemo('dep'+tid+':'+(PROJ_LENS?1:0)+(PROJ_FX?1:0),()=>depth(tid)):depth(tid); if(C)C.dep.set(tid,d); } /* perf 12-10: AI trade search (roster frozen, tvOK) scores hundreds of packages per club; the depth chart is built once per club there */ const o=ovr(p); /* FA 하루 입찰 중에는 구단별 뎁스를 한 번만(01_rules faPC) */
  if(p.isP){ const arr=isSPr(p)?d.sp.map(spV):d.pen.map(penV); return arr.length&&o>Math.min(...arr)+2?1:0; }
  return d.start.length&&o>Math.min(...d.start.map(x=>ovr(x)))+2?1:0; }

/* 계약 표기: "FA 4년 중 2년차", 보류권은 "3시즌 뒤 FA". 전체 연수(p.cyrs)는 계약 때 기록하고, 예전 저장은 FA 체결 연도로 거꾸로 계산한다 */
function ctSeason(){ return G.rolled===G.year?G.year+1:G.year; }
/* cafe 12-17 (78원): the offseason keeps yrs while he serves on the FA assessment day (ctMilPause), so the last contract season moves back one season for each
   coming assessment he is still serving. Same rule for every club. Read only, no RNG */
function ctLastSeason(p){ const s0=ctSeason(); let e=s0+Math.max(1,p&&p.yrs||1)-1; if(!p||!p.faC||p.foreign||typeof milPeriod!=='function'||!milPeriod(p))return e;
  for(let s=s0;s<=e&&s<=s0+12;s++)if(milOn(p,s===G.year?faAssessDay():dnum(s,11,1)))e++; return e; }
function ctInfo(p){ if(!p||!p.faC)return null; const left=Math.max(1,p.yrs||1); let tot=p.cyrs;
  if(!tot)tot=!p.ext&&p.lastFA!=null?left+Math.max(1,ctSeason()-p.lastFA)-1:left;
  tot=Math.max(tot,left); return {tot,k:tot-left+1,left,last:left===1}; }
/* FA 자격까지 남은 시즌 수(이번 시즌 포함): 등록 연수와 재자격(직전 FA 회차 후 4시즌) 중 늦은 쪽. 계약 만료와는 다르다(FA 계약은 ctInfo) */
/* owner 12-04 FA re-qualification (KBO): after an FA signing (lastFA = that winter) a player is FA-eligible again only after 4 more seasons, i.e. from the winter of season lastFA+4.
   Military seasons (on duty on Nov 1, same test as the offseason) don't count. Off in buildWorld (new-game world unchanged). */
function faRqOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0); }
function faRqY(p){ if(!p||p.lastFA==null)return null; let y=p.lastFA+4; if(faRqOn()&&typeof milPeriod==='function'&&milPeriod(p))for(let s=p.lastFA+1;s<=y&&s<=p.lastFA+12;s++)if(milOn(p,dnum(s,11,1)))y++; return y; }
/* the FA contract ending this winter (season y) leaves him a reserve, not an FA */
function faRqWait(p,y){ return faRqOn()&&!!p&&p.lastFA!=null&&p.faHold==null&&y<faRqY(p); }
/* current FA deal (no club option pending) ends before re-qualification: after it he stays with the club as a reserve */
function faRqHold(p){ if(!faRqOn()||!p||!p.faC||p.ext||p.lastFA==null||p.faHold!=null||p.foreign)return false; if(ctOn(p)&&p.cOpt&&!p.cOpt.used)return false; const end=ctLastSeason(p); return end<faRqY(p); }
function faLeft(p){ const n=Math.max(0,faSvc(p)-(p.svc||0)); const re=p.lastFA!=null?faRqY(p)-ctSeason()+1:0; return Math.max(1,n,re,ovsRetFaLeft(p,ctSeason())); } /* posting returnee: 4 seasons back home (cafe 12-03) */
function ctText(p){ if(G.fa&&(G.fa.pool||[]).includes(p.id)&&!p.faC&&!p.ext&&(p.team==null||!G.fa.closed))return p.team==null?'FA 미계약':'FA 신분 · 협상 중'; /* 지금 FA인 선수를 다음·올 시즌 뒤 FA로 보이던 것(사용자 피드백 11-05) */
  // A future agreement can overlap the final season of the current deal.
  if(p.extNext)return `다년 ${p.extNext.years}년 합의`;
  const c=ctInfo(p); if(c){ const kind=p.ext?'다년':'FA'; const ox=(ctOn(p)&&p.cOpt&&!p.cOpt.used?` · 구단 옵션 ${p.cOpt.y}년`:'')+(ctOn(p)&&p.pOut&&!p.pOut.used?` · ${p.pOut.y}시즌 뒤 옵트아웃`:''); return (c.tot===1?`${kind} 1년 계약`:c.last?`${kind} ${c.tot}년 중 마지막 해`:`${kind} ${c.tot}년 중 ${c.k}년차`)+ox+(faRqHold(p)?` · 계약 만료 뒤 보류(재자격 ${faRqY(p)} 시즌 뒤)`:'')+(typeof milServing==='function'&&milServing(p)?(m=>` · 군 복무로 계약 정지(연봉 지급 정지${m&&m.until?` · ${dmdY(m.until)} 전역 뒤 이어짐`:''})`)(milPeriod(p)):''); } /* cafe 12-17 78원: service pauses the contract (offseason keeps yrs) and the pay */
  if(p.retAsk&&p.retFrom!=null&&p.team==null)return `해외 복귀 · ${tshort(p.retFrom)} ${typeof ovsRetPost==='function'&&ovsRetPost(p)?'보류(원소속 구단과만 계약, FA 아님)':'우선협상 중'}`; /* 포스팅 복귀 선수는 FA가 아니다(카페 11-17) */
  if(p.foreign){ const end=p.fMulti; return p.team!=null&&end>=sponSeason()?`2년 계약 · ${end-1}~${end}시즌`:'1년 계약'; }
  if(typeof milServing==='function'&&milServing(p)){ const m=milPeriod(p); return `군 복무 중(FA 연차·연봉 지급 정지${m&&m.until?` · ${dmdY(m.until)} 전역`:''})`; } /* 복무 중에는 FA 연차가 쌓이지 않고 FA 신청도 못 한다(플레이 테스트 11-13) */
  const n=Math.max(0,faSvc(p)-(p.svc||0)); const off=G.rolled===G.year;
  /* 등록 연수를 채운 선수: 재자격(직전 FA 후 4시즌)이 남았으면 그만큼, 아니면 이번(다음) 시즌 뒤 */
  const m=faLeft(p);
  if(n===0&&p.age>37)return '단년 계약';
  return m>=2?`${m}시즌 뒤 FA`:off?'다음 시즌 뒤 FA':'올 시즌 뒤 FA'; }
