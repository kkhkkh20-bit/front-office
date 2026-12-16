/* ===== 해외 에이전시 (owner 12-01 "해외 대형 에이전시 만들고 에이전시 소개 선수 목록도 별도로") =====
   가상의 해외 에이전시 6곳(실제 회사 이름 아님). 해외 리그 공개 선수(wps·구단 선수단)마다 소속 에이전시가 해시로 정해진다: 그 나라 주력 에이전시가 먼저, 능력이 높을수록 대형 에이전시.
   - 소개: 매달 1일 에이전시마다 고객 몇 명을 우리 구단에 소개한다(1 + 관계/35, 대형 +1). 소개받은 선수는 스카우트가 못 찾았어도 영입 집중 목록에 '에이전시 소개'로 오른다(rfFound).
   - 미팅: 한 달에 한 번, 비용(대형 5천만·중형 3천만·소형 2천만)을 내고 관계 +8, 그 자리에서 고객 2명 소개.
   - 관계: 처음 15~35(해시). 소개받은 선수와 계약하면 +10(agcSigned).
   구단별 소개와 관계는 실제 계약 기회에 맞춰 관리한다. 난수 없음. 세계 생성 중에는 하지 않는다 */
const AGC=[
  {k:'ns',n:'노스스타 스포츠 매니지먼트',reg:'us',tier:3,d:'미국 최대 규모. 빅리그와 트리플A 상위 선수를 많이 맡는다'},
  {k:'bl',n:'블루라인 베이스볼',reg:'us',tier:2,d:'미국 중형. 트리플A·더블A 유망주와 베테랑'},
  {k:'cb',n:'카리브 베이스볼 그룹',reg:'la',tier:2,d:'도미니카·베네수엘라·멕시코 출신과 멕시코리그 선수'},
  {k:'pb',n:'퍼시픽 브리지 에이전시',reg:'jp',tier:2,d:'일본 리그 선수와 일본 진출 외국인'},
  {k:'fm',n:'포모사 스포츠',reg:'tw',tier:1,d:'대만 리그 선수'},
  {k:'sc',n:'사우던크로스 스포츠',reg:'au',tier:1,d:'호주 리그와 아시아 각지 선수'}];
const AGC_COST={3:50,2:30,1:20};
const agcDef=k=>AGC.find(a=>a.k===k)||null;
function agcBook(tid,create=false){
  const t=team(tid);
  if(!t)return {};
  if(tid===G.user)return G.agc||(create?(G.agc={}):{});
  return t.agency||(create?(t.agency={}):{});
}
function agcState(k,tid=G.user){
  const B=agcBook(tid,true);
  return B[k]=B[k]||{rel:15+Math.floor(u01('agcrel',k+':'+tid)*21),intro:{},met:-99};
}
function agcOf(e){ if(!e)return null; const reg=WK.reg[e.lg]||'us', r=e.r||{}, v=e.P?((+r.stf||40)+(+r.ctl||40))/2:((+r.con||40)+(+r.pow||40)+(+r.eye||40))/3, h=u01('agcof',String(e.i));
  if(/호주/.test(String(e.na||''))&&h<.85)return 'sc'; /* 호주 국적은 사우던크로스(호주 리그가 해외 리그 목록에 없다) */
  const home=AGC.filter(a=>a.reg===reg), big=AGC.filter(a=>a.tier===3);
  if(v>=58&&h<.5)return big[0].k; if(home.length)return home[Math.floor(u01('agch',String(e.i))*home.length)].k; return h<.6?'ns':'bl'; }
function agcClients(k){ return rfRowsAll().filter(e=>agcOf(e)===k); }
function agcIntroduced(id,tid=G.user){
  const B=agcBook(tid);
  return Object.keys(B).find(k=>B[k].intro?.[id]!=null)||null;
}
function agcLink(id,tid){
  if(WORLD_BUILD)return 0;
  const k=agcIntroduced(id,tid), st=k&&agcBook(tid)[k];
  return st?clamp((st.rel-35)/65,0,1):0;
}
function agcWill(e,tid,link=agcLink(e.i,tid)){ return clamp(kboWillOf(e).v+Math.round(8*link),0,100); }
function agcFit(e,tid,need,link){
  if(!need||need.up||ovqRosterKind(e)!==need.kind||(need.isP!=null&&!!e.P!==need.isP))return null;
  if(ovqRosterWhy(e)||e.qw===ovqKey()||G.players?.[e.i])return null;
  const will=agcWill(e,tid,link);
  if(will<Math.max(KW.no,44-Math.round(9*link)))return null;
  const ask=ovqRosterQuote(e);
  const p={id:e.i,name:e.n,isP:!!e.P,foreign:need.kind,ask};
  if(foreignCheck(tid,p))return null;
  const room=b3Left(tid,'p'), inSeason=period()==='season';
  if(Number.isFinite(room)){
    const reserve=inSeason?0:(G.lgFor?.[G.year-1]||fMaxYB(tid)*fNewCap()+asiaMax()*asiaCap());
    const commits=sum(fStayOf(tid).map(x=>fCommit(x)))+fDeadOf(tid,sponSeason());
    if(Math.max(0,room)+Math.max(0,reserve-commits)<ask*(inSeason?remainFrac(tid):1))return null;
  }
  return {e,will,ask,score:will-ask/800,why:(e.fa||e.ct?.y<=0?'FA':'원 구단 이적 동의')+' · '+(need.kind==='아시아'?'아시아쿼터':e.P?'투수 자리':'타자 자리')+' · 예상 '+money(ask)};
}
/* owner + cafe 12-12 ("해외 에이전시가 소개하는 선수 대부분이 쓸모없고 오버롤이 좀 낮다"). Measured 3 seeds x 3 winters (docs/claude/agc-pool-1212.md):
   intros were ranked by willingness minus price only, so about half sat below the league's median import; and the clients who were good and
   willing were almost all blocked by their contracts (AAA release window closed / club said no ~70%, small guaranteed LMB/CPBL/NPB deals ~25%),
   so the Mexican, Japanese, Taiwanese and Australian agencies never introduced anyone.
   Now an agency introduces the clients it rates as useful: its own read of the client (true ability + a per-agency error, smaller for bigger
   agencies AGC_EST; a small agency with a big error picked lucky reads of weak clients in the first try) must reach the league's rostered median of that import kind minus AGC_SLACK, and ranking is quality first, then willingness
   and price. For a chosen client held only by his contract, the agency brokers a transfer window with his club (agcBroker: consent chance by
   tier AGC_BROKER, fixed per agency/client/year, hash only): a 21-day window like the clubs' own review windows (35g kop), open to every club.
   Same for user and AI (agcMonthly runs every club through this). No RNG; never during world build (agcIntro returns early). */
/* agcNewOn: from the first winter on (fWinterOn); the first season keeps the old willingness-minus-price pick so new worlds and their first season match main */
const agcNewOn=()=>fWinterOn();
const AGC_EST={3:1,2:1.5,1:2}, AGC_SLACK={3:.5,2:1.2,1:1.8}, AGC_BROKER={3:.6,2:.5,1:.4};
function agcEst(k,e){ const a=agcDef(k); return wpsOvr(e)+hn('agc-est',k+':'+e.i)*AGC_EST[a?.tier||1]; }
function agcBar(kind){ const m=typeof fPoolMed==='function'?fPoolMed(kind):null; return m??(kind==='아시아'?50:57.5); }
/* Contract holds an agency can talk a club out of: a minor/small deal, not a big-league or star contract (those keep their own reasons) */
function agcBrokerable(e){ const ct=e&&e.ct; if(!ct||e.fa||ct.y<=0||e.ret||e.out||e.dfa||ovrOpportunityActive(e))return false; if(e.a>OVQ.ageMax)return false;
  if(e.lg==='AAA')return !!ct.mi; return ['LMB','CPBL','NPB'].includes(e.lg); }
function agcWin(k,e){ return {id:'agc:'+k+':'+e.i+':'+G.year,y:G.year,start:G.day,end:G.day+21,next:G.day+84,lg:e.lg,c:e.c,ct:JSON.stringify(e.ct),consent:1,agc:k,reason:'에이전시 주선 · 원 구단 이적 동의'}; }
function agcBroker(k,e,tid,need,link){
  if(!agcBrokerable(e)||u01('agc-broker',k+':'+e.i+':'+G.year)>=AGC_BROKER[agcDef(k)?.tier||1])return null;
  const old=e.kop; e.kop=agcWin(k,e); let fit=null; try{ fit=agcFit(e,tid,need,link); }finally{ if(old)e.kop=old; else delete e.kop; }
  return fit?Object.assign(fit,{broker:1,why:fit.why.replace(/^원 구단 이적 동의/,'에이전시가 이적 동의 주선')}):null; }
/* 소개: 아직 소개하지 않은 고객 중 에이전시가 쓸 만하다고 보는 선수 n명(같은 날 같은 결과) */
function agcIntro(k,n,tid=G.user,clients=agcClients(k),need=fNeed(tid)){
  if(WORLD_BUILD||!need)return [];
  const st=agcState(k,tid), link=clamp((st.rel-35)/65,0,1), L=[], on=agcNewOn(), tier=agcDef(k)?.tier||1, med=on?agcBar(need.kind):0, bar=med-AGC_SLACK[tier];
  for(const e of clients){
    if(agcIntroduced(e.i,tid))continue;
    if(!on){ const fit=agcFit(e,tid,need,link); if(fit)L.push(fit); continue; } /* first season: old pick (score will - ask/800 from agcFit) */
    const est=agcEst(k,e); if(est<bar)continue;
    const fit=agcFit(e,tid,need,link)||agcBroker(k,e,tid,need,link);
    if(fit){ fit.score=(est-med)*4+(fit.will-44)/6-fit.ask/(USD*30); L.push(fit); }
  }
  L.sort((a,b)=>b.score-a.score||String(a.e.i).localeCompare(String(b.e.i)));
  return L.slice(0,n).map(({e,why,broker})=>{
    if(broker&&!ovrOpportunityActive(e)){ e.kop=agcWin(k,e); if(tid===ME())try{ ovfPush({id:e.i,from:null},e.n+', '+agcDef(k).n+' 주선으로 원 구단이 '+dmd(e.kop.end)+'까지 이적 동의',7); }catch(x){} }
    st.intro[e.i]=G.day;
    (st.why=st.why||{})[e.i]=why;
    return e;
  });
}
function agcWhy(id,tid=G.user){
  const k=agcIntroduced(id,tid);
  return k?agcBook(tid)[k].why?.[id]||'이전 소개 기록':'';
}
function agcMonthly(){
  if(WORLD_BUILD)return;
  const o=dobj(G.day), early=o.d!==1;
  if(early&&![8,15,22].includes(o.d))return;
  return kwBatch(()=>agcIntroduceAll(early));
}
function agcIntroduceAll(early){
  const groups={}, out=[];
  for(const e of rfRowsAll())(groups[agcOf(e)]||=[]).push(e);
  const active=ME();
  for(const t of G.teams){
    const tid=t.id, need=fNeed(tid);
    const B=agcBook(tid);
    if(!early)for(const st of Object.values(B))for(const id in st.intro){
      if(G.day-st.intro[id]<=730)continue;
      delete st.intro[id];
      if(st.why)delete st.why[id];
    }
    if(!need||need.up)continue;
    if(!early&&tid!==active&&!ovqWindowWhy(tid,need.kind)){
      const a=AGC.filter(x=>!agcMeetWhy(x.k,tid)&&groups[x.k]?.some(e=>!agcIntroduced(e.i,tid)&&agcFit(e,tid,need,0)))
        .sort((a,b)=>(B[b.k]?.rel||0)-(B[a.k]?.rel||0))[0];
      if(a)agcMeet(a.k,tid,groups[a.k],need);
    }
    for(const a of AGC){
      if(early&&(B[a.k]?.rel||0)<50)continue;
      const st=agcState(a.k,tid), n=early?1:1+Math.floor(st.rel/35)+(a.tier===3&&agcNewOn()?1:0); /* 12-12: the big agency brings one more (as the header always said) */
      if(st.notice===G.day)continue;
      st.notice=G.day;
      const L=agcIntro(a.k,n,tid,groups[a.k]||[],need);
      if(tid===active&&L.length)out.push(a.n+' · '+L.map(e=>e.n+' ('+agcWhy(e.i,tid)+')').join(', '));
    }
  }

  if(out.length)mail('스카우트팀',`해외 에이전시 소개 선수 ${out.length}곳`,`이번 달 해외 에이전시들이 소개한 선수입니다.\n\n${out.map(x=>'· '+x).join('\n')}\n\n스카우트 > 영입 집중에 '에이전시 소개'로 올렸습니다. 관계 50부터 월중에도 새로운 계약 기회를 알립니다.`,{kind:'스카우트',acts:[{l:'에이전시 보기',a:'agcOpen',v:'1'}]}); }
function agcMeetWhy(k,tid=G.user){ const a=agcDef(k); if(!a)return '없는 에이전시입니다.'; if(tid===G.user&&G.unemp)return '구단이 없습니다.'; const st=agcBook(tid)[k], c0=AGC_COST[a.tier]; if(opsFunds(tid)<c0)return `자금이 부족합니다. 미팅 비용 ${money(c0)}.`; if(st&&G.day-st.met<30)return `${wpsJ(a.n,'과','와')}는 ${30-(G.day-st.met)}일 뒤에 다시 만날 수 있습니다.`; return ''; }
function agcMeet(k,tid=G.user,clients,need){ const why=agcMeetWhy(k,tid); if(why)return {msg:why}; const a=agcDef(k), st=agcState(k,tid), c=AGC_COST[a.tier]; ledger(tid,'etc',c,{ho:'단장 결정 지출'}); st.met=G.day; st.rel=Math.min(100,st.rel+8); const L=agcIntro(k,2,tid,clients,need);
  if(tid===ME())addLog(`${wpsJ(a.n,'과','와')} 미팅(${money(c)}): 관계 ${st.rel}, 소개 ${L.length}명`); const ag=agcAgents(k)[0]; return {msg:`${wpsJ(a.n,'과','와')} 미팅했습니다(${money(c)}). 관계 ${st.rel}.${ag?` 국내 리그에서 ${ag.ys}시즌을 뛴 ${ag.n} 에이전트가 자리에 함께했습니다.`:''}${L.length?` ${L.map(e=>e.n).join(', ')}을(를) 소개받았습니다.`:' 더 소개할 고객이 없습니다.'}`}; }
/* 소개받은 선수와 계약하면 그 에이전시와 관계가 좋아진다(외국인 계약 경로에서 부른다) */
function agcSigned(id,tid=G.user){ const k=agcIntroduced(id,tid); if(!k)return; const st=agcState(k,tid); st.rel=Math.min(100,st.rel+10); }
