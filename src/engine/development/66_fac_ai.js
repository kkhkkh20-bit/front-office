/* ===== 구단별 훈련 시설 보존과 다른 구단의 시설 투자 =====
   훈련 시설은 단장이 아니라 구단의 것이다. 우리 구단 시설은 G.fac, 다른 구단 시설은 team.fi에 같은 모양으로 둔다.
   {lv:종합 등급, it:{시설별 0~3단계}, bld:{시설:{lv,done,c,cap}}(공사 여러 곳), dn:{시설:완공일}, pf:구단 성향, up0:기준 유지비, inv:누적 투자, hist:투자 기록}
   - 단장이 구단을 옮기면 떠나는 구단의 G.fac를 통째로 team.fi로 넘기고, 가는 구단의 team.fi를 G.fac로 가져온다.
     진행 중인 공사도 그대로 남아 그 구단(AI)이 이어서 완공하고, 다시 돌아오면 그대로 복원된다.
   - 다른 구단은 매년 겨울(12월 1일)과 여름(6월 15일)에 재정·전략·구단 성향에 따라 공사를 할지 정한다.
     부자 구단은 분석·재활, 재정이 어려운 구단은 싼 유지·보강 위주로 드물게, 리빌딩 구단은 2군·숙소, 우승 도전 구단은 회복·컨디션 시설을 고른다.
   - 결정은 구단·연도로 고정된 해시 난수를 쓴다. 공용 난수(R)를 건드리지 않아 경기·성장 흐름이 시설 결정 때문에 바뀌지 않는다. */
const FAC_NEWS={indoor:['','간이 실내 연습장','실내 연습장','실내 훈련동'],weight:['','웨이트장','컨디셔닝 센터','퍼포먼스 센터'],rehab:['','물리치료실','재활센터','회복 센터'],
  lab:['','피칭·타격 랩','트래킹 랩','바이오메카닉스 랩'],fut:['','2군 구장 천연잔디','2군 구장 조명·라커룸','2군 전용 구장'],dorm:['','기숙사','기숙사 영양 식당','선수촌']};
for(const k of FACK)for(let lv=4;lv<=FAC_MAX;lv++)FAC_NEWS[k][lv]=FACI[k].lv[lv];
for(const k of FACX)FAC_NEWS[k]=['',...FACI[k].lv.slice(1)];
function facU(a,b){ let h=2166136261>>>0; const s=a+'|'+b; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; }
  h=Math.imul(h^(h>>>15),2246822507)>>>0; h=Math.imul(h^(h>>>13),3266489909)>>>0; return ((h^(h>>>16))>>>0)/4294967296; }
/* 세계마다 다른 구단 성향이 나오게 하는 열쇠(공용 난수를 쓰지 않으려고 창단 때 정해진 값을 쓴다) */
function facWK(){ const t=G.teams&&G.teams[0]; return t?String(Math.round((t.scoutSd||5)*1e6)):'0'; }
function facCalcLv(it){ const a=sum(FACK.map(k=>facLvN(it[k],k)))/FACK.length; return clamp(Math.round(1+a*4/3),1,5); }
function facUpOf(it){ return sum(FACKA.map(k=>FACI[k].up[facLvN(it[k],k)])); }
/* 종합 등급에서 시설별 단계를 나눈다. 합계는 종합 등급에 맞추고, 어느 시설에 먼저 투자했는지는 구단 성향으로 정한다(랩은 새 장비라 조금 늦게) */
function facAlloc(t,lv){ const W=facWK(); const pf={}; for(const k of FACK)pf[k]=.75+facU('fpf'+W+':'+t.id,k)*.5;
  const ord=[...FACK].sort((a,b)=>(pf[b]-(b==='lab'?.3:0))-(pf[a]-(a==='lab'?.3:0)));
  const tot=clamp(Math.round(((lv||3)-1)*.75*FACK.length),0,FACK.length*3); const base=Math.floor(tot/FACK.length); let rem=tot-base*FACK.length;
  const it={}; for(const k of FACK)it[k]=base; for(const k of ord){ if(rem<=0)break; it[k]++; rem--; }
  /* 성향이 뚜렷한 구단은 한 시설을 한 단계 더 올리고 가장 덜 챙긴 시설을 한 단계 낮춘다(합계 유지) */
  const hi=ord[0], lo=[...ord].reverse().find(k=>it[k]>0&&k!==hi); if(lo&&facU('fsw'+W,t.id)<.6&&it[hi]<3&&it[lo]>0){ it[hi]++; it[lo]--; }
  return {it,pf}; }
/* 다른 구단 시설 상태. 없으면(예전 세이브·새 게임) 종합 등급에서 만든다 */
function aiFacInit(t){ if(t.fi&&t.fi.it){ const S=t.fi; S.bld=S.bld||{}; S.dn=S.dn||{}; if(!S.pf)S.pf=facAlloc(t,S.lv).pf; S.hist=S.hist||[]; if(S.up0==null)S.up0=facUpOf(S.it); return S; }
  const a=facAlloc(t,t.fac||3); const S={lv:facCalcLv(a.it),it:a.it,bld:{},dn:{},pf:a.pf,up0:facUpOf(a.it),inv:0,hist:[]}; t.fi=S; t.fac=S.lv; return S; }
function aiFacAll(){ if(!G||!G.teams)return; for(const t of G.teams){ if(t.id!==G.user)aiFacInit(t); else delete t.fi; } } /* 우리 구단 시설은 G.fac에만 둔다 */
/* 어느 구단이든 시설 상태(우리 구단은 G.fac) */
function facSt(tid){ if(tid==null)return null; if(tid===G.user){ if(!G.fac||!G.fac.it)facInit(); return G.fac; } const t=G.teams[tid]; return t?aiFacInit(t):null; }
/* 다른 구단의 시설 단계: 매일 모든 선수에 쓰므로 가볍게. 아직 만들지 않았으면 리그 기준(2단계) */
function facLvK(tid,k){ if(tid==null)return 2; if(tid===G.user)return facOf(k); const t=G.teams[tid]; return t&&t.fi&&t.fi.it?(t.fi.it[k]||0):2; }
/* 다른 구단 부상·회복·2군 효과는 리그 중간인 2단계를 기준(예전 값)으로 본다. 예전엔 이 효과가 없었으므로 2단계 구단은 그대로다 */
function facAiRec(tid){ if(tid==null)return 1;
  const lv=facLvK(tid,'rehab');
  return 1-(WORLD_BUILD?facImpact(lv)*.07:[0,.07,.13,.18,.20,.215,.225][lv]||0); } /* 우리 구단과 같은 식(0단계 기준). 병원 등급 몫은 AI에 없다 */
function facAiFat(tid,p){ return typeof facFatRecovery==='function'?facFatRecovery(tid,p):(tid==null?1:1+facImpact(facLvK(tid,'rehab'))*.06); } /* 우리 구단과 같은 식(사용자 결정 11-07) */
function facAiFut(tid){ return tid==null?0:(facImpact(facLvK(tid,'fut'))-2)*.05; }
/* 증설분 유지비: 시작 때보다 늘어난 유지비만 결산에 붙인다(기본 시설 유지비는 구단 운영비에 들어 있다) */
/* 야인 기간 전 구단은 아직 G.fac·G.bus에 있다(검수 11-09zza). 우리가 떠난 날(hoD)이 이번 결산 기간이면 그 전 유지비는 인계 장부에 이미 냈으므로 떠난 뒤 몫만(검수 11-09zza) */
function aiFacUpExtra(t){ const me=t.id===G.user, F=me?G.fac:t.fi, bl=me?G.bus:t.bus; const s0=F&&F.hoD!=null&&F.hoD>G.day-365?F.hoD:G.day-365, f=clamp((G.day-s0)/365,0,1);
  const bus=bl!=null?Math.round(Math.max(0,BUS[bl].up-BUS[1].up)*f):0; /* 우리가 산 리무진의 추가 운영비(다른 구단 기본은 우등 버스, 검수 11-06) */ if(!F||!F.it)return bus; const up=sum(FACKA.map(k=>{ const l=F.it[k]||0, cur=FACI[k].up[l], d=F.dn&&F.dn[k]; const pw=facUpLog(F,k,l,s0); if(pw!=null)return pw; if(d!=null&&d>s0&&l>0){ const pv=FACI[k].up[l-1]; return pv*f+(cur-pv)*clamp((G.day-d)/365,0,1); } return cur*f; })); return Math.max(0,Math.round(up-(F.up0||0)*f))+bus+(me?0:Math.round(facCityUp(t)*f)); } /* 올해 완공한 증설분은 쓴 기간만(우리 구단처럼 일할, 검수 11-08) */ /* 올해 완공한 증설분은 쓴 기간만(우리 구단처럼 일할, 검수 11-08) */
/* 12-18 QC #1: an upgrade records (day, old level, new level) in S.lvH so upkeep is charged per stretch actually run at each level
   (two upgrades in one year used to bill the whole stretch before the last one at the middle level). Saves without a log keep the old one-step formula.
   Not recorded while building the world, so a new world stays identical. */
function facLvLog(S,k,pv,lv){ if(WORLD_BUILD||!S||lv===pv)return; const H=(S.lvH=S.lvH||{}); const L=(H[k]||[]).filter(x=>x&&x.d>G.day-400); L.push({d:G.day,pv,lv}); H[k]=L; }
function facUpLog(F,k,l,s0){ const H=F.lvH&&F.lvH[k]; if(!H||!H.length)return null; const L=H.filter(x=>x&&x.d>s0&&x.d<=G.day); if(!L.length||L[L.length-1].lv!==l)return null;
  for(let i=1;i<L.length;i++)if(L[i].pv!==L[i-1].lv)return null;
  const U=FACI[k].up; let a=s0, v=L[0].pv, tot=0; for(const x of L){ tot+=(U[v]||0)*(x.d-a)/365; a=x.d; v=x.lv; } return tot+(U[v]||0)*(G.day-a)/365; }
/* 12-18 QC #2: a big build announced under city permit is logged as '건립 발표(인허가)'; the real '착공' line is written on the day the permit ends (b.pa marks builds announced that way) */
function facPermitLog(tid,k,b){ if(!b||!b.pa||b.pm>G.day)return; delete b.pa; try{ clubFacilityHistory('fac',tid,FACI[k].l,'착공',{lv:b.lv,c:b.c,done:b.done}); }catch(e){} }
/* 12-18 QC #3: a build whose target level is already reached is stale; drop it without a completion (load and daily) */
function facStaleBld(S){ if(!S||!S.bld||!S.it)return; for(const k of Object.keys(S.bld)){ const b=S.bld[k]; if(!FACI[k])continue; const t=Number(b&&b.lv); if(t>0&&facLvN(S.it[k],k)>=facLvN(t,k))delete S.bld[k]; } }
/* 구단 이동: 떠나는 구단에 시설을 그대로 남기고, 가는 구단의 시설을 그대로 가져온다 */
function facMoveTeam(oldTid,newTid){ if(oldTid===newTid)return; const ot=team(oldTid), nt=team(newTid); facInit();
  const S=G.fac; S.dn=S.dn||{}; S.hist=S.hist||[]; if(S.up0==null)S.up0=Math.min(facUpOf(S.it),facUpOf(facAlloc(ot,2).it)); /* 예전 저장: 증설된 현재 단계가 아니라 리그 기본(2단계) 기준(검수 11-06) */ if(!S.pf)S.pf=facAlloc(ot,ot.fac||3).pf;
  ot.fi=S; ot.fac=S.lv; ot.bus=G.bus!=null?G.bus:1;
  const N=aiFacInit(nt); delete nt.fi; N.build=null; G.fac=N; G.bus=nt.bus!=null?nt.bus:1; delete nt.bus; facInit(); }
/* 완공과 투자 결정(매일). 야인일 때 전 소속 구단 시설도 그 구단(AI)이 운영한다 */
/* 다른 구단 공사 완공: 우리 구단(facDaily)과 같은 판정(facDue) */
function aiFacDone(t,S){ for(const k of Object.keys(S.bld)){ const b=S.bld[k]; if(!FACI[k]){ delete S.bld[k]; continue; } facPermitLog(t.id,k,b); if(!facDue(b))continue; const old=facLvN(S.it[k],k),lv=facLvN(Math.min(facMax(k),b.lv>0?b.lv:old+1),k); if(lv<=old){ delete S.bld[k]; continue; } /* 12-18 QC #3: already at that level, no completion */ S.it[k]=lv; S.dn[k]=G.day; facLvLog(S,k,old,lv); facAgeComplete(t.id,k,S.it[k]); delete S.bld[k]; S.lv=facCalcLv(S.it); t.fac=S.lv;
  clubFacilityHistory('fac',t.id,FACI[k].l,'완공',b); wire('시설',`${t.city} ${FAC_NEWS[k][lv]} ${lv>=4?'개관':'완공'}`,{tid:t.id}); } }
/* 불러오기 수리(제보 11-16): 완공일이 지났는데 남은 공사는 우리·다른 구단 모두 바로 완공한다 */
function facOverdueFix(){ try{ facStaleBld(G.fac); }catch(e){} for(const t of G.teams||[])if(t.id!==G.user&&t.fi)try{ facStaleBld(t.fi); }catch(e){} try{ facDaily(); }catch(e){} for(const t of G.teams||[]){ if(t.id===G.user)continue; const S=t.fi&&t.fi.it?aiFacInit(t):null; if(S)try{ aiFacDone(t,S); }catch(e){} } }
function aiFacDaily(){ if(!G||!G.teams)return; const o=dobj(G.day); const plan=(o.m===12&&o.d===1)||(o.m===6&&o.d===15); const xtra=!aiWB()&&((o.m===2&&o.d===1)||(o.m===9&&o.d===15)); /* owner 11-24: two more planning dates so AI clubs start builds like an active GM (off during world building) */
  for(const t of G.teams){ const mine=t.id===G.user; if(mine&&!G.unemp)continue; const S=mine?facSt(t.id):aiFacInit(t); if(!S)continue;
    if(!mine)aiFacDone(t,S);
    if(plan)try{ aiFacPlan(t,S,o.m===6); }catch(e){}
    if(xtra&&!mine)try{ aiFacPlan(t,S,o.m===9,{tag:o.m===2?'f':'p'}); }catch(e){} }
  try{ clubEconDaily(); }catch(e){} }
/* AI 시설 투자 결정. o={force,budget,reserve}: 지출 정책(57_club_econ)이 남는 돈을 쓸 때는 굴림 없이 정하고, 예산 안에서 고른다.
   우리 구단과 같은 규칙: 선행 조건·큰 공사 한 곳·인허가(facCanStart·facStartBuild), 모기업 투자는 같은 승인 식과 120일 간격(capexOddsT), 명명권·지자체 보조도 같은 조건 */
// Construction decisions stay on the normal calendar. A one-off injury
// cluster can change treatment immediately, but adds no construction bias.
// Only a lagging facility and recurring problems at this club over several
// months justify a small preference within the approved development budget.
function aiCareFacilities(t,S){
  if(!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||planOf(t)==='tight')return null;
  const avgLv=sum(FACK.map(k=>facImpact(S.it[k]||0)))/FACK.length;
  const behind=k=>(S.it[k]||0)<3&&(S.it[k]||0)+.5<=avgLv;
  if(!behind('rehab')&&!behind('weight'))return null;
  const cases=[];
  for(const p of ownedOf(t.id)){
    if(p.prospect)continue;
    for(const h of p.injHist||[]){
      if(h.t===t.id&&h.days>0&&h.d>G.day-365&&h.d<=G.day)cases.push({pid:p.id,day:h.d,days:h.days});
    }
  }
  const recurring=(L,n)=>L.length>=n&&new Set(L.map(x=>x.pid)).size>=3&&
    new Set(L.map(x=>Math.floor((G.day-x.day)/30))).size>=3&&
    Math.max(...L.map(x=>x.day))-Math.min(...L.map(x=>x.day))>=90;
  const weights={};
  if(behind('rehab')&&recurring(cases.filter(x=>x.days>=21),4))weights.rehab=1.2;
  if(behind('weight')&&recurring(cases,8))weights.weight=1.2;
  return weights.rehab||weights.weight?weights:null;
}
function aiFacPlan(t,S,summer,o){ o=o||{}; const nb=Object.keys(S.bld).length; if(nb>=2)return null;
  const key='fai'+facWK()+':'+t.id+':'+G.year+(summer?'s':'w')+(o.force?'f'+nb:'')+(o.tag||''); const tr=gmTrait(t.id);
  const cash=spendable(t.id); /* 독립구단은 결산 때 낼 신구장 분담금을 남긴다(검수 11-09zza) */ const tight=cash<1500||(t.indie&&cash<3000), rich=!tight&&(cash>=6000||(t.market>=1.1&&cash>=4500));
  const pl=planOf(t), wl=!WORLD_BUILD&&typeof aiWinLv==='function'?aiWinLv(t):0; /* owner 11-26: title window (86_ai_plan) */
  if(!o.force){ let p=tight?.15:rich?.7:.5; if(wl&&!tight)p+=.12; p+={win:.08,pr:.03,profit:-.08}[t.owner]||0; if(t.mode==='contend')p+=.04; if(tr==='miser')p*=.6; if(pl==='build')p+=.25; /* 유망주 수집 구단은 남는 돈을 육성 시설에 돌린다 */ if(pl==='tight')p*=.3; if(!aiWB()&&!tight)p+=.15; /* owner 11-24: AI clubs build more eagerly (off during world building) */ if(summer)p*=pl==='build'?.6:.3; if(nb)p*=.5;
    if(facU(key,'go')>=p){ if(t.indie||capexWait(t.id))return null; o.capOnly=true; } } /* 직접 지을 생각이 없어도 모기업 투자 요청은 해 본다(사람 단장처럼, 같은 승인 식·120일 간격) */
  const maps=[]; if(rich)maps.push({lab:2.2,rehab:1.8,ana:1.6,locker:1.3}); if(tight)maps.push({weight:1.8,rehab:1.3,ana:.5,locker:.6});
  maps.push(pl==='build'?{fut:2.6,dorm:2.4,indoor:1.6}:pl==='tight'?{weight:1.3}:pl==='win'?{rehab:2,weight:1.8,lab:1.6,pen:1.5,locker:1.2}:pl==='star'?{indoor:1.4,rehab:1.3,locker:1.5}:t.mode==='rebuild'?{fut:2.2,dorm:2.2}:{rehab:1.8,weight:1.8});
  const care=!o.development&&aiCareFacilities(t,S);
  if(care)maps.push(care);
  if(wl)maps.push({rehab:1.6,weight:1.6,lab:1.3,pen:1.3}); /* what helps the 1st team now */
  if(tr==='data')maps.push({lab:1.6,ana:2,hq:2}); else if(tr==='prospect')maps.push({fut:1.4,dorm:1.4}); else if(tr==='gambler')maps.push({rehab:1.3,weight:1.2});
  const base=o.reserve??(aiWB()?(pl==='build'?1500:rich?2000:2500):(pl==='build'?1000:rich?1500:2000)); /* owner 11-24: parent-company backing (aiOwnerBail) lets AI keep a smaller reserve */
  const reserve=o.resFix!=null?o.resFix:WORLD_BUILD?base:Math.max(base,aiDevReserve(t)+(o.development?0:aiDevHold(t))); /* resFix (12-18 aiCashUse): before the settlement the projected sweep already counts the year's costs, so only the cash floor stays */
  const C=(aiWB()?FACK:FACKA).filter(k=>(!o.keys||o.keys.includes(k))&&!facCanStart(t.id,k)) /* 지원 시설(데이터 장비·라커룸·실내 불펜)은 세계 생성 뒤부터 고른다(시작 세계 그대로) */.map(k=>{ const lv=S.it[k]||0, c=FACI[k].c[lv+1]; let w=((S.pf&&S.pf[k])||1)*(1+(2-lv)*.25); for(const M of maps)w*=M[k]||1;
      if(tight&&c>1500)w=0; if(o.strict&&c>o.budget)w=0; if(o.budget!=null&&c>o.budget*1.6)w*=.15; return {k,lv,c,w}; }).filter(x=>x.w>0);
  if(!C.length)return null;
  /* 먼저 하고 싶은 공사를 고르고, 돈은 그다음에 본다: 모기업 요청 → 명명권·지자체 → 적립금, 안 되면 작은 공사로 바꾸거나 접는다 */
  let r=facU(key,'pick')*sum(C.map(x=>x.w)), x=C[C.length-1]; for(const y of C){ r-=y.w; if(r<=0){ x=y; break; } }
  const upkeep=x=>!WORLD_BUILD&&!o.development?Math.max(0,FACI[x.k].up[x.lv+1]-FACI[x.k].up[x.lv])*2:0;
  const go=(x)=>{ const I=facRouteInfo(t.id,x.k), cashOk=cash-x.c>=reserve+upkeep(x);
    if(I.cap.ok&&!o.cashOnly&&(WORLD_BUILD||cash>=aiDevReserve(t)+upkeep(x))){ t.capexD=G.day; /* 사람 단장처럼 먼저 모기업에 요청해 본다(같은 승인 식·간격) */ if(facU(key,'cap'+x.k)<I.cap.p){ t.capexY=sponSeason(); t.capN=(t.capN||0)+1; return 'cap'; } t.trust=clamp((t.trust??55)-1,0,100); if(typeof aiPushTry==='function'&&aiPushTry(t,{k:'cap',amt:x.c})){ t.capexY=sponSeason(); t.capN=(t.capN||0)+1; return 'cap'; } } /* 반려되면 다시 설득(94_owner_push) */
    if(o.capOnly)return null;
    for(const rt of ['spon','city'])if(!o.cashOnly&&I[rt].ok&&cash-x.c*(1-(rt==='spon'?FAC_SPON.share:FAC_CITY.share))>=reserve+upkeep(x)&&(x.c>=2000||!cashOk)){ (t.facAsk=t.facAsk||{})[rt]=G.day; if(facU(key,rt+x.k)<I[rt].p)return rt; }
    return cashOk?'cash':null; };
  let src=go(x);
  if(!src&&o.capOnly)return null;
  if(!src){ const sm=C.filter(y=>y!==x&&cash-y.c>=reserve+upkeep(y)).sort((a,b)=>a.c-b.c)[0]; if(!sm||(!o.force&&facU(key,'fb')>=.5))return null; x=sm; src='cash'; } /* 큰 공사가 막히면 절반은 적립금으로 되는 작은 공사로 바꾼다 */
  if(src==='spon'||src==='city'){ if(facFundGo(t.id,x.k,src,x.c))return null; t.facN=(t.facN||0)+1; return x.k; }
  if(src==='cash'){ if(!ownerCapitalOK(t.id,x.c,true))return null; t.cash-=x.c; ownerCapitalUse(t.id,x.c); }
  const b=facStartBuild(t.id,x.k,{src}); if(src==='cap')b.cap=true;
  S.inv=(S.inv||0)+x.c; (S.hist=S.hist||[]).push({y:G.year,d:G.day,k:x.k,lv:x.lv+1,c:x.c,src}); if(S.hist.length>40)S.hist.shift(); t.facN=(t.facN||0)+1;
  clubFacilityHistory('fac',t.id,FACI[x.k].l,'착공',{...b,src:facSrcTxt(src)}); facStartNews(t.id,x.k,b);
  return x.k; }

/* 유지·보수를 못 해 시설이 낡는다: 가장 높은 시설 하나가 한 단계 내려간다(공사 중인 시설은 제외) */
function facNeglect(t){ const mine=t.id===G.user; const it=mine?(G.fac&&G.fac.it):(t.fi&&t.fi.it); if(!it)return; const bld=mine?(G.fac.bld||{}):(t.fi.bld||{});
  const k=FACKA.filter(k=>(it[k]||0)>=2&&!bld[k]).sort((a,b)=>it[b]-it[a])[0]; if(!k)return; it[k]--; 
  if(mine){ try{ facRecalc(); }catch(e){} mail('운영팀',`${FACI[k].l} 시설이 낡았습니다`,`구단 빚이 커 유지·보수를 미뤘습니다. ${FACI[k].l}이(가) ${FACI[k].lv[it[k]]} 수준으로 내려갔습니다. 다시 공사하면 회복됩니다.`,{kind:'시설'}); }
  else { t.fi.lv=facCalcLv(it); t.fac=t.fi.lv; wire('구단',`${tfull(t)}, 재정난에 ${FACI[k].l} 관리 소홀`,{tid:t.id}); } }

/* ===== 시설 연식(커뮤니티 건의 11-11: 한 번 올린 시설이 영원히 유지되면 구단 사이 격차가 굳는다) =====
   항목마다 마지막으로 짓거나 고친 해를 기억한다. 10년이 넘으면 해마다 30% 확률로 한 단계 낡는다(2단계 아래로는 내려가지 않음).
   우리 구단은 9년째에 미리 알리고, 보수 공사(지금 단계 공사비의 25%)로 연식을 새로 시작할 수 있다. AI 구단은 현금이 넉넉하면 스스로 보수한다 */
const FAC_AGE={warn:9,old:10,p:.3,fix:.25};
/* 저장 위치(G.fac/t.fi)와 실제 운영 주체(ME)는 다르다. 완료 기록은 연식 조회 전에 남긴다. */
function facAgeBox(tid){ return tid===G.user?G.fac:team(tid)?.fi; }
function facAgeComplete(tid,k,lv){const S=facAgeBox(tid);if(!S)return;(S.ageProof=S.ageProof||{})[k]={lv,d:G.day};if(S.age&&S.age[k])S.age[k]={lv,y:dobj(G.day).y,d:G.day,why:'build'};}
function facAgeAnchor(tid,S,k,lv){const valid=d=>Number.isFinite(d)&&d<=G.day&&d>=dnum(1900,1,1),p=S.ageProof&&S.ageProof[k],prefix='facility:fac:완공:'+FACI[k].l+':'+lv+':',D=[];if(p&&p.lv===lv&&valid(p.d))D.push(p.d);for(const r of S.refurbs||[])if(r.tid===tid&&r.k===k&&r.lv===lv&&valid(r.d)&&Number.isFinite(r.paid))D.push(r.d);for(const h of [...(G.clubHist?.[tid]||[]).map(h=>({...h,tid:h.tid??tid})),...(G.chron||[])])if(h&&h.tid===tid&&String(h.source||'').startsWith(prefix)&&valid(h.d))D.push(h.d);if(D.length)return Math.max(...D);const a=S.age&&S.age[k],d=S.dn&&S.dn[k];return a&&a.lv<lv&&valid(d)&&dobj(d).y>=a.y?d:null;}

/* 불러오기에서는 난수·현금을 건드리지 않는다. 완공 증빙과 지급이 확실한 보수비만 보정한다. */
function facStateMigrate(){
  for(const t of G.teams||[]){const S=facAgeBox(t.id);if(!S?.it)continue;for(const k of FACK){const a=S.age?.[k],lv=S.it[k]||0;if(!a||a.lv===lv)continue;const d=facAgeAnchor(t.id,S,k,lv);if(d!=null)S.age[k]={lv,y:dobj(d).y,d,why:'build'};}}
  const t=team(G.user),S=G.fac,B=G.spend;if(!t||G.unemp||!t.indie||!S?.it||!B||!(B.fac>0))return;
  const H=[...Object.entries(G.clubHist||{}).flatMap(([tid,L])=>(L||[]).map(h=>({...h,tid:h.tid??+tid}))),...(G.chron||[])].filter(Boolean),join=H.filter(h=>h.k==='join'&&h.gm===1&&Number.isFinite(h.d)&&h.d<=G.day).sort((a,b)=>b.d-a.d)[0];
  if(!join||join.tid!==G.user||!Number.isFinite(G.last?.d))return;
  const rows=[];for(const [i,l] of (G.log||[]).entries()){
    if(!l||l.facRefurb||l.d<=Math.max(join.d,G.last.d)||l.d>G.day||l.y!==dobj(l.d).y||(H.some(h=>h.tid===G.user&&h.k==='owner'&&h.d>=l.d)||G.ownership?.clubs?.[G.user]?.history?.some(h=>h.d>=l.d)))continue;
    /* 옛 본문에는 지급 내역이 없다. 독립구단의 같은 재임·결산 기간만 전액 현금 지급으로 확인한다. */
    const ec=l.y<=2028?capOf(l.y):G.ecoFix;if(!Number.isFinite(ec))continue;
    for(const k of FACK){const lv=S.it[k]||0,a=S.age?.[k];if(lv<2||a?.lv!==lv||a.y!==l.y||S.dn?.[k]>l.d)continue;const c=Math.round(FACI[k].c[Math.min(lv,FACI[k].c.length-1)]*FAC_AGE.fix*Math.max(1,ec/14397)/10)*10;if(l.t===FACI[k].l+' 보수 공사('+money(c)+'). 연식을 새로 셉니다.')rows.push({l,k,lv,c,i});}
  }
  const total=sum(rows.map(r=>r.c));if(!total||B.fac<total)return;
  B.fac-=total;B.facB=(B.facB||0)+total;for(const r of rows){const id='legacy:'+r.k+':'+r.l.d+':'+r.i;r.l.facRefurb=id;r.l.tid=G.user;r.l.paid=r.c;(S.refurbs=S.refurbs||[]).push({id,tid:G.user,d:r.l.d,y:r.l.y,fy:fyNow(),k:r.k,lv:r.lv,c:r.c,paid:r.c,sup:0,account:'facB',bookEp:G.spEp||0,legacy:true});}
}
/* cafe 12-11 load repair: a facility level that is not a whole step (NaN, 1.5, junk) breaks the facility drawings and upkeep sums.
   Fractions are floored; a non-number takes the level its age record (age/ageProof) or open construction (bld lv-1) proves, else 0. RNG-free and idempotent; clean saves are untouched. */
function facLvBoxFix(S){ if(!S||!S.it||typeof S.it!=='object')return false; let ch=false;
  for(const k of new Set([...Object.keys(S.it),...Object.keys(S.age||{}),...Object.keys(S.ageProof||{}),...Object.keys(S.bld||{})])){ if(!FACI[k])continue; const v=S.it[k]; if(Number.isInteger(v)&&v>=0&&v<=facMax(k))continue; let n=v==null?NaN:Number(v);
    if(!Number.isFinite(n)){ const ok=x=>Number.isInteger(x)&&x>=0&&x<=facMax(k); const a=S.age&&S.age[k], p=S.ageProof&&S.ageProof[k], b=S.bld&&S.bld[k]; n=a&&ok(a.lv)?a.lv:p&&ok(p.lv)?p.lv:b&&ok(b.lv-1)?b.lv-1:0; }
    S.it[k]=facLvN(n,k); ch=true; }
  for(const k of Object.keys(S.bld||{})){ const b=S.bld[k]; if(b==null||typeof b!=="object"){ delete S.bld[k]; ch=true; continue; } if(!FACI[k]||b.lv==null||(Number.isInteger(b.lv)&&b.lv>=1&&b.lv<=facMax(k)))continue; b.lv=Math.min(facMax(k),facLvN(S.it[k],k)+1); ch=true; }
  return ch; }
function facLvRepair(){ if(!G)return; if(G.fac&&facLvBoxFix(G.fac)||G.fac&&G.fac.it&&!Number.isFinite(G.fac.lv)){ try{ facRecalc(); }catch(e){} }
  for(const t of G.teams||[]){ const S=t.fi; if(facLvBoxFix(S)||S&&S.it&&!Number.isFinite(S.lv)){ S.lv=facCalcLv(S.it); t.fac=S.lv; } } }
function facAgeStore(t){ const mine=t.id===G.user; const it=mine?(G.fac&&G.fac.it):(t.fi&&t.fi.it); if(!it)return null; const box=mine?G.fac:t.fi; const A=box.age=box.age||{};
  for(const k of FACK){ const lv=it[k]||0; if(!A[k]){const fallback=G.year-ri(0,6),d=facAgeAnchor(t.id,box,k,lv);A[k]=d==null?{lv,y:fallback}:{lv,y:dobj(d).y,d,why:'build'};}else if(A[k].lv!==lv){const d=facAgeAnchor(t.id,box,k,lv);A[k]=d==null?{lv,y:G.year}:{lv,y:dobj(d).y,d,why:'build'};} }
  if(!WORLD_BUILD&&it.hq)A.hq=facHqAge(t.id,box);
  return {it,A,bld:box.bld||{},mine}; }
function facHqAge(tid,box){
  const lv=box?.it?.hq||0;
  if(!lv)return null;
  const age=box.age?.hq;
  if(age?.lv===lv)return age;
  const d=facAgeAnchor(tid,box,'hq',lv);
  return {lv,y:d==null?G.year:dobj(d).y};
}
function facAgeOf(tid,k){
  if(k==='hq'){ const a=facHqAge(tid,facAgeBox(tid)); return a?Math.max(0,G.year-a.y):0; } const t=team(tid); const S=t&&facAgeStore(t); return S&&S.A[k]?Math.max(0,G.year-S.A[k].y):0; } /* 지원 시설(FACX)은 연식이 없다 */
function facRefurbCost(k,tid=G.user){ const F=FACI[k],S=facAgeBox(tid),lv=S?.it?.[k]||0; return F?Math.round(F.c[Math.min(lv,F.c.length-1)]*FAC_AGE.fix*ecoIdx()/10)*10:0; }
function facRefurbCommit(t,S,k,c){const box=facAgeBox(t.id),id=k+':'+G.day+':'+S.it[k];if((box.refurbs||[]).some(r=>r.id===id))return false;const undo=settlementUndo();try{const me=t.id===ME();if(!ownerCapitalOK(t.id,c,!me))return false;const paid=ledgerPay(t.id,'facB',c,{me});S.A[k]={lv:S.it[k],y:G.year,d:G.day,why:'refurb'};const h={id,tid:t.id,d:G.day,y:G.year,fy:fyNow(),k,lv:S.it[k],c,paid,sup:c-paid,account:me?'facB':'cash',bookEp:G.spEp||0};(box.refurbs=box.refurbs||[]).push(h);if(box.refurbs.length>80)box.refurbs.shift();clubFacilityHistory('fac',t.id,FACI[k].l,'보수',{lv:S.it[k],c,costLabel:'보수비',source:'facility:fac:보수:'+id});if(me){addLog(`${FACI[k].l} 보수 공사(${money(c)}). 연식을 새로 셉니다.`);Object.assign(G.log[0],{tid:t.id,facRefurb:id,paid});}return true;}catch(e){undo();worldReset();_chronGame=null;_chronIds=null;_chronSources=null;throw e;}}
function facRefurb(k){ if(G.unemp)return '맡은 구단이 없습니다.'; const box=G.fac, a=k==='hq'?facHqAge(G.user,box):null;
  if(a)(box.age=box.age||{}).hq=a;
  const S=k==='hq'?(a?{it:box.it,A:box.age,bld:box.bld||{}}:null):facAgeStore(team(G.user)); if(!S||!FACI[k])return '없는 시설입니다.'; if((S.it[k]||0)<(k==='hq'?1:2)||!S.A[k])return '보수할 시설이 없습니다.'; if(S.bld[k])return '공사 중입니다.';
  const id=k+':'+G.day+':'+S.it[k];if((G.fac.refurbs||[]).some(r=>r.id===id))return '오늘 이 시설의 보수 공사를 이미 마쳤습니다.';const c=facRefurbCost(k); if(spendable(G.user)<c)return `자금이 부족합니다. 보수비 ${money(c)}이 필요합니다. ${spendWhy()}.`;return facRefurbCommit(team(G.user),S,k,c)?'':OWNER_CAPITAL_SHORT; }
function facAgeYear(){ for(const t of G.teams){ const S=facAgeStore(t); if(!S)continue;
  for(const k of [...FACK,...(S.A.hq&&!WORLD_BUILD?['hq']:[])]){ const lv=S.it[k]||0; if(lv<(k==='hq'?1:3)||S.bld[k])continue; const age=G.year-S.A[k].y;
    const raw=FACI[k].c[Math.min(lv,FACI[k].c.length-1)]*FAC_AGE.fix,wasRepair=!S.mine&&age>=FAC_AGE.warn&&(t.cash||0)>Math.max(3000,raw*2),oldRoll=k!=='hq'&&age>=FAC_AGE.old&&!wasRepair,candidate=t.id!==ME()&&age>=FAC_AGE.warn,c=candidate?facRefurbCost(k,t.id):0,repair=candidate&&(t.cash||0)>Math.max(3000,c*2);let draw;if(oldRoll)draw=R();if(repair&&facRefurbCommit(t,S,k,c))continue; /* 사임 뒤 전 구단도 AI가 보수한다. 옛 노후 굴림 슬롯은 그대로 소비한다. */
    if(S.mine&&age===FAC_AGE.warn&&!G.unemp)mail('운영팀',`${FACI[k].l} 시설이 오래됐습니다`,`${FACI[k].l}을(를) 짓거나 고친 지 ${age}년입니다. 10년이 넘으면 해마다 낡아 한 단계씩 내려갈 수 있습니다. 시설 화면에서 보수 공사(${money(facRefurbCost(k))})를 하면 연식을 새로 셉니다.`,{kind:'시설',acts:[{l:'시설 화면',a:'cpFacGo',v:k}]});
    if(age>=FAC_AGE.old&&(oldRoll?draw:withRng(rngHash('facAgeNew',facWK(),t.id,k,G.year,age),()=>R()))<FAC_AGE.p){ S.it[k]=lv-1; S.A[k]={lv:lv-1,y:G.year-5}; if(S.mine){ try{ facRecalc(); }catch(e){} if(!G.unemp)mail('운영팀',`${FACI[k].l} 시설이 낡아 한 단계 내려갔습니다`,`${FACI[k].l}이(가) ${FACI[k].lv[Math.min(lv-1,FACI[k].lv.length-1)]||''} 수준으로 내려갔습니다. 다시 공사하면 회복됩니다.`,{kind:'시설'}); } else { try{ t.fi.lv=facCalcLv(S.it); t.fac=t.fi.lv; }catch(e){} } } } } }
