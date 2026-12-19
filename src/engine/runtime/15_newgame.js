const NEW_GAME_YEAR=2026;
/* ===== 새 게임 ===== */
/* 시작 세계(지난 시즌 2025 사전 경기 포함)를 만드는 동안에는 경기 후반 불 끄기 교체(06_game lateFire)와 사회복무요원 전환(20_military milSocOk)을 쓰지 않는다: 새 게임 시작 세계와 난수 흐름이 두 규칙 추가 전과 같게 */
let WORLD_BUILD=0, WORLD_WINTER=0;
function buildWorld(opts){ WORLD_BUILD++; MIL_SOC_OFF++; try{ return buildWorld0(opts); } finally{ WORLD_BUILD--; MIL_SOC_OFF--; } }
function buildWorld0(opts){ const lite=!!(opts&&opts.lite); const Y0=opts&&opts.year||NEW_GAME_YEAR, Y1=Y0-1; /* Y0: first season (roster mode may start later); the default stays NEW_GAME_YEAR */ /* lite: 지난 시즌(2025) 경기를 치르지 않은 가벼운 세계(대회·유저 래더 경기장용. 커리어는 쓰지 않음) */ const userTid=0; worldReset();
  G={ver:4,year:Y0,day:0,user:userTid,teams:[],players:{},nextId:1,history:[],log:[],lg:{},lineup:{},mail:[],stops:[],games:[],offers:[],mgr:{},mmarket:[],med:{prev:1,hosp:'none'},spend:{scout:0,mgr:0,med:0,hosp:0,dev:0,intl:0,fac:0},intl:{us:1,la:0,jp:0,tw:0,au:0},fac:{lv:2,build:null},devProg:[],ovs:[],tut:{step:0,done:false},tutFlags:{},
     scouts:[],scoutMarket:[],marketing:2000,draft:null,fa:null,trades:[],last:null,gameOver:null,contract:null,fmarket:[],live:null}; try{ amNewSync(); }catch(e){} /* school list back to base (a previous save may have added programs) */ syncMinSal(); /* 최저 연봉은 연도에 따른 전역 값: 2027년 이후 저장을 불러온 뒤 새 게임을 만들면 33(2027년 값)이 남아 2026년 세계의 연봉·생성이 달라졌다 */
  TEAM_DEF.forEach((d,i)=>G.teams.push(Object.assign({id:i,cash:4000,pop:1,trust:55,rel:50,owner:d.indie?'profit':pick(['win','profit','pr','win']),
    mode:'contend',scoutSd:rnd(4,9),capOver:0,expW:.5,rot:0,fac:ri(2,4)},d)));
  /* 플레이어가 정해 둔 구단 이름(설정 → 구단 이름 바꾸기, '새 게임에도 쓰기')이 있으면 처음부터 그 이름으로 만든다(화면 쪽 teamNamesPreset) */
  try{ if(typeof teamNamesPreset==='function'){ const L=teamNamesPreset(); if(L){ applyTeamNames(L); for(const x of L){ if(x&&x.logo)setTeamLogo(+x.id,x.logo); if(x&&x.capText)setTeamCap(+x.id,x.capText); } } } }catch(e){} /* 로고도 함께(새 게임에도 쓰기) */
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
  if(!lite)for(const d of DS){ if(tick&&!(di++%8))try{ tick(di/DS.length); }catch(e){} if(pd!=null)recoverAll(d-pd); pd=d; G.day=d; for(const p of Object.values(G.players))if(p.injOut>0)p.injOut--; for(const [h,a] of G.cal.sched[d]){ const g=simGame(d,h,a,false,{pitchRecords:false}); applyGame(d,h,a,g,false);} if(dobj(d).w===0){ G.flPast=1; futuresWeek(); delete G.flPast; } } /* 과거 시즌은 빠른 주간 2군 기록 */
  updateLg(Y1); if(!lite){ try{ featSeason(Y1); }catch(e){} try{ genPastSeasons(); }catch(e){ console.error(e); } }
  if(opts&&opts.pre)return; worldJan0(Y0,Y1,lite); }
/* winter-start 12-12: the old start (January 2 of Y0) after the simulated Y1 regular season. 창단 드래프트 worlds keep it unchanged; buildWorld({pre:true}) stops before it so worldForPick can also make the November world (worldWinter) from the same season */
function worldJan(Y0){ WORLD_BUILD++; MIL_SOC_OFF++; try{ return worldJan0(Y0,Y0-1,false); } finally{ WORLD_BUILD--; MIL_SOC_OFF--; } }
function worldJan0(Y0,Y1,lite){ const st=standingsNow();
  G.history.push({y:Y1,order:st,champ:null,runner:null}); /* 시작용 2025시즌은 정규시즌만 치렀다: 1·2위를 한국시리즈 우승·준우승으로 세지 않는다(검수 11-09zz) */ G.iv=null;
  for(const p of Object.values(G.players)){ p.svc++; p.injOut=0; /* 사전 시뮬의 진행 중 부상 상태는 지운다(부상 이력 injHist만 남긴다) */ delete p.injFx; delete p.injK; delete p.reInj; delete p.ld; delete p.armw; delete p.lsS; develop(p); delete p.lastStart; delete p.lastApp; delete p.prevApp; }
  /* 시작 시점에는 'FA 자격을 채웠지만 신청하지 않고 남은 선수' 같은 특수한 경우를 만들지 않는다: FA 계약이 없는 선수는 많아야 예비 FA(올 시즌 뒤 자격) */
  /* 자격을 채운 선수는 대부분 이미 FA 계약을 맺은 것으로 본다(남은 연수를 흩어 재자격 시기가 한 해에 몰리지 않게). 나머지는 예비 FA.
     실제 KBO는 해마다 FA 자격 취득자 20~30명 수준이므로 예비 FA가 한 해에 몰리지 않게 일부는 한두 해 뒤로 미룬다 */
  for(const p of Object.values(G.players)){ if(p.foreign||p.faC)continue;
    if(p.svc>=faSvc(p)){ if(R()<.75){ p.faC=true; p.yrs=ri(1,4); p.cyrs=4; p.lastFA=Y1-(4-p.yrs)-ri(0,1); p.faN=1; } else p.svc=faSvc(p)-1; }
    if(!p.faC&&p.svc===faSvc(p)-1&&R()<.45)p.svc=faSvc(p)-1-ri(1,2); }
  worldPay(Y0,Y1);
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
/* next-season payroll shape of the start world (moved out of worldJan0 unchanged; worldWinter runs it at the end of the Y1 regular season so the
   winter starts from the same payroll levels as the January start) */
function worldPay(Y0,Y1){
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
}
/* ===== winter start (owner 12-12, FM-style): the default 단장 취임 game starts the day after last season's Korean Series, before the stove league.
   From a pre world (buildWorld({pre:true}): Y1 regular season simulated) the same daily engine every later year uses runs the Y1 postseason, settlement
   (history with champion, awards, finances) and the autumn days, with no human GM: G.unemp makes every club an AI club (ME() is -99), so all clubs
   follow one rule set. It stops on the first day after the Korean Series final (G.ps.finDay+1); claimTeam then hands the user the club, and the
   stove league (offseason on 11/1: retirements, FA declarations, service-time credit; FA market, salary talks, camp) runs on the normal code path.
   The squad-size depth players (sqDepthFill) join first so the winter roster rules see the real head count. The whole run draws from a stream seeded
   from the world (withRng), so building it never moves the main R() stream, and the same pre world always gives the same winter world.
   G.winS marks the world: {y: first season, ks: [champion, runner-up], d: start day}. */
const WIN_MAX_DAYS=150;
/* The pre-appointment playoffs used the selective pitch engine and live
   game physics. WORLD_BUILD would also disable that physics and change the
   previous champion, the winter roster and even the appointment date. */
function worldWinter(Y0,tick){
  ovsPlateHold++; WORLD_WINTER++;
  try{return withoutTraitIntel(()=>worldWinter0(Y0,tick));}
  finally{WORLD_WINTER--; ovsPlateHold--;}
}
function worldWinter0(Y0,tick){ Y0=Y0||NEW_GAME_YEAR; const Y1=Y0-1; if(!G||G.year!==Y1||G.winS)return false; const seed=rngHash('winter1212',Y0,G.players[1]&&G.players[1].name);
  withRng(seed,()=>{ worldPay(Y0,Y1); sqDepthFill(Y0); G.unemp={y:Y1,msg:'',since:G.day,from:G.user,k:'world'}; let n=0;
    try{ while(n++<WIN_MAX_DAYS){ if(tick&&!(n%4))try{ tick(Math.min(1,n/45)); }catch(e){} try{ psCatchUp(G.day+1); }catch(e){} unempAuto(); processDay(); if(G.last&&G.last.y===Y1&&G.ps&&G.ps.done&&G.ps.finDay!=null&&G.day>G.ps.finDay)break; } }
    finally{ G.unemp=null; delete G._unD; G.mail=[]; G.stops=[]; G.evs=[]; G.offers=[]; G.res=null; G.live=null; G.matchAwait=null; G.dig=null; } });
  const H=G.history.find(h=>h.y===Y1); if(H){ delete H.user; delete H.mgrFinish; } /* the Y1 season was run by AI clubs only: no human record in it */
  G.winS={y:Y0,ks:H?[H.champ,H.runner]:[],d:G.day}; worldReset(); apDirty();
  { const P0=G.proj; try{ if(!Array.isArray(P0))G.proj=G.teams.map(x=>({id:x.id,r:projRating(x.id)+hn('proj'+G.year,x.id)*.7})).sort((p,q)=>q.r-p.r).map(x=>x.id); G.preview=worldPreview(); }catch(e){ G.preview=null; } finally{ if(!Array.isArray(P0))delete G.proj; } } /* scenarios 12-12 fix: the pre world has no projected order yet, so worldPreview threw and the pick screen lost W.win's cards (previewTake). A temporary order (same formula as worldJan0, no RNG) is used for the preview only and removed again; realStartApply sets the real one */
  return true; }
/* Day 1 of a winter start (claimTeam, G.winS). No RNG: wording varies by the owner type, last season's result, the budget and the roster.
   The predecessor (the club's AI GM persona) leaves because of the appointment and joins the former-GM pool (gmExAdd) like any fired GM.
   The new GM's own Y1 record stays empty (G.gmJoin: joined after the postseason), and the GM contract covers three seasons like the January start. */
function winPrev(tid){ const Y1=G.winS.y-1, H=G.history.find(h=>h.y===Y1)||{}, rk=(H.order||[]).findIndex(o=>o.tid===tid)+1; return {Y1,H,rk,champ:H.champ===tid,runner:H.runner===tid,ps:rk>0&&rk<=5}; }
function winPredWhy(tid){ const P=winPrev(tid);
  if(P.champ)return '지난 시즌 우승을 이끌었지만 계약 기간이 끝나 구단이 새 체제를 택했습니다.';
  if(P.runner)return '한국시리즈 준우승에 그치자 구단이 우승을 위한 쇄신을 택했습니다.';
  if(P.ps)return `정규시즌 ${P.rk}위로 가을야구에 나갔지만 포스트시즌에서 탈락해 책임을 물었습니다.`;
  return P.rk>0?`정규시즌 ${P.rk}위로 가을야구에 나가지 못한 책임을 물었습니다.`:'구단이 운영 쇄신을 택했습니다.'; }
function winterArrive(tid,pred){ const W=G.winS, P=winPrev(tid), t=team(tid), r=G.sea&&G.sea.y===P.Y1&&G.sea.rec&&G.sea.rec[tid]||{};
  G.gmJoin={y:P.Y1,tid,w:r.w||0,l:r.l||0,t:r.t||0,psDone:true}; /* Y1 results and titles are not the new GM's */
  try{ const C=myCInit(); if(C&&C.y1<W.y+2)C.y1=W.y+2; }catch(e){}
  if(t.born!=null&&t.born>G.year){ t.gm=null; const nm=meName()||'새 단장', head=`${tshort(tid)}, 창단 단장에 ${nm} 선임`; wire('단장',head,{tid}); const it=news('구단',head,`${tname(tid)}이(가) ${meName()?meName()+' 단장':'새 단장'}을 창단 단장으로 선임했습니다. ${W.y}시즌 1군 진입을 앞두고 곧바로 스토브리그 준비에 들어갑니다.`,0,{tid}); W.pred={name:'',id:null,nid:it&&it.id,d:G.day,found:1}; if(G.rolled!==G.year)try{ cOptAsk(); }catch(e){} return; } /* league16 scenario (12-14): a club founded this winter has no predecessor to fire */
  if(!pred||pred.interim)pred=withRng(rngHash('winPred',G.year,tid),()=>mkGM(tid)); t.gm=null; try{ gmExAdd(pred,tid); }catch(e){}
  const soft=P.champ||P.runner, nm=meName()||'새 단장', why=winPredWhy(tid), head=`${tshort(tid)}, ${pred.name} 단장 ${soft?'교체':'경질'}… 후임에 ${nm} 선임`;
  wire('단장',head,{tid}); chron('fired',`${pred.name} 단장 ${soft?'퇴임':'경질'} · ${why}`,null,tid);
  const it=news('구단',head,`${tname(tid)}이(가) ${pred.name} 단장${soft?'과 결별하고':'을 경질하고'} ${meName()?meName()+' 단장':'새 단장'}을 새로 선임했습니다. ${why} 새 단장은 곧바로 스토브리그 준비에 들어갑니다.`,0,{tid});
  W.pred={name:pred.name,id:pred.id,nid:it&&it.id,d:G.day};
  if(P.H.champ!=null)news('리그',`${P.Y1} 한국시리즈 우승 ${tshort(P.H.champ)}`,`${tname(P.H.champ)}이(가) 한국시리즈에서 ${P.H.runner!=null?tname(P.H.runner)+'을(를) 꺾고 ':''}${P.Y1} 시즌 정상에 올랐습니다. 이제 스토브리그가 시작됩니다.`,0,{tid:P.H.champ});
  if(G.rolled!==G.year)try{ cOptAsk(); }catch(e){} /* the stove league has not opened: our club's pending club options are asked again (switchTeam) */ }
/* the GM's name is chosen after claimTeam (gpStart): put it into the day-1 appointment news */
function winterNameFix(){ const W=G&&G.winS, P=W&&W.pred, nm=meName(); if(!P||!nm||P.named)return; P.named=1; const f=x=>typeof x==='string'?x.split('후임에 새 단장').join('후임에 '+nm).split(' 새 단장을 새로').join(` ${nm} 단장을 새로`).split('창단 단장에 새 단장').join('창단 단장에 '+nm).split(' 새 단장을 창단 단장으로').join(` ${nm} 단장을 창단 단장으로`):x;
  for(const n of G.news||[])if(n.id===P.nid){ n.t=f(n.t); n.b=f(n.b); }
  for(const w of G.wire||[])if(w.k==='단장'&&w.d===P.d)w.t=f(w.t); }
function winterOwnerMail(tid){ const t=team(tid), P=winPrev(tid), own=bossOf(tid).own.name, ty=t.owner||'win', L=[];
  L.push(`${own} 구단주입니다. ${tname(tid)} 단장을 맡아 주셔서 고맙습니다. 한국시리즈가 끝났고, 이제 겨울 준비가 단장님 몫입니다.`);
  L.push(P.champ?`지난 시즌 우리는 우승했습니다. 쉽게 얻은 결과가 아니니 이 전력을 지키는 일이 먼저입니다.`:P.runner?`지난 시즌 한국시리즈까지 갔지만 마지막에 졌습니다. 한 걸음이 모자랐습니다.`:P.ps?`지난 시즌 정규시즌 ${P.rk}위로 가을야구에 나갔지만 일찍 끝났습니다.`:P.rk>0?`지난 시즌 정규시즌 ${P.rk}위에 그쳐 가을야구에 나가지 못했습니다.`:'');
  const top=P.champ||P.runner||(P.ps&&P.rk<=2);
  L.push(ty==='win'?(top?'올해도 우승 경쟁을 기대합니다. 가을야구는 기본으로 보겠습니다.':P.ps?'올해는 가을야구에서 더 높이 올라가 주길 바랍니다.':'올해는 가을야구 복귀를 첫 목표로 봅니다.')
    :ty==='profit'?`성적만큼 수지를 봅니다. 큰돈이 드는 영입은 결과가 확실할 때만 하시고, 적자가 나면 그 책임도 함께 보겠습니다.${P.ps?'':' 순위는 지난해보다 나아지면 충분합니다.'}`
    :`관중과 구단 인기가 그룹 홍보와 바로 이어집니다. 팬이 야구장을 찾을 이유를 만들어 주세요.${P.ps?'':' 성적이 오르면 관중도 따라옵니다.'}`);
  let b=null; try{ b=budget(); }catch(e){}
  if(b&&Number.isFinite(b.roomGoal))L.push(b.roomGoal<0?`예산 이야기도 하겠습니다. 지금 계획대로면 내년 지출이 그룹 지원 한도를 ${money(-b.roomGoal)} 넘습니다. 연봉부터 정리해 주세요. 추가 지원은 약속하기 어렵습니다.`
    :b.roomGoal<1500?`예산은 넉넉하지 않습니다. 지원 한도 안에 남은 여유는 약 ${money(b.roomGoal)}입니다. 쓰는 만큼 성과를 보여 주세요.`
    :`지원 한도 안에서 약 ${money(b.roomGoal)}의 여유가 있습니다. 다만 쓰는 돈에는 결과가 따라야 합니다. 그 이상은 그때 가서 이야기합시다.`);
  const W=[]; try{ const N=teamNeeds(tid), fp=foreignOf(tid).filter(p=>p.isP), fpWeak=fp.length<2||fp.some(p=>ovr(p)<55);
    if(N.weak.includes('SP')||fpWeak)W.push(N.weak.includes('SP')?'선발진이 약하다는 말이 많습니다. 외국인 투수 보강을 먼저 봐 주세요.':'외국인 투수 가운데 믿음이 덜 가는 선수가 있습니다. 재계약만 보지 말고 새 얼굴도 찾아봐 주세요.');
    const k=N.weak.find(x=>x!=='SP'); if(k&&W.length<2)W.push(`${SLOTK[k]||k} 자리가 아쉽습니다. FA나 트레이드로 메울 수 있다면 좋겠습니다.`);
    if(ty==='pr'&&W.length<2)W.push('팬들이 이름을 아는 선수가 한 명 더 있으면 좋겠습니다.'); }catch(e){}
  if(W.length)L.push('제가 바라는 것은 이렇습니다.\n· '+W.slice(0,2).join('\n· '));
  L.push('결정은 단장님께 맡기겠습니다. 결과는 시즌을 마치고 함께 보겠습니다.');
  mail('구단주실','구단주 서신: 겨울 준비를 부탁합니다',L.filter(Boolean).join('\n\n'),{kind:'구단주'}); }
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
  shuffleSeasonRemap(id=>remap.get(id));
  G.proj=G.proj.map(id=>remap.get(id));
  G.lineup={};
  G.newGameShuffled=true;
  const names=_nmSet, day=_nmDay;
  worldReset(); _nmSet=names; _nmDay=day;
  const rates=G.teams.map(t=>teamRating(t.id)), mean=avg(rates);
  for(const t of G.teams)t.expW=clamp(.5+(rates[t.id]-mean)*.03,.36,.64);
  updateModes();
}
/* review9 12-12: the season records follow the rosters with one mapping: standings rows, champion and runner-up, the postseason bracket
   (results, series days and homes, tiebreakers, rain-outs, seeds, the live series) in the history, G.last, the live G.ps and the winter marker.
   Each object is mapped once even when shared. Club names (names: by club id) stay with the club. No RNG */
function shuffleSeasonRemap(f){ const seen=new Set(), once=o=>o&&typeof o==='object'&&!seen.has(o)&&(seen.add(o),true), T=x=>Number.isInteger(x)&&G.teams[x]?f(x):x;
  const rows=L=>{ for(const r of L||[])if(once(r))r.tid=T(r.tid); };
  const pair=a=>{ if(Array.isArray(a)&&once(a)){ a[0]=T(a[0]); a[1]=T(a[1]); } };
  const ps=P=>{ if(!once(P))return; const R=P.res&&typeof P.res==='object'?P.res:P; for(const k of ['tb','wc','spo','po','ks'])pair(R[k]);
    for(const d of Object.values(P.days||{}))if(once(d)&&Array.isArray(d.h))d.h=d.h.map(T);
    for(const t of P.tbRes||[])if(once(t)){ t.h=T(t.h); t.w=T(t.w); t.l=T(t.l); }
    for(const r of P.rain||[])if(once(r))for(const k of ['hi','lo','h','a'])if(r[k]!=null)r[k]=T(r[k]);
    if(Array.isArray(P.seeds))P.seeds=P.seeds.map(T); if(Array.isArray(P.upg))P.upg=P.upg.map(T); rows(P.order);
    if(once(P.cur)){ P.cur.hi=T(P.cur.hi); P.cur.lo=T(P.cur.lo); if(Array.isArray(P.cur.homes))P.cur.homes=P.cur.homes.map(T); }
    for(const q of P.tbq||[])if(once(q)){ q[1]=T(q[1]); q[2]=T(q[2]); }
    for(const k of ['champ','runner','poLose'])if(P[k]!=null)P[k]=T(P[k]); };
  for(const h of G.history||[]){ rows(h.order); for(const k of ['champ','runner'])if(h[k]!=null)h[k]=T(h[k]); ps(h.ps); }
  if(G.last){ rows(G.last.order); ps(G.last.ps); } ps(G.ps); if(G.winS&&Array.isArray(G.winS.ks))G.winS.ks=G.winS.ks.map(T); }
/* Keep membership from the same preview as the projected rank. Only IDs
   leave the temporary world. No extra copy of player records in the save. */
function takeClubPreview(){
  return worldPreview().map(x=>({...x,pickIds:playersOf(x.tid).map(p=>p.id)}));
}
function newGameShufflePreview(world){
  const previous=G;
  try{
    G=JSON.parse(JSON.stringify(world));
    if(G.realSw)realSwApply(G.realSw);
    const old=G.previewTake||G.preview;
    newGameShuffle();
    return takeClubPreview().map(x=>{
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
/* club cards for the pick screen: claimTeam on a copy of the world for each club (budget room, finances, owner name, comparison). Returns the world JSON */
function pickCards(W,tick,t0,t1){ let js=null; try{ js=JSON.stringify(W); W.preview.forEach((x,i)=>{ if(tick)try{ tick(t0+(t1-t0)*i/W.preview.length); }catch(e){} G=JSON.parse(js); claimTeam(x.tid); x.room=Math.round(budget().roomGoal); try{ x.fin=fdFin(x.tid); x.ownN=bossOf(x.tid).own.name; }catch(e){} try{ x.cmp=clubCmpOf(x.tid); }catch(e){} }); }catch(e){ console.error(e); } return js; }
/* 단장 취임 cards: rosters after the real-standings rebalance (no main RNG; first-year budget room shifted by the payroll change) */
function realCards(W,js){ try{ const P0=new Map(W.preview.map(x=>[x.tid,x])); G=JSON.parse(js); const sw=realStartApply(); W.realSw=sw; try{ W.scnPick=scnPicks(); }catch(e){ delete W.scnPick; } /* scenarios 12-12: each scenario's club in the take-mode world (read only) */
    W.previewTake=takeClubPreview().map(x=>{ const o=P0.get(x.tid)||{}; return {...x,room:o.room==null?null:o.room+((o.pay||0)-(x.pay||0)),fin:o.fin,ownN:o.ownN,cmp:o.cmp}; }); }catch(e){ console.error(e); delete W.realSw; delete W.previewTake; } }
/* review9 12-12: the winter cards (claimTeam per club draws morale with N) run on a world-keyed side stream, so worldForPick's main R() count
   matches the build before the winter preview came back (it threw and skipped pickCards). G is restored by the caller (worldForPick) */
function winCards(WW,tick){ withRng(rngHash('wincards1212',WW.winS&&WW.winS.y,WW.players[1]&&WW.players[1].name),()=>{ const js=pickCards(WW,tick,.87,.98); realCards(WW,js); }); }
/* Default world (winter-start 12-12): the Y1 regular season is simulated once; the January world W (창단 드래프트, unchanged) and the November world
   W.win (단장 취임, worldWinter) both continue from it. W.realSw / W.previewTake belong to W.win (the take-mode pick screen reads them from W) */
function worldForPick(tick,year){ RT2_OFF++; try{ return worldForPick0(tick,year); }finally{ RT2_OFF--; } } /* ratings-1213: start worlds (cards, winter preview) with the new ratings off */
function worldForPick0(tick,year){ const G0=G; try{ const def=!year||year===NEW_GAME_YEAR;
    if(!def){ buildWorld({tick:tick?f=>tick(f*.85):null,year}); /* year: roster mode start season */ const W=G; try{ W.fdOrd=fdOrder(); }catch(e){} pickCards(W,tick,.85,1); return W; }
    buildWorld({pre:true,tick:tick?f=>tick(f*.55):null}); const S=JSON.stringify(G); worldJan(NEW_GAME_YEAR); const W=G; try{ W.fdOrd=fdOrder(); }catch(e){} /* 창단 드래프트 순서는 구단을 고르기 전에 한 번 정해 두고(구단 카드와 실제가 같고 겹치지 않게) 시작 때 그대로 쓴다 */
    pickCards(W,tick,.55,.62);
    try{ G=JSON.parse(S); worldReset(); worldWinter(NEW_GAME_YEAR,tick?f=>tick(.62+.25*f):null); const WW=G; winCards(WW,tick); W.realSw=WW.realSw; W.previewTake=WW.previewTake; if(WW.scnPick)W.scnPick=WW.scnPick; W.win=WW; }
    catch(e){ console.error(e); delete W.win; delete W.realSw; delete W.previewTake; }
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
function realStartApply(){ return withoutTraitIntel(realStartApply0); }
function realStartApply0(){ if(!realOk())return []; const T=realTarget(), sw=[], tried=new Set(); let R0=weakRates();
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
function claimTeam(userTid,austK,overseas=false){ const W=G.winS&&G.winS.y===G.year+1?G.winS:null, pred=W?team(userTid).gm:null; /* winter start: the club keeps its foreign players and manager (like any appointment, switchTeam); its GM is replaced */ G.user=userTid; G.gmSince=G.year; G.gmSinceD=G.day; G.myC=null; delete G.preview; G.lineup={}; if(!W&&!overseas)team(userTid).cash=mktCash(userTid,G.newGameShuffled?team(userTid):undefined); /* review9 12-12: a winter start keeps the club's settled balance (every club's season was closed the same way) */ if(austK)fdAustApply(userTid,austK);
  if(G.scouts[2])G.scouts[2].region=(TEAM_DEF[userTid]||team(userTid)).region==='수도권'?'영남':'수도권'; /* league16 scenario: a new club (id past TEAM_DEF) uses its own region */
  if(!W&&!overseas)for(const p of foreignOf(userTid)) delete G.players[p.id]; apDirty();
  G.r68=true; for(const p of Object.values(G.players)){ delete p.story; delete p.cum; delete p.fl; cumInit(p); } if(!W&&!overseas)G.mgr[userTid]=null; else if(!overseas){ const m=G.mgr[userTid]; if(m&&m.act){ m.interim=true; m.sal=m.sal||150; } } refreshMgrMarket(false,true); G.coach=null; coachInit(); if(!overseas)for(const t of G.teams)if(!W||t.id===userTid)delete t.gm; G.rep=50; G.jobs=[]; G.lgTrades=[]; G.gmc={}; gmInit(); G.ob=null; G.obFace={}; try{ obInit(); refreshCoachMarket(); refreshScoutMarket(); }catch(e){} G.mail=[]; G.stops=[]; G.spend={mgr:0,med:0,hosp:0,dev:0,intl:0,fac:0}; G.intl={us:1,la:0,jp:0,tw:0,au:0}; G.fac={lv:(d=>d.market>=1.15?4:d.market<=.9||d.indie?1:2)(G.newGameShuffled?team(userTid):TEAM_DEF[userTid]||{}),build:null}; /* 시설도 구단 형편대로: 큰 시장은 개발된 상태, 작은 시장·독립 구단은 낮게(사용자 11-08) */ G.pr=null; G.news=[]; G.ownerLog=[]; prInit(); for(const p of Object.values(G.players))milInit(p);
  for(const p of Object.values(G.players)){ if(p.team!=null){ p.mor=clamp(Math.round(N(62,9)),30,88);} } /* review6 12-12 (main RNG): one main N(62,9) per rostered player in the old order, squad-size players included (postreview3 had moved theirs to a keyed stream) */
  // A direct overseas start uses the normal world, without replacing or
  // recording an appointment at the domestic club referenced by G.user.
  if(overseas){
    G.unemp={y:G.year,since:G.day,from:null,k:overseas==='hs'?'hs':overseas==='free'?'free':'overseas',msg:''}; /* 12-19 'free': new game started unemployed (07c freeStartBegin) */ /* 12-16: 'hs' = new game as a HS director (13c hsStartBegin) */
    if(!team(userTid).gm)team(userTid).gm=withRng(rngHash('ovgm-home',userTid,G.year),()=>mkGM(userTid));
    G.myC={tid:null,sal:0,y0:G.year,y1:G.year,earn:0,stints:[],seas:[]};
    G.tut={step:0,done:true};G.gmJoin=null;G.gmTen=null;
    return;
  }
  addLog(`${tname(userTid)} 단장에 취임했습니다. ${OWNER[team(userTid).owner].msg}`); chron('join','단장 취임',null,userTid);
  if(W)winterOwnerMail(userTid); else mail('구단주실','구단주 서신',`${tname(userTid)}의 새 단장을 맡아 주셔서 감사합니다. ${OWNER[team(userTid).owner].msg} 기대 승률은 약 ${fmt3(team(userTid).expW)}입니다. 구단 운영을 믿고 맡기겠습니다.`,{kind:'구단주'});
  planSup(); try{ ovrSnap(); growSnap(); rhSnap(); rmSnap(true); }catch(e){}
  try{ const b=budget(); const ci=capInfo(userTid); if(b.roomGoal<0||ci.over>0){ team(userTid).tight=G.year;
    mail('운영팀','재정 압박 구단입니다',`${W?'다음 시즌':'올해'} 예상 지출이 구단주가 정한 지원 한도를 ${money(-Math.min(0,b.roomGoal))} 넘습니다.${ci.over>0?` 연봉 총액(${money(ci.pay)})이 샐러리캡(${money(ci.cap)})도 ${money(ci.over)} 넘어 경쟁균형세가 붙습니다.`:''}\n\n이 구단의 첫 과제는 연봉 정리입니다. 고액 연봉 선수를 트레이드하거나, 외국인 선수 몸값을 낮추거나, 구단주에게 지원을 요청할 수 있습니다. 한도를 넘긴 채 시즌을 마치면 구단주 신뢰가 떨어집니다.`,{kind:'재정',acts:[{l:'재정 보기',a:'go',v:'club:fin'}]}); } }catch(e){}
  if(W){ G.tut={step:0,done:false,win:W.y}; G.guideY=W.y; try{ winterArrive(userTid,pred); }catch(e){ console.error(e); } sendTut(); b3WinterStart(); } else { sendTut(); tutTick(); } G.stops=[];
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
  mail('구단주실','꼴찌에서 다시 시작합니다',`${G.winS?'시즌이 끝나자 구단이':'지난겨울 구단이'} 주축 선수 ${n}명을 다른 구단으로 보내고 그보다 약한 선수를 받았습니다${top?`(${top} 등)`:''}. 전력분석팀은 올해 우리 구단을 리그 ${W.rank}위 전력으로 봅니다. 팬 여론이 차갑고 시작 자금도 넉넉하지 않습니다.\n\n당장 성적보다 팀을 다시 세우는 과정을 보겠습니다. 기대 승률은 약 ${fmt3(t.expW)}입니다.`,{kind:'구단주'}); }
function newGame(userTid,o){ RT2_OFF++; XP_OFF++; try{ const r=newGame0(userTid,o); try{ uidSync(); }catch(e){} /* 12-19 unified ids c1 (96u_uid): registry after the world is built; no RNG, G.nextId untouched */ return r; }finally{ RT2_OFF--; XP_OFF--; } } /* XP_OFF: no new pitch types in the start world either (48_sim_traits xpAssign; overseas and world-player pools are made here) */ /* ratings-1213: the start world (overseas lines, world players, previews) is made with the new ratings off, like buildWorld */
function newGame0(userTid,o){ if(o&&o.real&&!o.jan){ buildWorld({pre:true}); worldWinter(); } else buildWorld(); /* 단장 취임 (real): winter start; o.jan keeps the old January start */ if(o&&o.real)realStartApply(); if(o&&o.scn){ const P=scnPicks(), pk=P[o.scn]; if(pk&&!scnFit(o.scn,userTid,P))userTid=pk.tid; if(o.scn==='league16')scnL16Apply(); } /* scenarios 12-12: the club must be one the scenario offers (else its first club) */ if(o&&o.shuffle)newGameShuffle(o.seed); if(o&&o.weak)weakStartApply(userTid); claimTeam(userTid,0,o?.hs?'hs':o?.free&&FREE_START[o.free]?'free':!!o?.overseas); if(o?.free&&G.unemp?.k==='free')freeStartBegin(o.free); if(o&&o.weak)weakStartAfter(userTid); if(o&&o.scn)scnStart(o.scn,userTid); G.moves=[]; try{ stInit(); }catch(e){} try{ ovlInit(); }catch(e){} try{ lgTopBase(lgTopDom()); }catch(e){} try{ delete team(G.user).fi; facInit(); }catch(e){} try{ ovsWorldStart(); }catch(e){} try{ wpsMigrate(); }catch(e){} /* 세계 주목 선수(세계척도 P2): 씨앗 난수라 시작 세계는 그대로 */ try{ agInit(); }catch(e){ console.error(e); } try{ bdMigrate(); }catch(e){} G.pressV=PRESS_V; /* 12-18 press rank v2 from the first live update (the start world itself was ranked as before, 10_draft pressMix) */ playStyleFill(true); /* traits 12-12: stored after real-roster/shuffle/weak-start/scenario ratings are final */ try{ schHomeFill(); }catch(e){ console.error(e); } /* stage 2 alma data (91g): school fields only, hash-only */ } /* 에이전트·담당자와 누가 에이전트를 두는지(42_agents, 난수 안 씀) */ /* facInit: 구단 시설 단계(team.fac)를 G.fac에 맞춘다. 예전엔 불러올 때 처음 맞춰져 저장·불러오기만으로 4→2로 바뀌었다 */ /* 우리 구단 시설은 G.fac에만(66_fac_ai): 세계를 만들 때 생긴 AI용 장부가 남으면 야인 기간 AI 투자가 거기 쌓였다가 불러올 때 지워졌다(안정화 점검) */ /* 리그 수준 기준을 시작 때 잡는다 */ /* ovsWorldStart: 시작 해외파·외국인 후보군(해외 활성화 3-1·3-3). 따로 씨앗을 둔 난수라 시작 세계는 그대로 */ /* facInit: 구단 시설 단계(team.fac)를 G.fac에 맞춘다. 예전엔 불러올 때 처음 맞춰져 저장·불러오기만으로 4→2로 바뀌었다 */ /* 우리 구단 시설은 G.fac에만(66_fac_ai): 세계를 만들 때 생긴 AI용 장부가 남으면 야인 기간 AI 투자가 거기 쌓였다가 불러올 때 지워졌다(안정화 점검) */ /* 리그 수준 기준을 시작 때 잡는다 */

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
  const L=logoMerge(t.logo,patch); if(typeof L==='string')return L; if(L)t.logo=L; else delete t.logo; return ''; }
/* Shared logo checks (clubs; school logos cafe 12-17 with sch:1 also take Hangul letters). Returns the merged logo, null when empty, or an error string. */
function logoMerge(cur,patch,o){ const L=Object.assign({},cur||{}); const P=patch||{};
  if('emb' in P){ if(P.emb!=null&&!LOGO_EMB.includes(P.emb))return '고를 수 없는 상징입니다.'; L.emb=P.emb||null; }
  for(const k of ['c1','c2','c3']) if(k in P){ if(P[k]!=null&&!/^#[0-9a-fA-F]{6}$/.test(P[k]))return '색은 #RRGGBB 형식이어야 합니다.'; L[k]=P[k]?P[k].toLowerCase():null; }
  if('code' in P){ const c=String(P.code??'').trim().toUpperCase(); if(c&&!(o&&o.sch?/^[가-힣A-Z0-9]{1,3}$/:/^[A-Z0-9]{1,3}$/).test(c))return o&&o.sch?'글자는 한글·영문 대문자·숫자 3자까지입니다.':'글자는 영문 대문자·숫자 3자까지입니다.'; L.code=c||null; }
  if('img' in P){ if(P.img!=null){ const s=String(P.img); if(!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s))return '이미지 파일(png·jpg·webp·gif)만 쓸 수 있습니다.'; if(s.length>64000)return '이미지가 너무 큽니다(64KB까지). 작게 줄여서 올려 주세요.'; L.img=s; } else delete L.img;
    delete L.imgSmall;
    if(L.img&&P.imgSmall!=null){
      const small=String(P.imgSmall);
      if(small.length>64000||!/^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(small))return '작은 로고 이미지 용량을 확인해 주세요.';
      if(small!==L.img)L.imgSmall=small;
    }
  }
  for(const k of Object.keys(L))if(L[k]==null)delete L[k]; return Object.keys(L).length?L:null; }
/* Cap lettering override (cafe 12-18): t.capText holds 1-2 Latin letters/digits, stored uppercase.
   Missing (or the word 자동/auto, owner QC 12-18) = the automatic cap initial. Cosmetic only (no RNG, no rules). capTextClean returns '' for blank, null for invalid. */
const CAP_TEXT_ERR='모자 글자는 영문·숫자 1~2자로 적어 주세요.';
function capTextClean(v){ const s=String(v??'').trim(); if(!s||/^(자동|auto)$/i.test(s))return ''; return /^[A-Za-z0-9]{1,2}$/.test(s)?s.toUpperCase():null; }
function setTeamCap(tid,v){ const t=G&&G.teams&&G.teams[tid]; if(!t)return '구단이 없습니다.'; const c=capTextClean(v); if(c==null)return CAP_TEXT_ERR; if(c)t.capText=c; else delete t.capText; return ''; }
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
