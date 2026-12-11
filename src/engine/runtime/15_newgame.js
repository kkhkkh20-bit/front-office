const NEW_GAME_YEAR=2026;
/* ===== 새 게임 ===== */
/* 시작 세계(지난 시즌 2025 사전 경기 포함)를 만드는 동안에는 경기 후반 불 끄기 교체(06_game lateFire)와 사회복무요원 전환(20_military milSocOk)을 쓰지 않는다: 새 게임 시작 세계와 난수 흐름이 두 규칙 추가 전과 같게 */
let WORLD_BUILD=0;
function buildWorld(opts){ _psSeen.clear(); /* traits 12-12: forget rolls shown in the previous world */ WORLD_BUILD++; MIL_SOC_OFF++; try{ return buildWorld0(opts); } finally{ WORLD_BUILD--; MIL_SOC_OFF--; } }
function buildWorld0(opts){ const lite=!!(opts&&opts.lite); const Y0=opts&&opts.year||NEW_GAME_YEAR, Y1=Y0-1; /* Y0: first season (roster mode may start later); the default stays NEW_GAME_YEAR */ /* lite: 지난 시즌(2025) 경기를 치르지 않은 가벼운 세계(대회·유저 래더 경기장용. 커리어는 쓰지 않음) */ const userTid=0; worldReset();
  G={ver:4,year:Y0,day:0,user:userTid,teams:[],players:{},nextId:1,history:[],log:[],lg:{},lineup:{},mail:[],stops:[],games:[],offers:[],mgr:{},mmarket:[],med:{prev:1,hosp:'none'},spend:{scout:0,mgr:0,med:0,hosp:0,dev:0,intl:0,fac:0},intl:{us:1,la:0,jp:0,tw:0,au:0},fac:{lv:2,build:null},devProg:[],ovs:[],tut:{step:0,done:false},tutFlags:{},
     scouts:[],scoutMarket:[],marketing:2000,draft:null,fa:null,trades:[],last:null,gameOver:null,contract:null,fmarket:[],live:null}; try{ amNewSync(); }catch(e){} /* school list back to base (a previous save may have added programs) */ syncMinSal(); /* 최저 연봉은 연도에 따른 전역 값: 2027년 이후 저장을 불러온 뒤 새 게임을 만들면 33(2027년 값)이 남아 2026년 세계의 연봉·생성이 달라졌다 */
  TEAM_DEF.forEach((d,i)=>G.teams.push(Object.assign({id:i,cash:4000,pop:1,trust:55,rel:50,owner:d.indie?'profit':pick(['win','profit','pr','win']),
    mode:'contend',scoutSd:rnd(4,9),capOver:0,expW:.5,rot:0,fac:ri(2,4)},d)));
  /* 플레이어가 정해 둔 구단 이름(설정 → 구단 이름 바꾸기, '새 게임에도 쓰기')이 있으면 처음부터 그 이름으로 만든다(화면 쪽 teamNamesPreset) */
  try{ if(typeof teamNamesPreset==='function'){ const L=teamNamesPreset(); if(L){ applyTeamNames(L); for(const x of L)if(x&&x.logo)setTeamLogo(+x.id,x.logo); } } }catch(e){} /* 로고도 함께(새 게임에도 쓰기) */
  const bpos=['C','C','1B','1B','2B','2B','3B','3B','SS','SS','LF','LF','CF','CF','RF','RF','3B'];
  for(const t of G.teams){
    const tb=N(0,1.6);
    const mk=(isP,pos)=>{ const age=clamp(Math.round(N(27,4.6)),19,37); const T=clamp(N(48+tb,7.5),30,75);
      const cur=age<28?T-(28-age)*(R()<.3?rnd(.1,.45):rnd(.8,1.6)):age<=32?T:T-(age-32)*rnd(.6,1.4)-Math.max(0,age-36)*rnd(1.2,2.2); /* 전성기 29~32세(성장 곡선 2년 이동) */
      return newPlayer({age,isP,pos,base:clamp(cur,22,76),pot:age<28?T+N(0,3):cur,team:t.id,svc:clamp(age-19-ri(0,3),0,18)}); };
    for(let i=0;i<14;i++)mk(true);
    // 2군 선수층: 젊은 유망주와 대기 전력 (정식 선수 약 58명)
    for(let i=0;i<27;i++){ const age=clamp(Math.round(N(23,2.8)),19,30); const T=clamp(N(44+tb,7.5)+(R()<.06?rnd(4,9):0),28,74); const cur=clamp(age<27?T-(27-age)*(R()<.25?rnd(.5,1.1):rnd(1.3,2.4)):T-rnd(2,6),20,56);
      newPlayer({age,isP:i<15,pos:i<15?undefined:pick(['C','1B','2B','3B','SS','LF','CF','RF','C','SS','2B','CF']),base:cur,pot:Math.max(cur,T),team:t.id,svc:clamp(age-19-ri(0,2),0,8)}); }
    bpos.forEach(pos=>mk(false,pos));
  }
  genBalance();
  G.year=Y1;
  for(const p of Object.values(G.players)){ const f=p.svc<4?.45:p.svc<7?.7:1; p.sal=round5(marketSal(ovr(p)+pvShift(p))*f);
    if(p.svc>=FA_SVC){ if(R()<.6){ p.faC=true; p.yrs=ri(1,4); p.cyrs=4; p.lastFA=Y1-(4-p.yrs)-ri(0,2); p.faN=1; } else p.svc=FA_SVC-1-ri(0,5); } } /* 시작 시점 FA 계약은 남은 연수에 맞춰 체결 연도를 흩어 놓는다: 재자격 시기가 한 해에 몰리지 않는다 */
  for(const t of G.teams){ const target=(t.indie?8600:11100*Math.pow(t.market,.8))*rnd(.92,1.08); const ps=domestic(t.id); const cur=sum(ps.map(p=>p.sal));
    ps.forEach(p=>p.sal=round5(p.sal*target/cur));
    /* 보류권 선수는 연차별 상한을 넘지 않게 하고, 넘친 몫은 FA 계약 선수 쪽으로 돌린다 */
    let over=0; for(const p of ps){ if(!p.faC&&p.svc<faSvc(p)){ const c=PRE_CAP[clamp((p.svc||0)-1,0,PRE_CAP.length-1)]; if(p.sal>c){ over+=p.sal-c; p.sal=c; } } }
    const fc=ps.filter(p=>p.faC); const fs=sum(fc.map(p=>p.sal)); if(fs>0&&over>0)fc.forEach(p=>p.sal=round5(p.sal*(1+over/fs))); }
  G.scouts=[mkScout(ri(2,3)),mkScout(2),mkScout(2)]; G.scouts[0].role='am'; G.scouts[1].role='am'; G.scouts[1].region=REG.find(r=>r!==G.scouts[0].region); G.scouts[2].role='pro'; G.scouts[2].region='영남';
  if(G.scouts[0].region===G.scouts[1].region)G.scouts[1].region=REG.find(r=>r!==G.scouts[0].region);
  { const a=mkScout(2); a.role='am'; a.region=REG.find(r=>r!==G.scouts[0].region&&r!==G.scouts[1].region)||a.region; const b=mkScout(1); b.role='pro'; b.region=REG.find(r=>r!==G.scouts[2].region)||b.region; G.scouts.push(a,b); } /* 스카우트 5명으로 시작(사용자 11-08c: 스태프가 너무 적다) */
  refreshScoutMarket();
  for(const t of G.teams){ const m=mkMgr(); m.yrs=ri(1,3); G.mgr[t.id]=m; }
  // 지난 시즌(2025) 기록은 기존 모형으로 만든다. 다시 볼 수 없는 사전 경기는 공별 기록을 만들지 않아 초기 세계·후보 생성 난수와 성능을 보존한다.
  G.cal=buildCalendar(Y1); G.day=G.cal.open-1;
  G.sea={y:Y1,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{},mark:null};
  for(const t of G.teams){ for(const isP of [true,true,false]){ const p=newForeign('용병',{isP}); while(foreignCheck(t.id,p)&&p.ask>300)p.ask=round5(p.ask*.85); signForeign(t.id,p.id);} signForeign(t.id,newForeign('아시아').id); }
  G.stops=[]; rollForm(); /* 2025 시즌도 컨디션·타구 운이 걸린 채로 치른다 */
  let pd=null; const tick=opts&&typeof opts.tick==='function'?opts.tick:null, DS=Object.keys(G.cal.sched).map(Number).sort((a,b)=>a-b); let di=0; /* tick: 진행률 알림(화면 표시용, 난수 안 씀) */
  if(!lite)for(const d of DS){ if(tick&&!(di++%8))try{ tick(di/DS.length); }catch(e){} if(pd!=null)recoverAll(d-pd); pd=d; G.day=d; for(const p of Object.values(G.players))if(p.injOut>0)p.injOut--; for(const [h,a] of G.cal.sched[d]){ const g=simGame(d,h,a,false,{pitchRecords:false}); applyGame(d,h,a,g,false);} if(dobj(d).w===0){ G.flHist=1; futuresWeek(); delete G.flHist; } } /* 과거 시즌은 빠른 주간 2군 기록 */
  updateLg(Y1); if(!lite){ try{ featSeason(Y1); }catch(e){} try{ genPastSeasons(); }catch(e){ console.error(e); } } const st=standingsNow();
  G.history.push({y:Y1,order:st,champ:null,runner:null}); /* 시작용 2025시즌은 정규시즌만 치렀다: 1·2위를 한국시리즈 우승·준우승으로 세지 않는다(검수 11-09zz) */ G.iv=null;
  for(const p of Object.values(G.players)){ p.svc++; p.injOut=0; /* 사전 시뮬의 진행 중 부상 상태는 지운다(부상 이력 injHist만 남긴다) */ delete p.injFx; delete p.injK; delete p.reInj; delete p.ld; delete p.armw; delete p.lsS; develop(p); delete p.lastStart; delete p.lastApp; delete p.prevApp; }
  /* 시작 시점에는 'FA 자격을 채웠지만 신청하지 않고 남은 선수' 같은 특수한 경우를 만들지 않는다: FA 계약이 없는 선수는 많아야 예비 FA(올 시즌 뒤 자격) */
  /* 자격을 채운 선수는 대부분 이미 FA 계약을 맺은 것으로 본다(남은 연수를 흩어 재자격 시기가 한 해에 몰리지 않게). 나머지는 예비 FA.
     실제 KBO는 해마다 FA 자격 취득자 20~30명 수준이므로 예비 FA가 한 해에 몰리지 않게 일부는 한두 해 뒤로 미룬다 */
  for(const p of Object.values(G.players)){ if(p.foreign||p.faC)continue;
    if(p.svc>=faSvc(p)){ if(R()<.75){ p.faC=true; p.yrs=ri(1,4); p.cyrs=4; p.lastFA=Y1-(4-p.yrs)-ri(0,1); p.faN=1; } else p.svc=faSvc(p)-1; }
    if(!p.faC&&p.svc===faSvc(p)-1&&R()<.45)p.svc=faSvc(p)-1-ri(1,2); }
  // 시즌을 치르고 나이 든 뒤의 능력으로 연봉을 다시 매긴다. FA 계약 선수는 계약 당시 웃돈이 조금 남아 있다
  for(const p of Object.values(G.players)){ if(p.foreign||p.team==null)continue; const f=nonFaF(p,!p.faC&&p.svc>=faSvc(p)); let v=marketSal(ovr(p)+pvShift(p))*f; if(p.faC)v*=rnd(1,1.3)*(p.yrs>=3?1.05:1); p.sal=round5(clamp(v,MIN_SAL,2500)); }
  for(const t of G.teams){ const target=(t.indie?9200:7800*Math.pow(t.market,.8))*rnd(.94,1.05); /* 창단 드래프트로 빠져나갈 몫까지 감안 */ const ps=domestic(t.id); const cur=sum(ps.map(p=>p.sal)); const k=clamp(target/Math.max(1,cur),.7,1.35); ps.forEach(p=>p.sal=round5(Math.min(2600,p.sal*(p.faC?k:1+(k-1)*.4))));
    const fl=floorOf(G.year)*1.1, now=sum(ps.map(p=>p.sal)); if(now<fl){ const top=[...ps].sort((a,b)=>ovr(b)-ovr(a)).slice(0,10); const ts=sum(top.map(p=>p.sal)); const kk=(ts+fl-now)/Math.max(1,ts); top.forEach(p=>p.sal=round5(p.sal*kk)); } }
  /* 보류권 선수 연봉 상한(연차별 KBO 최고 수준). 넘친 몫은 FA 계약 선수에게 돌려 팀 연봉 규모는 유지한다 */
  for(const t of G.teams){ const ps=domestic(t.id); let over=0; for(const p of ps){ if(!p.faC){ const c=p.svc<faSvc(p)?preCap(p):700; if(p.sal>c){ over+=p.sal-c; p.sal=c; } } } const fc=ps.filter(p=>p.faC); const fs=sum(fc.map(p=>p.sal)); if(fs>0&&over>0)fc.forEach(p=>p.sal=round5(Math.max(p.sal,Math.min(p.sal*(1+over/fs),marketSal(ovr(p))*1.3,2500)))); }
  /* 오래 한 팀에서 뛴 간판 선수는 처음부터 프랜차이즈 스타 */
  for(const t of G.teams){ const L=domestic(t.id).filter(p=>p.svc>=6&&p.age>=28&&ovr(p)>=55&&(!p.faC||hn("frc",p.id)>-.2)).sort((a,b)=>ovr(b)-ovr(a)); L.slice(0,L[1]&&ovr(L[1])>=62?2:1).forEach(p=>p.fr={tid:t.id,y:Y1}); }
  /* 실제 2025년처럼 대부분 구단은 상한 아래(상위권 89~96%)에 있다 */
  for(const t of G.teams){ const cap=capOf(Y0), cp=capPay(t.id); const lim=cap*rnd(.88,.96); if(cp>lim){ const ps=domestic(t.id); const k=lim/cp; ps.forEach(p=>p.sal=round5(Math.max(MIN_SAL,p.sal*(p.sal>200?k:1)))); } }
  // 2026년 1월 2일에서 시작
  G.year=Y0; G.cal=buildCalendar(Y0); G.day=dnum(Y0,1,2); G.ps=null;
  G.sea={y:Y0,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{},mark:null};
  G.teams.forEach(t=>{t.cash=mktCash(t.id)+ri(-500,500);});
  G.fmarket=[]; refreshFMarket(12); updateModes(); makeDraftClass();
  G.stops=[]; G.games=[];
  for(const t of G.teams){ const rs=G.teams.map(x=>({id:x.id,r:teamRating(x.id)})); const a=avg(rs.map(x=>x.r)); t.expW=clamp(.5+(teamRating(t.id)-a)*.03,.36,.64); }
  G.proj=G.teams.map(x=>({id:x.id,r:projRating(x.id)+hn('proj'+G.year,x.id)*.7})).sort((p,q)=>q.r-p.r).map(x=>x.id);
  if(!lite)sqDepthFill(Y0); /* 12-11 real-league squad size: depth + 육성선수 (seeded stream, no main R()) */
  try{ G.preview=worldPreview(); }catch(e){ G.preview=null; }
}
/* ===== 12-11 squad size (owner 12-11): the generated club matches a real club's head count. Real clubs open the season with about 63-66
   registered players (limit 68 from 2026, ROSTER_MAX) and 10-20 육성선수 (game cap YS_MAX 15); the old world had 58 domestic + 4 foreign = 62
   and no 육성선수. Every club (user and AI alike) gets SQ_REG_ADD registered depth players (fringe pitchers and a spare catcher/infielder,
   ability just under the 2군 group) and SQ_YS_ADD 육성선수 (19-24, raw, some upside), all on the minimum salary. They are added after the
   simulated 2025 season and all payroll scaling, so the pre-season sim, salaries of existing players and main R() draws inside buildWorld
   are unchanged (seeded stream from the world's first name, like newGameShuffle). Cap payroll counts the top 40 only, so they do not move it.
   Lite worlds (cup / ladder arenas) and old saves are untouched. */
const SQ_REG_ADD=3, SQ_YS_ADD=10, SQ_AI_ROOM=3; /* AI weekly release keeps ROSTER_MAX-SQ_AI_ROOM in these worlds (13_roster aiDeadwood); G.sq1211 marks them */
function sqDepthFill(Y0){ const id0=G.nextId; withRng(rngHash('squad1211',Y0,G.players[1]&&G.players[1].name),()=>{
  for(const t of G.teams){
    for(let i=0;i<SQ_REG_ADD;i++){ const isP=i<2, age=clamp(Math.round(N(24,2.8)),20,31), cur=clamp(N(39,4.5),28,49), T=cur+(age<=25?rnd(3,10):rnd(0,3));
      newPlayer({age,isP,pos:isP?undefined:pick(['C','C','SS','2B','3B','CF']),base:cur,pot:Math.max(cur,T),team:t.id,svc:clamp(age-19-ri(0,3),0,7)}); }
    for(let i=0;i<SQ_YS_ADD;i++){ const isP=i<5, age=clamp(Math.round(N(20.6,1.5)),19,24), cur=clamp(N(32,4),22,42), up=rnd(4,14)+(R()<.08?rnd(4,9):0);
      const p=newPlayer({age,isP,pos:isP?undefined:pick(['C','1B','2B','3B','SS','LF','CF','RF','C','SS','CF']),base:cur,pot:Math.min(62,cur+up),team:t.id,svc:clamp(age-19-ri(1,3),0,3),college:age>=22&&R()<.7});
      p.ys=true; p.sal=MIN_SAL; }
  } }); G.sq1211=1; G.sqIds=[id0,G.nextId]; apDirty(); } /* sqIds: id range of the added players; claimTeam draws their morale on a keyed stream (postreview3 12-12) */
/* 시작 자금은 시장 크기대로: 큰 구단 약 60억, 작은 구단 약 26억, 독립 구단 약 20억(사용자 11-08: 쉬운 구단·어려운 구단) */
/* A fresh world has complete rosters and history. Move those existing records together. */
function newGameShuffle(seed=G.players[1]?.name){
  const ids=G.teams.map(t=>t.id);
  const permute=()=>{
    const out=ids.slice();
    for(let i=out.length-1;i>0;i--){ const j=ri(0,i); [out[i],out[j]]=[out[j],out[i]]; }
    if(out.every((id,i)=>id===ids[i]))out.push(out.shift());
    return out;
  };
  const [rosters,markets]=withRng(rngHash('newgame-shuffle',seed),()=>[permute(),permute()]);
  const remap=new Map(ids.map((id,i)=>[id,rosters[i]]));
  const marketValues=G.teams.map(t=>t.market);
  if(marketValues.every((value,i)=>value===marketValues[markets[i]]))markets.push(markets.shift());
  for(const t of G.teams){
    const old=mktCash(t.id,t);
    t.market=marketValues[markets[t.id]];
    t.cash+=mktCash(t.id,t)-old;
  }
  for(const p of Object.values(G.players)){
    if(remap.has(p.team))p.team=remap.get(p.team);
    if(remap.has(p.ctT))p.ctT=remap.get(p.ctT);
    if(remap.has(p.fr?.tid))p.fr.tid=remap.get(p.fr.tid);
    for(const h of p.hist||[])if(remap.has(h.t))h.t=remap.get(h.t);
    for(const h of p.tLog||[])if(remap.has(h.t))h.t=remap.get(h.t);
  }
  for(const h of G.history)for(const row of h.order)row.tid=remap.get(row.tid);
  G.proj=G.proj.map(id=>remap.get(id));
  G.lineup={};
  G.newGameShuffled=true;
  const names=_nmSet, day=_nmDay;
  worldReset(); _nmSet=names; _nmDay=day;
  const rates=G.teams.map(t=>teamRating(t.id)), mean=avg(rates);
  for(const t of G.teams)t.expW=clamp(.5+(rates[t.id]-mean)*.03,.36,.64);
  updateModes();
}
function newGameShufflePreview(world){
  const previous=G;
  try{
    G=JSON.parse(JSON.stringify(world));
    if(G.realSw)realSwApply(G.realSw);
    const old=G.previewTake||G.preview;
    newGameShuffle();
    return worldPreview().map(x=>{
      const prior=old.find(row=>row.tid===x.tid);
      const t=team(x.tid);
      return {...x,market:t.market,cash:mktCash(t.id,t),room:prior?.room==null?null:prior.room+prior.pay-x.pay};
    });
  }finally{ G=previous; }
}
function mktCash(tid,d=TEAM_DEF[tid]||{}){ return Math.round(4000*Math.pow(d.indie?.7:d.market||1,2)/10)*10; }
/* 새 게임 구단 고르기용 리그: buildWorld + 창단 지명 순서 + 구단별 취임 첫날 예산(재정 압박·창단 자금). 예전 화면 쪽 ensureWorld와 같은 순서·같은 계산이다.
   화면은 이 함수를 Worker에서 돌려(01_layout.js worldWorker) 리그를 만드는 동안에도 버튼이 눌린다(구단주 11-21). G는 원래대로 돌려 놓고 만든 세계를 돌려준다. tick(0~1): 진행률 */
/* owner 12-08 club comparison on the pick screen: values the engine keeps for a club right after claimTeam (read only, no RNG).
   pop: club popularity x100, fan: fan mood, att: expected average home attendance (stadProj), seats: stadium capacity,
   sub: official channel subscribers the club starts with (fanOps: 30000 x popularity), ops: yearly operating costs outside player pay (budget rows 'ops') */
function clubCmpOf(tid){ const t=team(tid); let att=0, ops=0; try{ att=stadProj(tid).avg||0; }catch(e){} try{ ops=sum(budget().exp.filter(x=>x[2]==='ops').map(x=>x[1])); }catch(e){}
  return {pop:Math.round((t.pop||1)*100),fan:Math.round(G.pr?G.pr.fan:55),att,seats:stadCap(tid)||0,sub:Math.round(30000*(t.pop||1)),ops:Math.round(ops)}; }
function worldForPick(tick,year){ const G0=G; try{ buildWorld({tick:tick?f=>tick(f*.85):null,...(year?{year}:{})}); /* year: roster mode start season (default world unchanged) */ const W=G; try{ W.fdOrd=fdOrder(); }catch(e){} /* 창단 드래프트 순서는 구단을 고르기 전에 한 번 정해 두고(구단 카드와 실제가 같고 겹치지 않게) 시작 때 그대로 쓴다 */
    let js=null; try{ js=JSON.stringify(W); W.preview.forEach((x,i)=>{ if(tick)try{ tick(.85+.15*i/W.preview.length); }catch(e){} G=JSON.parse(js); claimTeam(x.tid); x.room=Math.round(budget().roomGoal); try{ x.fin=fdFin(x.tid); x.ownN=bossOf(x.tid).own.name; }catch(e){} try{ x.cmp=clubCmpOf(x.tid); }catch(e){} }); }catch(e){ console.error(e); }
    if(!year||year===NEW_GAME_YEAR)try{ const P0=new Map(W.preview.map(x=>[x.tid,x])); G=JSON.parse(js); const sw=realStartApply(); W.realSw=sw; /* 단장 취임 cards: rosters after the real-standings rebalance (no main RNG; first-year budget room shifted by the payroll change) */
      W.previewTake=worldPreview().map(x=>{ const o=P0.get(x.tid)||{}; return {...x,room:o.room==null?null:o.room+((o.pay||0)-(x.pay||0)),fin:o.fin,ownN:o.ownN,cmp:o.cmp}; }); }catch(e){ console.error(e); delete W.realSw; delete W.previewTake; }
    return W; } finally{ G=G0; } }
/* ===== 단장 취임: real previous-season standings set the starting strength (owner 11-27, cafe request). Default in take mode only; 창단 드래프트
   worlds and plain newGame(tid) are unchanged. Clubs map to their real inspirations (docs/data/club-lore-sources-1124.json): 0 LG, 1 Doosan,
   2 SSG, 3 kt, 4 Kiwoom, 5 Hanwha, 6 KIA, 7 Samsung, 8 Lotte, 9 NC. 2026 regular season: kt, Samsung, KIA, LG, Doosan, SSG, Lotte, NC, Hanwha,
   Kiwoom; Korean Series champion Samsung (4-1 over kt), so the target strength order puts Samsung first (champion margin REAL_M0).
   Rebalance: take the pair of clubs that most violates the target (rank i should lead rank j by (j-i) x REAL_M, plus REAL_M0 for the champion);
   the lower club's best regular moves to the upper club for a weaker player of the same group (3-14 lower, age within 7). Strength only flows up the target order, so it ends; capped at
   REAL_MAX swaps. Deterministic (ties by id), no main RNG. The simulated 2025 records and standings stay as they were. */
const REAL_PREV={y:2026,order:[3,7,6,0,1,2,8,9,5,4],champ:7}, REAL_M=.25, REAL_M0=.8, REAL_ML=.6, REAL_MAX=80, REAL_NZ=.35; /* REAL_ML: last place; REAL_NZ: analysts' noise on the projected order (new-world default .7) */
function realTarget(){ const O=REAL_PREV.order; return [REAL_PREV.champ,...O.filter(t=>t!==REAL_PREV.champ)]; }
function realOk(){ return !!G&&G.teams.length===10&&G.teams.every((t,i)=>t.code===(TEAM_DEF[i]||{}).code); }
function swapPair(a,b){ const ta=a.team, tb=b.team; for(const [x,to] of [[a,tb],[b,ta]]){ x.team=to; if(x.ctT!=null)x.ctT=to; delete x.fr; delete x.sqFix; delete x.roleProm; delete x.cprom; delete x.role; } const e=a.e1; a.e1=b.e1; b.e1=e; }
function projRecalc(nz=.7){ const A=G.teams.map(t=>teamRating(t.id)), av=avg(A); for(const t of G.teams)t.expW=clamp(.5+(A[t.id]-av)*.03,.36,.64);
  G.proj=G.teams.map(x=>({id:x.id,r:projRating(x.id)+hn('proj'+G.year,x.id)*nz})).sort((p,q)=>q.r-p.r).map(x=>x.id); }
function realStartApply(){ if(!realOk())return []; const T=realTarget(), sw=[], tried=new Set(); let R0=weakRates();
  const need=(i,j)=>(j-i)*REAL_M+(i===0?REAL_M0-REAL_M:0)+(j===T.length-1?REAL_ML-REAL_M:0); /* required lead of target rank i over rank j (champion and last place by more) */
  const worst=()=>{ let b=null; for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){ const v=R0[T[j]]+need(i,j)-R0[T[i]]; if(v>1e-9&&!tried.has('p'+i+':'+j)&&(!b||v>b.v+1e-9))b={i,j,v}; } return b; };
  for(let it=0;it<REAL_MAX*4&&sw.length<REAL_MAX;it++){ const B=worst(); if(!B)break; const hi=T[B.i], lo=T[B.j]; let d=null; try{ d=depth(lo); }catch(e){ break; } let moved=false;
    const reg=[...d.start,...d.sp,...d.pen.slice(0,4)].filter(p=>p&&!p.foreign&&!p.ys&&!tried.has(hi+':'+p.id)).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id);
    for(const star of reg){ tried.add(hi+':'+star.id); const o=ovr(star), g=weakGrp(star);
      const q=domestic(hi).filter(x=>!x.ys&&!x.prospect&&!(x.joinY>G.year)&&weakGrp(x)===g&&ovr(x)<=o-3&&ovr(x)>=o-14&&Math.abs(x.age-star.age)<=7).sort((a,b)=>Math.abs(ovr(a)-(o-8))-Math.abs(ovr(b)-(o-8))||a.id-b.id)[0];
      if(!q)continue; swapPair(star,q); sw.push([star.id,q.id]); moved=true; break; }
    if(!moved){ tried.add('p'+B.i+':'+B.j); continue; } const ns=_nmSet, nd=_nmDay; worldReset(); _nmSet=ns; _nmDay=nd; R0[hi]=projRating(hi); R0[lo]=projRating(lo); }
  projRecalc(REAL_NZ); realPin(); G.realPrev={y:REAL_PREV.y,n:sw.length}; return sw; }
function realPin(){ const T=realTarget(), a=T[0], z=T[T.length-1]; G.proj=[a,...G.proj.filter(t=>t!==a&&t!==z),z]; } /* the champion and the real last place hold the ends of the projected order; noise only reorders the middle */
/* the same rebalance from the list the pick screen computed (same world, so the same result without recomputing) */
function realSwApply(sw){ if(!realOk()||!Array.isArray(sw))return; for(const [a,b] of sw){ const p=G.players[a], q=G.players[b]; if(p&&q)swapPair(p,q); } const ns=_nmSet, nd=_nmDay; worldReset(); _nmSet=ns; _nmDay=nd; projRecalc(REAL_NZ); realPin(); G.realPrev={y:REAL_PREV.y,n:sw.length}; }
function claimTeam(userTid,austK){ G.user=userTid; G.gmSince=G.year; G.gmSinceD=G.day; G.myC=null; delete G.preview; G.lineup={}; team(userTid).cash=mktCash(userTid,G.newGameShuffled?team(userTid):undefined); if(austK)fdAustApply(userTid,austK);
  if(G.scouts[2])G.scouts[2].region=TEAM_DEF[userTid].region==='수도권'?'영남':'수도권';
  for(const p of foreignOf(userTid)) delete G.players[p.id]; apDirty();
  G.r68=true; for(const p of Object.values(G.players)){ delete p.story; delete p.cum; delete p.fl; cumInit(p); } G.mgr[userTid]=null; refreshMgrMarket(); G.coach=null; coachInit(); for(const t of G.teams)delete t.gm; G.rep=50; G.jobs=[]; G.lgTrades=[]; G.gmc={}; gmInit(); G.ob=null; G.obFace={}; try{ obInit(); refreshCoachMarket(); refreshScoutMarket(); }catch(e){} G.mail=[]; G.stops=[]; G.spend={mgr:0,med:0,hosp:0,dev:0,intl:0,fac:0}; G.intl={us:1,la:0,jp:0,tw:0,au:0}; G.fac={lv:(d=>d.market>=1.15?4:d.market<=.9||d.indie?1:2)(G.newGameShuffled?team(userTid):TEAM_DEF[userTid]||{}),build:null}; /* 시설도 구단 형편대로: 큰 시장은 개발된 상태, 작은 시장·독립 구단은 낮게(사용자 11-08) */ G.pr=null; G.news=[]; G.ownerLog=[]; prInit(); for(const p of Object.values(G.players))milInit(p);
  const sqI=Array.isArray(G.sqIds)?G.sqIds:null, sqAdd=p=>sqI&&p.id>=sqI[0]&&p.id<sqI[1]; /* postreview3 12-12: squad-size players take a keyed draw, so main N() runs once per player that existed before squad-size (same main order as before) */
  for(const p of Object.values(G.players)){ if(p.team!=null){ p.mor=clamp(Math.round(sqAdd(p)?withRng(rngHash('claimMor',G.year,p.id),()=>N(62,9)):N(62,9)),30,88);} }
  addLog(`${tname(userTid)} 단장에 취임했습니다. ${OWNER[team(userTid).owner].msg}`); chron('join','단장 취임',null,userTid);
  mail('구단주실','구단주 서신',`${tname(userTid)}의 새 단장을 맡아 주셔서 감사합니다. ${OWNER[team(userTid).owner].msg} 기대 승률은 약 ${fmt3(team(userTid).expW)}입니다. 구단 운영을 믿고 맡기겠습니다.`,{kind:'구단주'});
  planSup(); try{ ovrSnap(); growSnap(); rhSnap(); rmSnap(true); }catch(e){}
  try{ const b=budget(); const ci=capInfo(userTid); if(b.roomGoal<0||ci.over>0){ team(userTid).tight=G.year;
    mail('운영팀','재정 압박 구단입니다',`올해 예상 지출이 구단주가 정한 지원 한도를 ${money(-Math.min(0,b.roomGoal))} 넘습니다.${ci.over>0?` 연봉 총액(${money(ci.pay)})이 샐러리캡(${money(ci.cap)})도 ${money(ci.over)} 넘어 경쟁균형세가 붙습니다.`:''}\n\n이 구단의 첫 과제는 연봉 정리입니다. 고액 연봉 선수를 트레이드하거나, 외국인 선수 몸값을 낮추거나, 구단주에게 지원을 요청할 수 있습니다. 한도를 넘긴 채 시즌을 마치면 구단주 신뢰가 떨어집니다.`,{kind:'재정',acts:[{l:'재정 보기',a:'go',v:'club:fin'}]}); } }catch(e){}
  sendTut(); tutTick(); G.stops=[];
}
/* ===== 꼴찌팀으로 시작 (owner 11-27, cafe request): opt-in for 단장 취임 (take over). Off by default, so the default new game is unchanged.
   Story: last winter the club sold its stars. Before claimTeam the chosen club swaps its best regulars 1-for-1 with clearly weaker players of the
   same group (C/IF/OF/DH, SP/RP; 6-16 lower, age within 7) from the other clubs (the weakest AI club first, so the rest of the league stays balanced),
   until it is the weakest club on paper by a clear margin (projected rating WEAK_GAP below the next club) or WEAK_MAX swaps. Contracts follow the
   players. No main RNG (ties by id). Then: popularity x0.85, fan mood at most 45, start cash -15%, every club's expected win% and the projected
   order are recomputed from the new rosters (the owner judges against the lower expectation). G.weakS records it for the club screen. */
const WEAK_GAP=1.2, WEAK_MAX=12;
function weakGrp(p){ return p.isP?(isSPr(p)?'SP':'RP'):pmGrp(p); }
function weakRates(){ const ns=_nmSet, nd=_nmDay; worldReset(); _nmSet=ns; _nmDay=nd; return G.teams.map(t=>projRating(t.id)); }
function weakStartApply(tid){ const me=team(tid); if(!me)return null; for(const p of foreignOf(tid))delete G.players[p.id]; apDirty(); /* claimTeam drops them too: rate without them */
  const swaps=[], tried=new Set(); let R0=weakRates(); const r0=R0[tid];
  const gapOf=R=>Math.min(...G.teams.filter(t=>t.id!==tid).map(t=>R[t.id]))-R[tid];
  for(let it=0;it<WEAK_MAX*2&&swaps.length<WEAK_MAX&&gapOf(R0)<WEAK_GAP;it++){ let d=null; try{ d=depth(tid); }catch(e){ break; }
    const reg=[...d.start,...d.sp,...d.pen.slice(0,4)].filter(p=>p&&!p.foreign&&!p.ys&&!tried.has(p.id));
    const star=reg.sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id)[0]; if(!star)break; tried.add(star.id);
    const o=ovr(star), g=weakGrp(star), recv=G.teams.filter(t=>t.id!==tid).sort((a,b)=>R0[a.id]-R0[b.id]||a.id-b.id); let done=false;
    for(const t of recv){ const C=domestic(t.id).filter(q=>!q.ys&&!q.prospect&&!(q.joinY>G.year)&&weakGrp(q)===g&&ovr(q)<=o-6&&ovr(q)>=o-16&&Math.abs(q.age-star.age)<=7);
      const q=C.sort((a,b)=>Math.abs(ovr(a)-(o-10))-Math.abs(ovr(b)-(o-10))||a.id-b.id)[0]; if(!q)continue;
      for(const [x,to] of [[star,t.id],[q,tid]]){ x.team=to; if(x.ctT!=null)x.ctT=to; delete x.fr; delete x.sqFix; delete x.roleProm; delete x.cprom; delete x.role; }
      const e=star.e1; star.e1=q.e1; q.e1=e; tried.add(q.id); swaps.push({out:star.id,in:q.id,to:t.id,o:Math.round(o),i:Math.round(ovr(q))}); done=true; break; }
    if(done)R0=weakRates(); }
  me.pop=Math.round((me.pop||1)*.85*100)/100;
  const A=G.teams.map(t=>teamRating(t.id)), av=avg(A); for(const t of G.teams)t.expW=clamp(.5+(A[t.id]-av)*.03,.36,.64);
  G.proj=G.teams.map(x=>({id:x.id,r:projRating(x.id)+hn('proj'+G.year,x.id)*.7})).sort((p,q)=>q.r-p.r).map(x=>x.id).filter(i=>i!==tid).concat(tid); /* analysts' noise stays for the others; the weakened club is last */
  G.weakS={tid,y:G.year,swaps,r0:Math.round(r0*10)/10,r1:Math.round(R0[tid]*10)/10,gap:Math.round(gapOf(R0)*10)/10,rank:G.proj.indexOf(tid)+1};
  return G.weakS; }
/* after claimTeam (it sets fan mood and cash): colder fans, less cash, and an owner letter that names the rebuild */
function weakStartAfter(tid){ const W=G.weakS; if(!W||W.tid!==tid)return; prInit(); G.pr.fan=Math.min(G.pr.fan,45); const t=team(tid); t.cash=Math.round(t.cash*.85/10)*10;
  const n=W.swaps.length, top=W.swaps.slice(0,3).map(x=>G.players[x.out]).filter(Boolean).map(p=>`${p.name}(${tshort(p.team)})`).join(', ');
  mail('구단주실','꼴찌에서 다시 시작합니다',`지난겨울 구단이 주축 선수 ${n}명을 다른 구단으로 보내고 그보다 약한 선수를 받았습니다${top?`(${top} 등)`:''}. 전력분석팀은 올해 우리 구단을 리그 ${W.rank}위 전력으로 봅니다. 팬 여론이 차갑고 시작 자금도 넉넉하지 않습니다.\n\n당장 성적보다 팀을 다시 세우는 과정을 보겠습니다. 기대 승률은 약 ${fmt3(t.expW)}입니다.`,{kind:'구단주'}); }
function newGame(userTid,o){ buildWorld(); if(o&&o.real)realStartApply(); if(o&&o.shuffle)newGameShuffle(o.seed); if(o&&o.weak)weakStartApply(userTid); claimTeam(userTid); if(o&&o.weak)weakStartAfter(userTid); G.moves=[]; try{ stInit(); }catch(e){} try{ ovlInit(); }catch(e){} try{ lgTopBase(lgTopDom()); }catch(e){} try{ delete team(G.user).fi; facInit(); }catch(e){} try{ ovsWorldStart(); }catch(e){} try{ wpsMigrate(); }catch(e){} /* 세계 주목 선수(세계척도 P2): 씨앗 난수라 시작 세계는 그대로 */ try{ agInit(); }catch(e){ console.error(e); } try{ bdMigrate(); }catch(e){} playStyleFill(true); /* traits 12-12: stored after real-roster/shuffle/weak-start ratings are final */ } /* 에이전트·담당자와 누가 에이전트를 두는지(42_agents, 난수 안 씀) */ /* facInit: 구단 시설 단계(team.fac)를 G.fac에 맞춘다. 예전엔 불러올 때 처음 맞춰져 저장·불러오기만으로 4→2로 바뀌었다 */ /* 우리 구단 시설은 G.fac에만(66_fac_ai): 세계를 만들 때 생긴 AI용 장부가 남으면 야인 기간 AI 투자가 거기 쌓였다가 불러올 때 지워졌다(안정화 점검) */ /* 리그 수준 기준을 시작 때 잡는다 */ /* ovsWorldStart: 시작 해외파·외국인 후보군(해외 활성화 3-1·3-3). 따로 씨앗을 둔 난수라 시작 세계는 그대로 */ /* facInit: 구단 시설 단계(team.fac)를 G.fac에 맞춘다. 예전엔 불러올 때 처음 맞춰져 저장·불러오기만으로 4→2로 바뀌었다 */ /* 우리 구단 시설은 G.fac에만(66_fac_ai): 세계를 만들 때 생긴 AI용 장부가 남으면 야인 기간 AI 투자가 거기 쌓였다가 불러올 때 지워졌다(안정화 점검) */ /* 리그 수준 기준을 시작 때 잡는다 */

/* ===== 구단 이름 바꾸기 =====
   기본은 가상 구단이다. 플레이어가 별칭을 직접 바꿀 수 있다(연고지는 고정). 표시 이름 disp(14자)·약칭 abbr(6자)은 선택: 있으면 화면에 '연고지 별칭' 대신 보인다(tfull·tnick). 실제 구단명처럼 바꾸는 것도 플레이어 몫. 엠블럼·구단색은 원래 구단 기준 그대로.
   L: [{id,city,nick,disp?,abbr?}] (disp·abbr가 없는 항목은 그대로 둔다). 문제가 있으면 이유 문자열, 없으면 '' */
/* cafe 12-05 rename: news, mail and logs written before a rename keep the old club name as text. Remember the names a club had before the
   player renamed it (G.tnOld[tid], newest last, display only: the UI swaps them to the current name, 00_core tnAliasScrub). Not during buildWorld
   (the new-game preset is applied before anything is written). No RNG. */
function tnOldNote(t,n){ if(!t||typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; const nf=tfull(n), nk=tnick(n), of=tfull(t), ok=tnick(t); if(of===nf&&ok===nk)return;
  if(of===nf)return; const O=(G.tnOld=G.tnOld||{}), L=(O[t.id]=O[t.id]||[]); if(!L.includes(of))L.push(of); if(L.length>8)L.splice(0,L.length-8); } /* full names only: a short nick can be a common word (Codex 12-06 #5) */
function applyTeamNames(L){ if(!G||!G.teams||!Array.isArray(L))return '바꿀 구단이 없습니다.'; const next=G.teams.map(t=>({id:t.id,city:t.city,nick:t.nick,disp:t.disp||'',abbr:t.abbr||'',patchIdentity:t.patchIdentity}));
  const bad=v=>/[<>&"'`]/.test(v);
  for(const x of L){ const n=next.find(t=>t.id===+x.id); if(!n)continue; const c=String(x.city??'').trim(), k=String(x.nick??'').trim();
    void c; if(!k)return '별칭을 적어 주세요.'; if(k.length>10)return '별칭은 10자까지입니다.'; if(bad(k))return '이름에 쓸 수 없는 기호가 있습니다.'; n.nick=k; /* 연고지는 바꿀 수 없다(지역·시장 규모·연고 선수와 묶여 있다) */
    if('disp' in x){ const d=String(x.disp??'').trim().replace(/\s+/g,' '); if(d.length>14)return '구단 표시 이름은 14자까지입니다.'; if(bad(d))return '이름에 쓸 수 없는 기호가 있습니다.'; n.disp=d; } /* 표시 이름(선택): '연고지 별칭' 대신 보인다(마인2 11-16) */
    if('abbr' in x){ const a=String(x.abbr??'').trim(); if(a.length>6)return '약칭은 6자까지입니다.'; if(/\s/.test(a))return '약칭에는 띄어쓰기를 쓸 수 없습니다.'; if(bad(a))return '이름에 쓸 수 없는 기호가 있습니다.'; n.abbr=a; } }
  const full=next.map(tfull); if(new Set(full).size!==full.length)return '같은 이름의 구단이 둘 있습니다.'; if(new Set(next.map(t=>t.nick)).size!==next.length)return '별칭이 겹치는 구단이 있습니다(기사·기록에서 헷갈립니다).';
  const sh=next.map(tnick); if(new Set(sh).size!==sh.length)return '약칭이 겹치는 구단이 있습니다(순위표에서 헷갈립니다).';
  for(const n of next){ const t=G.teams[n.id]; tnOldNote(t,n); t.city=n.city; t.nick=n.nick; if(n.disp)t.disp=n.disp; else delete t.disp; if(n.abbr)t.abbr=n.abbr; else delete t.abbr; } return ''; }
/* ===== 구단 로고 바꾸기(사용자 2026-11-01 21:15) =====
   t.logo={emb 상징, c1 주색, c2 보조색(테두리), c3 바탕색, code 글자(대문자·숫자 3자), img 이미지(data:image png·jpeg·webp·gif, 64KB까지)}. 없으면 원래 로고.
   주색·보조색·바탕색은 구단 색(tpal)에도 쓰여 화면 강조색이 같이 바뀐다. 잘못된 값은 거절(이유 문자열), 문제없으면 '' */
const LOGO_EMB=[...TEAM_DEF.map(t=>t.nick),'별','왕관','배트','산','글자'];
function setTeamLogo(tid,patch){ const t=G&&G.teams&&G.teams[tid]; if(!t)return '구단이 없습니다.'; if(patch===null){ delete t.logo; return ''; }
  const L=Object.assign({},t.logo||{}); const P=patch||{};
  if('emb' in P){ if(P.emb!=null&&!LOGO_EMB.includes(P.emb))return '고를 수 없는 상징입니다.'; L.emb=P.emb||null; }
  for(const k of ['c1','c2','c3']) if(k in P){ if(P[k]!=null&&!/^#[0-9a-fA-F]{6}$/.test(P[k]))return '색은 #RRGGBB 형식이어야 합니다.'; L[k]=P[k]?P[k].toLowerCase():null; }
  if('code' in P){ const c=String(P.code??'').trim().toUpperCase(); if(c&&!/^[A-Z0-9]{1,3}$/.test(c))return '글자는 영문 대문자·숫자 3자까지입니다.'; L.code=c||null; }
  if('img' in P){ if(P.img!=null){ const s=String(P.img); if(!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s))return '이미지 파일(png·jpg·webp·gif)만 쓸 수 있습니다.'; if(s.length>64000)return '이미지가 너무 큽니다(64KB까지). 작게 줄여서 올려 주세요.'; L.img=s; } else delete L.img; }
  for(const k of Object.keys(L))if(L[k]==null)delete L[k]; if(Object.keys(L).length)t.logo=L; else delete t.logo; return ''; }
function resetTeamNames(){ if(!G||!G.teams)return; for(const t of G.teams){ const d=TEAM_DEF[t.id]; if(d){ tnOldNote(t,{city:d.city,nick:d.nick}); t.city=d.city; t.nick=d.nick; } delete t.disp; delete t.abbr; } }

/* 시작 세계 전력 고르기(사용자 11-12 "평준화"): 무작위로 만든 선수단은 표본 운만으로도 구단 전력 차가 커서(구단 전력 표준편차 1.3~2.4)
   첫해부터 승률 .65 대 .32가 나왔다. 가장 센 구단과 가장 약한 구단 사이에서 같은 자리(투수끼리·같은 포지션 타자끼리) 주전급 선수를 맞바꿔
   리그 전체 선수 수준은 그대로 두고 구단 차이만 줄인다. KBO 실제 승률 표준편차 약 .05~.06(144경기 운만으로 .042)에 맞춘 목표 폭 */
function genBalance(){ const T=G.teams.map(t=>t.id);
  const pv=p=>p.isP?spV(p):offV(p);
  const sc=tid=>{ const ps=Object.values(G.players).filter(p=>p.team===tid&&!p.foreign); const H=ps.filter(p=>!p.isP).map(offV).sort((a,b)=>b-a).slice(0,9), P=ps.filter(p=>p.isP);
    const sp=P.map(spV).sort((a,b)=>b-a).slice(0,5), rp=P.map(penV).sort((a,b)=>b-a).slice(5,12); return avg(H)*.4+(avg(sp)*.65+avg(rp)*.35)*.45; };
  for(let it=0;it<120;it++){ const s=T.map(id=>[sc(id),id]).sort((a,b)=>b[0]-a[0]); const [hi,S]=s[0], [lo,W]=s[s.length-1]; if(hi-lo<1.4)break;
    const top=tid=>Object.values(G.players).filter(p=>p.team===tid&&!p.foreign).sort((a,b)=>pv(b)-pv(a)).slice(0,24);
    const A=top(S), B=top(W); let best=null, bg=hi-lo;
    for(const a of A)for(const b of B){ if(a.isP!==b.isP||(!a.isP&&a.pos!==b.pos)||pv(a)<=pv(b))continue; a.team=W; b.team=S; const g=Math.abs(sc(S)-sc(W)); a.team=S; b.team=W; if(g<bg-.05){ bg=g; best=[a,b]; } }
    if(!best)break; best[0].team=W; best[1].team=S; } }
