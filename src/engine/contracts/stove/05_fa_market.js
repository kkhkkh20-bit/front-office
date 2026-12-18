/* FA 기대 WAR(11-12, 커뮤니티 beeseo: AI가 능력치만 보고 1~2 WAR 선수에게 15억 넘게 썼다).
   최근 3시즌 1군 WAR을 최근 해에 더 무게(5·4·3)로 평균내고 리그 평균 쪽으로 25% 당긴 뒤, 31세부터 해마다 7%씩 깎는다(계약 기간 평균 하락).
   1군 기록이 거의 없으면(합계 1시즌 미만) null: 능력치 기준을 그대로 쓴다 */
function faExpWar(p){ const y0=G.year; const by={}; let pa=0; for(const h of (p.hist||[])){ if(h.src==='import'||h.lvl!=='1군'||h.y<y0-3||h.y>y0)continue; by[h.y]=(by[h.y]||0)+(warOf(h,p)||0); pa+=p.isP?(h.outs||0)/3*4.3:(h.pa||0); }
  if(pa<350)return null; const ys=Object.keys(by).map(Number).sort((a,b)=>b-a).slice(0,3); const W=[6,3,1]; let s=0,w=0; ys.forEach((y,i)=>{ s+=by[y]*W[i]; w+=W[i]; }); let e=w?s/w:0; e=e*.85+1*.15; /* FA 시즌·최근 해에 무게(카페 11-13: 최근 2년 스텝업한 선수가 3년 평균으로 헐값이 됐다) */ if(p.age>=31)e*=Math.max(.5,1-(p.age-30)*.07); return Math.max(0,e); }
/* AI가 내는 연봉 상한: 기대 WAR × WAR당 시장가(5.5억, 실제 KBO FA 연평균은 대략 WAR당 5~6억: 안치홍 4년 72억·채은성 6년 90억) × 물가, 우승 경쟁 구단은 15% 더 */
function faWarCap(t,p){ const e=faExpWar(p); if(e==null)return null; return Math.max(MIN_SAL*2,round5(e*550*ecoIdx(sponSeason())*(t.mode==='contend'?1.15:1))); }
// Extra competition for an impact free agent is a club decision. A high
// compensation grade alone is not evidence of performance. Do not feed this
// bidding premium back into the market's calculation of the player's ask.
function aiFaImpact(p){
  const o=ovr(p);
  if(o>=62)return true;
  if(o<54)return false;
  const career=faExpWar(p);
  // A big platform year still needs support from a multi-season estimate.
  // Use the same completed season when negotiations run into January.
  return career>=3||o>=60&&career>=2||career>=2.25&&seasonWar(p,G.fa?.y0??G.year)>=3.5;
}
function aiFaChase(t,p,years=p?.ask?.years){
  if(!t||!p||!aiRecruitOn(t.id)||!faRzOn()||p.team!=null||p.foreign||p.faFrom==null||
     !p.ask||!years||p.age+years-1>36||t.cash<0)return 0;
  if(!aiMarketReady(t)||!aiFaImpact(p))return 0;
  const own=p.faFrom===t.id, plan=planOf(t);
  if(plan==='tight'||plan==='build'&&!own&&p.age>=29)return 0;
  const fit=aiFaFit(t.id,p);
  if(fit.wins<(own?.65:1.15))return 0;
  const chase=own||plan==='win'||faTgt(t,p)||aiWinLv(t)===2;
  const room=aiPayrollPlan(t);
  if(!chase&&(!room?.push||room.room<p.ask.annual*.9))return 0;
  return (chase?.13:.08)+(fit.wins>=2.5?.05:0)+(room?.push||0)*.04;
}
function faWorth(t,p,years,quote){
  const worth=faWorthBase(t,p);
  const chase=aiFaChase(t,p,years);
  if(quote)quote.fit=chase;
  const limit=chase?Math.min(salCeil(),round5(worth*(1+chase))):worth;
  return Math.min(limit,vetValue(p,years??p.ask?.years));
}
/* review9 12-12 (team meetings): one formula for every club, the user's included: the market engine's AI valuation (faWorthBase's domestic branch) */
function faWorthAll(t,p,years){ const base=round5(Math.min(salCeil(),mktWTP(t,p,true)*(typeof planFaMul==='function'?planFaMul(t,p,true):1))); return Math.min(base,vetValue(p,years??p.ask?.years)); }
function faWorthBase(t,p){ if(t.id!==ME()&&!p.foreign)return round5(Math.min(salCeil(),mktWTP(t,p)*(typeof planFaMul==='function'?planFaMul(t,p):1))); /* AI 구단 평가는 시장 엔진(08_market_engine): 추가 승수 × 1승의 값 */ const pf=perfOvr(p,3); const base=(pf==null?ovr(p):pf*.6+ovr(p)*.4)+pvShift(p); const ab=gmAbOf(t.id); const af=(p.age<30?1.12:p.age<=32?1:p.age<=34?.75:.55)*(ab&&p.age>=30?1+(55-ab.money)/400:1); /* 재정 운영이 서툰 단장은 노장에게 더 쓴다 */ const w0=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),marketSal(base)*af*(t.id===p.faFrom?1.05:1)*(t.mode==='contend'?1.04:.94)*faMktNow()*(ovr(p)>=60?1.12:ovr(p)>=54?1.06:1)))); const wc=t.id===ME()?null:faWarCap(t,p); if(wc==null)return round5(Math.min(faTop(),w0*(faTgt(t,p)?faOverpay(t):1)*(t.id===ME()?1:faRoomPush(t,p)))); const pr=Math.min(1.5,faPoolPrem(p)*faPosPrem(t,p)); /* 시장 순위·희소성·구단 수요 웃돈은 합쳐서 +50%까지 */ return round5(Math.min(faTop(),Math.min(w0*pr,Math.max(w0*.7,wc*pr))*(faTgt(t,p)?faOverpay(t):1)*faRoomPush(t,p))); }
/* FA 시장 경쟁(카페 11-13): 이번 시장 상위 매물은 성적이 조금 모자라도 몸값이 오른다(1~3위 +35%, 4~8위 +15%). 성적(WAR) 상한은 능력 기준 몸값의 70% 아래로는 깎지 않는다 */
let _fpr={k:null,m:null};
function faPoolPrem(p){ const F=G.fa; if(!F||!F.pool)return 1; const k=G.year+':'+G.day+':'+F.pool.length; if(_fpr.k!==k||_fpr.g!==G){ const L=F.pool.map(i=>G.players[i]).filter(q=>q&&q.team==null).sort((a,b)=>ovr(b)-ovr(a)); _fpr={k,g:G,m:new Map(L.map((q,i)=>[q.id,i]))}; } const r=_fpr.m.get(p.id); return r==null?1:r<3?1.35:r<8?1.15:1; }
/* FA 시장 수요·공급(카페 11-13 beeseo·운영자): 같은 자리 비슷한 급(종합 -3 이내) 매물 수가 공급, 데려오면 주전이 바뀌고(그 자리 리그 4위 아래) 돈이 되는 AI 구단 수가 수요다.
   찾는 구단이 많고 매물이 적으면 오르고(최대 +20%), 매물이 넘치면 내려간다(최대 -10%). 그 구단 자리가 리그 7위 이하면 +8%, 9위 이하면 +12% */
let _fps={k:null,r:{}};
function faRanks(tid){ const k=G.year+':'+G.day; if(_fps.k!==k||_fps.g!==G)_fps={k,g:G,r:{}}; /* 다른 저장을 불러오면(같은 날짜여도) 새로 */ if(!_fps.r[tid]){ try{ _fps.r[tid]=slotRanks(tid); }catch(e){ _fps.r[tid]={}; } } return _fps.r[tid]; }
function faSupply(p){ const F=G.fa; if(!F||!F.pool)return 0; const sl=pSlot(p), o=ovr(p); return F.pool.map(i=>G.players[i]).filter(q=>q&&q.id!==p.id&&q.team==null&&pSlot(q)===sl&&ovr(q)>=o-3).length; }
function faDemand(p){ const sl=pSlot(p), cap=capOf(sponSeason()), a=(p.ask&&p.ask.annual)||0; return G.teams.filter(t=>t.id!==ME()&&t.id!==p.faFrom&&!t.indie&&t.cash>-3000&&needScore(t.id,p)>0&&((faRanks(t.id)[sl]||{}).rank||0)>=4&&cap-capPay(t.id)>=a*.7).length; } /* 데려오면 주전이 바뀌는 구단만 센다 */
function faSD(p){ const d=faDemand(p), s=faSupply(p); return {d,s,m:clamp(1+.06*(d-(s+1)),.9,1.2)}; }
function faPosPrem(t,p){ const F=G.fa; if(!F||!F.pool||t.id===ME())return 1; const rk=(faRanks(t.id)[pSlot(p)]||{}).rank||0; return faSD(p).m*(rk>=9?1.12:rk>=7?1.08:1); }
/* 구단주가 찍은 FA(꼭 필요한 자리 + 구단주 의지): 시장이 열릴 때 AI 구단마다 많아야 한 명. 우승형 구단주·올인·우승 도전일수록 잘 찍는다.
   찍힌 선수에게는 성적 상한을 넘겨 웃돈(올인 1.35배·우승형 1.25배·그 밖 1.15배)을 주고, 경쟁이 붙으면 끝까지 따라간다(오버페이) */
/* Review 11-25 (item C): a fully delegated GM never signs FAs (FA is not delegable, 72_delegate), so the club drifts far under the cap/floor while losing.
   On FA opening day, if we finished in the bottom three and next season's payroll is under the floor or half the cap, the front office says so once a year and points to the FA market and the delegation screen.
   Mail only (no automatic signing), no RNG; the same club data the cap screen shows (capInfo0). */
function faRoomHint(){ if(G.unemp||marketDelegated('domfa')||G.faHintY===G.year)return; const F=G.fa; if(!F||Object.keys(F.offers||{}).length)return; const nT=G.teams.length; let rk=0; try{ rk=rankOf(G.user); }catch(e){} if(!(rk>=nT-2))return;
  const c=capInfo0(G.user), fl=c.floor||0, low=fl>0&&c.pay<fl, half=c.pay<c.cap*.5; if(!low&&!half)return; G.faHintY=G.year;
  const pct=Math.round(c.pay/Math.max(1,c.cap)*100), ys=sponSeason();
  mail('운영팀',`연봉 여력 안내: FA 영입은 단장이 직접 합니다`,`올해 ${rk}위로 시즌을 마쳤습니다. ${ys}시즌 상위 40명 연봉은 ${money(c.pay)}, 상한 ${money(c.cap)}의 ${pct}%입니다.${low?` 하한 ${money(fl)}에 ${money(fl-c.pay)} 모자랍니다. 이대로 시즌을 마치면 미달분의 30% 이상을 발전기금으로 냅니다.`:''}\n\n지금은 국내 FA 영입을 직접 맡고 있습니다. 설정 › 업무 권한에서 운영팀에 맡길 수 있습니다. 영입·계약 → FA 시장에서 조건을 제시하거나, 주축 선수와 다년계약을 검토해 보세요. 맡긴 업무는 설정 › 업무 권한에서 확인할 수 있습니다.`,{kind:'FA',imp:true,acts:[{l:'FA 시장',a:'goWork',v:'FA시장'},{l:'권한 설정',a:'go',v:'cfg:auth'}]}); }
function faTgtPick(){ const F=G.fa; if(!F||!F.pool||F.tgt)return; F.tgt={}; const pool=F.pool.map(i=>G.players[i]).filter(p=>p&&p.team==null&&p.age<=33).sort((a,b)=>ovr(b)-ovr(a)).slice(0,10);
  const target=(t,L)=>{ if(t.indie||t.cash<0)return; const allIn=t.allIn===sponSeason();
    const ch=(allIn?.9:0)+(t.owner==='win'?.35:t.owner==='profit'?.05:.18)+(t.mode==='contend'?.15:0)+despOf(t)*.3; if(R()>=ch)return; /* 자리가 위태로운 단장도 대어를 찍는다(86b_dynasty) */
    const rk=faRanks(t.id), free=q=>((rk[pSlot(q)]||{}).rank||0)>=6&&!Object.values(F.tgt).includes(q.id); const p=WORLD_BUILD>0?L.find(free):faTgtBest(t,L.filter(free)); if(p)F.tgt[t.id]=p.id; };
  for(const t of G.teams)if(t.id!==ME())target(t,pool);
  if(marketDelegated('domfa')||marketDelegated('ownct'))withRng(rngHash('delegateFaTarget',F.y0,G.user),()=>withDelegateAiOffice(()=>target(team(G.user),pool.filter(faDelegateCanBid))));
}
/* Owner 11-24 (AI must sign FAs like a strong GM): the owner's target is the top-10 FA that adds the most wins at that club (market engine mktWins: gain over its current starter), a little more for players who will not decline during the deal,
   and only one the club can fit under its payroll limit (same check as faInterest). Old rule (first top-10 FA at a weak slot) stays for buildWorld. No randomness */
function faTgtBest(t,L){ const cap=capOf(sponSeason())*1.08*aiCapMul(t), pay=capPay(t.id); let best=null, bv=0; for(const q of L){ if(!q.ask||pay+q.ask.annual*.9>cap||faOutBlocked(t.id,q))continue; const v=mktWins(t,q)*(q.age<=29?1.1:q.age>=32?.85:1); if(v>bv){ bv=v; best=q; } } return best; }
/* 시장 개장 스카우트 보고: 자리별 수요·공급과 구단주가 찍은 선수 소문(스카우트 귀가 닿는 만큼만, 숫자 없이) */
function faMoodTxt(top){ try{ const L=[]; for(const p of top.slice(0,5)){ const x=faSD(p), pos=posLabel(p); if(x.d>=3&&x.s===0)L.push(`${p.name}: ${pos} 매물이 귀하고 찾는 구단이 많아 몸값이 뛸 것 같습니다.`); else if(x.s>=2||x.d===0)L.push(`${p.name}: 비슷한 ${pos} 매물이 많아 시간이 갈수록 값이 내려갈 수 있습니다.`); }
  const T=G.fa.tgt||{}; for(const [tid,pid] of Object.entries(T)){ if((+tid===ME()?withRng(rngHash('delegateFaRumor',G.year,G.day,pid),()=>R()):R())<.55&&G.players[pid])L.push(`${tshort(+tid)} 구단주가 ${G.players[pid].name} 영입을 직접 챙긴다는 얘기가 돕니다. 붙으면 값이 크게 오를 수 있습니다.`); }
  return L.length?'\n\n[시장 분위기]\n'+L.slice(0,6).join('\n'):''; }catch(e){ return ''; } }
/* 쓸 돈이 남는 구단은 더 쓴다(사용자 11-13: 가격은 선수 요구가 아니라 시장이 만든다. 구단은 연봉 여유를 채워 쓰고, 우승을 노리면 상한까지·가끔은 넘겨서도 쓴다).
   구단별 연봉 목표(상한 대비): 우승 도전+성적 우선 구단주 100%, 우승 도전 92%, 보통 82%, 수익 우선 70%, 리빌딩은 -8%p. 목표에서 모자란 만큼 FA 평가액을 올린다(최대 +40%). 빚이 있으면 올리지 않는다 */
/* 한 선수 연평균 상한: 웃돈이 겹쳐도 리그 상한의 20%를 넘지 않는다(실제 KBO 최고 연평균도 상한의 20% 안팎. 카페 11-13: 희귀 포지션 웃돈이 겹쳐 값이 치솟았다) */
const faTop=()=>Math.round(capOf(sponSeason())*.2);
function payTarget(t){ const pl=planOf(t); if(pl)return ({win:.94,star:.88,next:.84,build:.7,tight:.6}[pl])+(t.owner==='win'?.06:t.owner==='profit'?-.08:0)+(t.allIn===sponSeason()?.08:0); /* 운영 전략별 연봉 목표 */ const b=t.mode==='contend'?(t.owner==='win'?1:.92):t.owner==='profit'?.7:.82; return b-(t.mode==='rebuild'?.08:0)+(t.allIn===sponSeason()?.08:0); }
/* 남는 돈은 급이 높은 선수에게 몰린다(사용자 11-13: S급은 모두가 원하고, 어중간한 급은 값 차이가 벌어지는 게 시장). 특급(종합 60+)은 여유를 그대로, 주전급(56+)은 60%, 그 아래는 25%만 얹는다.
   돈이 없는 구단(현금 마이너스)·리빌딩 구단은 얹지 않는다: 그런 구단은 FA 대신 유망주를 모은다 */
function faRoomPush(t,p,ai){ if(!t||t.id===ME()&&!ai||(t.cash||0)<0)return 1; const cap=capOf(sponSeason()), r=finBidPayroll(t)/cap; const k=clamp(1+(finBidTarget(t,payTarget(t),cap)-r)*1.1,1,1.4); if(!p)return k; if(t.mode==='rebuild'&&p.age>=29)return 1;
  const o=ovr(p), st=o>=60?1:o>=56?.6:.25, ordinary=1+(k-1)*st;
  if(p.team!=null||p.foreign||p.faFrom==null||p.age+(p.ask?.years||1)>36)return ordinary;
  const plan=aiPayrollPlan(t);
  if(!plan?.push||!aiMarketReady(t)||p.ask?.annual>plan.room)return ordinary;
  const gain=aiFaFit(t.id,p).wins;
  // An established starter at the right position can be worth a competitive
  // bid even without a star's overall grade. The normal auction still decides.
  const need=clamp((gain-.5)/1.5,0,1);
  if(!need)return ordinary;
  const proven=clamp((faExpWar(p)??0)/2,0,1);
  return Math.max(ordinary,1+(.35+.05*proven)*plan.push*need);
}
function faTgt(t,p){ const F=G.fa; return !!(t&&p&&F&&!F.closed&&F.tgt&&F.tgt[t.id]===p.id); } /* 시장이 닫히면 찍은 선수도 끝(다음 해 다년계약 요구액에 옛 웃돈이 붙지 않게) */
function faOverpay(t){ return t.allIn===sponSeason()?1.35:t.owner==='win'||despOf(t)>=.5?1.25:1.15; } /* 자리가 위태로운 단장도 웃돈을 쓴다 */
/* 값이 내려와 그 구단 평가액 아래가 되면 관심이 커진다(싸면 구단이 붙는다): 평가액이 요구액의 2배면 +0.25까지 */
/* owner 11-26: last 1군 WAR per 10억 of asked salary, scaled by age (<=29 full, 30-31 .7, 32-33 .4, 34+ 0). 0..0.35, needs WAR>=1. Pure: no RNG */
function faValueBuy(p){ if(!p||!p.ask||p.foreign)return 0; const w=Math.max(seasonWar(p,G.year),seasonWar(p,G.year-1)); if(!(w>=1))return 0; const af=p.age<=29?1:p.age<=31?.7:p.age<=33?.4:0; if(!af)return 0; const v=w/Math.max(.5,p.ask.annual/1000); return clamp((v-.8)*.2,0,.35)*af; }
function faBargain(t,p){ if(t.id===ME()||p.foreign||!p.ask)return 0; return clamp((faWorth(t,p)/Math.max(MIN_SAL,p.ask.annual)-1)*.25,0,WORLD_BUILD?.25:.4); } /* owner 11-26: a falling ask should clear the market (cap .25 -> .4 outside world build) */
function faInterest(t,p,nc,meet){ /* meet: add the club's FA meeting bonus (53b); only the market loop asks for it, on its side stream */ /* nc: sign-and-trade view (cafe 11-23): the buyer owes no FA compensation, so the compensation factor, its cash check and the A-grade penalty are left out */
  const room=capOf(sponSeason())-capPay(t.id); const po=ovr(p)+hn('o'+t.id,p.id)*3; const vb=!WORLD_BUILD&&t.id!==ME()&&t.id!==p.faFrom?faValueBuy(p):0; const hd=!WORLD_BUILD&&!SOFT()&&t.id!==ME(); /* owner 11-26 (normal and hard; easy unchanged): AI clubs fill 80-100% of the cap, may go over it, and their owners cover the cash */ /* owner 11-26: value buys (cheap WAR, good age) are chased even over the usual cap/room lines */
  if(faOutBlocked(t.id,p))return 0;
  const pl=planOf(t); /* 운영 전략: 긴축 구단은 외부 FA를 잡지 않고, 유망주 수집 구단은 서른 넘은 외부 FA를 보지 않는다(자기 선수도 서른셋부터는 놓아준다) */
  const shortVeteran=!WORLD_BUILD&&p.age>=31&&ovr(p)>=60&&!retireVetRule(p)&&p.ask.years===1&&p.ask.annual<=marketSal(ovr(p)+pvShift(p))*1.15;
  if(pl==='tight'&&(t.id!==p.faFrom||p.ask.annual>=600&&(WORLD_BUILD||ovr(p)<60||needScore(t.id,p)<=0)))return 0; const bFill=hd&&pl==='build'&&t.id!==p.faFrom&&p.age<=35&&p.ask.years<=2&&capPay(t.id)<capOf(sponSeason())*.7; /* owner 11-29: a rebuilding club under 70% of the cap still signs short (1-2 year) veterans to fill the roster and flip at the deadline, like real rebuilds; normal/hard only */
  if(pl==='build'&&p.age>=(t.id===p.faFrom||planYears(t)>=3?33:31)&&!shortVeteran&&!bFill)return 0; /* owner 11-26 (later): rebuilding clubs keep their cap room and use it for salary-dump trades that bring draft picks (27_other_gms aiSalaryDump), then spend big in FA when the rebuild ends (aiTurnFA) */
  const tg=faTgt(t,p); if(t.id!==ME()&&capPay(t.id)+p.ask.annual*.9>capOf(sponSeason())*((t.id===p.faFrom?1.02:1)+(t.mode==='contend'&&t.cash>3000?.04:0)+(tg?.08:0)+(vb>=.15?.06:0)+(hd?.08:0))*(hd?Math.max(1,aiCapMul(t)):aiCapMul(t)))return 0; /* 지난해 초과 구단은 더 아끼고, 올인 구단은 넘겨도 산다 */
  if(t.id!==p.faFrom&&t.cash<-3000&&!hd)return 0;
  if(t.id!==p.faFrom&&ovr(p)<47)return 0;
  /* 보상 비용(보상금)을 계약 총액과 견준다: 몸값보다 보상금이 크면 외부 구단은 거의 손대지 않는다 */
  let compF=1; if(t.id!==p.faFrom&&!nc){ const ps=p.faPrevSal||p.sal||0; const cc=p.faGrade==='A'?ps*2:p.faGrade==='B'?ps:ps*1.5; { const T=Math.max(1,p.ask.annual*p.ask.years); const S=p.faGrade==='C'&&!WORLD_BUILD&&Math.max(ovr(p),mktBase(p))>=AI_MVP_O?Math.max(0,mktWTP(t,p)-p.ask.annual)*Math.max(1,p.ask.years):0; /* owner 12-05: for an MVP-class C-grade veteran the club also counts the value he gives over his salary (the compensation is paid once; a 35-year-old MVP drew almost no offers) */ compF=p.faGrade==='C'?clamp(1.4*(T+S)/(T+S+cc)-.4,.08,1):clamp(1-cc/Math.max(1,T*.8),.08,1); if(!WORLD_BUILD&&p.faGrade==='A'&&ovr(p)>=60)compF=Math.max(compF,.48); } /* C등급(35세 이상 등, 보상선수 없이 연봉 150%)은 보상금을 계약 총액에 얹는 비용으로 본다: 노장 FA에게 외부 제안이 거의 없던 문제(카페 11-11) */
    if(t.id!==ME()&&t.cash-cc<-2500&&!hd)return 0; } /* 보상금을 내면 현금이 크게 마이너스가 되는 AI 구단은 외부 FA를 포기한다 */
  const debt=t.id===p.faFrom&&t.id!==ME()&&(t.cash<-5000||capPay(t.id)>capOf(sponSeason())*1.1)?.35:1;
  if(t.cash<-8000&&t.id!==p.faFrom&&!hd)return 0;
  if(p.ask.annual>room*1.15&&t.owner==='profit'&&!tg&&!hd)return 0;
  if(p.ask.annual>room*(tg||vb>=.15||hd?1.8:1.5)&&!(hd&&capPay(t.id)+p.ask.annual<=capOf(sponSeason())*1.08))return 0;
  /* 연봉 총액이 낮은 구단(하한 근처)은 돈을 쓸 이유가 있다 */
  const capR=capPay(t.id)/Math.max(1,capOf(sponSeason())); const turn=aiTurnFA(t); const low=(turn?.3:0)+(WORLD_BUILD?(capR<.5?.22:capR<.65?.1:0):hd?(capR<.65?.45:capR<.8?.35:capR<.9?.2:capR<1?.1:0):(capR<.5?.35:capR<.65?.25:capR<.8?.15:0))+(t.cash>6000||hd?.08:0); /* owner 11-26: AI fills its cap room (was .22/.10 under 50%/65%; outside world build now .35/.25/.15 under 50/65/80%) */
  /* 운영 방향: 우승 도전은 상한 92%까지 채우려 적극적, 내년 도전은 25~30세를, 리빌딩은 서른 넘은 외부 FA를 거의 보지 않는다 */
  const st=t.id===ME()||t.id===p.faFrom?null:stanceOf(t); const stB=st==='win'?(capPay(t.id)<capOf(sponSeason())*.92?.15:0):st==='next'?(p.age>=25&&p.age<=30?.08:p.age>=32?-.1:0):st==='rebuild'?(p.age<=27?.1:p.age>=28&&!bFill?-.2:0):0; const plB=pl==='star'&&t.id!==p.faFrom&&planStar(t,p)?.25:0; /* 흥행 구단은 이름값·연고 스타에 달려든다 */
  const dB=t.id!==ME()&&t.id!==p.faFrom&&domFaMul(t,p)>1?.15:0; /* 독주 구단 FA·노리는 FA에 경쟁 구단이 달려든다 */
  const wl=hd&&typeof aiWinLv==='function'?aiWinLv(t):0, wB=wl===2&&ovr(p)>=54&&p.age<=33?(HARD()?.15:.12):wl===1&&ovr(p)>=54&&p.age<=30?.06:0; /* owner 11-26: a club whose title window is now (or next season) chases proven regulars; same cap/cash lines as above */
  return (WORLD_BUILD?(x=>x):(x=>Math.min(1,x)))(compF*clamp(.12+low+stB+plB+dB+wB+agDealBonus(agentOf(p),t.id)+(po-50)*.03+(t.mode==='contend'?.12:0)+needScore(t.id,p)*.18+faBargain(t,p)+(t.id===p.faFrom?.45:0)-(t.id!==p.faFrom&&p.faGrade==='A'&&!nc?.12:0)-(rosterN(t.id)>=ROSTER_MAX-1?.25:0)+(tg?.35:0)+vb+(meet?teamMeetingAiBonus('fa',t.id,p)*.1:0),0,WORLD_BUILD?1:1.6)*debt);
}
/* 요구액이 내려와 예전에 거절한 우리 제안이 이제 요구를 채우면, 선수가 그 제안을 다시 받아들인다(제보 11-19: 다른 구단 제안이 끝내 없었는데 걸어 둔 제안을 끝까지 거절하고 마감 때 원소속 구단과 그 절반도 안 되는 조건에 계약).
   요구를 채운 제안은 협상실에서 바로 낸 제안과 같게 본다(faNegotiate r>=1: hot) */
/* Home club's cheap re-sign at the 1-25 close (faClose): terms and whether that club would really make it */
function faHomeCheap(p){ const from=p.faFrom, t=team(from), low=Math.min(vetValue(p,1),Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.min((p.faPrevSal||p.sal)*.5,marketSal(ovr(p))*.45))))); return {from,low,years:p.age<=28?2:1,ok:from!==ME()&&!!t&&(p.age<=35||!WORLD_BUILD&&!retireVetRule(p))&&(aiVal(t,p)>=1||clubLegend(p,from))&&capPay(from)+low<=capOf(sponSeason())&&rosterN(from)<ROSTER_MAX}; }
/* Our offer's score as if the broken-off talk were reopened (faReopenOk sets mood to at least 45) */
function faScoreOpen(p,o){ const N=G.fa&&G.fa.neg, n=N&&N[p.id]; if(!n||!n.closed)return faScore(p,{tid:G.user,...o}); N[p.id]={...n,closed:false,mood:Math.max(n.mood,45)}; try{ return faScore(p,{tid:G.user,...o}); }finally{ N[p.id]=n; } }
/* cafe 11-22 follow-up (고양스톰): a player still unsigned 45 days after the open (the same mark as faReopenOk) takes our standing offer once it beats what he can really still get:
   the best valid AI bid, or with no AI bid both the home club's cheap re-sign and the free-agent ask (freeAsk). Before, a rejected offer stayed dead and a broken-off talk (n.closed / grace) deleted ours, so he drifted on and signed cheaper at home or as a free agent.
   AI bids already stand below the ask; this is the same rule for ours. No randomness */
function faLateFloorOk(p,o,sU){ if(o.annual<freeAsk(p))return false; const H=faHomeCheap(p); return !H.ok||sU>=faScore(p,{tid:H.from,annual:H.low,years:H.years}); }
function faRejRevive(p){ const F=G.fa; if(!F||G.unemp||p.team!=null)return false; const n=F.neg&&F.neg[p.id]; let o=F.offers&&F.offers[p.id]; const cut=!o&&!!(n&&n.cutO); if(cut)o=n.cutO; if(!o||!cut&&(!o.rej||n&&n.closed))return false;
  const late=!WORLD_BUILD&&G.day-F.openDay>=45&&!faOutBlocked(G.user,p); if(cut&&!late)return false;
  const meets=!cut&&offScore(o)>=faWantFor(p,G.user)*.97; let beats=false, last=false; if(!meets){ const L=Object.entries((F.ai&&F.ai[p.id])||{}).filter(([k,x])=>x&&faAiOk(+k,p,x)).map(([k,x])=>({tid:+k,annual:x.annual,years:x.years})), rv=faBestOf(p,L), sU=faScoreOpen(p,o), up=!rv||sU>=faScore(p,rv); beats=!!rv&&up; if(!rv&&late&&faLateFloorOk(p,o,sU))last=true; } /* 요구에 못 미쳐도 다른 구단이 낸 조건보다 나으면 더 나쁜 조건으로 가지 않는다: AI 제안은 요구 미달이어도 유효하므로 같은 규칙 */
  if(!meets&&!beats&&!last)return false;
  if(!WORLD_BUILD&&faOpenBids(G.user,p.id).length&&(faFundsCheck(p,o)||faCapCheck(p,o)?.ok===false))return false;
  if(cut){ n.closed=false; ctReset(n); delete n.fold; n.counter=null; n.mood=Math.max(n.mood,45); o=F.offers[p.id]={...o}; delete n.cutO; } else delete o.rej; const W=agNeg(p).self?'선수':'에이전트', why=meets?'요구 조건을 낮췄습니다.':beats?'다른 구단 제안보다 단장님 제안이 낫습니다.':`시장이 닫혀 가는데 단장님 제안보다 나은 조건이 없습니다(무적 시장 요구 연 ${money(freeAsk(p))}).`;
  if(n){ n.hot=true; n.counter=null; (n.log=n.log||[]).push({d:G.day,w:W,t:`${why} ${cut?'접었던 협상을 다시 열고 ':''}걸어 두신 제안을 다시 보겠습니다.`}); }
  mail(agNeg(p).self?p.name:`${(agentOf(p)||{}).name||''} 에이전트`,`${p.name} 건: 걸어 두신 제안을 다시 봅니다`,`${p.name} 측: ${why} ${cut?'협상을 접으며 받지 않았던':'지난번에 거절했던'} 단장님 제안(${o.terms?termsTxt(o.terms):`${o.years}년 연 ${money(o.annual)}`})을 다시 비교 대상에 넣었습니다. 다른 구단보다 나으면 그 조건으로 사인합니다. 원하지 않으시면 협상실에서 제안을 거둬들이세요.`,{kind:'FA',ref:p.id,acts:[{l:'협상실 열기',a:'faOpen',v:p.id}]}); return true; }
/* 입찰 경쟁(구단주 11-19 정정: "값이 낮으면 경쟁이 붙어 값이 오른다"): 매주 한 번, 제안이 둘 이상이면 밀린 구단이 자기 평가액(faWorth: 그 구단 빈자리·뎁스 가치 × 1승 값 × 상한·현금 여유) 안에서
   지금 최고 제안보다 2% 위까지 올린다. 끝나면 1위 구단은 2위 구단 평가액 근처를 낸다(오름 경매). 우리 구단 제안도 최고 제안으로 세므로, 우리 제안을 이기려면 AI 구단도 같은 규칙으로 더 내야 하고
   평가액이 모자라면 우리 제안이 이긴다. 난수 없음 */
function faBidUp(p,rounds=4,byScore=false){ const F=G.fa,ai=F&&F.ai&&F.ai[p.id];if(!ai||p.foreign)return 0;const K=Object.keys(ai).filter(k=>ai[k]&&faAiOk(+k,p,ai[k])),uo=faOfferLive(p.id)?F.offers[p.id]:null;if(K.length+(uo?1:0)<2)return 0;
  const W={};for(const k of K)W[k]=+k===ME()&&ai[k].auto?withDelegateAiOffice(()=>faWorth(team(+k),p,ai[k].years)):faWorth(team(+k),p,ai[k].years);let n=0;
  for(let r=0;r<rounds;r++)for(const k of K){let best,behind;if(byScore){const rivals=K.filter(j=>j!==k).map(j=>({tid:+j,...ai[j]}));if(uo)rivals.push({tid:G.user,...uo});const score=Math.max(0,...rivals.map(o=>faScore(p,o))),unit=faScore(p,{...faAiQuote(k,ai[k]),annual:1});if(unit<=0)continue;best=score/unit;behind=faScore(p,{tid:+k,...ai[k]})<=score;}else{best=Math.max(uo?uo.annual:0,...K.filter(j=>j!==k).map(j=>ai[j].annual));behind=ai[k].annual<=best;}
    if(behind){const raw=Math.min(W[k],best*1.02),na=byScore?Math.min(Math.floor(W[k]/5)*5,round5(raw)):round5(raw);if(na>ai[k].annual){if(!(WORLD_BUILD>0)){const o2={...ai[k],annual:na};if(!(+k===ME()&&o2.auto?withDelegateAiOffice(()=>faAiCapOk(+k,p,o2)):faAiCapOk(+k,p,o2))||faFundsCheck(p,o2,+k))continue;}ai[k].annual=na;n++;}}}return n;}
/* Shared existing signing-roll slot, including a confirmed final round. */
function faTrySign(p,offers,pr,hold,meeting){if(R()<pr&&!hold)faSign(p,offers,meeting);} /* hold: the draw is still used (main R() unchanged), only the signing waits */

/* 12-05b playtest: the outbid mail (faOutbidPing) arrived the same day the rival signed. A deal that would beat our live offer cannot close on the day we were first told
   we are behind (or on a day that warning repeats for new rival terms): we get that day to raise or step back. Deadline and report rounds wait one day too. No RNG */
function faObHold(id,day){ if(G.unemp||WORLD_BUILD>0)return false; const n=G.fa&&G.fa.neg&&G.fa.neg[id]; return !!(n&&n.obD===day&&!faHoldOver(id,day)&&faOfferLive(id)); }
/* 12-15: rivals that outbid us every day (42d_ai_market star bids) renewed that day forever, past the agent's deadline (22 days in the rule test).
   The waiting ends FA_HOLD_MAX days after the deadline, or after the decision date of a finished market check (faMkFin notes that date here, since a held day never reaches faMkDue). No RNG */
const FA_HOLD_MAX=3;
function faHoldOver(id,day){ const F=G.fa, dl=F.rz&&F.rz.dl?F.rz.dl[id]:null, mk=F.mk&&F.mk[id]; return dl!=null&&day>dl+FA_HOLD_MAX||!!(mk&&mk.done&&mk.need>0&&mk.round>=mk.need&&day>faMkFin(G.players[id],mk,day)+FA_MK_DECIDE+FA_HOLD_MAX); }
function faDay(day){ _faPC={k:null,g:null,pay:new Map(),dep:new Map()}; try{ faDayRun(day); }finally{ _faPC=null; } } /* 입찰 캐시는 하루 입찰 동안만(01_rules faPC) */
function faDelegateCanBid(p){
  const F=G.fa;
  return !!p&&p.team==null&&!p.foreign&&marketDelegated(p.faFrom===G.user?'ownct':'domfa')&&!F?.offers?.[p.id]&&!F?.neg?.[p.id]?.cutO;
}
function faDelegateBid(p,offer){
  return !!offer?.auto&&faDelegateCanBid(p);
}
function faDelegateClean(tid=ME(),all=false){
  const F=G.fa;
  if(!F||F.closed||tid<0)return;
  if(F.tgt?.[tid]!=null&&(all||!faDelegateCanBid(G.players[F.tgt[tid]])))delete F.tgt[tid];
  for(const [id,bids] of Object.entries(F.ai||{}))
    if(bids?.[tid]&&(all||!faDelegateBid(G.players[id],bids[tid])))delete bids[tid];
  for(const [id,interest] of Object.entries(F.rz?.it||{}))
    if(interest?.[tid]&&!interest[tid].u&&(all||!faDelegateBid(G.players[id],interest[tid])))delete interest[tid];
}
function faAiQuote(tid,offer){
  return {tid:+tid,annual:offer.annual,years:offer.years,...(+tid===ME()&&offer.auto?{auto:true}:{})};
}
// Review the market at opening and after each weekly price change. Interest
// still needs an affordable offer, then the ordinary agent and auction rules.
function aiFaPriorities(t){
  const F=G.fa, tid=t.id;
  if(planOf(t)==='tight'||faRosterFull(tid)||faOutN(tid)>=faCapLimit(F))return [];
  const needs=aiPriorityNeeds(t);
  const win=planOf(t)==='win'||aiWinLv(t)===2, budget=capOf(sponSeason());
  const ready=(aiPayrollPlan(t)?.push||0)>=.5&&planOf(t)!=='build';
  const targets=[];
  for(const id of F.pool){
    const p=G.players[id];
    if(!p||p.team!=null||p.foreign||p.faFrom===tid||!p.ask||ovr(p)<47||
       tid===G.user&&delegateAiOffice&&!faDelegateCanBid(p))continue;
    const fit=aiFaFit(tid,p);
    if(fit.wins<(win?.6:.85))continue;
    const {annual,years}=p.ask, cost=annual+mktCompCost(p)/Math.max(1,years);
    const ageRisk=Math.max(0,p.age+years-1-32);
    const score=fit.wins-(win?.7:ready?.8:1)*cost/(budget*.055)-ageRisk*(win?.1:.2);
    const gap=aiPriorityGain(needs,fit);
    if(score>0)targets.push({id,k:fit.k,score:score+Math.min(.9,gap*.55)});
  }
  const picks=[], roles=new Set(), limit=Math.min(win||ready?2:1,faCapLimit(F)-faOutN(tid));
  for(const {id,k} of targets.sort((a,b)=>b.score-a.score||a.id-b.id)){
    if(roles.has(k))continue;
    const p=G.players[id], o=p.ask;
    if(faWorth(t,p)<o.annual*.9||!faAiOk(tid,p,o,true))continue;
    picks.push(id);
    roles.add(k);
    if(picks.length>=limit)break;
  }
  return picks;
}

function faAiInitial(p,t,day,rz,meeting){
  const F=G.fa, id=p.id, own=t.id===p.faFrom, po=ovr(p), since=day-F.openDay;
  if(own&&po<50&&since<50)return;
  const tg=faTgt(t,p), dm=v=>(own?v:v*(po<52?.35:.7))*(tg?.3:.1)*(rz?1.6:1);
  const p0=dm(faInterest(t,p));
  const bidTerms=()=>{
    const w=faWorth(t,p)*(own&&po<50?.65:1), bid=w*(tg?rnd(.92,1):rnd(.8,.95));
    return {annual:round5(Math.max(bid,Math.min(p.ask.annual*(tg?rnd(1.02,1.2):rnd(.92,1.15)),w))),
      years:own&&po<50?(p.age<=30?2:1):clamp(p.ask.years+ri(-1,0)+(p.age<=28&&po>=62&&R()<.3?1:0)+(p.age<=29&&po>=64&&(tg||own)&&R()<.5?1:0),p.age<=31?2:1,p.age<=29&&po>=64?6:p.age<=28&&po>=62?5:4)};
  };
  if(p0>0&&R()<p0){
    const bid=bidTerms();
    if(rz)faRzInterest(p,t,bid,day);
    else {
      if(!WORLD_BUILD&&(!faAiCapOk(t.id,p,bid)||faFundsCheck(p,bid,t.id)))return;
      F.ai[id][t.id]=bid;
      aiHoldPayment(t.id,p,bid);
      const r=offScore(bid)/(faWantFor(p,t.id)*.97);
      agOfferRel(agentOf(p),r,t.id,p.name,id);
      if(r<1){ bid.rounds=1; bid.d0=day; }
    }
  }else if(rz&&p0>0&&aiStarScout(t,p,day)){
    faMeetingRoll(rngHash('star-interest',G.year,day,t.id,id),()=>faRzInterest(p,t,bidTerms(),day));
  }else if(rz&&p0>0&&aiRecruitOn(t.id)&&since>=0&&since%7===0&&
           (aiFaChase(t,p)&&faWorth(t,p)>=p.ask.annual*.9&&faAiOk(t.id,p,p.ask,true)||
            !own&&rosterMemo('faPriority:'+t.id,()=>faMeetingRoll(rngHash('faPriority',day,t.id),()=>aiFaPriorities(t)),faPC()?.dep).includes(id))){
    faMeetingRoll(rngHash('faPriorityTerms',day,t.id,id),()=>faRzInterest(p,t,p.ask,day));
  }else if(meeting&&teamMeetingAiBonus('fa',t.id,p)>0){
    const p1=faMeetingRoll(rngHash('faMeetIt',G.year,day,t.id,id),()=>dm(faInterest(t,p,false,true)));
    if(p1>p0&&withRng(rngHash('faMeetBid',G.year,day,t.id,id),()=>R()<(p1-p0)/(1-p0))){
      const bid=faMeetingRoll(rngHash('faMeetTerms',G.year,day,t.id,id),bidTerms);
      meeting.push({tid:t.id,...bid});
    }
  }
}
function faDelegateInitial(p,day,rz,meeting){
  if(!faDelegateCanBid(p))return;
  const t=team(G.user), id=p.id, F=G.fa, ai=F.ai[id], interests=F.rz?.it?.[id];
  if(ai[t.id]||rz&&interests?.[t.id])return;
  withRng(rngHash('delegateFaBid',F.y0,day,t.id,id),()=>withDelegateAiOffice(()=>{
    const home=day===F.openDay&&p.faFrom===t.id?faHomeOpening(p):null;
    if(home){
      if(rz)faRzOfferSet(p,t,home.annual,home.years,day,'open',[]);
      else ai[t.id]=home;
    }else{
      const quotes=meeting?[]:null;
      faAiInitial(p,t,day,rz,quotes);
      if(quotes)for(const quote of quotes)meeting.push({...quote,auto:true});
    }
    if(ai[t.id])ai[t.id].auto=true;
    const interest=F.rz?.it?.[id]?.[t.id];
    if(interest)interest.auto=true;
  }));
}
function faHomeOpening(p){
  const tid=p.faFrom, t=team(tid);
  { const lo=faLegOffer(p,tid); if(lo)return lo; } /* club legend (29f): the home club tries first, inside the cap */
  if(!t||tid===ME()||p.foreign||ovr(p)<55||woActive(p,tid)||relNoTalk(p,tid))return;
  const years=Math.max(1,Math.min(p.ask.years,p.age<=31?4:2));
  const annual=round5(Math.min(faWorth(t,p),p.ask.annual));
  const offer={tid,annual,years};
  if(annual>=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),faResv(p),p.ask.annual*.72)&&faAiOk(tid,p,offer,true))return offer;
}
function faMeetingRoll(seed,fn){
  const y=G.fa.y0??G.year, market=G.faMkt, marks=G.faMkR;
  if(market?.[y]!=null&&marks?.[y]!=null)return withRng(seed,fn);
  // A quote must leave lazy yearly market initialization to the ordinary market.
  G.faMkt={...market}; G.faMkR={...marks};
  try{ return withRng(seed,fn); }
  finally{
    if(market)G.faMkt=market; else delete G.faMkt;
    if(marks)G.faMkR=marks; else delete G.faMkR;
  }
}
/* review 7: a meeting quote that wins a signing is applied after every normal-market decision of the day (faDayRun), on its own seeded stream,
   so which club's quote won never changes later FAs' interest rolls, bids or signing draws that day (main R() order). */
let _faMeetQ=null;
function faMeetFlush(day){ const Q=_faMeetQ; _faMeetQ=null; for(const q of Q||[]){ const p=G.players[q.id]; if(!p||p.team!=null||!(G.fa.pool||[]).includes(q.id))continue; withRng(rngHash('faMeetSign',G.year,day,q.id),()=>faSign(p,q.offers,null,q.best)); } }
function faDayRun(day){if(faDecisionBlock())return; _faMeetQ=WORLD_BUILD>0?null:[]; try{ faDayRun0(day); faMeetFlush(day); }finally{ _faMeetQ=null; } }
function faDayRun0(day){
  const F=G.fa, since=day-F.openDay;
  if(!WORLD_BUILD&&since>=0&&F.aiRoom!==F.y0){
    F.aiRoom=F.y0;
    for(const t of G.teams)aiPayrollPrepare(t);
    for(const t of G.teams)if(t.id!==ME())withRng(rngHash('faAiRoom',F.y0,t.id),()=>{ try{ aiFaRoom(t.id); }catch(e){} });
  }
  // Keep automatic releases out of the fall camp roster. Even a seeded release
  // can otherwise skip that player's ordinary camp draws before any signing.
  if(since>=0&&day>KD(11,25)&&marketDelegated('domfa')&&F.delegateRoom!==G.user){
    const tid=G.user;
    F.delegateRoom=tid;
    const moved=withRng(rngHash('faAiRoom',F.y0,tid),()=>withDelegateAiOffice(()=>aiFaRoom(tid)));
    if(moved?.length)mail('운영팀','국내 FA 영입을 위한 선수단 정리',`등록 자리를 확보했습니다. ${moved.map(p=>p.name+(p.ys?'(육성 전환)':'(방출)')).join(', ')}`,{kind:'FA'});
  }
  /* 우리 구단 이름의 AI 제안은 없어야 한다: 이직해 온 구단의 전임 단장이 낸 제안이 남아 있으면, 단장 모르게 그 조건으로 계약돼 버린다 */
  faDelegateClean();
  /* 협상 시작일: 미리 낸 제안에 에이전트가 답한다 */
  if(day===F.openDay&&!G.unemp){ const pre=Object.keys(F.offers||{}).filter(id=>!(F.neg&&F.neg[id])); const L=[]; for(const id of pre){ const p=G.players[id]; if(!p||p.team!=null)continue; const o=F.offers[id]; try{ const r=faNegotiate(+id,{annual:o.annual,years:o.years,...(o.terms?{terms:o.terms}:{}),...(o.lock?{lock:o.lock}:{})}); L.push(`${p.name}: ${r.msg}`); }catch(e){} }
    if(L.length)mail('운영팀',`미리 낸 FA 제안 ${L.length}건에 답이 왔습니다`,L.join('\n\n'),{kind:'FA',imp:true,acts:[{l:'FA 시장',a:'go',v:'transfer:fa'}]}); }
  if(day===F.openDay){ const mine=F.pool.filter(id=>G.players[id]&&G.players[id].faFrom===ME()&&G.players[id].team==null); stop('FA',`오늘부터 모든 구단과 FA 협상이 열립니다.${mine.length?` 우리 FA ${mine.length}명(${mine.slice(0,4).map(id=>G.players[id].name).join(', ')}${mine.length>4?' 등':''})에게 다른 구단도 제안할 수 있습니다.`:''} 영입·계약 → FA 시장에서 조건을 제시하세요.`); }
  F.warned=F.warned||{};
  if(day>=F.openDay)faTgtPick();
  if(day===F.openDay)try{ faRoomHint(); }catch(e){}
  if(day===F.openDay&&!G.unemp){ const top=F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.faFrom!==G.user).sort((a,b)=>ovr(b)-ovr(a)).slice(0,5);
    if(top.length)mail('스카우트팀장',`FA 시장 개장: 주요 선수 ${top.length}명`,top.map((p,i)=>`${i+1}. ${p.name} (${posLabel(p)}, ${p.age}세, ${p.faGrade}등급, 원소속 ${tshort(p.faFrom)}) · 요구 연 ${money(p.ask.annual)} ${p.ask.years}년`).join('\n')+faMoodTxt(top)+'\n\n관심 선수로 별표를 해 두면 다른 구단이 제안할 때 바로 알려 드립니다.',{kind:'FA',acts:[{l:'FA 시장',a:'goWork',v:'FA시장'}]}); }
  /* 찾는 구단이 없으면 요구액이 매주 내려간다(최초 요구의 40%까지) */
  /* cafe 11-23 market engine (owner: competition only pushes the price up; with no demand the player keeps lowering to find any club). live = an AI offer that still passes faAiOk (faPruneAi) or our live offer.
     live: the weekly move toward the market price may only raise the ask; no live bidder: it may only lower it, and after 3 dry weeks the floor drops from the old 40-75% of the first ask to the real fallback, max(MIN_SAL, faResv) (veteran pride floor kept).
     F.dry[id] = consecutive weeks with no live bidder. All of it is gated off in buildWorld (old rule there) */
  if(since>0&&since%7===0){ const A=faAskSnap(); faWeek(since); faAskNote(A); } /* cafe 12-15: ask moves are told in our talks (42b) */
  for(const id of [...F.pool]){
    const p=G.players[id]; if(!p||p.team!=null)continue;if(faFinalSettle(p,day))continue;
    faPruneAi(id); const ai=F.ai[id]||(F.ai[id]={});
    if(since>0&&since%7===0){
      const watching=new Set([...Object.keys(ai),...Object.keys(F.rz?.it?.[id]||{})]);
      for(const tid of watching)traitObserve(p,+tid,'scout',day);
    }
    const nA0=Object.keys(ai).length; const rz=faRzOn()&&!p.foreign, rzI=rz?(faRzS().it[id]||{}):null;
    if(!WORLD_BUILD&&since===0)withRng(rngHash('faHomeOpening',G.year,id),()=>{
      const home=faHomeOpening(p); if(!home||ai[home.tid])return;
      faLegPlace(p,home,day,rz);
    });
    if(!WORLD_BUILD&&since===0)withRng(rngHash('faLegBack',G.year,id),()=>{ /* a legend of another club (29f): his old club offers him a way back */
      const h=legHome(p); if(h==null||h===p.faFrom||ai[h]||rz&&rzI[h])return;
      const o=faLegOffer(p,h); if(o)faLegPlace(p,o,day,rz);
    });
    // Supplemental quotes can compete when the ordinary market is ready to sign.
    // They never enter bid/interest state or create a signing-roll slot on a later day.
    const meeting=[];
    const canMeet=!WORLD_BUILD&&!faOfferLive(id);
    for(const t of G.teams){
      if(t.id===ME()||ai[t.id]||rz&&rzI[t.id])continue;
      faAiInitial(p,t,day,rz,canMeet?meeting:null);
    }
    faDelegateInitial(p,day,rz,canMeet?meeting:null);
    if(rz)faRzDaily(p,day); else if(!(WORLD_BUILD>0)&&Object.keys(ai).length>nA0)faBidUp(p); /* raise market: interest first, openings and raises spread over days (42c) */ /* cafe 11-23: a new bid starts the bidding war the same day (AI vs AI too), not only on the weekly step */
    if(!G.unemp&&(F.offers[id]?F.offers[id].rej:F.neg&&F.neg[id]&&F.neg[id].cutO))faRejRevive(p); /* 거절했던 우리 제안이 지금 요구를 채우거나 다른 구단 조건보다 나으면 다시 비교한다(제보 11-19) */
    const live=faOfferLive(id);
    if(p.faFrom!==G.user&&!G.unemp&&!live&&!F.warned[id]&&((G.shortlist||[]).includes(id)||mreqOpen('fa').some(r=>r.data&&r.data.pid===id))&&Object.keys(ai).some(k=>+k!==G.user)){ F.warned[id]=1; const k0=Object.keys(ai).find(k=>+k!==G.user); stop('FA',`관심 FA ${p.name}에게 ${tname(+k0)}이(가) 제안했습니다(연 ${money(ai[k0].annual)} · ${ai[k0].years}년). 잡으려면 서둘러 조건을 제시하세요.`,id); }
    if(p.faFrom===ME()&&!live&&!F.warned[id]&&Object.keys(ai).some(k=>+k!==G.user)){ F.warned[id]=1; const k0=Object.keys(ai).find(k=>+k!==G.user); stop('FA',`우리 FA ${p.name}에게 ${tname(+k0)}이(가) 먼저 제안했습니다. 잡으려면 FA 시장에서 조건을 제시하세요.`,id); }
    const uo=F.offers[id]; const offersNow=()=>{ const L=Object.entries(ai).map(([tid,o])=>faAiQuote(tid,o)); if(live)L.push({tid:G.user,annual:uo.annual,years:uo.years,...(uo.terms?{terms:uo.terms}:{})}); return L; };
    let offers=offersNow(); if(live)faAgentPing(id);
    if(!offers.length){ const mk0=F.mk&&F.mk[id]; if(mk0&&F.offers[id]&&faMkDue(p,mk0,day))faMkNote(p,mk0,day,faMkWhy(p)); continue; } /* cafe 12-15: our offer is out of the comparison (rejected or blocked) after the market check: say so instead of waiting silently */
    /* 대어: 시장 확인 라운드를 다 돌기 전에는 사인하지 않는다. 마지막 라운드에 다른 구단이 올린 조건(시장 보고에 쓴 값)으로 다시 모아 결정한다(검수 11-09r) */
    const mk=agMk(p); if(mk&&!mk.done){ const shop=()=>agShopTick(p,mk,ai,day);
      if(!live&&faDelegateBid(p,ai[G.user])&&Object.keys(ai).length===1)withRng(rngHash('delegateFaShop',G.year,day,id),shop);
      else shop();
      if(!mk.done){ if(rz&&faRzDlDue(id,day)&&!faFinalRecord(id)&&!faObHold(id,day))withRng(rngHash('faRzDl',id,day),()=>faSign(p,offersNow())); continue; } offers=offersNow(); } /* raise market: the agent's deadline ends the report rounds too (own stream, main R() calls unchanged) */
    const ng=F.neg&&F.neg[id];
    const pr=mk&&mk.done?1:(.04+since*.006+(offers.length>=2?.04:0)+(p.ask.annual<500?.03:0))*(ovr(p)>=52||offers.length>=2?1:.45)+(ng&&ng.deal?.35:ng&&ng.hot?.08:0);
    const sign=()=>faTrySign(p,offers,rz?faRzPr(p,day,pr):pr,faObHold(id,day),live?undefined:meeting);
    if(offers.every(o=>o.auto))withRng(rngHash('delegateFaSign',G.year,day,id),sign);
    else sign(); /* raise market: no decision while raises are still coming in (same single R() draw) */
    if(p.team==null&&mk)faMkSettle(p,mk,day,faObHold(id,day)); /* cafe 12-15: a finished market check ends on a decision date (42b) */
  }
}
function faWeek(since){ const F=G.fa; const nw=!(WORLD_BUILD>0); if(nw)F.dry=F.dry||{}; for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null)continue; faPruneAi(id); if(!faRzOn())faBidUp(p); const live=Object.keys(F.ai[id]||{}).length>0||faOfferLive(id); if(nw){ if(live)delete F.dry[id]; else F.dry[id]=(F.dry[id]||0)+1; }  if(!p.foreign){ const tg=faAsk(p).annual, mid=round5((p.ask.annual+tg)/2); p.ask.annual=Math.min(vetValue(p,p.ask.years),!nw?mid:live?Math.max(p.ask.annual,mid):Math.min(p.ask.annual,mid)); } /* 매주 지금 시장가(남은 비슷한 FA 수·구단들의 빈자리)로 절반쯤 다가간다: 비슷한 선수가 계약해 빠지면 오르고, 원하던 구단이 채우면 내린다 */ const ai=F.ai[id]||{}; const nb=Object.keys(ai).filter(k=>+k!==p.faFrom).length+(faOfferLive(id)&&p.faFrom!==G.user?1:0); if(nb>=2){ const a0=p.ask0||p.ask.annual; const na=round5(Math.min(a0*1.2,p.ask.annual*1.05,Math.max(a0,faTop()),vetValue(p,p.ask.years))); if(na>p.ask.annual)p.ask.annual=na; continue; } /* 외부 구단이 둘 이상 붙으면 요구액이 오른다(최초 요구의 120%까지): 인기 있는 선수만 몸값이 뛴다 */ if(Object.keys(ai).length||faOfferLive(id))continue; /* 선수가 거절한 우리 제안은 남은 제안으로 보지 않는다 */ const a0=p.ask0||p.ask.annual; const fl=p.age<=33?clamp(.4+(ovr(p)-52)*.04,.4,.75):.4; /* 주전급은 요구액이 덜 떨어진다(커뮤니티 피드백 11-11: 보상금 부풀리기 뒤 헐값 재계약) */ const dry=nw&&!p.foreign&&(F.dry[id]||0)>=3, lo=dry?Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),faResv(p)):Math.max(a0*fl,(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason())))); const na=round5(dry?lo+(p.ask.annual-lo)*.65:Math.max(lo,p.ask.annual*faRzCut(id))); /* 3+ dry weeks: a third of the gap to the floor each week, so a player nobody wants reaches his real fallback by the close */ if(na<p.ask.annual){ p.ask.annual=na; if(since>=35)p.ask.years=Math.min(p.ask.years,since>=50&&p.age>=33?1:2); } } if(nw&&since>=SNT_MAIL)sntMail(); if(nw)try{ faRzPitch(); }catch(e){} }
/* 선수가 제안을 비교하는 점수: 연봉·기간, 원소속 구단 정(애착·기분), 우리 구단과의 협상 분위기·에이전트 친분, 에이전트 거래 실적.
   에이전트 시장 보고도 이 점수로 '누가 앞서는지'를 말한다(보고와 결과가 어긋나지 않게) */
function faScore(p,o){ const ag=agNeg(p); const lk=ag.self?2:1; const home=1.08+(ag.self?.04:0)+((p.pers?p.pers.loy:10)-10)/100*lk+((p.mor??60)-60)/300; const ng=G.fa&&G.fa.neg&&G.fa.neg[p.id]; /* 본인 협상: 원소속 구단 정과 애착을 두 배로 본다(에이전트가 없으면 시장보다 마음이 앞선다) */
  const relK=agRel(ag,o.tid)-50; const relF=1+relK/1000*(ag.size==='big'?2:1)*(ag.style==='rel'?2:1); const U=o.auto?-99:ME(); /* 친분은 구단마다(계약 1단계): 모든 구단 제안에 같은 식으로 곱한다 */ /* 야인 때 전 구단(이제 AI) 제안에 단장 친분·하드 모드 벌점을 얹지 않는다 */
  if(o.tid===U&&ng&&ng.closed)return -1;
  if(o.tid===p.faFrom&&woActive(p,o.tid))return -1; /* 12-06d: he wanted out of this club (29e) and will not re-sign with it */
  return o.annual*(1+.06*(o.years-1))*(o.tid===p.faFrom?home:1)*legFaK(p,o.tid)*(o.tid===U&&ng?(ng.deal?1.06:ng.hot?1.02:1)*(.9+ng.mood/500):1)*relF*(1+agDealBonus(ag,o.tid)*.25)*faAppeal(p,o.tid,o).f*domFaPull(p,o.tid)*(o.tid===U&&HARD()?.85:o.tid===U&&SOFT()?1.05:1); /* 구단 매력: 명성·우승 가능성·출전 기회·연고. 하드 모드: 우리 제안은 8% 덜 끌린다 */ }
/* 고향 팀으로 온 FA: 팬과 구단주에게 명분이 선다. 우리 구단은 기사(팬 여론)·구단주 신뢰 +1(33세 이상 귀향은 +2), 다른 구단은 인기 조금 */
function homeReturn(p,tid,h){ h=h||homeTie(p,tid); /* h: 소속을 바꾸기 전에 구한 판정(바꾼 뒤엔 친정 여부가 사라진다, 검수 11-09s) */ if(!h)return null; const n=h.vet?2:1;
  if(tid===ME()){ const t=team(G.user); news('FA',`고향 팀으로 돌아온 ${p.name}`,`${h.sch} 출신 ${p.name}이(가) ${h.vet?'선수 생활의 마지막을 ':''}고향 ${t.city} 팀 ${tname(G.user)} 유니폼을 입습니다.${h.first?' 처음 지명받은 친정이기도 합니다.':''} 지역 팬들이 반기고 있습니다.`,n,{ref:p.id});
    trustUp(t,n/2,'ev'); /* owner 12-03: was +n */ note('구단주',`고향 선수 ${p.name} 영입을 구단주가 반깁니다. 구단주 신뢰 상승.`); }
  else { const t=team(tid); if(t)t.pop=clamp(t.pop+.003*n,.7,1.5); if(h.vet||ovr(p)>=58)wire('FA',`${p.name}, 고향 팀 ${tshort(tid)}로 (${h.sch} 출신)`,{ref:p.id,tid}); }
  story(p,`고향 팀 ${tname(tid)}로 (${h.sch} 출신)`); return h; }
function faBestOf(p,offers){ let b=null,bs=-1; for(const o of offers){ const s=faScore(p,o); if(s>bs){bs=s;b=o;} } return b; }
/* faScore를 항목별로 푼 값(곱하면 faScore와 같다): 계약에서 밀린 까닭을 사용자에게 그대로 알려 주는 데 쓴다. 식을 바꾸면 faScore와 함께 바꾼다(규칙 점검이 둘을 맞춰 본다) */
function faScoreParts(p,o){ const ag=agNeg(p); const lk=ag.self?2:1; const home=1.08+(ag.self?.04:0)+((p.pers?p.pers.loy:10)-10)/100*lk+((p.mor??60)-60)/300; const ng=G.fa&&G.fa.neg&&G.fa.neg[p.id]; const U=o.auto?-99:ME(); const A=faAppeal(p,o.tid,o);
  return {money:o.annual*(1+.06*(o.years-1)),home:(o.tid===p.faFrom?home:1)*legFaK(p,o.tid),neg:o.tid===U&&ng?(ng.deal?1.06:ng.hot?1.02:1)*(.9+ng.mood/500):1,rel:1+(agRel(ag,o.tid)-50)/1000*(ag.size==='big'?2:1)*(ag.style==='rel'?2:1),deal:1+agDealBonus(ag,o.tid)*.25,appeal:A.f,ap:A.parts,dom:domFaPull(p,o.tid),hard:o.tid===U&&HARD()?.85:o.tid===U&&SOFT()?1.05:1}; }
/* 같은 돈이어도 선수가 그 구단(B)을 우리(M)보다 더 쳐 주는 까닭들(faScoreParts 두 개): [비율 차이, 이름]. 실패 안내(faLostWhy)와 협상실의 다른 구단 조건 안내가 같은 표를 쓴다 */
function faWhyW(M,B){ const W=[]; if(B.home/M.home>1.005)W.push([B.home/M.home-1,'원소속 구단에 남고 싶은 마음']);
  { const d=B.appeal/M.appeal-1; if(d>.005){ const lab=l=>l.startsWith('명성')?'명성':l.startsWith('연고')||l.startsWith('고향')?'연고':l, mv={}, bv={}; for(const [l,v] of M.ap)mv[lab(l)]=(mv[lab(l)]||0)+v; for(const [l,v] of B.ap)bv[lab(l)]=(bv[lab(l)]||0)+v; const ks=[...new Set([...Object.keys(mv),...Object.keys(bv)])].filter(k=>(bv[k]||0)-(mv[k]||0)>=.01).sort((x,y)=>((bv[y]||0)-(mv[y]||0))-((bv[x]||0)-(mv[x]||0))); W.push([d,`그 구단의 매력${ks.length?`(${ks.slice(0,3).join('·')})`:''}`]); } }
  if(B.rel/M.rel>1.005)W.push([B.rel/M.rel-1,'에이전트와 그 구단의 친분']); if(B.deal/M.deal>1.005)W.push([B.deal/M.deal-1,'에이전트의 그 구단 계약 실적']); if(M.neg<.995)W.push([1/M.neg-1,'우리와의 협상 분위기']); if(B.dom/M.dom>1.005)W.push([B.dom/M.dom-1,'독주하는 구단을 꺼리는 마음']); if(M.hard<1)W.push([1/M.hard-1,'하드 모드 불이익']); return W; }
/* 우리 제안이 비교 끝에 밀린 까닭(제보 11-19: 금액은 우리가 가장 높았는데 다른 구단과 더 낮은 금액에 계약하고, 안내는 '밀렸습니다'뿐).
   돈이 모자랐으면 그렇게, 돈은 앞섰는데 졌으면 무엇이 얼마나 더 컸는지와 같은 기간에 앞서려면 필요했던 연봉을 적는다. 계약 직전(소속을 바꾸기 전)에 부른다.
   now: 시장 보고에 쓰는 현재형(금액은 우리가 높은데 뒤질 때만) */
function faLostWhy(p,mine,best,now){ try{ if(!p||!mine||!best||mine.tid===best.tid)return ''; const sm=faScore(p,mine), sb=faScore(p,best); if(!(sm>0)||!(sb>0))return ''; const M=faScoreParts(p,mine), B=faScoreParts(p,best);
  const my=mine.terms?termsTxt(mine.terms,true):`${mine.years}년 연 ${money(mine.annual)}`, pc=x=>Math.max(1,Math.round(Math.abs(x)*100));
  if(now&&sm>=sb)return '';
  if(sm>=sb)return ` 우리 제안(${my})과 선수 평가가 거의 같았고(차이 4% 안), 선수가 마지막에 그쪽을 골랐습니다.`; /* 시장 확인 없는 선수는 마지막 선택에 ±4% 흔들림이 있다(모든 구단 같은 규칙) */
  const need=Math.ceil(mine.annual*sb/sm/5)*5, needTxt=mine.terms?'':` ${mine.years}년 계약이면 연 ${money(need)} 이상이어야 앞섰습니다.`;
  if(now&&M.money<B.money)return ''; /* 시장 보고(now): 돈이 모자란 경우는 에이전트가 이미 상대 조건을 말한다 */
  if(M.money<B.money*.995&&M.money*sb/sm<=B.money*1.005)return ` 우리 제안(${my})은 금액·기간에서 밀렸습니다.${needTxt}`; /* 돈 차이가 전부일 때 */
  const W=faWhyW(M,B);
  W.sort((x,y)=>y[0]-x[0]); const why=W.slice(0,3).map(w=>`${w[1]}(${pc(w[0])}%)`).join(', ');
  if(now)return ` 금액은 단장님 제안이 더 높지만${why?`, 선수는 ${why}을(를) 더 크게 봅니다`:' 선수 평가에서는 밀립니다'}.${mine.terms?'':` ${mine.years}년 계약이면 연 ${money(need)} 이상이어야 앞섭니다.`}`;
  if(M.money>=B.money)return ` 우리 제안(${my})이 금액으로는 더 좋았지만${why?`, 선수는 ${why}을(를) 더 크게 봤습니다`:' 선수 평가에서 밀렸습니다'}.${needTxt}`;
  return ` 우리 제안(${my})은 금액·기간에서 밀렸고${why?`, ${why}도 그쪽이 앞섰습니다`:''}.${needTxt}`; }catch(e){ return ''; } }
/* AI 구단 FA 계약도 KBO 관행대로 계약금 + 연봉으로 나눈다(카페 11-13 dddddd: 연봉 40억 노장 FA는 보상금이 60억이라 아무도 못 데려간다).
   보상금은 직전 '연봉'(계약금 제외) 기준이라, 계약금 비중이 클수록 다음 FA 때 보상금이 줄어든다. 총액은 같다(계약금은 계약할 때 구단 현금에서 바로 나가고, 상한에는 연평균으로 들어간다) */
function aiFaSplit(p,best){ const y=Math.max(1,best.years||1), annual=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),best.annual), tot=annual*y, o=ovr(p); if(tot<600)return {annual,bonus:0};
  const bs=(o>=60?.45:o>=55?.38:.28)*(y===1?.7:1), target=round5(tot*bs), an=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),(tot-target)/y))); return an>=annual?{annual,bonus:0}:{annual:an,bonus:tot-an*y}; } /* 연봉을 반올림한 나머지를 계약금으로 잡아 보장 총액을 보존 */
// Some useful FAs were unaffordable only because a fixed fraction of the
// guarantee was due up front. Reserve the full compensation first. The GM
// can shift bonus into salary, never change AAV, defer compensation, or
// increase either budget. The auction still scores the same guaranteed AAV.
function faCashComp(p,o,tid){
  if(o.snt)return Math.max(0,Math.round(o.snt.ret||0));
  return faCompMax(p,tid);
}
// Live offers must hold the chosen first-year pay AND bonus. Read only
// recorded terms here. Repricing another offer while adding up holds would
// recursively query the available transfer balance.
function aiBookedPayment(o){
  const h=o?.aiPay;
  if(!h||h.a!==o.annual||h.y!==o.years||h.annual<MIN_SAL||h.annual>o.annual)return null;
  return {annual:h.annual,bonus:(h.a-h.annual)*h.y};
}
function aiHoldPayment(tid,p,o){
  if(WORLD_BUILD||o.terms||o.snt)return;
  delete o.aiPay;
  const payment=aiFaPayment(p,o,tid);
  if(payment.annual!==aiFaSplit(p,o).annual)o.aiPay={a:o.annual,y:o.years,annual:payment.annual};
}
function aiFaPayment(p,o,tid=o.tid,move=0){
  const fixed=aiFaSplit(p,o);
  if(!fixed.bonus||o.snt||o.terms||p.faFrom==null||p.foreign||p.team!=null||
     !aiRecruitOn(tid)||p.age+o.years>36)return fixed;
  const t=team(tid);
  if(t?.b3?.fy!==sponSeason())return fixed;
  const current=G.fa?.ai?.[p.id]?.[tid];
  const agreed=aiBookedPayment(o)||(current?.annual===o.annual&&current.years===o.years&&aiBookedPayment(current));
  if(agreed&&!move)return agreed;
  const cap=capOf(sponSeason());
  const reserve=(t.b3.mv||0)+move>0&&o.annual>=cap*.10&&aiTitleRace(t)?cap*.05:0;
  const available=signFunds(tid,p.id)-move-faCashComp(p,o,tid)-reserve;
  const years=Math.max(1,o.years), total=o.annual*years;
  // Every won moved into annual salary is still due once this year.
  // The remaining years determine the actual first-year savings.
  if(years<=1||available<o.annual||available>=fixed.bonus+fixed.annual)return fixed;
  const plan=aiPayrollPlan(t);
  if(!plan)return fixed;
  const room=Math.min(plan.limit+move,plan.target)-plan.pay;
  if(room<=cap*.04||o.annual>room||aiFaFit(tid,p).wins<.6)return fixed;
  const annual=Math.min(o.annual,Math.ceil((total-available)/((years-1)*5))*5);
  return {annual,bonus:total-annual*years};
}
function aiFaBonus(p,best,B=aiFaSplit(p,best)){ const y=Math.max(1,best.years||1); if(!B.bonus)return;
  const sy=ctSeason(); p.sal=B.annual; p.ctT=p.team; p.capB={a:Math.round(B.bonus/y),until:sy+y-1,b:B.bonus,pd:-1}; p.ctB={b:B.bonus,sy}; const t=team(p.team); if(t){ t.faBDue=(t.faBDue||0)+B.bonus; try{ b3Use(t.id,'s',B.bonus); }catch(e){} } } /* AI 계약금은 다음 결산 지출로 잡는다 */
/* 지급할 수 있는 최대 현금보상액을 정산될 때까지 묶는다. 구버전 prev 누락은 선수에서 읽되 상태를 바꾸지 않는다. */
function faCompReserve(tid){ return sum((G.comp||[]).filter(c=>c.to===tid&&c.stage!=='done').map(c=>{ const p=G.players[c.pid], prev=Number.isFinite(c.prev)?c.prev:p?(p.faPrevSal??p.sal??0):0; return Math.round(prev*((COMP[c.grade]||{}).cash||0)); })); }
function faRosterFull(tid){ return rosterN(tid)>=ROSTER_MAX||rosterProj(tid)>=ROSTER_MAX; }
/* cafe 11-28 고기고: after a few seasons most AI clubs counted next season's draftees and military returnees (rosterProj) as a full roster and never bid in the FA market.
   The user clears room by hand (draftRosterWarn); an AI club now does the same once per market: release down to ROSTER_MAX-3 on the projected count (same trimRoster rules). */
function aiFaRoom(tid){ const over=rosterProj(tid)-(ROSTER_MAX-3); if(over>0)return trimRoster(tid,Math.max(0,rosterN(tid)-over)); }
/* 구단주 FA 자금은 지금 실제로 계약할 수 있는 선수에게만 요청한다. 후보·직접 보고·재설득이 같은 자격을 쓴다. */
function faSupportTargetWhy(p,tid=G.user){ if(tid===G.user&&G.unemp)return '단장으로 재임 중일 때 요청할 수 있습니다.'; if(!(G.fa&&G.fa.open&&!G.fa.closed)||G.day>grantFaEnd())return 'FA 시장이 열려 있을 때만 요청할 수 있습니다.'; if(!p||p.team!=null||!p.ask||!(G.fa.pool||[]).includes(p.id))return '지금 계약할 수 있는 FA 선수가 아닙니다.'; if(tid!==p.faFrom&&faOutN(tid)>=faCapLimit())return '이번 겨울 외부 FA 영입 한도를 모두 썼습니다.'; if(faRosterFull(tid))return rosterFullMsg(tid); return ''; }
function faSupportCap(p,annual=p.ask.annual,tid=G.user){ const s=sponSeason(),X=postCapOut(tid,s),c=faCapPledges(tid,p.id,annual,s,X.ids.size?X.ids:null); return {s,cap:c.cap,pay:c.tot,room:c.room,ok:c.tot<=c.cap,postOut:X.amt}; }
function faCompMax(p,tid){ return p&&tid!==p.faFrom?Math.round((p.faPrevSal??p.sal??0)*((COMP[p.faGrade]||{}).cash||0)):0; }
function faFundsCheck(p,o,tid=G.user){
  if(tid===ME()&&o?.auto)return withDelegateAiOffice(()=>faFundsCheck(p,o,tid)); const t=team(tid), r3=t?b3Of(tid):null; /* owner 12-02 three budgets (19d): each club commits first-year pay and fees together, then checks its top-40 payroll policy */ if(!t||!p||!o||tid!==ME()&&!t.indie&&!r3)return null; const B=faBidAmounts(tid,p,o,tid===ME(),true),{annual,bonus,comp}=B,need=B.cash+(r3?annual:0),snt=!!o.snt;
  const ear=!r3&&tid===ME()&&!t.indie?faGrantGap(p.id):0, cash=(r3?signFunds(tid,p.id):spendable(tid)-faCashHeld(tid,p.id))+ear+(!r3&&p.faFrom!==tid&&typeof champFundReserve==='function'?champFundReserve(tid):0); /* 19d: the title FA fund is already in the 영입 예산 */ /* 구단주가 이 선수 몫으로 낸 영입 자금은 영입 예산에 바로 더해진다(19d b3Grant). 예전 풀: 예산 여유가 마이너스면 지원 한도에 더한 돈이 그 구멍에 먼저 묻혀 가용자금이 반만 늘었다(피드백 11-18) */
  if(need>0&&cash<need){ const gr=tid===ME()?faGrantOpen(p.id):0; return {ok:false,funds:true,need,cash,msg:`이적자금 ${money(need-Math.max(0,cash))} 부족 · ${r3?`첫해 연봉 ${money(annual)} + `:''}계약금 ${money(bonus)} + ${snt?'이적료':'최대 보상금'} ${money(comp)} = ${money(need)}. 지금 쓸 수 있는 금액은 ${money(Math.max(0,cash))}입니다${gr?`(구단주 지원 ${money(gr)} 포함)`:''}.${bonus>0&&B.years>1?' 계약금 일부를 여러 해의 연봉으로 나누면 첫해 부담이 줄어듭니다.':''}`}; }
  if(r3){ const c=faSupportCap(p,B.charge,tid), A=b3Allow(tid,r3); if(c.pay>A.p)return {ok:false,funds:true,pay:true,need:c.pay-A.p,cash:Math.max(0,Math.round(A.p-capInfo(tid).pay)),msg:`연봉 예산 초과 · 계약하면 상위 40명 산정액이 ${money(c.pay)}로 올해 연봉 예산 ${money(A.p)}을 ${money(c.pay-A.p)} 넘습니다. 재정 화면에서 영입 예산을 연봉 예산으로 옮기거나 연봉을 낮추세요.`}; }
  return null; }
/* 이 선수 몫으로 받은 구단주 FA 영입 자금(주문·요청 승인, 아직 목적 미달성) */
function faGrantOpen(pid,tid=G.user){ if(G.unemp)return 0; const sy=sponSeason(); return sum((G.grants||[]).filter(g=>g&&g.ok&&g.st==='open'&&g.pur&&g.pur.k==='fa'&&g.pur.pid===pid&&(g.tid??G.user)===tid&&faGrantSeason(g)===sy&&(g.until==null||G.day<=g.until)&&!(G.fa&&G.fa.closed)).map(g=>g.amt||0)); }
/* 영입 자금 가운데 가용자금에 아직 안 잡힌 몫: 지원금은 지원 한도·목표에 더해지는데, 예산 여유가 마이너스면 그 구멍을 먼저 메워 spendable()이 덜 늘어난다 */
function faGrantGap(pid){ const e=faGrantOpen(pid); if(!(e>0))return 0; const b=budget(), rg=b.roomGoal, rc=b.roomCap; const got=(Math.max(0,rg)-Math.max(0,rg-e))+(Math.min(0,rc)-Math.min(0,rc-e)); return Math.max(0,Math.round(e-got)); }
/* 구단주 FA 영입 자금 액수: 연봉 기준(base)에 더해, 요구 조건(계약금 + 최대 현금 보상금)을 지금 가용자금으로 못 내는 만큼까지(연봉 기준의 두 배까지). 주문해 놓고 계약금을 못 내 결재가 막히던 문제(피드백 11-18) */
function faGrantComp(p){ return faCompMax(p,G.user); }
function faGrantAmt(p,base){ let short=0, comp=0; try{ comp=faGrantComp(p); short=p.ask.annual+faBonusDemand(p,p.ask.annual,p.ask.years)+comp-signFunds(G.user,p.id); }catch(e){} return round5(clamp(Math.max(base,short),base,Math.max(base*2,base+comp))); } /* cafe 452 (11-26): the request may cover the FA compensation too (was capped at 2x the salary, so a C-grade veteran with a 32억 compensation could never be afforded even after approval). A bigger request still has lower approval odds (ownOdds) */
function faAiCapOk(tid,p,o){ if(!o)return true; const a=faBidAmounts(tid,p,o).charge,s=sponSeason(), X=postCapOut(tid,s), sk=X.ids.size?X.ids:null; const c=aiCapTake(tid,faCapPledges(tid,p.id,a,s,sk).tot,capPayWith(tid,null,null,s,sk).tot); return !c||!c.hard; } /* 포스팅 신청 선수는 떠날 선수로 본다: 사용자 faCapCheck와 같은 규칙(구단주 승인 11-19) */
